import { useEffect, useState } from 'react';
import { Background, Controls, MiniMap, ReactFlow, useNodesState, useReactFlow, type Node } from '@xyflow/react';
import { anchorColumn, groups, relations, tables } from '../data/model';
import { computeLayout, NODE_WIDTH } from './layout';
import { GroupNode, TableNode, type GroupNodeType, type TableNodeType } from './TableNode';
import { CrowsFootMarkers, RelationEdge, type RelationEdgeType } from './RelationEdge';

const nodeTypes = { table: TableNode, 'group-bg': GroupNode };
const edgeTypes = { relation: RelationEdge };

const { positions, boxes } = computeLayout();

function initialNodes(): Node[] {
  const bg: GroupNodeType[] = boxes.map((b) => {
    const g = groups.find((x) => x.id === b.id)!;
    return {
      id: `group:${b.id}`,
      type: 'group-bg',
      position: { x: b.x, y: b.y },
      data: { label: g.label, color: g.color, width: b.width, height: b.height },
      draggable: false,
      selectable: false,
      zIndex: -1,
    };
  });
  const tn: TableNodeType[] = tables.map((t) => ({
    id: t.name,
    type: 'table',
    position: positions[t.name],
    data: { name: t.name, dim: false, selected: false, related: new Set() },
  }));
  return [...bg, ...tn];
}

interface Props {
  selected: string | null;
  onSelect: (name: string | null) => void;
  visibleGroups: Set<string>;
}

