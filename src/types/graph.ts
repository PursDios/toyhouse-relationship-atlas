export type UniverseId =
  | 'tales-of-lumina'
  | 'birdcage'
  | 'comba-corporation'
  | 'minecraft'
  | 'fantasy-world'
  | 'dnd'
  | 'plushii-pile'
  | 'unsorted';

export type OwnerFilter = 'all' | 'bamitzevil' | 'SleepiiRosiie';

export type RelationshipType =
  | 'romantic'
  | 'family'
  | 'found_family'
  | 'friendship'
  | 'complicated'
  | 'antagonistic'
  | 'work_loyalty'
  | 'shared_group';

// Private edges have their own map switch but keep their type in the dossiers.
export type RelationshipFilter = RelationshipType | 'private';

export interface CharacterTheme {
  title: string;
  url?: string;
}

export interface CharacterNode {
  id: string;
  toyhouseId?: string;
  name: string;
  /** Label shown on the graph; falls back to name. */
  shortName?: string;
  fullName?: string;
  nickname?: string;
  url?: string;
  avatar?: string;
  universe: UniverseId;
  group: string;
  owner?: string;
  external?: boolean;
  isMain?: boolean;
  tags: string[];
  gender?: string;
  age?: string;
  height?: string;
  race?: string;
  role?: string;
  quote?: string;
  traits?: string[];
  theme?: CharacterTheme;
  summary?: string;
  privateLore?: string;
}

export interface RelationshipEdge {
  id: string;
  source: string;
  target: string;
  type: RelationshipType;
  label: string;
  directed: boolean;
  hearts?: number;
  description: string;
  inferred?: boolean;
  private?: boolean;
}

export interface GraphDataset {
  meta: {
    owner: string;
    sourceUrl: string;
    sources?: { label: string; url: string }[];
    updatedAt: string;
  };
  characters: CharacterNode[];
  relationships: RelationshipEdge[];
}

export type LayoutMode = 'force' | 'clustered';
