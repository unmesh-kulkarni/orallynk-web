import { useState } from 'react';
import { groups, tables } from '../data/model';

interface Props {
  selected: string | null;
  onSelect: (name: string) => void;
  visibleGroups: Set<string>;
  onToggleGroup: (id: string) => void;
}

export function Sidebar({ selected, onSelect, visibleGroups, onToggleGroup }: Props) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const matches = (name: string) => {
    if (!q) return true;
    const t = tables.find((x) => x.name === name)!;
    return name.includes(q) || t.columns.some((c) => c.name.includes(q)) || t.description.toLowerCase().includes(q);
  };
  return (
    <aside className="flex h-full w-72 shrink-0 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="border-b border-slate-200 p-3 dark:border-slate-800">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search tables, columns, purpose…"
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-900"
        />
        <p className="mt-2 text-xs text-slate-500">
          {tables.length} tables · click a group's dot to hide it on the diagram
        </p>
      </div>
      <nav className="flex-1 overflow-y-auto p-2">
        {groups.map((g) => {
          const list = g.tables.filter(matches);
          if (!list.length) return null;
          const on = visibleGroups.has(g.id);
          return (
            <div key={g.id} className="mb-3">
              <div className="flex items-center gap-2 px-2 py-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <button
                  title={on ? 'Hide on diagram' : 'Show on diagram'}
                  onClick={() => onToggleGroup(g.id)}
                  className="h-3 w-3 rounded-full border-2"
                  style={{ borderColor: g.color, background: on ? g.color : 'transparent' }}
                />
                {g.label}
                <span className="ml-auto font-normal">{list.length}</span>
              </div>
              {list.map((name) => (
                <button
                  key={name}
                  onClick={() => onSelect(name)}
                  className={`block w-full truncate rounded px-3 py-1 text-left font-mono text-[13px] ${
                    selected === name
                      ? 'bg-amber-100 font-semibold text-amber-900 dark:bg-amber-900/40 dark:text-amber-100'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  } ${on ? '' : 'opacity-50'}`}
                >
                  {name}
                </button>
              ))}
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
