import { filterCharactersByOwner } from './constants.ts';
import type {
  CharacterNode,
  OwnerFilter,
  RelationshipEdge,
  RelationshipFilter,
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
  enabledRelTypes: ReadonlySet<RelationshipFilter>,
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

  const enabled = relationships.filter(r => enabledRelTypes.has(r.private ? 'private' : r.type));
  let nodes = universeOk;

  if (focusCharacterId) {
    const hopIds = new Set<string>([focusCharacterId]);
    for (const r of enabled) {
      if (r.source === focusCharacterId || r.target === focusCharacterId) {
        hopIds.add(r.source);
        hopIds.add(r.target);
      }
    }
    nodes = characters.filter(
      (c) => hopIds.has(c.id) && (showExternal || !c.external || c.id === focusCharacterId)
    );
  }
  const ids = new Set(nodes.map(c => c.id));
  const edges = enabled.filter(r => ids.has(r.source) && ids.has(r.target));
  if (!focusCharacterId && !showSolo) {
    const connected = new Set<string>();
    for (const r of edges) {
      connected.add(r.source);
      connected.add(r.target);
    }
    nodes = nodes.filter((c) => connected.has(c.id));
  }

  return { visibleCharacters: nodes, visibleRelationships: edges };
}
