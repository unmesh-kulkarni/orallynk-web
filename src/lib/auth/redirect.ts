/** A ?next= target, only ever a path on this address. */
export function safeNext(
  raw: string | null | undefined,
  fallback = '/'
): string {
  if (
    !raw ||
    !raw.startsWith('/') ||
    raw.startsWith('//') ||
    raw.startsWith('/\\')
  )
    return fallback;
  if (raw.includes('\\') || raw.includes('\n') || raw.includes('\r'))
    return fallback;
  if (raw === '/signin') return fallback;
  return raw;
}

/** A short message from an auth redirect, safe to show on the sign-in page. */
export function safeAuthMessage(raw: string | null): string | null {
  if (!raw) return null;
  const text = raw.replace(/\s+/g, ' ').trim();
  if (!text || text.length > 180)
    return 'That sign-in link could not be used. Ask for a new one.';
  return text;
}
