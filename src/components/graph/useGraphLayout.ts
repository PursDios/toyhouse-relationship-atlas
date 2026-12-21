import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import {
  forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY, type Simulation,
} from 'd3-force';
import type { CharacterNode, LayoutMode, RelationshipEdge } from '../../types/graph';
import { shouldFitLayout } from './camera';
import { getForceTarget } from './clusters';
import { clusteredLayout, computeClusteredPositions, getNodeRadius } from './layout';
import type { ClusterBadge, PosCache, SimLink, SimNode } from './types';

interface Options {
  characters: CharacterNode[];
  relationships: RelationshipEdge[];
  layoutMode: LayoutMode;
  portrait: boolean;
  degreeMap: Map<string, number>;
  focusCharacterId: string | null;
  posCacheRef: RefObject<PosCache>;
  scheduleFit: (nodes: SimNode[], viewIds: ReadonlySet<string>, duration: number) => void;
}

// D3's forceLink replaces id endpoints with node objects, so clustered mode (no
// simulation) resolves them up front and force mode passes ids through.
function buildLinks(
  relationships: RelationshipEdge[], nodeById: Map<string, SimNode>, resolve: boolean
): SimLink[] {
  return relationships
    .filter((r) => nodeById.has(r.source) && nodeById.has(r.target))
    .map((r) => ({
      id: r.id,
      data: r,
      sourceId: r.source,
      targetId: r.target,
      source: resolve ? nodeById.get(r.source)! : r.source,
      target: resolve ? nodeById.get(r.target)! : r.target,
    }));
}

const savePos = (cache: PosCache, n: SimNode) =>
  cache.set(n.id, { x: n.x, y: n.y, fx: n.fx, fy: n.fy });

