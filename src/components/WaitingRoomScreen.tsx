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
      className="relative w-full py-1 sm:py-2"
    >
      {/* Top Open Context Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200/70 dark:border-white/[0.08] pb-3 mb-5">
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
            {roomCode ? `#${roomCode}` : '#UMUM'}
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
              className="px-3 py-1 rounded-full hover:bg-amber-50 dark:hover:bg-white/[0.08] text-xs font-bold text-amber-700 dark:text-amber-300 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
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
              className="p-1.5 rounded-full hover:bg-emerald-50 dark:hover:bg-white/[0.08] text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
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
            className="p-1.5 rounded-full hover:bg-emerald-50 dark:hover:bg-white/[0.08] text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-rose-500 dark:text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            )}
          </button>
        </div>
      </div>

      {/* SPOTLIGHT #1 (Largest — Top Center Hero Status & Counter) */}
      <div className="glass-tile rounded-3xl p-5 sm:p-6 mb-5 border-emerald-500/20 dark:border-white/[0.12] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div
            className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center shrink-0 ${
              isFreeWaiting
                ? 'bg-gradient-to-br from-lime-200 via-emerald-200 to-teal-200 dark:from-emerald-500/20 dark:to-teal-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-gradient-to-br from-amber-100 via-orange-100 to-yellow-100 dark:from-amber-400/20 dark:to-orange-500/15 text-amber-600 dark:text-amber-300'
            }`}
          >
            {isFreeWaiting ? (
              <Compass className="w-7 h-7" />
            ) : (
              <LiveRadarIcon className="w-7 h-7" />
            )}
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {isUnconfigured
                ? 'Menunggu Admin'
                : isFreeWaiting
                  ? 'Mode Bebas Siap'
                  : 'Menunggu Sesi Live'}
            </h2>
            <p className="text-slate-600 dark:text-slate-300 text-xs sm:text-sm mt-1 leading-snug">
              {isUnconfigured
                ? 'Admin sedang menyiapkan mode kuis.'
                : isFreeWaiting
                  ? 'Kuis terbuka otomatis saat Admin menekan Mulai.'
                  : 'Layar soal akan dimulai serentak untuk semua peserta.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 shrink-0 border-t md:border-t-0 md:border-l border-slate-200/70 dark:border-white/[0.08] pt-3 md:pt-0 md:pl-5">
          <div className="text-left md:text-right">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Peserta Bergabung
            </div>
            <div className="font-mono-num text-2xl sm:text-3xl font-extrabold text-emerald-700 dark:text-emerald-300 leading-tight">
              {waitingPlayers.length}
            </div>
          </div>
          {effectiveDuration > 0 && (
            <div
              data-testid="waiting-timer-banner"
              className="pl-4 border-l border-slate-200/70 dark:border-white/[0.08] text-left md:text-right"
            >
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Durasi
              </div>
              <div className="font-mono-num text-lg sm:text-xl font-extrabold text-amber-600 dark:text-amber-300 inline-flex items-center gap-1">
                <Clock className="w-4 h-4 shrink-0" />
                <span>{effectiveDuration}m</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* SPOTLIGHT #2 (Medium) & #3 (Smallest): Roster Utama vs Identitas & Reaksi */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* SPOTLIGHT #2 (Medium — Live Standby Roster) */}
        <div className="lg:col-span-8 glass-tile rounded-2xl p-4 sm:p-5 space-y-3 order-1">
          <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200 pb-2 border-b border-slate-200/70 dark:border-white/[0.08]">
            <span className="inline-flex items-center gap-1.5">
              <SpinningHourglassIcon className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300" />
              <Users className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span>Peserta di Ruang Tunggu</span>
            </span>
            <span className="font-mono-num text-emerald-700 dark:text-emerald-400">
              {waitingPlayers.length} Online
            </span>
          </div>

          {waitingPlayers.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-8">
              Menunggu peserta bergabung ke ruang tunggu...
            </p>
          ) : (
            <div className="flex flex-wrap gap-2 max-h-60 overflow-y-auto pr-1">
              {waitingPlayers.map((p) => {
                const isMe = p.deviceId === deviceId;
                const freshReaction = isFreshWaitingReaction(p) ? p.reaction : null;
                return (
                  <motion.span
                    key={p.deviceId}
                    initial={{ opacity: 0, scale: 0.92 }}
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

        {/* SPOTLIGHT #3 (Smallest — Compact Identity, Reactions & Leave) */}
        <div className="lg:col-span-4 space-y-3 order-2">
          <div className="divide-y divide-slate-200/70 dark:divide-white/[0.08] border-y border-slate-200/70 dark:border-white/[0.08]">
            <div className="py-2.5 flex items-center justify-between gap-2.5 text-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <PlayerAvatarBadge
                  avatarId={avatarId}
                  gameplayMode={gameplayMode}
                  size="sm"
                />
                <div className="min-w-0">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Identitasmu
                  </div>
                  <div className="font-bold text-sm text-slate-900 dark:text-white truncate">
                    {playerName}
                    {isVoyage && (
                      <span className="ml-1.5 text-sky-700 dark:text-sky-300 font-semibold text-xs">
                        {teamName ? `· ${teamName}` : '· Solo'}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <span className="font-mono-num text-[11px] font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                {isFreeWaiting ? 'Standby' : 'Siap'}
              </span>
            </div>

            {onSendReaction && (
              <div className="py-2.5 space-y-2">
                <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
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
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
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
          </div>

          <button
            type="button"
            onClick={() => {
              playPopClickFx();
              onLeave();
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white py-1 cursor-pointer transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Ganti Nama / Keluar Ruang Tunggu</span>
          </button>
        </div>
      </div>
    </motion.section>
  );
};
