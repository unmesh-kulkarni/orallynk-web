'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { Button, TextButton } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { TextField } from '@/components/ui/text-field';
import {
  sendPasswordReset,
  signIn,
  signInWithGoogle,
  signUp,
} from '@/features/auth/actions';

type Mode = 'signin' | 'signup' | 'forgot';

const COPY: Record<
  Mode,
  { title: string; lead: string; submit: string; pending: string }
> = {
  signin: {
    title: 'Sign in',
    lead: 'One OralLynk ID for dentalOS and every OralLynk app.',
    submit: 'Sign in',
    pending: 'Signing in…',
  },
  signup: {
    title: 'Create your OralLynk ID',
    lead: 'One OralLynk ID for dentalOS and every OralLynk app. We email a link to confirm the address.',
    submit: 'Create account',
    pending: 'Creating…',
  },
  forgot: {
    title: 'Reset your password',
    lead: 'We email you a link to set a new password.',
    submit: 'Send reset link',
    pending: 'Sending…',
  },
};

export function SignInForm({
  next,
  initialError,
}: {
  next: string;
  initialError: string | null;
}) {
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(initialError);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const copy = COPY[mode];

  function switchMode(nextMode: Mode) {
    setMode(nextMode);
    setError(null);
    setSentTo(null);
    setPassword('');
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const payload = { email, password, next };
    startTransition(async () => {
      if (mode === 'signin') {
        const result = await signIn(payload);
        if (!result.ok) setError(result.message);
        return;
      }
      if (mode === 'signup') {
        const result = await signUp(payload);
        if (!result.ok) setError(result.message);
        else setSentTo(result.data.email);
        return;
      }
      const result = await sendPasswordReset({ email });
      if (!result.ok) setError(result.message);
      else setSentTo(result.data.email);
    });
  }

  function onGoogle() {
    setError(null);
    startTransition(async () => {
      const result = await signInWithGoogle({ next });
      if (!result.ok) setError(result.message);
    });
  }

  return (
    <div>
      <h1 className="text-text text-[32px] leading-[1.15] font-extrabold tracking-[-0.5px] lg:text-[26px] lg:tracking-normal">
        {sentTo ? 'Check your email' : copy.title}
      </h1>
      <p className="text-text-2 mt-1.5 mb-[30px] text-[13px] leading-relaxed lg:mb-[22px]">
        {sentTo
          ? mode === 'forgot'
            ? `If ${sentTo} has an OralLynk ID, we emailed a link to set a new password. Open it on this device.`
            : `We emailed ${sentTo}. Open the link on this device to finish creating your OralLynk ID.`
          : copy.lead}
      </p>
      {sentTo ? (
        <TextButton onClick={() => switchMode('signin')}>
          Back to sign in
        </TextButton>
      ) : (
        <form onSubmit={onSubmit}>
          <TextField
            id="si-to"
            autoFocus
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@clinic.in"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          {mode === 'forgot' ? null : (
            <TextField
              id="si-password"
              type="password"
              autoComplete={
                mode === 'signup' ? 'new-password' : 'current-password'
              }
              placeholder={
                mode === 'signup'
                  ? 'Choose a password (8+ characters)'
                  : 'Password'
              }
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          )}
          {error ? <Notice tone="error">{error}</Notice> : null}
          <Button id="si-pw-go" type="submit" disabled={pending}>
            {pending ? copy.pending : copy.submit}
          </Button>
          <div className="mt-3 mb-[18px] flex items-center justify-between">
            {mode === 'signin' ? (
              <>
                <TextButton
                  id="si-pw-signup"
                  onClick={() => switchMode('signup')}
                >
                  Create an account
                </TextButton>
                <TextButton
                  id="si-pw-forgot"
                  onClick={() => switchMode('forgot')}
                >
                  Forgot password?
                </TextButton>
              </>
            ) : (
              <TextButton onClick={() => switchMode('signin')}>
                Back to sign in
              </TextButton>
            )}
          </div>
          {mode === 'forgot' ? null : (
            <>
              <p className="text-text-3 mb-1 text-center text-xs">or</p>
              <Button variant="google" disabled={pending} onClick={onGoogle}>
                <span
                  aria-hidden
                  className="size-[18px] rounded-full bg-[conic-gradient(#4285f4_0_25%,#34a853_0_50%,#fbbc05_0_75%,#ea4335_0)]"
                />
                Continue with Google
              </Button>
            </>
          )}
        </form>
      )}
    </div>
  );
}
