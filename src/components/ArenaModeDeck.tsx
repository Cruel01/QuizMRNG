import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Flame,
  Heart,
  RotateCw,
  Zap,
} from 'lucide-react';
import {
  ARENA_MODE_DECK,
  getArenaModeCardByMode,
  type ArenaModeCardSpec,
} from '../quiz/engine';
import { playPopClickFx } from '../quiz/soundFx';
import type { GameplayMode } from '../quiz/types';

interface ArenaModeDeckProps {
  variant?: 'deck' | 'single';
  activeMode?: GameplayMode;
  featureSummary?: string;
}

function getToneClasses(tone: ArenaModeCardSpec['accentTone']) {
  switch (tone) {
    case 'sky':
      return {
        border: 'border-sky-500/35 dark:border-sky-400/35',
        corner: 'border-sky-500/75 dark:border-sky-400/80',
        glow: 'shadow-lg shadow-sky-500/10 dark:shadow-sky-500/15',
        badge: 'text-sky-700 dark:text-sky-300',
        emblemBg:
          'bg-gradient-to-br from-sky-400/20 via-teal-400/15 to-emerald-400/15 border-sky-400/35 text-sky-600 dark:text-sky-300',
        bar: 'from-sky-400 to-teal-400',
        dotActive: 'bg-sky-500 dark:bg-sky-400 w-7',
      };
    case 'rose':
      return {
        border: 'border-rose-500/35 dark:border-rose-400/35',
        corner: 'border-rose-500/75 dark:border-rose-400/80',
        glow: 'shadow-lg shadow-rose-500/10 dark:shadow-rose-500/15',
        badge: 'text-rose-700 dark:text-rose-300',
        emblemBg:
          'bg-gradient-to-br from-rose-400/20 via-amber-400/15 to-orange-400/15 border-rose-400/35 text-rose-600 dark:text-rose-300',
        bar: 'from-rose-400 to-amber-400',
        dotActive: 'bg-rose-500 dark:bg-rose-400 w-7',
      };
    case 'amber':
      return {
        border: 'border-amber-500/40 dark:border-amber-400/40',
        corner: 'border-amber-500/80 dark:border-amber-400/80',
        glow: 'shadow-lg shadow-amber-500/10 dark:shadow-amber-500/15',
        badge: 'text-amber-700 dark:text-amber-300',
        emblemBg:
          'bg-gradient-to-br from-amber-400/25 via-orange-400/15 to-emerald-400/10 border-amber-400/40 text-amber-600 dark:text-amber-300',
        bar: 'from-amber-400 to-orange-400',
        dotActive: 'bg-amber-500 dark:bg-amber-400 w-7',
      };
    default:
      return {
        border: 'border-emerald-500/40 dark:border-emerald-400/35',
        corner: 'border-emerald-500/80 dark:border-emerald-400/80',
        glow: 'shadow-lg shadow-emerald-500/10 dark:shadow-emerald-500/15',
        badge: 'text-emerald-700 dark:text-emerald-300',
        emblemBg:
          'bg-gradient-to-br from-lime-400/20 via-emerald-400/20 to-teal-400/15 border-emerald-400/40 text-emerald-600 dark:text-emerald-300',
        bar: 'from-lime-400 via-emerald-400 to-teal-400',
        dotActive: 'bg-emerald-500 dark:bg-emerald-400 w-7',
      };
  }
}

