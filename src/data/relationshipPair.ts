import type { RelationshipEdge } from '../types/graph.ts';

/** Both directions between the selected edge's two characters, selected edge first (others keep dataset order). */
export function orderPairEdges(
  all: RelationshipEdge[],
  selected: RelationshipEdge
): RelationshipEdge[] {
  const pair = all.filter(
    (r) =>
      (r.source === selected.source && r.target === selected.target) ||
      (r.source === selected.target && r.target === selected.source)
  );
  return pair.sort((a, b) => (a.id === selected.id ? -1 : b.id === selected.id ? 1 : 0));
}
