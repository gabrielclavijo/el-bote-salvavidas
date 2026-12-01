import React, { useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  Crown,
  Edit3,
  Layers,
  Lock,
  PenLine,
  Play,
  Sliders,
  Timer,
  Users,
} from 'lucide-react';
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
}

const DECK_OPTIONS: DeckOption[] = ['mixed', 'historical', 'fiction', 'office'];
const WRITE_OPTIONS: WriteDurationOption[] = [30, 45, 60];
const VALIDATE_OPTIONS: ValidateDurationOption[] = [15, 20, 30];
const BOAT_LIMIT_OPTIONS: { value: BoatLimitOption; label: string }[] = [
  { value: 0, label: 'Sin límite' },
  { value: 10, label: '10 min' },
  { value: 15, label: '15 min' },
];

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
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      const input = document.createElement('input');
      input.value = window.location.href;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  const readyPlayers = players.filter((p) => p.joined && p.acceptedRules);
  const canStart = readyPlayers.length >= 2;

  return (
    <div className="animate-fade-up mx-auto max-w-6xl space-y-6">
      {/* Top Room Banner */}
      <div className="rounded-2xl border border-[#E6E6E6] bg-white p-6 sm:p-7">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div className="max-w-xl text-left">
            <span className="inline-flex items-center rounded-md bg-[#4CDBB0]/25 px-3 py-1 text-xs font-bold tracking-wide text-[#063B6D] uppercase">
              Paso 3 de 3 · {isUserHost ? 'Iniciar partida (Administrador)' : 'Sala lista'}
            </span>
            <h1 className="mt-2.5 text-2xl font-extrabold text-[#063B6D] sm:text-3xl">
              {isUserHost
                ? 'Todo listo para zarpar'
                : 'Esperando a que el administrador inicie el juego'}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-black">
              {isUserHost
                ? 'Cuando inicies la partida, el sistema asignará automáticamente un rol secreto a cada participante.'
                : 'En cuanto el administrador inicie la partida, recibirás automáticamente tu rol secreto (solo tú podrás verlo).'}
            </p>
          </div>

          <div className="flex shrink-0 flex-col items-stretch gap-2.5 sm:flex-row md:flex-col">
            {roomCode && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E6E6E6] bg-[#F7F9FA] px-4 py-2.5">
                <span className="text-xs font-semibold text-[#135879]">Código de sala</span>
                <span className="text-base font-extrabold tracking-widest text-[#063B6D]">
                  {roomCode}
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#063B6D] bg-white px-5 py-2.5 text-sm font-bold text-[#063B6D] transition hover:bg-[#063B6D] hover:text-white"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-[#41C0A6]" />
                  <span>¡Enlace copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>Copiar enlace de invitación</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Connected Crew */}
        <section
          className={`rounded-2xl border border-[#E6E6E6] bg-white p-6 ${
            isUserHost ? 'lg:col-span-5' : 'lg:col-span-7'
          }`}
        >
          <div className="flex items-center justify-between border-b border-[#E6E6E6] pb-4">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#063B6D]" />
              <h2 className="text-base font-bold text-[#063B6D]">Tripulación en sala</h2>
            </div>
            <span className="rounded-md bg-[#4CDBB0] px-2.5 py-0.5 text-xs font-extrabold text-[#063B6D]">
              {readyPlayers.length} {readyPlayers.length === 1 ? 'listo' : 'listos'}
            </span>
          </div>

          <ul className="mt-4 space-y-2.5">
            {players.map((player) => {
              const isMe = player.id === myPlayerId;
              const isPlayerHost = player.id === hostPlayerId;
              const isReady = player.joined && player.acceptedRules;

              return (
                <li
                  key={player.id}
                  className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 ${
                    isMe
                      ? 'border-[#207685] bg-[#F4FBF9]'
                      : 'border-[#E6E6E6] bg-[#F7F9FA]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <PlayerAvatar
                      name={player.name}
                      gender={player.gender}
                      avatarVariant={player.avatarVariant}
                      size="sm"
                    />
                    <div className="min-w-0 text-left">
                      <p className="truncate text-sm font-bold text-[#063B6D]">
                        {player.joined ? player.name : 'Ingresando...'}
                      </p>
                      <p className="text-xs font-medium text-[#135879]">
                        {isPlayerHost
                          ? 'Administrador · Listo'
                          : isReady
                          ? 'Instrucciones aceptadas · Listo'
                          : player.joined
                          ? 'Leyendo instrucciones...'
                          : 'Creando perfil...'}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {isMe && (
                      <button
                        type="button"
                        onClick={onEditMyProfile}
                        className="inline-flex items-center gap-1 rounded-md border border-[#207685] bg-white px-2 py-1 text-[11px] font-bold text-[#063B6D] transition hover:bg-[#4CDBB0]/20"
                        title="Cambiar tu nombre o avatar"
                      >
                        <Edit3 className="h-3 w-3" />
                        <span>Editar</span>
                      </button>
                    )}
                    {isPlayerHost && (
                      <span
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#063B6D] text-[#4CDBB0]"
                        title="Administrador de la partida"
                      >
                        <Crown className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          {isUserHost && !canStart && (
            <div className="mt-4 rounded-xl border border-[#207685]/40 bg-[#F4FBF9] p-3.5 text-left text-xs leading-relaxed text-black">
              Se necesitan al menos <strong className="text-[#063B6D]">2 jugadores listos</strong>{' '}
              (que hayan ingresado y aceptado las instrucciones) para iniciar.
            </div>
          )}
        </section>

        {/* Right Column: ADMIN ONLY sees Configuration Panel; NON-ADMIN sees clean Ready Status */}
        {isUserHost ? (
          <section className="flex flex-col justify-between rounded-2xl border border-[#E6E6E6] bg-white p-6 lg:col-span-7">
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E6E6] pb-4">
                <div className="flex items-center gap-2 text-left">
                  <Sliders className="h-4 w-4 text-[#063B6D]" />
                  <div>
                    <h2 className="text-base font-bold text-[#063B6D]">
                      Configuración de la partida
                    </h2>
                    <p className="text-xs font-medium text-[#135879]">
                      Panel exclusivo del administrador (oculto para los demás jugadores).
                    </p>
                  </div>
                </div>
                <span className="rounded-md bg-[#063B6D] px-2.5 py-1 text-[10px] font-bold tracking-wider text-white uppercase">
                  Solo Admin
                </span>
              </div>

              {/* 1. Deck Selection */}
              <div>
                <label className="mb-2.5 flex items-center gap-2 text-xs font-bold tracking-wider text-[#063B6D] uppercase">
                  <Layers className="h-3.5 w-3.5 text-[#063B6D]" />
                  Mazo de personajes secretos
                </label>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {DECK_OPTIONS.map((deckKey) => {
                    const selected = settings.deck === deckKey;
                    const info = DECK_LABELS[deckKey];
                    return (
                      <button
                        key={deckKey}
                        type="button"
                        onClick={() => onUpdateSettings({ ...settings, deck: deckKey })}
                        className={`cursor-pointer rounded-xl border p-3.5 text-left transition ${
                          selected
                            ? 'border-[#063B6D] bg-[#4CDBB0]/20'
                            : 'border-[#E6E6E6] bg-white hover:border-[#207685]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-[#063B6D]">{info.label}</span>
                          {selected && <span className="h-2.5 w-2.5 rounded-full bg-[#063B6D]" />}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-black">
                          {info.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Write Time (45s default) & Validation Time (15s default) */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2.5 flex items-center gap-2 text-xs font-bold tracking-wider text-[#063B6D] uppercase">
                    <PenLine className="h-3.5 w-3.5 text-[#063B6D]" />
                    Tiempo para escribir
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {WRITE_OPTIONS.map((sec) => {
                      const selected = settings.writeDuration === sec;
                      return (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => onUpdateSettings({ ...settings, writeDuration: sec })}
                          className={`cursor-pointer rounded-xl border py-2.5 text-sm font-bold transition ${
                            selected
                              ? 'border-[#063B6D] bg-[#063B6D] text-white'
                              : 'border-[#E6E6E6] bg-white text-[#063B6D] hover:border-[#207685]'
                          }`}
                        >
                          {sec}s
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="mb-2.5 flex items-center gap-2 text-xs font-bold tracking-wider text-[#063B6D] uppercase">
                    <Clock className="h-3.5 w-3.5 text-[#063B6D]" />
                    Tiempo para votación
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {VALIDATE_OPTIONS.map((sec) => {
                      const selected = settings.validateDuration === sec;
                      return (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => onUpdateSettings({ ...settings, validateDuration: sec })}
                          className={`cursor-pointer rounded-xl border py-2.5 text-sm font-bold transition ${
                            selected
                              ? 'border-[#063B6D] bg-[#063B6D] text-white'
                              : 'border-[#E6E6E6] bg-white text-[#063B6D] hover:border-[#207685]'
                          }`}
                        >
                          {sec}s
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 3. Boat Global Limit */}
              <div>
                <label className="mb-2.5 flex items-center gap-2 text-xs font-bold tracking-wider text-[#063B6D] uppercase">
                  <Timer className="h-3.5 w-3.5 text-[#063B6D]" />
                  Tiempo límite global del bote (opcional)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {BOAT_LIMIT_OPTIONS.map((opt) => {
                    const selected = settings.boatLimitMinutes === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          onUpdateSettings({ ...settings, boatLimitMinutes: opt.value })
                        }
                        className={`cursor-pointer rounded-xl border px-2 py-2.5 text-xs font-bold transition sm:text-sm ${
                          selected
                            ? 'border-[#063B6D] bg-[#063B6D] text-white'
                            : 'border-[#E6E6E6] bg-white text-[#063B6D] hover:border-[#207685]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1.5 text-[11px] font-medium text-[#135879]">
                  Si llega a 00:00, el bote se hunde y pierden todos.
                </p>
              </div>
            </div>

            {/* Admin Start Button */}
            <div className="mt-8 border-t border-[#E6E6E6] pt-5">
              <button
                type="button"
                disabled={!canStart}
                onClick={onStartGame}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#063B6D] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#135879] disabled:cursor-not-allowed disabled:bg-[#E6E6E6] disabled:text-black/45 sm:text-base"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>
                  {canStart
                    ? `Iniciar partida y asignar roles secretos (${readyPlayers.length})`
                    : 'Esperando al menos 2 jugadores listos...'}
                </span>
              </button>
            </div>
          </section>
        ) : (
          <section className="flex flex-col justify-between rounded-2xl border border-[#41C0A6] bg-[#F4FBF9] p-6 lg:col-span-5">
            <div className="space-y-4 text-left">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#063B6D] text-[#4CDBB0]">
                <Lock className="h-6 w-6" />
              </div>
              <h2 className="text-xl font-extrabold text-[#063B6D]">
                ¡Ya estás listo para jugar!
              </h2>
              <p className="text-sm leading-relaxed text-black">
                En cuanto el administrador inicie la partida, el sistema te asignará{' '}
                <strong className="text-[#063B6D]">automáticamente un rol secreto</strong> que solo
                tú podrás ver.
              </p>
              <div className="rounded-xl border border-[#E6E6E6] bg-white p-4 text-xs leading-relaxed text-[#135879]">
                Recuerda: defiende tu lugar sin decir tu rol directamente. Si necesitas repasar las
                reglas, usa el botón <strong className="text-[#063B6D]">Reglas (30s)</strong> en la
                parte superior.
              </div>
            </div>

            <div className="mt-6 flex items-center justify-center gap-2.5 rounded-xl border border-[#063B6D] bg-white px-4 py-3.5 text-sm font-bold text-[#063B6D]">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#4CDBB0]" />
              <span>Esperando inicio del administrador...</span>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
