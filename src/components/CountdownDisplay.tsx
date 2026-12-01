import React from 'react';
import { Clock } from 'lucide-react';

interface CountdownDisplayProps {
  secondsLeft: number;
  totalSeconds: number;
  label?: string;
  blinkThreshold?: number;
}

export const CountdownDisplay: React.FC<CountdownDisplayProps> = ({
  secondsLeft,
  totalSeconds,
  label = 'Tiempo restante',
  blinkThreshold = 10,
}) => {
  const safeSeconds = Math.max(0, secondsLeft);
  const isBlinking = safeSeconds > 0 && safeSeconds <= blinkThreshold;
  const isExpired = safeSeconds === 0;
  const progressPct =
    totalSeconds > 0 ? Math.max(0, Math.min(100, (safeSeconds / totalSeconds) * 100)) : 0;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-left">
          <Clock
            className={`h-5 w-5 ${
              isBlinking || isExpired ? 'text-[#063B6D]' : 'text-[#207685]'
            }`}
          />
          <span className="text-xs font-medium text-[#135879] sm:text-sm">
            {label}
          </span>
          {isBlinking && (
            <span className="rounded-md bg-[#FD956F] px-2.5 py-0.5 text-xs font-semibold text-[#063B6D]">
              Últimos segundos
            </span>
          )}
        </div>

        {/* Large, High-Visibility Timer Badge */}
        <div
          className={`inline-flex min-w-28 items-center justify-center rounded-2xl border px-5 py-2 text-4xl leading-none font-semibold tabular-nums transition-colors sm:min-w-[8.2rem] sm:px-6 sm:py-2.5 sm:text-5xl ${
            isBlinking
              ? 'animate-timer-blink border-[#063B6D] bg-[#FD956F] text-[#063B6D]'
              : isExpired
              ? 'border-[#FD956F] bg-[#FD956F]/25 text-[#063B6D]'
              : 'border-[#063B6D] bg-[#F4FBF9] text-[#063B6D]'
          }`}
          role="timer"
          aria-live="off"
          aria-label={`${safeSeconds} segundos restantes`}
        >
          {safeSeconds}
          <span className="ml-0.5 text-xl font-medium sm:text-2xl">s</span>
        </div>
      </div>

      {/* Prominent Progress Bar */}
      <div className="h-3.5 w-full overflow-hidden rounded-full bg-[#E6E6E6]">
        <div
          className={`h-full rounded-full transition-[width,background-color] duration-1000 ease-linear ${
            isBlinking || isExpired ? 'bg-[#FD956F]' : 'bg-[#4CDBB0]'
          }`}
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </div>
  );
};
