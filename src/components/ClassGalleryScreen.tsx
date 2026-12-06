import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Calendar,
  Compass,
  DoorOpen,
  LayoutGrid,
  Rows3,
  Search,
  Ship,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { filterCompletedClassSummaries } from '../quiz/engine';
import { playPopClickFx } from '../quiz/soundFx';
import type { CompletedClassSummary } from '../quiz/types';

export type GalleryLayoutMode = 'gallery' | 'wide';

interface ClassGalleryScreenProps {
  completedClasses: CompletedClassSummary[];
  currentRoomCode: string;
  onBack: () => void;
  onOpenRoom: (roomCode: string) => void;
}

function formatFinishedDate(ts: number): string {
  if (!ts) return 'Baru saja';
  try {
    return new Date(ts).toLocaleString('id-ID', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Selesai';
  }
}

export const ClassGalleryScreen: React.FC<ClassGalleryScreenProps> = ({
  completedClasses,
  currentRoomCode,
  onBack,
  onOpenRoom,
}) => {
  const [layoutMode, setLayoutMode] = useState<GalleryLayoutMode>('gallery');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClass, setSelectedClass] = useState<CompletedClassSummary | null>(
    null
  );

  const filteredClasses = useMemo(
    () => filterCompletedClassSummaries(completedClasses, searchQuery),
    [completedClasses, searchQuery]
  );

  const normalizedCurrentRoom = (currentRoomCode || '').trim().toUpperCase();

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      aria-label="Galeri Kelas Selesai"
      className="bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-2xl p-5 sm:p-8 shadow-sm dark:shadow-xl space-y-6 transition-colors"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-[#253059] pb-5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
            <Trophy className="w-4 h-4" />
            <span>Arsip &amp; Riwayat Sesi Kelas</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            Galeri Kelas Selesai ({completedClasses.length})
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Pilih mode tampilan Galeri (grid kartu) atau Kotak Memanjang untuk
            melihat hasil kelas yang sudah selesai.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            playPopClickFx();
            onBack();
          }}
          className="arcade-btn bg-slate-100 hover:bg-slate-200 dark:bg-[#0E1430] dark:hover:bg-[#19234D] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-[#253059] font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl inline-flex items-center gap-2 cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Beranda
        </button>
      </div>

      {/* Controls: Search & Grid / Wide Switcher */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Cari kelas selesai"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari kode kelas, mode, atau nama juara..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white text-xs sm:text-sm placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
        </div>

        <div
          role="group"
          aria-label="Mode Tampilan Galeri"
          className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-xl self-start sm:self-auto"
        >
          <button
            type="button"
            data-testid="gallery-mode-grid"
            aria-pressed={layoutMode === 'gallery'}
            onClick={() => {
              playPopClickFx();
              setLayoutMode('gallery');
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              layoutMode === 'gallery'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Grid Galeri</span>
          </button>

          <button
            type="button"
            data-testid="gallery-mode-wide"
            aria-pressed={layoutMode === 'wide'}
            onClick={() => {
              playPopClickFx();
              setLayoutMode('wide');
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              layoutMode === 'wide'
                ? 'bg-sky-600 dark:bg-sky-400 text-white dark:text-slate-950'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Rows3 className="w-3.5 h-3.5" />
            <span>Kotak Memanjang</span>
          </button>
        </div>
      </div>

      {/* Empty State vs Populated Grid */}
      {filteredClasses.length === 0 ? (
        <div
          data-testid="gallery-empty-state"
          className="bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-2xl p-8 text-center space-y-2"
        >
          <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-400/10 border border-amber-200 dark:border-amber-400/25 text-amber-600 dark:text-amber-300 flex items-center justify-center mx-auto mb-2">
            <Trophy className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {completedClasses.length === 0
              ? 'Belum Ada Kelas yang Selesai'
              : 'Kelas Tidak Ditemukan'}
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
            {completedClasses.length === 0
              ? 'Setiap sesi kuis yang diakhiri Admin (Akhiri Sesi Kuis) atau diselesaikan peserta akan otomatis tersimpan sebagai kartu arsip di galeri ini.'
              : 'Coba ubah kata kunci pencarian kode kelas atau nama pemenang.'}
          </p>
        </div>
      ) : layoutMode === 'gallery' ? (
        <div
          data-testid="class-gallery-grid"
          data-layout="gallery"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          {filteredClasses.map((item) => {
            const isCurrent =
              (item.roomCode || '') === normalizedCurrentRoom;
            return (
              <article
                key={item.id}
                data-testid="gallery-class-card"
                className="bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] hover:border-amber-400 dark:hover:border-amber-400/50 rounded-2xl p-4 flex flex-col justify-between gap-4 transition-colors"
              >
                <div className="space-y-3">
                  {/* Top Bar */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1.5 text-sky-700 dark:text-sky-300 font-mono-num font-extrabold text-xs">
                        <DoorOpen className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{item.displayRoom}</span>
                      </span>
                      {isCurrent && (
                        <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                          · Aktif
                        </span>
                      )}
                    </div>
                    <span
                      className={`text-[11px] font-bold shrink-0 inline-flex items-center gap-1 ${
                        item.gameplayMode === 'voyage'
                          ? 'text-cyan-700 dark:text-cyan-300'
                          : 'text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {item.gameplayMode === 'voyage' ? (
                        <>
                          <Ship className="w-3 h-3" /> Berlayar
                        </>
                      ) : (
                        <>
                          <Compass className="w-3 h-3" /> Klasik
                        </>
                      )}
                    </span>
                  </div>

                  {/* Metrics */}
                  <div className="grid grid-cols-3 gap-2 text-center bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-xl p-2.5 font-mono-num">
                    <div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        Peserta
                      </div>
                      <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {item.participantCount}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        Tertinggi
                      </div>
                      <div className="text-sm font-extrabold text-amber-600 dark:text-amber-300">
                        {item.topScore}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        Rata-rata
                      </div>
                      <div className="text-sm font-extrabold text-emerald-700 dark:text-emerald-300">
                        {item.avgScore}
                      </div>
                    </div>
                  </div>

                  {/* Mini Top 3 Podium */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center justify-between">
                      <span>Podium Kelas</span>
                      <span className="inline-flex items-center gap-1 font-mono-num">
                        <Calendar className="w-3 h-3" />
                        {formatFinishedDate(item.finishedAt)}
                      </span>
                    </div>
                    {item.topPlayers.length === 0 ? (
                      <div className="text-xs text-slate-500 italic py-1">
                        Belum ada skor tercatat
                      </div>
                    ) : (
                      <div className="space-y-1">
                        {item.topPlayers.slice(0, 3).map((p, idx) => (
                          <div
                            key={`${item.id}-${idx}-${p.name}`}
                            className="flex items-center justify-between gap-2 text-xs bg-white dark:bg-[#131A3A]/70 border border-slate-200/70 dark:border-transparent rounded-lg px-2.5 py-1.5"
                          >
                            <span className="truncate text-slate-800 dark:text-slate-200 font-semibold">
                              <span className="font-mono-num text-amber-600 dark:text-amber-300 mr-1.5">
                                #{idx + 1}
                              </span>
                              {p.name}
                              {p.teamName ? (
                                <span className="text-[10px] text-sky-700 dark:text-sky-300 ml-1">
                                  ({p.teamName})
                                </span>
                              ) : null}
                            </span>
                            <span className="font-mono-num font-extrabold text-amber-600 dark:text-amber-300 shrink-0">
                              {p.score}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Actions */}
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      playPopClickFx();
                      setSelectedClass(item);
                    }}
                    className="flex-1 bg-white dark:bg-[#131A3A] hover:bg-slate-100 dark:hover:bg-[#19234D] text-amber-700 dark:text-amber-300 border border-slate-200 dark:border-[#253059] font-bold text-xs py-2 px-2.5 rounded-lg cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <Trophy className="w-3.5 h-3.5 shrink-0" /> Lihat Hasil
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playPopClickFx();
                      onOpenRoom(item.roomCode);
                    }}
                    className="flex-1 bg-sky-600 hover:bg-sky-700 dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 font-extrabold text-xs py-2 px-2.5 rounded-lg cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <DoorOpen className="w-3.5 h-3.5 shrink-0" /> Masuk Kelas
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div
          data-testid="class-gallery-grid"
          data-layout="wide"
          className="grid grid-cols-1 gap-3"
        >
          {filteredClasses.map((item) => {
            const isCurrent =
              (item.roomCode || '') === normalizedCurrentRoom;
            return (
              <article
                key={item.id}
                data-testid="gallery-class-card"
                className="bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] hover:border-sky-400 dark:hover:border-sky-400/50 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors"
              >
                {/* Left: Identity & Meta */}
                <div className="space-y-1.5 min-w-[200px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sky-700 dark:text-sky-300 font-mono-num font-extrabold text-xs">
                      <DoorOpen className="w-3.5 h-3.5" />
                      {item.displayRoom}
                    </span>
                    <span className="text-slate-400 dark:text-slate-600">·</span>
                    <span
                      className={`text-xs font-bold inline-flex items-center gap-1 ${
                        item.gameplayMode === 'voyage'
                          ? 'text-cyan-700 dark:text-cyan-300'
                          : 'text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {item.gameplayMode === 'voyage' ? 'Berlayar' : 'Klasik'}
                    </span>
                    {isCurrent && (
                      <>
                        <span className="text-slate-400 dark:text-slate-600">·</span>
                        <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                          Ruang Aktif
                        </span>
                      </>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-mono-num flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {formatFinishedDate(item.finishedAt)}
                    </span>
                    <span>·</span>
                    <span>{item.totalQuestions} Soal</span>
                    {item.durationMinutes > 0 && (
                      <>
                        <span>·</span>
                        <span>{item.durationMinutes}m</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Middle: Stats & Juara Chips */}
                <div className="flex-1 flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center gap-3 bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-xl px-3.5 py-2 text-xs font-mono-num">
                    <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-300">
                      <Users className="w-3.5 h-3.5 text-sky-600 dark:text-sky-300" />
                      <strong className="text-slate-900 dark:text-white">
                        {item.participantCount}
                      </strong>
                    </span>
                    <span className="text-slate-300 dark:text-slate-600">|</span>
                    <span className="text-slate-500 dark:text-slate-400">
                      Top:{' '}
                      <strong className="text-amber-600 dark:text-amber-300">
                        {item.topScore}
                      </strong>
                    </span>
                    <span className="text-slate-300 dark:text-slate-600">|</span>
                    <span className="text-slate-500 dark:text-slate-400">
                      Avg:{' '}
                      <strong className="text-emerald-700 dark:text-emerald-300">
                        {item.avgScore}
                      </strong>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.topPlayers.slice(0, 3).map((p, idx) => (
                      <span
                        key={`${item.id}-wide-${idx}-${p.name}`}
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] text-xs text-slate-800 dark:text-slate-200 font-semibold font-mono-num"
                      >
                        <strong className="text-amber-600 dark:text-amber-300">
                          #{idx + 1}
                        </strong>{' '}
                        {p.name} ({p.score})
                      </span>
                    ))}
                  </div>
                </div>

                {/* Right: Actions */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      playPopClickFx();
                      setSelectedClass(item);
                    }}
                    className="bg-white dark:bg-[#131A3A] hover:bg-slate-100 dark:hover:bg-[#19234D] text-amber-700 dark:text-amber-300 border border-slate-200 dark:border-[#253059] font-bold text-xs py-2.5 px-3.5 rounded-xl cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Trophy className="w-3.5 h-3.5" /> Lihat Hasil
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playPopClickFx();
                      onOpenRoom(item.roomCode);
                    }}
                    className="bg-sky-600 hover:bg-sky-700 dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 font-extrabold text-xs py-2.5 px-3.5 rounded-xl cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <DoorOpen className="w-3.5 h-3.5" /> Masuk Kelas
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Detail Hasil Kelas */}
      {selectedClass && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="gallery-detail-title"
          className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-2xl p-5 sm:p-7 max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-[#253059] pb-4 mb-4">
              <div>
                <div className="text-xs font-semibold text-amber-700 dark:text-amber-300 mb-0.5">
                  Arsip Hasil Kuis Kelas
                </div>
                <h3
                  id="gallery-detail-title"
                  className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white font-mono-num"
                >
                  {selectedClass.displayRoom}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  {selectedClass.participantCount} peserta · Skor tertinggi{' '}
                  {selectedClass.topScore} · Rata-rata {selectedClass.avgScore}
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup detail kelas"
                onClick={() => setSelectedClass(null)}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-xl divide-y divide-slate-200 dark:divide-[#253059]/70 mb-4">
              {selectedClass.topPlayers.length === 0 ? (
                <div className="p-5 text-center text-xs text-slate-500">
                  Belum ada peserta yang tercatat pada sesi ini.
                </div>
              ) : (
                selectedClass.topPlayers.map((p, idx) => (
                  <div
                    key={`${selectedClass.id}-detail-${idx}`}
                    className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs sm:text-sm"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono-num font-extrabold text-amber-600 dark:text-amber-300 w-6 shrink-0">
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 dark:text-white truncate">
                          {p.name}
                          {p.teamName ? (
                            <span className="ml-1.5 text-xs text-sky-700 dark:text-sky-300">
                              ({p.teamName})
                            </span>
                          ) : null}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-num">
                          {p.correct}/{p.totalQuestions} benar
                        </div>
                      </div>
                    </div>
                    <span className="font-mono-num font-extrabold text-amber-600 dark:text-amber-400 shrink-0">
                      {p.score}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSelectedClass(null)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 dark:bg-[#0E1430] dark:hover:bg-[#19234D] text-slate-800 dark:text-white font-bold text-xs sm:text-sm py-2.5 rounded-xl border border-slate-200 dark:border-[#253059] cursor-pointer"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  const targetRoom = selectedClass.roomCode;
                  setSelectedClass(null);
                  onOpenRoom(targetRoom);
                }}
                className="flex-1 bg-sky-600 hover:bg-sky-700 dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 font-extrabold text-xs sm:text-sm py-2.5 rounded-xl cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <DoorOpen className="w-4 h-4" /> Masuk Kelas Ini
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.section>
  );
};
