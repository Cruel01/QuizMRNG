import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  Check,
  Compass,
  Copy,
  DoorOpen,
  Edit3,
  Flame,
  Heart,
  History,
  Loader2,
  LogIn,
  Plus,
  Power,
  PowerOff,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  Ship,
  Trash2,
  X,
} from 'lucide-react';
import {
  buildRoomThemeCssVars,
  DEFAULT_ROOM_THEME_COLOR,
  extractJoinedRoomsFromHistory,
  filterOwnedRooms,
  generateDefaultRoomCode,
  getGameplayModeLabel,
  getRoomLifecycleStatusLabel,
  isClassDeactivated,
  normalizeRoomThemeColor,
  parseClassGateInput,
  resolveRoomLifecycleStatus,
  ROOM_THEME_PRESETS,
  sanitizeRoomCode,
} from '../quiz/engine';
import type { CreateOwnedRoomParams } from '../quiz/firebaseSync';
import { playPopClickFx } from '../quiz/soundFx';
import type {
  AuthUserProfile,
  CompletedClassSummary,
  GameplayMode,
  OwnedRoom,
  QuestionPack,
  QuizSettings,
  RoomLifecycleStatus,
  RoomStatusFilter,
  SessionState,
  UserQuizHistoryEntry,
} from '../quiz/types';
import { QrCodeSvg } from './QrCodeSvg';

interface MyClassesScreenProps {
  authUser: AuthUserProfile | null;
  ownedRooms: OwnedRoom[];
  roomSessionStates?: Record<string, SessionState>;
  completedClasses?: CompletedClassSummary[];
  questionPacks: QuestionPack[];
  quizHistory: UserQuizHistoryEntry[];
  activeRoomCode: string;
  activeRoomMeta?: OwnedRoom | null;
  activeSessionState?: SessionState | null;
  umumSessionState?: SessionState | null;
  activeSettings?: QuizSettings | null;
  activeQuestionCount?: number;
  canDirectAdmin?: boolean;
  canManageActiveRoom?: boolean;
  canManageUmum?: boolean;
  onOpenLogin: () => void;
  onJoinRoom: (roomCode: string) => void;
  onPracticeRoom?: (roomCode: string) => void;
  onManageRoomAdmin: (roomCode: string) => void;
  onOpenAdminForActiveRoom: () => void;
  onToggleRoomDisabled?: (
    roomCode: string,
    disable: boolean
  ) => Promise<void> | void;
  onCreateRoom: (
    params: CreateOwnedRoomParams
  ) => Promise<{ ok: boolean; room?: OwnedRoom; error?: string }>;
  onUpdateRoom: (
    room: OwnedRoom,
    updates: {
      title: string;
      description?: string;
      gameplayMode: GameplayMode;
      themeColor?: string;
    }
  ) => Promise<boolean>;
  onDeleteRoom: (roomCode: string) => Promise<boolean>;
  onCheckRoomAvailability: (code: string) => Promise<{
    cleanCode: string;
    available: boolean;
    reason?: string;
  }>;
  onNotify: (msg: string) => void;
}

const STATUS_BADGE_STYLES: Record<
  RoomLifecycleStatus,
  { dotClass: string; badgeClass: string }
