import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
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
  newlyUnlockedBadgeIds?: string[];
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

const SMOOTH_EASE = [0.16, 1, 0.3, 1] as const;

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
  newlyUnlockedBadgeIds = [],
  onSaveProfile,
  onDeleteHistoryEntry,
  onOpenLogin,
  onNavigate,
  onNotify,
}) => {
  const shouldReduceMotion = useReducedMotion();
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
  const [profileRightTab, setProfileRightTab] = useState<'badges' | 'history'>('badges');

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

  const recentUnlockCutoff = Date.now() - 15 * 60 * 1000;
  const careerStatTiles = [
    {
      label: 'Total Sesi',
      value: activeLifetimeStats.totalRuns,
      tone: 'text-slate-900 dark:text-white',
    },
    {
      label: 'Juara #1',
      value: activeLifetimeStats.totalWins,
      tone: 'text-amber-600 dark:text-amber-300',
    },
    {
      label: 'Boss Raid Menang',
      value: activeLifetimeStats.bossesDefeated,
      tone: 'text-rose-600 dark:text-rose-300',
    },
    {
      label: 'Lolos Survival',
      value: activeLifetimeStats.survivalWins,
      tone: 'text-emerald-700 dark:text-emerald-300',
    },
    {
      label: 'Streak Terbaik',
      value: `${activeLifetimeStats.bestStreak}x`,
      tone: 'text-fuchsia-700 dark:text-fuchsia-300',
    },
    {
      label: 'Damage Bos',
      value: activeLifetimeStats.totalDamageDealt,
      tone: 'text-sky-700 dark:text-sky-300',
    },
  ];

  const badgesSection = (
    <div
      data-testid="profile-badges-gallery"
      className={
        authUser && !authUser.isAnonymous && authUser.emailVerified
          ? 'space-y-3 transition-colors'
          : 'pt-3.5 border-t border-slate-200/70 dark:border-white/[0.08] space-y-3 transition-colors'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white font-display inline-flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-600 dark:text-amber-300 shrink-0" />
            <span>
              Lencana Prestasi Nusantara ({activeBadges.length}/
              {Object.keys(BADGE_CATALOG).length})
            </span>
          </h2>
          {(!authUser || authUser.isAnonymous || !authUser.emailVerified) && (
            <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Kumpulkan pencapaian dari berbagai mode kuis, kombo Fever, Boss Raid, dan Survival.
            </p>
          )}
        </div>
        {authUser && !authUser.isAnonymous && authUser.emailVerified && (
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono-num font-bold text-slate-600 dark:text-slate-300">
            <span>Juara #1: <strong className="text-amber-600 dark:text-amber-300">{activeLifetimeStats.totalWins}</strong></span>
            <span>·</span>
            <span>Streak: <strong className="text-fuchsia-700 dark:text-fuchsia-300">{activeLifetimeStats.bestStreak}x</strong></span>
            <span>·</span>
            <span>Bos: <strong className="text-rose-600 dark:text-rose-300">{activeLifetimeStats.bossesDefeated}</strong></span>
          </div>
        )}
      </div>

      {/* Statistik Karier penuh hanya di Guest View (Authenticated sudah punya KPI Strip di atas) */}
      {(!authUser || authUser.isAnonymous || !authUser.emailVerified) && (
        <div className="grid grid-cols-3 sm:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/70 dark:divide-white/[0.08] border-y border-slate-200/70 dark:border-white/[0.08] py-1.5">
          {careerStatTiles.map((tile, idx) => (
            <motion.div
              key={tile.label}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={
                shouldReduceMotion
                  ? { duration: 0.01 }
                  : { duration: 0.36, delay: idx * 0.045, ease: SMOOTH_EASE }
              }
              whileHover={shouldReduceMotion ? undefined : { y: -2 }}
              className="px-2.5 py-1"
            >
              <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                {tile.label}
              </div>
              <div className={`font-mono-num text-base sm:text-lg font-extrabold mt-0.5 ${tile.tone}`}>
                {tile.value}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* 10 Badge Cards (Quiet Tier 2/3 Grid) */}
      <div
        className={`grid gap-2.5 lg:overflow-y-auto pr-1 ${
          authUser && !authUser.isAnonymous && authUser.emailVerified
            ? 'grid-cols-1 sm:grid-cols-2 lg:max-h-[24rem]'
            : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 lg:max-h-[19rem]'
        }`}
      >
        {Object.values(BADGE_CATALOG).map((badge, idx) => {
          const unlocked = activeBadges.find((b) => b.id === badge.id);
          const isNewlyUnlocked = Boolean(
            unlocked &&
              (newlyUnlockedBadgeIds.includes(badge.id) ||
                unlocked.unlockedAt >= recentUnlockCutoff)
          );
          const tierBorder = unlocked
            ? badge.tier === 'mythic'
              ? '!border-fuchsia-400/60 !bg-fuchsia-500/[0.08]'
              : badge.tier === 'gold'
                ? '!border-amber-400/60 !bg-amber-500/[0.08]'
                : badge.tier === 'silver'
                  ? '!border-sky-400/55 !bg-sky-500/[0.08]'
                  : '!border-emerald-400/55 !bg-emerald-500/[0.08]'
            : '';

          return (
            <motion.div
              key={badge.id}
              data-testid={`profile-badge-${badge.id}`}
              data-new-badge={isNewlyUnlocked ? 'true' : 'false'}
              initial={
                shouldReduceMotion
                  ? false
                  : isNewlyUnlocked
                    ? { opacity: 0, y: 16, scale: 0.92 }
                    : { opacity: 0, y: 12, scale: 0.97 }
              }
              animate={{ opacity: unlocked ? 1 : 0.72, y: 0, scale: 1 }}
              transition={
                shouldReduceMotion
                  ? { duration: 0.01 }
                  : isNewlyUnlocked
                    ? {
                        type: 'spring',
                        stiffness: 290,
                        damping: 20,
                        delay: 0.08 + idx * 0.035,
                      }
                    : {
                        duration: 0.36,
                        delay: 0.04 + idx * 0.03,
                        ease: SMOOTH_EASE,
                      }
              }
              whileHover={shouldReduceMotion ? undefined : { y: -2, scale: 1.015 }}
              className={`rounded-2xl border border-slate-200/80 dark:border-white/[0.09] bg-slate-900/[0.02] dark:bg-white/[0.025] p-3 flex items-start gap-2.5 transition-shadow ${tierBorder} ${
                isNewlyUnlocked
                  ? 'ring-2 ring-amber-400/75 dark:ring-amber-300/70 shadow-lg shadow-amber-500/10'
                  : ''
              }`}
            >
              <motion.div
                initial={
                  shouldReduceMotion || !isNewlyUnlocked
                    ? false
                    : { scale: 0.65, rotate: -14 }
                }
                animate={{ scale: 1, rotate: 0 }}
                transition={
                  shouldReduceMotion
                    ? { duration: 0.01 }
                    : {
                        type: 'spring',
                        stiffness: 320,
                        damping: 18,
                        delay: 0.14 + idx * 0.035,
                      }
                }
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  unlocked
                    ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                    : 'bg-slate-200/60 dark:bg-white/[0.06] text-slate-400 dark:text-slate-500'
                }`}
              >
                <Award className="w-4 h-4" />
              </motion.div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <div className="text-xs font-extrabold text-slate-900 dark:text-white leading-tight truncate">
                    {badge.name}
                  </div>
                  {isNewlyUnlocked && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-amber-700 dark:text-amber-300 shrink-0">
                      <Sparkles className="w-3 h-3" />
                      Baru!
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 leading-snug line-clamp-2">
                  {badge.desc}
                </p>
                <div className="text-[10px] font-mono-num font-bold mt-1 truncate">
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
            </motion.div>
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
        className="py-1 space-y-5"
      >
        {/* SPOTLIGHT #1: Guest Login Hero Card */}
        <div className="glass-tile rounded-3xl p-5 sm:p-7 border border-emerald-400/25 dark:border-emerald-400/20 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-lime-400/25 via-emerald-400/25 to-teal-500/25 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <UserRound className="w-7 h-7" />
            </div>
            <div className="space-y-1 min-w-0">
              <div className="text-[11px] uppercase tracking-wider font-extrabold text-emerald-700 dark:text-emerald-300">
                Akun &amp; Sinkronisasi Cloud
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight font-display">
                Profil Akun &amp; Pencapaian
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-snug max-w-2xl">
                Masuk dengan Gmail untuk sinkronisasi profil, mengelola kelas pribadi, dan mengarsipkan seluruh sertifikat kuis.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              data-testid="profile-guest-login-btn"
              onClick={() => {
                playPopClickFx();
                onOpenLogin();
              }}
              className="arcade-btn bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold text-sm px-6 min-h-[48px] rounded-full inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shadow-lg shadow-emerald-500/20"
            >
              <LogIn className="w-4 h-4" />
              <span>Masuk dengan Gmail</span>
            </button>
          </div>
        </div>

        {/* SPOTLIGHT #2: Skor Lokal Terakhir */}
        {localSavedRecord && localStats && (
          <motion.div
            data-testid="profile-local-score-card"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={
              shouldReduceMotion
                ? { duration: 0.01 }
                : { duration: 0.4, ease: SMOOTH_EASE }
            }
            whileHover={shouldReduceMotion ? undefined : { y: -2 }}
            className="rounded-2xl bg-slate-900/[0.03] dark:bg-white/[0.035] border border-slate-200/75 dark:border-white/[0.08] p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Hasil Terakhir di Perangkat Ini
                </h2>
                <span className="font-mono-num text-xl sm:text-2xl font-extrabold text-emerald-700 dark:text-emerald-300">
                  {localSavedRecord.score} Poin
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 font-mono-num">
                {localSavedRecord.name} ·{' '}
                {localRoomCode ? `#${localRoomCode}` : 'UMUM'} ·{' '}
                {localSavedRecord.correct}/{localSavedRecord.totalQuestions} Benar ·{' '}
                {localStats.accuracyPct}% Akurasi
                {localSavedRecord.badgesUnlocked?.length
                  ? ` · ${localSavedRecord.badgesUnlocked.length} Lencana Baru`
                  : ''}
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
              className="arcade-btn bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs px-4 py-2.5 rounded-full inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh Sertifikat PNG</span>
            </button>
          </motion.div>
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
      className="py-1 space-y-5"
    >
      {/* SPOTLIGHT #1: Identity Hero Card + 4-Metric KPI Strip */}
      <div className="glass-tile rounded-3xl p-5 sm:p-6 border border-emerald-400/25 dark:border-emerald-400/20 shadow-xl space-y-4 transition-colors">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="relative shrink-0">
              {authUser.photoURL ? (
                <img
                  src={authUser.photoURL}
                  alt={authUser.displayName}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover ring-2 ring-emerald-400/70"
                />
              ) : (
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 text-slate-950 font-extrabold text-2xl sm:text-3xl flex items-center justify-center">
                  {(authUser.displayName || 'G').charAt(0).toUpperCase()}
                </div>
              )}
              <div className="absolute -bottom-1 -right-1">
                <PlayerAvatarBadge avatarId={selectedAvatar} size="xs" />
              </div>
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                <span>
                  {authUser.isAdmin
                    ? 'Admin Utama & Penyelenggara'
                    : 'Admin Kelas Pribadi & Peserta'}
                </span>
                {authUser.institution && (
                  <>
                    <span className="text-slate-400 dark:text-slate-500">·</span>
                    <span className="text-sky-700 dark:text-sky-300 truncate max-w-[220px]">
                      {authUser.institution}
                    </span>
                  </>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white truncate font-display">
                {authUser.displayName}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 truncate">
                {authUser.email}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                playPopClickFx();
                onNavigate('my_classes');
              }}
              className="arcade-btn bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold text-xs sm:text-sm px-5 min-h-[46px] rounded-full inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shadow-md shadow-emerald-500/20"
            >
              <DoorOpen className="w-4 h-4" />
              <span>Kelola Kelas ({ownedRooms.length})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playPopClickFx();
                onNavigate('question_banks');
              }}
              className="text-slate-700 dark:text-slate-200 border border-slate-200/90 dark:border-white/[0.12] hover:border-emerald-400/60 font-bold text-xs px-4 py-2.5 rounded-full inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300" />
              <span>Bank Soal ({questionPacks.length})</span>
            </button>
          </div>
        </div>

        {/* 4 Metric Open Strip (Spotlight Sub-Band) */}
        <div
          data-testid="profile-kpi-strip"
          className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/70 dark:divide-white/[0.08] rounded-2xl bg-slate-900/[0.03] dark:bg-white/[0.035] border border-slate-200/70 dark:border-white/[0.07] px-3 py-2.5"
        >
          {[
            {
              label: 'Kelas Dibuat',
              value: stats.totalRoomsCreated,
              sub: null as string | null,
              tone: 'text-sky-700 dark:text-sky-300',
            },
            {
              label: 'Paket Soal',
              value: stats.totalPacksCreated,
              sub: null as string | null,
              tone: 'text-amber-600 dark:text-amber-300',
            },
            {
              label: 'Kuis Diikuti',
              value: stats.totalQuizzesPlayed,
              sub: null as string | null,
              tone: 'text-slate-900 dark:text-white',
            },
            {
              label: 'Skor Terbaik · Akurasi',
              value: stats.bestScore,
              sub: `(${stats.avgAccuracyPct}%)`,
              tone: 'text-emerald-700 dark:text-emerald-300',
            },
          ].map((kpi, idx) => (
            <motion.div
              key={kpi.label}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={
                shouldReduceMotion
                  ? { duration: 0.01 }
                  : { duration: 0.38, delay: 0.05 + idx * 0.05, ease: SMOOTH_EASE }
              }
              whileHover={shouldReduceMotion ? undefined : { y: -2 }}
              className="px-3 py-1"
            >
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {kpi.label}
              </div>
              <div className={`font-mono-num text-2xl sm:text-3xl font-extrabold mt-0.5 ${kpi.tone}`}>
                {kpi.value}
                {kpi.sub && (
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 ml-1.5">
                    {kpi.sub}
                  </span>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* 2-Column Desktop Split: Tier 3 Edit Identitas (Left, subdued) & Spotlight #2 Lencana/Riwayat (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <form
          onSubmit={handleSubmitProfile}
          className="lg:col-span-5 rounded-2xl bg-slate-900/[0.025] dark:bg-white/[0.025] border border-slate-200/70 dark:border-white/[0.07] p-4 sm:p-5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Edit Identitas &amp; Lencana Bawaan</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="profile-display-name"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-0.5"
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
                className="w-full px-1 py-1.5 bg-transparent border-b-2 border-slate-200 dark:border-white/[0.12] text-slate-900 dark:text-white text-sm font-semibold focus:outline-none focus:border-emerald-500 dark:focus:border-emerald-400 transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="profile-institution"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-0.5"
              >
                Sekolah / Instansi
              </label>
              <div className="relative">
                <Building2 className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-1 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="profile-institution"
                  type="text"
                  maxLength={80}
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  placeholder="Contoh: SMA Nusantara 1"
                  className="w-full pl-6 pr-1 py-1.5 bg-transparent border-b-2 border-slate-200 dark:border-white/[0.12] text-slate-900 dark:text-white text-sm font-medium focus:outline-none focus:border-emerald-500 dark:focus:border-emerald-400 transition-colors"
                />
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="profile-bio"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-0.5"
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
              className="w-full px-1 py-1.5 bg-transparent border-b-2 border-slate-200 dark:border-white/[0.12] text-slate-900 dark:text-white text-sm font-medium focus:outline-none focus:border-emerald-500 dark:focus:border-emerald-400 transition-colors"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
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
                    className={`rounded-2xl py-2 px-1 flex flex-col items-center justify-center cursor-pointer transition ${
                      active
                        ? `${preset.badgeBg} ring-2 ring-emerald-400/80`
                        : 'border border-slate-200/70 dark:border-white/[0.08] opacity-85 hover:opacity-100'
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
              className="border border-amber-400/70 bg-amber-400/90 hover:bg-amber-300 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-slate-950 font-extrabold text-xs px-4 py-2 rounded-full inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              {saving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Simpan Profil</span>
                </>
              )}
            </button>
          </div>
        </form>

        <div className="lg:col-span-7 space-y-3">
          <div
            role="tablist"
            aria-label="Lencana dan Riwayat Kuis"
            className="flex items-center gap-6 border-b border-slate-200/70 dark:border-white/[0.08]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={profileRightTab === 'badges'}
              onClick={() => {
                playPopClickFx();
                setProfileRightTab('badges');
              }}
              className={`relative pb-2 text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap transition-colors ${
                profileRightTab === 'badges'
                  ? 'text-slate-950 dark:text-white'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Lencana Prestasi ({activeBadges.length}/{Object.keys(BADGE_CATALOG).length})
              {profileRightTab === 'badges' && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-0 right-0 h-[2.5px] rounded-full bg-gradient-to-r from-lime-400 via-emerald-400 to-teal-400"
                />
              )}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={profileRightTab === 'history'}
              onClick={() => {
                playPopClickFx();
                setProfileRightTab('history');
              }}
              className={`relative pb-2 text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap transition-colors ${
                profileRightTab === 'history'
                  ? 'text-slate-950 dark:text-white'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Riwayat Kuis ({quizHistory.length})
              {profileRightTab === 'history' && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-0 right-0 h-[2.5px] rounded-full bg-gradient-to-r from-lime-400 via-emerald-400 to-teal-400"
                />
              )}
            </button>
          </div>

          {profileRightTab === 'badges' ? (
            badgesSection
          ) : (
            <div className="space-y-3 transition-colors">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white font-display">
                  Riwayat Kuis &amp; Sertifikat ({quizHistory.length})
                </h2>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative flex-1 sm:w-44">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-1 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      aria-label="Cari riwayat kuis"
                      value={historyQuery}
                      onChange={(e) => setHistoryQuery(e.target.value)}
                      placeholder="Cari kode kelas..."
                      className="w-full pl-6 pr-2 py-1.5 bg-transparent border-b-2 border-slate-200 dark:border-white/[0.12] text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-emerald-500 dark:focus:border-emerald-400"
                    />
                  </div>

                  <div className="inline-flex flex-wrap items-center gap-3 border-b border-slate-200/70 dark:border-white/[0.08]">
                    {(['all', 'classic', 'voyage', 'survival', 'boss_raid'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          playPopClickFx();
                          setModeFilter(m);
                        }}
                        className={`pb-1.5 text-[11px] font-bold cursor-pointer border-b-2 transition-colors ${
                          modeFilter === m
                            ? 'border-emerald-500 dark:border-emerald-400 text-slate-900 dark:text-white'
                            : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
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
                <div className="py-8 text-center space-y-2">
                  <Trophy className="w-7 h-7 text-amber-500/70 dark:text-amber-400/70 mx-auto" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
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
                <div className="divide-y divide-slate-200/70 dark:divide-white/[0.08] border-y border-slate-200/70 dark:border-white/[0.08] max-h-[22rem] overflow-y-auto pr-1">
            <AnimatePresence mode="popLayout" initial={false}>
              {filteredHistory.map((entry, idx) => (
                <motion.article
                  key={entry.id}
                  layout={!shouldReduceMotion}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                  transition={
                    shouldReduceMotion
                      ? { duration: 0.01 }
                      : {
                          duration: 0.32,
                          delay: Math.min(idx * 0.035, 0.24),
                          ease: SMOOTH_EASE,
                        }
                  }
                  className="py-4 px-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors"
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
                      className="border border-slate-200/80 dark:border-white/[0.12] hover:border-emerald-400/60 text-slate-700 dark:text-slate-200 font-bold text-xs px-3.5 py-2 rounded-full inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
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
                      className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs px-3.5 py-2 rounded-full inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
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
                      className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </motion.article>
              ))}
            </AnimatePresence>
          </div>
        )}
            </div>
          )}
        </div>
      </div>

      {/* Modal Detail Jawaban Kuis */}
      <AnimatePresence>
        {detailEntry && (
          <motion.div
            key="history-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="history-detail-title"
            initial={shouldReduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.97 }}
              transition={
                shouldReduceMotion
                  ? { duration: 0.01 }
                  : { duration: 0.28, ease: SMOOTH_EASE }
              }
              className="bg-white/95 dark:bg-[#0c1229]/95 backdrop-blur-2xl border border-slate-200/80 dark:border-white/[0.12] rounded-3xl p-6 sm:p-7 max-w-2xl w-full max-h-[88vh] flex flex-col shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-200/70 dark:border-white/[0.08] pb-4 mb-4">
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
                  className="w-9 h-9 rounded-full flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-slate-200/70 dark:divide-white/[0.08] pr-1">
                {detailEntry.history.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    Tidak ada rincian soal tersimpan pada sesi ini.
                  </div>
                ) : (
                  detailEntry.history.map((item, idx) => (
                    <div
                      key={`${detailEntry.id}-q-${idx}`}
                      className="py-3.5 px-1"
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
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal Konfirmasi Hapus Riwayat */}
      <AnimatePresence>
        {pendingDeleteEntry && (
          <motion.div
            key="history-delete-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-del-history-title"
            initial={shouldReduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.97 }}
              transition={
                shouldReduceMotion
                  ? { duration: 0.01 }
                  : { duration: 0.24, ease: SMOOTH_EASE }
              }
              className="bg-white/95 dark:bg-[#0c1229]/95 backdrop-blur-2xl border border-slate-200/80 dark:border-white/[0.12] rounded-3xl p-6 max-w-sm w-full shadow-2xl space-y-4 text-center"
            >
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
                  className="flex-1 text-slate-800 dark:text-white font-semibold text-xs py-2.5 rounded-full border border-slate-200/80 dark:border-white/[0.12] hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer"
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
                  className="flex-1 bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs py-2.5 rounded-full cursor-pointer"
                >
                  {deletingId === pendingDeleteEntry.id ? 'Menghapus...' : 'Ya, Hapus'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
};
