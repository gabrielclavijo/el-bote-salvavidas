import React from 'react';
import { ArrowLeft, Clock, Eye, Flag, RotateCcw, Trophy, Users } from 'lucide-react';
import { GamePhase, SessionPhase, SessionTable, TableStatus } from '../types/game';

const PRIMARY_BUTTON =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border-2 border-teal-action bg-teal-action px-5 py-2.5 text-label-lg text-navy-blue transition-colors duration-150 ease-out hover:border-aqua-green hover:bg-aqua-green';
const SECONDARY_BUTTON =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-2xl border-2 border-muted-cyan bg-white px-4 py-2 text-label-sm text-navy-blue transition-colors duration-150 ease-out hover:bg-ocean-tint';

/** Aviso para quien entra con la partida ya iniciada. */
export const LateJoinNotice: React.FC = () => (
  <div className="animate-fade-up mx-auto flex max-w-md flex-col items-center gap-4 rounded-2xl border-2 border-soft-gray bg-white p-8 text-center">
    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#FD956F]/25 text-[#063B6D]">
      <Clock className="h-6 w-6" aria-hidden="true" />
    </div>
    <h1 role="alert" className="text-headline-md text-balance text-navy-blue">
      La partida inició y te conectaste tarde
    </h1>
    <p className="text-body-md text-pretty text-[#14283C]">
      Ya no se pueden sumar jugadores. Deja esta página abierta: cuando el administrador abra una
      nueva partida entrarás a la sala de espera.
    </p>
  </div>
);

/** Franja para quien mira la final sin jugarla. */
export const SpectatorBanner: React.FC = () => (
  <div className="flex items-center gap-3 rounded-2xl border-2 border-muted-cyan bg-ocean-tint/40 px-4 py-3 text-left">
    <Eye className="h-5 w-5 shrink-0 text-deep-teal" aria-hidden="true" />
    <p className="text-label-lg text-navy-blue">
      Estás viendo la final en directo. Juegan los ganadores de cada sala.
    </p>
  </div>
);

/** Resultado del torneo cuando no hizo falta final. */
export const TournamentResultBanner: React.FC<{ championName: string }> = ({ championName }) => (
  <div className="flex items-center gap-3 rounded-2xl border-2 border-teal-action bg-white px-4 py-3 text-left">
    <Trophy className="h-5 w-5 shrink-0 text-deep-teal" aria-hidden="true" />
    <p className="text-label-lg text-navy-blue">
      {championName
        ? `Campeón del torneo: ${championName}. Fue el único sobreviviente entre todas las salas.`
        : 'Todos los botes se hundieron: esta vez no hay campeón.'}
    </p>
  </div>
);

/** Barra del administrador cuando mira una sala. */
export const AdminViewingBar: React.FC<{ label: string; onBack: () => void }> = ({
  label,
  onBack,
}) => (
  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-soft-gray bg-white px-4 py-3">
    <p className="flex items-center gap-2 text-label-lg text-navy-blue">
      <Eye className="h-5 w-5 text-deep-teal" aria-hidden="true" />
      <span>Estás viendo: {label}</span>
    </p>
    <button type="button" onClick={onBack} className={SECONDARY_BUTTON}>
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      <span>Volver al panel</span>
    </button>
  </div>
);

const PHASE_LABELS: Record<GamePhase, string> = {
  LOBBY: 'Preparando',
  ROLE_REVEAL: 'Repartiendo personajes',
  WRITE_ARGUMENT: 'Escribiendo',
  VALIDATE_ARGUMENT: 'Votando un argumento',
  TIE_BREAKER: 'Desempate',
  ROUND_RESULT: 'Alguien cae al agua',
  GUESS_WINNER_ROLE: 'Adivinando el personaje del sobreviviente',
  GAME_OVER: 'Terminada',
};

function describeStatus(status: TableStatus | undefined): { title: string; detail: string } {
  if (!status || !status.started) return { title: 'Preparando…', detail: '' };
  if (status.finished) {
    return status.winnerId
      ? { title: `Ganó ${status.winnerName}`, detail: 'Pasa a la final' }
      : { title: 'El bote se hundió', detail: 'Nadie pasa a la final' };
  }
  const phase =
    status.phase === 'WRITE_ARGUMENT' && status.writerName
      ? `Escribe ${status.writerName}`
      : PHASE_LABELS[status.phase];
  return {
    title: phase,
    detail: `Ronda ${Math.max(1, status.round)} · ${status.aboard} de ${status.total} a bordo`,
  };
}

