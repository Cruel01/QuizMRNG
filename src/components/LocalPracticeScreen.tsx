import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  DoorOpen,
  Eye,
  EyeOff,
  KeyRound,
  Lightbulb,
  Loader2,
  Play,
  RefreshCw,
  Search,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import {
  buildCustomPracticeDeck,
  filterQuestionsForAdmin,
  getDynamicCategoryStats,
  getQuestionAnswerKeyDetails,
  normalizeRoomThemeColor,
  sanitizeRoomCode,
} from '../quiz/engine';
import { fetchRoomPracticeDataOnce } from '../quiz/firebaseSync';
import { DEFAULT_QUESTIONS } from '../quiz/questions';
import { playPopClickFx } from '../quiz/soundFx';
import type {
  CompletedClassSummary,
  GameplayMode,
  OwnedRoom,
  Question,
  RecentRoomEntry,
} from '../quiz/types';

export interface PracticeClassSource {
  roomCode: string;
  displayRoom: string;
  title: string;
  themeColor?: string;
  gameplayMode?: GameplayMode;
  badgeText: string;
}

interface LocalPracticeScreenProps {
  activeRoomCode: string;
  activeRoomTitle?: string;
  activeRoomThemeColor?: string;
  activeRoomQuestions: Question[];
  ownedRooms: OwnedRoom[];
  recentRooms: RecentRoomEntry[];
  completedClasses: CompletedClassSummary[];
  initialTargetRoomCode?: string | null;
  onStartLocalPractice: (params: {
    roomCode: string;
    roomLabel: string;
    questions: Question[];
    untimed: boolean;
  }) => void;
  onBack: () => void;
  onNotify: (msg: string, tone?: 'default' | 'success') => void;
}

const TYPE_OPTIONS: Array<{ id: string; label: string }> = [
  { id: 'ALL', label: 'Semua' },
  { id: 'MC', label: 'Pilihan Ganda' },
  { id: 'TF', label: 'Benar/Salah' },
  { id: 'MS', label: 'Multi-Pilih' },
  { id: 'TEXT', label: 'Isian' },
  { id: 'ORDER', label: 'Urutan' },
  { id: 'MATCH', label: 'Pasangan' },
];

