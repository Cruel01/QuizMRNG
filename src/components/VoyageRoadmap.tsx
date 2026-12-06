import React from 'react';
import { Anchor, Compass, Flag, MapPin, Users, Wind } from 'lucide-react';
import { getAvatarPreset } from '../quiz/avatars';
import type {
  ActivePlayer,
  VoyageIslandBiome,
  VoyageProgressState,
} from '../quiz/types';

const BIOME_RING_CLASSES: Record<VoyageIslandBiome, string> = {
  spice: 'border-amber-300 dark:border-amber-500/45',
  coral: 'border-cyan-300 dark:border-cyan-400/45',
  volcanic: 'border-rose-300 dark:border-rose-400/45',
  highland: 'border-indigo-300 dark:border-indigo-400/45',
  emerald: 'border-emerald-300 dark:border-emerald-400/45',
  treasure: 'border-amber-400 dark:border-amber-400/75',
};

interface VoyageRoadmapProps {
  progress: VoyageProgressState;
  answeredCount: number;
  totalQuestions: number;
  teamName?: string;
  avatarId?: string;
  activePlayers: ActivePlayer[];
  selfDeviceId: string;
}

const WAVE_PATH =
  'M0 8 Q 15 2 30 8 T 60 8 T 90 8 T 120 8 T 150 8 T 180 8 T 210 8 T 240 8 V 20 H 0 Z';

