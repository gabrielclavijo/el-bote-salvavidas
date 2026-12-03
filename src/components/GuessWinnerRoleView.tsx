import React, { useEffect, useState } from 'react';
import { Award, Eye, Gift, Lock, Search, Sparkles } from 'lucide-react';
import { GuessOption, RosterEntry } from '../types/game';
import { CATEGORY_BADGE_LABELS } from '../data/characters';
import { PlayerAvatar } from './PlayerAvatar';
import { RoleAvatar, RoleCardLarge } from './RoleCard';
import { CountdownDisplay } from './CountdownDisplay';

interface GuessWinnerRoleViewProps {
  winner?: RosterEntry;
  winnerArguments: string[];
  guessOptions: GuessOption[];
  myPlayerId: string;
  secondsLeft: number;
  totalGuessSeconds: number;
  isUserHost: boolean;
  /** Quien mira sin jugar (administrador o espectador de la final) no puede adivinar. */
  spectator?: boolean;
  onSubmitGuess: (characterId: string) => void;
  onHostRevealNow: () => void;
}

export const GuessWinnerRoleView: React.FC<GuessWinnerRoleViewProps> = ({
  winner,
  winnerArguments,
  guessOptions,
  myPlayerId,
  secondsLeft,
  totalGuessSeconds,
  isUserHost,
  spectator = false,
  onSubmitGuess,
  onHostRevealNow,
}) => {
  const isWinner = winner?.playerId === myPlayerId;
  const [wrongAttempts, setWrongAttempts] = useState<Set<string>>(new Set());
  const [cooldownSec, setCooldownSec] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const t = window.setInterval(() => {
      setCooldownSec((c) => (c <= 1 ? 0 : c - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [cooldownSec]);

  const handlePickOption = (opt: GuessOption) => {
    if (isWinner || spectator || cooldownSec > 0 || wrongAttempts.has(opt.id) || !winner) return;

    if (opt.id === winner.character.id) {
      setFeedback('Acertaste. Registrando tu premio…');
      onSubmitGuess(opt.id);
    } else {
      setWrongAttempts((prev) => new Set(prev).add(opt.id));
      setCooldownSec(3);
      setFeedback(`No era ${opt.name}. Espera 3 segundos antes de intentar otra opción.`);
    }
  };

  const filteredOptions = guessOptions.filter((opt) => {
    const q = filter.trim().toLowerCase();
    if (!q) return true;
    return (
      opt.name.toLowerCase().includes(q) ||
      opt.title.toLowerCase().includes(q)
    );
  });

  return (
    <div className="animate-fade-up mx-auto max-w-5xl space-y-6">
      {/* Winner Celebration + Countdown Header */}
      <section className="rounded-2xl border border-[#063B6D] bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 rounded-md bg-[#4CDBB0]/25 px-3 py-1 text-xs font-medium text-[#063B6D]">
            <Gift className="h-4 w-4" />
            <span>Ronda extra · premio al primero que adivine</span>
          </div>
          {isUserHost && (
            <button
              type="button"
              onClick={onHostRevealNow}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#063B6D] bg-white px-4 py-2 text-xs font-medium text-[#063B6D] transition-colors hover:bg-[#063B6D] hover:text-white sm:text-sm"
            >
              <Eye className="h-4 w-4" />
              <span>Revelar rol y terminar</span>
            </button>
          )}
        </div>

        <div className="mt-5">
          <CountdownDisplay
            secondsLeft={secondsLeft}
            totalSeconds={totalGuessSeconds}
            label="Tiempo para adivinar el rol secreto del ganador"
            blinkThreshold={10}
          />
        </div>

        {/* Winner Card with Role Still Secret */}
        {winner && (
          <div className="mt-6 flex flex-col items-start gap-5 rounded-2xl border border-[#41C0A6] bg-[#F4FBF9] p-5 text-left sm:flex-row sm:items-center">
            <PlayerAvatar
              name={winner.name}
              gender={winner.gender}
              avatarVariant={winner.avatarVariant}
              size="xl"
              ringClassName="border-[#063B6D]"
            />
            <div className="min-w-0 flex-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#207685]">
                <Award className="h-4 w-4 text-[#063B6D]" />
                <span>Ganador del bote salvavidas</span>
              </div>
              <h1 className="mt-1 text-2xl font-semibold text-[#063B6D] sm:text-3xl">
                {winner.name} es el último sobreviviente
              </h1>
              <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-md bg-[#063B6D] px-3 py-1 text-xs font-medium text-white">
                <Lock className="h-3.5 w-3.5 text-[#4CDBB0]" />
                {isWinner
                  ? `Tu rol secreto: ${winner.character.name} (solo tú lo ves)`
                  : `¿Qué personaje secreto era ${winner.name}?`}
              </p>
            </div>
          </div>
        )}

        {/* Clues: Winner's written arguments during the game */}
        {winnerArguments.length > 0 && (
          <div className="mt-5 text-left">
            <p className="mb-2 text-xs font-medium text-[#135879]">
              Pistas · Argumentos que escribió {winner?.name} durante la partida
            </p>
            <div className="space-y-2">
              {winnerArguments.map((arg, idx) => (
                <blockquote
                  key={idx}
                  className="rounded-xl border border-[#E6E6E6] bg-[#F7F9FA] px-4 py-2.5 text-xs leading-relaxed font-medium text-[#14283C] sm:text-sm"
                >
                  <strong className="text-[#063B6D]">Ronda {idx + 1}:</strong> “{arg}”
                </blockquote>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Guessing Grid for All Other Players OR Waiting Card for Winner */}
      {spectator && !isWinner ? (
        <section className="rounded-2xl border border-[#E6E6E6] bg-white p-6 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#063B6D] text-[#4CDBB0]">
            <Eye className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-xl font-semibold text-[#063B6D]">Los jugadores están adivinando</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#14283C]">
            Gana un premio quien primero adivine el personaje secreto del sobreviviente.
          </p>
        </section>
      ) : isWinner ? (
        <section className="space-y-4">
          <div className="rounded-2xl border border-[#E6E6E6] bg-white p-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#063B6D] text-[#4CDBB0]">
              <Sparkles className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-xl font-semibold text-[#063B6D]">Te quedaste en el bote</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#14283C]">
              Los demás compiten por ser el primero en adivinar tu personaje secreto.
            </p>
          </div>
          {winner && (
            <RoleCardLarge
              character={winner.character}
              eyebrow="Tu rol secreto · solo tú lo ves"
              privateNote
            />
          )}
        </section>
      ) : (
        <section className="rounded-2xl border border-[#E6E6E6] bg-white p-6 text-left sm:p-7">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold text-[#063B6D]">
                Toca el personaje que crees que era {winner?.name}
              </h2>
              <p className="mt-0.5 text-xs font-medium text-[#135879]">
                El primero en acertar gana el premio especial. Si fallas, esperarás 3 segundos para
                reintentar.
              </p>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#207685]" />
              <input
                type="text"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Filtrar personaje"
                aria-label="Filtrar personajes"
                className="w-full rounded-xl border border-[#E6E6E6] bg-[#F7F9FA] py-2 pr-3 pl-9 text-xs font-medium text-[#14283C] outline-none focus:border-[#063B6D] focus:bg-white"
              />
            </div>
          </div>

          {feedback && (
            <div
              className={`mt-4 rounded-xl border px-4 py-2.5 text-xs font-medium sm:text-sm ${
                cooldownSec > 0
                  ? 'border-[#FD956F] bg-[#FD956F]/20 text-[#063B6D]'
                  : 'border-[#41C0A6] bg-[#4CDBB0]/25 text-[#063B6D]'
              }`}
            >
              {feedback} {cooldownSec > 0 ? `(${cooldownSec}s)` : ''}
            </div>
          )}

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {filteredOptions.map((opt) => {
              const isEliminatedGuess = wrongAttempts.has(opt.id);
              const isDisabled = isEliminatedGuess || cooldownSec > 0;

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => handlePickOption(opt)}
                  aria-label={`${opt.name}, ${opt.title}`}
                  className={`flex flex-col items-center gap-2 rounded-2xl border-2 p-3 text-center transition-colors ${
                    isEliminatedGuess
                      ? 'cursor-not-allowed border-[#E6E6E6] bg-[#F7F9FA] opacity-45 line-through'
                      : cooldownSec > 0
                      ? 'cursor-wait border-[#E6E6E6] bg-white opacity-70'
                      : 'cursor-pointer border-[#E6E6E6] bg-white hover:border-[#063B6D] hover:bg-[#4CDBB0]/15'
                  }`}
                >
                  <RoleAvatar character={opt} size="lg" />
                  <div className="flex w-full flex-col gap-0.5">
                    <p className="text-sm font-semibold text-[#063B6D]">{opt.name}</p>
                    <p className="text-xs font-medium text-[#135879]">{opt.title}</p>
                    <span className="mx-auto mt-1 rounded-full bg-ocean-tint px-2 py-0.5 text-xs font-medium text-navy-blue">
                      {CATEGORY_BADGE_LABELS[opt.category]}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
