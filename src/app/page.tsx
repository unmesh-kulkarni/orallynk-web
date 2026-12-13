import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { io } from 'next/cache';
import { Card } from '@/components/ui/card';
import { Loading } from '@/components/ui/notice';
import { createClient } from '@/db/server';
import { AppHeader } from '@/features/identity/app-header';
import { AppsSection } from '@/features/identity/apps-section';
import { ClinicCard } from '@/features/identity/clinic-card';
import { SectionHeading } from '@/features/identity/section-heading';
import { listMyClinics } from '@/features/identity/services/clinics';

export const metadata = { title: 'OralLynk' };

export default function HomePage() {
  return (
    <Suspense fallback={<Loading />}>
      <Home />
    </Suspense>
  );
}

async function Home() {
  // Supabase reads the current time to check token expiry, so this render
  // must be dynamic and not part of the prerendered shell.
  await io();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) redirect('/signin');

  // Google fills these in; email sign-ups have neither.
  const meta = claims.user_metadata as
    { full_name?: unknown; name?: unknown } | undefined;
  const fullName = [meta?.full_name, meta?.name].find(
    (value): value is string => typeof value === 'string' && value.trim() !== ''
  );
  const email = typeof claims.email === 'string' ? claims.email : null;
  const clinics = await listMyClinics(supabase, claims.sub);

  return (
    <div className="bg-bg min-h-dvh">
      <AppHeader />
      <main className="mx-auto max-w-[980px] px-4 py-8">
        <p className="text-text-2 text-[11px] font-bold tracking-[1px] uppercase">
          OralLynk home
        </p>
        <h1 className="text-text mt-1 text-[30px] leading-[1.15] font-extrabold">
          {fullName ? `Hello, ${fullName}` : 'Hello'}
        </h1>
        {email ? <p className="text-text-2 mt-2 text-sm">{email}</p> : null}

        <SectionHeading
          title="Your clinics"
          aside={clinics.length > 0 ? `${clinics.length} linked` : null}
        />
        {clinics.length > 0 ? (
          <div className="grid gap-3.5 sm:grid-cols-2 md:grid-cols-3">
            {clinics.map((clinic) => (
              <ClinicCard key={clinic.id} clinic={clinic} />
            ))}
          </div>
        ) : (
          <Card>
            <p className="text-text-2 text-[13px]">
              You are not in a clinic yet. Start your own, or ask a clinic Admin
              to invite you.
            </p>
          </Card>
        )}
        <Link
          href="/clinics/new"
          className="border-border-strong bg-surface text-text hover:bg-surface-alt mt-3.5 inline-flex items-center rounded-full border px-4 py-2.5 text-[13.5px] font-bold shadow-[0_1px_2px_rgba(18,18,20,0.05)] transition"
        >
          + Start a clinic
        </Link>

        <SectionHeading title="OralLynk apps" />
        <AppsSection />
      </main>
    </div>
  );
}
