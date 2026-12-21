import React from 'react';
import {
  Briefcase,
  Flame,
  Heart,
  HeartHandshake,
  Home,
  House,
  Infinity as InfinityIcon,
  Orbit,
  Shuffle,
  Smile,
  Sun,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { RELATIONSHIP_ORDER, RELATIONSHIP_TYPES } from '../data/constants';
import type { RelationshipType } from '../types/graph';

// Map/legend icon vs. the different dossier icon, per type.
const ICONS: Record<RelationshipType, { map: LucideIcon; dossier: LucideIcon }> = {
  family: { map: House, dossier: Home },
  found_family: { map: HeartHandshake, dossier: HeartHandshake },
  complicated: { map: InfinityIcon, dossier: Shuffle },
  antagonistic: { map: Zap, dossier: Flame },
  romantic: { map: Heart, dossier: Heart },
  friendship: { map: Sun, dossier: Smile },
  work_loyalty: { map: Briefcase, dossier: Briefcase },
  shared_group: { map: Orbit, dossier: Orbit },
};

export const LEGEND_ORDER = RELATIONSHIP_ORDER;

export const LINE_STYLE = Object.fromEntries(
  RELATIONSHIP_ORDER.map((type) => {
    const m = RELATIONSHIP_TYPES[type];
    return [type, { icon: ICONS[type].map, color: m.mapColor, label: m.legendLabel, legendPath: m.legendPath }];
  })
) as Record<RelationshipType, { icon: LucideIcon; color: string; label: string; legendPath: string }>;

export const RelationshipIcon: React.FC<{
  type: RelationshipType;
  className?: string;
  style?: React.CSSProperties;
}> = ({ type, className = 'h-3.5 w-3.5', style }) => {
  const Icon = ICONS[type].dossier;
  return <Icon className={className} style={style} aria-hidden="true" />;
};

const HEART_EMOJI_COLORS: Array<{ emoji: string; color: string }> = [
  { emoji: '💚', color: '#34d399' },
  { emoji: '💙', color: '#60a5fa' },
  { emoji: '💛', color: '#fbbf24' },
  { emoji: '💗', color: '#f472b6' },
];

export function stripHeartEmojis(name: string): string {
  let out = name;
  for (const { emoji } of HEART_EMOJI_COLORS) {
    out = out.replaceAll(emoji, '');
  }
  return out.trim();
}

export const CharacterName: React.FC<{
  name: string;
  className?: string;
  iconClassName?: string;
}> = ({ name, className = '', iconClassName = 'h-3.5 w-3.5' }) => {
  const matched = HEART_EMOJI_COLORS.filter(({ emoji }) => name.includes(emoji));
  const cleanName = stripHeartEmojis(name);

  if (matched.length === 0) {
    return <span className={className}>{name}</span>;
  }

  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      <span>{cleanName}</span>
      {matched.map(({ emoji, color }) => (
        <Heart
          key={emoji}
          className={`inline shrink-0 fill-current ${iconClassName}`}
          style={{ color }}
          aria-hidden="true"
        />
      ))}
    </span>
  );
};
