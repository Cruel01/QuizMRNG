import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { DoorOpen, ShieldCheck, X } from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { ClassGalleryScreen } from './components/ClassGalleryScreen';
import { IslandMinigameModal, type IslandMinigameReward } from './components/IslandMinigameModal';
import { LeaderboardScreen } from './components/LeaderboardScreen';
import { LiveLeaderboardModal } from './components/LiveLeaderboardModal';
import { LobbyScreen } from './components/LobbyScreen';
import { LoginScreen } from './components/LoginScreen';
import { MyClassesScreen } from './components/MyClassesScreen';
import { ProfileScreen } from './components/ProfileScreen';
import { QuestionBankScreen } from './components/QuestionBankScreen';
import { QuizScreen, type QuestionFeedbackState } from './components/QuizScreen';
import { TopNavBar } from './components/TopNavBar';
import { WaitingRoomScreen } from './components/WaitingRoomScreen';
import { DEFAULT_AVATAR_ID } from './quiz/avatars';
import {
  applyThemeMode,
  getInitialThemeMode,
  type ThemeMode,
} from './quiz/theme';
import {
  applyBossDamageToState,
  applySurvivalOutcome,
  applyWagerOutcome,
  buildCompletedClassSummary,
  buildUserQuizHistoryEntry,
  calculateEarnedPoints,
  canUserDirectManageRoom,
  computeBossDamage,
  computeShuffledOrder,
  computeWagerOptions,
  createInitialBossState,
  createStartedSessionState,
  evaluateAnswer,
  evaluateEarnedBadges,
  generateSmartHint,
  getAnswerSpeedBadge,
  getCorrectAnswerDisplay,
  getDebuffMilestones,
  getEffectiveParticipationMode,
  getEffectiveQuestionTime,
  getEnabledPowerups,
  getFeverMultiplier,
  getOrCreateDeviceId,
  getPlayerRankInfo,
  getPowerupDisplaySpec,
  getSessionLockFlags,
  getSessionRemainingSeconds,
  getShuffledMatchRightIndices,
  getShuffledOrderQuestionIndices,
  getStreakRewardTarget,
  getVoyageProgressState,
  grantPowerupToSlots,
  isBlitzQuestion,
  isCloudParticipantUser,
  isGamificationActive,
  isGlobalQuizTimerActive,
  isLiveSessionMode,
  isMilestoneDropActive,
  isPowerupEnabled,
  isSessionTimeExpired,
  isStreakRewardActive,
  isVerifiedAccountUser,
  isWagerQuestion,
  mergeCompletedClassSummaries,
  mergeUserLifetimeStats,
  normalizeGameplayMode,
  parseClassGateInput,
  pickSabotageTarget,
  prepareQuizDeck,
  rollAllowedPowerup,
  safeGetStorage,
  safeRemoveStorage,
  safeSetStorage,
  sanitizeRoomCode,
} from './quiz/engine';
import {
  applyBossDamageTransactionCloud,
  applyQuestionPackToRoomCloud,
  checkRoomAvailabilityCloud,
  clearActiveSessionPlayersCloud,
  createOwnedRoomCloud,
  deleteOwnedRoomCloud,
  deleteQuestionPackCloud,
  deleteSingleParticipantFromCloud,
  deleteUserQuizHistoryCloud,
  fetchCloudLeaderboardOnce,
  fetchRoomMetaOnce,
  fetchSharedPackByCodeCloud,
  initBossRaidStateToCloud,
  initFirebaseSync,
  joinWaitingRoomCloud,
  leaveWaitingRoomCloud,
  mapAuthErrorMessage,
  resetCloudLeaderboard,
  saveCompletedClassToCloud,
  saveQuestionPackCloud,
  saveQuestionsToCloud,
  saveQuizSettingsToCloud,
  saveScoreToCloud,
  saveSessionStateToCloud,
  saveUserProgressionToCloud,
  saveUserQuizHistoryCloud,
  sendLiveReactionToCloud,
  sendSabotageToCloud,
  signInAnonymouslyCloud,
  signInWithGooglePopup,
  signOutFirebase,
  subscribeAuthState,
  subscribeCompletedClassesCloud,
  subscribeOwnedRoomsCloud,
  subscribeQuestionPacksCloud,
  subscribeUserQuizHistoryCloud,
  toggleShareQuestionPackCloud,
  unregisterActivePlayerCloud,
  updateOwnedRoomCloud,
  upsertActivePlayerCloud,
  upsertUserProfileToCloud,
  type CreateOwnedRoomParams,
} from './quiz/firebaseSync';
import {
  ALL_POWERUP_IDS,
  BADGE_CATALOG,
  DEFAULT_QUESTIONS,
  DEFAULT_QUIZ_SETTINGS,
} from './quiz/questions';
import {
  getSoundMuted,
  playBossDefeatedFx,
  playBossHitFx,
  playCorrectFx,
  playCountdownGoFx,
  playCountdownTickFx,
  playFeverIgniteFx,
  playFinishFx,
  playFreezeFx,
  playIslandDockFx,
  playPopClickFx,
  playPowerupFx,
  playStreakComboFx,
  playSurvivalHeartFx,
  playTornadoFx,
  playUrgentTickFx,
  playWagerLockFx,
  playWrongFx,
  setSoundMuted,
} from './quiz/soundFx';
import type {
  ActivePlayer,
  AuthUserProfile,
  BossRaidState,
  CloudStatus,
  CompletedClassSummary,
  GameplayMode,
  InProgressState,
  LiveReactionEvent,
  LiveReactionKind,
  OwnedRoom,
  PlayerRecord,
  PowerupId,
  Question,
  QuestionHistoryItem,
  QuestionPack,
  QuizSettings,
  SabotageEvent,
  ScreenName,
  SessionMode,
  SessionState,
  UserBadgeRecord,
  UserLifetimeStats,
  UserQuizHistoryEntry,
  VoyageCheckpoint,
  WaitingPlayer,
} from './quiz/types';

const CUSTOM_QUESTIONS_STORAGE_KEY_PREFIX = 'quiz_custom_questions_v2_';
const SETTINGS_STORAGE_KEY_PREFIX = 'quiz_settings_v1_';
const IN_PROGRESS_KEY_PREFIX = 'quiz_in_progress_v1_';
const ROOM_CODE_STORAGE_KEY = 'quiz_active_room_code_v1';
const CLASS_GALLERY_STORAGE_KEY = 'quiz_completed_classes_gallery_v1';
const PLAYER_AVATAR_STORAGE_KEY = 'quiz_player_avatar_v1';
const LOCAL_PROGRESSION_STORAGE_KEY = 'quiz_local_progression_v1';

interface LocalProgressionState {
  badges: UserBadgeRecord[];
  lifetimeStats: UserLifetimeStats;
}

const DEFAULT_LIFETIME_STATS: UserLifetimeStats = {
  totalRuns: 0,
  totalWins: 0,
  bossesDefeated: 0,
  survivalWins: 0,
  bestStreak: 0,
  totalDamageDealt: 0,
};

function readInitialRoomCode(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const paramRoom = params.get('room');
    if (paramRoom !== null) {
      return sanitizeRoomCode(paramRoom);
    }
  } catch {
    // ignore
  }
  return '';
}

function readInitialCompactParam(): boolean {
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('compact') === '1';
  } catch {
    return false;
  }
}

function hasExplicitRoomOrAutostartParam(): boolean {
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('room') !== null || params.get('autostart') === '1';
  } catch {
    return false;
  }
}

function hasAutostartParam(): boolean {
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1';
  } catch {
    return false;
  }
}

