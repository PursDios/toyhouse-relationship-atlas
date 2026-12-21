import type { CharacterNode, RelationshipEdge } from '../../types/graph.ts';
import { CLUSTER_SPECS, getClusterKey } from './clusters.ts';
import type { ClusterBadge } from './types.ts';

export function getNodeRadius(char: CharacterNode, degree: number): number {
  if (char.external) {
    return Math.round(Math.min(26, 17 + Math.sqrt(degree) * 3));
  }
  return Math.round(
    Math.min(44, (char.isMain ? 25 : 19) + Math.sqrt(degree) * 5.2)
  );
}

function angleDiff(a: number, b: number): number {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d);
}

function assignRingSmart(
  list: CharacterNode[],
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  desiredAngles: Map<string, number>,
  positions: Map<string, { x: number; y: number }>,
  startAngle = -Math.PI / 2
) {
  if (list.length === 0) return;
  if (list.length === 1) {
    positions.set(list[0].id, { x: cx, y: cy });
    return;
  }
  if (list.length === 2) {
    // Orient pair along their desired vector if present
    const a0 = desiredAngles.get(list[0].id);
    const a1 = desiredAngles.get(list[1].id);
    if (a0 !== undefined || a1 !== undefined) {
      const base = a0 ?? (a1! + Math.PI);
      positions.set(list[0].id, {
        x: cx + Math.cos(base) * rx * 0.56,
        y: cy + Math.sin(base) * ry * 0.56,
      });
      positions.set(list[1].id, {
        x: cx - Math.cos(base) * rx * 0.56,
        y: cy - Math.sin(base) * ry * 0.56,
      });
    } else {
      positions.set(list[0].id, { x: cx - rx * 0.56, y: cy });
      positions.set(list[1].id, { x: cx + rx * 0.56, y: cy });
    }
    return;
  }

  const slotAngles = Array.from(
    { length: list.length },
    (_, i) => startAngle + (i / list.length) * Math.PI * 2
  );
  const used = new Set<number>();

  // Assign nodes with strong cross-cluster pull first to the slot closest to their target vector
  const withPull = list.filter((c) => desiredAngles.has(c.id));
  const withoutPull = list.filter((c) => !desiredAngles.has(c.id));

  withPull.sort((a, b) => a.id.localeCompare(b.id));
  for (const c of withPull) {
    const target = desiredAngles.get(c.id)!;
    let bestIdx = -1;
    let bestDist = Infinity;
    for (let i = 0; i < slotAngles.length; i++) {
      if (used.has(i)) continue;
      const d = angleDiff(slotAngles[i], target);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    if (bestIdx >= 0) {
      used.add(bestIdx);
      const ang = slotAngles[bestIdx];
      positions.set(c.id, { x: cx + Math.cos(ang) * rx, y: cy + Math.sin(ang) * ry });
    }
  }

  const freeSlots = slotAngles.filter((_, i) => !used.has(i));
  withoutPull.forEach((c, idx) => {
    const ang = freeSlots[idx] ?? startAngle;
    positions.set(c.id, { x: cx + Math.cos(ang) * rx, y: cy + Math.sin(ang) * ry });
  });
}

export function computeClusteredPositions(
  chars: CharacterNode[],
  relationships: RelationshipEdge[],
  degrees: Map<string, number>
): { positions: Map<string, { x: number; y: number }>; badges: ClusterBadge[] } {
  const positions = new Map<string, { x: number; y: number }>();
  const badges: ClusterBadge[] = [];

  const buckets = new Map<string, CharacterNode[]>();
  const charCluster = new Map<string, string>();
  for (const c of chars) {
    const key = getClusterKey(c);
    charCluster.set(c.id, key);
    const list = buckets.get(key) ?? [];
    list.push(c);
    buckets.set(key, list);
  }

  // Compute each character's average direction vector toward neighbors in OTHER clusters
  const crossVectors = new Map<string, { dx: number; dy: number; count: number }>();
  for (const r of relationships) {
    const ckA = charCluster.get(r.source);
    const ckB = charCluster.get(r.target);
    if (!ckA || !ckB || ckA === ckB) continue;
    const sA = CLUSTER_SPECS[ckA];
    const sB = CLUSTER_SPECS[ckB];
    if (!sA || !sB) continue;
    const vx = sB.x - sA.x;
    const vy = sB.y - sA.y;
    const len = Math.hypot(vx, vy) || 1;
    const ux = vx / len;
    const uy = vy / len;

    const va = crossVectors.get(r.source) ?? { dx: 0, dy: 0, count: 0 };
    va.dx += ux;
    va.dy += uy;
    va.count += 1;
    crossVectors.set(r.source, va);

    const vb = crossVectors.get(r.target) ?? { dx: 0, dy: 0, count: 0 };
    vb.dx -= ux;
    vb.dy -= uy;
    vb.count += 1;
    crossVectors.set(r.target, vb);
  }

  const desiredAngles = new Map<string, number>();
  for (const [id, v] of crossVectors.entries()) {
    if (Math.hypot(v.dx, v.dy) > 0.05) {
      desiredAngles.set(id, Math.atan2(v.dy, v.dx));
    }
  }

  for (const [key, list] of buckets.entries()) {
    const spec = CLUSTER_SPECS[key];
    if (!spec) continue;
    badges.push({ ...spec });

    if (list.length > 10) {
      // Concentric double rings: place cross-cluster connectors on OUTER ring facing their neighbors
      const sorted = [...list].sort((a, b) => {
        const crossA = crossVectors.get(a.id)?.count ?? 0;
        const crossB = crossVectors.get(b.id)?.count ?? 0;
        if (crossB !== crossA) return crossB - crossA;
        return (degrees.get(b.id) ?? 0) - (degrees.get(a.id) ?? 0);
      });
      const outerCount = Math.max(8, Math.ceil(sorted.length * 0.6));
      const outer = sorted.slice(0, outerCount);
      const inner = sorted.slice(outerCount);

      assignRingSmart(
        outer,
        spec.x,
        spec.y,
        spec.rx * 0.78,
        spec.ry * 0.76,
        desiredAngles,
        positions,
        -Math.PI / 2
      );
      assignRingSmart(
        inner,
        spec.x,
        spec.y,
        spec.rx * 0.37,
        spec.ry * 0.36,
        desiredAngles,
        positions,
        -Math.PI / 2 + Math.PI / Math.max(inner.length, 1)
      );
    } else {
      assignRingSmart(
        list,
        spec.x,
        spec.y,
        spec.rx * 0.66,
        spec.ry * 0.62,
        desiredAngles,
        positions,
        -Math.PI / 2
      );
    }
  }

  return { positions, badges };
}

// Swap axes on tall screens so the wide cluster map fills a phone instead of shrinking to a strip.
export function clusteredLayout(
  chars: CharacterNode[],
  relationships: RelationshipEdge[],
  degrees: Map<string, number>,
  portrait: boolean
) {
  const out = computeClusteredPositions(chars, relationships, degrees);
  if (!portrait) return out;
  for (const p of out.positions.values()) [p.x, p.y] = [p.y, p.x];
  return {
    positions: out.positions,
    badges: out.badges.map((b) => ({ ...b, x: b.y, y: b.x, rx: b.ry, ry: b.rx })),
  };
}
