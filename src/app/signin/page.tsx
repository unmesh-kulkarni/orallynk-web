import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { Loading } from '@/components/ui/notice';
import { createClient } from '@/db/server';
import { AuthShell } from '@/features/auth/auth-shell';
import { SignInForm } from '@/features/auth/sign-in-form';
import { safeAuthMessage, safeNext } from '@/lib/auth/redirect';

export const metadata = { title: 'Sign in · OralLynk' };

export default function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  return (
    <Suspense fallback={<Loading />}>
      <SignInScreen searchParams={searchParams} />
    </Suspense>
  );
}

async function SignInScreen({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const query = await searchParams;
  const next = safeNext(query.next);
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  console.log('SignInScreen claims', data);
  if (data?.claims) redirect(next);

  return (
    <AuthShell>
      <SignInForm
        next={next}
        initialError={safeAuthMessage(query.error ?? null)}
      />
    </AuthShell>
  );
}
