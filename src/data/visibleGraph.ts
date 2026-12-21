import { filterCharactersByOwner } from './constants.ts';
import type {
  CharacterNode,
  OwnerFilter,
  RelationshipEdge,
  RelationshipType,
  UniverseId,
} from '../types/graph.ts';

export interface VisibleGraphFilters {
  owner: OwnerFilter;
  universe: UniverseId | 'all';
  district: string;
  external: boolean;
  solo: boolean;
}

export interface VisibleGraph {
  visibleCharacters: CharacterNode[];
  visibleRelationships: RelationshipEdge[];
}

export function computeVisibleGraph(
  dataset: { characters: CharacterNode[]; relationships: RelationshipEdge[] },
  filters: VisibleGraphFilters,
  enabledRelTypes: ReadonlySet<RelationshipType>,
  focusCharacterId: string | null
): VisibleGraph {
  const { characters, relationships } = dataset;
  const { owner, universe, district, external: showExternal, solo: showSolo } = filters;
  const ownerOk = filterCharactersByOwner(characters, relationships, owner, showExternal);

  // Characters in the district, plus anyone directly connected to them; built once per call.
  let inDistrictView: Set<string> | null = null;
  if (universe === 'tales-of-lumina' && district !== 'all') {
    const districtIds = new Set(ownerOk.filter((x) => x.group === district).map((x) => x.id));
    inDistrictView = new Set(districtIds);
    for (const r of relationships) {
      if (districtIds.has(r.target)) inDistrictView.add(r.source);
      if (districtIds.has(r.source)) inDistrictView.add(r.target);
    }
  }
  const universeOk = ownerOk.filter((c) => {
    if (universe !== 'all' && c.universe !== universe) return false;
    return !inDistrictView || inDistrictView.has(c.id);
  });

  const idSet = new Set(universeOk.map((c) => c.id));
  let edges = relationships.filter(
    (r) => enabledRelTypes.has(r.type) && idSet.has(r.source) && idSet.has(r.target)
  );
  let nodes = universeOk;

  if (focusCharacterId) {
    const hopIds = new Set<string>([focusCharacterId]);
    for (const r of relationships) {
      if (enabledRelTypes.has(r.type) && (r.source === focusCharacterId || r.target === focusCharacterId)) {
        hopIds.add(r.source);
        hopIds.add(r.target);
      }
    }
    nodes = characters.filter(
      (c) => hopIds.has(c.id) && (showExternal || !c.external || c.id === focusCharacterId)
    );
    const finalSet = new Set(nodes.map((c) => c.id));
    edges = relationships.filter(
      (r) => enabledRelTypes.has(r.type) && finalSet.has(r.source) && finalSet.has(r.target)
    );
  } else if (!showSolo) {
    const connected = new Set<string>();
    for (const r of edges) {
      connected.add(r.source);
      connected.add(r.target);
    }
    nodes = nodes.filter((c) => connected.has(c.id));
  }

  return { visibleCharacters: nodes, visibleRelationships: edges };
}
