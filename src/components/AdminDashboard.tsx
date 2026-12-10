import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  CloudUpload,
  Code2,
  Coins,
  Compass,
  Copy,
  DoorOpen,
  Download,
  Eye,
  FileSpreadsheet,
  Flame,
  Gamepad2,
  Heart,
  Hourglass,
  KeyRound,
  Lightbulb,
  Loader2,
  Lock,
  Maximize2,
  Pencil,
  Play,
  Plus,
  QrCode,
  Radio,
  RotateCcw,
  Save,
  Scissors,
  Search,
  Shield,
  Ship,
  Shuffle,
  SlidersHorizontal,
  Snowflake,
  Sparkles,
  Square,
  StepForward,
  Tornado,
  Trash2,
  Trophy,
  Unlock,
  Upload,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  aggregateTeamLeaderboard,
  buildAdminQuickActionDescriptors,
  buildCsvContent,
  buildVoyageCheckpoints,
  computeAdminQuestionInsights,
  computeAdminStats,
  filterFreshActivePlayers,
  filterQuestionsForAdmin,
  formatRemainingTimePhrase,
  generateDefaultRoomCode,
  getAdminQuickActionState,
  getCorrectAnswerDisplay,
  getDebuffMilestones,
  getDynamicCategoryStats,
  getEnabledPowerups,
  getGameplayModeLabel,
  getPowerupDisplaySpec,
  getSessionLockFlags,
  getStreakRewardTarget,
  isFreshWaitingReaction,
  isFreeSessionMode,
  isGamificationActive,
  isSessionTimeExpired,
  mergeLiveAndFinishedLeaderboard,
  sanitizeImageUrl,
  sanitizeRoomCode,
  togglePowerupInList,
} from '../quiz/engine';
import { AdminQuestionManager } from './AdminQuestionManager';
import { BossRaidHud } from './BossRaidHud';
import { PlayerAvatarBadge } from './PlayerAvatarBadge';
import { QrCodeSvg } from './QrCodeSvg';
import {
  ALL_POWERUP_IDS,
  BONUS_INTERACTIVE_QUESTIONS,
  BOSS_PRESETS,
  POWERUP_CATALOG,
} from '../quiz/questions';
import {
  buildQuestionCsvTemplate,
  exportQuestionsToCsv,
  parseQuestionsImport,
} from '../quiz/questionImport';
import { generateGoogleSitesHtml } from '../quiz/googleSitesExport';
import { playPopClickFx } from '../quiz/soundFx';
import type {
  ActivePlayer,
  BossPresetId,
  BossRaidState,
  LiveReactionEvent,
  PlayerRecord,
  PowerupId,
  Question,
  QuestionMatchPair,
  QuestionType,
  QuizSettings,
  SessionMode,
  SessionState,
  WaitingPlayer,
} from '../quiz/types';

type AdminTab =
  | 'session'
  | 'gamification'
  | 'settings'
  | 'stats'
  | 'questions'
  | 'googlesites';

interface AdminDashboardProps {
  questions: Question[];
  leaderboard: PlayerRecord[];
  sessionMode: SessionMode;
  sessionState?: SessionState;
  sessionRemainingSeconds?: number | null;
  settings: QuizSettings;
  roomCode: string;
  waitingPlayers: WaitingPlayer[];
  activePlayers: ActivePlayer[];
  bossState?: BossRaidState | null;
  liveReactions?: LiveReactionEvent[];
  onHostRevealAnswer?: () => void;
  onHostNextQuestion?: () => void;
  onSetSessionMode: (mode: SessionMode) => void;
  onEndSession: () => void;
  onResetSessionMode: (alsoResetLeaderboard: boolean) => void;
  onUpdateSettings: (next: QuizSettings) => void;
  onSaveAll?: (next: QuizSettings) => void;
  onSwitchRoom: (nextRoom: string) => void;
  onResetDefaultQuestions: () => void;
  onImportQuestions: (imported: Question[], mode: 'append' | 'replace') => void;
  onSaveQuestion: (editIndex: number, question: Question) => void;
  onDeleteQuestion: (index: number) => void;
  onDeleteParticipant: (player: PlayerRecord) => void;
  onResetAllLeaderboard: () => void;
  onSyncQuestionsToCloud?: () => Promise<boolean>;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  questions,
  leaderboard,
  sessionMode,
  sessionState,
  sessionRemainingSeconds,
  settings,
  roomCode,
  waitingPlayers,
  activePlayers,
  bossState = null,
  liveReactions = [],
  onHostRevealAnswer,
  onHostNextQuestion,
  onSetSessionMode,
  onEndSession,
  onResetSessionMode,
  onUpdateSettings,
  onSaveAll,
  onSwitchRoom,
  onResetDefaultQuestions,
  onImportQuestions,
  onSaveQuestion,
  onDeleteQuestion,
  onDeleteParticipant,
  onResetAllLeaderboard,
  onSyncQuestionsToCloud,
  onClose,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('session');
  const [detailPlayer, setDetailPlayer] = useState<PlayerRecord | null>(null);
  const [pendingDeleteOne, setPendingDeleteOne] = useState<PlayerRecord | null>(
    null
  );
  const [pendingDeleteQuestionIdx, setPendingDeleteQuestionIdx] = useState<
    number | null
  >(null);
  const [confirmResetAll, setConfirmResetAll] = useState(false);
  const [confirmResetModeOpen, setConfirmResetModeOpen] = useState(false);
  const [resetModeAlsoClearLb, setResetModeAlsoClearLb] = useState(true);

  // Settings & Room local draft inputs
  const [pinDraft, setPinDraft] = useState(settings.adminPin || '6767');
  const [roomDraft, setRoomDraft] = useState(roomCode);
  const [roomConfirmed, setRoomConfirmed] = useState(false);
  const [limitDraft, setLimitDraft] = useState(String(settings.questionLimit || 0));
  const [durationDraft, setDurationDraft] = useState(
    String(settings.quizDurationMinutes || 0)
  );
  const [adminLbTab, setAdminLbTab] = useState<'individual' | 'team'>(
    'individual'
  );
  const [isScrolled, setIsScrolled] = useState(false);
  const [isSyncingQuestions, setIsSyncingQuestions] = useState(false);
  const [lastCloudSyncAt, setLastCloudSyncAt] = useState<number | null>(null);
  const [qaPinned, setQaPinned] = useState(false);
  const [qaHoverOpen, setQaHoverOpen] = useState(false);
  const qaContainerRef = useRef<HTMLDivElement | null>(null);
  const qaOpen = qaPinned || qaHoverOpen;

  useEffect(() => {
    if (!qaOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        qaContainerRef.current &&
        !qaContainerRef.current.contains(e.target as Node)
      ) {
        setQaPinned(false);
        setQaHoverOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setQaPinned(false);
        setQaHoverOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [qaOpen]);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setRoomDraft(roomCode);
  }, [roomCode]);

  useEffect(() => {
    setPinDraft(settings.adminPin || '6767');
  }, [settings.adminPin]);

  useEffect(() => {
    setLimitDraft(String(settings.questionLimit || 0));
  }, [settings.questionLimit]);

  useEffect(() => {
    setDurationDraft(String(settings.quizDurationMinutes || 0));
  }, [settings.quizDurationMinutes]);

  // Bank Soal Search & Filter
  const [qSearch, setQSearch] = useState('');
  const [qCatFilter, setQCatFilter] = useState('ALL');
  const [qTypeFilter, setQTypeFilter] = useState('ALL');

  // CRUD Modal State
  const [crudOpen, setCrudOpen] = useState(false);
  const [crudEditIndex, setCrudEditIndex] = useState(-1);
  const [crudCategory, setCrudCategory] = useState('Manusia & Hewan');
  const [crudCustomCategory, setCrudCustomCategory] = useState('');
  const [crudType, setCrudType] = useState<QuestionType>('MC');
  const [crudTime, setCrudTime] = useState(25);
  const [crudQuestion, setCrudQuestion] = useState('');
  const [crudImageUrl, setCrudImageUrl] = useState('');
  const [crudOpts, setCrudOpts] = useState(['', '', '', '']);
  const [crudAnswerMc, setCrudAnswerMc] = useState(0);
  const [crudAnswerTf, setCrudAnswerTf] = useState(0);
  const [crudAnswerMs, setCrudAnswerMs] = useState<number[]>([]);
  const [crudAnswerText, setCrudAnswerText] = useState('');
  const [crudOrderText, setCrudOrderText] = useState('');
  const [crudMatchText, setCrudMatchText] = useState('');
  const [crudHint, setCrudHint] = useState('');
  const [crudIsWager, setCrudIsWager] = useState(false);
  const [crudIsBlitz, setCrudIsBlitz] = useState(false);
  const [crudExplanation, setCrudExplanation] = useState('');
  const [crudError, setCrudError] = useState('');

  const [copiedSitesHtml, setCopiedSitesHtml] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [projectorOpen, setProjectorOpen] = useState(false);

  // Bulk Import CSV / Spreadsheet Modal State
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [importFileName, setImportFileName] = useState('');

  const importPreview = useMemo(
    () => parseQuestionsImport(importText),
    [importText]
  );

  const sortedLeaderboard = useMemo(
    () => [...leaderboard].sort((a, b) => (b.score || 0) - (a.score || 0)),
    [leaderboard]
  );

  const freshActivePlayers = useMemo(
    () =>
      [...filterFreshActivePlayers(activePlayers)].sort(
        (a, b) => (b.score || 0) - (a.score || 0)
      ),
    [activePlayers]
  );

  const dynamicCategories = useMemo(
    () => getDynamicCategoryStats(questions),
    [questions]
  );

  const filteredQuestions = useMemo(
    () =>
      filterQuestionsForAdmin(questions, qSearch, qCatFilter, qTypeFilter),
    [questions, qSearch, qCatFilter, qTypeFilter]
  );

  const stats = useMemo(
    () => computeAdminStats(sortedLeaderboard, questions),
    [sortedLeaderboard, questions]
  );

  const questionInsights = useMemo(
    () =>
      computeAdminQuestionInsights(
        stats.questionStats,
        sortedLeaderboard,
        questions
      ),
    [stats.questionStats, sortedLeaderboard, questions]
  );

  const projectorStandings = useMemo(
    () =>
      mergeLiveAndFinishedLeaderboard(
        sortedLeaderboard,
        freshActivePlayers,
        questions.length
      ),
    [sortedLeaderboard, freshActivePlayers, questions.length]
  );

  const roomInviteUrl = useMemo(() => {
    const clean = sanitizeRoomCode(roomDraft || roomCode);
    try {
      const url = new URL(window.location.href);
      if (clean) url.searchParams.set('room', clean);
      else url.searchParams.delete('room');
      return url.toString();
    } catch {
      return clean ? `?room=${clean}` : '?';
    }
  }, [roomCode, roomDraft]);

