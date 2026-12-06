import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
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
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  Ship,
  Trash2,
  X,
} from 'lucide-react';
import {
  extractJoinedRoomsFromHistory,
  filterOwnedRooms,
  generateDefaultRoomCode,
  getGameplayModeLabel,
  parseClassGateInput,
  sanitizeRoomCode,
} from '../quiz/engine';
import type { CreateOwnedRoomParams } from '../quiz/firebaseSync';
import { playPopClickFx } from '../quiz/soundFx';
import type {
  AuthUserProfile,
  GameplayMode,
  OwnedRoom,
  QuestionPack,
  UserQuizHistoryEntry,
} from '../quiz/types';
import { QrCodeSvg } from './QrCodeSvg';

interface MyClassesScreenProps {
  authUser: AuthUserProfile | null;
  ownedRooms: OwnedRoom[];
  questionPacks: QuestionPack[];
  quizHistory: UserQuizHistoryEntry[];
  activeRoomCode: string;
  onOpenLogin: () => void;
  onJoinRoom: (roomCode: string) => void;
  onManageRoomAdmin: (roomCode: string) => void;
  onCreateRoom: (
    params: CreateOwnedRoomParams
  ) => Promise<{ ok: boolean; room?: OwnedRoom; error?: string }>;
  onUpdateRoom: (
    room: OwnedRoom,
    updates: { title: string; description?: string; gameplayMode: GameplayMode }
  ) => Promise<boolean>;
  onDeleteRoom: (roomCode: string) => Promise<boolean>;
  onCheckRoomAvailability: (code: string) => Promise<{
    cleanCode: string;
    available: boolean;
    reason?: string;
  }>;
  onNotify: (msg: string) => void;
}

