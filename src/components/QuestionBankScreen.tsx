import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Copy,
  CopyPlus,
  DoorOpen,
  Download,
  Edit3,
  FileSpreadsheet,
  Globe,
  Loader2,
  LogIn,
  Plus,
  Search,
  Share2,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  cloneSharedPackToPersonalPack,
  duplicateQuestionPack,
  filterQuestionPacks,
  getCorrectAnswerDisplay,
  sanitizeImageUrl,
  sanitizeShareCode,
} from '../quiz/engine';
import {
  buildQuestionCsvTemplate,
  exportQuestionsToCsv,
  parseQuestionsImport,
} from '../quiz/questionImport';
import { BONUS_INTERACTIVE_QUESTIONS, DEFAULT_QUESTIONS } from '../quiz/questions';
import { playPopClickFx } from '../quiz/soundFx';
import type {
  AuthUserProfile,
  OwnedRoom,
  Question,
  QuestionMatchPair,
  QuestionPack,
  QuestionType,
  SharedQuestionPack,
} from '../quiz/types';

interface QuestionBankScreenProps {
  authUser: AuthUserProfile | null;
  questionPacks: QuestionPack[];
  ownedRooms: OwnedRoom[];
  onOpenLogin: () => void;
  onSavePack: (
    packInput: Omit<
      QuestionPack,
      'id' | 'ownerUid' | 'createdAt' | 'updatedAt' | 'questionCount'
    > & { id?: string; createdAt?: number },
    authorName?: string
  ) => Promise<QuestionPack | null>;
  onDeletePack: (pack: QuestionPack) => Promise<boolean>;
  onToggleSharePack: (
    pack: QuestionPack,
    enable: boolean,
    authorName: string
  ) => Promise<QuestionPack | null>;
  onFetchSharedPack: (shareCode: string) => Promise<SharedQuestionPack | null>;
  onApplyPackToRoom: (roomCode: string, items: Question[]) => Promise<boolean>;
  onNavigateToClasses: () => void;
  onNotify: (msg: string) => void;
}

