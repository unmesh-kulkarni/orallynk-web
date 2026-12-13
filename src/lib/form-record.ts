import { ValidationError } from '@/lib/errors/app-error';

export function formRecord(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new ValidationError('That form could not be read.');
  }
  return input as Record<string, unknown>;
}
