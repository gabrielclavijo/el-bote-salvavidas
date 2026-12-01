import type { CSSProperties } from 'react';
import { PlayerGender } from '../types/game';

/**
 * Hoja de avatares ilustrados: public/avatars/avatar-sheet.jpg (1248 × 832 px).
 * 3 grupos de 5 columnas × 10 filas = 50 avatares por grupo:
 * masculino (izquierda), femenino (centro) y neutro (derecha).
 * Las coordenadas se midieron sobre la imagen (bandas de píxeles no blancos).
 */
export const AVATAR_SHEET_URL = './avatars/avatar-sheet.jpg';
const SHEET_W = 1248;
const SHEET_H = 832;
/** Lado del recorte cuadrado de cada avatar, en píxeles de la hoja. */
const CROP = 68;

const COL_CENTERS = [
  68.5, 143, 217, 291, 365, // masculino
  476, 549.5, 623.5, 697.5, 771, // femenino
  882.5, 956, 1030.5, 1104.5, 1178.5, // neutro
];
const ROW_TOPS = [41, 118, 194, 271, 347, 423, 499, 575, 651, 727];

export const AVATARS_PER_GROUP = 50;
const COLUMNS_PER_GROUP = 5;

const GROUP_OFFSET: Record<PlayerGender, number> = {
  male: 0,
  female: 1,
  neutral: 2,
};

export function normalizeAvatarIndex(variant: number): number {
  return ((Math.trunc(variant) % AVATARS_PER_GROUP) + AVATARS_PER_GROUP) % AVATARS_PER_GROUP;
}

/** Estilos CSS para mostrar el avatar `variant` del grupo `gender` como recorte de la hoja. */
export function avatarSpriteStyle(gender: PlayerGender, variant: number): CSSProperties {
  const index = normalizeAvatarIndex(variant);
  const col = GROUP_OFFSET[gender] * COLUMNS_PER_GROUP + (index % COLUMNS_PER_GROUP);
  const row = Math.floor(index / COLUMNS_PER_GROUP);
  const x0 = COL_CENTERS[col] - CROP / 2;
  const y0 = ROW_TOPS[row] - 3;
  return {
    backgroundImage: `url(${AVATAR_SHEET_URL})`,
    backgroundRepeat: 'no-repeat',
    backgroundSize: `${(SHEET_W / CROP) * 100}% ${(SHEET_H / CROP) * 100}%`,
    backgroundPosition: `${(x0 / (SHEET_W - CROP)) * 100}% ${(y0 / (SHEET_H - CROP)) * 100}%`,
  };
}
