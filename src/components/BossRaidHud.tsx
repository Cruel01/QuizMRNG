import React, { useEffect, useState } from 'react';
import { Flame, ShieldAlert, Skull, Swords, Trophy } from 'lucide-react';
import { BOSS_PRESETS } from '../quiz/questions';
import type { BossPresetId, BossRaidState } from '../quiz/types';

interface BossRaidHudProps {
  bossState: BossRaidState | null;
  bossPresetId?: BossPresetId;
  playerDamageDealt?: number;
  compact?: boolean;
}

function BossEmblemSvg({ bossId }: { bossId: BossPresetId }) {
  if (bossId === 'buto_ijo') {
    return (
      <svg viewBox="0 0 64 64" className="w-10 h-10 sm:w-11 sm:h-11 shrink-0" aria-hidden="true">
        <defs>
          <linearGradient id="butoGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#34D399" />
            <stop offset="100%" stopColor="#065F46" />
          </linearGradient>
        </defs>
        <circle cx="32" cy="34" r="24" fill="url(#butoGrad)" stroke="#6EE7B7" strokeWidth="2.5" />
        <path d="M18 19 L12 8 L25 14 Z" fill="#FBBF24" />
        <path d="M46 19 L52 8 L39 14 Z" fill="#FBBF24" />
        <circle cx="24" cy="30" r="3.5" fill="#0F172A" />
        <circle cx="40" cy="30" r="3.5" fill="#0F172A" />
        <circle cx="24" cy="30" r="1.5" fill="#F59E0B" />
        <circle cx="40" cy="30" r="1.5" fill="#F59E0B" />
        <path d="M21 43 Q32 37 43 43" fill="none" stroke="#FEF3C7" strokeWidth="3" strokeLinecap="round" />
        <path d="M24 42 L26 37 L28 42 M36 42 L38 37 L40 42" fill="#FEF3C7" />
      </svg>
    );
  }
  if (bossId === 'kraken_jawa') {
    return (
      <svg viewBox="0 0 64 64" className="w-10 h-10 sm:w-11 sm:h-11 shrink-0" aria-hidden="true">
        <defs>
          <linearGradient id="krakenGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#312E81" />
          </linearGradient>
        </defs>
        <path
          d="M16 32 C16 14 48 14 48 32 C48 40 42 44 32 44 C22 44 16 40 16 32 Z"
          fill="url(#krakenGrad)"
          stroke="#7DD3FC"
          strokeWidth="2.5"
        />
        <path
          d="M18 42 Q12 52 16 57 M26 44 Q24 53 26 58 M38 44 Q40 53 38 58 M46 42 Q52 52 48 57"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <circle cx="26" cy="30" r="3.2" fill="#FEF08A" />
        <circle cx="38" cy="30" r="3.2" fill="#FEF08A" />
        <circle cx="26" cy="30" r="1.3" fill="#0F172A" />
        <circle cx="38" cy="30" r="1.3" fill="#0F172A" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 64" className="w-10 h-10 sm:w-11 sm:h-11 shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id="nagaGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="100%" stopColor="#881337" />
        </linearGradient>
      </defs>
      <path
        d="M14 36 C14 18 28 11 38 14 C49 17 52 29 48 40 C44 49 22 50 14 36 Z"
        fill="url(#nagaGrad)"
        stroke="#FDA4AF"
        strokeWidth="2.5"
      />
      <path d="M25 14 L20 6 L31 12 L38 5 L41 14" fill="#FBBF24" stroke="#FDE68A" strokeWidth="1.2" />
      <circle cx="28" cy="28" r="3.2" fill="#FEF08A" />
      <circle cx="40" cy="28" r="3.2" fill="#FEF08A" />
      <circle cx="28" cy="28" r="1.4" fill="#0F172A" />
      <circle cx="40" cy="28" r="1.4" fill="#0F172A" />
      <path d="M23 39 Q33 44 43 38" fill="none" stroke="#FDE68A" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export const BossRaidHud: React.FC<BossRaidHudProps> = ({
  bossState,
  bossPresetId = 'naga_basuki',
  playerDamageDealt,
  compact = false,
}) => {
  const [hitShake, setHitShake] = useState(false);

  const effectiveBossId = bossState?.bossId || bossPresetId;
  const preset = BOSS_PRESETS[effectiveBossId] || BOSS_PRESETS.naga_basuki;
  const maxHp = bossState?.maxHp ?? preset.baseHp;
  const currentHp = bossState?.currentHp ?? maxHp;
  const hpPct = maxHp > 0 ? Math.max(0, Math.min(100, Math.round((currentHp / maxHp) * 100))) : 0;
  const phase = bossState?.phase ?? 1;
  const defeated = currentHp <= 0;
  const counterRecent =
    Boolean(bossState?.bossCounterAttackAt) &&
    Date.now() - (bossState?.bossCounterAttackAt || 0) < 7000;

  useEffect(() => {
    if (!bossState?.totalHits) return;
    setHitShake(true);
    const t = window.setTimeout(() => setHitShake(false), 450);
    return () => window.clearTimeout(t);
  }, [bossState?.totalHits, bossState?.updatedAt]);

  return (
    <div
      data-testid="boss-raid-hud"
      className={`rounded-2xl border transition-colors ${compact ? 'p-2.5 sm:p-3' : 'p-3 sm:p-3.5'} ${
        defeated
          ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 dark:border-emerald-400/60'
          : phase === 3
            ? 'bg-rose-50 dark:bg-[#1D1128] border-rose-400 dark:border-rose-500/70'
            : 'bg-rose-50/70 dark:bg-[#17132D] border-rose-300 dark:border-rose-400/45'
      } ${hitShake ? 'anim-boss-hit' : ''}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <BossEmblemSvg bossId={effectiveBossId} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white truncate">
                {bossState?.bossName || preset.name}
              </span>
              <span className="text-[11px] font-mono-num font-extrabold text-rose-600 dark:text-rose-300">
                FASE {phase}/3
              </span>
              {defeated && (
                <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300">
                  <Trophy className="w-3.5 h-3.5" /> BOS KALAH!
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
              {preset.subtitle} · Kelemahan: {preset.weakness}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs font-mono-num">
          {typeof playerDamageDealt === 'number' && (
            <div className="bg-white dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-lg px-2.5 py-1 inline-flex items-center gap-1.5">
              <Swords className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300" />
              <span className="text-slate-600 dark:text-slate-300">Seranganmu:</span>
              <span className="font-extrabold text-amber-700 dark:text-amber-300">{playerDamageDealt}</span>
            </div>
          )}
          {bossState?.lastAttackerName && (bossState.lastDamage || 0) > 0 && (
            <div className="bg-white dark:bg-[#0E1430] border border-rose-200 dark:border-rose-400/35 rounded-lg px-2.5 py-1 inline-flex items-center gap-1.5 text-rose-800 dark:text-rose-200">
              {bossState.lastIsCrit ? (
                <Flame className="w-3.5 h-3.5 text-amber-500 dark:text-amber-300" />
              ) : (
                <Skull className="w-3.5 h-3.5 text-rose-600 dark:text-rose-300" />
              )}
              <span className="truncate max-w-[120px] font-sans font-bold text-slate-900 dark:text-white">
                {bossState.lastAttackerName}
              </span>
              <span className="font-extrabold text-rose-600 dark:text-rose-300">
                -{bossState.lastDamage}
                {bossState.lastIsCrit ? ' CRIT!' : ''}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* HP Bar */}
      <div className="mt-2 space-y-1">
        <div className="flex items-center justify-between text-[11px] font-mono-num">
          <span className="font-bold text-rose-700 dark:text-rose-200">
            HP {currentHp.toLocaleString('id-ID')} / {maxHp.toLocaleString('id-ID')}
          </span>
          <span className="font-extrabold text-slate-900 dark:text-white">{hpPct}%</span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={currentHp}
          aria-valuemin={0}
          aria-valuemax={maxHp}
          aria-label="HP Bos Raid Nusantara"
          className="w-full h-2.5 rounded-full bg-white dark:bg-[#0E1430] border border-rose-200 dark:border-[#253059] overflow-hidden"
        >
          <div
            className={`h-full transition-all duration-500 ease-out ${
              defeated
                ? 'bg-emerald-500 dark:bg-emerald-400'
                : hpPct <= 30
                  ? 'bg-rose-500'
                  : hpPct <= 65
                    ? 'bg-amber-500 dark:bg-amber-400'
                    : 'bg-emerald-500 dark:bg-emerald-400'
            }`}
            style={{ width: `${hpPct}%` }}
          />
        </div>
      </div>

      {counterRecent && !defeated && (
        <div className="mt-2 flex items-center gap-2 text-[11px] font-bold text-rose-800 dark:text-amber-200 bg-rose-100 dark:bg-rose-500/15 border border-rose-300 dark:border-rose-400/40 rounded-lg px-3 py-1.5">
          <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-300 shrink-0" />
          <span>Bos memasuki Fase {phase}! Pertahankan kombo tim untuk menumbangkannya!</span>
        </div>
      )}
    </div>
  );
};
