import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckSquare, Square } from 'lucide-react';
import { PlayerCustomProfile } from '../types/game';
import { HowToPlayCard } from './HowToPlayCard';
import { PlayerAvatar } from './PlayerAvatar';

interface InstructionsGateViewProps {
  profile: PlayerCustomProfile;
  isUserHost: boolean;
  onAccept: () => void;
  onBackToProfile: () => void;
}

export const InstructionsGateView: React.FC<InstructionsGateViewProps> = ({
  profile,
  isUserHost,
  onAccept,
  onBackToProfile,
}) => {
  const [checked, setChecked] = useState(false);

  return (
    <div className="animate-fade-up mx-auto max-w-3xl py-2 sm:py-4">
      <div className="rounded-2xl border border-[#E6E6E6] bg-white p-6 sm:p-8">
        {/* Step Indicator */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E6E6] pb-4">
          <div className="flex items-center gap-3">
            <PlayerAvatar
              name={profile.name}
              gender={profile.gender}
              avatarVariant={profile.avatarVariant}
              size="sm"
            />
            <div className="text-left">
              <p className="text-xs font-medium text-[#207685]">
                Paso 2 de 3 · Lee las instrucciones
              </p>
              <h1 className="text-xl font-semibold text-[#063B6D] sm:text-2xl">
                Hola {profile.name}, así se juega El Bote Salvavidas
              </h1>
            </div>
          </div>
          <span className="rounded-md bg-[#4CDBB0]/25 px-3 py-1 text-xs font-medium text-[#063B6D]">
            {isUserHost ? 'Administrador' : 'Participante'}
          </span>
        </div>

        {/* Full Clear Instructions */}
        <div className="mt-5">
          <HowToPlayCard />
        </div>

        {/* Explicit Understanding Confirmation */}
        <div className="mt-6 rounded-xl border border-[#063B6D] bg-[#F4FBF9] p-4">
          <button
            type="button"
            onClick={() => setChecked((prev) => !prev)}
            className="flex w-full cursor-pointer items-center gap-3 text-left"
            role="checkbox"
            aria-checked={checked}
          >
            {checked ? (
              <CheckSquare className="h-6 w-6 shrink-0 text-[#063B6D]" />
            ) : (
              <Square className="h-6 w-6 shrink-0 text-[#207685]" />
            )}
            <span className="text-sm font-medium text-[#063B6D]">
              He leído las instrucciones y entiendo cómo escribir mis argumentos, cómo votar y
              cómo ganar el premio adivinando el rol secreto del ganador.
            </span>
          </button>
        </div>

        {/* Navigation Buttons */}
        <div className="mt-6 flex flex-col-reverse items-stretch justify-between gap-3 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={onBackToProfile}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E6E6E6] bg-white px-4 py-3 text-sm font-medium text-[#135879] transition-colors hover:border-[#063B6D] hover:text-[#063B6D]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Cambiar nombre o avatar</span>
          </button>

          <button
            type="button"
            disabled={!checked}
            onClick={onAccept}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-teal-action bg-teal-action px-6 py-3 text-sm font-bold text-navy-blue transition-colors duration-150 ease-out hover:border-aqua-green hover:bg-aqua-green disabled:cursor-not-allowed disabled:border-soft-gray disabled:bg-soft-gray disabled:text-[#14283C]/55"
          >
            <span>Acepto y entrar a la sala</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