export function ErdCanvas({ selected, onSelect, visibleGroups }: Props) {
  const [nodes, , onNodesChange] = useNodesState(initialNodes());
  const [showTenancy, setShowTenancy] = useState(false);
  const [showLogical, setShowLogical] = useState(true);
  const flow = useReactFlow();

  useEffect(() => {
    if (!selected) return;
    // Frame the table with everything it links to (org/branch links included only when shown).
    const ids = new Set([selected]);
    for (const r of relations) {
      if (r.tenancy && !showTenancy) continue;
      if (r.child === selected) ids.add(r.parent);
      if (r.parent === selected) ids.add(r.child);
    }
    // Wait a frame so React Flow has measured the canvas after the detail panel opened.
    const frame = requestAnimationFrame(() =>
      flow.fitView({ nodes: [...ids].map((id) => ({ id })), padding: '60px', maxZoom: 1, duration: 500 })
    );
    return () => cancelAnimationFrame(frame);
  }, [selected, flow, showTenancy]);

  const pos = new Map(nodes.map((n) => [n.id, n.position]));
  const visible = relations.filter(
    (r) =>
      pos.has(r.parent) &&
      visibleGroups.has(tables.find((t) => t.name === r.child)!.group) &&
      visibleGroups.has(tables.find((t) => t.name === r.parent)!.group) &&
      (showLogical || r.kind === 'fk') &&
      (showTenancy || !r.tenancy || r.child === selected)
  );
  const touching = visible.filter((r) => selected && (r.child === selected || r.parent === selected));
  const neighbours = new Set(touching.flatMap((r) => [r.child, r.parent]));
  const relatedCols = new Map<string, Set<string>>();
  for (const r of touching) {
    for (const [t, cols] of [
      [r.child, r.childColumns],
      [r.parent, r.parentColumns],
    ] as const) {
      const set = relatedCols.get(t) ?? new Set<string>();
      cols.forEach((c) => set.add(c.startsWith('doc.') ? 'doc' : c));
      relatedCols.set(t, set);
    }
  }

  const shownNodes = nodes
    .filter((n) => {
      if (n.type === 'group-bg') return visibleGroups.has(n.id.slice(6));
      return visibleGroups.has(tables.find((t) => t.name === n.id)!.group);
    })
    .map((n) =>
      n.type === 'table'
        ? {
            ...n,
            data: {
              ...n.data,
              selected: n.id === selected,
              dim: Boolean(selected) && !neighbours.has(n.id) && n.id !== selected,
              related: relatedCols.get(n.id) ?? new Set(),
            },
          }
        : n
    );

  const edges: RelationEdgeType[] = visible.map((r) => {
    const c = pos.get(r.child)!;
    const p = pos.get(r.parent)!;
    const dx = p.x - c.x;
    const [cs, ps] = Math.abs(dx) < NODE_WIDTH ? ['r', 'r'] : dx > 0 ? ['r', 'l'] : ['l', 'r'];
    const hi = touching.includes(r);
    return {
      id: r.id,
      type: 'relation',
      source: r.child,
      target: r.parent,
      sourceHandle: `s-${cs}-${anchorColumn(r.childColumns)}`,
      targetHandle: `t-${ps}-${anchorColumn(r.parentColumns)}`,
      data: { relation: r, hi, dim: Boolean(selected) && !hi },
      zIndex: hi ? 10 : 0,
      selectable: false,
    };
  });

  return (
    <div className="relative flex h-full w-full flex-col">
      <CrowsFootMarkers />
      <div className="flex items-center gap-4 border-b border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-800 dark:bg-slate-950">
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={showLogical} onChange={(e) => setShowLogical(e.target.checked)} />
          App-enforced links (dashed)
        </label>
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={showTenancy} onChange={(e) => setShowTenancy(e.target.checked)} />
          Every org_id / branch_id link
        </label>
        <button
          className="rounded bg-slate-100 px-2 py-1 hover:bg-slate-200 dark:bg-slate-800"
          onClick={() => flow.fitView({ padding: 0.05, duration: 400 })}
        >
          Fit whole diagram
        </button>
        <details className="relative ml-auto">
          <summary className="cursor-pointer select-none rounded px-2 py-1 hover:bg-slate-100 dark:hover:bg-slate-800">
            Legend
          </summary>
          <div className="absolute right-0 z-10 mt-1 w-72 rounded-lg border border-slate-200 bg-white p-3 shadow-lg dark:border-slate-700 dark:bg-slate-900">
            <Legend />
          </div>
        </details>
      </div>
      <div className="min-h-0 flex-1">
        <ReactFlow
          nodes={shownNodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onNodesChange={onNodesChange}
          onNodeClick={(_, n) => n.type === 'table' && onSelect(n.id)}
          onPaneClick={() => onSelect(null)}
          nodesConnectable={false}
          fitView
          fitViewOptions={{ padding: 0.05 }}
          minZoom={0.05}
          maxZoom={2}
          onlyRenderVisibleElements
          proOptions={{ hideAttribution: true }}
        >
          <Background gap={24} />
          <Controls />
          <MiniMap
            pannable
            zoomable
            nodeColor={(n) =>
              n.type === 'group-bg'
                ? 'transparent'
                : (groups.find((g) => g.id === tables.find((t) => t.name === n.id)?.group)?.color ?? '#999')
            }
          />
        </ReactFlow>
      </div>
    </div>
  );
}

function Legend() {
  return (
    <div className="space-y-1 text-slate-600 dark:border-slate-700 dark:text-slate-300">
      <div className="flex items-center gap-2">
        <svg width="56" height="16">
          <line
            x1="0"
            y1="8"
            x2="56"
            y2="8"
            stroke="#94a3b8"
            strokeWidth="1.5"
            markerStart="url(#m-many)"
            markerEnd="url(#m-one)"
          />
        </svg>
        many ─ exactly one (1:N)
      </div>
      <div className="flex items-center gap-2">
        <svg width="56" height="16">
          <line
            x1="0"
            y1="8"
            x2="56"
            y2="8"
            stroke="#94a3b8"
            strokeWidth="1.5"
            markerStart="url(#m-many)"
            markerEnd="url(#m-zero-one)"
          />
        </svg>
        many ─ zero or one
      </div>
      <div className="flex items-center gap-2">
        <svg width="56" height="16">
          <line
            x1="0"
            y1="8"
            x2="56"
            y2="8"
            stroke="#94a3b8"
            strokeWidth="1.5"
            markerStart="url(#m-one)"
            markerEnd="url(#m-one)"
          />
        </svg>
        one ─ one (1:1)
      </div>
      <div className="flex items-center gap-2">
        <svg width="56" height="16">
          <line x1="0" y1="8" x2="56" y2="8" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="6 4" />
        </svg>
        no FK, enforced by the app
      </div>
      <p className="max-w-56 pt-1 text-[11px]">
        M:N relationships go through a junction table (e.g. people ⇄ orgs via affiliations). Hidden org/branch links
        still show for the selected table.
      </p>
    </div>
  );
}
