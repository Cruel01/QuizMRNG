import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Crown,
  Download,
  FileText,
  Home,
  ListChecks,
  Loader2,
  Medal,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { downloadResultCertificatePng } from '../quiz/certificateCanvas';
import {
  aggregateTeamLeaderboard,
  computePlayerPerformanceStats,
  getGameplayModeLabel,
  mergeLiveAndFinishedLeaderboard,
} from '../quiz/engine';
import { downloadLeaderboardSummaryPdf } from '../quiz/pdfExport';
import { BADGE_CATALOG } from '../quiz/questions';
import { playPopClickFx } from '../quiz/soundFx';
import type {
  ActivePlayer,
  BadgeId,
  BossRaidState,
  GameplayMode,
  PlayerRecord,
} from '../quiz/types';
import { GleamingTrophyIcon } from './AnimatedIcons';
import { ConfettiBurst } from './ConfettiBurst';
import { PlayerAvatarBadge } from './PlayerAvatarBadge';

interface LeaderboardScreenProps {
  deviceId: string;
  totalQuestions: number;
  leaderboard: PlayerRecord[];
  activePlayers?: ActivePlayer[];
  playerResult: PlayerRecord | null;
  roomCode?: string;
  gameplayMode?: GameplayMode;
  bossState?: BossRaidState | null;
  allowReplay: boolean;
  showConfetti: boolean;
  isMuted: boolean;
  onToggleMute: () => void;
  onRefresh: () => Promise<void>;
  onReplay: () => void;
  onBackToLobby: () => void;
  isLocalPractice?: boolean;
  localPracticeRoomLabel?: string;
  onChooseMorePractice?: () => void;
  onNotify?: (msg: string, tone?: 'default' | 'success') => void;
}

