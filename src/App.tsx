import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getRoomCode,
  insertCoin,
  isHost,
  myPlayer,
  useIsHost,
  useMultiplayerState,
  usePlayersList,
} from 'playroomkit';
import { Anchor, Loader2, RefreshCw } from 'lucide-react';
import {
  ArgumentSubmission,
  EliminationRecord,
  GameOutcome,
  GamePhase,
  GameSettings,
  GuessOption,
  PlayerCustomProfile,
  RoleGuessPayload,
  RosterEntry,
  SyncedRosterEntry,
  RoundResultData,
  RoundVoteTally,
  SessionState,
  SessionTable,
  TableMember,
  TableStatus,
  TieSubPhase,
  TieVotePayload,
  TurnEvaluation,
  ValidationVotePayload,
} from './types/game';
import {
  CHARACTERS,
  drawUniqueCharacters,
  getCharacterById,
  getCharactersByDeck,
  shuffleArray,
} from './data/characters';
import { soundEngine } from './utils/sound';
import { Header } from './components/Header';
import { RulesModal } from './components/RulesModal';
import { ConnectedLobbyPlayer, LobbyView } from './components/LobbyView';
import { RoleRevealView } from './components/RoleRevealView';
import { WriteArgumentView } from './components/WriteArgumentView';
import { ValidateArgumentView } from './components/ValidateArgumentView';
import { TIE_VOTE_SECONDS, TieBreakerView } from './components/TieBreakerView';
import { RoundResultView } from './components/RoundResultView';
import { GuessWinnerRoleView } from './components/GuessWinnerRoleView';
import { GameOverView } from './components/GameOverView';
import { ProfileSetupModal } from './components/ProfileSetupModal';
import { InstructionsGateView } from './components/InstructionsGateView';
import { MyRoleCard } from './components/RoleCard';
import { Confetti } from './components/Confetti';
import { ConnectionRecovery } from './components/ConnectionRecovery';
import {
  AdminDashboard,
  AdminViewingBar,
  LateJoinNotice,
  SpectatorBanner,
  TournamentResultBanner,
} from './components/SessionViews';
import { describeTablePlan, splitIntoTables } from './utils/tables';
import {
  NextStep,
  RoomAssignment,
  WatchMessage,
  WatchSpec,
  clearAdminBackup,
  clearAssignment,
  currentRoomCode,
  goToRoom,
  isWatchFrame,
  makeRoomCode,
  readAdminBackup,
  readAssignment,
  saveAdminBackup,
  saveAssignment,
  watchUrl,
} from './utils/rooms';
import { useWinnerCelebration } from './hooks/useWinnerCelebration';
import { usePrefersReducedMotion } from './hooks/usePrefersReducedMotion';
import {
  SyncedTimer,
  createTimer,
  timerDeadline,
  useSyncedCountdown,
} from './hooks/useSyncedCountdown';
import { getDefaultVariantFromId } from './components/PlayerAvatar';

const DEFAULT_SETTINGS: GameSettings = {
  deck: 'mixed',
  writeDuration: 45,
  validateDuration: 15,
  boatLimitMinutes: 0,
};

const GUESS_DURATION_SECONDS = 45;
const MAX_ARGUMENTS_PER_PLAYER = 3;
/** Intervalo mínimo entre borradores del argumento enviados a la sala. */
const DRAFT_INTERVAL_MS = 3000;
/** Espera máxima a que lleguen los integrantes de una sala antes de empezar. */
const MEMBER_WAIT_MS = 12_000;
/** Segundos entre el fin de la última sala y el inicio automático de la final. */
const FINAL_AUTO_START_MS = 15_000;
/**
 * El panel del administrador entra a cada sala unos segundos después que los jugadores, para que
 * el anfitrión de Playroom de la sala sea un jugador de esa sala. Así, si la pestaña del
 * administrador se traba o recarga, las salas siguen jugando sin él.
 */
const WATCH_JOIN_DELAY_MS = 9_000;
const PROFILE_STORAGE_KEY = 'lifeboat_3is_profile_v2';

/**
 * Foto de perfil de Playroom. La app usa sus propios avatares, pero si no se indica
 * ninguna, Playroom genera para cada jugador un SVG de ~9 KB que viaja en el mensaje
 * de sincronización de la sala; con 25 jugadores ese mensaje pasa de 120 KB y el
 * servidor lo rechaza ("Message too long."). Con una URL corta, la foto ocupa unos bytes.
 */
const PLAYROOM_PROFILE_PHOTOS = ['brand/3is-logomark-color.png'];

/**
 * useMultiplayerState para valores que pueden ser null.
 * Playroom vuelve a difundir a toda la sala un estado cuyo valor por defecto es null
 * cada vez que el componente se dibuja (borra el null guardado y lo detecta como cambio).
 * Por eso aquí el valor por defecto que viaja es '' y se traduce a null al leer.
 */
function useNullableMultiplayerState<T>(
  key: string
): [T | null, (value: T | null, reliable?: boolean) => void] {
  const [raw, setRaw] = useMultiplayerState<T | ''>(key, '');
  const value = raw === '' || raw === null || raw === undefined ? null : (raw as T);
  const setValue = useCallback(
    (next: T | null, reliable?: boolean) => setRaw(next === null ? '' : next, reliable),
    [setRaw]
  );
  return [value, setValue];
}

let coinInitPromise: Promise<void> | null = null;

function ensurePlayroomInitialized(): Promise<void> {
  if (!coinInitPromise) {
    coinInitPromise = insertCoin({
      skipLobby: true,
      reconnectGracePeriod: 20000,
      avatars: PLAYROOM_PROFILE_PHOTOS,
    });
  }
  return coinInitPromise;
}

function loadStoredProfile(playerId: string): PlayerCustomProfile {
  const defaultVariant = getDefaultVariantFromId(playerId || 'player');
  try {
    const raw = sessionStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlayerCustomProfile>;
      if (parsed && typeof parsed.name === 'string' && parsed.name.trim().length >= 2) {
        return {
          name: parsed.name.trim(),
          gender:
            parsed.gender === 'female' || parsed.gender === 'male' || parsed.gender === 'neutral'
              ? parsed.gender
              : 'female',
          avatarVariant:
            typeof parsed.avatarVariant === 'number' ? parsed.avatarVariant : defaultVariant,
          joined: true,
          acceptedRules: Boolean(parsed.acceptedRules),
        };
      }
    }
  } catch {
    // Ignore storage errors
  }

  return {
    name: '',
    gender: 'female',
    avatarVariant: defaultVariant,
    joined: false,
    acceptedRules: false,
  };
}

function buildGuessOptions(winnerCharId: string, deck: GameSettings['deck']): GuessOption[] {
  const deckPool = getCharactersByDeck(deck);
  const winnerChar =
    CHARACTERS.find((c) => c.id === winnerCharId) ?? deckPool[0];
  if (!winnerChar) return [];

  const sameDeckDecoys = shuffleArray(deckPool.filter((c) => c.id !== winnerChar.id));
  const extraDecoys = shuffleArray(
    CHARACTERS.filter(
      (c) => c.id !== winnerChar.id && !sameDeckDecoys.some((d) => d.id === c.id)
    )
  );
  const combinedDecoys = [...sameDeckDecoys, ...extraDecoys].slice(0, 11);
  const allOptions = shuffleArray([winnerChar, ...combinedDecoys]);

  return allOptions.map((c) => ({
    id: c.id,
    name: c.name,
    title: c.title,
    category: c.category,
  }));
}

interface TableGameProps {
  table: SessionTable;
  /** Marca de inicio: la sala arranca una vez por marca. */
  startStamp: number;
  settings: GameSettings;
  /** Si es false, la instancia solo corre la lógica (anfitrión) o lee estado, sin dibujar. */
  visible: boolean;
  isFinal: boolean;
  multiTable: boolean;
  /** El torneo terminó sin final (uno o ningún ganador). */
  tournamentOver: boolean;
  banner?: React.ReactNode;
  canRestart: boolean;
  onRestart: () => void;
  onStatus: (tableId: string, status: TableStatus) => void;
  muted: boolean;
  onToggleMute: () => void;
  onOpenRules: () => void;
  /** Muestra los botones de anfitrión (adelantar, cerrar votos). Solo para el administrador. */
  hostControls: boolean;
}

