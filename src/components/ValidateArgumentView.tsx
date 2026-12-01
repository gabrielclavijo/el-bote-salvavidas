import React from 'react';
import {
  CheckCircle2,
  Lock,
  SkipForward,
  ThumbsDown,
  ThumbsUp,
  Waves,
} from 'lucide-react';
import { RosterEntry } from '../types/game';
import { PlayerAvatar } from './PlayerAvatar';
import { CountdownDisplay } from './CountdownDisplay';

interface ValidateArgumentViewProps {
  roundNumber: number;
  turnOrder: string[];
  currentTurnIndex: number;
  authorEntry?: RosterEntry;
  argumentText: string;
  overboardEntries: RosterEntry[];
  myPlayerId: string;
  myEntry?: RosterEntry;
  myVote: boolean | null;
  votedCount: number;
  totalEligibleEvaluators: number;
  votedPlayerIds: Set<string>;
  connectedPlayerIds: Set<string>;
  secondsLeft: number;
  validateDuration: number;
  isUserHost: boolean;
  onCastValidation: (isValid: boolean) => void;
  onHostForceAdvance: () => void;
}

export const ValidateArgumentView: React.FC<ValidateArgumentViewProps> = ({
  roundNumber,
  turnOrder,
  currentTurnIndex,
  authorEntry,
  argumentText,
  overboardEntries,
  myPlayerId,
  myEntry,
  myVote,
  votedCount,
  totalEligibleEvaluators,
  votedPlayerIds,
  connectedPlayerIds,
  secondsLeft,
  validateDuration,
  isUserHost,
  onCastValidation,
  onHostForceAdvance,
}) => {
  const isAuthor = authorEntry?.playerId === myPlayerId;
  const isSpectator = !myEntry;
  const amIOverboard = myEntry?.status === 'overboard';
  const isLastParticipant = currentTurnIndex >= turnOrder.length - 1;
  const isTimeCritical = secondsLeft <= 10;

  return (
    <div className="animate-fade-up mx-auto max-w-5xl space-y-6">
      {/* Contextual Clear Instruction Strip */}
      <div
        className={`rounded-xl border px-4 py-3 text-left text-sm ${
          !isAuthor && !isSpectator
            ? 'border-[#063B6D] bg-[#4CDBB0]/20 font-medium text-[#063B6D]'
            : 'border-[#E6E6E6] bg-white text-[#14283C]'
        }`}
      >
        <strong className="font-medium text-[#063B6D]">Tu paso ahora: </strong>
        {isAuthor
          ? 'Los demás participantes están votando tu argumento. Quien termine la ronda con menos votos positivos caerá al agua.'
          : isSpectator
          ? 'Te uniste con la partida en curso y estás observando esta evaluación como espectador.'
          : `Lee el argumento de ${authorEntry?.name ?? 'este participante'} y vota en ${validateDuration} segundos si es Válido (positivo) o No válido.`}
      </div>

      {/* Main Argument & Validation Card */}
      <section
        className={`rounded-2xl border bg-white p-6 sm:p-8 ${
          isTimeCritical ? 'border border-[#FD956F]' : 'border-[#E6E6E6]'
        }`}
      >
        {/* Top Meta Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[#063B6D] px-3 py-1 text-xs font-medium text-white">
              Ronda {roundNumber} · Votación de argumento (
              {Math.min(currentTurnIndex + 1, turnOrder.length)}/{turnOrder.length})
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E6E6E6] bg-[#F7F9FA] px-3 py-1 text-xs font-medium text-[#063B6D] tabular-nums">
              <Lock className="h-3.5 w-3.5 text-[#207685]" />
              {votedCount} de {totalEligibleEvaluators} votos emitidos
            </span>
          </div>

          {isUserHost && (
            <button
              type="button"
              onClick={onHostForceAdvance}
              className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-teal-action bg-teal-action px-4 py-2 text-xs font-bold text-navy-blue transition-colors duration-150 ease-out hover:border-aqua-green hover:bg-aqua-green sm:text-sm"
            >
              <span>{isLastParticipant ? 'Cerrar ronda' : 'Siguiente participante'}</span>
              <SkipForward className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Large Prominent Countdown Timer (blinks at <= 10s!) */}
        <div className="mt-5">
          <CountdownDisplay
            secondsLeft={secondsLeft}
            totalSeconds={validateDuration}
            label="Tiempo para votar este argumento"
            blinkThreshold={10}
          />
        </div>

        {/* Author + Written Argument Display (ROLE STRICTLY HIDDEN!) */}
        {authorEntry && (
          <div className="mt-6 space-y-5">
            <div className="flex items-center gap-4 text-left">
              <PlayerAvatar
                name={authorEntry.name}
                gender={authorEntry.gender}
                avatarVariant={authorEntry.avatarVariant}
                size="lg"
                ringClassName="border-[#063B6D]"
              />
              <div className="min-w-0">
                <span className="text-lg font-semibold text-[#063B6D]">{authorEntry.name}</span>
                <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#207685]">
                  <Lock className="h-3.5 w-3.5" />
                  {isAuthor
                    ? `Tu rol secreto: ${authorEntry.character.name} (oculto para los demás)`
                    : 'Rol secreto oculto · Evalúa su argumento'}
                </p>
              </div>
            </div>

            {/* Big Written Argument Box */}
            <div className="rounded-2xl border border-[#063B6D] bg-[#F4FBF9] p-5 text-left sm:p-6">
              <p className="text-xs font-medium text-[#207685]">
                Argumento de supervivencia escrito por {authorEntry.name}
              </p>
              <blockquote className="mt-3 text-lg leading-relaxed font-medium text-[#14283C] sm:text-xl">
                “{argumentText}”
              </blockquote>
            </div>
          </div>
        )}

        {/* Voting Controls (Válido vs No válido) */}
        <div className="mt-6 border-t border-[#E6E6E6] pt-6">
          {isAuthor ? (
            <div className="rounded-xl border border-[#E6E6E6] bg-[#F7F9FA] p-5 text-center">
              <p className="text-sm font-medium text-[#063B6D]">
                Este es tu argumento — esperando la votación del resto del equipo
              </p>
              <p className="mt-1 text-xs text-[#135879]">
                Han votado {votedCount} de {totalEligibleEvaluators} participantes. Los votos
                individuales permanecen en secreto.
              </p>
            </div>
          ) : isSpectator ? (
            <div className="rounded-xl border border-[#E6E6E6] bg-[#F7F9FA] p-4 text-center text-sm text-[#135879]">
              Observando evaluación en curso ({votedCount} de {totalEligibleEvaluators} votos).
            </div>
          ) : (
            <div className="space-y-4">
              {amIOverboard && (
                <div className="flex items-center gap-3 rounded-xl border border-[#41C0A6] bg-[#F4FBF9] px-4 py-2.5 text-left text-xs font-medium text-[#14283C] sm:text-sm">
                  <Waves className="h-4 w-4 shrink-0 text-[#063B6D]" />
                  <span>
                    Estás <strong className="text-[#063B6D]">en el agua</strong>, pero tu voto
                    sigue contando para definir quién se queda en el bote.
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* VÁLIDO (Voto positivo) */}
                <button
                  type="button"
                  onClick={() => onCastValidation(true)}
                  className={`flex min-h-20 items-center justify-between gap-4 rounded-xl border px-5 py-4 text-left transition-colors ${
                    myVote === true
                      ? 'border-[#063B6D] bg-[#4CDBB0] text-[#063B6D]'
                      : 'border-[#41C0A6] bg-white text-[#063B6D] hover:bg-[#4CDBB0]/25'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                        myVote === true
                          ? 'bg-[#063B6D] text-[#4CDBB0]'
                          : 'bg-[#4CDBB0]/25 text-[#063B6D]'
                      }`}
                    >
                      <ThumbsUp className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-base font-semibold text-[#063B6D]">
                        Válido (Voto positivo)
                      </p>
                      <p className="text-xs font-medium text-[#135879]">
                        El argumento convence y merece quedarse
                      </p>
                    </div>
                  </div>
                  {myVote === true && (
                    <CheckCircle2 className="h-6 w-6 shrink-0 text-[#063B6D]" />
                  )}
                </button>

                {/* NO VÁLIDO */}
                <button
                  type="button"
                  onClick={() => onCastValidation(false)}
                  className={`flex min-h-20 items-center justify-between gap-4 rounded-xl border px-5 py-4 text-left transition-colors ${
                    myVote === false
                      ? 'border-[#063B6D] bg-[#FD956F] text-[#063B6D]'
                      : 'border-[#FD956F] bg-white text-[#063B6D] hover:bg-[#FD956F]/25'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                        myVote === false
                          ? 'bg-[#063B6D] text-[#FD956F]'
                          : 'bg-[#FD956F]/25 text-[#063B6D]'
                      }`}
                    >
                      <ThumbsDown className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-base font-semibold text-[#063B6D]">No válido</p>
                      <p className="text-xs font-medium text-[#135879]">
                        El argumento no convence para salvar su puesto
                      </p>
                    </div>
                  </div>
                  {myVote === false && (
                    <CheckCircle2 className="h-6 w-6 shrink-0 text-[#063B6D]" />
                  )}
                </button>
              </div>

              {myVote !== null && (
                <p className="text-center text-xs font-medium text-[#207685]">
                  Tu voto fue registrado ({myVote ? 'Válido' : 'No válido'}). Puedes cambiarlo antes
                  de que termine el tiempo.
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Lower Section: En el agua (siguen votando) */}
      {overboardEntries.length > 0 && (
        <section className="rounded-2xl border border-[#41C0A6]/50 bg-white p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#41C0A6]/20 text-[#063B6D]">
                <Waves className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-medium text-[#063B6D]">En el agua (siguen votando)</h3>
              <span className="rounded bg-[#41C0A6]/25 px-2 py-0.5 text-xs font-medium text-[#063B6D]">
                {overboardEntries.length}
              </span>
            </div>
            <span className="text-xs font-medium text-[#135879]">
              Su voto positivo o negativo cuenta en cada evaluación
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {overboardEntries.map((entry) => {
              const hasVoted = votedPlayerIds.has(entry.playerId);
              const isDisconnected = !connectedPlayerIds.has(entry.playerId);
              return (
                <div
                  key={entry.playerId}
                  className={`flex items-center justify-between gap-3 rounded-xl border border-[#E6E6E6] bg-[#F7F9FA] px-3 py-2.5 ${
                    isDisconnected ? 'opacity-50' : ''
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <PlayerAvatar
                      name={entry.name}
                      gender={entry.gender}
                      avatarVariant={entry.avatarVariant}
                      size="sm"
                      dimmed
                    />
                    <div className="min-w-0 text-left">
                      <p className="truncate text-sm font-medium text-[#063B6D]">
                        {entry.name}
                        {entry.playerId === myPlayerId ? ' (Tú)' : ''}
                      </p>
                      <p className="truncate text-xs text-[#135879]">Rol secreto</p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-md px-2.5 py-0.5 text-xs font-medium ${
                      hasVoted
                        ? 'bg-[#4CDBB0]/30 text-[#063B6D]'
                        : 'border border-[#41C0A6] bg-white text-[#207685]'
                    }`}
                  >
                    {hasVoted ? 'Evaluó' : 'Evaluando…'}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
