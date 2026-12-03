/**
 * Vigila las conexiones WebSocket de Playroom para saber cuándo llegó el último mensaje.
 *
 * Por qué: si la red cae de golpe (wifi que se corta, túnel, cambio a datos), el
 * WebSocket puede quedarse colgado sin disparar el evento "close". Playroom solo
 * reintenta al recibir ese evento, así que el jugador queda congelado para siempre.
 * El servidor envía una sincronización cada ~3 s aunque no pase nada en la partida,
 * de modo que un silencio largo significa que la conexión está muerta.
 *
 * Debe instalarse antes de que Playroom abra su primera conexión (en main.tsx).
 */

const PLAYROOM_HOST_HINT = 'joinplayroom';

let lastMessageAt = Date.now();
let installed = false;

export function installSocketWatch(): void {
  if (installed || typeof window === 'undefined' || !window.WebSocket) return;
  installed = true;
  const NativeWebSocket = window.WebSocket;

  class WatchedWebSocket extends NativeWebSocket {
    constructor(url: string | URL, protocols?: string | string[]) {
      super(url, protocols);
      if (String(url).includes(PLAYROOM_HOST_HINT)) {
        const touch = () => {
          lastMessageAt = Date.now();
        };
        this.addEventListener('open', touch);
        this.addEventListener('message', touch);
      }
    }
  }

  window.WebSocket = WatchedWebSocket;
}

/** Milisegundos desde el último mensaje recibido de Playroom. */
export function msSinceLastPlayroomMessage(): number {
  return Date.now() - lastMessageAt;
}

/** Reinicia el reloj, por ejemplo al volver a una pestaña que estuvo en segundo plano. */
export function resetPlayroomSilence(): void {
  lastMessageAt = Date.now();
}
