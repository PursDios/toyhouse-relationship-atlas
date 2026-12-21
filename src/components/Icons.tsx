import React from 'react';
import {
  Briefcase,
  Flame,
  Heart,
  HeartHandshake,
  Home,
  Orbit,
  Shuffle,
  Smile,
} from 'lucide-react';
import type { RelationshipType } from '../types/graph';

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