const SMOOTH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const LeaderboardScreen: React.FC<LeaderboardScreenProps> = ({
  deviceId,
  totalQuestions,
  leaderboard,
  activePlayers = [],
  playerResult,
  roomCode,
  gameplayMode = 'classic',
  bossState = null,
  allowReplay,
  showConfetti,
  isMuted,
  onToggleMute,
  onRefresh,
  onReplay,
  onBackToLobby,
  isLocalPractice = false,
  localPracticeRoomLabel = '#UMUM',
  onChooseMorePractice,
  onNotify,
}) => {
  const reduceMotion = useReducedMotion();
  const [refreshing, setRefreshing] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong'>('all');
  const [standingsTab, setStandingsTab] = useState<'individual' | 'team'>(
    'individual'
  );

  const mergedRows = useMemo(
    () =>
      mergeLiveAndFinishedLeaderboard(
        leaderboard,
        activePlayers,
        totalQuestions
      ),
    [leaderboard, activePlayers, totalQuestions]
  );

  const teamStandings = useMemo(
    () => aggregateTeamLeaderboard(mergedRows),
    [mergedRows]
  );

  const hasAnyTeams = useMemo(
    () => mergedRows.some((p) => Boolean(p.teamName && p.teamName.trim())),
    [mergedRows]
  );

  const rankInfo = useMemo(() => {
    const idx = mergedRows.findIndex((p) => p.deviceId === deviceId);
    return {
      rank: idx >= 0 ? idx + 1 : null,
      total: mergedRows.length,
    };
  }, [mergedRows, deviceId]);

  const wrongCount = useMemo(() => {
    if (!playerResult || !Array.isArray(playerResult.history)) return 0;
    return playerResult.history.filter((h) => !h.isCorrect).length;
  }, [playerResult]);

  const perfStats = useMemo(() => {
    if (!playerResult) return null;
    return computePlayerPerformanceStats(
      playerResult.history,
      playerResult.totalQuestions || totalQuestions
    );
  }, [playerResult, totalQuestions]);

  const topThreePodium = useMemo(() => mergedRows.slice(0, 3), [mergedRows]);

  const filteredHistory = useMemo(() => {
    if (!playerResult || !Array.isArray(playerResult.history)) return [];
    if (reviewFilter === 'wrong') {
      return playerResult.history
        .map((item, idx) => ({ item, idx }))
        .filter(({ item }) => !item.isCorrect);
    }
    return playerResult.history.map((item, idx) => ({ item, idx }));
  }, [playerResult, reviewFilter]);

  const unlockedNewBadges = useMemo(() => {
    if (!playerResult || !Array.isArray(playerResult.badgesUnlocked)) return [];
    return playerResult.badgesUnlocked
      .map((id) => BADGE_CATALOG[id as BadgeId])
      .filter(Boolean);
  }, [playerResult]);

  const handleRefresh = async () => {
    playPopClickFx();
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setTimeout(() => setRefreshing(false), 350);
    }
  };

  const handleExportPdf = async () => {
    playPopClickFx();
    setExportingPdf(true);
    try {
      const result = await downloadLeaderboardSummaryPdf({
        deviceId,
        totalQuestions,
        leaderboard,
        activePlayers,
        playerResult,
        roomCode,
        gameplayMode,
        bossState,
        isLocalPractice,
        localPracticeRoomLabel,
      });
      if (result.success) {
        onNotify?.(`Laporan PDF (${result.filename}) berhasil diunduh!`, 'success');
      } else {
        onNotify?.('Ekspor PDF hanya tersedia pada peramban aktif.');
      }
    } catch {
      onNotify?.('Gagal mengekspor PDF. Silakan coba lagi.');
    } finally {
      window.setTimeout(() => setExportingPdf(false), 320);
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      aria-label="Papan Peringkat"
      className="relative w-full py-1 overflow-hidden"
    >
      <ConfettiBurst active={showConfetti} />

      {/* Quiet Header Bar (Tier 3 utilities + compact replay action) */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 border-b border-slate-200/70 dark:border-white/[0.08] pb-2.5 mb-4">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-amber-300 to-orange-400 text-slate-950 flex items-center justify-center shrink-0">
            <GleamingTrophyIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2.5">
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight sm:whitespace-nowrap">
                {isLocalPractice ? 'Hasil Latihan Mandiri' : 'Papan Peringkat'}
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              {isLocalPractice
                ? `Mode Lokal (${localPracticeRoomLabel}) · Skor lokal (tidak ke kelas)`
                : `${getGameplayModeLabel(gameplayMode)} · Klasemen skor tertinggi peserta real-time`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 shrink-0">
          {isLocalPractice && onChooseMorePractice && (
            <button
              type="button"
              data-testid="local-practice-choose-again-btn"
              onClick={() => {
                playPopClickFx();
                onChooseMorePractice();
              }}
              className="bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 font-bold text-xs px-3 py-1.5 rounded-full inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <ListChecks className="w-3.5 h-3.5" /> Pilih Soal Lain
            </button>
          )}
          {(allowReplay || isLocalPractice) && (
            <button
              type="button"
              onClick={() => {
                playPopClickFx();
                onReplay();
              }}
              className="bg-amber-400/90 hover:bg-amber-300 text-slate-950 font-bold text-xs px-3 py-1.5 rounded-full inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />{' '}
              {isLocalPractice ? 'Ulangi Latihan' : 'Main Lagi'}
            </button>
          )}
          {!isLocalPractice && (
            <button
              type="button"
              onClick={handleRefresh}
              className="border border-slate-200/80 dark:border-white/[0.1] hover:border-amber-400/60 text-slate-700 dark:text-slate-200 font-semibold text-xs px-2.5 py-1.5 rounded-full inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          )}
          <button
            type="button"
            data-testid="export-leaderboard-pdf-btn"
            disabled={exportingPdf}
            onClick={handleExportPdf}
            className="border border-sky-300/80 dark:border-sky-400/30 bg-sky-500/[0.08] hover:bg-sky-500/15 disabled:opacity-70 text-sky-700 dark:text-sky-300 font-bold text-xs px-3 py-1.5 rounded-full inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            {exportingPdf ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            ) : (
              <FileText className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{exportingPdf ? 'Membuat PDF...' : 'Ekspor PDF'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playPopClickFx();
              onBackToLobby();
            }}
            className="border border-slate-200/80 dark:border-white/[0.1] hover:bg-slate-100 dark:hover:bg-white/[0.08] text-slate-700 dark:text-slate-200 font-semibold text-xs px-2.5 py-1.5 rounded-full inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            <Home className="w-3.5 h-3.5" /> <span>Beranda</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Aktifkan suara efek' : 'Bisukan suara efek'}
            title={isMuted ? 'Aktifkan suara efek' : 'Bisukan suara efek'}
            className="p-1.5 rounded-full hover:bg-emerald-50 dark:hover:bg-white/[0.08] text-slate-700 dark:text-slate-200 cursor-pointer transition-colors shrink-0"
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-rose-500 dark:text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            )}
          </button>
        </div>
      </div>

      {/* SPOTLIGHT #1: Ringkasan Skor Pemain Hero Card + Strip KPI + Lencana Baru */}
      {playerResult && perfStats && (
        <motion.div
          data-testid="player-result-summary"
          initial={reduceMotion ? false : { opacity: 0, y: 14, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.36, ease: SMOOTH_EASE }}
          className="relative z-10 glass-tile rounded-3xl p-5 sm:p-6 mb-5 border border-emerald-400/30 dark:border-emerald-400/20 shadow-xl space-y-4"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 text-center md:text-left">
            <div className="flex flex-col sm:flex-row items-center gap-3.5 min-w-0">
              <motion.div
                initial={reduceMotion ? false : { opacity: 0, scale: 0.88 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.32, delay: 0.04, ease: SMOOTH_EASE }}
              >
                <PlayerAvatarBadge
                  avatarId={playerResult.avatarId}
                  gameplayMode={gameplayMode}
                  size="lg"
                />
              </motion.div>
              <div className="min-w-0">
                <div className="text-[11px] uppercase tracking-wider font-extrabold text-emerald-700 dark:text-emerald-300">
                  {isLocalPractice ? 'Ringkasan Latihan Lokalmu' : 'Hasil Permainanmu'}
                </div>
                <div className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-0.5 truncate">
                  {playerResult.name}
                  {playerResult.teamName && !isLocalPractice && (
                    <span className="ml-2 text-xs font-bold text-sky-700 dark:text-sky-300">
                      · Tim {playerResult.teamName}
                    </span>
                  )}
                </div>
                {!isLocalPractice && rankInfo.rank !== null && (
                  <div className="text-xs sm:text-sm font-bold text-amber-700 dark:text-amber-300 mt-0.5 font-mono-num">
                    Peringkat #{rankInfo.rank} dari {rankInfo.total} peserta
                  </div>
                )}
                {isLocalPractice && (
                  <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300 mt-0.5 inline-flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Sesi Latihan Mandiri Lokal · {localPracticeRoomLabel}</span>
                  </div>
                )}
                {gameplayMode === 'survival' && typeof playerResult.livesLeft === 'number' && (
                  <div className="text-xs font-bold mt-1 text-rose-600 dark:text-rose-300 font-mono-num">
                    {playerResult.eliminated
                      ? 'Status Survival: Tereliminasi (Masuk Mode Penonton)'
                      : `Penyintas Survival · Sisa ${playerResult.livesLeft}/${playerResult.maxLives || 3} Nyawa`}
                  </div>
                )}
                {gameplayMode === 'boss_raid' && typeof playerResult.damageDealt === 'number' && (
                  <div className="text-xs font-bold mt-1 text-rose-600 dark:text-rose-300 font-mono-num">
                    Total Damage ke Bos: -{playerResult.damageDealt} HP
                  </div>
                )}
              </div>
            </div>

            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.34, delay: 0.08, ease: SMOOTH_EASE }}
              className="flex flex-wrap items-center justify-center md:justify-end gap-5"
            >
              <motion.div
                whileHover={reduceMotion ? undefined : { y: -2 }}
                transition={{ duration: 0.16, ease: SMOOTH_EASE }}
                className="text-center md:text-right"
              >
                <div className="text-[11px] uppercase tracking-wider font-bold text-slate-500 dark:text-slate-400">
                  Jawaban Benar
                </div>
                <div className="font-mono-num text-2xl sm:text-3xl font-extrabold text-emerald-700 dark:text-emerald-400">
                  {playerResult.correct}/
                  {playerResult.totalQuestions || totalQuestions}
                </div>
              </motion.div>
              <div className="h-11 w-px bg-slate-200 dark:bg-white/[0.1]" />
              <motion.div
                whileHover={reduceMotion ? undefined : { y: -2 }}
                transition={{ duration: 0.16, ease: SMOOTH_EASE }}
                className="text-center md:text-right"
              >
                <div className="text-[11px] uppercase tracking-wider font-bold text-slate-500 dark:text-slate-400">
                  Total Skor
                </div>
                <div className="font-mono-num text-4xl sm:text-5xl font-extrabold text-amber-600 dark:text-amber-400 leading-none mt-0.5">
                  {playerResult.score}
                </div>
              </motion.div>
              <button
                type="button"
                data-testid="download-certificate-btn"
                onClick={() => {
                  playPopClickFx();
                  downloadResultCertificatePng({
                    playerName: playerResult.name,
                    teamName: playerResult.teamName,
                    avatarId: playerResult.avatarId,
                    rank: rankInfo.rank,
                    totalParticipants: rankInfo.total,
                    score: playerResult.score,
                    correct: playerResult.correct,
                    totalQuestions:
                      playerResult.totalQuestions || totalQuestions,
                    accuracyPct: perfStats.accuracyPct,
                    bestStreak: perfStats.bestStreak,
                    avgTimeSec: perfStats.avgTimeSec,
                    roomCode,
                    gameplayMode,
                  });
                }}
                className="arcade-btn bg-gradient-to-r from-lime-400 via-emerald-400 to-teal-400 hover:from-lime-300 hover:via-emerald-300 hover:to-teal-300 text-slate-950 font-extrabold text-xs sm:text-sm px-5 min-h-[46px] rounded-full inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shadow-md shadow-emerald-500/15"
              >
                <Download className="w-4 h-4 shrink-0" /> Unduh Kartu Hasil (PNG)
              </button>
            </motion.div>
          </div>

          <div
            data-testid="player-performance-stats"
            className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/70 dark:divide-white/[0.08] rounded-2xl bg-slate-900/[0.03] dark:bg-white/[0.035] border border-slate-200/70 dark:border-white/[0.07] px-3 py-2.5 text-left"
          >
            {[
              {
                label: 'Akurasi',
                value: `${perfStats.accuracyPct}%`,
                tone: 'text-emerald-700 dark:text-emerald-300',
                pad: 'py-1.5 sm:py-0 sm:pr-4',
              },
              {
                label: 'Rata-rata Waktu',
                value: `${perfStats.avgTimeSec} dtk`,
                tone: 'text-sky-700 dark:text-sky-300',
                pad: 'py-1.5 sm:py-0 sm:px-4',
              },
              {
                label: 'Tercepat',
                value:
                  perfStats.fastestTimeSec !== null
                    ? `${perfStats.fastestTimeSec} dtk`
                    : '—',
                tone: 'text-amber-700 dark:text-amber-300',
                pad: 'py-1.5 sm:py-0 sm:px-4',
              },
              {
                label: 'Streak Terbaik',
                value: `${perfStats.bestStreak}x`,
                tone: 'text-fuchsia-700 dark:text-fuchsia-300',
                pad: 'py-1.5 sm:py-0 sm:pl-4',
              },
            ].map((kpi, idx) => (
              <motion.div
                key={kpi.label}
                initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.28,
                  delay: 0.12 + idx * 0.045,
                  ease: SMOOTH_EASE,
                }}
                whileHover={reduceMotion ? undefined : { y: -2 }}
                className={kpi.pad}
              >
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {kpi.label}
                </div>
                <div className={`font-mono-num text-lg sm:text-xl font-extrabold mt-0.5 ${kpi.tone}`}>
                  {kpi.value}
                </div>
              </motion.div>
            ))}
          </div>

          {unlockedNewBadges.length > 0 && (
            <motion.div
              data-testid="leaderboard-new-badges"
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, delay: 0.18, ease: SMOOTH_EASE }}
              className="pt-2.5 border-t border-slate-200/60 dark:border-white/[0.07] space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>Lencana Baru Terbuka</span>
                </div>
                <span className="text-[11px] font-mono-num font-semibold text-slate-500 dark:text-slate-400">
                  +{unlockedNewBadges.length} pencapaian baru sesi ini
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[7.5rem] overflow-y-auto pr-1">
                {unlockedNewBadges.map((badge, idx) => {
                  const tierCardStyle =
                    badge.tier === 'mythic'
                      ? '!border-fuchsia-400/60 !bg-fuchsia-500/[0.09]'
                      : badge.tier === 'gold'
                        ? '!border-amber-400/60 !bg-amber-500/[0.09]'
                        : badge.tier === 'silver'
                          ? '!border-sky-400/55 !bg-sky-500/[0.09]'
                          : '!border-emerald-400/55 !bg-emerald-500/[0.09]';

                  return (
                    <motion.div
                      key={badge.id}
                      data-testid={`leaderboard-new-badge-${badge.id}`}
                      initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.94 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={
                        reduceMotion
                          ? { duration: 0.01 }
                          : {
                              type: 'spring',
                              stiffness: 260,
                              damping: 22,
                              delay: 0.2 + idx * 0.07,
                            }
                      }
                      whileHover={reduceMotion ? undefined : { y: -2, scale: 1.01 }}
                      className={`rounded-2xl border border-slate-200/80 dark:border-white/[0.1] p-2.5 flex items-start gap-2.5 ${tierCardStyle}`}
                    >
                      <div className="w-8 h-8 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
                        <Award className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-white leading-tight">
                          <span className="truncate">{badge.name}</span>
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 leading-snug line-clamp-1">
                          {badge.desc}
                        </p>
                        <div className="text-[10px] font-mono-num font-bold text-emerald-700 dark:text-emerald-300 mt-0.5">
                          Baru Terbuka · {badge.criteriaLabel}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </motion.div>
      )}

      {/* Main Content: 2-column split on desktop when both Cloud Standings and Answer Key exist */}
      <div
        className={
          !isLocalPractice &&
          playerResult &&
          Array.isArray(playerResult.history) &&
          playerResult.history.length > 0
            ? 'relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start'
            : 'relative z-10'
        }
      >
        {/* Podium & Klasemen Cloud hanya tampil pada sesi multiplayer (non-lokal) */}
        {!isLocalPractice && (
          <div
            className={
              playerResult &&
              Array.isArray(playerResult.history) &&
              playerResult.history.length > 0
                ? 'lg:col-span-7 min-w-0'
                : ''
            }
          >
            {/* Editorial Underline Tabs (Individu vs Tim) */}
            {hasAnyTeams && (
              <div className="relative z-10 flex items-center gap-6 border-b border-slate-200/70 dark:border-white/[0.08] mb-3">
                <button
                  type="button"
                  onClick={() => {
                    playPopClickFx();
                    setStandingsTab('individual');
                  }}
                  className={`relative pb-2 text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                    standingsTab === 'individual'
                      ? 'text-slate-950 dark:text-white'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Individu ({mergedRows.length})
                  {standingsTab === 'individual' && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-[2.5px] rounded-full bg-gradient-to-r from-lime-400 via-emerald-400 to-teal-400"
                    />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playPopClickFx();
                    setStandingsTab('team');
                  }}
                  className={`relative pb-2 text-xs sm:text-sm font-bold cursor-pointer inline-flex items-center gap-1.5 transition-colors ${
                    standingsTab === 'team'
                      ? 'text-slate-950 dark:text-white'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" /> Tim / Kru ({teamStandings.length})
                  {standingsTab === 'team' && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-[2.5px] rounded-full bg-gradient-to-r from-lime-400 via-emerald-400 to-teal-400"
                    />
                  )}
                </button>
              </div>
            )}

            {gameplayMode === 'boss_raid' && bossState && (
              <div
                data-testid="leaderboard-boss-banner"
                className={`relative z-10 pb-3 mb-3 border-b border-slate-200/70 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3 ${
                  bossState.currentHp <= 0
                    ? 'text-emerald-800 dark:text-emerald-200'
                    : 'text-rose-800 dark:text-rose-200'
                }`}
              >
                <div>
                  <div className="text-sm font-extrabold">
                    {bossState.currentHp <= 0
                      ? 'Bos Nusantara Berhasil Dikalahkan!'
                      : `Co-op Boss Raid · ${bossState.bossName}`}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                    {bossState.currentHp <= 0
                      ? `${bossState.bossName} tumbang setelah ${bossState.totalHits} serangan tim.`
                      : `HP Tersisa: ${bossState.currentHp}/${bossState.maxHp} · Total ${bossState.totalHits} serangan masuk.`}
                  </div>
                </div>
                <div className="font-mono-num text-sm font-extrabold text-amber-700 dark:text-amber-300">
                  HP {bossState.currentHp} / {bossState.maxHp}
                </div>
              </div>
            )}

            {/* SPOTLIGHT #2: Podium Top 3 Juara — Juara #1 lebih tinggi & menonjol dibanding #2/#3 */}
            {(standingsTab === 'individual' || !hasAnyTeams) &&
              topThreePodium.length >= 1 && (
                <div
                  data-testid="champions-podium"
                  className={`relative z-10 grid gap-3 mb-4 items-end ${
                    topThreePodium.length === 1
                      ? 'grid-cols-1 max-w-xs mx-auto'
                      : topThreePodium.length === 2
                        ? 'grid-cols-1 sm:grid-cols-2'
                        : 'grid-cols-1 sm:grid-cols-3'
                  }`}
                >
                  {(topThreePodium.length >= 3
                    ? [1, 0, 2]
                    : topThreePodium.length === 2
                      ? [1, 0]
                      : [0]
                  ).map((posIdx) => {
                    const entry = topThreePodium[posIdx];
                    if (!entry) return null;
                    const rank = posIdx + 1;
                    const isMe = entry.deviceId === deviceId;
                    const orderCls =
                      rank === 1
                        ? 'order-1 sm:order-2 rounded-3xl p-4 sm:p-5 sm:pb-7 bg-gradient-to-b from-amber-300/30 via-emerald-300/15 to-transparent dark:from-amber-400/20 dark:via-emerald-500/10 dark:to-transparent ring-1 ring-amber-400/45 shadow-lg'
                        : rank === 2
                          ? 'order-2 sm:order-1 rounded-2xl p-3.5 sm:pb-4 bg-gradient-to-b from-slate-200/45 via-slate-100/15 to-transparent dark:from-white/[0.07] dark:via-white/[0.02] dark:to-transparent'
                          : 'order-3 sm:order-3 rounded-2xl p-3 bg-gradient-to-b from-orange-200/35 via-orange-100/10 to-transparent dark:from-amber-700/15 dark:via-amber-700/5 dark:to-transparent';

                    return (
                      <motion.div
                        key={entry.deviceId || `podium-${rank}`}
                        initial={reduceMotion ? false : { opacity: 0, y: 18, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{
                          duration: 0.42,
                          delay: rank === 2 ? 0.08 : rank === 1 ? 0.18 : 0.26,
                          ease: SMOOTH_EASE,
                        }}
                        whileHover={reduceMotion ? undefined : { y: -3 }}
                        className={`flex flex-col items-center text-center gap-1.5 border-b-2 border-slate-200/80 dark:border-white/10 ${orderCls}`}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-extrabold">
                          {rank === 1 ? (
                            <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
                              <Crown className="w-4 h-4" />
                              {gameplayMode === 'voyage' ? 'Juara #1 · Nakhoda' : 'Juara #1'}
                            </span>
                          ) : rank === 2 ? (
                            <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200">
                              <Medal className="w-3.5 h-3.5" /> Juara #2
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-orange-700 dark:text-amber-400">
                              <Award className="w-3.5 h-3.5" /> Juara #3
                            </span>
                          )}
                        </div>
                        <PlayerAvatarBadge
                          avatarId={entry.avatarId}
                          gameplayMode={gameplayMode}
                          size={rank === 1 ? 'lg' : 'sm'}
                        />
                        <div className="w-full min-w-0">
                          <div
                            className={`font-display font-extrabold text-slate-900 dark:text-white truncate ${
                              rank === 1 ? 'text-base sm:text-lg' : 'text-sm'
                            }`}
                          >
                            {entry.name}
                            {isMe ? ' (Kamu)' : ''}
                          </div>
                          {entry.teamName && (
                            <div className="text-[11px] font-semibold text-sky-700 dark:text-sky-300 truncate">
                              Tim {entry.teamName}
                            </div>
                          )}
                        </div>
                        <div
                          className={`font-mono-num font-extrabold text-amber-600 dark:text-amber-400 ${
                            rank === 1 ? 'text-2xl sm:text-3xl' : 'text-lg sm:text-xl'
                          }`}
                        >
                          {entry.score}
                        </div>
                        <div className="text-[11px] font-mono-num font-semibold text-slate-500 dark:text-slate-400">
                          Peringkat #{rank} · {entry.correct}/{entry.totalQuestions || totalQuestions} benar
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}

            {/* Open Hairline Leaderboard List */}
            <AnimatePresence mode="wait">
              {standingsTab === 'individual' || !hasAnyTeams ? (
                <motion.div
                  key="standings-individual"
                  initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: SMOOTH_EASE }}
                  className="relative z-10"
                >
                  <div className="grid grid-cols-12 px-2 py-2 text-xs font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200/70 dark:border-white/[0.08]">
                    <div className="col-span-2 text-center">Rank</div>
                    <div className="col-span-5">Nama Pemain</div>
                    <div className="col-span-2 text-center">Benar</div>
                    <div className="col-span-3 text-right">Skor</div>
                  </div>

                  <div className="divide-y divide-slate-200/60 dark:divide-white/[0.07] max-h-[14rem] overflow-y-auto pr-1">
                    {mergedRows.length === 0 ? (
                      <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
                        Belum ada peserta yang bermain atau menyelesaikan kuis.
                      </div>
                    ) : (
                      mergedRows.map((player, index) => {
                        const rank = index + 1;
                        const isMe = player.deviceId === deviceId;
                        return (
                          <motion.div
                            key={player.deviceId || `${player.name}-${index}`}
                            initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              duration: 0.22,
                              delay: Math.min(index, 10) * 0.025,
                              ease: SMOOTH_EASE,
                            }}
                            className={`grid grid-cols-12 items-center px-2 py-2 text-sm transition-colors ${
                              isMe ? 'bg-amber-400/10 rounded-xl font-bold' : ''
                            }`}
                          >
                            <div className="col-span-2 flex justify-center font-mono-num">
                              {rank === 1 ? (
                                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-400 text-slate-950">
                                  <Crown className="w-3.5 h-3.5" />
                                </span>
                              ) : rank === 2 ? (
                                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-300 text-slate-950">
                                  <Medal className="w-3.5 h-3.5" />
                                </span>
                              ) : rank === 3 ? (
                                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-700 text-white">
                                  <Award className="w-3.5 h-3.5" />
                                </span>
                              ) : (
                                <span className="text-slate-600 dark:text-slate-300 font-bold text-xs">
                                  #{rank}
                                </span>
                              )}
                            </div>
                            <div className="col-span-5 truncate pr-2 text-slate-900 dark:text-white">
                              <div className="flex items-center gap-2 min-w-0">
                                <PlayerAvatarBadge
                                  avatarId={player.avatarId}
                                  gameplayMode={gameplayMode}
                                  size="xs"
                                />
                                <span className="truncate text-xs sm:text-sm">
                                  {player.name}
                                  {isMe && (
                                    <span className="ml-1.5 text-xs text-amber-700 dark:text-amber-300 font-semibold">
                                      (Kamu)
                                    </span>
                                  )}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold truncate">
                                {player.teamName && (
                                  <span className="text-sky-700 dark:text-sky-300">
                                    Tim {player.teamName} ·
                                  </span>
                                )}
                                <span
                                  className={`font-mono-num ${
                                    player.eliminated
                                      ? 'text-rose-600 dark:text-rose-400'
                                      : player.status === 'finished'
                                        ? 'text-emerald-700 dark:text-emerald-400'
                                        : 'text-sky-700 dark:text-sky-300'
                                  }`}
                                >
                                  {player.eliminated
                                    ? 'Tereliminasi'
                                    : player.status === 'finished'
                                      ? 'Selesai'
                                      : `Bermain · Soal ${player.currentQuestion}/${player.totalQuestions}`}
                                </span>
                                {gameplayMode === 'survival' && typeof player.livesLeft === 'number' && !player.eliminated && (
                                  <span className="text-rose-600 dark:text-rose-300 font-mono-num">
                                    · {player.livesLeft} hati
                                  </span>
                                )}
                                {gameplayMode === 'boss_raid' && typeof player.damageDealt === 'number' && player.damageDealt > 0 && (
                                  <span className="text-rose-600 dark:text-rose-300 font-mono-num">
                                    · -{player.damageDealt} DMG
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="col-span-2 text-center font-mono-num text-emerald-700 dark:text-emerald-400 font-semibold text-xs sm:text-sm">
                              {player.correct}/{player.totalQuestions || totalQuestions}
                            </div>
                            <div className="col-span-3 text-right font-mono-num font-extrabold text-amber-600 dark:text-amber-400 text-xs sm:text-sm">
                              {player.score}
                            </div>
                          </motion.div>
                        );
                      })
                    )}
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="standings-team"
                  initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: SMOOTH_EASE }}
                  className="relative z-10"
                >
                  <div className="grid grid-cols-12 px-2 py-2 text-xs font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200/70 dark:border-white/[0.08]">
                    <div className="col-span-2 text-center">Rank</div>
                    <div className="col-span-5">Tim / Kru</div>
                    <div className="col-span-2 text-center">Anggota</div>
                    <div className="col-span-3 text-right">Total Skor</div>
                  </div>
                  <div className="divide-y divide-slate-200/60 dark:divide-white/[0.07] max-h-[14rem] overflow-y-auto pr-1">
                    {teamStandings.map((team, idx) => (
                      <motion.div
                        key={team.teamName}
                        initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.22,
                          delay: Math.min(idx, 10) * 0.025,
                          ease: SMOOTH_EASE,
                        }}
                        className="grid grid-cols-12 items-center px-2 py-2.5 text-sm"
                      >
                        <div className="col-span-2 text-center font-mono-num font-bold text-sky-700 dark:text-sky-300">
                          #{idx + 1}
                        </div>
                        <div className="col-span-5 truncate pr-2">
                          <div className="font-bold text-slate-900 dark:text-white truncate">
                            {team.teamName}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {team.members.join(', ')}
                          </div>
                        </div>
                        <div className="col-span-2 text-center font-mono-num text-slate-700 dark:text-slate-300">
                          {team.memberCount}
                        </div>
                        <div className="col-span-3 text-right font-mono-num font-extrabold text-amber-600 dark:text-amber-400">
                          {team.totalScore}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Kunci Jawaban & Pembahasan (Open Hairline List) */}
        {playerResult &&
          Array.isArray(playerResult.history) &&
          playerResult.history.length > 0 && (
            <div
              className={
                !isLocalPractice
                  ? 'lg:col-span-5 lg:pl-5 lg:border-l lg:border-slate-200/70 lg:dark:border-white/[0.08] pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-200/70 dark:border-white/[0.08] min-w-0'
                  : 'relative z-10 pt-2'
              }
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                  Kunci Jawaban &amp; Pembahasan
                </h3>
                <div
                  role="tablist"
                  aria-label="Filter Pembahasan"
                  className="flex items-center gap-4 border-b border-slate-200/70 dark:border-white/[0.08] w-fit"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={reviewFilter === 'all'}
                    onClick={() => {
                      playPopClickFx();
                      setReviewFilter('all');
                    }}
                    className={`relative pb-1.5 text-xs font-bold cursor-pointer transition-colors ${
                      reviewFilter === 'all'
                        ? 'text-slate-950 dark:text-white'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Semua ({playerResult.history.length})
                    {reviewFilter === 'all' && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 left-0 right-0 h-[2.5px] rounded-full bg-gradient-to-r from-lime-400 via-emerald-400 to-teal-400"
                      />
                    )}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={reviewFilter === 'wrong'}
                    onClick={() => {
                      playPopClickFx();
                      setReviewFilter('wrong');
                    }}
                    className={`relative pb-1.5 text-xs font-bold cursor-pointer transition-colors ${
                      reviewFilter === 'wrong'
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Salah Saja ({wrongCount})
                    {reviewFilter === 'wrong' && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 left-0 right-0 h-[2.5px] rounded-full bg-rose-500"
                      />
                    )}
                  </button>
                </div>
              </div>

              <AnimatePresence mode="wait">
                {filteredHistory.length === 0 ? (
                  <motion.div
                    key="review-empty"
                    initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="py-5 text-center text-sm text-emerald-700 dark:text-emerald-300 font-semibold flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 className="w-5 h-5" />
                    <span>Sempurna! Tidak ada jawaban yang salah pada sesi ini.</span>
                  </motion.div>
                ) : (
                  <motion.div
                    key={`review-${reviewFilter}`}
                    initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                    transition={{ duration: 0.22, ease: SMOOTH_EASE }}
                    className={`divide-y divide-slate-200/60 dark:divide-white/[0.07] overflow-y-auto pr-1 ${
                      isLocalPractice ? 'max-h-[21rem]' : 'max-h-[24rem]'
                    }`}
                  >
                    {filteredHistory.map(({ item, idx }) => (
                      <div
                        key={idx}
                        className="py-3 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span
                            className={`font-bold ${
                              item.isCorrect
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-rose-700 dark:text-rose-400'
                            }`}
                          >
                            Soal {idx + 1} · {item.isCorrect ? 'Benar' : 'Salah'}
                          </span>
                          <span className="text-slate-500 dark:text-slate-400">
                            {item.category}
                          </span>
                        </div>
                        <p className="font-bold text-sm text-slate-900 dark:text-white">
                          {item.question}
                        </p>
                        <div className="text-xs space-y-0.5">
                          <div
                            className={
                              item.isCorrect
                                ? 'text-emerald-700 dark:text-emerald-300'
                                : 'text-rose-700 dark:text-rose-300'
                            }
                          >
                            <strong>Jawabanmu:</strong> {item.userAnswer}
                          </div>
                          {!item.isCorrect && (
                            <div className="text-emerald-700 dark:text-emerald-300">
                              <strong>Kunci Jawaban:</strong> {item.correctAnswer}
                            </div>
                          )}
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 pt-0.5 leading-relaxed">
                          {item.explanation}
                        </p>
                      </div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
      </div>
    </motion.section>
  );
};
