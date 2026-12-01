import React from 'react';
import { PlayerGender } from '../types/game';

interface PlayerAvatarProps {
  name: string;
  gender?: PlayerGender;
  avatarVariant?: number;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  dimmed?: boolean;
  ringClassName?: string;
}

export const AVATAR_VARIANTS_COUNT = 8;

const SIZE_CLASSES: Record<NonNullable<PlayerAvatarProps['size']>, string> = {
  xs: 'h-8 w-8',
  sm: 'h-10 w-10',
  md: 'h-12 w-12',
  lg: 'h-16 w-16',
  xl: 'h-20 w-20',
};

// Expressive, cheerful flat-illustrated palettes harmonized with 3iS colors
const BG_COLORS = [
  '#D4F5EE',
  '#E0F2FE',
  '#FFE4D9',
  '#E6F7F2',
  '#DCEEF5',
  '#FFF1E6',
  '#D9F2EC',
  '#E8EEF5',
];

const SHIRT_COLORS = [
  '#063B6D',
  '#207685',
  '#135879',
  '#41C0A6',
  '#063B6D',
  '#FD956F',
  '#135879',
  '#207685',
];

const ACCENT_COLORS = [
  '#4CDBB0',
  '#FD956F',
  '#41C0A6',
  '#063B6D',
  '#4CDBB0',
  '#063B6D',
  '#FD956F',
  '#4CDBB0',
];

const SKIN_TONES = [
  '#FAD7C3',
  '#E9B896',
  '#F5CFAF',
  '#C88E68',
  '#FCE1CF',
  '#D9A17C',
  '#F2C6A5',
  '#A9704F',
];

