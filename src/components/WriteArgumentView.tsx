import React, { useEffect, useState } from 'react';
import { Lock, PenLine, Send, SkipForward, Waves } from 'lucide-react';
import { RosterEntry, TurnEvaluation } from '../types/game';
import { CATEGORY_BADGE_LABELS } from '../data/characters';
import { PlayerAvatar } from './PlayerAvatar';
import { LifeboatVisual } from './LifeboatVisual';
import { CountdownDisplay } from './CountdownDisplay';

interface WriteArgumentViewProps {
  roundNumber: number;
  turnOrder: string[];
  currentTurnIndex: number;
  roster: Record<string, RosterEntry>;
  roundEvaluations: Record<string, TurnEvaluation>;
  aliveEntries: RosterEntry[];
  overboardEntries: RosterEntry[];
  myPlayerId: string;
  secondsLeft: number;
  writeDuration: number;
  validateDuration: number;
  isUserHost: boolean;
  connectedPlayerIds: Set<string>;
  onDraftChange: (text: string) => void;
  onSubmitArgument: (text: string) => void;
  onHostForceAdvance: () => void;
}

export const WriteArgumentView: React.FC<WriteArgumentViewProps> = ({
  roundNumber,
  turnOrder,
  currentTurnIndex,
  roster,
  roundEvaluations,
  aliveEntries,
  overboardEntries,
  myPlayerId,
  secondsLeft,
  writeDuration,
  validateDuration,
  isUserHost,
  connectedPlayerIds,
  onDraftChange,
  onSubmitArgument,
  onHostForceAdvance,
}) => {
  const writerId = turnOrder[currentTurnIndex] ?? null;
  const writer = writerId ? roster[writerId] : undefined;
  const myEntry = roster[myPlayerId];
  const isMyTurn = writerId === myPlayerId;
  const isTimeCritical = secondsLeft <= 10;

  const [draft, setDraft] = useState('');
  const [hasSubmitted, setHasSubmitted] = useState(false);

  useEffect(() => {
    setDraft('');
    setHasSubmitted(false);
  }, [roundNumber, currentTurnIndex, writerId]);

  const handleChange = (value: string) => {
    setDraft(value);
    onDraftChange(value);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || hasSubmitted) return;
    setHasSubmitted(true);
    onSubmitArgument(draft.trim());
  };

  return (
    <div className="animate-fade-up mx-auto max-w-5xl space-y-6">
      {/* Contextual Instruction Strip */}
      <div
        className={`rounded-xl border px-4 py-3 text-left text-sm ${
          isMyTurn
            ? 'border-[#063B6D] bg-[#4CDBB0]/20 font-medium text-[#063B6D]'
            : 'border-[#E6E6E6] bg-white text-[#14283C]'
        }`}
      >
        <strong className="font-medium text-[#063B6D]">Tu paso ahora: </strong>
        {isMyTurn
          ? `Tienes ${writeDuration} segundos para escribir tu argumento de supervivencia defendiendo tu rol secreto (sin decir explícitamente quién eres).`
          : `${writer?.name ?? 'El participante actual'} está escribiendo su argumento (${writeDuration}s). Al enviarlo, tendrás ${validateDuration} segundos para votarlo como Válido o No válido.`}
      </div>

      {/* Main Writing Card */}
      <section
        className={`rounded-2xl border bg-white p-6 transition-colors sm:p-8 ${
          isTimeCritical
            ? 'border border-[#FD956F]'
            : isMyTurn
            ? 'border border-[#063B6D]'
            : 'border-[#E6E6E6]'
        }`}
      >
        {/* Top Meta Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[#4CDBB0]/25 px-3 py-1 text-xs font-medium text-[#063B6D]">
              <PenLine className="h-3.5 w-3.5" />
              Ronda {roundNumber} · Escribir argumento (
              {Math.min(currentTurnIndex + 1, turnOrder.length)}/{turnOrder.length})
            </span>
            {isMyTurn && (
              <span className="inline-flex items-center rounded-md bg-[#063B6D] px-3 py-1 text-xs font-medium text-white">
                Es tu turno de escribir
              </span>
            )}
          </div>

          {isUserHost && (
            <button
              type="button"
              onClick={onHostForceAdvance}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#063B6D] bg-white px-4 py-2 text-xs font-medium text-[#063B6D] transition-colors hover:bg-[#063B6D] hover:text-white sm:text-sm"
            >
              <span>Pasar a votación</span>
              <SkipForward className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Large Prominent Countdown Timer (blinks at <= 10s) */}
        <div className="mt-5">
          <CountdownDisplay
            secondsLeft={secondsLeft}
            totalSeconds={writeDuration}
            label="Tiempo para escribir argumento"
            blinkThreshold={10}
          />
        </div>

        {/* Active Writer Identity — ROLE STRICTLY HIDDEN FROM OTHER PLAYERS! */}
        {writer && (
          <div className="mt-6 flex flex-col items-start gap-5 sm:flex-row sm:items-center">
            <PlayerAvatar
              name={writer.name}
              gender={writer.gender}
              avatarVariant={writer.avatarVariant}
              size="xl"
              ringClassName={isTimeCritical ? 'border-[#FD956F]' : 'border-[#063B6D]'}
            />
            <div className="min-w-0 flex-1 text-left">
              {isMyTurn ? (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#063B6D] px-2.5 py-0.5 text-xs font-medium text-white">
                      <Lock className="h-3 w-3 text-[#4CDBB0]" />
                      Tu rol secreto (solo tú lo ves)
                    </span>
                    <span className="rounded bg-[#E6E6E6]/70 px-2.5 py-0.5 text-xs font-medium text-[#063B6D]">
                      {CATEGORY_BADGE_LABELS[writer.character.category]}
                    </span>
                  </div>
                  <h1 className="mt-1.5 text-2xl font-semibold text-[#063B6D] sm:text-3xl">
                    {writer.character.name}
                  </h1>
                  <p className="mt-0.5 text-sm font-medium text-[#207685]">
                    {writer.character.title}
                  </p>
                  <p className="mt-3 rounded-xl border border-[#41C0A6]/60 bg-[#F4FBF9] px-4 py-2.5 text-xs leading-relaxed text-[#14283C] sm:text-sm">
                    <strong className="font-medium text-[#063B6D]">Pista privada: </strong>
                    {writer.character.ability}
                  </p>
                </>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#E6E6E6]/80 px-2.5 py-0.5 text-xs font-medium text-[#063B6D]">
                    <Lock className="h-3 w-3 text-[#207685]" />
                    Rol secreto oculto
                  </span>
                  <h1 className="mt-1.5 text-2xl font-semibold text-[#063B6D] sm:text-3xl">
                    {writer.name}
                  </h1>
                  <p className="mt-1 text-sm font-medium text-[#135879]">
                    Presta atención a su argumento: si gana el bote, podrás adivinar su rol secreto
                    para llevarte el premio.
                  </p>
                </>
              )}
            </div>
          </div>
        )}

        {/* Interactive Form for Active Writer OR Waiting Card for Others */}
        <div className="mt-6 border-t border-[#E6E6E6] pt-6">
          {isMyTurn ? (
            <form onSubmit={handleSubmit} className="space-y-4 text-left">
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <label
                    htmlFor="survival-argument-textarea"
                    className="text-xs font-medium text-[#063B6D]"
                  >
                    Escribe tu argumento de supervivencia
                  </label>
                  <span className="text-xs font-medium text-[#135879] tabular-nums">
                    {draft.length}/320
                  </span>
                </div>
                <textarea
                  id="survival-argument-textarea"
                  rows={4}
                  maxLength={320}
                  value={draft}
                  disabled={hasSubmitted}
                  onChange={(e) => handleChange(e.target.value)}
                  placeholder="Convence a los demás de por qué mereces quedarte en el bote sin decir el nombre de tu personaje…"
                  autoFocus
                  className="w-full resize-none rounded-xl border border-[#207685] bg-white p-4 text-sm leading-relaxed text-[#14283C] outline-none placeholder:text-[#14283C]/55 focus:border-[#063B6D] sm:text-base"
                />
                <p className="mt-1.5 text-xs text-[#135879]">
                  Si se acaba el tiempo, se enviará automáticamente lo que hayas alcanzado a
                  escribir.
                </p>
              </div>

              <div className="flex flex-col items-stretch justify-end gap-3 sm:flex-row">
                <button
                  type="submit"
                  disabled={!draft.trim() || hasSubmitted}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 border-teal-action bg-teal-action px-6 py-3 text-sm font-bold text-navy-blue transition-colors duration-150 ease-out hover:border-aqua-green hover:bg-aqua-green disabled:cursor-not-allowed disabled:border-soft-gray disabled:bg-soft-gray disabled:text-[#14283C]/55"
                >
                  <Send className="h-4 w-4" />
                  <span>{hasSubmitted ? 'Argumento enviado' : 'Enviar mi argumento ahora'}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="rounded-xl border border-[#41C0A6]/60 bg-[#F4FBF9] p-6 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#063B6D] text-[#4CDBB0]">
                <PenLine className="h-5 w-5" />
              </div>
              <h2 className="mt-3 text-base font-semibold text-[#063B6D]">
                {writer?.name ?? 'El tripulante'} está escribiendo su argumento de supervivencia…
              </h2>
              <p className="mx-auto mt-1 max-w-lg text-sm text-[#14283C]">
                Prepárate: en cuanto lo envíe, tendrás{' '}
                <strong className="text-[#063B6D]">{validateDuration} segundos</strong> para
                decidir si es <strong className="text-[#063B6D]">Válido (positivo)</strong> o{' '}
                <strong className="text-[#063B6D]">No válido</strong>.
              </p>
            </div>
          )}
        </div>

        {/* Turn Progress Strip */}
        <div className="mt-6 border-t border-[#E6E6E6] pt-4 text-left">
          <p className="mb-2.5 text-xs font-medium text-[#135879]">
            Orden de defensa en la Ronda {roundNumber}
          </p>
          <div className="flex flex-wrap gap-2">
            {turnOrder.map((pid, idx) => {
              const entry = roster[pid];
              if (!entry) return null;
              const done = Boolean(roundEvaluations[pid]);
              const current = idx === currentTurnIndex;
              return (
                <div
                  key={pid}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-medium ${
                    current
                      ? 'border-[#063B6D] bg-[#063B6D] font-medium text-white'
                      : done
                      ? 'border-[#41C0A6] bg-[#4CDBB0]/20 text-[#063B6D]'
                      : 'border-[#E6E6E6] bg-white text-[#135879]'
                  }`}
                >
                  <span>{idx + 1}.</span>
                  <span className="max-w-[140px] truncate">{entry.name}</span>
                  {done && <span className="text-xs font-semibold">✓</span>}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Personal Secret Role Reminder when Waiting (only visible to self) */}
      {myEntry && !isMyTurn && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#207685]/40 bg-white px-4 py-3 text-left text-xs sm:text-sm">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 shrink-0 text-[#063B6D]" />
            <span>
              <strong className="text-[#063B6D]">Tu rol secreto:</strong> {myEntry.character.name}{' '}
              <span className="text-[#135879]">({myEntry.character.title})</span>
            </span>
          </div>
          {myEntry.status === 'overboard' && (
            <span className="inline-flex items-center gap-1 rounded-md bg-[#41C0A6]/20 px-2.5 py-0.5 text-xs font-medium text-[#063B6D]">
              <Waves className="h-3.5 w-3.5" />
              En el agua · Sigues votando
            </span>
          )}
        </div>
      )}

      <LifeboatVisual
        aliveEntries={aliveEntries}
        overboardEntries={overboardEntries}
        myPlayerId={myPlayerId}
        activeSpeakerId={writerId}
        connectedPlayerIds={connectedPlayerIds}
        compact
      />
    </div>
  );
};
