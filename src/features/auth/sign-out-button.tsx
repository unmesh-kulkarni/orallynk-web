'use client';

import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { signOut } from '@/features/auth/actions';

export function SignOutButton() {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        variant="quiet"
        wide={false}
        className="px-3 py-2 text-xs"
        disabled={pending}
        onClick={() => {
          setError(null);
          startTransition(async () => {
            const result = await signOut();
            if (!result.ok) setError(result.message);
          });
        }}
      >
        {pending ? 'Signing out…' : 'Sign out'}
      </Button>
      {error ? <Notice tone="error">{error}</Notice> : null}
    </div>
  );
}
