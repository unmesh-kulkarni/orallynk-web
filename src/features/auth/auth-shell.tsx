import type { ReactNode } from 'react';
import { Lockup } from '@/components/ui/lockup';

/** Sign-in frame: tagline panel on wide screens, form panel on the right. */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="bg-ground flex min-h-dvh">
      <aside className="relative hidden flex-1 overflow-hidden bg-gradient-to-b from-white to-[#f4f5fb] p-[70px] lg:block dark:from-[#18181a] dark:to-[#0f0f10]">
        <div
          aria-hidden
          className="absolute -bottom-[180px] -left-[140px] size-[560px] rounded-full border-[38px] border-[#e8edff] opacity-90 dark:border-[#26262a]"
        />
        <div
          aria-hidden
          className="absolute bottom-20 left-[70px] size-[260px] rounded-full bg-[radial-gradient(circle_at_30%_30%,#c9d3ff,#99acff_60%,#7a90f0)] opacity-85"
        />
        <div className="relative">
          <Lockup size={30} />
          <p className="text-text mt-[50px] text-[38px] leading-[1.15] font-semibold tracking-[-0.3px]">
            Better
            <br />
            connections.
            <br />
            <span className="text-accent">Healthier</span>
            <br />
            smiles.
          </p>
        </div>
      </aside>
      <section className="bg-ground lg:border-border lg:bg-surface flex min-h-dvh w-full flex-col px-6 pt-[34px] pb-10 lg:w-[440px] lg:shrink-0 lg:border-l lg:px-12 lg:pt-[120px]">
        <div className="mx-auto flex w-full max-w-[412px] flex-1 flex-col lg:max-w-none">
          <div className="mb-[38px] lg:hidden">
            <Lockup size={22} />
          </div>
          {children}
        </div>
      </section>
    </div>
  );
}
