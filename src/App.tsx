import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { CheckCircle2, DoorOpen, ShieldCheck, X } from 'lucide-react';
import type { IslandMinigameReward } from './components/IslandMinigameModal';
import { LobbyScreen } from './components/LobbyScreen';
import { LoginScreen } from './components/LoginScreen';
import { QuizScreen, type QuestionFeedbackState } from './components/QuizScreen';
import { ContextualRoomBar, TopNavBar } from './components/TopNavBar';
import { WaitingRoomScreen } from './components/WaitingRoomScreen';

const AdminDashboard = lazy(() =>
  import('./components/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const ClassGalleryScreen = lazy(() =>
  import('./components/ClassGalleryScreen').then((m) => ({ default: m.ClassGalleryScreen }))
);
const IslandMinigameModal = lazy(() =>
  import('./components/IslandMinigameModal').then((m) => ({ default: m.IslandMinigameModal }))
);
const LeaderboardScreen = lazy(() =>
  import('./components/LeaderboardScreen').then((m) => ({ default: m.LeaderboardScreen }))
);
const LiveLeaderboardModal = lazy(() =>
  import('./components/LiveLeaderboardModal').then((m) => ({ default: m.LiveLeaderboardModal }))
);
const LocalPracticeScreen = lazy(() =>
  import('./components/LocalPracticeScreen').then((m) => ({ default: m.LocalPracticeScreen }))
);
const MyClassesScreen = lazy(() =>
  import('./components/MyClassesScreen').then((m) => ({ default: m.MyClassesScreen }))
);
const ProfileScreen = lazy(() =>
  import('./components/ProfileScreen').then((m) => ({ default: m.ProfileScreen }))
);
const QuestionBankScreen = lazy(() =>
  import('./components/QuestionBankScreen').then((m) => ({ default: m.QuestionBankScreen }))
);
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
  areDebuffsAllowedInSession,
  buildCompletedClassSummary,
  buildRoomThemeCssVars,
  buildUserQuizHistoryEntry,
  calculateEarnedPoints,
  canUserDirectManageRoom,
  computeBossDamage,
  computeShuffledOrder,
  computeWagerOptions,
  createInitialBossState,
  createStartedSessionState,
  createToggledClassDisabledSession,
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
  getRecentRoomsForLobby,
  getRoomListenerPlan,
  getSessionLockFlags,
  getSessionRemainingSeconds,
  getShuffledMatchRightIndices,
  getShuffledOrderQuestionIndices,
  getStreakRewardTarget,
  getVoyageProgressState,
  grantPowerupToSlots,
  isBlitzQuestion,
  isClassDeactivated,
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
  normalizeRecentRoomCode,
  normalizeRoomThemeColor,
  parseClassGateInput,
  pickSabotageTarget,
  prepareQuizDeck,
  recordRecentRoomAccess,
  rollAllowedPowerup,
  safeGetStorage,
  safeRemoveStorage,
  safeSetStorage,
  sanitizeRoomCode,
  shouldArchiveCompletedGalleryEntry,
  shouldSubscribeQuestionPacks,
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
  fetchPublicUmumSessionOnce,
  fetchRoomMetaOnce,
  fetchRoomsSessionStatesOnce,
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
  saveSessionStateForRoomCloud,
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
  subscribeRoomBossCloud,
  subscribeRoomPresenceCloud,
  subscribeRoomReactionsCloud,
  subscribeRoomSabotageCloud,
  subscribeUserQuizHistoryCloud,
  syncRoomQuestionCountCloud,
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
  RecentRoomEntry,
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
const SESSION_STORAGE_KEY_PREFIX = 'quiz_session_state_v1_';
const IN_PROGRESS_KEY_PREFIX = 'quiz_in_progress_v1_';
const ROOM_CODE_STORAGE_KEY = 'quiz_active_room_code_v1';
const RECENT_ROOMS_STORAGE_KEY = 'quiz_recent_rooms_v1';
const CLASS_GALLERY_STORAGE_KEY = 'quiz_completed_classes_gallery_v1';
const PLAYER_AVATAR_STORAGE_KEY = 'quiz_player_avatar_v1';
const LOCAL_PROGRESSION_STORAGE_KEY = 'quiz_local_progression_v1';

function loadLocalSessionState(scope: string): SessionState {
  const raw = safeGetStorage(SESSION_STORAGE_KEY_PREFIX + scope);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as SessionState;
      if (parsed && typeof parsed.mode === 'string') {
        return parsed;
      }
    } catch {
      // ignore invalid storage
    }
  }
  return { mode: 'unconfigured', runId: 'default', updatedAt: 0 };
}

