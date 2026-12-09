import { AppError } from '@/lib/errors/app-error';

export type ActionFailure = { ok: false; code: string; message: string };
export type ActionSuccess<T> = { ok: true; data: T };
export type ActionResult<T> = ActionSuccess<T> | ActionFailure;

function isFrameworkControl(error: unknown): boolean {
  if (typeof error !== 'object' || error === null || !('digest' in error))
    return false;
  const digest = (error as { digest: unknown }).digest;
  return (
    typeof digest === 'string' &&
    (digest.startsWith('NEXT_REDIRECT') ||
      digest.startsWith('NEXT_HTTP_ERROR_FALLBACK'))
  );
}

/** Maps an expected AppError for the client. Anything else is rethrown, including Next.js redirects. */
export function handleError(error: unknown): ActionFailure {
  if (isFrameworkControl(error)) throw error;
  if (error instanceof AppError) {
    return { ok: false, code: error.code, message: error.message };
  }
  throw error;
}
