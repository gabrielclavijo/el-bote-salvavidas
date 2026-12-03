import React, { useState } from 'react';
import { Check, Copy, Crown, Edit3, Sailboat } from 'lucide-react';
import {
  BoatLimitOption,
  DeckOption,
  GameSettings,
  PlayerCustomProfile,
  ValidateDurationOption,
  WriteDurationOption,
} from '../types/game';
import { DECK_LABELS } from '../data/characters';
import { PlayerAvatar } from './PlayerAvatar';
import { LobbyBoatIllustration } from './LobbyBoatIllustration';
import { AnimatedCount } from './AnimatedCount';

export interface ConnectedLobbyPlayer {
  id: string;
  name: string;
  gender: PlayerCustomProfile['gender'];
  avatarVariant: number;
  joined: boolean;
  acceptedRules: boolean;
}

interface LobbyViewProps {
  players: ConnectedLobbyPlayer[];
  myPlayerId: string;
  hostPlayerId?: string;
  isUserHost: boolean;
  roomCode?: string;
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onStartGame: () => void;
  onEditMyProfile: () => void;
  /** Cómo se repartirán los jugadores listos (una sala o varias y final). */
  planNote?: string;
}

const DECK_OPTIONS: DeckOption[] = ['historical', 'fiction', 'office', 'mixed'];
const WRITE_OPTIONS: WriteDurationOption[] = [30, 45, 60];
const VALIDATE_OPTIONS: ValidateDurationOption[] = [15, 20, 30];
const BOAT_LIMIT_OPTIONS: { value: BoatLimitOption; label: string }[] = [
  { value: 0, label: 'Sin límite' },
  { value: 10, label: '10 min' },
  { value: 15, label: '15 min' },
];

const pillClass = (selected: boolean) =>
  `rounded-full border-2 px-4 py-2 text-label-lg tabular-nums transition-colors duration-150 ease-out ${
    selected
      ? 'border-navy-blue bg-navy-blue text-white'
      : 'border-soft-gray bg-white text-navy-blue hover:border-muted-cyan'
  }`;

interface PillGroupProps<T extends string | number> {
  title: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  columns?: boolean;
  hint?: string;
}

