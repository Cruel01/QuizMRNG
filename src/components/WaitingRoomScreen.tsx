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
      className={`relative bg-white dark:bg-[#131A3A] rounded-2xl p-6 sm:p-9 shadow-sm dark:shadow-xl text-center border transition-colors ${
        isFreeWaiting
          ? 'border-emerald-300 dark:border-emerald-400/35'
          : 'border-amber-300 dark:border-amber-400/35'
      }`}
    >
      {/* Top Context Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-[#253059] pb-4 mb-6 text-left">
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
          <span className="inline-flex items-center gap-1 text-sky-700 dark:text-sky-300 font-bold">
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

        <div className="flex items-center gap-2">
          {showLiveLeaderboardToPlayers && onOpenLiveLeaderboard && (
            <button
              type="button"
              onClick={() => {
                playPopClickFx();
                onOpenLiveLeaderboard();
              }}
              className="arcade-btn px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-[#0E1430] dark:hover:bg-[#19234D] border border-slate-200 dark:border-[#253059] text-xs font-bold text-amber-700 dark:text-amber-300 inline-flex items-center gap-1.5 cursor-pointer"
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
              className="arcade-btn p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-[#0E1430] dark:hover:bg-[#19234D] border border-slate-200 dark:border-[#253059] text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-300" />
              ) : (
                <Moon className="w-4 h-4 text-indigo-600" />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Aktifkan suara efek' : 'Bisukan suara efek'}
            title={isMuted ? 'Aktifkan suara efek' : 'Bisukan suara efek'}
            className="arcade-btn p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-[#0E1430] dark:hover:bg-[#19234D] border border-slate-200 dark:border-[#253059] text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-rose-500 dark:text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            )}
          </button>
        </div>
      </div>

      {/* Radar & Heading */}
      <div
        className={`w-14 h-14 rounded-2xl border flex items-center justify-center mx-auto mb-4 ${
          isFreeWaiting
            ? 'bg-emerald-50 dark:bg-emerald-400/15 border-emerald-200 dark:border-emerald-400/30 text-emerald-600 dark:text-emerald-300'
            : 'bg-amber-50 dark:bg-amber-400/15 border-amber-200 dark:border-amber-400/30 text-amber-600 dark:text-amber-300'
        }`}
      >
        {isFreeWaiting ? (
          <Compass className="w-8 h-8" />
        ) : (
          <LiveRadarIcon className="w-9 h-9" />
        )}
      </div>

      <h2 className="text-xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mb-2">
        {isUnconfigured
          ? 'Menunggu Admin Memilih Mode'
          : isFreeWaiting
            ? 'Mode Bebas Siap · Menunggu Start Admin'
            : 'Menunggu Admin Memulai Sesi Live'}
      </h2>
      <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm max-w-lg mx-auto mb-6 leading-relaxed">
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

      {/* Identitas Peserta Aktif */}
      <div className="max-w-lg mx-auto mb-4 bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-left text-xs">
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
            <div className="font-bold text-slate-900 dark:text-white truncate">
              {playerName}
              {isVoyage && (
                <span className="ml-2 text-sky-700 dark:text-sky-300 font-semibold">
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
        <div className="max-w-lg mx-auto mb-4 bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-left">
          <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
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
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-sky-50 dark:bg-sky-400/20 border-sky-400 text-sky-800 dark:text-sky-200'
                      : 'bg-white dark:bg-[#131A3A] border-slate-200 dark:border-[#253059] text-slate-700 dark:text-slate-300 hover:border-slate-400 dark:hover:border-slate-500 hover:text-slate-900 dark:hover:text-white'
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
          className="max-w-lg mx-auto mb-4 bg-amber-50 dark:bg-amber-400/10 border border-amber-200 dark:border-amber-400/30 rounded-xl px-4 py-2.5 flex items-center justify-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-200 font-mono-num"
        >
          <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300 shrink-0" />
          <span>
            Durasi Kuis: {effectiveDuration} Menit · Dihitung sejak Admin
            menekan Mulai
          </span>
        </div>
      )}

      {/* Daftar Peserta Standby */}
      <div className="bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-xl p-4 sm:p-5 max-w-lg mx-auto mb-6 text-left">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400 mb-3">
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
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                    isMe
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-white dark:bg-[#131A3A] text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-[#253059]'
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
                      className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                        isMe
                          ? 'bg-slate-950/15 text-slate-950'
                          : 'bg-sky-50 dark:bg-sky-400/20 text-sky-800 dark:text-sky-200 border border-sky-200 dark:border-sky-400/35'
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

      <button
        type="button"
        onClick={() => {
          playPopClickFx();
          onLeave();
        }}
        className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white underline py-2 px-4 cursor-pointer"
      >
        <LogOut className="w-3.5 h-3.5" /> Ganti Nama / Keluar Ruang Tunggu
      </button>
    </motion.section>
  );
};
