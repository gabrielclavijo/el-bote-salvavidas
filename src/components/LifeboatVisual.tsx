import React from 'react';
import { Anchor, CheckCircle2, Lock, PenLine, Waves } from 'lucide-react';
import { AnimatedCount } from './AnimatedCount';
import { RosterEntry } from '../types/game';
import { PlayerAvatar } from './PlayerAvatar';

interface LifeboatVisualProps {
  aliveEntries: RosterEntry[];
  overboardEntries: RosterEntry[];
  myPlayerId: string;
  activeSpeakerId?: string | null;
  highlightedIds?: string[];
  votedPlayerIds?: Set<string>;
  connectedPlayerIds?: Set<string>;
  revealAllRoles?: boolean;
  compact?: boolean;
}

export const LifeboatVisual: React.FC<LifeboatVisualProps> = ({
  aliveEntries,
  overboardEntries,
  myPlayerId,
  activeSpeakerId = null,
  highlightedIds = [],
  votedPlayerIds,
  connectedPlayerIds,
  revealAllRoles = false,
  compact = false,
}) => {
  const highlightedSet = new Set(highlightedIds);

  return (
    <div className="space-y-5">
      {/* Minimalist Flat 3iS Inflatable Lifeboat Container */}
      <div className="relative overflow-hidden rounded-2xl border border-[#063B6D]/10 bg-[#F1FAF8] px-4 py-6 sm:px-6 sm:py-8">
        {/* Flat Geometric Water Lines */}
        <svg
          className="pointer-events-none absolute inset-x-0 top-3 h-6 w-full text-[#41C0A6]/40"
          viewBox="0 0 800 24"
          fill="none"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 12 Q 50 3, 100 12 T 200 12 T 300 12 T 400 12 T 500 12 T 600 12 T 700 12 T 800 12"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
        {/* Waterline: the boat sits in the water */}
        <svg
          className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 w-full"
          viewBox="0 0 800 120"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 16 Q 60 4, 120 16 T 240 16 T 360 16 T 480 16 T 600 16 T 720 16 T 840 16 V 120 H 0 Z"
            fill="#41C0A6"
            fillOpacity="0.16"
          />
          <path
            d="M0 16 Q 60 4, 120 16 T 240 16 T 360 16 T 480 16 T 600 16 T 720 16 T 840 16"
            stroke="#41C0A6"
            strokeOpacity="0.6"
            strokeWidth="1.5"
            fill="none"
          />
        </svg>

        {/* Boat Header */}
        <div className="relative z-10 mb-4 flex flex-wrap items-center justify-between gap-2 px-2">
          <div className="inline-flex items-center gap-2 rounded-lg border border-[#207685]/30 bg-white px-3 py-1.5 text-xs font-medium text-[#063B6D]">
            <Anchor className="h-3.5 w-3.5 text-[#063B6D]" />
            <span>A bordo del bote</span>
            <span className="rounded bg-[#4CDBB0] px-2 py-0.5 text-xs font-semibold text-[#063B6D]">
              <AnimatedCount value={aliveEntries.length} />
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#135879]">
            <Lock className="h-3.5 w-3.5 text-[#207685]" />
            Roles ocultos hasta el final
          </span>
        </div>

        {/* Minimalist SVG Inflatable Hull Frame */}
        <div className="relative mx-auto max-w-5xl">
          <div className="relative rounded-[28px] border-4 border-[#063B6D] bg-white p-4 shadow-[0_8px_24px_-12px_rgba(6,59,109,0.35)] sm:rounded-[32px] sm:p-5">
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full"
              viewBox="0 0 1000 400"
              preserveAspectRatio="none"
              fill="none"
              aria-hidden="true"
            >
              <rect
                x="10"
                y="10"
                width="980"
                height="380"
                rx="36"
                stroke="#E6E6E6"
                strokeWidth="2"
                strokeDasharray="10 8"
              />
              <path
                d="M24 140 C 12 170, 12 230, 24 260"
                stroke="#4CDBB0"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <path
                d="M976 140 C 988 170, 988 230, 976 260"
                stroke="#4CDBB0"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <line x1="330" y1="2" x2="330" y2="14" stroke="#41C0A6" strokeWidth="4" strokeLinecap="round" />
              <line x1="670" y1="2" x2="670" y2="14" stroke="#41C0A6" strokeWidth="4" strokeLinecap="round" />
              <line x1="330" y1="386" x2="330" y2="398" stroke="#41C0A6" strokeWidth="4" strokeLinecap="round" />
              <line x1="670" y1="386" x2="670" y2="398" stroke="#41C0A6" strokeWidth="4" strokeLinecap="round" />
            </svg>

            {/* Crew Cards Seated Inside the Boat */}
            <div className="relative z-10 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {aliveEntries.map((entry) => {
                const isMe = entry.playerId === myPlayerId;
                const isSpeaking = entry.playerId === activeSpeakerId;
                const isHighlighted = highlightedSet.has(entry.playerId);
                const hasVoted = votedPlayerIds?.has(entry.playerId) ?? false;
                const isDisconnected =
                  connectedPlayerIds !== undefined && !connectedPlayerIds.has(entry.playerId);
                const showRole = isMe || revealAllRoles;

                return (
                  <div
                    key={entry.playerId}
                    className={`relative flex flex-col justify-between rounded-xl border p-4 text-left transition-colors sm:p-4 ${
                      isSpeaking
                        ? 'border-[#063B6D] bg-[#4CDBB0]/15'
                        : isHighlighted
                        ? 'border-[#FD956F] bg-[#FD956F]/15'
                        : isMe
                        ? 'border-[#207685] bg-[#F4FBF9]'
                        : 'border-[#E6E6E6] bg-white'
                    } ${isDisconnected ? 'opacity-55' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <PlayerAvatar
                          name={entry.name}
                          gender={entry.gender}
                          avatarVariant={entry.avatarVariant}
                          size={compact ? 'sm' : 'md'}
                          ringClassName={isSpeaking ? 'border-[#063B6D]' : ''}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-sm font-medium text-[#063B6D]">
                              {entry.name}
                            </p>
                            {isMe && (
                              <span className="shrink-0 rounded bg-[#063B6D] px-1.5 py-0.5 text-xs font-medium text-white">
                                Tú
                              </span>
                            )}
                          </div>
                          {showRole ? (
                            <p key="role-shown" className="anim-chip-in truncate text-xs font-medium text-[#207685]">
                              {entry.character.name}
                            </p>
                          ) : (
                            <p key="role-hidden" className="anim-chip-in inline-flex items-center gap-1 truncate text-xs font-medium text-[#135879]">
                              <Lock className="h-3 w-3 shrink-0 text-[#207685]" />
                              Rol secreto
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        {isSpeaking && (
                          <span className="anim-chip-in inline-flex items-center gap-1 rounded-md bg-[#063B6D] px-2 py-0.5 text-xs font-medium text-white">
                            <PenLine className="h-3 w-3" />
                            Turno
                          </span>
                        )}
                        {hasVoted && (
                          <span
                            className="anim-chip-in inline-flex items-center gap-1 rounded-md bg-[#4CDBB0]/30 px-2 py-0.5 text-xs font-medium text-[#063B6D]"
                            title="Voto emitido"
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            Votó
                          </span>
                        )}
                      </div>
                    </div>

                    {!compact && (
                      <div className="mt-3 border-t border-[#E6E6E6] pt-3">
                        {showRole ? (
                          <>
                            <span className="text-xs font-medium text-[#135879]">
                              {entry.character.title} (solo visible para ti)
                            </span>
                            <p className="mt-1 text-xs leading-relaxed text-[#14283C]">
                              “{entry.character.ability}”
                            </p>
                          </>
                        ) : (
                          <p className="text-xs font-medium text-[#135879]">
                            Identidad oculta. Descúbrela a través de sus argumentos de supervivencia.
                          </p>
                        )}
                      </div>
                    )}

                    {isDisconnected && (
                      <p className="mt-2 text-xs font-medium text-[#135879]">
                        Desconectado
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Overboard Zone ("En el agua (siguen votando)") */}
      {overboardEntries.length > 0 && (
        <section className="rounded-2xl border border-[#41C0A6]/50 bg-white p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#41C0A6]/20 text-[#063B6D]">
                <Waves className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-medium text-[#063B6D]">
                En el agua (siguen votando)
              </h3>
              <span className="rounded bg-[#41C0A6]/25 px-2 py-0.5 text-xs font-medium text-[#063B6D]">
                <AnimatedCount value={overboardEntries.length} />
              </span>
            </div>
            <span className="text-xs font-medium text-[#135879]">
              Siguen votando en cada ronda y competirán por adivinar el rol del ganador
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {overboardEntries.map((entry) => {
              const isMe = entry.playerId === myPlayerId;
              const hasVoted = votedPlayerIds?.has(entry.playerId) ?? false;
              const isDisconnected =
                connectedPlayerIds !== undefined && !connectedPlayerIds.has(entry.playerId);
              const showRole = isMe || revealAllRoles;

              return (
                <div
                  key={entry.playerId}
                  className={`anim-chip-in flex items-center justify-between gap-3 rounded-xl border border-[#E6E6E6] bg-[#F7F9FA] px-3 py-2.5 ${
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
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-sm font-medium text-[#063B6D]">
                          {entry.name}
                        </p>
                        {isMe && (
                          <span className="rounded bg-[#063B6D] px-1.5 py-0.5 text-xs font-medium text-white">
                            Tú
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs text-[#135879]">
                        {showRole ? entry.character.name : 'Rol secreto'}
                        {entry.eliminatedRound ? ` · Ronda ${entry.eliminatedRound}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {hasVoted ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#4CDBB0]/30 px-2 py-0.5 text-xs font-medium text-[#063B6D]">
                        <CheckCircle2 className="h-3 w-3" />
                        Votó
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-md border border-[#41C0A6] bg-white px-2 py-0.5 text-xs font-medium text-[#207685]">
                        Sigue votando
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
