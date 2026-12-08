import React from 'react';
import { motion } from 'motion/react';
import {
  Clock,
  Compass,
  DoorOpen,
  LogOut,
  Moon,
  Radio,
  Ship,
  Sun,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  getGameplayModeLabel,
  getWaitingReactions,
  isFreshWaitingReaction,
} from '../quiz/engine';
import { playPopClickFx } from '../quiz/soundFx';
import type { ThemeMode } from '../quiz/theme';
import type {
  GameplayMode,
  SessionMode,
  SessionState,
  WaitingPlayer,
} from '../quiz/types';
import { LiveRadarIcon, SpinningHourglassIcon } from './AnimatedIcons';
import { PlayerAvatarBadge } from './PlayerAvatarBadge';

interface WaitingRoomScreenProps {
  playerName: string;
  avatarId?: string;
  teamName?: string;
  roomCode?: string;
  sessionMode?: SessionMode;
  sessionState?: SessionState;
  quizDurationMinutes?: number;
  gameplayMode?: GameplayMode;
  deviceId: string;
  waitingPlayers: WaitingPlayer[];
  showLiveLeaderboardToPlayers?: boolean;
  onOpenLiveLeaderboard?: () => void;
  onSendReaction?: (reaction: string) => void;
  isMuted: boolean;
  onToggleMute: () => void;
  themeMode?: ThemeMode;
  onToggleTheme?: () => void;
  onLeave: () => void;
}

