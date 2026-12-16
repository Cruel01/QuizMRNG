import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  resolveBackdropTheme,
  type BackdropPatternType,
  type BackdropThemeSpec,
} from '../quiz/engine';
import type { ThemeMode } from '../quiz/theme';
import type { GameplayMode, ScreenName } from '../quiz/types';

interface ImmersiveBackdropProps {
  screen: ScreenName;
  gameplayMode: GameplayMode;
  themeMode: ThemeMode;
  hasCustomRoomTheme?: boolean;
}

function renderPatternGeometry(
  pattern: BackdropPatternType,
  spec: BackdropThemeSpec,
  isDark: boolean
) {
  const lineOpacity = isDark ? 0.22 : 0.16;
  const subtleOpacity = isDark ? 0.12 : 0.1;
  const fillSoft = isDark ? 0.11 : 0.09;
  const fillMid = isDark ? 0.18 : 0.14;

  switch (pattern) {
    case 'archipelago_shards':
      return (
        <g>
          {/* Sweeping diagonal kinetic beams inspired by faceted card showcases */}
          <path
            d="M-80 760 L540 140 L720 140 L100 760 Z"
            fill={spec.primaryHex}
            opacity={fillSoft}
          />
          <path
            d="M780 900 L1440 240 L1440 420 L960 900 Z"
            fill={spec.secondaryHex}
            opacity={fillSoft}
          />
          {/* Top-right sweeping crystal shard & organic contour */}
          <polygon
            points="1120,0 1440,0 1440,340 1280,220 1190,115"
            fill={spec.tertiaryHex}
            opacity={fillMid}
          />
          <polyline
            points="1060,0 1210,155 1380,260 1440,390"
            fill="none"
            stroke={spec.primaryHex}
            strokeWidth="1.5"
            opacity={lineOpacity}
          />
          {/* Left counter-balance crystal ridge */}
          <polygon
            points="0,210 165,330 110,540 0,620"
            fill={spec.primaryHex}
            opacity={fillSoft}
          />
          <polyline
            points="0,175 190,320 132,575 0,665"
            fill="none"
            stroke={spec.secondaryHex}
            strokeWidth="1.25"
            strokeDasharray="6 6"
            opacity={lineOpacity}
          />
          {/* Precision geometric reticles & coordinate lines */}
          <line
            x1="0"
            y1="720"
            x2="1440"
            y2="520"
            stroke={spec.primaryHex}
            strokeWidth="1"
            opacity={subtleOpacity}
          />
          <circle
            cx="1240"
            cy="180"
            r="110"
            fill="none"
            stroke={spec.secondaryHex}
            strokeWidth="1"
            opacity={subtleOpacity}
          />
          <polygon
            points="250,120 278,148 250,176 222,148"
            fill="none"
            stroke={spec.primaryHex}
            strokeWidth="1.4"
            opacity={lineOpacity}
          />
        </g>
      );

    case 'arena_horizon':
      return (
        <g>
          {/* Stepped isometric horizon ridges & concentric arena arcs */}
          <path
            d="M0 780 L260 660 L540 725 L880 610 L1180 685 L1440 590 L1440 900 L0 900 Z"
            fill={spec.primaryHex}
            opacity={fillSoft}
          />
          <path
            d="M0 830 L340 735 L680 790 L1020 695 L1440 740 L1440 900 L0 900 Z"
            fill={spec.secondaryHex}
            opacity={fillMid}
          />
          <circle
            cx="1180"
            cy="240"
            r="240"
            fill="none"
            stroke={spec.primaryHex}
            strokeWidth="1.2"
            strokeDasharray="10 8"
            opacity={lineOpacity}
          />
          <circle
            cx="1180"
            cy="240"
            r="165"
            fill="none"
            stroke={spec.secondaryHex}
            strokeWidth="1"
            opacity={subtleOpacity}
          />
          {/* Faceted diamond crest silhouette */}
          <polygon
            points="1180,145 1275,240 1180,335 1085,240"
            fill={spec.tertiaryHex}
            opacity={fillSoft}
            stroke={spec.primaryHex}
            strokeWidth="1.2"
            strokeOpacity={lineOpacity}
          />
          {/* Sweeping perspective guide rays */}
          <line
            x1="120"
            y1="0"
            x2="480"
            y2="900"
            stroke={spec.secondaryHex}
            strokeWidth="1"
            opacity={subtleOpacity}
          />
          <line
            x1="1340"
            y1="0"
            x2="860"
            y2="900"
            stroke={spec.primaryHex}
            strokeWidth="1"
            opacity={subtleOpacity}
          />
        </g>
      );

    case 'blueprint_grid':
      return (
        <g>
          {/* Architectural drafting lines & modular classroom node geometry */}
          <g stroke={spec.primaryHex} strokeWidth="0.9" opacity={subtleOpacity}>
            <line x1="0" y1="180" x2="1440" y2="180" />
            <line x1="0" y1="360" x2="1440" y2="360" />
            <line x1="0" y1="540" x2="1440" y2="540" />
            <line x1="0" y1="720" x2="1440" y2="720" />
            <line x1="280" y1="0" x2="280" y2="900" />
            <line x1="640" y1="0" x2="640" y2="900" />
            <line x1="1000" y1="0" x2="1000" y2="900" />
            <line x1="1260" y1="0" x2="1260" y2="900" />
          </g>
          {/* Staggered isometric room blocks */}
          <polygon
            points="1000,180 1260,95 1440,180 1260,265"
            fill={spec.primaryHex}
            opacity={fillSoft}
          />
          <polygon
            points="1000,540 1260,445 1440,540 1260,635"
            fill={spec.secondaryHex}
            opacity={fillMid}
          />
          <polyline
            points="280,180 640,360 1000,180 1260,360"
            fill="none"
            stroke={spec.tertiaryHex}
            strokeWidth="1.5"
            opacity={lineOpacity}
          />
          <circle cx="640" cy="360" r="6" fill={spec.primaryHex} opacity={lineOpacity} />
          <circle cx="1000" cy="180" r="6" fill={spec.secondaryHex} opacity={lineOpacity} />
          <circle cx="1260" cy="360" r="5" fill={spec.tertiaryHex} opacity={lineOpacity} />
        </g>
      );

    case 'matrix_weave':
      return (
        <g>
          {/* Angled editorial deck cards & diagonal ruled crosshatch */}
          <g transform="rotate(-14 1150 280)" opacity={fillMid}>
            <rect
              x="980"
              y="130"
              width="280"
              height="360"
              rx="28"
              fill={spec.primaryHex}
            />
            <rect
              x="1040"
              y="180"
              width="280"
              height="360"
              rx="28"
              fill="none"
              stroke={spec.secondaryHex}
              strokeWidth="2"
            />
          </g>
          <g transform="rotate(12 220 660)" opacity={fillSoft}>
            <rect
              x="70"
              y="520"
              width="240"
              height="300"
              rx="24"
              fill={spec.secondaryHex}
            />
          </g>
          {/* Diagonal knowledge weave lines */}
          <g stroke={spec.primaryHex} strokeWidth="1" opacity={subtleOpacity}>
            <line x1="-100" y1="300" x2="500" y2="900" />
            <line x1="120" y1="0" x2="1020" y2="900" />
            <line x1="560" y1="0" x2="1460" y2="900" />
            <line x1="1440" y1="120" x2="660" y2="900" />
          </g>
        </g>
      );

    case 'trophy_rays':
      return (
        <g>
          {/* Radial victory prism rays & stepped hall-of-fame horizon */}
          <polygon
            points="720,820 180,0 380,0"
            fill={spec.primaryHex}
            opacity={fillSoft}
          />
          <polygon
            points="720,820 640,0 800,0"
            fill={spec.secondaryHex}
            opacity={fillSoft}
          />
          <polygon
            points="720,820 1060,0 1260,0"
            fill={spec.tertiaryHex}
            opacity={fillSoft}
          />
          <path
            d="M0 780 L380 780 L430 735 L1010 735 L1060 780 L1440 780 L1440 900 L0 900 Z"
            fill={spec.secondaryHex}
            opacity={fillMid}
          />
          {/* Floating faceted diamond crests */}
          <polygon
            points="210,250 250,210 290,250 250,290"
            fill="none"
            stroke={spec.primaryHex}
            strokeWidth="1.5"
            opacity={lineOpacity}
          />
          <polygon
            points="1210,320 1260,270 1310,320 1260,370"
            fill="none"
            stroke={spec.primaryHex}
            strokeWidth="1.5"
            opacity={lineOpacity}
          />
        </g>
      );

    case 'orbital_crest':
      return (
        <g>
          {/* Concentric constellation rings & geometric compass arcs */}
          <circle
            cx="1120"
            cy="420"
            r="340"
            fill="none"
            stroke={spec.primaryHex}
            strokeWidth="1.2"
            opacity={subtleOpacity}
          />
          <circle
            cx="1120"
            cy="420"
            r="240"
            fill="none"
            stroke={spec.secondaryHex}
            strokeWidth="1.2"
            strokeDasharray="8 8"
            opacity={lineOpacity}
          />
          <circle
            cx="1120"
            cy="420"
            r="140"
            fill={spec.tertiaryHex}
            opacity={fillSoft}
          />
          <line
            x1="120"
            y1="820"
            x2="1360"
            y2="140"
            stroke={spec.secondaryHex}
            strokeWidth="1"
            opacity={subtleOpacity}
          />
          <polygon
            points="1120,250 1290,420 1120,590 950,420"
            fill="none"
            stroke={spec.primaryHex}
            strokeWidth="1.3"
            opacity={lineOpacity}
          />
          <circle cx="880" cy="420" r="5" fill={spec.primaryHex} opacity={lineOpacity} />
          <circle cx="1120" cy="180" r="6" fill={spec.secondaryHex} opacity={lineOpacity} />
        </g>
      );

    case 'focus_vectors':
      return (
        <g>
          {/* Clean corner focus brackets & gentle outer chevrons (center remains uncluttered for reading questions) */}
          <polyline
            points="60,210 60,60 210,60"
            fill="none"
            stroke={spec.primaryHex}
            strokeWidth="2"
            opacity={lineOpacity}
          />
          <polyline
            points="1230,60 1380,60 1380,210"
            fill="none"
            stroke={spec.secondaryHex}
            strokeWidth="2"
            opacity={lineOpacity}
          />
          <polyline
            points="60,690 60,840 210,840"
            fill="none"
            stroke={spec.secondaryHex}
            strokeWidth="2"
            opacity={lineOpacity}
          />
          <polyline
            points="1230,840 1380,840 1380,690"
            fill="none"
            stroke={spec.primaryHex}
            strokeWidth="2"
            opacity={lineOpacity}
          />
          <polygon
            points="0,0 240,0 0,240"
            fill={spec.primaryHex}
            opacity={fillSoft}
          />
          <polygon
            points="1440,900 1200,900 1440,660"
            fill={spec.secondaryHex}
            opacity={fillSoft}
          />
        </g>
      );

    case 'podium_prism':
      return (
        <g>
          {/* Ascending faceted podium beams & crisp horizon lines */}
          <polygon
            points="0,900 0,680 420,480 420,900"
            fill={spec.secondaryHex}
            opacity={fillSoft}
          />
          <polygon
            points="420,900 420,480 960,310 960,900"
            fill={spec.primaryHex}
            opacity={fillSoft}
          />
          <polygon
            points="960,900 960,310 1440,510 1440,900"
            fill={spec.tertiaryHex}
            opacity={fillMid}
          />
          <polyline
            points="0,680 420,480 960,310 1440,510"
            fill="none"
            stroke={spec.primaryHex}
            strokeWidth="1.6"
            opacity={lineOpacity}
          />
        </g>
      );

    case 'command_lattice':
    default:
      return (
        <g>
          {/* Precision isometric lattice & faceted hexagon brackets */}
          <g stroke={spec.secondaryHex} strokeWidth="1" opacity={subtleOpacity}>
            <line x1="0" y1="220" x2="1440" y2="220" />
            <line x1="0" y1="680" x2="1440" y2="680" />
            <line x1="220" y1="0" x2="220" y2="900" />
            <line x1="1220" y1="0" x2="1220" y2="900" />
          </g>
          <polygon
            points="1220,110 1340,180 1340,320 1220,390 1100,320 1100,180"
            fill={spec.primaryHex}
            opacity={fillSoft}
            stroke={spec.primaryHex}
            strokeWidth="1.5"
            strokeOpacity={lineOpacity}
          />
          <polygon
            points="180,580 280,635 280,745 180,800 80,745 80,635"
            fill={spec.secondaryHex}
            opacity={fillSoft}
            stroke={spec.secondaryHex}
            strokeWidth="1.5"
            strokeOpacity={lineOpacity}
          />
          <line
            x1="280"
            y1="635"
            x2="1100"
            y2="320"
            stroke={spec.tertiaryHex}
            strokeWidth="1"
            strokeDasharray="6 8"
            opacity={lineOpacity}
          />
        </g>
      );
  }
}

