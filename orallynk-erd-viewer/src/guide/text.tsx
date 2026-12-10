import type { Relation } from '../data/model';

const actorVerb: Record<string, string> = {
  created_by: 'created it',
  closed_by: 'closed it',
  ended_by: 'ended it',
  set_by: 'set it',
  invited_by: 'sent the invite',
  accepted_by: 'accepted the invite',
  signed_off_by: 'signed the draft off',
  granted_by: 'granted it',
  updated_by: 'last changed it',
  by_person: 'deleted the item',
};

const special: Record<string, string> = {
  'people.id':
    'every OralLynk ID is a Supabase Auth user; the trigger on_auth_user_created creates the people row on sign-up',
  'patients.referrer_id': 'it records which referring doctor sent the patient',
  'payments.credit_branch_id': "it credits the money to the plan's branch even when another branch took it (Q-002)",
  'consultant_links.consultant_id': "the link connects one of the clinic's consultant rows to a real OralLynk ID",
  'share_grants.patient_id': 'a grant shares exactly one patient',
  'share_grants.from_org': 'it records which clinic is sharing',
  'share_grants.to_org': 'it records the clinic the receiving person is acting for',
  'share_grants.to_person': 'it names the person who receives access',
  'staff_pay.staff_id': "pay is kept apart from the roster so the calendar's staff list never exposes it",
  'stock_items.supplier_id': 'it names the usual supplier of the item',
  'stock_moves.item_id': 'every move changes the stock of one item in one branch; on hand is the sum of moves',
  'stock_moves.supplier_id': 'a received move records who supplied it',
  'affiliation_permissions.affiliation_id': "an override belongs to one person's membership of the clinic",
  'affiliation_permissions.area': 'each override is for one permission area',
  'role_permission_defaults.area': 'each default is for one permission area',
  'data_catalog.area': 'it names the grid area whose level decides who may read the table',
  'support_grants.affiliation_id': 'a grant creates a temporary support affiliation, which this points at',
  'support_grants.person_id': 'it names the support person',
  'affiliations.person_id': "a membership is one person's",
  'affiliations.org_id': 'a membership is of one clinic',
  'patient_assignees.person_id': 'it names the care-team member',
  'task_ticks.person_id': 'ticks are personal',
  'waitlist.person_id': 'interest is recorded per person',
  'support_staff.person_id': 'a support account is a normal OralLynk ID flagged for support',
  'deleted_items.branch_id': 'trash is kept per branch',
};

export function whyText(r: Relation): string {
  if (r.why) return r.why;
  const col = r.childColumns.find((c) => c !== 'org_id') ?? r.childColumns[0];
  const key = `${r.child}.${col}`;
  if (special[key]) return special[key];
  if (actorVerb[col]) return `it records which person ${actorVerb[col]}`;
  if (col === 'org_id')
    return "every clinic row belongs to exactly one clinic (the tenant), and row level security checks the reader's affiliation to it";
  if (col === 'branch_id')
    return 'it records which branch the row belongs to, so branch-limited staff only see their branches';
  return '';
}

export function cascadeText(r: Relation): string {
  const p = `a ${r.parent} row`;
  const del =
    r.onDelete === 'CASCADE'
      ? `Deleting ${p} deletes these ${r.child} rows too.`
      : r.onDelete === 'RESTRICT'
        ? `${cap(p)} cannot be deleted while ${r.child} rows point to it.`
        : r.onDelete === 'SET NULL'
          ? `Deleting ${p} keeps these rows and clears ${r.childColumns.join(', ')}.`
          : `Deleting ${p} is blocked while rows point to it (NO ACTION, checked at the end of the statement).`;
  return `ON DELETE ${r.onDelete}: ${del} ON UPDATE ${r.onUpdate}.`;
}

export function sentence(r: Relation): string {
  const how =
    r.cardinality === '1:1'
      ? `Each ${r.parent} row has at most one ${r.child} row (1:1).`
      : `Each ${r.child} row points to ${r.optional ? 'zero or one' : 'exactly one'} ${r.parent} row, and one ${r.parent} row can have many ${r.child} rows (1:N).`;
  const why = whyText(r);
  return `${why ? cap(why) + '. ' : ''}${how}`;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
