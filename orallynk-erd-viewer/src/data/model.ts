import raw from './schema.json';
import { columnNotes, descriptions, groups, junctions, logicalLinks } from './meta';

export interface Column {
  name: string;
  type: string;
  nullable: boolean;
  default?: string;
  comment?: string;
}

export interface ForeignKey {
  name: string;
  columns: string[];
  refTable: string;
  refColumns: string[];
  onDelete: string;
  onUpdate: string;
}

export interface Policy {
  name: string;
  cmd: string;
  using: string | null;
  check: string | null;
}

export interface Catalog {
  area: string | null;
  scope: string;
  tier: string;
  module: string;
  patient_column: string | null;
  owner_column: string | null;
  note: string | null;
}

export interface Table {
  name: string;
  rls: boolean;
  external?: boolean;
  pk: string[];
  uniques: string[][];
  columns: Column[];
  foreignKeys: ForeignKey[];
  checks: { name: string; def: string }[];
  indexes: { name: string; unique: boolean; def: string }[];
  policies: Policy[];
  triggers: string[];
  catalog: Catalog | null;
  group: string;
  description: string;
}

export type Cardinality = '1:1' | '1:N';

export interface Relation {
  id: string;
  kind: 'fk' | 'logical';
  child: string;
  childColumns: string[];
  parent: string;
  parentColumns: string[];
  cardinality: Cardinality;
  optional: boolean;
  onDelete?: string;
  onUpdate?: string;
  why?: string;
  tenancy: boolean;
}

export interface SchemaFunction {
  name: string;
  args: string;
  returns: string;
  security_definer: boolean;
}

const groupOf = new Map(groups.flatMap((g) => g.tables.map((t) => [t, g.id])));

export const tables: Table[] = (raw.tables as Omit<Table, 'group' | 'description'>[]).map((t) => ({
  ...t,
  group: groupOf.get(t.name) ?? 'compliance',
  description: descriptions[t.name] ?? '',
}));

export const tableByName = new Map(tables.map((t) => [t.name, t]));
// pgcrypto lands in public on plain Postgres (Supabase keeps it in extensions), so it is not app code.
const pgcrypto =
  /^(armor|crypt|dearmor|decrypt|decrypt_iv|digest|encrypt|encrypt_iv|gen_random_bytes|gen_random_uuid|gen_salt|hmac|pgp_.*)$/;
export const functions = (raw.functions as SchemaFunction[]).filter((f) => !pgcrypto.test(f.name));
export const areas = raw.areas as { area: string; label: string; sort: number }[];
export const roleDefaults = raw.roleDefaults as { role: string; area: string; level: string }[];

const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((c) => b.includes(c));

function fkCardinality(t: Table, cols: string[]): Cardinality {
  return [t.pk, ...t.uniques].some((k) => sameSet(k, cols)) ? '1:1' : '1:N';
}

export const relations: Relation[] = [
  ...tables.flatMap((t) =>
    t.foreignKeys.map((fk) => ({
      id: `${t.name}.${fk.name}`,
      kind: 'fk' as const,
      child: t.name,
      childColumns: fk.columns,
      parent: fk.refTable,
      parentColumns: fk.refColumns,
      cardinality: fkCardinality(t, fk.columns),
      optional: fk.columns.some((c) => t.columns.find((x) => x.name === c)?.nullable),
      onDelete: fk.onDelete,
      onUpdate: fk.onUpdate,
      tenancy:
        fk.columns.length === 1 &&
        (fk.refTable === 'orgs' || fk.refTable === 'branches') &&
        /^(org_id|branch_id)$/.test(fk.columns[0]),
    }))
  ),
  ...logicalLinks.map((l) => ({
    id: `${l.from}.${l.fromColumns.join('_')}->${l.to}`,
    kind: 'logical' as const,
    child: l.from,
    childColumns: l.fromColumns,
    parent: l.to,
    parentColumns: l.toColumns,
    cardinality: (l.oneToOne ? '1:1' : '1:N') as Cardinality,
    optional: Boolean(l.optional),
    why: l.why,
    tenancy: false,
  })),
];

export { groups, junctions, columnNotes };

export const shortType = (type: string) =>
  type
    .replace('timestamp with time zone', 'timestamptz')
    .replace('timestamp without time zone', 'timestamp')
    .replace('character varying', 'varchar');

// The column a relation's line should attach to: skip the shared org_id of composite keys.
export function anchorColumn(cols: string[]) {
  const c = cols.find((x) => x !== 'org_id') ?? cols[0];
  return c.startsWith('doc.') ? 'doc' : c;
}

export function isFkColumn(t: Table, col: string) {
  return relations.some(
    (r) => r.child === t.name && r.childColumns.some((c) => c === col || (col === 'doc' && c.startsWith('doc.')))
  );
}
