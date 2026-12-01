import React from 'react';
import { ArrowRight, Lock, ThumbsUp, Waves } from 'lucide-react';
import { RosterEntry, RoundResultData } from '../types/game';
import { PlayerAvatar } from './PlayerAvatar';
import { LifeboatVisual } from './LifeboatVisual';
import { CountdownDisplay } from './CountdownDisplay';

interface RoundResultViewProps {
  result: RoundResultData | null;
  roster: Record<string, RosterEntry>;
  aliveEntries: RosterEntry[];
  overboardEntries: RosterEntry[];
  myPlayerId: string;
  secondsLeft: number;
  isUserHost: boolean;
  connectedPlayerIds: Set<string>;
  onContinue: () => void;
}

export const RoundResultView: React.FC<RoundResultViewProps> = ({
  result,
  roster,
  aliveEntries,
  overboardEntries,
  myPlayerId,
  secondsLeft,
  isUserHost,
  connectedPlayerIds,
  onContinue,
}) => {
  const eliminated = result?.eliminatedId ? roster[result.eliminatedId] : undefined;
  const maxVotes = Math.max(1, ...(result?.tallies.map((t) => t.votes) ?? [1]));
  const isPositiveVoteRound = result?.reason === 'lowest_positive';

  return (
    <div className="animate-fade-up mx-auto max-w-5xl space-y-6">
      {/* Main Announcement Card */}
      <section className="rounded-2xl border border-[#FD956F] bg-white p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="text-left">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[#FD956F]/25 px-3 py-1 text-xs font-medium text-[#063B6D]">
              <Waves className="h-3.5 w-3.5" />
              {result?.reason === 'wave'
                ? `Ronda ${result.round} · Decisión de la Ola imprevista`
                : result?.reason === 'tie_vote'
                ? `Ronda ${result.round} · Resultado del desempate`
                : `Ronda ${result?.round ?? 1} · Menos votos positivos`}
            </span>

            {eliminated ? (
              <h1 className="mt-3 text-2xl font-semibold text-[#063B6D] sm:text-3xl">
                {eliminated.name} cae al agua
              </h1>
            ) : (
              <h1 className="mt-3 text-2xl font-semibold text-[#063B6D] sm:text-3xl">
                Ronda cerrada
              </h1>
            )}
          </div>

          {isUserHost && (
            <button
              type="button"
              onClick={onContinue}
              className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-2xl border-2 border-teal-action bg-teal-action px-4 py-2.5 text-sm font-bold text-navy-blue transition-colors duration-150 ease-out hover:border-aqua-green hover:bg-aqua-green sm:self-center"
            >
              <span>
                {aliveEntries.length <= 1 ? 'Adivinar rol del ganador' : 'Siguiente ronda'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="mt-5">
          <CountdownDisplay
            secondsLeft={secondsLeft}
            totalSeconds={6}
            label={
              aliveEntries.length <= 1
                ? 'Pasando a adivinar el rol del ganador en'
                : 'Siguiente ronda en'
            }
            blinkThreshold={10}
          />
        </div>

        {/* Eliminated Spotlight (Role remains hidden!) */}
        {eliminated && (
          <div className="mt-5 flex flex-col items-start gap-4 rounded-xl border border-[#FD956F] bg-[#FD956F]/15 p-4 text-left sm:flex-row sm:items-center sm:p-5">
            <PlayerAvatar
              name={eliminated.name}
              gender={eliminated.gender}
              avatarVariant={eliminated.avatarVariant}
              size="lg"
              ringClassName="border-[#063B6D]"
            />
            <div className="min-w-0 flex-1">
              <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#063B6D]">
                <Lock className="h-4 w-4 text-[#207685]" />
                {eliminated.playerId === myPlayerId
                  ? `Tu rol secreto (${eliminated.character.name}) sigue oculto`
                  : 'Su rol secreto sigue oculto hasta el final'}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-[#14283C]">
                {result?.reason === 'wave'
                  ? 'Una ola imprevista resolvió el empate y lo arrojó por la borda. Pasa a «En el agua» y seguirá votando en las próximas rondas.'
                  : result?.reason === 'tie_vote'
                  ? 'El desempate decidió arrojarlo por la borda. Desde «En el agua» seguirá validando argumentos en las próximas rondas.'
                  : 'Obtuvo el menor número de votos positivos en esta ronda y cae al agua. Sigue votando en las próximas rondas y podrá ganar el premio final adivinando el rol del ganador!'}
              </p>
            </div>
          </div>
        )}

        {/* Vote Tally Breakdown */}
        {result && result.tallies.length > 0 && (
          <div className="mt-6 border-t border-[#E6E6E6] pt-5 text-left">
            <div className="mb-3 flex items-center gap-2">
              <ThumbsUp className="h-4 w-4 text-[#063B6D]" />
              <p className="text-xs font-medium text-[#135879]">
                {isPositiveVoteRound
                  ? 'Votos positivos recibidos por cada defensa'
                  : 'Conteo de votos del desempate'}
              </p>
            </div>
            <div className="space-y-3.5">
              {result.tallies.map((tally) => {
                const entry = roster[tally.targetId];
                if (!entry) return null;
                const isOut = tally.targetId === result.eliminatedId;
                const widthPct =
                  tally.votes === 0 ? 4 : Math.max(10, Math.round((tally.votes / maxVotes) * 100));

                return (
                  <div
                    key={tally.targetId}
                    className={`rounded-xl border p-4 ${
                      isOut ? 'border-[#FD956F] bg-[#FD956F]/10' : 'border-[#E6E6E6] bg-[#F7F9FA]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                      <span className="font-medium text-[#063B6D]">
                        {entry.name}{' '}
                        <span className="font-medium text-[#135879]">· Rol secreto</span>
                      </span>
                      <span className="font-semibold text-[#063B6D] tabular-nums">
                        {isPositiveVoteRound
                          ? `${tally.votes} ${tally.votes === 1 ? 'voto positivo' : 'votos positivos'}`
                          : `${tally.votes} ${tally.votes === 1 ? 'voto' : 'votos'}`}
                      </span>
                    </div>

                    <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#E6E6E6]">
                      <div
                        className={`h-full rounded-full ${
                          isOut ? 'bg-[#FD956F]' : 'bg-[#4CDBB0]'
                        }`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>

                    {tally.argumentText && (
                      <p className="mt-2 text-xs leading-relaxed text-[#14283C]/80">
                        “{tally.argumentText}”
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Updated Boat + Water Zone */}
      <LifeboatVisual
        aliveEntries={aliveEntries}
        overboardEntries={overboardEntries}
        myPlayerId={myPlayerId}
        connectedPlayerIds={connectedPlayerIds}
        compact
      />
    </div>
  );
};