export const MyClassesScreen: React.FC<MyClassesScreenProps> = ({
  authUser,
  ownedRooms,
  questionPacks,
  quizHistory,
  activeRoomCode,
  onOpenLogin,
  onJoinRoom,
  onManageRoomAdmin,
  onCreateRoom,
  onUpdateRoom,
  onDeleteRoom,
  onCheckRoomAvailability,
  onNotify,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joinError, setJoinError] = useState('');

  // Create / Edit Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<OwnedRoom | null>(null);
  const [titleDraft, setTitleDraft] = useState('');
  const [codeDraft, setCodeDraft] = useState('');
  const [descDraft, setDescDraft] = useState('');
  const [modeDraft, setModeDraft] = useState<GameplayMode>('classic');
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

  const filteredRooms = useMemo(
    () => filterOwnedRooms(ownedRooms, searchQuery),
    [ownedRooms, searchQuery]
  );

  const joinedRooms = useMemo(
    () => extractJoinedRoomsFromHistory(quizHistory, ownedRooms),
    [quizHistory, ownedRooms]
  );

  const normalizedActiveRoom = sanitizeRoomCode(activeRoomCode);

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

    if (editingRoom) {
      const ok = await onUpdateRoom(editingRoom, {
        title: trimmedTitle,
        description: descDraft.trim(),
        gameplayMode: modeDraft,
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

  if (!authUser || authUser.isAnonymous || !authUser.emailVerified) {
    return (
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        aria-label="Kelas Saya"
        data-testid="my-classes-guest-screen"
        className="space-y-6"
      >
        <div className="bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-2xl p-6 sm:p-8 shadow-sm dark:shadow-xl text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-sky-50 dark:bg-sky-400/15 border border-sky-200 dark:border-sky-400/35 text-sky-600 dark:text-sky-300 flex items-center justify-center mx-auto">
            <DoorOpen className="w-7 h-7" />
          </div>
          <div className="space-y-1.5 max-w-lg mx-auto">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
              Kelas Saya &amp; Akses Admin Mandiri
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Masuk dengan akun Gmail untuk membuat ruang kelas sendiri, menjadi
              Admin penuh di kelas buatanmu tanpa PIN, serta membagikan kode atau
              QR undangan ke peserta.
            </p>
          </div>
          <button
            type="button"
            data-testid="my-classes-guest-login-btn"
            onClick={() => {
              playPopClickFx();
              onOpenLogin();
            }}
            className="arcade-btn bg-emerald-600 hover:bg-emerald-700 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-950 font-extrabold text-xs sm:text-sm px-5 py-3 rounded-xl inline-flex items-center gap-2 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Masuk dengan Gmail</span>
          </button>
        </div>

        {/* Tamu tetap bisa langsung gabung kelas orang lain via kode */}
        <div className="bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-2xl p-5 sm:p-6 space-y-3 shadow-sm dark:shadow-none">
          <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
            Gabung Kelas Menggunakan Kode
          </h2>
          <form
            onSubmit={handleQuickJoinSubmit}
            className="flex flex-col sm:flex-row gap-2.5"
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
              placeholder="Masukkan kode kelas (contoh: KELAS8A atau UMUM)"
              className="flex-1 px-4 py-2.5 rounded-xl bg-white dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white font-mono-num font-bold text-sm uppercase placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 dark:focus:ring-sky-400"
            />
            <button
              type="submit"
              className="arcade-btn bg-sky-600 hover:bg-sky-700 dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 font-extrabold text-xs sm:text-sm px-5 py-2.5 rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <DoorOpen className="w-4 h-4" />
              <span>Masuk Kelas</span>
            </button>
          </form>
          {joinError && (
            <p className="text-rose-600 dark:text-rose-400 text-xs" role="alert">
              {joinError}
            </p>
          )}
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
      className="bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-2xl p-5 sm:p-8 shadow-sm dark:shadow-xl space-y-6 transition-colors"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-[#253059] pb-5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-sky-700 dark:text-sky-300">
            <ShieldCheck className="w-4 h-4" />
            <span>Admin Penuh di Setiap Kelas Buatan Anda</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            Kelas Saya ({ownedRooms.length})
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Buat ruang kelas unik, kelola sesi Live atau Mandiri langsung tanpa
            PIN, dan undang akun lain lewat kode atau QR.
          </p>
        </div>

        <button
          type="button"
          data-testid="btn-create-class"
          onClick={() => {
            playPopClickFx();
            openCreateModal();
          }}
          className="arcade-btn-amber bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm px-4 py-2.5 rounded-xl inline-flex items-center gap-2 cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Buat Kelas Baru</span>
        </button>
      </div>

      {/* Gabung Kelas Lain & Pencarian */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-6 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Cari kelas milik saya"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama kelas atau kode..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white text-xs sm:text-sm placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
        </div>

        <form
          onSubmit={handleQuickJoinSubmit}
          className="lg:col-span-6 flex gap-2"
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
            placeholder="Gabung kelas teman via kode..."
            className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white font-mono-num font-bold text-xs sm:text-sm uppercase placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 dark:focus:ring-sky-400"
          />
          <button
            type="submit"
            className="bg-sky-600 hover:bg-sky-700 dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 font-extrabold text-xs px-4 py-2.5 rounded-xl inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <DoorOpen className="w-3.5 h-3.5" />
            <span>Gabung</span>
          </button>
        </form>
      </div>
      {joinError && (
        <p className="text-rose-600 dark:text-rose-400 text-xs -mt-3" role="alert">
          {joinError}
        </p>
      )}

      {/* Daftar Kelas */}
      {filteredRooms.length === 0 ? (
        <div className="bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-2xl p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-sky-50 dark:bg-sky-400/10 border border-sky-200 dark:border-sky-400/25 text-sky-600 dark:text-sky-300 flex items-center justify-center mx-auto">
            <DoorOpen className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {ownedRooms.length === 0
              ? 'Anda Belum Memiliki Kelas Sendiri'
              : 'Kelas Tidak Ditemukan'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            {ownedRooms.length === 0
              ? 'Klik "Buat Kelas Baru" untuk membuat ruang kuis pribadi dengan soal bawaan atau paket soal milik Anda.'
              : 'Coba ubah kata kunci pencarian kode atau judul kelas.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredRooms.map((room) => {
            const isCurrent =
              sanitizeRoomCode(room.roomCode) === normalizedActiveRoom;
            return (
              <article
                key={room.roomCode}
                data-testid={`owned-room-card-${room.roomCode}`}
                className={`bg-slate-50 dark:bg-[#0E1430] border rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 transition-colors ${
                  isCurrent
                    ? 'border-amber-400 dark:border-amber-400/70'
                    : 'border-slate-200 dark:border-[#253059] hover:border-sky-400 dark:hover:border-sky-400/50'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                        <span className="font-mono-num font-extrabold text-sky-700 dark:text-sky-300">
                          #{room.roomCode}
                        </span>
                        {isCurrent && (
                          <>
                            <span className="text-slate-400 dark:text-slate-600">·</span>
                            <span className="font-bold text-emerald-700 dark:text-emerald-400">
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
                        className="p-2 rounded-lg bg-white dark:bg-[#131A3A] hover:bg-slate-100 dark:hover:bg-[#19234D] border border-slate-200 dark:border-[#253059] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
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
                        className="p-2 rounded-lg bg-white dark:bg-[#131A3A] hover:bg-slate-100 dark:hover:bg-[#19234D] border border-slate-200 dark:border-[#253059] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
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
                        className="p-2 rounded-lg bg-white dark:bg-[#131A3A] hover:bg-rose-50 dark:hover:bg-rose-500/20 border border-slate-200 dark:border-[#253059] text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-300 cursor-pointer"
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

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    data-testid={`manage-room-admin-${room.roomCode}`}
                    onClick={() => {
                      playPopClickFx();
                      onManageRoomAdmin(room.roomCode);
                    }}
                    className="flex-1 arcade-btn bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs py-2.5 px-3 rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>Kelola (Admin)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playPopClickFx();
                      onJoinRoom(room.roomCode);
                    }}
                    className="bg-white dark:bg-[#131A3A] hover:bg-slate-100 dark:hover:bg-[#19234D] text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-[#253059] font-bold text-xs py-2.5 px-3.5 rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <DoorOpen className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                    <span>Buka Lobby</span>
                  </button>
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
          className="pt-4 border-t border-slate-200 dark:border-[#253059] space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white inline-flex items-center gap-2">
              <History className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>Kelas yang Pernah Diikuti ({joinedRooms.length})</span>
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {joinedRooms.map((jr) => (
              <div
                key={`joined-${jr.displayRoom}`}
                className="bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-xl p-3.5 flex items-center justify-between gap-3"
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
                  className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#131A3A] hover:bg-slate-100 dark:hover:bg-[#19234D] border border-slate-200 dark:border-[#253059] text-xs font-bold text-slate-800 dark:text-slate-100 shrink-0 cursor-pointer whitespace-nowrap"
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
          className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSubmitForm}
            className="bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-2xl p-5 sm:p-6 max-w-lg w-full max-h-[92vh] overflow-y-auto shadow-2xl space-y-4"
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
          className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-2xl p-6 max-w-sm w-full shadow-2xl text-center space-y-4 relative">
            <button
              type="button"
              aria-label="Tutup modal QR"
              onClick={() => setQrRoom(null)}
              className="absolute top-4 right-4 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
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
                className="flex-1 bg-sky-600 hover:bg-sky-700 dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 font-extrabold text-xs py-2.5 px-3 rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer"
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
                className="bg-slate-100 hover:bg-slate-200 dark:bg-[#0E1430] dark:hover:bg-[#19234D] border border-slate-200 dark:border-[#253059] text-slate-800 dark:text-white font-semibold text-xs py-2.5 px-4 rounded-xl cursor-pointer"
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
          className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-2xl p-6 max-w-sm w-full shadow-2xl space-y-4 text-center">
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
                className="flex-1 bg-slate-100 hover:bg-slate-200 dark:bg-[#0E1430] dark:hover:bg-[#19234D] text-slate-800 dark:text-white font-semibold text-xs py-2.5 rounded-xl border border-slate-200 dark:border-[#253059] cursor-pointer"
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
                className="flex-1 bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs py-2.5 rounded-xl cursor-pointer"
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
