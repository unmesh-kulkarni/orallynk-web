import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { io } from 'next/cache';
import { Lockup } from '@/components/ui/lockup';
import { Loading } from '@/components/ui/notice';
import { createClient } from '@/db/server';
import { SignOutButton } from '@/features/auth/sign-out-button';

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
    | { full_name?: unknown; name?: unknown }
    | undefined;
  const fullName = [meta?.full_name, meta?.name].find(
    (value): value is string => typeof value === 'string' && value.trim() !== ''
  );
  const email = typeof claims.email === 'string' ? claims.email : null;

  return (
    <div className="bg-bg min-h-dvh">
      <header className="border-border sticky top-0 z-10 flex items-center justify-between gap-3 border-b bg-white/85 px-5 py-3.5 backdrop-blur-[14px] dark:bg-black/40">
        <Lockup />
        <SignOutButton />
      </header>
      <main className="mx-auto max-w-[980px] px-4 py-8">
        <p className="text-text-3 text-[11px] font-bold tracking-[1px] uppercase">
          OralLynk ID
        </p>
        <h1 className="text-text mt-1 text-[30px] leading-[1.15] font-extrabold">
          {fullName ?? 'Signed in'}
        </h1>
        {email ? <p className="text-text-2 mt-2 text-sm">{email}</p> : null}
      </main>
    </div>
  );
}
