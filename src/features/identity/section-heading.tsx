import type { ReactNode } from 'react';

export function SectionHeading({
  title,
  aside,
}: {
  title: string;
  aside?: ReactNode;
}) {
  return (
    <div className="mt-8 mb-3 flex items-baseline justify-between gap-3 px-0.5">
      <h2 className="text-text-2 text-[11px] font-bold tracking-[1px] uppercase">
        {title}
      </h2>
      {aside ? <p className="text-text-2 text-xs">{aside}</p> : null}
    </div>
  );
}
