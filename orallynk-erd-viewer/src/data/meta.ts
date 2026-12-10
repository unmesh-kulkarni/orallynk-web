// Hand-written context for the extracted schema: domain groups, what each table is for, and the links the
// app enforces without a database foreign key. Sources: the migrations, docs/DATABASE.md, docs/ARCHITECTURE.md
// and apps/dentalos/src/shared/types.ts in vijaywnirmal/orallynk.

export interface Group {
  id: string;
  label: string;
  color: string;
  summary: string;
  tables: string[];
}

export const groups: Group[] = [
  {
    id: 'identity',
    label: 'Identity & tenancy',
    color: '#2563eb',
    summary:
      'One OralLynk ID per person (people, backed by Supabase auth.users). A person joins any number of clinics (orgs) through affiliations; each clinic has branches. Every clinic table hangs off orgs, which is the tenant boundary that row level security enforces.',
    tables: [
      'auth.users',
      'people',
      'orgs',
      'branches',
      'affiliations',
      'invites',
      'waitlist',
      'audit_log',
      'org_counters',
      'org_subscriptions',
    ],
  },
  {
    id: 'access',
    label: 'Access control & sharing',
    color: '#7c3aed',
    summary:
      'The permission grid: 21 areas, default levels per role, and per-person overrides an Admin sets. Care teams (patient_assignees) narrow "assigned" roles to specific patients. Support access, consultant links and cross-clinic share grants are the only ways in from outside a clinic.',
    tables: [
      'permission_areas',
      'role_permission_defaults',
      'affiliation_permissions',
      'patient_assignees',
      'support_staff',
      'support_grants',
      'consultant_links',
      'share_grants',
    ],
  },
  {
    id: 'clinical',
    label: 'Patients & clinical records',
    color: '#dc2626',
    summary:
      'The dentalOS patient chart. Each record table shares one shape (org_id, branch_id, id, opd_no, on_date, doc JSON) and points at its patient through opd_no, which equals patients.id. Medical history and prescriptions are split out of doc by triggers so the front desk can read a name without the health data.',
    tables: [
      'patients',
      'patient_medical',
      'treatment_plans',
      'treatment_records',
      'prescriptions',
      'findings',
      'images',
      'lab_orders',
      'corrections',
      'referrers',
    ],
  },
  {
    id: 'schedule',
    label: 'Scheduling',
    color: '#ea580c',
    summary: 'Appointments on the branch calendar and recalls (patients due back for a check-up).',
    tables: ['appointments', 'recall_due'],
  },
  {
    id: 'money',
    label: 'Money & pricing',
    color: '#16a34a',
    summary:
      'What the clinic charges (procedures, branch prices, offers), what it takes in (payments) and pays out (expenses, payouts). The database checks every figure is between 0 and 10 crore and that plan prices come from the price list.',
    tables: ['payments', 'expenses', 'payouts', 'procedures', 'branch_prices', 'offers'],
  },
  {
    id: 'staff',
    label: 'Staff work',
    color: '#0891b2',
    summary:
      'The clinic roster (staff), pay kept apart in staff_pay, QR attendance checked by the database, leave, and daily role task ticks.',
    tables: ['staff', 'staff_pay', 'attendance', 'attendance_keys', 'leaves', 'task_ticks'],
  },
  {
    id: 'setup',
    label: 'Clinic setup',
    color: '#ca8a04',
    summary:
      'Per-clinic configuration and lists: settings document, starter templates, consultants, dental labs, and the trash with undo copies.',
    tables: ['clinic_settings', 'dental_templates', 'consultants', 'labs', 'deleted_items'],
  },
  {
    id: 'inventory',
    label: 'Inventory',
    color: '#9333ea',
    summary: 'Suppliers, the items a branch stocks, and every stock movement. Stock on hand is the sum of moves.',
    tables: ['suppliers', 'stock_items', 'stock_moves'],
  },
  {
    id: 'compliance',
    label: 'Compliance & telemetry',
    color: '#64748b',
    summary:
      'India DPDP rights requests, consent history and the breach log; who opened which patient; the catalogue that classifies every table; and product usage and error logs.',
    tables: [
      'dpdp_requests',
      'patient_consents',
      'breach_log',
      'access_log',
      'data_catalog',
      'app_events',
      'app_errors',
    ],
  },
];

