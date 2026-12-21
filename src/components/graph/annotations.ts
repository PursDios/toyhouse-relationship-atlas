import type { ClusterBadge, SimLink, SimNode } from './types.ts';
import type { lineCurve } from './relationships.ts';

type LineGeometry = ReturnType<typeof lineCurve>;

export interface SelectionLayout {
  node: SimNode | null;
  zoomK: number;
  selectedRadius: number;
  ringRadius: number;
  selectedNameY: number;
}

interface AnnotatedEdge {
  link: SimLink;
  perspectives: SimLink[];
  geom: LineGeometry;
  isHighlighted: boolean;
  connected: boolean;
}

export function getSelectionLayout(
  selectedNode: SimNode | null | undefined,
  zoomK: number,
  edges: { geom: LineGeometry; connected: boolean }[],
  showLabels: boolean
): SelectionLayout {
  const selectedRadius = selectedNode ? selectedNode.radius * zoomK : 0;
  const ringRadius = selectedRadius + (zoomK < 0.65 ? 7 : 11);
  const nameOffset = ringRadius + (zoomK < 0.65 ? 14 : 18);
  // Leave room on the busier side of the portrait for relationship symbols.
  const crowdedBelow = selectedNode && edges.some(({ geom, connected }) => {
    if (!connected && !showLabels) return false;
    const { x, y } = geom.pointAt(0.5);
    return Math.abs((x - selectedNode.x) * zoomK) < 130 &&
      Math.abs((y - selectedNode.y) * zoomK - nameOffset) < 22;
  });
  return {
    node: selectedNode ?? null,
    zoomK,
    selectedRadius,
    ringRadius,
    selectedNameY: crowdedBelow ? -nameOffset : nameOffset,
  };
}

// Labels are drawn above the portraits. Reserve the selected portrait and name
// in screen pixels, even while the map is zoomed out.
export function coversSelection(
  sel: SelectionLayout, x: number, y: number, halfWidth: number, halfHeight: number
) {
  const { node, zoomK, ringRadius, selectedNameY } = sel;
  if (!node) return false;
  const dx = Math.abs(x - node.x) * zoomK - halfWidth;
  const dy = (y - node.y) * zoomK;
  const onRing = dx < ringRadius + 3 && Math.abs(dy) < ringRadius + halfHeight + 3;
  const nameWidth = node.data.name.length * (zoomK < 0.65 ? 3.6 : 4.8);
  return onRing || (dx < nameWidth && Math.abs(dy - selectedNameY) < 11 + halfHeight);
}

export interface NamePill {
  node: SimNode;
  pillW: number;
  labelY: number;
}

// Try the centre of each curve first, then slide along it until the icon clears nearby artwork.
export function placeAnnotations<E extends AnnotatedEdge>(args: {
  edges: E[];
  sel: SelectionLayout;
  zoomK: number;
  showLabels: boolean;
  nodes: SimNode[];
  namePills: NamePill[];
  nameScale: number;
  clusterBadges: ClusterBadge[];
  badgeScale: number;
}): (E & { x: number; y: number })[] {
  const { edges, sel, zoomK, showLabels, nodes, namePills, nameScale, clusterBadges, badgeScale } = args;
  const selectedNode = sel.node;
  const badgeRadius = Math.min(13, Math.max(8, zoomK * 17));
  const occupied: { x: number; y: number }[] = [];
  return edges.flatMap(edge => {
    const { geom, isHighlighted, connected } = edge;
    // The explicit text-label mode still exposes each directional record.
    if (showLabels) {
      return edge.perspectives.map((link, i, list) => {
        const fraction = (i + 1) / (list.length + 1);
        return { ...edge, link, ...geom.pointAt(fraction) };
      });
    }
    if (!isHighlighted && !connected && (selectedNode || (!edge.link.data.private && zoomK < 0.95))) return [];
    if (geom.length * zoomK < 48) return [];

    const gap = badgeRadius + 2;
    for (const fraction of [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74]) {
      const { x, y } = geom.pointAt(fraction);
      if (coversSelection(sel, x, y, gap, gap)) continue;
      if (nodes.some(n => (Math.hypot(x - n.x, y - n.y) - n.radius) * zoomK < gap)) continue;
      if (namePills.some(p =>
        Math.abs(x - p.node.x) * zoomK < gap + p.pillW * nameScale * zoomK / 2 &&
        Math.abs(y - p.labelY) * zoomK < gap + 10 * nameScale * zoomK
      )) continue;
      if (clusterBadges.some(b => {
        const headingY = b.y - b.ry - 8 - (b.sublabel ? 11 : 5) * badgeScale;
        return Math.abs(x - b.x) * zoomK < gap + b.label.length * 6 * badgeScale * zoomK &&
          Math.abs(y - headingY) * zoomK < gap + (b.sublabel ? 15 : 9) * badgeScale * zoomK;
      })) continue;
      if (occupied.some(p => Math.hypot(x - p.x, y - p.y) * zoomK < 2 * gap)) continue;
      occupied.push({ x, y });
      return [{ ...edge, x, y }];
    }
    return [];
  });
}
