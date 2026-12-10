import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Eye,
  Flame,
  Image as ImageIcon,
  Layers,
  Lightbulb,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react';
import {
  computeQuestionBankBreakdown,
  getQuestionAnswerKeyDetails,
  sanitizeImageUrl,
  type CategorySummaryItem,
} from '../quiz/engine';
import { BONUS_INTERACTIVE_QUESTIONS } from '../quiz/questions';
import { playPopClickFx } from '../quiz/soundFx';
import type { Question, QuestionType } from '../quiz/types';

interface AdminQuestionManagerProps {
  questions: Question[];
  filteredQuestions: Array<{ question: Question; index: number }>;
  dynamicCategories: CategorySummaryItem[];
  qSearch: string;
  qCatFilter: string;
  qTypeFilter: string;
  onSearchChange: (value: string) => void;
  onCatFilterChange: (value: string) => void;
  onTypeFilterChange: (value: string) => void;
  onOpenCreateModal: () => void;
  onOpenEditModal: (index: number) => void;
  onDuplicateQuestion: (index: number) => void;
  onRequestDeleteQuestion: (index: number) => void;
  onOpenImportModal: () => void;
  onExportQuestionsCsv: () => void;
  onImportQuestions: (imported: Question[], mode: 'append' | 'replace') => void;
  onNotify: (msg: string) => void;
}

const QUESTION_TYPE_META: Record<
  QuestionType,
  { label: string; shortLabel: string; badgeClass: string }
> = {
  MC: {
    label: 'Pilihan Ganda',
    shortLabel: 'MC',
    badgeClass:
      'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-400/30',
  },
  TF: {
    label: 'Benar / Salah',
    shortLabel: 'TF',
    badgeClass:
      'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/30',
  },
  MS: {
    label: 'Pilih Beberapa',
    shortLabel: 'MS',
    badgeClass:
      'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-400/30',
  },
  TEXT: {
    label: 'Isian Singkat',
    shortLabel: 'TEXT',
    badgeClass:
      'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-400/35',
  },
  ORDER: {
    label: 'Susun Urutan',
    shortLabel: 'ORDER',
    badgeClass:
      'bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-400/30',
  },
  MATCH: {
    label: 'Pasangkan Kartu',
    shortLabel: 'MATCH',
    badgeClass:
      'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-400/30',
  },
};