// Owns node positions: the cache, pinned nodes, layout switching, the force
// simulation and reset. Camera moves are requested through `scheduleFit`.
export function useGraphLayout(opts: Options) {
  const {
    characters, relationships, layoutMode, portrait, degreeMap, focusCharacterId,
    posCacheRef, scheduleFit,
  } = opts;
  const simRef = useRef<Simulation<SimNode, SimLink> | null>(null);
  // Set synchronously when a layout is built, so a camera fit next frame never sees the previous layout.
  const latestNodesRef = useRef<SimNode[]>([]);
  const prevLayoutRef = useRef<LayoutMode>(layoutMode);
  const prevPortraitRef = useRef(portrait);
  const prevFocusRef = useRef<string | null>(focusCharacterId);
  const hasAutoFitRef = useRef(false);
  const [renderNodes, setRenderNodes] = useState<SimNode[]>([]);
  const [renderLinks, setRenderLinks] = useState<SimLink[]>([]);
  const [clusterBadges, setClusterBadges] = useState<ClusterBadge[]>([]);

  useEffect(() => {
    const cache = posCacheRef.current;
    const layoutSwitched =
      prevLayoutRef.current !== layoutMode || prevPortraitRef.current !== portrait;
    prevLayoutRef.current = layoutMode;
    prevPortraitRef.current = portrait;
    // Fit once, from this layout's own nodes, when the requested view changes.
    const focusChanged = prevFocusRef.current !== focusCharacterId;
    prevFocusRef.current = focusCharacterId;
    const fitNow = shouldFitLayout({
      layoutSwitched, hasAutoFit: hasAutoFitRef.current, focusChanged,
    });
    const viewIds = new Set(characters.map((c) => c.id));

    if (layoutMode === 'clustered') {
      const { positions, badges } = clusteredLayout(characters, relationships, degreeMap, portrait);
      setClusterBadges(badges);

      const nextNodes: SimNode[] = characters.map((char, idx) => {
        const radius = getNodeRadius(char, degreeMap.get(char.id) ?? 0);
        const existing = cache.get(char.id);
        const target = positions.get(char.id) ?? {
          x: (idx % 6) * 110 - 250,
          y: Math.floor(idx / 6) * 110,
        };
        const x = !layoutSwitched && existing?.fx != null ? existing.fx : target.x;
        const y = !layoutSwitched && existing?.fy != null ? existing.fy : target.y;
        const fx = !layoutSwitched ? existing?.fx ?? null : null;
        const fy = !layoutSwitched ? existing?.fy ?? null : null;
        cache.set(char.id, { x, y, fx, fy });
        return { id: char.id, data: char, radius, x, y, fx, fy };
      });

      latestNodesRef.current = nextNodes;
      setRenderNodes(nextNodes);
      setRenderLinks(buildLinks(relationships, new Map(nextNodes.map((n) => [n.id, n])), true));
      if (fitNow) {
        hasAutoFitRef.current = true;
        scheduleFit(nextNodes, viewIds, 420);
      }
      return;
    }

    // Force layout with generous spacing & hub-scaled repulsion
    setClusterBadges([]);
    const { positions: seedPositions } = computeClusteredPositions(
      characters, relationships, degreeMap
    );

    const simNodes: SimNode[] = characters.map((char, idx) => {
      const radius = getNodeRadius(char, degreeMap.get(char.id) ?? 0);
      const cached = cache.get(char.id);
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
    latestNodesRef.current = simNodes;
    const simLinks = buildLinks(relationships, new Map(simNodes.map((n) => [n.id, n])), false);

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
      .force('charge', forceManyBody<SimNode>().strength((d) => -(680 + d.radius * 11)))
      .force('collide', forceCollide<SimNode>().radius((d) => d.radius + 48).iterations(4))
      .force('x', forceX<SimNode>((d) => getForceTarget(d.data).x).strength(0.085))
      .force('y', forceY<SimNode>((d) => getForceTarget(d.data).y).strength(0.085))
      .alpha(layoutSwitched || !hasAutoFitRef.current ? 0.95 : 0.35)
      .alphaDecay(0.032);

    const publish = () => {
      for (const n of simNodes) savePos(cache, n);
      setRenderNodes([...simNodes]);
      setRenderLinks([...simLinks]);
    };

    if (fitNow) {
      for (let i = 0; i < 190; i++) simulation.tick();
      publish();
      hasAutoFitRef.current = true;
      scheduleFit(simNodes, viewIds, layoutSwitched || focusChanged ? 420 : 0);
    }

    simulation.on('tick', publish);
    simRef.current = simulation;

    return () => {
      simulation.stop();
      if (simRef.current === simulation) simRef.current = null;
    };
  }, [characters, relationships, layoutMode, degreeMap, portrait, focusCharacterId, posCacheRef, scheduleFit]);

  // Pin a dragged node where the pointer holds it.
  const moveNode = useCallback(
    (id: string, x: number, y: number) => {
      posCacheRef.current.set(id, { x, y, fx: x, fy: y });
      const sim = simRef.current;
      if (layoutMode === 'force' && sim) {
        const simNode = sim.nodes().find((n) => n.id === id);
        if (simNode) {
          simNode.fx = x;
          simNode.fy = y;
          simNode.x = x;
          simNode.y = y;
          sim.alphaTarget(0.18).restart();
        }
      } else {
        setRenderNodes((prev) =>
          (latestNodesRef.current = prev.map((n) => (n.id === id ? { ...n, x, y, fx: x, fy: y } : n)))
        );
      }
    },
    [layoutMode, posCacheRef]
  );

  const endDrag = useCallback(() => {
    if (layoutMode === 'force' && simRef.current) simRef.current.alphaTarget(0);
  }, [layoutMode]);

  // Clear pins and return to the seeded layout. Returns nodes to fit now, or null
  // when the force simulation is still settling and the caller should fit later.
  const resetLayout = useCallback((): SimNode[] | null => {
    const cache = posCacheRef.current;
    cache.clear();
    hasAutoFitRef.current = false;
    const { positions } = clusteredLayout(
      characters, relationships, degreeMap, layoutMode === 'clustered' && portrait
    );
    let result: SimNode[] | null = null;
    if (layoutMode === 'clustered') {
      result = renderNodes.map((n) => {
        const p = positions.get(n.id) ?? { x: n.x, y: n.y };
        cache.set(n.id, { x: p.x, y: p.y, fx: null, fy: null });
        return { ...n, x: p.x, y: p.y, fx: null, fy: null };
      });
      latestNodesRef.current = result;
      setRenderNodes(result);
    } else if (simRef.current) {
      for (const n of simRef.current.nodes()) {
        const p = positions.get(n.id) ?? { x: 0, y: 0 };
        n.fx = null;
        n.fy = null;
        n.x = p.x;
        n.y = p.y;
        cache.set(n.id, { x: p.x, y: p.y, fx: null, fy: null });
      }
      simRef.current.alpha(1).restart();
    }
    hasAutoFitRef.current = true;
    return result;
  }, [characters, relationships, degreeMap, layoutMode, portrait, renderNodes, posCacheRef]);

  return { renderNodes, renderLinks, clusterBadges, simRef, latestNodesRef, moveNode, endDrag, resetLayout };
}
