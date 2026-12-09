import Image from 'next/image';
import Link from 'next/link';

/** OralLynk mark plus the two-weight wordmark. */
export function Lockup({ size = 22 }: { size?: number }) {
  const mark = Math.round(size * 1.3);
  return (
    <Link
      href="/"
      aria-label="OralLynk home"
      className="text-text inline-flex items-center leading-none font-extrabold"
      style={{ fontSize: size }}
    >
      <Image
        src="/mark.png"
        alt=""
        width={mark}
        height={mark}
        className="mr-[0.5em] h-[1.3em] w-[1.3em] dark:hidden"
      />
      <Image
        src="/mark_dark.png"
        alt=""
        width={mark}
        height={mark}
        className="mr-[0.5em] hidden h-[1.3em] w-[1.3em] dark:block"
      />
      <span>Oral</span>
      <span className="text-accent ml-[0.22em]">Lynk</span>
    </Link>
  );
}
