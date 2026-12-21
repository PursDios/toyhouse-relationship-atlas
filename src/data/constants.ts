import type {
  CharacterNode,
  OwnerFilter,
  RelationshipEdge,
  RelationshipType,
  UniverseId,
} from '../types/graph';

export interface UniverseMeta {
  id: UniverseId;
  label: string;
  shortLabel: string;
  color: string;
  glow: string;
  subgroups: string[];
  center: { x: number; y: number };
}

export const UNIVERSE_ORDER: UniverseId[] = [
  'tales-of-lumina',
  'birdcage',
  'comba-corporation',
  'minecraft',
  'fantasy-world',
  'dnd',
  'plushii-pile',
  'unsorted',
];

export const LUMINA_DISTRICTS = [
  'The Ashworths',
  'Ruwood',
  'Uni District',
  'Highstreet',
  'Lumina',
  'Tidecrest',
  'Mamoor',
] as const;

export const UNIVERSES: Record<UniverseId, UniverseMeta> = {
  'tales-of-lumina': {
    id: 'tales-of-lumina',
    label: 'Lumina (Shared)',
    shortLabel: 'Lumina',
    color: '#f472b6',
    glow: 'rgba(244, 114, 182, 0.35)',
    subgroups: [...LUMINA_DISTRICTS],
    center: { x: -160, y: -40 },
  },
  birdcage: {
    id: 'birdcage',
    label: 'BirdCage',
    shortLabel: 'BirdCage',
    color: '#34d399',
    glow: 'rgba(52, 211, 153, 0.35)',
    subgroups: ['BirdCage'],
    center: { x: 1020, y: -460 },
  },
  'comba-corporation': {
    id: 'comba-corporation',
    label: 'Comba Corporation',
    shortLabel: 'Comba Corp',
    color: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.35)',
    subgroups: ['Comba Corporation'],
    center: { x: 1040, y: 120 },
  },
  minecraft: {
    id: 'minecraft',
    label: 'Minecraft (Windsors)',
    shortLabel: 'Minecraft',
    color: '#fb923c',
    glow: 'rgba(251, 146, 60, 0.35)',
    subgroups: ['Windsor Family'],
    center: { x: 1040, y: 590 },
  },
  'fantasy-world': {
    id: 'fantasy-world',
    label: 'Fantasy World',
    shortLabel: 'Fantasy',
    color: '#818cf8',
    glow: 'rgba(129, 140, 248, 0.35)',
    subgroups: ['X', 'Royals / Guard', 'Other'],
    center: { x: 520, y: 860 },
  },
  dnd: {
    id: 'dnd',
    label: 'Dungeons & Dragons',
    shortLabel: 'D&D',
    color: '#fbbf24',
    glow: 'rgba(251, 191, 36, 0.35)',
    subgroups: ['Dungeons & Dragons'],
    center: { x: -120, y: 920 },
  },
  'plushii-pile': {
    id: 'plushii-pile',
    label: 'Plushii Pile',
    shortLabel: 'Plushii',
    color: '#f43f5e',
    glow: 'rgba(244, 63, 94, 0.35)',
    subgroups: ['Fur/Persona', 'Friens'],
    center: { x: -720, y: 860 },
  },
  unsorted: {
    id: 'unsorted',
    label: 'Unsorted / Misc',
    shortLabel: 'Misc',
    color: '#a78bfa',
    glow: 'rgba(167, 139, 250, 0.35)',
    subgroups: ['Unsorted', 'Misc — idk'],
    center: { x: -1160, y: 610 },
  },
};

export interface RelationshipMeta {
  id: RelationshipType;
  label: string;
  /** Dossier colour. */
  color: string;
  /** Map and legend colour (V6 uses a lighter shade than the dossier). */
  mapColor: string;
  legendLabel: string;
  legendPath: string;
  strokeDasharray?: string;
  description: string;
}

