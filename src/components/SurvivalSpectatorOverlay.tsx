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
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-mono-num font-extrabold ${
        safeLives <= 1
          ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
          : 'bg-slate-900/[0.04] dark:bg-white/[0.06] text-rose-600 dark:text-rose-300'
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
      className="py-6 sm:py-10 text-center space-y-7 max-w-2xl mx-auto"
    >
      <div className="w-16 h-16 rounded-full bg-gradient-to-br from-rose-100 to-pink-100 dark:from-rose-500/20 dark:to-rose-500/10 text-rose-600 dark:text-rose-300 flex items-center justify-center mx-auto">
        <Skull className="w-8 h-8" />
      </div>

      <div className="space-y-2">
        <div className="text-xs font-bold text-rose-600 dark:text-rose-300">
          Mode Penonton Aktif · Survival Battle Royale
        </div>
        <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
          Nyawamu Habis, {playerName}!
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto leading-relaxed">
          Kamu tereliminasi setelah menjawab {answeredCount} soal ({correctCount} benar) dengan skor{' '}
          <span className="font-mono-num font-bold text-amber-700 dark:text-amber-300">{score}</span>. Berikan sorakan untuk penyintas yang masih berjuang!
        </p>
      </div>

      <div className="border-t border-b border-slate-200/70 dark:border-white/[0.08] py-5 text-left space-y-3">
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
          <div className="divide-y divide-slate-200/60 dark:divide-white/[0.07] max-h-48 overflow-y-auto">
            {survivors.slice(0, 8).map((p) => (
              <div
                key={p.deviceId}
                className="flex items-center justify-between gap-2 py-2.5 text-xs"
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
        <div className="space-y-2.5">
          <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
            Kirim Stiker Sorakan ke Arena
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {LIVE_REACTION_PRESETS.map((preset) => (
              <button
                key={preset.kind}
                type="button"
                onClick={() => onSendLiveReaction(preset.kind, preset.label)}
                className="min-h-[38px] px-4 py-1.5 rounded-full bg-slate-900/[0.04] hover:bg-emerald-50 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] text-xs font-bold text-slate-900 dark:text-amber-200 cursor-pointer transition-colors"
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
        className="arcade-btn-amber w-full sm:w-auto px-7 py-3.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
      >
        <Trophy className="w-4 h-4" />
        Lihat Hasil &amp; Leaderboard
      </button>
    </div>
  );
};