  useEffect(() => {
    if (!projectorOpen && !qrModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setProjectorOpen(false);
        setQrModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [projectorOpen, qrModalOpen]);

  const lockFlags = useMemo(
    () =>
      getSessionLockFlags(
        sessionMode,
        waitingPlayers,
        activePlayers,
        sortedLeaderboard
      ),
    [sessionMode, waitingPlayers, activePlayers, sortedLeaderboard]
  );

  const quickActionState = useMemo(
    () =>
      getAdminQuickActionState({
        sessionMode,
        questionCount: questions.length,
        leaderboardCount: sortedLeaderboard.length,
        activePlayerCount: freshActivePlayers.length,
      }),
    [sessionMode, questions.length, sortedLeaderboard.length, freshActivePlayers.length]
  );

  const quickActionItems = useMemo(
    () => buildAdminQuickActionDescriptors(quickActionState, isSyncingQuestions),
    [quickActionState, isSyncingQuestions]
  );

  const mergedAdminLeaderboard = useMemo(
    () =>
      mergeLiveAndFinishedLeaderboard(
        sortedLeaderboard,
        activePlayers,
        questions.length
      ),
    [sortedLeaderboard, activePlayers, questions.length]
  );

  const teamAdminLeaderboard = useMemo(
    () => aggregateTeamLeaderboard(mergedAdminLeaderboard),
    [mergedAdminLeaderboard]
  );

  const effectiveDeckSize = useMemo(() => {
    const lim = Math.max(0, Math.floor(Number(settings.questionLimit) || 0));
    return lim > 0 && lim < questions.length ? lim : questions.length;
  }, [questions.length, settings.questionLimit]);

  const previewIslandCount = useMemo(
    () => buildVoyageCheckpoints(effectiveDeckSize).length,
    [effectiveDeckSize]
  );

  const gamificationActive = isGamificationActive(settings);
  const configuredPowerups = useMemo(
    () =>
      Array.isArray(settings.enabledPowerups)
        ? settings.enabledPowerups.filter((id) => id in POWERUP_CATALOG)
        : ALL_POWERUP_IDS,
    [settings.enabledPowerups]
  );
  const freeModePausedDebuffs = isFreeSessionMode(sessionMode);
  const activePowerups = useMemo(
    () => getEnabledPowerups(settings, sessionMode),
    [settings, sessionMode]
  );
  const streakEnabledSetting = settings.streakEnabled !== false;
  const milestoneDropsEnabledSetting = settings.milestoneDropsEnabled !== false;
  const hasEnabledDebuffs =
    !freeModePausedDebuffs &&
    configuredPowerups.some((id) => POWERUP_CATALOG[id]?.kind === 'debuff');
  const streakTargetPreview = useMemo(
    () => getStreakRewardTarget(effectiveDeckSize),
    [effectiveDeckSize]
  );
  const debuffMilestonesPreview = useMemo(
    () => getDebuffMilestones(effectiveDeckSize),
    [effectiveDeckSize]
  );

  const renderCatalogIcon = (id: PowerupId) => {
    switch (id) {
      case 'DOUBLE_SCORE':
        return <Zap className="w-4 h-4 text-amber-600 dark:text-amber-300 shrink-0" />;
      case 'FIFTY_FIFTY':
        return <Scissors className="w-4 h-4 text-sky-600 dark:text-sky-300 shrink-0" />;
      case 'SHIELD':
        return <Shield className="w-4 h-4 text-emerald-600 dark:text-emerald-300 shrink-0" />;
      case 'FREEZE_LEADER':
        return <Snowflake className="w-4 h-4 text-cyan-600 dark:text-cyan-300 shrink-0" />;
      case 'GLITCH_SHUFFLE':
        return <Shuffle className="w-4 h-4 text-fuchsia-600 dark:text-fuchsia-300 shrink-0" />;
      case 'TORNADO':
        return <Tornado className="w-4 h-4 text-rose-600 dark:text-rose-300 shrink-0" />;
    }
  };

  const googleSitesHtml = useMemo(
    () => generateGoogleSitesHtml(questions, settings, roomCode),
    [questions, settings, roomCode]
  );

  const handleExportCsv = () => {
    const csv = buildCsvContent(sortedLeaderboard, questions);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hasil_kuis_nusantara_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onNotify('File CSV berhasil diunduh!');
  };

  const handleCopySitesHtml = async () => {
    try {
      await navigator.clipboard.writeText(googleSitesHtml);
      setCopiedSitesHtml(true);
      onNotify('Kode HTML siap tempel di Google Sites berhasil disalin!');
      setTimeout(() => setCopiedSitesHtml(false), 2500);
    } catch {
      onNotify('Gagal menyalin otomatis, silakan unduh file HTML.');
    }
  };

  const handleDownloadSitesHtml = () => {
    const blob = new Blob([googleSitesHtml], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'kuis-nusantara-google-sites.html';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onNotify('File HTML Google Sites berhasil diunduh!');
  };

  const handleDownloadGithubPagesHtml = () => {
    const blob = new Blob([googleSitesHtml], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'index.html';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onNotify('File index.html siap upload ke GitHub Pages berhasil diunduh!');
  };

  const triggerCsvDownload = (content: string, filename: string) => {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownloadQuestionTemplate = () => {
    triggerCsvDownload(buildQuestionCsvTemplate(), 'template_soal_kuis.csv');
    onNotify('Template CSV soal berhasil diunduh!');
  };

  const handleExportQuestionsCsv = () => {
    triggerCsvDownload(
      exportQuestionsToCsv(questions),
      `bank_soal_kuis_${new Date().toISOString().slice(0, 10)}.csv`
    );
    onNotify(`${questions.length} soal berhasil diekspor ke CSV!`);
  };

  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImportText(reader.result);
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleConfirmImport = (mode: 'append' | 'replace') => {
    if (importPreview.questions.length === 0) return;
    onImportQuestions(importPreview.questions, mode);
    setImportOpen(false);
    setImportText('');
    setImportFileName('');
  };

  const handleSavePin = () => {
    const trimmed = pinDraft.trim();
    if (trimmed.length < 4 || trimmed.length > 10) {
      onNotify('PIN Admin harus 4–10 karakter.');
      return;
    }
    onUpdateSettings({ ...settings, adminPin: trimmed });
    onNotify('PIN Admin berhasil diperbarui & disimpan ke Cloud!');
  };

  const handleQuickSaveAll = () => {
    const trimmedPin = pinDraft.trim();
    if (trimmedPin.length > 0 && (trimmedPin.length < 4 || trimmedPin.length > 10)) {
      onNotify('PIN Admin harus 4–10 karakter sebelum menyimpan semua.');
      return;
    }
    const nextLimit = Math.max(0, Math.floor(Number(limitDraft) || 0));
    const nextDuration = Math.max(
      0,
      Math.min(180, Math.floor(Number(durationDraft) || 0))
    );
    setLimitDraft(String(nextLimit));
    setDurationDraft(String(nextDuration));
    const mergedSettings: QuizSettings = {
      ...settings,
      questionLimit: nextLimit,
      quizDurationMinutes: nextDuration,
      ...(trimmedPin.length >= 4 ? { adminPin: trimmedPin } : {}),
    };
    if (onSaveAll) {
      onSaveAll(mergedSettings);
    } else {
      onUpdateSettings(mergedSettings);
      onNotify('Semua pengaturan & bank soal berhasil disimpan!');
    }
  };

  const handleQuickStartQuiz = () => {
    if (sessionMode === 'free_waiting') {
      onSetSessionMode('free');
      return;
    }
    if (sessionMode === 'live_waiting') {
      onSetSessionMode('live_started');
      return;
    }
    if (sessionMode === 'unconfigured') {
      if (!roomConfirmed && sanitizeRoomCode(roomDraft) === roomCode) {
        setRoomConfirmed(true);
        setActiveTab('session');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        onNotify(
          'Ruang dikonfirmasi! Pilih Mode Bebas atau Mode Live di Langkah 2 lalu tekan Mulai Kuis.'
        );
        return;
      }
      setActiveTab('session');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      onNotify(
        roomConfirmed
          ? 'Pilih Mode Bebas atau Mode Live di Langkah 2 terlebih dahulu.'
          : 'Konfirmasi ruangan & pilih Mode Bebas / Mode Live di Langkah 2 terlebih dahulu.'
      );
    }
  };

  const handleQuickActionSyncQuestions = async () => {
    if (isSyncingQuestions) return;
    setIsSyncingQuestions(true);
    try {
      if (onSyncQuestionsToCloud) {
        const synced = await onSyncQuestionsToCloud();
        if (synced) {
          setLastCloudSyncAt(Date.now());
        }
      } else {
        onNotify(`${questions.length} soal tersimpan secara lokal.`);
      }
    } finally {
      setIsSyncingQuestions(false);
    }
  };

  const handleGenerateRoomCode = () => {
    const generated = generateDefaultRoomCode('RUANG');
    setRoomDraft(generated);
    onNotify(
      `Kode acak #${generated} dibuat di kolom input — ubah bila perlu, lalu klik "Buka & Konfirmasi Ruang".`
    );
  };

  const handleConfirmRoomStep = () => {
    const clean = sanitizeRoomCode(roomDraft);
    if (clean !== roomCode) {
      onSwitchRoom(clean);
    }
    setRoomDraft(clean);
    setRoomConfirmed(true);
    onNotify(
      clean
        ? `Ruang #${clean} aktif & terkonfirmasi! Kamu sekarang bisa mengatur Mode Pelaksanaan.`
        : 'Ruang Utama (Umum) dikonfirmasi! Kamu sekarang bisa mengatur Mode Pelaksanaan.'
    );
  };

  const handleCopyRoomLink = async () => {
    const clean = sanitizeRoomCode(roomDraft);
    try {
      const url = new URL(window.location.href);
      if (clean) url.searchParams.set('room', clean);
      else url.searchParams.delete('room');
      await navigator.clipboard.writeText(url.toString());
      onNotify('Tautan undangan ruangan berhasil disalin!');
    } catch {
      onNotify('Gunakan parameter ?room=KODE di URL.');
    }
  };

  const openCrudModal = (editIdx = -1) => {
    setCrudEditIndex(editIdx);
    setCrudError('');
    if (editIdx >= 0 && questions[editIdx]) {
      const q = questions[editIdx];
      const existingCats = dynamicCategories.map((c) => c.key);
      if (existingCats.includes(q.category)) {
        setCrudCategory(q.category);
        setCrudCustomCategory('');
      } else {
        setCrudCategory('__CUSTOM__');
        setCrudCustomCategory(q.category);
      }
      setCrudType(q.type);
      setCrudTime(q.time || 25);
      setCrudQuestion(q.question);
      setCrudImageUrl(q.imageUrl || '');
      setCrudExplanation(q.explanation || '');
      if (q.type === 'MC' || q.type === 'MS') {
        setCrudOpts([0, 1, 2, 3].map((i) => q.options?.[i] || ''));
      } else {
        setCrudOpts(['', '', '', '']);
      }
      setCrudAnswerMc(q.type === 'MC' && typeof q.answer === 'number' ? q.answer : 0);
      setCrudAnswerTf(q.type === 'TF' && typeof q.answer === 'number' ? q.answer : 0);
      setCrudAnswerMs(q.type === 'MS' && Array.isArray(q.answer) ? q.answer : []);
      setCrudAnswerText(
        q.type === 'TEXT' ? (q.acceptedAnswers || []).join(', ') : ''
      );
      setCrudOrderText(
        q.type === 'ORDER' && Array.isArray(q.orderItems)
          ? q.orderItems.join('\n')
          : ''
      );
      setCrudMatchText(
        q.type === 'MATCH' && Array.isArray(q.matchPairs)
          ? q.matchPairs.map((p) => `${p.left} => ${p.right}`).join('\n')
          : ''
      );
      setCrudHint(q.hint || '');
      setCrudIsWager(Boolean(q.isWagerRound));
      setCrudIsBlitz(Boolean(q.isBlitz));
    } else {
      setCrudCategory(dynamicCategories[0]?.key || 'Manusia & Hewan');
      setCrudCustomCategory('');
      setCrudType('MC');
      setCrudTime(25);
      setCrudQuestion('');
      setCrudImageUrl('');
      setCrudOpts(['', '', '', '']);
      setCrudAnswerMc(0);
      setCrudAnswerTf(0);
      setCrudAnswerMs([]);
      setCrudAnswerText('');
      setCrudOrderText('');
      setCrudMatchText('');
      setCrudHint('');
      setCrudIsWager(false);
      setCrudIsBlitz(false);
      setCrudExplanation('');
    }
    setCrudOpen(true);
  };

  const handleSaveCrud = () => {
    const qText = crudQuestion.trim();
    if (!qText) {
      setCrudError('Teks pertanyaan wajib diisi.');
      return;
    }
    const resolvedCategory =
      crudCategory === '__CUSTOM__'
        ? crudCustomCategory.trim()
        : crudCategory.trim();
    if (!resolvedCategory) {
      setCrudError('Nama kategori baru wajib diisi.');
      return;
    }

    const cleanImg = sanitizeImageUrl(crudImageUrl);
    if (crudImageUrl.trim() && !cleanImg) {
      setCrudError('URL gambar harus diawali https://, http://, atau /');
      return;
    }

    const expText =
      crudExplanation.trim() || 'Jawaban sesuai kunci yang ditetapkan admin.';

    const base: Question = {
      id:
        crudEditIndex >= 0
          ? questions[crudEditIndex]?.id || `custom-${Date.now()}`
          : `custom-${Date.now()}`,
      category: resolvedCategory,
      type: crudType,
      time: Math.max(10, Math.min(120, Number(crudTime) || 25)),
      question: qText,
      explanation: expText,
    };
    if (cleanImg) base.imageUrl = cleanImg;
    if (crudHint.trim()) base.hint = crudHint.trim();
    if (crudIsWager) base.isWagerRound = true;
    if (crudIsBlitz) base.isBlitz = true;

    if (crudType === 'MC') {
      const cleanOpts = crudOpts.map((o) => o.trim());
      if (cleanOpts.some((o) => !o)) {
        setCrudError('Keempat opsi jawaban A–D wajib diisi.');
        return;
      }
      base.options = cleanOpts;
      base.answer = crudAnswerMc;
    } else if (crudType === 'TF') {
      base.options = ['Benar (True)', 'Salah (False)'];
      base.answer = crudAnswerTf;
    } else if (crudType === 'MS') {
      const cleanOpts = crudOpts.map((o) => o.trim());
      if (cleanOpts.some((o) => !o) || crudAnswerMs.length === 0) {
        setCrudError('Isi semua opsi A–D dan pilih minimal 1 jawaban benar.');
        return;
      }
      base.options = cleanOpts;
      base.answer = [...crudAnswerMs].sort((a, b) => a - b);
    } else if (crudType === 'ORDER') {
      const items = crudOrderText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      if (items.length < 3 || items.length > 6) {
        setCrudError('Masukkan 3 hingga 6 item urutan (1 baris per item).');
        return;
      }
      base.orderItems = items;
    } else if (crudType === 'MATCH') {
      const pairs: QuestionMatchPair[] = crudMatchText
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
        setCrudError(
          'Masukkan 3 hingga 5 pasangan "Kiri => Kanan" (1 baris per pasang).'
        );
        return;
      }
      base.matchPairs = pairs;
    } else {
      const accepted = crudAnswerText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (accepted.length === 0) {
        setCrudError('Masukkan minimal 1 kata kunci jawaban.');
        return;
      }
      base.acceptedAnswers = accepted;
    }

    onSaveQuestion(crudEditIndex, base);
    setCrudOpen(false);
  };

  // Detail Modal Helpers
  const detailMetrics = useMemo(() => {
    if (!detailPlayer) return null;
    const hist = Array.isArray(detailPlayer.history) ? detailPlayer.history : [];
    let totalDuration = 0;
    let fastestNum: number | null = null;
    let fastestTime = Infinity;

    hist.forEach((h, i) => {
      if (typeof h.timeTaken === 'number') {
        totalDuration += h.timeTaken;
        if (h.timeTaken < fastestTime) {
          fastestTime = h.timeTaken;
          fastestNum = i + 1;
        }
      }
    });

    return {
      hist,
      totalDuration,
      fastestLabel:
        fastestNum !== null ? `Soal #${fastestNum} (${fastestTime}d)` : '-',
    };
  }, [detailPlayer]);

  return (
    <section
      aria-label="Dashboard Admin"
      className="py-2 sm:py-4 pb-36 sm:pb-28 space-y-6"
    >
      {/* Header Admin */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200/70 dark:border-white/[0.08] pb-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-700 dark:text-amber-300">
              Panel Penyelenggara
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-sky-500/10 dark:bg-sky-400/15 border border-sky-400/35 text-sky-700 dark:text-sky-300 text-xs font-mono-num font-bold">
              <DoorOpen className="w-3.5 h-3.5" />
              Ruang Aktif: {roomCode ? `#${roomCode}` : 'Umum (Default)'}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white font-display tracking-tight">
              Kontrol Sesi &amp; Statistik Kuis
            </h2>
            <span className="h-[2px] w-10 bg-slate-900 dark:bg-emerald-400 hidden sm:inline-block" aria-hidden="true" />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="open-projector-btn"
            onClick={() => {
              playPopClickFx();
              setProjectorOpen(true);
            }}
            className="arcade-btn bg-sky-600 hover:bg-sky-700 dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 font-extrabold text-xs sm:text-sm py-2.5 px-4 rounded-full inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Maximize2 className="w-4 h-4" /> Mode Proyektor
          </button>
          <button
            type="button"
            onClick={() => {
              playPopClickFx();
              handleExportCsv();
            }}
            className="arcade-btn bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 font-extrabold text-xs sm:text-sm py-2.5 px-4 rounded-full inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" /> Unduh CSV
          </button>
          <button
            type="button"
            onClick={() => {
              playPopClickFx();
              onClose();
            }}
            className="glass-tile text-slate-800 dark:text-white font-semibold text-xs sm:text-sm py-2.5 px-4 rounded-full inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <X className="w-4 h-4" /> Tutup
          </button>
        </div>
      </div>

      {/* Navigasi Tab Admin (Editorial Underline Tabs) */}
      <div
        role="tablist"
        aria-label="Menu Admin"
        className="flex flex-nowrap overflow-x-auto gap-6 border-b border-slate-200/70 dark:border-white/[0.08]"
      >
        {(
          [
            { id: 'session', label: 'Kontrol Sesi' },
            { id: 'gamification', label: 'Gamifikasi' },
            { id: 'settings', label: 'Pengaturan & Tampilan' },
            { id: 'stats', label: `Statistik & Peserta (${sortedLeaderboard.length})` },
            { id: 'questions', label: `Bank Soal (${questions.length})` },
            { id: 'googlesites', label: 'Publish & Embed' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={activeTab === tab.id}
            onClick={() => {
              playPopClickFx();
              setActiveTab(tab.id);
            }}
            className={`pb-3 text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-emerald-500 dark:border-emerald-400 text-slate-900 dark:text-white'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: KONTROL SESI */}
      {activeTab === 'session' && (
        <div className="space-y-7">
          {/* LANGKAH 1: KODE RUANGAN (PRIORITAS PERTAMA) */}
          <div className="pb-6 border-b border-slate-200/70 dark:border-white/[0.08] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-700 dark:text-sky-300 font-mono-num text-[11px] font-extrabold">
                  LANGKAH 1
                </span>
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                  Atur &amp; Konfirmasi Kode Ruangan
                </h3>
              </div>

              {roomConfirmed ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Ruang Terkonfirmasi
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-800 dark:text-amber-300 text-xs font-bold">
                  <AlertCircle className="w-3.5 h-3.5" /> Konfirmasi Ruang Dulu
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 py-2">
              <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                Kamu sedang berada di kode ruang:{' '}
                <strong className="font-mono-num text-sky-700 dark:text-sky-300 text-sm sm:text-base">
                  {roomCode ? `#${roomCode}` : 'UMUM (Default)'}
                </strong>
                {sanitizeRoomCode(roomDraft) !== roomCode && (
                  <span className="ml-2 text-amber-700 dark:text-amber-300 font-semibold">
                    (Draf baru: {sanitizeRoomCode(roomDraft) ? `#${sanitizeRoomCode(roomDraft)}` : 'UMUM'} — belum diterapkan)
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="open-qr-btn"
                  onClick={() => {
                    playPopClickFx();
                    setQrModalOpen(true);
                  }}
                  className="bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 border border-amber-400/35 font-bold text-xs px-3.5 py-1.5 rounded-full inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <QrCode className="w-3.5 h-3.5" /> QR Code
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playPopClickFx();
                    handleCopyRoomLink();
                  }}
                  className="glass-tile text-slate-700 dark:text-slate-200 font-bold text-xs px-3.5 py-1.5 rounded-full inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Copy className="w-3.5 h-3.5" /> Salin Link Ruang
                </button>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Disarankan membuat kode ruangan sendiri (mis.{' '}
              <code className="text-amber-700 dark:text-amber-300 font-semibold">KELAS8A</code> atau{' '}
              <code className="text-amber-700 dark:text-amber-300 font-semibold">IPA-PAGI</code>) agar bank soal
              dan leaderboard terpisah, atau klik{' '}
              <strong className="text-slate-900 dark:text-slate-200">Buat Kode Acak</strong> untuk
              generate default. Kosongkan jika ingin tetap memakai Ruang Umum.
            </p>

            <div className="flex flex-wrap items-end gap-2.5">
              <input
                type="text"
                aria-label="Kode Ruangan"
                value={roomDraft}
                onChange={(e) => setRoomDraft(e.target.value.toUpperCase())}
                placeholder="Ketik kode buatan sendiri (Kosong = Umum)"
                maxLength={20}
                className="flex-1 min-w-[200px] py-2.5 bg-transparent border-b-2 border-slate-300/80 dark:border-white/15 focus:border-sky-500 dark:focus:border-sky-400 text-slate-900 dark:text-white font-mono-num font-bold text-sm uppercase placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  playPopClickFx();
                  handleGenerateRoomCode();
                }}
                className="glass-tile text-amber-700 dark:text-amber-300 font-bold text-xs px-4 py-2.5 rounded-full inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" /> Buat Kode Acak
              </button>
              <button
                type="button"
                onClick={() => {
                  playPopClickFx();
                  handleConfirmRoomStep();
                }}
                className="arcade-btn bg-sky-600 hover:bg-sky-700 dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 font-extrabold text-xs px-5 py-2.5 rounded-full inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />{' '}
                {sanitizeRoomCode(roomDraft) !== roomCode
                  ? 'Buka & Konfirmasi Ruang'
                  : 'Konfirmasi Ruang Ini'}
              </button>
            </div>
          </div>

          {/* LANGKAH 2: MODE PELAKSANAAN (TERKUNCI SEBELUM RUANG DIKONFIRMASI) */}
          <div className="pb-6 border-b border-slate-200/70 dark:border-white/[0.08] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 font-mono-num text-[11px] font-extrabold">
                  LANGKAH 2
                </span>
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                  Mode Pelaksanaan (Bebas vs Live Bareng)
                </h3>
              </div>
              {!roomConfirmed && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-300">
                  <Lock className="w-3.5 h-3.5" /> Selesaikan Langkah 1 dulu
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Pilih mode di bawah (bisa bebas gonta-ganti antara Mode Bebas &amp; Mode
              Live selama kuis belum dimulai). Gunakan bar melayang di bawah layar
              untuk menekan <strong className="text-emerald-700 dark:text-emerald-300">Mulai Kuis</strong> atau
              tombol <strong className="text-amber-700 dark:text-amber-300">Quick Actions</strong> untuk mengakhiri &amp; mereset sesi.
            </p>

            {!roomConfirmed && (
              <div className="py-2 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
                <Lock className="w-4 h-4 text-amber-600 dark:text-amber-300 shrink-0" />
                <span>
                  Atur atau konfirmasi kode ruangan di <strong>Langkah 1</strong>{' '}
                  terlebih dahulu untuk membuka kontrol Mode Pelaksanaan.
                </span>
              </div>
            )}

            {/* Durasi Sesi Global Cepat sebelum/saat Mulai */}
            <div className="py-3 border-y border-slate-200/70 dark:border-white/[0.08] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span>Durasi Sesi Kuis (Dihitung dari tombol Mulai)</span>
                </div>
                {(sessionMode === 'free' || sessionMode === 'live_started') &&
                  sessionRemainingSeconds !== null &&
                  sessionRemainingSeconds !== undefined && (
                    <span
                      data-testid="admin-session-countdown-badge"
                      className="px-3 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-800 dark:text-amber-200 font-mono-num text-[11px] font-bold"
                    >
                      Sisa: {formatRemainingTimePhrase(sessionRemainingSeconds)}
                    </span>
                  )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {[0, 5, 10, 15, 30, 45, 60].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={!roomConfirmed}
                    onClick={() => {
                      playPopClickFx();
                      setDurationDraft(String(preset));
                      onUpdateSettings({
                        ...settings,
                        quizDurationMinutes: preset,
                      });
                      onNotify(
                        preset === 0
                          ? 'Timer dikembalikan ke hitungan per-soal.'
                          : `Timer sesi kuis diatur ke ${preset} menit (mulai dihitung saat Admin tekan Mulai).`
                      );
                    }}
                    className={`px-3 py-1 rounded-full text-[11px] font-mono-num font-bold border ${
                      !roomConfirmed
                        ? 'bg-slate-100/60 text-slate-400 border-slate-200 dark:bg-white/[0.03] dark:text-slate-600 dark:border-white/[0.06] cursor-not-allowed'
                        : Number(settings.quizDurationMinutes || 0) === preset
                          ? 'bg-amber-400 text-slate-950 border-amber-400 dark:border-amber-300 cursor-pointer'
                          : 'glass-tile text-slate-700 dark:text-slate-300 cursor-pointer'
                    }`}
                  >
                    {preset === 0 ? 'Per-Soal' : `${preset}m`}
                  </button>
                ))}
                <div className="flex items-center gap-1.5 ml-auto">
                  <input
                    aria-label="Durasi Sesi Menit"
                    type="number"
                    min={0}
                    max={180}
                    disabled={!roomConfirmed}
                    value={durationDraft}
                    onChange={(e) => setDurationDraft(e.target.value)}
                    className="w-14 py-1 bg-transparent border-b-2 border-slate-300/80 dark:border-white/15 text-slate-900 dark:text-white text-xs font-mono-num font-bold text-center disabled:opacity-50 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={!roomConfirmed}
                    onClick={() => {
                      playPopClickFx();
                      const val = Math.max(
                        0,
                        Math.min(180, Math.floor(Number(durationDraft) || 0))
                      );
                      setDurationDraft(String(val));
                      onUpdateSettings({
                        ...settings,
                        quizDurationMinutes: val,
                      });
                      onNotify(
                        val === 0
                          ? 'Timer dikembalikan ke hitungan per-soal.'
                          : `Timer sesi kuis diatur ke ${val} menit (mulai dihitung saat Admin tekan Mulai).`
                      );
                    }}
                    className="bg-amber-400 hover:bg-amber-300 disabled:bg-slate-200 disabled:text-slate-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-600 text-slate-950 font-extrabold text-[11px] px-3 py-1 rounded-full cursor-pointer disabled:cursor-not-allowed"
                  >
                    Set
                  </button>
                </div>
              </div>
            </div>

            <div
              data-testid="session-mode-selector"
              className="flex flex-wrap gap-2.5"
            >
              <button
                type="button"
                disabled={
                  !roomConfirmed ||
                  sessionMode === 'ended' ||
                  lockFlags.isFreeLockedOut
                }
                onClick={() => {
                  playPopClickFx();
                  onSetSessionMode(
                    sessionMode === 'free' ? 'free' : 'free_waiting'
                  );
                }}
                className={`px-4 py-2.5 rounded-full text-xs font-bold border inline-flex items-center gap-1.5 transition whitespace-nowrap ${
                  !roomConfirmed ||
                  sessionMode === 'ended' ||
                  lockFlags.isFreeLockedOut
                    ? 'bg-slate-100/60 text-slate-400 border-slate-200 dark:bg-white/[0.03] dark:text-slate-600 dark:border-white/[0.06] cursor-not-allowed'
                    : sessionMode === 'free_waiting' || sessionMode === 'free'
                      ? 'bg-emerald-600 text-white border-emerald-500 dark:bg-emerald-400 dark:text-slate-950 dark:border-emerald-300 cursor-pointer'
                      : 'glass-tile text-slate-700 dark:text-slate-200 cursor-pointer'
                }`}
              >
                {!roomConfirmed ? (
                  <>
                    <Lock className="w-3.5 h-3.5" /> Mode Bebas
                  </>
                ) : lockFlags.isFreeLockedOut ? (
                  <>
                    <Lock className="w-3.5 h-3.5" /> Mode Bebas (Terkunci)
                  </>
                ) : (
                  'Mode Bebas'
                )}
              </button>

              <button
                type="button"
                disabled={
                  !roomConfirmed ||
                  sessionMode === 'ended' ||
                  lockFlags.isLiveLockedOut
                }
                onClick={() => {
                  playPopClickFx();
                  onSetSessionMode(
                    sessionMode === 'live_started'
                      ? 'live_started'
                      : 'live_waiting'
                  );
                }}
                className={`px-4 py-2.5 rounded-full text-xs font-bold border inline-flex items-center gap-1.5 transition whitespace-nowrap ${
                  !roomConfirmed ||
                  sessionMode === 'ended' ||
                  lockFlags.isLiveLockedOut
                    ? 'bg-slate-100/60 text-slate-400 border-slate-200 dark:bg-white/[0.03] dark:text-slate-600 dark:border-white/[0.06] cursor-not-allowed'
                    : sessionMode === 'live_waiting' ||
                        sessionMode === 'live_started'
                      ? 'bg-amber-400 text-slate-950 border-amber-400 dark:border-amber-300 cursor-pointer'
                      : 'glass-tile text-slate-700 dark:text-slate-200 cursor-pointer'
                }`}
              >
                {!roomConfirmed ? (
                  <>
                    <Lock className="w-3.5 h-3.5" /> Mode Live
                  </>
                ) : lockFlags.isLiveLockedOut ? (
                  <>
                    <Lock className="w-3.5 h-3.5" /> Mode Live (Terkunci)
                  </>
                ) : (
                  <>
                    <Hourglass className="w-3.5 h-3.5" /> Mode Live
                  </>
                )}
              </button>
            </div>

            <div className="pt-2 text-xs text-slate-700 dark:text-slate-300">
              {sessionMode === 'unconfigured' && (
                <span>
                  Status: <strong className="text-amber-700 dark:text-amber-300">Menunggu Admin</strong>{' '}
                  — Pilih <strong>Mode Bebas</strong> atau <strong>Mode Live</strong>{' '}
                  terlebih dahulu.
                </span>
              )}
              {sessionMode === 'free_waiting' && (
                <span>
                  Status:{' '}
                  <strong className="text-emerald-700 dark:text-emerald-300">
                    Mode Bebas Siap (Menunggu Start)
                  </strong>{' '}
                  — {waitingPlayers.length} peserta standby. Kamu masih bebas
                  mengubah pengaturan atau ganti ke Mode Live sebelum menekan{' '}
                  <strong>Mulai Kuis</strong> di bar melayang bawah.
                </span>
              )}
              {sessionMode === 'free' && (
                <span>
                  Status:{' '}
                  <strong className="text-emerald-700 dark:text-emerald-400">
                    {isSessionTimeExpired(sessionState, settings)
                      ? 'Mode Bebas · Waktu Habis'
                      : 'Mode Bebas Berlangsung'}
                  </strong>{' '}
                  — {lockFlags.freshActiveCount} peserta sedang bermain,{' '}
                  {sortedLeaderboard.length} peserta selesai.
                </span>
              )}
              {sessionMode === 'live_waiting' && (
                <span>
                  Status:{' '}
                  <strong className="text-amber-700 dark:text-amber-300">
                    Mode Live Siap (Ruang Tunggu Dibuka)
                  </strong>{' '}
                  — {waitingPlayers.length} peserta standby. Kamu masih bisa
                  beralih ke Mode Bebas sebelum menekan{' '}
                  <strong>Mulai Kuis</strong> di bar melayang bawah.
                </span>
              )}
              {sessionMode === 'live_started' && (
                <span>
                  Status:{' '}
                  <strong className="text-rose-700 dark:text-rose-400">
                    {isSessionTimeExpired(sessionState, settings)
                      ? 'Mode Live · Waktu Habis'
                      : 'Live Berlangsung'}
                  </strong>{' '}
                  — {lockFlags.freshActiveCount} peserta aktif bermain.
                </span>
              )}
              {sessionMode === 'ended' && (
                <span>
                  Status:{' '}
                  <strong className="text-rose-700 dark:text-rose-300">
                    Sesi Diakhiri Admin
                  </strong>{' '}
                  — Hasil peserta telah dikumpulkan dan leaderboard tetap tersimpan.
                  Buka tombol <strong>Quick Actions</strong> (ikon petir) lalu pilih{' '}
                  <strong>Reset Mode Sesi</strong> untuk membuka sesi baru.
                </span>
              )}
            </div>

            {/* Kontrol Host-Paced Live & Monitor Boss/Reaksi */}
            {settings.hostPaced && sessionMode === 'live_started' && (
              <div
                data-testid="host-paced-control-panel"
                className="glass-tile border-sky-400/40 rounded-2xl p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-sky-800 dark:text-sky-200">
                    <Radio className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                    <span>
                      Kontrol Live Serentak (Soal #
                      {(sessionState?.syncQuestionIndex ?? 0) + 1} /{' '}
                      {effectiveDeckSize})
                    </span>
                  </div>
                  <span className="font-mono-num text-[11px] font-bold text-amber-700 dark:text-amber-300">
                    Menjawab:{' '}
                    {
                      freshActivePlayers.filter(
                        (ap) =>
                          (ap.syncAnsweredIndex ?? -1) >=
                          (sessionState?.syncQuestionIndex ?? 0)
                      ).length
                    }
                    /{freshActivePlayers.length}
                  </span>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {questions[sessionState?.syncQuestionIndex ?? 0]?.question}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    data-testid="host-reveal-answer-btn"
                    disabled={sessionState?.syncPhase === 'reveal'}
                    onClick={() => {
                      playPopClickFx();
                      onHostRevealAnswer?.();
                    }}
                    className={`px-4 py-2 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 ${
                      sessionState?.syncPhase === 'reveal'
                        ? 'bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-500 cursor-not-allowed'
                        : 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>
                      {sessionState?.syncPhase === 'reveal'
                        ? 'Pembahasan Dibuka'
                        : 'Buka Pembahasan'}
                    </span>
                  </button>
                  <button
                    type="button"
                    data-testid="host-next-question-btn"
                    onClick={() => {
                      playPopClickFx();
                      onHostNextQuestion?.();
                    }}
                    className="px-4 py-2 rounded-full text-xs font-extrabold bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-400 dark:hover:bg-emerald-300 text-white dark:text-slate-950 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <StepForward className="w-3.5 h-3.5" />
                    <span>
                      {(sessionState?.syncQuestionIndex ?? 0) + 1 >=
                      effectiveDeckSize
                        ? 'Akhiri & Tampilkan Podium'
                        : 'Lanjut Soal Berikutnya'}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {settings.gameplayMode === 'boss_raid' && bossState && (
              <div className="pt-2">
                <BossRaidHud bossState={bossState} compact />
              </div>
            )}

            {liveReactions.length > 0 && (
              <div className="pt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300 mr-1">
                  Sorakan Live:
                </span>
                {liveReactions.slice(0, 8).map((rx) => (
                  <span
                    key={rx.id}
                    className="text-[11px] px-2.5 py-0.5 rounded-full glass-tile text-slate-700 dark:text-slate-200"
                  >
                    <strong className="text-sky-700 dark:text-sky-300">{rx.senderName}:</strong>{' '}
                    {rx.label}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Ruang Tunggu Live & Monitor Live (2 Kolom Seimbang) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="glass-tile rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Peserta Standby di Ruang Tunggu ({waitingPlayers.length})
                  </h3>
                </div>
                <span className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                  {sessionMode === 'free_waiting' || sessionMode === 'free'
                    ? 'Mode Bebas'
                    : 'Mode Live'}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto pr-1">
                {waitingPlayers.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Belum ada peserta menunggu di lobby live.
                  </p>
                ) : (
                  waitingPlayers.map((p) => (
                    <span
                      key={p.deviceId}
                      className="px-3 py-1 rounded-full bg-slate-900/[0.04] dark:bg-white/[0.06] text-xs text-slate-800 dark:text-slate-200 font-semibold"
                    >
                      {p.name}
                      {p.teamName ? (
                        <span className="ml-1 text-[11px] text-sky-700 dark:text-sky-300">
                          ({p.teamName})
                        </span>
                      ) : null}
                    </span>
                  ))
                )}
              </div>
            </div>

            <div className="glass-tile rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Pantau Live: Sedang Mengerjakan ({freshActivePlayers.length})
                  </h3>
                </div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Update tiap soal
                </span>
              </div>

              {freshActivePlayers.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Belum ada peserta yang sedang aktif menjawab kuis saat ini.
                </p>
              ) : (
                <div className="divide-y divide-slate-200/70 dark:divide-white/[0.07] max-h-48 overflow-y-auto pr-1">
                  {freshActivePlayers.map((ap) => (
                    <div
                      key={ap.deviceId}
                      className="py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 dark:text-white truncate">
                          {ap.name}
                          {ap.teamName ? (
                            <span className="ml-1 text-[11px] text-sky-700 dark:text-sky-300">
                              ({ap.teamName})
                            </span>
                          ) : null}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-num">
                          Soal {ap.currentQuestion || 1}/
                          {ap.totalQuestions || questions.length}
                        </div>
                      </div>
                      <div className="font-mono-num font-extrabold text-amber-600 dark:text-amber-400 shrink-0">
                        {ap.score ?? 0}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Klasemen Live di Panel Admin */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 dark:border-white/[0.08] pb-2.5">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Klasemen Leaderboard Live ({mergedAdminLeaderboard.length})
                </h3>
              </div>
              <div className="inline-flex items-center gap-5">
                <button
                  type="button"
                  onClick={() => {
                    playPopClickFx();
                    setAdminLbTab('individual');
                  }}
                  className={`pb-1 text-xs font-bold border-b-2 cursor-pointer transition-colors ${
                    adminLbTab === 'individual'
                      ? 'border-emerald-500 dark:border-emerald-400 text-slate-900 dark:text-white'
                      : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  Individu
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playPopClickFx();
                    setAdminLbTab('team');
                  }}
                  className={`pb-1 text-xs font-bold border-b-2 cursor-pointer inline-flex items-center gap-1 transition-colors ${
                    adminLbTab === 'team'
                      ? 'border-emerald-500 dark:border-emerald-400 text-slate-900 dark:text-white'
                      : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <Users className="w-3 h-3" /> Tim ({teamAdminLeaderboard.length})
                </button>
              </div>
            </div>

            {mergedAdminLeaderboard.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">
                Belum ada skor peserta yang tercatat di ruangan ini.
              </p>
            ) : adminLbTab === 'individual' ? (
              <div className="divide-y divide-slate-200/70 dark:divide-white/[0.07] max-h-56 overflow-y-auto">
                {mergedAdminLeaderboard.map((row, idx) => (
                  <div
                    key={row.deviceId}
                    className="flex items-center justify-between gap-3 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono-num font-extrabold text-amber-700 dark:text-amber-300 w-6 shrink-0">
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <span className="font-bold text-slate-900 dark:text-white truncate">
                          {row.name}
                        </span>
                        {row.teamName && (
                          <span className="ml-1.5 text-[11px] text-sky-700 dark:text-sky-300">
                            · Tim {row.teamName}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 font-mono-num">
                      <span
                        className={`text-[11px] ${
                          row.status === 'finished'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-sky-700 dark:text-sky-300'
                        }`}
                      >
                        {row.status === 'finished'
                          ? `Selesai (${row.correct}/${row.totalQuestions})`
                          : `Soal ${row.currentQuestion}/${row.totalQuestions}`}
                      </span>
                      <span className="font-extrabold text-amber-600 dark:text-amber-400 min-w-[40px] text-right">
                        {row.score}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="divide-y divide-slate-200/70 dark:divide-white/[0.07] max-h-56 overflow-y-auto">
                {teamAdminLeaderboard.map((t, idx) => (
                  <div
                    key={t.teamName}
                    className="flex items-center justify-between gap-3 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono-num font-extrabold text-sky-700 dark:text-sky-300 w-6 shrink-0">
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 dark:text-white truncate">
                          {t.teamName}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {t.memberCount} anggota · {t.members.join(', ')}
                        </div>
                      </div>
                    </div>
                    <span className="font-mono-num font-extrabold text-amber-600 dark:text-amber-400 shrink-0">
                      {t.totalScore}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: GAMIFIKASI */}
      {activeTab === 'gamification' && (
        <div className="space-y-7">
          {/* Master Saklar Gamifikasi */}
          <div className="pb-5 border-b border-slate-200/70 dark:border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Gamepad2 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Aktifkan Fitur Gamifikasi
                </h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${
                    gamificationActive
                      ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-200/70 dark:bg-white/[0.06] border-slate-300 dark:border-white/10 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {gamificationActive ? 'Aktif' : 'Nonaktif'}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
                {gamificationActive
                  ? settings.gameplayMode === 'voyage'
                    ? 'Pemain mendapatkan Streak kombo, Buff Kapal (Layar Emas 2x, Teropong Bajak Laut, Lambung Baja), serta Debuff Bajak Laut (Jangkar Es #1, Kabut Kompas, Puting Beliung Samudra) saat berlayar.'
                    : 'Pemain mendapatkan Streak kombo, Buff (Skor 2x, 50:50, Perisai), serta Debuff serangan lawan (Bekukan #1, Acak Opsi, Puting Beliung) saat kuis berlangsung.'
                  : 'Mode kuis murni tanpa item Buff, Debuff, sabotase lawan, maupun pelacak Streak. Skor murni dihitung dari ketepatan jawaban dan kecepatan.'}
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={gamificationActive}
              aria-label="Aktifkan Fitur Gamifikasi"
              onClick={() => {
                playPopClickFx();
                const nextEnabled = !gamificationActive;
                onUpdateSettings({
                  ...settings,
                  gamificationEnabled: nextEnabled,
                });
                onNotify(
                  nextEnabled
                    ? 'Fitur Gamifikasi (Buff, Debuff & Streak) diaktifkan.'
                    : 'Fitur Gamifikasi dimatikan (mode kuis murni).'
                );
              }}
              className={`arcade-btn px-4 py-2.5 rounded-full text-xs font-extrabold border inline-flex items-center gap-2.5 cursor-pointer shrink-0 whitespace-nowrap ${
                gamificationActive
                  ? 'bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-400 dark:hover:bg-emerald-300 text-white dark:text-slate-950 border-emerald-500 dark:border-emerald-300'
                  : 'glass-tile text-slate-700 dark:text-slate-200'
              }`}
            >
              <span
                className={`w-8 h-4 rounded-full p-0.5 transition-colors inline-flex items-center ${
                  gamificationActive
                    ? 'bg-slate-950/30 justify-end'
                    : 'bg-slate-400 dark:bg-slate-700 justify-start'
                }`}
              >
                <span className="w-3 h-3 rounded-full bg-white shadow" />
              </span>
              <span>{gamificationActive ? 'Gamifikasi ON' : 'Gamifikasi OFF'}</span>
            </button>
          </div>

          {/* Mode Gameplay & Kepesertaan (Kepesertaan Solo/Tim hanya tampil pada Mode Berlayar Pulau) */}
          <div
            className={`grid grid-cols-1 gap-5 ${
              settings.gameplayMode === 'voyage' ? 'lg:grid-cols-2' : ''
            }`}
          >
            <div className="glass-tile rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
                  <Ship className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <span>Mode Gameplay</span>
                </div>
                <span className="text-[11px] font-mono-num text-sky-700 dark:text-sky-300 font-semibold">
                  {settings.gameplayMode === 'voyage'
                    ? `${previewIslandCount} Pulau (${effectiveDeckSize} soal ÷ 5)`
                    : getGameplayModeLabel(settings.gameplayMode)}
                </span>
              </div>
              <div
                className={`grid grid-cols-2 gap-2.5 ${
                  settings.gameplayMode === 'voyage' ? '' : 'sm:grid-cols-4'
                }`}
              >
                <button
                  type="button"
                  data-testid="admin-mode-classic-btn"
                  onClick={() => {
                    playPopClickFx();
                    onUpdateSettings({ ...settings, gameplayMode: 'classic' });
                    onNotify('Mode gameplay diatur ke Kuis Klasik.');
                  }}
                  className={`px-3 py-2.5 rounded-lg text-xs font-bold border inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                    settings.gameplayMode === 'classic'
                      ? 'bg-emerald-600 text-white border-emerald-500 dark:bg-emerald-400 dark:text-slate-950 dark:border-emerald-300'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100 dark:bg-[#131A3A] dark:text-slate-300 dark:border-[#253059] dark:hover:text-white'
                  }`}
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Kuis Klasik</span>
                </button>
                <button
                  type="button"
                  data-testid="admin-mode-voyage-btn"
                  onClick={() => {
                    playPopClickFx();
                    onUpdateSettings({ ...settings, gameplayMode: 'voyage' });
                    onNotify('Mode gameplay diatur ke Berlayar Harta Karun.');
                  }}
                  className={`px-3 py-2.5 rounded-lg text-xs font-bold border inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                    settings.gameplayMode === 'voyage'
                      ? 'bg-sky-600 text-white border-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:border-sky-300'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100 dark:bg-[#131A3A] dark:text-slate-300 dark:border-[#253059] dark:hover:text-white'
                  }`}
                >
                  <Ship className="w-3.5 h-3.5" />
                  <span>Berlayar Pulau</span>
                </button>
                <button
                  type="button"
                  data-testid="admin-mode-survival-btn"
                  onClick={() => {
                    playPopClickFx();
                    onUpdateSettings({ ...settings, gameplayMode: 'survival' });
                    onNotify('Mode Survival Battle Royale (Nyawa Hati) diaktifkan.');
                  }}
                  className={`px-3 py-2.5 rounded-lg text-xs font-bold border inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                    settings.gameplayMode === 'survival'
                      ? 'bg-rose-600 text-white border-rose-500 dark:bg-rose-400 dark:text-slate-950 dark:border-rose-300'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100 dark:bg-[#131A3A] dark:text-slate-300 dark:border-[#253059] dark:hover:text-white'
                  }`}
                >
                  <Heart className="w-3.5 h-3.5" />
                  <span>Survival 3 Nyawa</span>
                </button>
                <button
                  type="button"
                  data-testid="admin-mode-boss-btn"
                  onClick={() => {
                    playPopClickFx();
                    onUpdateSettings({ ...settings, gameplayMode: 'boss_raid' });
                    onNotify('Mode Co-op Boss Raid Nusantara diaktifkan.');
                  }}
                  className={`px-3 py-2.5 rounded-lg text-xs font-bold border inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                    settings.gameplayMode === 'boss_raid'
                      ? 'bg-amber-400 text-slate-950 border-amber-400 dark:border-amber-300'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100 dark:bg-[#131A3A] dark:text-slate-300 dark:border-[#253059] dark:hover:text-white'
                  }`}
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>Boss Raid Co-op</span>
                </button>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {settings.gameplayMode === 'voyage'
                  ? 'Setiap 5 soal kapal berlayar menuju 12 tema pulau Nusantara & hadiah peti pulau.'
                  : settings.gameplayMode === 'survival'
                    ? 'Peserta memulai dengan nyawa hati. Jawaban salah mengurangi hati hingga jadi Penonton.'
                    : settings.gameplayMode === 'boss_raid'
                      ? 'Seluruh peserta bekerja sama mengurangi HP Bos Nusantara dalam 3 fase serangan.'
                      : 'Kuis klasik cepat dengan kombo Fever, Petunjuk, dan papan peringkat.'}
              </p>

              {/* Pengaturan Khusus Survival / Boss Raid */}
              {settings.gameplayMode === 'survival' && (
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-[#253059]">
                  <label
                    htmlFor="admin-starting-lives"
                    className="text-xs font-bold text-rose-700 dark:text-rose-300"
                  >
                    Nyawa Hati Awal
                  </label>
                  <select
                    id="admin-starting-lives"
                    value={settings.startingLives ?? 3}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        startingLives: Number(e.target.value),
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#131A3A] border border-slate-300 dark:border-[#253059] text-xs font-mono-num font-bold text-slate-900 dark:text-white"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n} Hati
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {settings.gameplayMode === 'boss_raid' && (
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-[#253059]">
                  <label
                    htmlFor="admin-boss-preset"
                    className="text-xs font-bold text-amber-700 dark:text-amber-300"
                  >
                    Pilih Bos Nusantara
                  </label>
                  <select
                    id="admin-boss-preset"
                    value={settings.bossPresetId || 'naga_basuki'}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        bossPresetId: e.target.value as BossPresetId,
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#131A3A] border border-slate-300 dark:border-[#253059] text-xs font-bold text-slate-900 dark:text-white"
                  >
                    {Object.values(BOSS_PRESETS).map((bp) => (
                      <option key={bp.id} value={bp.id}>
                        {bp.name} (HP {bp.baseHp})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <AnimatePresence initial={false}>
              {settings.gameplayMode === 'voyage' && (
                <motion.div
                  key="voyage-participation-panel"
                  data-testid="admin-voyage-participation-card"
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.98 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="glass-tile rounded-2xl p-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
                      <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span>Kepesertaan (Solo / Tim)</span>
                    </div>
                    <span className="text-[11px] font-mono-num text-emerald-700 dark:text-emerald-300 font-semibold">
                      Aktif di Berlayar
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'either', label: 'Bebas' },
                        { id: 'solo', label: 'Solo Saja' },
                        { id: 'team', label: 'Tim Saja' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          playPopClickFx();
                          onUpdateSettings({
                            ...settings,
                            participationMode: opt.id,
                          });
                        }}
                        className={`px-3 py-2.5 rounded-full text-xs font-bold border cursor-pointer ${
                          (settings.participationMode || 'either') === opt.id
                            ? 'bg-emerald-600 text-white border-emerald-500 dark:bg-emerald-400 dark:text-slate-950 dark:border-emerald-300'
                            : 'glass-tile text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Atur apakah pelaut boleh memilih bermain Solo atau Tim / Kru di halaman beranda.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Mekanik Tempo, Taruhan, Blitz, Fever & Petunjuk */}
          <div className="pt-5 border-t border-slate-200/70 dark:border-white/[0.08] space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <Coins className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Mekanik Tempo, Taruhan, Blitz, Fever &amp; Petunjuk</span>
              </div>
              <div className="flex items-center gap-2">
                <label
                  htmlFor="admin-hints-per-game"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-300 inline-flex items-center gap-1"
                >
                  <Lightbulb className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300" />
                  <span>Kuota Petunjuk:</span>
                </label>
                <select
                  id="admin-hints-per-game"
                  value={settings.hintsPerGame ?? 2}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      hintsPerGame: Number(e.target.value),
                    })
                  }
                  className="px-3 py-1 rounded-full bg-white/80 dark:bg-white/[0.06] border border-slate-300/70 dark:border-white/15 text-xs font-mono-num font-bold text-slate-900 dark:text-white"
                >
                  {[0, 1, 2, 3, 5].map((n) => (
                    <option key={n} value={n}>
                      {n === 0 ? 'Nonaktif (0)' : `${n}x / Sesi`}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                {
                  key: 'hostPaced',
                  label: 'Serentak Host (Kahoot)',
                  desc: 'Host pimpin perpindahan tiap soal di Mode Live.',
                  checked: Boolean(settings.hostPaced),
                },
                {
                  key: 'wagerEnabled',
                  label: 'Ronde Taruhan Poin',
                  desc: 'Peserta bisa pertaruhkan 25%–100% poin pada soal khusus.',
                  checked: Boolean(settings.wagerEnabled),
                },
                {
                  key: 'blitzEnabled',
                  label: 'Ronde Blitz Cepat 2x',
                  desc: 'Soal kilat poin ganda dengan timer 60% lebih singkat.',
                  checked: Boolean(settings.blitzEnabled),
                },
                {
                  key: 'feverEnabled',
                  label: 'Mode Fever Kombo',
                  desc: '3x benar beruntun = 1.5x poin, 5x+ = Super Fever 2x.',
                  checked: settings.feverEnabled !== false,
                },
              ].map((tog) => (
                <label
                  key={tog.key}
                  className={`glass-tile p-3.5 rounded-2xl text-left flex items-start justify-between gap-2.5 cursor-pointer transition-colors ${
                    tog.checked
                      ? 'border-sky-400/60 bg-sky-500/10 dark:bg-sky-500/10'
                      : ''
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      {tog.label}
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                      {tog.desc}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={tog.checked}
                    onChange={(e) => {
                      playPopClickFx();
                      onUpdateSettings({
                        ...settings,
                        [tog.key]: e.target.checked,
                      });
                    }}
                    className="mt-1 accent-amber-500 dark:accent-amber-400 w-4 h-4 shrink-0 cursor-pointer"
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Ringkasan Mekanik & Pilih Fitur Gamifikasi */}
          <div className="pt-5 border-t border-slate-200/70 dark:border-white/[0.08] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Pilih Fitur Buff &amp; Debuff ({activePowerups.length}/
                  {ALL_POWERUP_IDS.length} Aktif
                  {freeModePausedDebuffs ? ' · Mode Bebas' : ''})
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-num">
                <span className="px-2.5 py-0.5 rounded-full glass-tile text-amber-700 dark:text-amber-300 font-semibold">
                  Streak: {streakEnabledSetting ? `${streakTargetPreview} benar` : 'OFF'}
                </span>
                <span className="px-2.5 py-0.5 rounded-full glass-tile text-sky-700 dark:text-sky-300 font-semibold">
                  Drop Debuff:{' '}
                  {freeModePausedDebuffs
                    ? 'Dijeda (Mode Bebas)'
                    : milestoneDropsEnabledSetting &&
                        hasEnabledDebuffs &&
                        debuffMilestonesPreview.length > 0
                      ? `#${debuffMilestonesPreview.join(', #')}`
                      : 'Nonaktif'}
                </span>
              </div>
            </div>

            {freeModePausedDebuffs && gamificationActive && (
              <div
                data-testid="admin-free-mode-debuff-notice"
                className="rounded-2xl bg-sky-500/10 border border-sky-400/35 px-4 py-3 text-xs text-sky-900 dark:text-sky-200 flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 text-sky-600 dark:text-sky-300 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <strong>Debuff Otomatis Dijeda di Mode Bebas:</strong> Peserta mengerjakan kapan saja secara asinkron, sehingga serangan antar-pemain (<em>Bekukan Pemimpin, Acak Jawaban, Badai Nusantara</em>) &amp; drop milestone debuff tidak dijalankan. Item <strong>Buff diri sendiri</strong> (<em>Skor 2x, 50:50, Perisai</em>) tetap aktif penuh!
                </div>
              </div>
            )}

            {/* Kontrol Mekanik Sumber Item */}
            <div
              className={`grid grid-cols-1 sm:grid-cols-2 gap-3 transition-opacity ${
                gamificationActive ? 'opacity-100' : 'opacity-50'
              }`}
            >
              <button
                type="button"
                role="switch"
                aria-checked={streakEnabledSetting}
                disabled={!gamificationActive}
                onClick={() => {
                  playPopClickFx();
                  const nextVal = !streakEnabledSetting;
                  onUpdateSettings({ ...settings, streakEnabled: nextVal });
                  onNotify(
                    nextVal
                      ? 'Hadiah Streak jawaban benar diaktifkan.'
                      : 'Hadiah Streak jawaban benar dimatikan.'
                  );
                }}
                className={`glass-tile p-3.5 rounded-2xl text-left flex items-center justify-between gap-3 transition-colors ${
                  !gamificationActive
                    ? 'cursor-not-allowed'
                    : streakEnabledSetting
                      ? 'cursor-pointer border-amber-400/50 bg-amber-500/10'
                      : 'cursor-pointer'
                }`}
              >
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    Hadiah Streak Benar ({streakTargetPreview}x)
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                    Beri Buff/Debuff aktif setiap menjawab benar beruntun.
                  </div>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono-num font-extrabold shrink-0 ${
                    streakEnabledSetting
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-200/70 text-slate-600 dark:bg-white/[0.06] dark:text-slate-400'
                  }`}
                >
                  {streakEnabledSetting ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={milestoneDropsEnabledSetting}
                disabled={!gamificationActive}
                onClick={() => {
                  playPopClickFx();
                  const nextVal = !milestoneDropsEnabledSetting;
                  onUpdateSettings({
                    ...settings,
                    milestoneDropsEnabled: nextVal,
                  });
                  onNotify(
                    nextVal
                      ? 'Drop Debuff otomatis di milestone soal diaktifkan.'
                      : 'Drop Debuff otomatis di milestone soal dimatikan.'
                  );
                }}
                className={`glass-tile p-3.5 rounded-2xl text-left flex items-center justify-between gap-3 transition-colors ${
                  !gamificationActive
                    ? 'cursor-not-allowed'
                    : milestoneDropsEnabledSetting
                      ? 'cursor-pointer border-sky-400/50 bg-sky-500/10'
                      : 'cursor-pointer'
                }`}
              >
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    Drop Debuff Milestone Soal
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                    {freeModePausedDebuffs
                      ? 'Dijeda saat Mode Bebas aktif (aktif kembali di Mode Live).'
                      : hasEnabledDebuffs
                        ? 'Beri Debuff acak di tengah kuis agar persaingan seru.'
                        : 'Aktifkan minimal 1 item Debuff di bawah agar drop berjalan.'}
                  </div>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono-num font-extrabold shrink-0 ${
                    freeModePausedDebuffs
                      ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                      : milestoneDropsEnabledSetting && hasEnabledDebuffs
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-200/70 text-slate-600 dark:bg-white/[0.06] dark:text-slate-400'
                  }`}
                >
                  {freeModePausedDebuffs
                    ? 'JEDA'
                    : milestoneDropsEnabledSetting
                      ? 'ON'
                      : 'OFF'}
                </span>
              </button>
            </div>

            {/* Preset Cepat Pilihan Item */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-xs text-slate-600 dark:text-slate-400">
                Klik item di bawah untuk menyalakan/mematikan satu per satu, atau
                pilih cepat:
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  {
                    id: 'all',
                    label: 'Semua (6)',
                    list: [...ALL_POWERUP_IDS] as PowerupId[],
                    msg: 'Semua 6 item Buff & Debuff diaktifkan.',
                  },
                  {
                    id: 'buffs',
                    label: 'Buff Saja',
                    list: ['DOUBLE_SCORE', 'FIFTY_FIFTY', 'SHIELD'] as PowerupId[],
                    msg: 'Hanya item Buff (Skor 2x, 50:50, Perisai) yang diaktifkan.',
                  },
                  {
                    id: 'double',
                    label: 'Hanya Skor 2x',
                    list: ['DOUBLE_SCORE'] as PowerupId[],
                    msg: 'Hanya Buff Skor 2x yang dinyalakan.',
                  },
                  {
                    id: 'none',
                    label: 'Kosongkan',
                    list: [] as PowerupId[],
                    msg: 'Semua item Buff & Debuff dimatikan.',
                  },
                ].map((preset) => {
                  const isExactMatch =
                    configuredPowerups.length === preset.list.length &&
                    preset.list.every((pid) => configuredPowerups.includes(pid));
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={!gamificationActive}
                      onClick={() => {
                        playPopClickFx();
                        onUpdateSettings({
                          ...settings,
                          enabledPowerups: preset.list,
                        });
                        onNotify(preset.msg);
                      }}
                      className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                        !gamificationActive
                          ? 'cursor-not-allowed opacity-50 bg-slate-100/60 text-slate-400 border-slate-200 dark:bg-white/[0.03] dark:text-slate-400 dark:border-white/[0.06]'
                          : isExactMatch
                            ? 'cursor-pointer bg-amber-400 text-slate-950 border-amber-400 dark:border-amber-300'
                            : 'cursor-pointer glass-tile text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Grid Toggle Setiap Item Buff / Debuff */}
            <div
              className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 transition-opacity ${
                gamificationActive ? 'opacity-100' : 'opacity-50'
              }`}
            >
              {Object.values(POWERUP_CATALOG).map((item) => {
                const isItemOn = configuredPowerups.includes(item.id);
                const spec = getPowerupDisplaySpec(
                  item.id,
                  settings.gameplayMode
                );
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={isItemOn}
                    disabled={!gamificationActive}
                    onClick={() => {
                      playPopClickFx();
                      const nextList = togglePowerupInList(
                        configuredPowerups,
                        item.id
                      );
                      onUpdateSettings({
                        ...settings,
                        enabledPowerups: nextList,
                      });
                      const turnedOn = nextList.includes(item.id);
                      onNotify(
                        turnedOn
                          ? `${spec.name} dinyalakan.`
                          : `${spec.name} dimatikan.`
                      );
                    }}
                    className={`glass-tile rounded-2xl p-4 text-left flex items-start justify-between gap-2.5 transition-all ${
                      !gamificationActive
                        ? 'cursor-not-allowed opacity-60'
                        : isItemOn
                          ? item.kind === 'buff'
                            ? 'cursor-pointer border-emerald-400/60'
                            : 'cursor-pointer border-rose-400/60'
                          : 'cursor-pointer opacity-60 hover:opacity-90'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-slate-900/[0.05] dark:bg-white/[0.06] flex items-center justify-center shrink-0">
                        {renderCatalogIcon(item.id)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs font-bold text-slate-900 dark:text-white">
                          <span>{spec.name}</span>
                          <span className="text-slate-400 dark:text-slate-500" aria-hidden="true">
                            ·
                          </span>
                          <span
                            className={
                              item.kind === 'buff'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }
                          >
                            {item.kind === 'buff'
                              ? settings.gameplayMode === 'voyage'
                                ? 'Buff Kapal'
                                : 'Buff'
                              : settings.gameplayMode === 'voyage'
                                ? 'Debuff Bajak Laut'
                                : 'Debuff'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 leading-snug">
                          {spec.desc}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-mono-num font-extrabold shrink-0 ${
                        freeModePausedDebuffs && item.kind === 'debuff'
                          ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                          : isItemOn
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-slate-200/70 text-slate-600 dark:bg-white/[0.06] dark:text-slate-400'
                      }`}
                    >
                      {freeModePausedDebuffs && item.kind === 'debuff'
                        ? 'JEDA (BEBAS)'
                        : isItemOn
                          ? 'ON'
                          : 'OFF'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PENGATURAN & TAMPILAN */}
      {activeTab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Kolom Kiri: Pengaturan Waktu, Soal & Tampilan (Aliran terbuka berbasis pemisah halus) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
                <SlidersHorizontal className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Pengaturan Kuis, Timer &amp; Tampilan</span>
              </div>
              <div className="h-[2px] w-10 bg-gradient-to-r from-emerald-400 to-cyan-400 rounded-full" />
            </div>

            <div className="divide-y divide-slate-200/70 dark:divide-white/[0.08]">
              {/* Timer Kuis Global (Menit) */}
              <div className="py-4 space-y-3">
                <div>
                  <label
                    htmlFor="admin-quiz-duration"
                    className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5"
                  >
                    <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <span>Timer Kuis Global (Menit)</span>
                  </label>
                  <span className="block text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    Isi &gt; 0 (mis. 30 menit) untuk mematikan timer per-soal dan
                    memakai 1 timer kuis gabungan.
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {[0, 5, 10, 15, 30, 45, 60].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        playPopClickFx();
                        setDurationDraft(String(preset));
                        onUpdateSettings({
                          ...settings,
                          quizDurationMinutes: preset,
                        });
                        onNotify(
                          preset === 0
                            ? 'Timer dikembalikan ke hitungan per-soal.'
                            : `Timer kuis global diatur ke ${preset} menit.`
                        );
                      }}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-mono-num font-bold border transition cursor-pointer ${
                        Number(settings.quizDurationMinutes || 0) === preset
                          ? 'bg-emerald-500 text-slate-950 border-emerald-500 shadow-xs'
                          : 'bg-white/60 text-slate-700 border-slate-200/80 hover:border-emerald-400 dark:bg-white/[0.04] dark:text-slate-300 dark:border-white/[0.1] dark:hover:text-white'
                      }`}
                    >
                      {preset === 0 ? 'Per-Soal' : `${preset}m`}
                    </button>
                  ))}
                  <div className="flex items-center gap-2 ml-auto">
                    <input
                      id="admin-quiz-duration"
                      type="number"
                      min={0}
                      max={180}
                      value={durationDraft}
                      onChange={(e) => setDurationDraft(e.target.value)}
                      className="w-16 px-2 py-1 bg-transparent border-b-2 border-slate-300 dark:border-white/20 focus:border-emerald-500 text-slate-900 dark:text-white text-xs font-mono-num font-bold text-center focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        playPopClickFx();
                        const val = Math.max(
                          0,
                          Math.min(180, Math.floor(Number(durationDraft) || 0))
                        );
                        setDurationDraft(String(val));
                        onUpdateSettings({
                          ...settings,
                          quizDurationMinutes: val,
                        });
                        onNotify(
                          val === 0
                            ? 'Timer dikembalikan ke hitungan per-soal.'
                            : `Timer kuis global diatur ke ${val} menit.`
                        );
                      }}
                      className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-[11px] px-3.5 py-1.5 rounded-full cursor-pointer"
                    >
                      Set
                    </button>
                  </div>
                </div>
              </div>

              <label className="py-3.5 flex items-start justify-between gap-4 cursor-pointer group">
                <div>
                  <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-300 transition-colors">
                    Tampilkan Leaderboard Live ke Pemain
                  </div>
                  <div className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    Izinkan peserta melihat klasemen sementara di Lobby &amp; saat
                    kuis berlangsung.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(settings.showLiveLeaderboardToPlayers)}
                  onChange={(e) => {
                    playPopClickFx();
                    onUpdateSettings({
                      ...settings,
                      showLiveLeaderboardToPlayers: e.target.checked,
                    });
                  }}
                  className="mt-1 accent-emerald-500 w-4 h-4 cursor-pointer shrink-0"
                />
              </label>

              <label className="py-3.5 flex items-start justify-between gap-4 cursor-pointer group">
                <div>
                  <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-300 transition-colors">
                    Mode Latihan (Boleh Main Ulang)
                  </div>
                  <div className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    Buka kunci 1x per perangkat agar peserta bisa mengulang kuis.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.allowReplay}
                  onChange={(e) => {
                    playPopClickFx();
                    onUpdateSettings({ ...settings, allowReplay: e.target.checked });
                  }}
                  className="mt-1 accent-emerald-500 w-4 h-4 cursor-pointer shrink-0"
                />
              </label>

              <label className="py-3.5 flex items-start justify-between gap-4 cursor-pointer group">
                <div>
                  <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-300 transition-colors">
                    Acak Urutan Soal per Pemain
                  </div>
                  <div className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    Mencegah saling contek urutan nomor antar peserta.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.shuffleQuestions}
                  onChange={(e) => {
                    playPopClickFx();
                    onUpdateSettings({
                      ...settings,
                      shuffleQuestions: e.target.checked,
                    });
                  }}
                  className="mt-1 accent-emerald-500 w-4 h-4 cursor-pointer shrink-0"
                />
              </label>

              <label className="py-3.5 flex items-start justify-between gap-4 cursor-pointer group">
                <div>
                  <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-300 transition-colors">
                    Acak Posisi Opsi A–D
                  </div>
                  <div className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    Posisi opsi pilihan ganda &amp; multi-pilih diacak otomatis.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.shuffleOptions}
                  onChange={(e) => {
                    playPopClickFx();
                    onUpdateSettings({
                      ...settings,
                      shuffleOptions: e.target.checked,
                    });
                  }}
                  className="mt-1 accent-emerald-500 w-4 h-4 cursor-pointer shrink-0"
                />
              </label>

              <label className="py-3.5 flex items-start justify-between gap-4 cursor-pointer group">
                <div>
                  <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-300 transition-colors">
                    Mode Ringkas (Embed Google Sites)
                  </div>
                  <div className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    Menghemat padding vertikal untuk bingkai situs sempit.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.compactMode}
                  onChange={(e) => {
                    playPopClickFx();
                    onUpdateSettings({
                      ...settings,
                      compactMode: e.target.checked,
                    });
                  }}
                  className="mt-1 accent-emerald-500 w-4 h-4 cursor-pointer shrink-0"
                />
              </label>

              <div className="py-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <label
                    htmlFor="admin-q-limit"
                    className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white block"
                  >
                    Batas Jumlah Soal / Sesi
                  </label>
                  <span className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400">
                    Isi 0 untuk memakai semua ({questions.length}) soal.
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    id="admin-q-limit"
                    type="number"
                    min={0}
                    max={200}
                    value={limitDraft}
                    onChange={(e) => setLimitDraft(e.target.value)}
                    className="w-16 px-2 py-1 bg-transparent border-b-2 border-slate-300 dark:border-white/20 focus:border-emerald-500 text-slate-900 dark:text-white text-xs font-mono-num font-bold text-center focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      playPopClickFx();
                      const val = Math.max(0, Math.floor(Number(limitDraft) || 0));
                      setLimitDraft(String(val));
                      onUpdateSettings({ ...settings, questionLimit: val });
                      onNotify('Batas jumlah soal disimpan.');
                    }}
                    className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs px-4 py-1.5 rounded-full cursor-pointer"
                  >
                    Terapkan
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Kolom Kanan: Keamanan Admin, Bank Default & Ringkasan */}
          <div className="lg:col-span-5 space-y-5">
            <div className="glass-tile rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <KeyRound className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Ubah PIN Admin</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                PIN ini digunakan untuk membuka Panel Penyelenggara di ruangan
                aktif saat ini.
              </p>
              <div className="flex items-end gap-3">
                <input
                  type="text"
                  aria-label="PIN Admin Baru"
                  value={pinDraft}
                  onChange={(e) => setPinDraft(e.target.value)}
                  maxLength={10}
                  placeholder="Minimal 4 karakter"
                  className="flex-1 px-1 py-2 bg-transparent border-b-2 border-slate-300 dark:border-white/20 focus:border-emerald-500 text-slate-900 dark:text-white font-mono-num font-bold text-xs tracking-widest placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    playPopClickFx();
                    handleSavePin();
                  }}
                  className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs px-4 py-2 rounded-full cursor-pointer whitespace-nowrap"
                >
                  Simpan PIN
                </button>
              </div>
            </div>

            <div className="glass-tile rounded-2xl p-5 space-y-3">
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                Pemulihan Bank Soal Bawaan
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Kembalikan daftar soal pada ruangan aktif menjadi 30 soal trivia
                Nusantara bawaan apabila ingin memulai ulang materi.
              </p>
              <button
                type="button"
                onClick={() => {
                  playPopClickFx();
                  onResetDefaultQuestions();
                }}
                className="w-full bg-white/70 hover:bg-white dark:bg-white/[0.05] dark:hover:bg-white/[0.09] text-amber-700 dark:text-amber-300 border border-slate-200/80 dark:border-white/[0.1] font-bold text-xs px-4 py-2.5 rounded-full inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Muat Ulang 30 Soal Default
              </button>
            </div>

            <div className="pt-2 space-y-2.5">
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                Ringkasan Konfigurasi Aktif
              </div>
              <dl className="divide-y divide-slate-200/70 dark:divide-white/[0.07] text-xs">
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <dt className="text-slate-600 dark:text-slate-400">Ruang Aktif</dt>
                  <dd className="font-mono-num font-bold text-sky-700 dark:text-sky-300">
                    {roomCode ? `#${roomCode}` : 'UMUM'}
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <dt className="text-slate-600 dark:text-slate-400">Fitur Gamifikasi</dt>
                  <dd
                    className={`font-mono-num font-bold ${
                      gamificationActive
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {gamificationActive
                      ? `Aktif (${activePowerups.length}/${ALL_POWERUP_IDS.length} item)`
                      : 'Nonaktif'}
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <dt className="text-slate-600 dark:text-slate-400">Mode Gameplay</dt>
                  <dd className="font-mono-num font-bold text-slate-900 dark:text-white">
                    {settings.gameplayMode === 'voyage'
                      ? `Berlayar (${previewIslandCount} Pulau)`
                      : getGameplayModeLabel(settings.gameplayMode)}
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <dt className="text-slate-600 dark:text-slate-400">Timer Kuis</dt>
                  <dd className="font-mono-num font-bold text-amber-700 dark:text-amber-300">
                    {settings.quizDurationMinutes > 0
                      ? `Global ${settings.quizDurationMinutes} Menit`
                      : 'Per-Soal'}
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <dt className="text-slate-600 dark:text-slate-400">Tampilan &amp; Soal</dt>
                  <dd className="font-mono-num font-bold text-slate-800 dark:text-slate-200 text-right">
                    {effectiveDeckSize} Soal ·{' '}
                    {settings.compactMode ? 'Ringkas' : 'Normal'}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: STATISTIK & PESERTA */}
      {activeTab === 'stats' && (
        <div className="space-y-7">
          {/* Open KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/70 dark:divide-white/[0.08] py-4 border-y border-slate-200/70 dark:border-white/[0.08] font-mono-num">
            <div className="py-2 sm:py-0 sm:pr-5">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-sans">Total Peserta</div>
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
                {stats.totalPlayers}
              </div>
            </div>
            <div className="py-2 sm:py-0 sm:px-5">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-sans">Rata-rata Skor</div>
              <div className="text-2xl sm:text-3xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">
                {stats.avgScore}
              </div>
            </div>
            <div className="py-2 sm:py-0 sm:px-5">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-sans">Skor Tertinggi</div>
              <div className="text-2xl sm:text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
                {stats.maxScore}
              </div>
            </div>
            <div className="py-2 sm:py-0 sm:pl-5">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-sans">Rata-rata Benar</div>
              <div className="text-2xl sm:text-3xl font-extrabold text-sky-600 dark:text-sky-400 mt-1">
                {stats.avgCorrectPct}%
              </div>
            </div>
          </div>

          {/* Sorotan Soal Paling Sulit & Tercepat Dijawab */}
          {(questionInsights.hardestQuestion ||
            questionInsights.fastestQuestion) && (
            <div
              data-testid="admin-question-insights"
              className="grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              {questionInsights.hardestQuestion && (
                <div className="glass-tile rounded-2xl p-4 border-rose-200/70 dark:border-rose-400/25">
                  <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                    <span className="font-extrabold text-rose-700 dark:text-rose-300">
                      Soal Paling Sulit · #{questionInsights.hardestQuestion.index + 1}
                    </span>
                    <span className="font-mono-num font-bold text-rose-700 dark:text-rose-300">
                      {questionInsights.hardestQuestion.accuracyPct}% tepat
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white line-clamp-2">
                    {questionInsights.hardestQuestion.question}
                  </p>
                  <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1.5">
                    {questionInsights.hardestQuestion.category} ·{' '}
                    {questionInsights.hardestQuestion.answeredCount} jawaban tercatat
                  </div>
                </div>
              )}

              {questionInsights.fastestQuestion && (
                <div className="glass-tile rounded-2xl p-4 border-sky-200/70 dark:border-sky-400/25">
                  <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                    <span className="font-extrabold text-sky-700 dark:text-sky-300">
                      Soal Tercepat Dijawab · #{questionInsights.fastestQuestion.index + 1}
                    </span>
                    <span className="font-mono-num font-bold text-sky-700 dark:text-sky-300">
                      Rata-rata {questionInsights.fastestQuestion.avgTimeSec} dtk
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white line-clamp-2">
                    {questionInsights.fastestQuestion.question}
                  </p>
                  <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1.5">
                    {questionInsights.fastestQuestion.category}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Ketepatan Per Soal */}
          <div className="space-y-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Statistik Ketepatan Per Soal
              </h3>
              <div className="h-[2px] w-8 bg-gradient-to-r from-emerald-400 to-cyan-400 rounded-full mt-1" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-64 overflow-y-auto pr-1">
              {stats.questionStats.map((qs) => (
                <div
                  key={qs.index}
                  className="glass-tile rounded-2xl p-3.5"
                >
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span className="text-slate-700 dark:text-slate-300">
                      Soal {qs.index + 1} · {qs.category}
                    </span>
                    <span className="font-mono-num text-emerald-600 dark:text-emerald-400">
                      {qs.accuracyPct}% ({qs.correctTimes}/{qs.answeredCount})
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 truncate mb-2">
                    {qs.question}
                  </p>
                  <div className="w-full bg-slate-200/80 dark:bg-white/[0.08] h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-500 dark:bg-emerald-400 h-full rounded-full"
                      style={{ width: `${qs.accuracyPct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Tabel Peserta */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Data Peserta &amp; Kontrol Kunci Perangkat
                </h3>
                <div className="h-[2px] w-8 bg-gradient-to-r from-emerald-400 to-cyan-400 rounded-full mt-1" />
              </div>
              <button
                type="button"
                onClick={() => setConfirmResetAll(true)}
                className="text-xs bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/15 dark:hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-500/30 font-bold px-3.5 py-1.5 rounded-full inline-flex items-center gap-1.5 w-fit cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Reset Semua Skor Peserta
              </button>
            </div>

            <div className="glass-tile rounded-2xl overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="text-slate-500 dark:text-slate-400 border-b border-slate-200/70 dark:border-white/[0.08] text-xs">
                  <tr>
                    <th className="py-3 px-4">Rank</th>
                    <th className="py-3 px-4">Nama Peserta</th>
                    <th className="py-3 px-4 text-center">Benar</th>
                    <th className="py-3 px-4 text-right">Skor</th>
                    <th className="py-3 px-4">Waktu Selesai</th>
                    <th className="py-3 px-4 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/60 dark:divide-white/[0.07]">
                  {sortedLeaderboard.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-8 text-center text-slate-600 dark:text-slate-400 text-xs"
                      >
                        Belum ada data peserta.
                      </td>
                    </tr>
                  ) : (
                    sortedLeaderboard.map((p, idx) => (
                      <tr key={p.deviceId || idx} className="hover:bg-slate-100/60 dark:hover:bg-white/[0.03] transition-colors">
                        <td className="py-3 px-4 font-mono-num font-bold text-slate-900 dark:text-white">
                          #{idx + 1}
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                          <div className="flex items-center gap-2">
                            <PlayerAvatarBadge
                              avatarId={p.avatarId}
                              gameplayMode={settings.gameplayMode}
                              size="xs"
                            />
                            <span>{p.name}</span>
                          </div>
                          {p.teamName && (
                            <div className="text-[11px] text-sky-700 dark:text-sky-300 font-semibold mt-0.5">
                              Tim {p.teamName}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center font-mono-num text-emerald-600 dark:text-emerald-400 font-bold">
                          {p.correct}/{p.totalQuestions || questions.length}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num font-extrabold text-amber-600 dark:text-amber-400">
                          {p.score}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400">
                          {p.completedAt
                            ? new Date(p.completedAt).toLocaleString('id-ID')
                            : '-'}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setDetailPlayer(p)}
                              className="bg-white/80 hover:bg-white dark:bg-white/[0.06] dark:hover:bg-white/[0.12] text-sky-700 dark:text-sky-300 border border-slate-200/80 dark:border-white/[0.1] text-xs font-bold px-3 py-1 rounded-full inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Search className="w-3 h-3" /> Detail
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteOne(p)}
                              className="bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/15 dark:hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-500/30 text-xs font-bold px-3 py-1 rounded-full inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" /> Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: STUDIO BANK SOAL CRUD */}
      {activeTab === 'questions' && (
        <AdminQuestionManager
          questions={questions}
          filteredQuestions={filteredQuestions}
          dynamicCategories={dynamicCategories}
          qSearch={qSearch}
          qCatFilter={qCatFilter}
          qTypeFilter={qTypeFilter}
          onSearchChange={setQSearch}
          onCatFilterChange={setQCatFilter}
          onTypeFilterChange={setQTypeFilter}
          onOpenCreateModal={() => openCrudModal(-1)}
          onOpenEditModal={(idx) => openCrudModal(idx)}
          onDuplicateQuestion={(idx) => {
            const src = questions[idx];
            if (!src) return;
            const copy: Question = {
              ...src,
              id: `dup-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              question: `${src.question} (Salinan)`,
              options: Array.isArray(src.options) ? [...src.options] : undefined,
              answer: Array.isArray(src.answer) ? [...src.answer] : src.answer,
              acceptedAnswers: Array.isArray(src.acceptedAnswers)
                ? [...src.acceptedAnswers]
                : undefined,
              orderItems: Array.isArray(src.orderItems)
                ? [...src.orderItems]
                : undefined,
              matchPairs: Array.isArray(src.matchPairs)
                ? src.matchPairs.map((p) => ({ ...p }))
                : undefined,
            };
            onSaveQuestion(-1, copy);
            onNotify(`Soal #${idx + 1} berhasil diduplikat.`);
          }}
          onRequestDeleteQuestion={(idx) => setPendingDeleteQuestionIdx(idx)}
          onOpenImportModal={() => setImportOpen(true)}
          onExportQuestionsCsv={handleExportQuestionsCsv}
          onImportQuestions={onImportQuestions}
          onNotify={onNotify}
        />
      )}

      {/* TAB 6: PUBLISH & EMBED */}
      {activeTab === 'googlesites' && (
        <div className="space-y-6">
          <div className="flex items-start gap-3.5 pb-4 border-b border-slate-200/70 dark:border-white/[0.08]">
            <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-400/15 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
              <Code2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Publish ke GitHub Pages &amp; Embed Google Sites
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                File mandiri ini membawa UI pop &amp; suara interaktif, countdown 3-2-1, pengaturan sesi terbaru, {questions.length} soal aktif, PIN Admin, serta ruangan{' '}
                <strong className="text-slate-900 dark:text-slate-200">{roomCode || 'Umum'}</strong>.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="glass-tile rounded-2xl p-4 sm:p-5">
              <div className="text-xs font-extrabold text-amber-700 dark:text-amber-300 mb-2">
                Opsi 1 · GitHub Pages (Upload 1 File, Tanpa Terminal)
              </div>
              <ol className="text-xs text-slate-700 dark:text-slate-300 space-y-1.5 list-decimal list-inside leading-relaxed">
                <li>
                  Klik <strong>Unduh index.html (GitHub Pages)</strong> di bawah.
                </li>
                <li>
                  Buat repositori publik baru di <strong>github.com</strong> →{' '}
                  <strong>Add file → Upload files</strong> → upload{' '}
                  <code className="text-amber-700 dark:text-amber-300">index.html</code> →{' '}
                  <strong>Commit changes</strong>.
                </li>
                <li>
                  Buka <strong>Settings → Pages</strong> → Source{' '}
                  <strong>Deploy from a branch</strong> → pilih branch{' '}
                  <strong>main</strong> &amp; folder <strong>/ (root)</strong> →{' '}
                  <strong>Save</strong>.
                </li>
              </ol>
            </div>

            <div className="glass-tile rounded-2xl p-4 sm:p-5">
              <div className="text-xs font-extrabold text-emerald-700 dark:text-emerald-300 mb-2">
                Opsi 2 · Embed Langsung ke Google Sites
              </div>
              <ol className="text-xs text-slate-700 dark:text-slate-300 space-y-1.5 list-decimal list-inside leading-relaxed">
                <li>
                  Klik <strong>Salin Kode HTML Google Sites</strong> di bawah.
                </li>
                <li>
                  Di <strong>Google Sites</strong> → <strong>Sisipkan</strong> →{' '}
                  <strong>Sematkan (Embed)</strong> → tab{' '}
                  <strong>Sematkan Kode</strong> (atau tempel link GitHub Pages
                  lewat tab <strong>Berdasarkan URL</strong>).
                </li>
                <li>
                  Klik <strong>Berikutnya → Sisipkan</strong>, lalu tarik bingkai
                  hingga penuh &amp; publikasikan.
                </li>
              </ol>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleDownloadGithubPagesHtml}
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm px-5 py-2.5 rounded-full inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Download className="w-4 h-4" /> Unduh index.html (GitHub Pages)
            </button>
            <button
              type="button"
              onClick={handleCopySitesHtml}
              className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm px-5 py-2.5 rounded-full inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              {copiedSitesHtml ? (
                <>
                  <Check className="w-4 h-4" /> Tersalin!
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" /> Salin Kode HTML Google Sites
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownloadSitesHtml}
              className="bg-white/75 hover:bg-white dark:bg-white/[0.05] dark:hover:bg-white/[0.1] text-slate-900 dark:text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-full border border-slate-200/80 dark:border-white/[0.1] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" /> Unduh .html (Google Sites)
            </button>
          </div>

          <textarea
            readOnly
            aria-label="Kode HTML Embed & Publish"
            value={googleSitesHtml}
            rows={7}
            className="w-full p-4 rounded-2xl bg-slate-900 dark:bg-[#050914] border border-slate-300/60 dark:border-white/[0.1] text-slate-100 dark:text-slate-300 font-mono text-[11px] focus:outline-none"
          />
        </div>
      )}

      {/* Modal Detail Analisis Peserta */}
      {detailPlayer && detailMetrics && (
        <div className="fixed inset-0 bg-slate-900/50 dark:bg-slate-950/75 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white/95 dark:bg-[#0c1229]/95 backdrop-blur-2xl border border-slate-200/80 dark:border-white/[0.12] rounded-3xl p-6 sm:p-7 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200/70 dark:border-white/[0.08] pb-4 mb-4">
              <div>
                <div className="text-xs text-amber-700 dark:text-amber-300 font-semibold">
                  Analisis Detail Peserta
                </div>
                <h3 className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">
                  {detailPlayer.name}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 break-all">
                  ID: {detailPlayer.deviceId} · Selesai:{' '}
                  {detailPlayer.completedAt
                    ? new Date(detailPlayer.completedAt).toLocaleString('id-ID')
                    : '-'}
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup detail peserta"
                onClick={() => setDetailPlayer(null)}
                className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/70 dark:divide-white/[0.08] py-3 mb-4 border-y border-slate-200/70 dark:border-white/[0.08] font-mono-num">
              <div className="py-1.5 sm:py-0 sm:pr-3">
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-sans">Skor</div>
                <div className="text-lg font-extrabold text-amber-600 dark:text-amber-400">
                  {detailPlayer.score}
                </div>
              </div>
              <div className="py-1.5 sm:py-0 sm:px-3">
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-sans">Akurasi</div>
                <div className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                  {detailPlayer.correct}/{detailPlayer.totalQuestions || questions.length}
                </div>
              </div>
              <div className="py-1.5 sm:py-0 sm:px-3">
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-sans">Tercepat</div>
                <div className="text-sm font-extrabold text-sky-600 dark:text-sky-400 mt-0.5">
                  {detailMetrics.fastestLabel}
                </div>
              </div>
              <div className="py-1.5 sm:py-0 sm:pl-3">
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-sans">Total Waktu</div>
                <div className="text-lg font-extrabold text-slate-900 dark:text-slate-200">
                  {detailMetrics.totalDuration > 0
                    ? `${detailMetrics.totalDuration}d`
                    : '-'}
                </div>
              </div>
            </div>

            <div className="divide-y divide-slate-200/70 dark:divide-white/[0.07] max-h-72 overflow-y-auto pr-1">
              {detailMetrics.hist.map((h, i) => (
                <div
                  key={i}
                  className="py-3 text-xs"
                >
                  <div className="flex justify-between font-bold mb-1">
                    <span
                      className={
                        h.isCorrect
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-rose-700 dark:text-rose-300'
                      }
                    >
                      Soal #{i + 1} · {h.isCorrect ? 'BENAR' : 'SALAH'}
                    </span>
                    <span className="font-mono-num text-slate-700 dark:text-slate-300">
                      {h.timeTaken}d · +{h.pointsEarned}
                    </span>
                  </div>
                  <p className="font-semibold text-slate-900 dark:text-white mb-1">{h.question}</p>
                  <div className="text-slate-700 dark:text-slate-300">
                    Jawaban: <strong>{h.userAnswer}</strong>
                    {!h.isCorrect && (
                      <span className="text-emerald-700 dark:text-emerald-300 ml-2">
                        (Kunci: {h.correctAnswer})
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal Tambah / Edit Soal */}
      {crudOpen && (
        <div className="fixed inset-0 bg-slate-900/50 dark:bg-slate-950/75 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white/95 dark:bg-[#0c1229]/95 backdrop-blur-2xl border border-slate-200/80 dark:border-white/[0.12] rounded-3xl p-6 sm:p-7 max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200/70 dark:border-white/[0.08] mb-4">
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                {crudEditIndex >= 0
                  ? `Edit Soal #${crudEditIndex + 1}`
                  : 'Tambah Soal Baru'}
              </h3>
              <button
                type="button"
                aria-label="Tutup form soal"
                onClick={() => setCrudOpen(false)}
                className="p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="crud-category"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Kategori
                  </label>
                  <select
                    id="crud-category"
                    value={crudCategory}
                    onChange={(e) => setCrudCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white text-xs font-semibold"
                  >
                    {dynamicCategories.map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.label}
                      </option>
                    ))}
                    <option value="__CUSTOM__">+ Kategori Baru...</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="crud-type"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Tipe Soal
                  </label>
                  <select
                    id="crud-type"
                    value={crudType}
                    onChange={(e) => setCrudType(e.target.value as QuestionType)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white text-xs font-semibold"
                  >
                    <option value="MC">Multiple Choice</option>
                    <option value="TF">True or False</option>
                    <option value="MS">Multiple Select</option>
                    <option value="TEXT">Isian Singkat</option>
                    <option value="ORDER">Susun Urutan (ORDER)</option>
                    <option value="MATCH">Pasangkan Kartu (MATCH)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="crud-time"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Waktu (Detik)
                  </label>
                  <input
                    id="crud-time"
                    type="number"
                    min={10}
                    max={120}
                    value={crudTime}
                    onChange={(e) => setCrudTime(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white text-xs font-mono-num font-bold"
                  />
                </div>
              </div>

              {crudCategory === '__CUSTOM__' && (
                <div>
                  <label
                    htmlFor="crud-custom-category"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Nama Kategori Baru
                  </label>
                  <input
                    id="crud-custom-category"
                    type="text"
                    value={crudCustomCategory}
                    onChange={(e) => setCrudCustomCategory(e.target.value)}
                    placeholder="Contoh: Sejarah Kemerdekaan"
                    className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white text-xs font-bold"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="crud-question"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Teks Pertanyaan
                </label>
                <textarea
                  id="crud-question"
                  rows={2}
                  value={crudQuestion}
                  onChange={(e) => setCrudQuestion(e.target.value)}
                  placeholder="Tulis pertanyaan di sini..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white font-semibold text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="crud-image-url"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  URL Gambar Soal (Opsional)
                </label>
                <input
                  id="crud-image-url"
                  type="url"
                  value={crudImageUrl}
                  onChange={(e) => setCrudImageUrl(e.target.value)}
                  placeholder="https://contoh.com/gambar-peta.jpg"
                  className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white text-xs"
                />
              </div>

              {(crudType === 'MC' || crudType === 'MS') && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Opsi Jawaban (A - D)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {['A', 'B', 'C', 'D'].map((letter, i) => (
                      <div
                        key={letter}
                        className="flex items-center gap-2 bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] p-1.5 rounded-lg"
                      >
                        <span className="w-7 h-7 rounded bg-amber-400 text-slate-950 font-extrabold text-xs flex items-center justify-center shrink-0">
                          {letter}
                        </span>
                        <input
                          type="text"
                          aria-label={`Opsi ${letter}`}
                          value={crudOpts[i]}
                          onChange={(e) => {
                            const next = [...crudOpts];
                            next[i] = e.target.value;
                            setCrudOpts(next);
                          }}
                          placeholder={`Opsi ${letter}...`}
                          className="w-full px-2.5 py-1.5 rounded bg-white dark:bg-[#131A3A] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white text-xs font-semibold"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {crudType === 'MC' && (
                <div>
                  <label
                    htmlFor="crud-mc-ans"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Kunci Jawaban Benar
                  </label>
                  <select
                    id="crud-mc-ans"
                    value={crudAnswerMc}
                    onChange={(e) => setCrudAnswerMc(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white text-xs font-bold"
                  >
                    <option value={0}>Opsi A</option>
                    <option value={1}>Opsi B</option>
                    <option value={2}>Opsi C</option>
                    <option value={3}>Opsi D</option>
                  </select>
                </div>
              )}

              {crudType === 'TF' && (
                <div>
                  <label
                    htmlFor="crud-tf-ans"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Kunci Jawaban Benar
                  </label>
                  <select
                    id="crud-tf-ans"
                    value={crudAnswerTf}
                    onChange={(e) => setCrudAnswerTf(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white text-xs font-bold"
                  >
                    <option value={0}>Benar (True)</option>
                    <option value={1}>Salah (False)</option>
                  </select>
                </div>
              )}

              {crudType === 'MS' && (
                <div>
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Centang Kunci Jawaban Benar
                  </div>
                  <div className="flex flex-wrap gap-4 bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] text-slate-800 dark:text-slate-200 p-3 rounded-lg text-xs">
                    {['A', 'B', 'C', 'D'].map((letter, idx) => (
                      <label
                        key={letter}
                        className="inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={crudAnswerMs.includes(idx)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setCrudAnswerMs([...crudAnswerMs, idx]);
                            } else {
                              setCrudAnswerMs(
                                crudAnswerMs.filter((x) => x !== idx)
                              );
                            }
                          }}
                        />
                        Opsi {letter}
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {crudType === 'TEXT' && (
                <div>
                  <label
                    htmlFor="crud-text-ans"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Kata Kunci Diterima (pisahkan koma)
                  </label>
                  <input
                    id="crud-text-ans"
                    type="text"
                    value={crudAnswerText}
                    onChange={(e) => setCrudAnswerText(e.target.value)}
                    placeholder="Contoh: jakarta, dki jakarta"
                    className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white text-xs font-semibold"
                  />
                </div>
              )}

              {crudType === 'ORDER' && (
                <div>
                  <label
                    htmlFor="crud-order-items"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Urutan Item Benar (1 baris per item, 3–6 baris)
                  </label>
                  <textarea
                    id="crud-order-items"
                    rows={4}
                    value={crudOrderText}
                    onChange={(e) => setCrudOrderText(e.target.value)}
                    placeholder={'Sumatera\nJawa\nKalimantan\nPapua'}
                    className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white text-xs font-semibold font-mono-num"
                  />
                </div>
              )}

              {crudType === 'MATCH' && (
                <div>
                  <label
                    htmlFor="crud-match-pairs"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Pasangan Kiri =&gt; Kanan (1 baris per pasangan, 3–5 baris)
                  </label>
                  <textarea
                    id="crud-match-pairs"
                    rows={4}
                    value={crudMatchText}
                    onChange={(e) => setCrudMatchText(e.target.value)}
                    placeholder={'Rumah Gadang => Sumatera Barat\nJoglo => Jawa Tengah & DIY\nHonai => Papua Pegunungan'}
                    className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white text-xs font-semibold font-mono-num"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="crud-hint"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Petunjuk / Hint (Opsional)
                  </label>
                  <input
                    id="crud-hint"
                    type="text"
                    value={crudHint}
                    onChange={(e) => setCrudHint(e.target.value)}
                    placeholder="Clue singkat tombol Petunjuk..."
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white text-xs"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-4 pt-5 text-xs text-slate-800 dark:text-slate-200">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={crudIsWager}
                      onChange={(e) => setCrudIsWager(e.target.checked)}
                      className="accent-amber-500 dark:accent-amber-400"
                    />
                    <span>Taruhan Poin</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={crudIsBlitz}
                      onChange={(e) => setCrudIsBlitz(e.target.checked)}
                      className="accent-sky-600 dark:accent-sky-400"
                    />
                    <span>Blitz 2x</span>
                  </label>
                </div>
              </div>

              <div>
                <label
                  htmlFor="crud-exp"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Penjelasan / Pembahasan
                </label>
                <textarea
                  id="crud-exp"
                  rows={2}
                  value={crudExplanation}
                  onChange={(e) => setCrudExplanation(e.target.value)}
                  placeholder="Penjelasan singkat jawaban benar..."
                  className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white text-xs font-medium"
                />
              </div>

              {crudError && (
                <p className="text-rose-600 dark:text-rose-400 text-xs font-semibold">{crudError}</p>
              )}

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setCrudOpen(false)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] text-slate-800 dark:text-white font-bold py-2.5 rounded-full border border-slate-200/80 dark:border-white/[0.1] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleSaveCrud}
                  className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold py-2.5 rounded-full cursor-pointer shadow-xs"
                >
                  Simpan Soal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Soal */}
      {pendingDeleteQuestionIdx !== null && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 bg-slate-900/50 dark:bg-slate-950/75 backdrop-blur-md z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white/95 dark:bg-[#0c1229]/95 backdrop-blur-2xl border border-rose-300/80 dark:border-rose-500/30 rounded-3xl p-6 max-w-sm w-full text-center shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white mb-1">
              Hapus Soal #{pendingDeleteQuestionIdx + 1}?
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 mb-5 line-clamp-3">
              {questions[pendingDeleteQuestionIdx]?.question}
            </p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setPendingDeleteQuestionIdx(null)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] text-slate-800 dark:text-white font-bold py-2.5 rounded-full border border-slate-200/80 dark:border-white/[0.1] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  const idx = pendingDeleteQuestionIdx;
                  setPendingDeleteQuestionIdx(null);
                  onDeleteQuestion(idx);
                }}
                className="flex-1 bg-rose-600 hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-400 text-white font-extrabold py-2.5 rounded-full cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus 1 Peserta */}
      {pendingDeleteOne && (
        <div className="fixed inset-0 bg-slate-900/50 dark:bg-slate-950/75 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white/95 dark:bg-[#0c1229]/95 backdrop-blur-2xl border border-rose-300/80 dark:border-rose-500/30 rounded-3xl p-6 max-w-sm w-full text-center shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white mb-1">
              Hapus Peserta Ini?
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 mb-5">
              Skor milik <strong>{pendingDeleteOne.name}</strong> (
              {pendingDeleteOne.score} poin) akan dihapus dan perangkatnya
              diizinkan bermain lagi.
            </p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setPendingDeleteOne(null)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] text-slate-800 dark:text-white font-bold py-2.5 rounded-full border border-slate-200/80 dark:border-white/[0.1] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = pendingDeleteOne;
                  setPendingDeleteOne(null);
                  onDeleteParticipant(target);
                }}
                className="flex-1 bg-rose-600 hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-400 text-white font-extrabold py-2.5 rounded-full cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Reset Semua */}
      {confirmResetAll && (
        <div className="fixed inset-0 bg-slate-900/50 dark:bg-slate-950/75 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white/95 dark:bg-[#0c1229]/95 backdrop-blur-2xl border border-rose-300/80 dark:border-rose-500/30 rounded-3xl p-6 max-w-sm w-full text-center shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white mb-1">
              Reset Semua Data Peserta?
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 mb-5">
              Seluruh skor di Leaderboard akan dihapus sehingga peserta dapat
              bermain kembali dari awal.
            </p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmResetAll(false)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] text-slate-800 dark:text-white font-bold py-2.5 rounded-full border border-slate-200/80 dark:border-white/[0.1] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmResetAll(false);
                  onResetAllLeaderboard();
                }}
                className="flex-1 bg-rose-600 hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-400 text-white font-extrabold py-2.5 rounded-full cursor-pointer"
              >
                Ya, Hapus Semua
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Reset Mode (Mereset Mode & Opsional Leaderboard) */}
      {confirmResetModeOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-reset-mode-title"
          data-testid="modal-confirm-reset-mode"
          className="fixed inset-0 bg-slate-900/50 dark:bg-slate-950/75 backdrop-blur-md z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white/95 dark:bg-[#0c1229]/95 backdrop-blur-2xl border border-rose-300/80 dark:border-rose-500/35 rounded-3xl p-6 max-w-md w-full text-center shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-full bg-rose-100 dark:bg-rose-500/15 border border-rose-300/80 dark:border-rose-400/30 text-rose-600 dark:text-rose-300 flex items-center justify-center mx-auto">
              <RotateCcw className="w-6 h-6" />
            </div>
            <div>
              <h3
                id="confirm-reset-mode-title"
                className="text-lg font-extrabold text-slate-900 dark:text-white mb-1.5"
              >
                Anda yakin ingin mereset mode ini?
              </h3>
              <p className="text-xs sm:text-sm text-rose-700 dark:text-rose-200 font-semibold mb-1.5">
                Mereset mode dapat menyebabkan leaderboard ter-reset juga.
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Status sesi, ruang tunggu, dan peserta aktif akan dikembalikan ke{' '}
                <strong>Menunggu Admin</strong>. Jika sudah ada peserta yang
                selesai, hasil kelas akan diarsipkan ke{' '}
                <strong className="text-amber-700 dark:text-amber-300">Galeri Kelas</strong> terlebih
                dahulu.
              </p>
            </div>

            <label className="flex items-start gap-2.5 text-left py-3 border-y border-slate-200/70 dark:border-white/[0.08] cursor-pointer">
              <input
                type="checkbox"
                checked={resetModeAlsoClearLb}
                onChange={(e) => setResetModeAlsoClearLb(e.target.checked)}
                className="mt-0.5 rounded accent-rose-600 dark:accent-rose-500 cursor-pointer"
              />
              <span className="text-xs text-slate-700 dark:text-slate-200 leading-snug">
                <strong>Ikut reset leaderboard &amp; kunci perangkat</strong> pada
                ruangan ini agar sesi baru dimulai dari nol.
              </span>
            </label>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmResetModeOpen(false)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] text-slate-800 dark:text-white font-bold py-2.5 rounded-full border border-slate-200/80 dark:border-white/[0.1] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  const clearLb = resetModeAlsoClearLb;
                  setConfirmResetModeOpen(false);
                  onResetSessionMode(clearLb);
                }}
                className="flex-1 bg-rose-600 hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-400 text-white font-extrabold py-2.5 rounded-full cursor-pointer"
              >
                Ya, Reset Mode
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Impor Soal CSV / Spreadsheet / JSON */}
      {importOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="import-modal-title"
          className="fixed inset-0 bg-slate-900/50 dark:bg-slate-950/75 backdrop-blur-md z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white/95 dark:bg-[#0c1229]/95 backdrop-blur-2xl border border-slate-200/80 dark:border-white/[0.12] rounded-3xl p-6 sm:p-7 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200/70 dark:border-white/[0.08] pb-4">
              <div>
                <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mb-0.5">
                  Konversi Otomatis Bank Soal
                </div>
                <h3
                  id="import-modal-title"
                  className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white"
                >
                  Impor Soal dari CSV / Excel / Google Sheets
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                  Mendukung file <code className="text-amber-700 dark:text-amber-300">.csv</code>{' '}
                  (koma atau titik-koma Excel Indonesia), salinan tabel Google
                  Sheets / Excel, maupun <code className="text-amber-700 dark:text-amber-300">.json</code>.
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup modal impor soal"
                onClick={() => setImportOpen(false)}
                className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200/70 dark:border-white/[0.08]">
              <div className="flex flex-wrap items-center gap-2.5">
                <label className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs px-4 py-2 rounded-full inline-flex items-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Pilih File CSV / TXT / JSON</span>
                  <input
                    type="file"
                    accept=".csv,.tsv,.txt,.json,text/csv,text/plain,application/json"
                    onChange={handleImportFileChange}
                    className="sr-only"
                  />
                </label>
                {importFileName && (
                  <span className="text-xs text-emerald-700 dark:text-emerald-300 font-semibold">
                    File: {importFileName}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleDownloadQuestionTemplate}
                className="bg-white/80 hover:bg-white dark:bg-white/[0.06] dark:hover:bg-white/[0.12] text-sky-700 dark:text-sky-300 border border-slate-200/80 dark:border-white/[0.1] font-bold text-xs px-4 py-2 rounded-full inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Unduh Template CSV
              </button>
            </div>

            <div className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
              Urutan kolom:{' '}
              <code className="text-slate-900 dark:text-slate-200 font-mono-num">
                kategori, tipe, waktu, pertanyaan, opsi_a, opsi_b, opsi_c, opsi_d, jawaban, pembahasan, gambar
              </code>
              . Kolom <strong className="text-slate-900 dark:text-slate-200">gambar</strong> bersifat opsional (URL).
            </div>

            <div>
              <label
                htmlFor="csv-import-textarea"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Atau tempel isi CSV / salinan sel Excel &amp; Google Sheets di sini
              </label>
              <textarea
                id="csv-import-textarea"
                rows={5}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder={'kategori,tipe,waktu,pertanyaan,opsi_a,opsi_b,opsi_c,opsi_d,jawaban,pembahasan,gambar\nWawasan Nusantara,MC,25,Ibu kota Kalimantan Timur?,Balikpapan,Samarinda,Pontianak,Banjarmasin,B,Samarinda adalah ibu kota resmi Kalimantan Timur.,'}
                className="w-full p-3 rounded-2xl bg-slate-50 dark:bg-[#050914] border border-slate-300/80 dark:border-white/[0.1] text-slate-900 dark:text-slate-200 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-emerald-400"
              />
            </div>

            {importText.trim().length > 0 && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    {importPreview.questions.length} soal valid siap dikonversi (
                    {importPreview.format.toUpperCase()})
                  </span>
                  {importPreview.errors.length > 0 && (
                    <span className="font-bold text-rose-600 dark:text-rose-400 inline-flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      {importPreview.errors.length} baris dilewati
                    </span>
                  )}
                </div>

                {importPreview.errors.length > 0 && (
                  <div className="bg-rose-50 dark:bg-rose-500/10 border border-rose-300/80 dark:border-rose-500/30 rounded-2xl p-3 max-h-28 overflow-y-auto space-y-1 text-xs text-rose-700 dark:text-rose-200">
                    {importPreview.errors.map((err, i) => (
                      <div key={i}>
                        <strong>Baris {err.rowNumber}:</strong> {err.message}
                      </div>
                    ))}
                  </div>
                )}

                {importPreview.questions.length > 0 && (
                  <div className="divide-y divide-slate-200/70 dark:divide-white/[0.07] max-h-44 overflow-y-auto pr-1">
                    {importPreview.questions.slice(0, 20).map((q, idx) => (
                      <div
                        key={idx}
                        className="py-2 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2 text-slate-600 dark:text-slate-400 mb-0.5">
                          <span>
                            <strong className="text-slate-900 dark:text-white font-mono-num">
                              #{idx + 1}
                            </strong>{' '}
                            · <span className="text-amber-700 dark:text-amber-300">{q.category}</span> ·{' '}
                            {q.type} ({q.time}d)
                          </span>
                          <span className="text-emerald-600 dark:text-emerald-400 font-semibold truncate max-w-[14rem]">
                            Kunci: {getCorrectAnswerDisplay(q)}
                          </span>
                        </div>
                        <p className="text-slate-900 dark:text-slate-100 font-semibold truncate">
                          {q.question}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                disabled={importPreview.questions.length === 0}
                onClick={() => handleConfirmImport('append')}
                className="flex-1 bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 text-slate-950 font-extrabold text-xs sm:text-sm py-2.5 px-4 rounded-full cursor-pointer disabled:cursor-not-allowed"
              >
                Tambahkan ke Bank Soal (+{importPreview.questions.length})
              </button>
              <button
                type="button"
                disabled={importPreview.questions.length === 0}
                onClick={() => handleConfirmImport('replace')}
                className="flex-1 bg-amber-400 hover:bg-amber-300 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 text-slate-950 font-extrabold text-xs sm:text-sm py-2.5 px-4 rounded-full cursor-pointer disabled:cursor-not-allowed"
              >
                Gantikan Bank Soal ({importPreview.questions.length} Soal)
              </button>
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] text-slate-800 dark:text-white font-bold text-xs sm:text-sm py-2.5 px-5 rounded-full border border-slate-200/80 dark:border-white/[0.1] cursor-pointer"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Modal QR Code Undangan Ruangan */}
      {qrModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="QR Code Undangan Ruangan"
          data-testid="qr-code-modal"
          onClick={() => setQrModalOpen(false)}
          className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white/95 dark:bg-[#0c1229]/95 backdrop-blur-2xl border border-slate-200/80 dark:border-white/[0.12] rounded-3xl p-6 max-w-sm w-full shadow-2xl text-center space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
                <QrCode className="w-4 h-4 text-amber-600 dark:text-amber-300" />
                <span>QR Code Undangan Kelas</span>
              </div>
              <button
                type="button"
                aria-label="Tutup QR Code"
                onClick={() => setQrModalOpen(false)}
                className="p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex justify-center">
              <QrCodeSvg value={roomInviteUrl} size={216} />
            </div>

            <div className="border-t border-slate-200/70 dark:border-white/[0.08] pt-3 text-left space-y-1">
              <div className="text-[11px] text-slate-600 dark:text-slate-400">
                Kode Kelas Aktif:{' '}
                <strong className="font-mono-num text-sky-700 dark:text-sky-300">
                  {sanitizeRoomCode(roomDraft || roomCode)
                    ? `#${sanitizeRoomCode(roomDraft || roomCode)}`
                    : 'UMUM'}
                </strong>
              </div>
              <div className="text-[11px] font-mono text-slate-700 dark:text-slate-300 break-all">
                {roomInviteUrl}
              </div>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  playPopClickFx();
                  handleCopyRoomLink();
                }}
                className="flex-1 bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs py-2.5 rounded-full inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" /> Salin Link
              </button>
              <button
                type="button"
                onClick={() => setQrModalOpen(false)}
                className="bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] text-slate-800 dark:text-white font-semibold text-xs px-5 py-2.5 rounded-full border border-slate-200/80 dark:border-white/[0.1] cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Layar Penuh Mode Proyektor untuk Ditampilkan di Depan Kelas */}
      {projectorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mode Proyektor Kelas"
          data-testid="projector-overlay"
          className="fixed inset-0 z-50 bg-slate-50/95 dark:bg-[#070b1e]/95 backdrop-blur-2xl text-slate-900 dark:text-slate-100 p-5 sm:p-8 overflow-y-auto"
        >
          <div className="max-w-6xl mx-auto space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/70 dark:border-white/[0.08] pb-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="px-3.5 py-1 rounded-full bg-sky-100 dark:bg-sky-500/20 border border-sky-300/80 dark:border-sky-400/40 text-sky-700 dark:text-sky-300 font-mono-num font-extrabold text-sm">
                  {roomCode ? `KELAS #${roomCode}` : 'KELAS UMUM'}
                </span>
                <span className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                  {sessionMode === 'live_waiting'
                    ? 'Ruang Tunggu Live · Menunggu Start'
                    : sessionMode === 'live_started'
                      ? 'Sesi Live Sedang Berlangsung'
                      : sessionMode === 'free_waiting'
                        ? 'Mode Bebas Siap · Menunggu Start'
                        : sessionMode === 'free'
                          ? 'Mode Bebas Aktif'
                          : sessionMode === 'ended'
                            ? 'Sesi Telah Diakhiri'
                            : 'Menunggu Admin Memilih Mode'}
                </span>
                {(sessionMode === 'free' || sessionMode === 'live_started') &&
                  typeof sessionRemainingSeconds === 'number' && (
                    <span className="px-3.5 py-1 rounded-full bg-amber-100 dark:bg-amber-400/15 border border-amber-300/80 dark:border-amber-400/40 text-amber-800 dark:text-amber-200 font-mono-num text-sm font-extrabold">
                      Sisa: {formatRemainingTimePhrase(sessionRemainingSeconds)}
                    </span>
                  )}
              </div>

              <button
                type="button"
                data-testid="close-projector-btn"
                onClick={() => setProjectorOpen(false)}
                className="bg-white/80 hover:bg-white dark:bg-white/[0.06] dark:hover:bg-white/[0.12] border border-slate-200/80 dark:border-white/[0.1] text-slate-900 dark:text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-full inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <X className="w-4 h-4" /> Keluar Mode Proyektor
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Kolom Kiri: QR Join & Kode Kelas */}
              <div className="lg:col-span-4 glass-tile rounded-3xl p-6 text-center space-y-4">
                <div className="text-xs font-bold uppercase tracking-widest text-amber-700 dark:text-amber-300">
                  Pindai untuk Gabung Kuis
                </div>
                <div className="flex justify-center">
                  <QrCodeSvg value={roomInviteUrl} size={236} />
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Kode Kelas</div>
                  <div className="text-3xl font-mono-num font-extrabold text-sky-600 dark:text-sky-300 tracking-wider mt-0.5">
                    {roomCode || 'UMUM'}
                  </div>
                </div>
                <div className="grid grid-cols-2 divide-x divide-slate-200/70 dark:divide-white/[0.08] pt-3 border-t border-slate-200/70 dark:border-white/[0.08] text-center">
                  <div className="pr-3">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">Standby</div>
                    <div className="font-mono-num text-xl font-extrabold text-amber-600 dark:text-amber-300">
                      {waitingPlayers.length}
                    </div>
                  </div>
                  <div className="pl-3">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">Bermain / Selesai</div>
                    <div className="font-mono-num text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
                      {projectorStandings.length}
                    </div>
                  </div>
                </div>
              </div>

              {/* Kolom Kanan: Ruang Tunggu & Klasemen Langsung */}
              <div className="lg:col-span-8 space-y-5">
                <div className="glass-tile rounded-3xl p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white inline-flex items-center gap-2">
                      <Users className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                      <span>Peserta di Ruang Tunggu ({waitingPlayers.length})</span>
                    </h3>
                  </div>
                  {waitingPlayers.length === 0 ? (
                    <p className="text-xs text-slate-600 dark:text-slate-400 py-3">
                      Belum ada peserta standby di ruang tunggu.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2 max-h-44 overflow-y-auto">
                      {waitingPlayers.map((p) => {
                        const freshReaction = isFreshWaitingReaction(p)
                          ? p.reaction
                          : null;
                        return (
                          <span
                            key={p.deviceId}
                            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/75 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/[0.1] text-sm font-bold text-slate-900 dark:text-white"
                          >
                            <PlayerAvatarBadge
                              avatarId={p.avatarId}
                              gameplayMode={settings.gameplayMode}
                              size="xs"
                            />
                            <span>
                              {p.name}
                              {p.teamName ? ` · ${p.teamName}` : ''}
                            </span>
                            {freshReaction && (
                              <span className="px-2 py-0.5 rounded-full bg-sky-100 dark:bg-sky-400/20 border border-sky-300/80 dark:border-sky-400/35 text-[11px] text-sky-700 dark:text-sky-200 font-extrabold">
                                {freshReaction}
                              </span>
                            )}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="glass-tile rounded-3xl p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white inline-flex items-center gap-2">
                      <Trophy className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      <span>
                        {sessionMode === 'ended' && projectorStandings.length > 0
                          ? 'Podium Juara Akhir'
                          : 'Klasemen Langsung (Top 8)'}
                      </span>
                    </h3>
                    <span className="text-xs font-mono-num text-slate-600 dark:text-slate-400">
                      {questions.length} Soal ·{' '}
                      {getGameplayModeLabel(settings.gameplayMode)}
                    </span>
                  </div>

                  {settings.gameplayMode === 'boss_raid' && bossState && (
                    <div className="mb-4">
                      <BossRaidHud bossState={bossState} compact />
                    </div>
                  )}

                  {liveReactions.length > 0 && (
                    <div className="mb-3 flex flex-wrap gap-1.5">
                      {liveReactions.slice(0, 6).map((rx) => (
                        <span
                          key={rx.id}
                          className="anim-reaction-float px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-400/15 border border-amber-300/80 dark:border-amber-400/35 text-xs text-amber-800 dark:text-amber-200 font-bold"
                        >
                          {rx.senderName}: {rx.label}
                        </span>
                      ))}
                    </div>
                  )}

                  {projectorStandings.length === 0 ? (
                    <p className="text-xs text-slate-600 dark:text-slate-400 py-4 text-center">
                      Klasemen akan otomatis muncul begitu peserta mulai menjawab soal.
                    </p>
                  ) : (
                    <>
                      {sessionMode === 'ended' && projectorStandings.length > 0 && (
                        <div className="grid grid-cols-3 gap-2.5 items-end mb-4 pt-2 border-b border-slate-200/70 dark:border-white/[0.08] pb-4">
                          {[1, 0, 2].map((rankIdx) => {
                            const p = projectorStandings[rankIdx];
                            if (!p) {
                              return <div key={`empty-pod-${rankIdx}`} />;
                            }
                            const isFirst = rankIdx === 0;
                            return (
                              <div
                                key={p.deviceId || rankIdx}
                                className={`anim-podium-rise rounded-2xl border p-3 text-center ${
                                  isFirst
                                    ? 'bg-amber-50/90 dark:bg-amber-400/15 border-amber-400 dark:border-amber-400/60 pb-5'
                                    : rankIdx === 1
                                      ? 'bg-slate-100/80 dark:bg-slate-400/10 border-slate-300/80 dark:border-slate-400/40 pb-3'
                                      : 'bg-orange-50/80 dark:bg-orange-400/10 border-orange-300/80 dark:border-orange-400/40 pb-2'
                                }`}
                              >
                                <div className="text-xs font-mono-num font-extrabold text-amber-700 dark:text-amber-300">
                                  #{rankIdx + 1}
                                </div>
                                <div className="text-sm font-extrabold text-slate-900 dark:text-white truncate mt-1">
                                  {p.name}
                                </div>
                                <div className="font-mono-num font-extrabold text-base text-amber-600 dark:text-amber-400 mt-0.5">
                                  {p.score}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      <div className="divide-y divide-slate-200/70 dark:divide-white/[0.07]">
                        {projectorStandings.slice(0, 8).map((row, idx) => (
                          <div
                            key={row.deviceId || idx}
                            className="py-2.5 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                className={`w-7 text-center font-mono-num font-extrabold text-sm ${
                                  idx === 0
                                    ? 'text-amber-600 dark:text-amber-300'
                                    : idx === 1
                                      ? 'text-slate-700 dark:text-slate-200'
                                      : idx === 2
                                        ? 'text-orange-600 dark:text-amber-500'
                                        : 'text-slate-500 dark:text-slate-400'
                                }`}
                              >
                                #{idx + 1}
                              </span>
                              <PlayerAvatarBadge
                                avatarId={row.avatarId}
                                gameplayMode={settings.gameplayMode}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <div className="font-bold text-sm sm:text-base text-slate-900 dark:text-white truncate">
                                  {row.name}
                                  {row.teamName ? ` · Tim ${row.teamName}` : ''}
                                </div>
                                <div className="text-[11px] font-mono-num text-slate-600 dark:text-slate-400">
                                  {row.status === 'finished'
                                    ? `Selesai · ${row.correct}/${row.totalQuestions} benar`
                                    : `Soal ${row.currentQuestion}/${row.totalQuestions}`}
                                </div>
                              </div>
                            </div>
                            <div className="font-mono-num font-extrabold text-base sm:text-lg text-amber-600 dark:text-amber-400 shrink-0">
                              {row.score}
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Bottom Quick-Action Bar */}
      <motion.div
        data-testid="admin-floating-quick-bar"
        initial={{ opacity: 0, y: 18, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-2xl pointer-events-none"
      >
        <div
          className={`pointer-events-auto glass-tile rounded-2xl sm:rounded-full px-2.5 py-2 sm:px-3.5 sm:py-2 border border-slate-200/90 dark:border-white/15 backdrop-blur-2xl flex flex-wrap md:flex-nowrap items-center justify-between gap-2 transition-all duration-300 ease-out ${
            isScrolled
              ? 'shadow-2xl bg-white/95 dark:bg-[#0B122B]/95 ring-1 ring-emerald-500/20 dark:ring-emerald-400/20'
              : 'shadow-lg bg-white/85 dark:bg-[#0B122B]/85'
          }`}
        >
          <div className="hidden md:flex items-center gap-2 pl-2 text-xs font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap min-w-0">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                sessionMode === 'free' || sessionMode === 'live_started'
                  ? 'bg-emerald-500 animate-pulse'
                  : sessionMode === 'free_waiting' || sessionMode === 'live_waiting'
                    ? 'bg-amber-500'
                    : sessionMode === 'ended'
                      ? 'bg-rose-500'
                      : 'bg-sky-500'
              }`}
              aria-hidden="true"
            />
            <span className="font-mono-num font-extrabold text-slate-900 dark:text-white">
              {roomCode ? `#${roomCode}` : '#UMUM'}
            </span>
            <span className="text-slate-400 dark:text-slate-500">·</span>
            <span className="truncate">
              {sessionMode === 'free' || sessionMode === 'live_started'
                ? 'Kuis Berjalan'
                : sessionMode === 'free_waiting' || sessionMode === 'live_waiting'
                  ? 'Siap Mulai'
                  : sessionMode === 'ended'
                    ? 'Sesi Selesai'
                    : 'Pilih Mode'}
            </span>
          </div>

          <div className="w-full md:w-auto flex flex-wrap sm:flex-nowrap items-center justify-center md:justify-end gap-2">
            <button
              type="button"
              data-testid="admin-quick-save-all-btn"
              onClick={() => {
                playPopClickFx();
                handleQuickSaveAll();
              }}
              className="px-3.5 py-2 rounded-full bg-sky-600 hover:bg-sky-700 dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 font-extrabold text-[11px] sm:text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
            >
              <Save className="w-3.5 h-3.5 shrink-0" />
              <span>Simpan Semua</span>
            </button>

            <button
              type="button"
              data-testid="admin-quick-reset-lb-btn"
              onClick={() => {
                playPopClickFx();
                setConfirmResetAll(true);
              }}
              className="px-3.5 py-2 rounded-full bg-rose-500/12 hover:bg-rose-500/22 border border-rose-400/40 text-rose-700 dark:text-rose-200 font-bold text-[11px] sm:text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Reset Leaderboard</span>
            </button>

            <button
              type="button"
              data-testid="admin-quick-start-quiz-btn"
              disabled={
                sessionMode === 'free' ||
                sessionMode === 'live_started' ||
                sessionMode === 'ended'
              }
              onClick={() => {
                playPopClickFx();
                handleQuickStartQuiz();
              }}
              className={`px-4 py-2 rounded-full font-extrabold text-[11px] sm:text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                sessionMode === 'free' ||
                sessionMode === 'live_started' ||
                sessionMode === 'ended'
                  ? 'bg-slate-200/80 text-slate-500 dark:bg-white/[0.06] dark:text-slate-500 cursor-not-allowed'
                  : 'arcade-btn bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-400 dark:hover:bg-emerald-300 text-white dark:text-slate-950 cursor-pointer'
              }`}
            >
              <Play className="w-3.5 h-3.5 fill-current shrink-0" />
              <span>
                {sessionMode === 'free' || sessionMode === 'live_started'
                  ? 'Kuis Berjalan'
                  : sessionMode === 'ended'
                    ? 'Sesi Selesai'
                    : 'Mulai Kuis'}
              </span>
            </button>
          </div>
        </div>
      </motion.div>

      {/* Compact Floating Speed-Dial Quick Actions */}
      <div
        data-testid="admin-quick-actions-fab-group"
        className="fixed bottom-[8.5rem] right-3.5 sm:bottom-[5.25rem] sm:right-5 lg:bottom-4 lg:right-5 z-40 flex flex-col items-end pointer-events-none"
      >
        <div
          ref={qaContainerRef}
          onMouseEnter={() => setQaHoverOpen(true)}
          onMouseLeave={() => setQaHoverOpen(false)}
          className="pointer-events-auto flex flex-col items-end"
        >
          <AnimatePresence>
            {qaOpen && (
              <motion.div
                data-testid="admin-qa-fab-menu"
                role="menu"
                aria-label="Menu Quick Actions Admin"
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.96 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="mb-2 w-[calc(100vw-2rem)] max-w-[300px] rounded-2xl p-1.5 border border-slate-200/90 dark:border-white/15 bg-white/[0.97] dark:bg-[#0B122B]/[0.97] backdrop-blur-2xl shadow-2xl"
              >
                <div className="px-2.5 pt-1 pb-1.5 border-b border-slate-200/70 dark:border-white/[0.08] flex flex-col gap-0.5">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
                    Quick Actions
                  </span>
                  <span className="text-[10px] font-mono-num text-slate-500 dark:text-slate-400">
                    {quickActionState.sessionStatusLabel} · {quickActionState.questionCount} soal
                  </span>
                </div>

                <div className="pt-1 space-y-0.5">
                  {quickActionItems.map((item) => {
                    const testId =
                      item.id === 'end_session'
                        ? 'admin-qa-end-session-btn'
                        : item.id === 'reset_mode'
                          ? 'admin-qa-reset-mode-btn'
                          : item.id === 'reset_leaderboards'
                            ? 'admin-qa-reset-lb-btn'
                            : 'admin-qa-sync-cloud-btn';

                    const iconNode =
                      item.id === 'end_session' ? (
                        <Square className="w-3.5 h-3.5 shrink-0" />
                      ) : item.id === 'reset_mode' ? (
                        <Unlock className="w-3.5 h-3.5 shrink-0" />
                      ) : item.id === 'reset_leaderboards' ? (
                        <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                      ) : isSyncingQuestions ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                      ) : (
                        <CloudUpload className="w-3.5 h-3.5 shrink-0" />
                      );

                    const iconTone =
                      item.id === 'end_session'
                        ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                        : item.id === 'reset_mode'
                          ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                          : item.id === 'reset_leaderboards'
                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300';

                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="menuitem"
                        data-testid={testId}
                        disabled={item.disabled}
                        onClick={() => {
                          playPopClickFx();
                          if (item.id === 'end_session') {
                            onEndSession();
                            setQaPinned(false);
                            setQaHoverOpen(false);
                          } else if (item.id === 'reset_mode') {
                            setResetModeAlsoClearLb(true);
                            setConfirmResetModeOpen(true);
                            setQaPinned(false);
                            setQaHoverOpen(false);
                          } else if (item.id === 'reset_leaderboards') {
                            setConfirmResetAll(true);
                            setQaPinned(false);
                            setQaHoverOpen(false);
                          } else {
                            void handleQuickActionSyncQuestions();
                          }
                        }}
                        className={`w-full text-left flex items-start gap-2.5 px-2.5 py-2 rounded-xl transition-colors ${
                          item.disabled
                            ? 'opacity-55 cursor-not-allowed'
                            : 'hover:bg-slate-900/[0.04] dark:hover:bg-white/[0.06] cursor-pointer'
                        }`}
                      >
                        <span
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${iconTone}`}
                          aria-hidden="true"
                        >
                          {iconNode}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-slate-900 dark:text-white leading-tight truncate">
                              {item.label}
                            </span>
                            {item.id === 'sync_questions' && lastCloudSyncAt && (
                              <span className="text-[10px] font-mono-num text-emerald-700 dark:text-emerald-300 shrink-0">
                                {new Date(lastCloudSyncAt).toLocaleTimeString('id-ID', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            )}
                          </span>
                          <span className="block text-[11px] text-slate-600 dark:text-slate-400 leading-snug mt-0.5">
                            {item.description}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <button
            type="button"
            data-testid="admin-qa-fab-trigger"
            aria-label="Quick Actions"
            title="Quick Actions"
            aria-expanded={qaOpen}
            aria-haspopup="menu"
            onClick={() => {
              playPopClickFx();
              setQaPinned((prev) => !prev);
            }}
            className={`w-11 h-11 rounded-full inline-flex items-center justify-center shrink-0 cursor-pointer shadow-xl transition-colors ${
              qaOpen
                ? 'bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-950'
                : 'arcade-btn bg-amber-400 hover:bg-amber-300 text-slate-950 ring-1 ring-amber-300/60 dark:ring-amber-300/40'
            }`}
          >
            {qaOpen ? (
              <X className="w-4 h-4 shrink-0" />
            ) : (
              <Zap className="w-4 h-4 shrink-0" />
            )}
          </button>
        </div>
      </div>
    </section>
  );
};
