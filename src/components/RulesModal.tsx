import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { HowToPlayCard } from './HowToPlayCard';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ open, onClose }) => {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#063B6D]/55 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-modal-title"
    >
      <div
        className="animate-fade-up max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E6E6E6] bg-white p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E6E6E6] pb-4">
          <div className="text-left">
            <p className="text-xs font-bold tracking-wider text-[#207685] uppercase">
              Guía rápida del juego
            </p>
            <h2
              id="rules-modal-title"
              className="mt-1 text-xl font-extrabold text-[#063B6D]"
            >
              ¿Cómo se juega El Bote Salvavidas?
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E6E6E6] text-[#063B6D] transition hover:border-[#063B6D]"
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
            className="rounded-xl bg-[#063B6D] px-6 py-2.5 text-sm font-bold text-white transition hover:bg-[#135879]"
          >
            ¡Entendido!
          </button>
        </div>
      </div>
    </div>
  );
};
