import type { InputHTMLAttributes } from 'react';

export function TextField(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="border-border-strong focus-within:border-text lg:bg-surface-alt lg:focus-within:border-accent mb-1.5 flex w-full items-center border-b bg-transparent px-0 py-3.5 lg:mb-2.5 lg:rounded-[10px] lg:border lg:px-3.5 lg:py-[13px]">
      <input
        className="text-text placeholder:text-text-3 w-full border-0 bg-transparent text-[17px] font-semibold outline-none placeholder:font-medium lg:text-sm"
        {...props}
      />
    </label>
  );
}
