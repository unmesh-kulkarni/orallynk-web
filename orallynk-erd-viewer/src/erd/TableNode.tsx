import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { groups, isFkColumn, shortType, tableByName } from '../data/model';
import { HEADER, NODE_WIDTH, ROW } from './layout';

export type TableNodeData = { name: string; dim: boolean; selected: boolean; related: Set<string> };
export type TableNodeType = Node<TableNodeData, 'table'>;

const hidden = { opacity: 0, width: 6, height: 6, minWidth: 0, minHeight: 0, border: 0 };

export function TableNode({ data }: NodeProps<TableNodeType>) {
  const t = tableByName.get(data.name)!;
  const color = groups.find((g) => g.id === t.group)?.color ?? '#64748b';
  return (
    <div
      className={`rounded-lg border bg-white shadow-sm transition-opacity dark:bg-slate-900 ${
        data.selected ? 'ring-4 ring-amber-400' : ''
      } ${data.dim ? 'opacity-25' : ''}`}
      style={{ width: NODE_WIDTH, borderColor: color }}
    >
      <div
        className="flex items-center justify-between gap-2 rounded-t-lg px-3 text-white"
        style={{ height: HEADER, background: color }}
      >
        <span className="truncate font-mono text-sm font-semibold">{t.name}</span>
        <span className="flex shrink-0 gap-1 text-[10px] font-medium">
          {t.catalog && <span className="rounded bg-white/25 px-1">{t.catalog.tier}</span>}
          {t.external ? (
            <span className="rounded bg-white/25 px-1">Supabase</span>
          ) : (
            t.rls && <span className="rounded bg-white/25 px-1">RLS</span>
          )}
        </span>
      </div>
      <div className="py-1">
        {t.columns.map((c) => {
          const pk = t.pk.includes(c.name);
          const fk = isFkColumn(t, c.name);
          return (
            <div
              key={c.name}
              className={`relative flex items-center gap-1.5 px-2 font-mono text-[11.5px] ${
                data.related.has(c.name) ? 'bg-amber-100 dark:bg-amber-900/40' : ''
              }`}
              style={{ height: ROW }}
            >
              <Handle
                type="target"
                position={Position.Left}
                id={`t-l-${c.name}`}
                style={hidden}
                isConnectable={false}
              />
              <Handle
                type="source"
                position={Position.Left}
                id={`s-l-${c.name}`}
                style={hidden}
                isConnectable={false}
              />
              <span className="flex w-11 shrink-0 gap-0.5 text-[9px] font-bold">
                {pk && <span className="rounded bg-amber-500 px-1 text-white">PK</span>}
                {fk && <span className="rounded bg-sky-600 px-1 text-white">FK</span>}
              </span>
              <span className={`truncate ${pk ? 'font-semibold' : ''} text-slate-800 dark:text-slate-100`}>
                {c.name}
              </span>
              <span className="ml-auto shrink-0 text-slate-400">
                {shortType(c.type)}
                {c.nullable ? '?' : ''}
              </span>
              <Handle
                type="target"
                position={Position.Right}
                id={`t-r-${c.name}`}
                style={hidden}
                isConnectable={false}
              />
              <Handle
                type="source"
                position={Position.Right}
                id={`s-r-${c.name}`}
                style={hidden}
                isConnectable={false}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

export type GroupNodeType = Node<{ label: string; color: string; width: number; height: number }, 'group-bg'>;

export function GroupNode({ data }: NodeProps<GroupNodeType>) {
  return (
    <div
      className="rounded-2xl border-2 border-dashed"
      style={{ width: data.width, height: data.height, borderColor: data.color, background: `${data.color}0d` }}
    >
      <div className="px-5 pt-3 text-lg font-bold" style={{ color: data.color }}>
        {data.label}
      </div>
    </div>
  );
}