export const descriptions: Record<string, string> = {
  'auth.users':
    "Supabase Auth's own sign-in table (email + password, email code, Google). Not part of the app's migrations; the trigger on_auth_user_created creates the matching people row.",
  people:
    "One row per OralLynk ID, same id as auth.users. Name plus verified email and phone. Signed-in clients cannot select phone, email or contact_phone directly: your own come from my_context(), coworkers' from org_people() (Admins only for contacts).",
  orgs: 'An organisation: a clinic today, with kind also allowing consultant_practice and lab. products lists the apps it uses (dentalos). closed_at marks a soft close by close_clinic; no rows are erased.',
  branches:
    'A clinic location. code (KOT, BAN, …) is unique per clinic and printed next to patient numbers (OPD 0042 KOT). Records are branch-scoped through branch_id.',
  affiliations:
    'The person ↔ clinic membership and the heart of multi-clinic access. Carries roles, Admin tier, the single account holder, kind (staff, external, support), which branches, and status (active, paused, ended). Every RLS check reads the live row, so pausing or ending cuts access on the next request.',
  invites:
    'An Admin invites someone by email and/or phone with roles and branches. answer_invite turns an accepted invite into an affiliation. Pending invites expire after 14 days.',
  waitlist: 'Interest in products that are not open yet (consultantOS, labOS). A person sees only their own rows.',
  audit_log:
    'Append-only trail of clinic, people, invite and session changes, written by security-definer functions. Admins (audit at full) read clinic rows; people read their own sign-in history.',
  org_counters:
    'The clinic-wide patient number series. Only next_number() moves it, so numbers never collide across branches.',
  org_subscriptions: 'One subscription row per clinic; new clinics start on a trial. Charging is not built yet.',
  permission_areas:
    'The 21 areas of the permission grid (patient_details, medical, treatment, …, audit) with labels and sort order.',
  role_permission_defaults:
    'The default level (none, view, draft, own, assigned, edit, full) of each of the nine starting roles in each area. A person with several roles gets the highest.',
  affiliation_permissions:
    'Per-person overrides an Admin sets with set_permission. Replaces the role default for that area. team, billing, export_delete and audit cannot be granted to a Non-Admin.',
  patient_assignees:
    "A patient's care team. Roles at the 'assigned' level (visiting specialist, consultant) read and write only patients they are assigned to here (assign_patient).",
  support_staff: 'OralLynk support accounts. Being listed gives no app access on its own.',
  support_grants:
    'Consented, time-limited support access: an Admin grants 1 to 72 hours with a reason. Creates a support affiliation capped at view; end_expired_support ends it.',
  consultant_links:
    'Links a clinic consultants row to a real OralLynk ID by email; the person accepts on OralLynk home. Written only by functions.',
  share_grants:
    'The only cross-clinic path: one patient, a scope and an expiry, granted from one clinic to a person at another. Nothing reads clinical rows through it yet (consultantOS is later).',
  patients:
    'The patient register. id is the OPD number handed out by next_number(); doc holds demographics. Patients belong to the whole clinic (Q-001); branch_id is where they registered. Read through the patient_details level; assigned roles see only their care team.',
  patient_medical:
    'Medical history (allergies, conditions, medications, pregnancy) split out of the patient doc by a trigger, so reading a name does not expose health data. One row per patient.',
  treatment_plans:
    'A treatment plan with entries, stages, prices and discounts. Clinic-wide. Interns and assistants write drafts marked needs_sign_off until a doctor calls sign_off.',
  treatment_records:
    'A visit: what was done against which plan entries and stages, with notes. Prescription text is moved out to prescriptions by a trigger.',
  prescriptions: 'One prescription per treatment record, written only by the treatment_records trigger.',
  findings: 'Clinical findings per tooth (caries, fractures …). Needs medical access; drafts wait for sign-off.',
  images:
    'X-rays and clinical photos. doc stores a file reference (sb:<path> on Supabase Storage or az:<path> on Azure Blob), and can_file() follows this row to decide who may open the file.',
  lab_orders: 'Work sent to a dental lab for a patient and plan (crowns, aligners), with lab name, due and status.',
  corrections:
    'Change log of saved records: who changed which field from what to what. Each row is read under the permission area of the record it corrects (column area). Undo deletes it.',
  referrers:
    'Referring doctors who send patients to the clinic; patients.referrer_id points here. Removal is soft (removed_at).',
  appointments:
    "The branch calendar: patient, plan, time, who with, procedure, status and confirmation. my_day() lists a person's appointments across all clinics.",
  recall_due: 'Patients due back for a check-up or follow-up, with due date and reminder status.',
  payments:
    "Money received against a plan (cash and online). branch_id is the branch that took the money; credit_branch_id is the plan's branch (Q-002). Changing a payment needs Admin-level money access.",
  expenses: 'Branch expenses, optionally with a bill photo in storage (kind bills).',
  payouts: "Money paid out to doctors and staff (e.g. a doctor's share). Needs the payouts area at edit.",
  procedures: 'The clinic price list: procedures with codes, variants and default prices. Writes need prices at edit.',
  branch_prices: "A branch's own price for a procedure code, overriding the clinic list.",
  offers: 'Discount offers. Without prices at edit, a plan discount must be a live offer.',
  staff: 'The roster used for calendars and attendance: names, roles, phones. Pay is not here; it lives in staff_pay.',
  staff_pay:
    "A staff member's daily pay and a doctor's share percent, per branch. Filled by a trigger that strips pay out of staff.doc.",
  attendance:
    'Clock-in / clock-out rows. Written only by clock_attendance() after checking a rotating QR code; an Admin can correct a row.',
  attendance_keys: "Each branch's QR secret. No API access; only the attendance functions read it.",
  leaves: 'Leave requests. Approval needs the staff area at edit.',
  task_ticks:
    'One row per person, role task and day: the daily checklist ticks. Only the person themselves can write theirs.',
  clinic_settings:
    "One JSON document per clinic: hours, numbering, reminders, tax, templates, finding types, medication groups and each role's task list. Saved through save_clinic_settings().",
  dental_templates: 'Global starter data copied into a new clinic (procedures, offers, labs …).',
  consultants: 'Consultants the clinic works with. consultant_links connects a row to a real OralLynk ID.',
  labs: 'Dental labs the clinic sends work to.',
  deleted_items:
    'The trash: a label, who deleted what, and an undo copy. Restorable by the deleter for 10 minutes, then only by an Admin. Hidden after 30 days.',
  suppliers: "The clinic's suppliers of consumables, with phone and GSTIN. Soft-deleted with removed_at.",
  stock_items: 'What a branch keeps in stock: name, unit, category, reorder level and usual supplier.',
  stock_moves:
    "Every change to a branch's stock: received (with cost, supplier and bill number), used, or a count adjustment. Stock on hand is the sum of moves.",
  dpdp_requests:
    "Data rights requests under India's DPDP Act, with a 30-day due date, answered by an Admin through answer_dpdp_request().",
  patient_consents: 'Each consent given or withdrawn, per patient and purpose. Append-only; the latest row counts.',
  breach_log: 'DPDP breach register: what happened, data and people affected, and when it was contained and reported.',
  access_log:
    'Who opened which patient. log_access writes at most once per person and patient every 10 minutes. Admins read it.',
  data_catalog:
    'Lists every public table with its grid area, scope, sensitivity tier (S0 to S5) and module. CI fails when a new table is missing from it.',
  app_events:
    'Screen views and taps from OralLynk home and dentalOS, named by data-* attributes (no typed text). Insert-only.',
  app_errors: 'Uncaught errors and failed saves reported by the apps. Insert-only.',
};