const TableGame: React.FC<TableGameProps> = ({
  table,
  startStamp,
  settings,
  visible,
  isFinal,
  multiTable,
  tournamentOver,
  banner,
  canRestart,
  onRestart,
  onStatus,
  muted,
  onToggleMute,
  onOpenRules,
  hostControls,
}) => {
  const allPlayers = usePlayersList(true);
  const memberIds = useMemo(() => new Set(table.members.map((m) => m.id)), [table.members]);
  const players = useMemo(
    () => allPlayers.filter((p) => memberIds.has(p.id)),
    [allPlayers, memberIds]
  );
  const hookIsHost = useIsHost();
  const isUserHost = hookIsHost || isHost();
  const me = myPlayer();
  const myPlayerId = me?.id ?? '';
  const roomCode = getRoomCode() ?? '';
  const k = (name: string) => `${table.id}:${name}`;

  // Synchronized Multiplayer State Machine (cada sala con su propio prefijo)
  const [phase, setPhase] = useMultiplayerState<GamePhase>(k('phase'), 'LOBBY');
  const [startedFor, setStartedFor] = useMultiplayerState<number>(k('startedFor'), 0);
  // El roster viaja solo con el id del personaje; aquí se reconstruye con el personaje completo.
  const [syncedRoster, setSyncedRoster] = useMultiplayerState<
    Record<string, SyncedRosterEntry & { character?: RosterEntry['character'] }>
  >(k('roster'), {});
  const roster = useMemo(() => {
    const resolved: Record<string, RosterEntry> = {};
    for (const [id, entry] of Object.entries(syncedRoster ?? {})) {
      const { characterId, character: legacyCharacter, ...rest } = entry;
      resolved[id] = {
        ...rest,
        character: (legacyCharacter ?? getCharacterById(characterId)) as RosterEntry['character'],
      };
    }
    return resolved;
  }, [syncedRoster]);
  const setRoster = useCallback(
    (next: Record<string, RosterEntry>, reliable?: boolean) => {
      const synced: Record<string, SyncedRosterEntry> = {};
      for (const [id, { character, ...rest }] of Object.entries(next)) {
        synced[id] = { ...rest, characterId: character?.id ?? '' };
      }
      setSyncedRoster(synced, reliable);
    },
    [setSyncedRoster]
  );
  const [rosterOrder, setRosterOrder] = useMultiplayerState<string[]>(k('rosterOrder'), []);
  const [roundNumber, setRoundNumber] = useMultiplayerState<number>(k('roundNumber'), 0);
  const [turnOrder, setTurnOrder] = useMultiplayerState<string[]>(k('turnOrder'), []);
  const [currentTurnIndex, setCurrentTurnIndex] = useMultiplayerState<number>(k('currentTurnIndex'), 0);
  const [currentArgumentText, setCurrentArgumentText] = useMultiplayerState<string>(
    k('currentArgumentText'),
    ''
  );
  const [roundEvaluations, setRoundEvaluations] = useMultiplayerState<
    Record<string, TurnEvaluation>
  >(k('roundEvaluations'), {});
  const [argumentHistory, setArgumentHistory] = useMultiplayerState<Record<string, string[]>>(
    k('argumentHistory'),
    {}
  );
  // Temporizadores: el anfitrión publica una vez la hora de fin y cada cliente cuenta en local.
  const [phaseTimer, setPhaseTimer] = useNullableMultiplayerState<SyncedTimer>(k('phaseTimer'));
  const [boatTimer, setBoatTimer] = useNullableMultiplayerState<SyncedTimer>(k('boatTimer'));
  const setPhaseSecondsLeft = useCallback(
    (seconds: number, _reliable?: boolean) => setPhaseTimer(createTimer(seconds), true),
    [setPhaseTimer]
  );
  const setBoatSecondsLeft = useCallback(
    (seconds: number, _reliable?: boolean) =>
      setBoatTimer(seconds >= 0 ? createTimer(seconds) : null, true),
    [setBoatTimer]
  );
  const [tieSubPhase, setTieSubPhase] = useMultiplayerState<TieSubPhase>(
    k('tieSubPhase'),
    'TIE_SPEECH'
  );
  const [tiedIds, setTiedIds] = useMultiplayerState<string[]>(k('tiedIds'), []);
  const [roundResult, setRoundResult] = useNullableMultiplayerState<RoundResultData>(k('roundResult'));
  const [eliminationHistory, setEliminationHistory] = useMultiplayerState<EliminationRecord[]>(
    k('eliminationHistory'),
    []
  );
  const [guessOptions, setGuessOptions] = useMultiplayerState<GuessOption[]>(k('guessOptions'), []);
  const [guessGameKey, setGuessGameKey] = useMultiplayerState<string>(k('guessGameKey'), '');
  const [prizeWinnerId, setPrizeWinnerId] = useMultiplayerState<string>(k('prizeWinnerId'), '');
  const [outcome, setOutcome] = useNullableMultiplayerState<NonNullable<GameOutcome>>(k('outcome'));
  const started = startStamp > 0 && startedFor === startStamp;

  const phaseSecondsLeft = useSyncedCountdown(phaseTimer) ?? 0;
  // El bote se detiene al decidirse el sobreviviente (fase de adivinar) y al terminar la partida.
  const boatSecondsLeft =
    useSyncedCountdown(boatTimer, phase === 'GUESS_WINNER_ROLE' || phase === 'GAME_OVER') ?? -1;

  // Derived crew structures
  const connectedPlayerIds = useMemo(() => new Set(players.map((p) => p.id)), [players]);

  const orderedRoster = useMemo(() => {
    const keys = rosterOrder.length > 0 ? rosterOrder : Object.keys(roster);
    return keys
      .map((id) => roster[id])
      .filter((entry): entry is RosterEntry => Boolean(entry));
  }, [roster, rosterOrder]);

  const aliveEntries = useMemo(
    () => orderedRoster.filter((entry) => entry.status === 'alive'),
    [orderedRoster]
  );

  const overboardEntries = useMemo(
    () => orderedRoster.filter((entry) => entry.status === 'overboard'),
    [orderedRoster]
  );

  const myEntry = roster[myPlayerId];
  const prefersReducedMotion = usePrefersReducedMotion();
  const activeParticipantId = turnOrder[currentTurnIndex] ?? null;
  const activeParticipantEntry = activeParticipantId ? roster[activeParticipantId] : undefined;

  const soleSurvivor = useMemo(() => {
    const connectedAlive = aliveEntries.find((e) => connectedPlayerIds.has(e.playerId));
    return connectedAlive ?? aliveEntries[0];
  }, [aliveEntries, connectedPlayerIds]);

  // Unique keys per turn/phase
  const currentTurnKey = useMemo(() => {
    if (!activeParticipantId || roundNumber <= 0) return '';
    return `${table.id}-R${roundNumber}-T${currentTurnIndex}-${activeParticipantId}`;
  }, [table.id, roundNumber, currentTurnIndex, activeParticipantId]);

  const currentTieVoteKey = useMemo(() => {
    if (phase === 'TIE_BREAKER' && tieSubPhase === 'TIE_VOTE') {
      return `${table.id}-TIE-${roundNumber}-${tiedIds.join(',')}`;
    }
    return '';
  }, [table.id, phase, roundNumber, tieSubPhase, tiedIds]);

  // Active writer's synced submission/draft
  const activeWriterSubmission: ArgumentSubmission | null = useMemo(() => {
    if (!activeParticipantId || !currentTurnKey) return null;
    const writerPlayer = players.find((p) => p.id === activeParticipantId);
    const raw = writerPlayer?.getState('argumentSubmission') as
      | ArgumentSubmission
      | null
      | undefined;
    if (raw && raw.turnKey === currentTurnKey) {
      return raw;
    }
    return null;
  }, [players, activeParticipantId, currentTurnKey]);

  // Validation votes snapshot for VALIDATE_ARGUMENT
  const validationSnapshot = useMemo(() => {
    const eligibleEvaluators: string[] = [];
    const votesMap = new Map<string, boolean>();

    if (phase === 'VALIDATE_ARGUMENT' && activeParticipantId && currentTurnKey) {
      for (const p of players) {
        if (!roster[p.id]) continue;
        if (p.id === activeParticipantId) continue;
        eligibleEvaluators.push(p.id);
        const payload = p.getState('validationVote') as ValidationVotePayload | null | undefined;
        if (payload && payload.turnKey === currentTurnKey && typeof payload.valid === 'boolean') {
          votesMap.set(p.id, payload.valid);
        }
      }
    }

    const myVote = votesMap.has(myPlayerId) ? votesMap.get(myPlayerId)! : null;

    return {
      eligibleEvaluators,
      votesMap,
      votedPlayerIds: new Set(votesMap.keys()),
      myVote,
    };
  }, [players, roster, phase, activeParticipantId, currentTurnKey, myPlayerId]);

  // Tie-breaker vote snapshot
  const tieVotingSnapshot = useMemo(() => {
    const eligibleVoters: string[] = [];
    const validVotes = new Map<string, string>();
    const tiedIdsSet = new Set(tiedIds);

    if (phase === 'TIE_BREAKER' && tieSubPhase === 'TIE_VOTE' && currentTieVoteKey) {
      for (const p of players) {
        if (!roster[p.id]) continue;
        if (tiedIdsSet.has(p.id)) continue;
        eligibleVoters.push(p.id);
        const payload = p.getState('tieVote') as TieVotePayload | null | undefined;
        if (
          payload &&
          payload.voteKey === currentTieVoteKey &&
          tiedIdsSet.has(payload.targetId)
        ) {
          validVotes.set(p.id, payload.targetId);
        }
      }
    }

    return {
      eligibleVoters,
      validVotes,
      myVotedTargetId: validVotes.get(myPlayerId) ?? null,
    };
  }, [players, roster, tiedIds, phase, tieSubPhase, currentTieVoteKey, myPlayerId]);

  // ==========================================
  // HOST STATE MACHINE ACTIONS
  // ==========================================

  const enterGuessWinnerRolePhase = useCallback(
    (activeRoster: Record<string, RosterEntry>) => {
      const aliveList = Object.values(activeRoster).filter((e) => e.status === 'alive');
      const winner =
        aliveList.find((e) => connectedPlayerIds.has(e.playerId)) ?? aliveList[0];

      if (!winner) {
        setOutcome('SURVIVOR', true);
        setPhaseSecondsLeft(0, true);
        setPhase('GAME_OVER', true);
        return;
      }

      const otherConnected = players.filter((p) => p.id !== winner.playerId && Boolean(activeRoster[p.id]));
      if (otherConnected.length === 0) {
        setPrizeWinnerId('', true);
        setOutcome('SURVIVOR', true);
        setPhaseSecondsLeft(0, true);
        setPhase('GAME_OVER', true);
        return;
      }

      const options = buildGuessOptions(winner.character.id, settings.deck);
      const key = `${table.id}-GUESS-${winner.playerId}-${Date.now()}`;

      players.forEach((p) => p.setState('roleGuess', null, true));
      setGuessOptions(options, true);
      setGuessGameKey(key, true);
      setPrizeWinnerId('', true);
      setPhaseSecondsLeft(GUESS_DURATION_SECONDS, true);
      setPhase('GUESS_WINNER_ROLE', true);
    },
    [
      connectedPlayerIds,
      players,
      settings.deck,
      setOutcome,
      setPhaseSecondsLeft,
      setPhase,
      setPrizeWinnerId,
      setGuessOptions,
      setGuessGameKey,
      table.id,
    ]
  );

  const finishGuessPhase = useCallback(
    (winnerGuesserId: string) => {
      if (!isUserHost) return;
      setPrizeWinnerId(winnerGuesserId, true);
      setOutcome('SURVIVOR', true);
      setPhaseSecondsLeft(0, true);
      setPhase('GAME_OVER', true);
    },
    [isUserHost, setPrizeWinnerId, setOutcome, setPhaseSecondsLeft, setPhase]
  );

  const beginDefenseRound = useCallback(
    (nextRound: number, activeRoster: Record<string, RosterEntry>) => {
      const aliveConnected = Object.values(activeRoster)
        .filter((e) => e.status === 'alive' && connectedPlayerIds.has(e.playerId))
        .map((e) => e.playerId);

      const candidates =
        aliveConnected.length > 0
          ? aliveConnected
          : Object.values(activeRoster)
              .filter((e) => e.status === 'alive')
              .map((e) => e.playerId);

      if (candidates.length <= 1) {
        enterGuessWinnerRolePhase(activeRoster);
        return;
      }

      const shuffled = shuffleArray(candidates);
      setRoundNumber(nextRound, true);
      setTurnOrder(shuffled, true);
      setCurrentTurnIndex(0, true);
      setCurrentArgumentText('', true);
      setRoundEvaluations({}, true);
      setTiedIds([], true);
      setRoundResult(null, true);
      setPhaseSecondsLeft(settings.writeDuration, true);
      setPhase('WRITE_ARGUMENT', true);
    },
    [
      connectedPlayerIds,
      settings.writeDuration,
      enterGuessWinnerRolePhase,
      setRoundNumber,
      setTurnOrder,
      setCurrentTurnIndex,
      setCurrentArgumentText,
      setRoundEvaluations,
      setTiedIds,
      setRoundResult,
      setPhaseSecondsLeft,
      setPhase,
    ]
  );

  const handleStartGame = useCallback(() => {
    if (!isUserHost || startStamp <= 0) return;
    const readyList = table.members;
    if (readyList.length < 1) return;

    const assignedChars = drawUniqueCharacters(settings.deck, readyList.length);
    const nextRoster: Record<string, RosterEntry> = {};
    const order: string[] = [];

    players.forEach((p) => {
      p.setState('argumentSubmission', null, true);
      p.setState('validationVote', null, true);
      p.setState('tieVote', null, true);
      p.setState('roleGuess', null, true);
    });

    readyList.forEach((p, idx) => {
      order.push(p.id);
      nextRoster[p.id] = {
        playerId: p.id,
        name: p.name,
        gender: p.gender,
        avatarVariant: p.avatarVariant,
        character: assignedChars[idx],
        status: 'alive',
        eliminatedRound: null,
      };
    });

    setRoster(nextRoster, true);
    setRosterOrder(order, true);
    setRoundNumber(1, true);
    setTurnOrder([], true);
    setCurrentTurnIndex(0, true);
    setCurrentArgumentText('', true);
    setRoundEvaluations({}, true);
    setArgumentHistory({}, true);
    setTiedIds([], true);
    setTieSubPhase('TIE_SPEECH', true);
    setRoundResult(null, true);
    setEliminationHistory([], true);
    setGuessOptions([], true);
    setGuessGameKey('', true);
    setPrizeWinnerId('', true);
    setOutcome(null, true);
    setBoatSecondsLeft(
      settings.boatLimitMinutes > 0 ? settings.boatLimitMinutes * 60 : -1,
      true
    );
    setPhaseSecondsLeft(10, true);
    setPhase('ROLE_REVEAL', true);
    setStartedFor(startStamp, true);
  }, [
    isUserHost,
    startStamp,
    table.members,
    setStartedFor,
    players,
    settings,
    setRoster,
    setRosterOrder,
    setRoundNumber,
    setTurnOrder,
    setCurrentTurnIndex,
    setCurrentArgumentText,
    setRoundEvaluations,
    setArgumentHistory,
    setTiedIds,
    setTieSubPhase,
    setRoundResult,
    setEliminationHistory,
    setGuessOptions,
    setGuessGameKey,
    setPrizeWinnerId,
    setOutcome,
    setBoatSecondsLeft,
    setPhaseSecondsLeft,
    setPhase,
  ]);

  const handleSkipReveal = useCallback(() => {
    if (!isUserHost) return;
    beginDefenseRound(1, roster);
  }, [isUserHost, beginDefenseRound, roster]);

  const transitionToValidateArgument = useCallback(() => {
    if (!isUserHost || phase !== 'WRITE_ARGUMENT') return;
    const rawText = activeWriterSubmission?.text?.trim() ?? '';
    const finalText =
      rawText.length > 0
        ? rawText
        : 'No alcanzó a escribir un argumento antes de que terminara el tiempo.';

    if (activeParticipantId && rawText.length > 0) {
      const existing = argumentHistory[activeParticipantId] ?? [];
      setArgumentHistory(
        {
          ...argumentHistory,
          // Solo los últimos argumentos: el historial viaja en cada sincronización de la sala.
          [activeParticipantId]: [...existing, finalText].slice(-MAX_ARGUMENTS_PER_PLAYER),
        },
        true
      );
    }

    setCurrentArgumentText(finalText, true);
    setPhaseSecondsLeft(settings.validateDuration, true);
    setPhase('VALIDATE_ARGUMENT', true);
  }, [
    isUserHost,
    phase,
    activeWriterSubmission,
    activeParticipantId,
    argumentHistory,
    settings.validateDuration,
    setArgumentHistory,
    setCurrentArgumentText,
    setPhaseSecondsLeft,
    setPhase,
  ]);

  const eliminatePlayer = useCallback(
    (
      victimId: string,
      reason: 'lowest_positive' | 'tie_vote' | 'wave',
      tallies: RoundVoteTally[]
    ) => {
      const victim = roster[victimId];
      if (!victim) return;

      const updatedRoster: Record<string, RosterEntry> = {
        ...roster,
        [victimId]: {
          ...victim,
          status: 'overboard',
          eliminatedRound: roundNumber,
        },
      };

      const record: EliminationRecord = {
        round: roundNumber,
        playerId: victim.playerId,
        playerName: victim.name,
        characterName: victim.character.name,
        characterTitle: victim.character.title,
        reason,
        tallies,
      };

      setRoster(updatedRoster, true);
      setEliminationHistory([...eliminationHistory, record], true);
      setRoundResult(
        {
          round: roundNumber,
          eliminatedId: victimId,
          reason,
          tallies,
        },
        true
      );
      setPhaseSecondsLeft(6, true);
      setPhase('ROUND_RESULT', true);
    },
    [
      roster,
      roundNumber,
      eliminationHistory,
      setRoster,
      setEliminationHistory,
      setRoundResult,
      setPhaseSecondsLeft,
      setPhase,
    ]
  );

  const finalizeRoundEvaluations = useCallback(
    (completedEvals: Record<string, TurnEvaluation>) => {
      const participants = turnOrder.filter((id) => roster[id]?.status === 'alive');
      const pool =
        participants.length > 0 ? participants : aliveEntries.map((entry) => entry.playerId);

      const tallies: RoundVoteTally[] = pool
        .map((pid) => {
          const ev = completedEvals[pid];
          return {
            targetId: pid,
            votes: ev?.positiveVotes ?? 0,
            negativeVotes: ev?.negativeVotes ?? 0,
            argumentText: ev?.argumentText ?? '',
          };
        })
        .sort((a, b) => b.votes - a.votes);

      if (tallies.length === 0) return;

      const minPositive = tallies[tallies.length - 1].votes;
      const lowestCandidates = tallies
        .filter((t) => t.votes === minPositive)
        .map((t) => t.targetId);

      if (lowestCandidates.length === 1) {
        eliminatePlayer(lowestCandidates[0], 'lowest_positive', tallies);
      } else {
        setTiedIds(lowestCandidates, true);
        setTieSubPhase('TIE_SPEECH', true);
        setPhaseSecondsLeft(30, true);
        setPhase('TIE_BREAKER', true);
      }
    },
    [
      turnOrder,
      roster,
      aliveEntries,
      eliminatePlayer,
      setTiedIds,
      setTieSubPhase,
      setPhaseSecondsLeft,
      setPhase,
    ]
  );

  const finishCurrentValidation = useCallback(() => {
    if (!isUserHost || phase !== 'VALIDATE_ARGUMENT' || !activeParticipantId) return;

    let positiveVotes = 0;
    let negativeVotes = 0;
    for (const isValid of validationSnapshot.votesMap.values()) {
      if (isValid) positiveVotes++;
      else negativeVotes++;
    }

    const updatedEvaluations: Record<string, TurnEvaluation> = {
      ...roundEvaluations,
      [activeParticipantId]: {
        playerId: activeParticipantId,
        argumentText: currentArgumentText,
        positiveVotes,
        negativeVotes,
        totalVotes: positiveVotes + negativeVotes,
      },
    };
    setRoundEvaluations(updatedEvaluations, true);

    let nextIdx = currentTurnIndex + 1;
    while (nextIdx < turnOrder.length) {
      const pid = turnOrder[nextIdx];
      const entry = roster[pid];
      if (entry && entry.status === 'alive' && connectedPlayerIds.has(pid)) {
        break;
      }
      nextIdx++;
    }

    if (nextIdx < turnOrder.length) {
      setCurrentTurnIndex(nextIdx, true);
      setCurrentArgumentText('', true);
      setPhaseSecondsLeft(settings.writeDuration, true);
      setPhase('WRITE_ARGUMENT', true);
    } else {
      finalizeRoundEvaluations(updatedEvaluations);
    }
  }, [
    isUserHost,
    phase,
    activeParticipantId,
    validationSnapshot.votesMap,
    roundEvaluations,
    currentArgumentText,
    currentTurnIndex,
    turnOrder,
    roster,
    connectedPlayerIds,
    settings.writeDuration,
    setRoundEvaluations,
    setCurrentTurnIndex,
    setCurrentArgumentText,
    setPhaseSecondsLeft,
    setPhase,
    finalizeRoundEvaluations,
  ]);

  const advanceFromTieSpeech = useCallback(() => {
    if (!isUserHost || phase !== 'TIE_BREAKER' || tieSubPhase !== 'TIE_SPEECH') return;

    const tiedSet = new Set(tiedIds);
    const nonTiedConnectedVoters = players.filter(
      (p) => Boolean(roster[p.id]) && !tiedSet.has(p.id)
    );

    if (nonTiedConnectedVoters.length === 0) {
      setTieSubPhase('SUDDEN_WAVE', true);
      setPhaseSecondsLeft(4, true);
    } else {
      setTieSubPhase('TIE_VOTE', true);
      setPhaseSecondsLeft(TIE_VOTE_SECONDS, true);
    }
  }, [
    isUserHost,
    phase,
    tieSubPhase,
    tiedIds,
    players,
    roster,
    setTieSubPhase,
    setPhaseSecondsLeft,
  ]);

  const resolveTieVote = useCallback(() => {
    if (!isUserHost || phase !== 'TIE_BREAKER' || tieSubPhase !== 'TIE_VOTE') return;

    const counts = new Map<string, number>();
    for (const id of tiedIds) {
      counts.set(id, 0);
    }
    for (const targetId of tieVotingSnapshot.validVotes.values()) {
      counts.set(targetId, (counts.get(targetId) ?? 0) + 1);
    }

    const tallies: RoundVoteTally[] = Array.from(counts.entries())
      .map(([targetId, votes]) => ({ targetId, votes }))
      .sort((a, b) => b.votes - a.votes);

    const maxVotes = tallies[0]?.votes ?? 0;
    const leaders = tallies.filter((t) => t.votes === maxVotes).map((t) => t.targetId);

    if (leaders.length === 1 && maxVotes > 0) {
      eliminatePlayer(leaders[0], 'tie_vote', tallies);
    } else {
      if (leaders.length >= 2) {
        setTiedIds(leaders, true);
      }
      setTieSubPhase('SUDDEN_WAVE', true);
      setPhaseSecondsLeft(4, true);
    }
  }, [
    isUserHost,
    phase,
    tieSubPhase,
    tiedIds,
    tieVotingSnapshot.validVotes,
    eliminatePlayer,
    setTiedIds,
    setTieSubPhase,
    setPhaseSecondsLeft,
  ]);

  const resolveSuddenWave = useCallback(() => {
    if (!isUserHost || phase !== 'TIE_BREAKER' || tieSubPhase !== 'SUDDEN_WAVE') return;
    const pool = tiedIds.filter((id) => roster[id]?.status === 'alive');
    const candidates = pool.length > 0 ? pool : aliveEntries.map((e) => e.playerId);
    if (candidates.length === 0) return;

    const randomIndex = Math.floor(Math.random() * candidates.length);
    const victimId = candidates[randomIndex];
    eliminatePlayer(victimId, 'wave', []);
  }, [isUserHost, phase, tieSubPhase, tiedIds, roster, aliveEntries, eliminatePlayer]);

  const advanceFromRoundResult = useCallback(() => {
    if (!isUserHost || phase !== 'ROUND_RESULT') return;
    const remainingConnectedAlive = aliveEntries.filter((e) =>
      connectedPlayerIds.has(e.playerId)
    );
    const remainingCount =
      remainingConnectedAlive.length > 0 ? remainingConnectedAlive.length : aliveEntries.length;

    if (remainingCount <= 1) {
      enterGuessWinnerRolePhase(roster);
    } else {
      beginDefenseRound(roundNumber + 1, roster);
    }
  }, [
    isUserHost,
    phase,
    aliveEntries,
    connectedPlayerIds,
    roundNumber,
    roster,
    enterGuessWinnerRolePhase,
    beginDefenseRound,
  ]);

  // ==========================================
  // LOCAL PLAYER ACTIONS
  // ==========================================
  // Turno ya enviado: sus borradores se ignoran para no pisar la marca de enviado.
  const submittedTurnRef = useRef('');

  // El borrador solo sirve para rescatar el texto si se acaba el tiempo: se manda como
  // mucho cada 3 s, no en cada tecla, para no cargar la sala (con varias salas a la vez).
  const draftTimerRef = useRef<number | null>(null);
  const pendingDraftRef = useRef<ArgumentSubmission | null>(null);
  const lastDraftSentRef = useRef(0);

  const flushDraft = useCallback(() => {
    draftTimerRef.current = null;
    const payload = pendingDraftRef.current;
    pendingDraftRef.current = null;
    if (!me || !payload || submittedTurnRef.current === payload.turnKey) return;
    lastDraftSentRef.current = Date.now();
    // Mismo canal (confiable y ordenado) que el envío: un borrador no puede llegar después.
    me.setState('argumentSubmission', payload, true);
  }, [me]);

  const handleDraftChange = useCallback(
    (text: string) => {
      if (!me || !currentTurnKey || submittedTurnRef.current === currentTurnKey) return;
      pendingDraftRef.current = { turnKey: currentTurnKey, text, submitted: false };
      if (draftTimerRef.current !== null) return;
      const wait = Math.max(0, DRAFT_INTERVAL_MS - (Date.now() - lastDraftSentRef.current));
      draftTimerRef.current = window.setTimeout(flushDraft, wait);
    },
    [me, currentTurnKey, flushDraft]
  );

  useEffect(
    () => () => {
      if (draftTimerRef.current !== null) window.clearTimeout(draftTimerRef.current);
    },
    []
  );

  const handleSubmitArgument = useCallback(
    (text: string) => {
      if (!me || !currentTurnKey) return;
      soundEngine.playVoteConfirm();
      const turnKey = currentTurnKey;
      submittedTurnRef.current = turnKey;
      if (draftTimerRef.current !== null) window.clearTimeout(draftTimerRef.current);
      draftTimerRef.current = null;
      pendingDraftRef.current = null;
      const payload: ArgumentSubmission = { turnKey, text, submitted: true };
      me.setState('argumentSubmission', payload, true);
      // Se repite una vez por si un mensaje anterior quedó en camino.
      window.setTimeout(() => {
        const current = me.getState('argumentSubmission') as ArgumentSubmission | null | undefined;
        if (current?.turnKey === turnKey) me.setState('argumentSubmission', payload, true);
      }, 800);
    },
    [me, currentTurnKey]
  );

  const handleCastValidation = useCallback(
    (isValid: boolean) => {
      if (!me || !currentTurnKey) return;
      soundEngine.playVoteConfirm();
      const payload: ValidationVotePayload = { turnKey: currentTurnKey, valid: isValid };
      me.setState('validationVote', payload, true);
    },
    [me, currentTurnKey]
  );

  const handleCastTieVote = useCallback(
    (targetId: string) => {
      if (!me || !currentTieVoteKey) return;
      soundEngine.playVoteConfirm();
      const payload: TieVotePayload = { voteKey: currentTieVoteKey, targetId };
      me.setState('tieVote', payload, true);
    },
    [me, currentTieVoteKey]
  );

  const handleSubmitRoleGuess = useCallback(
    (characterId: string) => {
      if (!me || !guessGameKey) return;
      soundEngine.playVictory();
      const payload: RoleGuessPayload = {
        gameKey: guessGameKey,
        characterId,
        guessedAt: Date.now(),
      };
      me.setState('roleGuess', payload, true);
    },
    [me, guessGameKey]
  );

  // ==========================================
  // ARRANQUE DE LA SALA: el anfitrión reparte los personajes una vez por marca de inicio
  // ==========================================
  const hostRuns = isUserHost && started;
  const handleStartGameRef = useRef(handleStartGame);
  handleStartGameRef.current = handleStartGame;
  const startRequestedRef = useRef(0);
  const mountedAtRef = useRef(Date.now());
  const arrivedCount = players.length;
  useEffect(() => {
    if (!isUserHost || startStamp <= 0 || startedFor === startStamp) return;
    if (startRequestedRef.current === startStamp) return;
    // Cada sala vive en su propia sala de Playroom: se espera a que lleguen sus
    // integrantes (o hasta MEMBER_WAIT_MS) antes de repartir los personajes.
    const allHere = arrivedCount >= table.members.length;
    const wait = allHere
      ? 400
      : Math.max(400, mountedAtRef.current + MEMBER_WAIT_MS - Date.now());
    const timeout = window.setTimeout(() => {
      startRequestedRef.current = startStamp;
      handleStartGameRef.current();
    }, wait);
    return () => window.clearTimeout(timeout);
  }, [isUserHost, startStamp, startedFor, arrivedCount, table.members.length]);

  // ==========================================
  // HOST AUTHORITATIVE TIMER (checks phase deadlines 4 times per second)
  // ==========================================
  const firedTimersRef = useRef({ phase: '', boat: '' });
  const hostTickRef = useRef({
    phase,
    tieSubPhase,
    phaseTimer,
    boatTimer,
    handleSkipReveal,
    transitionToValidateArgument,
    finishCurrentValidation,
    advanceFromTieSpeech,
    resolveTieVote,
    resolveSuddenWave,
    advanceFromRoundResult,
    finishGuessPhase,
    enterGuessWinnerRolePhase,
    roster,
    setBoatSecondsLeft,
    setOutcome,
    setPhaseSecondsLeft,
    setPhase,
    setTieSubPhase,
  });

  hostTickRef.current = {
    phase,
    tieSubPhase,
    phaseTimer,
    boatTimer,
    handleSkipReveal,
    transitionToValidateArgument,
    finishCurrentValidation,
    advanceFromTieSpeech,
    resolveTieVote,
    resolveSuddenWave,
    advanceFromRoundResult,
    finishGuessPhase,
    enterGuessWinnerRolePhase,
    roster,
    setBoatSecondsLeft,
    setOutcome,
    setPhaseSecondsLeft,
    setPhase,
    setTieSubPhase,
  };

  useEffect(() => {
    if (!hostRuns) return;
    if (phase === 'LOBBY' || phase === 'GAME_OVER') return;

    const timer = window.setInterval(() => {
      const state = hostTickRef.current;
      const now = Date.now();
      const fired = firedTimersRef.current;

      // 1. Optional Global Boat Timer (pauses once survivor is decided during bonus guess)
      if (state.boatTimer && state.phase !== 'GUESS_WINNER_ROLE') {
        const boatDeadline = timerDeadline(state.boatTimer);
        if (boatDeadline !== null && now >= boatDeadline && fired.boat !== state.boatTimer.key) {
          fired.boat = state.boatTimer.key;
          state.setBoatSecondsLeft(0, true);
          state.setOutcome('SUNK', true);
          state.setPhaseSecondsLeft(0, true);
          state.setPhase('GAME_OVER', true);
          return;
        }
      }

      // 2. Phase Countdown Timer
      const isTimedPhase =
        state.phase === 'ROLE_REVEAL' ||
        state.phase === 'WRITE_ARGUMENT' ||
        state.phase === 'VALIDATE_ARGUMENT' ||
        state.phase === 'ROUND_RESULT' ||
        state.phase === 'GUESS_WINNER_ROLE' ||
        (state.phase === 'TIE_BREAKER' &&
          (state.tieSubPhase === 'TIE_SPEECH' ||
            state.tieSubPhase === 'TIE_VOTE' ||
            state.tieSubPhase === 'SUDDEN_WAVE'));

      if (!isTimedPhase || !state.phaseTimer) return;

      // La fase termina cuando pasa su hora de fin, no cuando un contador compartido llega a 0.
      const phaseDeadline = timerDeadline(state.phaseTimer);
      if (phaseDeadline === null || now < phaseDeadline) return;
      // Cada temporizador dispara una sola vez, aunque el estado tarde en refrescarse.
      if (fired.phase === state.phaseTimer.key) return;
      fired.phase = state.phaseTimer.key;

      if (state.phase === 'ROLE_REVEAL') {
        state.handleSkipReveal();
      } else if (state.phase === 'WRITE_ARGUMENT') {
        state.transitionToValidateArgument();
      } else if (state.phase === 'VALIDATE_ARGUMENT') {
        state.finishCurrentValidation();
      } else if (state.phase === 'TIE_BREAKER' && state.tieSubPhase === 'TIE_SPEECH') {
        state.advanceFromTieSpeech();
      } else if (state.phase === 'TIE_BREAKER' && state.tieSubPhase === 'TIE_VOTE') {
        state.resolveTieVote();
      } else if (state.phase === 'TIE_BREAKER' && state.tieSubPhase === 'SUDDEN_WAVE') {
        state.resolveSuddenWave();
      } else if (state.phase === 'ROUND_RESULT') {
        state.advanceFromRoundResult();
      } else if (state.phase === 'GUESS_WINNER_ROLE') {
        state.finishGuessPhase('');
      }
    }, 250);

    return () => window.clearInterval(timer);
  }, [hostRuns, phase]);

  // ==========================================
  // HOST REACTIVE TRANSITIONS (EARLY SUBMIT, VOTES, FIRST CORRECT GUESS, DISCONNECTS)
  // ==========================================

  // 1. Early argument submission
  useEffect(() => {
    if (!hostRuns) return;
    if (phase === 'WRITE_ARGUMENT' && activeWriterSubmission?.submitted) {
      const timeout = window.setTimeout(
        () => hostTickRef.current.transitionToValidateArgument(),
        250
      );
      return () => window.clearTimeout(timeout);
    }
  }, [hostRuns, phase, activeWriterSubmission?.submitted, currentTurnKey]);

  // 2. All evaluators voted (or all tie-voters voted)
  useEffect(() => {
    if (!hostRuns) return;

    if (
      phase === 'VALIDATE_ARGUMENT' &&
      validationSnapshot.eligibleEvaluators.length > 0 &&
      validationSnapshot.votesMap.size >= validationSnapshot.eligibleEvaluators.length
    ) {
      const timeout = window.setTimeout(
        () => hostTickRef.current.finishCurrentValidation(),
        450
      );
      return () => window.clearTimeout(timeout);
    }

    if (
      phase === 'TIE_BREAKER' &&
      tieSubPhase === 'TIE_VOTE' &&
      tieVotingSnapshot.eligibleVoters.length > 0 &&
      tieVotingSnapshot.validVotes.size >= tieVotingSnapshot.eligibleVoters.length
    ) {
      const timeout = window.setTimeout(() => hostTickRef.current.resolveTieVote(), 450);
      return () => window.clearTimeout(timeout);
    }
  }, [
    hostRuns,
    phase,
    tieSubPhase,
    validationSnapshot.eligibleEvaluators.length,
    validationSnapshot.votesMap.size,
    tieVotingSnapshot.eligibleVoters.length,
    tieVotingSnapshot.validVotes.size,
  ]);

  // 3. First correct guess of the winner's secret role wins the special prize immediately!
  useEffect(() => {
    if (!hostRuns) return;
    if (phase !== 'GUESS_WINNER_ROLE' || !soleSurvivor || !guessGameKey) return;

    const correctGuessers: { playerId: string; guessedAt: number }[] = [];
    for (const p of players) {
      if (p.id === soleSurvivor.playerId) continue;
      const guess = p.getState('roleGuess') as RoleGuessPayload | null | undefined;
      if (
        guess &&
        guess.gameKey === guessGameKey &&
        guess.characterId === soleSurvivor.character.id
      ) {
        correctGuessers.push({
          playerId: p.id,
          guessedAt: guess.guessedAt || Date.now(),
        });
      }
    }

    if (correctGuessers.length > 0) {
      correctGuessers.sort((a, b) => a.guessedAt - b.guessedAt);
      const firstGuesserId = correctGuessers[0].playerId;
      hostTickRef.current.finishGuessPhase(firstGuesserId);
    }
  }, [hostRuns, phase, soleSurvivor, guessGameKey, players]);

  // 4. Disconnect resilience
  useEffect(() => {
    if (!hostRuns) return;
    if (
      phase === 'LOBBY' ||
      phase === 'GAME_OVER' ||
      phase === 'ROLE_REVEAL' ||
      phase === 'GUESS_WINNER_ROLE'
    ) {
      return;
    }

    const connectedAlive = aliveEntries.filter((e) => connectedPlayerIds.has(e.playerId));

    if (
      (phase === 'WRITE_ARGUMENT' ||
        phase === 'VALIDATE_ARGUMENT' ||
        phase === 'TIE_BREAKER') &&
      aliveEntries.length > 1 &&
      connectedAlive.length <= 1 &&
      players.length > 0
    ) {
      hostTickRef.current.enterGuessWinnerRolePhase(hostTickRef.current.roster);
      return;
    }

    if (phase === 'WRITE_ARGUMENT') {
      if (activeParticipantId && !connectedPlayerIds.has(activeParticipantId)) {
        const timeout = window.setTimeout(
          () => hostTickRef.current.transitionToValidateArgument(),
          600
        );
        return () => window.clearTimeout(timeout);
      }
    }

    if (
      phase === 'TIE_BREAKER' &&
      tieSubPhase === 'TIE_VOTE' &&
      tieVotingSnapshot.eligibleVoters.length === 0
    ) {
      const timeout = window.setTimeout(() => {
        hostTickRef.current.setTieSubPhase('SUDDEN_WAVE', true);
        hostTickRef.current.setPhaseSecondsLeft(4, true);
      }, 500);
      return () => window.clearTimeout(timeout);
    }
  }, [
    hostRuns,
    phase,
    tieSubPhase,
    aliveEntries,
    connectedPlayerIds,
    players.length,
    activeParticipantId,
    tieVotingSnapshot.eligibleVoters.length,
  ]);

  // ==========================================
  // WEB AUDIO API SOUND CUES (SYNCHRONIZED)
  // ==========================================
  const prevAudioRef = useRef<{
    phase: GamePhase;
    tieSubPhase: TieSubPhase;
    turnIndex: number;
    secondsLeft: number;
  }>({
    phase,
    tieSubPhase,
    turnIndex: currentTurnIndex,
    secondsLeft: phaseSecondsLeft,
  });

  useEffect(() => {
    const prev = prevAudioRef.current;
    // Solo suena la sala que se está viendo.
    if (!visible || !started) {
      prevAudioRef.current = {
        phase,
        tieSubPhase,
        turnIndex: currentTurnIndex,
        secondsLeft: phaseSecondsLeft,
      };
      return;
    }

    const isCountdownTurn =
      phase === 'WRITE_ARGUMENT' ||
      phase === 'VALIDATE_ARGUMENT' ||
      phase === 'GUESS_WINNER_ROLE' ||
      (phase === 'TIE_BREAKER' && tieSubPhase === 'TIE_SPEECH');
    const wasCountdownTurn =
      prev.phase === 'WRITE_ARGUMENT' ||
      prev.phase === 'VALIDATE_ARGUMENT' ||
      prev.phase === 'GUESS_WINNER_ROLE' ||
      (prev.phase === 'TIE_BREAKER' && prev.tieSubPhase === 'TIE_SPEECH');

    // Warning chime when entering the 10-second blinking zone AND at 5 seconds
    if (isCountdownTurn && phaseSecondsLeft === 10 && prev.secondsLeft !== 10) {
      soundEngine.playFiveSecondWarning();
    } else if (isCountdownTurn && phaseSecondsLeft === 5 && prev.secondsLeft !== 5) {
      soundEngine.playFiveSecondWarning();
    }

    const changedBetweenWriteAndValidate =
      (prev.phase === 'WRITE_ARGUMENT' && phase === 'VALIDATE_ARGUMENT') ||
      (prev.phase === 'VALIDATE_ARGUMENT' && phase === 'WRITE_ARGUMENT');
    const leftCountdownTurn = wasCountdownTurn && !isCountdownTurn;
    const hitZero = isCountdownTurn && phaseSecondsLeft === 0 && prev.secondsLeft > 0;

    if (changedBetweenWriteAndValidate || leftCountdownTurn || hitZero) {
      soundEngine.playTurnEnd();
    }

    if (phase === 'ROUND_RESULT' && prev.phase !== 'ROUND_RESULT') {
      soundEngine.playOverboard();
    }

    if (phase === 'GAME_OVER' && prev.phase !== 'GAME_OVER') {
      if (outcome === 'SUNK') {
        soundEngine.playBoatSunk();
      } else {
        soundEngine.playVictory();
      }
    }

    prevAudioRef.current = {
      phase,
      tieSubPhase,
      turnIndex: currentTurnIndex,
      secondsLeft: phaseSecondsLeft,
    };
  }, [visible, started, phase, tieSubPhase, currentTurnIndex, phaseSecondsLeft, outcome]);

  const prizeWinnerEntry = prizeWinnerId ? roster[prizeWinnerId] : undefined;
  const { burstKey, clearBurst } = useWinnerCelebration(
    visible && started ? phase : 'LOBBY',
    outcome,
    soleSurvivor?.playerId,
    prizeWinnerId
  );
  const winnerArguments = soleSurvivor ? argumentHistory[soleSurvivor.playerId] ?? [] : [];

  // Resumen para el panel del administrador y para armar la final.
  const finished = started && phase === 'GAME_OVER';
  const tableWinner = finished && outcome === 'SURVIVOR' ? soleSurvivor : undefined;
  const statusWinnerId = tableWinner?.playerId ?? '';
  const statusWinnerName = tableWinner?.name ?? '';
  const writerName = phase === 'WRITE_ARGUMENT' ? activeParticipantEntry?.name ?? '' : '';
  useEffect(() => {
    onStatus(table.id, {
      stamp: startStamp,
      started,
      phase,
      round: roundNumber,
      aboard: aliveEntries.length,
      total: orderedRoster.length,
      writerName,
      finished,
      winnerId: statusWinnerId,
      winnerName: statusWinnerName,
    });
  }, [
    onStatus,
    table.id,
    startStamp,
    started,
    phase,
    roundNumber,
    aliveEntries.length,
    orderedRoster.length,
    writerName,
    finished,
    statusWinnerId,
    statusWinnerName,
  ]);

  if (!visible) return null;
  const showHostControls = isUserHost && hostControls;

  let gameOverNote: string;
  if (isFinal || tournamentOver) {
    gameOverNote = 'Terminó el torneo. Esperando a que el administrador abra una nueva partida…';
  } else if (!multiTable) {
    gameOverNote = 'Esperando a que el administrador inicie otra partida…';
  } else if (myPlayerId && myPlayerId === statusWinnerId) {
    gameOverNote = '¡Pasas a la final! Espera a que terminen las demás salas.';
  } else if (!statusWinnerId) {
    gameOverNote =
      'Nadie de esta sala pasa a la final. Cuando terminen todas las salas podrás ver la final en directo.';
  } else {
    gameOverNote = `${statusWinnerName} pasa a la final. Cuando terminen todas las salas podrás verla en directo.`;
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F9FA] text-[#14283C]">
      {burstKey > 0 && !prefersReducedMotion && (
        <Confetti key={burstKey} onDone={clearBurst} />
      )}
      <Header
        roomCode={roomCode}
        phase={started ? phase : 'LOBBY'}
        roundNumber={roundNumber}
        boatSecondsLeft={started && boatSecondsLeft >= 0 ? boatSecondsLeft : null}
        muted={muted}
        onToggleMute={onToggleMute}
        onOpenRules={onOpenRules}
        tableLabel={multiTable || isFinal ? table.label : undefined}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {banner}
        {!started ? (
          <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
            <Loader2 className="h-6 w-6 animate-spin text-[#41C0A6]" aria-hidden="true" />
            <p className="text-sm font-medium text-[#063B6D]">
              Preparando {isFinal ? 'la final' : multiTable ? `la ${table.label}` : 'la partida'}…
            </p>
          </div>
        ) : (
          <>
            {myEntry && phase !== 'LOBBY' && phase !== 'ROLE_REVEAL' && (
              <MyRoleCard character={myEntry.character} overboard={myEntry.status === 'overboard'} />
            )}

            {phase === 'ROLE_REVEAL' && (
              <RoleRevealView
                aliveEntries={aliveEntries}
                overboardEntries={overboardEntries}
                myEntry={myEntry}
                myPlayerId={myPlayerId}
                writeDuration={settings.writeDuration}
                validateDuration={settings.validateDuration}
                secondsLeft={phaseSecondsLeft}
                isUserHost={showHostControls}
                connectedPlayerIds={connectedPlayerIds}
                onSkipReveal={handleSkipReveal}
              />
            )}

            {phase === 'WRITE_ARGUMENT' && (
              <WriteArgumentView
                roundNumber={roundNumber}
                turnOrder={turnOrder}
                currentTurnIndex={currentTurnIndex}
                roster={roster}
                roundEvaluations={roundEvaluations}
                aliveEntries={aliveEntries}
                overboardEntries={overboardEntries}
                myPlayerId={myPlayerId}
                secondsLeft={phaseSecondsLeft}
                writeDuration={settings.writeDuration}
                validateDuration={settings.validateDuration}
                isUserHost={showHostControls}
                connectedPlayerIds={connectedPlayerIds}
                onDraftChange={handleDraftChange}
                onSubmitArgument={handleSubmitArgument}
                onHostForceAdvance={transitionToValidateArgument}
              />
            )}

            {phase === 'VALIDATE_ARGUMENT' && (
              <ValidateArgumentView
                roundNumber={roundNumber}
                turnOrder={turnOrder}
                currentTurnIndex={currentTurnIndex}
                authorEntry={activeParticipantEntry}
                argumentText={currentArgumentText}
                overboardEntries={overboardEntries}
                myPlayerId={myPlayerId}
                myEntry={myEntry}
                myVote={validationSnapshot.myVote}
                votedCount={validationSnapshot.votesMap.size}
                totalEligibleEvaluators={validationSnapshot.eligibleEvaluators.length}
                votedPlayerIds={validationSnapshot.votedPlayerIds}
                connectedPlayerIds={connectedPlayerIds}
                secondsLeft={phaseSecondsLeft}
                validateDuration={settings.validateDuration}
                isUserHost={showHostControls}
                onCastValidation={handleCastValidation}
                onHostForceAdvance={finishCurrentValidation}
              />
            )}

            {phase === 'TIE_BREAKER' && (
              <TieBreakerView
                roundNumber={roundNumber}
                subPhase={tieSubPhase}
                tiedIds={tiedIds}
                roster={roster}
                myPlayerId={myPlayerId}
                secondsLeft={phaseSecondsLeft}
                myVotedTargetId={tieVotingSnapshot.myVotedTargetId}
                votedCount={tieVotingSnapshot.validVotes.size}
                totalEligibleVoters={tieVotingSnapshot.eligibleVoters.length}
                isUserHost={showHostControls}
                onAdvanceFromSpeech={advanceFromTieSpeech}
                onCastTieVote={handleCastTieVote}
                onForceCloseTieVote={resolveTieVote}
              />
            )}

            {phase === 'ROUND_RESULT' && (
              <RoundResultView
                result={roundResult}
                roster={roster}
                aliveEntries={aliveEntries}
                overboardEntries={overboardEntries}
                myPlayerId={myPlayerId}
                secondsLeft={phaseSecondsLeft}
                isUserHost={showHostControls}
                connectedPlayerIds={connectedPlayerIds}
                onContinue={advanceFromRoundResult}
              />
            )}

            {phase === 'GUESS_WINNER_ROLE' && (
              <GuessWinnerRoleView
                winner={soleSurvivor}
                winnerArguments={winnerArguments}
                guessOptions={guessOptions}
                myPlayerId={myPlayerId}
                secondsLeft={phaseSecondsLeft}
                totalGuessSeconds={GUESS_DURATION_SECONDS}
                isUserHost={showHostControls}
                spectator={!myEntry}
                onSubmitGuess={handleSubmitRoleGuess}
                onHostRevealNow={() => finishGuessPhase('')}
              />
            )}

            {phase === 'GAME_OVER' && (
              <GameOverView
                outcome={outcome}
                survivor={soleSurvivor}
                prizeWinner={prizeWinnerEntry}
                history={eliminationHistory}
                roster={roster}
                orderedRoster={orderedRoster}
                isUserHost={canRestart}
                onPlayAgain={onRestart}
                waitingNote={gameOverNote}
                playAgainLabel="Nueva partida"
              />
            )}
          </>
        )}
      </main>
    </div>
  );
};

