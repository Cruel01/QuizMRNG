import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Anchor,
  ArrowRight,
  BookOpen,
  Brain,
  Check,
  Clock,
  Compass,
  Copy,
  DoorOpen,
  Flame,
  Heart,
  History,
  Lock,
  PawPrint,
  Play,
  PowerOff,
  Radio,
  RotateCcw,
  Scissors,
  Shield,
  ShieldCheck,
  Ship,
  Shuffle,
  Snowflake,
  Swords,
  Tag,
  Tornado,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import {
  formatRemainingTimePhrase,
  getDynamicCategoryStats,
  getEffectiveParticipationMode,
  getEnabledPowerups,
  getGameplayModeLabel,
  getPowerupDisplaySpec,
  isClassDeactivated,
  isFreeSessionMode,
  isGamificationActive,
  isSessionTimeExpired,
  isTeamParticipationAvailable,
  normalizeRoomThemeColor,
  STALE_ACTIVE_PLAYER_MS,
} from '../quiz/engine';
import { AVATAR_PRESETS } from '../quiz/avatars';
import { playPopClickFx } from '../quiz/soundFx';
import type {
  ActivePlayer,
  CompletedClassSummary,
  InProgressState,
  OwnedRoom,
  PlayerRecord,
  PowerupId,
  Question,
  QuizSettings,
  RecentRoomEntry,
  SessionMode,
  SessionState,
  WaitingPlayer,
} from '../quiz/types';
import {
  LiveRadarIcon,
  NusantaraCompassIcon,
  SpinningHourglassIcon,
} from './AnimatedIcons';
import { PlayerAvatarBadge } from './PlayerAvatarBadge';

interface LobbyScreenProps {
  questions: Question[];
  sessionMode: SessionMode;
  sessionState?: SessionState;
  sessionRemainingSeconds?: number | null;
  settings: QuizSettings;
  roomCode: string;
  activeRoomMeta?: OwnedRoom | null;
  canDirectAdmin: boolean;
  roomGateUnlocked: boolean;
  roomGateInput: string;
  roomGateError: string;
  waitingPlayers: WaitingPlayer[];
  activePlayers: ActivePlayer[];
  playerName: string;
  avatarId: string;
  teamModeChoice: 'solo' | 'team';
  teamName: string;
  nameError: string;
  hasPlayedThisDevice: boolean;
  savedPlayerRecord: PlayerRecord | null;
  leaderboardCount: number;
  recoverableProgress: InProgressState | null;
  onRoomGateInputChange: (val: string) => void;
  onSubmitRoomGate: () => void;
  onOpenRoomModal: () => void;
  onOpenAdmin: () => void;
  onNavigateToClasses: () => void;
  onPlayerNameChange: (val: string) => void;
  onAvatarChange: (avatarId: string) => void;
  onTeamModeChoiceChange: (mode: 'solo' | 'team') => void;
  onTeamNameChange: (val: string) => void;
  onStartClick: () => void;
  onResumeProgress: () => void;
  onDiscardProgress: () => void;
  onOpenLeaderboard: () => void;
  completedClasses: CompletedClassSummary[];
  recentRooms?: RecentRoomEntry[];
  onOpenGallery: () => void;
  onOpenLocalPractice?: () => void;
  onSelectRecentRoom?: (roomCode: string) => void;
  onSelectCompletedClassRoom: (roomCode: string) => void;
  onNotify?: (msg: string, tone?: 'default' | 'success') => void;
}

function renderPowerupGlyph(id: PowerupId, isVoyage = false) {
  switch (id) {
    case 'DOUBLE_SCORE':
      return <Zap className="w-4 h-4 text-amber-600 dark:text-amber-300 shrink-0" />;
    case 'FIFTY_FIFTY':
      return isVoyage ? (
        <Compass className="w-4 h-4 text-sky-600 dark:text-sky-300 shrink-0" />
      ) : (
        <Scissors className="w-4 h-4 text-sky-600 dark:text-sky-300 shrink-0" />
      );
    case 'SHIELD':
      return <Shield className="w-4 h-4 text-emerald-600 dark:text-emerald-300 shrink-0" />;
    case 'FREEZE_LEADER':
      return isVoyage ? (
        <Anchor className="w-4 h-4 text-cyan-600 dark:text-cyan-300 shrink-0" />
      ) : (
        <Snowflake className="w-4 h-4 text-cyan-600 dark:text-cyan-300 shrink-0" />
      );
    case 'GLITCH_SHUFFLE':
      return <Shuffle className="w-4 h-4 text-fuchsia-600 dark:text-fuchsia-300 shrink-0" />;
    case 'TORNADO':
      return <Tornado className="w-4 h-4 text-rose-600 dark:text-rose-300 shrink-0" />;
  }
}

