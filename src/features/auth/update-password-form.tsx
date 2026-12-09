'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { TextField } from '@/components/ui/text-field';
import { updatePassword } from '@/features/auth/actions';

export function UpdatePasswordForm() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await updatePassword({ password });
      if (!result.ok) setError(result.message);
    });
  }

  return (
    <div>
      <h1 className="text-text text-[32px] leading-[1.15] font-extrabold tracking-[-0.5px] lg:text-[26px] lg:tracking-normal">
        Choose a new password
      </h1>
      <p className="text-text-2 mt-1.5 mb-[30px] text-[13px] leading-relaxed lg:mb-[22px]">
        Use at least 8 characters. After this you go to your OralLynk home.
      </p>
      <form onSubmit={onSubmit}>
        <TextField
          id="si-new-password"
          autoFocus
          type="password"
          autoComplete="new-password"
          placeholder="New password (8+ characters)"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        {error ? <Notice tone="error">{error}</Notice> : null}
        <Button type="submit" disabled={pending}>
          {pending ? 'Saving…' : 'Save password'}
        </Button>
      </form>
    </div>
  );
}
