with cols as (
  select c.oid, c.relname,
    json_agg(json_build_object(
      'name', a.attname,
      'type', format_type(a.atttypid, a.atttypmod),
      'nullable', not a.attnotnull,
      'default', pg_get_expr(d.adbin, d.adrelid),
      'comment', col_description(c.oid, a.attnum)
    ) order by a.attnum) as columns
  from pg_class c
  join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
  left join pg_attrdef d on d.adrelid = c.oid and d.adnum = a.attnum
  where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
  group by c.oid, c.relname
), cons as (
  select conrelid, json_agg(json_build_object(
    'name', conname, 'type', contype,
    'columns', (select json_agg(attname order by k.ord) from unnest(conkey) with ordinality k(n, ord) join pg_attribute on attrelid = conrelid and attnum = k.n),
    'refTable', case when contype = 'f' then (select relname from pg_class where oid = confrelid) end,
    'refSchema', case when contype = 'f' then (select nspname from pg_class join pg_namespace n on n.oid = relnamespace where pg_class.oid = confrelid) end,
    'refColumns', case when contype = 'f' then (select json_agg(attname order by k.ord) from unnest(confkey) with ordinality k(n, ord) join pg_attribute on attrelid = confrelid and attnum = k.n) end,
    'onDelete', case when contype = 'f' then confdeltype end,
    'onUpdate', case when contype = 'f' then confupdtype end,
    'def', pg_get_constraintdef(oid)
  ) order by contype, conname) as constraints
  from pg_constraint where connamespace = 'public'::regnamespace group by conrelid
), idx as (
  select i.indrelid, json_agg(json_build_object('name', ci.relname, 'unique', i.indisunique, 'primary', i.indisprimary, 'def', pg_get_indexdef(i.indexrelid)) order by ci.relname) as indexes
  from pg_index i join pg_class ci on ci.oid = i.indexrelid group by i.indrelid
), pol as (
  select (schemaname||'.'||tablename)::regclass::oid as oid, json_agg(json_build_object('name', policyname, 'cmd', cmd, 'roles', roles::text[], 'using', qual, 'check', with_check) order by cmd, policyname) as policies
  from pg_policies where schemaname = 'public' group by 1
), trg as (
  select tgrelid, json_agg(json_build_object('name', tgname, 'def', pg_get_triggerdef(t.oid)) order by tgname) as triggers
  from pg_trigger t where not tgisinternal group by tgrelid
)
select json_build_object(
  'tables', (select json_agg(json_build_object(
      'name', cols.relname,
      'comment', obj_description(cols.oid, 'pg_class'),
      'rls', (select relrowsecurity from pg_class where oid = cols.oid),
      'columns', cols.columns,
      'constraints', coalesce(cons.constraints, '[]'),
      'indexes', coalesce(idx.indexes, '[]'),
      'policies', coalesce(pol.policies, '[]'),
      'triggers', coalesce(trg.triggers, '[]'),
      'catalog', (select row_to_json(dc) from public.data_catalog dc where dc.table_name = cols.relname)
    ) order by cols.relname)
    from cols left join cons on cons.conrelid = cols.oid left join idx on idx.indrelid = cols.oid
    left join pol on pol.oid = cols.oid left join trg on trg.tgrelid = cols.oid),
  'functions', (select json_agg(json_build_object('name', proname, 'args', pg_get_function_identity_arguments(oid), 'returns', pg_get_function_result(oid), 'security_definer', prosecdef) order by proname)
    from pg_proc where pronamespace = 'public'::regnamespace),
  'areas', (select json_agg(row_to_json(p)) from public.permission_areas p),
  'roleDefaults', (select json_agg(row_to_json(r)) from public.role_permission_defaults r)
);
