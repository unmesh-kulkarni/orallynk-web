import { ValidationError } from '@/lib/errors/app-error';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function parseEmail(value: unknown): string {
  if (typeof value !== 'string' || !EMAIL.test(value.trim())) {
    throw new ValidationError('A valid email, please');
  }
  return value.trim().toLowerCase();
}

export function parsePassword(value: unknown): string {
  if (typeof value !== 'string' || value.length < 8) {
    throw new ValidationError('Passwords are at least 8 characters');
  }
  return value;
}
