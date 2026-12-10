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
      className="w-full py-1 sm:py-2"
    >
      {/* Open Editorial Header */}
      <div
        className={`flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200/70 dark:border-white/[0.08] ${
          settings.compactMode ? 'pb-4 mb-5' : 'pb-5 mb-6'
        }`}
      >
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
              {roomGateUnlocked && activeRoomMeta?.title
                ? activeRoomMeta.title
                : 'Kuis Trivia Nusantara'}
            </h1>
            <span
              aria-hidden="true"
              className="hidden sm:inline-block h-[2px] w-12 bg-slate-900 dark:bg-emerald-400 rounded-full shrink-0"
            />
          </div>

          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            {roomGateUnlocked ? (
              <>
                {activeRoomMeta?.hostName ? (
                  <>
                    <span className="text-emerald-700 dark:text-emerald-300 font-semibold">
                      Penyelenggara: {activeRoomMeta.hostName}
                    </span>{' '}
                    ·{' '}
                  </>
                ) : null}
                <span className="font-mono-num text-slate-900 dark:text-slate-200 font-semibold">
                  {activeQuestionTarget}
                </span>{' '}
                pertanyaan ·{' '}
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {getGameplayModeLabel(settings.gameplayMode)}
                </span>
                {configuredDurationMins > 0
                  ? ` · Timer Global ${configuredDurationMins} Menit`
                  : ''}
              </>
            ) : (
              'Masukkan kode kelas untuk membuka ruang kuis atau kelola ruang kelasmu langsung'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 shrink-0">
          {roomGateUnlocked && (
            <div
              className={`inline-flex items-center gap-2 text-xs font-semibold ${currentModeInfo.colorClass}`}
            >
              {(sessionMode === 'unconfigured' ||
                sessionMode === 'free_waiting' ||
                sessionMode === 'live_waiting') &&
                !sessionEnded && (
                  <SpinningHourglassIcon className="w-4 h-4 shrink-0" />
                )}
              <span>{currentModeInfo.label}</span>
            </div>
          )}
        </div>
      </div>

      {/* FOCAL POINT: Pusat Ruang Kelas & Kelola Kelas (Setara dengan Arena Bermain) */}
      <motion.div
        data-testid="lobby-class-command-bar"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className={`glass-tile ${
          normalizeRoomThemeColor(activeRoomMeta?.themeColor)
            ? 'room-themed-tile'
            : ''
        } rounded-2xl px-4 py-4 sm:px-6 sm:py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
          settings.compactMode ? 'mb-6' : 'mb-8'
        }`}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-gradient-to-br from-lime-200 via-emerald-200 to-teal-200 dark:from-emerald-500/20 dark:to-amber-400/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0"
            style={
              normalizeRoomThemeColor(activeRoomMeta?.themeColor)
                ? {
                    background: 'var(--room-accent-soft)',
                    color: 'var(--room-accent)',
                  }
                : undefined
            }
          >
            <DoorOpen className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0">
            <div
              className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300"
              style={
                normalizeRoomThemeColor(activeRoomMeta?.themeColor)
                  ? { color: 'var(--room-accent)' }
                  : undefined
              }
            >
              <span>Ruang Kelas Aktif</span>
              <span
                aria-hidden="true"
                className="h-[2px] w-7 bg-emerald-500 dark:bg-emerald-400 rounded-full inline-block"
                style={
                  normalizeRoomThemeColor(activeRoomMeta?.themeColor)
                    ? { backgroundColor: 'var(--room-accent)' }
                    : undefined
                }
              />
            </div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 mt-0.5">
              <div className="inline-flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Kode Ruangan:
                </span>
                <span
                  data-testid="lobby-room-code-label"
                  className="font-mono-num text-base sm:text-lg font-extrabold text-slate-900 dark:text-white"
                >
                  {roomCode ? `#${roomCode}` : '#UMUM'}
                </span>
                <button
                  type="button"
                  data-testid="lobby-copy-room-code-btn"
                  aria-label={`Salin kode ruangan ${roomCode || 'UMUM'}`}
                  onClick={handleCopyRoomCode}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 hover:bg-emerald-500/20 dark:bg-emerald-400/10 dark:hover:bg-emerald-400/20 border border-emerald-500/25 dark:border-emerald-400/25 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold cursor-pointer whitespace-nowrap transition-colors"
                >
                  {copiedRoomCode ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3 shrink-0" />
                      <span>Salin Kode</span>
                    </>
                  )}
                </button>
              </div>
              <span className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 truncate">
                <span className="hidden sm:inline text-slate-400 dark:text-slate-500 mr-1.5">·</span>
                {activeRoomMeta?.title
                  ? activeRoomMeta.title
                  : roomCode
                    ? 'Ruang Kelas Khusus'
                    : 'Ruang Publik Nusantara'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            data-testid="lobby-room-switcher-btn"
            onClick={() => {
              playPopClickFx();
              onOpenRoomModal();
            }}
            className="flex-1 sm:flex-none px-4 py-2.5 rounded-full bg-white/80 hover:bg-emerald-50 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] border border-slate-200/90 dark:border-white/[0.14] text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap transition-colors"
          >
            <DoorOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Ganti Ruang</span>
          </button>

          <button
            type="button"
            data-testid="lobby-all-classes-btn"
            onClick={() => {
              playPopClickFx();
              onNavigateToClasses();
            }}
            className="flex-1 sm:flex-none px-4 py-2.5 rounded-full bg-white/80 hover:bg-sky-50 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] border border-slate-200/90 dark:border-white/[0.14] text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap transition-colors"
          >
            <Users className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
            <span>Daftar Kelas</span>
          </button>

          {onOpenLocalPractice && (
            <button
              type="button"
              data-testid="lobby-local-practice-btn"
              onClick={() => {
                playPopClickFx();
                onOpenLocalPractice();
              }}
              className="flex-1 sm:flex-none px-4 py-2.5 rounded-full bg-emerald-500/12 hover:bg-emerald-500/20 dark:bg-emerald-400/12 dark:hover:bg-emerald-400/20 border border-emerald-500/35 dark:border-emerald-400/35 text-emerald-800 dark:text-emerald-200 text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap transition-colors"
            >
              <BookOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-300 shrink-0" />
              <span>Latihan Mandiri (Lokal)</span>
            </button>
          )}

          <button
            type="button"
            data-testid="lobby-manage-class-btn"
            onClick={() => {
              playPopClickFx();
              onOpenAdmin();
            }}
            className={`w-full sm:w-auto px-5 py-2.5 rounded-full text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap ${
              normalizeRoomThemeColor(activeRoomMeta?.themeColor)
                ? 'room-accent-btn'
                : 'arcade-btn-amber bg-amber-400 hover:bg-amber-300 text-slate-950'
            }`}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              {canDirectAdmin ? 'Kelola Kelas (Langsung)' : 'Kelola Kelas'}
            </span>
          </button>
        </div>
      </motion.div>

      {/* RIWAYAT KELAS TERAKHIR (Maksimal 3 Kelas Terakhir untuk Akses Cepat) */}
      <div
        data-testid="lobby-recent-rooms"
        className={settings.compactMode ? 'mb-6' : 'mb-8'}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-3 border-b border-slate-200/60 dark:border-white/[0.07]">
          <h3 className="font-display text-sm font-extrabold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
            <History className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Riwayat Kelas Terakhir</span>
          </h3>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {recentRooms.length > 0
              ? '3 kelas paling baru diakses · Klik untuk langsung masuk'
              : 'Kelas yang kamu kunjungi akan muncul di sini'}
          </span>
        </div>

        {recentRooms.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-1.5">
            Belum ada riwayat kelas terakhir. Masukkan kode kelas atau pilih ruang melalui tombol{' '}
            <strong className="text-slate-700 dark:text-slate-200">Ganti Ruang</strong>{' '}
            untuk menyimpan akses cepat ke kelas favoritmu.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {recentRooms.slice(0, 3).map((item) => {
              const itemTheme = normalizeRoomThemeColor(item.themeColor);
              const isCurrent =
                roomGateUnlocked &&
                (item.roomCode || '') === (roomCode || '');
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
                  style={
                    isCurrent && itemTheme
                      ? { borderColor: itemTheme }
                      : undefined
                  }
                  className={`glass-tile rounded-2xl px-4 py-3 text-left transition-all cursor-pointer group flex items-center justify-between gap-3 ${
                    isCurrent
                      ? 'ring-1 ring-emerald-500/40 dark:ring-emerald-400/35 bg-emerald-500/[0.06] dark:bg-emerald-400/[0.08]'
                      : 'hover:bg-white/75 dark:hover:bg-white/[0.07]'
                  }`}
                >
                  <div className="min-w-0 flex items-center gap-2.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{
                        backgroundColor:
                          itemTheme || (item.roomCode ? '#0ea5e9' : '#10b981'),
                      }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono-num font-extrabold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                          {item.displayRoom}
                        </span>
                        {isCurrent && (
                          <span
                            className={`text-[10px] font-extrabold uppercase tracking-wider ${
                              classDisabled
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-emerald-700 dark:text-emerald-300'
                            }`}
                          >
                            {classDisabled ? 'Nonaktif' : 'Aktif'}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {item.title ||
                          (item.roomCode
                            ? 'Ruang Kelas Khusus'
                            : 'Ruang Publik Nusantara')}
                        {item.gameplayMode
                          ? ` · ${getGameplayModeLabel(item.gameplayMode)}`
                          : ''}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-300 group-hover:translate-x-0.5 transition-all shrink-0" />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* GERBANG KODE KELAS (Open Canvas, Zero Heavy Boxes) */}
      {!roomGateUnlocked ? (
        <div
          className={`grid grid-cols-1 ${
            completedClasses.length > 0 ? 'lg:grid-cols-12 gap-10 lg:gap-12 items-start' : ''
          }`}
        >
          <div
            data-testid="room-code-gate"
            className={`${
              completedClasses.length > 0
                ? 'lg:col-span-6'
                : 'max-w-lg mx-auto w-full text-center'
            } py-4 space-y-6`}
          >
            <div className={`space-y-2.5 ${completedClasses.length > 0 ? '' : 'flex flex-col items-center'}`}>
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-lime-200 via-emerald-200 to-teal-200 dark:from-emerald-500/20 dark:to-teal-500/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
                <DoorOpen className="w-5 h-5" />
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Masukkan Kode Kelas
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-md">
                Masukkan kode kelas dari penyelenggara untuk mengakses kuis dan ruang tunggu. Ketik{' '}
                <strong className="text-slate-900 dark:text-slate-200 font-mono-num">
                  UMUM
                </strong>{' '}
                untuk ruang default.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                playPopClickFx();
                onSubmitRoomGate();
              }}
              className="space-y-4 text-left max-w-md w-full"
            >
              <div>
                <label
                  htmlFor="lobby-room-gate-input"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  Kode Kelas / Ruangan
                </label>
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
                  className="w-full px-4 py-3.5 rounded-xl bg-slate-900/[0.03] dark:bg-white/[0.04] border-b-2 border-slate-300 dark:border-white/20 focus:border-emerald-500 dark:focus:border-emerald-400 text-slate-900 dark:text-white font-mono-num font-bold text-center text-base sm:text-lg tracking-wider uppercase placeholder-slate-400 dark:placeholder-slate-500 placeholder:text-sm sm:placeholder:text-base placeholder:tracking-normal focus:outline-none transition-colors"
                />
                {roomGateError && (
                  <p
                    className="text-rose-600 dark:text-rose-400 text-xs mt-1.5 font-medium"
                    role="alert"
                  >
                    {roomGateError}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="arcade-btn w-full bg-gradient-to-r from-lime-400 via-emerald-400 to-teal-400 hover:from-lime-300 hover:via-emerald-300 hover:to-teal-300 text-slate-950 font-extrabold text-sm sm:text-base py-3.5 px-6 rounded-full cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <DoorOpen className="w-4 h-4" /> Masuk Kelas
              </button>
            </form>
          </div>

          {completedClasses.length > 0 && (
            <div
              className="lg:col-span-6 py-4 space-y-4 lg:pl-8 lg:border-l lg:border-slate-200/70 lg:dark:border-white/[0.08]"
              data-testid="lobby-completed-classes-preview"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/60 dark:border-white/[0.07]">
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                  <span>Arsip Kelas Selesai ({completedClasses.length})</span>
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    playPopClickFx();
                    onOpenGallery();
                  }}
                  className="text-xs font-bold text-emerald-700 hover:text-emerald-600 dark:text-emerald-300 dark:hover:text-emerald-200 cursor-pointer inline-flex items-center gap-1"
                >
                  <span>Buka Galeri</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="divide-y divide-slate-200/60 dark:divide-white/[0.07]">
                {completedClasses.slice(0, 4).map((cls) => (
                  <div
                    key={cls.id}
                    className="py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-mono-num font-extrabold text-xs text-emerald-700 dark:text-emerald-300 truncate">
                        {cls.displayRoom}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        {cls.participantCount} peserta · Juara: {cls.topPlayerName} ({cls.topScore})
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        playPopClickFx();
                        onSelectCompletedClassRoom(cls.roomCode);
                      }}
                      className="text-xs font-bold text-slate-900 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-300 cursor-pointer shrink-0 inline-flex items-center gap-1 py-1.5 px-3 rounded-full bg-slate-900/[0.04] dark:bg-white/[0.06] transition-colors"
                    >
                      <span>Masuk</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* OPEN 2-COLUMN LOBBY LAYOUT (Zero Nested Boxes) */
        <div
          data-testid="lobby-2col-grid"
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start"
        >
          {/* LEFT COLUMN (7 cols): Open Primary Stage + Form + CTA */}
          <div className="lg:col-span-7 space-y-6">
            {classDisabled ? (
              <div
                data-testid="class-disabled-banner"
                className="py-10 sm:py-12 text-center space-y-3 border-b border-slate-200/60 dark:border-white/[0.08]"
              >
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-rose-100 to-pink-100 dark:from-rose-500/20 dark:to-rose-500/10 text-rose-600 dark:text-rose-300 flex items-center justify-center mx-auto">
                  <PowerOff className="w-6 h-6" />
                </div>
                <h2 className="font-display font-extrabold text-xl sm:text-2xl text-rose-700 dark:text-rose-300">
                  Ruang Kelas Dinonaktifkan Admin
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto leading-relaxed">
                  Ruang kelas ini sedang dinonaktifkan sementara oleh Admin
                  sehingga peserta belum dapat memulai kuis atau masuk ruang
                  tunggu. Silakan pilih ruang lain atau tunggu hingga Admin
                  mengaktifkannya kembali.
                </p>
              </div>
            ) : effectiveLocked ? (
              <div className="py-10 sm:py-12 text-center space-y-3 border-b border-slate-200/60 dark:border-white/[0.08]">
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-amber-100 to-orange-100 dark:from-amber-400/20 dark:to-amber-500/10 text-amber-600 dark:text-amber-300 flex items-center justify-center mx-auto">
                  <Lock className="w-6 h-6" />
                </div>
                <h2 className="font-display font-extrabold text-xl sm:text-2xl text-amber-700 dark:text-amber-300">
                  Kuis Terkunci (Sudah Dikerjakan)
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto leading-relaxed">
                  {savedPlayerRecord
                    ? `Kamu sudah menyelesaikan kuis sebagai ${savedPlayerRecord.name} dengan skor ${savedPlayerRecord.score} (${savedPlayerRecord.correct}/${savedPlayerRecord.totalQuestions || questions.length} benar).`
                    : 'Perangkat ini sudah menyelesaikan kuis 1 kali dan terekam di Leaderboard.'}
                </p>
              </div>
            ) : sessionEnded ? (
              <div
                data-testid="ended-session-banner"
                className="py-10 sm:py-12 text-center space-y-3 border-b border-slate-200/60 dark:border-white/[0.08]"
              >
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-rose-100 to-pink-100 dark:from-rose-500/20 dark:to-rose-500/10 text-rose-600 dark:text-rose-300 flex items-center justify-center mx-auto">
                  <Lock className="w-6 h-6" />
                </div>
                <h2 className="font-display font-extrabold text-xl sm:text-2xl text-rose-700 dark:text-rose-300">
                  {sessionMode === 'ended'
                    ? 'Sesi Kuis Telah Diakhiri Admin'
                    : 'Waktu Sesi Kuis Habis'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto leading-relaxed">
                  {sessionMode === 'ended'
                    ? 'Penyelenggara telah mengakhiri sesi kuis di kelas ini. Kamu masih dapat melihat Papan Peringkat atau menunggu Admin membuka sesi baru.'
                    : 'Waktu pengerjaan yang ditetapkan Admin untuk sesi ini sudah habis. Kamu masih dapat melihat Papan Peringkat atau menunggu sesi berikutnya.'}
                </p>
              </div>
            ) : sessionMode === 'unconfigured' ? (
              <div className="py-10 sm:py-14 text-center space-y-4 border-b border-slate-200/60 dark:border-white/[0.08]">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-lime-100 via-emerald-100 to-teal-100 dark:from-amber-400/15 dark:to-emerald-400/15 text-amber-600 dark:text-amber-300 flex items-center justify-center mx-auto">
                  <SpinningHourglassIcon className="w-7 h-7" />
                </div>
                <div className="space-y-2">
                  <h2 className="font-display font-extrabold text-xl sm:text-2xl text-slate-900 dark:text-white">
                    Menunggu Penyelenggara (Admin)
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                    Kamu terhubung ke kelas{' '}
                    <strong className="text-emerald-700 dark:text-emerald-300 font-mono-num">
                      {roomCode ? `#${roomCode}` : 'Umum'}
                    </strong>
                    . Halaman ini otomatis aktif begitu Admin memilih{' '}
                    <strong className="text-emerald-700 dark:text-emerald-300">Mode Bebas</strong> atau{' '}
                    <strong className="text-amber-700 dark:text-amber-300">Mode Live</strong>.
                  </p>
                </div>
              </div>
            ) : (
              <div
                data-testid={
                  isLiveMode ? 'lobby-mode-live-panel' : 'lobby-mode-free-panel'
                }
                className="space-y-6"
              >
                {/* Open Mode Intro Header (No enclosing card box) */}
                <div className="flex items-start gap-4 pb-5 border-b border-slate-200/70 dark:border-white/[0.08]">
                  <div
                    className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                      isLiveMode
                        ? 'bg-gradient-to-br from-amber-100 to-orange-100 dark:from-amber-400/20 dark:to-orange-500/10 text-amber-700 dark:text-amber-300'
                        : 'bg-gradient-to-br from-lime-100 to-emerald-100 dark:from-emerald-500/20 dark:to-teal-500/10 text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    {isLiveMode ? (
                      <LiveRadarIcon className="w-6 h-6" />
                    ) : (
                      <Compass className="w-5 h-5" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2
                        className={`font-display text-base sm:text-lg font-extrabold ${
                          isLiveMode
                            ? 'text-amber-700 dark:text-amber-300'
                            : 'text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        {sessionMode === 'free_waiting'
                          ? 'Mode Bebas · Siap (Menunggu Start Admin)'
                          : sessionMode === 'free'
                            ? 'Mode Bebas · Kerjakan Mandiri'
                            : sessionMode === 'live_waiting'
                              ? 'Mode Live · Ruang Tunggu Serentak'
                              : 'Mode Live · Arena Sedang Berlangsung'}
                      </h2>
                      <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400 font-semibold">
                        {isLiveMode
                          ? sessionMode === 'live_waiting'
                            ? `${waitingPlayers.length} di ruang tunggu`
                            : `${freshActiveCount} sedang bermain`
                          : sessionMode === 'free_waiting'
                            ? `${waitingPlayers.length} standby`
                            : `${freshActiveCount} sedang bermain`}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                      {sessionMode === 'free_waiting'
                        ? 'Admin sedang menyiapkan konfigurasi Mode Bebas. Masukkan namamu untuk masuk daftar standby—kuis baru bisa dimulai setelah Admin menekan tombol Start.'
                        : sessionMode === 'free'
                          ? 'Akses Mode Bebas sudah dibuka Admin! Kerjakan kapan saja sesuai kecepatanmu sendiri sambil memantau klasemen real-time.'
                          : sessionMode === 'live_waiting'
                            ? 'Masukkan namamu untuk masuk ke Ruang Tunggu Live. Kuis akan dimulai serentak ketika Admin menekan Mulai Live.'
                            : 'Sesi Live sudah dimulai! Masukkan namamu untuk langsung menyusul masuk bersama peserta lainnya.'}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 mt-2.5 font-mono-num">
                      {!isLiveMode ? (
                        <>
                          <span>
                            {sessionMode === 'free_waiting'
                              ? 'Menunggu tombol Start Admin'
                              : 'Leaderboard real-time aktif'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {configuredDurationMins > 0
                              ? `Timer Global ${configuredDurationMins} Menit`
                              : 'Timer per soal'}
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300 font-semibold">
                            <Radio className="w-3 h-3" /> Sesi serentak
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {configuredDurationMins > 0
                              ? `Timer ${configuredDurationMins} Menit`
                              : 'Timer per soal'}
                          </span>
                        </>
                      )}
                    </div>

                    {(sessionMode === 'free' || sessionMode === 'live_started') &&
                      typeof sessionRemainingSeconds === 'number' &&
                      sessionRemainingSeconds > 0 && (
                        <div
                          data-testid="lobby-session-countdown"
                          className="mt-3 inline-flex items-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-300 font-mono-num"
                        >
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            Sisa Waktu Sesi:{' '}
                            {formatRemainingTimePhrase(sessionRemainingSeconds)}
                          </span>
                        </div>
                      )}
                  </div>
                </div>

                {/* Open Form Nama & Kepesertaan (Zero Box Frame) */}
                <div className="space-y-5">
                  {showParticipationChoice && (
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/60 dark:border-white/[0.07]">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Bentuk Kepesertaan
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
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="player-name"
                        className="block text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200"
                      >
                        {showTeamInput ? 'Nama Pelaut / Anggota' : 'Nama Pemain'}
                      </label>
                      {settings.allowReplay && hasPlayedThisDevice && (
                        <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                          Mode Latihan · Boleh main ulang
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
                      className={`w-full px-4 py-3.5 rounded-xl bg-slate-900/[0.03] dark:bg-white/[0.04] border-b-2 border-slate-300 dark:border-white/20 text-slate-900 dark:text-white font-bold text-base sm:text-lg placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none transition-colors ${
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
                        className="block text-xs sm:text-sm font-semibold text-sky-700 dark:text-sky-300 mb-1.5"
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
                        className="w-full px-4 py-3.5 rounded-xl bg-slate-900/[0.03] dark:bg-white/[0.04] border-b-2 border-sky-300 dark:border-sky-400/50 focus:border-sky-500 dark:focus:border-sky-400 text-slate-900 dark:text-white font-bold text-sm sm:text-base placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none transition-colors"
                      />
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2.5">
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
                      className="grid grid-cols-6 gap-2.5"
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
                            className={`rounded-2xl py-2.5 px-1 flex flex-col items-center justify-center transition cursor-pointer ${
                              active
                                ? `${preset.badgeBg} ring-2 ring-emerald-500 dark:ring-emerald-400 scale-[1.04]`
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

            {/* Aksi Utama (Open Futuristic CTAs) */}
            <div className="flex flex-wrap items-center gap-4 pt-1">
              {classDisabled ? (
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled
                    data-testid="lobby-class-disabled-cta"
                    className="bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-300/80 border border-rose-300/60 dark:border-rose-400/25 font-bold text-sm sm:text-base py-3.5 px-7 rounded-full cursor-not-allowed inline-flex items-center justify-center gap-2 whitespace-nowrap"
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
                    className="bg-white/80 hover:bg-slate-50 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] border border-slate-200 dark:border-white/[0.12] text-slate-800 dark:text-slate-100 font-bold text-sm py-3.5 px-6 rounded-full cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
                  >
                    <DoorOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>Pilih Ruang Lain</span>
                  </button>
                </div>
              ) : effectiveLocked ? (
                <button
                  type="button"
                  disabled
                  className="bg-slate-100 dark:bg-white/[0.06] text-slate-400 dark:text-slate-500 font-bold text-sm sm:text-base py-3.5 px-7 rounded-full cursor-not-allowed inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Lock className="w-4 h-4" /> Kuis Sudah Selesai
                </button>
              ) : sessionEnded ? (
                <button
                  type="button"
                  disabled
                  className="bg-rose-50 dark:bg-rose-500/10 text-rose-500 dark:text-rose-300/70 font-bold text-sm sm:text-base py-3.5 px-7 rounded-full cursor-not-allowed inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Lock className="w-4 h-4" /> Sesi Kuis Berakhir
                </button>
              ) : sessionMode === 'unconfigured' ? (
                <div className="flex flex-wrap items-center gap-3 w-full">
                  <button
                    type="button"
                    data-testid="lobby-hero-manage-class-btn"
                    onClick={() => {
                      playPopClickFx();
                      onOpenAdmin();
                    }}
                    className={`flex-1 sm:flex-none font-extrabold text-sm sm:text-base py-3.5 px-7 rounded-full cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap ${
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
                    className="flex-1 sm:flex-none bg-white/80 hover:bg-slate-50 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] border border-slate-200 dark:border-white/[0.12] text-slate-800 dark:text-slate-100 font-bold text-sm py-3.5 px-6 rounded-full cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
                  >
                    <DoorOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>Pilih Ruang Lain</span>
                  </button>
                </div>
              ) : sessionMode === 'free_waiting' ? (
                <button
                  type="button"
                  onClick={() => {
                    playPopClickFx();
                    onStartClick();
                  }}
                  className="arcade-btn flex-1 sm:flex-none bg-gradient-to-r from-lime-400 via-emerald-400 to-teal-400 hover:from-lime-300 hover:via-emerald-300 hover:to-teal-300 text-slate-950 font-extrabold text-sm sm:text-base py-3.5 px-7 rounded-full cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Users className="w-4 h-4" /> Siap &amp; Tunggu Start Admin
                </button>
              ) : sessionMode === 'free' ? (
                <button
                  type="button"
                  onClick={() => {
                    playPopClickFx();
                    onStartClick();
                  }}
                  className="arcade-btn flex-1 sm:flex-none bg-gradient-to-r from-lime-400 via-emerald-400 to-teal-400 hover:from-lime-300 hover:via-emerald-300 hover:to-teal-300 text-slate-950 font-extrabold text-sm sm:text-base py-3.5 px-7 rounded-full cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Play className="w-4 h-4 fill-current" />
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
                  className="arcade-btn-amber flex-1 sm:flex-none bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm sm:text-base py-3.5 px-7 rounded-full cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  {sessionMode === 'live_waiting' ? (
                    <>
                      <Users className="w-4 h-4" /> Masuk Ruang Tunggu Live
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" /> Gabung Arena Live
                      Sekarang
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
                  className="group inline-flex items-center gap-2.5 text-slate-900 dark:text-slate-100 hover:text-emerald-600 dark:hover:text-emerald-300 font-bold text-sm py-2.5 px-2 cursor-pointer whitespace-nowrap transition-colors"
                >
                  <Trophy className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                  <span>Lihat Leaderboard</span>
                  <span
                    aria-hidden="true"
                    className="inline-block h-[2px] w-7 bg-slate-900 dark:bg-emerald-400 group-hover:w-11 transition-all"
                  />
                </button>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN (5 cols): Open Editorial Info Strip (Zero Boxed Cards) */}
          <div className="lg:col-span-5 space-y-7 lg:pl-8 lg:border-l lg:border-slate-200/70 lg:dark:border-white/[0.08]">
            {/* Banner Pemulihan Sesi */}
            {recoverableProgress && !effectiveLocked && !sessionEnded && !classDisabled && (
              <div className="pb-5 border-b border-sky-200 dark:border-sky-400/25 space-y-3">
                <div>
                  <h2 className="font-display text-sm font-bold text-sky-700 dark:text-sky-300">
                    Sesi Sebelumnya Ditemukan
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                    Lanjutkan sebagai{' '}
                    <strong className="text-slate-900 dark:text-white">
                      {recoverableProgress.playerName}
                    </strong>{' '}
                    di soal #{recoverableProgress.currentQuestionIndex + 1} (Skor{' '}
                    <span className="font-mono-num font-bold">
                      {recoverableProgress.score}
                    </span>
                    ).
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      playPopClickFx();
                      onResumeProgress();
                    }}
                    className="arcade-btn bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs px-4 py-2 rounded-full cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Lanjutkan
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playPopClickFx();
                      onDiscardProgress();
                    }}
                    className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white font-semibold text-xs py-1.5 cursor-pointer whitespace-nowrap underline underline-offset-4"
                  >
                    Abaikan
                  </button>
                </div>
              </div>
            )}

            {/* Mode Gameplay Spotlight (Open Canvas) */}
            <div className="pb-6 border-b border-slate-200/70 dark:border-white/[0.08] space-y-3">
              <div className="flex items-start gap-3.5">
                <div
                  className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${gameplaySpotlight.haloBg}`}
                >
                  {gameplaySpotlight.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                    Mode Permainan Aktif
                  </div>
                  <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900 dark:text-white mt-0.5">
                    {gameplaySpotlight.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                    {gameplaySpotlight.desc}
                  </p>
                </div>
              </div>

              {featureSummaryList.length > 0 && (
                <div className="pt-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-relaxed">
                  Fitur aktif:{' '}
                  <span className="text-slate-900 dark:text-slate-100 font-semibold">
                    {featureSummaryList.join(' · ')}
                  </span>
                </div>
              )}
            </div>

            {/* Editorial Underline Tabs: Kategori Soal vs Panduan Buff & Debuff */}
            <div className="space-y-4">
              <div
                role="tablist"
                aria-label="Informasi Kuis"
                className="flex items-center gap-6 border-b border-slate-200/70 dark:border-white/[0.08]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeLobbyTab === 'categories'}
                  onClick={() => {
                    playPopClickFx();
                    setLobbyTab('categories');
                  }}
                  className={`relative pb-2.5 text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap transition-colors ${
                    activeLobbyTab === 'categories'
                      ? 'text-slate-950 dark:text-white'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Kategori Soal ({dynamicCategories.length})
                  {activeLobbyTab === 'categories' && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-[2.5px] rounded-full bg-gradient-to-r from-lime-400 via-emerald-400 to-teal-400"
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
                    className={`relative pb-2.5 text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap transition-colors ${
                      activeLobbyTab === 'powerups'
                        ? 'text-slate-950 dark:text-white'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {isFreeMode ? `Buff Aktif (${enabledPowerups.length})` : `Buff & Debuff (${enabledPowerups.length})`}
                    {activeLobbyTab === 'powerups' && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 left-0 right-0 h-[2.5px] rounded-full bg-gradient-to-r from-lime-400 via-emerald-400 to-teal-400"
                      />
                    )}
                  </button>
                )}
              </div>

              <AnimatePresence mode="wait">
                {activeLobbyTab === 'categories' ? (
                  <motion.div
                    key="tab-categories"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.16 }}
                    className="space-y-3"
                  >
                    <div className="divide-y divide-slate-200/60 dark:divide-white/[0.07]">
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
                            className={`w-full text-left py-3 px-2 rounded-xl flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-emerald-50/70 dark:bg-emerald-500/10'
                                : 'hover:bg-slate-900/[0.025] dark:hover:bg-white/[0.03]'
                            }`}
                          >
                            <div className="flex items-center gap-3 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-semibold min-w-0">
                              <span className="w-8 h-8 rounded-full bg-slate-900/[0.04] dark:bg-white/[0.06] flex items-center justify-center shrink-0">
                                {cat.kind === 'animals' && (
                                  <PawPrint className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                                )}
                                {cat.kind === 'logic' && (
                                  <Brain className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                                )}
                                {cat.kind === 'nusantara' && (
                                  <NusantaraCompassIcon className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                                )}
                                {cat.kind === 'custom' && (
                                  <Tag className={`w-4 h-4 ${cat.accent}`} />
                                )}
                              </span>
                              <span className="truncate">{cat.label}</span>
                            </div>
                            <div className="font-mono-num font-bold text-xs sm:text-sm text-emerald-700 dark:text-emerald-300 shrink-0">
                              {cat.count} Soal
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {selectedCategoryInfo && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="pt-2 border-t border-slate-200/70 dark:border-white/[0.08] px-2 text-xs text-slate-600 dark:text-slate-300 space-y-1"
                      >
                        <div>
                          <strong className="text-slate-900 dark:text-white">
                            {selectedCategoryInfo.label}:
                          </strong>{' '}
                          {selectedCategoryInfo.hint}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono-num">
                          MC · TF · MS · Isian · Urutan · Pasangan
                        </div>
                      </motion.div>
                    )}
                  </motion.div>
                ) : (
                  <motion.div
                    key="tab-powerups"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.16 }}
                    className="divide-y divide-slate-200/60 dark:divide-white/[0.07]"
                  >
                    {enabledPowerups.map((id) => {
                      const item = getPowerupDisplaySpec(id, settings.gameplayMode);
                      const isBuff = item.kind === 'buff';
                      return (
                        <div
                          key={item.id}
                          className="py-3 flex items-start gap-3"
                        >
                          <div
                            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                              isBuff
                                ? 'bg-emerald-100/80 dark:bg-emerald-500/15'
                                : 'bg-rose-100/80 dark:bg-rose-500/15'
                            }`}
                          >
                            {renderPowerupGlyph(item.id, voyageMode)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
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
                                {isBuff
                                  ? voyageMode
                                    ? 'Buff Kapal'
                                    : 'Buff'
                                  : voyageMode
                                    ? 'Debuff Bajak Laut'
                                    : 'Debuff'}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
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

            {completedClasses.length > 0 && (
              <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200/60 dark:border-white/[0.07]">
                <span className="text-slate-500 dark:text-slate-400">
                  {completedClasses.length} arsip kelas selesai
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
        </div>
      )}
    </motion.section>
  );
};
