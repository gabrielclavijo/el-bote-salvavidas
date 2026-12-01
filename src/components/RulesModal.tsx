import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { HowToPlayCard } from './HowToPlayCard';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

const FOCUSABLE = 'button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])';

export const RulesModal: React.FC<RulesModalProps> = ({ open, onClose }) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !panelRef.current) return;
      const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-blue/40 p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-modal-title"
    >
      <div
        ref={panelRef}
        className="animate-fade-up max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border-2 border-navy-blue bg-white p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E6E6E6] pb-4">
          <div className="text-left">
            <p className="text-xs font-medium text-[#207685]">
              Guía rápida del juego
            </p>
            <h2
              id="rules-modal-title"
              className="mt-1 text-headline-md text-navy-blue"
            >
              Reglas en 30 segundos
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-2 border-soft-gray text-navy-blue transition-colors hover:border-muted-cyan"
            aria-label="Cerrar reglas"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5">
          <HowToPlayCard />
        </div>

        <div className="mt-6 flex justify-end border-t border-[#E6E6E6] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border-2 border-teal-action bg-teal-action px-6 py-2.5 text-sm font-bold text-navy-blue transition-colors duration-150 ease-out hover:border-aqua-green hover:bg-aqua-green"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
};
