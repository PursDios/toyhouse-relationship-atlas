import type { CharacterNode } from '../../types/graph.ts';
import { UNIVERSES } from '../../data/constants.ts';
import type { ClusterSpec } from './types.ts';

export const CLUSTER_SPECS: Record<string, ClusterSpec> = {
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

export function getClusterKey(char: CharacterNode): string {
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

export function getForceTarget(char: CharacterNode): { x: number; y: number } {
  const spec = CLUSTER_SPECS[getClusterKey(char)];
  return spec ? { x: spec.x, y: spec.y } : UNIVERSES[char.universe].center;
}
