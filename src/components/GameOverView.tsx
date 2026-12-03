import React from 'react';
import { Award, Gift, RotateCcw, Ship, Sparkles, Unlock, Waves } from 'lucide-react';
import { EliminationRecord, GameOutcome, RosterEntry } from '../types/game';
import { PlayerAvatar } from './PlayerAvatar';
import { RoleAvatar, RoleCardLarge } from './RoleCard';

interface GameOverViewProps {
  outcome: GameOutcome;
  survivor?: RosterEntry;
  prizeWinner?: RosterEntry;
  history: EliminationRecord[];
  roster: Record<string, RosterEntry>;
  orderedRoster: RosterEntry[];
  isUserHost: boolean;
  onPlayAgain: () => void;
  /** Texto para quien no puede reiniciar (por ejemplo, qué pasa ahora con las salas y la final). */
  waitingNote?: string;
  playAgainLabel?: string;
}

const REASON_LABELS: Record<EliminationRecord['reason'], string> = {
  lowest_positive: 'Menos votos positivos',
  tie_vote: 'Desempate',
  wave: 'Ola imprevista',
  disconnected: 'Desconexión',
};

export const GameOverView: React.FC<GameOverViewProps> = ({
  outcome,
  survivor,
  prizeWinner,
  history,
  roster,
  orderedRoster,
  isUserHost,
  onPlayAgain,
  waitingNote = 'Esperando a que el administrador inicie otra ronda…',
  playAgainLabel = 'Jugar otra ronda',
}) => {
  const isSunk = outcome === 'SUNK';

  return (
    <div className="animate-fade-up mx-auto max-w-4xl space-y-6">
      {/* Main Outcome Hero */}
      {isSunk ? (
        <section className="rounded-2xl border border-[#FD956F] bg-white p-8 text-center sm:p-12">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FD956F]/25 text-[#063B6D]">
            <Ship className="h-9 w-9 rotate-12" />
          </div>

          <span className="mt-5 inline-flex items-center gap-1.5 rounded-md bg-[#FD956F]/25 px-4 py-1 text-xs font-medium text-[#063B6D]">
            <Waves className="h-3.5 w-3.5" />
            Tiempo límite agotado (00:00)
          </span>

          <h1 className="mt-3 text-3xl font-semibold text-[#063B6D] sm:text-4xl">
            El bote se hundió
          </h1>

          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#14283C] sm:text-base">
            Hubo tanto debate y tan poca decisión que el bote terminó bajo el agua. Esta vez nadie
            gana: todos regresan nadando a la oficina.
          </p>
        </section>
      ) : (
        <div className="space-y-4">
          {/* Boat Survivor Winner */}
          <section className="rounded-2xl border border-[#063B6D] bg-white p-7 text-center sm:p-10">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#063B6D] text-[#4CDBB0]">
              <Award className="h-9 w-9" />
            </div>

            <span className="mt-5 inline-flex items-center gap-1.5 rounded-md bg-[#4CDBB0]/25 px-4 py-1 text-xs font-medium text-[#063B6D]">
              <Sparkles className="h-3.5 w-3.5" />
              Ganador del bote · Rol secreto revelado
            </span>

            {survivor ? (
              <div className="mt-5 flex flex-col items-center">
                <PlayerAvatar
                  name={survivor.name}
                  gender={survivor.gender}
                  avatarVariant={survivor.avatarVariant}
                  size="xl"
                  ringClassName="border-[#063B6D]"
                />
                <h1 className="mt-4 text-3xl font-semibold text-[#063B6D] sm:text-4xl">
                  {survivor.name} sobrevive en el bote
                </h1>
                <div className="mt-6 w-full max-w-3xl">
                  <RoleCardLarge character={survivor.character} eyebrow="Su rol secreto era">
                    <p className="mt-2 rounded-xl bg-ocean-tint/50 px-4 py-3 text-left text-sm leading-relaxed text-[#14283C]">
                      {survivor.character.ability}
                    </p>
                  </RoleCardLarge>
                </div>
              </div>
            ) : (
              <h1 className="mt-4 text-3xl font-semibold text-[#063B6D]">Partida finalizada</h1>
            )}
          </section>

          {/* Special Prize Winner (First to Guess the Winner's Secret Role!) */}
          <section className="rounded-2xl border border-[#41C0A6] bg-[#F4FBF9] p-6 text-left sm:p-7">
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#FD956F] text-[#063B6D]">
                <Gift className="h-7 w-7" />
              </div>

              {prizeWinner ? (
                <div className="flex flex-1 flex-wrap items-center justify-between gap-4">
                  <div>
                    <span className="rounded bg-[#063B6D] px-2.5 py-0.5 text-xs font-medium text-white">
                      Ganador del premio especial
                    </span>
                    <h2 className="mt-1.5 text-xl font-semibold text-[#063B6D] sm:text-2xl">
                      {prizeWinner.name} adivinó primero el rol secreto
                    </h2>
                    <p className="mt-1 text-sm text-[#14283C]">
                      Identificó antes que nadie que{' '}
                      <strong className="text-[#063B6D]">{survivor?.name}</strong> era{' '}
                      <strong className="text-[#207685]">{survivor?.character.name}</strong>.
                    </p>
                  </div>
                  <PlayerAvatar
                    name={prizeWinner.name}
                    gender={prizeWinner.gender}
                    avatarVariant={prizeWinner.avatarVariant}
                    size="lg"
                    ringClassName="border-[#063B6D]"
                  />
                </div>
              ) : (
                <div>
                  <span className="rounded bg-[#E6E6E6] px-2.5 py-0.5 text-xs font-medium text-[#063B6D]">
                    Premio por adivinar rol
                  </span>
                  <h2 className="mt-1.5 text-lg font-semibold text-[#063B6D]">
                    Nadie logró adivinar el rol secreto a tiempo
                  </h2>
                  <p className="mt-1 text-sm text-[#14283C]">
                    {survivor?.name} mantuvo muy bien el misterio de ser{' '}
                    <strong className="text-[#207685]">{survivor?.character.name}</strong>!
                  </p>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* Full Reveal of Everyone's Secret Roles */}
      {orderedRoster.length > 0 && (
        <section className="rounded-2xl border border-[#E6E6E6] bg-white p-6 text-left sm:p-7">
          <div className="flex items-center gap-2">
            <Unlock className="h-4 w-4 text-[#063B6D]" />
            <h2 className="text-base font-semibold text-[#063B6D]">
              Revelación de todos los roles secretos
            </h2>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {orderedRoster.map((entry) => (
              <div
                key={entry.playerId}
                className="flex items-center gap-3 rounded-xl border border-[#E6E6E6] bg-[#F7F9FA] p-3"
              >
                <PlayerAvatar
                  name={entry.name}
                  gender={entry.gender}
                  avatarVariant={entry.avatarVariant}
                  size="sm"
                />
                <RoleAvatar character={entry.character} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#063B6D]">{entry.name}</p>
                  <p className="truncate text-xs font-medium text-[#207685]">
                    {entry.character.name}{' '}
                    <span className="font-medium text-[#135879]">· {entry.character.title}</span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Round-by-Round Timeline */}
      <section className="rounded-2xl border border-[#E6E6E6] bg-white p-6 text-left sm:p-7">
        <h2 className="text-base font-semibold text-[#063B6D]">Bitácora del naufragio</h2>
        <p className="mt-0.5 text-xs font-medium text-[#135879]">
          Resumen de quién cayó al agua en cada ronda.
        </p>

        {history.length === 0 ? (
          <p className="mt-4 rounded-xl border border-[#E6E6E6] bg-[#F7F9FA] p-4 text-center text-sm text-[#135879]">
            No hubo eliminaciones antes del final de la partida.
          </p>
        ) : (
          <ol className="mt-4 divide-y divide-[#E6E6E6]">
            {history.map((item, index) => {
              const entry = roster[item.playerId];
              return (
                <li
                  key={`${item.round}-${item.playerId}-${index}`}
                  className="flex flex-wrap items-center justify-between gap-3 py-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#063B6D] text-xs font-semibold text-white">
                      R{item.round}
                    </span>
                    {entry && (
                      <PlayerAvatar
                        name={entry.name}
                        gender={entry.gender}
                        avatarVariant={entry.avatarVariant}
                        size="sm"
                        dimmed
                      />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#063B6D]">
                        {item.playerName}{' '}
                        <span className="font-medium text-[#135879]">
                          como {item.characterName}
                        </span>
                      </p>
                      <p className="truncate text-xs text-[#14283C]/70">{item.characterTitle}</p>
                    </div>
                  </div>

                  <span
                    className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                      item.reason === 'wave'
                        ? 'bg-[#4CDBB0]/25 text-[#063B6D]'
                        : 'bg-[#FD956F]/25 text-[#063B6D]'
                    }`}
                  >
                    {REASON_LABELS[item.reason]}
                  </span>
                </li>
              );
            })}
          </ol>
        )}

        {/* Play Again Action */}
        <div className="mt-6 border-t border-[#E6E6E6] pt-5">
          {isUserHost ? (
            <button
              type="button"
              onClick={onPlayAgain}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-teal-action bg-teal-action px-6 py-4 text-base font-bold text-navy-blue transition-colors duration-150 ease-out hover:border-aqua-green hover:bg-aqua-green"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{playAgainLabel}</span>
            </button>
          ) : (
            <div className="flex items-center justify-center gap-3 rounded-xl border border-[#41C0A6] bg-[#F4FBF9] px-5 py-4 text-sm font-medium text-[#063B6D]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#4CDBB0]" />
              <span>{waitingNote}</span>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
