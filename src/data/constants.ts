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
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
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
    badgeBg: 'rgba(244, 114, 182, 0.14)',
    badgeBorder: 'rgba(244, 114, 182, 0.36)',
    badgeText: '#fbcfe8',
    subgroups: [...LUMINA_DISTRICTS],
    center: { x: -160, y: -40 },
  },
  birdcage: {
    id: 'birdcage',
    label: 'BirdCage',
    shortLabel: 'BirdCage',
    color: '#34d399',
    glow: 'rgba(52, 211, 153, 0.35)',
    badgeBg: 'rgba(52, 211, 153, 0.14)',
    badgeBorder: 'rgba(52, 211, 153, 0.36)',
    badgeText: '#a7f3d0',
    subgroups: ['BirdCage'],
    center: { x: 1020, y: -460 },
  },
  'comba-corporation': {
    id: 'comba-corporation',
    label: 'Comba Corporation',
    shortLabel: 'Comba Corp',
    color: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.35)',
    badgeBg: 'rgba(56, 189, 248, 0.14)',
    badgeBorder: 'rgba(56, 189, 248, 0.36)',
    badgeText: '#bae6fd',
    subgroups: ['Comba Corporation'],
    center: { x: 1040, y: 120 },
  },
  minecraft: {
    id: 'minecraft',
    label: 'Minecraft (Windsors)',
    shortLabel: 'Minecraft',
    color: '#fb923c',
    glow: 'rgba(251, 146, 60, 0.35)',
    badgeBg: 'rgba(251, 146, 60, 0.14)',
    badgeBorder: 'rgba(251, 146, 60, 0.36)',
    badgeText: '#fed7aa',
    subgroups: ['Windsor Family'],
    center: { x: 1040, y: 590 },
  },
  'fantasy-world': {
    id: 'fantasy-world',
    label: 'Fantasy World',
    shortLabel: 'Fantasy',
    color: '#818cf8',
    glow: 'rgba(129, 140, 248, 0.35)',
    badgeBg: 'rgba(129, 140, 248, 0.14)',
    badgeBorder: 'rgba(129, 140, 248, 0.36)',
    badgeText: '#c7d2fe',
    subgroups: ['X', 'Royals / Guard', 'Other'],
    center: { x: 520, y: 860 },
  },
  dnd: {
    id: 'dnd',
    label: 'Dungeons & Dragons',
    shortLabel: 'D&D',
    color: '#fbbf24',
    glow: 'rgba(251, 191, 36, 0.35)',
    badgeBg: 'rgba(251, 191, 36, 0.14)',
    badgeBorder: 'rgba(251, 191, 36, 0.36)',
    badgeText: '#fde68a',
    subgroups: ['Dungeons & Dragons'],
    center: { x: -120, y: 920 },
  },
  'plushii-pile': {
    id: 'plushii-pile',
    label: 'Plushii Pile',
    shortLabel: 'Plushii',
    color: '#f43f5e',
    glow: 'rgba(244, 63, 94, 0.35)',
    badgeBg: 'rgba(244, 63, 94, 0.14)',
    badgeBorder: 'rgba(244, 63, 94, 0.36)',
    badgeText: '#fecdd3',
    subgroups: ['Fur/Persona', 'Friens'],
    center: { x: -720, y: 860 },
  },
  unsorted: {
    id: 'unsorted',
    label: 'Unsorted / Misc',
    shortLabel: 'Misc',
    color: '#a78bfa',
    glow: 'rgba(167, 139, 250, 0.35)',
    badgeBg: 'rgba(167, 139, 250, 0.14)',
    badgeBorder: 'rgba(167, 139, 250, 0.36)',
    badgeText: '#ddd6fe',
    subgroups: ['Unsorted', 'Misc — idk'],
    center: { x: -1160, y: 610 },
  },
};

export interface RelationshipMeta {
  id: RelationshipType;
  label: string;
  color: string;
  strokeDasharray?: string;
  description: string;
}

export const RELATIONSHIP_ORDER: RelationshipType[] = [
  'romantic',
  'family',
  'found_family',
  'friendship',
  'complicated',
  'antagonistic',
  'work_loyalty',
  'shared_group',
];

export const RELATIONSHIP_TYPES: Record<RelationshipType, RelationshipMeta> = {
  romantic: {
    id: 'romantic',
    label: 'Romantic',
    color: '#fb7185',
    description: 'Partners, love interests, or tangled romance',
  },
  family: {
    id: 'family',
    label: 'Family',
    color: '#60a5fa',
    description: 'Blood, adopted, or married family ties',
  },
  found_family: {
    id: 'found_family',
    label: 'Found Family',
    color: '#34d399',
    description: 'Chosen guardians, carers, and parental bonds',
  },
  friendship: {
    id: 'friendship',
    label: 'Friendship',
    color: '#fbbf24',
    description: 'Close companions, housemates, and allies',
  },
  complicated: {
    id: 'complicated',
    label: 'Complicated',
    color: '#c084fc',
    strokeDasharray: '6 3',
    description: 'Idolization, unrequited longing, or tension',
  },
  antagonistic: {
    id: 'antagonistic',
    label: 'Antagonistic',
    color: '#f87171',
    strokeDasharray: '3 3',
    description: 'Blame, estrangement, resentment, or rivalry',
  },
  work_loyalty: {
    id: 'work_loyalty',
    label: 'Work / Loyalty',
    color: '#94a3b8',
    description: 'Employers, coworkers, creators, and sworn duty',
  },
  shared_group: {
    id: 'shared_group',
    label: 'Shared Circle',
    color: '#64748b',
    strokeDasharray: '2 4',
    description: 'Listed in the same relationship card or project',
  },
};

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