export const AdminQuestionManager: React.FC<AdminQuestionManagerProps> = ({
  questions,
  filteredQuestions,
  dynamicCategories,
  qSearch,
  qCatFilter,
  qTypeFilter,
  onSearchChange,
  onCatFilterChange,
  onTypeFilterChange,
  onOpenCreateModal,
  onOpenEditModal,
  onDuplicateQuestion,
  onRequestDeleteQuestion,
  onOpenImportModal,
  onExportQuestionsCsv,
  onImportQuestions,
  onNotify,
}) => {
  const [selectedQuestionIdx, setSelectedQuestionIdx] = useState<number>(0);

  const breakdown = useMemo(
    () => computeQuestionBankBreakdown(questions),
    [questions]
  );

  const activeTypeVariety = useMemo(
    () => Object.values(breakdown.byType).filter((count) => count > 0).length,
    [breakdown.byType]
  );

  // Pastikan soal terpilih selalu valid dan mengikuti hasil filter saat filter berubah
  useEffect(() => {
    if (filteredQuestions.length === 0) return;
    const stillVisible = filteredQuestions.some(
      (item) => item.index === selectedQuestionIdx
    );
    if (!stillVisible) {
      setSelectedQuestionIdx(filteredQuestions[0].index);
    }
  }, [filteredQuestions, selectedQuestionIdx]);

  const selectedEntry = useMemo(() => {
    if (filteredQuestions.length === 0) return null;
    return (
      filteredQuestions.find((item) => item.index === selectedQuestionIdx) ||
      filteredQuestions[0]
    );
  }, [filteredQuestions, selectedQuestionIdx]);

  const selectedAnswerDetails = useMemo(
    () =>
      selectedEntry
        ? getQuestionAnswerKeyDetails(selectedEntry.question)
        : null,
    [selectedEntry]
  );

  const selectedImgUrl = selectedEntry
    ? sanitizeImageUrl(selectedEntry.question.imageUrl)
    : '';

  const hasActiveFilters =
    Boolean(qSearch.trim()) || qCatFilter !== 'ALL' || qTypeFilter !== 'ALL';

  const typeQuickFilters: Array<{
    key: 'ALL' | QuestionType;
    label: string;
    count: number;
  }> = [
    { key: 'ALL', label: 'Semua', count: breakdown.total },
    { key: 'MC', label: 'Pilihan Ganda', count: breakdown.byType.MC },
    { key: 'TF', label: 'Benar/Salah', count: breakdown.byType.TF },
    { key: 'MS', label: 'Multi-Pilih', count: breakdown.byType.MS },
    { key: 'TEXT', label: 'Isian', count: breakdown.byType.TEXT },
    { key: 'ORDER', label: 'Urutan', count: breakdown.byType.ORDER },
    { key: 'MATCH', label: 'Pasangan', count: breakdown.byType.MATCH },
  ];

  const handleAddBonusQuestions = () => {
    playPopClickFx();
    const existingIds = new Set(questions.map((x) => x.id));
    const fresh = BONUS_INTERACTIVE_QUESTIONS.filter(
      (b) => !b.id || !existingIds.has(b.id)
    );
    if (fresh.length === 0) {
      onNotify('4 soal Urutan & Pasangan sudah ada di Bank Soal.');
      return;
    }
    onImportQuestions(fresh, 'append');
  };

  return (
    <div data-testid="admin-question-manager" className="space-y-6 pb-20">
      {/* Hero Header & Focal CTA Area */}
      <div className="glass-tile rounded-3xl p-5 sm:p-6 border border-amber-400/25 dark:border-amber-400/20 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-12 w-56 h-56 rounded-full bg-amber-400/15 dark:bg-amber-400/10 blur-3xl"
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 flex items-center justify-center shrink-0 shadow-md">
              <BookOpen className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  Studio Kelola Bank Soal
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono-num font-extrabold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/30">
                  {questions.length} Soal Aktif
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 leading-relaxed max-w-2xl">
                Pilih pertanyaan di daftar kiri untuk memeriksa pratinjau, kunci jawaban, serta pembahasan secara instan di panel kanan sebelum memulai kuis.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              data-testid="admin-add-question-primary-btn"
              onClick={() => {
                playPopClickFx();
                onOpenCreateModal();
              }}
              className="arcade-btn bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 text-slate-950 font-extrabold text-xs sm:text-sm py-2.5 px-5 rounded-full inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shadow-md"
            >
              <Plus className="w-4 h-4 stroke-[2.75]" /> Tambah Soal Baru
            </button>

            <button
              type="button"
              onClick={() => {
                playPopClickFx();
                onOpenImportModal();
              }}
              className="bg-emerald-500/90 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs py-2.5 px-4 rounded-full inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-xs transition-colors"
            >
              <Upload className="w-3.5 h-3.5" /> Impor CSV / Excel
            </button>

            <button
              type="button"
              onClick={() => {
                playPopClickFx();
                onExportQuestionsCsv();
              }}
              className="bg-white/85 hover:bg-white dark:bg-white/[0.06] dark:hover:bg-white/[0.12] text-slate-800 dark:text-slate-100 border border-slate-200/80 dark:border-white/[0.12] font-bold text-xs py-2.5 px-4 rounded-full inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" /> Ekspor CSV
            </button>

            <button
              type="button"
              data-testid="add-bonus-interactive-btn"
              onClick={handleAddBonusQuestions}
              className="bg-fuchsia-50/90 hover:bg-fuchsia-100 dark:bg-fuchsia-500/12 dark:hover:bg-fuchsia-500/20 text-fuchsia-700 dark:text-fuchsia-300 border border-fuchsia-300/80 dark:border-fuchsia-400/35 font-bold text-xs py-2.5 px-4 rounded-full inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" /> +4 Soal Interaktif
            </button>
          </div>
        </div>

        {/* Ringkasan KPI Bank Soal */}
        <div
          data-testid="admin-question-kpi-strip"
          className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5 pt-5 border-t border-slate-200/70 dark:border-white/[0.08]"
        >
          <div className="rounded-2xl bg-white/70 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/[0.08] px-4 py-3">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <span>Total Soal</span>
              <BookOpen className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="font-mono-num text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5">
              {breakdown.total}
            </div>
            <div className="text-[11px] text-slate-600 dark:text-slate-400">
              {breakdown.categoryCount} kategori topik
            </div>
          </div>

          <div className="rounded-2xl bg-white/70 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/[0.08] px-4 py-3">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <span>Variasi Tipe Soal</span>
              <Layers className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
            </div>
            <div className="font-mono-num text-xl sm:text-2xl font-extrabold text-sky-700 dark:text-sky-300 mt-0.5">
              {activeTypeVariety} / 6
            </div>
            <div className="text-[11px] text-slate-600 dark:text-slate-400">
              Format aktif tersedia
            </div>
          </div>

          <div className="rounded-2xl bg-white/70 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/[0.08] px-4 py-3">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <span>Rata-rata Durasi</span>
              <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="font-mono-num text-xl sm:text-2xl font-extrabold text-emerald-700 dark:text-emerald-300 mt-0.5">
              {breakdown.avgTimeSec} dtk
            </div>
            <div className="text-[11px] text-slate-600 dark:text-slate-400">
              Per pertanyaan kuis
            </div>
          </div>

          <div className="rounded-2xl bg-white/70 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/[0.08] px-4 py-3">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <span>Media &amp; Petunjuk</span>
              <ImageIcon className="w-3.5 h-3.5 text-fuchsia-600 dark:text-fuchsia-400" />
            </div>
            <div className="font-mono-num text-xl sm:text-2xl font-extrabold text-fuchsia-700 dark:text-fuchsia-300 mt-0.5">
              {breakdown.withImageCount} · {breakdown.withHintCount}
            </div>
            <div className="text-[11px] text-slate-600 dark:text-slate-400">
              Bergambar · Berpetunjuk
            </div>
          </div>
        </div>
      </div>

      {/* Pencarian + Dropdown Kategori + Filter Cepat Tipe Soal */}
      <div className="space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-7 relative">
            <Search className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              aria-label="Cari pertanyaan di bank soal"
              value={qSearch}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cari pertanyaan, kata kunci, kategori, atau pembahasan..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white/80 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/[0.12] focus:border-emerald-500 text-slate-900 dark:text-white text-xs sm:text-sm placeholder-slate-400 focus:outline-none transition-colors"
            />
          </div>
          <div className="md:col-span-5 flex items-center gap-2">
            <select
              aria-label="Filter kategori soal"
              value={qCatFilter}
              onChange={(e) => onCatFilterChange(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-full bg-white/80 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/[0.12] text-slate-900 dark:text-white dark:[&>option]:bg-[#0c1229] dark:[&>option]:text-white text-xs font-semibold focus:outline-none focus:border-emerald-500"
            >
              <option value="ALL">Semua Kategori ({questions.length})</option>
              {dynamicCategories.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label} ({c.count})
                </option>
              ))}
            </select>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  playPopClickFx();
                  onSearchChange('');
                  onCatFilterChange('ALL');
                  onTypeFilterChange('ALL');
                }}
                className="px-3.5 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.07] dark:hover:bg-white/[0.14] text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>
            )}
          </div>
        </div>

        {/* Bar Filter Cepat Tipe Soal */}
        <div
          role="group"
          aria-label="Filter tipe soal"
          className="flex flex-wrap items-center gap-1.5"
        >
          {typeQuickFilters.map((tf) => {
            const active = qTypeFilter === tf.key;
            return (
              <button
                key={tf.key}
                type="button"
                aria-pressed={active}
                data-testid={`admin-type-filter-${tf.key}`}
                onClick={() => {
                  playPopClickFx();
                  onTypeFilterChange(tf.key);
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all inline-flex items-center gap-1.5 cursor-pointer ${
                  active
                    ? 'bg-emerald-500 text-slate-950 border-emerald-500 shadow-xs'
                    : 'bg-white/70 hover:bg-white dark:bg-white/[0.04] dark:hover:bg-white/[0.08] text-slate-700 dark:text-slate-300 border-slate-200/80 dark:border-white/[0.1]'
                }`}
              >
                <span>{tf.label}</span>
                <span
                  className={`font-mono-num text-[11px] px-1.5 py-0.2 rounded-full ${
                    active
                      ? 'bg-slate-950/15 text-slate-950 font-extrabold'
                      : 'bg-slate-200/70 dark:bg-white/[0.08] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {tf.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Workspace Master-Detail: Daftar Soal (Kiri) + Pratinjau & Kunci Jawaban (Kanan) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Kolom Kiri: Daftar Soal Interaktif */}
        <div className="lg:col-span-7 space-y-2.5">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 px-1">
            <span>
              Menampilkan{' '}
              <strong className="font-mono-num text-slate-900 dark:text-white">
                {filteredQuestions.length}
              </strong>{' '}
              dari{' '}
              <strong className="font-mono-num text-slate-900 dark:text-white">
                {questions.length}
              </strong>{' '}
              soal
            </span>
            <span className="hidden sm:inline text-[11px]">
              Klik kartu untuk melihat kunci jawaban lengkap →
            </span>
          </div>

          {filteredQuestions.length === 0 ? (
            <div className="glass-tile rounded-3xl p-10 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Tidak ada soal yang cocok dengan pencarian atau filter saat ini.
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    onSearchChange('');
                    onCatFilterChange('ALL');
                    onTypeFilterChange('ALL');
                  }}
                  className="px-4 py-2 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  Tampilkan Semua Soal
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[40rem] overflow-y-auto pr-1">
              {filteredQuestions.map(({ question: q, index: idx }) => {
                const isSelected = selectedEntry?.index === idx;
                const typeMeta = QUESTION_TYPE_META[q.type] || QUESTION_TYPE_META.MC;
                const keyDetails = getQuestionAnswerKeyDetails(q);

                return (
                  <div
                    key={q.id || idx}
                    data-testid={`admin-question-row-${idx}`}
                    className={`rounded-2xl p-4 border transition-all ${
                      isSelected
                        ? 'bg-emerald-50/90 dark:bg-emerald-500/12 border-emerald-500/70 dark:border-emerald-400/60 shadow-sm'
                        : 'glass-tile border-slate-200/80 dark:border-white/[0.08] hover:border-amber-400/50'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          playPopClickFx();
                          setSelectedQuestionIdx(idx);
                        }}
                        aria-label={`Pilih soal ${idx + 1}: ${q.question}`}
                        aria-pressed={isSelected}
                        className="flex-1 min-w-0 text-left cursor-pointer space-y-2 focus:outline-none"
                      >
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span
                            className={`font-mono-num font-extrabold px-2 py-0.5 rounded-full ${
                              isSelected
                                ? 'bg-emerald-500 text-slate-950'
                                : 'bg-slate-900/10 dark:bg-white/[0.1] text-slate-800 dark:text-white'
                            }`}
                          >
                            #{idx + 1}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full font-bold border ${typeMeta.badgeClass}`}
                          >
                            {typeMeta.label}
                          </span>
                          <span className="text-amber-700 dark:text-amber-300 font-semibold">
                            {q.category}
                          </span>
                          <span className="font-mono-num text-slate-500 dark:text-slate-400">
                            · {q.time}d
                          </span>
                          {q.imageUrl && (
                            <span className="text-sky-600 dark:text-sky-400 font-semibold inline-flex items-center gap-0.5">
                              · <ImageIcon className="w-3 h-3" /> Gambar
                            </span>
                          )}
                          {q.hint && (
                            <span className="text-amber-600 dark:text-amber-300 font-semibold inline-flex items-center gap-0.5">
                              · <Lightbulb className="w-3 h-3" /> Hint
                            </span>
                          )}
                        </div>

                        <p className="text-sm font-bold text-slate-900 dark:text-white leading-snug line-clamp-2">
                          {q.question}
                        </p>

                        <div className="text-xs text-emerald-800 dark:text-emerald-300 font-medium flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                          <span className="truncate">
                            <strong>Kunci:</strong> {keyDetails.answerText || '—'}
                          </span>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0 pt-1 sm:pt-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            playPopClickFx();
                            onOpenEditModal(idx);
                          }}
                          aria-label={`Edit soal ${idx + 1}`}
                          className="bg-amber-400/90 hover:bg-amber-300 text-slate-950 text-xs font-extrabold px-3 py-1.5 rounded-full inline-flex items-center gap-1 cursor-pointer shadow-xs"
                        >
                          <Pencil className="w-3 h-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            playPopClickFx();
                            onDuplicateQuestion(idx);
                          }}
                          aria-label={`Duplikat soal ${idx + 1}`}
                          title="Duplikat soal"
                          className="bg-white/85 hover:bg-white dark:bg-white/[0.06] dark:hover:bg-white/[0.12] text-sky-700 dark:text-sky-300 border border-slate-200/80 dark:border-white/[0.1] text-xs font-bold px-2.5 py-1.5 rounded-full inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            playPopClickFx();
                            onRequestDeleteQuestion(idx);
                          }}
                          aria-label={`Hapus soal ${idx + 1}`}
                          title="Hapus soal"
                          className="bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/15 dark:hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-500/30 text-xs font-bold px-2.5 py-1.5 rounded-full inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {isSelected && (
                      <div className="lg:hidden mt-3 pt-3 border-t border-emerald-500/25 space-y-2 text-xs">
                        {keyDetails.detailItems.length > 0 && (
                          <div className="space-y-1">
                            {keyDetails.detailItems.map((line, i) => (
                              <div
                                key={i}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-500/12 text-emerald-900 dark:text-emerald-200 font-semibold flex items-start gap-1.5"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                                <span className="break-words">{line}</span>
                              </div>
                            ))}
                          </div>
                        )}
                        {keyDetails.explanation && (
                          <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                            <strong className="text-slate-800 dark:text-slate-100">
                              Pembahasan:{' '}
                            </strong>
                            {keyDetails.explanation}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Kolom Kanan: Panel Sticky Pratinjau & Kunci Jawaban */}
        <div
          data-testid="admin-question-inspector"
          className="lg:col-span-5 lg:sticky lg:top-24"
        >
          {selectedEntry && selectedAnswerDetails ? (
            <div className="glass-tile rounded-3xl p-5 sm:p-6 space-y-4 border border-slate-200/80 dark:border-white/[0.12]">
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200/70 dark:border-white/[0.08]">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    <Eye className="w-3.5 h-3.5" />
                    <span>Pratinjau &amp; Kunci Jawaban</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-xs">
                    <span className="font-mono-num font-extrabold text-slate-900 dark:text-white">
                      Soal #{selectedEntry.index + 1}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="font-semibold text-amber-700 dark:text-amber-300">
                      {selectedEntry.question.category}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="font-mono-num text-slate-600 dark:text-slate-300">
                      {selectedEntry.question.time} detik
                    </span>
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold border shrink-0 ${
                    (
                      QUESTION_TYPE_META[selectedEntry.question.type] ||
                      QUESTION_TYPE_META.MC
                    ).badgeClass
                  }`}
                >
                  {
                    (
                      QUESTION_TYPE_META[selectedEntry.question.type] ||
                      QUESTION_TYPE_META.MC
                    ).label
                  }
                </span>
              </div>

              {(selectedEntry.question.isWagerRound ||
                selectedEntry.question.isBlitz) && (
                <div className="flex flex-wrap gap-2">
                  {selectedEntry.question.isWagerRound && (
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-800 dark:text-amber-300 inline-flex items-center gap-1">
                      <Flame className="w-3 h-3" /> Ronde Taruhan
                    </span>
                  )}
                  {selectedEntry.question.isBlitz && (
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-sky-500/15 text-sky-700 dark:text-sky-300 inline-flex items-center gap-1">
                      <Zap className="w-3 h-3" /> Ronde Blitz 2x
                    </span>
                  )}
                </div>
              )}

              <p className="font-display text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-snug break-words">
                {selectedEntry.question.question}
              </p>

              {selectedImgUrl && (
                <div className="rounded-2xl overflow-hidden border border-slate-200/80 dark:border-white/[0.1] bg-slate-100 dark:bg-slate-950/60">
                  <img
                    src={selectedImgUrl}
                    alt={`Ilustrasi soal ${selectedEntry.index + 1}`}
                    className="w-full max-h-44 object-contain mx-auto"
                  />
                </div>
              )}

              {/* Daftar Opsi / Jawaban Benar */}
              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Kunci Jawaban Benar
                </div>

                {(selectedEntry.question.type === 'MC' ||
                  selectedEntry.question.type === 'TF' ||
                  selectedEntry.question.type === 'MS') &&
                  Array.isArray(selectedEntry.question.options) && (
                    <div className="space-y-1.5">
                      {selectedEntry.question.options.map((opt, optIdx) => {
                        const isRight =
                          selectedEntry.question.type === 'MS'
                            ? Array.isArray(selectedEntry.question.answer) &&
                              selectedEntry.question.answer.includes(optIdx)
                            : selectedEntry.question.answer === optIdx;
                        const letter = ['A', 'B', 'C', 'D', 'E', 'F'][optIdx] || String(optIdx + 1);
                        return (
                          <div
                            key={optIdx}
                            className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 ${
                              isRight
                                ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-900 dark:text-emerald-200'
                                : 'bg-white/60 dark:bg-white/[0.03] border-slate-200/70 dark:border-white/[0.07] text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            <span className="min-w-0 break-words">
                              <strong className="font-mono-num mr-1.5">
                                {letter}.
                              </strong>
                              {opt}
                            </span>
                            {isRight && (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                {(selectedEntry.question.type === 'TEXT' ||
                  selectedEntry.question.type === 'ORDER' ||
                  selectedEntry.question.type === 'MATCH') && (
                  <div className="rounded-2xl bg-emerald-500/12 border border-emerald-500/45 p-3.5 space-y-1.5">
                    {selectedAnswerDetails.detailItems.length > 0 ? (
                      selectedAnswerDetails.detailItems.map((line, i) => (
                        <div
                          key={i}
                          className="text-xs font-bold text-emerald-900 dark:text-emerald-200 flex items-start gap-2"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                          <span className="break-words">{line}</span>
                        </div>
                      ))
                    ) : (
                      <div className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                        {selectedAnswerDetails.answerText || '—'}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {selectedEntry.question.hint && (
                <div className="rounded-2xl bg-amber-500/10 border border-amber-400/35 p-3 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                  <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-300 shrink-0 mt-0.5" />
                  <div>
                    <strong className="block text-[11px] uppercase tracking-wider">
                      Petunjuk Peserta
                    </strong>
                    <span className="leading-relaxed">
                      {selectedEntry.question.hint}
                    </span>
                  </div>
                </div>
              )}

              {selectedAnswerDetails.explanation && (
                <div className="rounded-2xl bg-white/70 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/[0.08] p-3.5 text-xs text-slate-700 dark:text-slate-300">
                  <strong className="block text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                    Pembahasan
                  </strong>
                  <p className="leading-relaxed">
                    {selectedAnswerDetails.explanation}
                  </p>
                </div>
              )}

              {/* Aksi Cepat Panel Inspector */}
              <div className="pt-2 border-t border-slate-200/70 dark:border-white/[0.08] flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="admin-inspector-edit-btn"
                  onClick={() => {
                    playPopClickFx();
                    onOpenEditModal(selectedEntry.index);
                  }}
                  className="flex-1 arcade-btn bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 text-slate-950 font-extrabold text-xs py-2.5 px-4 rounded-full inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Pencil className="w-3.5 h-3.5" /> Edit Soal Ini
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playPopClickFx();
                    onDuplicateQuestion(selectedEntry.index);
                  }}
                  className="bg-white/85 hover:bg-white dark:bg-white/[0.07] dark:hover:bg-white/[0.14] text-sky-700 dark:text-sky-300 border border-slate-200/80 dark:border-white/[0.12] font-bold text-xs py-2.5 px-3.5 rounded-full inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" /> Duplikat
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playPopClickFx();
                    onRequestDeleteQuestion(selectedEntry.index);
                  }}
                  aria-label={`Hapus soal ${selectedEntry.index + 1} dari pratinjau`}
                  className="bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/15 dark:hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-500/30 font-bold text-xs py-2.5 px-3.5 rounded-full inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="glass-tile rounded-3xl p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              Pilih soal di sebelah kiri untuk melihat pratinjau &amp; kunci jawabannya.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
