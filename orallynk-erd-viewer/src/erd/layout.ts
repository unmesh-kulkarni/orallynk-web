import { groups, tableByName } from '../data/model';

export const NODE_WIDTH = 280;
export const HEADER = 40;
export const ROW = 22;
const GAP_Y = 36;
const GAP_X = 90;
const PAD = 40;
const GROUP_GAP = 140;
const LABEL = 44;

export const nodeHeight = (table: string) => HEADER + (tableByName.get(table)?.columns.length ?? 0) * ROW + 8;

// Groups placed in two bands so related domains sit next to each other; each group stacks its tables into
// as many sub-columns as needed to keep it no taller than MAX_H. Positions are exact, so nothing overlaps.
const bands = [
  ['access', 'identity', 'clinical', 'schedule'],
  ['staff', 'setup', 'money', 'inventory', 'compliance'],
];
const MAX_H = 1500;

export interface GroupBox {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export function computeLayout() {
  const positions: Record<string, { x: number; y: number }> = {};
  const boxes: GroupBox[] = [];
  let bandY = 0;
  for (const band of bands) {
    let x = 0;
    let bandH = 0;
    for (const gid of band) {
      const group = groups.find((g) => g.id === gid)!;
      const cols: string[][] = [[]];
      let h = 0;
      for (const t of group.tables) {
        const th = nodeHeight(t);
        if (h + th > MAX_H && cols[cols.length - 1].length) {
          cols.push([]);
          h = 0;
        }
        cols[cols.length - 1].push(t);
        h += th + GAP_Y;
      }
      let maxH = 0;
      cols.forEach((col, ci) => {
        let y = bandY + PAD + LABEL;
        for (const t of col) {
          positions[t] = { x: x + PAD + ci * (NODE_WIDTH + GAP_X), y };
          y += nodeHeight(t) + GAP_Y;
        }
        maxH = Math.max(maxH, y - bandY - GAP_Y + PAD);
      });
      const width = PAD * 2 + cols.length * NODE_WIDTH + (cols.length - 1) * GAP_X;
      boxes.push({ id: gid, x, y: bandY, width, height: maxH });
      x += width + GROUP_GAP;
      bandH = Math.max(bandH, maxH);
    }
    bandY += bandH + GROUP_GAP;
  }
  return { positions, boxes };
}