function BeveledCardCorners({
  cornerClass,
  size = 'md',
}: {
  cornerClass: string;
  size?: 'sm' | 'md';
}) {
  const dim = size === 'sm' ? 'w-2.5 h-2.5' : 'w-3.5 h-3.5';
  const inset = size === 'sm' ? 'inset-2' : 'inset-2.5';
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute ${inset} z-10`}
    >
      <span
        className={`absolute top-0 left-0 ${dim} border-t-2 border-l-2 rounded-tl-[4px] ${cornerClass}`}
      />
      <span
        className={`absolute top-0 right-0 ${dim} border-t-2 border-r-2 rounded-tr-[4px] ${cornerClass}`}
      />
      <span
        className={`absolute bottom-0 left-0 ${dim} border-b-2 border-l-2 rounded-bl-[4px] ${cornerClass}`}
      />
      <span
        className={`absolute bottom-0 right-0 ${dim} border-b-2 border-r-2 rounded-br-[4px] ${cornerClass}`}
      />
    </span>
  );
}

function ModeVectorEmblem({
  mode,
  size = 'md',
}: {
  mode: GameplayMode;
  size?: 'sm' | 'md';
}) {
  const iconCls = size === 'sm' ? 'w-5 h-5' : 'w-8 h-8';
  if (mode === 'voyage') return <Compass className={iconCls} />;
  if (mode === 'survival') return <Heart className={iconCls} />;
  if (mode === 'boss_raid') return <Flame className={iconCls} />;
  return <Zap className={iconCls} />;
}

export const NusantaraHorizonBackdrop: React.FC<{ isDark: boolean }> = ({
  isDark,
}) => (
  <svg
    viewBox="0 0 1200 320"
    preserveAspectRatio="xMidYMax slice"
    aria-hidden="true"
    className="pointer-events-none select-none absolute inset-x-0 bottom-0 w-full h-32 sm:h-40 lg:h-44 opacity-60 dark:opacity-50"
  >
    <defs>
      <linearGradient id="nsSkyWash" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop
          offset="0%"
          stopColor={isDark ? '#060919' : '#ffffff'}
          stopOpacity="0"
        />
        <stop
          offset="100%"
          stopColor={isDark ? '#0b252c' : '#d1fae5'}
          stopOpacity={isDark ? '0.65' : '0.45'}
        />
      </linearGradient>
      <linearGradient id="nsRidgeFar" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor={isDark ? '#0f2d38' : '#a7f3d0'} stopOpacity="0.5" />
        <stop offset="50%" stopColor={isDark ? '#113a3c' : '#99f6e4'} stopOpacity="0.58" />
        <stop offset="100%" stopColor={isDark ? '#0f2537' : '#bae6fd'} stopOpacity="0.48" />
      </linearGradient>
      <linearGradient id="nsRidgeNear" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor={isDark ? '#071a26' : '#6ee7b7'} stopOpacity="0.65" />
        <stop offset="100%" stopColor={isDark ? '#081b22' : '#5eead4'} stopOpacity="0.62" />
      </linearGradient>
    </defs>

    <rect width="1200" height="320" fill="url(#nsSkyWash)" />

    {/* Distant archipelago mountains */}
    <path
      d="M0 245 Q160 155 320 218 T650 185 T980 212 T1200 170 L1200 320 L0 320 Z"
      fill="url(#nsRidgeFar)"
    />

    {/* Subtle Nusantara pendopo silhouette & glowing lantern tucked cleanly to right horizon */}
    <g transform="translate(1015, 144)" opacity={isDark ? 0.45 : 0.25}>
      <path
        d="M36 52 L96 18 L156 52 L140 52 L140 82 L52 82 L52 52 Z"
        fill={isDark ? '#091426' : '#065f46'}
      />
      <path
        d="M24 54 Q96 34 168 54"
        fill="none"
        stroke={isDark ? '#34d399' : '#059669'}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="96" cy="67" r="6" fill="#fbbf24" opacity="0.85" />
    </g>

    {/* Foreground coastal wave ridge */}
    <path
      d="M0 278 Q220 232 450 268 T910 256 T1200 244 L1200 320 L0 320 Z"
      fill="url(#nsRidgeNear)"
    />
  </svg>
);

export const ArenaModeDeck: React.FC<ArenaModeDeckProps> = ({
  variant = 'deck',
  activeMode = 'classic',
  featureSummary,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  if (variant === 'single') {
    const spec = getArenaModeCardByMode(activeMode);
    const tone = getToneClasses(spec.accentTone);

    return (
      <div
        data-testid="lobby-mode-flip-card"
        className="card-3d-stage w-full"
      >
        <div
          className={`card-3d-inner w-full min-h-[154px] ${
            isFlipped ? 'is-flipped' : ''
          }`}
        >
          {/* FRONT FACE */}
          <div
            className={`card-3d-face relative rounded-2xl bg-slate-900/[0.03] dark:bg-white/[0.04] border ${tone.border} p-4 flex flex-col justify-between gap-2.5`}
          >
            <BeveledCardCorners cornerClass={tone.corner} size="sm" />
            <div className="relative z-10 flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${tone.emblemBg}`}
                >
                  <ModeVectorEmblem mode={spec.id} size="sm" />
                </div>
                <div className="min-w-0">
                  <div className={`text-[10px] font-bold tracking-wider uppercase ${tone.badge}`}>
                    {spec.code} · {spec.statValue}
                  </div>
                  <h3 className="font-display text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                    {spec.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-snug">
                    {spec.frontHighlight}
                  </p>
                </div>
              </div>

              <button
                type="button"
                data-testid="lobby-flip-mode-btn"
                aria-pressed={isFlipped}
                aria-label={`Lihat aturan ${spec.title}`}
                onClick={() => {
                  playPopClickFx();
                  setIsFlipped((prev) => !prev);
                }}
                className="shrink-0 px-2.5 py-1.5 rounded-full bg-slate-900/[0.04] hover:bg-emerald-500/15 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] text-[11px] font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
              >
                <RotateCw className="w-3 h-3" />
                <span>Aturan</span>
              </button>
            </div>

            {featureSummary && (
              <div className="relative z-10 text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate pt-2 border-t border-slate-200/60 dark:border-white/[0.07]">
                Aktif:{' '}
                <span className="text-slate-800 dark:text-slate-200 font-semibold">
                  {featureSummary}
                </span>
              </div>
            )}
          </div>

          {/* BACK FACE */}
          <div
            className={`card-3d-face card-3d-back absolute inset-0 rounded-2xl bg-slate-900/[0.04] dark:bg-[#0D1633] border ${tone.border} p-4 flex flex-col justify-between gap-2`}
          >
            <BeveledCardCorners cornerClass={tone.corner} size="sm" />
            <div className="relative z-10 flex items-center justify-between gap-2">
              <div className={`font-display text-xs sm:text-sm font-extrabold ${tone.badge}`}>
                {spec.backRulesTitle}
              </div>
              <button
                type="button"
                aria-label="Kembali ke ringkasan mode"
                onClick={() => {
                  playPopClickFx();
                  setIsFlipped(false);
                }}
                className="px-2.5 py-1 rounded-full bg-slate-900/[0.05] hover:bg-emerald-500/15 dark:bg-white/[0.08] dark:hover:bg-white/[0.14] text-[11px] font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
              >
                <RotateCw className="w-3 h-3" />
                <span>Balik</span>
              </button>
            </div>
            <ul className="relative z-10 space-y-1.5 text-[11px] text-slate-700 dark:text-slate-200 leading-snug">
              {spec.backBullets.map((line, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <span
                    className={`font-mono-num font-bold shrink-0 ${tone.badge}`}
                  >
                    0{i + 1}.
                  </span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    );
  }

  // VARIANT: 'deck' (Video-inspired 3-card interactive carousel + beveled center 3D flip)
  const total = ARENA_MODE_DECK.length;
  const prevIdx = (activeIndex - 1 + total) % total;
  const nextIdx = (activeIndex + 1) % total;
  const centerCard = ARENA_MODE_DECK[activeIndex];
  const leftCard = ARENA_MODE_DECK[prevIdx];
  const rightCard = ARENA_MODE_DECK[nextIdx];
  const centerTone = getToneClasses(centerCard.accentTone);
  const leftTone = getToneClasses(leftCard.accentTone);
  const rightTone = getToneClasses(rightCard.accentTone);
  const counterText = `0${activeIndex + 1} / 0${total}`;

  const goPrev = () => {
    playPopClickFx();
    setIsFlipped(false);
    setActiveIndex((idx) => (idx - 1 + total) % total);
  };

  const goNext = () => {
    playPopClickFx();
    setIsFlipped(false);
    setActiveIndex((idx) => (idx + 1) % total);
  };

  const handleDeckKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goPrev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      goNext();
    }
  };

  return (
    <div
      data-testid="arena-mode-deck"
      tabIndex={0}
      role="region"
      aria-label="Kartu mode arena Kuis Nusantara. Gunakan panah kiri atau kanan untuk berganti mode."
      onKeyDown={handleDeckKeyDown}
      className="w-full flex flex-col items-center select-none rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70"
    >
      {/* 3-Card Stage */}
      <div className="relative w-full flex items-center justify-center gap-3 sm:gap-4 py-1">
        {/* Left Flanking Card (Desktop & Tablet) */}
        <button
          type="button"
          onClick={goPrev}
          aria-label={`Pilih kartu ${leftCard.title}`}
          className={`relative hidden sm:flex flex-col justify-between w-36 lg:w-40 h-52 rounded-2xl p-3.5 text-left border ${leftTone.border} bg-white/75 dark:bg-[#0D132E]/75 opacity-70 hover:opacity-95 scale-[0.9] transition-all cursor-pointer shrink-0`}
        >
          <BeveledCardCorners cornerClass={leftTone.corner} size="sm" />
          <div className="relative z-10 flex items-center justify-between gap-1">
            <span className={`font-mono-num text-[10px] font-bold ${leftTone.badge}`}>
              {leftCard.code}
            </span>
          </div>
          <div
            className={`relative z-10 w-10 h-10 rounded-xl border flex items-center justify-center mx-auto ${leftTone.emblemBg}`}
          >
            <ModeVectorEmblem mode={leftCard.id} size="sm" />
          </div>
          <div className="relative z-10">
            <div className="font-display text-xs font-extrabold text-slate-900 dark:text-white truncate">
              {leftCard.title}
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
              {leftCard.statValue}
            </div>
          </div>
        </button>

        {/* Center Spotlight Interactive 3D Flippable Card */}
        <div className="card-3d-stage w-full max-w-[260px] sm:max-w-[270px] shrink-0">
          <button
            type="button"
            data-testid="arena-deck-center-card"
            onClick={() => {
              playPopClickFx();
              setIsFlipped((f) => !f);
            }}
            aria-pressed={isFlipped}
            aria-label={`${centerCard.title} (${counterText}) - klik untuk membalik kartu dan melihat taktik`}
            className={`card-3d-inner w-full h-60 sm:h-[17.5rem] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 rounded-3xl ${
              isFlipped ? 'is-flipped' : ''
            }`}
          >
            {/* Front Face */}
            <div
              className={`card-3d-face absolute inset-0 rounded-3xl p-5 flex flex-col justify-between bg-white/95 dark:bg-[#0D1531]/95 border-2 ${centerTone.border} ${centerTone.glow}`}
            >
              <BeveledCardCorners cornerClass={centerTone.corner} size="md" />

              {/* Faceted top crest + 01 / 04 counter header */}
              <div className="relative z-10 flex flex-col items-center gap-1.5">
                <div
                  aria-hidden="true"
                  className={`h-1.5 w-16 rounded-full bg-gradient-to-r ${centerTone.bar}`}
                />
                <div className="w-full flex items-center justify-between gap-2">
                  <span
                    data-testid="arena-deck-counter"
                    className={`font-mono-num text-[11px] font-extrabold tracking-wider ${centerTone.badge}`}
                  >
                    {counterText}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                    <RotateCw className="w-3 h-3" />
                    <span>Balik</span>
                  </span>
                </div>
              </div>

              <div className="relative z-10 my-auto flex flex-col items-center text-center gap-2.5 py-2">
                <div
                  className={`w-16 h-16 rounded-2xl border flex items-center justify-center shadow-sm ${centerTone.emblemBg}`}
                >
                  <ModeVectorEmblem mode={centerCard.id} size="md" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
                    {centerCard.title}
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {centerCard.subtitle}
                  </p>
                </div>
              </div>

              <div className="relative z-10 pt-2.5 border-t border-slate-200/70 dark:border-white/[0.08] flex items-center justify-between text-[11px]">
                <span className="text-slate-500 dark:text-slate-400">
                  {centerCard.statLabel}
                </span>
                <span className={`font-bold ${centerTone.badge}`}>
                  {centerCard.statValue}
                </span>
              </div>
            </div>

            {/* Back Face (Tactical Rules) */}
            <div
              className={`card-3d-face card-3d-back absolute inset-0 rounded-3xl p-5 flex flex-col justify-between bg-slate-50/95 dark:bg-[#091026]/95 border-2 ${centerTone.border} ${centerTone.glow}`}
            >
              <BeveledCardCorners cornerClass={centerTone.corner} size="md" />

              <div className="relative z-10 flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-white/[0.08]">
                <span className={`font-display text-xs font-extrabold uppercase tracking-wider ${centerTone.badge}`}>
                  {centerCard.backRulesTitle}
                </span>
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                  <RotateCw className="w-3 h-3" />
                  <span>Depan</span>
                </span>
              </div>

              <ul className="relative z-10 space-y-2.5 my-auto text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                {centerCard.backBullets.map((bullet, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className={`font-mono-num text-[11px] font-extrabold shrink-0 ${centerTone.badge}`}>
                      0{idx + 1}
                    </span>
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>

              <div className="relative z-10 text-[11px] text-slate-500 dark:text-slate-400 text-center pt-2 border-t border-slate-200/70 dark:border-white/[0.08]">
                Ketuk kartu untuk kembali
              </div>
            </div>
          </button>
        </div>

        {/* Right Flanking Card (Desktop & Tablet) */}
        <button
          type="button"
          onClick={goNext}
          aria-label={`Pilih kartu ${rightCard.title}`}
          className={`relative hidden sm:flex flex-col justify-between w-36 lg:w-40 h-52 rounded-2xl p-3.5 text-left border ${rightTone.border} bg-white/75 dark:bg-[#0D132E]/75 opacity-70 hover:opacity-95 scale-[0.9] transition-all cursor-pointer shrink-0`}
        >
          <BeveledCardCorners cornerClass={rightTone.corner} size="sm" />
          <div className="relative z-10 flex items-center justify-between gap-1">
            <span className={`font-mono-num text-[10px] font-bold ${rightTone.badge}`}>
              {rightCard.code}
            </span>
          </div>
          <div
            className={`relative z-10 w-10 h-10 rounded-xl border flex items-center justify-center mx-auto ${rightTone.emblemBg}`}
          >
            <ModeVectorEmblem mode={rightCard.id} size="sm" />
          </div>
          <div className="relative z-10">
            <div className="font-display text-xs font-extrabold text-slate-900 dark:text-white truncate">
              {rightCard.title}
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
              {rightCard.statValue}
            </div>
          </div>
        </button>
      </div>

      {/* Video-inspired Bottom Carousel Controls: Previous · Progress Dashes · Next */}
      <div className="w-full max-w-[340px] flex items-center justify-between gap-3 mt-3 px-1">
        <button
          type="button"
          data-testid="arena-deck-prev-btn"
          onClick={goPrev}
          aria-label="Mode sebelumnya"
          className="px-3 py-1.5 rounded-xl bg-slate-900/[0.04] hover:bg-emerald-500/15 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] border border-slate-200/70 dark:border-white/[0.1] text-slate-700 dark:text-slate-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Sebelumnya</span>
        </button>

        <div className="flex items-center gap-1.5" role="tablist" aria-label="Pilih mode arena">
          {ARENA_MODE_DECK.map((card, idx) => {
            const isActive = idx === activeIndex;
            const t = getToneClasses(card.accentTone);
            return (
              <button
                key={card.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={card.title}
                onClick={() => {
                  playPopClickFx();
                  setIsFlipped(false);
                  setActiveIndex(idx);
                }}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  isActive
                    ? t.dotActive
                    : 'w-2.5 bg-slate-300 dark:bg-white/20 hover:bg-slate-400 dark:hover:bg-white/40'
                }`}
              />
            );
          })}
        </div>

        <button
          type="button"
          data-testid="arena-deck-next-btn"
          onClick={goNext}
          aria-label="Mode berikutnya"
          className="px-3 py-1.5 rounded-xl bg-slate-900/[0.04] hover:bg-emerald-500/15 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] border border-slate-200/70 dark:border-white/[0.1] text-slate-700 dark:text-slate-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
        >
          <span>Berikutnya</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