export const LobbyScreen: React.FC<LobbyScreenProps> = ({
  questions,
  sessionMode,
  sessionState,
  sessionRemainingSeconds,
  settings,
  roomCode,
  activeRoomMeta,
  canDirectAdmin,
  roomGateUnlocked,
  roomGateInput,
  roomGateError,
  waitingPlayers,
  activePlayers,
  playerName,
  avatarId,
  teamModeChoice,
  teamName,
  nameError,
  hasPlayedThisDevice,
  savedPlayerRecord,
  leaderboardCount,
  recoverableProgress,
  onRoomGateInputChange,
  onSubmitRoomGate,
  onOpenRoomModal,
  onOpenAdmin,
  onNavigateToClasses,
  onPlayerNameChange,
  onAvatarChange,
  onTeamModeChoiceChange,
  onTeamNameChange,
  onStartClick,
  onResumeProgress,
  onDiscardProgress,
  onOpenLeaderboard,
  completedClasses,
  recentRooms = [],
  onOpenGallery,
  onOpenLocalPractice,
  onSelectRecentRoom,
  onSelectCompletedClassRoom,
  onNotify,
}) => {
  const [lobbyTab, setLobbyTab] = useState<'categories' | 'powerups'>(
    'categories'
  );
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [copiedRoomCode, setCopiedRoomCode] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyRoomCode = async () => {
    playPopClickFx();
    const codeToCopy = roomCode ? roomCode.trim().toUpperCase() : 'UMUM';
    let copied = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(codeToCopy);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) {
      try {
        const ta = document.createElement('textarea');
        ta.value = codeToCopy;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        copied = false;
      }
    }
    setCopiedRoomCode(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedRoomCode(false);
    }, 1800);
    onNotify?.(
      copied
        ? `Kode ruangan #${codeToCopy} berhasil disalin!`
        : `Kode ruangan aktif: #${codeToCopy}`,
      copied ? 'success' : 'default'
    );
  };

  const dynamicCategories = useMemo(
    () => getDynamicCategoryStats(questions),
    [questions]
  );

  const freshActiveCount = useMemo(() => {
    const now = Date.now();
    return activePlayers.filter(
      (p) => now - (p.lastSeen || p.startedAt || 0) <= STALE_ACTIVE_PLAYER_MS
    ).length;
  }, [activePlayers]);

  const modeMeta: Record<SessionMode, { label: string; colorClass: string }> = {
    unconfigured: {
      label: 'Menunggu Admin memilih mode kuis',
      colorClass: 'text-amber-700 dark:text-amber-300',
    },
    free_waiting: {
      label: 'Mode Bebas · Menunggu Start Admin',
      colorClass: 'text-emerald-700 dark:text-emerald-300',
    },
    free: {
      label: 'Mode Bebas · Kuis Dibuka',
      colorClass: 'text-emerald-600 dark:text-emerald-400',
    },
    live_waiting: {
      label: 'Mode Live · Ruang Tunggu Dibuka',
      colorClass: 'text-amber-700 dark:text-amber-300',
    },
    live_started: {
      label: 'Mode Live · Sesi Berlangsung',
      colorClass: 'text-rose-600 dark:text-rose-400',
    },
    ended: {
      label: 'Sesi Kuis Diakhiri Admin',
      colorClass: 'text-rose-600 dark:text-rose-400',
    },
  };

  const gamificationActive = isGamificationActive(settings);
  const enabledPowerups = useMemo(
    () => getEnabledPowerups(settings, sessionMode),
    [settings, sessionMode]
  );
  const isFreeMode = isFreeSessionMode(sessionMode);
  const showPowerupGuideTab = gamificationActive && enabledPowerups.length > 0;
  const voyageMode = isTeamParticipationAvailable(settings);
  const effectivePartMode = getEffectiveParticipationMode(settings);
  const showParticipationChoice = voyageMode && effectivePartMode === 'either';
  const showTeamInput =
    voyageMode &&
    (effectivePartMode === 'team' ||
      (effectivePartMode === 'either' && teamModeChoice === 'team'));

  const activeLobbyTab =
    !showPowerupGuideTab && lobbyTab === 'powerups' ? 'categories' : lobbyTab;

  const classicSubtitleLabel = useMemo(() => {
    if (!gamificationActive || enabledPowerups.length === 0) {
      return 'Kuis interaktif real-time';
    }
    if (enabledPowerups.length === 1) {
      return `Fitur ${getPowerupDisplaySpec(enabledPowerups[0], settings.gameplayMode).name} aktif`;
    }
    const hasDebuff = enabledPowerups.some(
      (id) => getPowerupDisplaySpec(id, settings.gameplayMode).kind === 'debuff'
    );
    return hasDebuff ? 'Buff & Debuff real-time' : 'Buff real-time aktif';
  }, [enabledPowerups, gamificationActive, settings.gameplayMode]);

  const classDisabled = isClassDeactivated(sessionState);
  const sessionExpired = isSessionTimeExpired(sessionState, settings);
  const sessionEnded = sessionMode === 'ended' || sessionExpired;
  const currentModeInfo = classDisabled
    ? {
        label: 'Ruang Kelas Dinonaktifkan Admin',
        colorClass: 'text-rose-600 dark:text-rose-400',
      }
    : sessionExpired
      ? { label: 'Waktu Sesi Kuis Habis', colorClass: 'text-rose-600 dark:text-rose-400' }
      : modeMeta[sessionMode];
  const selectedCategoryInfo = dynamicCategories.find(
    (c) => c.key === selectedCategory
  );
  const effectiveLocked = hasPlayedThisDevice && !settings.allowReplay;
  const activeQuestionTarget =
    settings.questionLimit > 0 && settings.questionLimit < questions.length
      ? `${settings.questionLimit} dari ${questions.length}`
      : `${questions.length}`;

  const isLiveMode =
    sessionMode === 'live_waiting' || sessionMode === 'live_started';
  const configuredDurationMins =
    Number(
      sessionState?.durationMinutes !== undefined
        ? sessionState.durationMinutes
        : settings.quizDurationMinutes
    ) || 0;

  const gameplaySpotlight = useMemo(() => {
    if (settings.gameplayMode === 'voyage') {
      return {
        title: getGameplayModeLabel('voyage'),
        desc: 'Berlayar antar pulau Nusantara, singgah di checkpoint dermaga, dan kumpulkan peti harta karun.',
        icon: <Ship className="w-5 h-5 text-sky-600 dark:text-sky-300" />,
        haloBg: 'bg-gradient-to-br from-sky-100 to-cyan-100 dark:from-sky-500/20 dark:to-cyan-500/10',
      };
    }
    if (settings.gameplayMode === 'survival') {
      return {
        title: `${getGameplayModeLabel('survival')} (${settings.startingLives ?? 3} Hati)`,
        desc: 'Setiap jawaban salah mengurangi 1 nyawa hati. Pertahankan nyawamu sampai garis akhir!',
        icon: <Heart className="w-5 h-5 text-rose-600 dark:text-rose-400" />,
        haloBg: 'bg-gradient-to-br from-rose-100 to-pink-100 dark:from-rose-500/20 dark:to-pink-500/10',
      };
    }
    if (settings.gameplayMode === 'boss_raid') {
      return {
        title: getGameplayModeLabel('boss_raid'),
        desc: 'Jawaban benar semua peserta mengurangi HP Bos Nusantara secara serentak (Co-op Raid).',
        icon: <Swords className="w-5 h-5 text-amber-600 dark:text-amber-300" />,
        haloBg: 'bg-gradient-to-br from-amber-100 to-orange-100 dark:from-amber-400/20 dark:to-orange-500/10',
      };
    }
    return {
      title: getGameplayModeLabel('classic'),
      desc: classicSubtitleLabel + '. Jawab cepat & tepat untuk memuncaki papan peringkat.',
      icon: <Flame className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />,
      haloBg: 'bg-gradient-to-br from-lime-100 to-emerald-100 dark:from-emerald-500/20 dark:to-teal-500/10',
    };
  }, [classicSubtitleLabel, settings.gameplayMode, settings.startingLives]);

  const featureSummaryList = [
    settings.hostPaced ? 'Serentak Host' : null,
    settings.wagerEnabled ? 'Taruhan Poin' : null,
    settings.blitzEnabled ? 'Ronde Blitz 2×' : null,
    settings.feverEnabled !== false ? 'Fever Kombo' : null,
    settings.allowReplay ? 'Mode Latihan' : null,
    settings.shuffleQuestions ? 'Soal Acak' : null,
  ].filter(Boolean) as string[];

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      aria-label="Beranda Kuis"
      data-testid="lobby-screen"
      className="w-full py-0.5 sm:py-1"
    >
      {/* Tier 3: Quiet Slim Context Strip (No Heavy Card Wrapper) */}
      <div
        data-testid="lobby-class-command-bar"
        className={`pb-3 border-b border-slate-200/70 dark:border-white/[0.08] flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 ${
          settings.compactMode ? 'mb-3.5' : 'mb-5'
        }`}
      >
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h1 className="font-display text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
              {roomGateUnlocked && activeRoomMeta?.title
                ? activeRoomMeta.title
                : 'Kuis Trivia Nusantara'}
            </h1>
            <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
              ·
            </span>
            <span
              data-testid="lobby-room-code-label"
              className="font-mono-num text-xs sm:text-sm font-extrabold text-emerald-700 dark:text-emerald-300"
              style={
                normalizeRoomThemeColor(activeRoomMeta?.themeColor)
                  ? { color: 'var(--room-accent)' }
                  : undefined
              }
            >
              {roomCode ? `#${roomCode}` : '#UMUM'}
            </span>
            <button
              type="button"
              data-testid="lobby-copy-room-code-btn"
              aria-label={`Salin kode ruangan ${roomCode || 'UMUM'}`}
              onClick={handleCopyRoomCode}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-900/[0.04] hover:bg-emerald-500/15 dark:bg-white/[0.06] dark:hover:bg-emerald-400/15 text-slate-600 dark:text-slate-300 text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-colors"
            >
              {copiedRoomCode ? (
                <>
                  <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3 shrink-0" />
                  <span>Salin</span>
                </>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
            {roomGateUnlocked ? (
              <>
                <span className={`inline-flex items-center gap-1.5 font-semibold ${currentModeInfo.colorClass}`}>
                  {(sessionMode === 'unconfigured' ||
                    sessionMode === 'free_waiting' ||
                    sessionMode === 'live_waiting') &&
                    !sessionEnded && (
                      <SpinningHourglassIcon className="w-3.5 h-3.5 shrink-0" />
                    )}
                  <span>{currentModeInfo.label}</span>
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num font-semibold text-slate-700 dark:text-slate-200">
                  {activeQuestionTarget} Soal
                </span>
                <span aria-hidden="true">·</span>
                <span>{getGameplayModeLabel(settings.gameplayMode)}</span>
                {configuredDurationMins > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">{configuredDurationMins}m</span>
                  </>
                )}
              </>
            ) : (
              <span>
                {activeRoomMeta?.title ||
                  (roomCode ? 'Ruang Kelas Khusus' : 'Ruang Publik Nusantara')}
                {' · '}
                {questions.length} Soal siap dimainkan
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="lobby-room-switcher-btn"
            onClick={() => {
              playPopClickFx();
              onOpenRoomModal();
            }}
            className="px-2.5 py-1.5 rounded-full bg-slate-900/[0.03] hover:bg-emerald-50 dark:bg-white/[0.04] dark:hover:bg-white/[0.1] border border-slate-200/70 dark:border-white/[0.1] text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <DoorOpen className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Ganti Ruang</span>
          </button>

          <button
            type="button"
            data-testid="lobby-all-classes-btn"
            onClick={() => {
              playPopClickFx();
              onNavigateToClasses();
            }}
            className="px-2.5 py-1.5 rounded-full bg-slate-900/[0.03] hover:bg-sky-50 dark:bg-white/[0.04] dark:hover:bg-white/[0.1] border border-slate-200/70 dark:border-white/[0.1] text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <Users className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
            <span>Kelas</span>
          </button>

          {roomGateUnlocked && onOpenLocalPractice && (
            <button
              type="button"
              data-testid="lobby-local-practice-btn"
              onClick={() => {
                playPopClickFx();
                onOpenLocalPractice();
              }}
              className="px-2.5 py-1.5 rounded-full bg-emerald-500/10 hover:bg-emerald-500/18 dark:bg-emerald-400/10 dark:hover:bg-emerald-400/20 border border-emerald-500/25 text-emerald-800 dark:text-emerald-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-300 shrink-0" />
              <span>Latihan Mandiri</span>
            </button>
          )}

          <button
            type="button"
            data-testid="lobby-manage-class-btn"
            onClick={() => {
              playPopClickFx();
              onOpenAdmin();
            }}
            className="px-3 py-1.5 rounded-full bg-amber-400/18 hover:bg-amber-400/30 dark:bg-amber-400/15 dark:hover:bg-amber-400/25 border border-amber-500/35 text-amber-800 dark:text-amber-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>{canDirectAdmin ? 'Kelola Kelas' : 'Admin Kelas'}</span>
          </button>
        </div>
      </div>

      {/* GERBANG KODE KELAS vs LOBBY TERBUKA */}
      {!roomGateUnlocked ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-start">
          {/* Spotlight #1 (7 cols): Hero Room Entry Card */}
          <div
            data-testid="room-code-gate"
            className="lg:col-span-7 glass-tile rounded-3xl p-5 sm:p-7 shadow-xl border border-emerald-500/20 dark:border-emerald-400/20 space-y-5"
          >
            <div className="space-y-1.5">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                Gerbang Masuk Kuis
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight">
                Masukkan Kode Kelas
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-lg">
                Ketik kode kelas dari penyelenggara untuk mulai, atau ketik{' '}
                <strong className="text-slate-900 dark:text-white font-mono-num">
                  UMUM
                </strong>{' '}
                untuk ruang publik Nusantara.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                playPopClickFx();
                onSubmitRoomGate();
              }}
              className="space-y-2.5"
            >
              <label
                htmlFor="lobby-room-gate-input"
                className="block text-xs font-bold text-slate-700 dark:text-slate-200"
              >
                Kode Kelas / Ruangan
              </label>
              <div className="flex flex-col sm:flex-row sm:items-stretch gap-3">
                <input
                  id="lobby-room-gate-input"
                  type="text"
                  maxLength={20}
                  autoFocus
                  value={roomGateInput}
                  onChange={(e) =>
                    onRoomGateInputChange(e.target.value.toUpperCase())
                  }
                  placeholder="KELAS8A / UMUM"
                  className="flex-1 min-w-0 min-h-[54px] px-4 py-3 rounded-2xl bg-white/85 dark:bg-white/[0.06] border-2 border-slate-200/90 dark:border-white/[0.14] focus:border-emerald-500 dark:focus:border-emerald-400 text-slate-900 dark:text-white font-mono-num font-extrabold text-center text-lg sm:text-xl tracking-wider uppercase placeholder-slate-400 dark:placeholder-slate-500 placeholder:text-sm placeholder:font-semibold placeholder:tracking-normal focus:outline-none transition-colors"
                />
                <button
                  type="submit"
                  className="arcade-btn shrink-0 min-h-[54px] bg-gradient-to-r from-lime-400 via-emerald-400 to-teal-400 hover:from-lime-300 hover:via-emerald-300 hover:to-teal-300 text-slate-950 font-extrabold text-base py-3.5 px-7 rounded-full cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap shadow-lg"
                >
                  <DoorOpen className="w-5 h-5 shrink-0" />
                  <span>Masuk Kelas</span>
                </button>
              </div>
              {roomGateError && (
                <p
                  className="text-rose-600 dark:text-rose-400 text-xs mt-1 font-semibold"
                  role="alert"
                >
                  {roomGateError}
                </p>
              )}
            </form>

            {recentRooms.length > 0 && (
              <div
                data-testid="lobby-recent-rooms"
                className="pt-3.5 border-t border-slate-200/70 dark:border-white/[0.08] space-y-2"
              >
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <History className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Akses Cepat Ruang Terakhir:</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {recentRooms.slice(0, 3).map((item) => {
                    const itemTheme = normalizeRoomThemeColor(item.themeColor);
                    return (
                      <button
                        key={item.roomCode || 'UMUM'}
                        type="button"
                        data-testid={`lobby-recent-room-${item.roomCode || 'UMUM'}`}
                        onClick={() => {
                          playPopClickFx();
                          if (onSelectRecentRoom) {
                            onSelectRecentRoom(item.roomCode);
                          } else {
                            onSelectCompletedClassRoom(item.roomCode);
                          }
                        }}
                        className="rounded-full bg-slate-900/[0.04] hover:bg-emerald-500/12 dark:bg-white/[0.05] dark:hover:bg-white/[0.1] border border-slate-200/70 dark:border-white/[0.1] px-3 py-1.5 text-left cursor-pointer group inline-flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100 transition-colors"
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{
                            backgroundColor:
                              itemTheme || (item.roomCode ? '#0ea5e9' : '#10b981'),
                          }}
                          aria-hidden="true"
                        />
                        <span className="font-mono-num">{item.displayRoom}</span>
                        <span className="text-slate-500 dark:text-slate-400 font-normal truncate max-w-[110px] hidden sm:inline">
                          {item.title ||
                            (item.roomCode ? 'Khusus' : 'Publik')}
                        </span>
                        <ArrowRight className="w-3 h-3 text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-300 transition-colors shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right 5 cols: Spotlight #2 (Latihan Lokal) + Spotlight #3 (Arsip Selesai) */}
          <div className="lg:col-span-5 space-y-4">
            {onOpenLocalPractice && (
              <div className="rounded-2xl bg-slate-900/[0.03] dark:bg-white/[0.035] border border-slate-200/75 dark:border-white/[0.08] p-4 sm:p-5 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
                      Latihan Mandiri Lokal
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                      Pilih soal bebas dari kelas mana saja beserta kunci jawabannya tanpa memengaruhi papan peringkat.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playPopClickFx();
                    onOpenLocalPractice();
                  }}
                  className="w-full py-2.5 px-4 rounded-full bg-emerald-500/12 hover:bg-emerald-500/20 dark:bg-emerald-400/15 dark:hover:bg-emerald-400/25 border border-emerald-500/30 text-emerald-800 dark:text-emerald-200 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Buka Mode Latihan</span>
                </button>
              </div>
            )}

            {completedClasses.length > 0 && (
              <div
                className="space-y-2 pt-1 px-1"
                data-testid="lobby-completed-classes-preview"
              >
                <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-200/60 dark:border-white/[0.07]">
                  <h3 className="font-display text-xs font-bold text-slate-700 dark:text-slate-300 inline-flex items-center gap-1.5">
                    <Trophy className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                    <span>Arsip Selesai ({completedClasses.length})</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      playPopClickFx();
                      onOpenGallery();
                    }}
                    className="text-xs font-bold text-emerald-700 hover:text-emerald-600 dark:text-emerald-300 dark:hover:text-emerald-200 cursor-pointer inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    <span>Galeri</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="divide-y divide-slate-200/60 dark:divide-white/[0.07] max-h-[8.5rem] overflow-y-auto pr-1">
                  {completedClasses.slice(0, 3).map((cls) => (
                    <div
                      key={cls.id}
                      className="py-2 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="font-mono-num font-bold text-xs text-emerald-700 dark:text-emerald-300 truncate">
                          {cls.displayRoom}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {cls.participantCount} peserta · Juara: {cls.topPlayerName} ({cls.topScore})
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          playPopClickFx();
                          onSelectCompletedClassRoom(cls.roomCode);
                        }}
                        className="text-[11px] font-bold text-slate-800 dark:text-slate-200 hover:text-emerald-600 dark:hover:text-emerald-300 cursor-pointer shrink-0 py-1 px-2.5 rounded-full bg-slate-900/[0.04] dark:bg-white/[0.06] transition-colors"
                      >
                        Masuk
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* OPEN 2-COLUMN UNLOCKED LOBBY LAYOUT */
        <div
          data-testid="lobby-2col-grid"
          className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-start"
        >
          {/* Spotlight #1 (7 cols): Commanding Player Entry Hero Card */}
          <div className="lg:col-span-7 glass-tile rounded-3xl p-5 sm:p-7 shadow-xl border border-emerald-500/20 dark:border-emerald-400/20 space-y-4">
            {classDisabled ? (
              <div
                data-testid="class-disabled-banner"
                className="py-8 text-center space-y-2.5 border-b border-slate-200/60 dark:border-white/[0.08]"
              >
                <div className="w-12 h-12 rounded-full bg-rose-500/12 text-rose-600 dark:text-rose-300 flex items-center justify-center mx-auto">
                  <PowerOff className="w-5 h-5" />
                </div>
                <h2 className="font-display font-extrabold text-lg sm:text-xl text-rose-700 dark:text-rose-300">
                  Ruang Kelas Dinonaktifkan Admin
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                  Kelas sedang ditutup sementara. Silakan pilih ruang lain atau tunggu hingga diaktifkan kembali.
                </p>
              </div>
            ) : effectiveLocked ? (
              <div className="py-8 text-center space-y-2.5 border-b border-slate-200/60 dark:border-white/[0.08]">
                <div className="w-12 h-12 rounded-full bg-amber-500/12 text-amber-600 dark:text-amber-300 flex items-center justify-center mx-auto">
                  <Lock className="w-5 h-5" />
                </div>
                <h2 className="font-display font-extrabold text-lg sm:text-xl text-amber-700 dark:text-amber-300">
                  Kuis Sudah Dikerjakan
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                  {savedPlayerRecord
                    ? `Tercatat sebagai ${savedPlayerRecord.name} · Skor ${savedPlayerRecord.score} (${savedPlayerRecord.correct}/${savedPlayerRecord.totalQuestions || questions.length} benar).`
                    : 'Perangkat ini sudah menyelesaikan kuis 1 kali di kelas ini.'}
                </p>
              </div>
            ) : sessionEnded ? (
              <div
                data-testid="ended-session-banner"
                className="py-8 text-center space-y-2.5 border-b border-slate-200/60 dark:border-white/[0.08]"
              >
                <div className="w-12 h-12 rounded-full bg-rose-500/12 text-rose-600 dark:text-rose-300 flex items-center justify-center mx-auto">
                  <Lock className="w-5 h-5" />
                </div>
                <h2 className="font-display font-extrabold text-lg sm:text-xl text-rose-700 dark:text-rose-300">
                  {sessionMode === 'ended'
                    ? 'Sesi Kuis Telah Diakhiri Admin'
                    : 'Waktu Sesi Kuis Habis'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                  Silakan lihat Papan Peringkat atau tunggu Admin membuka sesi baru.
                </p>
              </div>
            ) : sessionMode === 'unconfigured' ? (
              <div className="py-8 text-center space-y-3 border-b border-slate-200/60 dark:border-white/[0.08]">
                <div className="w-14 h-14 rounded-full bg-amber-500/12 text-amber-600 dark:text-amber-300 flex items-center justify-center mx-auto">
                  <SpinningHourglassIcon className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h2 className="font-display font-extrabold text-lg sm:text-xl text-slate-900 dark:text-white">
                    Menunggu Penyelenggara (Admin)
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                    Terhubung ke{' '}
                    <strong className="text-emerald-700 dark:text-emerald-300 font-mono-num">
                      {roomCode ? `#${roomCode}` : '#UMUM'}
                    </strong>
                    . Layar akan aktif otomatis begitu mode dipilih Admin.
                  </p>
                </div>
              </div>
            ) : (
              <div
                data-testid={
                  isLiveMode ? 'lobby-mode-live-panel' : 'lobby-mode-free-panel'
                }
                className="space-y-3.5"
              >
                {/* Hero Mode Header */}
                <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-slate-200/70 dark:border-white/[0.08]">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                        isLiveMode
                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {isLiveMode ? (
                        <LiveRadarIcon className="w-6 h-6" />
                      ) : (
                        <Compass className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h2
                        className={`font-display text-lg sm:text-2xl font-extrabold tracking-tight truncate ${
                          isLiveMode
                            ? 'text-amber-700 dark:text-amber-300'
                            : 'text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        {sessionMode === 'free_waiting'
                          ? 'Mode Bebas · Menunggu Start'
                          : sessionMode === 'free'
                            ? 'Mode Bebas · Kerjakan Mandiri'
                            : sessionMode === 'live_waiting'
                              ? 'Mode Live · Ruang Tunggu'
                              : 'Mode Live · Sesi Berlangsung'}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 truncate">
                        {sessionMode === 'free_waiting'
                          ? 'Masukkan namamu untuk bersiap menunggu Start Admin.'
                          : sessionMode === 'free'
                            ? 'Kerjakan kapan saja sesuai kecepatanmu.'
                            : sessionMode === 'live_waiting'
                              ? 'Masuk ruang tunggu agar mulai serentak.'
                              : 'Gabung langsung ke arena yang sedang berjalan.'}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0 space-y-0.5">
                    <div className="text-sm sm:text-base font-mono-num text-slate-900 dark:text-white font-extrabold">
                      {isLiveMode
                        ? sessionMode === 'live_waiting'
                          ? `${waitingPlayers.length} tunggu`
                          : `${freshActiveCount} main`
                        : sessionMode === 'free_waiting'
                          ? `${waitingPlayers.length} siap`
                          : `${freshActiveCount} main`}
                    </div>
                    {(sessionMode === 'free' || sessionMode === 'live_started') &&
                      typeof sessionRemainingSeconds === 'number' &&
                      sessionRemainingSeconds > 0 && (
                        <div
                          data-testid="lobby-session-countdown"
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-300 font-mono-num"
                        >
                          <Clock className="w-3 h-3 shrink-0" />
                          <span>{formatRemainingTimePhrase(sessionRemainingSeconds)}</span>
                        </div>
                      )}
                  </div>
                </div>

                {/* Open Form Nama & Kepesertaan */}
                <div className="space-y-3">
                  {showParticipationChoice && (
                    <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-200/60 dark:border-white/[0.07]">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Kepesertaan
                      </span>
                      <div className="inline-flex items-center gap-4">
                        <button
                          type="button"
                          onClick={() => {
                            playPopClickFx();
                            onTeamModeChoiceChange('solo');
                          }}
                          className={`pb-1 text-xs font-bold cursor-pointer border-b-2 transition-colors ${
                            teamModeChoice === 'solo'
                              ? 'border-amber-400 text-slate-900 dark:text-white'
                              : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          Solo
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            playPopClickFx();
                            onTeamModeChoiceChange('team');
                          }}
                          className={`pb-1 text-xs font-bold cursor-pointer border-b-2 transition-colors ${
                            teamModeChoice === 'team'
                              ? 'border-emerald-500 dark:border-emerald-400 text-slate-900 dark:text-white'
                              : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          Tim / Kru
                        </button>
                      </div>
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label
                        htmlFor="player-name"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                      >
                        {showTeamInput ? 'Nama Pelaut / Anggota' : 'Nama Pemain'}
                      </label>
                      {settings.allowReplay && hasPlayedThisDevice && (
                        <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                          Boleh main ulang
                        </span>
                      )}
                    </div>
                    <input
                      id="player-name"
                      type="text"
                      value={playerName}
                      maxLength={20}
                      placeholder="Masukkan namamu di sini..."
                      onChange={(e) => onPlayerNameChange(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') onStartClick();
                      }}
                      className={`w-full px-4 py-2.5 rounded-xl bg-slate-900/[0.03] dark:bg-white/[0.04] border-b-2 border-slate-300 dark:border-white/20 text-slate-900 dark:text-white font-bold text-base placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none transition-colors ${
                        isLiveMode
                          ? 'focus:border-amber-500 dark:focus:border-amber-400'
                          : 'focus:border-emerald-500 dark:focus:border-emerald-400'
                      }`}
                    />
                  </div>

                  {showTeamInput && (
                    <div>
                      <label
                        htmlFor="player-team-name"
                        className="block text-xs font-semibold text-sky-700 dark:text-sky-300 mb-1"
                      >
                        Nama Tim / Kapal (Wajib)
                      </label>
                      <input
                        id="player-team-name"
                        type="text"
                        value={teamName}
                        maxLength={20}
                        placeholder="Contoh: Bajak Laut Garuda"
                        onChange={(e) => onTeamNameChange(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') onStartClick();
                        }}
                        className="w-full px-4 py-2.5 rounded-xl bg-slate-900/[0.03] dark:bg-white/[0.04] border-b-2 border-sky-300 dark:border-sky-400/50 focus:border-sky-500 dark:focus:border-sky-400 text-slate-900 dark:text-white font-bold text-sm placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none transition-colors"
                      />
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {voyageMode ? 'Warna Layar Kapal' : 'Lencana Pemain'}
                      </span>
                      <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                        {voyageMode
                          ? AVATAR_PRESETS.find((p) => p.id === avatarId)?.voyageLabel ||
                            AVATAR_PRESETS[0].voyageLabel
                          : AVATAR_PRESETS.find((p) => p.id === avatarId)?.label ||
                            AVATAR_PRESETS[0].label}
                      </span>
                    </div>
                    <div
                      role="group"
                      aria-label={
                        voyageMode ? 'Pilih Warna Layar Kapal' : 'Pilih Lencana Pemain'
                      }
                      className="grid grid-cols-6 gap-2"
                    >
                      {AVATAR_PRESETS.map((preset) => {
                        const active = avatarId === preset.id;
                        const label = voyageMode ? preset.voyageLabel : preset.label;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => {
                              playPopClickFx();
                              onAvatarChange(preset.id);
                            }}
                            aria-pressed={active}
                            aria-label={label}
                            title={label}
                            className={`rounded-2xl py-1.5 px-1 flex flex-col items-center justify-center transition cursor-pointer ${
                              active
                                ? `${preset.badgeBg} ring-2 ring-emerald-500 dark:ring-emerald-400 scale-[1.03]`
                                : 'bg-slate-900/[0.025] dark:bg-white/[0.03] hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.08]'
                            }`}
                          >
                            <PlayerAvatarBadge
                              avatarId={preset.id}
                              gameplayMode={settings.gameplayMode}
                              size="sm"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {nameError && (
                    <p
                      className="text-rose-600 dark:text-rose-400 text-xs mt-1 font-medium"
                      role="alert"
                    >
                      {nameError}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Aksi Utama */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {classDisabled ? (
                <>
                  <button
                    type="button"
                    disabled
                    data-testid="lobby-class-disabled-cta"
                    className="bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-300/80 border border-rose-300/60 dark:border-rose-400/25 font-bold text-sm py-3 px-6 rounded-full cursor-not-allowed inline-flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <PowerOff className="w-4 h-4 shrink-0" />
                    <span>Kelas Dinonaktifkan</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playPopClickFx();
                      onNavigateToClasses();
                    }}
                    className="bg-white/80 hover:bg-slate-50 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] border border-slate-200 dark:border-white/[0.12] text-slate-800 dark:text-slate-100 font-bold text-sm py-3 px-5 rounded-full cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
                  >
                    <DoorOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>Pilih Ruang Lain</span>
                  </button>
                </>
              ) : effectiveLocked ? (
                <button
                  type="button"
                  disabled
                  className="bg-slate-100 dark:bg-white/[0.06] text-slate-400 dark:text-slate-500 font-bold text-sm py-3 px-6 rounded-full cursor-not-allowed inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Lock className="w-4 h-4" /> Kuis Sudah Selesai
                </button>
              ) : sessionEnded ? (
                <button
                  type="button"
                  disabled
                  className="bg-rose-50 dark:bg-rose-500/10 text-rose-500 dark:text-rose-300/70 font-bold text-sm py-3 px-6 rounded-full cursor-not-allowed inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Lock className="w-4 h-4" /> Sesi Kuis Berakhir
                </button>
              ) : sessionMode === 'unconfigured' ? (
                <>
                  <button
                    type="button"
                    data-testid="lobby-hero-manage-class-btn"
                    onClick={() => {
                      playPopClickFx();
                      onOpenAdmin();
                    }}
                    className={`font-extrabold text-sm py-3 px-6 rounded-full cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap ${
                      normalizeRoomThemeColor(activeRoomMeta?.themeColor)
                        ? 'room-accent-btn'
                        : 'arcade-btn-amber bg-amber-400 hover:bg-amber-300 text-slate-950'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>Buka Kelola Kelas</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playPopClickFx();
                      onNavigateToClasses();
                    }}
                    className="bg-white/80 hover:bg-slate-50 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] border border-slate-200 dark:border-white/[0.12] text-slate-800 dark:text-slate-100 font-bold text-sm py-3 px-5 rounded-full cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
                  >
                    <DoorOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>Pilih Ruang Lain</span>
                  </button>
                </>
              ) : sessionMode === 'free_waiting' ? (
                <button
                  type="button"
                  onClick={() => {
                    playPopClickFx();
                    onStartClick();
                  }}
                  className="arcade-btn flex-1 sm:flex-none min-h-[54px] bg-gradient-to-r from-lime-400 via-emerald-400 to-teal-400 hover:from-lime-300 hover:via-emerald-300 hover:to-teal-300 text-slate-950 font-extrabold text-base py-3.5 px-8 rounded-full cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap shadow-lg"
                >
                  <Users className="w-5 h-5" /> Siap &amp; Tunggu Start Admin
                </button>
              ) : sessionMode === 'free' ? (
                <button
                  type="button"
                  onClick={() => {
                    playPopClickFx();
                    onStartClick();
                  }}
                  className="arcade-btn flex-1 sm:flex-none min-h-[54px] bg-gradient-to-r from-lime-400 via-emerald-400 to-teal-400 hover:from-lime-300 hover:via-emerald-300 hover:to-teal-300 text-slate-950 font-extrabold text-base py-3.5 px-8 rounded-full cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap shadow-lg"
                >
                  <Play className="w-5 h-5 fill-current" />
                  {hasPlayedThisDevice && settings.allowReplay
                    ? 'Main Lagi Sekarang'
                    : voyageMode
                      ? 'Mulai Berlayar Mandiri'
                      : 'Mulai Kuis Mandiri'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    playPopClickFx();
                    onStartClick();
                  }}
                  className="arcade-btn-amber flex-1 sm:flex-none min-h-[54px] bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-base py-3.5 px-8 rounded-full cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap shadow-lg"
                >
                  {sessionMode === 'live_waiting' ? (
                    <>
                      <Users className="w-5 h-5" /> Masuk Ruang Tunggu Live
                    </>
                  ) : (
                    <>
                      <Play className="w-5 h-5 fill-current" /> Gabung Arena Live
                    </>
                  )}
                </button>
              )}

              {(leaderboardCount > 0 ||
                freshActiveCount > 0 ||
                hasPlayedThisDevice ||
                sessionEnded ||
                settings.showLiveLeaderboardToPlayers) && (
                <button
                  type="button"
                  onClick={() => {
                    playPopClickFx();
                    onOpenLeaderboard();
                  }}
                  className="min-h-[46px] inline-flex items-center gap-2 text-slate-800 dark:text-slate-100 hover:text-emerald-600 dark:hover:text-emerald-300 border border-slate-200/80 dark:border-white/[0.12] hover:border-emerald-400/50 font-bold text-xs sm:text-sm py-2.5 px-5 rounded-full cursor-pointer whitespace-nowrap transition-colors"
                >
                  <Trophy className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                  <span>Leaderboard</span>
                </button>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN (5 cols): Spotlight #2 (Gameplay Mode) + Spotlight #3 (Topics/Buffs/Shortcuts) */}
          <div className="lg:col-span-5 space-y-4">
            {recoverableProgress && !effectiveLocked && !sessionEnded && !classDisabled && (
              <div className="rounded-2xl bg-sky-500/10 border border-sky-400/35 px-4 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-display text-xs font-extrabold text-sky-700 dark:text-sky-300">
                    Sesi Tersimpan · Soal #{recoverableProgress.currentQuestionIndex + 1}
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                    {recoverableProgress.playerName} (Skor {recoverableProgress.score})
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      playPopClickFx();
                      onResumeProgress();
                    }}
                    className="arcade-btn bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs px-3.5 py-1.5 rounded-full cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <RotateCcw className="w-3 h-3" /> Lanjut
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playPopClickFx();
                      onDiscardProgress();
                    }}
                    className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white font-semibold text-xs py-1 cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            )}

            {/* Spotlight #2: Mode Gameplay Supporting Card */}
            <div className="rounded-2xl bg-slate-900/[0.03] dark:bg-white/[0.035] border border-slate-200/75 dark:border-white/[0.08] p-4 space-y-2">
              <div className="flex items-start gap-3">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${gameplaySpotlight.haloBg}`}
                >
                  {gameplaySpotlight.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                    {gameplaySpotlight.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-snug">
                    {gameplaySpotlight.desc}
                  </p>
                </div>
              </div>

              {featureSummaryList.length > 0 && (
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate pt-1 border-t border-slate-200/60 dark:border-white/[0.07]">
                  Aktif:{' '}
                  <span className="text-slate-800 dark:text-slate-200 font-semibold">
                    {featureSummaryList.join(' · ')}
                  </span>
                </div>
              )}
            </div>

            {/* Tier 3: Quiet Underline Tabs: Kategori Soal vs Buff */}
            <div className="space-y-2 px-1">
              <div
                role="tablist"
                aria-label="Informasi Kuis"
                className="flex items-center gap-5 border-b border-slate-200/70 dark:border-white/[0.08]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeLobbyTab === 'categories'}
                  onClick={() => {
                    playPopClickFx();
                    setLobbyTab('categories');
                  }}
                  className={`relative pb-2 text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
                    activeLobbyTab === 'categories'
                      ? 'text-slate-950 dark:text-white'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Topik Soal ({dynamicCategories.length})
                  {activeLobbyTab === 'categories' && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-gradient-to-r from-lime-400 via-emerald-400 to-teal-400"
                    />
                  )}
                </button>
                {showPowerupGuideTab && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeLobbyTab === 'powerups'}
                    onClick={() => {
                      playPopClickFx();
                      setLobbyTab('powerups');
                    }}
                    className={`relative pb-2 text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
                      activeLobbyTab === 'powerups'
                        ? 'text-slate-950 dark:text-white'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {isFreeMode ? `Buff (${enabledPowerups.length})` : `Buff & Debuff (${enabledPowerups.length})`}
                    {activeLobbyTab === 'powerups' && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-gradient-to-r from-lime-400 via-emerald-400 to-teal-400"
                      />
                    )}
                  </button>
                )}
              </div>

              <AnimatePresence mode="wait">
                {activeLobbyTab === 'categories' ? (
                  <motion.div
                    key="tab-categories"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.14 }}
                    className="space-y-1.5"
                  >
                    <div className="divide-y divide-slate-200/60 dark:divide-white/[0.07] max-h-[10.5rem] overflow-y-auto pr-1">
                      {dynamicCategories.map((cat) => {
                        const isSelected = selectedCategory === cat.key;
                        return (
                          <button
                            key={cat.key}
                            type="button"
                            onClick={() => {
                              playPopClickFx();
                              setSelectedCategory(isSelected ? null : cat.key);
                            }}
                            aria-expanded={isSelected}
                            className={`w-full text-left py-1.5 px-2 rounded-xl flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-emerald-50/70 dark:bg-emerald-500/10'
                                : 'hover:bg-slate-900/[0.025] dark:hover:bg-white/[0.03]'
                            }`}
                          >
                            <div className="flex items-center gap-2 text-slate-800 dark:text-slate-100 text-xs font-semibold min-w-0">
                              <span className="w-6 h-6 rounded-full bg-slate-900/[0.04] dark:bg-white/[0.06] flex items-center justify-center shrink-0">
                                {cat.kind === 'animals' && (
                                  <PawPrint className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                                )}
                                {cat.kind === 'logic' && (
                                  <Brain className="w-3 h-3 text-sky-600 dark:text-sky-400" />
                                )}
                                {cat.kind === 'nusantara' && (
                                  <NusantaraCompassIcon className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                                )}
                                {cat.kind === 'custom' && (
                                  <Tag className={`w-3 h-3 ${cat.accent}`} />
                                )}
                              </span>
                              <span className="truncate">{cat.label}</span>
                            </div>
                            <span className="font-mono-num font-bold text-xs text-emerald-700 dark:text-emerald-300 shrink-0">
                              {cat.count}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {selectedCategoryInfo && (
                      <div className="pt-1.5 border-t border-slate-200/70 dark:border-white/[0.08] px-1 text-[11px] text-slate-600 dark:text-slate-300">
                        <strong className="text-slate-900 dark:text-white">
                          {selectedCategoryInfo.label}:
                        </strong>{' '}
                        {selectedCategoryInfo.hint}
                      </div>
                    )}
                  </motion.div>
                ) : (
                  <motion.div
                    key="tab-powerups"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.14 }}
                    className="divide-y divide-slate-200/60 dark:divide-white/[0.07] max-h-[10.5rem] overflow-y-auto pr-1"
                  >
                    {enabledPowerups.map((id) => {
                      const item = getPowerupDisplaySpec(id, settings.gameplayMode);
                      const isBuff = item.kind === 'buff';
                      return (
                        <div key={item.id} className="py-1.5 flex items-start gap-2.5">
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                              isBuff
                                ? 'bg-emerald-100/80 dark:bg-emerald-500/15'
                                : 'bg-rose-100/80 dark:bg-rose-500/15'
                            }`}
                          >
                            {renderPowerupGlyph(item.id, voyageMode)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-1.5 text-xs font-bold text-slate-900 dark:text-white">
                              <span>{item.name}</span>
                              <span className="text-slate-400" aria-hidden="true">
                                ·
                              </span>
                              <span
                                className={
                                  isBuff
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-rose-600 dark:text-rose-400'
                                }
                              >
                                {isBuff ? 'Buff' : 'Debuff'}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                              {item.desc}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Compact Recent Rooms + Gallery Footer */}
            {(recentRooms.length > 0 || completedClasses.length > 0) && (
              <div className="pt-2 border-t border-slate-200/60 dark:border-white/[0.07] space-y-2">
                {recentRooms.length > 0 && (
                  <div
                    data-testid="lobby-recent-rooms"
                    className="flex flex-wrap items-center gap-1.5"
                  >
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 inline-flex items-center gap-1 mr-1">
                      <History className="w-3 h-3" /> Cepat:
                    </span>
                    {recentRooms.slice(0, 3).map((item) => {
                      const isCurrent = (item.roomCode || '') === (roomCode || '');
                      return (
                        <button
                          key={item.roomCode || 'UMUM'}
                          type="button"
                          data-testid={`lobby-recent-room-${item.roomCode || 'UMUM'}`}
                          onClick={() => {
                            playPopClickFx();
                            if (onSelectRecentRoom) {
                              onSelectRecentRoom(item.roomCode);
                            } else {
                              onSelectCompletedClassRoom(item.roomCode);
                            }
                          }}
                          className={`px-2.5 py-0.5 rounded-full font-mono-num text-[11px] font-bold cursor-pointer transition-colors ${
                            isCurrent
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/35'
                              : 'bg-slate-900/[0.04] dark:bg-white/[0.06] text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-300'
                          }`}
                        >
                          {item.displayRoom}
                        </button>
                      );
                    })}
                  </div>
                )}
                {completedClasses.length > 0 && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">
                      {completedClasses.length} arsip selesai
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        playPopClickFx();
                        onOpenGallery();
                      }}
                      className="font-bold text-emerald-700 hover:text-emerald-600 dark:text-emerald-300 dark:hover:text-emerald-200 cursor-pointer inline-flex items-center gap-1"
                    >
                      <span>Lihat Galeri</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </motion.section>
  );
};