> = {
  active: {
    dotClass: 'bg-emerald-500 dark:bg-emerald-400',
    badgeClass:
      'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  },
  ended: {
    dotClass: 'bg-amber-500 dark:bg-amber-400',
    badgeClass:
      'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
  },
  draft: {
    dotClass: 'bg-slate-400 dark:bg-slate-500',
    badgeClass:
      'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-400/25',
  },
};

const DISABLED_BADGE_STYLE = {
  dotClass: 'bg-rose-500 dark:bg-rose-400',
  badgeClass:
    'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/30',
};

export const MyClassesScreen: React.FC<MyClassesScreenProps> = ({
  authUser,
  ownedRooms,
  roomSessionStates = {},
  completedClasses = [],
  questionPacks,
  quizHistory,
  activeRoomCode,
  activeRoomMeta,
  activeSessionState,
  umumSessionState,
  activeSettings,
  activeQuestionCount = 30,
  canDirectAdmin = false,
  canManageActiveRoom = false,
  canManageUmum = false,
  onOpenLogin,
  onJoinRoom,
  onPracticeRoom,
  onManageRoomAdmin,
  onOpenAdminForActiveRoom,
  onToggleRoomDisabled,
  onCreateRoom,
  onUpdateRoom,
  onDeleteRoom,
  onCheckRoomAvailability,
  onNotify,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<RoomStatusFilter>('all');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joinError, setJoinError] = useState('');

  // Create / Edit Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<OwnedRoom | null>(null);
  const [titleDraft, setTitleDraft] = useState('');
  const [codeDraft, setCodeDraft] = useState('');
  const [descDraft, setDescDraft] = useState('');
  const [modeDraft, setModeDraft] = useState<GameplayMode>('classic');
  const [themeColorDraft, setThemeColorDraft] = useState<string>(
    DEFAULT_ROOM_THEME_COLOR
  );
  const [durationDraft, setDurationDraft] = useState<number>(0);
  const [packSourceId, setPackSourceId] = useState<string>('DEFAULT');
  const [availabilityStatus, setAvailabilityStatus] = useState<{
    checkedCode: string;
    available: boolean;
    message: string;
  } | null>(null);
  const [checkingCode, setCheckingCode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // QR & Delete Modals
  const [qrRoom, setQrRoom] = useState<OwnedRoom | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [pendingDeleteRoom, setPendingDeleteRoom] = useState<OwnedRoom | null>(
    null
  );
  const [deletingRoom, setDeletingRoom] = useState(false);

  const normalizedActiveRoom = sanitizeRoomCode(activeRoomCode);

  const roomStatusByCode = useMemo(() => {
    const map: Record<string, RoomLifecycleStatus> = {};
    for (const room of ownedRooms) {
      const code = sanitizeRoomCode(room.roomCode);
      const isCurrent = code === normalizedActiveRoom && Boolean(normalizedActiveRoom);
      map[code] = resolveRoomLifecycleStatus({
        room,
        sessionState: isCurrent ? activeSessionState : roomSessionStates[code],
        settings: isCurrent ? activeSettings : undefined,
        completedClasses,
      });
    }
    return map;
  }, [
    activeSessionState,
    activeSettings,
    completedClasses,
    normalizedActiveRoom,
    ownedRooms,
    roomSessionStates,
  ]);

  const statusCounts = useMemo(() => {
    const counts = { all: ownedRooms.length, active: 0, ended: 0, draft: 0 };
    for (const room of ownedRooms) {
      const st = roomStatusByCode[sanitizeRoomCode(room.roomCode)] || 'draft';
      counts[st] += 1;
    }
    return counts;
  }, [ownedRooms, roomStatusByCode]);

  const activeRoomStatus = useMemo(
    () =>
      resolveRoomLifecycleStatus({
        room: { roomCode: normalizedActiveRoom || 'UMUM' },
        sessionState: activeSessionState,
        settings: activeSettings,
        completedClasses,
      }),
    [activeSessionState, activeSettings, completedClasses, normalizedActiveRoom]
  );

  const activeClassDisabled = isClassDeactivated(activeSessionState);
  const umumResolvedSession =
    normalizedActiveRoom === '' ? activeSessionState : umumSessionState;
  const umumRoomStatus = useMemo(
    () =>
      resolveRoomLifecycleStatus({
        room: { roomCode: 'UMUM' },
        sessionState: umumResolvedSession,
        settings: normalizedActiveRoom === '' ? activeSettings : undefined,
        completedClasses,
      }),
    [activeSettings, completedClasses, normalizedActiveRoom, umumResolvedSession]
  );
  const umumClassDisabled = isClassDeactivated(umumResolvedSession);

  const filteredRooms = useMemo(
    () => filterOwnedRooms(ownedRooms, searchQuery, statusFilter, roomStatusByCode),
    [ownedRooms, roomStatusByCode, searchQuery, statusFilter]
  );

  const joinedRooms = useMemo(
    () => extractJoinedRoomsFromHistory(quizHistory, ownedRooms),
    [quizHistory, ownedRooms]
  );

  const getRoomInviteUrl = (code: string): string => {
    const clean = sanitizeRoomCode(code);
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('autostart');
      if (clean) url.searchParams.set('room', clean);
      else url.searchParams.delete('room');
      return url.toString();
    } catch {
      return clean ? `?room=${clean}` : '?';
    }
  };

  const handleQuickJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = parseClassGateInput(joinCodeInput);
    if (!res.valid) {
      setJoinError(res.error || 'Masukkan kode kelas terlebih dahulu.');
      return;
    }
    setJoinError('');
    playPopClickFx();
    onJoinRoom(res.roomCode);
  };

  const openCreateModal = () => {
    setEditingRoom(null);
    setTitleDraft('');
    setCodeDraft(generateDefaultRoomCode('KLS'));
    setDescDraft('');
    setModeDraft('classic');
    setThemeColorDraft(DEFAULT_ROOM_THEME_COLOR);
    setDurationDraft(0);
    setPackSourceId('DEFAULT');
    setAvailabilityStatus(null);
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (room: OwnedRoom) => {
    setEditingRoom(room);
    setTitleDraft(room.title);
    setCodeDraft(room.roomCode);
    setDescDraft(room.description || '');
    setModeDraft(room.gameplayMode);
    setThemeColorDraft(
      normalizeRoomThemeColor(room.themeColor) || DEFAULT_ROOM_THEME_COLOR
    );
    setAvailabilityStatus(null);
    setFormError('');
    setFormOpen(true);
  };

  const handleCheckCode = async () => {
    const clean = sanitizeRoomCode(codeDraft);
    setCodeDraft(clean);
    setCheckingCode(true);
    const res = await onCheckRoomAvailability(clean);
    setCheckingCode(false);
    setAvailabilityStatus({
      checkedCode: res.cleanCode,
      available: res.available,
      message: res.available
        ? `Kode #${res.cleanCode} tersedia!`
        : res.reason || 'Kode tidak tersedia.',
    });
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUser) return;
    const trimmedTitle = titleDraft.trim();
    if (!trimmedTitle) {
      setFormError('Nama kelas wajib diisi.');
      return;
    }

    setSubmitting(true);
    setFormError('');

    const normalizedTheme =
      normalizeRoomThemeColor(themeColorDraft) || DEFAULT_ROOM_THEME_COLOR;

    if (editingRoom) {
      const ok = await onUpdateRoom(editingRoom, {
        title: trimmedTitle,
        description: descDraft.trim(),
        gameplayMode: modeDraft,
        themeColor: normalizedTheme,
      });
      setSubmitting(false);
      if (ok) {
        setFormOpen(false);
        onNotify(`Kelas #${editingRoom.roomCode} berhasil diperbarui!`);
      } else {
        setFormError('Gagal memperbarui kelas. Coba lagi.');
      }
      return;
    }

    const selectedPack =
      packSourceId === 'DEFAULT'
        ? undefined
        : questionPacks.find((p) => p.id === packSourceId)?.items;

    const res = await onCreateRoom({
      roomCode: codeDraft,
      title: trimmedTitle,
      description: descDraft.trim(),
      gameplayMode: modeDraft,
      themeColor: normalizedTheme,
      quizDurationMinutes: durationDraft,
      hostName: authUser.displayName,
      initialQuestions: selectedPack,
    });
    setSubmitting(false);

    if (res.ok && res.room) {
      setFormOpen(false);
      onNotify(
        `Kelas ${res.room.title} (#${res.room.roomCode}) berhasil dibuat!`
      );
    } else {
      setFormError(res.error || 'Gagal membuat kelas baru.');
    }
  };

  const activeRoomDisplay = normalizedActiveRoom ? `#${normalizedActiveRoom}` : '#UMUM';
  const hasActiveRoomCustomTheme = Boolean(
    normalizeRoomThemeColor(activeRoomMeta?.themeColor)
  );

  if (!authUser || authUser.isAnonymous || !authUser.emailVerified) {
    return (
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        aria-label="Kelas Saya"
        data-testid="my-classes-guest-screen"
        className="py-1 space-y-4"
      >
        {/* Compact Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/70 dark:border-white/[0.08] pb-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight font-display inline-flex items-center gap-2">
              <DoorOpen className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Ruang Kelas &amp; Akses Penyelenggara</span>
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Kelola ruang kelas aktif atau masuk via kode ruangan.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Spotlight #1 (7 cols): Ruang Aktif Hero + Tier 3 Quick Join */}
          <div className="lg:col-span-7 space-y-4">
            <div
              data-testid="my-classes-active-room-card"
              className={`glass-tile ${
                hasActiveRoomCustomTheme ? 'room-themed-tile' : ''
              } rounded-3xl p-5 sm:p-7 shadow-xl border border-emerald-500/20 dark:border-emerald-400/20 space-y-4`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <div
                    className="w-13 h-13 rounded-full bg-gradient-to-br from-lime-200 via-emerald-200 to-teal-200 dark:from-emerald-500/20 dark:to-amber-400/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0"
                    style={
                      hasActiveRoomCustomTheme
                        ? {
                            background: 'var(--room-accent-soft)',
                            color: 'var(--room-accent)',
                          }
                        : undefined
                    }
                  >
                    <DoorOpen className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <div
                      className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300"
                      style={
                        hasActiveRoomCustomTheme
                          ? { color: 'var(--room-accent)' }
                          : undefined
                      }
                    >
                      Ruang Kelas Aktif Saat Ini
                    </div>
                    <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5 leading-snug">
                      <span
                        className="font-mono-num text-emerald-700 dark:text-emerald-300"
                        style={
                          hasActiveRoomCustomTheme
                            ? { color: 'var(--room-accent)' }
                            : undefined
                        }
                      >
                        {activeRoomDisplay}
                      </span>{' '}
                      <span className="text-slate-400 dark:text-slate-500">·</span>{' '}
                      <span>
                        {activeRoomMeta?.title
                          ? activeRoomMeta.title
                          : normalizedActiveRoom
                            ? 'Ruang Kelas Khusus'
                            : 'Ruang Publik Nusantara'}
                      </span>
                    </h2>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono-num mt-1">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">{activeQuestionCount} Soal siap</span>
                      <span className="text-slate-400 dark:text-slate-600">·</span>
                      <span
                        data-testid="my-classes-active-room-status"
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-sans font-bold ${
                          activeClassDisabled
                            ? DISABLED_BADGE_STYLE.badgeClass
                            : STATUS_BADGE_STYLES[activeRoomStatus].badgeClass
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`w-1.5 h-1.5 rounded-full ${
                            activeClassDisabled
                              ? DISABLED_BADGE_STYLE.dotClass
                              : STATUS_BADGE_STYLES[activeRoomStatus].dotClass
                          }`}
                        />
                        <span>
                          {activeClassDisabled
                            ? 'Nonaktif'
                            : getRoomLifecycleStatusLabel(activeRoomStatus)}
                        </span>
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  data-testid="my-classes-active-admin-btn"
                  onClick={() => {
                    playPopClickFx();
                    onOpenAdminForActiveRoom();
                  }}
                  className={`flex-1 sm:flex-none min-h-[48px] font-extrabold text-sm px-6 py-3 rounded-full inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0 shadow-md ${
                    hasActiveRoomCustomTheme
                      ? 'room-accent-btn'
                      : 'arcade-btn-amber bg-amber-400 hover:bg-amber-300 text-slate-950'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>
                    {canDirectAdmin
                      ? `Kelola ${activeRoomDisplay} (Langsung)`
                      : `Kelola ${activeRoomDisplay} (Admin)`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playPopClickFx();
                    onJoinRoom(normalizedActiveRoom);
                  }}
                  className="flex-1 sm:flex-none min-h-[44px] bg-white/80 hover:bg-slate-50 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] border border-slate-200 dark:border-white/[0.12] text-slate-800 dark:text-slate-100 font-bold text-xs sm:text-sm px-5 py-2.5 rounded-full inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                >
                  <DoorOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Buka Lobby Ruang</span>
                </button>
                {onToggleRoomDisabled &&
                  (canManageActiveRoom || canDirectAdmin) &&
                  (normalizedActiveRoom === '' ||
                    activeRoomStatus === 'active' ||
                    activeClassDisabled) && (
                    <button
                      type="button"
                      data-testid="toggle-active-room-disabled-btn"
                      onClick={() => {
                        playPopClickFx();
                        void onToggleRoomDisabled(
                          normalizedActiveRoom,
                          !activeClassDisabled
                        );
                      }}
                      className={`flex-1 sm:flex-none min-h-[44px] font-bold text-xs sm:text-sm px-5 py-2.5 rounded-full border inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                        activeClassDisabled
                          ? 'bg-emerald-500/12 hover:bg-emerald-500/22 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                          : 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/35 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {activeClassDisabled ? (
                        <>
                          <Power className="w-4 h-4 shrink-0" />
                          <span>Aktifkan Kelas</span>
                        </>
                      ) : (
                        <>
                          <PowerOff className="w-4 h-4 shrink-0" />
                          <span>Nonaktifkan Kelas</span>
                        </>
                      )}
                    </button>
                  )}
              </div>
            </div>

            {onToggleRoomDisabled &&
              canManageUmum &&
              normalizedActiveRoom !== '' && (
                <div
                  data-testid="my-classes-umum-control-bar"
                  className="rounded-2xl bg-slate-900/[0.03] dark:bg-white/[0.035] border border-slate-200/75 dark:border-white/[0.08] px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex flex-wrap items-center gap-2">
                    <span className="font-mono-num text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                      #UMUM
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                      Ruang Publik Nusantara
                    </span>
                    <span
                      data-testid="my-classes-umum-status"
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                        umumClassDisabled
                          ? DISABLED_BADGE_STYLE.badgeClass
                          : STATUS_BADGE_STYLES[umumRoomStatus].badgeClass
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`w-1.5 h-1.5 rounded-full ${
                          umumClassDisabled
                            ? DISABLED_BADGE_STYLE.dotClass
                            : STATUS_BADGE_STYLES[umumRoomStatus].dotClass
                        }`}
                      />
                      <span>
                        {umumClassDisabled
                          ? 'Nonaktif'
                          : getRoomLifecycleStatusLabel(umumRoomStatus)}
                      </span>
                    </span>
                  </div>
                  <button
                    type="button"
                    data-testid="toggle-umum-disabled-btn"
                    onClick={() => {
                      playPopClickFx();
                      void onToggleRoomDisabled('', !umumClassDisabled);
                    }}
                    className={`px-4 py-2 rounded-full border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      umumClassDisabled
                        ? 'bg-emerald-500/12 hover:bg-emerald-500/22 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                        : 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/35 text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {umumClassDisabled ? (
                      <>
                        <Power className="w-3.5 h-3.5 shrink-0" />
                        <span>Aktifkan #UMUM</span>
                      </>
                    ) : (
                      <>
                        <PowerOff className="w-3.5 h-3.5 shrink-0" />
                        <span>Nonaktifkan #UMUM</span>
                      </>
                    )}
                  </button>
                </div>
              )}

            {/* Tier 3: Pindah / Gabung Ruang Kelas Lain */}
            <div className="border-t border-slate-200/70 dark:border-white/[0.08] pt-3.5 px-1 space-y-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Masuk / Pindah Ruang Kelas via Kode
              </h2>
              <form
                onSubmit={handleQuickJoinSubmit}
                className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center"
              >
                <input
                  type="text"
                  aria-label="Kode kelas yang ingin dimasuki"
                  maxLength={20}
                  value={joinCodeInput}
                  onChange={(e) => {
                    setJoinCodeInput(e.target.value.toUpperCase());
                    if (joinError) setJoinError('');
                  }}
                  placeholder="Contoh: KELAS8A atau UMUM"
                  className="flex-1 px-3.5 py-2 rounded-xl bg-slate-900/[0.03] dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.12] text-slate-900 dark:text-white font-mono-num font-bold text-xs uppercase placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-emerald-500 dark:focus:border-emerald-400"
                />
                <button
                  type="submit"
                  className="bg-sky-600 hover:bg-sky-700 dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 font-extrabold text-xs px-4 py-2 rounded-full inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <DoorOpen className="w-3.5 h-3.5" />
                  <span>Masuk Kelas</span>
                </button>
              </form>
              {joinError && (
                <p className="text-rose-600 dark:text-rose-400 text-xs" role="alert">
                  {joinError}
                </p>
              )}
            </div>
          </div>

          {/* Tier 2 (5 cols): Buat Kelas Permanen via Gmail */}
          <div className="lg:col-span-5 rounded-2xl bg-slate-900/[0.03] dark:bg-white/[0.035] border border-slate-200/75 dark:border-white/[0.08] p-5 space-y-3.5">
            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-lime-400/20 via-emerald-400/20 to-teal-500/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white tracking-tight font-display">
                Buat Kelas Permanen &amp; Akses Admin Tanpa PIN
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Masuk dengan akun Gmail untuk memiliki daftar kelas pribadi,
                mengatur bank soal sendiri, dan membagikan undangan kode atau QR
                ke peserta secara instan.
              </p>
            </div>
            <button
              type="button"
              data-testid="my-classes-guest-login-btn"
              onClick={() => {
                playPopClickFx();
                onOpenLogin();
              }}
              className="w-full py-2.5 px-5 rounded-full bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-800 dark:text-emerald-200 font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap transition-colors"
            >
              <LogIn className="w-4 h-4" />
              <span>Masuk dengan Gmail</span>
            </button>
          </div>
        </div>
      </motion.section>
    );
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      aria-label="Daftar Kelas Saya"
      data-testid="my-classes-authenticated-screen"
      className="py-1 space-y-3 transition-colors"
    >
      {/* Top Page Title + Spotlight CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-1">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight font-display">
              Kelas Saya ({ownedRooms.length})
            </h1>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-700 dark:text-sky-300 text-[11px] font-bold">
              <ShieldCheck className="w-3 h-3" />
              <span>Admin Tanpa PIN</span>
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Buat ruang kuis pribadi, atur status aktif/nonaktif, dan bagikan via kode atau QR.
          </p>
        </div>

        <button
          type="button"
          data-testid="btn-create-class"
          onClick={() => {
            playPopClickFx();
            openCreateModal();
          }}
          className="arcade-btn min-h-[48px] bg-gradient-to-r from-lime-400 via-emerald-400 to-teal-400 hover:from-lime-300 hover:via-emerald-300 hover:to-teal-300 text-slate-950 font-extrabold text-sm px-6 py-3 rounded-full inline-flex items-center gap-2 cursor-pointer whitespace-nowrap self-start sm:self-auto shrink-0 shadow-lg"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Buat Kelas Baru</span>
        </button>
      </div>

      {/* Spotlight #1: Active Room Hero + Tier 2 #UMUM Control Row */}
      <div className="space-y-2.5">
        <div
          data-testid="my-classes-active-room-strip"
          className={`glass-tile ${
            hasActiveRoomCustomTheme ? 'room-themed-tile' : ''
          } rounded-3xl px-5 py-4 sm:px-6 sm:py-5 shadow-lg border border-emerald-500/20 dark:border-emerald-400/20 flex flex-col md:flex-row md:items-center justify-between gap-3.5`}
        >
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-500/20 dark:to-teal-500/15 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0"
            style={
              hasActiveRoomCustomTheme
                ? {
                    background: 'var(--room-accent-soft)',
                    color: 'var(--room-accent)',
                  }
                : undefined
            }
          >
            <DoorOpen className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300"
                style={
                  hasActiveRoomCustomTheme
                    ? { color: 'var(--room-accent)' }
                    : undefined
                }
              >
                Ruang Aktif Sekarang
              </span>
              <span
                data-testid="my-classes-active-room-status"
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                  activeClassDisabled
                    ? DISABLED_BADGE_STYLE.badgeClass
                    : STATUS_BADGE_STYLES[activeRoomStatus].badgeClass
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`w-1.5 h-1.5 rounded-full ${
                    activeClassDisabled
                      ? DISABLED_BADGE_STYLE.dotClass
                      : STATUS_BADGE_STYLES[activeRoomStatus].dotClass
                  }`}
                />
                <span>
                  {activeClassDisabled
                    ? 'Nonaktif'
                    : getRoomLifecycleStatusLabel(activeRoomStatus)}
                </span>
              </span>
            </div>
            <div className="font-display font-extrabold text-lg sm:text-xl text-slate-900 dark:text-white truncate mt-0.5">
              <span className="font-mono-num text-emerald-700 dark:text-emerald-300">{activeRoomDisplay}</span> ·{' '}
              {activeRoomMeta?.title
                ? activeRoomMeta.title
                : normalizedActiveRoom
                  ? 'Ruang Kelas Khusus'
                  : 'Ruang Publik Nusantara'}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            data-testid="my-classes-active-admin-btn"
            onClick={() => {
              playPopClickFx();
              onOpenAdminForActiveRoom();
            }}
            className={`min-h-[44px] font-extrabold text-xs sm:text-sm px-5 py-2.5 rounded-full inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 shadow-md ${
              hasActiveRoomCustomTheme
                ? 'room-accent-btn'
                : 'arcade-btn-amber bg-amber-400 hover:bg-amber-300 text-slate-950'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>
              {canDirectAdmin
                ? `Kelola ${activeRoomDisplay} (Langsung)`
                : `Kelola ${activeRoomDisplay}`}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              playPopClickFx();
              onJoinRoom(normalizedActiveRoom);
            }}
            className="min-h-[40px] px-4 py-2 rounded-full border border-slate-200/80 dark:border-white/[0.14] hover:border-emerald-400/60 text-xs font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <DoorOpen className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Buka Lobby</span>
          </button>
          {onToggleRoomDisabled &&
            (canManageActiveRoom || canDirectAdmin || Boolean(authUser?.isAdmin)) &&
            (normalizedActiveRoom === '' ||
              activeRoomStatus === 'active' ||
              activeClassDisabled) && (
              <button
                type="button"
                data-testid="toggle-active-room-disabled-btn"
                onClick={() => {
                  playPopClickFx();
                  void onToggleRoomDisabled(
                    normalizedActiveRoom,
                    !activeClassDisabled
                  );
                }}
                className={`min-h-[40px] px-4 py-2 rounded-full border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  activeClassDisabled
                    ? 'bg-emerald-500/12 hover:bg-emerald-500/22 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/35 text-rose-700 dark:text-rose-300'
                }`}
              >
                {activeClassDisabled ? (
                  <>
                    <Power className="w-3.5 h-3.5 shrink-0" />
                    <span>Aktifkan Kelas</span>
                  </>
                ) : (
                  <>
                    <PowerOff className="w-3.5 h-3.5 shrink-0" />
                    <span>Nonaktifkan Kelas</span>
                  </>
                )}
              </button>
            )}
        </div>
      </div>

      {onToggleRoomDisabled &&
        canManageUmum &&
        normalizedActiveRoom !== '' && (
          <div
            data-testid="my-classes-umum-control-bar"
            className="rounded-2xl bg-slate-900/[0.03] dark:bg-white/[0.035] border border-slate-200/75 dark:border-white/[0.08] px-4 py-2.5 sm:px-5 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="min-w-0 flex flex-wrap items-center gap-2">
              <span className="font-mono-num text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                #UMUM
              </span>
              <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                Ruang Publik Nusantara
              </span>
              <span
                data-testid="my-classes-umum-status"
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                  umumClassDisabled
                    ? DISABLED_BADGE_STYLE.badgeClass
                    : STATUS_BADGE_STYLES[umumRoomStatus].badgeClass
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`w-1.5 h-1.5 rounded-full ${
                    umumClassDisabled
                      ? DISABLED_BADGE_STYLE.dotClass
                      : STATUS_BADGE_STYLES[umumRoomStatus].dotClass
                  }`}
                />
                <span>
                  {umumClassDisabled
                    ? 'Nonaktif'
                    : getRoomLifecycleStatusLabel(umumRoomStatus)}
                </span>
              </span>
            </div>
            <button
              type="button"
              data-testid="toggle-umum-disabled-btn"
              onClick={() => {
                playPopClickFx();
                void onToggleRoomDisabled('', !umumClassDisabled);
              }}
              className={`px-4 py-2 rounded-full border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                umumClassDisabled
                  ? 'bg-emerald-500/12 hover:bg-emerald-500/22 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/35 text-rose-700 dark:text-rose-300'
              }`}
            >
              {umumClassDisabled ? (
                <>
                  <Power className="w-3.5 h-3.5 shrink-0" />
                  <span>Aktifkan #UMUM</span>
                </>
              ) : (
                <>
                  <PowerOff className="w-3.5 h-3.5 shrink-0" />
                  <span>Nonaktifkan #UMUM</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Unified Toolbar: Search + Segmented Status Filter + Join via Code */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center pb-2 border-b border-slate-200/70 dark:border-white/[0.08]">
        <div className="lg:col-span-4 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Cari kelas milik saya"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari kelas atau kode..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-white/70 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.1] text-slate-900 dark:text-white text-xs placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-emerald-500 dark:focus:border-emerald-400"
          />
        </div>

        <div
          data-testid="my-classes-status-filter"
          role="group"
          aria-label="Filter status kelas"
          className="lg:col-span-4 flex items-center gap-1 p-1 rounded-xl bg-slate-100/90 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/[0.08] overflow-x-auto"
        >
          {(
            [
              { id: 'all', label: 'Semua', count: statusCounts.all },
              { id: 'active', label: 'Aktif', count: statusCounts.active },
              { id: 'ended', label: 'Selesai', count: statusCounts.ended },
              { id: 'draft', label: 'Draf', count: statusCounts.draft },
            ] as { id: RoomStatusFilter; label: string; count: number }[]
          ).map((tab) => {
            const isSelected = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`filter-status-${tab.id}`}
                aria-pressed={isSelected}
                onClick={() => {
                  playPopClickFx();
                  setStatusFilter(tab.id);
                }}
                className={`flex-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-all whitespace-nowrap ${
                  isSelected
                    ? 'bg-slate-900 dark:bg-emerald-400 text-white dark:text-slate-950 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
                <span className="font-mono-num opacity-80">({tab.count})</span>
              </button>
            );
          })}
        </div>

        <form
          onSubmit={handleQuickJoinSubmit}
          className="lg:col-span-4 flex gap-2 items-center"
        >
          <input
            type="text"
            aria-label="Gabung kelas akun lain via kode"
            maxLength={20}
            value={joinCodeInput}
            onChange={(e) => {
              setJoinCodeInput(e.target.value.toUpperCase());
              if (joinError) setJoinError('');
            }}
            placeholder="Gabung kode teman..."
            className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-white/70 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.1] text-slate-900 dark:text-white font-mono-num font-bold text-xs uppercase placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-sky-500 dark:focus:border-sky-400"
          />
          <button
            type="submit"
            className="bg-sky-600 hover:bg-sky-700 dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 font-extrabold text-xs px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <DoorOpen className="w-3.5 h-3.5" />
            <span>Gabung</span>
          </button>
        </form>
      </div>
      {joinError && (
        <p className="text-rose-600 dark:text-rose-400 text-xs" role="alert">
          {joinError}
        </p>
      )}

      {/* Daftar Kelas */}
      {filteredRooms.length === 0 ? (
        <div className="py-6 text-center space-y-2" data-testid="my-classes-empty-state">
          <div className="w-10 h-10 rounded-full bg-sky-500/10 text-sky-600 dark:text-sky-300 flex items-center justify-center mx-auto">
            <DoorOpen className="w-5 h-5" />
          </div>
          <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
            {ownedRooms.length === 0
              ? 'Anda Belum Memiliki Kelas Sendiri'
              : statusFilter !== 'all' && !searchQuery.trim()
                ? `Tidak Ada Kelas Berstatus ${getRoomLifecycleStatusLabel(statusFilter)}`
                : 'Kelas Tidak Ditemukan'}
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            {ownedRooms.length === 0
              ? 'Klik "Buat Kelas Baru" untuk membuat ruang kuis pribadi dengan soal bawaan atau paket soal milik Anda.'
              : statusFilter !== 'all'
                ? 'Coba pilih filter status lain atau reset ke Semua untuk melihat seluruh kelas Anda.'
                : 'Coba ubah kata kunci pencarian kode atau judul kelas.'}
          </p>
          {ownedRooms.length > 0 && statusFilter !== 'all' && (
            <button
              type="button"
              onClick={() => {
                playPopClickFx();
                setStatusFilter('all');
              }}
              className="mt-1 px-4 py-1.5 rounded-full border border-slate-300 dark:border-white/[0.14] text-xs font-bold text-slate-800 dark:text-slate-100 hover:border-emerald-400 cursor-pointer"
            >
              Tampilkan Semua Kelas
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 lg:max-h-[25rem] lg:overflow-y-auto pr-1">
          {filteredRooms.map((room) => {
            const cleanCode = sanitizeRoomCode(room.roomCode);
            const isCurrent = cleanCode === normalizedActiveRoom;
            const roomSession = isCurrent
              ? activeSessionState
              : roomSessionStates[cleanCode];
            const roomDeactivated = isClassDeactivated(roomSession);
            const roomStatus = roomStatusByCode[cleanCode] || 'draft';
            const roomStatusLabel = roomDeactivated
              ? 'Nonaktif'
              : getRoomLifecycleStatusLabel(roomStatus);
            const statusStyle = roomDeactivated
              ? DISABLED_BADGE_STYLE
              : STATUS_BADGE_STYLES[roomStatus];
            const roomThemeHex = normalizeRoomThemeColor(room.themeColor);
            const cardVars = isCurrent
              ? (buildRoomThemeCssVars(roomThemeHex) as React.CSSProperties)
              : undefined;
            return (
              <article
                key={room.roomCode}
                data-testid={`owned-room-card-${room.roomCode}`}
                data-room-status={roomDeactivated ? 'disabled' : roomStatus}
                style={cardVars}
                className={`glass-tile rounded-2xl p-4 flex flex-col justify-between gap-3 ${
                  isCurrent ? 'room-themed-tile' : ''
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                        {roomThemeHex && (
                          <span
                            aria-hidden="true"
                            className="w-2.5 h-2.5 rounded-full shrink-0 inline-block"
                            style={{ backgroundColor: roomThemeHex }}
                          />
                        )}
                        <span
                          className="font-mono-num font-extrabold text-sky-700 dark:text-sky-300"
                          style={
                            isCurrent && roomThemeHex
                              ? { color: 'var(--room-accent)' }
                              : undefined
                          }
                        >
                          #{room.roomCode}
                        </span>
                        <span
                          data-testid={`room-status-badge-${room.roomCode}`}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${statusStyle.badgeClass}`}
                        >
                          <span
                            aria-hidden="true"
                            className={`w-1.5 h-1.5 rounded-full ${statusStyle.dotClass}`}
                          />
                          <span>{roomStatusLabel}</span>
                        </span>
                        {isCurrent && (
                          <>
                            <span className="text-slate-400 dark:text-slate-600">·</span>
                            <span
                              className="font-bold text-emerald-700 dark:text-emerald-400"
                              style={
                                roomThemeHex
                                  ? { color: 'var(--room-accent)' }
                                  : undefined
                              }
                            >
                              Ruang Aktif
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white mt-0.5 truncate">
                        {room.title}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={`Bagikan QR kelas ${room.roomCode}`}
                        onClick={() => {
                          playPopClickFx();
                          setCopiedInvite(false);
                          setQrRoom(room);
                        }}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/[0.08] cursor-pointer"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Edit kelas ${room.roomCode}`}
                        onClick={() => {
                          playPopClickFx();
                          openEditModal(room);
                        }}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/[0.08] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Hapus kelas ${room.roomCode}`}
                        onClick={() => {
                          playPopClickFx();
                          setPendingDeleteRoom(room);
                        }}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {room.description && (
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                      {room.description}
                    </p>
                  )}

                  <div className="text-xs text-slate-600 dark:text-slate-300 font-mono-num flex flex-wrap items-center gap-x-2 gap-y-1 pt-1">
                    <span className="inline-flex items-center gap-1 text-slate-800 dark:text-slate-200 font-semibold">
                      {room.gameplayMode === 'voyage' ? (
                        <Ship className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-300" />
                      ) : room.gameplayMode === 'survival' ? (
                        <Heart className="w-3.5 h-3.5 text-rose-500 dark:text-rose-400" />
                      ) : room.gameplayMode === 'boss_raid' ? (
                        <Flame className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      ) : (
                        <Compass className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-300" />
                      )}
                      <span>{getGameplayModeLabel(room.gameplayMode)}</span>
                    </span>
                    <span className="text-slate-400 dark:text-slate-600">·</span>
                    <span>{room.questionCount} Soal</span>
                    <span className="text-slate-400 dark:text-slate-600">·</span>
                    <span className="text-slate-500 dark:text-slate-400">
                      Host: {room.hostName}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    data-testid={`manage-room-admin-${room.roomCode}`}
                    onClick={() => {
                      playPopClickFx();
                      onManageRoomAdmin(room.roomCode);
                    }}
                    className={`flex-1 min-h-[42px] font-extrabold text-xs sm:text-sm py-2.5 px-4 rounded-full inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shadow-sm ${
                      isCurrent && roomThemeHex
                        ? 'room-accent-btn'
                        : 'arcade-btn-amber bg-amber-400 hover:bg-amber-300 text-slate-950'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>Kelola (Admin)</span>
                  </button>
                  {onPracticeRoom && (
                    <button
                      type="button"
                      data-testid={`practice-room-${room.roomCode}`}
                      onClick={() => {
                        playPopClickFx();
                        onPracticeRoom(room.roomCode);
                      }}
                      className="border border-emerald-500/35 dark:border-emerald-400/35 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 font-bold text-xs py-2.5 px-3.5 rounded-full inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-300 shrink-0" />
                      <span>Latihan</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      playPopClickFx();
                      onJoinRoom(room.roomCode);
                    }}
                    className="border border-slate-200/80 dark:border-white/[0.12] hover:border-emerald-400/60 text-slate-800 dark:text-slate-100 font-bold text-xs py-2.5 px-4 rounded-full inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <DoorOpen className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                    <span>Buka Lobby</span>
                  </button>
                  {onToggleRoomDisabled &&
                    (roomStatus === 'active' || roomDeactivated) && (
                      <button
                        type="button"
                        data-testid={`toggle-disable-room-${room.roomCode}`}
                        onClick={() => {
                          playPopClickFx();
                          void onToggleRoomDisabled(
                            room.roomCode,
                            !roomDeactivated
                          );
                        }}
                        className={`border font-bold text-xs py-2.5 px-3.5 rounded-full inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                          roomDeactivated
                            ? 'bg-emerald-500/12 hover:bg-emerald-500/22 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                            : 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/35 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {roomDeactivated ? (
                          <>
                            <Power className="w-3.5 h-3.5 shrink-0" />
                            <span>Aktifkan</span>
                          </>
                        ) : (
                          <>
                            <PowerOff className="w-3.5 h-3.5 shrink-0" />
                            <span>Nonaktifkan</span>
                          </>
                        )}
                      </button>
                    )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Kelas yang Pernah Diikuti */}
      {joinedRooms.length > 0 && (
        <div
          data-testid="joined-rooms-section"
          className="pt-3 border-t border-slate-200/70 dark:border-white/[0.08] space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white inline-flex items-center gap-2">
              <History className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <span>Kelas yang Pernah Diikuti ({joinedRooms.length})</span>
            </h2>
          </div>
          <div className="divide-y divide-slate-200/70 dark:divide-white/[0.08] border-y border-slate-200/70 dark:border-white/[0.08] max-h-[8.5rem] overflow-y-auto pr-1">
            {joinedRooms.map((jr) => (
              <div
                key={`joined-${jr.displayRoom}`}
                className="py-3 px-1 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="font-mono-num text-xs font-extrabold text-sky-700 dark:text-sky-300 truncate">
                    {jr.displayRoom}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {getGameplayModeLabel(jr.gameplayMode)} · Skor terakhir:{' '}
                    <span className="font-mono-num text-amber-700 dark:text-amber-300 font-bold">
                      {jr.lastScore}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playPopClickFx();
                    onJoinRoom(jr.roomCode);
                  }}
                  className="px-3.5 py-1.5 rounded-full border border-slate-200/80 dark:border-white/[0.12] hover:border-emerald-400/60 text-xs font-bold text-slate-800 dark:text-slate-100 shrink-0 cursor-pointer whitespace-nowrap"
                >
                  Masuk Lagi
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal Buat / Edit Kelas */}
      {formOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="room-form-title"
          className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSubmitForm}
            className="bg-white/95 dark:bg-[#0c1229]/95 backdrop-blur-2xl border border-slate-200/80 dark:border-white/[0.12] rounded-3xl p-6 sm:p-7 max-w-lg w-full max-h-[92vh] overflow-y-auto shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-[#253059] pb-3">
              <h2
                id="room-form-title"
                className="text-lg font-extrabold text-slate-900 dark:text-white"
              >
                {editingRoom
                  ? `Edit Kelas #${editingRoom.roomCode}`
                  : 'Buat Ruang Kelas Baru'}
              </h2>
              <button
                type="button"
                aria-label="Tutup form kelas"
                onClick={() => setFormOpen(false)}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-300 dark:border-rose-500/40 px-3.5 py-2.5 text-xs text-rose-800 dark:text-rose-200"
              >
                {formError}
              </div>
            )}

            <div>
              <label
                htmlFor="class-title-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Nama Kelas (Wajib)
              </label>
              <input
                id="class-title-input"
                type="text"
                maxLength={80}
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                placeholder="Contoh: Biologi X IPA 2 · Sesi Pagi"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>

            {!editingRoom && (
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="class-code-input"
                    className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Kode Kelas Unik (2–20 Karakter)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const nextCode = generateDefaultRoomCode('KLS');
                      setCodeDraft(nextCode);
                      setAvailabilityStatus(null);
                    }}
                    className="text-[11px] font-bold text-sky-700 dark:text-sky-300 hover:text-sky-600 dark:hover:text-sky-200 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" /> Acak Kode
                  </button>
                </div>
                <div className="flex gap-2">
                  <input
                    id="class-code-input"
                    type="text"
                    maxLength={20}
                    value={codeDraft}
                    onChange={(e) => {
                      setCodeDraft(sanitizeRoomCode(e.target.value));
                      setAvailabilityStatus(null);
                    }}
                    placeholder="Contoh: BIO8A"
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-white border border-slate-300 dark:border-slate-300 text-slate-950 font-mono-num font-extrabold text-sm uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                  <button
                    type="button"
                    disabled={checkingCode}
                    onClick={handleCheckCode}
                    className="bg-slate-100 hover:bg-slate-200 dark:bg-[#0E1430] dark:hover:bg-[#19234D] border border-slate-200 dark:border-[#253059] text-xs font-bold text-slate-800 dark:text-slate-200 px-3.5 py-2.5 rounded-xl cursor-pointer whitespace-nowrap"
                  >
                    {checkingCode ? 'Mengecek...' : 'Cek Kode'}
                  </button>
                </div>
                {availabilityStatus && (
                  <p
                    className={`text-xs mt-1.5 font-semibold ${
                      availabilityStatus.available
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-rose-600 dark:text-rose-300'
                    }`}
                  >
                    {availabilityStatus.message}
                  </p>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="class-desc-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Deskripsi Singkat (Opsional)
              </label>
              <input
                id="class-desc-input"
                type="text"
                maxLength={240}
                value={descDraft}
                onChange={(e) => setDescDraft(e.target.value)}
                placeholder="Catatan singkat topik atau instruksi kelas..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Mode Permainan
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setModeDraft('classic')}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition ${
                    modeDraft === 'classic'
                      ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-500 dark:border-emerald-400 text-slate-900 dark:text-white'
                      : 'bg-slate-50 dark:bg-[#0E1430] border-slate-200 dark:border-[#253059] text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="font-bold text-xs inline-flex items-center gap-1.5">
                    <Compass className="w-4 h-4 text-emerald-600 dark:text-emerald-300" />
                    <span>Mode Klasik</span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    Cepat, fokus skor, Fever &amp; streak.
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setModeDraft('voyage')}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition ${
                    modeDraft === 'voyage'
                      ? 'bg-cyan-50 dark:bg-cyan-500/15 border-cyan-500 dark:border-cyan-400 text-slate-900 dark:text-white'
                      : 'bg-slate-50 dark:bg-[#0E1430] border-slate-200 dark:border-[#253059] text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="font-bold text-xs inline-flex items-center gap-1.5">
                    <Ship className="w-4 h-4 text-cyan-600 dark:text-cyan-300" />
                    <span>Berlayar Harta Karun</span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    12 tema pulau, kru tim &amp; bajak laut.
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setModeDraft('survival')}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition ${
                    modeDraft === 'survival'
                      ? 'bg-rose-50 dark:bg-rose-500/15 border-rose-500 dark:border-rose-400 text-slate-900 dark:text-white'
                      : 'bg-slate-50 dark:bg-[#0E1430] border-slate-200 dark:border-[#253059] text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="font-bold text-xs inline-flex items-center gap-1.5">
                    <Heart className="w-4 h-4 text-rose-500 dark:text-rose-400" />
                    <span>Survival 3 Nyawa</span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    Salah kurangi hati, habis jadi penonton.
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setModeDraft('boss_raid')}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition ${
                    modeDraft === 'boss_raid'
                      ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-500 dark:border-amber-400 text-slate-900 dark:text-white'
                      : 'bg-slate-50 dark:bg-[#0E1430] border-slate-200 dark:border-[#253059] text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="font-bold text-xs inline-flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <span>Co-op Boss Raid</span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    Semua peserta serang Bos Nusantara bersama.
                  </div>
                </button>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Warna Tema Ruang (Border &amp; Tombol Aksen)
                </span>
                <span
                  className="font-mono-num text-[11px] font-bold px-2 py-0.5 rounded-full border border-slate-200 dark:border-white/10"
                  style={{ color: themeColorDraft }}
                >
                  {themeColorDraft.toUpperCase()}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {ROOM_THEME_PRESETS.map((preset) => {
                  const selected =
                    normalizeRoomThemeColor(themeColorDraft) === preset.hex;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      data-testid={`room-theme-swatch-${preset.id}`}
                      aria-label={`Pilih warna tema ${preset.label}`}
                      aria-pressed={selected}
                      title={preset.label}
                      onClick={() => {
                        playPopClickFx();
                        setThemeColorDraft(preset.hex);
                      }}
                      style={{ backgroundColor: preset.hex }}
                      className={`w-8 h-8 rounded-full inline-flex items-center justify-center cursor-pointer transition-transform ${
                        selected
                          ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-[#0c1229] scale-110'
                          : 'opacity-80 hover:opacity-100 hover:scale-105'
                      }`}
                    >
                      {selected && (
                        <Check className="w-3.5 h-3.5 text-white drop-shadow" />
                      )}
                    </button>
                  );
                })}
                <label
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/[0.05] text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                  title="Pilih warna kustom"
                >
                  <input
                    type="color"
                    aria-label="Pilih warna kustom tema ruang"
                    value={
                      normalizeRoomThemeColor(themeColorDraft) ||
                      DEFAULT_ROOM_THEME_COLOR
                    }
                    onChange={(e) => setThemeColorDraft(e.target.value)}
                    className="w-4 h-4 rounded-full border-0 bg-transparent p-0 cursor-pointer"
                  />
                  <span>Kustom</span>
                </label>
              </div>
            </div>

            {!editingRoom && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="class-pack-select"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Paket Soal Awal
                  </label>
                  <select
                    id="class-pack-select"
                    value={packSourceId}
                    onChange={(e) => setPackSourceId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-400"
                  >
                    <option value="DEFAULT">30 Soal Bawaan Nusantara</option>
                    {questionPacks.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({p.questionCount} soal)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="class-duration-select"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Pengaturan Timer Awal
                  </label>
                  <select
                    id="class-duration-select"
                    value={durationDraft}
                    onChange={(e) => setDurationDraft(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-400"
                  >
                    <option value={0}>Timer Per Soal</option>
                    <option value={5}>Global 5 Menit</option>
                    <option value={10}>Global 10 Menit</option>
                    <option value={15}>Global 15 Menit</option>
                    <option value={30}>Global 30 Menit</option>
                  </select>
                </div>
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 dark:bg-[#0E1430] dark:hover:bg-[#19234D] text-slate-800 dark:text-white font-semibold text-xs py-3 rounded-xl border border-slate-200 dark:border-[#253059] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                data-testid="submit-class-form-btn"
                className="flex-1 arcade-btn-amber bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs py-3 rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>
                  {editingRoom ? 'Simpan Perubahan' : 'Buat Kelas Sekarang'}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal QR & Link Undangan */}
      {qrRoom && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="qr-room-title"
          className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white/95 dark:bg-[#0c1229]/95 backdrop-blur-2xl border border-slate-200/80 dark:border-white/[0.12] rounded-3xl p-6 max-w-sm w-full shadow-2xl text-center space-y-4 relative">
            <button
              type="button"
              aria-label="Tutup modal QR"
              onClick={() => setQrRoom(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <div>
              <div className="font-mono-num text-xs font-extrabold text-sky-700 dark:text-sky-300">
                #{qrRoom.roomCode}
              </div>
              <h3
                id="qr-room-title"
                className="text-lg font-extrabold text-slate-900 dark:text-white mt-0.5"
              >
                {qrRoom.title}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Peserta cukup scan QR atau buka tautan ini untuk bergabung.
              </p>
            </div>
            <QrCodeSvg value={getRoomInviteUrl(qrRoom.roomCode)} size={184} />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(
                      getRoomInviteUrl(qrRoom.roomCode)
                    );
                    setCopiedInvite(true);
                    onNotify('Tautan kelas disalin!');
                  } catch {
                    onNotify('Salin tautan secara manual dari address bar.');
                  }
                }}
                className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold text-xs py-2.5 px-3 rounded-full inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copiedInvite ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedInvite ? 'Tersalin!' : 'Salin Tautan'}</span>
              </button>
              <button
                type="button"
                onClick={() => setQrRoom(null)}
                className="border border-slate-200/80 dark:border-white/[0.12] hover:bg-slate-100 dark:hover:bg-white/[0.06] text-slate-800 dark:text-white font-semibold text-xs py-2.5 px-4 rounded-full cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Kelas */}
      {pendingDeleteRoom && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-del-room-title"
          className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white/95 dark:bg-[#0c1229]/95 backdrop-blur-2xl border border-slate-200/80 dark:border-white/[0.12] rounded-3xl p-6 max-w-sm w-full shadow-2xl space-y-4 text-center">
            <h3
              id="confirm-del-room-title"
              className="text-base font-extrabold text-slate-900 dark:text-white"
            >
              Hapus Kelas #{pendingDeleteRoom.roomCode}?
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Ruang kelas{' '}
              <strong className="text-slate-900 dark:text-white">
                {pendingDeleteRoom.title}
              </strong>{' '}
              beserta konfigurasi sesinya akan dihapus dari daftar kelas Anda.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPendingDeleteRoom(null)}
                className="flex-1 border border-slate-200/80 dark:border-white/[0.12] hover:bg-slate-100 dark:hover:bg-white/[0.06] text-slate-800 dark:text-white font-semibold text-xs py-2.5 rounded-full cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deletingRoom}
                onClick={async () => {
                  setDeletingRoom(true);
                  const ok = await onDeleteRoom(pendingDeleteRoom.roomCode);
                  setDeletingRoom(false);
                  setPendingDeleteRoom(null);
                  if (ok) {
                    onNotify(
                      `Kelas #${pendingDeleteRoom.roomCode} telah dihapus.`
                    );
                  } else {
                    onNotify('Gagal menghapus kelas.');
                  }
                }}
                className="flex-1 bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs py-2.5 rounded-full cursor-pointer"
              >
                {deletingRoom ? 'Menghapus...' : 'Ya, Hapus Kelas'}
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.section>
  );
};
