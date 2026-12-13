'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { createClient } from '@/db/server';
import { safeNext } from '@/lib/auth/redirect';
import {
  AppError,
  ConflictError,
  ValidationError,
} from '@/lib/errors/app-error';
import {
  handleError,
  type ActionFailure,
  type ActionResult,
} from '@/lib/errors/handle-error';
import { parseEmail, parsePassword } from '@/features/auth/validate';
import { formRecord } from '@/lib/form-record';

async function requestOrigin(): Promise<string> {
  const headerStore = await headers();
  const host = headerStore.get('x-forwarded-host') ?? headerStore.get('host');
  if (!host)
    throw new AppError(
      'config',
      'Could not tell which address this sign-in came from.'
    );
  const forwarded = headerStore.get('x-forwarded-proto');
  const proto =
    forwarded ??
    (host.startsWith('localhost') || host.startsWith('127.0.0.1')
      ? 'http'
      : 'https');
  return `${proto}://${host}`;
}

function callbackUrl(origin: string, next: string) {
  return `${origin}/auth/callback?next=${encodeURIComponent(next)}`;
}

function invalidLogin(error: { message: string }): AppError {
  if (/invalid login credentials/i.test(error.message)) {
    return new ValidationError(
      'That email and password do not match. New here? Create an account. Signed in another way before? Use Forgot password to set one.'
    );
  }
  if (/email not confirmed/i.test(error.message)) {
    return new ValidationError(
      'Confirm your email first. Open the link we sent when the account was created.'
    );
  }
  return new ValidationError(
    error.message || 'Sign-in failed. Please try again.'
  );
}

export async function signIn(input: unknown): Promise<ActionFailure> {
  try {
    const record = formRecord(input);
    const email = parseEmail(record.email);
    const password = parsePassword(record.password);
    const next = safeNext(typeof record.next === 'string' ? record.next : null);
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw invalidLogin(error);
    redirect(next);
  } catch (error) {
    return handleError(error);
  }
}

export async function signUp(
  input: unknown
): Promise<ActionResult<{ email: string }>> {
  try {
    const record = formRecord(input);
    const email = parseEmail(record.email);
    const password = parsePassword(record.password);
    const next = safeNext(typeof record.next === 'string' ? record.next : null);
    const origin = await requestOrigin();
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: callbackUrl(origin, next) },
    });
    if (error) {
      throw new ValidationError(
        error.message || 'The account could not be created.'
      );
    }
    // With email confirmation on, Supabase hides an existing account: no error,
    // no email, and a user with no identities.
    if (data.user?.identities?.length === 0) {
      throw new ConflictError(
        'That email already has an OralLynk ID. Sign in, or use Forgot password to set a new password.'
      );
    }
    if (data.session) redirect(next);
    return { ok: true, data: { email } };
  } catch (error) {
    return handleError(error);
  }
}

export async function sendPasswordReset(
  input: unknown
): Promise<ActionResult<{ email: string }>> {
  try {
    const record = formRecord(input);
    const email = parseEmail(record.email);
    const origin = await requestOrigin();
    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: callbackUrl(origin, '/signin/update-password'),
    });
    if (error)
      throw new ValidationError(
        error.message || 'The reset email could not be sent.'
      );
    return { ok: true, data: { email } };
  } catch (error) {
    return handleError(error);
  }
}

export async function signInWithGoogle(input: unknown): Promise<ActionFailure> {
  try {
    const record = formRecord(input);
    const next = safeNext(typeof record.next === 'string' ? record.next : null);
    const origin = await requestOrigin();
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: callbackUrl(origin, next) },
    });
    if (error)
      throw new ValidationError(
        error.message || 'Google sign-in could not start.'
      );
    if (!data.url)
      throw new AppError(
        'config',
        'Google sign-in is not available on this project.'
      );
    redirect(data.url);
  } catch (error) {
    return handleError(error);
  }
}

export async function updatePassword(input: unknown): Promise<ActionFailure> {
  try {
    const record = formRecord(input);
    const password = parsePassword(record.password);
    const supabase = await createClient();
    const { data } = await supabase.auth.getClaims();
    if (!data?.claims)
      throw new ValidationError(
        'That reset link has expired. Ask for a new one.'
      );
    const { error } = await supabase.auth.updateUser({ password });
    if (error)
      throw new ValidationError(
        error.message || 'The password could not be saved.'
      );
    redirect('/');
  } catch (error) {
    return handleError(error);
  }
}

export async function signOut(): Promise<ActionFailure> {
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut();
    if (error)
      throw new ValidationError(
        error.message || 'Sign-out failed. Please try again.'
      );
    redirect('/signin');
  } catch (error) {
    return handleError(error);
  }
}