export interface LogicalLink {
  from: string;
  fromColumns: string[];
  to: string;
  toColumns: string[];
  oneToOne?: boolean;
  optional?: boolean;
  why: string;
}

const opdTables = [
  'treatment_plans',
  'treatment_records',
  'findings',
  'images',
  'lab_orders',
  'appointments',
  'recall_due',
  'payments',
  'corrections',
  'access_log',
  'patient_assignees',
];

// Links the app relies on that have no FOREIGN KEY in the database.
export const logicalLinks: LogicalLink[] = [
  ...opdTables.map((t) => ({
    from: t,
    fromColumns: ['org_id', 'opd_no'],
    to: 'patients',
    toColumns: ['org_id', 'id'],
    why: `opd_no is the patient's OPD number, which is patients.id. RLS uses it as the patient column (data_catalog.patient_column) to decide who may see the row.`,
  })),
  {
    from: 'patient_medical',
    fromColumns: ['org_id', 'patient_id'],
    to: 'patients',
    toColumns: ['org_id', 'id'],
    oneToOne: true,
    why: 'One medical history per patient, filed here by a trigger when the app saves the patient.',
  },
  {
    from: 'patient_consents',
    fromColumns: ['org_id', 'patient_ref'],
    to: 'patients',
    toColumns: ['org_id', 'id'],
    why: 'patient_ref is the patient id; consents are read under patient_details for that patient.',
  },
  {
    from: 'prescriptions',
    fromColumns: ['org_id', 'record_id'],
    to: 'treatment_records',
    toColumns: ['org_id', 'id'],
    oneToOne: true,
    why: "One prescription per visit, written by the treatment_records trigger from the visit's prescription text.",
  },
  ...['treatment_records', 'payments', 'lab_orders'].map((t) => ({
    from: t,
    fromColumns: ['doc.plan_id'],
    to: 'treatment_plans',
    toColumns: ['id'],
    why: `doc.plan_id names the plan this ${t === 'payments' ? 'payment pays towards' : t === 'lab_orders' ? 'lab work belongs to' : 'visit carries out'}.`,
  })),
  {
    from: 'appointments',
    fromColumns: ['doc.plan_id'],
    to: 'treatment_plans',
    toColumns: ['id'],
    optional: true,
    why: 'A treatment appointment names its plan; a consultation has none.',
  },
  {
    from: 'images',
    fromColumns: ['doc.record_id'],
    to: 'treatment_records',
    toColumns: ['id'],
    optional: true,
    why: 'An X-ray or photo is attached to the visit it was taken in.',
  },
];

