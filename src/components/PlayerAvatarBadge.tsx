import React from 'react';
import { getAvatarPreset } from '../quiz/avatars';
import type { GameplayMode } from '../quiz/types';

interface PlayerAvatarBadgeProps {
  avatarId?: string;
  gameplayMode?: GameplayMode;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

export const PlayerAvatarBadge: React.FC<PlayerAvatarBadgeProps> = ({
  avatarId,
  gameplayMode = 'classic',
  size = 'sm',
  className = '',
}) => {
  const preset = getAvatarPreset(avatarId);
  const sizeCls =
    size === 'xs'
      ? 'w-5 h-5'
      : size === 'md'
        ? 'w-9 h-9'
        : size === 'lg'
          ? 'w-11 h-11'
          : 'w-7 h-7';

  return (
    <span
      title={gameplayMode === 'voyage' ? preset.voyageLabel : preset.label}
      className={`inline-flex items-center justify-center rounded-lg border shrink-0 bg-slate-900 dark:bg-[#0E1430] ${preset.badgeBorder} ${sizeCls} ${className}`}
    >
      {gameplayMode === 'voyage' ? (
        <svg viewBox="0 0 28 28" className="w-[78%] h-[78%]" aria-hidden="true">
          <line
            x1="14"
            y1="4"
            x2="14"
            y2="20"
            stroke={preset.trimColor}
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <path
            d="M15 5.5 L 22.5 16.5 L 15 16.5 Z"
            fill={preset.sailColor}
          />
          <path
            d="M13 8.5 L 7.5 16.5 L 13 16.5 Z"
            fill={preset.trimColor}
            fillOpacity="0.88"
          />
          <path
            d="M5 18 H 23 L 20 22.5 H 8 Z"
            fill="#b45309"
            stroke={preset.trimColor}
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
        </svg>
      ) : (
        <svg viewBox="0 0 28 28" className="w-[74%] h-[74%]" aria-hidden="true">
          <polygon
            points="14,3 23,8.5 23,18.5 14,24 5,18.5 5,8.5"
            fill={preset.sailColor}
            fillOpacity="0.22"
            stroke={preset.sailColor}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <polygon
            points="14,7.5 16.2,12 21,12.6 17.4,16 18.4,20.8 14,18.4 9.6,20.8 10.6,16 7,12.6 11.8,12"
            fill={preset.sailColor}
          />
        </svg>
      )}
    </span>
  );
};
