import React, { useMemo, useState } from 'react';
import { Trophy, Users, X } from 'lucide-react';
import {
  aggregateTeamLeaderboard,
  mergeLiveAndFinishedLeaderboard,
} from '../quiz/engine';
import { playPopClickFx } from '../quiz/soundFx';
import type { ActivePlayer, PlayerRecord } from '../quiz/types';

interface LiveLeaderboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  leaderboard: PlayerRecord[];
  activePlayers: ActivePlayer[];
  totalQuestions: number;
  selfDeviceId: string;
}

export const LiveLeaderboardModal: React.FC<LiveLeaderboardModalProps> = ({
  isOpen,
  onClose,
  leaderboard,
  activePlayers,
  totalQuestions,
  selfDeviceId,
}) => {
  const [tab, setTab] = useState<'individual' | 'team'>('individual');

  const mergedRows = useMemo(
    () => mergeLiveAndFinishedLeaderboard(leaderboard, activePlayers, totalQuestions),
    [leaderboard, activePlayers, totalQuestions]
  );

  const teamRows = useMemo(
    () => aggregateTeamLeaderboard(mergedRows),
    [mergedRows]
  );

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="live-lb-modal-title"
      className="fixed inset-0 bg-slate-900/55 dark:bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4"
    >
      <div className="bg-white/95 dark:bg-[#0c1229]/95 backdrop-blur-2xl border border-slate-200/80 dark:border-white/[0.12] rounded-3xl p-6 sm:p-7 max-w-xl w-full shadow-2xl max-h-[88vh] flex flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200/70 dark:border-white/[0.08] pb-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h3
                id="live-lb-modal-title"
                className="font-display text-base sm:text-lg font-extrabold text-slate-900 dark:text-white"
              >
                Klasemen Sementara (Live)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Menggabungkan peserta yang sedang bermain &amp; yang sudah selesai
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Tutup klasemen sementara"
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-6 border-b border-slate-200/70 dark:border-white/[0.08] mb-3">
          <button
            type="button"
            onClick={() => {
              playPopClickFx();
              setTab('individual');
            }}
            className={`pb-2.5 text-xs font-bold cursor-pointer border-b-2 transition-colors ${
              tab === 'individual'
                ? 'border-emerald-500 dark:border-emerald-400 text-slate-900 dark:text-white'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Individu ({mergedRows.length})
          </button>
          <button
            type="button"
            onClick={() => {
              playPopClickFx();
              setTab('team');
            }}
            className={`pb-2.5 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 border-b-2 transition-colors ${
              tab === 'team'
                ? 'border-emerald-500 dark:border-emerald-400 text-slate-900 dark:text-white'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" /> Tim / Kru ({teamRows.length})
          </button>
        </div>

        <div className="overflow-y-auto divide-y divide-slate-200/70 dark:divide-white/[0.08] flex-1">
          {tab === 'individual' ? (
            mergedRows.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                Belum ada peserta aktif maupun selesai di ruangan ini.
              </div>
            ) : (
              mergedRows.map((row, idx) => {
                const isMe = row.deviceId === selfDeviceId;
                return (
                  <div
                    key={row.deviceId}
                    className={`flex items-center justify-between gap-3 px-2 py-3 text-xs sm:text-sm rounded-lg ${
                      isMe ? 'bg-emerald-500/[0.07] dark:bg-emerald-400/[0.08]' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono-num font-extrabold text-amber-600 dark:text-amber-300 w-7 shrink-0">
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 dark:text-white truncate">
                          {row.name}
                          {isMe && (
                            <span className="ml-1.5 text-[11px] text-emerald-700 dark:text-emerald-300">
                              (Kamu)
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-num">
                          {row.teamName ? `Tim ${row.teamName} · ` : ''}
                          {row.status === 'finished'
                            ? `Selesai (${row.correct}/${row.totalQuestions})`
                            : `Bermain · Soal ${row.currentQuestion}/${row.totalQuestions}`}
                        </div>
                      </div>
                    </div>
                    <div className="font-mono-num font-extrabold text-amber-700 dark:text-amber-400 shrink-0">
                      {row.score}
                    </div>
                  </div>
                );
              })
            )
          ) : teamRows.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              Belum ada data tim.
            </div>
          ) : (
            teamRows.map((t, idx) => (
              <div
                key={t.teamName}
                className="flex items-center justify-between gap-3 px-2 py-3 text-xs sm:text-sm"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono-num font-extrabold text-sky-700 dark:text-sky-300 w-7 shrink-0">
                    #{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 dark:text-white truncate">
                      {t.teamName}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {t.memberCount} anggota · Rata-rata {t.avgScore} poin
                    </div>
                  </div>
                </div>
                <div className="font-mono-num font-extrabold text-amber-700 dark:text-amber-400 shrink-0">
                  {t.totalScore}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
