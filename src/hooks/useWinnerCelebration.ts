import { useEffect, useRef, useState } from 'react';
import { GameOutcome, GamePhase } from '../types/game';

/** Fases de partida desde las que se llega de verdad a un ganador. */
const LIVE_GAME_PHASES: GamePhase[] = [
  'WRITE_ARGUMENT',
  'VALIDATE_ARGUMENT',
  'TIE_BREAKER',
  'ROUND_RESULT',
  'GUESS_WINNER_ROLE',
];

/**
 * Decide cuándo lanzar el confeti. Solo capa visual: lee el estado, no lo cambia.
 * - Sobreviviente: al pasar en vivo a GUESS_WINNER_ROLE o GAME_OVER con outcome SURVIVOR.
 * - Premio especial: al aparecer el primero que adivinó el rol.
 * Cada ganador se celebra una sola vez por partida. Al cargar la app con un
 * resultado ya conocido, la fase anterior es LOBBY (valor inicial antes de
 * sincronizar), que no cuenta como transición en vivo, así que no se dispara.
 */
export function useWinnerCelebration(
  phase: GamePhase,
  outcome: GameOutcome,
  survivorId: string | undefined,
  prizeWinnerId: string | null | undefined
): { burstKey: number; clearBurst: () => void } {
  const prevPhase = useRef<GamePhase | null>(null);
  const celebrated = useRef<Set<string>>(new Set());
  /** true si esta pestaña vio la partida en curso (no solo el resultado final). */
  const sawLiveGame = useRef(false);
  const [burstKey, setBurstKey] = useState(0);

  useEffect(() => {
    const prev = prevPhase.current;
    prevPhase.current = phase;

    if (phase === 'LOBBY') {
      celebrated.current.clear(); // nueva partida
      sawLiveGame.current = false;
      return;
    }
    if (LIVE_GAME_PHASES.includes(phase)) sawLiveGame.current = true;

    const cameLive = prev !== null && LIVE_GAME_PHASES.includes(prev);
    const fire = (key: string) => {
      if (celebrated.current.has(key)) return;
      celebrated.current.add(key);
      setBurstKey((k) => k + 1);
    };

    const winnerPhase =
      phase === 'GUESS_WINNER_ROLE' || (phase === 'GAME_OVER' && outcome === 'SURVIVOR');
    if (winnerPhase && survivorId && cameLive) {
      fire(`survivor:${survivorId}`);
    }
    // Sin cameLive al recargar: se marca como visto para no celebrarlo después.
    if (winnerPhase && survivorId && !cameLive) {
      celebrated.current.add(`survivor:${survivorId}`);
    }
  }, [phase, outcome, survivorId]);

  useEffect(() => {
    if (!prizeWinnerId) return;
    const key = `prize:${prizeWinnerId}`;
    if (celebrated.current.has(key)) return;
    celebrated.current.add(key);
    // Solo si esta pestaña vio la partida en curso (no al recargar con el resultado).
    if (sawLiveGame.current) setBurstKey((k) => k + 1);
  }, [prizeWinnerId]);

  return { burstKey, clearBurst: () => setBurstKey(0) };
}
