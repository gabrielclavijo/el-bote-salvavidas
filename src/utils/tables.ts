import { SessionTable, TableMember } from '../types/game';
import { shuffleArray } from '../data/characters';

/** Hasta este número de jugadores se juega en una sola sala. */
export const MAX_SINGLE_TABLE = 15;
/** Máximo de jugadores por sala cuando hay que dividir. */
const MAX_TABLE_SIZE = 8;

/**
 * Tamaños de sala para n jugadores: una sola sala hasta 15; si no, el menor número de
 * salas de hasta 8, equilibradas (casi siempre de 6 a 8; con 17 jugadores, 6, 6 y 5).
 */
export function planTableSizes(n: number): number[] {
  if (n <= MAX_SINGLE_TABLE) return [n];
  const count = Math.ceil(n / MAX_TABLE_SIZE);
  const base = Math.floor(n / count);
  const extra = n % count;
  return Array.from({ length: count }, (_, i) => base + (i < extra ? 1 : 0));
}

/** Reparte a los jugadores al azar en salas equilibradas. */
export function splitIntoTables(members: TableMember[]): SessionTable[] {
  const sizes = planTableSizes(members.length);
  const pool = shuffleArray(members);
  if (sizes.length === 1) {
    return [{ id: 's1', label: 'Sala única', members: pool, roomCode: '' }];
  }
  const tables: SessionTable[] = sizes.map((_, i) => ({
    id: `s${i + 1}`,
    label: `Sala ${i + 1}`,
    members: [],
    roomCode: '',
  }));
  pool.forEach((m, i) => tables[i % sizes.length].members.push(m));
  return tables;
}

/** Frase para la sala de espera: cómo se va a jugar con n jugadores listos. */
export function describeTablePlan(n: number): string {
  if (n < 2) return '';
  const sizes = planTableSizes(n);
  if (sizes.length === 1) return `Se jugará en una sola sala con ${n} jugadores.`;
  const min = Math.min(...sizes);
  const max = Math.max(...sizes);
  const range = min === max ? `${min}` : `${min} a ${max}`;
  return `Se jugará en ${sizes.length} salas de ${range} jugadores. Los ganadores de cada sala jugarán la final.`;
}
