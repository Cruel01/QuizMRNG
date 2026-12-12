import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Anchor,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Check,
  CheckCircle2,
  Coins,
  Compass,
  Eye,
  EyeOff,
  Flame,
  Hourglass,
  ImageOff,
  KeyRound,
  Lightbulb,
  Link2,
  LogOut,
  Moon,
  Scissors,
  Shield,
  Ship,
  Shuffle,
  Snowflake,
  Sparkles,
  Star,
  Sun,
  Tornado,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
  ZoomIn,
} from 'lucide-react';
import { ALL_POWERUP_IDS } from '../quiz/questions';
import {
  formatCountdownClock,
  getDebuffMilestones,
  getPowerupDisplaySpec,
  getQuestionAnswerKeyDetails,
  getStreakRewardTarget,
  sanitizeImageUrl,
  type AnswerSpeedBadge,
  type FeverState,
  type WagerOption,
} from '../quiz/engine';
import { playPopClickFx } from '../quiz/soundFx';
import type { ThemeMode } from '../quiz/theme';
import type {
  ActivePlayer,
  BossPresetId,
  BossRaidState,
  GameplayMode,
  HostSyncPhase,
  LiveReactionEvent,
  LiveReactionKind,
  PowerupId,
  Question,
  VoyageProgressState,
} from '../quiz/types';
import { AnimatedFlameIcon, SpinningHourglassIcon } from './AnimatedIcons';
import { BossRaidHud } from './BossRaidHud';
import { LiveReactionBar } from './LiveReactionBar';
import { SurvivalHeartsBadge, SurvivalSpectatorOverlay } from './SurvivalSpectatorOverlay';
import { VoyageRoadmap } from './VoyageRoadmap';

export interface QuestionFeedbackState {
  isCorrect: boolean;
  isTimeout: boolean;
  userAnswer: string;
  correctAnswer: string;
  pointsEarned: number;
  explanation: string;
  speedBadge?: AnswerSpeedBadge | null;
  wagerDelta?: number;
  bossDamageDealt?: number;
  bossIsCrit?: boolean;
  lostLife?: boolean;
  healedLife?: boolean;
  shieldedLife?: boolean;
}

interface QuizScreenProps {
  question: Question;
  questionIndex: number;
  totalQuestions: number;
  answeredCount: number;
  playerName: string;
  score: number;
  correctCount: number;
  timeLeft: number;
  effectiveQuestionTime?: number;
  isGlobalTimer: boolean;
  globalTimeLeft: number;
  totalGlobalSeconds: number;
  gameplayMode: GameplayMode;
  voyageProgress: VoyageProgressState | null;
  bossState?: BossRaidState | null;
  bossPresetId?: BossPresetId;
  damageDealt?: number;
  livesLeft?: number;
  maxLives?: number;
  eliminated?: boolean;
  feverState?: FeverState;
  hintsRemaining?: number;
  revealedHint?: string | null;
  onUseHint?: () => void;
  isBlitz?: boolean;
  isWagerRound?: boolean;
  wagerLockedAmount?: number | null;
  wagerOptions?: WagerOption[];
  onSelectWager?: (amount: number) => void;
  hostPaced?: boolean;
  syncPhase?: HostSyncPhase;
  liveReactions?: LiveReactionEvent[];
  onSendLiveReaction?: (kind: LiveReactionKind, label: string) => void;
  onExitSpectatorToLeaderboard?: () => void;
  teamName?: string;
  avatarId?: string;
  sabotageTarget?: { deviceId: string; name: string; score: number } | null;
  activePlayers: ActivePlayer[];
  selfDeviceId: string;
  showLiveLeaderboardToPlayers: boolean;
  onOpenLiveLeaderboard: () => void;
  gamificationEnabled: boolean;
  enabledPowerups?: PowerupId[];
  streakEnabled?: boolean;
  milestoneDropsEnabled?: boolean;
  currentStreak: number;
  compactMode: boolean;
  powerupInventory: (PowerupId | null)[];
  powerupUsedThisQuestion: boolean;
  doubleScoreActive: boolean;
  immuneQuestionsRemaining: number;
  isFrozen: boolean;
  freezeCountdown: number;
  freezeAttackerName: string;
  tornadoCountdown: number;
  tornadoAttackerName: string;
  optionOrder: number[];
  eliminatedIndices: number[];
  selectedSingleIndex: number | null;
  selectedMultipleIndices: number[];
  textAnswer: string;
  orderSelection: number[];
  onMoveOrderItem: (fromPos: number, toPos: number) => void;
  matchSelection: number[];
  matchRightOrder: number[];
  onAssignMatchPair: (leftIdx: number, rightOrigIdx: number) => void;
  glitchShake: boolean;
  feedback: QuestionFeedbackState | null;
  suppressFeedbackPopup?: boolean;
  isMuted: boolean;
  onToggleMute: () => void;
  themeMode?: ThemeMode;
  onToggleTheme?: () => void;
  onSelectSingle: (origIdx: number) => void;
  onToggleMultiple: (origIdx: number) => void;
  onTextAnswerChange: (val: string) => void;
  onSubmitComplex: () => void;
  onNextQuestion: () => void;
  onActivatePowerup: (slotIndex: number) => void;
  isLocalPractice?: boolean;
  localPracticeUntimed?: boolean;
  localPracticeRoomLabel?: string;
  onExitLocalPractice?: () => void;
}

function PowerupIcon({
  id,
  gameplayMode = 'classic',
  className = 'w-5 h-5 shrink-0',
}: {
  id: PowerupId;
  gameplayMode?: GameplayMode;
  className?: string;
}) {
  const isVoyage = gameplayMode === 'voyage';
  switch (id) {
    case 'DOUBLE_SCORE':
      return <Zap className={`${className} text-amber-600 dark:text-amber-300`} />;
    case 'FIFTY_FIFTY':
      return isVoyage ? (
        <Compass className={`${className} text-sky-600 dark:text-sky-300`} />
      ) : (
        <Scissors className={`${className} text-sky-600 dark:text-sky-300`} />
      );
    case 'SHIELD':
      return <Shield className={`${className} text-emerald-600 dark:text-emerald-300`} />;
    case 'FREEZE_LEADER':
      return isVoyage ? (
        <Anchor className={`${className} text-cyan-600 dark:text-cyan-300`} />
      ) : (
        <Snowflake className={`${className} text-cyan-600 dark:text-cyan-300`} />
      );
    case 'GLITCH_SHUFFLE':
      return <Shuffle className={`${className} text-fuchsia-600 dark:text-fuchsia-300`} />;
    case 'TORNADO':
      return <Tornado className={`${className} text-rose-600 dark:text-rose-300`} />;
  }
}