const TableCard: React.FC<{
  table: SessionTable;
  status: TableStatus | undefined;
  onView: () => void;
}> = ({ table, status, onView }) => {
  const { title, detail } = describeStatus(status);
  const done = Boolean(status?.finished);
  return (
    <li
      className={`flex flex-col gap-3 rounded-2xl border-2 bg-white p-4 text-left ${
        done ? 'border-teal-action' : 'border-soft-gray'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-title-md text-navy-blue">{table.label}</h3>
        <span className="inline-flex items-center gap-1 text-label-sm text-deep-teal tabular-nums">
          <Users className="h-4 w-4" aria-hidden="true" />
          {table.members.length}
        </span>
      </div>
      <div>
        <p className="text-label-lg text-navy-blue">{title}</p>
        {detail && <p className="text-xs text-deep-teal tabular-nums">{detail}</p>}
      </div>
      <button type="button" onClick={onView} className={`${SECONDARY_BUTTON} self-start`}>
        <Eye className="h-4 w-4" aria-hidden="true" />
        <span>Ver sala</span>
      </button>
    </li>
  );
};

interface AdminDashboardProps {
  sessionPhase: SessionPhase;
  tables: SessionTable[];
  tableStatuses: (TableStatus | undefined)[];
  final: SessionTable | null;
  finalStatus: TableStatus | undefined;
  championName: string;
  allTablesDone: boolean;
  winnersCount: number;
  onViewTable: (tableId: string) => void;
  onStartFinal: () => void;
  onNewSession: () => void;
}

/** Panel del administrador: estado de cada sala, la final y el campeón. */
export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  sessionPhase,
  tables,
  tableStatuses,
  final,
  finalStatus,
  championName,
  allTablesDone,
  winnersCount,
  onViewTable,
  onStartFinal,
  onNewSession,
}) => {
  const doneCount = tableStatuses.filter((s) => s?.finished).length;
  const totalPlayers = tables.reduce((sum, t) => sum + t.members.length, 0);

  return (
    <div className="animate-fade-up flex flex-col gap-6">
      <div className="flex flex-col gap-1 text-left">
        <span className="text-label-sm text-deep-teal">Panel del administrador</span>
        <h1 className="text-headline-lg text-balance text-navy-blue">
          {sessionPhase === 'DONE'
            ? 'Terminó el torneo'
            : sessionPhase === 'FINAL'
            ? 'Se juega la final'
            : `${tables.length} salas en juego`}
        </h1>
        <p className="text-body-md text-[#14283C] tabular-nums">
          {totalPlayers} jugadores · {doneCount} de {tables.length} salas terminadas
        </p>
      </div>

      {sessionPhase === 'DONE' && (
        <div className="flex flex-col items-start gap-4 rounded-2xl border-2 border-teal-action bg-white p-6 text-left">
          <div className="flex items-center gap-3">
            <Trophy className="h-6 w-6 text-deep-teal" aria-hidden="true" />
            <p className="text-headline-md text-navy-blue">
              {championName ? `Campeón: ${championName}` : 'Todos los botes se hundieron'}
            </p>
          </div>
          <button type="button" onClick={onNewSession} className={PRIMARY_BUTTON}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Nueva partida</span>
          </button>
        </div>
      )}

      {final && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-muted-cyan bg-ocean-tint/40 p-5 text-left">
          <div>
            <p className="flex items-start gap-2 text-title-md text-navy-blue">
              <Flag className="mt-0.5 h-5 w-5 shrink-0 text-deep-teal" aria-hidden="true" />
              <span>Final: {final.members.map((m) => m.name).join(', ')}</span>
            </p>
            <p className="mt-1 text-xs text-deep-teal">{describeStatus(finalStatus).title}</p>
          </div>
          <button type="button" onClick={() => onViewTable(final.id)} className={SECONDARY_BUTTON}>
            <Eye className="h-4 w-4" aria-hidden="true" />
            <span>Ver la final</span>
          </button>
        </div>
      )}

      {allTablesDone && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-teal-action bg-white p-5 text-left">
          <p className="text-label-lg text-navy-blue">
            {winnersCount >= 2
              ? `Terminaron todas las salas. ${winnersCount} ganadores pasan a la final; empieza sola en unos segundos.`
              : 'Terminaron todas las salas. No hace falta final.'}
          </p>
          <button type="button" onClick={onStartFinal} className={PRIMARY_BUTTON}>
            <Flag className="h-4 w-4" aria-hidden="true" />
            <span>{winnersCount >= 2 ? 'Iniciar la final ahora' : 'Ver resultado'}</span>
          </button>
        </div>
      )}

      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tables.map((table, i) => (
          <TableCard
            key={table.id}
            table={table}
            status={tableStatuses[i]}
            onView={() => onViewTable(table.id)}
          />
        ))}
      </ul>
    </div>
  );
};