// Key order is the legend order.
export const RELATIONSHIP_TYPES: Record<RelationshipType, RelationshipMeta> = {
  family: {
    id: 'family', label: 'Family', color: '#60a5fa', mapColor: '#94c4ff', legendLabel: 'Family',
    legendPath: 'M3 10l9-8 9 8v11h-6v-7H9v7H3z',
    description: 'Blood, adopted, or married family ties',
  },
  found_family: {
    id: 'found_family', label: 'Found Family', color: '#34d399', mapColor: '#76e0ce', legendLabel: 'Found family',
    legendPath: 'M12 21L3 12C-4 4 6-1 12 6 18-1 28 4 21 12ZM7 11l3 3 7-6',
    description: 'Chosen guardians, carers, and parental bonds',
  },
  complicated: {
    id: 'complicated', label: 'Complicated', color: '#c084fc', mapColor: '#d0a4ff', legendLabel: 'Complicated',
    legendPath: 'M12 12C1-4-3 24 9 15M12 12C23 28 27 0 15 9',
    strokeDasharray: '6 3',
    description: 'Idolization, unrequited longing, or tension',
  },
  antagonistic: {
    id: 'antagonistic', label: 'Antagonistic', color: '#f87171', mapColor: '#ff887e', legendLabel: 'Antagonistic',
    legendPath: 'M13 2L4 14h7l-1 8L20 9h-8z',
    strokeDasharray: '3 3',
    description: 'Blame, estrangement, resentment, or rivalry',
  },
  romantic: {
    id: 'romantic', label: 'Romantic', color: '#fb7185', mapColor: '#fda9d4', legendLabel: 'Romantic',
    legendPath: 'M12 21L3 12C-4 4 6-1 12 6 18-1 28 4 21 12Z',
    description: 'Partners, love interests, or tangled romance',
  },
  friendship: {
    id: 'friendship', label: 'Friendship', color: '#fbbf24', mapColor: '#f4cd80', legendLabel: 'Friendship',
    legendPath: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2M12 21v2M1 12h2M21 12h2M4 4l2 2M18 18l2 2M4 20l2-2M18 6l2-2',
    description: 'Close companions, housemates, and allies',
  },
  work_loyalty: {
    id: 'work_loyalty', label: 'Work / Loyalty', color: '#94a3b8', mapColor: '#adc2de', legendLabel: 'Work / loyalty',
    legendPath: 'M2 7h20v14H2zM8 7V3h8v4M2 12q10 4 20 0',
    description: 'Employers, coworkers, creators, and sworn duty',
  },
  shared_group: {
    id: 'shared_group', label: 'Shared Circle', color: '#64748b', mapColor: '#b9bad3', legendLabel: 'Shared circle',
    legendPath: 'M17 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0M21 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0',
    strokeDasharray: '2 4',
    description: 'Listed in the same relationship card or project',
  },
};

export const RELATIONSHIP_ORDER = Object.keys(RELATIONSHIP_TYPES) as RelationshipType[];

export function getInitials(name: string): string {
  const cleaned = name
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/['"`]/g, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/[/:-]+/g, ' ')
    .replace(/_+/g, ' ')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function filterCharactersByOwner(
  characters: CharacterNode[],
  relationships: RelationshipEdge[],
  ownerFilter: OwnerFilter,
  showExternal: boolean
): CharacterNode[] {
  const base = characters.filter((c) => showExternal || !c.external);
  if (ownerFilter === 'all') return base;

  const ownedIds = new Set(
    characters
      .filter((c) => !c.external && c.owner === ownerFilter)
      .map((c) => c.id)
  );

  return base.filter(
    (c) =>
      c.owner === ownerFilter ||
      (Boolean(c.external) &&
        relationships.some(
          (r) =>
            (r.source === c.id && ownedIds.has(r.target)) ||
            (r.target === c.id && ownedIds.has(r.source))
        ))
  );
}