const EMPTY_SESSION: SessionState = {
  phase: 'LOBBY',
  adminId: '',
  tables: [],
  final: null,
  startedAt: 0,
  finalStartedAt: 0,
  championId: '',
  championName: '',
};

/** Desbloquea el audio del navegador con el primer gesto del usuario. */
function useAudioUnlock() {
  useEffect(() => {
    const handleUnlock = () => soundEngine.unlock();
    window.addEventListener('pointerdown', handleUnlock, { once: true });
    window.addEventListener('keydown', handleUnlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', handleUnlock);
      window.removeEventListener('keydown', handleUnlock);
    };
  }, []);
}

const noopStatus = () => {};
const noop = () => {};

/** Marca una sala de Playroom como sala de mesa, para que nadie la use como sala de espera. */
function useMarkTableRoom() {
  const [roomKind, setRoomKind] = useMultiplayerState<string>('roomKind', '');
  useEffect(() => {
    if (roomKind !== 'table') setRoomKind('table', true);
  }, [roomKind, setRoomKind]);
}

/**
 * Página de un jugador dentro de la sala de Playroom de su mesa (o de la final).
 * Cuando el administrador lo indica (estado `next`), pasa a la final o vuelve a la sala de espera.
 */
const SalaRoom: React.FC<{ assignment: RoomAssignment }> = ({ assignment }) => {
  useAudioUnlock();
  useMarkTableRoom();
  const me = myPlayer();
  const myPlayerId = me?.id ?? '';
  const [next] = useNullableMultiplayerState<NextStep>('next');
  const [rulesOpen, setRulesOpen] = useState(false);
  const [muted, setMuted] = useState(() => soundEngine.isMuted());
  const handleToggleMute = useCallback(() => setMuted(soundEngine.toggleMute()), []);
  const handleOpenRules = useCallback(() => setRulesOpen(true), []);

  useEffect(() => {
    if (!next) return;
    if (next.kind === 'final' && next.roomCode !== assignment.roomCode) {
      // Espera al azar para no llegar todos a la vez a la sala de la final.
      const timeout = window.setTimeout(() => {
        saveAssignment({
          ...assignment,
          roomCode: next.roomCode,
          table: next.table,
          stamp: next.stamp,
          isFinal: true,
        });
        goToRoom(next.roomCode);
      }, 1500 + Math.random() * 2500);
      return () => window.clearTimeout(timeout);
    }
    if (next.kind === 'lobby') {
      const timeout = window.setTimeout(() => {
        clearAssignment();
        goToRoom(next.roomCode);
      }, 500 + Math.random() * 2500);
      return () => window.clearTimeout(timeout);
    }
  }, [next, assignment]);

  const isMember = assignment.table.members.some((m) => m.id === myPlayerId);
  const tournamentOver = next?.kind === 'done';
  const banner =
    (assignment.isFinal && !isMember) || tournamentOver ? (
      <div className="mb-6 flex flex-col gap-3">
        {assignment.isFinal && !isMember && <SpectatorBanner />}
        {tournamentOver && <TournamentResultBanner championName={next.championName} />}
      </div>
    ) : null;

  return (
    <>
      <TableGame
        table={assignment.table}
        startStamp={assignment.stamp}
        settings={assignment.settings}
        visible
        isFinal={assignment.isFinal}
        multiTable={assignment.multiTable}
        tournamentOver={tournamentOver}
        banner={banner}
        canRestart={false}
        onRestart={noop}
        onStatus={noopStatus}
        muted={muted}
        onToggleMute={handleToggleMute}
        onOpenRules={handleOpenRules}
        hostControls={false}
      />
      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </>
  );
};

