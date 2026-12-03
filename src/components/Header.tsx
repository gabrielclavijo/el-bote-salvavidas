import React, { useState } from 'react';
import { BookOpen, Check, Copy, Timer, Volume2, VolumeX } from 'lucide-react';
import { GamePhase } from '../types/game';

interface HeaderProps {
  roomCode?: string;
  phase: GamePhase;
  roundNumber: number;
  boatSecondsLeft: number | null;
  muted: boolean;
  onToggleMute: () => void;
  onOpenRules: () => void;
  /** Sala que se está viendo cuando la partida se divide en salas. */
  tableLabel?: string;
}

function formatMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const Header: React.FC<HeaderProps> = ({
  roomCode,
  phase,
  roundNumber,
  boatSecondsLeft,
  muted,
  onToggleMute,
  onOpenRules,
  tableLabel,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const input = document.createElement('input');
      input.value = window.location.href;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const isBoatCritical = boatSecondsLeft !== null && boatSecondsLeft <= 60;
  const showRoundBadge = phase !== 'LOBBY' && phase !== 'GAME_OVER' && roundNumber > 0;

  return (
    <header className="sticky top-0 z-30 border-b border-[#E6E6E6] bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
        {/* Top-left Official 3iS Brand Lockup (min 50px digital height for wordmark, logomark on tight screens) */}
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <div className="flex shrink-0 items-center py-0.5 pr-1">
            {/* Desktop Wordmark (50px height, clear safezone) */}
            <img
              src="./brand/3is-wordmark-color.png"
              alt="3iS — information · innovation · impact"
              className="hidden h-12 w-auto object-contain md:block"
            />
            {/* Mobile Logomark when horizontal space is tight */}
            <img
              src="./brand/3is-logomark-color.png"
              alt="3iS"
              className="block h-10 w-auto object-contain md:hidden"
            />
          </div>

          <div className="h-8 w-px shrink-0 bg-[#E6E6E6]" aria-hidden="true" />

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-sm font-semibold tracking-tight text-[#063B6D] sm:text-base">
                El Bote Salvavidas
              </span>
              {tableLabel && (
                <span className="inline-flex rounded-md bg-[#063B6D] px-2.5 py-0.5 text-xs font-medium text-white">
                  {tableLabel}
                </span>
              )}
              {showRoundBadge && (
                <span className="hidden rounded-md bg-[#4CDBB0]/25 px-2.5 py-0.5 text-xs font-medium text-[#063B6D] sm:inline-flex">
                  Ronda {roundNumber}
                </span>
              )}
            </div>
            <p className="hidden text-xs font-medium text-[#207685] sm:block">
              Dinámica de debate en equipo
            </p>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Optional Global Boat Countdown */}
          {boatSecondsLeft !== null && phase !== 'LOBBY' && (
            <div
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium tabular-nums transition-colors sm:px-3 sm:text-sm ${
                isBoatCritical
                  ? 'border-[#FD956F] bg-[#FD956F]/25 text-[#063B6D]'
                  : 'border-[#E6E6E6] bg-[#F7F9FA] text-[#063B6D]'
              }`}
              title="Tiempo restante antes de que se hunda el bote"
            >
              <Timer
                className={`h-4 w-4 ${
                  isBoatCritical ? ' text-[#063B6D]' : 'text-[#207685]'
                }`}
              />
              <span>{formatMMSS(boatSecondsLeft)}</span>
            </div>
          )}

          {/* Room Code Copy Pill */}
          {roomCode && (
            <button
              type="button"
              onClick={handleCopyInvite}
              className="hidden items-center gap-1.5 rounded-lg border border-[#E6E6E6] bg-white px-3 py-2 text-xs font-medium text-[#135879] transition-colors hover:border-[#207685] hover:text-[#063B6D] lg:inline-flex"
              title="Copiar enlace de invitación"
            >
              <span>Sala</span>
              <span className="font-medium text-[#063B6D]">{roomCode}</span>
              {copied ? (
                <Check className="h-3.5 w-3.5 text-[#41C0A6]" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-[#207685]" />
              )}
            </button>
          )}

          {/* Audio Toggle */}
          <button
            type="button"
            onClick={onToggleMute}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E6E6E6] bg-white text-[#063B6D] transition-colors hover:border-[#207685]"
            title={muted ? 'Activar sonidos' : 'Silenciar sonidos'}
            aria-label={muted ? 'Activar sonidos' : 'Silenciar sonidos'}
          >
            {muted ? <VolumeX className="h-4 w-4 text-[#135879]" /> : <Volume2 className="h-4 w-4" />}
          </button>

          {/* Rules (30s) Button */}
          <button
            type="button"
            onClick={onOpenRules}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-2xl border-2 border-muted-cyan bg-white px-4 text-label-lg whitespace-nowrap text-navy-blue transition-colors duration-150 ease-out hover:bg-ocean-tint"
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            <span>
              Reglas<span className="hidden sm:inline"> (30s)</span>
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};
