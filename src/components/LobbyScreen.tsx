import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Anchor,
  Brain,
  Clock,
  Compass,
  DoorOpen,
  Flame,
  Heart,
  Lock,
  PawPrint,
  Play,
  Radio,
  RotateCcw,
  Scissors,
  Shield,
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
  isGamificationActive,
  isSessionTimeExpired,
  isTeamParticipationAvailable,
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
  onPlayerNameChange: (val: string) => void;
  onAvatarChange: (avatarId: string) => void;
  onTeamModeChoiceChange: (mode: 'solo' | 'team') => void;
  onTeamNameChange: (val: string) => void;
  onStartClick: () => void;
  onResumeProgress: () => void;
  onDiscardProgress: () => void;
  onOpenLeaderboard: () => void;
  completedClasses: CompletedClassSummary[];
  onOpenGallery: () => void;
  onSelectCompletedClassRoom: (roomCode: string) => void;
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
  onPlayerNameChange,
  onAvatarChange,
  onTeamModeChoiceChange,
  onTeamNameChange,
  onStartClick,
  onResumeProgress,
  onDiscardProgress,
  onOpenLeaderboard,
  completedClasses,
  onOpenGallery,
  onSelectCompletedClassRoom,
}) => {
  const [lobbyTab, setLobbyTab] = useState<'categories' | 'powerups'>(
    'categories'
  );
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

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
    () => getEnabledPowerups(settings),
    [settings]
  );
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

  const sessionExpired = isSessionTimeExpired(sessionState, settings);
  const sessionEnded = sessionMode === 'ended' || sessionExpired;
  const currentModeInfo = sessionExpired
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
        accentBg: 'bg-sky-50 dark:bg-sky-500/10 border-sky-200 dark:border-sky-400/30',
      };
    }
    if (settings.gameplayMode === 'survival') {
      return {
        title: `${getGameplayModeLabel('survival')} (${settings.startingLives ?? 3} Hati)`,
        desc: 'Setiap jawaban salah mengurangi 1 nyawa hati. Pertahankan nyawamu sampai garis akhir!',
        icon: <Heart className="w-5 h-5 text-rose-600 dark:text-rose-400" />,
        accentBg: 'bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-400/30',
      };
    }
    if (settings.gameplayMode === 'boss_raid') {
      return {
        title: getGameplayModeLabel('boss_raid'),
        desc: 'Jawaban benar semua peserta mengurangi HP Bos Nusantara secara serentak (Co-op Raid).',
        icon: <Swords className="w-5 h-5 text-amber-600 dark:text-amber-300" />,
        accentBg: 'bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-400/30',
      };
    }
    return {
      title: getGameplayModeLabel('classic'),
      desc: classicSubtitleLabel + '. Jawab cepat & tepat untuk memuncaki papan peringkat.',
      icon: <Flame className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />,
      accentBg: 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-400/30',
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
      className={`bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-2xl shadow-lg dark:shadow-2xl transition-colors duration-200 ${
        settings.compactMode ? 'p-4 sm:p-6' : 'p-5 sm:p-8'
      }`}
    >
      {/* Header Utama */}
      <div
        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-[#253059] ${
          settings.compactMode ? 'pb-4 mb-5' : 'pb-5 mb-6'
        }`}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-emerald-600 dark:bg-amber-400 text-white dark:text-slate-950 flex items-center justify-center shrink-0 arcade-btn">
            <Zap className="w-5 h-5 stroke-[2.5]" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
              {roomGateUnlocked && activeRoomMeta?.title
                ? activeRoomMeta.title
                : 'Kuis Trivia Nusantara'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              {roomGateUnlocked ? (
                <>
                  {activeRoomMeta?.hostName ? (
                    <>
                      <span className="text-emerald-700 dark:text-sky-300 font-semibold">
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
                'Masukkan kode kelas untuk membuka ruang kuis dan memilih mode permainan'
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {roomGateUnlocked && (
            <div
              className={`inline-flex items-center gap-1.5 text-xs font-semibold ${currentModeInfo.colorClass}`}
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

          {roomGateUnlocked && (
            <button
              type="button"
              data-testid="lobby-room-switcher-btn"
              onClick={() => {
                playPopClickFx();
                onOpenRoomModal();
              }}
              title="Ganti Kode Ruangan / Kelas"
              className="arcade-btn px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-[#0E1430] dark:hover:bg-[#19234D] border border-slate-200 dark:border-[#253059] text-xs font-bold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <DoorOpen className="w-3.5 h-3.5 text-emerald-600 dark:text-sky-400" />
              <span className="font-mono-num">
                {roomCode ? `#${roomCode}` : 'Umum'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* GERBANG KODE KELAS */}
      {!roomGateUnlocked ? (
        <div
          className={`grid grid-cols-1 ${
            completedClasses.length > 0 ? 'lg:grid-cols-12 gap-6 items-start' : ''
          }`}
        >
          <div
            data-testid="room-code-gate"
            className={`${
              completedClasses.length > 0
                ? 'lg:col-span-6'
                : 'max-w-lg mx-auto w-full'
            } bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-2xl p-6 sm:p-7 text-center space-y-4`}
          >
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-sky-400/15 border border-emerald-200 dark:border-sky-400/30 text-emerald-700 dark:text-sky-300 flex items-center justify-center mx-auto">
              <DoorOpen className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                Masukkan Kode Kelas
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-md mx-auto">
                Masukkan kode kelas dari penyelenggara agar kamu dapat mengakses
                kuis dan ruang tunggu. Ketik{' '}
                <strong className="text-slate-900 dark:text-slate-200 font-mono-num">
                  UMUM
                </strong>{' '}
                jika menggunakan ruang default.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                playPopClickFx();
                onSubmitRoomGate();
              }}
              className="space-y-3 text-left"
            >
              <div>
                <label
                  htmlFor="lobby-room-gate-input"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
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
                  className="w-full px-4 py-3.5 rounded-xl bg-white dark:bg-[#131A3A] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white font-mono-num font-bold text-center text-base sm:text-lg tracking-wider uppercase placeholder-slate-400 dark:placeholder-slate-500 placeholder:text-sm sm:placeholder:text-base placeholder:tracking-normal focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:focus:ring-sky-400"
                />
                {roomGateError && (
                  <p
                    className="text-rose-600 dark:text-rose-400 text-xs mt-1.5 font-medium text-center"
                    role="alert"
                  >
                    {roomGateError}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="arcade-btn w-full bg-emerald-600 hover:bg-emerald-700 dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 font-extrabold text-sm sm:text-base py-3.5 px-6 rounded-xl cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <DoorOpen className="w-4 h-4" /> Masuk Kelas
              </button>
            </form>
          </div>

          {completedClasses.length > 0 && (
            <div
              className="lg:col-span-6 bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-2xl p-5 sm:p-6 space-y-3"
              data-testid="lobby-completed-classes-preview"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-200 inline-flex items-center gap-1.5">
                  <Trophy className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                  <span>Kelas yang Sebelumnya Selesai ({completedClasses.length})</span>
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    playPopClickFx();
                    onOpenGallery();
                  }}
                  className="text-xs font-bold text-emerald-700 hover:text-emerald-800 dark:text-amber-300 dark:hover:text-amber-200 underline cursor-pointer"
                >
                  Buka Galeri →
                </button>
              </div>
              <div className="space-y-2.5">
                {completedClasses.slice(0, 4).map((cls) => (
                  <div
                    key={cls.id}
                    className="bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-xl p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-mono-num font-extrabold text-xs text-emerald-700 dark:text-sky-300 truncate">
                        {cls.displayRoom}
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 truncate">
                        {cls.participantCount} peserta · Juara: {cls.topPlayerName} ({cls.topScore})
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        playPopClickFx();
                        onSelectCompletedClassRoom(cls.roomCode);
                      }}
                      className="bg-slate-100 hover:bg-slate-200 dark:bg-[#19234D] dark:hover:bg-[#222F63] border border-slate-200 dark:border-[#253059] text-slate-800 dark:text-slate-100 text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer shrink-0"
                    >
                      Masuk
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* 2-COLUMN LOBBY LAYOUT */
        <div
          data-testid="lobby-2col-grid"
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
        >
          {/* LEFT COLUMN (7 cols): Primary Entry Form + CTA */}
          <div className="lg:col-span-7 space-y-4">
            {effectiveLocked ? (
              <div className="bg-slate-50 dark:bg-[#0E1430] border border-amber-300 dark:border-amber-400/30 rounded-2xl p-6 text-center">
                <div className="w-11 h-11 rounded-full bg-amber-100 dark:bg-amber-400/15 text-amber-600 dark:text-amber-300 flex items-center justify-center mx-auto mb-2.5">
                  <Lock className="w-5 h-5" />
                </div>
                <h2 className="font-display font-bold text-base sm:text-lg text-amber-700 dark:text-amber-300">
                  Kuis Terkunci (Sudah Dikerjakan)
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-md mx-auto">
                  {savedPlayerRecord
                    ? `Kamu sudah menyelesaikan kuis sebagai ${savedPlayerRecord.name} dengan skor ${savedPlayerRecord.score} (${savedPlayerRecord.correct}/${savedPlayerRecord.totalQuestions || questions.length} benar).`
                    : 'Perangkat ini sudah menyelesaikan kuis 1 kali dan terekam di Leaderboard.'}
                </p>
              </div>
            ) : sessionEnded ? (
              <div
                data-testid="ended-session-banner"
                className="bg-slate-50 dark:bg-[#0E1430] border border-rose-300 dark:border-rose-400/35 rounded-2xl p-6 text-center"
              >
                <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/30 text-rose-600 dark:text-rose-300 flex items-center justify-center mx-auto mb-3">
                  <Lock className="w-6 h-6" />
                </div>
                <h2 className="font-display font-bold text-base sm:text-lg text-rose-700 dark:text-rose-300">
                  {sessionMode === 'ended'
                    ? 'Sesi Kuis Telah Diakhiri Admin'
                    : 'Waktu Sesi Kuis Habis'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-md mx-auto leading-relaxed">
                  {sessionMode === 'ended'
                    ? 'Penyelenggara telah mengakhiri sesi kuis di kelas ini. Kamu masih dapat melihat Papan Peringkat atau menunggu Admin membuka sesi baru.'
                    : 'Waktu pengerjaan yang ditetapkan Admin untuk sesi ini sudah habis. Kamu masih dapat melihat Papan Peringkat atau menunggu sesi berikutnya.'}
                </p>
              </div>
            ) : sessionMode === 'unconfigured' ? (
              <div className="bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-2xl p-6 text-center">
                <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-400/10 border border-amber-200 dark:border-amber-400/25 text-amber-600 dark:text-amber-300 flex items-center justify-center mx-auto mb-3">
                  <SpinningHourglassIcon className="w-6 h-6" />
                </div>
                <h2 className="font-display font-bold text-base sm:text-lg text-slate-900 dark:text-white">
                  Menunggu Penyelenggara (Admin)
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-md mx-auto leading-relaxed">
                  Kamu sudah terhubung ke kelas{' '}
                  <strong className="text-emerald-700 dark:text-sky-300 font-mono-num">
                    {roomCode ? `#${roomCode}` : 'Umum'}
                  </strong>
                  . Halaman ini otomatis aktif begitu Admin memilih{' '}
                  <strong className="text-emerald-700 dark:text-emerald-300">Mode Bebas</strong> atau{' '}
                  <strong className="text-amber-700 dark:text-amber-300">Mode Live</strong>.
                </p>
              </div>
            ) : (
              <div
                data-testid={
                  isLiveMode ? 'lobby-mode-live-panel' : 'lobby-mode-free-panel'
                }
                className={`rounded-2xl border overflow-hidden bg-slate-50/70 dark:bg-[#0E1430] ${
                  isLiveMode
                    ? 'border-amber-300 dark:border-amber-400/35'
                    : 'border-emerald-300 dark:border-emerald-500/35'
                }`}
              >
                {/* Header Pembeda Pengalaman Mode Bebas vs Mode Live */}
                <div
                  className={`px-5 py-4 border-b flex items-start gap-3 ${
                    isLiveMode
                      ? 'bg-amber-50 dark:bg-amber-400/[0.08] border-amber-200 dark:border-amber-400/20'
                      : 'bg-emerald-50 dark:bg-emerald-500/[0.08] border-emerald-200 dark:border-emerald-500/20'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                      isLiveMode
                        ? 'bg-amber-100 dark:bg-amber-400/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-400/30'
                        : 'bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-400/30'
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
                        className={`font-display text-sm sm:text-base font-extrabold ${
                          isLiveMode
                            ? 'text-amber-800 dark:text-amber-300'
                            : 'text-emerald-800 dark:text-emerald-300'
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
                      <span className="text-[11px] font-mono-num text-slate-600 dark:text-slate-300 font-semibold">
                        {isLiveMode
                          ? sessionMode === 'live_waiting'
                            ? `${waitingPlayers.length} di ruang tunggu`
                            : `${freshActiveCount} sedang bermain`
                          : sessionMode === 'free_waiting'
                            ? `${waitingPlayers.length} standby · Tunggu Start`
                            : `${freshActiveCount} sedang bermain`}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                      {sessionMode === 'free_waiting'
                        ? 'Admin sedang menyiapkan konfigurasi Mode Bebas. Masukkan namamu untuk masuk daftar standby—kuis baru bisa dimulai setelah Admin menekan tombol Start.'
                        : sessionMode === 'free'
                          ? 'Akses Mode Bebas sudah dibuka Admin! Kerjakan kapan saja sesuai kecepatanmu sendiri sambil memantau klasemen real-time.'
                          : sessionMode === 'live_waiting'
                            ? 'Masukkan namamu untuk masuk ke Ruang Tunggu Live. Kuis akan dimulai serentak ketika Admin menekan Mulai Live.'
                            : 'Sesi Live sudah dimulai! Masukkan namamu untuk langsung menyusul masuk bersama peserta lainnya.'}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 mt-2 font-mono-num">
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
                              ? sessionMode === 'free_waiting'
                                ? `Timer Global ${configuredDurationMins} Menit`
                                : `Timer ${configuredDurationMins} Menit`
                              : 'Timer per soal'}
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-200 font-semibold">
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
                          className="mt-2.5 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-100 dark:bg-amber-400/15 border border-amber-300 dark:border-amber-400/35 text-xs font-bold text-amber-800 dark:text-amber-200 font-mono-num"
                        >
                          <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300 shrink-0" />
                          <span>
                            Sisa Waktu Sesi:{' '}
                            {formatRemainingTimePhrase(sessionRemainingSeconds)}
                          </span>
                        </div>
                      )}
                  </div>
                </div>

                {/* Form Nama & Kepesertaan */}
                <div className="p-5 space-y-4">
                  {showParticipationChoice && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Bentuk Kepesertaan
                      </span>
                      <div className="inline-flex items-center gap-1 p-1 bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-xl">
                        <button
                          type="button"
                          onClick={() => {
                            playPopClickFx();
                            onTeamModeChoiceChange('solo');
                          }}
                          className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                            teamModeChoice === 'solo'
                              ? 'bg-amber-400 text-slate-950'
                              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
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
                          className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                            teamModeChoice === 'team'
                              ? 'bg-sky-500 text-white dark:bg-sky-400 dark:text-slate-950'
                              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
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
                        className="block text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300"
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
                      className={`w-full px-4 py-3 rounded-xl bg-white dark:bg-[#131A3A] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white font-bold text-base sm:text-lg placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 ${
                        isLiveMode
                          ? 'focus:ring-amber-500 dark:focus:ring-amber-400'
                          : 'focus:ring-emerald-500 dark:focus:ring-emerald-400'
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
                        className="w-full px-4 py-3 rounded-xl bg-white dark:bg-[#131A3A] border border-sky-300 dark:border-sky-400/50 text-slate-900 dark:text-white font-bold text-sm sm:text-base placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 dark:focus:ring-sky-400"
                      />
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {voyageMode ? 'Warna Layar Kapal' : 'Lencana Pemain'}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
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
                            className={`rounded-xl py-2 px-1 flex flex-col items-center justify-center gap-1 border transition cursor-pointer ${
                              active
                                ? `${preset.badgeBg} ${preset.badgeBorder} ring-2 ring-emerald-500/60 dark:ring-amber-400/60`
                                : 'bg-white dark:bg-[#131A3A] border-slate-200 dark:border-[#253059] hover:border-slate-400'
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
            <div className="flex flex-col sm:flex-row gap-3">
              {effectiveLocked ? (
                <button
                  type="button"
                  disabled
                  className="flex-1 bg-slate-100 dark:bg-slate-800/80 text-slate-400 dark:text-slate-500 font-bold text-sm sm:text-base py-3.5 px-6 rounded-xl border border-slate-200 dark:border-slate-700 cursor-not-allowed inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Lock className="w-4 h-4" /> Kuis Sudah Selesai
                </button>
              ) : sessionEnded ? (
                <button
                  type="button"
                  disabled
                  className="flex-1 bg-slate-100 dark:bg-slate-800/80 text-rose-500 dark:text-rose-300/70 font-bold text-sm sm:text-base py-3.5 px-6 rounded-xl border border-rose-200 dark:border-rose-500/30 cursor-not-allowed inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Lock className="w-4 h-4" /> Sesi Kuis Berakhir
                </button>
              ) : sessionMode === 'unconfigured' ? (
                <button
                  type="button"
                  disabled
                  className="flex-1 bg-slate-100 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 font-bold text-sm sm:text-base py-3.5 px-6 rounded-xl border border-slate-200 dark:border-slate-700 cursor-not-allowed inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <SpinningHourglassIcon className="w-4 h-4" /> Menunggu Admin...
                </button>
              ) : sessionMode === 'free_waiting' ? (
                <button
                  type="button"
                  onClick={() => {
                    playPopClickFx();
                    onStartClick();
                  }}
                  className="arcade-btn flex-1 bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-400/90 dark:hover:bg-emerald-300 text-white dark:text-slate-950 font-extrabold text-sm sm:text-base py-3.5 px-6 rounded-xl cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap"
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
                  className="arcade-btn flex-1 bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-400 dark:hover:bg-emerald-300 text-white dark:text-slate-950 font-extrabold text-sm sm:text-base py-3.5 px-6 rounded-xl cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap"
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
                  className="arcade-btn-amber flex-1 bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm sm:text-base py-3.5 px-6 rounded-xl cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap"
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
                  className="arcade-btn bg-slate-100 hover:bg-slate-200 dark:bg-[#0E1430] dark:hover:bg-[#19234D] text-slate-900 dark:text-slate-100 font-semibold text-sm sm:text-base py-3.5 px-5 rounded-xl border border-slate-200 dark:border-[#253059] cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Trophy className="w-4 h-4 text-amber-500 dark:text-amber-400" /> Lihat Leaderboard
                </button>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN (5 cols): Recovery Banner + Mode Spotlight + Categories/Powerups */}
          <div className="lg:col-span-5 space-y-4">
            {/* Banner Pemulihan Sesi */}
            {recoverableProgress && !effectiveLocked && !sessionEnded && (
              <div className="bg-sky-50 dark:bg-sky-500/10 border border-sky-200 dark:border-sky-400/30 rounded-2xl p-4 space-y-3">
                <div>
                  <h2 className="font-display text-sm font-bold text-sky-800 dark:text-sky-300">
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
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playPopClickFx();
                      onResumeProgress();
                    }}
                    className="arcade-btn bg-sky-600 hover:bg-sky-700 dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 font-bold text-xs px-4 py-2 rounded-lg cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Lanjutkan
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playPopClickFx();
                      onDiscardProgress();
                    }}
                    className="bg-white dark:bg-[#131A3A] hover:bg-slate-100 dark:hover:bg-[#19234D] border border-slate-200 dark:border-[#253059] text-slate-600 dark:text-slate-300 font-semibold text-xs px-3 py-2 rounded-lg transition cursor-pointer whitespace-nowrap"
                  >
                    Abaikan
                  </button>
                </div>
              </div>
            )}

            {/* Mode Gameplay Spotlight */}
            <div className="bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex items-start gap-3">
                <div
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${gameplaySpotlight.accentBg}`}
                >
                  {gameplaySpotlight.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Mode Permainan Aktif
                  </div>
                  <h3 className="font-display text-sm sm:text-base font-extrabold text-slate-900 dark:text-white mt-0.5">
                    {gameplaySpotlight.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                    {gameplaySpotlight.desc}
                  </p>
                </div>
              </div>

              {featureSummaryList.length > 0 && (
                <div className="pt-2.5 border-t border-slate-200 dark:border-[#253059] text-[11px] font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
                  Fitur Aktif:{' '}
                  <span className="text-slate-800 dark:text-slate-100">
                    {featureSummaryList.join(' · ')}
                  </span>
                </div>
              )}
            </div>

            {/* Tab Informasi: Kategori Soal vs Panduan Buff & Debuff */}
            <div className="bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-2xl p-4 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div
                  role="tablist"
                  aria-label="Informasi Kuis"
                  className="inline-flex items-center gap-1 p-1 bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-xl"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeLobbyTab === 'categories'}
                    onClick={() => {
                      playPopClickFx();
                      setLobbyTab('categories');
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
                      activeLobbyTab === 'categories'
                        ? 'bg-emerald-600 dark:bg-amber-400 text-white dark:text-slate-950'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Kategori Soal ({dynamicCategories.length})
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
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
                        activeLobbyTab === 'powerups'
                          ? 'bg-emerald-600 dark:bg-amber-400 text-white dark:text-slate-950'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      Buff &amp; Debuff ({enabledPowerups.length})
                    </button>
                  )}
                </div>
              </div>

              <AnimatePresence mode="wait">
                {activeLobbyTab === 'categories' ? (
                  <motion.div
                    key="tab-categories"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.16 }}
                    className="space-y-2.5"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2">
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
                            className={`arcade-btn text-left rounded-xl p-3 border flex items-center justify-between gap-2 cursor-pointer ${
                              isSelected
                                ? 'bg-emerald-50 dark:bg-[#19234D] border-emerald-500/60 dark:border-amber-400/70'
                                : 'bg-white dark:bg-[#131A3A] border-slate-200 dark:border-[#253059] hover:border-slate-300 dark:hover:border-slate-500'
                            }`}
                          >
                            <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold min-w-0">
                              {cat.kind === 'animals' && (
                                <PawPrint className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                              )}
                              {cat.kind === 'logic' && (
                                <Brain className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                              )}
                              {cat.kind === 'nusantara' && (
                                <NusantaraCompassIcon className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                              )}
                              {cat.kind === 'custom' && (
                                <Tag className={`w-4 h-4 shrink-0 ${cat.accent}`} />
                              )}
                              <span className="truncate">{cat.label}</span>
                            </div>
                            <div className="font-mono-num font-bold text-sm text-slate-900 dark:text-white shrink-0">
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
                        className="bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-xl px-3.5 py-2.5 text-xs text-slate-600 dark:text-slate-300 space-y-1"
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
                    className="space-y-2"
                  >
                    {enabledPowerups.map((id) => {
                      const item = getPowerupDisplaySpec(id, settings.gameplayMode);
                      const isBuff = item.kind === 'buff';
                      return (
                        <div
                          key={item.id}
                          className={`rounded-xl p-3 flex items-start gap-2.5 border bg-white dark:bg-[#131A3A] ${
                            isBuff
                              ? 'border-emerald-200 dark:border-emerald-400/35'
                              : 'border-rose-200 dark:border-rose-400/35'
                          }`}
                        >
                          <div
                            className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${
                              isBuff
                                ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-400/35'
                                : 'bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-400/35'
                            }`}
                          >
                            {renderPowerupGlyph(item.id, voyageMode)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs font-extrabold text-slate-900 dark:text-white">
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
                            <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 leading-snug">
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
              <div className="flex items-center justify-between text-xs px-1">
                <span className="text-slate-500 dark:text-slate-400">
                  {completedClasses.length} arsip kelas selesai tersedia
                </span>
                <button
                  type="button"
                  onClick={() => {
                    playPopClickFx();
                    onOpenGallery();
                  }}
                  className="font-bold text-emerald-700 hover:text-emerald-800 dark:text-amber-300 dark:hover:text-amber-200 underline cursor-pointer"
                >
                  Lihat Galeri →
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </motion.section>
  );
};
