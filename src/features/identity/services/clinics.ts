import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/db/types';
import { ValidationError } from '@/lib/errors/app-error';

type Db = SupabaseClient<Database>;

export type MyClinic = {
  id: string;
  name: string;
  isAdmin: boolean;
  isAccountHolder: boolean;
  branches: { id: string; name: string }[];
};

export type StartClinicInput = { name: string; branch: string | null };

/** The person's active clinics, by name, each with its branches (main first). */
export async function listMyClinics(
  db: Db,
  personId: string
): Promise<MyClinic[]> {
  const { data, error } = await db
    .from('affiliations')
    .select(
      'access, is_account_holder, orgs (id, name, branches (id, name, is_main))'
    )
    .eq('person_id', personId)
    .eq('status', 'active');
  if (error) throw new Error('Could not load clinics.', { cause: error });

  return data
    .flatMap(({ access, is_account_holder, orgs }) =>
      orgs
        ? [
            {
              id: orgs.id,
              name: orgs.name,
              isAdmin: access === 'admin',
              isAccountHolder: is_account_holder,
              branches: orgs.branches
                .toSorted(
                  (a, b) =>
                    Number(b.is_main) - Number(a.is_main) ||
                    a.name.localeCompare(b.name)
                )
                .map(({ id, name }) => ({ id, name })),
            },
          ]
        : []
    )
    .toSorted((a, b) => a.name.localeCompare(b.name));
}

/** Creates a clinic with its main branch; the caller becomes its admin and account holder. */
export async function startClinic(
  db: Db,
  input: StartClinicInput
): Promise<string> {
  const { data, error } = await db.rpc('start_clinic', {
    p_name: input.name,
    p_branch: input.branch ?? undefined,
  });
  // 22023 is raised by start_clinic for bad input, with a message safe to show.
  if (error?.code === '22023') throw new ValidationError(error.message);
  if (error) throw new Error('Could not start the clinic.', { cause: error });
  return data;
}
