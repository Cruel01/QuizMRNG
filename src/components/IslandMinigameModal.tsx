import React, { useEffect, useState } from 'react';
import {
  Anchor,
  Compass,
  Gem,
  Heart,
  Lightbulb,
  Navigation,
  Sparkles,
  Tornado,
  Waves,
  Wind,
} from 'lucide-react';
import {
  getPowerupDisplaySpec,
  rollIslandPackageReward,
  rollIslandRewardPowerup,
} from '../quiz/engine';
import { playChestRewardFx, playPopClickFx } from '../quiz/soundFx';
import type {
  GameplayMode,
  PowerupId,
  VoyageCheckpoint,
  VoyageIslandBiome,
} from '../quiz/types';

export interface IslandMinigameReward {
  powerupId: PowerupId | null;
  bonusPoints: number;
  islandName: string;
  extraHint?: number;
  healHeart?: boolean;
  packageTitle?: string;
}

interface IslandMinigameModalProps {
  island: VoyageCheckpoint;
  gameplayMode?: GameplayMode;
  gamificationEnabled?: boolean;
  enabledPowerups?: PowerupId[];
  onComplete: (reward: IslandMinigameReward) => void;
}

type MinigameKind = 'chest' | 'helm' | 'compass' | 'trade_wind';

const COMPASS_DIRS = [
  { id: 'U', label: 'Utara' },
  { id: 'T', label: 'Timur' },
  { id: 'S', label: 'Selatan' },
  { id: 'B', label: 'Barat' },
] as const;

const BIOME_LABELS: Record<VoyageIslandBiome, string> = {
  spice: 'Kepulauan Rempah',
  coral: 'Terumbu Karang',
  volcanic: 'Kaldera Vulkanik',
  highland: 'Selat & Dataran Tinggi',
  emerald: 'Pesisir Zamrud',
  treasure: 'Dermaga Harta Karun',
};

const TRADE_WIND_CHALLENGES = [
  { windLabel: 'Angin Barat Kencang (24 knot)', bestAngle: '45' },
  { windLabel: 'Angin Muson Timur Halus (12 knot)', bestAngle: '90' },
  { windLabel: 'Badai Selat Berombak (32 knot)', bestAngle: '15' },
] as const;