// Junction tables that resolve a many-to-many relationship.
export const junctions: { table: string; between: [string, string]; why: string }[] = [
  {
    table: 'affiliations',
    between: ['people', 'orgs'],
    why: 'A person can work at many clinics and a clinic has many people. Each affiliation is one membership with its own roles, branches and status.',
  },
  {
    table: 'patient_assignees',
    between: ['patients', 'people'],
    why: 'A patient can have several people on the care team and a specialist can be on many care teams.',
  },
  {
    table: 'affiliation_permissions',
    between: ['affiliations', 'permission_areas'],
    why: 'Each membership can override its level in any number of areas.',
  },
  {
    table: 'role_permission_defaults',
    between: ['permission_areas', 'roles'],
    why: 'Every role has a default level in every area (roles are text, not a table).',
  },
  {
    table: 'share_grants',
    between: ['patients', 'people'],
    why: 'A patient can be shared with several outside people, each grant with its own scope and expiry.',
  },
  {
    table: 'support_grants',
    between: ['orgs', 'people'],
    why: 'Support staff can be granted time-limited access to many clinics, and a clinic can grant several support people.',
  },
];

export const columnNotes: Record<string, string> = {
  org_id: 'The clinic (tenant). RLS checks the reader has an active affiliation to it.',
  branch_id: 'The branch the row belongs to. Branch-limited staff see only their branches (can_branch).',
  opd_no: 'Patient OPD number, copied out of doc for search and access checks. Equals patients.id.',
  on_date: 'The record date, copied out of doc for sorting.',
  doc: 'The whole record as the app uses it (JSON; shape in apps/dentalos/src/shared/types.ts).',
  created_by:
    'Forced to the signed-in writer by the a0_created_by trigger; decides "own" access. Logical link to people.id.',
  needs_sign_off: 'Set when an intern or assistant writes the row; cleared by sign_off().',
  removed_at: 'Soft delete: the row is hidden, not erased.',
};
