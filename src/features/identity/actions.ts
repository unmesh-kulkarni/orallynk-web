'use server';

import { redirect } from 'next/navigation';
import { createClient } from '@/db/server';
import { startClinic as startClinicService } from '@/features/identity/services/clinics';
import { parseStartClinic } from '@/features/identity/validate';
import { handleError, type ActionFailure } from '@/lib/errors/handle-error';

export async function startClinic(input: unknown): Promise<ActionFailure> {
  try {
    const clinic = parseStartClinic(input);
    const supabase = await createClient();
    await startClinicService(supabase, clinic);
    redirect('/');
  } catch (error) {
    return handleError(error);
  }
}
