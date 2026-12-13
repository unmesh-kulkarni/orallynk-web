import { ValidationError } from '@/lib/errors/app-error';
import { formRecord } from '@/lib/form-record';
import type { StartClinicInput } from '@/features/identity/services/clinics';

export function parseStartClinic(input: unknown): StartClinicInput {
  const record = formRecord(input);
  const name = typeof record.name === 'string' ? record.name.trim() : '';
  if (name.length < 2 || name.length > 80) {
    throw new ValidationError('Clinic name must be 2 to 80 characters.');
  }
  const branch = typeof record.branch === 'string' ? record.branch.trim() : '';
  if (branch.length > 40) {
    throw new ValidationError('Branch name must be 40 characters or fewer.');
  }
  return { name, branch: branch || null };
}
