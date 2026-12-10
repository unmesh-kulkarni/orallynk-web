import { useState } from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import { groups } from './data/model';
import { ErdCanvas } from './erd/ErdCanvas';
import { Sidebar } from './explorer/Sidebar';
import { TableDetail } from './explorer/TableDetail';
import { Guide } from './guide/Guide';
import { Architecture } from './architecture/Architecture';

const tabs = [
  ['erd', 'ERD & tables'],
  ['guide', 'Relationship guide'],
  ['arch', 'System design'],
] as const;
type Tab = (typeof tabs)[number][0];

export default function App() {
  const [tab, setTab] = useState<Tab>('erd');
  const [selected, setSelected] = useState<string | null>(null);
  const [visibleGroups, setVisibleGroups] = useState(() => new Set(groups.map((g) => g.id)));

  const open = (name: string | null) => {
    if (name) {
      const g = groups.find((x) => x.tables.includes(name));
      if (g && !visibleGroups.has(g.id)) setVisibleGroups(new Set([...visibleGroups, g.id]));
      setTab('erd');
    }
    setSelected(name);
  };
  const toggleGroup = (id: string) => {
    const next = new Set(visibleGroups);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setVisibleGroups(next);
  };

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-6 border-b border-slate-200 bg-white px-5 py-2.5 dark:border-slate-800 dark:bg-slate-950">
        <div>
          <div className="text-base font-bold">OralLynk database</div>
          <div className="text-[11px] text-slate-500">
            Supabase Postgres 17 · reverse-engineered from vijaywnirmal/orallynk migrations
          </div>
        </div>
        <nav className="flex gap-1">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                tab === id
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>
      <main className="min-h-0 flex-1">
        {tab === 'erd' && (
          <div className="flex h-full">
            <Sidebar selected={selected} onSelect={open} visibleGroups={visibleGroups} onToggleGroup={toggleGroup} />
            <div className="min-w-0 flex-1">
              <ReactFlowProvider>
                <ErdCanvas selected={selected} onSelect={open} visibleGroups={visibleGroups} />
              </ReactFlowProvider>
            </div>
            {selected && <TableDetail name={selected} onSelect={open} onClose={() => setSelected(null)} />}
          </div>
        )}
        {tab === 'guide' && <Guide onSelect={open} />}
        {tab === 'arch' && <Architecture />}
      </main>
    </div>
  );
}
