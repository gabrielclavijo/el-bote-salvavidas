import { GameSettings, SessionState, SessionTable } from '../types/game';

/**
 * Cada sala del torneo se juega en su propia sala de Playroom (su propio servidor), para que
 * un problema de conexión en una sala no frene a las demás. La sala de espera (lobby) queda
 * con el administrador; los jugadores pasan a la sala de su mesa recargando la página con
 * otro código en la URL (#r=R<código>). Playroom conserva el id del jugador entre salas.
 */

/** A qué sala de Playroom fue enviado este jugador y con qué datos. */
export interface RoomAssignment {
  roomCode: string;
  lobbyCode: string;
  table: SessionTable;
  stamp: number;
  isFinal: boolean;
  multiTable: boolean;
  settings: GameSettings;
}

/** Lo que el administrador indica a una sala cuando termina: ir a la final, fin, o volver. */
export type NextStep =
  | { kind: 'final'; roomCode: string; table: SessionTable; stamp: number }
  | { kind: 'done'; championName: string }
  | { kind: 'lobby'; roomCode: string };

/** Datos que el panel del administrador deja a cada iframe que observa una sala. */
export interface WatchSpec {
  table: SessionTable;
  stamp: number;
  isFinal: boolean;
  multiTable: boolean;
  settings: GameSettings;
}

/** Mensajes entre el panel del administrador y sus iframes (mismo origen). */
export type WatchMessage =
  | { lb: 'status'; roomCode: string; status: unknown }
  | { lb: 'restart' }
  | { lb: 'visible'; roomCode: string | null }
  | { lb: 'next'; roomCode: string; next: NextStep };

declare global {
  interface Window {
    __lifeboatWatch?: Record<string, WatchSpec>;
    __lifeboatNext?: Record<string, NextStep>;
    __lifeboatVisibleRoom?: string | null;
  }
}

const ASSIGNMENT_KEY = 'lifeboat_3is_assignment';

export function readAssignment(): RoomAssignment | null {
  try {
    const raw = sessionStorage.getItem(ASSIGNMENT_KEY);
    return raw ? (JSON.parse(raw) as RoomAssignment) : null;
  } catch {
    return null;
  }
}

export function saveAssignment(assignment: RoomAssignment): void {
  try {
    sessionStorage.setItem(ASSIGNMENT_KEY, JSON.stringify(assignment));
  } catch {
    // Sin sessionStorage el jugador vuelve a la sala de espera al recargar.
  }
}

export function clearAssignment(): void {
  try {
    sessionStorage.removeItem(ASSIGNMENT_KEY);
  } catch {
    // Nada que limpiar.
  }
}

/** Código de la sala de Playroom de esta página, leído de la URL (#r=R<código>). */
export function currentRoomCode(): string {
  const match = window.location.hash.match(/[#&]r=R([^&]+)/);
  return match ? match[1].toUpperCase() : '';
}

/** Cambia de sala de Playroom: Playroom se conecta a la sala de la URL al cargar. */
export function goToRoom(roomCode: string): void {
  window.location.hash = `#r=R${roomCode}`;
  window.location.reload();
}

/** Código nuevo y único para una sala del torneo, derivado del código de la sala de espera. */
export function makeRoomCode(lobbyCode: string, stamp: number, suffix: string): string {
  return `${lobbyCode}${stamp.toString(36).slice(-4)}${suffix}`.toUpperCase();
}

/** true si esta página es un iframe del panel del administrador que observa una sala. */
export function isWatchFrame(): boolean {
  return new URLSearchParams(window.location.search).get('watch') === '1';
}

/** URL del iframe que observa una sala. */
export function watchUrl(roomCode: string): string {
  return `${window.location.pathname}?watch=1#r=R${roomCode}`;
}

const ADMIN_BACKUP_KEY = 'lifeboat_3is_admin_session';

/** Copia de la sesión que guarda la pestaña del administrador. */
export interface AdminBackup {
  session: SessionState;
  settings: GameSettings;
}

export function saveAdminBackup(backup: AdminBackup): void {
  try {
    sessionStorage.setItem(ADMIN_BACKUP_KEY, JSON.stringify(backup));
  } catch {
    // Sin sessionStorage no hay copia; la sesión sigue en la sala de Playroom.
  }
}

export function readAdminBackup(): AdminBackup | null {
  try {
    const raw = sessionStorage.getItem(ADMIN_BACKUP_KEY);
    return raw ? (JSON.parse(raw) as AdminBackup) : null;
  } catch {
    return null;
  }
}

export function clearAdminBackup(): void {
  try {
    sessionStorage.removeItem(ADMIN_BACKUP_KEY);
  } catch {
    // Nada que limpiar.
  }
}