/**
 * Iframe del panel del administrador: observa una sala desde dentro de su sala de Playroom.
 * Informa el estado al panel y le pasa a la sala las indicaciones del administrador.
 */
const WatchRoom: React.FC<{ spec: WatchSpec; roomCode: string }> = ({ spec, roomCode }) => {
  useAudioUnlock();
  useMarkTableRoom();
  const [next, setNext] = useNullableMultiplayerState<NextStep>('next');
  const [visible, setVisible] = useState(() => window.parent.__lifeboatVisibleRoom === roomCode);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [muted, setMuted] = useState(() => soundEngine.isMuted());
  const handleToggleMute = useCallback(() => setMuted(soundEngine.toggleMute()), []);
  const handleOpenRules = useCallback(() => setRulesOpen(true), []);

  const nextRef = useRef(next);
  nextRef.current = next;
  const applyNext = useCallback(
    (desired: NextStep | undefined) => {
      if (desired && JSON.stringify(desired) !== JSON.stringify(nextRef.current)) {
        setNext(desired, true);
      }
    },
    [setNext]
  );

  useEffect(() => {
    applyNext(window.parent.__lifeboatNext?.[roomCode]);
    const onMessage = (event: MessageEvent<WatchMessage>) => {
      if (event.origin !== window.location.origin) return;
      const msg = event.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.lb === 'visible') setVisible(msg.roomCode === roomCode);
      if (msg.lb === 'next' && msg.roomCode === roomCode) applyNext(msg.next);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [roomCode, applyNext]);

  const handleStatus = useCallback(
    (_tableId: string, status: TableStatus) => {
      window.parent.postMessage({ lb: 'status', roomCode, status }, window.location.origin);
    },
    [roomCode]
  );
  const handleRestart = useCallback(() => {
    window.parent.postMessage({ lb: 'restart' }, window.location.origin);
  }, []);

  const tournamentOver = next?.kind === 'done';

  return (
    <>
      <TableGame
        table={spec.table}
        startStamp={spec.stamp}
        settings={spec.settings}
        visible={visible}
        isFinal={spec.isFinal}
        multiTable={spec.multiTable}
        tournamentOver={tournamentOver}
        banner={
          tournamentOver && !spec.isFinal ? (
            <div className="mb-6">
              <TournamentResultBanner championName={next.championName} />
            </div>
          ) : null
        }
        canRestart={!spec.multiTable || spec.isFinal || tournamentOver}
        onRestart={handleRestart}
        onStatus={handleStatus}
        muted={muted}
        onToggleMute={handleToggleMute}
        onOpenRules={handleOpenRules}
        hostControls
      />
      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </>
  );
};

/**
 * Sala de espera y panel del administrador. Al iniciar, reparte a los jugadores en salas,
 * cada una con su propia sala de Playroom; el administrador las sigue con un iframe por sala.
 */
const SessionRoom: React.FC = () => {
  useAudioUnlock();
  const players = usePlayersList(true);
  const hookIsHost = useIsHost();
  const isUserHost = hookIsHost || isHost();
  const me = myPlayer();
  const myPlayerId = me?.id ?? '';
  const roomCode = getRoomCode() ?? '';

  const [settings, setSettings] = useMultiplayerState<GameSettings>('settings', DEFAULT_SETTINGS);
  const [hostPlayerId, setHostPlayerId] = useMultiplayerState<string>('hostPlayerId', '');
  const [rawSession, setSession] = useMultiplayerState<SessionState>('session', EMPTY_SESSION);
  const [roomKind] = useMultiplayerState<string>('roomKind', '');
  const session = rawSession && Array.isArray(rawSession.tables) ? rawSession : EMPTY_SESSION;

  // Local UI state
  const [rulesOpen, setRulesOpen] = useState(false);
  const [muted, setMuted] = useState(() => soundEngine.isMuted());
  const [localProfile, setLocalProfile] = useState<PlayerCustomProfile>(() =>
    loadStoredProfile(myPlayerId)
  );
  const [editingProfile, setEditingProfile] = useState(false);
  const [statuses, setStatuses] = useState<Record<string, TableStatus>>({});
  /** Sala que mira el administrador: undefined = la de siempre, null = el panel. */
  const [adminView, setAdminView] = useState<string | null | undefined>(undefined);

  // Sync restored profile on mount/reconnect
  useEffect(() => {
    if (!me) return;
    if (localProfile.joined) {
      me.setState('customProfile', localProfile, true);
    }
  }, [me, localProfile]);

  // Sync current host ID
  useEffect(() => {
    if (isUserHost && myPlayerId && hostPlayerId !== myPlayerId) {
      setHostPlayerId(myPlayerId, true);
    }
  }, [isUserHost, myPlayerId, hostPlayerId, setHostPlayerId]);

  const persistProfile = useCallback(
    (profile: PlayerCustomProfile) => {
      setLocalProfile(profile);
      try {
        sessionStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
      } catch {
        // Ignore storage errors
      }
      if (me) {
        me.setState('customProfile', profile, true);
      }
    },
    [me]
  );

  const handleSaveProfile = useCallback(
    (profile: PlayerCustomProfile) => {
      setEditingProfile(false);
      persistProfile(profile);
    },
    [persistProfile]
  );

  const handleAcceptInstructions = useCallback(() => {
    persistProfile({
      ...localProfile,
      joined: true,
      acceptedRules: true,
    });
  }, [localProfile, persistProfile]);

  const handleToggleMute = useCallback(() => setMuted(soundEngine.toggleMute()), []);
  const handleOpenRules = useCallback(() => setRulesOpen(true), []);

  // Connected lobby players
  const connectedLobbyPlayers: ConnectedLobbyPlayer[] = useMemo(() => {
    return players.map((p, idx) => {
      const synced = p.getState('customProfile') as PlayerCustomProfile | undefined;
      const fallbackVariant = getDefaultVariantFromId(p.id);
      if (synced && synced.joined && synced.name) {
        return {
          id: p.id,
          name: synced.name,
          gender: synced.gender,
          avatarVariant: synced.avatarVariant ?? fallbackVariant,
          joined: true,
          acceptedRules: Boolean(synced.acceptedRules),
        };
      }
      if (p.id === myPlayerId && localProfile.joined) {
        return {
          id: p.id,
          name: localProfile.name,
          gender: localProfile.gender,
          avatarVariant: localProfile.avatarVariant,
          joined: true,
          acceptedRules: localProfile.acceptedRules,
        };
      }
      return {
        id: p.id,
        name: `Jugador ${idx + 1}`,
        gender: 'neutral',
        avatarVariant: fallbackVariant,
        joined: false,
        acceptedRules: false,
      };
    });
  }, [players, myPlayerId, localProfile]);

  // El administrador dirige y no juega: no cuenta entre los listos.
  const readyCount = connectedLobbyPlayers.filter(
    (p) => p.joined && p.acceptedRules && p.id !== hostPlayerId
  ).length;

  // ==========================================
  // SESIÓN: inicio, final y nueva partida
  // ==========================================
  const { phase: sessionPhase, tables, final } = session;
  const multiTable = tables.length > 1;
  const isAdmin = sessionPhase !== 'LOBBY' && session.adminId === myPlayerId;
  const myTable = tables.find((t) => t.members.some((m) => m.id === myPlayerId));
  const isLate = sessionPhase !== 'LOBBY' && !isAdmin && !myTable;

  const currentStatus = (tableId: string, stamp: number): TableStatus | undefined => {
    const status = statuses[tableId];
    return status && status.stamp === stamp ? status : undefined;
  };
  const tableStatuses = tables.map((t) => currentStatus(t.id, session.startedAt));
  const allTablesDone =
    sessionPhase === 'TABLES' && multiTable && tableStatuses.every((s) => Boolean(s?.finished));
  const tableWinners: TableMember[] = tables.flatMap((t, i) => {
    const winnerId = tableStatuses[i]?.winnerId;
    const member = winnerId ? t.members.find((m) => m.id === winnerId) : undefined;
    return member ? [member] : [];
  });
  const finalStatus = final ? currentStatus(final.id, session.finalStartedAt) : undefined;
  const finalDone = sessionPhase === 'FINAL' && Boolean(finalStatus?.finished);

  // Indicaciones del administrador a cada sala (las retransmiten sus iframes).
  const sendNext = useCallback((roomCodes: string[], next: NextStep) => {
    window.__lifeboatNext = window.__lifeboatNext ?? {};
    for (const code of roomCodes) {
      window.__lifeboatNext[code] = next;
      for (const frame of Array.from(document.querySelectorAll('iframe[data-room]'))) {
        if ((frame as HTMLIFrameElement).dataset.room === code) {
          (frame as HTMLIFrameElement).contentWindow?.postMessage(
            { lb: 'next', roomCode: code, next },
            window.location.origin
          );
        }
      }
    }
  }, []);

  const handleStartSession = useCallback(() => {
    if (!isUserHost) return;
    const ready = connectedLobbyPlayers.filter(
      (p) => p.joined && p.acceptedRules && p.id !== myPlayerId
    );
    if (ready.length < 2) return;
    const members: TableMember[] = ready.map((p) => ({
      id: p.id,
      name: p.name,
      gender: p.gender,
      avatarVariant: p.avatarVariant,
    }));
    const startedAt = Date.now();
    const newTables = splitIntoTables(members).map((t, i) => ({
      ...t,
      roomCode: makeRoomCode(roomCode, startedAt, String(i + 1)),
    }));
    window.__lifeboatNext = {};
    setAdminView(undefined);
    setStatuses({});
    setSession(
      {
        ...EMPTY_SESSION,
        phase: 'TABLES',
        adminId: myPlayerId,
        tables: newTables,
        startedAt,
      },
      true
    );
  }, [isUserHost, connectedLobbyPlayers, myPlayerId, roomCode, setSession]);

  const startFinal = useCallback(() => {
    if (session.phase !== 'TABLES' || !multiTable || !allTablesDone) return;
    const tableCodes = session.tables.map((t) => t.roomCode);
    if (tableWinners.length >= 2) {
      const finalStartedAt = Date.now();
      const finalTable: SessionTable = {
        id: 'final',
        label: 'Final',
        members: tableWinners,
        roomCode: makeRoomCode(roomCode, finalStartedAt, 'F'),
      };
      setSession({ ...session, phase: 'FINAL', final: finalTable, finalStartedAt }, true);
      // El iframe de la final se monta primero; las salas reciben la indicación un poco después.
      window.setTimeout(
        () =>
          sendNext(tableCodes, {
            kind: 'final',
            roomCode: finalTable.roomCode,
            table: finalTable,
            stamp: finalStartedAt,
          }),
        1500
      );
    } else {
      // Uno o ningún sobreviviente: no hace falta final.
      const champion = tableWinners[0];
      setSession(
        {
          ...session,
          phase: 'DONE',
          championId: champion?.id ?? '',
          championName: champion?.name ?? '',
        },
        true
      );
      sendNext(tableCodes, { kind: 'done', championName: champion?.name ?? '' });
    }
  }, [session, multiTable, allTablesDone, tableWinners, roomCode, setSession, sendNext]);

  const startFinalRef = useRef(startFinal);
  startFinalRef.current = startFinal;

  // Si el administrador no la inicia antes, la final arranca sola al poco de terminar la última sala.
  useEffect(() => {
    if (!isUserHost || !allTablesDone) return;
    const timeout = window.setTimeout(() => startFinalRef.current(), FINAL_AUTO_START_MS);
    return () => window.clearTimeout(timeout);
  }, [isUserHost, allTablesDone]);

  // Al terminar la final queda el campeón del torneo.
  const sessionRef = useRef(session);
  sessionRef.current = session;
  useEffect(() => {
    if (!isUserHost || !finalDone || !finalStatus) return;
    setSession(
      {
        ...sessionRef.current,
        phase: 'DONE',
        championId: finalStatus.winnerId,
        championName: finalStatus.winnerName,
      },
      true
    );
  }, [isUserHost, finalDone, finalStatus, setSession]);

  const restartingRef = useRef(false);

  // Copia de la sesión en esta pestaña del administrador. Si su conexión se corta, la sala de
  // espera puede quedar sin nadie y Playroom borra su estado; al volver, el panel la restaura.
  useEffect(() => {
    if (isAdmin && !restartingRef.current) saveAdminBackup({ session, settings });
  }, [isAdmin, session, settings]);
  useEffect(() => {
    if (!isUserHost || restartingRef.current || sessionPhase !== 'LOBBY' || !myPlayerId) return;
    const backup = readAdminBackup();
    if (!backup || backup.session.adminId !== myPlayerId || backup.session.phase === 'LOBBY') return;
    setSettings(backup.settings, true);
    setSession(backup.session, true);
  }, [isUserHost, sessionPhase, myPlayerId, setSession, setSettings]);
  const handleNewSession = useCallback(() => {
    if (!isAdmin || restartingRef.current) return;
    restartingRef.current = true;
    const codes = [...session.tables.map((t) => t.roomCode)];
    if (session.final) codes.push(session.final.roomCode);
    // Todos vuelven a la sala de espera; los iframes se quitan cuando ya pasaron el aviso.
    sendNext(codes, { kind: 'lobby', roomCode });
    window.setTimeout(() => {
      clearAdminBackup();
      setAdminView(undefined);
      setStatuses({});
      setSession({ ...EMPTY_SESSION }, true);
      restartingRef.current = false;
    }, 2500);
  }, [isAdmin, session, roomCode, setSession, sendNext]);

  // ==========================================
  // JUGADORES: pasar a la sala de Playroom de su mesa (o a la final)
  // ==========================================
  const destination: SessionTable | undefined =
    sessionPhase === 'LOBBY' || isAdmin
      ? undefined
      : final && (sessionPhase === 'FINAL' || sessionPhase === 'DONE')
      ? final
      : myTable;
  useEffect(() => {
    if (!destination) return;
    const isFinal = destination.id === 'final';
    // Llegadas escalonadas para no entrar todos a la vez a la sala nueva.
    const timeout = window.setTimeout(() => {
      saveAssignment({
        roomCode: destination.roomCode,
        lobbyCode: roomCode,
        table: destination,
        stamp: isFinal ? session.finalStartedAt : session.startedAt,
        isFinal,
        multiTable,
        settings,
      });
      goToRoom(destination.roomCode);
    }, 2000 + Math.random() * 1500);
    return () => window.clearTimeout(timeout);
  }, [destination, roomCode, session.startedAt, session.finalStartedAt, multiTable, settings]);

  // ==========================================
  // ADMINISTRADOR: un iframe por sala, conectado a la sala de Playroom de esa mesa
  // ==========================================
  const watched = useMemo(() => {
    if (sessionPhase === 'LOBBY' || !isAdmin) return [] as WatchSpec[];
    const list: WatchSpec[] = tables.map((t) => ({
      table: t,
      stamp: session.startedAt,
      isFinal: false,
      multiTable,
      settings,
    }));
    if (final) {
      list.push({ table: final, stamp: session.finalStartedAt, isFinal: true, multiTable, settings });
    }
    return list;
  }, [sessionPhase, isAdmin, tables, final, session.startedAt, session.finalStartedAt, multiTable, settings]);
  window.__lifeboatWatch = Object.fromEntries(watched.map((w) => [w.table.roomCode, w]));

  // Iframes que ya pueden conectarse (pasado el margen para que los jugadores lleguen primero).
  const [clock, setClock] = useState(() => Date.now());
  const pendingWatch = watched.filter((w) => w.stamp + WATCH_JOIN_DELAY_MS > clock);
  useEffect(() => {
    if (pendingWatch.length === 0) return;
    const wait = Math.min(...pendingWatch.map((w) => w.stamp + WATCH_JOIN_DELAY_MS)) - Date.now();
    const timeout = window.setTimeout(() => setClock(Date.now()), Math.max(200, wait));
    return () => window.clearTimeout(timeout);
  }, [pendingWatch.length, clock]); // eslint-disable-line react-hooks/exhaustive-deps
  const mountedWatch = watched.filter((w) => w.stamp + WATCH_JOIN_DELAY_MS <= clock);

  const viewingRoom =
    adminView === undefined ? (!multiTable ? tables[0]?.roomCode ?? null : null) : adminView;
  const viewingSpec = watched.find((w) => w.table.roomCode === viewingRoom);
  useEffect(() => {
    window.__lifeboatVisibleRoom = viewingSpec ? viewingRoom : null;
    for (const frame of Array.from(document.querySelectorAll('iframe[data-room]'))) {
      (frame as HTMLIFrameElement).contentWindow?.postMessage(
        { lb: 'visible', roomCode: viewingSpec ? viewingRoom : null },
        window.location.origin
      );
    }
  }, [viewingRoom, viewingSpec, watched.length]);

  const handleNewSessionRef = useRef(handleNewSession);
  handleNewSessionRef.current = handleNewSession;
  useEffect(() => {
    if (!isAdmin) return;
    const onMessage = (event: MessageEvent<WatchMessage>) => {
      if (event.origin !== window.location.origin) return;
      const msg = event.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.lb === 'status') {
        const spec = window.__lifeboatWatch?.[msg.roomCode];
        if (!spec) return;
        const status = msg.status as TableStatus;
        setStatuses((prev) => {
          const old = prev[spec.table.id];
          if (old && JSON.stringify(old) === JSON.stringify(status)) return prev;
          return { ...prev, [spec.table.id]: status };
        });
      }
      if (msg.lb === 'restart') handleNewSessionRef.current();
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [isAdmin]);

  // Pasos de ingreso: 1. perfil, 2. reglas, 3. sala de espera.
  const showStep1Profile = !localProfile.joined || editingProfile;
  const showStep2Instructions = !showStep1Profile && !localProfile.acceptedRules;

  let shellContent: React.ReactNode;
  if (roomKind === 'table' || isLate) {
    shellContent = <LateJoinNotice />;
  } else if (destination) {
    shellContent = (
      <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#41C0A6]" aria-hidden="true" />
        <p className="text-sm font-medium text-[#063B6D]">
          {destination.id === 'final'
            ? 'Llevándote a la final…'
            : multiTable
            ? `Te tocó la ${destination.label}. Llevándote a tu sala…`
            : 'Llevándote a la partida…'}
        </p>
      </div>
    );
  } else if (sessionPhase === 'LOBBY') {
    shellContent = showStep1Profile ? (
      <ProfileSetupModal
        initialProfile={localProfile}
        roomCode={roomCode}
        isUserHost={isUserHost}
        onSaveProfile={handleSaveProfile}
      />
    ) : showStep2Instructions ? (
      <InstructionsGateView
        profile={localProfile}
        isUserHost={isUserHost}
        onAccept={handleAcceptInstructions}
        onBackToProfile={() => setEditingProfile(true)}
      />
    ) : (
      <LobbyView
        players={connectedLobbyPlayers}
        myPlayerId={myPlayerId}
        hostPlayerId={hostPlayerId}
        isUserHost={isUserHost}
        roomCode={roomCode}
        settings={settings}
        planNote={describeTablePlan(readyCount)}
        onUpdateSettings={(next) => {
          if (isUserHost) setSettings(next, true);
        }}
        onStartGame={handleStartSession}
        onEditMyProfile={() => setEditingProfile(true)}
      />
    );
  } else {
    shellContent = (
      <AdminDashboard
        sessionPhase={sessionPhase}
        tables={tables}
        tableStatuses={tableStatuses}
        final={final}
        finalStatus={finalStatus}
        championName={session.championName}
        allTablesDone={allTablesDone}
        winnersCount={tableWinners.length}
        onViewTable={(id) => {
          const target = id === 'final' ? final : tables.find((t) => t.id === id);
          setAdminView(target?.roomCode ?? null);
        }}
        onStartFinal={startFinal}
        onNewSession={handleNewSession}
      />
    );
  }

  return (
    <>
      <div className="flex min-h-screen flex-col bg-[#F7F9FA] text-[#14283C]">
        <Header
          roomCode={roomCode}
          phase="LOBBY"
          roundNumber={0}
          boatSecondsLeft={null}
          muted={muted}
          onToggleMute={handleToggleMute}
          onOpenRules={handleOpenRules}
        />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          {shellContent}
        </main>
      </div>

      {viewingSpec && (
        <div className="fixed inset-x-0 top-0 z-50 border-b border-[#E6E6E6] bg-white px-4 py-2">
          <div className="mx-auto max-w-6xl">
            <AdminViewingBar
              label={viewingSpec.table.label}
              onBack={() => setAdminView(null)}
            />
          </div>
        </div>
      )}
      {mountedWatch.map((w) => {
        const isVisible = viewingSpec?.table.roomCode === w.table.roomCode;
        return (
          <iframe
            key={`${w.table.roomCode}`}
            data-room={w.table.roomCode}
            src={watchUrl(w.table.roomCode)}
            title={`Vista de ${w.table.label}`}
            aria-hidden={!isVisible}
            tabIndex={isVisible ? 0 : -1}
            className={
              isVisible
                ? 'fixed inset-x-0 bottom-0 top-[92px] z-40 h-[calc(100vh-92px)] w-full border-0 bg-[#F7F9FA]'
                : 'pointer-events-none invisible fixed inset-0 -z-10 h-full w-full border-0'
            }
          />
        );
      })}
      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </>
  );
};

/** Elige la vista según la sala de Playroom de esta página. */
const RoomRouter: React.FC = () => {
  const roomCode = currentRoomCode() || String(getRoomCode() ?? '').toUpperCase();
  if (isWatchFrame()) {
    const spec = window.parent !== window ? window.parent.__lifeboatWatch?.[roomCode] : undefined;
    return spec ? <WatchRoom spec={spec} roomCode={roomCode} /> : null;
  }
  const assignment = readAssignment();
  if (assignment && assignment.roomCode === roomCode) {
    return <SalaRoom assignment={assignment} />;
  }
  return <SessionRoom />;
};

export default function App() {
  const [ready, setReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    ensurePlayroomInitialized()
      .then(() => {
        if (active) setReady(true);
      })
      .catch((err: unknown) => {
        if (active) {
          const message =
            err instanceof Error ? err.message : 'No se pudo conectar a la sala multijugador.';
          setInitError(message);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  if (initError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F9FA] p-6">
        <div className="w-full max-w-md rounded-2xl border border-[#E6E6E6] bg-white p-8 text-center">
          <img
            src="./brand/3is-wordmark-color.png"
            alt="3iS"
            className="mx-auto h-12 w-auto object-contain"
          />
          <div className="mx-auto mt-6 flex h-12 w-12 items-center justify-center rounded-xl bg-[#FD956F]/25 text-[#063B6D]">
            <Anchor className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-semibold text-[#063B6D]">Error de conexión</h1>
          <p className="mt-2 text-sm text-[#14283C]">{initError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 inline-flex items-center gap-2 rounded-2xl border-2 border-teal-action bg-teal-action px-5 py-2.5 text-sm font-bold text-navy-blue transition-colors duration-150 ease-out hover:border-aqua-green hover:bg-aqua-green"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Reintentar</span>
          </button>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F9FA] p-6 text-center">
        <img
          src="./brand/3is-wordmark-color.png"
          alt="3iS — information · innovation · impact"
          className="h-14 w-auto object-contain"
        />
        <div className="mt-6 flex items-center gap-3 text-sm font-medium text-[#063B6D]">
          <Loader2 className="h-5 w-5 animate-spin text-[#41C0A6]" />
          <span>Conectando a El Bote Salvavidas…</span>
        </div>
      </div>
    );
  }

  return (
    <>
      <RoomRouter />
      <ConnectionRecovery />
    </>
  );
}