export const QuestionBankScreen: React.FC<QuestionBankScreenProps> = ({
  authUser,
  questionPacks,
  ownedRooms,
  onOpenLogin,
  onSavePack,
  onDeletePack,
  onToggleSharePack,
  onFetchSharedPack,
  onApplyPackToRoom,
  onNavigateToClasses,
  onNotify,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPackId, setSelectedPackId] = useState<string | null>(null);

  // Cross-account share lookup
  const [shareLookupInput, setShareLookupInput] = useState('');
  const [lookingUpShare, setLookingUpShare] = useState(false);
  const [shareLookupError, setShareLookupError] = useState('');
  const [sharedPreview, setSharedPreview] = useState<SharedQuestionPack | null>(
    null
  );
  const [cloningShared, setCloningShared] = useState(false);

  // Create Pack Modal
  const [createPackOpen, setCreatePackOpen] = useState(false);
  const [packTitleDraft, setPackTitleDraft] = useState('');
  const [packCategoryDraft, setPackCategoryDraft] = useState('');
  const [packDescDraft, setPackDescDraft] = useState('');
  const [packSeedMode, setPackSeedMode] = useState<'starter' | 'default30'>(
    'starter'
  );
  const [savingPack, setSavingPack] = useState(false);

  // Apply Pack to Room Modal
  const [applyTargetPack, setApplyTargetPack] = useState<QuestionPack | null>(
    null
  );
  const [selectedRoomForApply, setSelectedRoomForApply] = useState('');
  const [applyingPack, setApplyingPack] = useState(false);

  // Delete Pack Confirmation
  const [pendingDeletePack, setPendingDeletePack] =
    useState<QuestionPack | null>(null);
  const [deletingPack, setDeletingPack] = useState(false);
  const [copiedShareCodeId, setCopiedShareCodeId] = useState<string | null>(
    null
  );

  // Pack Detail: Question CRUD + CSV Import
  const [detailTitleDraft, setDetailTitleDraft] = useState('');
  const [detailCatDraft, setDetailCatDraft] = useState('');
  const [detailDescDraft, setDetailDescDraft] = useState('');
  const [questionSearch, setQuestionSearch] = useState('');
  const [questionModalOpen, setQuestionModalOpen] = useState(false);
  const [editQIdx, setEditQIdx] = useState(-1);
  const [qCategory, setQCategory] = useState('Wawasan Nusantara');
  const [qType, setQType] = useState<QuestionType>('MC');
  const [qTime, setQTime] = useState(25);
  const [qText, setQText] = useState('');
  const [qImageUrl, setQImageUrl] = useState('');
  const [qOpts, setQOpts] = useState(['', '', '', '']);
  const [qAnswerMc, setQAnswerMc] = useState(0);
  const [qAnswerTf, setQAnswerTf] = useState(0);
  const [qAnswerMs, setQAnswerMs] = useState<number[]>([]);
  const [qAnswerText, setQAnswerText] = useState('');
  const [qOrderText, setQOrderText] = useState('');
  const [qMatchText, setQMatchText] = useState('');
  const [qHint, setQHint] = useState('');
  const [qIsWager, setQIsWager] = useState(false);
  const [qIsBlitz, setQIsBlitz] = useState(false);
  const [qExplanation, setQExplanation] = useState('');
  const [qError, setQError] = useState('');

  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');

  const filteredPacks = useMemo(
    () => filterQuestionPacks(questionPacks, searchQuery),
    [questionPacks, searchQuery]
  );

  const activePack = useMemo(
    () => questionPacks.find((p) => p.id === selectedPackId) || null,
    [questionPacks, selectedPackId]
  );

  const importPreview = useMemo(
    () => parseQuestionsImport(importText),
    [importText]
  );

  const openPackDetail = (pack: QuestionPack) => {
    setSelectedPackId(pack.id);
    setDetailTitleDraft(pack.title);
    setDetailCatDraft(pack.categoryTag || '');
    setDetailDescDraft(pack.description || '');
    setQuestionSearch('');
  };

  const handleLookupShared = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = sanitizeShareCode(shareLookupInput);
    if (clean.length < 4) {
      setShareLookupError('Masukkan minimal 4 karakter kode paket soal.');
      return;
    }
    setLookingUpShare(true);
    setShareLookupError('');
    const found = await onFetchSharedPack(clean);
    setLookingUpShare(false);
    if (!found) {
      setSharedPreview(null);
      setShareLookupError(`Paket soal dengan kode ${clean} tidak ditemukan.`);
    } else {
      setSharedPreview(found);
    }
  };

  const handleCloneSharedPack = async () => {
    if (!authUser || !sharedPreview) return;
    setCloningShared(true);
    const cloned = cloneSharedPackToPersonalPack(sharedPreview, authUser.uid);
    const saved = await onSavePack(cloned, authUser.displayName);
    setCloningShared(false);
    if (saved) {
      setSharedPreview(null);
      setShareLookupInput('');
      onNotify(`Paket "${saved.title}" berhasil disalin ke Bank Soal Anda!`);
    } else {
      onNotify('Gagal menyalin paket soal.');
    }
  };

  const handleCreatePack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUser) return;
    const title = packTitleDraft.trim();
    if (!title) {
      onNotify('Judul paket soal wajib diisi.');
      return;
    }
    setSavingPack(true);
    const initialItems =
      packSeedMode === 'default30'
        ? DEFAULT_QUESTIONS.map((q) => ({ ...q }))
        : [
            {
              ...DEFAULT_QUESTIONS[0],
              id: `q-${Date.now()}`,
            },
          ];
    const saved = await onSavePack(
      {
        title,
        categoryTag: packCategoryDraft.trim() || undefined,
        description: packDescDraft.trim() || undefined,
        items: initialItems,
        isShared: false,
      },
      authUser.displayName
    );
    setSavingPack(false);
    if (saved) {
      setCreatePackOpen(false);
      openPackDetail(saved);
      onNotify(`Paket "${saved.title}" berhasil dibuat!`);
    } else {
      onNotify('Gagal menyimpan paket soal baru.');
    }
  };

  const handleSavePackMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUser || !activePack) return;
    const title = detailTitleDraft.trim();
    if (!title) {
      onNotify('Judul paket soal wajib diisi.');
      return;
    }
    const saved = await onSavePack(
      {
        ...activePack,
        title,
        categoryTag: detailCatDraft.trim() || undefined,
        description: detailDescDraft.trim() || undefined,
      },
      authUser.displayName
    );
    if (saved) {
      onNotify('Informasi paket soal diperbarui!');
    }
  };

  const openQuestionEditor = (idx: number) => {
    setEditQIdx(idx);
    setQError('');
    if (idx >= 0 && activePack?.items[idx]) {
      const q = activePack.items[idx];
      setQCategory(q.category || 'Wawasan Nusantara');
      setQType(q.type);
      setQTime(q.time || 25);
      setQText(q.question || '');
      setQImageUrl(q.imageUrl || '');
      setQExplanation(q.explanation || '');
      if (q.type === 'MC' || q.type === 'MS') {
        const opts = q.options || [];
        setQOpts([opts[0] || '', opts[1] || '', opts[2] || '', opts[3] || '']);
      } else {
        setQOpts(['', '', '', '']);
      }
      setQAnswerMc(typeof q.answer === 'number' ? q.answer : 0);
      setQAnswerTf(typeof q.answer === 'number' ? q.answer : 0);
      setQAnswerMs(Array.isArray(q.answer) ? q.answer : []);
      setQAnswerText(
        Array.isArray(q.acceptedAnswers) ? q.acceptedAnswers.join('; ') : ''
      );
      setQOrderText(
        Array.isArray(q.orderItems) ? q.orderItems.join('\n') : ''
      );
      setQMatchText(
        Array.isArray(q.matchPairs)
          ? q.matchPairs.map((p) => `${p.left} => ${p.right}`).join('\n')
          : ''
      );
      setQHint(q.hint || '');
      setQIsWager(Boolean(q.isWagerRound));
      setQIsBlitz(Boolean(q.isBlitz));
    } else {
      setQCategory(activePack?.categoryTag || 'Wawasan Nusantara');
      setQType('MC');
      setQTime(25);
      setQText('');
      setQImageUrl('');
      setQOpts(['', '', '', '']);
      setQAnswerMc(0);
      setQAnswerTf(0);
      setQAnswerMs([]);
      setQAnswerText('');
      setQOrderText('');
      setQMatchText('');
      setQHint('');
      setQIsWager(false);
      setQIsBlitz(false);
      setQExplanation('');
    }
    setQuestionModalOpen(true);
  };

  const handleSaveQuestionInPack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUser || !activePack) return;
    const questionText = qText.trim();
    if (!questionText) {
      setQError('Teks pertanyaan wajib diisi.');
      return;
    }
    const cleanImg = sanitizeImageUrl(qImageUrl);
    if (qImageUrl.trim() && !cleanImg) {
      setQError('URL gambar harus diawali https://, http://, atau /');
      return;
    }

    const base: Question = {
      id:
        editQIdx >= 0 && activePack.items[editQIdx]?.id
          ? activePack.items[editQIdx].id
          : `q-${Date.now().toString(36)}`,
      category: qCategory.trim() || 'Umum',
      type: qType,
      time: Math.max(10, Math.min(120, Number(qTime) || 25)),
      question: questionText,
      imageUrl: cleanImg || undefined,
      hint: qHint.trim() || undefined,
      isWagerRound: qIsWager || undefined,
      isBlitz: qIsBlitz || undefined,
      explanation: qExplanation.trim() || 'Pembahasan belum diisi.',
    };

    if (qType === 'MC' || qType === 'MS') {
      const trimmedOpts = qOpts.map((o) => o.trim());
      if (trimmedOpts.some((o) => !o)) {
        setQError('Keempat opsi jawaban A–D wajib diisi.');
        return;
      }
      base.options = trimmedOpts;
      if (qType === 'MC') {
        base.answer = qAnswerMc;
      } else {
        if (qAnswerMs.length === 0) {
          setQError('Pilih minimal 1 jawaban benar untuk tipe Banyak Jawaban.');
          return;
        }
        base.answer = [...qAnswerMs].sort((a, b) => a - b);
      }
    } else if (qType === 'TF') {
      base.options = ['Benar (True)', 'Salah (False)'];
      base.answer = qAnswerTf;
    } else if (qType === 'ORDER') {
      const items = qOrderText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      if (items.length < 3 || items.length > 6) {
        setQError('Masukkan 3 hingga 6 item urutan (1 baris per item).');
        return;
      }
      base.orderItems = items;
    } else if (qType === 'MATCH') {
      const pairs: QuestionMatchPair[] = qMatchText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const parts = line.split(/=>|\|/);
          return {
            left: (parts[0] || '').trim(),
            right: (parts.slice(1).join(' ') || '').trim(),
          };
        })
        .filter((p) => p.left && p.right);
      if (pairs.length < 3 || pairs.length > 5) {
        setQError('Masukkan 3 hingga 5 pasangan "Kiri => Kanan" (1 baris per pasang).');
        return;
      }
      base.matchPairs = pairs;
    } else {
      const accepted = qAnswerText
        .split(/[;,]/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (accepted.length === 0) {
        setQError('Masukkan minimal 1 kata kunci jawaban isian singkat.');
        return;
      }
      base.acceptedAnswers = accepted;
    }

    const nextItems = [...activePack.items];
    if (editQIdx >= 0) nextItems[editQIdx] = base;
    else nextItems.push(base);

    const saved = await onSavePack(
      { ...activePack, items: nextItems },
      authUser.displayName
    );
    if (saved) {
      setQuestionModalOpen(false);
      onNotify(
        editQIdx >= 0
          ? `Soal #${editQIdx + 1} berhasil diperbarui.`
          : 'Soal baru berhasil ditambahkan ke paket.'
      );
    }
  };

  const handleDeleteQuestionInPack = async (idx: number) => {
    if (!authUser || !activePack) return;
    if (activePack.items.length <= 1) {
      onNotify('Minimal harus tersisa 1 soal di dalam paket.');
      return;
    }
    const nextItems = activePack.items.filter((_, i) => i !== idx);
    const saved = await onSavePack(
      { ...activePack, items: nextItems },
      authUser.displayName
    );
    if (saved) {
      onNotify('Soal dihapus dari paket.');
    }
  };

  const handleImportIntoPack = async (mode: 'append' | 'replace') => {
    if (!authUser || !activePack || importPreview.questions.length === 0) return;
    const nextItems =
      mode === 'replace'
        ? importPreview.questions
        : [...activePack.items, ...importPreview.questions];
    const saved = await onSavePack(
      { ...activePack, items: nextItems },
      authUser.displayName
    );
    if (saved) {
      setImportOpen(false);
      setImportText('');
      onNotify(
        `${importPreview.questions.length} soal berhasil diimpor ke "${saved.title}"!`
      );
    }
  };

  const handleOpenApplyModal = (pack: QuestionPack) => {
    setApplyTargetPack(pack);
    setSelectedRoomForApply(ownedRooms[0]?.roomCode || '');
  };

  const handleConfirmApplyToRoom = async () => {
    if (!applyTargetPack || !selectedRoomForApply) return;
    setApplyingPack(true);
    const ok = await onApplyPackToRoom(
      selectedRoomForApply,
      applyTargetPack.items
    );
    setApplyingPack(false);
    setApplyTargetPack(null);
    if (ok) {
      onNotify(
        `Paket "${applyTargetPack.title}" (${applyTargetPack.items.length} soal) diterapkan ke kelas #${selectedRoomForApply}!`
      );
    } else {
      onNotify('Gagal menerapkan paket soal ke kelas tujuan.');
    }
  };

  if (!authUser || authUser.isAnonymous || !authUser.emailVerified) {
    return (
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        aria-label="Bank Soal Pribadi"
        data-testid="question-banks-guest-screen"
        className="bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-2xl p-6 sm:p-8 shadow-sm dark:shadow-xl text-center space-y-4"
      >
        <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-400/15 border border-amber-300 dark:border-amber-400/35 text-amber-600 dark:text-amber-300 flex items-center justify-center mx-auto">
          <BookOpen className="w-7 h-7" />
        </div>
        <div className="space-y-1.5 max-w-lg mx-auto">
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white font-display">
            Bank Soal Pribadi &amp; Berbagi Kode
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Masuk dengan akun Gmail untuk membuat koleksi paket soal pribadi,
            impor massal dari CSV/Excel, menerapkannya ke kelas mana pun dalam 1
            klik, serta bertukar paket soal antar akun lewat kode berbagi.
          </p>
        </div>
        <button
          type="button"
          data-testid="question-banks-guest-login-btn"
          onClick={() => {
            playPopClickFx();
            onOpenLogin();
          }}
          className="arcade-btn bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-950 font-extrabold text-xs sm:text-sm px-5 py-3 rounded-xl inline-flex items-center gap-2 cursor-pointer"
        >
          <LogIn className="w-4 h-4" />
          <span>Masuk dengan Gmail</span>
        </button>
      </motion.section>
    );
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      aria-label="Bank Soal Pribadi"
      data-testid="question-banks-authenticated-screen"
      className="space-y-6"
    >
      {activePack ? (
        /* Detail Editor View untuk Satu Paket Soal */
        <div className="bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-2xl p-5 sm:p-8 shadow-sm dark:shadow-xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-[#253059] pb-4">
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => setSelectedPackId(null)}
                className="text-xs font-bold text-sky-700 hover:text-sky-800 dark:text-sky-300 dark:hover:text-sky-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali ke Daftar Paket Soal</span>
              </button>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white font-display">
                {activePack.title} ({activePack.items.length} Soal)
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  playPopClickFx();
                  handleOpenApplyModal(activePack);
                }}
                className="arcade-btn bg-sky-600 hover:bg-sky-700 dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 font-extrabold text-xs px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <DoorOpen className="w-3.5 h-3.5" />
                <span>Terapkan ke Kelas</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playPopClickFx();
                  setImportOpen(true);
                }}
                className="bg-slate-50 hover:bg-slate-100 dark:bg-[#0E1430] dark:hover:bg-[#19234D] border border-slate-300 dark:border-[#253059] text-slate-700 dark:text-slate-200 font-bold text-xs px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Impor CSV</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const csv = exportQuestionsToCsv(activePack.items);
                  const blob = new Blob([csv], {
                    type: 'text/csv;charset=utf-8;',
                  });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `${activePack.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'paket-soal'}.csv`;
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  URL.revokeObjectURL(url);
                }}
                className="bg-slate-50 hover:bg-slate-100 dark:bg-[#0E1430] dark:hover:bg-[#19234D] border border-slate-300 dark:border-[#253059] text-slate-700 dark:text-slate-200 font-bold text-xs px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>Ekspor CSV</span>
              </button>

              <button
                type="button"
                onClick={async () => {
                  if (!authUser || !activePack) return;
                  playPopClickFx();
                  const existingIds = new Set(activePack.items.map((x) => x.id));
                  const toAdd = BONUS_INTERACTIVE_QUESTIONS.filter(
                    (b) => !b.id || !existingIds.has(b.id)
                  );
                  if (toAdd.length === 0) {
                    onNotify('4 soal Urutan & Pasangan sudah ada di paket ini.');
                    return;
                  }
                  const saved = await onSavePack(
                    { ...activePack, items: [...activePack.items, ...toAdd] },
                    authUser.displayName
                  );
                  if (saved) {
                    onNotify(`${toAdd.length} soal Urutan & Pasangan ditambahkan!`);
                  }
                }}
                className="bg-fuchsia-50 hover:bg-fuchsia-100 dark:bg-[#0E1430] dark:hover:bg-[#19234D] border border-fuchsia-300 dark:border-fuchsia-400/35 text-fuchsia-700 dark:text-fuchsia-300 font-bold text-xs px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>+4 Soal Urutan/Pasangan</span>
              </button>

              <button
                type="button"
                onClick={() => openQuestionEditor(-1)}
                className="arcade-btn-amber bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Tambah Soal</span>
              </button>
            </div>
          </div>

          {/* Info Metadata Paket */}
          <form
            onSubmit={handleSavePackMeta}
            className="bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
          >
            <div className="sm:col-span-4">
              <label
                htmlFor="detail-pack-title"
                className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1"
              >
                Judul Paket
              </label>
              <input
                id="detail-pack-title"
                type="text"
                maxLength={100}
                value={detailTitleDraft}
                onChange={(e) => setDetailTitleDraft(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#131A3A] border border-slate-300 dark:border-[#253059] text-xs font-bold text-slate-900 dark:text-white"
              />
            </div>
            <div className="sm:col-span-3">
              <label
                htmlFor="detail-pack-cat"
                className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1"
              >
                Tag / Mapel
              </label>
              <input
                id="detail-pack-cat"
                type="text"
                maxLength={40}
                value={detailCatDraft}
                onChange={(e) => setDetailCatDraft(e.target.value)}
                placeholder="Misal: IPA SMP"
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#131A3A] border border-slate-300 dark:border-[#253059] text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500"
              />
            </div>
            <div className="sm:col-span-3">
              <label
                htmlFor="detail-pack-desc"
                className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1"
              >
                Deskripsi Singkat
              </label>
              <input
                id="detail-pack-desc"
                type="text"
                maxLength={240}
                value={detailDescDraft}
                onChange={(e) => setDetailDescDraft(e.target.value)}
                placeholder="Catatan paket soal..."
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#131A3A] border border-slate-300 dark:border-[#253059] text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                className="w-full bg-white hover:bg-slate-100 dark:bg-[#131A3A] dark:hover:bg-[#19234D] border border-slate-300 dark:border-[#253059] text-amber-700 dark:text-amber-300 font-bold text-xs py-2 px-3 rounded-lg cursor-pointer"
              >
                Simpan Info
              </button>
            </div>
          </form>

          {/* Cari Soal di Dalam Paket */}
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              aria-label="Cari pertanyaan di paket ini"
              value={questionSearch}
              onChange={(e) => setQuestionSearch(e.target.value)}
              placeholder="Cari teks pertanyaan atau kategori..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-white dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500"
            />
          </div>

          {/* Daftar Soal */}
          <div className="space-y-2.5">
            {activePack.items
              .map((q, idx) => ({ q, idx }))
              .filter(({ q }) => {
                const s = questionSearch.trim().toLowerCase();
                if (!s) return true;
                return `${q.question} ${q.category}`.toLowerCase().includes(s);
              })
              .map(({ q, idx }) => (
                <div
                  key={`${activePack.id}-item-${idx}`}
                  className="bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                      <span className="font-bold text-amber-700 dark:text-amber-300">
                        #{idx + 1}
                      </span>
                      <span>·</span>
                      <span className="text-sky-700 dark:text-sky-300 font-semibold">
                        {q.type}
                      </span>
                      <span>·</span>
                      <span>{q.category}</span>
                      <span>·</span>
                      <span>{q.time || 25} dtk</span>
                    </div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                      {q.question}
                    </p>
                    <p className="text-xs text-emerald-700 dark:text-emerald-300/90">
                      Kunci: {getCorrectAnswerDisplay(q)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      aria-label={`Edit soal nomor ${idx + 1}`}
                      onClick={() => openQuestionEditor(idx)}
                      className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 dark:bg-[#131A3A] dark:hover:bg-[#19234D] border border-slate-300 dark:border-[#253059] text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      aria-label={`Hapus soal nomor ${idx + 1}`}
                      onClick={() => handleDeleteQuestionInPack(idx)}
                      className="p-2 rounded-lg bg-white hover:bg-rose-50 dark:bg-[#131A3A] dark:hover:bg-rose-500/20 border border-slate-300 dark:border-[#253059] text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      ) : (
        /* Overview List of Personal Question Packs + Cross-Account Share Lookup */
        <>
          <div className="bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-2xl p-5 sm:p-8 shadow-sm dark:shadow-xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-[#253059] pb-5">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
                  <Sparkles className="w-4 h-4" />
                  <span>Koleksi Soal Akun &amp; Berbagi Antar Guru/Pemain</span>
                </div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white font-display">
                  Bank Soal Pribadi ({questionPacks.length})
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                  Buat paket soal kustom, bagikan lewat kode unik ke akun Gmail
                  lain, atau langsung terapkan ke salah satu kelas Anda.
                </p>
              </div>

              <button
                type="button"
                data-testid="btn-create-pack"
                onClick={() => {
                  playPopClickFx();
                  setPackTitleDraft('');
                  setPackCategoryDraft('');
                  setPackDescDraft('');
                  setPackSeedMode('starter');
                  setCreatePackOpen(true);
                }}
                className="arcade-btn-amber bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm px-4 py-2.5 rounded-xl inline-flex items-center gap-2 cursor-pointer whitespace-nowrap self-start sm:self-auto"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>Buat Paket Soal</span>
              </button>
            </div>

            {/* Ambil Paket Soal dari Kode Akun Lain */}
            <div className="bg-slate-50 dark:bg-[#0E1430] border border-sky-200 dark:border-sky-400/30 rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
                  <Globe className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <span>Salin Paket Soal dari Akun Lain via Kode</span>
                </h2>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-num">
                  Format contoh: SOAL-8K2M9A
                </span>
              </div>
              <form
                onSubmit={handleLookupShared}
                className="flex flex-col sm:flex-row gap-2.5"
              >
                <input
                  type="text"
                  aria-label="Masukkan kode paket soal berbagi"
                  maxLength={24}
                  value={shareLookupInput}
                  onChange={(e) => {
                    setShareLookupInput(sanitizeShareCode(e.target.value));
                    if (shareLookupError) setShareLookupError('');
                  }}
                  placeholder="Masukkan kode paket soal (misal: SOAL-ABC123)"
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#131A3A] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white font-mono-num font-bold text-sm uppercase placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 dark:focus:ring-sky-400"
                />
                <button
                  type="submit"
                  disabled={lookingUpShare}
                  className="arcade-btn bg-sky-600 hover:bg-sky-700 dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 font-extrabold text-xs sm:text-sm px-5 py-2.5 rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  {lookingUpShare ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Search className="w-4 h-4" />
                  )}
                  <span>Cari Paket</span>
                </button>
              </form>
              {shareLookupError && (
                <p className="text-xs text-rose-600 dark:text-rose-300" role="alert">
                  {shareLookupError}
                </p>
              )}

              {sharedPreview && (
                <div className="bg-white dark:bg-[#131A3A] border border-emerald-300 dark:border-emerald-400/40 rounded-xl p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <div className="text-xs font-mono-num text-emerald-700 dark:text-emerald-300 font-bold">
                        Ditemukan · {sharedPreview.shareCode} ·{' '}
                        {sharedPreview.questionCount} Soal
                      </div>
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white truncate">
                        {sharedPreview.title}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        Dibuat oleh{' '}
                        <strong className="text-slate-900 dark:text-slate-200">
                          {sharedPreview.authorName}
                        </strong>
                        {sharedPreview.categoryTag
                          ? ` · ${sharedPreview.categoryTag}`
                          : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setSharedPreview(null)}
                        className="bg-slate-100 hover:bg-slate-200 dark:bg-[#0E1430] dark:hover:bg-[#19234D] border border-slate-300 dark:border-[#253059] text-slate-700 dark:text-slate-300 text-xs font-semibold px-3 py-2 rounded-lg cursor-pointer"
                      >
                        Tutup
                      </button>
                      <button
                        type="button"
                        disabled={cloningShared}
                        onClick={handleCloneSharedPack}
                        className="arcade-btn bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-400 dark:hover:bg-emerald-300 text-white dark:text-slate-950 font-extrabold text-xs px-4 py-2 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {cloningShared && (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        )}
                        <span>Salin ke Bank Soal Saya</span>
                      </button>
                    </div>
                  </div>
                  {sharedPreview.items.length > 0 && (
                    <div className="border-t border-slate-200 dark:border-[#253059] pt-2.5 space-y-1">
                      <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        Pratinjau Soal:
                      </div>
                      {sharedPreview.items.slice(0, 3).map((item, idx) => (
                        <div
                          key={`preview-${idx}`}
                          className="text-xs text-slate-700 dark:text-slate-200 truncate"
                        >
                          <span className="font-mono-num text-amber-700 dark:text-amber-300 mr-1.5">
                            {idx + 1}.
                          </span>
                          {item.question}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Pencarian Paket Pribadi */}
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                aria-label="Cari paket soal pribadi"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari paket soal pribadi atau kode share..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white text-xs sm:text-sm placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>

            {/* Daftar Paket Soal */}
            {filteredPacks.length === 0 ? (
              <div className="bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-2xl p-8 text-center space-y-2">
                <BookOpen className="w-8 h-8 text-amber-500/80 dark:text-amber-400/70 mx-auto" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {questionPacks.length === 0
                    ? 'Belum Ada Paket Soal Pribadi'
                    : 'Paket Soal Tidak Ditemukan'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                  {questionPacks.length === 0
                    ? 'Buat paket soal pertamamu atau masukkan kode paket dari akun lain untuk menyalinnya ke sini.'
                    : 'Coba ubah kata kunci pencarian.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredPacks.map((pack) => (
                  <article
                    key={pack.id}
                    data-testid={`question-pack-card-${pack.id}`}
                    className="bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] hover:border-amber-400/60 dark:hover:border-amber-400/50 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 transition-colors"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-mono-num">
                            <span className="font-bold text-amber-700 dark:text-amber-300">
                              {pack.questionCount} Soal
                            </span>
                            {pack.categoryTag && (
                              <>
                                <span className="text-slate-400 dark:text-slate-600">·</span>
                                <span className="text-sky-700 dark:text-sky-300">
                                  {pack.categoryTag}
                                </span>
                              </>
                            )}
                            {pack.isShared && pack.shareCode && (
                              <>
                                <span className="text-slate-400 dark:text-slate-600">·</span>
                                <span className="text-emerald-700 dark:text-emerald-300 font-bold">
                                  Kode: {pack.shareCode}
                                </span>
                              </>
                            )}
                          </div>
                          <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white mt-0.5 truncate">
                            {pack.title}
                          </h3>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {pack.isShared && pack.shareCode && (
                            <button
                              type="button"
                              aria-label={`Salin kode berbagi ${pack.shareCode}`}
                              onClick={async () => {
                                try {
                                  await navigator.clipboard.writeText(
                                    pack.shareCode!
                                  );
                                  setCopiedShareCodeId(pack.id);
                                  onNotify(
                                    `Kode berbagi ${pack.shareCode} disalin!`
                                  );
                                } catch {
                                  onNotify(`Kode berbagi: ${pack.shareCode}`);
                                }
                              }}
                              className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-300 dark:border-emerald-400/35 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 cursor-pointer"
                            >
                              {copiedShareCodeId === pack.id ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label={`Duplikasi paket ${pack.title}`}
                            title="Duplikasi paket soal"
                            onClick={async () => {
                              playPopClickFx();
                              const copyPack = duplicateQuestionPack(
                                pack,
                                authUser.uid
                              );
                              const saved = await onSavePack(
                                copyPack,
                                authUser.displayName
                              );
                              if (saved) {
                                onNotify(
                                  `Paket "${pack.title}" berhasil diduplikasi!`
                                );
                              } else {
                                onNotify('Gagal menduplikasi paket soal.');
                              }
                            }}
                            className="p-2 rounded-lg bg-white hover:bg-slate-100 dark:bg-[#131A3A] dark:hover:bg-[#19234D] border border-slate-300 dark:border-[#253059] text-slate-600 dark:text-slate-300 hover:text-amber-600 dark:hover:text-amber-300 cursor-pointer"
                          >
                            <CopyPlus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus paket ${pack.title}`}
                            onClick={() => {
                              playPopClickFx();
                              setPendingDeletePack(pack);
                            }}
                            className="p-2 rounded-lg bg-white hover:bg-rose-50 dark:bg-[#131A3A] dark:hover:bg-rose-500/20 border border-slate-300 dark:border-[#253059] text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-300 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {pack.description && (
                        <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                          {pack.description}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          playPopClickFx();
                          openPackDetail(pack);
                        }}
                        className="flex-1 arcade-btn bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs py-2 px-3 rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Kelola Soal</span>
                      </button>

                      <button
                        type="button"
                        onClick={async () => {
                          playPopClickFx();
                          const nextState = !pack.isShared;
                          const updated = await onToggleSharePack(
                            pack,
                            nextState,
                            authUser.displayName
                          );
                          if (updated) {
                            onNotify(
                              nextState
                                ? `Paket dibagikan! Kode: ${updated.shareCode}`
                                : 'Berbagi paket soal dinonaktifkan.'
                            );
                          }
                        }}
                        className={`px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                          pack.isShared
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:border-emerald-400/40 dark:text-emerald-300 dark:hover:bg-emerald-500/25'
                            : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100 dark:bg-[#131A3A] dark:border-[#253059] dark:text-slate-200 dark:hover:bg-[#19234D]'
                        }`}
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>{pack.isShared ? 'Dibagikan' : 'Bagikan'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          playPopClickFx();
                          handleOpenApplyModal(pack);
                        }}
                        className="px-3 py-2 rounded-xl bg-white hover:bg-slate-100 dark:bg-[#131A3A] dark:hover:bg-[#19234D] border border-slate-300 dark:border-[#253059] text-sky-700 dark:text-sky-300 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <DoorOpen className="w-3.5 h-3.5" />
                        <span>Pakai di Kelas</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* Modal Buat Paket Soal Baru */}
      {createPackOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-pack-title"
          className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleCreatePack}
            className="bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-2xl p-5 sm:p-6 max-w-md w-full shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#253059] pb-3">
              <h2
                id="create-pack-title"
                className="text-lg font-extrabold text-slate-900 dark:text-white font-display"
              >
                Buat Paket Soal Pribadi
              </h2>
              <button
                type="button"
                aria-label="Tutup modal paket baru"
                onClick={() => setCreatePackOpen(false)}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-[#0E1430] dark:hover:bg-[#19234D] border border-slate-300 dark:border-[#253059] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label
                htmlFor="pack-title-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Judul Paket Soal (Wajib)
              </label>
              <input
                id="pack-title-input"
                type="text"
                maxLength={100}
                value={packTitleDraft}
                onChange={(e) => setPackTitleDraft(e.target.value)}
                placeholder="Contoh: Kuis Sejarah Kemerdekaan"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white text-sm font-semibold placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>

            <div>
              <label
                htmlFor="pack-cat-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Tag / Kategori Mapel (Opsional)
              </label>
              <input
                id="pack-cat-input"
                type="text"
                maxLength={40}
                value={packCategoryDraft}
                onChange={(e) => setPackCategoryDraft(e.target.value)}
                placeholder="Contoh: Sejarah · Kelas 9"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white text-sm placeholder-slate-400 dark:placeholder-slate-500"
              />
            </div>

            <div>
              <label
                htmlFor="pack-desc-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Deskripsi Singkat (Opsional)
              </label>
              <input
                id="pack-desc-input"
                type="text"
                maxLength={240}
                value={packDescDraft}
                onChange={(e) => setPackDescDraft(e.target.value)}
                placeholder="Penjelasan isi paket soal..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white text-sm placeholder-slate-400 dark:placeholder-slate-500"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Isi Awal Paket
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPackSeedMode('starter')}
                  className={`p-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                    packSeedMode === 'starter'
                      ? 'bg-amber-50 border-amber-400 text-amber-800 dark:bg-amber-400/15 dark:border-amber-400 dark:text-amber-300'
                      : 'bg-slate-50 border-slate-300 text-slate-700 dark:bg-[#0E1430] dark:border-[#253059] dark:text-slate-300'
                  }`}
                >
                  1 Soal Contoh (Kosongkan)
                </button>
                <button
                  type="button"
                  onClick={() => setPackSeedMode('default30')}
                  className={`p-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                    packSeedMode === 'default30'
                      ? 'bg-sky-50 border-sky-400 text-sky-800 dark:bg-sky-400/15 dark:border-sky-400 dark:text-sky-300'
                      : 'bg-slate-50 border-slate-300 text-slate-700 dark:bg-[#0E1430] dark:border-[#253059] dark:text-slate-300'
                  }`}
                >
                  Salin 30 Soal Bawaan
                </button>
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setCreatePackOpen(false)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 dark:bg-[#0E1430] dark:hover:bg-[#19234D] text-slate-700 dark:text-white font-semibold text-xs py-2.5 rounded-xl border border-slate-300 dark:border-[#253059] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingPack}
                className="flex-1 arcade-btn-amber bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs py-2.5 rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {savingPack && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Buat Paket</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Terapkan Paket ke Kelas Milik Sendiri */}
      {applyTargetPack && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="apply-pack-title"
          className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-2xl p-6 max-w-sm w-full shadow-2xl space-y-4">
            <h3
              id="apply-pack-title"
              className="text-base font-extrabold text-slate-900 dark:text-white"
            >
              Terapkan "{applyTargetPack.title}" ke Kelas
            </h3>
            {ownedRooms.length === 0 ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Anda belum memiliki kelas sendiri. Buat ruang kelas terlebih
                  dahulu di tab Kelas Saya.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setApplyTargetPack(null)}
                    className="flex-1 bg-slate-100 hover:bg-slate-200 dark:bg-[#0E1430] dark:hover:bg-[#19234D] border border-slate-300 dark:border-[#253059] text-slate-700 dark:text-white font-semibold text-xs py-2.5 rounded-xl cursor-pointer"
                  >
                    Tutup
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setApplyTargetPack(null);
                      onNavigateToClasses();
                    }}
                    className="flex-1 bg-sky-600 hover:bg-sky-700 dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 font-extrabold text-xs py-2.5 rounded-xl cursor-pointer"
                  >
                    Ke Kelas Saya
                  </button>
                </div>
              </div>
            ) : (
              <>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Seluruh soal di kelas tujuan akan diganti dengan{' '}
                  <strong className="text-slate-900 dark:text-white">
                    {applyTargetPack.items.length} soal
                  </strong>{' '}
                  dari paket ini.
                </p>
                <div>
                  <label
                    htmlFor="apply-room-select"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Pilih Kelas Tujuan
                  </label>
                  <select
                    id="apply-room-select"
                    value={selectedRoomForApply}
                    onChange={(e) => setSelectedRoomForApply(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white text-xs font-bold"
                  >
                    {ownedRooms.map((r) => (
                      <option key={r.roomCode} value={r.roomCode}>
                        #{r.roomCode} · {r.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setApplyTargetPack(null)}
                    className="flex-1 bg-slate-100 hover:bg-slate-200 dark:bg-[#0E1430] dark:hover:bg-[#19234D] border border-slate-300 dark:border-[#253059] text-slate-700 dark:text-white font-semibold text-xs py-2.5 rounded-xl cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={applyingPack}
                    onClick={handleConfirmApplyToRoom}
                    className="flex-1 bg-sky-600 hover:bg-sky-700 dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 font-extrabold text-xs py-2.5 rounded-xl cursor-pointer"
                  >
                    {applyingPack ? 'Menerapkan...' : 'Terapkan Sekarang'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Modal Tambah / Edit Soal di Dalam Paket */}
      {questionModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pack-q-modal-title"
          className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveQuestionInPack}
            className="bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-2xl p-5 sm:p-6 max-w-xl w-full max-h-[92vh] overflow-y-auto shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#253059] pb-3">
              <h2
                id="pack-q-modal-title"
                className="text-lg font-extrabold text-slate-900 dark:text-white font-display"
              >
                {editQIdx >= 0 ? `Edit Soal #${editQIdx + 1}` : 'Tambah Soal Baru'}
              </h2>
              <button
                type="button"
                aria-label="Tutup editor soal"
                onClick={() => setQuestionModalOpen(false)}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-[#0E1430] dark:hover:bg-[#19234D] border border-slate-300 dark:border-[#253059] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {qError && (
              <div
                role="alert"
                className="rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-300 dark:border-rose-500/40 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-200"
              >
                {qError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Tipe Soal
                </label>
                <select
                  value={qType}
                  onChange={(e) => setQType(e.target.value as QuestionType)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-xs font-bold text-slate-900 dark:text-white"
                >
                  <option value="MC">Pilihan Ganda (MC)</option>
                  <option value="TF">Benar / Salah (TF)</option>
                  <option value="MS">Banyak Jawaban (MS)</option>
                  <option value="TEXT">Isian Singkat (TEXT)</option>
                  <option value="ORDER">Susun Urutan (ORDER)</option>
                  <option value="MATCH">Pasangkan Kartu (MATCH)</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Kategori
                </label>
                <input
                  type="text"
                  value={qCategory}
                  onChange={(e) => setQCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Waktu (detik)
                </label>
                <input
                  type="number"
                  min={10}
                  max={120}
                  value={qTime}
                  onChange={(e) => setQTime(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-xs font-mono-num text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Pertanyaan
              </label>
              <textarea
                rows={3}
                value={qText}
                onChange={(e) => setQText(e.target.value)}
                placeholder="Tuliskan pertanyaan kuis..."
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                URL Gambar Pendukung (Opsional)
              </label>
              <input
                type="url"
                value={qImageUrl}
                onChange={(e) => setQImageUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500"
              />
            </div>

            {(qType === 'MC' || qType === 'MS') && (
              <div className="space-y-2">
                <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                  Opsi Jawaban &amp; Tandai Jawaban Benar
                </div>
                {['A', 'B', 'C', 'D'].map((letter, idx) => {
                  const isChecked =
                    qType === 'MC'
                      ? qAnswerMc === idx
                      : qAnswerMs.includes(idx);
                  return (
                    <div key={letter} className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (qType === 'MC') setQAnswerMc(idx);
                          else {
                            setQAnswerMs((prev) =>
                              prev.includes(idx)
                                ? prev.filter((x) => x !== idx)
                                : [...prev, idx]
                            );
                          }
                        }}
                        className={`w-8 h-8 rounded-lg font-mono-num font-extrabold text-xs border cursor-pointer shrink-0 ${
                          isChecked
                            ? 'bg-emerald-600 border-emerald-500 text-white dark:bg-emerald-400 dark:border-emerald-300 dark:text-slate-950'
                            : 'bg-slate-50 border-slate-300 text-slate-700 dark:bg-[#0E1430] dark:border-[#253059] dark:text-slate-300'
                        }`}
                      >
                        {letter}
                      </button>
                      <input
                        type="text"
                        value={qOpts[idx]}
                        onChange={(e) => {
                          const next = [...qOpts];
                          next[idx] = e.target.value;
                          setQOpts(next);
                        }}
                        placeholder={`Opsi ${letter}`}
                        className="flex-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500"
                      />
                    </div>
                  );
                })}
              </div>
            )}

            {qType === 'TF' && (
              <div className="flex gap-2">
                {['Benar (True)', 'Salah (False)'].map((lbl, idx) => (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => setQAnswerTf(idx)}
                    className={`flex-1 py-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                      qAnswerTf === idx
                        ? 'bg-emerald-600 text-white border-emerald-500 dark:bg-emerald-400 dark:text-slate-950 dark:border-emerald-300'
                        : 'bg-slate-50 text-slate-700 border-slate-300 dark:bg-[#0E1430] dark:text-slate-300 dark:border-[#253059]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            )}

            {qType === 'TEXT' && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Jawaban Diterima (pisahkan variasi dengan titik koma ;)
                </label>
                <input
                  type="text"
                  value={qAnswerText}
                  onChange={(e) => setQAnswerText(e.target.value)}
                  placeholder="Contoh: sasando; alat musik sasando"
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500"
                />
              </div>
            )}

            {qType === 'ORDER' && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Daftar Item Urutan Benar (1 baris = 1 item, dari atas ke bawah)
                </label>
                <textarea
                  rows={4}
                  value={qOrderText}
                  onChange={(e) => setQOrderText(e.target.value)}
                  placeholder={'Langkah Pertama\nLangkah Kedua\nLangkah Ketiga'}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-xs text-slate-900 dark:text-white font-mono-num placeholder-slate-400 dark:placeholder-slate-500"
                />
              </div>
            )}

            {qType === 'MATCH' && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Pasangan Kiri =&gt; Kanan (1 baris per pasangan, min 3 baris)
                </label>
                <textarea
                  rows={4}
                  value={qMatchText}
                  onChange={(e) => setQMatchText(e.target.value)}
                  placeholder={'Rumah Gadang => Sumatera Barat\nJoglo => Jawa Tengah & DIY\nHonai => Papua'}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-xs text-slate-900 dark:text-white font-mono-num placeholder-slate-400 dark:placeholder-slate-500"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Petunjuk Soal (Opsional)
                </label>
                <input
                  type="text"
                  value={qHint}
                  onChange={(e) => setQHint(e.target.value)}
                  placeholder="Clue untuk tombol Petunjuk..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500"
                />
              </div>
              <div className="flex flex-wrap items-center gap-4 pt-4">
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={qIsWager}
                    onChange={(e) => setQIsWager(e.target.checked)}
                    className="accent-amber-500 dark:accent-amber-400"
                  />
                  <span>Ronde Taruhan</span>
                </label>
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={qIsBlitz}
                    onChange={(e) => setQIsBlitz(e.target.checked)}
                    className="accent-sky-600 dark:accent-sky-400"
                  />
                  <span>Ronde Blitz 2x</span>
                </label>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Pembahasan Singkat
              </label>
              <input
                type="text"
                value={qExplanation}
                onChange={(e) => setQExplanation(e.target.value)}
                placeholder="Penjelasan ringkas yang muncul setelah peserta menjawab"
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setQuestionModalOpen(false)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 dark:bg-[#0E1430] dark:hover:bg-[#19234D] border border-slate-300 dark:border-[#253059] text-slate-700 dark:text-white font-semibold text-xs py-2.5 rounded-xl cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="flex-1 arcade-btn-amber bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs py-2.5 rounded-xl cursor-pointer"
              >
                Simpan Soal
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Impor CSV / Sheets ke Paket */}
      {importOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pack-import-title"
          className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-2xl p-5 sm:p-6 max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#253059] pb-3">
              <h2
                id="pack-import-title"
                className="text-lg font-extrabold text-slate-900 dark:text-white inline-flex items-center gap-2 font-display"
              >
                <FileSpreadsheet className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <span>Impor CSV / Spreadsheet ke Paket</span>
              </h2>
              <button
                type="button"
                aria-label="Tutup modal impor"
                onClick={() => setImportOpen(false)}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-[#0E1430] dark:hover:bg-[#19234D] border border-slate-300 dark:border-[#253059] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-600 dark:text-slate-400">
                Tempel CSV, TSV (salin dari Google Sheets/Excel), atau JSON.
              </span>
              <button
                type="button"
                onClick={() => setImportText(buildQuestionCsvTemplate())}
                className="text-amber-700 hover:text-amber-800 dark:text-amber-300 dark:hover:text-amber-200 font-bold underline cursor-pointer"
              >
                Muat Contoh Template
              </button>
            </div>

            <textarea
              rows={7}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="kategori,tipe,waktu,pertanyaan,opsi_a,opsi_b,opsi_c,opsi_d,jawaban,pembahasan"
              className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] font-mono-num text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500"
            />

            {importText.trim() && (
              <div className="text-xs space-y-1">
                <div className="text-emerald-700 dark:text-emerald-300 font-bold">
                  Terbaca: {importPreview.questions.length} soal valid (
                  {importPreview.format})
                </div>
                {importPreview.errors.length > 0 && (
                  <div className="text-rose-600 dark:text-rose-300">
                    {importPreview.errors.length} baris dilewati karena format
                    belum sesuai.
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="bg-slate-100 hover:bg-slate-200 dark:bg-[#0E1430] dark:hover:bg-[#19234D] border border-slate-300 dark:border-[#253059] text-slate-700 dark:text-white font-semibold text-xs py-2.5 px-4 rounded-xl cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={importPreview.questions.length === 0}
                onClick={() => handleImportIntoPack('append')}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 dark:bg-emerald-400 dark:hover:bg-emerald-300 dark:disabled:bg-slate-700 dark:disabled:text-slate-500 text-white dark:text-slate-950 font-extrabold text-xs py-2.5 px-4 rounded-xl cursor-pointer"
              >
                Tambahkan ({importPreview.questions.length})
              </button>
              <button
                type="button"
                disabled={importPreview.questions.length === 0}
                onClick={() => handleImportIntoPack('replace')}
                className="flex-1 bg-amber-400 hover:bg-amber-300 disabled:bg-slate-200 disabled:text-slate-400 dark:disabled:bg-slate-700 dark:disabled:text-slate-500 text-slate-950 font-extrabold text-xs py-2.5 px-4 rounded-xl cursor-pointer"
              >
                Ganti Isi Paket
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Paket */}
      {pendingDeletePack && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-del-pack-title"
          className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-2xl p-6 max-w-sm w-full shadow-2xl space-y-4 text-center">
            <h3
              id="confirm-del-pack-title"
              className="text-base font-extrabold text-slate-900 dark:text-white"
            >
              Hapus Paket "{pendingDeletePack.title}"?
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Paket soal beserta kode berbaginya (jika aktif) akan dihapus dari
              akun Anda.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPendingDeletePack(null)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 dark:bg-[#0E1430] dark:hover:bg-[#19234D] border border-slate-300 dark:border-[#253059] text-slate-700 dark:text-white font-semibold text-xs py-2.5 rounded-xl cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deletingPack}
                onClick={async () => {
                  setDeletingPack(true);
                  const ok = await onDeletePack(pendingDeletePack);
                  setDeletingPack(false);
                  if (selectedPackId === pendingDeletePack.id) {
                    setSelectedPackId(null);
                  }
                  setPendingDeletePack(null);
                  if (ok) onNotify('Paket soal dihapus.');
                }}
                className="flex-1 bg-rose-600 hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-400 text-white font-extrabold text-xs py-2.5 rounded-xl cursor-pointer"
              >
                {deletingPack ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.section>
  );
};
