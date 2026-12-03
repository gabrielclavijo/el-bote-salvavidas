import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Lock,
  Mic,
  Scale,
  ShieldAlert,
  Waves,
} from 'lucide-react';
import { RosterEntry, TieSubPhase } from '../types/game';
import { PlayerAvatar } from './PlayerAvatar';
import { CountdownDisplay } from './CountdownDisplay';

/** Límite del voto de desempate: si faltan votos (perdidos o ausentes), decide la ola. */
export const TIE_VOTE_SECONDS = 25;

interface TieBreakerViewProps {
  roundNumber: number;
  subPhase: TieSubPhase;
  tiedIds: string[];
  roster: Record<string, RosterEntry>;
  myPlayerId: string;
  secondsLeft: number;
  myVotedTargetId: string | null;
  votedCount: number;
  totalEligibleVoters: number;
  isUserHost: boolean;
  onAdvanceFromSpeech: () => void;
  onCastTieVote: (targetId: string) => void;
  onForceCloseTieVote: () => void;
}

export const TieBreakerView: React.FC<TieBreakerViewProps> = ({
  roundNumber,
  subPhase,
  tiedIds,
  roster,
  myPlayerId,
  secondsLeft,
  myVotedTargetId,
  votedCount,
  totalEligibleVoters,
  isUserHost,
  onAdvanceFromSpeech,
  onCastTieVote,
  onForceCloseTieVote,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(myVotedTargetId);

  useEffect(() => {
    setSelectedId(myVotedTargetId);
  }, [myVotedTargetId, subPhase, roundNumber]);

  const tiedEntries = tiedIds
    .map((id) => roster[id])
    .filter((entry): entry is RosterEntry => Boolean(entry));

  const amITied = tiedIds.includes(myPlayerId);
  const amIInRoster = Boolean(roster[myPlayerId]);
  const isTimeCritical = secondsLeft <= 10;

  // ==========================================
  // SUB-PHASE 3: OLA IMPREVISTA
  // ==========================================
  if (subPhase === 'SUDDEN_WAVE') {
    return (
      <div className="animate-fade-up mx-auto max-w-3xl">
        <section className="relative overflow-hidden rounded-2xl border border-[#063B6D] bg-white p-8 text-center sm:p-12">
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
          </div>

          <div className="relative z-10 flex flex-col items-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#063B6D] text-[#4CDBB0]">
              <Waves className="h-9 w-9" />
            </div>

            <span className="mt-5 inline-flex items-center rounded-md bg-[#FD956F]/25 px-3 py-1 text-xs font-medium text-[#063B6D]">
              Empate persistente · Resolución automática
            </span>

            <h1 className="mt-3 text-3xl font-semibold text-[#063B6D] sm:text-4xl">
              Ola imprevista
            </h1>

            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#14283C] sm:text-base">
              Como el empate continúa, una ola golpea el bote y elige al azar quién cae al agua
              para continuar el juego sin bloqueos.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              {tiedEntries.map((entry) => (
                <div
                  key={entry.playerId}
                  className="flex items-center gap-3 rounded-xl border border-[#E6E6E6] bg-[#F7F9FA] px-4 py-2.5"
                >
                  <PlayerAvatar
                    name={entry.name}
                    gender={entry.gender}
                    avatarVariant={entry.avatarVariant}
                    size="sm"
                  />
                  <div className="text-left">
                    <p className="text-sm font-medium text-[#063B6D]">{entry.name}</p>
                    <p className="text-xs font-medium text-[#135879]">Rol secreto</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    );
  }

  // ==========================================
  // SUB-PHASE 1: RÉPLICA DE 30 SEGUNDOS
  // ==========================================
  if (subPhase === 'TIE_SPEECH') {
    return (
      <div className="animate-fade-up mx-auto max-w-5xl space-y-6">
        <section
          className={`rounded-2xl border bg-white p-6 sm:p-8 ${
            isTimeCritical ? 'border border-[#FD956F]' : 'border-[#E6E6E6]'
          }`}
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="text-left">
              <div className="inline-flex items-center gap-1.5 rounded-md bg-[#FD956F]/25 px-3 py-1 text-xs font-medium text-[#063B6D]">
                <Scale className="h-3.5 w-3.5" />
                <span>Desempate automático · Réplica 30s</span>
              </div>
              <h1 className="mt-2 text-2xl font-semibold text-[#063B6D] sm:text-3xl">
                Empate en el menor número de votos positivos
              </h1>
              <p className="mt-1 text-sm text-[#14283C]">
                <strong>Tu paso ahora:</strong>{' '}
                {amITied
                  ? 'Tienes 30 segundos junto a tu rival para defender por qué el otro debería salir (sin revelar tu rol secreto).'
                  : 'Escucha la réplica de 30 segundos entre los empatados; luego solo quienes no están empatados votarán para desempatar.'}
              </p>
            </div>

            {isUserHost && (
              <button
                type="button"
                onClick={onAdvanceFromSpeech}
                className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-2xl border-2 border-teal-action bg-teal-action px-4 py-2.5 text-sm font-bold text-navy-blue transition-colors duration-150 ease-out hover:border-aqua-green hover:bg-aqua-green sm:self-center"
              >
                <span>Ir a voto final</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="mt-5">
            <CountdownDisplay
              secondsLeft={secondsLeft}
              totalSeconds={30}
              label="Tiempo de réplica de desempate"
              blinkThreshold={10}
            />
          </div>

          <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-2">
            {tiedEntries.map((entry) => {
              const isMe = entry.playerId === myPlayerId;
              return (
                <div
                  key={entry.playerId}
                  className={`rounded-xl border p-5 text-left ${
                    isMe
                      ? 'border border-[#063B6D] bg-[#FD956F]/15'
                      : 'border-[#E6E6E6] bg-[#F7F9FA]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <PlayerAvatar
                        name={entry.name}
                        gender={entry.gender}
                        avatarVariant={entry.avatarVariant}
                        size="lg"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-base font-medium text-[#063B6D]">
                            {entry.name}
                          </p>
                          {isMe && (
                            <span className="rounded bg-[#063B6D] px-1.5 py-0.5 text-xs font-medium text-white">
                              Tú
                            </span>
                          )}
                        </div>
                        <p className="inline-flex items-center gap-1 truncate text-xs font-medium text-[#207685]">
                          <Lock className="h-3 w-3" />
                          {isMe ? `${entry.character.name} (solo tú)` : 'Rol secreto oculto'}
                        </p>
                      </div>
                    </div>

                    <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#063B6D] px-2.5 py-1 text-xs font-medium text-white">
                      <Mic className="h-3 w-3" />
                      Réplica
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // ==========================================
  // SUB-PHASE 2: VOTACIÓN DE DESEMPATE
  // ==========================================
  const hasSubmitted = Boolean(myVotedTargetId);
  const isChangingSelection = Boolean(selectedId && selectedId !== myVotedTargetId);
  const selectedEntry = tiedEntries.find((e) => e.playerId === selectedId);

  return (
    <div className="animate-fade-up mx-auto max-w-5xl space-y-6">
      <section className="rounded-2xl border border-[#E6E6E6] bg-white p-6 sm:p-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="text-left">
            <div className="inline-flex items-center gap-1.5 rounded-md bg-[#FD956F]/25 px-3 py-1 text-xs font-medium text-[#063B6D]">
              <Scale className="h-3.5 w-3.5" />
              <span>Ronda {roundNumber} · Votación de desempate</span>
            </div>
            <h1 className="mt-2 text-2xl font-semibold text-[#063B6D] sm:text-3xl">
              Decisión final del bote
            </h1>
            <p className="mt-1 text-sm text-[#14283C]">
              Únicamente los jugadores <strong>no empatados</strong> (a bordo y en el agua) eligen
              quién debe salir.
            </p>
          </div>

          <div className="flex flex-col items-start gap-3 sm:items-end">
            <div className="inline-flex items-center gap-2 rounded-xl border border-[#E6E6E6] bg-[#F7F9FA] px-4 py-2.5">
              <Lock className="h-4 w-4 text-[#063B6D]" />
              <span className="text-sm font-medium text-[#063B6D] tabular-nums">
                {votedCount} de {totalEligibleVoters} votos emitidos
              </span>
            </div>
            {isUserHost && (
              <button
                type="button"
                onClick={onForceCloseTieVote}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#063B6D] bg-white px-4 py-2 text-xs font-medium text-[#063B6D] transition-colors hover:bg-[#FD956F]/25"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>Cerrar desempate ahora</span>
              </button>
            )}
          </div>
        </div>
      </section>

      <CountdownDisplay
        secondsLeft={secondsLeft}
        totalSeconds={TIE_VOTE_SECONDS}
        label="Tiempo para votar el desempate"
        blinkThreshold={10}
      />

      {amITied || !amIInRoster ? (
        <section className="rounded-2xl border border-[#E6E6E6] bg-white p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#FD956F]/25 text-[#063B6D]">
            <Scale className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-[#063B6D]">
            {amITied
              ? 'Estás en el desempate — espera el resultado'
              : 'Esperando la votación de desempate'}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[#14283C]">
            El resto de la tripulación (incluyendo quienes ya están en el agua) está votando para
            decidir quién salta del bote.
          </p>
        </section>
      ) : (
        <section className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {tiedEntries.map((entry) => {
              const isSelected = selectedId === entry.playerId;
              return (
                <button
                  key={entry.playerId}
                  type="button"
                  onClick={() => setSelectedId(entry.playerId)}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-5 text-left transition-colors ${
                    isSelected
                      ? 'border border-[#063B6D] bg-[#FD956F]/15'
                      : 'border-[#E6E6E6] bg-white hover:border-[#207685]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <PlayerAvatar
                      name={entry.name}
                      gender={entry.gender}
                      avatarVariant={entry.avatarVariant}
                      size="lg"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-base font-medium text-[#063B6D]">{entry.name}</p>
                      <p className="inline-flex items-center gap-1 truncate text-xs font-medium text-[#135879]">
                        <Lock className="h-3 w-3 text-[#207685]" />
                        Rol secreto oculto
                      </p>
                    </div>
                  </div>
                  <div
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                      isSelected
                        ? 'border-[#063B6D] bg-[#063B6D] text-white'
                        : 'border-[#E6E6E6] bg-white text-transparent'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </div>
                </button>
              );
            })}
          </div>

          <div className="sticky bottom-3 z-20 flex flex-col items-stretch justify-between gap-3 rounded-2xl border border-[#063B6D] bg-white p-4 sm:flex-row sm:items-center">
            <div className="text-left text-sm text-[#14283C]">
              {selectedEntry ? (
                <>
                  Votar para expulsar a{' '}
                  <strong className="text-[#063B6D]">{selectedEntry.name}</strong>
                </>
              ) : (
                <span>Elige entre los empatados para romper el empate.</span>
              )}
            </div>
            <button
              type="button"
              disabled={!selectedId || (hasSubmitted && !isChangingSelection)}
              onClick={() => selectedId && onCastTieVote(selectedId)}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#FD956F] px-6 py-2.5 text-sm font-semibold text-[#063B6D] transition-colors hover:bg-[#fc8356] disabled:cursor-not-allowed disabled:border-soft-gray disabled:bg-soft-gray disabled:text-[#14283C]/55"
            >
              {hasSubmitted && !isChangingSelection ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Voto emitido · Esperando resultado</span>
                </>
              ) : (
                <span>Confirmar voto de desempate</span>
              )}
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
