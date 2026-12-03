import React from 'react';
import { Award, Gift, Lock, PenLine, ThumbsUp, Waves } from 'lucide-react';

interface HowToPlayCardProps {
  compact?: boolean;
}

export const GUIDE_STEPS = [
  {
    icon: Lock,
    step: 'Paso 1',
    title: 'Recibes un rol secreto (nadie más lo ve)',
    body: 'Al iniciar el administrador la partida, el sistema te asigna automáticamente un personaje secreto. Solo tú podrás ver tu rol durante todo el juego, no lo digas directamente. Si hay más de 15 jugadores, el sistema los reparte en salas de hasta 8 y el sobreviviente de cada sala juega la final.',
  },
  {
    icon: PenLine,
    step: 'Paso 2',
    title: 'Escribe tu argumento de supervivencia (45s)',
    body: 'Cuando sea tu turno, tendrás 45 segundos para escribir con tus propias palabras por qué mereces quedarte en el bote, inspirándote en tu rol secreto sin revelarlo del todo.',
  },
  {
    icon: ThumbsUp,
    step: 'Paso 3',
    title: 'Los demás validan tu argumento (15s)',
    body: 'Al enviarse tu argumento, los demás jugadores tendrán 15 segundos para votar si es Válido (voto positivo) o No válido. Luego sigue el siguiente participante hasta que todos defiendan su puesto.',
  },
  {
    icon: Waves,
    step: 'Paso 4',
    title: 'Cae al agua quien menos votos positivos tenga',
    body: 'Al terminar la ronda, cae al agua quien obtuvo menos votos positivos (si hay empate, se activa un desempate). Quienes caen al agua siguen votando en todas las rondas siguientes hasta que solo quede 1 sobreviviente.',
  },
  {
    icon: Gift,
    step: 'Paso 5 · Premio extra',
    title: 'Adivina el rol secreto del ganador',
    body: 'Cuando solo quede 1 ganador en el bote, todos los demás jugadores deberán adivinar cuál era su rol secreto. Quien adivine primero se lleva un premio especial.',
  },
];

export const HowToPlayCard: React.FC<HowToPlayCardProps> = ({ compact = false }) => {
  return (
    <div className={compact ? 'space-y-3' : 'space-y-3.5'}>
      {GUIDE_STEPS.map(({ icon: Icon, step, title, body }) => {
        const isPrize = step.includes('Premio');
        return (
          <div
            key={title}
            className={`flex items-start gap-4 rounded-xl border p-4 ${
              isPrize
                ? 'border-[#41C0A6] bg-[#F4FBF9]'
                : 'border-[#E6E6E6] bg-white'
            }`}
          >
            <div
              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                isPrize ? 'bg-[#063B6D] text-[#4CDBB0]' : 'bg-[#4CDBB0]/25 text-[#063B6D]'
              }`}
            >
              <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0 text-left">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded px-2 py-0.5 text-xs font-medium ${
                    isPrize
                      ? 'bg-[#FD956F] text-[#063B6D]'
                      : 'bg-[#063B6D] text-white'
                  }`}
                >
                  {step}
                </span>
                <h3 className="text-sm font-medium text-[#063B6D]">{title}</h3>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-[#14283C]">{body}</p>
            </div>
          </div>
        );
      })}
      <div className="flex items-center gap-3 rounded-xl border border-[#E6E6E6] bg-[#F7F9FA] px-4 py-2.5 text-left text-xs font-medium text-[#135879]">
        <Award className="h-4 w-4 shrink-0 text-[#063B6D]" />
        <span>
          Hay 2 formas de ganar: ser el último sobreviviente en el bote o ser el primero en
          adivinar el rol secreto del ganador.
        </span>
      </div>
    </div>
  );
};
