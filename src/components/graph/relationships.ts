import type { SimLink, SimNode } from './types.ts';

// Only the drawn lines are grouped. The simulation and dossier keep each perspective.
export function groupLines(links: SimLink[]) {
  const pairs = new Map<string, Map<string, SimLink[]>>();
  for (const link of links) {
    const key = [link.sourceId, link.targetId].sort().join('__');
    const types = pairs.get(key) ?? new Map<string, SimLink[]>();
    // A private connection gets its own curve even when it shares a public type.
    const group = link.data.private ? 'private-' + link.data.type : link.data.type;
    const perspectives = types.get(group) ?? [];
    perspectives.push(link);
    types.set(group, perspectives);
    pairs.set(key, types);
  }
  return Array.from(pairs.values()).flatMap(types => {
    const lines = Array.from(types.values());
    const start = lines[0][0].sourceId;
    return lines.map((links, i) => ({
      links,
      // Measure the offset from the same end even when the second link is reversed.
      bend: lines.length === 1 ? 0.09 :
        (i - (lines.length - 1) / 2) * 0.48 * (links[0].sourceId === start ? 1 : -1),
    }));
  });
}

export function lineCurve(s: SimNode, t: SimNode, bend: number) {
  const dx = t.x - s.x;
  const dy = t.y - s.y;
  const length = Math.hypot(dx, dy);
  const offset = bend * Math.min(1, 320 / (length || 1));
  const mx = s.x + dx / 2 - dy * offset;
  const my = s.y + dy / 2 + dx * offset;
  // Start and end behind the portraits, which are rendered above the lines.
  return {
    path: `M ${s.x} ${s.y} Q ${mx} ${my} ${t.x} ${t.y}`,
    length,
    pointAt(f: number) {
      const factor = 2 * f * (1 - f) * offset;
      return { x: s.x + dx * f - dy * factor, y: s.y + dy * f + dx * factor };
    },
  };
}

// Highlight the hovered/selected edge (with its reverse perspectives) or a node's neighbourhood.
export function getHighlights(
  renderLinks: SimLink[],
  activeNodeId: string | null,
  activeEdgeId: string | null
) {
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
}
