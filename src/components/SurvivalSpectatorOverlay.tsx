import React from 'react';
import { Heart, HeartCrack, Shield, Skull, Trophy, Users } from 'lucide-react';
import { LIVE_REACTION_PRESETS } from '../quiz/questions';
import type { ActivePlayer, LiveReactionKind } from '../quiz/types';

interface SurvivalHeartsBadgeProps {
  livesLeft: number;
  maxLives: number;
}

export const SurvivalHeartsBadge: React.FC<SurvivalHeartsBadgeProps> = ({
  livesLeft,
  maxLives,
}) => {
  const safeMax = Math.max(1, Math.min(5, maxLives));
  const safeLives = Math.max(0, Math.min(safeMax, livesLeft));

  return (
    <div
      data-testid="survival-hearts-hud"
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-mono-num font-extrabold ${
        safeLives <= 1
          ? 'bg-rose-100 dark:bg-rose-500/20 border-rose-300 dark:border-rose-400/55 text-rose-800 dark:text-rose-200'
          : 'bg-slate-100 dark:bg-[#0E1430] border-slate-200 dark:border-[#253059] text-rose-600 dark:text-rose-300'
      }`}
      aria-label={`Nyawa tersisa ${safeLives} dari ${safeMax}`}
    >
      <div className="flex items-center gap-0.5">
        {Array.from({ length: safeMax }).map((_, i) =>
          i < safeLives ? (
            <Heart
              key={i}
              className="w-3.5 h-3.5 text-rose-500 dark:text-rose-400 fill-rose-500 dark:fill-rose-400 shrink-0"
            />
          ) : (
            <HeartCrack
              key={i}
              className="w-3.5 h-3.5 text-slate-400 dark:text-slate-600 shrink-0"
            />
          )
        )}
      </div>
      <span className="text-slate-900 dark:text-white">
        {safeLives}/{safeMax}
      </span>
    </div>
  );
};

interface SurvivalSpectatorOverlayProps {
  playerName: string;
  score: number;
  correctCount: number;
  answeredCount: number;
  activePlayers: ActivePlayer[];
  selfDeviceId: string;
  onSendLiveReaction?: (kind: LiveReactionKind, label: string) => void;
  onExitToLeaderboard: () => void;
}

export const SurvivalSpectatorOverlay: React.FC<SurvivalSpectatorOverlayProps> = ({
  playerName,
  score,
  correctCount,
  answeredCount,
  activePlayers,
  selfDeviceId,
  onSendLiveReaction,
  onExitToLeaderboard,
}) => {
  const survivors = [...activePlayers]
    .filter((p) => p.deviceId !== selfDeviceId && !p.eliminated && (p.livesLeft ?? 1) > 0)
    .sort((a, b) => (b.score || 0) - (a.score || 0));

  return (
    <div
      data-testid="survival-spectator-overlay"
      className="bg-white dark:bg-[#131A3A] border-2 border-rose-400 dark:border-rose-500/55 rounded-2xl p-6 sm:p-8 text-center shadow-2xl space-y-5"
    >
      <div className="w-16 h-16 rounded-2xl bg-rose-100 dark:bg-rose-500/20 border border-rose-300 dark:border-rose-400/45 text-rose-600 dark:text-rose-300 flex items-center justify-center mx-auto">
        <Skull className="w-8 h-8" />
      </div>

      <div>
        <div className="text-xs font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-300 mb-1">
          Mode Penonton Aktif · Survival Battle Royale
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          Nyawamu Habis, {playerName}!
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1.5 max-w-md mx-auto">
          Kamu tereliminasi setelah menjawab {answeredCount} soal ({correctCount} benar) dengan skor{' '}
          <span className="font-mono-num font-bold text-amber-700 dark:text-amber-300">{score}</span>. Berikan sorakan untuk penyintas yang masih berjuang!
        </p>
      </div>

      <div className="bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-xl p-4 text-left space-y-3">
        <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
            <Users className="w-4 h-4" />
            Penyintas Tersisa ({survivors.length})
          </span>
          <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
            <Shield className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            Live Sync
          </span>
        </div>

        {survivors.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-3">
            Belum ada penyintas aktif lain di ruangan saat ini.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto">
            {survivors.slice(0, 8).map((p) => (
              <div
                key={p.deviceId}
                className="flex items-center justify-between gap-2 rounded-lg bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 dark:text-white truncate">{p.name}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-num">
                    Soal {p.currentQuestion || 1}/{p.totalQuestions || '-'} · {p.livesLeft ?? 3} hati
                  </div>
                </div>
                <span className="font-mono-num font-extrabold text-amber-700 dark:text-amber-300 shrink-0">
                  {p.score ?? 0}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {onSendLiveReaction && (
        <div className="space-y-2">
          <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
            Kirim Stiker Sorakan ke Arena
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {LIVE_REACTION_PRESETS.map((preset) => (
              <button
                key={preset.kind}
                type="button"
                onClick={() => onSendLiveReaction(preset.kind, preset.label)}
                className="arcade-btn min-h-[40px] px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-[#0E1430] dark:hover:bg-[#19234D] border border-slate-200 dark:border-[#253059] text-xs font-extrabold text-amber-800 dark:text-amber-200 cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={onExitToLeaderboard}
        className="arcade-btn-amber w-full sm:w-auto px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
      >
        <Trophy className="w-4 h-4" />
        Lihat Hasil &amp; Leaderboard
      </button>
    </div>
  );
};