export const VoyageRoadmap: React.FC<VoyageRoadmapProps> = ({
  progress,
  answeredCount,
  totalQuestions,
  teamName,
  avatarId,
  activePlayers,
  selfDeviceId,
}) => {
  const sailPreset = getAvatarPreset(avatarId);
  const {
    checkpoints,
    completedIslands,
    legStep,
    nextIsland,
    dockedIsland,
    shipPercent,
  } = progress;

  const rivalShips = activePlayers
    .filter((p) => p.deviceId && p.deviceId !== selfDeviceId)
    .slice(0, 3);

  const clampedShipLeft = Math.max(7, Math.min(86, shipPercent));
  const checkpointGridClass =
    checkpoints.length <= 1
      ? 'grid-cols-1'
      : checkpoints.length === 2
        ? 'grid-cols-2'
        : checkpoints.length === 3
          ? 'grid-cols-3'
          : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6';

  return (
    <div
      aria-label="Peta Pelayaran Harta Karun"
      className="bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-xl p-3 sm:px-4 sm:py-3 space-y-2 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <Compass className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 anim-float-gentle" />
          <span className="font-bold text-slate-900 dark:text-white truncate">
            {dockedIsland
              ? `Berlabuh di Pulau ${dockedIsland.islandNumber}: ${dockedIsland.name}`
              : nextIsland
                ? `Berlayar ke Pulau ${nextIsland.islandNumber}/${progress.totalIslands}: ${nextIsland.name}`
                : 'Pelayaran Selesai'}
          </span>
          {teamName && (
            <>
              <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300 font-semibold shrink-0">
                <Users className="w-3.5 h-3.5" />
                Tim {teamName}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 font-mono-num text-[11px] text-slate-600 dark:text-slate-300 shrink-0">
          <span className="text-sky-700 dark:text-sky-300 font-bold">
            Langkah {legStep}/3
          </span>
          <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
            ·
          </span>
          <span>
            Pulau {completedIslands}/{progress.totalIslands}
          </span>
          <span className="text-slate-300 dark:text-slate-600 hidden sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="hidden sm:inline text-slate-500 dark:text-slate-400">
            {answeredCount}/{totalQuestions} soal
          </span>
        </div>
      </div>

      {/* Living Nautical Sea Lane Track (100% CSS compositor animations) */}
      <div className="space-y-2.5">
        <div
          aria-hidden="true"
          className="relative h-14 sm:h-16 w-full rounded-xl overflow-hidden border border-sky-400/25 bg-gradient-to-b from-[#081326] via-[#0B223C] to-[#0A314E]"
        >
          {/* Distant stars & gentle wind gusts */}
          <svg
            viewBox="0 0 360 56"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none"
          >
            <circle cx="34" cy="11" r="1" fill="#bae6fd" opacity="0.4" />
            <circle cx="118" cy="8" r="1.2" fill="#fde68a" opacity="0.35" />
            <circle cx="226" cy="13" r="1" fill="#bae6fd" opacity="0.35" />
            <circle cx="305" cy="9" r="1.2" fill="#bae68a" opacity="0.45" />
            {/* Wind streak 1 */}
            <g className="anim-wind-drift">
              <path
                d="M28 15 H 66 Q 72 15 70 11"
                fill="none"
                stroke="#7dd3fc"
                strokeWidth="1.2"
                strokeLinecap="round"
                opacity="0.55"
              />
              <path
                d="M36 20 H 58"
                fill="none"
                stroke="#bae6fd"
                strokeWidth="1"
                strokeLinecap="round"
                opacity="0.35"
              />
            </g>
            {/* Wind streak 2 */}
            <g className="anim-wind-drift-delayed">
              <path
                d="M175 13 H 214 Q 221 13 219 9"
                fill="none"
                stroke="#7dd3fc"
                strokeWidth="1.2"
                strokeLinecap="round"
                opacity="0.5"
              />
              <path
                d="M188 18 H 208"
                fill="none"
                stroke="#bae68a"
                strokeWidth="0.9"
                strokeLinecap="round"
                opacity="0.3"
              />
            </g>
          </svg>

          {/* Back ocean wave swell */}
          <div className="absolute inset-x-0 bottom-2.5 h-5 overflow-hidden pointer-events-none opacity-65">
            <svg
              viewBox="0 0 240 20"
              preserveAspectRatio="none"
              className="w-[200%] h-full anim-wave-slide"
            >
              <path d={WAVE_PATH} fill="#0284c7" fillOpacity="0.45" />
            </svg>
          </div>

          {/* Voyage sea route horizon line + traversed wake tint */}
          <div className="absolute left-5 right-12 bottom-[19px] h-[2px] border-t border-dashed border-sky-300/25" />
          <div
            className="absolute left-5 bottom-[18px] h-[3px] rounded-full bg-gradient-to-r from-sky-400/30 via-cyan-300/60 to-amber-300/80 transition-all duration-500"
            style={{ width: `max(0px, calc(${clampedShipLeft}% - 1.25rem))` }}
          />

          {/* Checkpoint buoys along route */}
          {checkpoints.map((cp) => {
            const rawPct = (cp.questionNumber / Math.max(1, totalQuestions)) * 100;
            const pct = Math.max(12, Math.min(85, Math.round(rawPct * 0.86 + 6)));
            const reached = answeredCount >= cp.questionNumber;
            const isTarget = !reached && nextIsland?.islandIndex === cp.islandIndex;
            return (
              <div
                key={`buoy-${cp.islandIndex}`}
                className="absolute bottom-[15px] -translate-x-1/2 pointer-events-none"
                style={{ left: `${pct}%` }}
              >
                {isTarget && (
                  <span className="absolute -inset-1.5 rounded-full border border-amber-300/70 anim-beacon-ripple" />
                )}
                <span
                  className={`block w-2.5 h-2.5 rounded-full border ${
                    reached
                      ? 'bg-emerald-400 border-emerald-200'
                      : isTarget
                        ? 'bg-amber-400 border-amber-100'
                        : 'bg-white dark:bg-[#0E1430] border-sky-500/70 dark:border-sky-400/50'
                  }`}
                />
              </div>
            );
          })}

          {/* Destination Treasure Island Silhouette with Swaying Palm */}
          <div className="absolute right-2 bottom-2.5 w-11 h-11 pointer-events-none flex items-end justify-center">
            <svg viewBox="0 0 44 40" className="w-full h-full overflow-visible">
              {/* Swaying palm canopy */}
              <g className="anim-palm-sway" style={{ transformOrigin: '26px 30px' }}>
                <path
                  d="M25 30 Q 27 21 24 14"
                  fill="none"
                  stroke="#92400e"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <path
                  d="M24 14 Q 17 11 14 16 Q 19 15 24 14 Z"
                  fill="#10b981"
                />
                <path
                  d="M24 14 Q 29 9 35 14 Q 29 14 24 14 Z"
                  fill="#34d399"
                />
                <path
                  d="M24 14 Q 22 7 28 8 Q 26 11 24 14 Z"
                  fill="#059669"
                />
              </g>
              {/* Island sand mound */}
              <path
                d="M7 33 Q 22 22 38 33 Z"
                fill="#f59e0b"
                fillOpacity="0.9"
              />
              {/* Treasure flag */}
              <path d="M16 28 V 18" stroke="#fef3c7" strokeWidth="1.4" />
              <path d="M16 18 L 22 20.5 L 16 23 Z" fill="#fbbf24" />
            </svg>
          </div>

          {/* Player Sailing Ship + Wake */}
          <div
            className="absolute bottom-[13px] -translate-x-1/2 transition-all duration-500 ease-out pointer-events-none z-10 flex items-end"
            style={{ left: `${clampedShipLeft}%` }}
          >
            {/* Animated water wake trailing behind ship */}
            <div className="anim-wake-pulse -mr-1.5 mb-1 flex items-center gap-0.5">
              <span className="block w-1.5 h-0.5 rounded-full bg-cyan-200/70" />
              <span className="block w-3 h-0.5 rounded-full bg-sky-200/90" />
            </div>
            {/* Rocking Sailboat SVG */}
            <svg
              viewBox="0 0 36 32"
              className="w-8 h-7 sm:w-9 sm:h-8 anim-ship-bob drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]"
            >
              {/* Mast */}
              <line
                x1="18"
                y1="5"
                x2="18"
                y2="24"
                stroke="#fde68a"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              {/* Pennant */}
              <path d="M18 5 L 24 7 L 18 9 Z" fill={sailPreset.sailColor} />
              {/* Billowing main sail */}
              <g className="anim-sail-billow" style={{ transformOrigin: '18px 14px' }}>
                <path
                  d="M19 8 Q 29 13 27 21 L 19 21 Z"
                  fill={sailPreset.sailColor}
                  stroke={sailPreset.trimColor}
                  strokeWidth="0.7"
                />
                <path
                  d="M17 10 Q 10 15 11 21 L 17 21 Z"
                  fill={sailPreset.trimColor}
                  fillOpacity="0.9"
                />
              </g>
              {/* Wooden hull */}
              <path
                d="M6 22 H 30 L 26 28 H 10 Z"
                fill="#b45309"
                stroke="#fef3c7"
                strokeWidth="0.9"
                strokeLinejoin="round"
              />
              {/* Hull stripe */}
              <line
                x1="8.5"
                y1="24.5"
                x2="27.5"
                y2="24.5"
                stroke="#fcd34d"
                strokeWidth="1"
              />
            </svg>
          </div>

          {/* Front crest wave overlapping waterline */}
          <div className="absolute inset-x-0 bottom-0 h-4 overflow-hidden pointer-events-none z-20">
            <svg
              viewBox="0 0 240 20"
              preserveAspectRatio="none"
              className="w-[200%] h-full anim-wave-slide-reverse"
            >
              <path d={WAVE_PATH} fill="#38bdf8" fillOpacity="0.32" />
            </svg>
          </div>
        </div>

        {/* Island Checkpoints Row */}
        <div className={`grid gap-1.5 ${checkpointGridClass}`}>
          {checkpoints.map((cp) => {
            const reached = answeredCount >= cp.questionNumber;
            const isCurrentTarget =
              !reached && nextIsland?.islandIndex === cp.islandIndex;
            const biomeRing = cp.biome ? BIOME_RING_CLASSES[cp.biome] : 'border-slate-200 dark:border-[#253059]';
            return (
              <div
                key={cp.islandIndex}
                title={`Pulau ${cp.islandNumber}: ${cp.name} (Soal #${cp.questionNumber})`}
                className={`rounded-lg px-2 py-1.5 border text-left transition ${
                  reached
                    ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-300 dark:border-emerald-400/40 text-emerald-900 dark:text-emerald-200'
                    : isCurrentTarget
                      ? 'bg-sky-50 dark:bg-sky-500/15 border-sky-300 dark:border-sky-400/45 text-sky-900 dark:text-sky-200'
                      : `bg-slate-50 dark:bg-[#0E1430] ${biomeRing} text-slate-600 dark:text-slate-400`
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[10px] font-mono-num font-bold">
                  <span className="inline-flex items-center gap-1 truncate">
                    {reached ? (
                      <Flag className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : isCurrentTarget ? (
                      <Anchor className="w-3 h-3 text-sky-600 dark:text-sky-400 shrink-0" />
                    ) : (
                      <MapPin className="w-3 h-3 text-slate-400 dark:text-slate-500 shrink-0" />
                    )}
                    P{cp.islandNumber}
                  </span>
                  <span>#{cp.questionNumber}</span>
                </div>
                <div className="text-[10px] truncate mt-0.5 font-semibold">
                  {cp.name.replace(/^Pulau\s+/i, '')}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3-Step Leg Bar & Rival Ships */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1">
            <Wind className="w-3 h-3 text-sky-600 dark:text-sky-400" />
            Tahap layar:
          </span>
          {[1, 2, 3].map((step) => (
            <span
              key={step}
              className={`px-1.5 py-0.5 rounded font-mono-num font-bold border ${
                legStep >= step
                  ? 'bg-sky-100 dark:bg-sky-400/20 border-sky-300 dark:border-sky-400/40 text-sky-800 dark:text-sky-200'
                  : 'bg-slate-100 dark:bg-[#0E1430] border-slate-200 dark:border-[#253059] text-slate-400 dark:text-slate-500'
              }`}
            >
              {step === 3 ? '3 · Berlabuh' : `${step}`}
            </span>
          ))}
        </div>

        {rivalShips.length > 0 && (
          <div className="flex items-center gap-2 truncate">
            <span className="text-slate-400 dark:text-slate-500">Pelaut lain:</span>
            {rivalShips.map((r) => (
              <span key={r.deviceId} className="font-mono-num text-slate-700 dark:text-slate-300">
                {r.name} (#{r.currentQuestion || 1})
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
