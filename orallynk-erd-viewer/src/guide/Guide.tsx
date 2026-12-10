import type { ReactNode } from 'react';
import { groups, junctions, relations, tableByName } from '../data/model';
import { cascadeText, sentence } from './text';
import { TableLink } from './TableLink';

export function Guide({ onSelect }: { onSelect: (name: string) => void }) {
  const fkCount = relations.filter((r) => r.kind === 'fk').length;
  const logicalCount = relations.length - fkCount;
  return (
    <div className="h-full overflow-y-auto">
      <article className="mx-auto max-w-4xl space-y-10 px-6 py-10 text-[15px] leading-relaxed text-slate-700 dark:text-slate-300">
        <header>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Association & relationship guide</h1>
          <p className="mt-3">
            Every connection between the {tableByName.size - 1} tables in <code>public</code> (and Supabase's{' '}
            <code>auth.users</code>), in plain English. {fkCount} links are real foreign keys enforced by Postgres.{' '}
            {logicalCount} more are enforced by the app and row level security without a foreign key; they are marked{' '}
            <Tag>no FK</Tag>. Click a table name to open it on the diagram.
          </p>
        </header>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">The shape of the data</h2>
          <ol className="list-decimal space-y-2 pl-6">
            <li>
              <b>One login, many clinics.</b> <TableLink name="auth.users" onSelect={onSelect} /> →{' '}
              <TableLink name="people" onSelect={onSelect} /> (1:1) is the OralLynk ID. A person joins any number of{' '}
              <TableLink name="orgs" onSelect={onSelect} /> through{' '}
              <TableLink name="affiliations" onSelect={onSelect} />, and a clinic has many{' '}
              <TableLink name="branches" onSelect={onSelect} />.
            </li>
            <li>
              <b>The clinic is the tenant.</b> Almost every table has <code>org_id → orgs</code> with{' '}
              <code>ON DELETE CASCADE</code>, and most records also have <code>branch_id → branches</code> with{' '}
              <code>ON DELETE RESTRICT</code>, so a branch with records cannot be deleted. Row level security on every
              table checks the reader's live affiliation to that clinic and branch. These links are hidden on the
              diagram by default to keep it readable.
            </li>
            <li>
              <b>Keys are scoped to the clinic.</b> Record tables use a composite primary key <code>(org_id, id)</code>,
              and links between them are composite too (for example{' '}
              <code>stock_moves (org_id, branch_id, item_id) → stock_items</code>), so a row can never point into
              another clinic.
            </li>
            <li>
              <b>The patient chart hangs off the OPD number.</b> Clinical tables store the patient's OPD number in{' '}
              <code>opd_no</code>, which is <code>patients.id</code>. There is no foreign key: the app writes it and{' '}
              <code>authz_allow()</code> uses it to decide who may see the row. Plans, visits, payments and lab orders
              also name a plan inside their JSON <code>doc</code> (<code>plan_id</code>).
            </li>
            <li>
              <b>Who did it.</b> <code>created_by</code> on records is forced to the signed-in user by the{' '}
              <code>a0_created_by</code> trigger and decides "own" access. It is not a foreign key. Actor columns on
              identity tables (<code>ended_by</code>, <code>set_by</code>, …) are foreign keys to <code>people</code>{' '}
              with <code>ON DELETE SET NULL</code>, so history survives a deleted account.
            </li>
          </ol>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Many-to-many relationships (junction tables)
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {junctions.map((j) => (
              <div key={j.table} className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
                <div className="text-sm">
                  <code>{j.between[0]}</code> ⇄ <code>{j.between[1]}</code> <Tag>M:N</Tag>
                </div>
                <div className="mt-1">
                  via <TableLink name={j.table} onSelect={onSelect} />
                </div>
                <p className="mt-1 text-sm">{j.why}</p>
              </div>
            ))}
          </div>
        </section>

        {groups.map((g) => (
          <section key={g.id} className="space-y-4">
            <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900 dark:text-white">
              <span className="h-3 w-3 rounded-full" style={{ background: g.color }} />
              {g.label}
            </h2>
            <p>{g.summary}</p>
            {g.tables.map((name) => {
              const t = tableByName.get(name)!;
              const own = relations.filter((r) => r.child === name && !r.tenancy);
              const tenancy = relations.filter((r) => r.child === name && r.tenancy);
              const children = relations.filter((r) => r.parent === name);
              return (
                <div key={name} className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
                  <h3 className="text-base">
                    <TableLink name={name} onSelect={onSelect} />
                  </h3>
                  <p className="mt-1 text-sm">{t.description}</p>
                  {own.length > 0 && (
                    <ul className="mt-3 space-y-2 text-sm">
                      {own.map((r) => (
                        <li key={r.id} className="border-l-2 pl-3" style={{ borderColor: g.color }}>
                          <code>{name}</code> connects to <TableLink name={r.parent} onSelect={onSelect} /> via{' '}
                          <code>{r.childColumns.join(', ')}</code> → <code>{r.parentColumns.join(', ')}</code>{' '}
                          {r.kind === 'logical' && <Tag>no FK</Tag>} because{' '}
                          {sentence(r).charAt(0).toLowerCase() + sentence(r).slice(1)}
                          {r.kind === 'fk' && <span className="block text-xs text-slate-500">{cascadeText(r)}</span>}
                        </li>
                      ))}
                    </ul>
                  )}
                  {tenancy.length > 0 && (
                    <p className="mt-2 text-xs text-slate-500">
                      Tenancy:{' '}
                      {tenancy.map((r) => `${r.childColumns[0]} → ${r.parent} (ON DELETE ${r.onDelete})`).join(' · ')}
                    </p>
                  )}
                  {children.length > 0 && (
                    <p className="mt-2 text-xs text-slate-500">
                      Parent of:{' '}
                      {children.map((r, i) => (
                        <span key={r.id}>
                          {i > 0 && ', '}
                          <TableLink name={r.child} onSelect={onSelect} /> ({r.childColumns.join(', ')})
                        </span>
                      ))}
                    </p>
                  )}
                </div>
              );
            })}
          </section>
        ))}
      </article>
    </div>
  );
}

const Tag = ({ children }: { children: ReactNode }) => (
  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
    {children}
  </span>
);
