import React from 'react';
import { Flame, HandHeart, Sparkles, Swords, Zap } from 'lucide-react';
import { LIVE_REACTION_PRESETS } from '../quiz/questions';
import type { LiveReactionEvent, LiveReactionKind } from '../quiz/types';

interface LiveReactionBarProps {
  reactions: LiveReactionEvent[];
  onSendReaction: (kind: LiveReactionKind, label: string) => void;
  compact?: boolean;
}

export function ReactionKindIcon({
  kind,
  className = 'w-3.5 h-3.5 shrink-0',
}: {
  kind: LiveReactionKind;
  className?: string;
}) {
  switch (kind) {
    case 'fire':
      return <Flame className={`${className} text-amber-500 dark:text-amber-400`} />;
    case 'clap':
      return <Sparkles className={`${className} text-emerald-600 dark:text-emerald-300`} />;
    case 'shock':
      return <Zap className={`${className} text-sky-600 dark:text-sky-300`} />;
    case 'boss_alert':
      return <Swords className={`${className} text-rose-600 dark:text-rose-400`} />;
    default:
      return <HandHeart className={`${className} text-amber-600 dark:text-amber-300`} />;
  }
}

export const LiveReactionBar: React.FC<LiveReactionBarProps> = ({
  reactions,
  onSendReaction,
  compact = false,
}) => {
  const recent = reactions.slice(-4);

  return (
    <div
      data-testid="live-reaction-bar"
      className={`rounded-xl bg-white dark:bg-[#131A3A]/95 border border-slate-200 dark:border-[#253059] ${
        compact ? 'px-3 py-1.5' : 'px-3 py-2'
      } flex flex-col sm:flex-row sm:items-center justify-between gap-2`}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mr-1">
          Sorakan Live:
        </span>
        {LIVE_REACTION_PRESETS.map((item) => (
          <button
            key={item.kind}
            type="button"
            onClick={() => onSendReaction(item.kind, item.label)}
            className="arcade-btn min-h-[32px] px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 dark:bg-[#0E1430] dark:hover:bg-[#19234D] border border-slate-200 dark:border-[#253059] text-[11px] font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
          >
            <ReactionKindIcon kind={item.kind} className="w-3.5 h-3.5 shrink-0" />
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      {recent.length > 0 && (
        <div
          aria-live="polite"
          className="flex flex-wrap items-center gap-1.5 justify-start sm:justify-end"
        >
          {recent.map((ev) => (
            <span
              key={`${ev.id}-${ev.createdAt}`}
              className="anim-reaction-float inline-flex items-center gap-1 rounded-lg bg-amber-100 dark:bg-amber-400/15 border border-amber-300 dark:border-amber-400/35 px-2 py-0.5 text-[11px] font-bold text-amber-900 dark:text-amber-200"
            >
              <ReactionKindIcon kind={ev.kind} className="w-3 h-3 shrink-0" />
              <span className="truncate max-w-[85px] text-slate-900 dark:text-white">{ev.senderName}:</span>
              <span>{ev.label}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