const HAIR_COLORS = [
  '#1B2A4A',
  '#5A3825',
  '#063B6D',
  '#2B1E1A',
  '#8C4A27',
  '#135879',
  '#3B2820',
  '#1E293B',
];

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
}) => {
  const v = ((avatarVariant % AVATAR_VARIANTS_COUNT) + AVATAR_VARIANTS_COUNT) % AVATAR_VARIANTS_COUNT;
  const bg = BG_COLORS[v];
  const shirt = SHIRT_COLORS[v];
  const accent = ACCENT_COLORS[v];
  const skin = SKIN_TONES[v];
  const hair = HAIR_COLORS[v];

  const hasGlasses = v === 2 || v === 6;
  const hasHeadphones = v === 5;
  const hasBlush = true;

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#E6E6E6] select-none ${SIZE_CLASSES[size]} ${
        dimmed ? 'opacity-65 grayscale-[30%]' : ''
      } ${ringClassName}`}
      style={{ backgroundColor: bg }}
      title={name}
      aria-label={`Avatar de ${name}`}
    >
      <svg viewBox="0 0 80 80" fill="none" className="h-full w-full" aria-hidden="true">
        {/* Background */}
        <rect width="80" height="80" fill={bg} />
        {/* Subtle playful geometric dot accent in background */}
        <circle cx="14" cy="18" r="3" fill="#FFFFFF" opacity="0.7" />
        <circle cx="67" cy="22" r="2.2" fill="#FFFFFF" opacity="0.65" />

        {/* ===================================================== */}
        {/* FEMALE PORTRAITS (8 rich expressive character styles) */}
        {/* ===================================================== */}
        {gender === 'female' && (
          <>
            {/* Back Hair Shapes */}
            {v === 0 && (
              // Long flowing waves
              <path d="M18 34 C18 14, 62 14, 62 34 L64 60 C55 62, 25 62, 16 60 Z" fill={hair} />
            )}
            {v === 1 && (
              // Stylish chin-length bob
              <path d="M19 35 C19 15, 61 15, 61 35 L60 51 C52 54, 28 54, 20 51 Z" fill={hair} />
            )}
            {v === 2 && (
              // High top bun + headband
              <>
                <circle cx="40" cy="14" r="10.5" fill={hair} />
                <path d="M22 33 C22 18, 58 18, 58 33 L56 44 L24 44 Z" fill={hair} />
              </>
            )}
            {v === 3 && (
              // Big joyful curls / afro puffs
              <>
                <circle cx="20" cy="30" r="11" fill={hair} />
                <circle cx="60" cy="30" r="11" fill={hair} />
                <circle cx="26" cy="19" r="10" fill={hair} />
                <circle cx="54" cy="19" r="10" fill={hair} />
                <circle cx="40" cy="16" r="11" fill={hair} />
                <circle cx="22" cy="42" r="9" fill={hair} />
                <circle cx="58" cy="42" r="9" fill={hair} />
              </>
            )}
            {v === 4 && (
              // Side ponytail
              <>
                <path d="M55 26 C67 28, 69 47, 61 56 C56 52, 54 44, 53 35 Z" fill={hair} />
                <circle cx="56" cy="27" r="3.5" fill={accent} />
                <path d="M21 33 C21 16, 59 16, 59 33 L57 44 L23 44 Z" fill={hair} />
              </>
            )}
            {v === 5 && (
              // Medium layered hair + headphones
              <path d="M19 35 C19 15, 61 15, 61 35 L62 56 L18 56 Z" fill={hair} />
            )}
            {v === 6 && (
              // Twin space buns
              <>
                <circle cx="21" cy="20" r="8.5" fill={hair} />
                <circle cx="59" cy="20" r="8.5" fill={hair} />
                <path d="M22 33 C22 18, 58 18, 58 33 L56 44 L24 44 Z" fill={hair} />
              </>
            )}
            {v === 7 && (
              // Pixie cut with swept fringe
              <path d="M21 33 C21 15, 59 15, 59 33 L57 42 L23 42 Z" fill={hair} />
            )}

            {/* Shoulders & Outfit */}
            <path d="M14 80 C15 61, 26 55, 40 55 C54 55, 65 61, 66 80 Z" fill={shirt} />
            {/* Collar / Scarf / Necklace detail */}
            {v % 2 === 0 ? (
              <path d="M29 56 Q40 66 51 56" stroke={accent} strokeWidth="4" strokeLinecap="round" />
            ) : (
              <>
                <path d="M31 55 L40 63 L49 55" fill="#FFFFFF" />
                <circle cx="40" cy="65" r="2.2" fill={accent} />
              </>
            )}

            {/* Neck & Ears */}
            <rect x="35" y="48" width="10" height="10" rx="4" fill={skin} />
            <circle cx="24.5" cy="37.5" r="3.2" fill={skin} />
            <circle cx="55.5" cy="37.5" r="3.2" fill={skin} />

            {/* Earrings */}
            <circle cx="24" cy="41.5" r="2" fill={accent} />
            <circle cx="56" cy="41.5" r="2" fill={accent} />

            {/* Face */}
            <ellipse cx="40" cy="36.5" rx="15" ry="16" fill={skin} />

            {/* Front Hair / Bangs */}
            {v === 0 && (
              <path d="M25 33 C27 20, 53 20, 55 33 C48 26, 33 26, 25 33 Z" fill={hair} />
            )}
            {v === 1 && (
              <path d="M25 32 C27 20, 53 20, 55 31 L46 27 L25 32 Z" fill={hair} />
            )}
            {v === 2 && (
              <>
                <path d="M25 32 C28 20, 52 20, 55 32 C49 26, 31 26, 25 32 Z" fill={hair} />
                <path d="M26 26 Q40 20 54 26" stroke={accent} strokeWidth="3.2" strokeLinecap="round" />
              </>
            )}
            {v === 3 && (
              <path d="M26 30 C30 22, 50 22, 54 30 C48 25, 32 25, 26 30 Z" fill={hair} />
            )}
            {v === 4 && (
              <path d="M25 32 C28 19, 53 19, 55 32 C47 25, 34 27, 25 32 Z" fill={hair} />
            )}
            {v === 5 && (
              <path d="M25 32 C28 20, 52 20, 55 32 C48 26, 32 26, 25 32 Z" fill={hair} />
            )}
            {v === 6 && (
              <path d="M25 31 C28 20, 52 20, 55 31 C47 25, 33 25, 25 31 Z" fill={hair} />
            )}
            {v === 7 && (
              <path d="M25 33 C27 18, 54 18, 55 30 C47 24, 34 25, 25 33 Z" fill={hair} />
            )}
          </>
        )}

        {/* ===================================================== */}
        {/* MALE PORTRAITS (8 rich expressive character styles)   */}
        {/* ===================================================== */}
        {gender === 'male' && (
          <>
            {/* Shoulders & Outfit */}
            <path d="M12 80 C13 60, 25 55, 40 55 C55 55, 67 60, 68 80 Z" fill={shirt} />
            {v % 2 === 0 ? (
              <>
                <path d="M32 55 L40 64 L48 55" fill="#FFFFFF" />
                <path d="M40 62 L40 73" stroke={accent} strokeWidth="3.2" strokeLinecap="round" />
              </>
            ) : (
              <path d="M28 57 Q40 64 52 57" stroke={accent} strokeWidth="3.5" strokeLinecap="round" />
            )}

            {/* Neck & Ears */}
            <rect x="34.5" y="47.5" width="11" height="10.5" rx="4" fill={skin} />
            <circle cx="24" cy="37" r="3.4" fill={skin} />
            <circle cx="56" cy="37" r="3.4" fill={skin} />

            {/* Face */}
            <rect x="25" y="20" width="30" height="32" rx="14.5" fill={skin} />

            {/* Hairstyles & Facial Hair */}
            {v === 0 && (
              // Classic neat side part
              <path d="M24 32 C24 16, 56 16, 56 32 C50 25, 32 25, 24 32 Z" fill={hair} />
            )}
            {v === 1 && (
              // Wavy hair + neat short beard
              <>
                <path d="M24 32 C24 16, 56 15, 56 31 C49 24, 32 25, 24 32 Z" fill={hair} />
                <path
                  d="M26 39 C26.5 49, 32.5 52.5, 40 52.5 C47.5 52.5, 53.5 49, 54 39 C50.5 44.5, 46 46.5, 40 46.5 C34 46.5, 29.5 44.5, 26 39 Z"
                  fill={hair}
                  opacity="0.92"
                />
              </>
            )}
            {v === 2 && (
              // Tapered hair + glasses (glasses drawn below)
              <path d="M24.5 30 C26 17, 54 16, 55.5 30 C48 24, 33 24, 24.5 30 Z" fill={hair} />
            )}
            {v === 3 && (
              // Curly textured top
              <>
                <circle cx="30" cy="21" r="6.5" fill={hair} />
                <circle cx="40" cy="18.5" r="7.5" fill={hair} />
                <circle cx="50" cy="21" r="6.5" fill={hair} />
                <circle cx="26" cy="26" r="4.5" fill={hair} />
                <circle cx="54" cy="26" r="4.5" fill={hair} />
              </>
            )}
            {v === 4 && (
              // Sporty cap
              <>
                <path d="M23 29 C24 15, 56 15, 57 29 Z" fill={shirt} />
                <path d="M22 28 L61 28" stroke={accent} strokeWidth="4.2" strokeLinecap="round" />
              </>
            )}
            {v === 5 && (
              // Messy creative hair + headphones
              <path d="M24 31 C24 15, 56 15, 56 31 L52 25 L44 27 L38 24 L29 27 Z" fill={hair} />
            )}
            {v === 6 && (
              // Friendly mustache + combed hair + glasses
              <>
                <path d="M24.5 30 C25 16, 55 16, 55.5 30 C49 24, 31 24, 24.5 30 Z" fill={hair} />
                <path d="M33 42 Q40 39 47 42 Q44 45 40 43.5 Q36 45 33 42 Z" fill={hair} />
              </>
            )}
            {v === 7 && (
              // Clean buzz/bald + cheerful goatee
              <>
                <path d="M27 25 C31 19, 49 19, 53 25 C48 22, 32 22, 27 25 Z" fill={hair} opacity="0.3" />
                <path d="M34 47 Q40 52 46 47 Q44 52 40 52 Q36 52 34 47 Z" fill={hair} />
              </>
            )}
          </>
        )}

        {/* ===================================================== */}
        {/* NEUTRAL / CREW EXPLORERS (8 rich character styles)    */}
        {/* ===================================================== */}
        {gender === 'neutral' && (
          <>
            {/* Outfit */}
            <path d="M13 80 C14 61, 25 55, 40 55 C55 55, 66 61, 67 80 Z" fill={shirt} />
            {/* Lifejacket / Explorer stripes */}
            <rect x="35" y="56" width="10" height="24" fill={accent} />
            <rect x="38.5" y="56" width="3" height="24" fill="#FFFFFF" opacity="0.65" />

            {/* Neck & Ears */}
            <rect x="35" y="48" width="10" height="10" rx="4" fill={skin} />
            <circle cx="24.5" cy="37" r="3.2" fill={skin} />
            <circle cx="55.5" cy="37" r="3.2" fill={skin} />

            {/* Face */}
            <circle cx="40" cy="36.5" r="15" fill={skin} />

            {/* 8 Distinct Crew / Explorer Headwear & Hair Styles */}
            {v % 4 === 0 && (
              // Sailor / Fisherman Beanie
              <>
                <path d="M24 32 C24 16, 56 16, 56 32 Z" fill={hair} />
                <rect x="23" y="28" width="34" height="5.5" rx="2.75" fill={accent} />
              </>
            )}
            {v % 4 === 1 && (
              // Captain / Navigator Cap
              <>
                <path d="M24 31 C25 17, 55 17, 56 31 Z" fill="#063B6D" />
                <path d="M21 31 L59 31" stroke={accent} strokeWidth="4" strokeLinecap="round" />
                <circle cx="40" cy="24" r="3" fill={accent} />
              </>
            )}
            {v % 4 === 2 && (
              // Wavy neutral bob + glasses
              <path d="M23 35 C23 16, 57 16, 57 35 C51 26, 29 26, 23 35 Z" fill={hair} />
            )}
            {v % 4 === 3 && (
              // Curly crown + bandanna
              <>
                <circle cx="30" cy="21" r="6" fill={hair} />
                <circle cx="40" cy="19" r="7" fill={hair} />
                <circle cx="50" cy="21" r="6" fill={hair} />
                <path d="M25 28 Q40 23 55 28" stroke={accent} strokeWidth="3.8" strokeLinecap="round" />
              </>
            )}
          </>
        )}

        {/* ===================================================== */}
        {/* SHARED EXPRESSIVE FACIAL FEATURES (Joyful v1 charm)   */}
        {/* ===================================================== */}
        {/* Soft Rosy Cheeks */}
        {hasBlush && (
          <>
            <ellipse cx="30" cy="40.5" rx="3" ry="1.8" fill="#FD956F" opacity="0.4" />
            <ellipse cx="50" cy="40.5" rx="3" ry="1.8" fill="#FD956F" opacity="0.4" />
          </>
        )}

        {/* Friendly Eyebrows */}
        <path d="M30.5 32.2 Q33.8 30.6 36.8 32" stroke={hair} strokeWidth="1.7" strokeLinecap="round" />
        <path d="M43.2 32 Q46.2 30.6 49.5 32.2" stroke={hair} strokeWidth="1.7" strokeLinecap="round" />

        {/* Expressive Eyes with tiny white catchlight */}
        <circle cx="34" cy="36.2" r="2.3" fill="#063B6D" />
        <circle cx="34.8" cy="35.4" r="0.8" fill="#FFFFFF" />
        <circle cx="46" cy="36.2" r="2.3" fill="#063B6D" />
        <circle cx="46.8" cy="35.4" r="0.8" fill="#FFFFFF" />

        {/* Joyful Smile */}
        {v % 3 === 0 ? (
          // Open friendly grin
          <path
            d="M35 42.5 Q40 47.5 45 42.5 Z"
            fill="#FFFFFF"
            stroke="#063B6D"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d="M35 43 Q40 46.8 45 43"
            stroke={gender === 'male' && v === 1 ? '#FFFFFF' : '#063B6D'}
            strokeWidth="2"
            strokeLinecap="round"
          />
        )}

        {/* Stylish Glasses on selected variants */}
        {hasGlasses && (
          <>
            <rect
              x="28.5"
              y="32.5"
              width="10"
              height="7.5"
              rx="3"
              stroke="#063B6D"
              strokeWidth="2"
              fill="#FFFFFF"
              fillOpacity="0.35"
            />
            <rect
              x="41.5"
              y="32.5"
              width="10"
              height="7.5"
              rx="3"
              stroke="#063B6D"
              strokeWidth="2"
              fill="#FFFFFF"
              fillOpacity="0.35"
            />
            <line x1="38.5" y1="36" x2="41.5" y2="36" stroke="#063B6D" strokeWidth="2" />
          </>
        )}

        {/* Headphones on variant 5 */}
        {hasHeadphones && (
          <>
            <path d="M22 36 C22 17, 58 17, 58 36" stroke="#063B6D" strokeWidth="3.2" strokeLinecap="round" />
            <rect x="19" y="32" width="5.5" height="11" rx="2.75" fill={accent} stroke="#063B6D" strokeWidth="1.5" />
            <rect x="55.5" y="32" width="5.5" height="11" rx="2.75" fill={accent} stroke="#063B6D" strokeWidth="1.5" />
          </>
        )}
      </svg>
    </div>
  );
};