export const QuizScreen: React.FC<QuizScreenProps> = ({
  question,
  questionIndex,
  totalQuestions,
  answeredCount,
  playerName,
  score,
  correctCount,
  timeLeft,
  effectiveQuestionTime,
  isGlobalTimer,
  globalTimeLeft,
  totalGlobalSeconds,
  gameplayMode,
  voyageProgress,
  bossState = null,
  bossPresetId = 'naga_basuki',
  damageDealt = 0,
  livesLeft = 3,
  maxLives = 3,
  eliminated = false,
  feverState,
  hintsRemaining = 0,
  revealedHint = null,
  onUseHint,
  isBlitz = false,
  isWagerRound = false,
  wagerLockedAmount = null,
  wagerOptions = [],
  onSelectWager,
  hostPaced = false,
  syncPhase = 'question',
  liveReactions = [],
  onSendLiveReaction,
  onExitSpectatorToLeaderboard,
  teamName,
  avatarId,
  sabotageTarget = null,
  activePlayers,
  selfDeviceId,
  showLiveLeaderboardToPlayers,
  onOpenLiveLeaderboard,
  gamificationEnabled,
  enabledPowerups = ALL_POWERUP_IDS,
  streakEnabled = true,
  milestoneDropsEnabled = true,
  currentStreak,
  compactMode,
  powerupInventory,
  powerupUsedThisQuestion,
  doubleScoreActive,
  immuneQuestionsRemaining,
  isFrozen,
  freezeCountdown,
  freezeAttackerName,
  tornadoCountdown,
  tornadoAttackerName,
  optionOrder,
  eliminatedIndices,
  selectedSingleIndex,
  selectedMultipleIndices,
  textAnswer,
  orderSelection,
  onMoveOrderItem,
  matchSelection,
  matchRightOrder,
  onAssignMatchPair,
  glitchShake,
  feedback,
  suppressFeedbackPopup = false,
  isMuted,
  onToggleMute,
  themeMode = 'light',
  onToggleTheme,
  onSelectSingle,
  onToggleMultiple,
  onTextAnswerChange,
  onSubmitComplex,
  onNextQuestion,
  onActivatePowerup,
  isLocalPractice = false,
  localPracticeUntimed = false,
  localPracticeRoomLabel = '#UMUM',
  onExitLocalPractice,
}) => {
  const textInputRef = useRef<HTMLInputElement | null>(null);
  const [imgError, setImgError] = useState(false);
  const [imageZoomOpen, setImageZoomOpen] = useState(false);
  const [selectedMatchLeft, setSelectedMatchLeft] = useState<number | null>(null);
  const [feedbackPopupMinimized, setFeedbackPopupMinimized] = useState(false);
  const [showLocalAnswerKey, setShowLocalAnswerKey] = useState(false);
  const isDark = themeMode === 'dark';

  const safeImgUrl = sanitizeImageUrl(question.imageUrl);
  const awaitingWagerPick = Boolean(
    isWagerRound && wagerLockedAmount === null && !feedback && !eliminated
  );

  useEffect(() => {
    setImgError(false);
    setImageZoomOpen(false);
    setSelectedMatchLeft(null);
    setFeedbackPopupMinimized(false);
    setShowLocalAnswerKey(false);
  }, [questionIndex, safeImgUrl]);

  useEffect(() => {
    if (!feedback) {
      setFeedbackPopupMinimized(false);
    }
  }, [feedback]);

  useEffect(() => {
    if (question.type === 'TEXT' && !feedback && !isFrozen && !awaitingWagerPick && !eliminated) {
      const t = setTimeout(() => textInputRef.current?.focus(), 60);
      return () => clearTimeout(t);
    }
  }, [questionIndex, question.type, feedback, isFrozen, awaitingWagerPick, eliminated]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (imageZoomOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setImageZoomOpen(false);
        }
        return;
      }
      if (isFrozen || awaitingWagerPick || eliminated) return;
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (feedback) {
        if (!suppressFeedbackPopup && !hostPaced && e.key === 'Enter') {
          e.preventDefault();
          onNextQuestion();
        }
        return;
      }

      if (isTyping) return;

      const keyMap: Record<string, number> = {
        '1': 0,
        '2': 1,
        '3': 2,
        '4': 3,
        a: 0,
        b: 1,
        c: 2,
        d: 3,
      };

      if (question.type === 'MC' || question.type === 'TF') {
        const dispIdx = keyMap[e.key.toLowerCase()];
        if (dispIdx !== undefined && dispIdx < optionOrder.length) {
          const origIdx = optionOrder[dispIdx];
          if (!eliminatedIndices.includes(origIdx)) {
            e.preventDefault();
            onSelectSingle(origIdx);
          }
        } else if (e.key === 'Enter' && selectedSingleIndex !== null) {
          e.preventDefault();
          onSubmitComplex();
        }
      } else if (question.type === 'MS') {
        const dispIdx = keyMap[e.key.toLowerCase()];
        if (dispIdx !== undefined && dispIdx < optionOrder.length) {
          const origIdx = optionOrder[dispIdx];
          if (!eliminatedIndices.includes(origIdx)) {
            e.preventDefault();
            playPopClickFx();
            onToggleMultiple(origIdx);
          }
        } else if (e.key === 'Enter' && selectedMultipleIndices.length > 0) {
          e.preventDefault();
          onSubmitComplex();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    awaitingWagerPick,
    eliminated,
    eliminatedIndices,
    feedback,
    hostPaced,
    imageZoomOpen,
    isFrozen,
    onNextQuestion,
    onSelectSingle,
    onSubmitComplex,
    onToggleMultiple,
    optionOrder,
    question.type,
    selectedMultipleIndices.length,
    selectedSingleIndex,
    suppressFeedbackPopup,
  ]);

  const activeTimerMax = isGlobalTimer
    ? Math.max(1, totalGlobalSeconds)
    : Math.max(1, effectiveQuestionTime || question.time || 25);
  const activeTimerVal = isGlobalTimer ? globalTimeLeft : timeLeft;
  const timerPct = Math.max(
    0,
    Math.min(100, (activeTimerVal / activeTimerMax) * 100)
  );
  const urgentThreshold = isGlobalTimer ? 60 : 5;
  const warnThreshold = isGlobalTimer ? 180 : 12;
  const isUrgent =
    !localPracticeUntimed &&
    !isFrozen &&
    !awaitingWagerPick &&
    activeTimerVal <= urgentThreshold &&
    activeTimerVal > 0 &&
    (isGlobalTimer || !feedback);
  const streakTarget = getStreakRewardTarget(totalQuestions);
  const milestones = getDebuffMilestones(totalQuestions);
  const willDockAfterThis =
    gameplayMode === 'voyage' &&
    Boolean(feedback) &&
    Boolean(voyageProgress?.dockedIsland);
  const safeTotalQuestions = Math.max(1, totalQuestions);
  const remainingQuestions = Math.max(0, safeTotalQuestions - (questionIndex + 1));
  const questionProgressPct = Math.min(
    100,
    Math.round(((questionIndex + 1) / safeTotalQuestions) * 100)
  );
  const localAnswerKeyDetails = isLocalPractice
    ? getQuestionAnswerKeyDetails(question)
    : null;

  const typeLabelMap: Record<Question['type'], string> = {
    MC: 'Pilihan Ganda',
    TF: 'Benar / Salah',
    MS: 'Pilih Beberapa',
    TEXT: 'Isian Singkat',
    ORDER: 'Susun Urutan',
    MATCH: 'Pasangkan Kartu',
  };

  const letters = ['A', 'B', 'C', 'D'];
  const correctIndices = Array.isArray(question.answer)
    ? question.answer
    : typeof question.answer === 'number'
      ? [question.answer]
      : [];

  if (gameplayMode === 'survival' && eliminated) {
    return (
      <section aria-label="Mode Penonton Survival" className="space-y-4">
        <SurvivalSpectatorOverlay
          playerName={playerName}
          score={score}
          correctCount={correctCount}
          answeredCount={answeredCount}
          activePlayers={activePlayers}
          selfDeviceId={selfDeviceId}
          onSendLiveReaction={onSendLiveReaction}
          onExitToLeaderboard={() => onExitSpectatorToLeaderboard?.()}
        />
      </section>
    );
  }

  return (
    <section
      aria-label="Arena Kuis"
      className={compactMode ? 'space-y-2' : 'space-y-2.5'}
    >
      {/* Banner Latihan Mandiri Lokal */}
      {isLocalPractice && (
        <div
          data-testid="quiz-local-practice-banner"
          className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-emerald-500/20 dark:border-emerald-400/20"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>Latihan Mandiri (Lokal)</span>
            </span>
            <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="font-mono-num text-xs font-bold text-slate-700 dark:text-slate-200 truncate">
              {localPracticeRoomLabel}
            </span>
          </div>
          {onExitLocalPractice && (
            <button
              type="button"
              data-testid="exit-local-practice-btn"
              onClick={() => {
                playPopClickFx();
                onExitLocalPractice();
              }}
              className="px-3 py-1 rounded-full bg-slate-900/[0.04] hover:bg-rose-500/10 dark:bg-white/[0.06] dark:hover:bg-rose-500/15 text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-rose-700 dark:hover:text-rose-300 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar Latihan</span>
            </button>
          )}
        </div>
      )}

      {/* Progress Bar Linier Elegan — Progres & Sisa Soal */}
      <div
        data-testid="quiz-question-progress-bar"
        className="space-y-1"
      >
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-100">
            <span className="font-mono-num">
              Soal {questionIndex + 1} dari {safeTotalQuestions}
            </span>
            <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="font-mono-num text-emerald-700 dark:text-emerald-300">
              {questionProgressPct}%
            </span>
          </div>
          <span
            data-testid="quiz-questions-remaining-label"
            className="font-mono-num font-bold text-[11px] sm:text-xs text-slate-600 dark:text-slate-300"
          >
            {remainingQuestions > 0
              ? `${remainingQuestions} soal tersisa`
              : 'Soal terakhir'}
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="Progres pengerjaan soal"
          aria-valuenow={questionIndex + 1}
          aria-valuemin={1}
          aria-valuemax={safeTotalQuestions}
          className="w-full h-1.5 rounded-full bg-slate-200/80 dark:bg-white/[0.08] overflow-hidden"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 transition-all duration-300 ease-out"
            style={{ width: `${questionProgressPct}%` }}
          />
        </div>
      </div>

      {/* Open Slim HUD Strip (No Box Frame) */}
      <div className="pb-1 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 min-w-0">
          <span className="font-semibold text-emerald-700 dark:text-emerald-300 truncate">
            {question.category}
          </span>
          <span className="text-slate-300 dark:text-slate-600 hidden sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="text-slate-500 dark:text-slate-400 hidden sm:inline">
            {typeLabelMap[question.type]}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
          {gameplayMode === 'survival' && (
            <SurvivalHeartsBadge livesLeft={livesLeft} maxLives={maxLives} />
          )}

          {feverState && feverState.multiplier > 1 && (
            <span
              data-testid="fever-multiplier-badge"
              className="anim-fever-pulse inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-xs font-mono-num font-extrabold text-amber-800 dark:text-amber-200"
            >
              <Flame className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300" />
              {feverState.tierLabel}
            </span>
          )}

          {gamificationEnabled &&
            (doubleScoreActive || immuneQuestionsRemaining > 0) && (
              <div className="flex items-center gap-2 text-xs font-extrabold">
                {doubleScoreActive && (
                  <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
                    <Zap className="w-3.5 h-3.5" />
                    {gameplayMode === 'voyage' ? 'Layar 2x' : '2x'}
                  </span>
                )}
                {immuneQuestionsRemaining > 0 && (
                  <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
                    <Shield className="w-3.5 h-3.5" />
                    {gameplayMode === 'voyage' ? 'Lambung Baja' : 'Perisai'}
                  </span>
                )}
              </div>
            )}

          {/* Tier 2: Crisp Focal Timer & Score */}
          {localPracticeUntimed ? (
            <div
              data-testid="quiz-timer-display"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-300"
            >
              <Hourglass className="w-3.5 h-3.5" />
              <span>Santai (Tanpa Timer)</span>
            </div>
          ) : (
            <div
              data-testid="quiz-timer-display"
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-900/[0.04] dark:bg-white/[0.06] text-sm sm:text-base font-extrabold font-mono-num ${
                isUrgent ? 'text-rose-600 dark:text-rose-400 anim-urgent-tick' : 'text-slate-800 dark:text-slate-100'
              }`}
            >
              <SpinningHourglassIcon
                fast={isUrgent}
                className={`w-4 h-4 ${
                  isUrgent ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-300'
                }`}
              />
              {isGlobalTimer && (
                <span className="hidden sm:inline text-[11px] text-slate-500 dark:text-slate-400 font-sans font-semibold">
                  Sisa
                </span>
              )}
              <span
                className={
                  activeTimerVal <= urgentThreshold
                    ? 'text-rose-600 dark:text-rose-400 font-extrabold'
                    : 'text-slate-900 dark:text-white font-extrabold'
                }
              >
                {isGlobalTimer
                  ? formatCountdownClock(globalTimeLeft)
                  : `${Math.max(0, timeLeft)}d`}
              </span>
            </div>
          )}

          {/* Open Score Counter */}
          <div className="relative inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/12 dark:bg-amber-400/10">
            <Star className="w-4 h-4 text-amber-500 dark:text-amber-400 fill-amber-500 dark:fill-amber-400" />
            <span
              data-testid="quiz-score"
              className="font-mono-num font-extrabold text-base sm:text-lg text-slate-900 dark:text-white"
            >
              {score}
            </span>
            <AnimatePresence>
              {feedback?.isCorrect && feedback.pointsEarned > 0 && (
                <motion.span
                  key={`pop-${questionIndex}`}
                  initial={{ opacity: 0, y: 6, scale: 0.85 }}
                  animate={{ opacity: 1, y: -18, scale: 1 }}
                  exit={{ opacity: 0, y: -26 }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  className="pointer-events-none absolute -top-2 right-0 text-[11px] font-mono-num font-extrabold text-emerald-600 dark:text-emerald-400 whitespace-nowrap"
                >
                  +{feedback.pointsEarned}
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          {showLiveLeaderboardToPlayers && !isLocalPractice && (
            <button
              type="button"
              onClick={() => {
                playPopClickFx();
                onOpenLiveLeaderboard();
              }}
              aria-label="Lihat klasemen sementara"
              title="Klasemen Sementara"
              className="px-2.5 py-1 rounded-full hover:bg-amber-50 dark:hover:bg-white/[0.08] text-xs font-bold text-amber-700 dark:text-amber-300 inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Trophy className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Klasemen</span>
            </button>
          )}

          {onToggleTheme && (
            <button
              type="button"
              data-testid="theme-toggle-btn"
              onClick={() => {
                playPopClickFx();
                onToggleTheme();
              }}
              aria-label={isDark ? 'Aktifkan Mode Terang' : 'Aktifkan Mode Gelap'}
              title={isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
              className="p-2 rounded-full hover:bg-emerald-50 dark:hover:bg-white/[0.08] text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-300" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Aktifkan suara efek' : 'Bisukan suara efek'}
            title={isMuted ? 'Aktifkan suara efek' : 'Bisukan suara efek'}
            className="p-2 rounded-full hover:bg-emerald-50 dark:hover:bg-white/[0.08] text-slate-700 dark:text-slate-300 cursor-pointer transition-colors"
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-rose-500 dark:text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            )}
          </button>
        </div>
      </div>

      {/* Sleek 3px Timer Progress Bar (hidden when untimed local practice) */}
      {!localPracticeUntimed && (
        <div
          role="progressbar"
          aria-valuenow={Math.max(0, activeTimerVal)}
          aria-valuemin={0}
          aria-valuemax={activeTimerMax}
          aria-label={isGlobalTimer ? 'Sisa waktu kuis global' : 'Sisa waktu soal'}
          className="w-full bg-slate-200/70 dark:bg-white/[0.08] h-1.5 rounded-full overflow-hidden"
        >
          <div
            className={`h-full transition-all duration-1000 ease-linear rounded-full ${
              activeTimerVal <= urgentThreshold
                ? 'bg-rose-500'
                : activeTimerVal <= warnThreshold
                  ? 'bg-amber-500 dark:bg-amber-400'
                  : 'bg-gradient-to-r from-lime-400 via-emerald-500 to-teal-400'
            }`}
            style={{ width: `${timerPct}%` }}
          />
        </div>
      )}

      {/* Boss Raid Arena HUD */}
      {gameplayMode === 'boss_raid' && !isLocalPractice && (
        <BossRaidHud
          bossState={bossState}
          bossPresetId={bossPresetId}
          playerDamageDealt={damageDealt}
          compact
        />
      )}

      {/* Voyage Sea Roadmap */}
      {gameplayMode === 'voyage' && voyageProgress && !isLocalPractice && (
        <VoyageRoadmap
          progress={voyageProgress}
          answeredCount={answeredCount}
          totalQuestions={totalQuestions}
          teamName={teamName}
          avatarId={avatarId}
          activePlayers={activePlayers}
          selfDeviceId={selfDeviceId}
        />
      )}

      {/* Bar Sorakan & Stiker Live */}
      {onSendLiveReaction && !isLocalPractice && (
        <LiveReactionBar
          reactions={liveReactions}
          onSendReaction={onSendLiveReaction}
          compact
        />
      )}

      {/* Open Arsenal Buff & Debuff Strip (Progressive Disclosure: slim status when 0 items, cards when earned) */}
      {gamificationEnabled && enabledPowerups.length > 0 && (
        <div
          data-testid="quiz-gamification-bar"
          className="border-b border-slate-200/60 dark:border-white/[0.08] pb-2 space-y-1.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-white">
                {gameplayMode === 'voyage' ? (
                  <Ship className="w-3.5 h-3.5 text-sky-600 dark:text-sky-300 shrink-0" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300 shrink-0" />
                )}
                <span>
                  {gameplayMode === 'voyage'
                    ? 'Bekal Kapal'
                    : enabledPowerups.some(
                          (id) => getPowerupDisplaySpec(id, gameplayMode).kind === 'debuff'
                        )
                      ? 'Buff & Debuff'
                      : 'Buff Aktif'}
                </span>
              </span>

              {streakEnabled ? (
                <>
                  <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-700 dark:text-amber-300 font-mono-num shrink-0">
                    <AnimatedFlameIcon
                      active={currentStreak > 0}
                      className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400"
                    />
                    Streak {currentStreak}/{streakTarget}
                  </span>
                  <div
                    className="grid gap-1 w-20 shrink-0"
                    style={{
                      gridTemplateColumns: `repeat(${streakTarget}, minmax(0, 1fr))`,
                    }}
                    aria-hidden="true"
                  >
                    {Array.from({ length: streakTarget }).map((_, i) => (
                      <div
                        key={i}
                        className={`h-1.5 rounded-full transition-colors ${
                          i < currentStreak
                            ? 'bg-amber-500 dark:bg-amber-400'
                            : 'bg-slate-200 dark:bg-white/[0.1]'
                        }`}
                      />
                    ))}
                  </div>
                  {currentStreak >= 2 && (
                    <span className="font-mono-num font-extrabold text-xs text-emerald-600 dark:text-emerald-400">
                      Kombo x{currentStreak}!
                    </span>
                  )}
                  {milestoneDropsEnabled &&
                    enabledPowerups.some(
                      (id) => getPowerupDisplaySpec(id, gameplayMode).kind === 'debuff'
                    ) &&
                    milestones.length > 0 && (
                      <span className="hidden md:inline text-[11px] text-slate-500 dark:text-slate-400">
                        · Drop #{milestones.join(', #')}
                      </span>
                    )}
                </>
              ) : (
                <span className="text-[11px] text-slate-600 dark:text-slate-300">
                  {enabledPowerups
                    .map((id) => getPowerupDisplaySpec(id, gameplayMode).name)
                    .join(', ')}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0 text-[11px] font-bold">
              {(() => {
                const readyCount = powerupInventory.filter(Boolean).length;
                if (readyCount === 0) {
                  return (
                    <span className="text-slate-500 dark:text-slate-400">
                      0/2 Item · Jawab {streakTarget}x beruntun untuk membuka slot
                    </span>
                  );
                }
                if (powerupUsedThisQuestion) {
                  return (
                    <span className="text-slate-600 dark:text-slate-300">
                      1 item dipakai di soal ini
                    </span>
                  );
                }
                return (
                  <span className="text-amber-700 dark:text-amber-300 font-mono-num">
                    {readyCount}/2 Item Siap Dipakai!
                  </span>
                );
              })()}
            </div>
          </div>

          {powerupInventory.some(Boolean) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[0, 1].map((slotIdx) => {
                const itemId = powerupInventory[slotIdx];
                const spec = itemId
                  ? getPowerupDisplaySpec(itemId, gameplayMode)
                  : null;
                if (!spec || !itemId) {
                  return (
                    <div
                      key={slotIdx}
                      className="rounded-xl bg-slate-900/[0.025] dark:bg-white/[0.03] px-2.5 py-1.5 flex items-center gap-2.5 min-h-[38px]"
                    >
                      <div className="w-6 h-6 rounded-full bg-slate-900/[0.05] dark:bg-white/[0.06] text-slate-400 dark:text-slate-500 font-mono-num font-extrabold text-[11px] flex items-center justify-center shrink-0">
                        {slotIdx + 1}
                      </div>
                      <div className="min-w-0 text-left">
                        <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 leading-tight">
                          {gameplayMode === 'voyage'
                            ? `Peti Bekal #${slotIdx + 1} Kosong`
                            : `Slot #${slotIdx + 1} Kosong`}
                        </div>
                      </div>
                    </div>
                  );
                }

                const disabled =
                  powerupUsedThisQuestion || isFrozen || Boolean(feedback);
                const isBuff = spec.kind === 'buff';
                const isDouble = itemId === 'DOUBLE_SCORE';
                const slotSurface = isBuff
                  ? isDouble
                    ? 'bg-amber-400/12 dark:bg-amber-400/10'
                    : 'bg-emerald-400/12 dark:bg-emerald-400/10'
                  : 'bg-rose-400/12 dark:bg-rose-500/10';
                const medallionStyle = isBuff
                  ? isDouble
                    ? 'bg-amber-200/70 dark:bg-amber-400/20'
                    : 'bg-emerald-200/70 dark:bg-emerald-400/20'
                  : 'bg-rose-200/70 dark:bg-rose-400/20';
                const kindBadgeStyle = isBuff
                  ? isDouble
                    ? 'text-amber-700 dark:text-amber-300'
                    : 'text-emerald-700 dark:text-emerald-300'
                  : 'text-rose-700 dark:text-rose-300';

                return (
                  <motion.div
                    key={`${slotIdx}-${itemId}`}
                    initial={{ scale: 0.94, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className={`rounded-xl ${slotSurface} px-2.5 py-1.5 flex items-center justify-between gap-2`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${medallionStyle}`}
                      >
                        <PowerupIcon
                          id={itemId}
                          gameplayMode={gameplayMode}
                          className="w-4 h-4"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white leading-tight truncate">
                          {spec.name}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-1.5 text-[11px] leading-snug">
                          <span className={`font-bold ${kindBadgeStyle}`}>
                            {isBuff ? 'Buff' : 'Debuff'}
                          </span>
                          <span className="text-slate-400" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-slate-600 dark:text-slate-300 truncate">
                            {spec.shortEffect}
                          </span>
                        </div>
                        {!isBuff && (
                          <div className="text-[10px] font-semibold text-rose-700 dark:text-rose-200/90 truncate">
                            {sabotageTarget
                              ? `Target: ${sabotageTarget.name}`
                              : 'Mode Solo: +100 poin'}
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={disabled}
                      title={spec.desc}
                      onClick={() => onActivatePowerup(slotIdx)}
                      className={`min-h-[34px] px-3.5 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        isBuff
                          ? 'arcade-btn-amber bg-amber-400 hover:bg-amber-300 text-slate-950'
                          : 'arcade-btn bg-rose-500 hover:bg-rose-400 text-white'
                      }`}
                    >
                      {spec.actionLabel}
                    </button>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Open Question Stage (Zero Outer Enclosing Box) */}
      <motion.div
        key={questionIndex}
        initial={{ opacity: 0, y: 8, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className={`relative pt-1 ${
          gamificationEnabled && tornadoCountdown > 0
            ? 'tornado-storm-active'
            : ''
        }`}
      >
        {gamificationEnabled &&
          (doubleScoreActive || immuneQuestionsRemaining > 0) && (
            <div
              data-testid="active-buffs-banner"
              className="mb-3 flex flex-wrap items-center gap-3"
            >
              {doubleScoreActive && (
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-700 dark:text-amber-300">
                  <Zap className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {gameplayMode === 'voyage'
                      ? 'Layar Emas 2x Aktif — Poin digandakan!'
                      : 'Skor 2x Aktif — Poin soal ini digandakan!'}
                  </span>
                </div>
              )}
              {immuneQuestionsRemaining > 0 && (
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                  <Shield className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {gameplayMode === 'voyage'
                      ? `Lambung Baja Aktif (${immuneQuestionsRemaining} soal)`
                      : `Perisai Aktif (${immuneQuestionsRemaining} soal)`}
                  </span>
                </div>
              )}
            </div>
          )}

        {gamificationEnabled && tornadoCountdown > 0 && (
          <div
            role="alert"
            className="mb-3 rounded-xl bg-fuchsia-500/10 px-4 py-2 flex items-center justify-between gap-2 text-xs text-fuchsia-800 dark:text-fuchsia-200"
          >
            <div className="flex items-center gap-2 font-bold min-w-0">
              <Tornado className="w-4 h-4 text-fuchsia-600 dark:text-fuchsia-300 shrink-0 animate-spin" />
              <span className="truncate">
                Badai Puting Beliung dari {tornadoAttackerName || 'lawan'}! Layar terguncang &amp; opsi teracak!
              </span>
            </div>
            <span className="font-mono-num font-extrabold text-fuchsia-700 dark:text-fuchsia-300 shrink-0">
              {tornadoCountdown}d
            </span>
          </div>
        )}

        {gamificationEnabled && isFrozen && (
          <div
            role="alert"
            className="absolute inset-0 z-30 bg-sky-900/95 dark:bg-sky-950/95 backdrop-blur-md flex flex-col items-center justify-center text-center p-6 rounded-3xl"
          >
            <div className="w-14 h-14 rounded-full bg-sky-400/20 text-sky-300 flex items-center justify-center mb-3 animate-bounce">
              {gameplayMode === 'voyage' ? (
                <Anchor className="w-8 h-8" />
              ) : (
                <Snowflake className="w-8 h-8" />
              )}
            </div>
            <h3 className="font-display text-xl sm:text-2xl font-extrabold text-sky-100 mb-1">
              {gameplayMode === 'voyage'
                ? 'Kapal Tertahan Jangkar Es!'
                : 'Layarmu Dibekukan!'}
            </h3>
            <p className="text-xs sm:text-sm text-sky-100/90 max-w-sm mb-3">
              {freezeAttackerName || 'Pemain lain'} mengirim serangan es! Timer dijeda sementara hingga es mencair.
            </p>
            <div className="bg-sky-300 text-slate-950 font-extrabold px-4 py-1.5 rounded-full text-xs sm:text-sm font-mono-num">
              Mencair dalam {Math.max(0, freezeCountdown)} detik...
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="sm:hidden font-semibold">{typeLabelMap[question.type]}</span>
            {isBlitz && (
              <span
                data-testid="blitz-round-banner"
                className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-3 py-0.5 text-[11px] font-extrabold text-sky-700 dark:text-sky-300"
              >
                <Zap className="w-3.5 h-3.5" />
                RONDE BLITZ · POIN 2X · WAKTU KILAT
              </span>
            )}
            {isWagerRound && wagerLockedAmount !== null && (
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-amber-700 dark:text-amber-300 font-mono-num">
                <Coins className="w-3.5 h-3.5" />
                Taruhan Terkunci: {wagerLockedAmount} poin
              </span>
            )}
            {!feedback && !awaitingWagerPick && question.type !== 'TEXT' && question.type !== 'ORDER' && question.type !== 'MATCH' && (
              <span className="hidden sm:inline text-[11px] text-slate-400 dark:text-slate-500">
                {question.type === 'MS'
                  ? 'Pintasan keyboard: 1–4 / A–D pilih opsi, Enter konfirmasi'
                  : `Pintasan keyboard: tekan 1–${question.type === 'TF' ? '2 / A–B' : '4 / A–D'} pilih, Enter konfirmasi`}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isLocalPractice && (
              <button
                type="button"
                data-testid="quiz-local-answer-key-toggle"
                onClick={() => {
                  playPopClickFx();
                  setShowLocalAnswerKey((prev) => !prev);
                }}
                className={`min-h-[34px] px-3.5 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  showLocalAnswerKey
                    ? 'bg-emerald-500 text-slate-950 font-extrabold'
                    : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300'
                }`}
              >
                {showLocalAnswerKey ? (
                  <EyeOff className="w-3.5 h-3.5" />
                ) : (
                  <Eye className="w-3.5 h-3.5" />
                )}
                <span>
                  {showLocalAnswerKey ? 'Tutup Kunci Jawaban' : 'Lihat Kunci Jawaban'}
                </span>
              </button>
            )}

            {onUseHint && !feedback && !awaitingWagerPick && (
              <button
                type="button"
                data-testid="use-hint-btn"
                disabled={hintsRemaining <= 0 || Boolean(revealedHint) || isFrozen}
                onClick={() => {
                  playPopClickFx();
                  onUseHint();
                }}
                className="min-h-[34px] px-3.5 py-1 rounded-full bg-amber-400/15 hover:bg-amber-400/25 text-xs font-bold text-amber-700 dark:text-amber-300 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                <span>
                  {revealedHint
                    ? 'Petunjuk Dibuka'
                    : `Petunjuk (${hintsRemaining})`}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Panel Kunci Jawaban Lokal (Saat Latihan Mandiri) */}
        <AnimatePresence>
          {isLocalPractice && showLocalAnswerKey && localAnswerKeyDetails && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              data-testid="quiz-local-answer-key-panel"
              className="mb-4 rounded-2xl bg-emerald-500/10 dark:bg-emerald-400/10 border border-emerald-500/30 dark:border-emerald-400/30 p-4 space-y-2"
            >
              <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-800 dark:text-emerald-300">
                <KeyRound className="w-4 h-4 shrink-0" />
                <span>Kunci Jawaban &amp; Pembahasan</span>
              </div>
              <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>{localAnswerKeyDetails.answerText}</span>
              </div>
              {localAnswerKeyDetails.detailItems.length > 1 && (
                <ul className="text-xs text-slate-700 dark:text-slate-200 space-y-1 pl-6 list-disc">
                  {localAnswerKeyDetails.detailItems.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              )}
              {localAnswerKeyDetails.explanation && (
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pt-1 border-t border-emerald-500/20">
                  {localAnswerKeyDetails.explanation}
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Pilihan Taruhan Poin */}
        {awaitingWagerPick && onSelectWager && (
          <div
            data-testid="wager-picker-card"
            className="mb-5 py-4 border-t border-b border-amber-300/60 dark:border-amber-400/30 space-y-3"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-amber-400/20 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                <Coins className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                  Ronde Taruhan Poin Nusantara!
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Pilih poin yang dipertaruhkan sebelum timer soal #{questionIndex + 1} berjalan. Benar menambah taruhan; salah mengurangi taruhan!
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {wagerOptions.map((opt) => (
                <button
                  key={opt.pct}
                  type="button"
                  onClick={() => onSelectWager(opt.amount)}
                  className="glass-tile min-h-[52px] rounded-2xl px-3 py-2 text-center cursor-pointer"
                >
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-200">{opt.label}</div>
                  <div className="text-sm font-mono-num font-extrabold text-amber-700 dark:text-amber-300 mt-0.5">
                    {opt.amount} poin
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Spotlight #1: Dominant Question Typography */}
        <h2
          className={`font-display font-extrabold leading-tight text-slate-900 dark:text-white tracking-tight ${
            compactMode
              ? 'text-xl sm:text-2xl mb-3'
              : 'text-2xl sm:text-3xl mb-4'
          } ${awaitingWagerPick ? 'blur-sm select-none pointer-events-none opacity-45' : ''}`}
        >
          {question.question}
        </h2>

        {revealedHint && !awaitingWagerPick && (
          <div
            data-testid="revealed-hint-box"
            className="mb-3 rounded-xl bg-amber-400/10 px-3.5 py-2 flex items-start gap-2.5 text-xs sm:text-sm text-amber-900 dark:text-amber-100"
          >
            <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-300 shrink-0 mt-0.5" />
            <span>{revealedHint}</span>
          </div>
        )}

        {safeImgUrl && !awaitingWagerPick && (
          <div className="mb-3.5">
            {!imgError ? (
              <button
                type="button"
                onClick={() => {
                  playPopClickFx();
                  setImageZoomOpen(true);
                }}
                aria-label="Perbesar ilustrasi soal"
                className="group relative w-full rounded-2xl overflow-hidden bg-slate-900/[0.025] dark:bg-white/[0.03] max-h-40 flex items-center justify-center cursor-zoom-in transition"
              >
                <img
                  src={safeImgUrl}
                  alt={`Ilustrasi soal ${questionIndex + 1}`}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="max-h-40 w-auto object-contain mx-auto rounded-2xl"
                />
                <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-white/90 dark:bg-slate-950/85 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 shadow-sm">
                  <ZoomIn className="w-3.5 h-3.5" /> Perbesar
                </span>
              </button>
            ) : (
              <div className="rounded-2xl bg-slate-900/[0.025] dark:bg-white/[0.03] p-3 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <ImageOff className="w-4 h-4 text-slate-400" />
                <span>Gambar soal gagal dimuat dari tautan eksternal.</span>
              </div>
            )}
          </div>
        )}

        {/* Opsi Jawaban (Floating Glass Tiles) */}
        {!awaitingWagerPick && (
          <div className={glitchShake ? 'glitch-active' : ''}>
            {(question.type === 'MC' || question.type === 'TF') && (
              <div
                data-testid="options-grid-2x2"
                className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3"
              >
                {optionOrder.map((origIdx, dispIdx) => {
                  const optText = question.options?.[origIdx] ?? '';
                  const isEliminated = eliminatedIndices.includes(origIdx);
                  const isLocked = Boolean(feedback) || isFrozen || isEliminated;
                  const isCorrectChoice = origIdx === question.answer;
                  const isSelectedChoice = origIdx === selectedSingleIndex;

                  let btnClass =
                    'glass-tile text-slate-900 dark:text-slate-100';
                  let badgeClass =
                    'bg-slate-900/[0.06] dark:bg-white/[0.08] text-slate-700 dark:text-slate-200';

                  if (feedback) {
                    if (isCorrectChoice) {
                      btnClass =
                        'bg-gradient-to-r from-emerald-500 to-teal-500 border border-emerald-400 text-slate-950 font-extrabold shadow-lg';
                      badgeClass =
                        'bg-slate-950/15 text-slate-950';
                    } else if (isSelectedChoice && !feedback.isCorrect) {
                      btnClass = 'bg-rose-600 border border-rose-500 text-white shadow-lg';
                      badgeClass = 'bg-white/20 text-white';
                    } else {
                      btnClass =
                        'bg-slate-900/[0.02] dark:bg-white/[0.02] text-slate-400 opacity-40';
                    }
                  } else if (isEliminated) {
                    btnClass =
                      'bg-slate-900/[0.02] dark:bg-white/[0.02] text-slate-400 opacity-25 line-through';
                  } else if (isSelectedChoice) {
                    btnClass =
                      'backdrop-blur-md bg-emerald-500/14 dark:bg-emerald-400/15 border border-emerald-500 dark:border-emerald-400 ring-1 ring-emerald-500/35 dark:ring-emerald-400/40 text-slate-950 dark:text-white font-bold shadow-[0_12px_28px_-12px_rgba(16,185,129,0.32)]';
                    badgeClass =
                      'bg-emerald-500 text-slate-950 shadow-sm';
                  }

                  return (
                    <button
                      key={`${questionIndex}-${origIdx}`}
                      type="button"
                      disabled={isLocked}
                      aria-pressed={!feedback ? isSelectedChoice : undefined}
                      onClick={() => onSelectSingle(origIdx)}
                      className={`w-full text-left px-4 py-3 sm:py-3.5 rounded-2xl font-semibold text-base sm:text-lg flex items-center justify-between gap-3 min-h-[56px] sm:min-h-[64px] cursor-pointer disabled:cursor-default transition-all ${btnClass}`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0 flex-1">
                        <span
                          className={`w-9 h-9 rounded-full flex items-center justify-center font-mono-num font-extrabold text-sm shrink-0 transition-colors ${badgeClass}`}
                        >
                          {letters[dispIdx]}
                        </span>
                        <span className="flex-1 leading-snug">{optText}</span>
                      </div>
                      {!feedback && isSelectedChoice && (
                        <span
                          aria-hidden="true"
                          className="w-6 h-6 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center shrink-0"
                        >
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {question.type === 'MS' && (
              <div
                data-testid="options-grid-2x2"
                className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3"
              >
                {optionOrder.map((origIdx, dispIdx) => {
                  const optText = question.options?.[origIdx] ?? '';
                  const isEliminated = eliminatedIndices.includes(origIdx);
                  const isSelected = selectedMultipleIndices.includes(origIdx);
                  const isCorrectChoice = correctIndices.includes(origIdx);
                  const isLocked = Boolean(feedback) || isFrozen || isEliminated;

                  let btnClass =
                    'glass-tile text-slate-900 dark:text-slate-100';
                  if (feedback) {
                    if (isCorrectChoice) {
                      btnClass =
                        'bg-gradient-to-r from-emerald-500 to-teal-500 border border-emerald-400 text-slate-950 font-extrabold shadow-lg';
                    } else if (isSelected) {
                      btnClass = 'bg-rose-600 border border-rose-500 text-white shadow-lg';
                    } else {
                      btnClass =
                        'bg-slate-900/[0.02] dark:bg-white/[0.02] text-slate-400 opacity-40';
                    }
                  } else if (isEliminated) {
                    btnClass =
                      'bg-slate-900/[0.02] dark:bg-white/[0.02] text-slate-400 opacity-25 line-through';
                  } else if (isSelected) {
                    btnClass =
                      'bg-amber-400/15 border border-amber-400 text-slate-900 dark:text-white ring-1 ring-amber-400/50';
                  }

                  return (
                    <button
                      key={`${questionIndex}-${origIdx}`}
                      type="button"
                      disabled={isLocked}
                      onClick={() => {
                        playPopClickFx();
                        onToggleMultiple(origIdx);
                      }}
                      aria-pressed={isSelected}
                      className={`w-full text-left px-4 py-3 sm:py-3.5 rounded-2xl font-semibold text-base sm:text-lg flex items-center justify-between gap-3 min-h-[56px] sm:min-h-[64px] cursor-pointer disabled:cursor-default ${btnClass}`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span className="w-9 h-9 rounded-full bg-slate-900/[0.06] dark:bg-white/[0.08] text-slate-700 dark:text-slate-200 flex items-center justify-center font-mono-num font-extrabold text-sm shrink-0">
                          {letters[dispIdx]}
                        </span>
                        <span className="leading-snug">{optText}</span>
                      </div>
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-amber-400 text-slate-950'
                            : 'border border-slate-300 dark:border-white/25 bg-transparent'
                        }`}
                      >
                        {isSelected && <Check className="w-4 h-4 stroke-[3]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {question.type === 'TEXT' && (
              <div>
                <label htmlFor="text-answer-input" className="sr-only">
                  Jawaban singkat
                </label>
                <input
                  ref={textInputRef}
                  id="text-answer-input"
                  type="text"
                  value={textAnswer}
                  disabled={Boolean(feedback) || isFrozen}
                  onChange={(e) => onTextAnswerChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !feedback) onSubmitComplex();
                  }}
                  placeholder="Ketik jawabanmu di sini..."
                  autoComplete="off"
                  className="w-full px-4 py-4 rounded-2xl bg-slate-900/[0.03] dark:bg-white/[0.04] border-b-2 border-slate-300 dark:border-white/20 focus:border-emerald-500 dark:focus:border-emerald-400 text-slate-900 dark:text-white font-bold text-base sm:text-xl placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none disabled:opacity-60 transition-colors"
                />
              </div>
            )}

            {question.type === 'ORDER' && (
              <div data-testid="order-question-list" className="space-y-2.5">
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                  Susun item dari urutan pertama (#1) hingga terakhir menggunakan tombol panah naik/turun.
                </p>
                <div className="divide-y divide-slate-200/60 dark:divide-white/[0.07]">
                  {orderSelection.map((origIdx, pos) => {
                    const label = question.orderItems?.[origIdx] ?? '';
                    const isExactPos = Boolean(feedback) && origIdx === pos;
                    const rowClass = feedback
                      ? isExactPos
                        ? 'bg-emerald-500/15 text-emerald-900 dark:text-emerald-100 rounded-xl px-3'
                        : 'bg-rose-500/15 text-rose-900 dark:text-rose-100 rounded-xl px-3'
                      : 'text-slate-900 dark:text-slate-100';

                    return (
                      <div
                        key={`${questionIndex}-ord-${origIdx}`}
                        className={`py-3 flex items-center justify-between gap-3 ${rowClass}`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-8 h-8 rounded-full bg-slate-900/[0.05] dark:bg-white/[0.08] font-mono-num font-extrabold text-xs text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                            #{pos + 1}
                          </span>
                          <span className="font-semibold text-sm sm:text-base">{label}</span>
                        </div>

                        {!feedback && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={isFrozen || pos === 0}
                              aria-label={`Naikkan ${label}`}
                              onClick={() => {
                                playPopClickFx();
                                onMoveOrderItem(pos, pos - 1);
                              }}
                              className="min-w-[38px] min-h-[38px] rounded-full bg-slate-900/[0.04] hover:bg-emerald-50 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                            >
                              <ArrowUp className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              disabled={isFrozen || pos === orderSelection.length - 1}
                              aria-label={`Turunkan ${label}`}
                              onClick={() => {
                                playPopClickFx();
                                onMoveOrderItem(pos, pos + 1);
                              }}
                              className="min-w-[38px] min-h-[38px] rounded-full bg-slate-900/[0.04] hover:bg-emerald-50 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                            >
                              <ArrowDown className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {question.type === 'MATCH' && (
              <div data-testid="match-question-board" className="space-y-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Ketuk kartu kiri lalu ketuk kartu kanan pasangannya. Ketuk kartu kiri yang sudah berpasangan untuk mengganti.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div className="space-y-2.5">
                    {(question.matchPairs || []).map((pair, leftIdx) => {
                      const matchedRightIdx = matchSelection[leftIdx];
                      const hasMatch = typeof matchedRightIdx === 'number' && matchedRightIdx >= 0;
                      const isFocused = selectedMatchLeft === leftIdx;
                      const isCorrectPair =
                        Boolean(feedback) &&
                        hasMatch &&
                        matchedRightIdx === leftIdx;

                      let cardCls = 'glass-tile text-slate-900 dark:text-slate-100';
                      if (feedback) {
                        cardCls = isCorrectPair
                          ? 'bg-emerald-500/15 border border-emerald-400 text-emerald-900 dark:text-emerald-100'
                          : 'bg-rose-500/15 border border-rose-400/60 text-rose-900 dark:text-rose-100';
                      } else if (isFocused) {
                        cardCls = 'bg-sky-500/15 border border-sky-400 text-slate-900 dark:text-white';
                      } else if (hasMatch) {
                        cardCls = 'bg-amber-400/15 border border-amber-400 text-slate-900 dark:text-white';
                      }

                      return (
                        <button
                          key={`${questionIndex}-ml-${leftIdx}`}
                          type="button"
                          disabled={Boolean(feedback) || isFrozen}
                          onClick={() => {
                            playPopClickFx();
                            setSelectedMatchLeft((prev) => (prev === leftIdx ? null : leftIdx));
                          }}
                          className={`w-full text-left p-3.5 rounded-2xl font-semibold text-sm flex items-center justify-between gap-2.5 min-h-[52px] cursor-pointer disabled:cursor-default ${cardCls}`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-7 h-7 rounded-full bg-slate-900/[0.06] dark:bg-white/[0.08] font-mono-num font-extrabold text-xs text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                              {leftIdx + 1}
                            </span>
                            <span className="truncate">{pair.left}</span>
                          </div>
                          {hasMatch && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-white/80 dark:bg-white/10 px-2.5 py-0.5 text-[11px] text-amber-700 dark:text-amber-200 max-w-[130px] truncate shrink-0">
                              <Link2 className="w-3 h-3 shrink-0" />
                              {question.matchPairs?.[matchedRightIdx]?.right}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="space-y-2.5">
                    {matchRightOrder.map((rightOrigIdx) => {
                      const rightText = question.matchPairs?.[rightOrigIdx]?.right ?? '';
                      const pairedLeftIdx = matchSelection.findIndex((r) => r === rightOrigIdx);
                      const isPaired = pairedLeftIdx >= 0;

                      return (
                        <button
                          key={`${questionIndex}-mr-${rightOrigIdx}`}
                          type="button"
                          disabled={Boolean(feedback) || isFrozen}
                          onClick={() => {
                            if (selectedMatchLeft !== null) {
                              playPopClickFx();
                              onAssignMatchPair(selectedMatchLeft, rightOrigIdx);
                              const nextUnpaired = (question.matchPairs || []).findIndex(
                                (_, idx) => idx !== selectedMatchLeft && (matchSelection[idx] ?? -1) < 0
                              );
                              setSelectedMatchLeft(nextUnpaired >= 0 ? nextUnpaired : null);
                            }
                          }}
                          className={`w-full text-left p-3.5 rounded-2xl font-semibold text-sm flex items-center justify-between gap-2.5 min-h-[52px] cursor-pointer disabled:cursor-default ${
                            isPaired
                              ? 'bg-amber-400/15 border border-amber-400 text-amber-900 dark:text-amber-100'
                              : selectedMatchLeft !== null
                                ? 'glass-tile border-sky-400/60 text-slate-900 dark:text-white'
                                : 'glass-tile text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <span>{rightText}</span>
                          <span className="font-mono-num text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-white/80 dark:bg-white/10 text-sky-700 dark:text-sky-300 shrink-0">
                            {isPaired ? `[${pairedLeftIdx + 1}]` : 'Pilih'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Bar Aksi Terpadu: Konfirmasi Jawaban & Lanjut Soal Berikutnya */}
        {!awaitingWagerPick && (!feedback || !hostPaced || syncPhase === 'reveal') && (
          <div
            data-testid="quiz-action-bar"
            className="mt-3 sm:mt-4 pt-2.5 sm:pt-3 border-t border-slate-200/70 dark:border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
          >
            {!feedback ? (
              (() => {
                const canConfirm =
                  !isFrozen &&
                  (question.type === 'MC' || question.type === 'TF'
                    ? selectedSingleIndex !== null
                    : question.type === 'MS'
                      ? selectedMultipleIndices.length > 0
                      : question.type === 'TEXT'
                        ? textAnswer.trim().length > 0
                        : question.type === 'ORDER'
                          ? orderSelection.length > 0
                          : matchSelection.length === (question.matchPairs || []).length &&
                            !matchSelection.some((v) => v < 0));

                const selectedSingleDispIdx =
                  selectedSingleIndex !== null
                    ? optionOrder.indexOf(selectedSingleIndex)
                    : -1;
                const matchedPairsCount = matchSelection.filter((v) => v >= 0).length;
                const totalPairsCount = (question.matchPairs || []).length;

                let helperText = 'Pilih jawaban sebelum mengonfirmasi.';
                if (question.type === 'MC' || question.type === 'TF') {
                  helperText =
                    selectedSingleDispIdx >= 0
                      ? `Opsi ${letters[selectedSingleDispIdx]} dipilih · Klik konfirmasi atau tekan Enter`
                      : 'Pilih salah satu opsi jawaban di atas';
                } else if (question.type === 'MS') {
                  helperText =
                    selectedMultipleIndices.length > 0
                      ? `${selectedMultipleIndices.length} opsi dipilih · Siap dikonfirmasi`
                      : 'Pilih satu atau lebih opsi jawaban';
                } else if (question.type === 'TEXT') {
                  helperText =
                    textAnswer.trim().length > 0
                      ? 'Jawaban siap dikonfirmasi (Enter)'
                      : 'Ketik jawaban singkat pada kolom di atas';
                } else if (question.type === 'ORDER') {
                  helperText = 'Sesuaikan urutan #1–terakhir lalu konfirmasi';
                } else if (question.type === 'MATCH') {
                  helperText =
                    matchedPairsCount === totalPairsCount
                      ? `Semua ${totalPairsCount} pasangan lengkap · Siap dikonfirmasi`
                      : `${matchedPairsCount} dari ${totalPairsCount} pasangan dipilih`;
                }

                return (
                  <>
                    <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 min-w-0">
                      <span
                        aria-hidden="true"
                        className={`w-2 h-2 rounded-full shrink-0 transition-colors ${
                          canConfirm
                            ? 'bg-emerald-500 dark:bg-emerald-400'
                            : 'bg-slate-300 dark:bg-slate-600'
                        }`}
                      />
                      <span className="truncate font-medium">{helperText}</span>
                    </div>

                    <button
                      type="button"
                      data-testid="confirm-answer-btn"
                      disabled={!canConfirm}
                      onClick={() => {
                        playPopClickFx();
                        onSubmitComplex();
                      }}
                      className="arcade-btn w-full sm:w-auto sm:min-w-[260px] min-h-[52px] bg-gradient-to-r from-lime-400 via-emerald-400 to-teal-400 hover:from-lime-300 hover:via-emerald-300 hover:to-teal-300 disabled:from-slate-200 disabled:via-slate-200 disabled:to-slate-200 dark:disabled:from-white/10 dark:disabled:via-white/10 dark:disabled:to-white/10 disabled:text-slate-500 dark:disabled:text-slate-400 disabled:shadow-none text-slate-950 font-extrabold text-base px-7 py-3.5 rounded-full inline-flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed transition-all shrink-0 shadow-lg"
                    >
                      <Check className="w-5 h-5 stroke-[2.5]" />
                      <span>Konfirmasi Jawaban</span>
                    </button>
                  </>
                );
              })()
            ) : (
              <>
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                      feedback.isCorrect
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-rose-600 text-white'
                    }`}
                  >
                    {feedback.isCorrect ? (
                      <Check className="w-4 h-4 stroke-[3]" />
                    ) : (
                      <X className="w-4 h-4 stroke-[3]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white truncate">
                      {feedback.isCorrect
                        ? `Benar! +${feedback.pointsEarned} poin`
                        : feedback.isTimeout
                          ? `Waktu Habis · Jawaban: ${feedback.correctAnswer}`
                          : `Kurang Tepat · Jawaban: ${feedback.correctAnswer}`}
                    </div>
                    {feedback.explanation && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {feedback.explanation}
                      </p>
                    )}
                  </div>
                </div>

                {hostPaced ? (
                  <span className="text-xs font-bold text-sky-700 dark:text-sky-300 shrink-0">
                    Menunggu Host melanjutkan...
                  </span>
                ) : (
                  <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                    {!suppressFeedbackPopup && feedbackPopupMinimized && (
                      <button
                        type="button"
                        onClick={() => {
                          playPopClickFx();
                          setFeedbackPopupMinimized(false);
                        }}
                        className="px-4 py-3 rounded-full border border-slate-200/80 dark:border-white/[0.14] hover:border-emerald-400/60 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap"
                      >
                        Pembahasan
                      </button>
                    )}
                    <button
                      type="button"
                      data-testid="quiz-next-question-btn"
                      onClick={() => {
                        playPopClickFx();
                        onNextQuestion();
                      }}
                      className="arcade-btn flex-1 sm:flex-none sm:min-w-[260px] min-h-[52px] bg-gradient-to-r from-lime-400 via-emerald-400 to-teal-400 hover:from-lime-300 hover:via-emerald-300 hover:to-teal-300 text-slate-950 font-extrabold text-base px-7 py-3.5 rounded-full inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shadow-lg"
                    >
                      <span>
                        {willDockAfterThis && voyageProgress?.dockedIsland
                          ? `Berlabuh di ${voyageProgress.dockedIsland.name}`
                          : questionIndex + 1 < totalQuestions
                            ? 'Lanjut ke Soal Berikutnya'
                            : isLocalPractice
                              ? 'Lihat Hasil & Kunci Jawaban'
                              : 'Lihat Hasil & Leaderboard'}
                      </span>
                      <ArrowRight className="w-5 h-5" />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Status Terkunci saat Mode Serentak (Host-Paced) */}
        {hostPaced && feedback && syncPhase === 'question' && (
          <div
            data-testid="host-paced-waiting-card"
            className="mt-5 py-4 border-t border-b border-sky-300/60 dark:border-sky-400/30 flex items-center gap-3 text-xs sm:text-sm text-sky-900 dark:text-sky-100"
          >
            <Hourglass className="w-5 h-5 text-sky-600 dark:text-sky-300 shrink-0" />
            <div>
              <div className="font-extrabold text-slate-900 dark:text-white">
                Jawabanmu sudah terkunci!
              </div>
              <p className="text-xs text-sky-800 dark:text-sky-200/90 mt-0.5">
                Menunggu Host / Admin membuka pembahasan dan nilai untuk seluruh peserta...
              </p>
            </div>
          </div>
        )}
      </motion.div>

      {/* Popup Feedback & Pembahasan */}
      <AnimatePresence>
        {feedback &&
          !suppressFeedbackPopup &&
          !feedbackPopupMinimized &&
          (!hostPaced || syncPhase === 'reveal') && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="feedback-popup-title"
              data-testid="feedback-popup"
              className="fixed inset-0 z-40 bg-slate-900/45 dark:bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.94, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 6 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className={`w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white/95 dark:bg-[#0D132E]/95 rounded-3xl border shadow-2xl backdrop-blur-xl ${
                  feedback.isCorrect
                    ? 'border-emerald-400/60'
                    : 'border-rose-400/60'
                }`}
              >
                <div className="p-6 sm:p-7">
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                          feedback.isCorrect
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-rose-600 text-white'
                        }`}
                      >
                        {feedback.isCorrect ? (
                          <Check className="w-4 h-4 stroke-[3]" />
                        ) : (
                          <X className="w-4 h-4 stroke-[3]" />
                        )}
                      </div>
                      <h3
                        id="feedback-popup-title"
                        className={`font-display font-extrabold text-sm sm:text-base ${
                          feedback.isCorrect
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {feedback.isCorrect
                          ? 'Jawaban Benar!'
                          : feedback.isTimeout
                            ? `Waktu Habis! (Jawaban: ${feedback.correctAnswer})`
                            : `Kurang Tepat (Jawaban: ${feedback.correctAnswer})`}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {feedback.isCorrect && feedback.speedBadge && (
                        <span
                          data-testid="feedback-speed-badge"
                          className={`inline-flex items-center gap-1 text-[11px] font-extrabold ${
                            feedback.speedBadge.tier === 'lightning'
                              ? 'text-amber-700 dark:text-amber-300'
                              : feedback.speedBadge.tier === 'fast'
                                ? 'text-sky-700 dark:text-sky-300'
                                : 'text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          <Zap className="w-3 h-3" />
                          {feedback.speedBadge.label}
                        </span>
                      )}
                      <span className="font-mono-num font-bold text-xs sm:text-sm text-amber-700 dark:text-amber-300">
                        +{feedback.pointsEarned} poin
                      </span>
                    </div>
                  </div>

                  {(typeof feedback.wagerDelta === 'number' && feedback.wagerDelta !== 0) ||
                  (feedback.bossDamageDealt && feedback.bossDamageDealt > 0) ||
                  feedback.lostLife ||
                  feedback.healedLife ||
                  feedback.shieldedLife ? (
                    <div className="mb-3 flex flex-wrap gap-2 text-xs font-bold">
                      {typeof feedback.wagerDelta === 'number' && feedback.wagerDelta !== 0 && (
                        <span
                          className={`rounded-full px-3 py-1 font-mono-num ${
                            feedback.wagerDelta > 0
                              ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200'
                              : 'bg-rose-500/15 text-rose-800 dark:text-rose-200'
                          }`}
                        >
                          Taruhan: {feedback.wagerDelta > 0 ? `+${feedback.wagerDelta}` : feedback.wagerDelta} poin
                        </span>
                      )}
                      {feedback.bossDamageDealt && feedback.bossDamageDealt > 0 && (
                        <span className="rounded-full px-3 py-1 bg-rose-500/15 text-rose-800 dark:text-rose-200 font-mono-num">
                          Damage Bos: -{feedback.bossDamageDealt} HP
                          {feedback.bossIsCrit ? ' (CRIT!)' : ''}
                        </span>
                      )}
                      {feedback.lostLife && (
                        <span className="rounded-full px-3 py-1 bg-rose-500/15 text-rose-800 dark:text-rose-200">
                          -1 Nyawa Hati
                        </span>
                      )}
                      {feedback.shieldedLife && (
                        <span className="rounded-full px-3 py-1 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200">
                          Perisai Menjaga Nyawamu!
                        </span>
                      )}
                      {feedback.healedLife && (
                        <span className="rounded-full px-3 py-1 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200">
                          Kombo 4x! +1 Nyawa Hati Pulih
                        </span>
                      )}
                    </div>
                  ) : null}

                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    {feedback.explanation}
                  </p>

                  {hostPaced ? (
                    <div className="mt-5 pt-4 border-t border-slate-200/70 dark:border-white/[0.08] text-center text-xs font-bold text-sky-700 dark:text-sky-300">
                      Menunggu Host melanjutkan ke soal berikutnya...
                    </div>
                  ) : (
                    <div className="mt-5 flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5">
                      <button
                        type="button"
                        data-testid="popup-review-question-btn"
                        onClick={() => {
                          playPopClickFx();
                          setFeedbackPopupMinimized(true);
                        }}
                        className="px-4 py-3 rounded-full border border-slate-200/80 dark:border-white/[0.14] hover:border-emerald-400/60 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap"
                      >
                        Tinjau Soal
                      </button>
                      <button
                        type="button"
                        data-testid="popup-next-question-btn"
                        onClick={() => {
                          playPopClickFx();
                          onNextQuestion();
                        }}
                        className="arcade-btn flex-1 bg-gradient-to-r from-lime-400 via-emerald-400 to-teal-400 hover:from-lime-300 hover:via-emerald-300 hover:to-teal-300 text-slate-950 font-extrabold text-sm sm:text-base py-3.5 px-5 rounded-full inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <span>
                          {willDockAfterThis && voyageProgress?.dockedIsland
                            ? `Berlabuh di ${voyageProgress.dockedIsland.name}`
                            : questionIndex + 1 < totalQuestions
                              ? 'Lanjut ke Soal Berikutnya'
                              : isLocalPractice
                                ? 'Lihat Hasil & Kunci Jawaban'
                                : 'Lihat Hasil & Leaderboard'}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            </motion.div>
          )}
      </AnimatePresence>

      {/* Lightbox Perbesar Ilustrasi Soal */}
      <AnimatePresence>
        {imageZoomOpen && safeImgUrl && !imgError && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            role="dialog"
            aria-modal="true"
            aria-label={`Ilustrasi soal ${questionIndex + 1} diperbesar`}
            onClick={() => setImageZoomOpen(false)}
            className="fixed inset-0 z-50 bg-slate-900/80 dark:bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-4xl w-full bg-white/95 dark:bg-[#0D132E]/95 border border-slate-200/70 dark:border-white/10 rounded-3xl p-4 sm:p-5 shadow-2xl"
            >
              <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-200/70 dark:border-white/[0.08]">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Ilustrasi Soal {questionIndex + 1} · {question.category}
                </span>
                <button
                  type="button"
                  onClick={() => setImageZoomOpen(false)}
                  aria-label="Tutup pratinjau gambar"
                  className="inline-flex items-center gap-1 rounded-full bg-slate-900/[0.05] hover:bg-slate-900/[0.1] dark:bg-white/10 dark:hover:bg-white/20 px-3 py-1 text-xs font-bold text-slate-800 dark:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" /> Tutup
                </button>
              </div>
              <div className="max-h-[76vh] flex items-center justify-center overflow-auto">
                <img
                  src={safeImgUrl}
                  alt={`Ilustrasi soal ${questionIndex + 1} ukuran penuh`}
                  referrerPolicy="no-referrer"
                  className="max-h-[74vh] w-auto object-contain rounded-xl"
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
