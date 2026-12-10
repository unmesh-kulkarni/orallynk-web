import type { ReactNode } from 'react';
import { columnNotes, groups, isFkColumn, relations, shortType, tableByName, type Relation } from '../data/model';
import { cascadeText } from '../guide/text';
import { TableLink } from '../guide/TableLink';

const tiers: Record<string, string> = {
  S0: 'reference data',
  S1: 'clinic work',
  S2: 'personal data',
  S3: 'health data',
  S4: 'money and pay',
  S5: 'security',
};

interface Props {
  name: string;
  onSelect: (name: string) => void;
  onClose: () => void;
}

export function TableDetail({ name, onSelect, onClose }: Props) {
  const t = tableByName.get(name)!;
  const g = groups.find((x) => x.id === t.group)!;
  const out = relations.filter((r) => r.child === name);
  const inc = relations.filter((r) => r.parent === name);
  return (
    <aside className="flex h-full w-[460px] shrink-0 flex-col border-l border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <header className="flex items-start gap-3 border-b border-slate-200 p-4 dark:border-slate-800">
        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold uppercase tracking-wide" style={{ color: g.color }}>
            {g.label}
          </div>
          <h2 className="truncate font-mono text-xl font-bold">{t.name}</h2>
          <div className="mt-1 flex flex-wrap gap-1 text-[11px]">
            {t.external && <Badge>Supabase-managed</Badge>}
            {t.rls && <Badge>Row level security</Badge>}
            {t.catalog && (
              <>
                <Badge>
                  {t.catalog.tier} · {tiers[t.catalog.tier]}
                </Badge>
                <Badge>scope: {t.catalog.scope}</Badge>
                <Badge>module: {t.catalog.module}</Badge>
                {t.catalog.area && <Badge>grid area: {t.catalog.area}</Badge>}
              </>
            )}
          </div>
        </div>
        <button
          onClick={onClose}
          className="rounded px-2 text-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Close"
        >
          ×
        </button>
      </header>
      <div className="flex-1 space-y-6 overflow-y-auto p-4 text-sm">
        <p className="leading-relaxed text-slate-700 dark:text-slate-300">{t.description}</p>

        <Section title={`Columns (${t.columns.length})`}>
          <table className="w-full text-left text-xs">
            <thead className="text-slate-500">
              <tr>
                <th className="py-1 pr-2">Column</th>
                <th className="py-1 pr-2">Type</th>
                <th className="py-1">Constraints</th>
              </tr>
            </thead>
            <tbody>
              {t.columns.map((c) => {
                const uniq = t.uniques.filter((u) => u.includes(c.name));
                return (
                  <tr key={c.name} className="border-t border-slate-100 align-top dark:border-slate-800">
                    <td className="py-1.5 pr-2 font-mono font-semibold">{c.name}</td>
                    <td className="py-1.5 pr-2 font-mono text-slate-500">{shortType(c.type)}</td>
                    <td className="py-1.5">
                      <div className="flex flex-wrap gap-1">
                        {t.pk.includes(c.name) && <Key color="bg-amber-500">PK</Key>}
                        {isFkColumn(t, c.name) && <Key color="bg-sky-600">FK</Key>}
                        {uniq.length > 0 && (
                          <Key color="bg-violet-600">UNIQUE{uniq[0].length > 1 ? ` (${uniq[0].join(', ')})` : ''}</Key>
                        )}
                        <Key color={c.nullable ? 'bg-slate-400' : 'bg-slate-700'}>
                          {c.nullable ? 'NULL' : 'NOT NULL'}
                        </Key>
                      </div>
                      {c.default && (
                        <div className="mt-0.5 font-mono text-[11px] text-slate-500">default {c.default}</div>
                      )}
                      {(c.comment || columnNotes[c.name]) && (
                        <div className="mt-0.5 text-[11px] text-slate-500">{c.comment ?? columnNotes[c.name]}</div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Section>

        <Section title={`References (${out.length})`}>
          <RelList rels={out} side="parent" onSelect={onSelect} />
        </Section>
        <Section title={`Referenced by (${inc.length})`}>
          <RelList rels={inc} side="child" onSelect={onSelect} />
        </Section>

        {t.checks.length > 0 && (
          <Section title={`Check constraints (${t.checks.length})`}>
            <ul className="space-y-1">
              {t.checks.map((c) => (
                <li
                  key={c.name}
                  className="rounded bg-slate-50 p-2 font-mono text-[11px] break-words dark:bg-slate-900"
                >
                  {c.def}
                </li>
              ))}
            </ul>
          </Section>
        )}

        {t.indexes.length > 0 && (
          <Section title={`Indexes (${t.indexes.length})`}>
            <ul className="space-y-1 font-mono text-[11px]">
              {t.indexes.map((i) => (
                <li key={i.name}>
                  <span className="font-semibold">{i.name}</span>{' '}
                  {i.unique && <span className="text-violet-600">unique</span>}{' '}
                  <span className="text-slate-500">{i.def}</span>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {t.policies.length > 0 && (
          <Section title={`Row level security policies (${t.policies.length})`}>
            <ul className="space-y-1">
              {t.policies.map((p) => (
                <li key={p.name}>
                  <details className="rounded bg-slate-50 p-2 text-xs dark:bg-slate-900">
                    <summary className="cursor-pointer">
                      <span className="font-semibold">{p.cmd}</span> <span className="font-mono">{p.name}</span>
                    </summary>
                    {p.using && (
                      <pre className="mt-1 whitespace-pre-wrap font-mono text-[11px] text-slate-600 dark:text-slate-400">
                        USING {p.using}
                      </pre>
                    )}
                    {p.check && (
                      <pre className="mt-1 whitespace-pre-wrap font-mono text-[11px] text-slate-600 dark:text-slate-400">
                        WITH CHECK {p.check}
                      </pre>
                    )}
                  </details>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {t.triggers.length > 0 && (
          <Section title={`Triggers (${t.triggers.length})`}>
            <div className="flex flex-wrap gap-1 font-mono text-[11px]">
              {t.triggers.map((x) => (
                <span key={x} className="rounded bg-slate-100 px-1.5 py-0.5 dark:bg-slate-800">
                  {x}
                </span>
              ))}
            </div>
          </Section>
        )}
      </div>
    </aside>
  );
}

function RelList({
  rels,
  side,
  onSelect,
}: {
  rels: Relation[];
  side: 'parent' | 'child';
  onSelect: (n: string) => void;
}) {
  if (!rels.length) return <p className="text-xs text-slate-500">None.</p>;
  return (
    <ul className="space-y-2 text-xs">
      {rels.map((r) => (
        <li key={r.id} className="rounded border border-slate-200 p-2 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1">
            <TableLink name={side === 'parent' ? r.parent : r.child} onSelect={onSelect} />
            <span className="font-mono text-slate-500">
              ({r.childColumns.join(', ')} → {r.parentColumns.join(', ')})
            </span>
            <span className="ml-auto rounded bg-slate-100 px-1.5 font-mono font-bold dark:bg-slate-800">
              {r.cardinality}
            </span>
            {r.kind === 'logical' && (
              <span className="rounded bg-amber-100 px-1.5 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
                no FK
              </span>
            )}
          </div>
          <p className="mt-1 text-slate-600 dark:text-slate-400">{r.kind === 'fk' ? cascadeText(r) : r.why}</p>
        </li>
      ))}
    </ul>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</h3>
      {children}
    </section>
  );
}

const Badge = ({ children }: { children: ReactNode }) => (
  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
    {children}
  </span>
);

const Key = ({ color, children }: { color: string; children: ReactNode }) => (
  <span className={`rounded px-1 text-[10px] font-bold text-white ${color}`}>{children}</span>
);
