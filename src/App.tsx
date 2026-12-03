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
import { TieBreakerView } from './components/TieBreakerView';
import { RoundResultView } from './components/RoundResultView';
import { GuessWinnerRoleView } from './components/GuessWinnerRoleView';
import { GameOverView } from './components/GameOverView';
import { ProfileSetupModal } from './components/ProfileSetupModal';
import { InstructionsGateView } from './components/InstructionsGateView';
import { MyRoleCard } from './components/RoleCard';
import { Confetti } from './components/Confetti';
import { ConnectionRecovery } from './components/ConnectionRecovery';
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
/** Game ID del proyecto en el portal de Playroom (dev.joinplayroom.com). Se lee de `.env`, que no se sube al repositorio. */
const PLAYROOM_GAME_ID: string | undefined = import.meta.env.VITE_PLAYROOM_GAME_ID || undefined;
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
      ...(PLAYROOM_GAME_ID ? { gameId: PLAYROOM_GAME_ID } : {}),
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

const GameRoom: React.FC = () => {
  const players = usePlayersList(true);
  const hookIsHost = useIsHost();
  const isUserHost = hookIsHost || isHost();
  const me = myPlayer();
  const myPlayerId = me?.id ?? '';
  const roomCode = getRoomCode();

  // Synchronized Multiplayer State Machine
  const [phase, setPhase] = useMultiplayerState<GamePhase>('phase', 'LOBBY');
  const [settings, setSettings] = useMultiplayerState<GameSettings>('settings', DEFAULT_SETTINGS);
  // El roster viaja solo con el id del personaje; aquí se reconstruye con el personaje completo.
  const [syncedRoster, setSyncedRoster] = useMultiplayerState<
    Record<string, SyncedRosterEntry & { character?: RosterEntry['character'] }>
  >('roster', {});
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
  const [rosterOrder, setRosterOrder] = useMultiplayerState<string[]>('rosterOrder', []);
  const [roundNumber, setRoundNumber] = useMultiplayerState<number>('roundNumber', 0);
  const [turnOrder, setTurnOrder] = useMultiplayerState<string[]>('turnOrder', []);
  const [currentTurnIndex, setCurrentTurnIndex] = useMultiplayerState<number>('currentTurnIndex', 0);
  const [currentArgumentText, setCurrentArgumentText] = useMultiplayerState<string>(
    'currentArgumentText',
    ''
  );
  const [roundEvaluations, setRoundEvaluations] = useMultiplayerState<
    Record<string, TurnEvaluation>
  >('roundEvaluations', {});
  const [argumentHistory, setArgumentHistory] = useMultiplayerState<Record<string, string[]>>(
    'argumentHistory',
    {}
  );
  // Temporizadores: el anfitrión publica una vez la hora de fin y cada cliente cuenta en local.
  const [phaseTimer, setPhaseTimer] = useNullableMultiplayerState<SyncedTimer>('phaseTimer');
  const [boatTimer, setBoatTimer] = useNullableMultiplayerState<SyncedTimer>('boatTimer');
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
    'tieSubPhase',
    'TIE_SPEECH'
  );
  const [tiedIds, setTiedIds] = useMultiplayerState<string[]>('tiedIds', []);
  const [roundResult, setRoundResult] = useNullableMultiplayerState<RoundResultData>('roundResult');
  const [eliminationHistory, setEliminationHistory] = useMultiplayerState<EliminationRecord[]>(
    'eliminationHistory',
    []
  );
  const [guessOptions, setGuessOptions] = useMultiplayerState<GuessOption[]>('guessOptions', []);
  const [guessGameKey, setGuessGameKey] = useMultiplayerState<string>('guessGameKey', '');
  const [prizeWinnerId, setPrizeWinnerId] = useMultiplayerState<string>('prizeWinnerId', '');
  const [outcome, setOutcome] = useNullableMultiplayerState<NonNullable<GameOutcome>>('outcome');
  const [hostPlayerId, setHostPlayerId] = useMultiplayerState<string>('hostPlayerId', '');

  const phaseSecondsLeft = useSyncedCountdown(phaseTimer) ?? 0;
  // El bote se detiene al decidirse el sobreviviente (fase de adivinar) y al terminar la partida.
  const boatSecondsLeft =
    useSyncedCountdown(boatTimer, phase === 'GUESS_WINNER_ROLE' || phase === 'GAME_OVER') ?? -1;

  // Local UI state
  const [rulesOpen, setRulesOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [localProfile, setLocalProfile] = useState<PlayerCustomProfile>(() =>
    loadStoredProfile(myPlayerId)
  );
  const [editingProfile, setEditingProfile] = useState(false);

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

  // Unlock browser Web Audio API on first user gesture
  useEffect(() => {
    const handleUnlock = () => soundEngine.unlock();
    window.addEventListener('pointerdown', handleUnlock, { once: true });
    window.addEventListener('keydown', handleUnlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', handleUnlock);
      window.removeEventListener('keydown', handleUnlock);
    };
  }, []);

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
    return `R${roundNumber}-T${currentTurnIndex}-${activeParticipantId}`;
  }, [roundNumber, currentTurnIndex, activeParticipantId]);

  const currentTieVoteKey = useMemo(() => {
    if (phase === 'TIE_BREAKER' && tieSubPhase === 'TIE_VOTE') {
      return `TIE-${roundNumber}-${tiedIds.join(',')}`;
    }
    return '';
  }, [phase, roundNumber, tieSubPhase, tiedIds]);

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
      const key = `GUESS-${winner.playerId}-${Date.now()}`;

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
    if (!isUserHost) return;
    const readyList = connectedLobbyPlayers.filter((p) => p.joined && p.acceptedRules);
    if (readyList.length < 2) return;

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
  }, [
    isUserHost,
    connectedLobbyPlayers,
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
          [activeParticipantId]: [...existing, finalText],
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
      setPhaseSecondsLeft(0, true);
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

  const handlePlayAgain = useCallback(() => {
    if (!isUserHost) return;
    players.forEach((p) => {
      p.setState('argumentSubmission', null, true);
      p.setState('validationVote', null, true);
      p.setState('tieVote', null, true);
      p.setState('roleGuess', null, true);
    });
    setPhase('LOBBY', true);
    setRoster({}, true);
    setRosterOrder([], true);
    setRoundNumber(0, true);
    setTurnOrder([], true);
    setCurrentTurnIndex(0, true);
    setCurrentArgumentText('', true);
    setRoundEvaluations({}, true);
    setArgumentHistory({}, true);
    setPhaseSecondsLeft(0, true);
    setBoatSecondsLeft(-1, true);
    setTiedIds([], true);
    setTieSubPhase('TIE_SPEECH', true);
    setRoundResult(null, true);
    setEliminationHistory([], true);
    setGuessOptions([], true);
    setGuessGameKey('', true);
    setPrizeWinnerId('', true);
    setOutcome(null, true);
  }, [
    isUserHost,
    players,
    setPhase,
    setRoster,
    setRosterOrder,
    setRoundNumber,
    setTurnOrder,
    setCurrentTurnIndex,
    setCurrentArgumentText,
    setRoundEvaluations,
    setArgumentHistory,
    setPhaseSecondsLeft,
    setBoatSecondsLeft,
    setTiedIds,
    setTieSubPhase,
    setRoundResult,
    setEliminationHistory,
    setGuessOptions,
    setGuessGameKey,
    setPrizeWinnerId,
    setOutcome,
  ]);

  // ==========================================
  // LOCAL PLAYER ACTIONS
  // ==========================================
  const handleDraftChange = useCallback(
    (text: string) => {
      if (!me || !currentTurnKey) return;
      const payload: ArgumentSubmission = { turnKey: currentTurnKey, text, submitted: false };
      me.setState('argumentSubmission', payload, false);
    },
    [me, currentTurnKey]
  );

  const handleSubmitArgument = useCallback(
    (text: string) => {
      if (!me || !currentTurnKey) return;
      soundEngine.playVoteConfirm();
      const payload: ArgumentSubmission = { turnKey: currentTurnKey, text, submitted: true };
      me.setState('argumentSubmission', payload, true);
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
    if (!isUserHost) return;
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
          (state.tieSubPhase === 'TIE_SPEECH' || state.tieSubPhase === 'SUDDEN_WAVE'));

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
      } else if (state.phase === 'TIE_BREAKER' && state.tieSubPhase === 'SUDDEN_WAVE') {
        state.resolveSuddenWave();
      } else if (state.phase === 'ROUND_RESULT') {
        state.advanceFromRoundResult();
      } else if (state.phase === 'GUESS_WINNER_ROLE') {
        state.finishGuessPhase('');
      }
    }, 250);

    return () => window.clearInterval(timer);
  }, [isUserHost, phase]);

  // ==========================================
  // HOST REACTIVE TRANSITIONS (EARLY SUBMIT, VOTES, FIRST CORRECT GUESS, DISCONNECTS)
  // ==========================================

  // 1. Early argument submission
  useEffect(() => {
    if (!isUserHost) return;
    if (phase === 'WRITE_ARGUMENT' && activeWriterSubmission?.submitted) {
      const timeout = window.setTimeout(
        () => hostTickRef.current.transitionToValidateArgument(),
        250
      );
      return () => window.clearTimeout(timeout);
    }
  }, [isUserHost, phase, activeWriterSubmission?.submitted, currentTurnKey]);

  // 2. All evaluators voted (or all tie-voters voted)
  useEffect(() => {
    if (!isUserHost) return;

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
    isUserHost,
    phase,
    tieSubPhase,
    validationSnapshot.eligibleEvaluators.length,
    validationSnapshot.votesMap.size,
    tieVotingSnapshot.eligibleVoters.length,
    tieVotingSnapshot.validVotes.size,
  ]);

  // 3. First correct guess of the winner's secret role wins the special prize immediately!
  useEffect(() => {
    if (!isUserHost) return;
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
  }, [isUserHost, phase, soleSurvivor, guessGameKey, players]);

  // 4. Disconnect resilience
  useEffect(() => {
    if (!isUserHost) return;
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
    isUserHost,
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
  }, [phase, tieSubPhase, currentTurnIndex, phaseSecondsLeft, outcome]);

  const handleToggleMute = () => {
    const nextMuted = soundEngine.toggleMute();
    setMuted(nextMuted);
  };

  // Strict 3-Step Onboarding Flow:
  // 1. Ingresar (ProfileSetupModal)
  // 2. Leer y aceptar instrucciones (InstructionsGateView)
  // 3. Sala lista / Juego (LobbyView -> active game phases)
  const showStep1Profile = !localProfile.joined || (editingProfile && phase === 'LOBBY');
  const showStep2Instructions =
    !showStep1Profile && !localProfile.acceptedRules && phase === 'LOBBY';

  const prizeWinnerEntry = prizeWinnerId ? roster[prizeWinnerId] : undefined;
  const { burstKey, clearBurst } = useWinnerCelebration(
    phase,
    outcome,
    soleSurvivor?.playerId,
    prizeWinnerId
  );
  const winnerArguments = soleSurvivor ? argumentHistory[soleSurvivor.playerId] ?? [] : [];

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F9FA] text-[#14283C]">
      {burstKey > 0 && !prefersReducedMotion && (
        <Confetti key={burstKey} onDone={clearBurst} />
      )}
      <Header
        roomCode={roomCode}
        phase={phase}
        roundNumber={roundNumber}
        boatSecondsLeft={boatSecondsLeft >= 0 ? boatSecondsLeft : null}
        muted={muted}
        onToggleMute={handleToggleMute}
        onOpenRules={() => setRulesOpen(true)}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {showStep1Profile ? (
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
          <>
            {myEntry && phase !== 'LOBBY' && phase !== 'ROLE_REVEAL' && (
              <MyRoleCard character={myEntry.character} overboard={myEntry.status === 'overboard'} />
            )}
            {phase === 'LOBBY' && (
              <LobbyView
                players={connectedLobbyPlayers}
                myPlayerId={myPlayerId}
                hostPlayerId={hostPlayerId}
                isUserHost={isUserHost}
                roomCode={roomCode}
                settings={settings}
                onUpdateSettings={(next) => {
                  if (isUserHost) setSettings(next, true);
                }}
                onStartGame={handleStartGame}
                onEditMyProfile={() => setEditingProfile(true)}
              />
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
                isUserHost={isUserHost}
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
                isUserHost={isUserHost}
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
                isUserHost={isUserHost}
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
                isUserHost={isUserHost}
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
                isUserHost={isUserHost}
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
                isUserHost={isUserHost}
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
                isUserHost={isUserHost}
                onPlayAgain={handlePlayAgain}
              />
            )}
          </>
        )}
      </main>

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </div>
  );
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
      <GameRoom />
      <ConnectionRecovery />
    </>
  );
}
