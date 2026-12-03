export type GamePhase =
  | 'LOBBY'
  | 'ROLE_REVEAL'
  | 'WRITE_ARGUMENT'
  | 'VALIDATE_ARGUMENT'
  | 'TIE_BREAKER'
  | 'ROUND_RESULT'
  | 'GUESS_WINNER_ROLE'
  | 'GAME_OVER';

export type TieSubPhase = 'TIE_SPEECH' | 'TIE_VOTE' | 'SUDDEN_WAVE';

export type CharacterCategory = 'historical' | 'fiction' | 'office';

export type DeckOption = CharacterCategory | 'mixed';

export type WriteDurationOption = 30 | 45 | 60;

export type ValidateDurationOption = 15 | 20 | 30;

export type BoatLimitOption = 0 | 10 | 15;

export type PlayerGender = 'female' | 'male' | 'neutral';

export interface PlayerCustomProfile {
  name: string;
  gender: PlayerGender;
  avatarVariant: number;
  joined: boolean;
  acceptedRules: boolean;
}

export interface GameSettings {
  deck: DeckOption;
  writeDuration: WriteDurationOption;
  validateDuration: ValidateDurationOption;
  boatLimitMinutes: BoatLimitOption;
}

export type ArgumentTag = 'Supervivencia' | 'Estrategia' | 'Humor';

export interface CharacterArgument {
  id: string;
  tag: ArgumentTag;
  text: string;
}

export interface Character {
  id: string;
  name: string;
  title: string;
  ability: string;
  category: CharacterCategory;
  arguments: [CharacterArgument, CharacterArgument, CharacterArgument];
}

export type PlayerStatus = 'alive' | 'overboard';

export interface RosterEntry {
  playerId: string;
  name: string;
  gender: PlayerGender;
  avatarVariant: number;
  character: Character;
  status: PlayerStatus;
  eliminatedRound: number | null;
}

/**
 * Forma en que el roster viaja por Playroom: solo el id del personaje.
 * El personaje completo (título, habilidad, argumentos) se busca en local con
 * getCharacterById, para que el estado compartido no crezca ~760 bytes por jugador.
 */
export type SyncedRosterEntry = Omit<RosterEntry, 'character'> & { characterId: string };

/** Synced per-player state while writing their defense argument */
export interface ArgumentSubmission {
  turnKey: string;
  text: string;
  submitted: boolean;
}

/** Synced per-player state when validating another player's argument */
export interface ValidationVotePayload {
  turnKey: string;
  valid: boolean;
}

/** Synced per-player state during tie-breaker runoff vote */
export interface TieVotePayload {
  voteKey: string;
  targetId: string;
}

/** Synced per-player guess during GUESS_WINNER_ROLE */
export interface RoleGuessPayload {
  gameKey: string;
  characterId: string;
  guessedAt: number;
}

/** Recorded outcome of one participant's defense in the current round */
export interface TurnEvaluation {
  playerId: string;
  argumentText: string;
  positiveVotes: number;
  negativeVotes: number;
  totalVotes: number;
}

export interface RoundVoteTally {
  targetId: string;
  votes: number;
  negativeVotes?: number;
  argumentText?: string;
}

export interface EliminationRecord {
  round: number;
  playerId: string;
  playerName: string;
  characterName: string;
  characterTitle: string;
  reason: 'lowest_positive' | 'tie_vote' | 'wave' | 'disconnected';
  tallies: RoundVoteTally[];
}

export type GameOutcome = 'SURVIVOR' | 'SUNK' | null;

export interface RoundResultData {
  round: number;
  eliminatedId: string | null;
  reason: 'lowest_positive' | 'tie_vote' | 'wave';
  tallies: RoundVoteTally[];
}

export interface GuessOption {
  id: string;
  name: string;
  title: string;
  category: CharacterCategory;
}

// ==========================================
// Sesión: sala de espera, salas en paralelo y final
// ==========================================

/** LOBBY: sala de espera. TABLES: salas jugando. FINAL: final entre ganadores. DONE: hay campeón. */
export type SessionPhase = 'LOBBY' | 'TABLES' | 'FINAL' | 'DONE';

/** Datos de un jugador congelados al repartirlo en una sala. */
export interface TableMember {
  id: string;
  name: string;
  gender: PlayerGender;
  avatarVariant: number;
}

export interface SessionTable {
  /** Prefijo de su estado compartido: 's1', 's2'… o 'final'. */
  id: string;
  label: string;
  members: TableMember[];
  /** Sala de Playroom propia de esta mesa (cada sala se juega en su propio servidor). */
  roomCode: string;
}

export interface SessionState {
  phase: SessionPhase;
  /** Quién dirige: no juega en ninguna sala. */
  adminId: string;
  tables: SessionTable[];
  final: SessionTable | null;
  /** Marca de inicio de las salas; cada sala arranca una vez por marca. */
  startedAt: number;
  finalStartedAt: number;
  /** Ganador del torneo ('' si todos los botes se hundieron). Solo en DONE. */
  championId: string;
  championName: string;
}

/** Resumen de una sala que su instancia publica para el panel del administrador. */
export interface TableStatus {
  /** Marca de inicio a la que corresponde este resumen. */
  stamp: number;
  started: boolean;
  phase: GamePhase;
  round: number;
  aboard: number;
  total: number;
  writerName: string;
  finished: boolean;
  /** Id del sobreviviente, o '' si el bote se hundió. Solo cuando finished. */
  winnerId: string;
  winnerName: string;
}
