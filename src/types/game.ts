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
