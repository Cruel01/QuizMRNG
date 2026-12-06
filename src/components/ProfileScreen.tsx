import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Award,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  Compass,
  DoorOpen,
  Download,
  Eye,
  Loader2,
  LogIn,
  Search,
  Ship,
  Sparkles,
  Trash2,
  Trophy,
  UserRound,
  X,
  XCircle,
} from 'lucide-react';
import { AVATAR_PRESETS } from '../quiz/avatars';
import { downloadResultCertificatePng } from '../quiz/certificateCanvas';
import {
  computePlayerPerformanceStats,
  computeUserProfileStats,
  filterUserQuizHistory,
  getGameplayModeLabel,
} from '../quiz/engine';
import { BADGE_CATALOG } from '../quiz/questions';
import { playPopClickFx } from '../quiz/soundFx';
import type {
  AuthUserProfile,
  GameplayMode,
  OwnedRoom,
  PlayerRecord,
  QuestionPack,
  ScreenName,
  UserBadgeRecord,
  UserLifetimeStats,
  UserQuizHistoryEntry,
} from '../quiz/types';
import { PlayerAvatarBadge } from './PlayerAvatarBadge';

interface ProfileScreenProps {
  authUser: AuthUserProfile | null;
  avatarId: string;
  ownedRooms: OwnedRoom[];
  questionPacks: QuestionPack[];
  quizHistory: UserQuizHistoryEntry[];
  localSavedRecord: PlayerRecord | null;
  localRoomCode: string;
  localBadges?: UserBadgeRecord[];
  localLifetimeStats?: UserLifetimeStats;
  onSaveProfile: (updates: {
    displayName: string;
    institution: string;
    bio: string;
    defaultAvatarId: string;
  }) => Promise<boolean>;
  onDeleteHistoryEntry: (recordId: string) => Promise<void>;
  onOpenLogin: () => void;
  onNavigate: (screen: ScreenName) => void;
  onNotify: (msg: string) => void;
}

