import type { ReactNode } from 'react';

export function Card({
  muted = false,
  children,
}: {
  muted?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`border-border rounded-[18px] border p-[18px] shadow-[0_1px_2px_rgba(18,18,20,0.04),0_8px_24px_-12px_rgba(18,18,20,0.12)] ${muted ? 'bg-surface-alt' : 'bg-surface'}`}
    >
      {children}
    </div>
  );
}