export const ImmersiveBackdrop: React.FC<ImmersiveBackdropProps> = ({
  screen,
  gameplayMode,
  themeMode,
  hasCustomRoomTheme = false,
}) => {
  const isDark = themeMode === 'dark';
  const spec = resolveBackdropTheme({
    screen,
    gameplayMode,
    isDark,
  });

  // Respect room custom CSS variable override if active on room-bound screens
  const ambientPrimary = hasCustomRoomTheme
    ? 'rgba(var(--room-accent-rgb), 0.14)'
    : `${spec.primaryHex}${isDark ? '24' : '1a'}`;
  const ambientSecondary = `${spec.secondaryHex}${isDark ? '1f' : '15'}`;
  const ambientTertiary = `${spec.tertiaryHex}${isDark ? '1c' : '14'}`;

  return (
    <div
      aria-hidden="true"
      data-testid="immersive-backdrop"
      data-backdrop-theme={spec.themeId}
      data-backdrop-pattern={spec.patternType}
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
    >
      {/* Smooth ambient radial gradients (zero CSS blur filters -> near-zero GPU paint cost) */}
      <div
        className="absolute -top-40 -right-28 w-[520px] h-[520px] rounded-full transition-colors duration-500"
        style={{
          background: `radial-gradient(closest-side, ${ambientPrimary}, transparent)`,
        }}
      />
      <div
        className="absolute top-1/3 -left-36 w-[460px] h-[460px] rounded-full transition-colors duration-500"
        style={{
          background: `radial-gradient(closest-side, ${ambientSecondary}, transparent)`,
        }}
      />
      <div
        className="absolute -bottom-36 right-1/4 w-[460px] h-[460px] rounded-full transition-colors duration-500"
        style={{
          background: `radial-gradient(closest-side, ${ambientTertiary}, transparent)`,
        }}
      />

      {/* Page-adaptive vector shape, line, & faceted geometry wallpaper */}
      <AnimatePresence mode="sync" initial={false}>
        <motion.svg
          key={spec.themeId}
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          initial={{ opacity: 0, scale: 1.015 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-0 w-full h-full"
        >
          {renderPatternGeometry(spec.patternType, spec, isDark)}
        </motion.svg>
      </AnimatePresence>

      {/* Architectural dot-matrix anchors */}
      <div className="hidden lg:block absolute bottom-14 left-24 w-24 h-24 dot-matrix-light opacity-50 dark:opacity-30" />
      <div className="hidden lg:block absolute top-16 right-16 w-20 h-20 dot-matrix-light opacity-40 dark:opacity-25" />
    </div>
  );
};