export const WaitingRoomScreen: React.FC<WaitingRoomScreenProps> = ({
  playerName,
  avatarId,
  teamName,
  roomCode,
  sessionMode = 'live_waiting',
  sessionState,
  quizDurationMinutes = 0,
  gameplayMode = 'classic',
  deviceId,
  waitingPlayers,
  showLiveLeaderboardToPlayers,
  onOpenLiveLeaderboard,
  onSendReaction,
  isMuted,
  onToggleMute,
  themeMode = 'light',
  onToggleTheme,
  onLeave,
}) => {
  const reactionChoices = getWaitingReactions(gameplayMode);
  const myWaitingEntry = waitingPlayers.find((p) => p.deviceId === deviceId);
  const myFreshReaction =
    myWaitingEntry && isFreshWaitingReaction(myWaitingEntry)
      ? myWaitingEntry.reaction
      : null;
  const isVoyage = gameplayMode === 'voyage';
  const isFreeWaiting = sessionMode === 'free_waiting' || sessionMode === 'free';
  const isUnconfigured = sessionMode === 'unconfigured';
  const isDark = themeMode === 'dark';
  const effectiveDuration =
    Number(
      sessionState?.durationMinutes !== undefined
        ? sessionState.durationMinutes
        : quizDurationMinutes
    ) || 0;

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      aria-label={isFreeWaiting ? 'Ruang Tunggu Mode Bebas' : 'Ruang Tunggu Live'}
      className="relative w-full py-2 sm:py-4 text-center"
    >
      {/* Top Open Context Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 dark:border-white/[0.08] pb-4 mb-8 text-left">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300 font-mono-num">
          <span
            className={`inline-flex items-center gap-1.5 font-bold ${
              isFreeWaiting
                ? 'text-emerald-700 dark:text-emerald-300'
                : 'text-amber-700 dark:text-amber-300'
            }`}
          >
            {isFreeWaiting ? (
              <>
                <Compass className="w-3.5 h-3.5" /> Ruang Tunggu · Mode Bebas
              </>
            ) : (
              <>
                <Radio className="w-3.5 h-3.5" /> Ruang Tunggu · Mode Live
              </>
            )}
          </span>
          <span className="text-slate-400 dark:text-slate-600" aria-hidden="true">
            ·
          </span>
          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-sky-300 font-bold">
            <DoorOpen className="w-3.5 h-3.5" />{' '}
            {roomCode ? `#${roomCode}` : 'Umum'}
          </span>
          <span
            className="text-slate-400 dark:text-slate-600 hidden sm:inline"
            aria-hidden="true"
          >
            ·
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
            {isVoyage ? (
              <>
                <Ship className="w-3.5 h-3.5 text-sky-600 dark:text-sky-300" />{' '}
                {getGameplayModeLabel(gameplayMode)}
              </>
            ) : (
              <>
                {getGameplayModeLabel(gameplayMode)} ·{' '}
                {isFreeWaiting ? 'Mandiri' : 'Serentak'}
              </>
            )}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {showLiveLeaderboardToPlayers && onOpenLiveLeaderboard && (
            <button
              type="button"
              onClick={() => {
                playPopClickFx();
                onOpenLiveLeaderboard();
              }}
              className="px-3.5 py-1.5 rounded-full hover:bg-amber-50 dark:hover:bg-white/[0.08] text-xs font-bold text-amber-700 dark:text-amber-300 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Trophy className="w-3.5 h-3.5" /> Klasemen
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
            className="p-2 rounded-full hover:bg-emerald-50 dark:hover:bg-white/[0.08] text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-rose-500 dark:text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            )}
          </button>
        </div>
      </div>

      {/* Organic Halo Radar & Editorial Title */}
      <div
        className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-5 ${
          isFreeWaiting
            ? 'bg-gradient-to-br from-lime-200 via-emerald-200 to-teal-200 dark:from-emerald-500/20 dark:to-teal-500/15 text-emerald-700 dark:text-emerald-300'
            : 'bg-gradient-to-br from-amber-100 via-orange-100 to-yellow-100 dark:from-amber-400/20 dark:to-orange-500/15 text-amber-600 dark:text-amber-300'
        }`}
      >
        {isFreeWaiting ? (
          <Compass className="w-8 h-8" />
        ) : (
          <LiveRadarIcon className="w-9 h-9" />
        )}
      </div>

      <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-2.5">
        {isUnconfigured
          ? 'Menunggu Admin Memilih Mode'
          : isFreeWaiting
            ? 'Mode Bebas Siap · Menunggu Start'
            : 'Menunggu Admin Memulai Sesi Live'}
      </h2>
      <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm max-w-lg mx-auto mb-8 leading-relaxed">
        {isUnconfigured ? (
          'Admin sedang meninjau ulang mode pelaksanaan. Tampilan ini akan otomatis menyesuaikan secara real-time.'
        ) : isFreeWaiting ? (
          <>
            Admin memilih{' '}
            <strong className="text-emerald-700 dark:text-emerald-300">
              Mode Bebas
            </strong>
            . Kuis akan langsung terbuka otomatis segera setelah Admin menekan
            tombol{' '}
            <strong className="text-emerald-700 dark:text-emerald-300">
              Mulai Mode Bebas
            </strong>
            .
          </>
        ) : (
          <>
            Tetap buka halaman ini. Layar pertanyaan akan terbuka secara serentak
            untuk seluruh peserta segera setelah Admin menekan tombol{' '}
            <strong className="text-amber-700 dark:text-amber-300">
              Mulai Live Sekarang
            </strong>
            .
          </>
        )}
      </p>

      {/* Open Stacked Sections (Zero Nested Boxes) */}
      <div className="max-w-xl mx-auto text-left divide-y divide-slate-200/70 dark:divide-white/[0.08] border-t border-b border-slate-200/70 dark:border-white/[0.08]">
        {/* Identitas Peserta Aktif */}
        <div className="py-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3 min-w-0">
            <PlayerAvatarBadge
              avatarId={avatarId}
              gameplayMode={gameplayMode}
              size="md"
            />
            <div className="min-w-0">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Identitas Kamu
              </div>
              <div className="font-bold text-sm text-slate-900 dark:text-white truncate">
                {playerName}
                {isVoyage && (
                  <span className="ml-2 text-sky-700 dark:text-sky-300 font-semibold text-xs">
                    {teamName ? `· Tim ${teamName}` : '· Solo'}
                  </span>
                )}
              </div>
            </div>
          </div>
          <span className="font-mono-num text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
            {isFreeWaiting ? 'Standby Mode Bebas' : 'Siap Mulai Serentak'}
          </span>
        </div>

        {/* Reaksi Cepat di Ruang Tunggu */}
        {onSendReaction && (
          <div className="py-4 flex flex-wrap items-center justify-between gap-2.5">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Sapa peserta lain:
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {reactionChoices.map((label) => {
                const active = myFreshReaction === label;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => {
                      playPopClickFx();
                      onSendReaction(label);
                    }}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950'
                        : 'bg-slate-900/[0.04] dark:bg-white/[0.06] text-slate-700 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-white/[0.12] hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {effectiveDuration > 0 && (
          <div
            data-testid="waiting-timer-banner"
            className="py-3.5 flex items-center justify-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-300 font-mono-num"
          >
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>
              Durasi Kuis: {effectiveDuration} Menit · Dihitung sejak Admin
              menekan Mulai
            </span>
          </div>
        )}

        {/* Daftar Peserta Standby */}
        <div className="py-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400 mb-3.5">
            <span className="inline-flex items-center gap-1.5">
              <SpinningHourglassIcon className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300" />
              <span>
                <Users className="w-3.5 h-3.5 inline mr-1 text-slate-500 dark:text-slate-400" />
                Peserta Standby di Ruang Tunggu
              </span>
            </span>
            <span className="font-mono-num text-emerald-700 dark:text-emerald-400 font-bold">
              {waitingPlayers.length} Bergabung
            </span>
          </div>

          {waitingPlayers.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-4">
              Menghubungkan ke daftar ruang tunggu...
            </p>
          ) : (
            <div className="flex flex-wrap gap-2 max-h-52 overflow-y-auto">
              {waitingPlayers.map((p) => {
                const isMe = p.deviceId === deviceId;
                const freshReaction = isFreshWaitingReaction(p) ? p.reaction : null;
                return (
                  <motion.span
                    key={p.deviceId}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.16 }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${
                      isMe
                        ? 'bg-gradient-to-r from-lime-400 via-emerald-400 to-teal-400 text-slate-950'
                        : 'bg-slate-900/[0.04] dark:bg-white/[0.06] text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <PlayerAvatarBadge
                      avatarId={p.avatarId}
                      gameplayMode={gameplayMode}
                      size="xs"
                    />
                    <span>
                      {p.name}
                      {isVoyage && p.teamName ? ` · ${p.teamName}` : ''}
                      {isMe ? ' (Kamu)' : ''}
                    </span>
                    {freshReaction && (
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                          isMe
                            ? 'bg-slate-950/15 text-slate-950'
                            : 'bg-sky-500/15 text-sky-800 dark:text-sky-200'
                        }`}
                      >
                        {freshReaction}
                      </span>
                    )}
                  </motion.span>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => {
          playPopClickFx();
          onLeave();
        }}
        className="mt-6 inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white py-2 px-4 cursor-pointer transition-colors"
      >
        <LogOut className="w-3.5 h-3.5" />
        <span>Ganti Nama / Keluar Ruang Tunggu</span>
      </button>
    </motion.section>
  );
};
