import React from 'react';
import { PlayerGender } from '../types/game';
import { AVATARS_PER_GROUP, avatarSpriteStyle } from '../data/avatarSheet';

interface PlayerAvatarProps {
  name: string;
  gender?: PlayerGender;
  avatarVariant?: number;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  dimmed?: boolean;
  ringClassName?: string;
}

/** Avatares disponibles por sexo en la hoja ilustrada. */
export const AVATAR_VARIANTS_COUNT = AVATARS_PER_GROUP;

const SIZE_CLASSES: Record<NonNullable<PlayerAvatarProps['size']>, string> = {
  xs: 'h-8 w-8',
  sm: 'h-10 w-10',
  md: 'h-12 w-12',
  lg: 'h-16 w-16',
  xl: 'h-20 w-20',
};

export function getDefaultVariantFromId(id: string): number {
  let sum = 0;
  for (let i = 0; i < id.length; i++) {
    sum = (sum + id.charCodeAt(i) * (i + 3)) % 1000;
  }
  return sum % AVATAR_VARIANTS_COUNT;
}

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  name,
  gender = 'neutral',
  avatarVariant = 0,
  size = 'md',
  dimmed = false,
  ringClassName = '',
}) => (
  <div
    className={`anim-avatar-pop avatar-lift relative inline-flex shrink-0 overflow-hidden rounded-full border border-[#E6E6E6] bg-white select-none ${SIZE_CLASSES[size]} ${
      dimmed ? 'opacity-65 grayscale-[30%]' : ''
    } ${ringClassName}`}
    style={avatarSpriteStyle(gender, avatarVariant)}
    title={name}
    role="img"
    aria-label={`Avatar de ${name}`}
  />
);
