import React, { useCallback, useEffect, useState } from 'react';
import { onDisconnect } from 'playroomkit';
import { Loader2, RefreshCw, WifiOff } from 'lucide-react';
import { msSinceLastPlayroomMessage, resetPlayroomSilence } from '../utils/socketWatch';

/**
 * Recupera al jugador cuando su conexión con Playroom muere sin que Playroom lo resuelva:
 *
 * - Playroom reintenta solo 3 veces, con 1,5 s entre intentos, y después se rinde
 *   (evento onDisconnect).
 * - Si la red cae de golpe, el WebSocket puede quedarse colgado sin cerrarse y
 *   Playroom ni siquiera reintenta. Se detecta por silencio: el servidor manda una
 *   sincronización cada ~3 s, así que 15 s sin mensajes es una conexión muerta.
 *
 * En los dos casos se avisa y, en cuanto hay red, se recarga la página: el jugador
 * vuelve a la misma sala (#r=CÓDIGO) con su perfil, guardado en sessionStorage.
 */

const SILENCE_LIMIT_MS = 15_000;
const WATCH_INTERVAL_MS = 2_000;
const RETRY_INTERVAL_MS = 3_000;
const RELOAD_JITTER_MS = 4_000;
const RELOAD_LOG_KEY = 'lifeboat_3is_reconnect_reloads';
/** Máximo de recargas automáticas en la ventana, para no entrar en un bucle. */
const MAX_AUTO_RELOADS = 3;
const RELOAD_WINDOW_MS = 2 * 60 * 1000;

function recentReloads(now: number): number[] {
  try {
    const raw = sessionStorage.getItem(RELOAD_LOG_KEY);
    const list = raw ? (JSON.parse(raw) as number[]) : [];
    return Array.isArray(list) ? list.filter((t) => now - t < RELOAD_WINDOW_MS) : [];
  } catch {
    return [];
  }
}

function reloadNow(auto: boolean) {
  if (auto) {
    const now = Date.now();
    try {
      sessionStorage.setItem(RELOAD_LOG_KEY, JSON.stringify([...recentReloads(now), now]));
    } catch {
      // Sin sessionStorage la recarga sigue funcionando; solo se pierde el límite.
    }
  }
  window.location.reload();
}

/** true si el servidor de la página responde; evita recargar hacia la página de error del navegador. */
async function networkReachable(): Promise<boolean> {
  if (!navigator.onLine) return false;
  try {
    const res = await fetch(window.location.pathname, { method: 'HEAD', cache: 'no-store' });
    return res.ok;
  } catch {
    return false;
  }
}

export const ConnectionRecovery: React.FC = () => {
  const [lost, setLost] = useState(false);
  const [online, setOnline] = useState(() => navigator.onLine);
  const autoAllowed = recentReloads(Date.now()).length < MAX_AUTO_RELOADS;

  // 1. Playroom se rindió.
  useEffect(() => {
    const off = onDisconnect((event) => {
      // Si el anfitrión expulsó al jugador, recargar lo volvería a meter.
      if (event?.reason === 'PLAYER_KICKED') return;
      setLost(true);
    });
    return () => {
      if (typeof off === 'function') off();
    };
  }, []);

  // 2. Conexión colgada: demasiado tiempo sin mensajes del servidor.
  useEffect(() => {
    const onVisible = () => {
      // En segundo plano el navegador puede retrasar los eventos; se da margen al volver.
      if (document.visibilityState === 'visible') resetPlayroomSilence();
    };
    document.addEventListener('visibilitychange', onVisible);
    const id = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      const silent = msSinceLastPlayroomMessage() > SILENCE_LIMIT_MS;
      setLost((prev) => (silent ? true : prev));
    }, WATCH_INTERVAL_MS);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  // 3. Con la conexión perdida, recargar en cuanto el servidor de la página responda.
  useEffect(() => {
    if (!lost || !online || !autoAllowed) return;
    let cancelled = false;
    const attempt = async () => {
      if (cancelled) return;
      if (await networkReachable()) {
        if (!cancelled) reloadNow(true);
      } else if (!cancelled) {
        timer = window.setTimeout(attempt, RETRY_INTERVAL_MS);
      }
    };
    // Espera al azar: si se cae toda la sala, no reconectan todos en el mismo instante.
    let timer = window.setTimeout(attempt, 1000 + Math.random() * RELOAD_JITTER_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [lost, online, autoAllowed]);

  const handleRetry = useCallback(() => reloadNow(false), []);

  if (!lost) return null;

  const waiting = online && autoAllowed;

  return (
    <div
      role="alertdialog"
      aria-live="assertive"
      aria-labelledby="connection-lost-title"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#063B6D]/60 p-6"
    >
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#FD956F]/25 text-[#063B6D]">
          <WifiOff className="h-6 w-6" />
        </div>
        <h2 id="connection-lost-title" className="mt-4 text-lg font-semibold text-[#063B6D]">
          Se perdió la conexión
        </h2>
        <p className="mt-2 text-sm text-[#14283C]">
          {!online
            ? 'Sin internet. Volverás a la partida en cuanto vuelva la conexión.'
            : waiting
              ? 'Volviendo a la partida…'
              : 'No pudimos reconectar solos. Pulsa el botón para volver a la partida.'}
        </p>
        {waiting ? (
          <div className="mt-5 flex items-center justify-center gap-2 text-sm font-medium text-[#063B6D]">
            <Loader2 className="h-5 w-5 animate-spin text-[#41C0A6]" />
            <span>Reconectando</span>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleRetry}
            className="mt-5 inline-flex items-center gap-2 rounded-2xl border-2 border-teal-action bg-teal-action px-5 py-2.5 text-sm font-bold text-navy-blue transition-colors duration-150 ease-out hover:border-aqua-green hover:bg-aqua-green"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Volver a la partida</span>
          </button>
        )}
      </div>
    </div>
  );
};