function PillGroup<T extends string | number>({
  title,
  options,
  value,
  onChange,
  columns = false,
  hint,
}: PillGroupProps<T>) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-title-md text-navy-blue">{title}</h3>
      <div
        className={columns ? 'grid grid-cols-3 gap-2' : 'flex flex-wrap gap-2'}
        role="radiogroup"
        aria-label={title}
      >
        {options.map((opt) => {
          const selected = opt.value === value;
          return (
            <button
              key={String(opt.value)}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(opt.value)}
              className={pillClass(selected)}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
      {hint && <p className="text-xs leading-relaxed text-deep-teal">{hint}</p>}
    </div>
  );
}

export const LobbyView: React.FC<LobbyViewProps> = ({
  players,
  myPlayerId,
  hostPlayerId,
  isUserHost,
  roomCode,
  settings,
  onUpdateSettings,
  onStartGame,
  onEditMyProfile,
  planNote,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      const input = document.createElement('input');
      input.value = window.location.href;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  // El administrador dirige la partida y no juega.
  const readyPlayers = players.filter(
    (p) => p.joined && p.acceptedRules && p.id !== hostPlayerId
  );
  const canStart = readyPlayers.length >= 2;

  return (
    <div className="animate-fade-up mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 lg:grid-cols-12">
      {/* Columna izquierda: presentación + ilustración */}
      <section className="flex flex-col gap-6 text-left lg:col-span-6">
        <div className="flex flex-col gap-2">
          <div>
            <span className="inline-flex items-center rounded-full bg-muted-cyan px-3 py-1 text-label-sm text-white">
              Rompehielos multijugador · 3iS
            </span>
          </div>
          <h1 className="text-display-lg-mobile text-balance text-navy-blue sm:text-display-lg">
            El Bote Salvavidas
          </h1>
          <h2 className="text-headline-md text-balance text-deep-teal">
            Defiende tu lugar a bordo en menos de un minuto
          </h2>
          <p className="max-w-prose text-body-lg text-pretty text-[#14283C]">
            {isUserHost
              ? 'Comparte esta pantalla en tu reunión. Cada participante recibe un personaje secreto en su celular y tiene segundos para convencer al equipo de no caer al agua.'
              : 'Ya estás en la sala. Cuando el administrador inicie la partida recibirás un personaje secreto que solo tú podrás ver.'}
          </p>
        </div>

        <div className="overflow-hidden rounded-2xl border-2 border-soft-gray bg-[#F4F7FA]">
          <LobbyBoatIllustration className="block h-auto w-full" />
        </div>
      </section>

      {/* Columna derecha: tarjeta de sala */}
      <section className="lg:col-span-6">
        <div className="flex flex-col gap-6 rounded-2xl border-2 border-muted-cyan bg-white p-6 sm:p-8">
          {/* Código de sala + copiar enlace */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-soft-gray p-4">
            <div className="flex flex-col gap-1 text-left">
              <span className="text-label-sm text-deep-teal">Código para unirse</span>
              <span className="text-headline-lg text-navy-blue tabular-nums">
                Sala {roomCode ?? '—'}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border-2 border-muted-cyan bg-white px-4 py-2.5 text-label-lg text-navy-blue transition-colors duration-150 ease-out hover:bg-ocean-tint"
            >
              {copied ? (
                <Check className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
              <span aria-live="polite">{copied ? 'Enlace copiado' : 'Copiar enlace'}</span>
            </button>
          </div>

          {/* Configuración (solo administrador) */}
          {isUserHost && (
            <>
              <PillGroup<DeckOption>
                title="Mazo de personajes"
                options={DECK_OPTIONS.map((d) => ({ value: d, label: DECK_LABELS[d].label }))}
                value={settings.deck}
                onChange={(deck) => onUpdateSettings({ ...settings, deck })}
                hint={DECK_LABELS[settings.deck].description}
              />

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <PillGroup<WriteDurationOption>
                  title="Tiempo para escribir"
                  options={WRITE_OPTIONS.map((s) => ({ value: s, label: `${s}s` }))}
                  value={settings.writeDuration}
                  onChange={(writeDuration) => onUpdateSettings({ ...settings, writeDuration })}
                  columns
                />
                <PillGroup<ValidateDurationOption>
                  title="Tiempo para votar"
                  options={VALIDATE_OPTIONS.map((s) => ({ value: s, label: `${s}s` }))}
                  value={settings.validateDuration}
                  onChange={(validateDuration) =>
                    onUpdateSettings({ ...settings, validateDuration })
                  }
                  columns
                />
              </div>

              <PillGroup<BoatLimitOption>
                title="Tiempo límite del bote"
                options={BOAT_LIMIT_OPTIONS}
                value={settings.boatLimitMinutes}
                onChange={(boatLimitMinutes) =>
                  onUpdateSettings({ ...settings, boatLimitMinutes })
                }
                columns
                hint="Si llega a 00:00, el bote se hunde y pierden todos."
              />
            </>
          )}

          {/* Tripulación conectada */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-title-md text-navy-blue">Tripulación conectada</h3>
              <span className="text-label-sm text-muted-cyan tabular-nums">
                <AnimatedCount value={readyPlayers.length} />{' '}
                {readyPlayers.length === 1 ? 'listo' : 'listos'} a bordo
              </span>
            </div>

            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {players.map((player) => {
                const isMe = player.id === myPlayerId;
                const isPlayerHost = player.id === hostPlayerId;
                const isReady = player.joined && player.acceptedRules;
                const status = isPlayerHost
                  ? 'Administrador'
                  : isReady
                  ? 'Listo'
                  : player.joined
                  ? 'Leyendo reglas…'
                  : 'Creando perfil…';

                return (
                  <li
                    key={player.id}
                    className={`flex items-center gap-2 rounded-2xl border p-2 ${
                      isMe ? 'border-muted-cyan bg-ocean-tint/40' : 'border-soft-gray bg-white'
                    }`}
                  >
                    <span className="anim-bob shrink-0">
                      <PlayerAvatar
                        name={player.name}
                        gender={player.gender}
                        avatarVariant={player.avatarVariant}
                        size="sm"
                      />
                    </span>
                    <div className="min-w-0 flex-1 text-left">
                      <p className="flex items-center gap-1 truncate text-label-sm text-navy-blue">
                        <span className="truncate">{player.joined ? player.name : 'Ingresando…'}</span>
                        {isPlayerHost && (
                          <Crown
                            className="h-3.5 w-3.5 shrink-0 text-muted-cyan"
                            aria-label="Administrador de la partida"
                          />
                        )}
                      </p>
                      <p className="text-xs text-deep-teal">{status}</p>
                    </div>
                    {isMe && (
                      <button
                        type="button"
                        onClick={onEditMyProfile}
                        className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-xl border-2 border-soft-gray bg-white px-2.5 py-1 text-label-sm text-navy-blue transition-colors hover:border-muted-cyan"
                        aria-label="Editar tu nombre o avatar"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Editar</span>
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Acción principal */}
          {isUserHost ? (
            <div className="flex flex-col gap-2">
              <button
                type="button"
                disabled={!canStart}
                onClick={onStartGame}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-teal-action bg-teal-action px-6 py-4 text-title-md text-navy-blue transition-colors duration-150 ease-out hover:border-aqua-green hover:bg-aqua-green disabled:cursor-not-allowed disabled:border-soft-gray disabled:bg-soft-gray disabled:text-[#14283C]/55"
              >
                <Sailboat className="h-5 w-5" aria-hidden="true" />
                <span>Comenzar partida</span>
              </button>
              {!canStart ? (
                <p className="text-center text-xs text-deep-teal">
                  Se necesitan al menos 2 jugadores listos para zarpar. Tú diriges la partida y no
                  juegas.
                </p>
              ) : (
                planNote && <p className="text-center text-xs text-deep-teal">{planNote}</p>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-center gap-3 rounded-2xl border-2 border-soft-gray bg-white px-4 py-4 text-label-lg text-navy-blue">
              <span className="h-2.5 w-2.5 rounded-full bg-teal-action" aria-hidden="true" />
              <span>Esperando a que el administrador inicie la partida</span>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
