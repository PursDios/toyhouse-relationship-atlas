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
import type { RelationshipType } from '../types/graph';

export const LINE_STYLE = {
  family: {
    icon: House, color: '#94c4ff', label: 'Family',
    legendPath: 'M3 10l9-8 9 8v11h-6v-7H9v7H3z',
  },
  found_family: {
    icon: HeartHandshake, color: '#76e0ce', label: 'Found family',
    legendPath: 'M12 21L3 12C-4 4 6-1 12 6 18-1 28 4 21 12ZM7 11l3 3 7-6',
  },
  complicated: {
    icon: InfinityIcon, color: '#d0a4ff', label: 'Complicated',
    legendPath: 'M12 12C1-4-3 24 9 15M12 12C23 28 27 0 15 9',
  },
  antagonistic: {
    icon: Zap, color: '#ff887e', label: 'Antagonistic',
    legendPath: 'M13 2L4 14h7l-1 8L20 9h-8z',
  },
  romantic: {
    icon: Heart, color: '#fda9d4', label: 'Romantic',
    legendPath: 'M12 21L3 12C-4 4 6-1 12 6 18-1 28 4 21 12Z',
  },
  friendship: {
    icon: Sun, color: '#f4cd80', label: 'Friendship',
    legendPath: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2M12 21v2M1 12h2M21 12h2M4 4l2 2M18 18l2 2M4 20l2-2M18 6l2-2',
  },
  work_loyalty: {
    icon: Briefcase, color: '#adc2de', label: 'Work / loyalty',
    legendPath: 'M2 7h20v14H2zM8 7V3h8v4M2 12q10 4 20 0',
  },
  shared_group: {
    icon: Orbit, color: '#b9bad3', label: 'Shared circle',
    legendPath: 'M17 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0M21 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0',
  },
} satisfies Record<RelationshipType, { icon: LucideIcon; color: string; label: string; legendPath: string }>;

export const LEGEND_ORDER = Object.keys(LINE_STYLE) as RelationshipType[];

const REL_ICONS: Record<
  RelationshipType,
  React.ComponentType<{ className?: string; style?: React.CSSProperties }>
> = {
  romantic: Heart,
  family: Home,
  found_family: HeartHandshake,
  friendship: Smile,
  complicated: Shuffle,
  antagonistic: Flame,
  work_loyalty: Briefcase,
  shared_group: Orbit,
};

export const RelationshipIcon: React.FC<{
  type: RelationshipType;
  className?: string;
  style?: React.CSSProperties;
}> = ({ type, className = 'h-3.5 w-3.5', style }) => {
  const Icon = REL_ICONS[type];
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
