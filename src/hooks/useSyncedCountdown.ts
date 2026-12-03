import { useEffect, useRef, useState } from 'react';

/**
 * Temporizador compartido. El anfitrión lo escribe una sola vez al empezar la
 * cuenta atrás; cada cliente calcula los segundos que faltan con su propio reloj.
 * Así no hace falta reenviar el contador a todos los jugadores cada segundo.
 */
export interface SyncedTimer {
  /** Distinto en cada arranque, para detectar un temporizador nuevo aunque dure lo mismo. */
  key: string;
  /** Duración total en segundos. */
  seconds: number;
  /** Momento de fin, en el reloj del anfitrión que lo escribió. */
  endsAt: number;
  /** Momento de escritura, en el reloj del anfitrión. */
  sentAt: number;
}

/**
 * Diferencia estimada entre el reloj local y el del anfitrión (local − anfitrión),
 * incluido el retraso de la red. Se mide cada vez que llega un temporizador nuevo
 * en directo, de modo que la cuenta atrás empieza cuando el jugador recibe la fase.
 */
let hostClockOffsetMs = 0;

export function createTimer(seconds: number): SyncedTimer {
  const now = Date.now();
  const safe = Math.max(0, seconds);
  return {
    key: `${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    seconds: safe,
    endsAt: now + safe * 1000,
    sentAt: now,
  };
}

/** Momento de fin en el reloj local, o null si no hay temporizador. */
export function timerDeadline(timer: SyncedTimer | null | undefined): number | null {
  if (!timer) return null;
  return timer.endsAt + hostClockOffsetMs;
}

function secondsUntil(deadline: number | null, now: number): number | null {
  if (deadline === null) return null;
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}

/**
 * Segundos que faltan del temporizador, recalculados en local cuatro veces por segundo.
 * Con `frozen` deja de avanzar y mantiene el último valor mostrado.
 */
export function useSyncedCountdown(
  timer: SyncedTimer | null | undefined,
  frozen = false
): number | null {
  const key = timer?.key ?? null;
  // El temporizador que ya existía al montar (reconexión o entrada tardía) no mide
  // el retraso: se usa su hora de fin tal cual. Los que llegan después sí.
  const initialKeyRef = useRef<string | null>(key);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!timer || key === initialKeyRef.current) return;
    hostClockOffsetMs = Date.now() - timer.sentAt;
    setNow(Date.now());
    // Solo interesa el momento en que llega un temporizador nuevo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (!timer || frozen) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [timer, frozen]);

  return secondsUntil(timerDeadline(timer), now);
}
