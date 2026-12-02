import React, { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

interface AnimatedCountProps {
  value: number;
  className?: string;
  /** Duración del conteo en ms. Corta para no retrasar la lectura. */
  duration?: number;
}

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Número que cuenta del valor anterior al nuevo y da un pulso breve al cambiar.
 * Solo es capa visual: siempre termina mostrando `value` exacto.
 * Con movimiento reducido el cambio es instantáneo.
 */
export const AnimatedCount: React.FC<AnimatedCountProps> = ({
  value,
  className = '',
  duration = 450,
}) => {
  const reduced = usePrefersReducedMotion();
  const [display, setDisplay] = useState(value);
  const [pulseKey, setPulseKey] = useState(0);
  const fromRef = useRef(value);

  useEffect(() => {
    const from = fromRef.current;
    fromRef.current = value;
    if (from === value) return;

    if (reduced) {
      setDisplay(value);
      return;
    }

    setPulseKey((k) => k + 1);
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setDisplay(Math.round(from + (value - from) * easeOutCubic(t)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      setDisplay(value);
    };
  }, [value, duration, reduced]);

  return (
    <span
      key={pulseKey}
      className={`inline-block tabular-nums ${pulseKey > 0 ? 'anim-count-pulse' : ''} ${className}`}
    >
      {display}
    </span>
  );
};
