import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Award,
  CheckCircle2,
  Crown,
  Download,
  Home,
  Medal,
  RefreshCw,
  RotateCcw,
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
import { playPopClickFx } from '../quiz/soundFx';
import type {
  ActivePlayer,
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
}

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
}) => {
  const [refreshing, setRefreshing] = useState(false);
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

  const handleRefresh = async () => {
    playPopClickFx();
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setTimeout(() => setRefreshing(false), 350);
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      aria-label="Papan Peringkat"
      className="relative bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-2xl p-5 sm:p-9 shadow-sm dark:shadow-xl overflow-hidden transition-colors"
    >
      <ConfettiBurst active={showConfetti} />

      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-[#253059] pb-5 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 arcade-btn-amber">
            <GleamingTrophyIcon className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
              Papan Peringkat
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              {getGameplayModeLabel(gameplayMode)} · Klasemen skor tertinggi peserta secara real-time
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {allowReplay && (
            <button
              type="button"
              onClick={() => {
                playPopClickFx();
                onReplay();
              }}
              className="arcade-btn-amber bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs px-3.5 py-2.5 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Main Lagi
            </button>
          )}
          <button
            type="button"
            onClick={handleRefresh}
            className="arcade-btn bg-slate-100 hover:bg-slate-200 dark:bg-[#0E1430] dark:hover:bg-[#19234D] text-amber-700 dark:text-amber-300 font-bold text-xs px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-[#253059] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => {
              playPopClickFx();
              onBackToLobby();
            }}
            className="arcade-btn bg-slate-100 hover:bg-slate-200 dark:bg-[#0E1430] dark:hover:bg-[#19234D] text-slate-900 dark:text-white font-semibold text-xs px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-[#253059] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" /> Beranda
          </button>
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

      {/* Ringkasan Hasil Pemain + Statistik Performa + Unduh Sertifikat PNG */}
      {playerResult && perfStats && (
        <div
          data-testid="player-result-summary"
          className="relative z-10 bg-slate-50 dark:bg-[#0E1430] border border-amber-300 dark:border-amber-400/35 rounded-xl p-4 sm:p-5 mb-6 space-y-4"
        >
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
            <div className="flex flex-col sm:flex-row items-center gap-3 min-w-0">
              <PlayerAvatarBadge
                avatarId={playerResult.avatarId}
                gameplayMode={gameplayMode}
                size="lg"
              />
              <div className="min-w-0">
                <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  Hasil Permainanmu
                </div>
                <div className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white mt-0.5 truncate">
                  {playerResult.name}
                  {playerResult.teamName && (
                    <span className="ml-2 text-xs font-bold text-sky-700 dark:text-sky-300">
                      · Tim {playerResult.teamName}
                    </span>
                  )}
                </div>
                {rankInfo.rank !== null && (
                  <div className="text-xs font-bold text-amber-700 dark:text-amber-300 mt-0.5 font-mono-num">
                    Peringkatmu saat ini: #{rankInfo.rank} dari {rankInfo.total}{' '}
                    peserta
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

            <div className="flex flex-wrap items-center justify-center sm:justify-end gap-4 sm:gap-5">
              <div className="text-center sm:text-right">
                <div className="text-xs text-slate-500 dark:text-slate-400">Benar</div>
                <div className="font-mono-num text-lg sm:text-xl font-extrabold text-emerald-700 dark:text-emerald-400">
                  {playerResult.correct}/
                  {playerResult.totalQuestions || totalQuestions}
                </div>
              </div>
              <div className="h-8 w-px bg-slate-200 dark:bg-[#253059]" />
              <div className="text-center sm:text-right">
                <div className="text-xs text-slate-500 dark:text-slate-400">Total Skor</div>
                <div className="font-mono-num text-xl sm:text-2xl font-extrabold text-amber-600 dark:text-amber-400">
                  {playerResult.score}
                </div>
              </div>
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
                className="arcade-btn bg-sky-600 hover:bg-sky-700 dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 font-extrabold text-xs px-3.5 py-2.5 rounded-lg inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" /> Unduh Kartu Hasil (PNG)
              </button>
            </div>
          </div>

          <div
            data-testid="player-performance-stats"
            className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-slate-200 dark:border-[#253059]/80 text-left"
          >
            <div className="rounded-lg bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] px-3 py-2">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Akurasi
              </div>
              <div className="font-mono-num text-sm sm:text-base font-extrabold text-emerald-700 dark:text-emerald-300 mt-0.5">
                {perfStats.accuracyPct}%
              </div>
            </div>
            <div className="rounded-lg bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] px-3 py-2">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Rata-rata Waktu
              </div>
              <div className="font-mono-num text-sm sm:text-base font-extrabold text-sky-700 dark:text-sky-300 mt-0.5">
                {perfStats.avgTimeSec} dtk
              </div>
            </div>
            <div className="rounded-lg bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] px-3 py-2">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Tercepat
              </div>
              <div className="font-mono-num text-sm sm:text-base font-extrabold text-amber-700 dark:text-amber-300 mt-0.5">
                {perfStats.fastestTimeSec !== null
                  ? `${perfStats.fastestTimeSec} dtk`
                  : '—'}
              </div>
            </div>
            <div className="rounded-lg bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] px-3 py-2">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Streak Terbaik
              </div>
              <div className="font-mono-num text-sm sm:text-base font-extrabold text-fuchsia-700 dark:text-fuchsia-300 mt-0.5">
                {perfStats.bestStreak}x
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab Klasemen Individu vs Tim (bila ada peserta bertim) */}
      {hasAnyTeams && (
        <div className="relative z-10 inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-xl mb-3">
          <button
            type="button"
            onClick={() => {
              playPopClickFx();
              setStandingsTab('individual');
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              standingsTab === 'individual'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Individu ({mergedRows.length})
          </button>
          <button
            type="button"
            onClick={() => {
              playPopClickFx();
              setStandingsTab('team');
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 ${
              standingsTab === 'team'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" /> Tim / Kru ({teamStandings.length})
          </button>
        </div>
      )}

      {/* Banner Status Akhir Co-op Boss Raid */}
      {gameplayMode === 'boss_raid' && bossState && (
        <div
          data-testid="leaderboard-boss-banner"
          className={`relative z-10 rounded-xl border p-4 mb-5 flex flex-wrap items-center justify-between gap-3 ${
            bossState.currentHp <= 0
              ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-300 dark:border-emerald-400/50 text-emerald-900 dark:text-emerald-100'
              : 'bg-rose-50 dark:bg-rose-500/10 border-rose-300 dark:border-rose-400/40 text-rose-900 dark:text-rose-100'
          }`}
        >
          <div>
            <div className="text-xs font-extrabold">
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

      {/* Podium Top 3 Juara Animasi */}
      {(standingsTab === 'individual' || !hasAnyTeams) &&
        topThreePodium.length >= 1 && (
          <div
            data-testid="champions-podium"
            className={`relative z-10 grid gap-3 mb-6 items-end ${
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
              const delayMs = rank === 2 ? '120ms' : rank === 1 ? '260ms' : '380ms';
              const orderCls =
                rank === 1
                  ? 'order-1 sm:order-2 border-amber-400 dark:border-amber-400/70 bg-gradient-to-b from-amber-50 via-white to-amber-50/40 dark:from-amber-400/20 dark:via-[#121D36] dark:to-[#0E1430] sm:pb-7 shadow-sm dark:shadow-[0_12px_32px_rgba(245,158,11,0.16)]'
                  : rank === 2
                    ? 'order-2 sm:order-1 border-slate-300 dark:border-slate-300/45 bg-gradient-to-b from-slate-100 to-white dark:from-slate-300/10 dark:to-[#0E1430] sm:pb-4'
                    : 'order-3 sm:order-3 border-orange-300 dark:border-amber-700/50 bg-gradient-to-b from-orange-50 to-white dark:from-amber-700/15 dark:to-[#0E1430]';

              return (
                <div
                  key={entry.deviceId || `podium-${rank}`}
                  style={{ animationDelay: delayMs }}
                  className={`anim-podium-rise rounded-2xl border-2 p-4 flex flex-col items-center text-center gap-2 ${orderCls}`}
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
                    size={rank === 1 ? 'lg' : 'md'}
                  />
                  <div className="w-full min-w-0">
                    <div className="font-extrabold text-sm text-slate-900 dark:text-white truncate">
                      {entry.name}
                      {isMe ? ' (Kamu)' : ''}
                    </div>
                    {entry.teamName && (
                      <div className="text-[11px] font-semibold text-sky-700 dark:text-sky-300 truncate">
                        Tim {entry.teamName}
                      </div>
                    )}
                  </div>
                  <div className="font-mono-num font-extrabold text-lg sm:text-xl text-amber-600 dark:text-amber-400">
                    {entry.score}
                  </div>
                  <div className="text-[11px] font-mono-num font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-lg px-2.5 py-0.5">
                    Peringkat #{rank} · {entry.correct}/{entry.totalQuestions || totalQuestions} benar
                  </div>
                </div>
              );
            })}
          </div>
        )}

      {/* Tabel Leaderboard */}
      {standingsTab === 'individual' || !hasAnyTeams ? (
        <div className="relative z-10 bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-xl overflow-hidden mb-7">
          <div className="grid grid-cols-12 px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-[#253059]">
            <div className="col-span-2 text-center">Rank</div>
            <div className="col-span-5">Nama Pemain</div>
            <div className="col-span-2 text-center">Benar</div>
            <div className="col-span-3 text-right">Skor</div>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-[#253059]/70 max-h-80 overflow-y-auto">
            {mergedRows.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                Belum ada peserta yang bermain atau menyelesaikan kuis.
              </div>
            ) : (
              mergedRows.map((player, index) => {
                const rank = index + 1;
                const isMe = player.deviceId === deviceId;
                return (
                  <div
                    key={player.deviceId || `${player.name}-${index}`}
                    className={`grid grid-cols-12 items-center px-4 py-3 text-sm ${
                      isMe ? 'bg-amber-50 dark:bg-amber-400/10 font-bold' : ''
                    }`}
                  >
                    <div className="col-span-2 flex justify-center font-mono-num">
                      {rank === 1 ? (
                        <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-400 text-slate-950">
                          <Crown className="w-3.5 h-3.5" />
                        </span>
                      ) : rank === 2 ? (
                        <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-300 text-slate-950">
                          <Medal className="w-3.5 h-3.5" />
                        </span>
                      ) : rank === 3 ? (
                        <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-700 text-white">
                          <Award className="w-3.5 h-3.5" />
                        </span>
                      ) : (
                        <span className="text-slate-600 dark:text-slate-300 font-bold">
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
                        <span className="truncate">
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
                    <div className="col-span-2 text-center font-mono-num text-emerald-700 dark:text-emerald-400 font-semibold">
                      {player.correct}/{player.totalQuestions || totalQuestions}
                    </div>
                    <div className="col-span-3 text-right font-mono-num font-extrabold text-amber-600 dark:text-amber-400">
                      {player.score}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <div className="relative z-10 bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-xl overflow-hidden mb-7">
          <div className="grid grid-cols-12 px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-[#253059]">
            <div className="col-span-2 text-center">Rank</div>
            <div className="col-span-5">Tim / Kru</div>
            <div className="col-span-2 text-center">Anggota</div>
            <div className="col-span-3 text-right">Total Skor</div>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-[#253059]/70 max-h-80 overflow-y-auto">
            {teamStandings.map((team, idx) => (
              <div
                key={team.teamName}
                className="grid grid-cols-12 items-center px-4 py-3 text-sm"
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
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Kunci Jawaban & Pembahasan + Filter Salah Saja */}
      {playerResult &&
        Array.isArray(playerResult.history) &&
        playerResult.history.length > 0 && (
          <div className="relative z-10">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                Kunci Jawaban &amp; Pembahasan
              </h3>
              <div
                role="tablist"
                aria-label="Filter Pembahasan"
                className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-xl w-fit"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={reviewFilter === 'all'}
                  onClick={() => {
                    playPopClickFx();
                    setReviewFilter('all');
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                    reviewFilter === 'all'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Semua ({playerResult.history.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={reviewFilter === 'wrong'}
                  onClick={() => {
                    playPopClickFx();
                    setReviewFilter('wrong');
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                    reviewFilter === 'wrong'
                      ? 'bg-rose-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Salah Saja ({wrongCount})
                </button>
              </div>
            </div>

            {filteredHistory.length === 0 ? (
              <div className="bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-400/30 rounded-xl p-5 text-center text-sm text-emerald-700 dark:text-emerald-300 font-semibold flex items-center justify-center gap-2">
                <CheckCircle2 className="w-5 h-5" />
                <span>Sempurna! Tidak ada jawaban yang salah pada sesi ini.</span>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                {filteredHistory.map(({ item, idx }) => (
                  <div
                    key={idx}
                    className={`p-4 rounded-xl border ${
                      item.isCorrect
                        ? 'bg-emerald-50/70 dark:bg-emerald-500/5 border-emerald-200 dark:border-emerald-400/30'
                        : 'bg-rose-50/70 dark:bg-rose-500/5 border-rose-200 dark:border-rose-400/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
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
                    <p className="font-bold text-sm text-slate-900 dark:text-white mb-2">
                      {item.question}
                    </p>
                    <div className="text-xs space-y-1 mb-2">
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
                    <p className="text-xs text-slate-700 dark:text-slate-300 bg-white dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] p-2.5 rounded-lg">
                      {item.explanation}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
    </motion.section>
  );
};