function formatHistoryDate(isoOrMs: string | number): string {
  if (!isoOrMs) return '-';
  try {
    return new Date(isoOrMs).toLocaleString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '-';
  }
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  authUser,
  avatarId,
  ownedRooms,
  questionPacks,
  quizHistory,
  localSavedRecord,
  localRoomCode,
  localBadges = [],
  localLifetimeStats,
  onSaveProfile,
  onDeleteHistoryEntry,
  onOpenLogin,
  onNavigate,
  onNotify,
}) => {
  const [displayName, setDisplayName] = useState(authUser?.displayName || '');
  const [institution, setInstitution] = useState(authUser?.institution || '');
  const [bio, setBio] = useState(authUser?.bio || '');
  const [selectedAvatar, setSelectedAvatar] = useState(
    authUser?.defaultAvatarId || avatarId
  );
  const [saving, setSaving] = useState(false);

  const [historyQuery, setHistoryQuery] = useState('');
  const [modeFilter, setModeFilter] = useState<'all' | GameplayMode>('all');
  const [detailEntry, setDetailEntry] = useState<UserQuizHistoryEntry | null>(null);
  const [pendingDeleteEntry, setPendingDeleteEntry] =
    useState<UserQuizHistoryEntry | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (authUser) {
      setDisplayName(authUser.displayName || '');
      setInstitution(authUser.institution || '');
      setBio(authUser.bio || '');
      setSelectedAvatar(authUser.defaultAvatarId || avatarId);
    }
  }, [authUser, avatarId]);

  const stats = useMemo(
    () => computeUserProfileStats(ownedRooms, questionPacks, quizHistory),
    [ownedRooms, questionPacks, quizHistory]
  );

  const filteredHistory = useMemo(
    () => filterUserQuizHistory(quizHistory, historyQuery, modeFilter),
    [quizHistory, historyQuery, modeFilter]
  );

  const handleSubmitProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = displayName.trim();
    if (!trimmedName) {
      onNotify('Nama tampilan wajib diisi.');
      return;
    }
    setSaving(true);
    const ok = await onSaveProfile({
      displayName: trimmedName.slice(0, 40),
      institution: institution.trim().slice(0, 80),
      bio: bio.trim().slice(0, 160),
      defaultAvatarId: selectedAvatar,
    });
    setSaving(false);
    if (ok) {
      onNotify('Profil akun berhasil diperbarui & disinkronkan!');
    } else {
      onNotify('Gagal menyimpan profil ke Cloud. Periksa koneksi Anda.');
    }
  };

  const activeBadges =
    authUser && !authUser.isAnonymous && authUser.badges
      ? authUser.badges
      : localBadges;
  const activeLifetimeStats: UserLifetimeStats =
    (authUser && !authUser.isAnonymous && authUser.lifetimeStats) ||
    localLifetimeStats || {
      totalRuns: 0,
      totalWins: 0,
      bossesDefeated: 0,
      survivalWins: 0,
      bestStreak: 0,
      totalDamageDealt: 0,
    };

  const badgesSection = (
    <div
      data-testid="profile-badges-gallery"
      className="bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-2xl p-5 sm:p-7 shadow-sm dark:shadow-xl space-y-5 transition-colors"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-[#253059] pb-4">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white inline-flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            <span>
              Lencana Prestasi Nusantara ({activeBadges.length}/
              {Object.keys(BADGE_CATALOG).length})
            </span>
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Kumpulkan pencapaian dari berbagai mode kuis, kombo Fever, Boss Raid, dan Survival.
          </p>
        </div>
      </div>

      {/* Statistik Karier */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <div className="bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-xl p-3">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Total Sesi
          </div>
          <div className="font-mono-num text-lg font-extrabold text-slate-900 dark:text-white mt-0.5">
            {activeLifetimeStats.totalRuns}
          </div>
        </div>
        <div className="bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-xl p-3">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Juara #1
          </div>
          <div className="font-mono-num text-lg font-extrabold text-amber-600 dark:text-amber-300 mt-0.5">
            {activeLifetimeStats.totalWins}
          </div>
        </div>
        <div className="bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-xl p-3">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Boss Raid Menang
          </div>
          <div className="font-mono-num text-lg font-extrabold text-rose-600 dark:text-rose-300 mt-0.5">
            {activeLifetimeStats.bossesDefeated}
          </div>
        </div>
        <div className="bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-xl p-3">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Lolos Survival
          </div>
          <div className="font-mono-num text-lg font-extrabold text-emerald-700 dark:text-emerald-300 mt-0.5">
            {activeLifetimeStats.survivalWins}
          </div>
        </div>
        <div className="bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-xl p-3">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Streak Terbaik
          </div>
          <div className="font-mono-num text-lg font-extrabold text-fuchsia-700 dark:text-fuchsia-300 mt-0.5">
            {activeLifetimeStats.bestStreak}x
          </div>
        </div>
        <div className="bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-xl p-3">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Damage Bos
          </div>
          <div className="font-mono-num text-lg font-extrabold text-sky-700 dark:text-sky-300 mt-0.5">
            {activeLifetimeStats.totalDamageDealt}
          </div>
        </div>
      </div>

      {/* 10 Badge Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {Object.values(BADGE_CATALOG).map((badge) => {
          const unlocked = activeBadges.find((b) => b.id === badge.id);
          const tierBorder = unlocked
            ? badge.tier === 'mythic'
              ? 'border-fuchsia-300 dark:border-fuchsia-400/70 bg-gradient-to-br from-fuchsia-50 to-white dark:from-fuchsia-500/15 dark:to-[#0E1430]'
              : badge.tier === 'gold'
                ? 'border-amber-300 dark:border-amber-400/70 bg-gradient-to-br from-amber-50 to-white dark:from-amber-500/15 dark:to-[#0E1430]'
                : badge.tier === 'silver'
                  ? 'border-sky-300 dark:border-sky-400/60 bg-gradient-to-br from-sky-50 to-white dark:from-sky-500/10 dark:to-[#0E1430]'
                  : 'border-emerald-300 dark:border-emerald-400/55 bg-gradient-to-br from-emerald-50 to-white dark:from-emerald-500/10 dark:to-[#0E1430]'
            : 'border-slate-200 dark:border-[#253059] bg-slate-50 dark:bg-[#0E1430]/70 opacity-75';

          return (
            <div
              key={badge.id}
              className={`rounded-xl border p-3.5 flex items-start gap-3 ${tierBorder}`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                  unlocked
                    ? 'bg-amber-100 dark:bg-amber-400/20 border-amber-300 dark:border-amber-400/60 text-amber-700 dark:text-amber-300'
                    : 'bg-white dark:bg-[#131A3A] border-slate-200 dark:border-[#253059] text-slate-400 dark:text-slate-500'
                }`}
              >
                <Award className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-slate-900 dark:text-white leading-tight">
                  {badge.name}
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-snug">
                  {badge.desc}
                </p>
                <div className="text-[10px] font-mono-num font-bold mt-1.5">
                  {unlocked ? (
                    <span className="text-emerald-700 dark:text-emerald-300">
                      Terbuka · {formatHistoryDate(unlocked.unlockedAt)}
                    </span>
                  ) : (
                    <span className="text-slate-500 dark:text-slate-400">
                      Syarat: {badge.criteriaLabel}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  if (!authUser || authUser.isAnonymous || !authUser.emailVerified) {
    const localStats = localSavedRecord
      ? computePlayerPerformanceStats(
          localSavedRecord.history,
          localSavedRecord.totalQuestions || localSavedRecord.history?.length || 1
        )
      : null;

    return (
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        aria-label="Profil Akun"
        data-testid="profile-guest-screen"
        className="space-y-6"
      >
        <div className="bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-2xl p-6 sm:p-8 shadow-sm dark:shadow-xl text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-400/15 border border-amber-200 dark:border-amber-400/35 text-amber-600 dark:text-amber-300 flex items-center justify-center mx-auto">
            <UserRound className="w-7 h-7" />
          </div>
          <div className="space-y-1.5 max-w-lg mx-auto">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
              Profil Akun &amp; Riwayat Pribadi
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Masuk dengan Gmail untuk menyimpan identitas profil, mengelola kelas
              buatanmu sendiri sebagai Admin, membangun Bank Soal Pribadi, dan
              mengarsipkan seluruh sertifikat kuis.
            </p>
          </div>
          <div className="pt-1 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              data-testid="profile-guest-login-btn"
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
        </div>

        {localSavedRecord && localStats && (
          <div className="bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm dark:shadow-none">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  Hasil Terakhir di Perangkat Ini
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  {localSavedRecord.name} ·{' '}
                  {localRoomCode ? `#${localRoomCode}` : 'UMUM'} ·{' '}
                  {localStats.accuracyPct}% Akurasi
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  playPopClickFx();
                  downloadResultCertificatePng({
                    playerName: localSavedRecord.name,
                    teamName: localSavedRecord.teamName,
                    avatarId: localSavedRecord.avatarId || avatarId,
                    rank: null,
                    totalParticipants: 0,
                    score: localSavedRecord.score,
                    correct: localSavedRecord.correct,
                    totalQuestions: localSavedRecord.totalQuestions,
                    accuracyPct: localStats.accuracyPct,
                    bestStreak: localStats.bestStreak,
                    avgTimeSec: localStats.avgTimeSec,
                    roomCode: localRoomCode,
                  });
                }}
                className="arcade-btn bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs px-4 py-2 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh Sertifikat PNG</span>
              </button>
            </div>
          </div>
        )}

        {badgesSection}
      </motion.section>
    );
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      aria-label="Profil Akun Gmail"
      data-testid="profile-authenticated-screen"
      className="space-y-6"
    >
      {/* Ringkasan Identitas & Statistik Akun */}
      <div className="bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-2xl p-5 sm:p-7 shadow-sm dark:shadow-xl space-y-6 transition-colors">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-[#253059] pb-5">
          <div className="flex items-center gap-4 min-w-0">
            <div className="relative shrink-0">
              {authUser.photoURL ? (
                <img
                  src={authUser.photoURL}
                  alt={authUser.displayName}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-amber-400/70"
                />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-amber-400 text-slate-950 font-extrabold text-2xl flex items-center justify-center">
                  {(authUser.displayName || 'G').charAt(0).toUpperCase()}
                </div>
              )}
              <div className="absolute -bottom-1.5 -right-1.5">
                <PlayerAvatarBadge avatarId={selectedAvatar} size="xs" />
              </div>
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                <span>
                  {authUser.isAdmin
                    ? 'Admin Utama & Penyelenggara'
                    : 'Admin Kelas Pribadi & Peserta'}
                </span>
                {authUser.institution && (
                  <>
                    <span className="text-slate-400 dark:text-slate-500">·</span>
                    <span className="text-sky-700 dark:text-sky-300 truncate max-w-[200px]">
                      {authUser.institution}
                    </span>
                  </>
                )}
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white truncate">
                {authUser.displayName}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {authUser.email}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                playPopClickFx();
                onNavigate('my_classes');
              }}
              className="arcade-btn bg-sky-600 hover:bg-sky-700 dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 font-extrabold text-xs px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <DoorOpen className="w-3.5 h-3.5" />
              <span>Kelola Kelas ({ownedRooms.length})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playPopClickFx();
                onNavigate('question_banks');
              }}
              className="arcade-btn bg-slate-100 hover:bg-slate-200 dark:bg-[#0E1430] dark:hover:bg-[#19234D] text-amber-700 dark:text-amber-300 border border-slate-200 dark:border-[#253059] font-bold text-xs px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Bank Soal ({questionPacks.length})</span>
            </button>
          </div>
        </div>

        {/* 4 Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-xl p-3.5">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Kelas Dibuat
            </div>
            <div className="font-mono-num text-xl sm:text-2xl font-extrabold text-sky-700 dark:text-sky-300 mt-1">
              {stats.totalRoomsCreated}
            </div>
          </div>
          <div className="bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-xl p-3.5">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Paket Soal
            </div>
            <div className="font-mono-num text-xl sm:text-2xl font-extrabold text-amber-600 dark:text-amber-300 mt-1">
              {stats.totalPacksCreated}
            </div>
          </div>
          <div className="bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-xl p-3.5">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Kuis Diikuti
            </div>
            <div className="font-mono-num text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
              {stats.totalQuizzesPlayed}
            </div>
          </div>
          <div className="bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-xl p-3.5">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Skor Terbaik · Akurasi
            </div>
            <div className="font-mono-num text-xl sm:text-2xl font-extrabold text-emerald-700 dark:text-emerald-300 mt-1">
              {stats.bestScore}
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 ml-1.5">
                ({stats.avgAccuracyPct}%)
              </span>
            </div>
          </div>
        </div>

        {/* Form Pengaturan Profil */}
        <form
          onSubmit={handleSubmitProfile}
          className="bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-2xl p-4 sm:p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>Edit Identitas &amp; Lencana Bawaan</span>
            </h2>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Otomatis dipakai pada Lobby &amp; Sertifikat PNG
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="profile-display-name"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Nama Tampilan (Wajib)
              </label>
              <input
                id="profile-display-name"
                type="text"
                maxLength={40}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Nama lengkap atau panggilan"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#131A3A] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>

            <div>
              <label
                htmlFor="profile-institution"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Sekolah / Instansi / Komunitas
              </label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="profile-institution"
                  type="text"
                  maxLength={80}
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  placeholder="Contoh: SMA Nusantara 1"
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-white dark:bg-[#131A3A] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="profile-bio"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Bio Singkat / Catatan
            </label>
            <input
              id="profile-bio"
              type="text"
              maxLength={160}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Contoh: Guru Informatika · Suka tantangan Berlayar Harta Karun"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#131A3A] border border-slate-300 dark:border-[#253059] text-slate-900 dark:text-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Lencana &amp; Warna Layar Bawaan
              </span>
              <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                {AVATAR_PRESETS.find((p) => p.id === selectedAvatar)?.label ||
                  AVATAR_PRESETS[0].label}
              </span>
            </div>
            <div className="grid grid-cols-6 gap-2">
              {AVATAR_PRESETS.map((preset) => {
                const active = selectedAvatar === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    aria-label={preset.label}
                    onClick={() => {
                      playPopClickFx();
                      setSelectedAvatar(preset.id);
                    }}
                    className={`rounded-xl py-2 px-1 flex flex-col items-center justify-center border cursor-pointer transition ${
                      active
                        ? `${preset.badgeBg} ${preset.badgeBorder} ring-2 ring-amber-400/70`
                        : 'bg-white dark:bg-[#131A3A] border-slate-200 dark:border-[#253059] hover:border-slate-400 dark:hover:border-slate-500'
                    }`}
                  >
                    <PlayerAvatarBadge avatarId={preset.id} size="sm" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={saving}
              data-testid="save-profile-btn"
              className="arcade-btn-amber bg-amber-400 hover:bg-amber-300 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-slate-950 font-extrabold text-xs sm:text-sm px-5 py-2.5 rounded-xl inline-flex items-center gap-2 cursor-pointer"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Simpan Profil</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {badgesSection}

      {/* Riwayat Kuis & Sertifikat Pribadi */}
      <div className="bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-2xl p-5 sm:p-7 shadow-sm dark:shadow-xl space-y-5 transition-colors">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-[#253059] pb-4">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white inline-flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              <span>Riwayat Kuis &amp; Sertifikat ({quizHistory.length})</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Setiap kuis yang kamu selesaikan saat masuk Gmail otomatis tersimpan di
              sini.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-52">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                aria-label="Cari riwayat kuis"
                value={historyQuery}
                onChange={(e) => setHistoryQuery(e.target.value)}
                placeholder="Cari kode kelas..."
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-white dark:bg-[#0E1430] border border-slate-300 dark:border-[#253059] text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>

            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-xl">
              {(['all', 'classic', 'voyage', 'survival', 'boss_raid'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    playPopClickFx();
                    setModeFilter(m);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                    modeFilter === m
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {m === 'all'
                    ? 'Semua'
                    : m === 'classic'
                      ? 'Klasik'
                      : m === 'voyage'
                        ? 'Berlayar'
                        : m === 'survival'
                          ? 'Survival'
                          : 'Boss Raid'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-2xl p-8 text-center space-y-2">
            <Trophy className="w-8 h-8 text-amber-500/70 dark:text-amber-400/70 mx-auto" />
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              {quizHistory.length === 0
                ? 'Belum Ada Riwayat Kuis Tersimpan'
                : 'Tidak Ada Riwayat yang Cocok'}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md mx-auto">
              {quizHistory.length === 0
                ? 'Selesaikan kuis di ruang mana pun untuk mencatat skor, statistik kecepatan, dan mengunduh sertifikat PNG kapan saja.'
                : 'Coba ubah filter atau kata kunci pencarian.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredHistory.map((entry) => (
              <article
                key={entry.id}
                className="bg-slate-50 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <PlayerAvatarBadge
                    avatarId={entry.avatarId || selectedAvatar}
                    gameplayMode={entry.gameplayMode}
                    size="md"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-mono-num font-extrabold text-sm text-sky-700 dark:text-sky-300">
                        {entry.displayRoom}
                      </span>
                      <span className="text-slate-400 dark:text-slate-600">·</span>
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 inline-flex items-center gap-1">
                        {entry.gameplayMode === 'voyage' ? (
                          <Ship className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-300" />
                        ) : (
                          <Compass className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-300" />
                        )}
                        {getGameplayModeLabel(entry.gameplayMode)}
                      </span>
                      {entry.rank && (
                        <>
                          <span className="text-slate-400 dark:text-slate-600">·</span>
                          <span className="font-mono-num text-xs font-bold text-amber-700 dark:text-amber-300">
                            Peringkat #{entry.rank}
                            {entry.totalParticipants
                              ? `/${entry.totalParticipants}`
                              : ''}
                          </span>
                        </>
                      )}
                    </div>

                    <div className="text-xs text-slate-600 dark:text-slate-400 mt-1 font-mono-num flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span>
                        Skor{' '}
                        <strong className="text-slate-900 dark:text-white">
                          {entry.score}
                        </strong>
                      </span>
                      <span>·</span>
                      <span>
                        Benar{' '}
                        <strong className="text-emerald-700 dark:text-emerald-300">
                          {entry.correct}/{entry.totalQuestions}
                        </strong>{' '}
                        ({entry.accuracyPct}%)
                      </span>
                      <span>·</span>
                      <span>Streak {entry.bestStreak}x</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {formatHistoryDate(entry.completedAt || entry.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      playPopClickFx();
                      setDetailEntry(entry);
                    }}
                    className="bg-white dark:bg-[#131A3A] hover:bg-slate-100 dark:hover:bg-[#19234D] border border-slate-200 dark:border-[#253059] text-slate-700 dark:text-slate-200 font-bold text-xs px-3 py-2 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                    <span>Detail</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playPopClickFx();
                      downloadResultCertificatePng({
                        playerName: entry.playerName || authUser.displayName,
                        teamName: entry.teamName,
                        avatarId: entry.avatarId || selectedAvatar,
                        rank: entry.rank ?? null,
                        totalParticipants: entry.totalParticipants || 0,
                        score: entry.score,
                        correct: entry.correct,
                        totalQuestions: entry.totalQuestions,
                        accuracyPct: entry.accuracyPct,
                        bestStreak: entry.bestStreak,
                        avgTimeSec: entry.avgTimeSec,
                        roomCode: entry.roomCode,
                        gameplayMode: entry.gameplayMode,
                      });
                    }}
                    className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs px-3 py-2 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Sertifikat PNG</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playPopClickFx();
                      setPendingDeleteEntry(entry);
                    }}
                    aria-label={`Hapus riwayat ${entry.displayRoom}`}
                    className="bg-white dark:bg-[#131A3A] hover:bg-rose-50 dark:hover:bg-rose-500/20 border border-slate-200 dark:border-[#253059] text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-300 p-2 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Modal Detail Jawaban Kuis */}
      {detailEntry && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="history-detail-title"
          className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-2xl p-5 sm:p-6 max-w-2xl w-full max-h-[88vh] flex flex-col shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-[#253059] pb-4 mb-4">
              <div>
                <h3
                  id="history-detail-title"
                  className="text-lg font-extrabold text-slate-900 dark:text-white font-mono-num"
                >
                  Ulasan Jawaban · {detailEntry.displayRoom}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Skor {detailEntry.score} · {detailEntry.correct}/
                  {detailEntry.totalQuestions} benar ({detailEntry.accuracyPct}%) ·
                  Rata-rata {detailEntry.avgTimeSec} dtk/soal
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup ulasan jawaban"
                onClick={() => setDetailEntry(null)}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-[#0E1430] border border-slate-200 dark:border-[#253059] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              {detailEntry.history.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  Tidak ada rincian soal tersimpan pada sesi ini.
                </div>
              ) : (
                detailEntry.history.map((item, idx) => (
                  <div
                    key={`${detailEntry.id}-q-${idx}`}
                    className={`rounded-xl p-3.5 border ${
                      item.isCorrect
                        ? 'bg-emerald-50/70 dark:bg-emerald-500/5 border-emerald-200 dark:border-emerald-500/25'
                        : 'bg-rose-50/70 dark:bg-rose-500/5 border-rose-200 dark:border-rose-500/25'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 text-xs font-bold">
                      <span className="text-slate-900 dark:text-slate-200">
                        #{idx + 1}. {item.question}
                      </span>
                      {item.isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                      )}
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-1.5 space-y-0.5">
                      <div>
                        Jawabanmu:{' '}
                        <strong
                          className={
                            item.isCorrect
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : 'text-rose-700 dark:text-rose-300'
                          }
                        >
                          {item.userAnswer || '-'}
                        </strong>
                      </div>
                      {!item.isCorrect && (
                        <div>
                          Kunci:{' '}
                          <strong className="text-emerald-700 dark:text-emerald-300">
                            {item.correctAnswer}
                          </strong>
                        </div>
                      )}
                      {item.explanation && (
                        <div className="text-slate-600 dark:text-slate-400 pt-0.5">
                          {item.explanation}
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Riwayat */}
      {pendingDeleteEntry && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-del-history-title"
          className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-2xl p-6 max-w-sm w-full shadow-2xl space-y-4 text-center">
            <h3
              id="confirm-del-history-title"
              className="text-base font-extrabold text-slate-900 dark:text-white"
            >
              Hapus Riwayat Kuis?
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Riwayat skor di{' '}
              <strong className="text-slate-900 dark:text-white font-mono-num">
                {pendingDeleteEntry.displayRoom}
              </strong>{' '}
              ({pendingDeleteEntry.score} poin) akan dihapus permanen dari akun Anda.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPendingDeleteEntry(null)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 dark:bg-[#0E1430] dark:hover:bg-[#19234D] text-slate-800 dark:text-white font-semibold text-xs py-2.5 rounded-xl border border-slate-200 dark:border-[#253059] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deletingId === pendingDeleteEntry.id}
                onClick={async () => {
                  const id = pendingDeleteEntry.id;
                  setDeletingId(id);
                  await onDeleteHistoryEntry(id);
                  setDeletingId(null);
                  setPendingDeleteEntry(null);
                }}
                className="flex-1 bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs py-2.5 rounded-xl cursor-pointer"
              >
                {deletingId === pendingDeleteEntry.id ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.section>
  );
};
