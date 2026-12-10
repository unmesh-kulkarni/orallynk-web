import { BaseEdge, EdgeLabelRenderer, getSmoothStepPath, type Edge, type EdgeProps } from '@xyflow/react';
import type { Relation } from '../data/model';

export type RelationEdgeType = Edge<{ relation: Relation; hi: boolean; dim: boolean }, 'relation'>;

const NORMAL = '#94a3b8';
const HI = '#f59e0b';

export function RelationEdge(props: EdgeProps<RelationEdgeType>) {
  const { sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data } = props;
  const [path, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    borderRadius: 12,
    offset: 28,
  });
  const r = data!.relation;
  const suffix = data!.hi ? '-hi' : '';
  const childEnd = r.cardinality === '1:1' ? 'one' : 'many';
  const parentEnd = r.optional ? 'zero-one' : 'one';
  return (
    <>
      <BaseEdge
        id={props.id}
        path={path}
        markerStart={`url(#m-${childEnd}${suffix})`}
        markerEnd={`url(#m-${parentEnd}${suffix})`}
        style={{
          stroke: data!.hi ? HI : NORMAL,
          strokeWidth: data!.hi ? 2.5 : 1.25,
          strokeDasharray: r.kind === 'logical' ? '6 4' : undefined,
          opacity: data!.dim ? 0.12 : 1,
        }}
      />
      {data!.hi && (
        <EdgeLabelRenderer>
          <div
            className="nodrag nopan pointer-events-none absolute rounded bg-amber-500 px-1.5 py-0.5 text-[11px] font-bold tracking-wide text-white shadow"
            style={{ transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)` }}
          >
            {r.cardinality === '1:1' ? '1:1' : '1:N'}
            {r.kind === 'logical' ? ' (app)' : ''}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

// Crow's-foot ends drawn for marker-end (pointing into the table); auto-start-reverse flips them at the start.
function markerSet(color: string, suffix: string) {
  const common = {
    viewBox: '0 0 24 24',
    markerWidth: 24,
    markerHeight: 24,
    refX: 23,
    refY: 12,
    orient: 'auto-start-reverse',
    markerUnits: 'userSpaceOnUse',
  } as const;
  return (
    <>
      <marker id={`m-many${suffix}`} {...common}>
        <path d="M6 12 L23 3 M6 12 L23 21 M6 12 L23 12" stroke={color} strokeWidth="1.6" fill="none" />
      </marker>
      <marker id={`m-one${suffix}`} {...common}>
        <path d="M12 4 L12 20 M17 4 L17 20" stroke={color} strokeWidth="1.6" fill="none" />
      </marker>
      <marker id={`m-zero-one${suffix}`} {...common}>
        <circle cx="8" cy="12" r="4" stroke={color} strokeWidth="1.6" fill="white" />
        <path d="M17 4 L17 20" stroke={color} strokeWidth="1.6" fill="none" />
      </marker>
    </>
  );
}

export function CrowsFootMarkers() {
  return (
    <svg className="absolute h-0 w-0" aria-hidden>
      <defs>
        {markerSet(NORMAL, '')}
        {markerSet(HI, '-hi')}
      </defs>
    </svg>
  );
}
