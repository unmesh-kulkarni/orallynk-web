-- Identity: people, clinics (orgs), branches, memberships (affiliations) and the audit log.
-- Clients only read. Every write goes through a security definer function.

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ── people: the OralLynk ID profile, 1:1 with auth.users ────────────────────────────────────────
create table public.people (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (char_length(full_name) <= 120),
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger people_updated_at before update on public.people
  for each row execute function public.set_updated_at();

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.people (id, email, full_name)
  values (
    new.id,
    new.email,
    left(nullif(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name')), ''), 120)
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Accounts made before this migration.
insert into public.people (id, email, full_name)
select id, email,
       left(nullif(btrim(coalesce(raw_user_meta_data ->> 'full_name', raw_user_meta_data ->> 'name')), ''), 120)
from auth.users;

-- ── orgs: a clinic, the tenant boundary ─────────────────────────────────────────────────────────
create table public.orgs (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^OL[0-9]{6}$'),
  name text not null check (char_length(name) between 2 and 80 and name = btrim(name)),
  kind text not null default 'clinic' check (kind in ('clinic')),
  created_by uuid not null references public.people (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orgs_created_by on public.orgs (created_by);
create trigger orgs_updated_at before update on public.orgs
  for each row execute function public.set_updated_at();

-- ── branches: a clinic location ─────────────────────────────────────────────────────────────────
create table public.branches (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.orgs (id),
  code text not null check (code ~ '^[A-Z0-9]{2,6}$'),
  name text not null check (char_length(name) between 1 and 40 and name = btrim(name)),
  is_main boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, code),
  -- Target of composite foreign keys, so a row can never point at another clinic's branch.
  unique (org_id, id)
);
create unique index branches_one_main on public.branches (org_id) where is_main;
create trigger branches_updated_at before update on public.branches
  for each row execute function public.set_updated_at();

-- ── affiliations: a person in a clinic. Admins see everything; Staff rights come later from their grid. ──
create table public.affiliations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.orgs (id),
  person_id uuid not null references public.people (id),
  kind text not null default 'staff' check (kind in ('staff', 'external', 'support')),
  access text not null default 'staff' check (access in ('admin', 'staff')),
  is_account_holder boolean not null default false,
  all_branches boolean not null default true,
  status text not null default 'active' check (status in ('active', 'paused', 'ended')),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  ended_by uuid references public.people (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, person_id),
  unique (org_id, id),
  check (not is_account_holder or access = 'admin')
);
create unique index affiliations_one_holder on public.affiliations (org_id) where is_account_holder;
create index affiliations_person on public.affiliations (person_id);
create index affiliations_ended_by on public.affiliations (ended_by);
create trigger affiliations_updated_at before update on public.affiliations
  for each row execute function public.set_updated_at();

-- ── audit_log: insert-only, written by definer functions ────────────────────────────────────────
create table public.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor uuid references public.people (id),
  org_id uuid references public.orgs (id),
  action text not null,
  detail jsonb not null default '{}'::jsonb
);
create index audit_log_actor on public.audit_log (actor);
create index audit_log_org on public.audit_log (org_id);

-- ── membership check used by policies ───────────────────────────────────────────────────────────
-- Definer, so policies on orgs and branches do not recurse into affiliations' own RLS.
create function public.is_member(p_org uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.affiliations
    where org_id = p_org and person_id = (select auth.uid()) and status = 'active'
  )
$$;

-- ── start a clinic: the caller becomes its admin and account holder, with a main branch ────────
create function public.start_clinic(p_name text, p_branch text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_name text := btrim(coalesce(p_name, ''));
  v_branch text := coalesce(nullif(btrim(coalesce(p_branch, '')), ''), 'Main');
  v_code text;
  v_branch_code text;
  v_org uuid;
  v_branch_id uuid;
begin
  if v_uid is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  if char_length(v_name) not between 2 and 80 then
    raise exception 'Clinic name must be 2 to 80 characters.' using errcode = '22023';
  end if;
  if char_length(v_branch) > 40 then
    raise exception 'Branch name must be 40 characters or fewer.' using errcode = '22023';
  end if;

  loop
    v_code := 'OL' || lpad(floor(random() * 1000000)::int::text, 6, '0');
    exit when not exists (select 1 from public.orgs where code = v_code);
  end loop;

  -- Main -> MAI. A name with fewer than two Latin letters or digits falls back to MAI.
  v_branch_code := left(regexp_replace(upper(v_branch), '[^A-Z0-9]', '', 'g'), 3);
  if char_length(v_branch_code) < 2 then
    v_branch_code := 'MAI';
  end if;

  insert into public.orgs (code, name, created_by) values (v_code, v_name, v_uid)
  returning id into v_org;
  insert into public.branches (org_id, code, name, is_main) values (v_org, v_branch_code, v_branch, true)
  returning id into v_branch_id;
  insert into public.affiliations (org_id, person_id, access, is_account_holder)
  values (v_org, v_uid, 'admin', true);
  insert into public.audit_log (actor, org_id, action, detail)
  values (v_uid, v_org, 'clinic.started', jsonb_build_object('branch', v_branch_id));
  return v_org;
end $$;

-- ── row level security ──────────────────────────────────────────────────────────────────────────
alter table public.people enable row level security;
alter table public.orgs enable row level security;
alter table public.branches enable row level security;
alter table public.affiliations enable row level security;
alter table public.audit_log enable row level security;

create policy "Read own profile" on public.people
  for select to authenticated using (id = (select auth.uid()));
create policy "Update own profile" on public.people
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "Members read their clinics" on public.orgs
  for select to authenticated using (public.is_member(id));

create policy "Members read their clinic's branches" on public.branches
  for select to authenticated using (public.is_member(org_id));

create policy "Read own memberships" on public.affiliations
  for select to authenticated using (person_id = (select auth.uid()));

-- audit_log has no policies: nobody reads it through the API yet.

-- ── grants ──────────────────────────────────────────────────────────────────────────────────────
revoke all on public.people, public.orgs, public.branches, public.affiliations, public.audit_log
  from anon, authenticated;
grant select on public.people, public.orgs, public.branches, public.affiliations to authenticated;
grant update (full_name) on public.people to authenticated;

revoke execute on function public.set_updated_at(), public.handle_new_user(), public.is_member(uuid),
  public.start_clinic(text, text) from public, anon, authenticated;
grant execute on function public.is_member(uuid), public.start_clinic(text, text) to authenticated;