export default function App() {
  const deviceId = useMemo(() => getOrCreateDeviceId(), []);
  const [roomCode, setRoomCode] = useState<string>(() => readInitialRoomCode());
  const [roomGateUnlocked, setRoomGateUnlocked] = useState<boolean>(() =>
    hasExplicitRoomOrAutostartParam()
  );
  const [roomGateInput, setRoomGateInput] = useState<string>('');
  const [roomGateError, setRoomGateError] = useState<string>('');

  const storageScope = roomCode || 'default';

  const [questions, setQuestions] = useState<Question[]>(() => {
    const raw =
      safeGetStorage(CUSTOM_QUESTIONS_STORAGE_KEY_PREFIX + storageScope) ||
      (!roomCode ? safeGetStorage('quiz_custom_questions_v2') : null);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {
        // fallback
      }
    }
    return DEFAULT_QUESTIONS;
  });

  const [settings, setSettings] = useState<QuizSettings>(() => {
    const compactParam = readInitialCompactParam();
    const raw = safeGetStorage(SETTINGS_STORAGE_KEY_PREFIX + storageScope);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as Partial<QuizSettings>;
        return {
          ...DEFAULT_QUIZ_SETTINGS,
          ...parsed,
          compactMode: compactParam || Boolean(parsed.compactMode),
        };
      } catch {
        // ignore
      }
    }
    return { ...DEFAULT_QUIZ_SETTINGS, compactMode: compactParam };
  });

  // Cloud & Session state
  const [cloudStatus, setCloudStatus] = useState<CloudStatus>('connecting');
  const [cloudLabel, setCloudLabel] = useState('Menghubungkan Cloud...');
  const [sessionState, setSessionState] = useState<SessionState>({
    mode: 'unconfigured',
    runId: 'default',
    updatedAt: 0,
  });
  const sessionMode = sessionState.mode;
  const liveRunId = sessionState.runId;
  const [sessionRemainingSeconds, setSessionRemainingSeconds] = useState<
    number | null
  >(null);
  const [waitingPlayers, setWaitingPlayers] = useState<WaitingPlayer[]>([]);
  const [activePlayers, setActivePlayers] = useState<ActivePlayer[]>([]);
  const [leaderboard, setLeaderboard] = useState<PlayerRecord[]>([]);
  const [localCompletedClasses, setLocalCompletedClasses] = useState<
    CompletedClassSummary[]
  >(() => {
    const raw = safeGetStorage(CLASS_GALLERY_STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed as CompletedClassSummary[];
      } catch {
        // ignore
      }
    }
    return [];
  });
  const [cloudCompletedClasses, setCloudCompletedClasses] = useState<
    CompletedClassSummary[]
  >([]);
  const completedClasses = useMemo(
    () =>
      mergeCompletedClassSummaries(
        cloudCompletedClasses,
        localCompletedClasses
      ),
    [cloudCompletedClasses, localCompletedClasses]
  );

  // Device lock & saved record (scoped per room)
  const completedRecordKey = `quiz_completed_record_${storageScope}_${deviceId}`;
  const [savedRecord, setSavedRecord] = useState<PlayerRecord | null>(() => {
    const raw =
      safeGetStorage(completedRecordKey) ||
      (!roomCode ? safeGetStorage('quiz_completed_record_' + deviceId) : null);
    if (raw) {
      try {
        return JSON.parse(raw) as PlayerRecord;
      } catch {
        return null;
      }
    }
    return null;
  });
  const hasPlayedThisDevice = Boolean(savedRecord);

  // Recoverable mid-quiz state
  const inProgressKey = `${IN_PROGRESS_KEY_PREFIX}${storageScope}_${deviceId}`;
  const [recoverableProgress, setRecoverableProgress] =
    useState<InProgressState | null>(() => {
      const raw = safeGetStorage(inProgressKey);
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as InProgressState;
          if (
            parsed &&
            parsed.playerName &&
            Date.now() - (parsed.savedAt || 0) < 30 * 60 * 1000
          ) {
            return parsed;
          }
        } catch {
          // ignore
        }
      }
      return null;
    });

  // Authentication & Navigation state
  const [authUser, setAuthUser] = useState<AuthUserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [guestMode, setGuestMode] = useState(() => hasAutostartParam());
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isSigningInAnonymous, setIsSigningInAnonymous] = useState(false);
  const [authError, setAuthError] = useState('');
  const [ownedRooms, setOwnedRooms] = useState<OwnedRoom[]>([]);
  const [questionPacks, setQuestionPacks] = useState<QuestionPack[]>([]);
  const [userQuizHistory, setUserQuizHistory] = useState<UserQuizHistoryEntry[]>([]);
  const [activeRoomMeta, setActiveRoomMeta] = useState<OwnedRoom | null>(null);
  const [screen, setScreen] = useState<ScreenName>(() =>
    hasAutostartParam() ? 'lobby' : 'login'
  );
  const [playerName, setPlayerName] = useState('');
  const [avatarId, setAvatarId] = useState(
    () => safeGetStorage(PLAYER_AVATAR_STORAGE_KEY) || DEFAULT_AVATAR_ID
  );
  const [teamModeChoice, setTeamModeChoice] = useState<'solo' | 'team'>('solo');
  const [teamName, setTeamName] = useState('');
  const [nameError, setNameError] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(() => getSoundMuted());
  const [themeMode, setThemeMode] = useState<ThemeMode>(() =>
    getInitialThemeMode()
  );
  const [showConfetti, setShowConfetti] = useState(false);
  const [liveLbModalOpen, setLiveLbModalOpen] = useState(false);

  useEffect(() => {
    applyThemeMode(themeMode);
  }, [themeMode]);

  const handleToggleTheme = useCallback(() => {
    setThemeMode((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const handleAvatarChange = useCallback((nextId: string) => {
    setAvatarId(nextId);
    safeSetStorage(PLAYER_AVATAR_STORAGE_KEY, nextId);
  }, []);

  // Admin & Room modal state
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminPinInput, setAdminPinInput] = useState('');
  const [adminPinError, setAdminPinError] = useState(false);
  const [roomModalOpen, setRoomModalOpen] = useState(false);
  const [roomInputDraft, setRoomInputDraft] = useState(roomCode);

  // Pre-Quiz 3-2-1 Countdown Overlay state
  const [preCountdown, setPreCountdown] = useState<number | null>(null);

  // Active Quiz Gameplay Deck & state
  const [playDeck, setPlayDeck] = useState<Question[]>(questions);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(25);
  const [globalTimeLeft, setGlobalTimeLeft] = useState(0);
  const [totalGlobalSeconds, setTotalGlobalSeconds] = useState(0);
  const [playerHistory, setPlayerHistory] = useState<QuestionHistoryItem[]>([]);
  const [powerupInventory, setPowerupInventory] = useState<(PowerupId | null)[]>([
    null,
    null,
  ]);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [doubleScoreActive, setDoubleScoreActive] = useState(false);
  const [powerupUsedThisQuestion, setPowerupUsedThisQuestion] = useState(false);
  const [immuneQuestionsRemaining, setImmuneQuestionsRemaining] = useState(0);
  const [glitchShuffleForNext, setGlitchShuffleForNext] = useState(false);
  const [glitchShake, setGlitchShake] = useState(false);
  const [awardedDebuffMilestones, setAwardedDebuffMilestones] = useState<number[]>(
    []
  );

  // Voyage & Island Minigame state
  const [dockedIslandModal, setDockedIslandModal] =
    useState<VoyageCheckpoint | null>(null);
  const [visitedIslands, setVisitedIslands] = useState<number[]>([]);

  // Boss Raid, Survival, Fever, Wager, Hint & Live Reactions state
  const [bossState, setBossState] = useState<BossRaidState | null>(null);
  const [liveReactions, setLiveReactions] = useState<LiveReactionEvent[]>([]);
  const [livesLeft, setLivesLeft] = useState<number>(3);
  const [eliminated, setEliminated] = useState<boolean>(false);
  const [hintsRemaining, setHintsRemaining] = useState<number>(2);
  const [revealedHint, setRevealedHint] = useState<string | null>(null);
  const [damageDealt, setDamageDealt] = useState<number>(0);
  const [feverConsecutiveStreak, setFeverConsecutiveStreak] = useState<number>(0);
  const [bestStreakThisRun, setBestStreakThisRun] = useState<number>(0);
  const [maxWagerWon, setMaxWagerWon] = useState<number>(0);
  const [wagerByQuestion, setWagerByQuestion] = useState<Record<number, number>>({});
  const [localProgression, setLocalProgression] = useState<LocalProgressionState>(() => {
    const raw = safeGetStorage(LOCAL_PROGRESSION_STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as Partial<LocalProgressionState>;
        return {
          badges: Array.isArray(parsed.badges) ? parsed.badges : [],
          lifetimeStats: {
            ...DEFAULT_LIFETIME_STATS,
            ...(parsed.lifetimeStats || {}),
          },
        };
      } catch {
        // ignore
      }
    }
    return {
      badges: [],
      lifetimeStats: { ...DEFAULT_LIFETIME_STATS },
    };
  });

  // Freeze & Tornado debuff state
  const [isFrozen, setIsFrozen] = useState(false);
  const [freezeCountdown, setFreezeCountdown] = useState(0);
  const [freezeAttackerName, setFreezeAttackerName] = useState('');
  const [tornadoCountdown, setTornadoCountdown] = useState(0);
  const [tornadoAttackerName, setTornadoAttackerName] = useState('');

  // Question interaction state
  const [optionOrder, setOptionOrder] = useState<number[]>([0, 1, 2, 3]);
  const [eliminatedIndices, setEliminatedIndices] = useState<number[]>([]);
  const [selectedSingleIndex, setSelectedSingleIndex] = useState<number | null>(
    null
  );
  const [selectedMultipleIndices, setSelectedMultipleIndices] = useState<number[]>(
    []
  );
  const [textAnswer, setTextAnswer] = useState('');
  const [orderSelection, setOrderSelection] = useState<number[]>([]);
  const [matchSelection, setMatchSelection] = useState<number[]>([]);
  const [matchRightOrder, setMatchRightOrder] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<QuestionFeedbackState | null>(null);

  const screenRef = useRef(screen);
  screenRef.current = screen;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const immuneRef = useRef(immuneQuestionsRemaining);
  immuneRef.current = immuneQuestionsRemaining;
  const feedbackRef = useRef(feedback);
  feedbackRef.current = feedback;
  const playDeckRef = useRef(playDeck);
  playDeckRef.current = playDeck;
  const currentQIdxRef = useRef(currentQuestionIndex);
  currentQIdxRef.current = currentQuestionIndex;
  const bossStateRef = useRef(bossState);
  bossStateRef.current = bossState;
  const toastTimerRef = useRef<number | null>(null);
  const isAutostartDemoRef = useRef(false);
  const sessionStateRef = useRef(sessionState);
  sessionStateRef.current = sessionState;
  const autoFinishTriggeredRef = useRef(false);
  const syncedAuthUidRef = useRef<string | null>(null);

  const gamificationActive = isGamificationActive(settings);
  const enabledPowerups = useMemo(
    () => getEnabledPowerups(settings),
    [settings]
  );
  const streakEnabled = settings.streakEnabled !== false;
  const milestoneDropsEnabled = settings.milestoneDropsEnabled !== false;
  const maxLivesSetting = Math.max(1, Math.min(5, settings.startingLives ?? 3));
  const feverState = useMemo(
    () => getFeverMultiplier(feverConsecutiveStreak, settings.feverEnabled !== false),
    [feverConsecutiveStreak, settings.feverEnabled]
  );

  const isGlobalTimer = useMemo(
    () => isGlobalQuizTimerActive(sessionMode, settings, sessionState),
    [sessionMode, settings, sessionState]
  );

  const effectivePartMode = useMemo(
    () => getEffectiveParticipationMode(settings),
    [settings]
  );

  const resolvedTeamName = useMemo(() => {
    if (effectivePartMode === 'solo') return '';
    if (effectivePartMode === 'team') return teamName.trim();
    return teamModeChoice === 'team' ? teamName.trim() : '';
  }, [effectivePartMode, teamModeChoice, teamName]);

  const voyageProgress = useMemo(() => {
    if (settings.gameplayMode !== 'voyage') return null;
    return getVoyageProgressState(
      playerHistory.length,
      playDeck.length,
      visitedIslands
    );
  }, [
    settings.gameplayMode,
    playerHistory.length,
    playDeck.length,
    visitedIslands,
  ]);

  const notify = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3400);
  }, []);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      setSoundMuted(next);
      return next;
    });
  }, []);

  const prepareQuestionView = useCallback(
    (
      idx: number,
      qList: Question[],
      shouldGlitchShuffle: boolean,
      currentInv: (PowerupId | null)[],
      currentScoreVal: number,
      currentMilestones: number[],
      currentImmune: number,
      settingsOverride?: QuizSettings
    ) => {
      const q = qList[idx];
      if (!q) return;
      const effectiveSettings = settingsOverride || settings;
      const effectiveGamification = isGamificationActive(effectiveSettings);

      setSelectedSingleIndex(null);
      setSelectedMultipleIndices([]);
      setTextAnswer('');
      setEliminatedIndices([]);
      setRevealedHint(null);
      setFeedback(null);
      setDoubleScoreActive(false);
      setPowerupUsedThisQuestion(false);

      const isBlitzNow = isBlitzQuestion(idx, qList.length, q, effectiveSettings);
      setTimeLeft(getEffectiveQuestionTime(q, isBlitzNow));

      if (q.type === 'ORDER') {
        setOrderSelection(getShuffledOrderQuestionIndices((q.orderItems || []).length));
      } else {
        setOrderSelection([]);
      }

      if (q.type === 'MATCH') {
        const pairCount = (q.matchPairs || []).length;
        setMatchRightOrder(getShuffledMatchRightIndices(pairCount));
        setMatchSelection(Array.from({ length: pairCount }, () => -1));
      } else {
        setMatchRightOrder([]);
        setMatchSelection([]);
      }

      const nextImmune = Math.max(0, currentImmune - 1);
      setImmuneQuestionsRemaining(nextImmune);

      const optLen = (q.options || []).length;
      const shouldShuffleOpts =
        (q.type === 'MC' || q.type === 'MS') &&
        ((effectiveGamification && shouldGlitchShuffle) ||
          effectiveSettings.shuffleOptions);
      setOptionOrder(computeShuffledOrder(optLen, shouldShuffleOpts));

      if (
        effectiveGamification &&
        shouldGlitchShuffle &&
        (q.type === 'MC' || q.type === 'MS')
      ) {
        setGlitchShuffleForNext(false);
        setGlitchShake(true);
        window.setTimeout(() => setGlitchShake(false), 750);
      } else if (shouldGlitchShuffle) {
        setGlitchShuffleForNext(false);
      }

      if (!isMilestoneDropActive(effectiveSettings)) return;

      const qNum = idx + 1;
      const milestones = getDebuffMilestones(qList.length);
      if (milestones.includes(qNum) && !currentMilestones.includes(qNum)) {
        const rolled = rollAllowedPowerup(
          'debuff',
          getEnabledPowerups(effectiveSettings)
        );
        if (!rolled) return;
        const updatedMilestones = [...currentMilestones, qNum];
        setAwardedDebuffMilestones(updatedMilestones);
        const grantRes = grantPowerupToSlots(currentInv, rolled);
        setPowerupInventory(grantRes.nextInventory);
        if (grantRes.bonusPoints > 0) {
          setScore(currentScoreVal + grantRes.bonusPoints);
          notify(
            `Slot penuh! Bonus Soal #${qNum} dikonversi menjadi +${grantRes.bonusPoints} poin.`
          );
        } else {
          notify(
            `Bonus Soal #${qNum}: Dapat item ${getPowerupDisplaySpec(rolled, effectiveSettings.gameplayMode).name}!`
          );
        }
      }
    },
    [notify, settings]
  );

  const startGameplay = useCallback(
    (
      name: string,
      modeUsed: SessionMode,
      runIdUsed: string,
      localOnly = false,
      skipCountdown = false,
      settingsOverride?: QuizSettings,
      teamOverride?: string
    ) => {
      autoFinishTriggeredRef.current = false;
      const activeSettings = settingsOverride || settings;
      const currentSession = sessionStateRef.current;
      const effectiveTeam =
        teamOverride !== undefined ? teamOverride : resolvedTeamName;
      const sourceList = questions.length > 0 ? questions : DEFAULT_QUESTIONS;
      const deck = prepareQuizDeck(sourceList, activeSettings);
      setPlayDeck(deck);

      const startLives = Math.max(1, Math.min(5, activeSettings.startingLives ?? 3));
      const startHints = Math.max(0, Math.min(5, activeSettings.hintsPerGame ?? 2));

      const globalEnabled = isGlobalQuizTimerActive(
        modeUsed,
        activeSettings,
        currentSession
      );
      const effectiveDurationMins =
        Number(
          currentSession.durationMinutes !== undefined
            ? currentSession.durationMinutes
            : activeSettings.quizDurationMinutes
        ) || 0;
      const initialGlobalSecs =
        globalEnabled && effectiveDurationMins > 0
          ? Math.max(60, Math.round(effectiveDurationMins * 60))
          : 0;
      const cloudRemaining = getSessionRemainingSeconds(
        currentSession,
        activeSettings
      );
      const startingTimeLeft = globalEnabled
        ? cloudRemaining !== null
          ? cloudRemaining
          : initialGlobalSecs
        : 0;
      setTotalGlobalSeconds(initialGlobalSecs);
      setGlobalTimeLeft(startingTimeLeft);

      if (!localOnly) {
        leaveWaitingRoomCloud(deviceId);
        upsertActivePlayerCloud({
          deviceId,
          name,
          teamName: effectiveTeam || undefined,
          avatarId,
          mode: modeUsed,
          score: 0,
          correct: 0,
          currentQuestion: 1,
          totalQuestions: deck.length,
          livesLeft: activeSettings.gameplayMode === 'survival' ? startLives : undefined,
          maxLives: activeSettings.gameplayMode === 'survival' ? startLives : undefined,
          eliminated: false,
          damageDealt: activeSettings.gameplayMode === 'boss_raid' ? 0 : undefined,
          streak: 0,
          startedAt: Date.now(),
          lastSeen: Date.now(),
        });
      }

      if (activeSettings.gameplayMode === 'boss_raid' && (localOnly || !bossStateRef.current)) {
        setBossState(
          createInitialBossState(
            runIdUsed,
            activeSettings.bossPresetId || 'naga_basuki',
            Math.max(1, activePlayers.length || 1),
            deck.length
          )
        );
      }

      setPlayerName(name);
      setCurrentQuestionIndex(0);
      setScore(0);
      setCorrectCount(0);
      setPlayerHistory([]);
      setPowerupInventory([null, null]);
      setCurrentStreak(0);
      setFeverConsecutiveStreak(0);
      setBestStreakThisRun(0);
      setMaxWagerWon(0);
      setWagerByQuestion({});
      setLivesLeft(startLives);
      setEliminated(false);
      setHintsRemaining(startHints);
      setRevealedHint(null);
      setDamageDealt(0);
      setAwardedDebuffMilestones([]);
      setImmuneQuestionsRemaining(0);
      setGlitchShuffleForNext(false);
      setIsFrozen(false);
      setFreezeCountdown(0);
      setTornadoCountdown(0);
      setTornadoAttackerName('');
      setDockedIslandModal(null);
      setVisitedIslands([]);
      setRecoverableProgress(null);
      setShowConfetti(false);

      setScreen('quiz');
      prepareQuestionView(
        0,
        deck,
        false,
        [null, null],
        0,
        [],
        0,
        activeSettings
      );

      if (!skipCountdown) {
        setPreCountdown(3);
        playCountdownTickFx(3);
      } else {
        setPreCountdown(null);
      }

      if (!localOnly) {
        safeSetStorage(
          inProgressKey,
          JSON.stringify({
            deviceId,
            playerName: name,
            teamName: effectiveTeam || undefined,
            avatarId,
            runId: runIdUsed,
            roomCode,
            questionIds: deck.map((q) => q.id || q.question),
            currentQuestionIndex: 0,
            score: 0,
            correctCount: 0,
            playerHistory: [],
            powerupInventory: [null, null],
            currentStreak: 0,
            bestStreak: 0,
            immuneQuestionsRemaining: 0,
            awardedDebuffMilestones: [],
            glitchShuffleActiveForNext: false,
            globalTimeLeftSeconds: startingTimeLeft || undefined,
            visitedIslands: [],
            livesLeft: startLives,
            hintsRemaining: startHints,
            damageDealt: 0,
            wagerByQuestion: {},
            savedAt: Date.now(),
          } satisfies InProgressState)
        );
      }
    },
    [
      activePlayers.length,
      avatarId,
      deviceId,
      inProgressKey,
      prepareQuestionView,
      questions,
      resolvedTeamName,
      roomCode,
      settings,
    ]
  );

  // Support ?autostart=1 for automated testing & quick local preview launch
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        isAutostartDemoRef.current = true;
        const voyageFlag = params.get('voyage') === '1';
        const modeParam = params.get('mode');
        const resolvedMode: GameplayMode = voyageFlag
          ? 'voyage'
          : modeParam
            ? normalizeGameplayMode(modeParam)
            : settings.gameplayMode;
        const timerParam = Number(params.get('timer') || 0);
        const teamParam = (params.get('team') || '').trim();
        const showLbParam = params.get('live_lb') === '1';
        const gamificationParam = params.get('gamification');
        const wagerParam = params.get('wager') === '1';
        const blitzParam = params.get('blitz') === '1';
        const hostPacedParam = params.get('host_paced') === '1';
        const livesParam = Number(params.get('lives') || 0);

        const demoSettings: QuizSettings = {
          ...settings,
          gameplayMode: resolvedMode,
          quizDurationMinutes:
            Number.isFinite(timerParam) && timerParam > 0
              ? timerParam
              : settings.quizDurationMinutes,
          showLiveLeaderboardToPlayers:
            showLbParam || settings.showLiveLeaderboardToPlayers,
          gamificationEnabled:
            gamificationParam === '0'
              ? false
              : gamificationParam === '1'
                ? true
                : settings.gamificationEnabled,
          wagerEnabled: wagerParam || settings.wagerEnabled,
          blitzEnabled: blitzParam || settings.blitzEnabled,
          hostPaced: hostPacedParam || settings.hostPaced,
          startingLives:
            Number.isFinite(livesParam) && livesParam >= 1
              ? Math.min(5, livesParam)
              : settings.startingLives,
        };
        if (teamParam) {
          setTeamModeChoice('team');
          setTeamName(teamParam);
        }
        const demoSession = createStartedSessionState(
          hostPacedParam ? 'live_started' : 'free',
          'autostart',
          demoSettings.quizDurationMinutes
        );
        if (hostPacedParam) {
          demoSession.hostPaced = true;
          demoSession.syncQuestionIndex = 0;
          demoSession.syncPhase = 'question';
        }
        sessionStateRef.current = demoSession;
        setSettings(demoSettings);
        setSessionState(demoSession);
        startGameplay(
          'Pemain Uji',
          demoSession.mode === 'live_started' ? 'live_started' : 'free',
          'autostart',
          true,
          true,
          demoSettings,
          teamParam
        );
        const powerupsParam = params.get('powerups');
        if (powerupsParam) {
          const validSet = new Set(ALL_POWERUP_IDS);
          const seeded = powerupsParam
            .split(',')
            .map((s) => s.trim())
            .filter((s): s is PowerupId => validSet.has(s as PowerupId))
            .slice(0, 2);
          if (seeded.length > 0) {
            setPowerupInventory([seeded[0] ?? null, seeded[1] ?? null]);
          }
        }
      }
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pre-quiz 3-2-1 countdown effect
  useEffect(() => {
    if (preCountdown === null) return;
    const t = window.setTimeout(() => {
      if (preCountdown <= 1) {
        setPreCountdown(null);
        playCountdownGoFx();
      } else {
        const nextStep = preCountdown - 1;
        setPreCountdown(nextStep);
        playCountdownTickFx(nextStep);
      }
    }, 850);
    return () => window.clearTimeout(t);
  }, [preCountdown]);

  // Firebase Authentication state subscription
  useEffect(() => {
    const unsub = subscribeAuthState((user, ready) => {
      setAuthUser(user);
      setAuthReady(ready);
      if (user) {
        setGuestMode(false);
        setAuthError('');
        if (!user.isAnonymous) {
          setPlayerName((prev) =>
            prev.trim() ? prev : (user.displayName || '').slice(0, 20)
          );
          if (user.defaultAvatarId && syncedAuthUidRef.current !== user.uid) {
            syncedAuthUidRef.current = user.uid;
            handleAvatarChange(user.defaultAvatarId);
          }
        }
        if (screenRef.current === 'login') {
          setScreen('lobby');
        }
      } else {
        syncedAuthUidRef.current = null;
      }
    });
    return unsub;
  }, [handleAvatarChange]);

  const isCloudParticipant = isCloudParticipantUser(authUser);
  const isCloudAccountVerified = isVerifiedAccountUser(authUser);
  const canDirectAdmin = useMemo(
    () =>
      canUserDirectManageRoom(
        authUser,
        roomCode,
        ownedRooms,
        sessionState.hostUid
      ),
    [authUser, ownedRooms, roomCode, sessionState.hostUid]
  );

  // Initialize / Re-initialize Firebase Cloud sync when roomCode or auth changes
  useEffect(() => {
    if (!authReady) return;
    if (!isCloudParticipant) {
      setCloudStatus('connecting');
      setCloudLabel('Mode Lokal / Tamu');
      return () => {};
    }
    setCloudStatus('connecting');
    setCloudLabel('Menghubungkan Cloud...');
    const unsub = initFirebaseSync({
      deviceId,
      roomCode,
      isAuthenticated: isCloudParticipant,
      onStatusChange: (status, label) => {
        setCloudStatus(status);
        setCloudLabel(label);
      },
      onLeaderboardUpdate: (records, foundSelf) => {
        setLeaderboard(records);
        if (foundSelf) {
          safeSetStorage(completedRecordKey, JSON.stringify(foundSelf));
          setSavedRecord(foundSelf);
        } else if (!isAutostartDemoRef.current) {
          const localRaw = safeGetStorage(completedRecordKey);
          if (localRaw) {
            safeRemoveStorage(completedRecordKey);
            setSavedRecord(null);
          }
        }
      },
      onQuestionsUpdate: (cloudQuestions) => {
        setQuestions(cloudQuestions);
        safeSetStorage(
          CUSTOM_QUESTIONS_STORAGE_KEY_PREFIX + storageScope,
          JSON.stringify(cloudQuestions)
        );
      },
      onSessionUpdate: (s) => {
        if (isAutostartDemoRef.current) return;
        setSessionState(s);
        if (
          s.mode === 'unconfigured' ||
          s.mode === 'free_waiting' ||
          s.mode === 'live_waiting'
        ) {
          autoFinishTriggeredRef.current = false;
        }
      },
      onSettingsUpdate: (cloudSettings) => {
        if (isAutostartDemoRef.current) return;
        const merged: QuizSettings = {
          ...DEFAULT_QUIZ_SETTINGS,
          ...cloudSettings,
          compactMode: readInitialCompactParam() || Boolean(cloudSettings.compactMode),
        };
        setSettings(merged);
        safeSetStorage(
          SETTINGS_STORAGE_KEY_PREFIX + storageScope,
          JSON.stringify(merged)
        );
      },
      onWaitingPlayersUpdate: (players) => {
        setWaitingPlayers(players);
      },
      onActivePlayersUpdate: (players) => {
        setActivePlayers(players);
      },
      onBossStateUpdate: (nextBoss) => {
        if (!isAutostartDemoRef.current) {
          setBossState(nextBoss);
        }
      },
      onLiveReactionsUpdate: (events) => {
        setLiveReactions(events);
      },
      onIncomingSabotage: (ev: SabotageEvent) => {
        if (ev.targetDeviceId !== deviceId) return;
        if (screenRef.current !== 'quiz') return;
        if (!isPowerupEnabled(settingsRef.current, ev.type)) return;

        if (immuneRef.current > 0) {
          const shieldName = getPowerupDisplaySpec(
            'SHIELD',
            settingsRef.current.gameplayMode
          ).name;
          notify(`${shieldName} menangkis serangan ${ev.attackerName || 'lawan'}!`);
          return;
        }

        setImmuneQuestionsRemaining(1);
        const isVoyageNow = settingsRef.current.gameplayMode === 'voyage';
        if (ev.type === 'FREEZE_LEADER') {
          playFreezeFx();
          setIsFrozen(true);
          setFreezeCountdown(4);
          setFreezeAttackerName(ev.attackerName || 'Pemain lain');
        } else if (ev.type === 'GLITCH_SHUFFLE') {
          playFreezeFx();
          setGlitchShuffleForNext(true);
          notify(
            isVoyageNow
              ? `Kabut Kompas dari ${ev.attackerName || 'kapal lawan'} akan mengacak opsi pada soal berikutnya!`
              : `Opsi jawabanmu akan diacak oleh ${ev.attackerName || 'lawan'} pada soal berikutnya!`
          );
        } else if (ev.type === 'TORNADO') {
          playTornadoFx();
          setTornadoCountdown(5);
          setTornadoAttackerName(ev.attackerName || 'Pemain lain');
          const curQ = playDeckRef.current[currentQIdxRef.current];
          if (
            !feedbackRef.current &&
            curQ &&
            (curQ.type === 'MC' || curQ.type === 'MS')
          ) {
            setOptionOrder(computeShuffledOrder((curQ.options || []).length, true));
          }
          notify(
            `${getPowerupDisplaySpec('TORNADO', settingsRef.current.gameplayMode).name} dari ${ev.attackerName || 'lawan'} mengguncang dek kapal selama 5 detik!`
          );
        }
      },
    });

    return unsub;
  }, [authReady, completedRecordKey, deviceId, isCloudParticipant, notify, roomCode, storageScope]);

  // Global subscription for Galeri Kelas Selesai across all rooms (Cloud participants)
  useEffect(() => {
    if (!authReady || !isCloudParticipant) return () => {};
    return subscribeCompletedClassesCloud(isCloudParticipant, (items) => {
      setCloudCompletedClasses(items);
    });
  }, [authReady, isCloudParticipant]);

  // Per-account Cloud subscriptions: Kelas Saya, Bank Soal Pribadi, dan Riwayat Kuis (Verified accounts only)
  useEffect(() => {
    if (!authReady || !isCloudAccountVerified || !authUser?.uid) {
      setOwnedRooms([]);
      setQuestionPacks([]);
      setUserQuizHistory([]);
      return () => {};
    }
    const uid = authUser.uid;
    const unsubRooms = subscribeOwnedRoomsCloud(uid, setOwnedRooms);
    const unsubPacks = subscribeQuestionPacksCloud(uid, setQuestionPacks);
    const unsubHist = subscribeUserQuizHistoryCloud(uid, setUserQuizHistory);
    return () => {
      unsubRooms();
      unsubPacks();
      unsubHist();
    };
  }, [authReady, authUser?.uid, isCloudAccountVerified]);

  // Hydrate activeRoomMeta for custom rooms (to show class title & host info)
  useEffect(() => {
    const clean = sanitizeRoomCode(roomCode);
    if (!clean || clean === 'UMUM' || clean === 'DEFAULT') {
      setActiveRoomMeta(null);
      return;
    }
    const ownedMatch = ownedRooms.find(
      (r) => sanitizeRoomCode(r.roomCode) === clean
    );
    if (ownedMatch) {
      setActiveRoomMeta(ownedMatch);
      return;
    }
    if (!authReady || !isCloudParticipant) {
      setActiveRoomMeta(null);
      return;
    }
    let cancelled = false;
    void fetchRoomMetaOnce(clean).then((meta) => {
      if (!cancelled) setActiveRoomMeta(meta);
    });
    return () => {
      cancelled = true;
    };
  }, [authReady, isCloudParticipant, ownedRooms, roomCode]);

  const archiveCurrentClassToGallery = useCallback(
    (
      sessionOverride?: SessionState,
      recordsOverride?: PlayerRecord[]
    ) => {
      const targetSession = sessionOverride || sessionStateRef.current;
      const targetRecords = recordsOverride || leaderboard;
      const summary = buildCompletedClassSummary({
        roomCode,
        sessionState: targetSession,
        settings,
        leaderboard: targetRecords,
        totalQuestions: playDeck.length || questions.length,
      });
      setLocalCompletedClasses((prev) => {
        const next = mergeCompletedClassSummaries([summary], prev);
        safeSetStorage(CLASS_GALLERY_STORAGE_KEY, JSON.stringify(next));
        return next;
      });
      saveCompletedClassToCloud(summary);
    },
    [leaderboard, playDeck.length, questions.length, roomCode, settings]
  );

  // Auto-keep gallery summary synced whenever an ended/expired session receives finished participant scores
  useEffect(() => {
    if (isAutostartDemoRef.current) return;
    if (
      sessionMode === 'ended' ||
      (isSessionTimeExpired(sessionState, settings) && leaderboard.length > 0)
    ) {
      archiveCurrentClassToGallery(sessionState, leaderboard);
    }
  }, [archiveCurrentClassToGallery, leaderboard, sessionMode, sessionState, settings]);

  // Auto-start when Admin presses Start (Mulai Live or Mulai Mode Bebas) while player is in Waiting Room
  useEffect(() => {
    const effectiveLocked = hasPlayedThisDevice && !settings.allowReplay;
    const expired = isSessionTimeExpired(sessionState, settings);
    if (
      screen === 'waiting' &&
      (sessionMode === 'live_started' || sessionMode === 'free') &&
      !effectiveLocked &&
      !expired &&
      playerName.trim()
    ) {
      startGameplay(playerName.trim(), sessionMode, liveRunId);
    }
  }, [
    hasPlayedThisDevice,
    liveRunId,
    playerName,
    screen,
    sessionMode,
    sessionState,
    settings,
    startGameplay,
  ]);

  // Shared wall-clock countdown for Lobby/Admin & Waiting-Room/Quiz exit when Admin ends or time expires
  useEffect(() => {
    if (isAutostartDemoRef.current) return;

    const syncClock = () => {
      const rem = getSessionRemainingSeconds(sessionState, settings);
      setSessionRemainingSeconds(rem);

      const sessionEndedOrExpired =
        sessionMode === 'ended' ||
        isSessionTimeExpired(sessionState, settings);

      if (sessionEndedOrExpired && screenRef.current === 'waiting') {
        leaveWaitingRoomCloud(deviceId);
        setScreen('lobby');
        notify(
          sessionMode === 'ended'
            ? 'Sesi kuis telah diakhiri oleh Admin.'
            : 'Waktu sesi kuis telah habis.'
        );
      }

      if (
        sessionEndedOrExpired &&
        screenRef.current === 'quiz' &&
        !autoFinishTriggeredRef.current
      ) {
        autoFinishTriggeredRef.current = true;
        notify(
          sessionMode === 'ended'
            ? 'Sesi kuis telah diakhiri oleh Admin! Mengumpulkan hasil...'
            : 'Waktu sesi kuis telah habis! Mengumpulkan hasil...'
        );
        window.setTimeout(() => finishQuizRef.current(), 0);
      }
    };

    syncClock();

    if (sessionMode !== 'free' && sessionMode !== 'live_started') {
      return;
    }
    const interval = window.setInterval(syncClock, 1000);
    return () => window.clearInterval(interval);
  }, [deviceId, notify, sessionMode, sessionState, settings]);

  // Freeze & Tornado countdown timers
  useEffect(() => {
    if (!isFrozen) return;
    const interval = window.setInterval(() => {
      setFreezeCountdown((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          setIsFrozen(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isFrozen]);

  useEffect(() => {
    if (tornadoCountdown <= 0) return;
    const interval = window.setInterval(() => {
      setTornadoCountdown((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [tornadoCountdown > 0]);

  // Finalize current question result
  const finalizeQuestion = useCallback(
    (
      isCorrect: boolean,
      userAnswerText: string,
      correctAnswerText: string,
      isTimeout: boolean
    ) => {
      const q = playDeck[currentQuestionIndex];
      if (!q) return;

      const isBlitzNow = isBlitzQuestion(
        currentQuestionIndex,
        playDeck.length,
        q,
        settings
      );
      const effQuestionTime = getEffectiveQuestionTime(q, isBlitzNow);
      const totalTime = isGlobalTimer
        ? Math.max(1, totalGlobalSeconds)
        : effQuestionTime;
      const remainingForCalc = isGlobalTimer ? globalTimeLeft : timeLeft;
      const timeTaken = isTimeout
        ? totalTime
        : isGlobalTimer
          ? Math.max(1, Math.min(effQuestionTime, effQuestionTime))
          : Math.max(1, totalTime - timeLeft);

      const prevConsecutive = feverConsecutiveStreak;
      const nextConsecutive = isCorrect ? prevConsecutive + 1 : 0;
      const nextBestStreak = Math.max(bestStreakThisRun, nextConsecutive);
      const feverRes = getFeverMultiplier(
        nextConsecutive,
        settings.feverEnabled !== false
      );

      const earned = calculateEarnedPoints(
        isCorrect,
        remainingForCalc,
        totalTime,
        doubleScoreActive,
        isGlobalTimer,
        feverRes.multiplier,
        isBlitzNow
      );

      const lockedWager = wagerByQuestion[currentQuestionIndex] ?? 0;
      let wagerDelta = 0;
      let nextScore = score + earned;
      if (lockedWager > 0) {
        const wagerOutcome = applyWagerOutcome(score, earned, lockedWager, isCorrect);
        nextScore = wagerOutcome.nextScore;
        wagerDelta = wagerOutcome.delta;
        if (isCorrect && lockedWager > maxWagerWon) {
          setMaxWagerWon(lockedWager);
        }
      }

      let nextCorrectCount = correctCount;
      let nextStreak = currentStreak;
      let nextInventory = [...powerupInventory];

      if (isCorrect) {
        nextCorrectCount += 1;
        if (nextConsecutive === 3 || nextConsecutive === 5) {
          if (settings.feverEnabled !== false) {
            playFeverIgniteFx();
          }
        }
        if (isStreakRewardActive(settings)) {
          nextStreak += 1;
          if (nextStreak >= 2) {
            playStreakComboFx(nextStreak);
          } else {
            playCorrectFx();
          }
          const streakTarget = getStreakRewardTarget(playDeck.length);
          if (nextStreak >= streakTarget) {
            nextStreak = 0;
            const rolled = rollAllowedPowerup(null, enabledPowerups);
            if (rolled) {
              const res = grantPowerupToSlots(nextInventory, rolled);
              nextInventory = res.nextInventory;
              if (res.bonusPoints > 0) {
                nextScore += res.bonusPoints;
                notify(
                  `Slot penuh! Streak ${streakTarget} Benar dikonversi menjadi +${res.bonusPoints} poin.`
                );
              } else {
                notify(
                  `Streak ${streakTarget} Benar: Dapat item ${getPowerupDisplaySpec(rolled, settings.gameplayMode).name}!`
                );
              }
            }
          }
        } else {
          nextStreak = 0;
          playCorrectFx();
        }
      } else {
        playWrongFx();
        nextStreak = 0;
      }

      let nextLives = livesLeft;
      let nextEliminated = eliminated;
      let lostLife = false;
      let healedLife = false;
      let shieldedLife = false;
      if (settings.gameplayMode === 'survival') {
        const surv = applySurvivalOutcome(
          livesLeft,
          maxLivesSetting,
          isCorrect,
          immuneQuestionsRemaining > 0,
          nextConsecutive
        );
        nextLives = surv.nextLives;
        nextEliminated = surv.eliminated;
        lostLife = surv.lostLife;
        healedLife = surv.healedLife;
        shieldedLife = surv.shielded;
        setLivesLeft(nextLives);
        setEliminated(nextEliminated);
        if (lostLife) playSurvivalHeartFx('lost');
        else if (healedLife) playSurvivalHeartFx('heal');
      }

      let bossDmg = 0;
      let bossCrit = false;
      let nextDamageDealt = damageDealt;
      if (settings.gameplayMode === 'boss_raid' && isCorrect) {
        const hit = computeBossDamage(earned, nextConsecutive, isBlitzNow);
        bossDmg = hit.damage;
        bossCrit = hit.isCrit;
        nextDamageDealt += bossDmg;
        setDamageDealt(nextDamageDealt);

        const prevBoss =
          bossStateRef.current ||
          createInitialBossState(
            liveRunId,
            settings.bossPresetId || 'naga_basuki',
            Math.max(1, activePlayers.length || 1),
            playDeck.length
          );
        const optimisticBoss = applyBossDamageToState(
          prevBoss,
          playerName || 'Peserta',
          bossDmg,
          bossCrit
        );
        setBossState(optimisticBoss);
        if (optimisticBoss.currentHp === 0) {
          playBossDefeatedFx();
        } else {
          playBossHitFx(bossCrit);
        }

        if (!isAutostartDemoRef.current && isCloudParticipant) {
          void applyBossDamageTransactionCloud({
            runId: liveRunId,
            attackerName: playerName || 'Peserta',
            damage: bossDmg,
            isCrit: bossCrit,
            bossPresetId: settings.bossPresetId || 'naga_basuki',
            participantCount: Math.max(1, activePlayers.length || 1),
            questionCount: playDeck.length,
          }).then((updatedBoss) => {
            if (updatedBoss) setBossState(updatedBoss);
          });
        }
      }

      const historyItem: QuestionHistoryItem = {
        questionId: q.id,
        questionIndex: currentQuestionIndex,
        question: q.question,
        category: q.category,
        userAnswer: userAnswerText,
        correctAnswer: correctAnswerText,
        isCorrect,
        timeTaken,
        maxTime: effQuestionTime,
        pointsEarned: earned,
        explanation: q.explanation,
      };

      const nextHistory = [...playerHistory, historyItem];

      setScore(nextScore);
      setCorrectCount(nextCorrectCount);
      setCurrentStreak(nextStreak);
      setFeverConsecutiveStreak(nextConsecutive);
      setBestStreakThisRun(nextBestStreak);
      setPowerupInventory(nextInventory);
      setPlayerHistory(nextHistory);
      setFeedback({
        isCorrect,
        isTimeout,
        userAnswer: userAnswerText,
        correctAnswer: correctAnswerText,
        pointsEarned: earned,
        explanation: q.explanation,
        speedBadge: getAnswerSpeedBadge(
          timeTaken,
          effQuestionTime,
          isCorrect,
          isTimeout
        ),
        wagerDelta,
        bossDamageDealt: bossDmg || undefined,
        bossIsCrit: bossCrit || undefined,
        lostLife,
        healedLife,
        shieldedLife,
      });

      if (!isAutostartDemoRef.current) {
        upsertActivePlayerCloud({
          deviceId,
          name: playerName,
          teamName: resolvedTeamName || undefined,
          avatarId,
          mode: sessionMode,
          score: nextScore,
          correct: nextCorrectCount,
          currentQuestion: currentQuestionIndex + 1,
          totalQuestions: playDeck.length,
          livesLeft: settings.gameplayMode === 'survival' ? nextLives : undefined,
          maxLives:
            settings.gameplayMode === 'survival' ? maxLivesSetting : undefined,
          eliminated:
            settings.gameplayMode === 'survival' ? nextEliminated : undefined,
          damageDealt:
            settings.gameplayMode === 'boss_raid' ? nextDamageDealt : undefined,
          streak: nextConsecutive,
          syncAnsweredIndex: currentQuestionIndex,
          startedAt: Date.now(),
          lastSeen: Date.now(),
        });

        safeSetStorage(
          inProgressKey,
          JSON.stringify({
            deviceId,
            playerName,
            teamName: resolvedTeamName || undefined,
            avatarId,
            runId: liveRunId,
            roomCode,
            questionIds: playDeck.map((item) => item.id || item.question),
            currentQuestionIndex,
            score: nextScore,
            correctCount: nextCorrectCount,
            playerHistory: nextHistory,
            powerupInventory: nextInventory,
            currentStreak: nextStreak,
            bestStreak: nextBestStreak,
            immuneQuestionsRemaining,
            awardedDebuffMilestones,
            glitchShuffleActiveForNext: glitchShuffleForNext,
            globalTimeLeftSeconds: isGlobalTimer ? globalTimeLeft : undefined,
            visitedIslands,
            livesLeft: nextLives,
            hintsRemaining,
            damageDealt: nextDamageDealt,
            wagerByQuestion,
            savedAt: Date.now(),
          } satisfies InProgressState)
        );
      }
    },
    [
      activePlayers.length,
      avatarId,
      awardedDebuffMilestones,
      bestStreakThisRun,
      correctCount,
      currentQuestionIndex,
      currentStreak,
      damageDealt,
      deviceId,
      doubleScoreActive,
      eliminated,
      enabledPowerups,
      feverConsecutiveStreak,
      glitchShuffleForNext,
      globalTimeLeft,
      hintsRemaining,
      immuneQuestionsRemaining,
      inProgressKey,
      isCloudParticipant,
      isGlobalTimer,
      liveRunId,
      livesLeft,
      maxLivesSetting,
      maxWagerWon,
      notify,
      playDeck,
      playerHistory,
      playerName,
      powerupInventory,
      resolvedTeamName,
      roomCode,
      score,
      sessionMode,
      settings,
      timeLeft,
      totalGlobalSeconds,
      visitedIslands,
      wagerByQuestion,
    ]
  );

  // Per-question countdown timer (disabled when Global Quiz Timer active, awaiting Wager, or eliminated)
  const isCurrentWagerRound = useMemo(
    () =>
      isWagerQuestion(
        currentQuestionIndex,
        playDeck.length,
        playDeck[currentQuestionIndex],
        settings
      ),
    [currentQuestionIndex, playDeck, settings]
  );
  const currentWagerLocked = wagerByQuestion[currentQuestionIndex] ?? null;

  useEffect(() => {
    if (
      isGlobalTimer ||
      screen !== 'quiz' ||
      feedback ||
      isFrozen ||
      dockedIslandModal ||
      preCountdown !== null ||
      (isCurrentWagerRound && currentWagerLocked === null) ||
      (settings.gameplayMode === 'survival' && eliminated)
    ) {
      return;
    }
    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          const q = playDeck[currentQuestionIndex];
          if (q) {
            finalizeQuestion(
              false,
              'Waktu Habis',
              getCorrectAnswerDisplay(q),
              true
            );
          }
          return 0;
        }
        const nextVal = prev - 1;
        if (nextVal <= 5 && nextVal > 0) {
          playUrgentTickFx();
        }
        return nextVal;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [
    isGlobalTimer,
    screen,
    feedback,
    isFrozen,
    dockedIslandModal,
    preCountdown,
    isCurrentWagerRound,
    currentWagerLocked,
    settings.gameplayMode,
    eliminated,
    currentQuestionIndex,
    playDeck,
    finalizeQuestion,
  ]);

  const handleSelectSingle = (origIdx: number) => {
    if (feedback || isFrozen || preCountdown !== null) return;
    const q = playDeck[currentQuestionIndex];
    if (!q) return;
    setSelectedSingleIndex(origIdx);
    const res = evaluateAnswer(q, origIdx);
    finalizeQuestion(
      res.isCorrect,
      res.userAnswerText,
      res.correctAnswerText,
      false
    );
  };

  const handleToggleMultiple = (origIdx: number) => {
    if (feedback || isFrozen || preCountdown !== null) return;
    setSelectedMultipleIndices((prev) =>
      prev.includes(origIdx) ? prev.filter((x) => x !== origIdx) : [...prev, origIdx]
    );
  };

  const handleMoveOrderItem = (fromPos: number, toPos: number) => {
    if (feedback || isFrozen || preCountdown !== null) return;
    setOrderSelection((prev) => {
      if (
        fromPos < 0 ||
        toPos < 0 ||
        fromPos >= prev.length ||
        toPos >= prev.length
      ) {
        return prev;
      }
      const copy = [...prev];
      const [moved] = copy.splice(fromPos, 1);
      copy.splice(toPos, 0, moved);
      return copy;
    });
  };

  const handleAssignMatchPair = (leftIdx: number, rightOrigIdx: number) => {
    if (feedback || isFrozen || preCountdown !== null) return;
    setMatchSelection((prev) => {
      const next = [...prev];
      // Unlink rightOrigIdx if previously assigned to another left item
      for (let i = 0; i < next.length; i++) {
        if (next[i] === rightOrigIdx && i !== leftIdx) {
          next[i] = -1;
        }
      }
      next[leftIdx] = rightOrigIdx;
      return next;
    });
  };

  const handleSelectWager = (amount: number) => {
    playWagerLockFx();
    setWagerByQuestion((prev) => ({
      ...prev,
      [currentQuestionIndex]: Math.max(0, Math.floor(amount || 0)),
    }));
  };

  const handleUseHint = () => {
    if (hintsRemaining <= 0 || revealedHint || feedback || isFrozen) return;
    const q = playDeck[currentQuestionIndex];
    if (!q) return;
    setHintsRemaining((h) => Math.max(0, h - 1));
    setRevealedHint(generateSmartHint(q));
  };

  const handleSendLiveReaction = useCallback(
    (kind: LiveReactionKind, label: string) => {
      const ev: LiveReactionEvent = {
        id: `${deviceId}-${Date.now()}`,
        senderDeviceId: deviceId,
        senderName: playerName.trim() || 'Peserta',
        kind,
        label,
        createdAt: Date.now(),
      };
      setLiveReactions((prev) => [...prev.slice(-16), ev]);
      if (!isAutostartDemoRef.current && isCloudParticipant) {
        void sendLiveReactionToCloud({
          senderDeviceId: deviceId,
          senderName: playerName.trim() || 'Peserta',
          kind,
          label,
        });
      }
    },
    [deviceId, isCloudParticipant, playerName]
  );

  const handleSubmitComplex = () => {
    if (feedback || isFrozen || preCountdown !== null) return;
    const q = playDeck[currentQuestionIndex];
    if (!q) return;
    if (q.type === 'MS') {
      if (selectedMultipleIndices.length === 0) return;
      const res = evaluateAnswer(q, selectedMultipleIndices);
      finalizeQuestion(
        res.isCorrect,
        res.userAnswerText,
        res.correctAnswerText,
        false
      );
    } else if (q.type === 'TEXT') {
      if (!textAnswer.trim()) return;
      const res = evaluateAnswer(q, textAnswer);
      finalizeQuestion(
        res.isCorrect,
        res.userAnswerText,
        res.correctAnswerText,
        false
      );
    } else if (q.type === 'ORDER') {
      if (orderSelection.length === 0) return;
      const res = evaluateAnswer(q, orderSelection);
      finalizeQuestion(
        res.isCorrect,
        res.userAnswerText,
        res.correctAnswerText,
        false
      );
    } else if (q.type === 'MATCH') {
      const pairCount = (q.matchPairs || []).length;
      if (pairCount === 0 || matchSelection.length !== pairCount || matchSelection.some((v) => v < 0)) {
        return;
      }
      const res = evaluateAnswer(q, matchSelection);
      finalizeQuestion(
        res.isCorrect,
        res.userAnswerText,
        res.correctAnswerText,
        false
      );
    }
  };

  const finishQuiz = useCallback(
    (overrideFinalScore?: number) => {
      playFinishFx();
      setShowConfetti(true);
      setDockedIslandModal(null);
      if (!isAutostartDemoRef.current) {
        unregisterActivePlayerCloud(deviceId);
      }
      safeRemoveStorage(inProgressKey);
      setRecoverableProgress(null);

      const finalScore =
        typeof overrideFinalScore === 'number' ? overrideFinalScore : score;

      const baseRecord: PlayerRecord = {
        id: deviceId,
        deviceId,
        ownerUid: isCloudParticipant && authUser ? authUser.uid : undefined,
        name: playerName,
        teamName: resolvedTeamName || undefined,
        avatarId,
        score: finalScore,
        correct: correctCount,
        totalQuestions: playDeck.length,
        livesLeft: settings.gameplayMode === 'survival' ? livesLeft : undefined,
        maxLives:
          settings.gameplayMode === 'survival' ? maxLivesSetting : undefined,
        eliminated: settings.gameplayMode === 'survival' ? eliminated : undefined,
        damageDealt:
          settings.gameplayMode === 'boss_raid' ? damageDealt : undefined,
        bestStreak: bestStreakThisRun,
        history: playerHistory,
        completedAt: new Date().toISOString(),
      };

      const mergedLb = [
        ...leaderboard.filter((p) => p.deviceId !== baseRecord.deviceId),
        baseRecord,
      ];
      const rankInfo = getPlayerRankInfo(mergedLb, deviceId);
      const bossDefeated = Boolean(bossStateRef.current && bossStateRef.current.currentHp <= 0);
      const existingBadges =
        isCloudAccountVerified && authUser?.badges
          ? authUser.badges
          : localProgression.badges;

      const badgeRes = evaluateEarnedBadges({
        existingBadges,
        record: baseRecord,
        gameplayMode: settings.gameplayMode,
        rank: rankInfo.rank,
        totalParticipants: rankInfo.total,
        bossDefeated,
        visitedIslandsCount: visitedIslands.length,
        maxWagerWon,
        totalPacksCreated: questionPacks.length,
        roomCode,
      });

      const record: PlayerRecord = {
        ...baseRecord,
        badgesUnlocked:
          badgeRes.newlyUnlocked.length > 0 ? badgeRes.newlyUnlocked : undefined,
      };

      const nextLifetimeStats = mergeUserLifetimeStats(
        isCloudAccountVerified && authUser?.lifetimeStats
          ? authUser.lifetimeStats
          : localProgression.lifetimeStats,
        {
          record,
          gameplayMode: settings.gameplayMode,
          rank: rankInfo.rank,
          bossDefeated,
        }
      );

      if (!isAutostartDemoRef.current) {
        safeSetStorage(completedRecordKey, JSON.stringify(record));
        const nextLocalProg: LocalProgressionState = {
          badges: badgeRes.allBadges,
          lifetimeStats: nextLifetimeStats,
        };
        setLocalProgression(nextLocalProg);
        safeSetStorage(LOCAL_PROGRESSION_STORAGE_KEY, JSON.stringify(nextLocalProg));
      }

      if (badgeRes.newlyUnlocked.length > 0) {
        const firstSpec = BADGE_CATALOG[badgeRes.newlyUnlocked[0]];
        notify(
          `Lencana baru terbuka: ${firstSpec?.name || badgeRes.newlyUnlocked[0]}!`
        );
      }

      setSavedRecord(record);
      setLeaderboard((prev) => {
        const idx = prev.findIndex((p) => p.deviceId === record.deviceId);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = record;
          return copy;
        }
        return [...prev, record];
      });
      setScreen('leaderboard');

      if (!isAutostartDemoRef.current) {
        saveScoreToCloud(record).then((ok) => {
          if (!ok && cloudStatus === 'error') {
            notify('Gagal simpan ke Firebase: periksa tab Rules di Firestore!');
          }
        });
        if (isCloudAccountVerified && authUser) {
          setAuthUser((prev) =>
            prev
              ? {
                  ...prev,
                  badges: badgeRes.allBadges,
                  lifetimeStats: nextLifetimeStats,
                }
              : prev
          );
          void saveUserProgressionToCloud(
            authUser,
            badgeRes.allBadges,
            nextLifetimeStats
          );
          const historyEntry = buildUserQuizHistoryEntry({
            ownerUid: authUser.uid,
            roomCode,
            record,
            gameplayMode: settings.gameplayMode,
            rank: rankInfo.rank,
            totalParticipants: rankInfo.total,
          });
          void saveUserQuizHistoryCloud(historyEntry);
        }
      }
    },
    [
      authUser,
      avatarId,
      bestStreakThisRun,
      cloudStatus,
      completedRecordKey,
      correctCount,
      damageDealt,
      deviceId,
      eliminated,
      inProgressKey,
      isCloudAccountVerified,
      isCloudParticipant,
      leaderboard,
      livesLeft,
      localProgression.badges,
      localProgression.lifetimeStats,
      maxLivesSetting,
      maxWagerWon,
      notify,
      playDeck.length,
      playerHistory,
      playerName,
      questionPacks.length,
      resolvedTeamName,
      roomCode,
      score,
      settings.gameplayMode,
      visitedIslands.length,
    ]
  );

  const finishQuizRef = useRef(finishQuiz);
  finishQuizRef.current = finishQuiz;

  // Host-Paced Live synchronization: advance player question or reveal answer when Host triggers step
  useEffect(() => {
    if (screen !== 'quiz' || isAutostartDemoRef.current) return;
    if (!settings.hostPaced || !sessionState.hostPaced || !isLiveSessionMode(sessionMode)) {
      return;
    }
    const targetIdx = sessionState.syncQuestionIndex;
    if (typeof targetIdx !== 'number') return;

    if (targetIdx >= playDeck.length) {
      if (!autoFinishTriggeredRef.current) {
        autoFinishTriggeredRef.current = true;
        window.setTimeout(() => finishQuizRef.current(), 0);
      }
      return;
    }

    if (targetIdx > currentQuestionIndex) {
      setCurrentQuestionIndex(targetIdx);
      prepareQuestionView(
        targetIdx,
        playDeck,
        glitchShuffleForNext,
        powerupInventory,
        score,
        awardedDebuffMilestones,
        immuneQuestionsRemaining
      );
      return;
    }

    if (
      targetIdx === currentQuestionIndex &&
      sessionState.syncPhase === 'reveal' &&
      !feedback
    ) {
      const q = playDeck[currentQuestionIndex];
      if (q) {
        finalizeQuestion(
          false,
          'Waktu Habis (Ditutup Host)',
          getCorrectAnswerDisplay(q),
          true
        );
      }
    }
  }, [
    awardedDebuffMilestones,
    currentQuestionIndex,
    feedback,
    finalizeQuestion,
    glitchShuffleForNext,
    immuneQuestionsRemaining,
    playDeck,
    powerupInventory,
    prepareQuestionView,
    score,
    screen,
    sessionMode,
    sessionState.hostPaced,
    sessionState.syncPhase,
    sessionState.syncQuestionIndex,
    settings.hostPaced,
  ]);

  // Global Quiz Timer effect (1 shared wall-clock timer anchored to Admin start)
  useEffect(() => {
    if (
      !isGlobalTimer ||
      screen !== 'quiz' ||
      preCountdown !== null ||
      totalGlobalSeconds <= 0
    ) {
      return;
    }

    if (sessionState.endsAt && !isAutostartDemoRef.current) {
      const syncQuizDeadline = () => {
        const rem = Math.max(
          0,
          Math.ceil((sessionState.endsAt! - Date.now()) / 1000)
        );
        setGlobalTimeLeft(rem);
        if (rem <= 0) {
          if (!autoFinishTriggeredRef.current) {
            autoFinishTriggeredRef.current = true;
            notify('Waktu sesi kuis telah habis! Mengumpulkan hasil...');
            window.setTimeout(() => finishQuizRef.current(), 0);
          }
          return true;
        }
        if (rem <= 10) {
          playUrgentTickFx();
        }
        return false;
      };

      if (syncQuizDeadline()) return;
      const interval = window.setInterval(() => {
        if (syncQuizDeadline()) {
          window.clearInterval(interval);
        }
      }, 1000);
      return () => window.clearInterval(interval);
    }

    if (isFrozen || dockedIslandModal) {
      return;
    }

    const interval = window.setInterval(() => {
      setGlobalTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          if (!autoFinishTriggeredRef.current) {
            autoFinishTriggeredRef.current = true;
            notify('Waktu kuis global habis! Mengumpulkan hasil...');
            window.setTimeout(() => finishQuizRef.current(), 0);
          }
          return 0;
        }
        const nextVal = prev - 1;
        if (nextVal <= 10 && nextVal > 0) {
          playUrgentTickFx();
        }
        return nextVal;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [
    isGlobalTimer,
    screen,
    preCountdown,
    isFrozen,
    dockedIslandModal,
    totalGlobalSeconds,
    sessionState.endsAt,
    notify,
  ]);

  const advanceAfterQuestion = useCallback(
    (overrideScore?: number) => {
      const nextIdx = currentQuestionIndex + 1;
      if (nextIdx < playDeck.length) {
        setCurrentQuestionIndex(nextIdx);
        prepareQuestionView(
          nextIdx,
          playDeck,
          glitchShuffleForNext,
          powerupInventory,
          typeof overrideScore === 'number' ? overrideScore : score,
          awardedDebuffMilestones,
          immuneQuestionsRemaining
        );
      } else {
        finishQuiz(overrideScore);
      }
    },
    [
      awardedDebuffMilestones,
      currentQuestionIndex,
      finishQuiz,
      glitchShuffleForNext,
      immuneQuestionsRemaining,
      playDeck,
      powerupInventory,
      prepareQuestionView,
      score,
    ]
  );

  const handleNextQuestion = () => {
    if (
      settings.gameplayMode === 'voyage' &&
      voyageProgress?.dockedIsland &&
      !visitedIslands.includes(voyageProgress.dockedIsland.islandNumber)
    ) {
      playIslandDockFx();
      setDockedIslandModal(voyageProgress.dockedIsland);
      return;
    }
    advanceAfterQuestion();
  };

  const handleIslandMinigameComplete = (reward: IslandMinigameReward) => {
    const docked = dockedIslandModal;
    if (!docked) return;
    setVisitedIslands((prev) =>
      prev.includes(docked.islandNumber) ? prev : [...prev, docked.islandNumber]
    );
    setDockedIslandModal(null);

    if (reward.extraHint && reward.extraHint > 0) {
      setHintsRemaining((h) => h + reward.extraHint!);
    }
    if (reward.healHeart && settings.gameplayMode === 'survival') {
      setLivesLeft((prev) => Math.min(maxLivesSetting, prev + 1));
    }

    if (!reward.powerupId || !gamificationActive) {
      const nextScore = score + reward.bonusPoints;
      setScore(nextScore);
      const extras = [
        reward.extraHint ? `+${reward.extraHint} Petunjuk` : '',
        reward.healHeart && settings.gameplayMode === 'survival' ? '+1 Nyawa' : '',
      ]
        .filter(Boolean)
        .join(' · ');
      notify(
        `Berlabuh di ${reward.islandName}: +${reward.bonusPoints} poin ekspedisi${extras ? ` (${extras})` : ''}!`
      );
      advanceAfterQuestion(nextScore);
      return;
    }

    const grantRes = grantPowerupToSlots(powerupInventory, reward.powerupId);
    const totalBonus = reward.bonusPoints + grantRes.bonusPoints;
    const nextScore = score + totalBonus;
    setScore(nextScore);
    setPowerupInventory(grantRes.nextInventory);

    if (grantRes.bonusPoints > 0) {
      notify(
        `Berlabuh di ${reward.islandName}: +${totalBonus} poin (slot penuh dikonversi)!`
      );
    } else {
      const gainedSpec = getPowerupDisplaySpec(
        reward.powerupId,
        settings.gameplayMode
      );
      notify(
        `Berlabuh di ${reward.islandName}: Dapat ${gainedSpec.name} + ${reward.bonusPoints} poin!`
      );
    }

    advanceAfterQuestion(nextScore);
  };

  const handleActivatePowerup = (slotIdx: number) => {
    if (!gamificationActive) return;
    if (
      powerupUsedThisQuestion ||
      isFrozen ||
      feedback ||
      preCountdown !== null
    )
      return;
    const itemId = powerupInventory[slotIdx];
    const q = playDeck[currentQuestionIndex];
    if (!itemId || !q) return;

    const itemSpec = getPowerupDisplaySpec(itemId, settings.gameplayMode);

    if (itemId === 'FIFTY_FIFTY' && q.type !== 'MC' && q.type !== 'MS') {
      notify(`${itemSpec.name} hanya bisa dipakai pada soal pilihan ganda!`);
      return;
    }

    const nextInv = [...powerupInventory];
    nextInv[slotIdx] = null;
    setPowerupInventory(nextInv);
    setPowerupUsedThisQuestion(true);
    playPowerupFx();

    if (itemId === 'DOUBLE_SCORE') {
      setDoubleScoreActive(true);
      notify(`${itemSpec.name} aktif untuk soal ini!`);
    } else if (itemId === 'FIFTY_FIFTY') {
      const correctIndices = Array.isArray(q.answer)
        ? q.answer
        : typeof q.answer === 'number'
          ? [q.answer]
          : [];
      const wrongIndices = (q.options || [])
        .map((_, idx) => idx)
        .filter((idx) => !correctIndices.includes(idx));
      wrongIndices.sort(() => Math.random() - 0.5);
      setEliminatedIndices(wrongIndices.slice(0, 2));
      notify(`${itemSpec.name}: 2 opsi jawaban yang salah telah dihapus!`);
    } else if (itemId === 'SHIELD') {
      setImmuneQuestionsRemaining((prev) => Math.max(prev, 2));
      notify(`${itemSpec.name} aktif! Kamu kebal terhadap Debuff lawan.`);
    } else if (
      itemId === 'FREEZE_LEADER' ||
      itemId === 'GLITCH_SHUFFLE' ||
      itemId === 'TORNADO'
    ) {
      const target = pickSabotageTarget(activePlayers, leaderboard, deviceId);
      if (!target) {
        setScore((s) => s + 100);
        notify('Belum ada lawan aktif — kamu mendapat +100 poin bonus!');
      } else {
        sendSabotageToCloud({
          targetDeviceId: target.deviceId,
          targetName: target.name,
          attackerDeviceId: deviceId,
          attackerName: playerName,
          type: itemId,
          createdAt: Date.now(),
        });
        notify(`Debuff ${itemSpec.name} dikirim ke ${target.name}!`);
      }
    }
  };

  const handleSubmitRoomGate = () => {
    const res = parseClassGateInput(roomGateInput);
    if (!res.valid) {
      setRoomGateError(res.error || 'Masukkan kode kelas terlebih dahulu.');
      return;
    }
    setRoomGateError('');
    handleSwitchRoom(res.roomCode);
    setRoomGateUnlocked(true);
    notify(`Berhasil masuk kelas ${res.displayLabel}!`);
  };

  // Lobby actions
  const handleLobbyStart = () => {
    const effectiveLocked = hasPlayedThisDevice && !settings.allowReplay;
    const sessionEnded =
      sessionMode === 'ended' || isSessionTimeExpired(sessionState, settings);
    if (effectiveLocked || sessionMode === 'unconfigured' || sessionEnded) {
      if (sessionEnded) {
        notify('Sesi kuis telah berakhir. Lihat Leaderboard atau tunggu Admin membuka sesi baru.');
      }
      return;
    }
    const trimmed = playerName.trim();
    if (!trimmed) {
      setNameError('Silakan masukkan nama terlebih dahulu!');
      return;
    }
    const needsTeam =
      effectivePartMode === 'team' ||
      (effectivePartMode === 'either' && teamModeChoice === 'team');
    if (needsTeam && !teamName.trim()) {
      setNameError('Silakan masukkan nama tim / kru terlebih dahulu!');
      return;
    }
    setNameError('');

    if (sessionMode === 'live_waiting' || sessionMode === 'free_waiting') {
      setScreen('waiting');
      joinWaitingRoomCloud({
        deviceId,
        name: trimmed,
        teamName: resolvedTeamName || undefined,
        avatarId,
        joinedAt: Date.now(),
      });
    } else {
      startGameplay(trimmed, sessionMode, liveRunId);
    }
  };

  const handleSendWaitingReaction = useCallback(
    (reaction: string) => {
      const trimmed = playerName.trim();
      if (!trimmed) return;
      const existing = waitingPlayers.find((p) => p.deviceId === deviceId);
      joinWaitingRoomCloud({
        deviceId,
        name: trimmed,
        teamName: resolvedTeamName || undefined,
        avatarId,
        reaction,
        reactionAt: Date.now(),
        joinedAt: existing?.joinedAt || Date.now(),
      });
    },
    [avatarId, deviceId, playerName, resolvedTeamName, waitingPlayers]
  );

  const handleResumeProgress = () => {
    if (!recoverableProgress) return;
    if (sessionMode === 'ended' || isSessionTimeExpired(sessionState, settings)) {
      safeRemoveStorage(inProgressKey);
      setRecoverableProgress(null);
      notify('Sesi kuis telah diakhiri Admin atau waktunya sudah habis.');
      return;
    }
    autoFinishTriggeredRef.current = false;
    const deck = questions.length > 0 ? questions : DEFAULT_QUESTIONS;
    setPlayDeck(deck);
    const resumeIdx = Math.min(
      deck.length - 1,
      recoverableProgress.currentQuestionIndex +
        (recoverableProgress.playerHistory.length >
        recoverableProgress.currentQuestionIndex
          ? 1
          : 0)
    );
    setPlayerName(recoverableProgress.playerName);
    if (recoverableProgress.avatarId) {
      handleAvatarChange(recoverableProgress.avatarId);
    }
    if (recoverableProgress.teamName) {
      setTeamModeChoice('team');
      setTeamName(recoverableProgress.teamName);
    }
    const cloudRem = getSessionRemainingSeconds(sessionState, settings);
    const effectiveDurationMins =
      Number(
        sessionState.durationMinutes !== undefined
          ? sessionState.durationMinutes
          : settings.quizDurationMinutes
      ) || 0;
    if (cloudRem !== null && effectiveDurationMins > 0) {
      setTotalGlobalSeconds(Math.max(60, Math.round(effectiveDurationMins * 60)));
      setGlobalTimeLeft(cloudRem);
    } else if (
      typeof recoverableProgress.globalTimeLeftSeconds === 'number' &&
      recoverableProgress.globalTimeLeftSeconds > 0
    ) {
      const fullSecs = Math.max(
        recoverableProgress.globalTimeLeftSeconds,
        (settings.quizDurationMinutes || 0) * 60
      );
      setTotalGlobalSeconds(fullSecs);
      setGlobalTimeLeft(recoverableProgress.globalTimeLeftSeconds);
    }
    setVisitedIslands(recoverableProgress.visitedIslands || []);
    setLivesLeft(recoverableProgress.livesLeft ?? maxLivesSetting);
    setEliminated(false);
    setHintsRemaining(recoverableProgress.hintsRemaining ?? (settings.hintsPerGame ?? 2));
    setDamageDealt(recoverableProgress.damageDealt ?? 0);
    setBestStreakThisRun(recoverableProgress.bestStreak ?? recoverableProgress.currentStreak);
    setFeverConsecutiveStreak(recoverableProgress.currentStreak);
    setWagerByQuestion(recoverableProgress.wagerByQuestion || {});
    setScore(recoverableProgress.score);
    setCorrectCount(recoverableProgress.correctCount);
    setPlayerHistory(recoverableProgress.playerHistory);
    setPowerupInventory(recoverableProgress.powerupInventory);
    setCurrentStreak(recoverableProgress.currentStreak);
    setAwardedDebuffMilestones(recoverableProgress.awardedDebuffMilestones || []);
    setCurrentQuestionIndex(resumeIdx);
    setPreCountdown(null);
    setScreen('quiz');
    prepareQuestionView(
      resumeIdx,
      deck,
      recoverableProgress.glitchShuffleActiveForNext,
      recoverableProgress.powerupInventory,
      recoverableProgress.score,
      recoverableProgress.awardedDebuffMilestones || [],
      recoverableProgress.immuneQuestionsRemaining || 0
    );
    setRecoverableProgress(null);
    notify('Sesi sebelumnya dipulihkan!');
  };

  const handleDiscardProgress = () => {
    safeRemoveStorage(inProgressKey);
    setRecoverableProgress(null);
  };

  const handleSwitchRoom = (nextRoomRaw: string) => {
    const sanitized = sanitizeRoomCode(nextRoomRaw);
    const clean = sanitized === 'UMUM' || sanitized === 'DEFAULT' ? '' : sanitized;
    if (clean === roomCode) return;
    safeSetStorage(ROOM_CODE_STORAGE_KEY, clean);
    setRoomCode(clean);
    setLeaderboard([]);
    setWaitingPlayers([]);
    setActivePlayers([]);
    autoFinishTriggeredRef.current = false;
    setSessionState({ mode: 'unconfigured', runId: 'default', updatedAt: 0 });
    setSessionRemainingSeconds(null);
    const nextScope = clean || 'default';
    const compactParam = readInitialCompactParam();
    const localSettingsRaw = safeGetStorage(SETTINGS_STORAGE_KEY_PREFIX + nextScope);
    if (localSettingsRaw) {
      try {
        const parsedCfg = JSON.parse(localSettingsRaw) as Partial<QuizSettings>;
        setSettings({
          ...DEFAULT_QUIZ_SETTINGS,
          ...parsedCfg,
          compactMode: compactParam || Boolean(parsedCfg.compactMode),
        });
      } catch {
        setSettings({ ...DEFAULT_QUIZ_SETTINGS, compactMode: compactParam });
      }
    } else {
      setSettings({ ...DEFAULT_QUIZ_SETTINGS, compactMode: compactParam });
    }
    const localRecRaw = safeGetStorage(`quiz_completed_record_${nextScope}_${deviceId}`);
    if (localRecRaw) {
      try {
        setSavedRecord(JSON.parse(localRecRaw) as PlayerRecord);
      } catch {
        setSavedRecord(null);
      }
    } else {
      setSavedRecord(null);
    }
    const localProgRaw = safeGetStorage(`${IN_PROGRESS_KEY_PREFIX}${nextScope}_${deviceId}`);
    if (localProgRaw) {
      try {
        const parsedProg = JSON.parse(localProgRaw) as InProgressState;
        if (
          parsedProg &&
          parsedProg.playerName &&
          Date.now() - (parsedProg.savedAt || 0) < 30 * 60 * 1000
        ) {
          setRecoverableProgress(parsedProg);
        } else {
          setRecoverableProgress(null);
        }
      } catch {
        setRecoverableProgress(null);
      }
    } else {
      setRecoverableProgress(null);
    }
    const localQRaw = safeGetStorage(CUSTOM_QUESTIONS_STORAGE_KEY_PREFIX + nextScope);
    if (localQRaw) {
      try {
        const parsed = JSON.parse(localQRaw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setQuestions(parsed);
          return;
        }
      } catch {
        // ignore
      }
    }
    setQuestions(DEFAULT_QUESTIONS);
  };

  const handleUpdateSettings = (next: QuizSettings) => {
    setSettings(next);
    safeSetStorage(
      SETTINGS_STORAGE_KEY_PREFIX + storageScope,
      JSON.stringify(next)
    );
    saveQuizSettingsToCloud(next);

    if (
      next.quizDurationMinutes !== settings.quizDurationMinutes &&
      (sessionMode === 'free' || sessionMode === 'live_started')
    ) {
      const newMins = Math.max(0, Math.floor(Number(next.quizDurationMinutes) || 0));
      const anchor = sessionState.startedAt || Date.now();
      const updatedSession: SessionState = {
        ...sessionState,
        durationMinutes: newMins,
        updatedAt: Date.now(),
      };
      if (newMins > 0) {
        updatedSession.endsAt = anchor + newMins * 60_000;
      } else {
        delete updatedSession.endsAt;
      }
      setSessionState(updatedSession);
      saveSessionStateToCloud(updatedSession);
    }
  };

  // Admin handlers
  const handleEndSession = () => {
    const now = Date.now();
    const endedState: SessionState = {
      ...sessionState,
      mode: 'ended',
      endedAt: now,
      updatedAt: now,
    };
    setSessionState(endedState);
    saveSessionStateToCloud(endedState);
    archiveCurrentClassToGallery(endedState, leaderboard);
    notify(
      'Sesi kuis diakhiri Admin! Hasil peserta dikumpulkan ke leaderboard & Galeri Kelas.'
    );
  };

  const handleSetSessionMode = (newMode: SessionMode) => {
    if (newMode === 'ended') {
      handleEndSession();
      return;
    }
    if (sessionMode === 'ended') {
      notify('Sesi sudah diakhiri. Klik Reset Mode terlebih dahulu untuk membuka sesi baru.');
      return;
    }

    const flags = getSessionLockFlags(
      sessionMode,
      waitingPlayers,
      activePlayers,
      leaderboard
    );
    if (
      (newMode === 'free_waiting' || newMode === 'free') &&
      flags.isFreeLockedOut
    ) {
      notify('Mode Bebas terkunci karena sesi Live sudah berjalan/memiliki peserta!');
      return;
    }
    if (
      (newMode === 'live_waiting' || newMode === 'live_started') &&
      flags.isLiveLockedOut
    ) {
      notify('Mode Live terkunci karena sudah ada peserta di Mode Bebas!');
      return;
    }

    const now = Date.now();
    const nextRunId =
      newMode === 'live_started'
        ? `LIVE-${now}`
        : newMode === 'free'
          ? `FREE-${now}`
          : liveRunId;

    const nextState: SessionState =
      newMode === 'free' || newMode === 'live_started'
        ? createStartedSessionState(
            newMode,
            nextRunId,
            settings.quizDurationMinutes,
            now
          )
        : {
            mode: newMode,
            runId: nextRunId,
            updatedAt: now,
          };

    if (newMode === 'live_started' && settings.hostPaced) {
      nextState.hostPaced = true;
      nextState.syncQuestionIndex = 0;
      nextState.syncPhase = 'question';
      nextState.syncQuestionStartedAt = now;
    }

    if (
      (newMode === 'live_started' || newMode === 'free') &&
      settings.gameplayMode === 'boss_raid'
    ) {
      const initialBoss = createInitialBossState(
        nextRunId,
        settings.bossPresetId || 'naga_basuki',
        Math.max(1, waitingPlayers.length + activePlayers.length),
        questions.length,
        now
      );
      setBossState(initialBoss);
      void initBossRaidStateToCloud(initialBoss);
    }

    setSessionState(nextState);
    saveSessionStateToCloud(nextState);
    const msgs: Record<SessionMode, string> = {
      unconfigured: 'Mode dikembalikan ke Menunggu Admin.',
      free_waiting: 'Mode Bebas disiapkan! Tekan Mulai Kuis Sekarang saat siap.',
      free:
        settings.quizDurationMinutes > 0
          ? `Mode Bebas DIMULAI (${settings.quizDurationMinutes} menit)!`
          : 'Mode Bebas DIMULAI! Peserta dapat mengerjakan kuis sekarang.',
      live_waiting: 'Mode Live disiapkan & Ruang Tunggu dibuka!',
      live_started:
        settings.hostPaced
          ? 'Kuis Live Serentak (Dikontrol Host) DIMULAI!'
          : settings.quizDurationMinutes > 0
            ? `Kuis Live DIMULAI serentak (${settings.quizDurationMinutes} menit)!`
            : 'Kuis Live DIMULAI serentak!',
      ended: 'Sesi kuis diakhiri Admin.',
    };
    notify(msgs[newMode]);
  };

  const handleHostRevealAnswer = () => {
    if (!sessionState.hostPaced || !isLiveSessionMode(sessionMode)) return;
    const updated: SessionState = {
      ...sessionState,
      syncPhase: 'reveal',
      updatedAt: Date.now(),
    };
    setSessionState(updated);
    void saveSessionStateToCloud(updated);
    notify(`Pembahasan Soal #${(sessionState.syncQuestionIndex ?? 0) + 1} dibuka untuk semua peserta!`);
  };

  const handleHostNextQuestion = () => {
    if (!sessionState.hostPaced || !isLiveSessionMode(sessionMode)) return;
    const totalDeckLen = Math.max(
      1,
      settings.questionLimit > 0
        ? Math.min(settings.questionLimit, questions.length)
        : questions.length
    );
    const nextIdx = (sessionState.syncQuestionIndex ?? 0) + 1;
    if (nextIdx >= totalDeckLen) {
      handleEndSession();
      return;
    }
    const now = Date.now();
    const updated: SessionState = {
      ...sessionState,
      syncQuestionIndex: nextIdx,
      syncPhase: 'question',
      syncQuestionStartedAt: now,
      updatedAt: now,
    };
    setSessionState(updated);
    void saveSessionStateToCloud(updated);
    notify(`Lanjut serentak ke Soal #${nextIdx + 1}!`);
  };

  const handleResetSessionMode = (alsoResetLeaderboard: boolean = true) => {
    if (leaderboard.length > 0) {
      archiveCurrentClassToGallery(sessionState, leaderboard);
    }
    const resetRunId = `reset-${Date.now()}`;
    const resetState: SessionState = {
      mode: 'unconfigured',
      runId: resetRunId,
      updatedAt: Date.now(),
    };
    autoFinishTriggeredRef.current = false;
    setSessionState(resetState);
    setSessionRemainingSeconds(null);
    setBossState(null);
    setLiveReactions([]);
    saveSessionStateToCloud(resetState);
    clearActiveSessionPlayersCloud();

    if (alsoResetLeaderboard) {
      safeRemoveStorage(completedRecordKey);
      if (!roomCode) safeRemoveStorage('quiz_completed_record_' + deviceId);
      setSavedRecord(null);
      setLeaderboard([]);
      resetCloudLeaderboard();
      notify('Mode sesi & leaderboard direset ke Menunggu Admin.');
    } else {
      notify('Mode sesi dikembalikan ke Menunggu Admin (leaderboard dipertahankan).');
    }
  };

  const syncQuestions = (nextList: Question[]) => {
    setQuestions(nextList);
    safeSetStorage(
      CUSTOM_QUESTIONS_STORAGE_KEY_PREFIX + storageScope,
      JSON.stringify(nextList)
    );
    saveQuestionsToCloud(nextList);
  };

  const handleSaveQuestion = (editIndex: number, q: Question) => {
    const next = [...questions];
    if (editIndex >= 0) next[editIndex] = q;
    else next.push(q);
    syncQuestions(next);
    notify(
      editIndex >= 0
        ? `Soal #${editIndex + 1} diperbarui!`
        : 'Soal baru berhasil ditambahkan!'
    );
  };

  const handleDeleteQuestion = (idx: number) => {
    if (questions.length <= 1) {
      notify('Minimal harus tersisa 1 soal di dalam kuis!');
      return;
    }
    const next = questions.filter((_, i) => i !== idx);
    syncQuestions(next);
    notify('Soal berhasil dihapus.');
  };

  const handleResetDefaultQuestions = () => {
    syncQuestions(DEFAULT_QUESTIONS);
    notify('30 soal default berhasil dimuat ulang!');
  };

  const handleImportQuestions = (
    imported: Question[],
    mode: 'append' | 'replace'
  ) => {
    if (imported.length === 0) return;
    const next = mode === 'replace' ? imported : [...questions, ...imported];
    syncQuestions(next);
    notify(
      mode === 'replace'
        ? `Bank soal diganti dengan ${imported.length} soal hasil impor!`
        : `${imported.length} soal hasil impor berhasil ditambahkan (Total ${next.length} soal)!`
    );
  };

  const handleDeleteParticipant = (target: PlayerRecord) => {
    const targetId = target.deviceId || target.id;
    setLeaderboard((prev) =>
      prev.filter((p) => (p.deviceId || p.id) !== targetId)
    );
    if (targetId === deviceId) {
      safeRemoveStorage(completedRecordKey);
      if (!roomCode) safeRemoveStorage('quiz_completed_record_' + deviceId);
      setSavedRecord(null);
    }
    deleteSingleParticipantFromCloud(targetId);
    notify(`Data & kunci perangkat untuk ${target.name} berhasil dihapus.`);
  };

  const handleResetAllLeaderboard = () => {
    safeRemoveStorage(completedRecordKey);
    if (!roomCode) safeRemoveStorage('quiz_completed_record_' + deviceId);
    setSavedRecord(null);
    setLeaderboard([]);
    resetCloudLeaderboard();
    notify('Seluruh skor peserta & kunci perangkat berhasil direset.');
  };

  const handleVerifyAdminPin = () => {
    const validPin = settings.adminPin || DEFAULT_QUIZ_SETTINGS.adminPin;
    if (adminPinInput.trim() === validPin) {
      playPopClickFx();
      setAdminModalOpen(false);
      setAdminPinError(false);
      setScreen('admin');
    } else {
      playWrongFx();
      setAdminPinError(true);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    setAuthError('');
    try {
      const profile = await signInWithGooglePopup(roomCode);
      setAuthUser(profile);
      setGuestMode(false);
      setPlayerName((prev) =>
        prev.trim() ? prev : (profile.displayName || '').slice(0, 20)
      );
      if (profile.defaultAvatarId) {
        syncedAuthUidRef.current = profile.uid;
        handleAvatarChange(profile.defaultAvatarId);
      }
      setScreen('lobby');
      notify(`Masuk sebagai ${profile.displayName}`);
    } catch (error) {
      setAuthError(mapAuthErrorMessage(error));
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleAnonymousSignIn = async () => {
    setIsSigningInAnonymous(true);
    setAuthError('');
    try {
      const profile = await signInAnonymouslyCloud();
      setAuthUser(profile);
      setGuestMode(false);
      setScreen('lobby');
      notify('Masuk sebagai Tamu Cloud');
    } catch (error) {
      setAuthError(mapAuthErrorMessage(error));
    } finally {
      setIsSigningInAnonymous(false);
    }
  };

  const handleContinueAsGuest = () => {
    setAuthError('');
    setGuestMode(true);
    setScreen('lobby');
  };

  const handleLogout = async () => {
    try {
      await signOutFirebase();
    } catch {
      // ignore
    }
    setAuthUser(null);
    setOwnedRooms([]);
    setQuestionPacks([]);
    setUserQuizHistory([]);
    setActiveRoomMeta(null);
    setGuestMode(false);
    setAdminModalOpen(false);
    setScreen('login');
    notify('Berhasil keluar dari sesi.');
  };

  const handleSaveUserProfile = async (updates: {
    displayName: string;
    institution: string;
    bio: string;
    defaultAvatarId: string;
  }): Promise<boolean> => {
    if (!isVerifiedAccountUser(authUser)) return false;
    const nextProfile: AuthUserProfile = {
      ...authUser,
      displayName: updates.displayName.trim().slice(0, 80) || authUser.displayName,
      institution: updates.institution.trim().slice(0, 80) || undefined,
      bio: updates.bio.trim().slice(0, 160) || undefined,
      defaultAvatarId: updates.defaultAvatarId || DEFAULT_AVATAR_ID,
    };
    const ok = await upsertUserProfileToCloud(nextProfile, roomCode);
    if (ok) {
      setAuthUser(nextProfile);
      setPlayerName(nextProfile.displayName.slice(0, 20));
      handleAvatarChange(nextProfile.defaultAvatarId || DEFAULT_AVATAR_ID);
      notify('Profil akun berhasil diperbarui & disinkronkan!');
    } else {
      notify('Gagal menyimpan profil ke Cloud. Periksa koneksi internetmu.');
    }
    return ok;
  };

  const handleDeleteUserHistoryEntry = async (recordId: string) => {
    const ok = await deleteUserQuizHistoryCloud(recordId);
    if (ok) {
      setUserQuizHistory((prev) => prev.filter((item) => item.id !== recordId));
      notify('Riwayat kuis berhasil dihapus dari akun.');
    } else {
      notify('Gagal menghapus riwayat kuis.');
    }
  };

  const handleCreateOwnedRoom = async (params: CreateOwnedRoomParams) => {
    const res = await createOwnedRoomCloud(params);
    if (res.ok && res.room) {
      setOwnedRooms((prev) => [
        res.room!,
        ...prev.filter((r) => r.roomCode !== res.room!.roomCode),
      ]);
      notify(`Kelas #${res.room.roomCode} berhasil dibuat! Kamu menjadi Admin kelas ini.`);
    }
    return res;
  };

  const handleUpdateOwnedRoom = async (
    room: OwnedRoom,
    updates: { title: string; description?: string; gameplayMode: GameplayMode }
  ): Promise<boolean> => {
    const ok = await updateOwnedRoomCloud(room, updates);
    if (ok) {
      setOwnedRooms((prev) =>
        prev.map((r) =>
          r.roomCode === room.roomCode
            ? { ...r, ...updates, updatedAt: Date.now() }
            : r
        )
      );
      if (sanitizeRoomCode(roomCode) === sanitizeRoomCode(room.roomCode)) {
        setSettings((prev) => ({ ...prev, gameplayMode: updates.gameplayMode }));
      }
      notify(`Pengaturan kelas #${room.roomCode} diperbarui.`);
    } else {
      notify('Gagal memperbarui info kelas.');
    }
    return ok;
  };

  const handleDeleteOwnedRoom = async (targetRoomCode: string): Promise<boolean> => {
    const cleanTarget = sanitizeRoomCode(targetRoomCode);
    const ok = await deleteOwnedRoomCloud(cleanTarget);
    if (ok) {
      setOwnedRooms((prev) => prev.filter((r) => r.roomCode !== cleanTarget));
      if (sanitizeRoomCode(roomCode) === cleanTarget) {
        handleSwitchRoom('');
      }
      notify(`Kelas #${cleanTarget} telah dihapus.`);
    } else {
      notify('Gagal menghapus kelas.');
    }
    return ok;
  };

  const handleApplyPackToRoom = async (
    targetRoomCode: string,
    items: Question[]
  ): Promise<boolean> => {
    const cleanTarget = sanitizeRoomCode(targetRoomCode);
    const ok = await applyQuestionPackToRoomCloud(cleanTarget, items);
    if (ok) {
      safeSetStorage(
        CUSTOM_QUESTIONS_STORAGE_KEY_PREFIX + cleanTarget,
        JSON.stringify(items)
      );
      if (sanitizeRoomCode(roomCode) === cleanTarget) {
        setQuestions(items);
      }
      setOwnedRooms((prev) =>
        prev.map((r) =>
          r.roomCode === cleanTarget
            ? { ...r, questionCount: items.length, updatedAt: Date.now() }
            : r
        )
      );
    }
    return ok;
  };

  const activeQuestion = playDeck[currentQuestionIndex] || playDeck[0];
  const showTopNav =
    screen !== 'login' && screen !== 'quiz' && screen !== 'waiting';
  const useWideWorkspace =
    screen === 'login' ||
    screen === 'lobby' ||
    screen === 'my_classes' ||
    screen === 'question_banks' ||
    screen === 'gallery' ||
    screen === 'profile' ||
    screen === 'admin';

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`relative min-h-screen overflow-x-hidden bg-[#F8FAFC] dark:bg-[#0B0F26] text-slate-900 dark:text-slate-100 flex flex-col items-center justify-start transition-colors duration-200 ${
          showTopNav
            ? 'pb-20'
            : 'px-3 pb-20 ' + (settings.compactMode ? 'pt-2 sm:p-4' : 'pt-4 sm:p-6')
        }`}
      >
        {/* Subtle Hybrid Nusantara Ambient Horizon */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 overflow-hidden z-0"
        >
          <div className="absolute -top-36 -right-28 w-[420px] h-[420px] rounded-full bg-emerald-200/45 dark:bg-emerald-500/[0.08] blur-3xl" />
          <div className="absolute top-1/3 -left-36 w-[380px] h-[380px] rounded-full bg-amber-100/55 dark:bg-indigo-600/[0.12] blur-3xl" />
          <div className="hidden dark:block absolute -bottom-32 right-1/4 w-[360px] h-[360px] rounded-full bg-sky-500/[0.07] blur-3xl" />
        </div>

        {showTopNav && (
          <TopNavBar
            activeScreen={screen}
            authUser={authUser}
            ownedRoomsCount={ownedRooms.length}
            questionPacksCount={questionPacks.length}
            galleryCount={completedClasses.length}
            isMuted={isMuted}
            onToggleMute={handleToggleMute}
            themeMode={themeMode}
            onToggleTheme={handleToggleTheme}
            onNavigate={(nextScreen) => {
              setShowConfetti(false);
              setScreen(nextScreen);
            }}
            onOpenLogin={() => {
              setAuthError('');
              setScreen('login');
            }}
            onLogout={handleLogout}
          />
        )}

        <main
          className={`relative z-10 w-full mx-auto min-w-0 ${
            useWideWorkspace ? 'max-w-6xl' : 'max-w-4xl'
          } ${
            showTopNav
              ? `px-3 pb-20 sm:pb-12 ${settings.compactMode ? 'pt-3 sm:px-4 sm:pt-4' : 'pt-4 sm:px-6 sm:pt-6'}`
              : ''
          }`}
        >
          {screen === 'login' && (
            <LoginScreen
              authReady={authReady}
              isSigningIn={isSigningIn}
              isSigningInAnonymous={isSigningInAnonymous}
              authError={authError}
              canReturnToGuestLobby={guestMode || Boolean(authUser?.isAnonymous)}
              isMuted={isMuted}
              onToggleMute={handleToggleMute}
              themeMode={themeMode}
              onToggleTheme={handleToggleTheme}
              onSignInWithGoogle={handleGoogleSignIn}
              onSignInAnonymously={handleAnonymousSignIn}
              onContinueAsGuest={handleContinueAsGuest}
              onBackToLobby={() => setScreen('lobby')}
            />
          )}

          {screen === 'lobby' && (
            <LobbyScreen
              questions={questions}
              sessionMode={sessionMode}
              sessionState={sessionState}
              sessionRemainingSeconds={sessionRemainingSeconds}
              settings={settings}
              roomCode={roomCode}
              activeRoomMeta={activeRoomMeta}
              roomGateUnlocked={roomGateUnlocked}
              roomGateInput={roomGateInput}
              roomGateError={roomGateError}
              waitingPlayers={waitingPlayers}
              activePlayers={activePlayers}
              playerName={playerName}
              avatarId={avatarId}
              teamModeChoice={teamModeChoice}
              teamName={teamName}
              nameError={nameError}
              hasPlayedThisDevice={hasPlayedThisDevice}
              savedPlayerRecord={savedRecord}
              leaderboardCount={leaderboard.length}
              recoverableProgress={recoverableProgress}
              onRoomGateInputChange={(v) => {
                setRoomGateInput(v);
                if (roomGateError) setRoomGateError('');
              }}
              onSubmitRoomGate={handleSubmitRoomGate}
              onOpenRoomModal={() => {
                setRoomInputDraft(roomCode);
                setRoomModalOpen(true);
              }}
              onPlayerNameChange={(v) => {
                setPlayerName(v);
                if (nameError) setNameError('');
              }}
              onAvatarChange={handleAvatarChange}
              onTeamModeChoiceChange={(mode) => {
                setTeamModeChoice(mode);
                if (nameError) setNameError('');
              }}
              onTeamNameChange={(v) => {
                setTeamName(v);
                if (nameError) setNameError('');
              }}
              onStartClick={handleLobbyStart}
              onResumeProgress={handleResumeProgress}
              onDiscardProgress={handleDiscardProgress}
              onOpenLeaderboard={() => {
                setShowConfetti(false);
                setScreen('leaderboard');
              }}
              completedClasses={completedClasses}
              onOpenGallery={() => {
                setShowConfetti(false);
                setScreen('gallery');
              }}
              onSelectCompletedClassRoom={(targetRoom) => {
                handleSwitchRoom(targetRoom);
                setRoomGateUnlocked(true);
                setScreen('lobby');
                notify(
                  `Masuk ke kelas ${targetRoom ? `#${targetRoom}` : 'Umum'}`
                );
              }}
            />
          )}

          {screen === 'my_classes' && (
            <MyClassesScreen
              authUser={authUser}
              ownedRooms={ownedRooms}
              questionPacks={questionPacks}
              quizHistory={userQuizHistory}
              activeRoomCode={roomCode}
              onOpenLogin={() => {
                setAuthError('');
                setScreen('login');
              }}
              onJoinRoom={(targetRoom) => {
                handleSwitchRoom(targetRoom);
                setRoomGateUnlocked(true);
                setScreen('lobby');
                notify(
                  `Masuk ke kelas ${targetRoom ? `#${targetRoom}` : 'Umum'}`
                );
              }}
              onManageRoomAdmin={(targetRoom) => {
                handleSwitchRoom(targetRoom);
                setRoomGateUnlocked(true);
                setScreen('admin');
                notify(`Membuka Dashboard Admin untuk #${targetRoom}`);
              }}
              onCreateRoom={handleCreateOwnedRoom}
              onUpdateRoom={handleUpdateOwnedRoom}
              onDeleteRoom={handleDeleteOwnedRoom}
              onCheckRoomAvailability={checkRoomAvailabilityCloud}
              onNotify={notify}
            />
          )}

          {screen === 'question_banks' && (
            <QuestionBankScreen
              authUser={authUser}
              questionPacks={questionPacks}
              ownedRooms={ownedRooms}
              onOpenLogin={() => {
                setAuthError('');
                setScreen('login');
              }}
              onSavePack={saveQuestionPackCloud}
              onDeletePack={deleteQuestionPackCloud}
              onToggleSharePack={toggleShareQuestionPackCloud}
              onFetchSharedPack={fetchSharedPackByCodeCloud}
              onApplyPackToRoom={handleApplyPackToRoom}
              onNavigateToClasses={() => setScreen('my_classes')}
              onNotify={notify}
            />
          )}

          {screen === 'profile' && (
            <ProfileScreen
              authUser={authUser}
              avatarId={avatarId}
              ownedRooms={ownedRooms}
              questionPacks={questionPacks}
              quizHistory={userQuizHistory}
              localSavedRecord={savedRecord}
              localRoomCode={roomCode}
              localBadges={localProgression.badges}
              localLifetimeStats={localProgression.lifetimeStats}
              onSaveProfile={handleSaveUserProfile}
              onDeleteHistoryEntry={handleDeleteUserHistoryEntry}
              onOpenLogin={() => {
                setAuthError('');
                setScreen('login');
              }}
              onNavigate={(nextScreen) => setScreen(nextScreen)}
              onNotify={notify}
            />
          )}

          {screen === 'gallery' && (
            <ClassGalleryScreen
              completedClasses={completedClasses}
              currentRoomCode={roomCode}
              onBack={() => setScreen('lobby')}
              onOpenRoom={(targetRoom) => {
                handleSwitchRoom(targetRoom);
                setRoomGateUnlocked(true);
                setScreen('lobby');
                notify(
                  `Masuk ke kelas ${targetRoom ? `#${targetRoom}` : 'Umum'}`
                );
              }}
            />
          )}

          {screen === 'waiting' && (
            <WaitingRoomScreen
              playerName={playerName}
              avatarId={avatarId}
              teamName={resolvedTeamName || undefined}
              roomCode={roomCode}
              sessionMode={sessionMode}
              sessionState={sessionState}
              quizDurationMinutes={settings.quizDurationMinutes}
              gameplayMode={settings.gameplayMode}
              deviceId={deviceId}
              waitingPlayers={waitingPlayers}
              showLiveLeaderboardToPlayers={settings.showLiveLeaderboardToPlayers}
              onOpenLiveLeaderboard={() => setLiveLbModalOpen(true)}
              onSendReaction={handleSendWaitingReaction}
              isMuted={isMuted}
              onToggleMute={handleToggleMute}
              themeMode={themeMode}
              onToggleTheme={handleToggleTheme}
              onLeave={() => {
                leaveWaitingRoomCloud(deviceId);
                setScreen('lobby');
              }}
            />
          )}

          {screen === 'quiz' && activeQuestion && (
            <div className="relative">
              {preCountdown !== null && (
                <div
                  role="status"
                  aria-live="assertive"
                  className="fixed inset-0 bg-slate-900/75 dark:bg-[#0B0F26]/85 backdrop-blur-sm z-50 flex flex-col items-center justify-center p-6 text-center"
                >
                  <div className="text-xs font-bold uppercase tracking-widest text-amber-300 mb-3">
                    Bersiap Memulai Kuis
                  </div>
                  <div
                    key={preCountdown}
                    className="anim-countdown-pop w-28 h-28 rounded-3xl bg-amber-400 text-slate-950 font-mono-num font-extrabold text-6xl flex items-center justify-center arcade-btn-amber"
                  >
                    {preCountdown}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPreCountdown(null);
                      playCountdownGoFx();
                    }}
                    className="mt-6 text-xs text-slate-200 hover:text-white underline cursor-pointer"
                  >
                    Lewati Hitung Mundur
                  </button>
                </div>
              )}

              <QuizScreen
                question={activeQuestion}
                questionIndex={currentQuestionIndex}
                totalQuestions={playDeck.length}
                answeredCount={playerHistory.length}
                playerName={playerName || 'Peserta'}
                score={score}
                correctCount={correctCount}
                timeLeft={timeLeft}
                effectiveQuestionTime={getEffectiveQuestionTime(
                  activeQuestion,
                  isBlitzQuestion(currentQuestionIndex, playDeck.length, activeQuestion, settings)
                )}
                isGlobalTimer={isGlobalTimer}
                globalTimeLeft={globalTimeLeft}
                totalGlobalSeconds={totalGlobalSeconds}
                gameplayMode={settings.gameplayMode}
                voyageProgress={voyageProgress}
                bossState={bossState}
                bossPresetId={settings.bossPresetId || 'naga_basuki'}
                damageDealt={damageDealt}
                livesLeft={livesLeft}
                maxLives={maxLivesSetting}
                eliminated={eliminated}
                feverState={feverState}
                hintsRemaining={hintsRemaining}
                revealedHint={revealedHint}
                onUseHint={handleUseHint}
                isBlitz={isBlitzQuestion(
                  currentQuestionIndex,
                  playDeck.length,
                  activeQuestion,
                  settings
                )}
                isWagerRound={isCurrentWagerRound}
                wagerLockedAmount={currentWagerLocked}
                wagerOptions={computeWagerOptions(score)}
                onSelectWager={handleSelectWager}
                hostPaced={Boolean(
                  settings.hostPaced &&
                    sessionState.hostPaced &&
                    isLiveSessionMode(sessionMode)
                )}
                syncPhase={sessionState.syncPhase || 'question'}
                liveReactions={liveReactions}
                onSendLiveReaction={handleSendLiveReaction}
                onExitSpectatorToLeaderboard={() => finishQuiz()}
                teamName={resolvedTeamName || undefined}
                avatarId={avatarId}
                sabotageTarget={pickSabotageTarget(
                  activePlayers,
                  leaderboard,
                  deviceId
                )}
                activePlayers={activePlayers}
                selfDeviceId={deviceId}
                showLiveLeaderboardToPlayers={settings.showLiveLeaderboardToPlayers}
                onOpenLiveLeaderboard={() => setLiveLbModalOpen(true)}
                gamificationEnabled={gamificationActive}
                enabledPowerups={enabledPowerups}
                streakEnabled={streakEnabled}
                milestoneDropsEnabled={milestoneDropsEnabled}
                currentStreak={currentStreak}
                compactMode={settings.compactMode}
                powerupInventory={powerupInventory}
                powerupUsedThisQuestion={powerupUsedThisQuestion}
                doubleScoreActive={doubleScoreActive}
                immuneQuestionsRemaining={immuneQuestionsRemaining}
                isFrozen={isFrozen}
                freezeCountdown={freezeCountdown}
                freezeAttackerName={freezeAttackerName}
                tornadoCountdown={tornadoCountdown}
                tornadoAttackerName={tornadoAttackerName}
                optionOrder={optionOrder}
                eliminatedIndices={eliminatedIndices}
                selectedSingleIndex={selectedSingleIndex}
                selectedMultipleIndices={selectedMultipleIndices}
                textAnswer={textAnswer}
                orderSelection={orderSelection}
                onMoveOrderItem={handleMoveOrderItem}
                matchSelection={matchSelection}
                matchRightOrder={matchRightOrder}
                onAssignMatchPair={handleAssignMatchPair}
                glitchShake={glitchShake}
                feedback={feedback}
                suppressFeedbackPopup={Boolean(dockedIslandModal || liveLbModalOpen)}
                isMuted={isMuted}
                onToggleMute={handleToggleMute}
                themeMode={themeMode}
                onToggleTheme={handleToggleTheme}
                onSelectSingle={handleSelectSingle}
                onToggleMultiple={handleToggleMultiple}
                onTextAnswerChange={setTextAnswer}
                onSubmitComplex={handleSubmitComplex}
                onNextQuestion={handleNextQuestion}
                onActivatePowerup={handleActivatePowerup}
              />

              {dockedIslandModal && (
                <IslandMinigameModal
                  island={dockedIslandModal}
                  gameplayMode={settings.gameplayMode}
                  gamificationEnabled={gamificationActive}
                  enabledPowerups={enabledPowerups}
                  onComplete={handleIslandMinigameComplete}
                />
              )}
            </div>
          )}

          {screen === 'leaderboard' && (
            <LeaderboardScreen
              deviceId={deviceId}
              totalQuestions={playDeck.length || questions.length}
              leaderboard={leaderboard}
              activePlayers={activePlayers}
              playerResult={savedRecord}
              roomCode={roomCode}
              gameplayMode={settings.gameplayMode}
              bossState={bossState}
              allowReplay={
                settings.allowReplay &&
                (sessionMode === 'free' || sessionMode === 'live_started') &&
                !isSessionTimeExpired(sessionState, settings)
              }
              showConfetti={showConfetti}
              isMuted={isMuted}
              onToggleMute={handleToggleMute}
              onRefresh={async () => {
                const fresh = await fetchCloudLeaderboardOnce();
                if (fresh) setLeaderboard(fresh);
              }}
              onReplay={() => {
                setShowConfetti(false);
                if (playerName.trim()) {
                  startGameplay(playerName.trim(), sessionMode, liveRunId);
                } else {
                  setScreen('lobby');
                }
              }}
              onBackToLobby={() => {
                setShowConfetti(false);
                setScreen('lobby');
              }}
            />
          )}

          {screen === 'admin' && (
            <AdminDashboard
              questions={questions}
              leaderboard={leaderboard}
              sessionMode={sessionMode}
              sessionState={sessionState}
              sessionRemainingSeconds={sessionRemainingSeconds}
              settings={settings}
              roomCode={roomCode}
              waitingPlayers={waitingPlayers}
              activePlayers={activePlayers}
              bossState={bossState}
              liveReactions={liveReactions}
              onHostRevealAnswer={handleHostRevealAnswer}
              onHostNextQuestion={handleHostNextQuestion}
              onSetSessionMode={handleSetSessionMode}
              onEndSession={handleEndSession}
              onResetSessionMode={handleResetSessionMode}
              onUpdateSettings={handleUpdateSettings}
              onSwitchRoom={handleSwitchRoom}
              onResetDefaultQuestions={handleResetDefaultQuestions}
              onImportQuestions={handleImportQuestions}
              onSaveQuestion={handleSaveQuestion}
              onDeleteQuestion={handleDeleteQuestion}
              onDeleteParticipant={handleDeleteParticipant}
              onResetAllLeaderboard={handleResetAllLeaderboard}
              onClose={() => {
                setRoomGateUnlocked(true);
                setScreen('lobby');
              }}
              onNotify={notify}
            />
          )}
        </main>

        {/* Bottom Floating Status & Admin Access */}
        {screen !== 'login' && screen !== 'quiz' && (
          <div className="fixed bottom-3 right-3 sm:bottom-4 sm:right-4 flex items-center gap-2 z-40">
            <div className="bg-white/95 dark:bg-[#131A3A]/95 text-slate-700 dark:text-slate-300 text-[11px] font-medium px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#253059] flex items-center gap-1.5 shadow-sm dark:shadow-lg backdrop-blur-sm">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  cloudStatus === 'connected'
                    ? 'bg-emerald-500 dark:bg-emerald-400'
                    : cloudStatus === 'error'
                      ? 'bg-rose-500'
                      : 'bg-amber-500 dark:bg-amber-400'
                }`}
              />
              <span className="truncate">{cloudLabel}</span>
            </div>

            {screen !== 'admin' && (
              <button
                type="button"
                data-testid="floating-admin-btn"
                onClick={() => {
                  playPopClickFx();
                  if (canDirectAdmin) {
                    setRoomGateUnlocked(true);
                    setScreen('admin');
                    notify(
                      `Membuka Dashboard Admin ${roomCode ? `#${roomCode}` : 'Umum'} (Pemilik / Admin)`
                    );
                    return;
                  }
                  setAdminPinInput('');
                  setAdminPinError(false);
                  setAdminModalOpen(true);
                }}
                className="bg-white/95 dark:bg-[#131A3A]/95 hover:bg-slate-100 dark:hover:bg-[#1B244E] text-slate-900 dark:text-slate-100 text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#253059] inline-flex items-center gap-1.5 shadow-sm dark:shadow-lg cursor-pointer backdrop-blur-sm transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>{canDirectAdmin ? 'Kelola Kelas' : 'Admin'}</span>
              </button>
            )}
          </div>
        )}

        {/* Modal Ganti Kode Ruangan (Dari Lobby) */}
        {roomModalOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="room-modal-title"
            className="fixed inset-0 bg-slate-900/50 dark:bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <div className="bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-2xl p-6 max-w-sm w-full shadow-2xl text-center relative">
              <button
                type="button"
                aria-label="Tutup modal ruangan"
                onClick={() => setRoomModalOpen(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="w-12 h-12 rounded-xl bg-sky-50 dark:bg-sky-400/15 border border-sky-200 dark:border-sky-400/30 text-sky-600 dark:text-sky-300 flex items-center justify-center mx-auto mb-3">
                <DoorOpen className="w-6 h-6" />
              </div>
              <h3 id="room-modal-title" className="font-display text-lg font-extrabold text-slate-900 dark:text-white mb-1">
                Pilih Ruangan / Kelas
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mb-4">
                Masukkan kode ruangan dari penyelenggara, atau kosongkan untuk bergabung ke ruang umum.
              </p>
              <input
                type="text"
                aria-label="Kode Ruangan Kelas"
                maxLength={20}
                autoFocus
                value={roomInputDraft}
                onChange={(e) => setRoomInputDraft(e.target.value.toUpperCase())}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleSwitchRoom(roomInputDraft);
                    setRoomModalOpen(false);
                  }
                }}
                placeholder="Contoh: KELAS8A (Kosong = Umum)"
                className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white font-mono-num font-bold text-center text-sm tracking-wider mb-4 uppercase placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:focus:ring-sky-400"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setRoomModalOpen(false)}
                  className="flex-1 bg-slate-100 dark:bg-[#0E1430] hover:bg-slate-200 dark:hover:bg-[#19234D] text-slate-700 dark:text-slate-200 font-semibold py-2.5 rounded-xl border border-slate-200 dark:border-[#253059] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playPopClickFx();
                    handleSwitchRoom(roomInputDraft);
                    setRoomModalOpen(false);
                  }}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 font-extrabold py-2.5 rounded-xl cursor-pointer"
                >
                  Masuk Ruang
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal Login Admin */}
        {adminModalOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-login-title"
            className="fixed inset-0 bg-slate-900/50 dark:bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <div className="bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-2xl p-6 max-w-sm w-full shadow-2xl text-center relative">
              <button
                type="button"
                aria-label="Tutup modal admin"
                onClick={() => setAdminModalOpen(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-400/15 border border-amber-200 dark:border-amber-400/30 text-amber-600 dark:text-amber-300 flex items-center justify-center mx-auto mb-3">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 id="admin-login-title" className="font-display text-lg font-extrabold text-slate-900 dark:text-white mb-1">
                Akses Dashboard Admin
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mb-4">
                Masukkan PIN Admin untuk mengontrol sesi Live, kelola soal &amp;
                ekspor Google Sites.
              </p>
              {canDirectAdmin && authUser && (
                <button
                  type="button"
                  data-testid="verified-admin-enter-btn"
                  onClick={() => {
                    playPopClickFx();
                    setAdminModalOpen(false);
                    setAdminPinError(false);
                    setScreen('admin');
                  }}
                  className="arcade-btn w-full bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-400 dark:hover:bg-emerald-300 text-white dark:text-slate-950 font-extrabold text-xs py-2.5 px-3 rounded-xl mb-3 cursor-pointer"
                >
                  Masuk Admin Langsung ({authUser.email})
                </button>
              )}
              <label htmlFor="admin-pin-input" className="sr-only">
                PIN Admin
              </label>
              <input
                id="admin-pin-input"
                type="password"
                maxLength={10}
                autoFocus={!canDirectAdmin}
                value={adminPinInput}
                onChange={(e) => {
                  setAdminPinInput(e.target.value);
                  if (adminPinError) setAdminPinError(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleVerifyAdminPin();
                }}
                placeholder="Masukkan PIN Admin"
                className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white font-mono-num font-bold text-center text-lg tracking-widest mb-2 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500 dark:focus:ring-amber-400"
              />
              {adminPinError && (
                <p className="text-rose-600 dark:text-rose-400 text-xs mb-3" role="alert">
                  PIN salah! Silakan coba lagi.
                </p>
              )}
              <div className="flex gap-2 mt-4">
                <button
                  type="button"
                  onClick={() => setAdminModalOpen(false)}
                  className="flex-1 bg-slate-100 dark:bg-[#0E1430] hover:bg-slate-200 dark:hover:bg-[#19234D] text-slate-700 dark:text-slate-200 font-semibold py-2.5 rounded-xl border border-slate-200 dark:border-[#253059] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleVerifyAdminPin}
                  className="flex-1 bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold py-2.5 rounded-xl cursor-pointer"
                >
                  Masuk
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal Klasemen Live (Jika Diaktifkan Admin) */}
        <LiveLeaderboardModal
          isOpen={liveLbModalOpen}
          onClose={() => setLiveLbModalOpen(false)}
          leaderboard={leaderboard}
          activePlayers={activePlayers}
          totalQuestions={playDeck.length || questions.length}
          selfDeviceId={deviceId}
        />

        {/* Toast Notification */}
        {toastMessage && (
          <div
            role="status"
            className="pointer-events-none fixed bottom-14 sm:bottom-5 left-1/2 -translate-x-1/2 z-50 bg-white dark:bg-[#131A3A] text-slate-900 dark:text-white border border-emerald-500/40 dark:border-amber-400/50 px-5 py-3 rounded-xl shadow-xl text-xs sm:text-sm font-bold max-w-[calc(100vw-2rem)] text-center"
          >
            {toastMessage}
          </div>
        )}
      </div>
    </MotionConfig>
  );
}