export const IslandMinigameModal: React.FC<IslandMinigameModalProps> = ({
  island,
  gameplayMode = 'voyage',
  gamificationEnabled = true,
  enabledPowerups,
  onComplete,
}) => {
  const mod = island.islandIndex % 4;
  const gameKind: MinigameKind =
    mod === 0
      ? 'chest'
      : mod === 1
        ? 'helm'
        : mod === 2
          ? 'compass'
          : 'trade_wind';

  const [reward, setReward] = useState<IslandMinigameReward | null>(null);
  const [selectedChest, setSelectedChest] = useState<number | null>(null);

  // Helm wave timing state (0..100 needle)
  const [needlePos, setNeedlePos] = useState(15);
  const [helmStopped, setHelmStopped] = useState(false);

  // Compass target state
  const [targetDir] = useState(
    () => COMPASS_DIRS[Math.floor(Math.random() * COMPASS_DIRS.length)]
  );
  const [compassPick, setCompassPick] = useState<string | null>(null);

  // Trade wind sail angle challenge
  const [windChallenge] = useState(
    () =>
      TRADE_WIND_CHALLENGES[
        Math.floor(Math.random() * TRADE_WIND_CHALLENGES.length)
      ]
  );

  useEffect(() => {
    if (gameKind !== 'helm' || helmStopped || reward) return;
    let pos = 10;
    let dir = 1;
    const id = window.setInterval(() => {
      pos += dir * 6;
      if (pos >= 94) {
        pos = 94;
        dir = -1;
      } else if (pos <= 6) {
        pos = 6;
        dir = 1;
      }
      setNeedlePos(pos);
    }, 45);
    return () => window.clearInterval(id);
  }, [gameKind, helmStopped, reward]);

  const grantIslandLoot = (bonusPoints: number, favorDebuff: boolean) => {
    playChestRewardFx();
    const rolled = rollIslandRewardPowerup(
      gamificationEnabled,
      enabledPowerups,
      favorDebuff
    );
    const pkg = rollIslandPackageReward(island.biome);
    setReward({
      powerupId: rolled,
      bonusPoints: bonusPoints + pkg.bonusPoints,
      islandName: island.name,
      extraHint: pkg.extraHint > 0 ? pkg.extraHint : undefined,
      healHeart: pkg.healHeart || undefined,
      packageTitle: pkg.title,
    });
  };

  const handlePickChest = (chestIdx: number) => {
    if (reward) return;
    playPopClickFx();
    setSelectedChest(chestIdx);
    const pointsPool = [75, 100, 150];
    const bonus = pointsPool[Math.floor(Math.random() * pointsPool.length)];
    grantIslandLoot(bonus, chestIdx === 1 || Math.random() < 0.35);
  };

  const handleStopHelm = () => {
    if (helmStopped || reward) return;
    playPopClickFx();
    setHelmStopped(true);
    const inSweetSpot = needlePos >= 36 && needlePos <= 64;
    grantIslandLoot(inSweetSpot ? 150 : 60, inSweetSpot);
  };

  const handlePickCompass = (dirId: string) => {
    if (reward) return;
    playPopClickFx();
    setCompassPick(dirId);
    const matched = dirId === targetDir.id;
    grantIslandLoot(matched ? 125 : 50, matched);
  };

  const handlePickSailAngle = (angle: string) => {
    if (reward) return;
    playPopClickFx();
    const matched = angle === windChallenge.bestAngle;
    grantIslandLoot(matched ? 140 : 65, matched);
  };

  const rewardSpec =
    reward && reward.powerupId
      ? getPowerupDisplaySpec(reward.powerupId, gameplayMode)
      : null;

  const biomeLabel = island.biome ? BIOME_LABELS[island.biome] : 'Kepulauan Nusantara';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="island-minigame-title"
      className="fixed inset-0 bg-slate-900/55 dark:bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div className="bg-white dark:bg-[#131A3A] border border-amber-300 dark:border-amber-400/40 rounded-2xl overflow-hidden max-w-md w-full shadow-2xl text-center">
        {/* Lightweight coastal horizon strip */}
        <div
          aria-hidden="true"
          className="relative h-20 bg-gradient-to-b from-[#081326] via-[#0B2542] to-[#0E3A5C] border-b border-sky-400/20 overflow-hidden flex items-center justify-center"
        >
          <svg
            viewBox="0 0 320 64"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none"
          >
            <g className="anim-wind-drift">
              <path
                d="M24 18 H 64 Q 70 18 68 14"
                fill="none"
                stroke="#7dd3fc"
                strokeWidth="1.2"
                strokeLinecap="round"
                opacity="0.55"
              />
            </g>
            <g className="anim-wind-drift-delayed">
              <path
                d="M210 15 H 248 Q 254 15 252 11"
                fill="none"
                stroke="#bae6fd"
                strokeWidth="1.1"
                strokeLinecap="round"
                opacity="0.45"
              />
            </g>
          </svg>

          <div className="absolute inset-x-0 bottom-0 h-5 overflow-hidden pointer-events-none">
            <svg
              viewBox="0 0 240 20"
              preserveAspectRatio="none"
              className="w-[200%] h-full anim-wave-slide"
            >
              <path
                d="M0 8 Q 15 2 30 8 T 60 8 T 90 8 T 120 8 T 150 8 T 180 8 T 210 8 T 240 8 V 20 H 0 Z"
                fill="#38bdf8"
                fillOpacity="0.3"
              />
            </svg>
          </div>

          <div className="relative z-10 w-12 h-12 rounded-2xl bg-sky-400/15 border border-sky-300/40 text-sky-200 flex items-center justify-center shadow-lg anim-ship-bob">
            <Anchor className="w-6 h-6" />
          </div>
        </div>

        <div className="p-6 sm:p-7">
          <div className="text-[11px] font-mono-num font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-300 mb-1">
            Pulau {island.islandNumber} · {biomeLabel} · #{island.questionNumber}
          </div>
          <h3
            id="island-minigame-title"
            className="font-display text-xl font-extrabold text-slate-900 dark:text-white mb-1"
          >
            {island.name}
          </h3>

          {!reward ? (
            <div className="mt-4">
              {gameKind === 'chest' && (
                <>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mb-4 leading-relaxed">
                    Awak kapal menemukan 3 peti peninggalan pelaut! Pilih{' '}
                    <strong className="text-amber-700 dark:text-amber-300">1 peti harta karun</strong>{' '}
                    untuk mendapatkan Paket Hadiah Pelayaran &amp; item aktif.
                  </p>
                  <div className="grid grid-cols-3 gap-3">
                    {[0, 1, 2].map((idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handlePickChest(idx)}
                        className={`arcade-btn rounded-xl p-4 border flex flex-col items-center gap-2 cursor-pointer ${
                          selectedChest === idx
                            ? 'bg-amber-100 dark:bg-amber-400/20 border-amber-500 dark:border-amber-400 text-amber-700 dark:text-amber-300'
                            : 'bg-slate-50 hover:bg-slate-100 dark:bg-[#0E1430] dark:hover:bg-[#19234D] border-slate-200 dark:border-[#253059] text-amber-600 dark:text-amber-300'
                        }`}
                      >
                        <Gem className="w-7 h-7" />
                        <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                          Peti #{idx + 1}
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {gameKind === 'helm' && (
                <>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mb-4 leading-relaxed">
                    Ombak besar menerjang teluk! Hentikan jarum kemudi di{' '}
                    <strong className="text-emerald-700 dark:text-emerald-300">zona emas tengah</strong>{' '}
                    untuk meraih jarahan terbaik.
                  </p>
                  <div className="bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-xl p-4 mb-4">
                    <div className="relative h-6 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden border border-slate-300 dark:border-[#253059]">
                      <div
                        className="absolute inset-y-0 bg-emerald-400/35 border-x border-emerald-500 dark:border-emerald-400"
                        style={{ left: '36%', width: '28%' }}
                      />
                      <div
                        className="absolute top-0 bottom-0 w-2 rounded-full bg-amber-500 dark:bg-amber-400 shadow"
                        style={{ left: `calc(${needlePos}% - 4px)` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 mt-2 font-mono-num">
                      <span>Ombak Kiri</span>
                      <span className="text-emerald-700 dark:text-emerald-300 font-bold">Zona Emas</span>
                      <span>Ombak Kanan</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleStopHelm}
                    className="arcade-btn-amber w-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold py-3 rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Waves className="w-4 h-4" /> Tahan Kemudi Sekarang!
                  </button>
                </>
              )}

              {gameKind === 'compass' && (
                <>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mb-3 leading-relaxed">
                    Kompas pulau menunjukkan angin mengarah ke{' '}
                    <strong className="text-amber-700 dark:text-amber-300 text-sm">
                      {targetDir.label}
                    </strong>
                    ! Pilih arah kompas yang sesuai untuk membuka suplai kapal.
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    {COMPASS_DIRS.map((dir) => (
                      <button
                        key={dir.id}
                        type="button"
                        onClick={() => handlePickCompass(dir.id)}
                        className={`arcade-btn rounded-xl p-3.5 border flex items-center justify-center gap-2 text-xs font-extrabold cursor-pointer ${
                          compassPick === dir.id
                            ? 'bg-amber-400 text-slate-950 border-amber-400'
                            : 'bg-slate-50 hover:bg-slate-100 dark:bg-[#0E1430] dark:hover:bg-[#19234D] border-slate-200 dark:border-[#253059] text-slate-900 dark:text-white'
                        }`}
                      >
                        <Navigation className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                        <span>{dir.label}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {gameKind === 'trade_wind' && (
                <>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mb-3 leading-relaxed">
                    Kondisi laut: <strong className="text-sky-700 dark:text-sky-300">{windChallenge.windLabel}</strong>. Setel sudut layar kapal paling aman &amp; cepat!
                  </p>
                  <div className="space-y-2">
                    {[
                      { angle: '15', label: 'Layar Rapat (15°) · Tahan Badai' },
                      { angle: '45', label: 'Layar Serong (45°) · Angin Kencang' },
                      { angle: '90', label: 'Layar Terkembang Penuh (90°) · Angin Halus' },
                    ].map((opt) => (
                      <button
                        key={opt.angle}
                        type="button"
                        onClick={() => handlePickSailAngle(opt.angle)}
                        className="arcade-btn w-full rounded-xl p-3.5 border bg-slate-50 hover:bg-slate-100 dark:bg-[#0E1430] dark:hover:bg-[#19234D] border-slate-200 dark:border-[#253059] hover:border-sky-400 text-xs font-extrabold text-slate-900 dark:text-white flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Wind className="w-4 h-4 text-sky-600 dark:text-sky-300" />
                        <span>{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <div
                className={`rounded-xl p-4 text-left border-2 space-y-2 ${
                  rewardSpec
                    ? rewardSpec.kind === 'buff'
                      ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-400 dark:border-emerald-400/50'
                      : 'bg-rose-50 dark:bg-rose-500/10 border-rose-400 dark:border-rose-400/50'
                    : 'bg-slate-50 dark:bg-[#0E1430] border-amber-300 dark:border-amber-400/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-slate-900 dark:text-white">
                    {reward.powerupId === 'TORNADO' ? (
                      <Tornado className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                    ) : (
                      <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-300 shrink-0" />
                    )}
                    {rewardSpec ? rewardSpec.name : reward.packageTitle || 'Harta Karun Ekspedisi'}
                  </span>
                  <span className="font-mono-num text-xs font-extrabold text-emerald-700 dark:text-emerald-400 shrink-0">
                    +{reward.bonusPoints} Poin
                  </span>
                </div>

                {reward.packageTitle && (
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                    <span className="rounded-md bg-amber-100 dark:bg-amber-400/15 border border-amber-300 dark:border-amber-400/40 px-2 py-0.5 text-amber-800 dark:text-amber-200">
                      {reward.packageTitle}
                    </span>
                    {reward.extraHint && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-sky-100 dark:bg-sky-500/15 border border-sky-300 dark:border-sky-400/40 px-2 py-0.5 text-sky-800 dark:text-sky-200">
                        <Lightbulb className="w-3 h-3" /> +{reward.extraHint} Petunjuk
                      </span>
                    )}
                    {reward.healHeart && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-rose-100 dark:bg-rose-500/15 border border-rose-300 dark:border-rose-400/40 px-2 py-0.5 text-rose-800 dark:text-rose-200">
                        <Heart className="w-3 h-3 fill-rose-500 dark:fill-rose-400" /> Jimat Pemulihan
                      </span>
                    )}
                  </div>
                )}

                {rewardSpec ? (
                  <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                    {rewardSpec.desc}
                  </p>
                ) : (
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Ekspedisi pulau berhasil! Bonus poin dan paket bekal langsung ditambahkan.
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  playPopClickFx();
                  onComplete(reward);
                }}
                className="arcade-btn-amber w-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold py-3.5 rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Compass className="w-4 h-4" /> Lanjutkan Pelayaran
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

