import type { ReactNode } from 'react';

export function Notice({
  tone,
  children,
}: {
  tone: 'error' | 'info';
  children: ReactNode;
}) {
  if (tone === 'error') {
    return (
      <p className="text-bad my-1.5 text-[12.5px]" role="alert">
        {children}
      </p>
    );
  }
  return (
    <div className="bg-accent-tint text-text mb-3.5 rounded-[14px] px-3.5 py-3 text-[13px]">
      {children}
    </div>
  );
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="bg-bg text-text-2 grid min-h-dvh place-items-center text-sm font-semibold">
      {label}
    </div>
  );
}
