import { useState } from 'react';
import { UNIVERSES, getInitials } from '../../data/constants';
import type { CharacterNode } from '../../types/graph';

export const AvatarCircle: React.FC<{
  char: CharacterNode;
  size?: 'sm' | 'md' | 'lg';
}> = ({ char, size = 'md' }) => {
  const [imgErr, setImgErr] = useState(false);
  const u = UNIVERSES[char.universe];
  const dims =
    size === 'lg'
      ? 'profile-avatar text-lg'
      : size === 'sm'
        ? 'h-8 w-8 text-[10px]'
        : 'h-11 w-11 text-xs';

  if (char.avatar && !imgErr) {
    return (
      <img
        src={char.avatar}
        alt={char.name}
        referrerPolicy="no-referrer"
        onError={() => setImgErr(true)}
        className={`${dims} shrink-0 rounded-full object-cover ring-2`}
        style={{
          borderColor: u.color,
          boxShadow: `0 0 18px ${u.glow}`,
        }}
      />
    );
  }
  return (
    <div
      className={`${dims} flex shrink-0 items-center justify-center rounded-full font-display font-bold text-white ring-2`}
      style={{
        background: `${u.color}2e`,
        borderColor: u.color,
        boxShadow: `0 0 18px ${u.glow}`,
      }}
    >
      {getInitials(char.name)}
    </div>
  );
};
