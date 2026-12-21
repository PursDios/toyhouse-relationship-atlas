import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type Simulation,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from 'd3-force';
import { select } from 'd3-selection';
import { zoom, zoomIdentity, type ZoomBehavior } from 'd3-zoom';
import { Focus, Maximize2, Minus, Plus, RotateCcw } from 'lucide-react';
import {
  RELATIONSHIP_ORDER,
  RELATIONSHIP_TYPES,
  UNIVERSES,
  getInitials,
} from '../data/constants';
import type {
  CharacterNode,
  LayoutMode,
  RelationshipEdge,
  UniverseId,
} from '../types/graph';

interface SimNode extends SimulationNodeDatum {
  id: string;
  data: CharacterNode;
  radius: number;
  x: number;
  y: number;
  fx?: number | null;
  fy?: number | null;
}

interface SimLink extends SimulationLinkDatum<SimNode> {
  id: string;
  data: RelationshipEdge;
  sourceId: string;
  targetId: string;
}

export interface CameraRequest {
  type: 'fit' | 'focus-node' | 'zoom-in' | 'zoom-out' | 'reset';
  nodeId?: string;
  nonce: number;
}

interface GraphCanvasProps {
  characters: CharacterNode[];
  relationships: RelationshipEdge[];
  layoutMode: LayoutMode;
  showLabels: boolean;
  selectedCharacterId: string | null;
  selectedEdgeId: string | null;
  focusCharacterId: string | null;
  cameraRequest: CameraRequest | null;
  onSelectCharacter: (id: string | null) => void;
  onSelectEdge: (id: string | null) => void;
  onResetLayout: () => void;
}

interface ClusterBadge {
  key: string;
  label: string;
  sublabel?: string;
  x: number;
  y: number;
  rx: number;
  ry: number;
  color: string;
}

interface ClusterSpec {
  key: string;
  label: string;
  sublabel?: string;
  x: number;
  y: number;
  rx: number;
  ry: number;
  color: string;
}

const CLUSTER_SPECS: Record<string, ClusterSpec> = {
  ashworths: {
    key: 'ashworths',
    label: 'The Ashworths',
    sublabel: 'Lumina',
    x: -760,
    y: -360,
    rx: 250,
    ry: 205,
    color: UNIVERSES['tales-of-lumina'].color,
  },
  ruwood: {
    key: 'ruwood',
    label: 'Ruwood',
    sublabel: 'Lumina',
    x: -110,
    y: -390,
    rx: 295,
    ry: 235,
    color: UNIVERSES['tales-of-lumina'].color,
  },
  mamoor: {
    key: 'mamoor',
    label: 'Mamoor',
    sublabel: 'Lumina',
    x: 500,
    y: -380,
    rx: 220,
    ry: 185,
    color: UNIVERSES['tales-of-lumina'].color,
  },
  highstreet: {
    key: 'highstreet',
    label: 'Highstreet',
    sublabel: 'Lumina',
    x: -790,
    y: 235,
    rx: 285,
    ry: 235,
    color: UNIVERSES['tales-of-lumina'].color,
  },
  uni: {
    key: 'uni',
    label: 'Uni District',
    sublabel: 'Lumina',
    x: -60,
    y: 285,
    rx: 410,
    ry: 325,
    color: UNIVERSES['tales-of-lumina'].color,
  },
  lumina: {
    key: 'lumina',
    label: 'Lumina',
    sublabel: 'Lumina',
    x: 590,
    y: 245,
    rx: 270,
    ry: 225,
    color: UNIVERSES['tales-of-lumina'].color,
  },
  tidecrest: {
    key: 'tidecrest',
    label: 'Tidecrest',
    sublabel: 'Lumina',
    x: -680,
    y: 790,
    rx: 220,
    ry: 175,
    color: UNIVERSES['tales-of-lumina'].color,
  },
  birdcage: {
    key: 'birdcage',
    label: 'BirdCage',
    x: 1140,
    y: -375,
    rx: 265,
    ry: 220,
    color: UNIVERSES.birdcage.color,
  },
  comba: {
    key: 'comba',
    label: 'Comba Corporation',
    x: 1160,
    y: 205,
    rx: 225,
    ry: 180,
    color: UNIVERSES['comba-corporation'].color,
  },
  minecraft: {
    key: 'minecraft',
    label: 'Minecraft (Windsors)',
    x: 1160,
    y: 720,
    rx: 225,
    ry: 175,
    color: UNIVERSES.minecraft.color,
  },
  fantasy: {
    key: 'fantasy',
    label: 'Fantasy World',
    x: 560,
    y: 860,
    rx: 325,
    ry: 250,
    color: UNIVERSES['fantasy-world'].color,
  },
  dnd: {
    key: 'dnd',
    label: 'Dungeons & Dragons',
    x: -60,
    y: 940,
    rx: 245,
    ry: 185,
    color: UNIVERSES.dnd.color,
  },
  plushii: {
    key: 'plushii',
    label: 'Plushii Pile',
    x: -1190,
    y: 790,
    rx: 220,
    ry: 175,
    color: UNIVERSES['plushii-pile'].color,
  },
  unsorted: {
    key: 'unsorted',
    label: 'Unsorted / Misc',
    x: -1280,
    y: 235,
    rx: 215,
    ry: 175,
    color: UNIVERSES.unsorted.color,
  },
};

function getClusterKey(char: CharacterNode): string {
  if (char.universe === 'tales-of-lumina') {
    if (char.group === 'The Ashworths') return 'ashworths';
    if (char.group === 'Ruwood') return 'ruwood';
    if (char.group === 'Mamoor') return 'mamoor';
    if (char.group === 'Highstreet') return 'highstreet';
    if (char.group === 'Lumina') return 'lumina';
    if (char.group === 'Tidecrest') return 'tidecrest';
    return 'uni';
  }
  if (char.universe === 'birdcage') return 'birdcage';
  if (char.universe === 'comba-corporation') return 'comba';
  if (char.universe === 'minecraft') return 'minecraft';
  if (char.universe === 'fantasy-world') return 'fantasy';
  if (char.universe === 'dnd') return 'dnd';
  if (char.universe === 'plushii-pile') return 'plushii';
  return 'unsorted';
}

