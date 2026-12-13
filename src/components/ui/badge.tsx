import type { ReactNode } from 'react';

const tones = {
  accent: 'bg-accent-tint text-accent-strong',
  good: 'bg-good-tint text-good',
  neutral: 'bg-surface-alt text-text-3 border border-border',
};

export function Badge({
  tone,
  children,
}: {
  tone: keyof typeof tones;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-[3px] text-[11px] leading-none font-bold ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