function saveLocalSessionState(scope: string, state: SessionState) {
  safeSetStorage(SESSION_STORAGE_KEY_PREFIX + scope, JSON.stringify(state));
}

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
  const [sessionState, setSessionState] = useState<SessionState>(() =>
    loadLocalSessionState(storageScope)
  );
  const [umumSessionState, setUmumSessionState] = useState<SessionState>(() =>
    loadLocalSessionState('default')
  );
  const [pinUnlockedRooms, setPinUnlockedRooms] = useState<
    Record<string, boolean>
  >({});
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
  const [roomSessionStates, setRoomSessionStates] = useState<
    Record<string, SessionState>
  >({});
  const [recentRooms, setRecentRooms] = useState<RecentRoomEntry[]>(() => {
    const raw = safeGetStorage(RECENT_ROOMS_STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed as RecentRoomEntry[];
        }
      } catch {
        // ignore
      }
    }
    if (hasExplicitRoomOrAutostartParam()) {
      return recordRecentRoomAccess([], {
        roomCode: readInitialRoomCode(),
        accessedAt: Date.now(),
      });
    }
    return [];
  });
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
  const [toastTone, setToastTone] = useState<'default' | 'success'>('default');
  const [isMuted, setIsMuted] = useState(() => getSoundMuted());
  const [themeMode, setThemeMode] = useState<ThemeMode>(() =>
    getInitialThemeMode()
  );
  const [showConfetti, setShowConfetti] = useState(false);
  const [liveLbModalOpen, setLiveLbModalOpen] = useState(false);

  useEffect(() => {
    applyThemeMode(themeMode);
  }, [themeMode]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [screen]);

  const handleToggleTheme = useCallback(() => {
    setThemeMode((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const handleAvatarChange = useCallback((nextId: string) => {
    setAvatarId(nextId);
    safeSetStorage(PLAYER_AVATAR_STORAGE_KEY, nextId);
  }, []);

  const recordRoomVisit = useCallback(
    (
      targetRoomRaw: string,
      meta?: {
        title?: string;
        themeColor?: string;
        gameplayMode?: GameplayMode;
        preserveTimestamp?: boolean;
      }
    ) => {
      setRecentRooms((prev) => {
        const next = recordRecentRoomAccess(prev, {
          roomCode: targetRoomRaw,
          title: meta?.title,
          themeColor: meta?.themeColor,
          gameplayMode: meta?.gameplayMode,
          preserveTimestamp: meta?.preserveTimestamp,
        });
        if (next !== prev) {
          safeSetStorage(RECENT_ROOMS_STORAGE_KEY, JSON.stringify(next));
        }
        return next;
      });
    },
    []
  );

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

  // Local Self-Study ("Latihan Mandiri Lokal") state (isolated from cloud & leaderboards)
  const [isLocalPractice, setIsLocalPractice] = useState(false);
  const [localPracticeUntimed, setLocalPracticeUntimed] = useState(false);
  const [localPracticeRoomLabel, setLocalPracticeRoomLabel] = useState('#UMUM');
  const [localPracticeCustomDeck, setLocalPracticeCustomDeck] = useState<
    Question[] | null
  >(null);
  const [localPracticeTargetRoom, setLocalPracticeTargetRoom] = useState<
    string | null
  >(null);

  const screenRef = useRef(screen);
  screenRef.current = screen;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const isLocalPracticeRef = useRef(isLocalPractice);
  isLocalPracticeRef.current = isLocalPractice;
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
  const lastArchivedGalleryKeyRef = useRef<string | null>(null);
  const sessionStateRef = useRef(sessionState);
  sessionStateRef.current = sessionState;
  const autoFinishTriggeredRef = useRef(false);
  const syncedAuthUidRef = useRef<string | null>(null);

  const gamificationActive = isGamificationActive(settings);
  const enabledPowerups = useMemo(
    () => getEnabledPowerups(settings, sessionMode, isLocalPractice),
    [settings, sessionMode, isLocalPractice]
  );
  const streakEnabled = settings.streakEnabled !== false;
  const milestoneDropsEnabled = settings.milestoneDropsEnabled !== false;
  const maxLivesSetting = Math.max(1, Math.min(5, settings.startingLives ?? 3));
  const feverState = useMemo(
    () => getFeverMultiplier(feverConsecutiveStreak, settings.feverEnabled !== false),
    [feverConsecutiveStreak, settings.feverEnabled]
  );

  const isGlobalTimer = useMemo(
    () =>
      isLocalPractice
        ? false
        : isGlobalQuizTimerActive(sessionMode, settings, sessionState),
    [isLocalPractice, sessionMode, settings, sessionState]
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

  const notify = useCallback((msg: string, tone?: 'default' | 'success') => {
    const inferredTone =
      tone ??
      (/berhasil|disimpan|direset|dimulai/i.test(msg) ? 'success' : 'default');
    setToastTone(inferredTone);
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
      settingsOverride?: QuizSettings,
      localPracticeOverride?: boolean
    ) => {
      const q = qList[idx];
      if (!q) return;
      const effectiveSettings = settingsOverride || settings;
      const effectiveGamification = isGamificationActive(effectiveSettings);
      const localPracticeNow =
        localPracticeOverride !== undefined
          ? localPracticeOverride
          : isLocalPracticeRef.current;
      const modeNow = sessionStateRef.current.mode;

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

      if (!isMilestoneDropActive(effectiveSettings, modeNow, localPracticeNow)) {
        return;
      }

      const qNum = idx + 1;
      const milestones = getDebuffMilestones(qList.length);
      if (milestones.includes(qNum) && !currentMilestones.includes(qNum)) {
        const rolled = rollAllowedPowerup(
          'debuff',
          getEnabledPowerups(effectiveSettings, modeNow, localPracticeNow)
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
      isLocalPracticeRef.current = false;
      setIsLocalPractice(false);
      setLocalPracticeUntimed(false);
      setLocalPracticeCustomDeck(null);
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

  const startLocalPracticeRun = useCallback(
    (params: {
      roomCode: string;
      roomLabel: string;
      questions: Question[];
      untimed: boolean;
    }) => {
      const deck =
        params.questions.length > 0 ? params.questions : DEFAULT_QUESTIONS;
      autoFinishTriggeredRef.current = false;
      isLocalPracticeRef.current = true;
      setIsLocalPractice(true);
      setLocalPracticeUntimed(params.untimed);
      setLocalPracticeRoomLabel(params.roomLabel || '#UMUM');
      setLocalPracticeCustomDeck(deck);
      setLocalPracticeTargetRoom(params.roomCode || null);

      const practiceSettings: QuizSettings = {
        ...settings,
        gameplayMode: 'classic',
        shuffleQuestions: false,
        questionLimit: deck.length,
      };

      setPlayDeck(deck);
      setTotalGlobalSeconds(0);
      setGlobalTimeLeft(0);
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
      setLivesLeft(Math.max(1, Math.min(5, settings.startingLives ?? 3)));
      setEliminated(false);
      setHintsRemaining(Math.max(0, Math.min(5, settings.hintsPerGame ?? 2)));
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
      setPreCountdown(null);

      setScreen('quiz');
      prepareQuestionView(
        0,
        deck,
        false,
        [null, null],
        0,
        [],
        0,
        practiceSettings,
        true
      );
      notify(
        `Memulai Latihan Mandiri (${deck.length} soal) dari ${params.roomLabel}.`,
        'success'
      );
    },
    [notify, prepareQuestionView, settings]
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
          const validSet = new Set(
            getEnabledPowerups(demoSettings, demoSession.mode, false)
          );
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
  const canManageActiveRoom =
    canDirectAdmin || Boolean(pinUnlockedRooms[storageScope]);
  const canManageUmum =
    Boolean(authUser?.isAdmin) ||
    Boolean(pinUnlockedRooms['default']) ||
    (!roomCode && canDirectAdmin);

  const roomListenerPlan = useMemo(
    () =>
      getRoomListenerPlan({
        isCloudParticipant,
        screen,
        gameplayMode: settings.gameplayMode,
        sessionMode,
        isLocalPractice,
      }),
    [isCloudParticipant, screen, settings.gameplayMode, sessionMode, isLocalPractice]
  );

  // Core room config + leaderboard listener (persistent per active room, zero screen-switch re-reads)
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
      includePresence: false,
      includeBoss: false,
      includeSabotage: false,
      includeReactions: false,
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
        saveLocalSessionState(storageScope, s);
        if (!roomCode) {
          setUmumSessionState(s);
        }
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
    });

    return unsub;
  }, [authReady, completedRecordKey, deviceId, isCloudParticipant, roomCode, storageScope]);

  // Gated Presence listener (waiting_room + active_players): only active on arena screens
  useEffect(() => {
    if (!authReady || !roomListenerPlan.presence) return () => {};
    return subscribeRoomPresenceCloud(roomCode, isCloudParticipant, {
      onWaitingPlayersUpdate: setWaitingPlayers,
      onActivePlayersUpdate: setActivePlayers,
    });
  }, [authReady, isCloudParticipant, roomCode, roomListenerPlan.presence]);

  // Gated Boss Raid listener: only attached when gameplayMode === 'boss_raid' on arena screens
  useEffect(() => {
    if (!authReady || !roomListenerPlan.bossState) return () => {};
    return subscribeRoomBossCloud(roomCode, isCloudParticipant, (nextBoss) => {
      if (!isAutostartDemoRef.current) {
        setBossState(nextBoss);
      }
    });
  }, [authReady, isCloudParticipant, roomCode, roomListenerPlan.bossState]);

  // Gated Live Reactions listener: only active on waiting room, quiz, and admin
  useEffect(() => {
    if (!authReady || !roomListenerPlan.liveReactions) return () => {};
    return subscribeRoomReactionsCloud(roomCode, isCloudParticipant, setLiveReactions);
  }, [authReady, isCloudParticipant, roomCode, roomListenerPlan.liveReactions]);

  // Gated Sabotage listener: only attached during live multiplayer quiz play
  useEffect(() => {
    if (!authReady || !roomListenerPlan.sabotage) return () => {};
    return subscribeRoomSabotageCloud(
      roomCode,
      deviceId,
      isCloudParticipant,
      (ev: SabotageEvent) => {
        if (ev.targetDeviceId !== deviceId) return;
        if (screenRef.current !== 'quiz') return;
        if (isLocalPracticeRef.current) return;
        if (!areDebuffsAllowedInSession(sessionStateRef.current.mode, false)) return;
        if (
          !isPowerupEnabled(
            settingsRef.current,
            ev.type,
            sessionStateRef.current.mode,
            false
          )
        ) {
          return;
        }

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
      }
    );
  }, [authReady, deviceId, isCloudParticipant, notify, roomCode, roomListenerPlan.sabotage]);

  // Gated Completed Gallery subscription: only active on Lobby, Gallery, or My Classes
  useEffect(() => {
    if (!authReady || !roomListenerPlan.completedGallery) return () => {};
    return subscribeCompletedClassesCloud(isCloudParticipant, (items) => {
      setCloudCompletedClasses(items);
    });
  }, [authReady, isCloudParticipant, roomListenerPlan.completedGallery]);

  // Per-account Cloud subscriptions: Kelas Saya dan Riwayat Kuis (Verified accounts only)
  useEffect(() => {
    if (!authReady || !isCloudAccountVerified || !authUser?.uid) {
      setOwnedRooms([]);
      setQuestionPacks([]);
      setUserQuizHistory([]);
      return () => {};
    }
    const uid = authUser.uid;
    const unsubRooms = subscribeOwnedRoomsCloud(uid, setOwnedRooms);
    const unsubHist = subscribeUserQuizHistoryCloud(uid, setUserQuizHistory);
    return () => {
      unsubRooms();
      unsubHist();
    };
  }, [authReady, authUser?.uid, isCloudAccountVerified]);

  // Gated Question Pack listener: attach onSnapshot only when user visits pack-aware screens
  useEffect(() => {
    if (
      !authReady ||
      !shouldSubscribeQuestionPacks({
        isVerifiedAccount: isCloudAccountVerified,
        hasUid: Boolean(authUser?.uid),
        screen,
      }) ||
      !authUser?.uid
    ) {
      return () => {};
    }
    return subscribeQuestionPacksCloud(authUser.uid, setQuestionPacks);
  }, [authReady, authUser?.uid, isCloudAccountVerified, screen]);

  useEffect(() => {
    if (screen !== 'my_classes' || !authReady) return;
    let cancelled = false;

    if (!isCloudParticipant) {
      setUmumSessionState(loadLocalSessionState('default'));
      return;
    }

    if (!roomCode) {
      setUmumSessionState(sessionState);
    } else {
      void fetchPublicUmumSessionOnce().then((sess) => {
        if (!cancelled && sess) {
          setUmumSessionState(sess);
          saveLocalSessionState('default', sess);
        }
      });
    }

    if (!isCloudAccountVerified || ownedRooms.length === 0) {
      return () => {
        cancelled = true;
      };
    }

    void fetchRoomsSessionStatesOnce(ownedRooms.map((r) => r.roomCode)).then(
      (nextMap) => {
        if (!cancelled) {
          setRoomSessionStates((prev) => ({ ...prev, ...nextMap }));
        }
      }
    );
    return () => {
      cancelled = true;
    };
  }, [
    authReady,
    isCloudAccountVerified,
    isCloudParticipant,
    ownedRooms,
    roomCode,
    screen,
    sessionState,
  ]);

  const mergedRoomSessionStates = useMemo(() => {
    const cleanActive = sanitizeRoomCode(roomCode);
    if (!cleanActive || cleanActive === 'UMUM' || cleanActive === 'DEFAULT') {
      return roomSessionStates;
    }
    return {
      ...roomSessionStates,
      [cleanActive]: sessionState,
    };
  }, [roomCode, roomSessionStates, sessionState]);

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
      if (roomGateUnlocked) {
        recordRoomVisit(ownedMatch.roomCode, {
          title: ownedMatch.title,
          themeColor: ownedMatch.themeColor,
          gameplayMode: ownedMatch.gameplayMode,
          preserveTimestamp: true,
        });
      }
      return;
    }
    if (!authReady || !isCloudParticipant) {
      setActiveRoomMeta(null);
      return;
    }
    let cancelled = false;
    void fetchRoomMetaOnce(clean).then((meta) => {
      if (!cancelled) {
        setActiveRoomMeta(meta);
        if (meta && roomGateUnlocked) {
          recordRoomVisit(meta.roomCode, {
            title: meta.title,
            themeColor: meta.themeColor,
            gameplayMode: meta.gameplayMode,
            preserveTimestamp: true,
          });
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [authReady, isCloudParticipant, ownedRooms, recordRoomVisit, roomCode, roomGateUnlocked]);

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
      const archivePlan = shouldArchiveCompletedGalleryEntry({
        summary,
        lastFingerprint: lastArchivedGalleryKeyRef.current,
        canPersistCloud: Boolean(isCloudAccountVerified && canManageActiveRoom),
        isAutostartDemo: isAutostartDemoRef.current,
      });
      if (!archivePlan.archiveLocal) return;
      lastArchivedGalleryKeyRef.current = archivePlan.nextFingerprint;

      setLocalCompletedClasses((prev) => {
        const next = mergeCompletedClassSummaries([summary], prev);
        safeSetStorage(CLASS_GALLERY_STORAGE_KEY, JSON.stringify(next));
        return next;
      });
      if (archivePlan.writeCloud) {
        saveCompletedClassToCloud(summary);
      }
    },
    [
      canManageActiveRoom,
      isCloudAccountVerified,
      leaderboard,
      playDeck.length,
      questions.length,
      roomCode,
      settings,
    ]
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
        isClassDeactivated(sessionState) ||
        isSessionTimeExpired(sessionState, settings);

      if (sessionEndedOrExpired && screenRef.current === 'waiting') {
        leaveWaitingRoomCloud(deviceId);
        setScreen('lobby');
        notify(
          isClassDeactivated(sessionState)
            ? 'Ruang kelas dinonaktifkan sementara oleh Admin.'
            : sessionMode === 'ended'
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
        if (isStreakRewardActive(settings, sessionMode, isLocalPractice)) {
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
      if (!isLocalPractice && settings.gameplayMode === 'survival') {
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
      if (!isLocalPractice && settings.gameplayMode === 'boss_raid' && isCorrect) {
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

      if (!isAutostartDemoRef.current && !isLocalPractice) {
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
      isLocalPractice,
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
      (isLocalPractice && localPracticeUntimed) ||
      screen !== 'quiz' ||
      feedback ||
      isFrozen ||
      dockedIslandModal ||
      preCountdown !== null ||
      (isCurrentWagerRound && currentWagerLocked === null) ||
      (!isLocalPractice && settings.gameplayMode === 'survival' && eliminated)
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
    isLocalPractice,
    localPracticeUntimed,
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
    playPopClickFx();
    setSelectedSingleIndex(origIdx);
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
    if (q.type === 'MC' || q.type === 'TF') {
      if (selectedSingleIndex === null) return;
      const res = evaluateAnswer(q, selectedSingleIndex);
      finalizeQuestion(
        res.isCorrect,
        res.userAnswerText,
        res.correctAnswerText,
        false
      );
    } else if (q.type === 'MS') {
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

      const finalScore =
        typeof overrideFinalScore === 'number' ? overrideFinalScore : score;

      if (isLocalPracticeRef.current) {
        const localRecord: PlayerRecord = {
          id: `${deviceId}-local`,
          deviceId,
          name: playerName.trim() || 'Peserta Lokal',
          avatarId,
          score: finalScore,
          correct: correctCount,
          totalQuestions: playDeck.length,
          bestStreak: bestStreakThisRun,
          history: playerHistory,
          completedAt: new Date().toISOString(),
        };
        setSavedRecord(localRecord);
        setScreen('leaderboard');
        return;
      }

      if (!isAutostartDemoRef.current) {
        unregisterActivePlayerCloud(deviceId);
      }
      safeRemoveStorage(inProgressKey);
      setRecoverableProgress(null);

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
      !isLocalPractice &&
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

    if (
      (itemId === 'FREEZE_LEADER' ||
        itemId === 'GLITCH_SHUFFLE' ||
        itemId === 'TORNADO') &&
      !areDebuffsAllowedInSession(sessionMode, isLocalPractice)
    ) {
      notify('Debuff tidak aktif pada Mode Bebas maupun Latihan Mandiri.');
      return;
    }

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
    const classDisabled = isClassDeactivated(sessionState);
    const sessionEnded =
      sessionMode === 'ended' || isSessionTimeExpired(sessionState, settings);
    if (classDisabled) {
      notify('Ruang kelas ini sedang dinonaktifkan sementara oleh Admin.');
      return;
    }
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
    if (
      isClassDeactivated(sessionState) ||
      sessionMode === 'ended' ||
      isSessionTimeExpired(sessionState, settings)
    ) {
      safeRemoveStorage(inProgressKey);
      setRecoverableProgress(null);
      notify(
        isClassDeactivated(sessionState)
          ? 'Ruang kelas ini sedang dinonaktifkan oleh Admin.'
          : 'Sesi kuis telah diakhiri Admin atau waktunya sudah habis.'
      );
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

  const handleSwitchRoom = (
    nextRoomRaw: string,
    options?: { skipRecord?: boolean }
  ) => {
    const clean = normalizeRecentRoomCode(nextRoomRaw);
    if (!options?.skipRecord) {
      const matchedOwned = clean
        ? ownedRooms.find((r) => normalizeRecentRoomCode(r.roomCode) === clean)
        : undefined;
      recordRoomVisit(clean, {
        title: matchedOwned?.title,
        themeColor: matchedOwned?.themeColor,
        gameplayMode: matchedOwned?.gameplayMode,
      });
    }
    if (clean === roomCode) return;
    safeSetStorage(ROOM_CODE_STORAGE_KEY, clean);
    setRoomCode(clean);
    setLeaderboard([]);
    setWaitingPlayers([]);
    setActivePlayers([]);
    autoFinishTriggeredRef.current = false;
    const nextScope = clean || 'default';
    setSessionState(loadLocalSessionState(nextScope));
    setSessionRemainingSeconds(null);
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
      saveLocalSessionState(storageScope, updatedSession);
      if (!roomCode) setUmumSessionState(updatedSession);
      saveSessionStateToCloud(updatedSession);
    }
  };

  const handleSaveAllAdmin = (nextSettings: QuizSettings) => {
    handleUpdateSettings(nextSettings);
    syncQuestions(questions);
    notify('Semua pengaturan & bank soal berhasil disimpan!', 'success');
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
    saveLocalSessionState(storageScope, endedState);
    if (!roomCode) setUmumSessionState(endedState);
    saveSessionStateToCloud(endedState);
    archiveCurrentClassToGallery(endedState, leaderboard);
    notify(
      'Sesi kuis diakhiri Admin! Hasil peserta dikumpulkan ke leaderboard & Galeri Kelas.',
      'success'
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
    saveLocalSessionState(storageScope, nextState);
    if (!roomCode) setUmumSessionState(nextState);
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
    saveLocalSessionState(storageScope, resetState);
    if (!roomCode) setUmumSessionState(resetState);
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

  const handleToggleRoomDisabled = async (
    targetRoomCode: string,
    disable: boolean
  ) => {
    const clean = normalizeRecentRoomCode(targetRoomCode);
    const targetScope = clean || 'default';
    const currentClean = normalizeRecentRoomCode(roomCode);
    const isTargetActive = clean === currentClean;

    const prevSess = isTargetActive
      ? sessionState
      : clean
        ? mergedRoomSessionStates[clean]
        : umumSessionState;

    if (disable && leaderboard.length > 0 && isTargetActive) {
      archiveCurrentClassToGallery(sessionState, leaderboard);
    }

    const nextSess = createToggledClassDisabledSession({
      roomCode: clean,
      prevSession: prevSess,
      disable,
      hostUid: authUser?.uid,
    });

    saveLocalSessionState(targetScope, nextSess);
    if (isTargetActive) {
      autoFinishTriggeredRef.current = false;
      setSessionState(nextSess);
      setSessionRemainingSeconds(null);
      if (disable && isCloudParticipant) {
        void clearActiveSessionPlayersCloud();
      }
    }
    if (!clean) {
      setUmumSessionState(nextSess);
    } else {
      setRoomSessionStates((prev) => ({ ...prev, [clean]: nextSess }));
    }

    if (isVerifiedAccountUser(authUser)) {
      await saveSessionStateForRoomCloud(clean, nextSess);
    }

    const label = clean ? `#${clean}` : '#UMUM';
    notify(
      disable
        ? `Ruang ${label} dinonaktifkan. Peserta tidak dapat memulai kuis hingga diaktifkan kembali.`
        : `Ruang ${label} kembali diaktifkan!`,
      'success'
    );
  };

  const syncQuestions = (nextList: Question[]) => {
    setQuestions(nextList);
    safeSetStorage(
      CUSTOM_QUESTIONS_STORAGE_KEY_PREFIX + storageScope,
      JSON.stringify(nextList)
    );
    saveQuestionsToCloud(nextList);
  };

  const handleSyncQuestionsToCloud = async (): Promise<boolean> => {
    const snapshot = questions.slice(0, 250);
    safeSetStorage(
      CUSTOM_QUESTIONS_STORAGE_KEY_PREFIX + storageScope,
      JSON.stringify(snapshot)
    );
    if (!isVerifiedAccountUser(authUser)) {
      notify(
        `${snapshot.length} soal tersimpan di perangkat ini. Masuk akun Gmail Admin untuk menyinkronkan ke Cloud Firestore.`
      );
      return false;
    }
    const ok = await saveQuestionsToCloud(snapshot);
    if (!ok) {
      notify(
        'Gagal menyinkronkan bank soal ke Cloud Firestore. Periksa koneksi atau izin ruangan.'
      );
      return false;
    }
    if (roomCode) {
      void syncRoomQuestionCountCloud(roomCode, snapshot.length);
    }
    notify(
      `${snapshot.length} soal berhasil disinkronkan ke Cloud Firestore!`,
      'success'
    );
    return true;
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
    notify('Seluruh skor peserta & kunci perangkat berhasil direset.', 'success');
  };

  const handleOpenAdminAccess = () => {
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
  };

  const handleVerifyAdminPin = () => {
    const validPin = settings.adminPin || DEFAULT_QUIZ_SETTINGS.adminPin;
    if (adminPinInput.trim() === validPin) {
      playPopClickFx();
      setPinUnlockedRooms((prev) => ({ ...prev, [storageScope]: true }));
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
    updates: {
      title: string;
      description?: string;
      gameplayMode: GameplayMode;
      themeColor?: string;
    }
  ): Promise<boolean> => {
    const ok = await updateOwnedRoomCloud(room, updates);
    if (ok) {
      const normalizedTheme =
        updates.themeColor !== undefined
          ? normalizeRoomThemeColor(updates.themeColor)
          : normalizeRoomThemeColor(room.themeColor);
      const nextRoom: OwnedRoom = {
        ...room,
        ...updates,
        themeColor: normalizedTheme,
        updatedAt: Date.now(),
      };
      setOwnedRooms((prev) =>
        prev.map((r) => (r.roomCode === room.roomCode ? nextRoom : r))
      );
      if (sanitizeRoomCode(roomCode) === sanitizeRoomCode(room.roomCode)) {
        setActiveRoomMeta(nextRoom);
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
      setRecentRooms((prev) => {
        const next = prev.filter((r) => r.roomCode !== cleanTarget);
        safeSetStorage(RECENT_ROOMS_STORAGE_KEY, JSON.stringify(next));
        return next;
      });
      if (sanitizeRoomCode(roomCode) === cleanTarget) {
        handleSwitchRoom('', { skipRecord: true });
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
  const showContextualRoomBar =
    showTopNav &&
    screen !== 'lobby' &&
    screen !== 'my_classes' &&
    screen !== 'admin' &&
    screen !== 'local_practice' &&
    !(screen === 'leaderboard' && isLocalPractice);
  const normalizedActiveThemeColor = normalizeRoomThemeColor(
    activeRoomMeta?.themeColor
  );
  const hasCustomRoomTheme = Boolean(normalizedActiveThemeColor);
  const lobbyRecentRooms = useMemo(
    () => getRecentRoomsForLobby(recentRooms, userQuizHistory, ownedRooms, 3),
    [ownedRooms, recentRooms, userQuizHistory]
  );
  const activeRoomThemeVars = useMemo(
    () => buildRoomThemeCssVars(normalizedActiveThemeColor),
    [normalizedActiveThemeColor]
  );
  const useWideWorkspace =
    screen === 'login' ||
    screen === 'lobby' ||
    screen === 'my_classes' ||
    screen === 'local_practice' ||
    screen === 'question_banks' ||
    screen === 'gallery' ||
    screen === 'profile' ||
    screen === 'admin';

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-has-room-theme={hasCustomRoomTheme ? 'true' : 'false'}
        data-room-theme={normalizedActiveThemeColor || 'default'}
        style={activeRoomThemeVars as React.CSSProperties}
        className={`relative min-h-screen overflow-x-hidden bg-white dark:bg-[#060919] text-slate-900 dark:text-slate-100 flex flex-col items-center justify-start transition-colors duration-200 ${
          showTopNav
            ? 'pb-2'
            : 'px-4 pb-10 ' + (settings.compactMode ? 'pt-2 sm:p-4' : 'pt-3 sm:p-5')
        }`}
      >
        {/* Organic Futuristic Canvas Backdrop (Artville-inspired asymmetric blobs + dot-matrix) */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 overflow-hidden z-0"
        >
          {/* Top-right sweeping organic lime-mint-cyan corner wave */}
          <svg
            viewBox="0 0 500 420"
            className="absolute -top-14 -right-14 w-[200px] sm:w-[270px] lg:w-[320px] h-auto opacity-75 dark:opacity-20"
          >
            <defs>
              <linearGradient id="canvasTopRightBlob" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#bef264" />
                <stop offset="48%" stopColor="#34d399" />
                <stop offset="100%" stopColor="#2dd4bf" />
              </linearGradient>
            </defs>
            <path
              d="M110,0 C150,130 220,250 360,295 C430,318 480,350 500,400 L500,0 Z"
              fill="url(#canvasTopRightBlob)"
            />
          </svg>

          {/* Left floating organic curved blob */}
          <svg
            viewBox="0 0 260 520"
            className="hidden sm:block absolute top-28 -left-20 w-[130px] lg:w-[175px] h-auto opacity-70 dark:opacity-15"
          >
            <defs>
              <linearGradient id="canvasLeftBlob" x1="15%" y1="0%" x2="90%" y2="100%">
                <stop offset="0%" stopColor="#d9f99d" />
                <stop offset="50%" stopColor="#34d399" />
                <stop offset="100%" stopColor="#14b8a6" />
              </linearGradient>
            </defs>
            <path
              d="M0,40 C125,85 185,185 160,295 C140,385 95,465 0,490 Z"
              fill="url(#canvasLeftBlob)"
            />
          </svg>

          {/* Dark-mode deep cosmic aurora glows (zero-blur pure radial gradients for GPU efficiency) */}
          <div className="hidden dark:block absolute -top-36 -right-24 w-[480px] h-[480px] rounded-full bg-[radial-gradient(closest-side,rgba(16,185,129,0.13),transparent)]" />
          <div className="hidden dark:block absolute top-1/3 -left-32 w-[420px] h-[420px] rounded-full bg-[radial-gradient(closest-side,rgba(6,182,212,0.10),transparent)]" />
          <div className="hidden dark:block absolute -bottom-32 right-1/4 w-[420px] h-[420px] rounded-full bg-[radial-gradient(closest-side,rgba(99,102,241,0.16),transparent)]" />

          {/* Architectural dot-matrix anchors */}
          <div className="hidden lg:block absolute bottom-16 left-20 w-24 h-24 dot-matrix-light opacity-55 dark:opacity-35" />
          <div className="hidden lg:block absolute top-1/2 right-14 w-20 h-20 dot-matrix-light opacity-45 dark:opacity-30" />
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
          className={`relative z-20 w-full mx-auto min-w-0 flex-1 ${
            useWideWorkspace ? 'max-w-6xl' : 'max-w-4xl'
          } ${
            showTopNav
              ? `px-4 pb-5 sm:pb-6 ${settings.compactMode ? 'pt-2 sm:px-8 sm:pt-2.5' : 'pt-2.5 sm:px-8 sm:pt-3'}`
              : 'max-w-6xl'
          }`}
        >
          <Suspense
            fallback={
              <div className="py-16 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">
                Memuat tampilan...
              </div>
            }
          >
          <AnimatePresence initial={false}>
            {showContextualRoomBar && (
              <ContextualRoomBar
                activeRoomCode={roomCode}
                roomTitle={activeRoomMeta?.title}
                hasCustomTheme={hasCustomRoomTheme}
                canDirectAdmin={canDirectAdmin}
                onOpenRoomModal={() => {
                  setRoomInputDraft(roomCode);
                  setRoomModalOpen(true);
                }}
                onOpenAdmin={handleOpenAdminAccess}
              />
            )}
          </AnimatePresence>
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
              canDirectAdmin={canDirectAdmin}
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
              onOpenAdmin={handleOpenAdminAccess}
              onOpenLocalPractice={() => {
                setShowConfetti(false);
                setLocalPracticeTargetRoom(roomCode || '');
                setScreen('local_practice');
              }}
              onNavigateToClasses={() => {
                setShowConfetti(false);
                setScreen('my_classes');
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
              recentRooms={lobbyRecentRooms}
              onOpenGallery={() => {
                setShowConfetti(false);
                setScreen('gallery');
              }}
              onSelectRecentRoom={(targetRoom) => {
                handleSwitchRoom(targetRoom);
                setRoomGateUnlocked(true);
                setRoomGateError('');
                notify(
                  `Masuk ke kelas ${targetRoom ? `#${targetRoom}` : '#UMUM'}`
                );
              }}
              onSelectCompletedClassRoom={(targetRoom) => {
                handleSwitchRoom(targetRoom);
                setRoomGateUnlocked(true);
                setScreen('lobby');
                notify(
                  `Masuk ke kelas ${targetRoom ? `#${targetRoom}` : 'Umum'}`
                );
              }}
              onNotify={(msg, tone) => notify(msg, tone)}
            />
          )}

          {screen === 'my_classes' && (
            <MyClassesScreen
              authUser={authUser}
              ownedRooms={ownedRooms}
              roomSessionStates={mergedRoomSessionStates}
              completedClasses={completedClasses}
              questionPacks={questionPacks}
              quizHistory={userQuizHistory}
              activeRoomCode={roomCode}
              activeRoomMeta={activeRoomMeta}
              activeSessionState={sessionState}
              umumSessionState={umumSessionState}
              activeSettings={settings}
              activeQuestionCount={questions.length}
              canDirectAdmin={canDirectAdmin}
              canManageActiveRoom={canManageActiveRoom}
              canManageUmum={canManageUmum}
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
              onPracticeRoom={(targetRoom) => {
                setShowConfetti(false);
                setLocalPracticeTargetRoom(targetRoom);
                setScreen('local_practice');
              }}
              onOpenAdminForActiveRoom={handleOpenAdminAccess}
              onToggleRoomDisabled={handleToggleRoomDisabled}
              onCreateRoom={handleCreateOwnedRoom}
              onUpdateRoom={handleUpdateOwnedRoom}
              onDeleteRoom={handleDeleteOwnedRoom}
              onCheckRoomAvailability={checkRoomAvailabilityCloud}
              onNotify={notify}
            />
          )}

          {screen === 'local_practice' && (
            <LocalPracticeScreen
              activeRoomCode={roomCode}
              activeRoomTitle={activeRoomMeta?.title}
              activeRoomThemeColor={activeRoomMeta?.themeColor}
              activeRoomQuestions={questions}
              ownedRooms={ownedRooms}
              recentRooms={lobbyRecentRooms}
              completedClasses={completedClasses}
              initialTargetRoomCode={localPracticeTargetRoom}
              onStartLocalPractice={startLocalPracticeRun}
              onBack={() => setScreen('lobby')}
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
              newlyUnlockedBadgeIds={savedRecord?.badgesUnlocked}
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
                playerName={
                  isLocalPractice
                    ? playerName.trim() || 'Peserta Lokal'
                    : playerName || 'Peserta'
                }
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
                gameplayMode={isLocalPractice ? 'classic' : settings.gameplayMode}
                voyageProgress={isLocalPractice ? null : voyageProgress}
                bossState={isLocalPractice ? null : bossState}
                bossPresetId={settings.bossPresetId || 'naga_basuki'}
                damageDealt={damageDealt}
                livesLeft={livesLeft}
                maxLives={maxLivesSetting}
                eliminated={isLocalPractice ? false : eliminated}
                feverState={feverState}
                hintsRemaining={hintsRemaining}
                revealedHint={revealedHint}
                onUseHint={handleUseHint}
                isBlitz={
                  isLocalPractice
                    ? false
                    : isBlitzQuestion(
                        currentQuestionIndex,
                        playDeck.length,
                        activeQuestion,
                        settings
                      )
                }
                isWagerRound={isLocalPractice ? false : isCurrentWagerRound}
                wagerLockedAmount={currentWagerLocked}
                wagerOptions={computeWagerOptions(score)}
                onSelectWager={handleSelectWager}
                hostPaced={Boolean(
                  !isLocalPractice &&
                    settings.hostPaced &&
                    sessionState.hostPaced &&
                    isLiveSessionMode(sessionMode)
                )}
                syncPhase={sessionState.syncPhase || 'question'}
                liveReactions={isLocalPractice ? [] : liveReactions}
                onSendLiveReaction={handleSendLiveReaction}
                onExitSpectatorToLeaderboard={() => finishQuiz()}
                teamName={
                  isLocalPractice ? undefined : resolvedTeamName || undefined
                }
                avatarId={avatarId}
                sabotageTarget={
                  isLocalPractice
                    ? null
                    : pickSabotageTarget(activePlayers, leaderboard, deviceId)
                }
                activePlayers={isLocalPractice ? [] : activePlayers}
                selfDeviceId={deviceId}
                showLiveLeaderboardToPlayers={
                  isLocalPractice ? false : settings.showLiveLeaderboardToPlayers
                }
                onOpenLiveLeaderboard={() => setLiveLbModalOpen(true)}
                gamificationEnabled={gamificationActive}
                enabledPowerups={enabledPowerups}
                streakEnabled={streakEnabled}
                milestoneDropsEnabled={
                  isLocalPractice ? false : milestoneDropsEnabled
                }
                currentStreak={currentStreak}
                compactMode={settings.compactMode}
                powerupInventory={powerupInventory}
                powerupUsedThisQuestion={powerupUsedThisQuestion}
                doubleScoreActive={doubleScoreActive}
                immuneQuestionsRemaining={immuneQuestionsRemaining}
                isFrozen={isLocalPractice ? false : isFrozen}
                freezeCountdown={freezeCountdown}
                freezeAttackerName={freezeAttackerName}
                tornadoCountdown={isLocalPractice ? 0 : tornadoCountdown}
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
                isLocalPractice={isLocalPractice}
                localPracticeUntimed={localPracticeUntimed}
                localPracticeRoomLabel={localPracticeRoomLabel}
                onExitLocalPractice={() => {
                  isLocalPracticeRef.current = false;
                  setIsLocalPractice(false);
                  setLocalPracticeUntimed(false);
                  setScreen('local_practice');
                }}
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
              gameplayMode={isLocalPractice ? 'classic' : settings.gameplayMode}
              bossState={isLocalPractice ? null : bossState}
              allowReplay={
                isLocalPractice ||
                (settings.allowReplay &&
                  (sessionMode === 'free' || sessionMode === 'live_started') &&
                  !isSessionTimeExpired(sessionState, settings))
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
                if (isLocalPractice && localPracticeCustomDeck) {
                  startLocalPracticeRun({
                    roomCode: localPracticeTargetRoom || '',
                    roomLabel: localPracticeRoomLabel,
                    questions: localPracticeCustomDeck,
                    untimed: localPracticeUntimed,
                  });
                  return;
                }
                if (playerName.trim()) {
                  startGameplay(playerName.trim(), sessionMode, liveRunId);
                } else {
                  setScreen('lobby');
                }
              }}
              onBackToLobby={() => {
                setShowConfetti(false);
                isLocalPracticeRef.current = false;
                setIsLocalPractice(false);
                setLocalPracticeUntimed(false);
                setScreen('lobby');
              }}
              isLocalPractice={isLocalPractice}
              localPracticeRoomLabel={localPracticeRoomLabel}
              onChooseMorePractice={() => {
                setShowConfetti(false);
                isLocalPracticeRef.current = false;
                setIsLocalPractice(false);
                setLocalPracticeUntimed(false);
                setScreen('local_practice');
              }}
              onNotify={notify}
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
              onSaveAll={handleSaveAllAdmin}
              onSwitchRoom={handleSwitchRoom}
              onResetDefaultQuestions={handleResetDefaultQuestions}
              onImportQuestions={handleImportQuestions}
              onSaveQuestion={handleSaveQuestion}
              onDeleteQuestion={handleDeleteQuestion}
              onDeleteParticipant={handleDeleteParticipant}
              onResetAllLeaderboard={handleResetAllLeaderboard}
              onSyncQuestionsToCloud={handleSyncQuestionsToCloud}
              onClose={() => {
                setRoomGateUnlocked(true);
                setScreen('lobby');
              }}
              onNotify={notify}
            />
          )}
          </Suspense>
        </main>

        {/* Floating Cloud / Local Status Pill (Always visible without scrolling) */}
        <div
          data-testid="floating-cloud-status"
          className={`fixed left-3 sm:left-4 z-30 pointer-events-none transition-all ${
            screen === 'admin'
              ? 'bottom-[5.25rem] lg:bottom-4 hidden sm:inline-flex'
              : screen === 'quiz'
                ? 'bottom-3 sm:bottom-4 hidden lg:inline-flex'
                : 'bottom-3 sm:bottom-4 inline-flex'
          } bg-white/85 dark:bg-[#0D132B]/85 text-slate-700 dark:text-slate-200 text-[11px] font-semibold px-3 py-1.5 rounded-full border border-slate-200/80 dark:border-white/[0.1] items-center gap-1.5 backdrop-blur-xl shadow-sm`}
        >
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              cloudStatus === 'connected'
                ? 'bg-emerald-500 dark:bg-emerald-400'
                : cloudStatus === 'error'
                  ? 'bg-rose-500'
                  : 'bg-amber-500 dark:bg-amber-400'
            }`}
          />
          <span className="truncate max-w-[200px] sm:max-w-xs">{cloudLabel}</span>
        </div>

        {/* Quick Admin access when TopNavBar is hidden (e.g. Waiting Room) */}
        {!showTopNav && screen !== 'login' && screen !== 'quiz' && (
          <div className="fixed bottom-3 right-3 sm:bottom-4 sm:right-5 flex items-center gap-2 z-40">
            <button
              type="button"
              data-testid="floating-admin-btn"
              onClick={handleOpenAdminAccess}
              className="bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold px-4 py-1.5 rounded-full inline-flex items-center gap-1.5 shadow-md cursor-pointer transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Kelola Kelas</span>
            </button>
          </div>
        )}

        {/* Modal Ganti Kode Ruangan (Dari Lobby) */}
        {roomModalOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="room-modal-title"
            className="fixed inset-0 bg-slate-900/45 dark:bg-slate-950/75 backdrop-blur-md z-50 flex items-center justify-center p-4"
          >
            <div className="bg-white/95 dark:bg-[#0D132E]/95 border border-slate-200/80 dark:border-white/10 rounded-3xl p-6 sm:p-7 max-w-sm w-full shadow-2xl text-center relative backdrop-blur-xl">
              <button
                type="button"
                aria-label="Tutup modal ruangan"
                onClick={() => setRoomModalOpen(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-500/20 dark:to-teal-500/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center mx-auto mb-3">
                <DoorOpen className="w-5 h-5" />
              </div>
              <h3 id="room-modal-title" className="font-display text-lg font-extrabold text-slate-900 dark:text-white mb-1">
                Pilih Ruangan / Kelas
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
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
                className="w-full px-4 py-3 rounded-xl bg-slate-900/[0.03] dark:bg-white/[0.04] border-b-2 border-slate-300 dark:border-white/20 focus:border-emerald-500 dark:focus:border-emerald-400 text-slate-900 dark:text-white font-mono-num font-bold text-center text-sm tracking-wider mb-5 uppercase placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none transition-colors"
              />
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setRoomModalOpen(false)}
                  className="flex-1 bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200 dark:hover:bg-white/[0.1] text-slate-700 dark:text-slate-200 font-semibold py-2.5 rounded-full cursor-pointer transition-colors"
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
                  className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold py-2.5 rounded-full cursor-pointer"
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
            className="fixed inset-0 bg-slate-900/45 dark:bg-slate-950/75 backdrop-blur-md z-50 flex items-center justify-center p-4"
          >
            <div className="bg-white/95 dark:bg-[#0D132E]/95 border border-slate-200/80 dark:border-white/10 rounded-3xl p-6 sm:p-7 max-w-sm w-full shadow-2xl text-center relative backdrop-blur-xl">
              <button
                type="button"
                aria-label="Tutup modal admin"
                onClick={() => setAdminModalOpen(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-100 to-orange-100 dark:from-amber-400/20 dark:to-amber-500/10 text-amber-600 dark:text-amber-300 flex items-center justify-center mx-auto mb-3">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 id="admin-login-title" className="font-display text-lg font-extrabold text-slate-900 dark:text-white mb-1">
                Akses Dashboard Admin
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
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
                  className="arcade-btn w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold text-xs py-2.5 px-4 rounded-full mb-3 cursor-pointer"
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
                className="w-full px-4 py-3 rounded-xl bg-slate-900/[0.03] dark:bg-white/[0.04] border-b-2 border-slate-300 dark:border-white/20 focus:border-amber-500 dark:focus:border-amber-400 text-slate-900 dark:text-white font-mono-num font-bold text-center text-lg tracking-widest mb-2 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none transition-colors"
              />
              {adminPinError && (
                <p className="text-rose-600 dark:text-rose-400 text-xs mb-3" role="alert">
                  PIN salah! Silakan coba lagi.
                </p>
              )}
              <div className="flex gap-2.5 mt-4">
                <button
                  type="button"
                  onClick={() => setAdminModalOpen(false)}
                  className="flex-1 bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200 dark:hover:bg-white/[0.1] text-slate-700 dark:text-slate-200 font-semibold py-2.5 rounded-full cursor-pointer transition-colors"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleVerifyAdminPin}
                  className="flex-1 bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold py-2.5 rounded-full cursor-pointer"
                >
                  Masuk
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal Klasemen Live (Jika Diaktifkan Admin) */}
        {liveLbModalOpen && (
          <Suspense fallback={null}>
            <LiveLeaderboardModal
              isOpen={liveLbModalOpen}
              onClose={() => setLiveLbModalOpen(false)}
              leaderboard={leaderboard}
              activePlayers={activePlayers}
              totalQuestions={playDeck.length || questions.length}
              selfDeviceId={deviceId}
            />
          </Suspense>
        )}

        {/* Toast Notification */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              key="active-toast"
              role="status"
              data-testid="app-toast"
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className={`pointer-events-none fixed left-1/2 -translate-x-1/2 z-50 w-max max-w-[calc(100vw-2rem)] px-4 sm:px-5 py-2.5 rounded-2xl sm:rounded-full shadow-xl text-xs sm:text-sm font-bold text-center backdrop-blur-md inline-flex items-center justify-center gap-2 ${
                toastTone === 'success'
                  ? 'bg-emerald-600/95 dark:bg-emerald-500/95 text-white dark:text-slate-950 border border-emerald-400/50'
                  : 'bg-slate-900/95 dark:bg-white/95 text-white dark:text-slate-950'
              } ${
                screen === 'admin' ? 'bottom-32 sm:bottom-24' : 'bottom-14 sm:bottom-6'
              }`}
            >
              {toastTone === 'success' && (
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>{toastMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