function getNodeRadius(char: CharacterNode, degree: number): number {
  if (char.external) {
    return Math.round(Math.min(26, 17 + Math.sqrt(degree) * 3));
  }
  return Math.round(
    Math.min(44, (char.isMain ? 25 : 19) + Math.sqrt(degree) * 5.2)
  );
}

function getForceTarget(char: CharacterNode): { x: number; y: number } {
  const spec = CLUSTER_SPECS[getClusterKey(char)];
  return spec ? { x: spec.x, y: spec.y } : UNIVERSES[char.universe].center;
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

function computeClusteredPositions(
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

interface CurvedEdgeGeometry {
  path: string;
  labelX: number;
  labelY: number;
}

function pointToQuadMidDistance(
  sx: number,
  sy: number,
  mx: number,
  my: number,
  tx: number,
  ty: number,
  px: number,
  py: number
): number {
  let minD = Infinity;
  for (let i = 1; i <= 5; i++) {
    const t = i / 6;
    const inv = 1 - t;
    const x = inv * inv * sx + 2 * inv * t * mx + t * t * tx;
    const y = inv * inv * sy + 2 * inv * t * my + t * t * ty;
    const d = Math.hypot(x - px, y - py);
    if (d < minD) minD = d;
  }
  return minD;
}

function buildCurvedEdge(
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  sr: number,
  tr: number,
  baseOffset: number,
  isParallel: boolean,
  labelT: number,
  directed: boolean,
  sourceId: string,
  targetId: string,
  allNodes: SimNode[]
): CurvedEdgeGeometry {
  const dx = tx - sx;
  const dy = ty - sy;
  const dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist;
  const uy = dy / dist;
  const nx = -uy;
  const ny = ux;

  let chosenOffset = baseOffset;

  // Obstacle-dodging curve adjustment for single (non-parallel) edges
  if (!isParallel && dist > 110) {
    const evalClearance = (offset: number) => {
      const mx = (sx + tx) / 2 + nx * offset;
      const my = (sy + ty) / 2 + ny * offset;
      let minClear = Infinity;
      for (const n of allNodes) {
        if (n.id === sourceId || n.id === targetId) continue;
        const d = pointToQuadMidDistance(sx, sy, mx, my, tx, ty, n.x, n.y);
        const clear = d - (n.radius + 32);
        if (clear < minClear) minClear = clear;
      }
      return minClear;
    };

    if (evalClearance(0) < 0) {
      const candidates = [58, -58, 102, -102, 148, -148];
      let bestOffset = 0;
      let bestClear = evalClearance(0);
      for (const c of candidates) {
        const clear = evalClearance(c);
        if (clear >= 0) {
          bestOffset = c;
          break;
        }
        if (clear > bestClear) {
          bestClear = clear;
          bestOffset = c;
        }
      }
      chosenOffset = bestOffset;
    }
  }

  const mx = (sx + tx) / 2 + nx * chosenOffset;
  const my = (sy + ty) / 2 + ny * chosenOffset;

  const sdX = mx - sx;
  const sdY = my - sy;
  const sdLen = Math.hypot(sdX, sdY) || 1;
  const x1 = sx + (sdX / sdLen) * (sr + 3);
  const y1 = sy + (sdY / sdLen) * (sr + 3);

  const tdX = tx - mx;
  const tdY = ty - my;
  const tdLen = Math.hypot(tdX, tdY) || 1;
  const endPad = directed ? tr + 8 : tr + 3;
  const x2 = tx - (tdX / tdLen) * endPad;
  const y2 = ty - (tdY / tdLen) * endPad;

  const invT = 1 - labelT;
  const lx = invT * invT * x1 + 2 * invT * labelT * mx + labelT * labelT * x2;
  const ly = invT * invT * y1 + 2 * invT * labelT * my + labelT * labelT * y2;

  return {
    path: `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`,
    labelX: lx,
    labelY: ly,
  };
}

// Swap axes on tall screens so the wide cluster map fills a phone instead of shrinking to a strip.
function clusteredLayout(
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

const PORTRAIT_QUERY = '(orientation: portrait)';

export const GraphCanvas: React.FC<GraphCanvasProps> = ({
  characters,
  relationships,
  layoutMode,
  showLabels,
  selectedCharacterId,
  selectedEdgeId,
  focusCharacterId,
  cameraRequest,
  onSelectCharacter,
  onSelectEdge,
  onResetLayout,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const gRef = useRef<SVGGElement | null>(null);
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const simRef = useRef<Simulation<SimNode, SimLink> | null>(null);

  const posCacheRef = useRef<
    Map<string, { x: number; y: number; fx?: number | null; fy?: number | null }>
  >(new Map());
  const prevLayoutRef = useRef<LayoutMode>(layoutMode);
  const [portrait, setPortrait] = useState(() => window.matchMedia(PORTRAIT_QUERY).matches);
  const prevPortraitRef = useRef(portrait);
  useEffect(() => {
    const mq = window.matchMedia(PORTRAIT_QUERY);
    const onChange = () => setPortrait(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  const hasAutoFitRef = useRef(false);

  const [renderNodes, setRenderNodes] = useState<SimNode[]>([]);
  const [renderLinks, setRenderLinks] = useState<SimLink[]>([]);
  const [clusterBadges, setClusterBadges] = useState<ClusterBadge[]>([]);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null);
  const [brokenAvatars, setBrokenAvatars] = useState<Set<string>>(() => new Set());
  const [transformStr, setTransformStr] = useState('translate(0,0) scale(1)');
  const [zoomK, setZoomK] = useState(1);
  const [isDragging, setIsDragging] = useState(false);

  const dragStateRef = useRef<{
    nodeId: string;
    startClientX: number;
    startClientY: number;
    moved: boolean;
    offsetX: number;
    offsetY: number;
  } | null>(null);
  const lastTransformRef = useRef(zoomIdentity);
  const animFrameRef = useRef<number | null>(null);

  const cancelCameraAnimation = useCallback(() => {
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
  }, []);

  const applyTransform = useCallback(
    (target: ReturnType<typeof zoomIdentity.translate>, duration = 0) => {
      if (!svgRef.current || !zoomRef.current) return;
      cancelCameraAnimation();
      const svgSel = select(svgRef.current);
      const z = zoomRef.current;
      if (duration <= 0) {
        svgSel.call(z.transform, target);
        return;
      }
      const from = lastTransformRef.current;
      const startTime = performance.now();
      const step = (now: number) => {
        const raw = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - raw, 3);
        const x = from.x + (target.x - from.x) * eased;
        const y = from.y + (target.y - from.y) * eased;
        const k = from.k + (target.k - from.k) * eased;
        svgSel.call(z.transform, zoomIdentity.translate(x, y).scale(k));
        if (raw < 1) {
          animFrameRef.current = requestAnimationFrame(step);
        } else {
          animFrameRef.current = null;
        }
      };
      animFrameRef.current = requestAnimationFrame(step);
    },
    [cancelCameraAnimation]
  );

  const applyZoomFactor = useCallback(
    (factor: number, duration = 220) => {
      if (!containerRef.current) return;
      const { width, height } = containerRef.current.getBoundingClientRect();
      const from = lastTransformRef.current;
      const nextK = Math.min(3.2, Math.max(0.06, from.k * factor));
      const cx = width / 2;
      const cy = height / 2;
      const worldX = (cx - from.x) / from.k;
      const worldY = (cy - from.y) / from.k;
      const nextX = cx - worldX * nextK;
      const nextY = cy - worldY * nextK;
      applyTransform(zoomIdentity.translate(nextX, nextY).scale(nextK), duration);
    },
    [applyTransform]
  );

  useEffect(() => cancelCameraAnimation, [cancelCameraAnimation]);

  const degreeMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of characters) map.set(c.id, 0);
    for (const r of relationships) {
      map.set(r.source, (map.get(r.source) ?? 0) + 1);
      map.set(r.target, (map.get(r.target) ?? 0) + 1);
    }
    return map;
  }, [characters, relationships]);

  // Parallel/reciprocal curve separation + staggered label positions
  const edgeCurveMeta = useMemo(() => {
    const groups = new Map<string, RelationshipEdge[]>();
    for (const r of relationships) {
      const a = r.source < r.target ? r.source : r.target;
      const b = r.source < r.target ? r.target : r.source;
      const key = `${a}__${b}`;
      const list = groups.get(key) ?? [];
      list.push(r);
      groups.set(key, list);
    }

    const meta = new Map<
      string,
      { offset: number; canonicalFlip: number; isParallel: boolean; labelT: number }
    >();
    for (const [key, list] of groups.entries()) {
      const [canonA] = key.split('__');
      const count = list.length;
      list.sort((x, y) => x.id.localeCompare(y.id));
      list.forEach((edge, idx) => {
        const flip = edge.source === canonA ? 1 : -1;
        if (count === 1) {
          meta.set(edge.id, { offset: 0, canonicalFlip: flip, isParallel: false, labelT: 0.5 });
        } else {
          const step = 56;
          const centered = (idx - (count - 1) / 2) * step;
          const labelT = idx % 2 === 0 ? 0.42 : 0.58;
          meta.set(edge.id, {
            offset: centered === 0 ? step * 0.65 : centered,
            canonicalFlip: flip,
            isParallel: true,
            labelT,
          });
        }
      });
    }
    return meta;
  }, [relationships]);

  useEffect(() => {
    if (!svgRef.current) return;
    const svgSel = select(svgRef.current);
    const z = zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.06, 3.2])
      .filter((event) => {
        if (dragStateRef.current) return false;
        if (
          event.type === 'mousedown' &&
          (event.target as Element)?.closest?.('[data-node="true"]')
        ) {
          return false;
        }
        if (event.type === 'wheel') return true;
        return !event.ctrlKey && !event.button;
      })
      .on('zoom', (event) => {
        lastTransformRef.current = event.transform;
        setTransformStr(event.transform.toString());
        setZoomK(event.transform.k);
      });

    svgSel.call(z);
    svgSel.on('dblclick.zoom', null);
    zoomRef.current = z;

    return () => {
      svgSel.on('.zoom', null);
    };
  }, []);

  const fitNodesToView = useCallback(
    (nodes: SimNode[], duration = 450) => {
      if (!svgRef.current || !containerRef.current || !zoomRef.current || nodes.length === 0) {
        return;
      }
      const { width, height } = containerRef.current.getBoundingClientRect();
      if (width === 0 || height === 0) return;

      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;

      for (const n of nodes) {
        const pad = n.radius + 54;
        minX = Math.min(minX, n.x - pad);
        maxX = Math.max(maxX, n.x + pad);
        minY = Math.min(minY, n.y - pad);
        maxY = Math.max(maxY, n.y + pad);
      }

      const graphW = Math.max(maxX - minX, 160);
      const graphH = Math.max(maxY - minY, 160);
      const narrow = width < 640;
      const topMargin = narrow ? 112 : 124;
      const bottomMargin = narrow ? 64 : 88;
      const sideMargin = narrow ? 16 : 48;
      const availW = Math.max(width - sideMargin * 2, 160);
      const availH = Math.max(height - topMargin - bottomMargin, 160);

      const scale = Math.min(1.2, Math.max(0.06, Math.min(availW / graphW, availH / graphH)));
      const centerX = (minX + maxX) / 2;
      const centerY = (minY + maxY) / 2;
      const tx = width / 2 - centerX * scale;
      const ty = topMargin + availH / 2 - centerY * scale;

      applyTransform(zoomIdentity.translate(tx, ty).scale(scale), duration);
    },
    [applyTransform]
  );

  const focusSingleNode = useCallback(
    (nodeId: string) => {
      if (!svgRef.current || !containerRef.current || !zoomRef.current) return;
      const pos = posCacheRef.current.get(nodeId);
      if (!pos) return;
      const { width, height } = containerRef.current.getBoundingClientRect();
      const scale = Math.max(lastTransformRef.current.k, 0.92);
      const mobile = width < 640;
      const tx = (mobile ? width : width - 380) / 2 - pos.x * scale;
      const ty = (mobile ? (height * 0.33 + 62) / 2 : height / 2 + 12) - pos.y * scale;
      applyTransform(zoomIdentity.translate(tx, ty).scale(scale), 480);
    },
    [applyTransform]
  );

  useEffect(() => {
    if (simRef.current) {
      simRef.current.stop();
      simRef.current = null;
    }

    const layoutSwitched =
      prevLayoutRef.current !== layoutMode || prevPortraitRef.current !== portrait;
    prevLayoutRef.current = layoutMode;
    prevPortraitRef.current = portrait;

    if (layoutMode === 'clustered') {
      const { positions, badges } = clusteredLayout(
        characters,
        relationships,
        degreeMap,
        portrait
      );
      setClusterBadges(badges);

      const nextNodes: SimNode[] = characters.map((char, idx) => {
        const radius = getNodeRadius(char, degreeMap.get(char.id) ?? 0);
        const existing = posCacheRef.current.get(char.id);
        const target = positions.get(char.id) ?? {
          x: (idx % 6) * 110 - 250,
          y: Math.floor(idx / 6) * 110,
        };
        const x = !layoutSwitched && existing?.fx != null ? existing.fx : target.x;
        const y = !layoutSwitched && existing?.fy != null ? existing.fy : target.y;
        const fx = !layoutSwitched ? existing?.fx ?? null : null;
        const fy = !layoutSwitched ? existing?.fy ?? null : null;
        posCacheRef.current.set(char.id, { x, y, fx, fy });
        return { id: char.id, data: char, radius, x, y, fx, fy };
      });

      const nodeById = new Map(nextNodes.map((n) => [n.id, n]));
      const nextLinks: SimLink[] = relationships
        .filter((r) => nodeById.has(r.source) && nodeById.has(r.target))
        .map((r) => ({
          id: r.id,
          data: r,
          sourceId: r.source,
          targetId: r.target,
          source: nodeById.get(r.source)!,
          target: nodeById.get(r.target)!,
        }));

      setRenderNodes(nextNodes);
      setRenderLinks(nextLinks);
      if (layoutSwitched || !hasAutoFitRef.current) {
        hasAutoFitRef.current = true;
        requestAnimationFrame(() => fitNodesToView(nextNodes, 420));
      }
      return;
    }

    // Force layout with generous spacing & hub-scaled repulsion
    setClusterBadges([]);
    const { positions: seedPositions } = computeClusteredPositions(
      characters,
      relationships,
      degreeMap
    );

    const simNodes: SimNode[] = characters.map((char, idx) => {
      const radius = getNodeRadius(char, degreeMap.get(char.id) ?? 0);
      const cached = posCacheRef.current.get(char.id);
      const seed = seedPositions.get(char.id) ?? {
        x: Math.cos(idx * 0.9) * 260,
        y: Math.sin(idx * 0.9) * 260,
      };
      const x = !layoutSwitched && cached ? cached.x : seed.x;
      const y = !layoutSwitched && cached ? cached.y : seed.y;
      const fx = !layoutSwitched && cached ? cached.fx ?? null : null;
      const fy = !layoutSwitched && cached ? cached.fy ?? null : null;
      return { id: char.id, data: char, radius, x, y, fx, fy };
    });

    const nodeById = new Map(simNodes.map((n) => [n.id, n]));
    const simLinks: SimLink[] = relationships
      .filter((r) => nodeById.has(r.source) && nodeById.has(r.target))
      .map((r) => ({
        id: r.id,
        data: r,
        sourceId: r.source,
        targetId: r.target,
        source: r.source,
        target: r.target,
      }));

    const simulation = forceSimulation<SimNode>(simNodes)
      .force(
        'link',
        forceLink<SimNode, SimLink>(simLinks)
          .id((d) => d.id)
          .distance((l) => {
            if (l.data.type === 'romantic' || l.data.type === 'family') return 165;
            if (l.data.type === 'found_family' || l.data.type === 'friendship') return 182;
            if (l.data.type === 'shared_group') return 220;
            return 195;
          })
          .strength((l) => (l.data.type === 'shared_group' ? 0.22 : 0.42))
      )
      .force(
        'charge',
        forceManyBody<SimNode>().strength((d) => -(680 + d.radius * 11))
      )
      .force(
        'collide',
        forceCollide<SimNode>()
          .radius((d) => d.radius + 48)
          .iterations(4)
      )
      .force(
        'x',
        forceX<SimNode>((d) => getForceTarget(d.data).x).strength(0.085)
      )
      .force(
        'y',
        forceY<SimNode>((d) => getForceTarget(d.data).y).strength(0.085)
      )
      .alpha(layoutSwitched || !hasAutoFitRef.current ? 0.95 : 0.35)
      .alphaDecay(0.032);

    if (layoutSwitched || !hasAutoFitRef.current) {
      for (let i = 0; i < 190; i++) {
        simulation.tick();
      }
      for (const n of simNodes) {
        posCacheRef.current.set(n.id, { x: n.x, y: n.y, fx: n.fx, fy: n.fy });
      }
      setRenderNodes([...simNodes]);
      setRenderLinks([...simLinks]);
      hasAutoFitRef.current = true;
      requestAnimationFrame(() => fitNodesToView(simNodes, layoutSwitched ? 420 : 0));
    }

    simulation.on('tick', () => {
      for (const n of simNodes) {
        posCacheRef.current.set(n.id, { x: n.x, y: n.y, fx: n.fx, fy: n.fy });
      }
      setRenderNodes([...simNodes]);
      setRenderLinks([...simLinks]);
    });

    simRef.current = simulation;

    return () => {
      simulation.stop();
    };
  }, [characters, relationships, layoutMode, degreeMap, fitNodesToView, portrait]);

  useEffect(() => {
    if (!cameraRequest || !svgRef.current || !zoomRef.current) return;
    if (cameraRequest.type === 'fit') {
      fitNodesToView(renderNodes, 420);
    } else if (cameraRequest.type === 'zoom-in') {
      applyZoomFactor(1.3, 240);
    } else if (cameraRequest.type === 'zoom-out') {
      applyZoomFactor(1 / 1.3, 240);
    } else if (cameraRequest.type === 'focus-node' && cameraRequest.nodeId) {
      focusSingleNode(cameraRequest.nodeId);
    } else if (cameraRequest.type === 'reset') {
      posCacheRef.current.clear();
      hasAutoFitRef.current = false;
      const { positions } = clusteredLayout(
        characters,
        relationships,
        degreeMap,
        layoutMode === 'clustered' && portrait
      );
      if (layoutMode === 'clustered') {
        const nextNodes = renderNodes.map((n) => {
          const p = positions.get(n.id) ?? { x: n.x, y: n.y };
          posCacheRef.current.set(n.id, { x: p.x, y: p.y, fx: null, fy: null });
          return { ...n, x: p.x, y: p.y, fx: null, fy: null };
        });
        setRenderNodes(nextNodes);
        requestAnimationFrame(() => fitNodesToView(nextNodes, 420));
      } else if (simRef.current) {
        for (const n of simRef.current.nodes()) {
          const p = positions.get(n.id) ?? { x: 0, y: 0 };
          n.fx = null;
          n.fy = null;
          n.x = p.x;
          n.y = p.y;
          posCacheRef.current.set(n.id, { x: p.x, y: p.y, fx: null, fy: null });
        }
        simRef.current.alpha(1).restart();
        setTimeout(() => fitNodesToView(simRef.current?.nodes() ?? [], 450), 260);
      }
      hasAutoFitRef.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraRequest]);

  const prevFocusRef = useRef<string | null>(null);
  useEffect(() => {
    if (prevFocusRef.current !== focusCharacterId) {
      prevFocusRef.current = focusCharacterId;
      setTimeout(() => {
        if (renderNodes.length > 0) fitNodesToView(renderNodes, 420);
      }, 120);
    }
  }, [focusCharacterId, renderNodes, fitNodesToView]);

  const handleNodePointerDown = useCallback(
    (e: React.PointerEvent<SVGGElement>, node: SimNode) => {
      e.stopPropagation();
      if (!svgRef.current || e.button !== 0) return;
      const svgRect = svgRef.current.getBoundingClientRect();
      const t = lastTransformRef.current;
      const pointerGraphX = (e.clientX - svgRect.left - t.x) / t.k;
      const pointerGraphY = (e.clientY - svgRect.top - t.y) / t.k;
      dragStateRef.current = {
        nodeId: node.id,
        startClientX: e.clientX,
        startClientY: e.clientY,
        moved: false,
        offsetX: node.x - pointerGraphX,
        offsetY: node.y - pointerGraphY,
      };
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
      setIsDragging(true);
    },
    []
  );

  const handleSvgPointerMove = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      const drag = dragStateRef.current;
      if (!drag || !svgRef.current) return;
      const dist = Math.hypot(
        e.clientX - drag.startClientX,
        e.clientY - drag.startClientY
      );
      if (dist > 4) drag.moved = true;
      if (!drag.moved) return;

      const svgRect = svgRef.current.getBoundingClientRect();
      const t = lastTransformRef.current;
      const gx = (e.clientX - svgRect.left - t.x) / t.k + drag.offsetX;
      const gy = (e.clientY - svgRect.top - t.y) / t.k + drag.offsetY;

      posCacheRef.current.set(drag.nodeId, { x: gx, y: gy, fx: gx, fy: gy });

      if (layoutMode === 'force' && simRef.current) {
        const simNode = simRef.current.nodes().find((n) => n.id === drag.nodeId);
        if (simNode) {
          simNode.fx = gx;
          simNode.fy = gy;
          simNode.x = gx;
          simNode.y = gy;
          simRef.current.alphaTarget(0.18).restart();
        }
      } else {
        setRenderNodes((prev) =>
          prev.map((n) =>
            n.id === drag.nodeId ? { ...n, x: gx, y: gy, fx: gx, fy: gy } : n
          )
        );
      }
    },
    [layoutMode]
  );

  // Preserve the current view unless the opening dossier would cover the selection.
  const selectPortrait = useCallback((id: string) => {
    onSelectCharacter(id);
    const pos = posCacheRef.current.get(id);
    const canvas = containerRef.current;
    if (!pos || !canvas) return;
    const { width, height } = canvas.getBoundingClientRect();
    const t = lastTransformRef.current;
    const x = t.x + pos.x * t.k;
    const y = t.y + pos.y * t.k;
    const mobile = width < 640;
    if (x < 85 || x > width - (mobile ? 85 : 465) ||
        y < 132 || y > (mobile ? height * 0.33 - 70 : height - 116)) {
      focusSingleNode(id);
    }
  }, [onSelectCharacter, focusSingleNode]);

  const handleSvgPointerUp = useCallback(() => {
    const drag = dragStateRef.current;
    if (!drag) return;
    if (layoutMode === 'force' && simRef.current) {
      simRef.current.alphaTarget(0);
    }
    if (!drag.moved) {
      selectPortrait(drag.nodeId);
    }
    dragStateRef.current = null;
    setIsDragging(false);
  }, [layoutMode, selectPortrait]);

  const activeNodeId = hoveredNodeId ?? selectedCharacterId;
  const activeEdgeId = hoveredEdgeId ?? selectedEdgeId;

  const { highlightedNodes, highlightedEdges } = useMemo(() => {
    const hNodes = new Set<string>();
    const hEdges = new Set<string>();

    if (activeEdgeId) {
      const edge = renderLinks.find((l) => l.id === activeEdgeId);
      if (edge) {
        hEdges.add(edge.id);
        hNodes.add(edge.sourceId);
        hNodes.add(edge.targetId);
        for (const other of renderLinks) {
          if (other.sourceId === edge.targetId && other.targetId === edge.sourceId) {
            hEdges.add(other.id);
          }
        }
      }
    } else if (activeNodeId) {
      hNodes.add(activeNodeId);
      for (const l of renderLinks) {
        if (l.sourceId === activeNodeId || l.targetId === activeNodeId) {
          hEdges.add(l.id);
          hNodes.add(l.sourceId);
          hNodes.add(l.targetId);
        }
      }
    }
    return { highlightedNodes: hNodes, highlightedEdges: hEdges };
  }, [activeNodeId, activeEdgeId, renderLinks]);

  const hasSpotlight = Boolean(activeNodeId || activeEdgeId);
  const nodeLookup = useMemo(() => {
    const map = new Map<string, SimNode>();
    for (const n of renderNodes) map.set(n.id, n);
    return map;
  }, [renderNodes]);

  // Precompute all curved edge geometries once per tick so paths & top-layer labels stay aligned
  const computedEdges = useMemo(() => {
    return renderLinks
      .map((link) => {
        const s = nodeLookup.get(link.sourceId);
        const t = nodeLookup.get(link.targetId);
        if (!s || !t) return null;
        const relMeta = RELATIONSHIP_TYPES[link.data.type];
        const meta = edgeCurveMeta.get(link.id) ?? {
          offset: 0,
          canonicalFlip: 1,
          isParallel: false,
          labelT: 0.5,
        };
        const geom = buildCurvedEdge(
          s.x,
          s.y,
          t.x,
          t.y,
          s.radius,
          t.radius,
          meta.offset * meta.canonicalFlip,
          meta.isParallel,
          meta.labelT,
          link.data.directed,
          link.sourceId,
          link.targetId,
          renderNodes
        );
        const isHighlighted = highlightedEdges.has(link.id);
        const isSelected = selectedEdgeId === link.id;
        const isHovered = hoveredEdgeId === link.id;
        const crossCluster =
          layoutMode === 'clustered' && getClusterKey(s.data) !== getClusterKey(t.data);
        const opacity = hasSpotlight
          ? isHighlighted
            ? 1
            : 0.1
          : crossCluster
            ? 0.2
            : link.data.type === 'shared_group'
              ? 0.5
              : 0.82;
        const shouldShowLabel =
          showLabels || isSelected || isHovered || (hasSpotlight && isHighlighted);
        return {
          link,
          relMeta,
          geom,
          isHighlighted,
          isSelected,
          isHovered,
          opacity,
          shouldShowLabel,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [
    renderLinks,
    nodeLookup,
    edgeCurveMeta,
    renderNodes,
    highlightedEdges,
    selectedEdgeId,
    hoveredEdgeId,
    hasSpotlight,
    showLabels,
    layoutMode,
  ]);

  const selectedNode = selectedCharacterId ? nodeLookup.get(selectedCharacterId) : null;
  const selectedRadius = selectedNode ? selectedNode.radius * zoomK : 0;
  const ringRadius = selectedRadius + (zoomK < 0.65 ? 7 : 11);
  const nameOffset = ringRadius + (zoomK < 0.65 ? 14 : 18);
  // Keep the selected name clear of the original relationship annotations.
  const crowdedBelow = selectedNode && computedEdges.some(({ geom, shouldShowLabel }) =>
    shouldShowLabel && Math.abs((geom.labelX - selectedNode.x) * zoomK) < 130 &&
    Math.abs((geom.labelY - selectedNode.y) * zoomK - nameOffset) < 22
  );
  const selectedNameY = crowdedBelow ? -nameOffset : nameOffset;
  // Labels are drawn above the portraits. Reserve the selected portrait and name
  // in screen pixels, even while the map is zoomed out.
  function coversSelection(x: number, y: number, halfWidth: number, halfHeight: number) {
    if (!selectedNode) return false;
    const dx = Math.abs(x - selectedNode.x) * zoomK - halfWidth;
    const dy = (y - selectedNode.y) * zoomK;
    const onRing = dx < ringRadius + 3 && Math.abs(dy) < ringRadius + halfHeight + 3;
    const nameWidth = selectedNode.data.name.length * (zoomK < 0.65 ? 3.6 : 4.8);
    return onRing || (dx < nameWidth && Math.abs(dy - selectedNameY) < 11 + halfHeight);
  }

  const labelScale = Math.min(Math.max(1, 0.9 / zoomK), 6);
  const edgeLabelScale = Math.min(Math.max(1, 0.65 / zoomK), 5);
  const badgeScale = Math.min(Math.max(1, 0.75 / zoomK), 2.6);

  const triggerLocalZoom = (mode: 'fit' | 'in' | 'out') => {
    if (mode === 'fit') fitNodesToView(renderNodes, 400);
    if (mode === 'in') applyZoomFactor(1.3, 220);
    if (mode === 'out') applyZoomFactor(1 / 1.3, 220);
  };

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden atlas-canvas-bg select-none"
    >
      <svg
        ref={svgRef}
        className={`h-full w-full touch-none ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        onWheel={cancelCameraAnimation}
        onPointerDown={cancelCameraAnimation}
        onPointerMove={handleSvgPointerMove}
        onPointerUp={handleSvgPointerUp}
        onPointerCancel={handleSvgPointerUp}
        onClick={(e) => {
          if (
            e.target === svgRef.current ||
            (e.target as Element).getAttribute('data-bg') === 'true'
          ) {
            onSelectCharacter(null);
            onSelectEdge(null);
          }
        }}
      >
        <defs>
          {RELATIONSHIP_ORDER.map((type) => {
            const meta = RELATIONSHIP_TYPES[type];
            return (
              <marker
                key={type}
                id={`arrow-${type}`}
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="6.5"
                markerHeight="6.5"
                orient="auto"
              >
                <path d="M 0 1.2 L 9 5 L 0 8.8 L 2.2 5 Z" fill={meta.color} />
              </marker>
            );
          })}

          {Object.keys(UNIVERSES).map((uId) => {
            const u = UNIVERSES[uId as UniverseId];
            return (
              <radialGradient key={uId} id={`glow-${uId}`}>
                <stop offset="0%" stopColor={u.color} stopOpacity="0.45" />
                <stop offset="60%" stopColor={u.color} stopOpacity="0.12" />
                <stop offset="100%" stopColor={u.color} stopOpacity="0" />
              </radialGradient>
            );
          })}

          {renderNodes.map((n) => (
            <clipPath key={`clip-${n.id}`} id={`clip-${n.id}`}>
              <circle cx="0" cy="0" r={n.radius - 2.5} />
            </clipPath>
          ))}
        </defs>

        <g ref={gRef} transform={transformStr}>
          {/* Cluster islands in Clustered mode */}
          {layoutMode === 'clustered' && (
            <g className="pointer-events-none">
              {clusterBadges.map((b) => (
                <g key={b.key} transform={`translate(${b.x}, ${b.y})`}>
                  <ellipse
                    rx={b.rx}
                    ry={b.ry}
                    fill={b.color}
                    fillOpacity="0.035"
                    stroke={b.color}
                    strokeOpacity="0.22"
                    strokeWidth="1.4"
                    strokeDasharray="7 7"
                  />
                  <g transform={`translate(0, ${-b.ry - 8}) scale(${badgeScale})`}>
                  <text
                    y={b.sublabel ? -14 : 0}
                    textAnchor="middle"
                    fill={b.color}
                    fillOpacity="0.92"
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: '13.5px',
                      letterSpacing: '0.16em',
                      fontWeight: 700,
                    }}
                  >
                    {b.label.toUpperCase()}
                  </text>
                  {b.sublabel && (
                    <text
                      y={0}
                      textAnchor="middle"
                      fill="#94a3b8"
                      fillOpacity="0.65"
                      style={{
                        fontSize: '10px',
                        letterSpacing: '0.12em',
                      }}
                    >
                      {b.sublabel.toUpperCase()}
                    </text>
                  )}
                  </g>
                </g>
              ))}
            </g>
          )}

          {/* Layer 1: Relationship Edges */}
          <g>
            {computedEdges.map(({ link, relMeta, geom, isHighlighted, isSelected, isHovered, opacity }) => {
              const strokeW = isSelected
                ? 3.4
                : isHovered || isHighlighted
                  ? 2.7
                  : 1.85;
              return (
                <g
                  key={link.id}
                  style={{ opacity, transition: 'opacity 180ms ease' }}
                >
                  <path
                    d={geom.path}
                    fill="none"
                    stroke={relMeta.color}
                    strokeWidth={strokeW}
                    strokeDasharray={relMeta.strokeDasharray}
                    strokeLinecap="round"
                    markerEnd={
                      link.data.directed ? `url(#arrow-${link.data.type})` : undefined
                    }
                    className={
                      isSelected
                        ? 'selected-edge-glow pointer-events-none'
                        : 'pointer-events-none'
                    }
                  />
                  {(isSelected || isHovered) && (
                    <path
                      d={geom.path}
                      fill="none"
                      stroke={relMeta.color}
                      strokeWidth={9}
                      strokeOpacity={0.22}
                      strokeLinecap="round"
                      className="pointer-events-none"
                    />
                  )}
                  <path
                    d={geom.path}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={16}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredEdgeId(link.id)}
                    onMouseLeave={() => setHoveredEdgeId(null)}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectEdge(link.id);
                    }}
                  />
                </g>
              );
            })}
          </g>

          {/* Layer 2: Character Nodes */}
          <g>
            {renderNodes.map((node) => {
              const char = node.data;
              const uMeta = UNIVERSES[char.universe];
              const isSelected = selectedCharacterId === node.id;
              const isHovered = hoveredNodeId === node.id;
              const isFocused = focusCharacterId === node.id;
              const isHighlighted = highlightedNodes.has(node.id);
              const opacity = hasSpotlight && !isSelected && !isHighlighted ? 0.14 : 1;
              const initials = getInitials(char.name);
              const hasAvatar = Boolean(char.avatar && !brokenAvatars.has(node.id));

              return (
                <g
                  key={node.id}
                  data-node="true"
                  transform={`translate(${node.x.toFixed(1)}, ${node.y.toFixed(1)})`}
                  style={{ opacity, transition: 'opacity 180ms ease' }}
                  className="cursor-pointer outline-none"
                  tabIndex={0}
                  role="button"
                  aria-label={`${char.name}, ${uMeta.label}`}
                  onPointerDown={(e) => handleNodePointerDown(e, node)}
                  onMouseEnter={() => setHoveredNodeId(node.id)}
                  onMouseLeave={() => setHoveredNodeId(null)}
                  onFocus={() => setHoveredNodeId(node.id)}
                  onBlur={() => setHoveredNodeId(null)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      selectPortrait(node.id);
                    }
                  }}
                >
                  {(isSelected || isHovered || isFocused || char.isMain) && (
                    <circle
                      r={node.radius + (isSelected || isHovered || isFocused ? 22 : 13)}
                      fill={`url(#glow-${char.universe})`}
                      className="pointer-events-none"
                    />
                  )}

                  {char.external && (
                    <circle
                      r={node.radius + 4.5}
                      fill="none"
                      stroke={uMeta.color}
                      strokeOpacity="0.62"
                      strokeWidth="1.25"
                      strokeDasharray="3.5 3.5"
                      className="pointer-events-none"
                    />
                  )}

                  <circle
                    r={node.radius}
                    fill="#111626"
                    stroke={isSelected ? '#f2cd91' : isFocused ? '#ffffff' : uMeta.color}
                    strokeWidth={
                      isSelected || isFocused ? 3.2 : isHovered || char.isMain ? 2.6 : 1.85
                    }
                    strokeOpacity={isSelected || isHovered || char.isMain ? 1 : 0.88}
                  />

                  <circle
                    r={node.radius - 2.5}
                    fill={uMeta.color}
                    fillOpacity={char.external ? 0.16 : 0.24}
                  />
                  {!hasAvatar && (
                    <text
                      y={node.radius > 32 ? 6 : node.radius > 24 ? 5 : 4}
                      textAnchor="middle"
                      fill="#f8fafc"
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontSize:
                          node.radius > 32 ? '16px' : node.radius > 24 ? '13px' : '10px',
                        fontWeight: 700,
                        letterSpacing: '0.06em',
                      }}
                    >
                      {initials}
                    </text>
                  )}

                  {hasAvatar && (
                    <image
                      href={char.avatar}
                      x={-(node.radius - 2.5)}
                      y={-(node.radius - 2.5)}
                      width={(node.radius - 2.5) * 2}
                      height={(node.radius - 2.5) * 2}
                      preserveAspectRatio="xMidYMid slice"
                      clipPath={`url(#clip-${node.id})`}
                      onError={() => {
                        setBrokenAvatars((prev) => {
                          if (prev.has(node.id)) return prev;
                          const next = new Set(prev);
                          next.add(node.id);
                          return next;
                        });
                      }}
                    />
                  )}

                  {node.fx != null && node.fy != null && (
                    <circle
                      cx={node.radius * 0.72}
                      cy={-node.radius * 0.72}
                      r={4.5}
                      fill="#fbbf24"
                      stroke="#090b12"
                      strokeWidth={1.5}
                    />
                  )}

                </g>
              );
            })}
          </g>

          {/* Layer 2b: Name pills above every node so neighbours never cover them */}
          <g className="pointer-events-none">
            {renderNodes.map((node) => {
              const char = node.data;
              const uMeta = UNIVERSES[char.universe];
              if (selectedCharacterId === node.id) return null;
              const isHovered = hoveredNodeId === node.id;
              const isFocused = focusCharacterId === node.id;
              const isHighlighted = highlightedNodes.has(node.id);
              const displayName = char.shortName ?? char.name;
              const pillW = Math.max(displayName.length * 6.5 + 20, 58);
              const showName =
                zoomK >= 0.8 ||
                isHovered ||
                isFocused ||
                (hasSpotlight && isHighlighted) ||
                (char.isMain && !hasSpotlight && zoomK >= 0.3);
              const nameScale = zoomK >= 0.8 ? 1 : labelScale;
              const labelY = node.y + node.radius + 16 * nameScale;
              if (!showName || coversSelection(node.x, labelY, pillW * nameScale / 2, 10 * nameScale)) return null;
              return (
                <g
                  key={`name-${node.id}`}
                  transform={`translate(${node.x.toFixed(1)}, ${node.y.toFixed(1)})`}
                  style={{ opacity: hasSpotlight && !isHighlighted ? 0.14 : 1 }}
                >
                  
                  <g
                    transform={`translate(0, ${node.radius + 16 * nameScale}) scale(${nameScale})`}
                    className="pointer-events-none"
                  >
                    <rect
                      x={-pillW / 2}
                      y={-10}
                      width={pillW}
                      height={20}
                      rx={10}
                      fill="#080c17"
                      fillOpacity={isHovered ? 0.96 : 0.9}
                      stroke={
                        isHovered ? uMeta.color : 'rgba(148,163,184,0.24)'
                      }
                      strokeWidth={0.95}
                    />
                    <text
                      y={3.8}
                      textAnchor="middle"
                      fill={
                        isHovered
                          ? '#ffffff'
                          : char.external
                            ? '#cbd5e1'
                            : '#f1f5f9'
                      }
                      style={{
                        fontSize: node.radius >= 34 ? '11.5px' : '10.5px',
                        fontWeight: char.isMain ? 600 : 500,
                      }}
                    >
                      {displayName}
                    </text>
                  </g>
                </g>
              );
            })}
          </g>

          {/* Layer 3: Dedicated Edge Annotations Layer (always crisp above lines) */}
          <g>
            {computedEdges
              .filter((e) => e.shouldShowLabel)
              .map(({ link, relMeta, geom, isSelected, isHovered, opacity }) => {
                const text =
                  link.data.label.length > 28
                    ? `${link.data.label.slice(0, 26)}…`
                    : link.data.label;
                const w = Math.max(text.length * 6.4 + 20, 48);
                if (!isHovered && !showLabels &&
                  coversSelection(geom.labelX, geom.labelY, w * edgeLabelScale / 2, 10.5 * edgeLabelScale)) {
                  return null;
                }
                return (
                  <g
                    key={`lbl-${link.id}`}
                    transform={`translate(${geom.labelX.toFixed(1)}, ${geom.labelY.toFixed(1)}) scale(${edgeLabelScale})`}
                    style={{ opacity: isSelected || isHovered ? 1 : opacity, transition: 'opacity 180ms ease' }}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredEdgeId(link.id)}
                    onMouseLeave={() => setHoveredEdgeId(null)}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectEdge(link.id);
                    }}
                  >
                    <rect
                      x={-w / 2}
                      y={-10.5}
                      width={w}
                      height={21}
                      rx={10.5}
                      fill="#080c17"
                      fillOpacity={0.94}
                      stroke={relMeta.color}
                      strokeOpacity={isSelected || isHovered ? 0.95 : 0.55}
                      strokeWidth={isSelected || isHovered ? 1.4 : 1.05}
                    />
                    <text
                      y={3.8}
                      textAnchor="middle"
                      fill={isSelected || isHovered ? '#ffffff' : '#f1f5f9'}
                      style={{
                        fontSize: '10.5px',
                        fontWeight: 600,
                        letterSpacing: '0.01em',
                      }}
                    >
                      {text}
                    </text>
                  </g>
                );
              })}
          </g>
          {selectedNode && (
            <g className="pointer-events-none" aria-hidden="true"
              transform={`translate(${selectedNode.x},${selectedNode.y}) scale(${1 / zoomK})`}>
              <circle r={selectedRadius + 3} stroke="#f2cd91" fill="none" />
              <circle r={ringRadius} stroke="#f2cd91" strokeOpacity={0.7} fill="none" />
              {Array.from({ length: 8 }, (_, i) => (
                <path key={i} d="M0 -3.5 3 0 0 3.5 -3 0Z" fill="#f2cd91"
                  transform={`rotate(${i * 45}) translate(0,${-ringRadius})`} />
              ))}
              <text textAnchor="middle" dominantBaseline="central" y={selectedNameY}
                fill="#ffdcab" stroke="#090b12" strokeWidth={5} strokeLinejoin="round" paintOrder="stroke"
                style={{ fontFamily: 'Georgia, serif', fontSize: zoomK < 0.65 ? 14 : 19 }}>
                {selectedNode.data.name}
              </text>
            </g>
          )}
        </g>
      </svg>

      {/* Empty filter state */}
      {renderNodes.length === 0 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="glass-panel rounded-2xl px-6 py-5 text-center">
            <p className="font-display text-sm tracking-widest text-slate-200 uppercase">
              No characters match these filters
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Try clearing the filters or selecting a different universe.
            </p>
          </div>
        </div>
      )}

      {/* Bottom-right camera controls */}
      <div
        className={`fixed bottom-16 right-4 z-20 flex flex-col gap-1.5 transition-[right] min-[1160px]:bottom-5 ${
          selectedCharacterId || selectedEdgeId ? 'sm:right-[410px] min-[1160px]:bottom-16' : ''
        }`}
      >
        <div className="glass-panel flex flex-col overflow-hidden rounded-xl shadow-xl">
          <button
            type="button"
            onClick={() => triggerLocalZoom('in')}
            title="Zoom in"
            className="flex h-9 w-9 items-center justify-center text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <Plus className="h-4 w-4" />
          </button>
          <div className="h-px bg-white/10" />
          <button
            type="button"
            onClick={() => triggerLocalZoom('out')}
            title="Zoom out"
            className="flex h-9 w-9 items-center justify-center text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <Minus className="h-4 w-4" />
          </button>
          <div className="h-px bg-white/10" />
          <button
            type="button"
            onClick={() => triggerLocalZoom('fit')}
            title="Fit view"
            className="flex h-9 w-9 items-center justify-center text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
          <div className="h-px bg-white/10" />
          <button
            type="button"
            onClick={onResetLayout}
            title="Reset layout & clear pinned nodes"
            className="flex h-9 w-9 items-center justify-center text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          {selectedCharacterId && (
            <>
              <div className="h-px bg-white/10" />
              <button
                type="button"
                onClick={() => focusSingleNode(selectedCharacterId)}
                title="Center on selected character"
                className="flex h-9 w-9 items-center justify-center text-amber-300 transition hover:bg-amber-400/15 hover:text-amber-200"
              >
                <Focus className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
