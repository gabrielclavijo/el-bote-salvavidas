import React, { useState } from 'react';
import { ArrowRight, Check, User } from 'lucide-react';
import { PlayerCustomProfile, PlayerGender } from '../types/game';
import { AVATAR_VARIANTS_COUNT, PlayerAvatar } from './PlayerAvatar';

interface ProfileSetupModalProps {
  initialProfile: PlayerCustomProfile;
  roomCode?: string;
  isUserHost: boolean;
  onSaveProfile: (profile: PlayerCustomProfile) => void;
}

const GENDER_OPTIONS: { value: PlayerGender; label: string }[] = [
  { value: 'female', label: 'Femenino' },
  { value: 'male', label: 'Masculino' },
  { value: 'neutral', label: 'Neutro' },
];

const VARIANT_INDICES = Array.from({ length: AVATAR_VARIANTS_COUNT }, (_, i) => i);

export const ProfileSetupModal: React.FC<ProfileSetupModalProps> = ({
  initialProfile,
  roomCode,
  isUserHost,
  onSaveProfile,
}) => {
  const [name, setName] = useState(initialProfile.name);
  const [gender, setGender] = useState<PlayerGender>(initialProfile.gender);
  const [avatarVariant, setAvatarVariant] = useState<number>(initialProfile.avatarVariant);
  const [joinCode, setJoinCode] = useState('');
  const [showJoinByCode, setShowJoinByCode] = useState(false);

  const trimmedName = name.trim();
  const canSubmit = trimmedName.length >= 2;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    onSaveProfile({
      name: trimmedName,
      gender,
      avatarVariant,
      joined: true,
      acceptedRules: initialProfile.acceptedRules,
    });
  };

  const handleJoinRoomByCode = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (!cleaned) return;
    window.location.hash = `r=${cleaned}`;
    window.location.reload();
  };

  return (
    <div className="animate-fade-up mx-auto max-w-2xl py-2 sm:py-6">
      <div className="rounded-2xl border border-[#E6E6E6] bg-white p-6 sm:p-8">
        {/* Top Brand + Room Code */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E6E6E6] pb-5">
          <img
            src="./brand/3is-wordmark-color.png"
            alt="3iS — information · innovation · impact"
            className="h-[50px] w-auto object-contain"
          />
          {roomCode && (
            <div className="rounded-lg border border-[#E6E6E6] bg-[#F7F9FA] px-3 py-1.5 text-xs font-semibold text-[#135879]">
              Sala <span className="font-bold tracking-wider text-[#063B6D]">{roomCode}</span>
            </div>
          )}
        </div>

        <div className="mt-5 text-left">
          <p className="text-xs font-bold tracking-wider text-[#207685] uppercase">
            Paso 1 de 3 · Ingresar {isUserHost ? '(Administrador)' : ''}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[#063B6D] sm:text-3xl">
            Crea tu perfil para subir al bote
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-black">
            Escribe tu nombre, selecciona tu sexo y elige el estilo de avatar que más te guste.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {/* Name Input */}
          <div>
            <label
              htmlFor="player-name-input"
              className="mb-2 flex items-center gap-2 text-xs font-bold tracking-wider text-[#063B6D] uppercase"
            >
              <User className="h-3.5 w-3.5 text-[#063B6D]" />
              Tu nombre
            </label>
            <input
              id="player-name-input"
              type="text"
              maxLength={24}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Laura, Carlos, Ana María..."
              autoFocus
              className="w-full rounded-xl border border-[#E6E6E6] bg-white px-4 py-3 text-sm font-medium text-black outline-none transition placeholder:text-black/40 focus:border-[#063B6D]"
            />
          </div>

          {/* Sex Selection */}
          <div>
            <span className="mb-2 block text-left text-xs font-bold tracking-wider text-[#063B6D] uppercase">
              Selecciona tu sexo
            </span>
            <div className="grid grid-cols-3 gap-2.5">
              {GENDER_OPTIONS.map((opt) => {
                const selected = gender === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setGender(opt.value)}
                    className={`cursor-pointer rounded-xl border px-3 py-2.5 text-center text-sm font-bold transition ${
                      selected
                        ? 'border-[#063B6D] bg-[#063B6D] text-white'
                        : 'border-[#E6E6E6] bg-white text-[#063B6D] hover:border-[#207685]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Visual Picker of 8 Expressive Illustrated Avatar Styles */}
          <div>
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="text-xs font-bold tracking-wider text-[#063B6D] uppercase">
                Elige tu estilo de avatar (8 opciones)
              </span>
              <span className="text-xs font-semibold text-[#207685]">
                Estilo #{(avatarVariant % AVATAR_VARIANTS_COUNT) + 1}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-3 rounded-xl border border-[#E6E6E6] bg-[#F7F9FA] p-3.5">
              {VARIANT_INDICES.map((variantIdx) => {
                const selected = avatarVariant % AVATAR_VARIANTS_COUNT === variantIdx;
                return (
                  <button
                    key={variantIdx}
                    type="button"
                    onClick={() => setAvatarVariant(variantIdx)}
                    className={`relative flex flex-col items-center justify-center rounded-xl border-2 p-2 transition ${
                      selected
                        ? 'border-[#063B6D] bg-[#4CDBB0]/25'
                        : 'border-transparent bg-white hover:border-[#207685]'
                    }`}
                    aria-label={`Elegir estilo de avatar ${variantIdx + 1}`}
                  >
                    <PlayerAvatar
                      name={trimmedName || 'Jugador'}
                      gender={gender}
                      avatarVariant={variantIdx}
                      size="lg"
                      ringClassName={selected ? 'border-[#063B6D]' : 'border-[#E6E6E6]'}
                    />
                    {selected && (
                      <span className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#063B6D] text-white">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Next Button */}
          <button
            type="submit"
            disabled={!canSubmit}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#063B6D] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#135879] disabled:cursor-not-allowed disabled:bg-[#E6E6E6] disabled:text-black/45"
          >
            <span>
              {initialProfile.acceptedRules
                ? 'Guardar cambios y volver a la sala'
                : 'Continuar a las instrucciones'}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {/* Optional Join Existing Room by Code */}
        <div className="mt-6 border-t border-[#E6E6E6] pt-4 text-left">
          {!showJoinByCode ? (
            <button
              type="button"
              onClick={() => setShowJoinByCode(true)}
              className="text-xs font-semibold text-[#207685] underline-offset-2 hover:text-[#063B6D] hover:underline"
            >
              ¿Te compartieron un código de sala? Únete aquí
            </button>
          ) : (
            <form onSubmit={handleJoinRoomByCode} className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                placeholder="Escribe el código de sala (ej. X7K2)"
                className="flex-1 rounded-lg border border-[#E6E6E6] px-3 py-2 text-xs font-semibold tracking-wider text-black uppercase outline-none focus:border-[#063B6D]"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#207685] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#135879]"
              >
                Ir a esa sala
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
