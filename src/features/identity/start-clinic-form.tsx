'use client';

import { useState, useTransition, type FormEvent } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { TextField } from '@/components/ui/text-field';
import { startClinic } from '@/features/identity/actions';

export function StartClinicForm() {
  const [name, setName] = useState('');
  const [branch, setBranch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await startClinic({ name, branch });
      if (!result.ok) setError(result.message);
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <label htmlFor="clinic-name" className="text-text-2 text-xs font-bold">
        Clinic name
      </label>
      <TextField
        id="clinic-name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="e.g. Smile Dental"
        maxLength={80}
        autoComplete="organization"
        required
      />
      <label
        htmlFor="clinic-branch"
        className="text-text-2 mt-3 block text-xs font-bold"
      >
        First branch
      </label>
      <TextField
        id="clinic-branch"
        value={branch}
        onChange={(event) => setBranch(event.target.value)}
        placeholder="Main"
        maxLength={40}
      />
      <p className="text-text-3 text-xs">
        Single clinic? Leave it as Main. You can add branches later.
      </p>
      {error ? <Notice tone="error">{error}</Notice> : null}
      <div className="mt-6 flex items-center gap-3">
        <Button type="submit" wide={false} disabled={pending}>
          {pending ? 'Starting…' : 'Start clinic'}
        </Button>
        <Link href="/" className="text-text-2 text-[13.5px] font-bold">
          Cancel
        </Link>
      </div>
    </form>
  );
}
