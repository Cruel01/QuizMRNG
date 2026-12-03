import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Anchor,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  Coins,
  Compass,
  Flame,
  Hourglass,
  ImageOff,
  Lightbulb,
  Link2,
  Scissors,
  Shield,
  Ship,
  Shuffle,
  Snowflake,
  Sparkles,
  Star,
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
  getStreakRewardTarget,
  sanitizeImageUrl,
  type AnswerSpeedBadge,
  type FeverState,
  type WagerOption,
} from '../quiz/engine';
import { playPopClickFx } from '../quiz/soundFx';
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
  onSelectSingle: (origIdx: number) => void;
  onToggleMultiple: (origIdx: number) => void;
  onTextAnswerChange: (val: string) => void;
  onSubmitComplex: () => void;
  onNextQuestion: () => void;
  onActivatePowerup: (slotIndex: number) => void;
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
      return <Zap className={`${className} text-amber-300`} />;
    case 'FIFTY_FIFTY':
      return isVoyage ? (
        <Compass className={`${className} text-sky-300`} />
      ) : (
        <Scissors className={`${className} text-sky-300`} />
      );
    case 'SHIELD':
      return <Shield className={`${className} text-emerald-300`} />;
    case 'FREEZE_LEADER':
      return isVoyage ? (
        <Anchor className={`${className} text-cyan-300`} />
      ) : (
        <Snowflake className={`${className} text-cyan-300`} />
      );
    case 'GLITCH_SHUFFLE':
      return <Shuffle className={`${className} text-fuchsia-300`} />;
    case 'TORNADO':
      return <Tornado className={`${className} text-rose-300`} />;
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
  onSelectSingle,
  onToggleMultiple,
  onTextAnswerChange,
  onSubmitComplex,
  onNextQuestion,
  onActivatePowerup,
}) => {
  const textInputRef = useRef<HTMLInputElement | null>(null);
  const [imgError, setImgError] = useState(false);
  const [imageZoomOpen, setImageZoomOpen] = useState(false);
  const [selectedMatchLeft, setSelectedMatchLeft] = useState<number | null>(null);

  const safeImgUrl = sanitizeImageUrl(question.imageUrl);
  const awaitingWagerPick = Boolean(
    isWagerRound && wagerLockedAmount === null && !feedback && !eliminated
  );

  useEffect(() => {
    setImgError(false);
    setImageZoomOpen(false);
    setSelectedMatchLeft(null);
  }, [questionIndex, safeImgUrl]);

  useEffect(() => {
    if (question.type === 'TEXT' && !feedback && !isFrozen && !awaitingWagerPick && !eliminated) {
      const t = setTimeout(() => textInputRef.current?.focus(), 60);
      return () => clearTimeout(t);
    }
  }, [questionIndex, question.type, feedback, isFrozen, awaitingWagerPick, eliminated]);

  // Keyboard shortcuts:
  // - Escape closes zoomed question image
  // - MC / TF: 1-4 or A-D picks & submits immediately
  // - MS: 1-4 or A-D toggles option; Enter submits when >= 1 selected
  // - Feedback shown: Enter goes to next question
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
      className={compactMode ? 'space-y-2' : 'space-y-2.5 sm:space-y-3'}
    >
      {/* Top HUD Bar */}
      <div className="bg-[#131C31] border border-[#23304C] rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-300 min-w-0">
          <span className="font-mono-num font-bold text-white shrink-0">
            {questionIndex + 1} / {totalQuestions}
          </span>
          <span className="text-slate-600" aria-hidden="true">
            ·
          </span>
          <span className="font-semibold text-amber-300 truncate">
            {question.category}
          </span>
          <span className="text-slate-600 hidden sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="text-slate-400 hidden sm:inline">
            {typeLabelMap[question.type]}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0">
          {gameplayMode === 'survival' && (
            <SurvivalHeartsBadge livesLeft={livesLeft} maxLives={maxLives} />
          )}

          {feverState && feverState.multiplier > 1 && (
            <span
              data-testid="fever-multiplier-badge"
              className={`anim-fever-pulse inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-xs font-mono-num font-extrabold ${
                feverState.tier === 'inferno'
                  ? 'bg-rose-500/20 border-rose-400/55 text-rose-200'
                  : 'bg-amber-400/20 border-amber-400/55 text-amber-200'
              }`}
            >
              <Flame className="w-3.5 h-3.5 text-amber-300" />
              {feverState.tierLabel}
            </span>
          )}

          {gamificationEnabled &&
            (doubleScoreActive || immuneQuestionsRemaining > 0) && (
              <div className="flex items-center gap-2 text-xs font-extrabold">
                {doubleScoreActive && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-amber-400/20 border border-amber-400/45 px-2 py-0.5 text-amber-200">
                    <Zap className="w-3.5 h-3.5 text-amber-300" />
                    {gameplayMode === 'voyage' ? 'Layar 2x' : '2x'}
                  </span>
                )}
                {immuneQuestionsRemaining > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-400/20 border border-emerald-400/45 px-2 py-0.5 text-emerald-200">
                    <Shield className="w-3.5 h-3.5 text-emerald-300" />
                    {gameplayMode === 'voyage' ? 'Lambung Baja' : 'Perisai'}
                  </span>
                )}
              </div>
            )}

          {/* Spinning Hourglass Timer (Global vs Per-Question) */}
          <div
            data-testid="quiz-timer-display"
            className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold font-mono-num ${
              isUrgent ? 'text-rose-400 anim-urgent-tick' : 'text-slate-300'
            }`}
          >
            <SpinningHourglassIcon
              fast={isUrgent}
              className={`w-4 h-4 ${
                isUrgent ? 'text-rose-400' : 'text-amber-300'
              }`}
            />
            {isGlobalTimer && (
              <span className="hidden sm:inline text-[11px] text-slate-400 font-sans">
                Sisa Kuis
              </span>
            )}
            <span
              className={
                activeTimerVal <= urgentThreshold
                  ? 'text-rose-400 font-bold'
                  : 'text-white'
              }
            >
              {isGlobalTimer
                ? formatCountdownClock(globalTimeLeft)
                : `${Math.max(0, timeLeft)}d`}
            </span>
          </div>

          {/* Score Counter + Floating +pts Burst */}
          <div className="relative inline-flex items-center gap-1.5 bg-[#0B1120] border border-[#23304C] px-3 py-1 rounded-lg">
            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
            <span
              data-testid="quiz-score"
              className="font-mono-num font-extrabold text-sm sm:text-base text-white"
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
                  className="pointer-events-none absolute -top-2 right-1 text-[11px] font-mono-num font-extrabold text-emerald-400 whitespace-nowrap"
                >
                  +{feedback.pointsEarned}
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          {showLiveLeaderboardToPlayers && (
            <button
              type="button"
              onClick={() => {
                playPopClickFx();
                onOpenLiveLeaderboard();
              }}
              aria-label="Lihat klasemen sementara"
              title="Klasemen Sementara"
              className="arcade-btn px-2.5 py-2 rounded-lg bg-[#0B1120] border border-[#23304C] text-xs font-bold text-amber-300 hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Klasemen</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Aktifkan suara efek' : 'Bisukan suara efek'}
            title={isMuted ? 'Aktifkan suara efek' : 'Bisukan suara efek'}
            className="arcade-btn p-2 rounded-lg bg-[#0B1120] border border-[#23304C] text-slate-300 hover:text-white cursor-pointer"
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-emerald-400" />
            )}
          </button>
        </div>
      </div>

      {/* Timer Progress Bar */}
      <div
        role="progressbar"
        aria-valuenow={Math.max(0, activeTimerVal)}
        aria-valuemin={0}
        aria-valuemax={activeTimerMax}
        aria-label={isGlobalTimer ? 'Sisa waktu kuis global' : 'Sisa waktu soal'}
        className="w-full bg-[#0B1120] border border-[#23304C] h-2 rounded-full overflow-hidden"
      >
        <div
          className={`h-full transition-all duration-1000 ease-linear ${
            activeTimerVal <= urgentThreshold
              ? 'bg-rose-500'
              : activeTimerVal <= warnThreshold
                ? 'bg-amber-400'
                : 'bg-emerald-400'
          }`}
          style={{ width: `${timerPct}%` }}
        />
      </div>

      {/* Boss Raid Arena HUD */}
      {gameplayMode === 'boss_raid' && (
        <BossRaidHud
          bossState={bossState}
          bossPresetId={bossPresetId}
          playerDamageDealt={damageDealt}
        />
      )}

      {/* Voyage Sea Roadmap (Mode Berlayar Mencari Harta Karun) */}
      {gameplayMode === 'voyage' && voyageProgress && (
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
      {onSendLiveReaction && (
        <LiveReactionBar
          reactions={liveReactions}
          onSendReaction={onSendLiveReaction}
          compact={compactMode}
        />
      )}

      {/* Dek Arsenal Buff & Debuff (Menonjol, Terpisah Buff vs Debuff, & Bertema Pelayaran) */}
      {gamificationEnabled && enabledPowerups.length > 0 && (
        <div
          data-testid="quiz-gamification-bar"
          className={`rounded-2xl border-2 p-2.5 sm:p-3 space-y-2 transition-colors ${
            powerupInventory.some(Boolean) && !powerupUsedThisQuestion && !feedback
              ? 'bg-[#12203B] border-amber-400/55 shadow-[0_10px_28px_rgba(245,158,11,0.12)]'
              : gameplayMode === 'voyage'
                ? 'bg-[#101C36] border-sky-400/35 shadow-lg'
                : 'bg-[#131C31] border-[#23304C] shadow-lg'
          }`}
        >
          {/* Header Arsenal: Judul Mode + Streak Tracker + Status Item */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="space-y-1.5 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-white">
                  {gameplayMode === 'voyage' ? (
                    <Ship className="w-4 h-4 text-sky-300 shrink-0" />
                  ) : (
                    <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                  )}
                  <span>
                    {gameplayMode === 'voyage'
                      ? 'Bekal Kapal · Buff & Debuff'
                      : 'Arsenal Buff & Debuff'}
                  </span>
                </span>

                {streakEnabled && (
                  <>
                    <span className="text-slate-600" aria-hidden="true">
                      ·
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-300 font-mono-num shrink-0">
                      <AnimatedFlameIcon
                        active={currentStreak > 0}
                        className="w-4 h-4 text-amber-400"
                      />
                      Streak {currentStreak}/{streakTarget}
                    </span>
                    {currentStreak >= 2 && (
                      <motion.span
                        key={`combo-${currentStreak}`}
                        initial={{ scale: 0.75, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="font-mono-num font-extrabold text-xs text-emerald-400"
                      >
                        Kombo x{currentStreak}!
                      </motion.span>
                    )}
                  </>
                )}
              </div>

              {streakEnabled ? (
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <div
                    className="grid gap-1 w-full sm:w-44 shrink-0"
                    style={{
                      gridTemplateColumns: `repeat(${streakTarget}, minmax(0, 1fr))`,
                    }}
                    aria-hidden="true"
                  >
                    {Array.from({ length: streakTarget }).map((_, i) => (
                      <div
                        key={i}
                        className={`h-1.5 rounded-full transition-colors ${
                          i < currentStreak ? 'bg-amber-400' : 'bg-[#0B1120]'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] text-slate-300">
                    {enabledPowerups.length === 1
                      ? `${getPowerupDisplaySpec(enabledPowerups[0], gameplayMode).name} tiap ${streakTarget} benar`
                      : `Raih item tiap ${streakTarget} jawaban benar`}
                    {milestoneDropsEnabled &&
                    enabledPowerups.some(
                      (id) => getPowerupDisplaySpec(id, gameplayMode).kind === 'debuff'
                    ) &&
                    milestones.length > 0
                      ? ` · Drop Debuff di soal #${milestones.join(', #')}`
                      : ''}
                    {gameplayMode === 'voyage' ? ' · Hadiah pulau' : ''}
                  </span>
                </div>
              ) : (
                <div className="text-[11px] text-slate-300 font-medium">
                  Item aktif:{' '}
                  <span className="text-amber-300 font-bold">
                    {enabledPowerups
                      .map((id) => getPowerupDisplaySpec(id, gameplayMode).name)
                      .join(', ')}
                  </span>
                </div>
              )}
            </div>

            {/* Status Siap Pakai */}
            <div className="flex items-center gap-2 shrink-0 text-xs font-bold">
              {(() => {
                const readyCount = powerupInventory.filter(Boolean).length;
                if (readyCount === 0) {
                  return (
                    <span className="text-slate-400">
                      0/2 Slot Terisi
                    </span>
                  );
                }
                if (powerupUsedThisQuestion) {
                  return (
                    <span className="text-slate-300 bg-[#0B1120] border border-[#23304C] rounded-lg px-2.5 py-1">
                      1 item sudah dipakai di soal ini
                    </span>
                  );
                }
                return (
                  <span className="text-amber-200 bg-amber-400/15 border border-amber-400/45 rounded-lg px-2.5 py-1 font-mono-num">
                    {readyCount} Item Siap Dipakai!
                  </span>
                );
              })()}
            </div>
          </div>

          {/* 2 Kartu Slot Taktis Buff & Debuff */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[0, 1].map((slotIdx) => {
              const itemId = powerupInventory[slotIdx];
              const spec = itemId
                ? getPowerupDisplaySpec(itemId, gameplayMode)
                : null;
              if (!spec || !itemId) {
                return (
                  <div
                    key={slotIdx}
                    className="rounded-xl border border-dashed border-[#2B3D63] bg-[#0B1120]/70 px-3 py-2 flex items-center gap-3 min-h-[56px]"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#131C31] border border-[#23304C] text-slate-500 font-mono-num font-extrabold text-sm flex items-center justify-center shrink-0">
                      {slotIdx + 1}
                    </div>
                    <div className="min-w-0 text-left">
                      <div className="text-xs font-bold text-slate-300">
                        {gameplayMode === 'voyage'
                          ? `Peti Bekal #${slotIdx + 1} Kosong`
                          : `Slot Item #${slotIdx + 1} Kosong`}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                        {gameplayMode === 'voyage'
                          ? `Jawab ${streakTarget}x beruntun atau berlabuh di pulau untuk dapat Buff/Debuff.`
                          : `Raih streak ${streakTarget}x benar untuk mengisi slot ini.`}
                      </p>
                    </div>
                  </div>
                );
              }

              const disabled =
                powerupUsedThisQuestion || isFrozen || Boolean(feedback);
              const isBuff = spec.kind === 'buff';
              const isDouble = itemId === 'DOUBLE_SCORE';
              const cardBorderSurface = isBuff
                ? isDouble
                  ? 'border-amber-400/70 bg-gradient-to-br from-amber-500/15 via-[#0E182E] to-[#0B1120]'
                  : 'border-emerald-400/65 bg-gradient-to-br from-emerald-500/15 via-[#0E182E] to-[#0B1120]'
                : 'border-rose-400/70 bg-gradient-to-br from-rose-500/15 via-[#17122B] to-[#0B1120]';
              const medallionStyle = isBuff
                ? isDouble
                  ? 'bg-amber-400/20 border-amber-400/50'
                  : 'bg-emerald-400/20 border-emerald-400/50'
                : 'bg-rose-400/20 border-rose-400/50';
              const kindBadgeStyle = isBuff
                ? isDouble
                  ? 'text-amber-300'
                  : 'text-emerald-300'
                : 'text-rose-300';

              return (
                <motion.div
                  key={`${slotIdx}-${itemId}`}
                  initial={{ scale: 0.94, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className={`rounded-xl border-2 ${cardBorderSurface} p-3 sm:p-3.5 flex items-center justify-between gap-3 shadow-md`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${medallionStyle}`}
                    >
                      <PowerupIcon
                        id={itemId}
                        gameplayMode={gameplayMode}
                        className="w-5 h-5"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-white leading-tight">
                        {spec.name}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mt-1 text-[11px] sm:text-xs leading-snug">
                        <span className={`font-bold ${kindBadgeStyle}`}>
                          {isBuff
                            ? gameplayMode === 'voyage'
                              ? 'Buff Kapal'
                              : 'Buff'
                            : gameplayMode === 'voyage'
                              ? 'Debuff Bajak Laut'
                              : 'Debuff'}
                        </span>
                        <span className="text-slate-500" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-slate-300">{spec.shortEffect}</span>
                      </div>
                      {!isBuff && (
                        <div className="mt-1 text-[11px] font-semibold text-rose-200/90 truncate">
                          {sabotageTarget
                            ? `Target: ${sabotageTarget.name} (${sabotageTarget.score} poin)`
                            : 'Mode Solo: +100 poin bonus'}
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={disabled}
                    title={spec.desc}
                    onClick={() => onActivatePowerup(slotIdx)}
                    className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      isBuff
                        ? 'arcade-btn-amber bg-amber-400 hover:bg-amber-300 text-slate-950'
                        : 'arcade-btn bg-rose-400 hover:bg-rose-300 text-slate-950'
                    }`}
                  >
                    {spec.actionLabel}
                  </button>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {/* Kartu Pertanyaan */}
      <motion.div
        key={questionIndex}
        initial={{ opacity: 0, y: 8, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className={`relative bg-[#131C31] border border-[#23304C] rounded-2xl shadow-xl overflow-hidden ${
          compactMode ? 'p-4 sm:p-5' : 'p-4 sm:p-6'
        } ${
          gamificationEnabled && tornadoCountdown > 0
            ? 'tornado-storm-active border-fuchsia-400/60'
            : ''
        }`}
      >
        {/* Status Buff Aktif Menonjol di Dalam Kartu Soal */}
        {gamificationEnabled &&
          (doubleScoreActive || immuneQuestionsRemaining > 0) && (
            <div
              data-testid="active-buffs-banner"
              className="mb-4 flex flex-wrap items-center gap-2.5"
            >
              {doubleScoreActive && (
                <div className="inline-flex items-center gap-2 rounded-xl bg-amber-400/15 border border-amber-400/50 px-3 py-1.5 text-xs font-extrabold text-amber-200">
                  <Zap className="w-4 h-4 text-amber-300 shrink-0" />
                  <span>
                    {gameplayMode === 'voyage'
                      ? 'Layar Emas 2x Aktif — Poin berlayar soal ini digandakan!'
                      : 'Skor 2x Aktif — Poin soal ini digandakan!'}
                  </span>
                </div>
              )}
              {immuneQuestionsRemaining > 0 && (
                <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-400/15 border border-emerald-400/50 px-3 py-1.5 text-xs font-extrabold text-emerald-200">
                  <Shield className="w-4 h-4 text-emerald-300 shrink-0" />
                  <span>
                    {gameplayMode === 'voyage'
                      ? `Lambung Baja Aktif — Kebal serangan lawan (${immuneQuestionsRemaining} soal)`
                      : `Perisai Aktif — Kebal Debuff lawan (${immuneQuestionsRemaining} soal)`}
                  </span>
                </div>
              )}
            </div>
          )}

        {/* Banner Gangguan Puting Beliung (Tornado Debuff) */}
        {gamificationEnabled && tornadoCountdown > 0 && (
          <div
            role="alert"
            className="mb-4 rounded-xl bg-fuchsia-500/15 border border-fuchsia-400/45 px-4 py-2.5 flex items-center justify-between gap-2 text-xs text-fuchsia-200"
          >
            <div className="flex items-center gap-2 font-bold min-w-0">
              <Tornado className="w-4 h-4 text-fuchsia-300 shrink-0 animate-spin" />
              <span className="truncate">
                {gameplayMode === 'voyage'
                  ? `Puting Beliung Samudra dari ${tornadoAttackerName || 'kapal lawan'}! Dek terguncang & kompas opsi teracak!`
                  : `Badai Puting Beliung dari ${tornadoAttackerName || 'lawan'}! Layar terguncang & opsi teracak!`}
              </span>
            </div>
            <span className="font-mono-num font-extrabold text-fuchsia-300 shrink-0">
              {tornadoCountdown}d
            </span>
          </div>
        )}

        {/* Overlay Beku (Freeze Debuff) */}
        {gamificationEnabled && isFrozen && (
          <div
            role="alert"
            className="absolute inset-0 z-30 bg-sky-950/95 backdrop-blur-sm flex flex-col items-center justify-center text-center p-6 border border-sky-400/40 rounded-2xl"
          >
            <div className="w-14 h-14 rounded-2xl bg-sky-400/20 text-sky-300 flex items-center justify-center mb-3 animate-bounce">
              {gameplayMode === 'voyage' ? (
                <Anchor className="w-8 h-8" />
              ) : (
                <Snowflake className="w-8 h-8" />
              )}
            </div>
            <h3 className="text-xl sm:text-2xl font-extrabold text-sky-200 mb-1">
              {gameplayMode === 'voyage'
                ? 'Kapal Tertahan Jangkar Es!'
                : 'Layarmu Dibekukan!'}
            </h3>
            <p className="text-xs sm:text-sm text-sky-100/90 max-w-sm mb-3">
              {freezeAttackerName || 'Pemain lain'}{' '}
              {gameplayMode === 'voyage'
                ? 'melempar Jangkar Es ke kapalmu! Timer dijeda hingga es mencair.'
                : 'mengirim serangan es! Timer dijeda sementara hingga es mencair.'}
            </p>
            <div className="bg-sky-300 text-slate-950 font-extrabold px-4 py-1.5 rounded-lg text-xs sm:text-sm font-mono-num">
              Mencair dalam {Math.max(0, freezeCountdown)} detik...
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs text-slate-400">
          <div className="flex flex-wrap items-center gap-2">
            <span className="sm:hidden">{typeLabelMap[question.type]}</span>
            {isBlitz && (
              <span
                data-testid="blitz-round-banner"
                className="inline-flex items-center gap-1 rounded-lg bg-sky-500/20 border border-sky-400/50 px-2.5 py-0.5 text-[11px] font-extrabold text-sky-200"
              >
                <Zap className="w-3.5 h-3.5 text-sky-300" />
                RONDE BLITZ · POIN 2X · WAKTU KILAT
              </span>
            )}
            {isWagerRound && wagerLockedAmount !== null && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-400/20 border border-amber-400/50 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-200 font-mono-num">
                <Coins className="w-3.5 h-3.5 text-amber-300" />
                Taruhan Terkunci: {wagerLockedAmount} poin
              </span>
            )}
            {!feedback && !awaitingWagerPick && question.type !== 'TEXT' && question.type !== 'ORDER' && question.type !== 'MATCH' && (
              <span className="hidden sm:inline text-[11px] text-slate-500">
                {question.type === 'MS'
                  ? 'Pintasan keyboard: 1–4 / A–D pilih opsi, Enter kirim'
                  : `Pintasan keyboard: tekan 1–${question.type === 'TF' ? '2 / A–B' : '4 / A–D'}`}
              </span>
            )}
          </div>

          {onUseHint && !feedback && !awaitingWagerPick && (
            <button
              type="button"
              data-testid="use-hint-btn"
              disabled={hintsRemaining <= 0 || Boolean(revealedHint) || isFrozen}
              onClick={() => {
                playPopClickFx();
                onUseHint();
              }}
              className="arcade-btn min-h-[36px] px-3 py-1 rounded-lg bg-[#0B1120] hover:bg-slate-800 border border-amber-400/45 text-xs font-bold text-amber-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Lightbulb className="w-3.5 h-3.5 text-amber-300" />
              <span>
                {revealedHint
                  ? 'Petunjuk Dibuka'
                  : `Petunjuk (${hintsRemaining})`}
              </span>
            </button>
          )}
        </div>

        {/* Kartu Pilihan Taruhan Poin Sebelum Soal Dibuka */}
        {awaitingWagerPick && onSelectWager && (
          <div
            data-testid="wager-picker-card"
            className="mb-5 rounded-2xl border-2 border-amber-400/60 bg-gradient-to-br from-amber-500/15 via-[#131C31] to-[#0B1120] p-4 sm:p-5 space-y-3"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-400/50 text-amber-300 flex items-center justify-center shrink-0">
                <Coins className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-white">
                  Ronde Taruhan Poin Nusantara!
                </h3>
                <p className="text-xs text-slate-300">
                  Pilih jumlah poin yang ingin dipertaruhkan sebelum timer soal #{questionIndex + 1} berjalan. Jawaban benar menambah taruhanmu; salah mengurangi taruhan!
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {wagerOptions.map((opt) => (
                <button
                  key={opt.pct}
                  type="button"
                  onClick={() => onSelectWager(opt.amount)}
                  className="arcade-btn min-h-[52px] rounded-xl bg-[#0B1120] hover:bg-amber-400/15 border border-[#23304C] hover:border-amber-400 px-3 py-2.5 text-center cursor-pointer"
                >
                  <div className="text-xs font-bold text-slate-200">{opt.label}</div>
                  <div className="text-sm font-mono-num font-extrabold text-amber-300 mt-0.5">
                    {opt.amount} poin
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        <h2
          className={`font-bold leading-snug text-white ${
            compactMode
              ? 'text-base sm:text-xl mb-3'
              : 'text-lg sm:text-2xl mb-4'
          } ${awaitingWagerPick ? 'blur-sm select-none pointer-events-none opacity-45' : ''}`}
        >
          {question.question}
        </h2>

        {revealedHint && !awaitingWagerPick && (
          <div
            data-testid="revealed-hint-box"
            className="mb-4 rounded-xl bg-amber-400/10 border border-amber-400/45 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-amber-100"
          >
            <Lightbulb className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <span>{revealedHint}</span>
          </div>
        )}

        {/* Opsional Gambar Pendukung Soal + Klik untuk Perbesar */}
        {safeImgUrl && !awaitingWagerPick && (
          <div className="mb-5">
            {!imgError ? (
              <button
                type="button"
                onClick={() => {
                  playPopClickFx();
                  setImageZoomOpen(true);
                }}
                aria-label="Perbesar ilustrasi soal"
                className="group relative w-full rounded-xl overflow-hidden border border-[#23304C] hover:border-sky-400/60 bg-[#0B1120] max-h-60 flex items-center justify-center cursor-zoom-in transition"
              >
                <img
                  src={safeImgUrl}
                  alt={`Ilustrasi soal ${questionIndex + 1}`}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="max-h-60 w-auto object-contain mx-auto"
                />
                <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-lg bg-slate-950/85 border border-slate-700/80 px-2.5 py-1 text-[11px] font-semibold text-slate-200 group-hover:text-sky-300">
                  <ZoomIn className="w-3.5 h-3.5" /> Perbesar
                </span>
              </button>
            ) : (
              <div className="rounded-xl border border-dashed border-[#23304C] bg-[#0B1120] p-4 flex items-center justify-center gap-2 text-xs text-slate-400">
                <ImageOff className="w-4 h-4 text-slate-500" />
                <span>Gambar soal gagal dimuat dari tautan eksternal.</span>
              </div>
            )}
          </div>
        )}

        {/* Opsi Jawaban */}
        {!awaitingWagerPick && (
        <div className={`space-y-2 ${glitchShake ? 'glitch-active' : ''}`}>
          {(question.type === 'MC' || question.type === 'TF') &&
            optionOrder.map((origIdx, dispIdx) => {
              const optText = question.options?.[origIdx] ?? '';
              const isEliminated = eliminatedIndices.includes(origIdx);
              const isLocked = Boolean(feedback) || isFrozen || isEliminated;
              const isCorrectChoice = origIdx === question.answer;
              const isSelectedChoice = origIdx === selectedSingleIndex;

              let btnClass =
                'arcade-btn bg-[#0B1120] hover:bg-slate-800/90 border-[#23304C] text-slate-100';
              if (feedback) {
                if (isCorrectChoice) {
                  btnClass =
                    'bg-emerald-500 border-emerald-300 text-slate-950 font-extrabold';
                } else if (isSelectedChoice && !feedback.isCorrect) {
                  btnClass = 'bg-rose-600 border-rose-400 text-white';
                } else {
                  btnClass =
                    'bg-[#0B1120] border-[#23304C] text-slate-400 opacity-40';
                }
              } else if (isEliminated) {
                btnClass =
                  'bg-[#0B1120] border-[#23304C] text-slate-500 opacity-25 line-through';
              }

              return (
                <button
                  key={`${questionIndex}-${origIdx}`}
                  type="button"
                  disabled={isLocked}
                  onClick={() => onSelectSingle(origIdx)}
                  className={`w-full text-left px-4 py-3 rounded-xl border font-semibold text-sm sm:text-base flex items-center gap-3.5 min-h-[48px] cursor-pointer disabled:cursor-default ${btnClass}`}
                >
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center font-extrabold text-xs shrink-0 ${
                      feedback && isCorrectChoice
                        ? 'bg-slate-950/20 text-slate-950'
                        : 'bg-[#131C31] text-slate-300 border border-[#23304C]'
                    }`}
                  >
                    {letters[dispIdx]}
                  </span>
                  <span className="flex-1">{optText}</span>
                </button>
              );
            })}

          {question.type === 'MS' &&
            optionOrder.map((origIdx, dispIdx) => {
              const optText = question.options?.[origIdx] ?? '';
              const isEliminated = eliminatedIndices.includes(origIdx);
              const isSelected = selectedMultipleIndices.includes(origIdx);
              const isCorrectChoice = correctIndices.includes(origIdx);
              const isLocked = Boolean(feedback) || isFrozen || isEliminated;

              let btnClass =
                'arcade-btn bg-[#0B1120] hover:bg-slate-800/80 border-[#23304C] text-slate-100';
              if (feedback) {
                if (isCorrectChoice) {
                  btnClass =
                    'bg-emerald-500 border-emerald-300 text-slate-950 font-extrabold';
                } else if (isSelected) {
                  btnClass = 'bg-rose-600 border-rose-400 text-white';
                } else {
                  btnClass =
                    'bg-[#0B1120] border-[#23304C] text-slate-400 opacity-40';
                }
              } else if (isEliminated) {
                btnClass =
                  'bg-[#0B1120] border-[#23304C] text-slate-500 opacity-25 line-through';
              } else if (isSelected) {
                btnClass = 'arcade-btn bg-amber-400/15 border-amber-400 text-white';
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
                  className={`w-full text-left p-4 rounded-xl border font-semibold text-sm sm:text-base flex items-center justify-between gap-3.5 min-h-[52px] cursor-pointer disabled:cursor-default ${btnClass}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-[#131C31] text-slate-300 border border-[#23304C] flex items-center justify-center font-extrabold text-xs shrink-0">
                      {letters[dispIdx]}
                    </span>
                    <span>{optText}</span>
                  </div>
                  <span
                    className={`w-6 h-6 rounded border flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-amber-400 border-amber-400 text-slate-950'
                        : 'border-slate-600'
                    }`}
                  >
                    {isSelected && <Check className="w-4 h-4 stroke-[3]" />}
                  </span>
                </button>
              );
            })}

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
                className="w-full px-4 py-3.5 rounded-xl bg-white text-slate-950 font-bold text-base sm:text-lg placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400 disabled:bg-slate-200"
              />
            </div>
          )}
          {question.type === 'ORDER' && (
            <div data-testid="order-question-list" className="space-y-2.5">
              <p className="text-xs text-slate-400 mb-2">
                Susun item dari urutan pertama (#1) hingga terakhir menggunakan tombol panah naik/turun.
              </p>
              {orderSelection.map((origIdx, pos) => {
                const label = question.orderItems?.[origIdx] ?? '';
                const isExactPos = Boolean(feedback) && origIdx === pos;
                const rowClass = feedback
                  ? isExactPos
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                    : 'bg-rose-500/15 border-rose-400/60 text-rose-100'
                  : 'bg-[#0B1120] border-[#23304C] text-slate-100';

                return (
                  <div
                    key={`${questionIndex}-ord-${origIdx}`}
                    className={`rounded-xl border p-3 sm:p-3.5 flex items-center justify-between gap-3 ${rowClass}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-lg bg-[#131C31] border border-[#23304C] font-mono-num font-extrabold text-xs text-amber-300 flex items-center justify-center shrink-0">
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
                          className="arcade-btn min-w-[44px] min-h-[44px] rounded-lg bg-[#131C31] hover:bg-slate-800 border border-[#23304C] text-slate-200 flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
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
                          className="arcade-btn min-w-[44px] min-h-[44px] rounded-lg bg-[#131C31] hover:bg-slate-800 border border-[#23304C] text-slate-200 flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {question.type === 'MATCH' && (
            <div data-testid="match-question-board" className="space-y-3">
              <p className="text-xs text-slate-400">
                Ketuk kartu kiri lalu ketuk kartu kanan pasangannya. Ketuk kartu kiri yang sudah berpasangan untuk mengganti.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Left Prompts */}
                <div className="space-y-2">
                  {(question.matchPairs || []).map((pair, leftIdx) => {
                    const matchedRightIdx = matchSelection[leftIdx];
                    const hasMatch = typeof matchedRightIdx === 'number' && matchedRightIdx >= 0;
                    const isFocused = selectedMatchLeft === leftIdx;
                    const isCorrectPair =
                      Boolean(feedback) &&
                      hasMatch &&
                      matchedRightIdx === leftIdx;

                    let cardCls =
                      'arcade-btn bg-[#0B1120] border-[#23304C] text-slate-100 hover:bg-slate-800/80';
                    if (feedback) {
                      cardCls = isCorrectPair
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                        : 'bg-rose-500/15 border-rose-400/60 text-rose-100';
                    } else if (isFocused) {
                      cardCls = 'arcade-btn bg-sky-500/20 border-sky-400 text-white';
                    } else if (hasMatch) {
                      cardCls = 'arcade-btn bg-amber-400/15 border-amber-400/70 text-white';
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
                        className={`w-full text-left p-3.5 rounded-xl border font-semibold text-sm flex items-center justify-between gap-2.5 min-h-[52px] cursor-pointer disabled:cursor-default ${cardCls}`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-7 h-7 rounded-lg bg-[#131C31] border border-[#23304C] font-mono-num font-extrabold text-xs text-amber-300 flex items-center justify-center shrink-0">
                            {leftIdx + 1}
                          </span>
                          <span className="truncate">{pair.left}</span>
                        </div>
                        {hasMatch && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-[#131C31] border border-[#23304C] px-2 py-0.5 text-[11px] text-amber-200 max-w-[130px] truncate shrink-0">
                            <Link2 className="w-3 h-3 shrink-0" />
                            {question.matchPairs?.[matchedRightIdx]?.right}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Right Shuffled Options */}
                <div className="space-y-2">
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
                        className={`w-full text-left p-3.5 rounded-xl border font-semibold text-sm flex items-center justify-between gap-2.5 min-h-[52px] cursor-pointer disabled:cursor-default ${
                          isPaired
                            ? 'bg-amber-400/15 border-amber-400/70 text-amber-100'
                            : selectedMatchLeft !== null
                              ? 'arcade-btn bg-[#0B1120] hover:bg-sky-500/15 border-sky-400/60 text-white'
                              : 'bg-[#0B1120] border-[#23304C] text-slate-300'
                        }`}
                      >
                        <span>{rightText}</span>
                        <span className="font-mono-num text-xs font-extrabold px-2 py-0.5 rounded bg-[#131C31] border border-[#23304C] text-sky-300 shrink-0">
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

        {/* Tombol Kirim untuk Multiple Select, Isian Singkat, ORDER & MATCH */}
        {!awaitingWagerPick &&
          !feedback &&
          (question.type === 'MS' ||
            question.type === 'TEXT' ||
            question.type === 'ORDER' ||
            question.type === 'MATCH') && (
            <div className="mt-5">
              <button
                type="button"
                data-testid="submit-complex-btn"
                disabled={
                  isFrozen ||
                  (question.type === 'MS'
                    ? selectedMultipleIndices.length === 0
                    : question.type === 'TEXT'
                      ? textAnswer.trim().length === 0
                      : question.type === 'ORDER'
                        ? orderSelection.length === 0
                        : matchSelection.length !== (question.matchPairs || []).length ||
                          matchSelection.some((v) => v < 0))
                }
                onClick={onSubmitComplex}
                className="arcade-btn-amber w-full bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold py-3.5 rounded-xl cursor-pointer disabled:cursor-not-allowed"
              >
                Kirim Jawaban
              </button>
            </div>
          )}

        {/* Status Terkunci saat Mode Serentak (Host-Paced) Menunggu Pembahasan Host */}
        {hostPaced && feedback && syncPhase === 'question' && (
          <div
            data-testid="host-paced-waiting-card"
            className="mt-5 rounded-xl bg-sky-500/15 border border-sky-400/50 p-4 flex items-center gap-3 text-xs sm:text-sm text-sky-100"
          >
            <Hourglass className="w-5 h-5 text-sky-300 shrink-0 animate-pulse" />
            <div>
              <div className="font-extrabold text-white">
                Jawabanmu sudah terkunci!
              </div>
              <p className="text-xs text-sky-200/90 mt-0.5">
                Menunggu Host / Admin membuka pembahasan dan nilai untuk seluruh peserta...
              </p>
            </div>
          </div>
        )}
      </motion.div>

      {/* Popup Feedback & Pembahasan di Tengah Layar */}
      <AnimatePresence>
        {feedback &&
          !suppressFeedbackPopup &&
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
              className="fixed inset-0 z-40 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.94, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 6 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className={`w-full max-w-lg max-h-[90vh] overflow-y-auto bg-[#131C31] rounded-2xl border shadow-2xl ${
                  feedback.isCorrect
                    ? 'border-emerald-400/50'
                    : 'border-rose-400/50'
                }`}
              >
                <div
                  className={`p-5 sm:p-6 ${
                    feedback.isCorrect ? 'bg-emerald-500/10' : 'bg-rose-500/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 mb-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                          feedback.isCorrect
                            ? 'bg-emerald-400 text-slate-950'
                            : 'bg-rose-500 text-white'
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
                        className={`font-extrabold text-sm sm:text-base ${
                          feedback.isCorrect ? 'text-emerald-300' : 'text-rose-300'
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
                          className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-extrabold border ${
                            feedback.speedBadge.tier === 'lightning'
                              ? 'bg-amber-400/20 border-amber-400/50 text-amber-200'
                              : feedback.speedBadge.tier === 'fast'
                                ? 'bg-sky-400/20 border-sky-400/45 text-sky-200'
                                : 'bg-emerald-400/15 border-emerald-400/40 text-emerald-200'
                          }`}
                        >
                          <Zap className="w-3 h-3" />
                          {feedback.speedBadge.label}
                        </span>
                      )}
                      <span className="font-mono-num font-bold text-xs sm:text-sm text-amber-300">
                        +{feedback.pointsEarned} poin
                      </span>
                    </div>
                  </div>

                  {/* Ringkasan Mekanik Khusus (Taruhan, Boss Damage, Nyawa Survival) */}
                  {(typeof feedback.wagerDelta === 'number' && feedback.wagerDelta !== 0) ||
                  (feedback.bossDamageDealt && feedback.bossDamageDealt > 0) ||
                  feedback.lostLife ||
                  feedback.healedLife ||
                  feedback.shieldedLife ? (
                    <div className="mb-3 flex flex-wrap gap-2 text-xs font-bold">
                      {typeof feedback.wagerDelta === 'number' && feedback.wagerDelta !== 0 && (
                        <span
                          className={`rounded-lg px-2.5 py-1 border font-mono-num ${
                            feedback.wagerDelta > 0
                              ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                              : 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                          }`}
                        >
                          Taruhan: {feedback.wagerDelta > 0 ? `+${feedback.wagerDelta}` : feedback.wagerDelta} poin
                        </span>
                      )}
                      {feedback.bossDamageDealt && feedback.bossDamageDealt > 0 && (
                        <span className="rounded-lg px-2.5 py-1 border bg-rose-500/20 border-rose-400/50 text-rose-200 font-mono-num">
                          Damage Bos: -{feedback.bossDamageDealt} HP
                          {feedback.bossIsCrit ? ' (CRIT!)' : ''}
                        </span>
                      )}
                      {feedback.lostLife && (
                        <span className="rounded-lg px-2.5 py-1 border bg-rose-500/20 border-rose-400/50 text-rose-200">
                          -1 Nyawa Hati
                        </span>
                      )}
                      {feedback.shieldedLife && (
                        <span className="rounded-lg px-2.5 py-1 border bg-emerald-500/20 border-emerald-400/50 text-emerald-200">
                          Perisai Menjaga Nyawamu!
                        </span>
                      )}
                      {feedback.healedLife && (
                        <span className="rounded-lg px-2.5 py-1 border bg-emerald-500/20 border-emerald-400/50 text-emerald-200">
                          Kombo 4x! +1 Nyawa Hati Pulih
                        </span>
                      )}
                    </div>
                  ) : null}

                  <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                    {feedback.explanation}
                  </p>

                  {hostPaced ? (
                    <div className="mt-5 rounded-xl bg-[#0B1120] border border-[#23304C] py-3 px-4 text-center text-xs font-bold text-sky-300">
                      Menunggu Host melanjutkan ke soal berikutnya...
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        playPopClickFx();
                        onNextQuestion();
                      }}
                      className="arcade-btn mt-5 w-full bg-white hover:bg-slate-200 text-slate-950 font-extrabold text-sm sm:text-base py-3 rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>
                        {willDockAfterThis && voyageProgress?.dockedIsland
                          ? `Berlabuh di ${voyageProgress.dockedIsland.name}`
                          : questionIndex + 1 < totalQuestions
                            ? 'Lanjut Soal Berikutnya'
                            : 'Lihat Hasil & Leaderboard'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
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
            className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-4xl w-full bg-[#0B1120] border border-[#23304C] rounded-2xl p-3 sm:p-4 shadow-2xl"
            >
              <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-[#23304C]">
                <span className="text-xs font-bold text-slate-300">
                  Ilustrasi Soal {questionIndex + 1} · {question.category}
                </span>
                <button
                  type="button"
                  onClick={() => setImageZoomOpen(false)}
                  aria-label="Tutup pratinjau gambar"
                  className="inline-flex items-center gap-1 rounded-lg bg-[#131C31] hover:bg-slate-800 border border-[#23304C] px-2.5 py-1 text-xs font-bold text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" /> Tutup
                </button>
              </div>
              <div className="max-h-[76vh] flex items-center justify-center overflow-auto">
                <img
                  src={safeImgUrl}
                  alt={`Ilustrasi soal ${questionIndex + 1} ukuran penuh`}
                  referrerPolicy="no-referrer"
                  className="max-h-[74vh] w-auto object-contain rounded-lg"
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
