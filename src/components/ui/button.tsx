import type { ButtonHTMLAttributes } from 'react';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'quiet' | 'google';
  wide?: boolean;
  small?: boolean;
};

const variants = {
  primary:
    'bg-ink text-on-ink shadow-[0_2px_4px_rgba(18,18,20,0.16),0_8px_18px_-6px_rgba(18,18,20,0.38)] hover:opacity-90',
  quiet:
    'border border-border-strong bg-surface text-text shadow-[0_1px_2px_rgba(18,18,20,0.05)] hover:bg-surface-alt',
  google:
    'bg-transparent text-text lg:border lg:border-border-strong lg:bg-surface lg:shadow-[0_1px_2px_rgba(18,18,20,0.05)]',
};

export function Button({
  variant = 'primary',
  wide = true,
  small = false,
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${small ? 'px-3.5 py-2 text-[12.5px]' : 'px-4 py-[15px] text-[13.5px]'} ${wide ? 'w-full' : ''} ${variants[variant]} ${className}`}
      {...props}
    />
  );
}

export function TextButton({
  className = '',
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      className={`text-accent-strong text-[11.5px] font-semibold disabled:opacity-60 ${className}`}
      {...props}
    />
  );
}
