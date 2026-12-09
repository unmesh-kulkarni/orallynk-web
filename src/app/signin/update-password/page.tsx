import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { Loading } from '@/components/ui/notice';
import { createClient } from '@/db/server';
import { AuthShell } from '@/features/auth/auth-shell';
import { UpdatePasswordForm } from '@/features/auth/update-password-form';

export const metadata = { title: 'New password · OralLynk' };

export default function UpdatePasswordPage() {
  return (
    <Suspense fallback={<Loading />}>
      <UpdatePasswordScreen />
    </Suspense>
  );
}

async function UpdatePasswordScreen() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect('/signin');

  return (
    <AuthShell>
      <UpdatePasswordForm />
    </AuthShell>
  );
}
