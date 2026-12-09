import { NextResponse } from 'next/server';
import { createClient } from '@/db/server';
import { safeAuthMessage, safeNext } from '@/lib/auth/redirect';
import { isEmailOtpType } from '@/features/auth/otp';

const UNUSABLE = 'That sign-in link could not be used. Ask for a new one.';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const next = safeNext(url.searchParams.get('next'));

  function fail(raw: string | null) {
    const message = safeAuthMessage(raw) ?? UNUSABLE;
    return NextResponse.redirect(
      new URL(`/signin?error=${encodeURIComponent(message)}`, url.origin)
    );
  }

  const described =
    url.searchParams.get('error_description') ?? url.searchParams.get('error');
  if (described) return fail(described);

  const code = url.searchParams.get('code');
  const tokenHash = url.searchParams.get('token_hash');
  const type = url.searchParams.get('type');
  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return fail(error.message);
    return NextResponse.redirect(new URL(next, url.origin));
  }

  if (tokenHash && type && isEmailOtpType(type)) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });
    if (error) return fail(error.message);
    return NextResponse.redirect(new URL(next, url.origin));
  }

  return fail('That sign-in link is missing its code. Ask for a new one.');
}