export const LocalPracticeScreen: React.FC<LocalPracticeScreenProps> = ({
  activeRoomCode,
  activeRoomTitle,
  activeRoomThemeColor,
  activeRoomQuestions,
  ownedRooms,
  recentRooms,
  completedClasses,
  initialTargetRoomCode,
  onStartLocalPractice,
  onBack,
  onNotify,
}) => {
  const normalizedActiveRoom = useMemo(() => {
    const clean = sanitizeRoomCode(activeRoomCode || '');
    return clean === 'UMUM' || clean === 'DEFAULT' ? '' : clean;
  }, [activeRoomCode]);

  const classSources = useMemo<PracticeClassSource[]>(() => {
    const map = new Map<string, PracticeClassSource>();

    const upsert = (entry: PracticeClassSource) => {
      const clean = sanitizeRoomCode(entry.roomCode || '');
      const key = clean === 'UMUM' || clean === 'DEFAULT' ? '' : clean;
      if (!map.has(key)) {
        map.set(key, {
          ...entry,
          roomCode: key,
          displayRoom: key ? `#${key}` : '#UMUM',
        });
      }
    };

    upsert({
      roomCode: normalizedActiveRoom,
      displayRoom: normalizedActiveRoom ? `#${normalizedActiveRoom}` : '#UMUM',
      title:
        activeRoomTitle ||
        (normalizedActiveRoom
          ? `Kelas #${normalizedActiveRoom}`
          : 'Ruang Publik Nusantara'),
      themeColor: activeRoomThemeColor,
      badgeText: 'Ruang Aktif',
    });

    upsert({
      roomCode: '',
      displayRoom: '#UMUM',
      title: 'Ruang Publik Nusantara (Default 30 Soal)',
      badgeText: 'Publik',
    });

    for (const r of ownedRooms) {
      upsert({
        roomCode: r.roomCode,
        displayRoom: `#${r.roomCode}`,
        title: r.title,
        themeColor: r.themeColor,
        gameplayMode: r.gameplayMode,
        badgeText: 'Kelas Saya',
      });
    }

    for (const r of recentRooms) {
      upsert({
        roomCode: r.roomCode,
        displayRoom: r.displayRoom,
        title: r.title || (r.roomCode ? `Kelas #${r.roomCode}` : 'Ruang Publik Nusantara'),
        themeColor: r.themeColor,
        gameplayMode: r.gameplayMode,
        badgeText: 'Terakhir',
      });
    }

    for (const c of completedClasses) {
      upsert({
        roomCode: c.roomCode,
        displayRoom: c.displayRoom,
        title: c.roomCode ? `Arsip #${c.roomCode}` : 'Arsip Ruang Umum',
        gameplayMode: c.gameplayMode,
        badgeText: 'Galeri',
      });
    }

    return Array.from(map.values());
  }, [
    activeRoomThemeColor,
    activeRoomTitle,
    completedClasses,
    normalizedActiveRoom,
    ownedRooms,
    recentRooms,
  ]);

  const [selectedRoomCode, setSelectedRoomCode] = useState<string>(() => {
    if (initialTargetRoomCode !== undefined && initialTargetRoomCode !== null) {
      const clean = sanitizeRoomCode(initialTargetRoomCode);
      return clean === 'UMUM' || clean === 'DEFAULT' ? '' : clean;
    }
    return normalizedActiveRoom;
  });
  const [selectedRoomLabel, setSelectedRoomLabel] = useState<string>(() => {
    if (initialTargetRoomCode !== undefined && initialTargetRoomCode !== null) {
      const clean = sanitizeRoomCode(initialTargetRoomCode);
      return clean && clean !== 'UMUM' && clean !== 'DEFAULT' ? `#${clean}` : '#UMUM';
    }
    return normalizedActiveRoom ? `#${normalizedActiveRoom}` : '#UMUM';
  });
  const [selectedRoomTitle, setSelectedRoomTitle] = useState<string>(() => {
    return (
      activeRoomTitle ||
      (normalizedActiveRoom
        ? `Kelas #${normalizedActiveRoom}`
        : 'Ruang Publik Nusantara')
    );
  });
  const [practiceQuestions, setPracticeQuestions] = useState<Question[]>(() =>
    activeRoomQuestions.length > 0 ? activeRoomQuestions : DEFAULT_QUESTIONS
  );
  const [loadingRoom, setLoadingRoom] = useState(false);
  const [customRoomInput, setCustomRoomInput] = useState('');
  const [loadedExtraSource, setLoadedExtraSource] = useState<PracticeClassSource | null>(
    null
  );

  // Question selection & Answer key reveal state
  const [selectedIndices, setSelectedIndices] = useState<number[]>(() =>
    (activeRoomQuestions.length > 0 ? activeRoomQuestions : DEFAULT_QUESTIONS).map(
      (_, i) => i
    )
  );
  const [revealedKeySet, setRevealedKeySet] = useState<Set<number>>(new Set());
  const [revealAllKeys, setRevealAllKeys] = useState(false);

  // Filters & practice options
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [shuffleDeck, setShuffleDeck] = useState(false);
  const [untimedPractice, setUntimedPractice] = useState(true);

  const loadRoomForPractice = async (targetRaw: string, customTitle?: string) => {
    const clean = sanitizeRoomCode(targetRaw || '');
    const normalized = clean === 'UMUM' || clean === 'DEFAULT' ? '' : clean;
    const displayLabel = normalized ? `#${normalized}` : '#UMUM';

    setSelectedRoomCode(normalized);
    setSelectedRoomLabel(displayLabel);
    setCategoryFilter('ALL');
    setTypeFilter('ALL');
    setSearchQuery('');
    setRevealedKeySet(new Set());
    setRevealAllKeys(false);

    if (normalized === normalizedActiveRoom && activeRoomQuestions.length > 0) {
      setPracticeQuestions(activeRoomQuestions);
      setSelectedIndices(activeRoomQuestions.map((_, i) => i));
      setSelectedRoomTitle(
        customTitle ||
          activeRoomTitle ||
          (normalized ? `Kelas #${normalized}` : 'Ruang Publik Nusantara')
      );
      return;
    }

    setLoadingRoom(true);
    try {
      const bundle = await fetchRoomPracticeDataOnce(normalized);
      const loadedList =
        bundle.questions.length > 0 ? bundle.questions : DEFAULT_QUESTIONS;
      setPracticeQuestions(loadedList);
      setSelectedIndices(loadedList.map((_, i) => i));
      setSelectedRoomTitle(customTitle || bundle.title);

      const existsInList = classSources.some((c) => c.roomCode === normalized);
      if (!existsInList && normalized) {
        setLoadedExtraSource({
          roomCode: normalized,
          displayRoom: `#${normalized}`,
          title: customTitle || bundle.title,
          themeColor: bundle.themeColor,
          gameplayMode: bundle.gameplayMode,
          badgeText: 'Dimuat',
        });
      }
      onNotify(
        bundle.source === 'cloud'
          ? `Memuat ${loadedList.length} soal dari kelas ${displayLabel} untuk latihan lokal.`
          : `Memuat ${loadedList.length} soal bawaan untuk kelas ${displayLabel}.`,
        'success'
      );
    } finally {
      setLoadingRoom(false);
    }
  };

  useEffect(() => {
    if (initialTargetRoomCode !== undefined && initialTargetRoomCode !== null) {
      const clean = sanitizeRoomCode(initialTargetRoomCode);
      const normalized = clean === 'UMUM' || clean === 'DEFAULT' ? '' : clean;
      if (normalized !== normalizedActiveRoom) {
        void loadRoomForPractice(normalized);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTargetRoomCode]);

  const categories = useMemo(
    () => getDynamicCategoryStats(practiceQuestions),
    [practiceQuestions]
  );

  const filteredQuestions = useMemo(
    () =>
      filterQuestionsForAdmin(
        practiceQuestions,
        searchQuery,
        categoryFilter,
        typeFilter
      ),
    [practiceQuestions, searchQuery, categoryFilter, typeFilter]
  );

  const selectedSet = useMemo(() => new Set(selectedIndices), [selectedIndices]);

  const visibleSources = useMemo(() => {
    if (!loadedExtraSource) return classSources;
    if (classSources.some((c) => c.roomCode === loadedExtraSource.roomCode)) {
      return classSources;
    }
    return [loadedExtraSource, ...classSources];
  }, [classSources, loadedExtraSource]);

  const toggleQuestionIndex = (idx: number) => {
    setSelectedIndices((prev) =>
      prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx].sort((a, b) => a - b)
    );
  };

  const handleSelectAllFiltered = () => {
    playPopClickFx();
    const filteredIndices = filteredQuestions.map((f) => f.index);
    setSelectedIndices((prev) => {
      const next = new Set(prev);
      filteredIndices.forEach((i) => next.add(i));
      return Array.from(next).sort((a, b) => a - b);
    });
  };

  const handleClearSelection = () => {
    playPopClickFx();
    setSelectedIndices([]);
  };

  const handlePickRandomTen = () => {
    playPopClickFx();
    const pool = filteredQuestions.map((f) => f.index);
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    setSelectedIndices(shuffled.slice(0, Math.min(10, shuffled.length)).sort((a, b) => a - b));
  };

  const toggleRevealKey = (idx: number) => {
    playPopClickFx();
    setRevealedKeySet((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const handleToggleAllKeys = () => {
    playPopClickFx();
    const nextState = !revealAllKeys;
    setRevealAllKeys(nextState);
    if (!nextState) {
      setRevealedKeySet(new Set());
    }
  };

  const handleCustomRoomLoad = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = sanitizeRoomCode(customRoomInput);
    if (!clean) {
      onNotify('Masukkan kode kelas terlebih dahulu, misalnya IPA8A.');
      return;
    }
    playPopClickFx();
    setCustomRoomInput('');
    void loadRoomForPractice(clean);
  };

  const handleLaunchPractice = () => {
    const deck = buildCustomPracticeDeck(
      practiceQuestions,
      selectedIndices,
      shuffleDeck
    );
    if (deck.length === 0) {
      onNotify('Pilih minimal 1 soal untuk memulai latihan lokal.');
      return;
    }
    playPopClickFx();
    onStartLocalPractice({
      roomCode: selectedRoomCode,
      roomLabel: `${selectedRoomLabel} · ${selectedRoomTitle}`,
      questions: deck,
      untimed: untimedPractice,
    });
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      aria-label="Latihan Mandiri Lokal"
      data-testid="local-practice-screen"
      className="py-2 sm:py-4 pb-24 space-y-6 transition-colors"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200/70 dark:border-white/[0.08] pb-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
            <BookOpen className="w-4 h-4" />
            <span>Mode Latihan Mandiri · 100% Lokal</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Pilih Kelas, Soal &amp; Kunci Jawaban
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
            Kerjakan soal dari kelas mana saja secara mandiri tanpa memengaruhi papan peringkat kelas, bebas memilih butir soal, dan pelajari kunci jawabannya.
          </p>
        </div>

        <button
          type="button"
          data-testid="local-practice-back-btn"
          onClick={() => {
            playPopClickFx();
            onBack();
          }}
          className="self-start sm:self-auto px-4 py-2 rounded-full border border-slate-200/80 dark:border-white/[0.14] hover:border-emerald-400/60 text-xs font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Beranda</span>
        </button>
      </div>

      {/* Step 1: Pilih Kelas Sumber Soal */}
      <div className="space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <DoorOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>1. Pilih Kelas Sumber Soal</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Aktif: <strong className="text-slate-900 dark:text-white">{selectedRoomLabel}</strong> · {selectedRoomTitle} ({practiceQuestions.length} soal)
            </p>
          </div>

          <form onSubmit={handleCustomRoomLoad} className="flex items-center gap-2">
            <input
              type="text"
              aria-label="Masukkan kode kelas untuk latihan lokal"
              data-testid="practice-custom-room-input"
              maxLength={20}
              value={customRoomInput}
              onChange={(e) => setCustomRoomInput(e.target.value.toUpperCase())}
              placeholder="Kode kelas lain (mis. IPA8A)..."
              className="w-48 sm:w-56 px-3.5 py-2 rounded-full bg-white/80 dark:bg-white/[0.05] border border-slate-200/90 dark:border-white/[0.12] text-xs font-mono-num font-bold uppercase text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              data-testid="practice-load-room-btn"
              disabled={loadingRoom}
              className="px-4 py-2 rounded-full bg-sky-600 hover:bg-sky-700 dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              {loadingRoom ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              <span>Muat Soal</span>
            </button>
          </form>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {visibleSources.slice(0, 8).map((src) => {
            const isActive = src.roomCode === selectedRoomCode;
            const dotColor = normalizeRoomThemeColor(src.themeColor);
            return (
              <button
                key={src.roomCode || 'UMUM'}
                type="button"
                data-testid={`practice-source-${src.roomCode || 'UMUM'}`}
                onClick={() => {
                  playPopClickFx();
                  void loadRoomForPractice(src.roomCode, src.title);
                }}
                className={`text-left rounded-2xl px-3.5 py-3 border transition-all cursor-pointer ${
                  isActive
                    ? 'bg-emerald-500/12 dark:bg-emerald-400/15 border-emerald-500 dark:border-emerald-400 shadow-sm'
                    : 'glass-tile hover:border-emerald-400/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                  <span className="inline-flex items-center gap-1.5 font-mono-num text-emerald-700 dark:text-emerald-300">
                    {dotColor && (
                      <span
                        aria-hidden="true"
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: dotColor }}
                      />
                    )}
                    {src.displayRoom}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {src.badgeText}
                  </span>
                </div>
                <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate mt-1">
                  {src.title}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 2: Filter, Pilih Soal & Kunci Jawaban */}
      <div className="space-y-4 pt-2 border-t border-slate-200/70 dark:border-white/[0.08]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-300" />
              <span>
                2. Pilih Soal yang Dikerjakan ({selectedIndices.length}/
                {practiceQuestions.length} dipilih)
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Centang soal mana saja yang ingin dilatih, atau buka Kunci Jawaban sebelum memulai.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="practice-select-all-btn"
              onClick={handleSelectAllFiltered}
              className="px-3.5 py-1.5 rounded-full bg-white/80 dark:bg-white/[0.06] border border-slate-200/90 dark:border-white/[0.12] hover:border-emerald-400/60 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer whitespace-nowrap"
            >
              Pilih Semua ({filteredQuestions.length})
            </button>
            <button
              type="button"
              data-testid="practice-pick-10-btn"
              onClick={handlePickRandomTen}
              className="px-3.5 py-1.5 rounded-full bg-white/80 dark:bg-white/[0.06] border border-slate-200/90 dark:border-white/[0.12] hover:border-sky-400/60 text-xs font-bold text-sky-700 dark:text-sky-300 cursor-pointer whitespace-nowrap"
            >
              Acak 10 Soal
            </button>
            <button
              type="button"
              data-testid="practice-clear-selection-btn"
              onClick={handleClearSelection}
              className="px-3.5 py-1.5 rounded-full bg-white/80 dark:bg-white/[0.06] border border-slate-200/90 dark:border-white/[0.12] hover:border-rose-400/60 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer whitespace-nowrap"
            >
              Kosongkan
            </button>
            <button
              type="button"
              data-testid="practice-toggle-all-keys"
              onClick={handleToggleAllKeys}
              className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap border transition-colors ${
                revealAllKeys
                  ? 'bg-emerald-500 text-slate-950 border-emerald-500'
                  : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
              }`}
            >
              {revealAllKeys ? (
                <EyeOff className="w-3.5 h-3.5" />
              ) : (
                <Eye className="w-3.5 h-3.5" />
              )}
              <span>
                {revealAllKeys ? 'Sembunyikan Semua Kunci' : 'Tampilkan Semua Kunci'}
              </span>
            </button>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          <div className="sm:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              aria-label="Cari soal latihan"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari teks pertanyaan atau kategori..."
              className="w-full pl-9 pr-3 py-2 rounded-full bg-white/80 dark:bg-white/[0.05] border border-slate-200/90 dark:border-white/[0.12] text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div className="sm:col-span-4">
            <select
              aria-label="Filter kategori latihan"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full px-3.5 py-2 rounded-full bg-white/80 dark:bg-white/[0.05] border border-slate-200/90 dark:border-white/[0.12] text-xs font-semibold text-slate-900 dark:text-white dark:[&>option]:bg-[#0c1229] dark:[&>option]:text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="ALL">Semua Kategori ({practiceQuestions.length})</option>
              {categories.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label} ({c.count})
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-3">
            <select
              aria-label="Filter tipe soal latihan"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full px-3.5 py-2 rounded-full bg-white/80 dark:bg-white/[0.05] border border-slate-200/90 dark:border-white/[0.12] text-xs font-semibold text-slate-900 dark:text-white dark:[&>option]:bg-[#0c1229] dark:[&>option]:text-white focus:outline-none focus:border-emerald-500"
            >
              {TYPE_OPTIONS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Practice Mode Toggles */}
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-200 font-semibold">
            <input
              type="checkbox"
              checked={untimedPractice}
              onChange={(e) => setUntimedPractice(e.target.checked)}
              className="accent-emerald-500 w-4 h-4 rounded cursor-pointer"
            />
            <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Tanpa Batas Waktu (Santai)</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-200 font-semibold">
            <input
              type="checkbox"
              checked={shuffleDeck}
              onChange={(e) => setShuffleDeck(e.target.checked)}
              className="accent-emerald-500 w-4 h-4 rounded cursor-pointer"
            />
            <Shuffle className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
            <span>Acak Urutan Soal</span>
          </label>
        </div>

        {/* Questions Checklist + Kunci Jawaban */}
        {loadingRoom ? (
          <div className="py-14 flex flex-col items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
            <span>Memuat daftar soal kelas {selectedRoomLabel}...</span>
          </div>
        ) : filteredQuestions.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
            Tidak ada soal yang cocok dengan filter pencarian.
          </div>
        ) : (
          <div className="space-y-2.5 max-h-[34rem] overflow-y-auto pr-1">
            {filteredQuestions.map(({ question: q, index: idx }) => {
              const isSelected = selectedSet.has(idx);
              const isKeyVisible = revealAllKeys || revealedKeySet.has(idx);
              const keyDetails = isKeyVisible ? getQuestionAnswerKeyDetails(q) : null;

              return (
                <div
                  key={q.id || idx}
                  data-testid={`practice-q-row-${idx}`}
                  className={`rounded-2xl border p-3.5 sm:p-4 transition-colors ${
                    isSelected
                      ? 'bg-emerald-500/[0.06] dark:bg-emerald-400/[0.07] border-emerald-500/40 dark:border-emerald-400/35'
                      : 'bg-white/60 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/[0.08]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={isSelected}
                        aria-label={`Pilih soal nomor ${idx + 1}`}
                        data-testid={`practice-q-check-${idx}`}
                        onClick={() => {
                          playPopClickFx();
                          toggleQuestionIndex(idx);
                        }}
                        className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                            : 'bg-white dark:bg-white/[0.05] border-slate-300 dark:border-white/20 text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-bold mb-1">
                          <span className="font-mono-num text-slate-900 dark:text-white">
                            #{idx + 1}
                          </span>
                          <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-emerald-700 dark:text-emerald-300">
                            {q.category}
                          </span>
                          <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-mono-num text-slate-500 dark:text-slate-400">
                            {q.type} ({q.time}d)
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                          {q.question}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      data-testid={`practice-reveal-key-${idx}`}
                      onClick={() => toggleRevealKey(idx)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap transition-colors ${
                        isKeyVisible
                          ? 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-200'
                          : 'bg-slate-900/[0.04] hover:bg-emerald-500/10 dark:bg-white/[0.06] dark:hover:bg-emerald-400/15 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>{isKeyVisible ? 'Tutup Kunci' : 'Lihat Kunci'}</span>
                    </button>
                  </div>

                  <AnimatePresence>
                    {isKeyVisible && keyDetails && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.16 }}
                        data-testid={`practice-key-panel-${idx}`}
                        className="mt-3 ml-8 rounded-xl bg-emerald-500/10 dark:bg-emerald-400/10 border border-emerald-500/25 px-3.5 py-2.5 space-y-1.5 overflow-hidden"
                      >
                        <div className="flex items-start gap-2 text-xs font-extrabold text-emerald-800 dark:text-emerald-200">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                          <span>Kunci: {keyDetails.answerText}</span>
                        </div>
                        {keyDetails.detailItems.length > 1 && (
                          <ul className="text-[11px] text-slate-700 dark:text-slate-200 pl-6 list-disc space-y-0.5">
                            {keyDetails.detailItems.map((line, lineIdx) => (
                              <li key={lineIdx}>{line}</li>
                            ))}
                          </ul>
                        )}
                        {q.hint && (
                          <div className="text-[11px] text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                            <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                            <span>Petunjuk: {q.hint}</span>
                          </div>
                        )}
                        {keyDetails.explanation && (
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed pt-1 border-t border-emerald-500/15">
                            {keyDetails.explanation}
                          </p>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Floating Bottom Action Bar */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-4xl z-30">
        <div className="bg-white/95 dark:bg-[#0D132E]/95 border border-slate-200/90 dark:border-white/[0.14] rounded-2xl sm:rounded-full px-4 py-3 sm:px-6 shadow-2xl backdrop-blur-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2 min-w-0">
            <span className="font-mono-num font-extrabold text-emerald-700 dark:text-emerald-300 shrink-0">
              {selectedIndices.length} Soal Dipilih
            </span>
            <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="truncate">
              {selectedRoomLabel} · {untimedPractice ? 'Santai Tanpa Timer' : 'Dengan Timer Soal'}
            </span>
          </div>

          <button
            type="button"
            data-testid="start-local-practice-btn"
            disabled={selectedIndices.length === 0 || loadingRoom}
            onClick={handleLaunchPractice}
            className="arcade-btn bg-gradient-to-r from-lime-400 via-emerald-400 to-teal-400 hover:from-lime-300 hover:via-emerald-300 hover:to-teal-300 disabled:from-slate-200 disabled:to-slate-200 dark:disabled:from-white/10 dark:disabled:to-white/10 disabled:text-slate-400 text-slate-950 font-extrabold text-xs sm:text-sm px-6 py-2.5 rounded-full inline-flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Mulai Latihan Lokal ({selectedIndices.length})</span>
          </button>
        </div>
      </div>
    </motion.section>
  );
};
