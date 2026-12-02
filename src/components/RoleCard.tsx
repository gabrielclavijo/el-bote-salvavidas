import React, { useState } from 'react';
import { ChevronDown, Lock } from 'lucide-react';
import { Character } from '../types/game';
import { getRoleAvatar } from '../data/roleAvatars';
import { CATEGORY_BADGE_LABELS } from '../data/characters';

type RoleAvatarSize = 'sm' | 'md' | 'lg' | 'xl';

const ROLE_AVATAR_SIZES: Record<RoleAvatarSize, string> = {
  sm: 'h-10 w-10 rounded-lg',
  md: 'h-16 w-16 rounded-xl',
  lg: 'h-24 w-24 rounded-2xl',
  xl: 'h-40 w-40 rounded-3xl sm:h-48 sm:w-48',
};

/**
 * Avatar del rol secreto. Es cuadrado con esquinas redondeadas y borde navy
 * para no confundirse con los avatares redondos de los jugadores.
 */
type RoleInfo = Pick<Character, 'id' | 'name' | 'title' | 'category'>;

export const RoleAvatar: React.FC<{ character: Pick<Character, 'id' | 'name'>; size?: RoleAvatarSize }> = ({
  character,
  size = 'md',
}) => {
  const art = getRoleAvatar(character.id);
  return (
    <div
      className={`anim-avatar-pop relative shrink-0 overflow-hidden border-2 border-navy-blue ${ROLE_AVATAR_SIZES[size]}`}
      style={{ backgroundColor: art?.bg ?? '#D5F7FF' }}
      role="img"
      aria-label={`Ilustración del rol ${character.name}`}
    >
      {art && (
        <svg
          viewBox="0 0 88 88"
          fill="none"
          className="h-full w-full"
          aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: art.svg }}
        />
      )}
    </div>
  );
};

/** Tarjeta grande del rol: revelación al inicio y al final de la partida. */
export const RoleCardLarge: React.FC<{
  character: RoleInfo;
  eyebrow?: string;
  privateNote?: boolean;
  children?: React.ReactNode;
}> = ({ character, eyebrow, privateNote = false, children }) => (
  <article className="flex flex-col items-center gap-4 rounded-3xl border-2 border-navy-blue bg-white p-6 text-center sm:flex-row sm:items-center sm:gap-6 sm:p-8 sm:text-left">
    <div key={character.id} className="anim-role-flip">
      <RoleAvatar character={character} size="xl" />
    </div>
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
        {eyebrow && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-blue px-3 py-1 text-label-sm text-white">
            {privateNote && <Lock className="h-3.5 w-3.5 text-teal-action" aria-hidden="true" />}
            {eyebrow}
          </span>
        )}
        <span className="rounded-full bg-ocean-tint px-3 py-1 text-label-sm text-navy-blue">
          {CATEGORY_BADGE_LABELS[character.category]}
        </span>
      </div>
      <h2 className="text-headline-lg text-balance text-navy-blue">{character.name}</h2>
      <p className="text-headline-md text-deep-teal">{character.title}</p>
      {children}
    </div>
  </article>
);

/**
 * Tarjeta fija con el rol propio. Solo se renderiza en el dispositivo del
 * jugador dueño del rol, así que nadie más la ve.
 */
export const MyRoleCard: React.FC<{ character: Character; overboard?: boolean }> = ({
  character,
  overboard = false,
}) => {
  const [open, setOpen] = useState(false);
  return (
    <aside
      className="mb-6 rounded-2xl border-2 border-navy-blue bg-white"
      aria-label="Tu rol secreto"
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 rounded-2xl p-3 text-left transition-colors hover:bg-ocean-tint/40 sm:gap-4"
      >
        <RoleAvatar character={character} size="md" />
        <div className="min-w-0 flex-1">
          <p className="inline-flex items-center gap-1.5 text-label-sm text-muted-cyan">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            Tu rol secreto · solo tú lo ves
            {overboard && <span className="anim-chip-in text-light-coral"> · en el agua</span>}
          </p>
          <p className="truncate text-title-md text-navy-blue">{character.name}</p>
          <p className="truncate text-sm text-deep-teal">{character.title}</p>
        </div>
        <ChevronDown
          className={`h-5 w-5 shrink-0 text-navy-blue transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      {open && (
        <p className="mx-3 mb-3 rounded-xl bg-ocean-tint/50 px-4 py-3 text-left text-sm leading-relaxed text-[#14283C]">
          <strong className="font-bold text-navy-blue">Inspiración para tu argumento: </strong>
          {character.ability}
        </p>
      )}
    </aside>
  );
};
