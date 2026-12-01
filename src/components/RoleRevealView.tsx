import React from 'react';
import { ArrowRight, Lock } from 'lucide-react';
import { RosterEntry } from '../types/game';
import { CATEGORY_BADGE_LABELS } from '../data/characters';
import { LifeboatVisual } from './LifeboatVisual';
import { CountdownDisplay } from './CountdownDisplay';

interface RoleRevealViewProps {
  aliveEntries: RosterEntry[];
  overboardEntries: RosterEntry[];
  myEntry?: RosterEntry;
  myPlayerId: string;
  writeDuration: number;
  validateDuration: number;
  secondsLeft: number;
  isUserHost: boolean;
  connectedPlayerIds: Set<string>;
  onSkipReveal: () => void;
}

export const RoleRevealView: React.FC<RoleRevealViewProps> = ({
  aliveEntries,
  overboardEntries,
  myEntry,
  myPlayerId,
  writeDuration,
  validateDuration,
  secondsLeft,
  isUserHost,
  connectedPlayerIds,
  onSkipReveal,
}) => {
  return (
    <div className="animate-fade-up mx-auto max-w-5xl space-y-6">
      {/* Top Countdown & Secret Role Notice */}
      <div className="space-y-5 rounded-2xl border border-[#E6E6E6] bg-white p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="text-left">
            <p className="text-xs font-medium text-[#207685]">
              Rol asignado automáticamente · Solo visible para ti
            </p>
            <h1 className="mt-1 text-xl font-semibold text-[#063B6D] sm:text-2xl">
              Guarda tu secreto y prepárate para defenderte
            </h1>
            <p className="mt-1 text-sm text-[#14283C]">
              Tendrás <strong>{writeDuration}s</strong> para escribir tu argumento de supervivencia
              sin revelar tu nombre de personaje. Los demás tendrán{' '}
              <strong>{validateDuration}s</strong> para votarlo como <strong>Válido</strong> o{' '}
              <strong>No válido</strong>.
            </p>
          </div>

          {isUserHost && (
            <button
              type="button"
              onClick={onSkipReveal}
              className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-2xl border-2 border-teal-action bg-teal-action px-4 py-3 text-sm font-bold text-navy-blue transition-colors duration-150 ease-out hover:border-aqua-green hover:bg-aqua-green sm:self-center"
            >
              <span>Iniciar ronda 1</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>

        <CountdownDisplay
          secondsLeft={secondsLeft}
          totalSeconds={10}
          label="La ronda 1 comienza en"
          blinkThreshold={10}
        />
      </div>

      {/* Personal Secret Character Card (ONLY visible to this player) */}
      {myEntry && (
        <div className="space-y-3 rounded-2xl border border-[#063B6D] bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-md bg-[#063B6D] px-3 py-1 text-xs font-medium text-white">
              <Lock className="h-3.5 w-3.5 text-[#4CDBB0]" />
              <span>Tu rol secreto (nadie más puede verlo)</span>
            </div>
            <span className="rounded-md bg-[#4CDBB0]/25 px-2.5 py-0.5 text-xs font-medium text-[#063B6D]">
              {CATEGORY_BADGE_LABELS[myEntry.character.category]}
            </span>
          </div>

          <div className="flex flex-col gap-1 text-left sm:flex-row sm:items-baseline sm:gap-3">
            <h2 className="text-2xl font-semibold text-[#063B6D]">
              {myEntry.character.name}
            </h2>
            <span className="text-sm font-medium text-[#135879]">
              {myEntry.character.title}
            </span>
          </div>

          <p className="rounded-xl border border-[#41C0A6]/60 bg-[#F4FBF9] px-4 py-3 text-left text-sm leading-relaxed text-[#14283C]">
            <strong className="font-medium text-[#063B6D]">Inspiración para tu argumento: </strong>
            {myEntry.character.ability}
          </p>
        </div>
      )}

      {/* Minimalist SVG Inflatable Lifeboat (Other players' roles masked as Rol secreto) */}
      <LifeboatVisual
        aliveEntries={aliveEntries}
        overboardEntries={overboardEntries}
        myPlayerId={myPlayerId}
        connectedPlayerIds={connectedPlayerIds}
      />
    </div>
  );
};
