import React from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  DoorOpen,
  Home,
  LayoutGrid,
  LogIn,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
  UserRound,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { isVerifiedAccountUser } from '../quiz/engine';
import { playPopClickFx } from '../quiz/soundFx';
import type { ThemeMode } from '../quiz/theme';
import type { AuthUserProfile, ScreenName } from '../quiz/types';

interface TopNavBarProps {
  activeScreen: ScreenName;
  authUser: AuthUserProfile | null;
  ownedRoomsCount: number;
  questionPacksCount: number;
  galleryCount: number;
  isMuted: boolean;
  onToggleMute: () => void;
  themeMode: ThemeMode;
  onToggleTheme: () => void;
  onNavigate: (screen: ScreenName) => void;
  onOpenLogin: () => void;
  onLogout: () => void;
}

export interface ContextualRoomBarProps {
  activeRoomCode: string;
  roomTitle?: string;
  hasCustomTheme?: boolean;
  canDirectAdmin: boolean;
  onOpenRoomModal: () => void;
  onOpenAdmin: () => void;
}

export const ContextualRoomBar: React.FC<ContextualRoomBarProps> = ({
  activeRoomCode,
  roomTitle,
  hasCustomTheme = false,
  canDirectAdmin,
  onOpenRoomModal,
  onOpenAdmin,
}) => {
  const roomDisplay = activeRoomCode ? `#${activeRoomCode}` : '#UMUM';
  return (
    <motion.div
      key="contextual-room-bar"
      data-testid="contextual-room-bar"
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="w-full flex items-center justify-between sm:justify-end gap-3 mb-4 sm:mb-2"
    >
      <div
        className={`glass-tile ${
          hasCustomTheme ? 'room-themed-tile' : ''
        } w-full sm:w-auto rounded-full px-2 py-1.5 flex items-center justify-between sm:justify-end gap-2`}
      >
        <button
          type="button"
          data-testid="nav-room-pill"
          onClick={() => {
            playPopClickFx();
            onOpenRoomModal();
          }}
          aria-label={`Ruang kelas aktif ${roomDisplay}, klik untuk ganti ruang`}
          title={roomTitle ? `${roomDisplay} · ${roomTitle}` : 'Ganti Ruang / Kode Kelas'}
          style={
            hasCustomTheme
              ? { borderColor: 'var(--room-tile-border)' }
              : undefined
          }
          className="inline-flex items-center gap-1.5 py-1 px-2.5 rounded-full hover:bg-emerald-50/80 dark:hover:bg-white/[0.08] text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer whitespace-nowrap transition-colors min-w-0"
        >
          <DoorOpen
            className={`w-3.5 h-3.5 shrink-0 ${
              hasCustomTheme ? '' : 'text-emerald-600 dark:text-emerald-400'
            }`}
            style={hasCustomTheme ? { color: 'var(--room-accent)' } : undefined}
          />
          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
            Ruang
          </span>
          <span
            className={`font-mono-num ${
              hasCustomTheme ? '' : 'text-emerald-700 dark:text-emerald-300'
            }`}
            style={hasCustomTheme ? { color: 'var(--room-accent)' } : undefined}
          >
            {roomDisplay}
          </span>
          {roomTitle && (
            <span className="hidden md:inline text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate max-w-[160px]">
              · {roomTitle}
            </span>
          )}
        </button>

        <button
          type="button"
          data-testid="nav-manage-class-btn"
          onClick={() => {
            playPopClickFx();
            onOpenAdmin();
          }}
          aria-label={
            canDirectAdmin
              ? `Kelola Kelas ${roomDisplay} (Akses Langsung)`
              : `Kelola Kelas ${roomDisplay}`
          }
          className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-all shrink-0 ${
            hasCustomTheme
              ? 'room-accent-btn'
              : 'arcade-btn-amber bg-amber-400 hover:bg-amber-300 text-slate-950'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span>Kelola Kelas</span>
        </button>
      </div>
    </motion.div>
  );
};

export const TopNavBar: React.FC<TopNavBarProps> = ({
  activeScreen,
  authUser,
  ownedRoomsCount,
  questionPacksCount,
  galleryCount,
  isMuted,
  onToggleMute,
  themeMode,
  onToggleTheme,
  onNavigate,
  onOpenLogin,
  onLogout,
}) => {
  const isVerifiedAccount = isVerifiedAccountUser(authUser);
  const isAnonymousGuest = Boolean(authUser?.isAnonymous);
  const isDark = themeMode === 'dark';

  const navItems: Array<{
    id: ScreenName;
    label: string;
    mobilePrefixHide?: string;
    mobileSuffixHide?: string;
    shortCore: string;
    count?: number;
    icon: React.ReactNode;
  }> = [
    {
      id: 'lobby',
      label: 'Beranda',
      shortCore: 'Beranda',
      icon: <Home className="w-3.5 h-3.5 shrink-0" />,
    },
    {
      id: 'my_classes',
      label: 'Kelas Saya',
      shortCore: 'Kelas',
      mobileSuffixHide: ' Saya',
      count: isVerifiedAccount ? ownedRoomsCount : undefined,
      icon: <DoorOpen className="w-3.5 h-3.5 shrink-0" />,
    },
    {
      id: 'question_banks',
      label: 'Bank Soal',
      mobilePrefixHide: 'Bank ',
      shortCore: 'Soal',
      count: isVerifiedAccount ? questionPacksCount : undefined,
      icon: <BookOpen className="w-3.5 h-3.5 shrink-0" />,
    },
    {
      id: 'gallery',
      label: 'Galeri',
      shortCore: 'Galeri',
      count: galleryCount > 0 ? galleryCount : undefined,
      icon: <LayoutGrid className="w-3.5 h-3.5 shrink-0" />,
    },
    {
      id: 'profile',
      label: 'Profil',
      shortCore: 'Profil',
      icon: <UserRound className="w-3.5 h-3.5 shrink-0" />,
    },
  ];

  return (
    <header
      data-testid="top-nav-bar"
      className="w-full bg-white/80 dark:bg-[#060919]/80 border-b border-slate-200/60 dark:border-white/[0.07] sticky top-0 z-30 backdrop-blur-xl transition-colors duration-200"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-8 flex flex-wrap items-center justify-between lg:grid lg:grid-cols-[1fr_auto_1fr] lg:items-center lg:gap-x-6">
        {/* Zone 1: Brand Wordmark (Fixed Left) */}
        <button
          type="button"
          data-testid="nav-brand-btn"
          onClick={() => {
            playPopClickFx();
            onNavigate('lobby');
          }}
          className="order-1 lg:justify-self-start h-12 lg:h-16 inline-flex items-center gap-2.5 text-left shrink-0 cursor-pointer group"
        >
          <span className="w-7 h-7 rounded-full bg-gradient-to-br from-lime-400 via-emerald-500 to-teal-500 text-slate-950 flex items-center justify-center shrink-0 shadow-sm">
            <Zap className="w-3.5 h-3.5 stroke-[2.5]" />
          </span>
          <span className="font-display font-extrabold text-sm sm:text-base text-slate-900 dark:text-white tracking-tight whitespace-nowrap">
            Kuis Nusantara
          </span>
        </button>

        {/* Zone 2: Editorial Navigation (Mathematically Centered & Stationary on All Screens) */}
        <nav
          aria-label="Navigasi Utama"
          className="order-3 lg:order-2 w-full lg:w-auto lg:justify-self-center border-t border-slate-200/50 dark:border-white/[0.06] lg:border-t-0 grid grid-cols-5 lg:flex lg:items-center lg:justify-center lg:gap-5 xl:gap-7 h-10 lg:h-16"
        >
          {navItems.map((item) => {
            const isActive = activeScreen === item.id;
            const ariaText =
              typeof item.count === 'number' && item.count > 0
                ? `${item.label} (${item.count})`
                : item.label;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`nav-link-${item.id}`}
                aria-label={ariaText}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  playPopClickFx();
                  onNavigate(item.id);
                }}
                className={`relative h-full py-1.5 px-1 text-[11px] sm:text-xs xl:text-sm font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors shrink-0 ${
                  isActive
                    ? 'text-slate-950 dark:text-white font-bold'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="hidden lg:block absolute top-2.5 left-1 w-6 h-[2.5px] rounded-full bg-gradient-to-r from-emerald-400 to-teal-400"
                  />
                )}
                {item.icon}
                <span>
                  {item.mobilePrefixHide && (
                    <span className="hidden xl:inline">
                      {item.mobilePrefixHide}
                    </span>
                  )}
                  {item.shortCore}
                  {item.mobileSuffixHide && (
                    <span className="hidden xl:inline">
                      {item.mobileSuffixHide}
                    </span>
                  )}
                </span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span className="font-mono-num text-[10px] sm:text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                    {item.count}
                  </span>
                )}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="lg:hidden absolute bottom-0 left-2 right-2 h-[2px] rounded-full bg-gradient-to-r from-emerald-400 to-teal-400"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Theme, Sound & Account Trigger (Fixed Right) */}
        <div className="order-2 lg:order-3 lg:justify-self-end h-12 lg:h-16 flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            data-testid="theme-toggle-btn"
            onClick={() => {
              playPopClickFx();
              onToggleTheme();
            }}
            aria-label={
              isDark ? 'Aktifkan Mode Terang' : 'Aktifkan Mode Gelap'
            }
            title={
              isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'
            }
            className="p-2 rounded-full hover:bg-emerald-50 dark:hover:bg-white/[0.08] text-slate-600 dark:text-slate-300 cursor-pointer shrink-0 transition-colors"
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-amber-300" />
            ) : (
              <Moon className="w-4 h-4 text-slate-700" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              onToggleMute();
              if (isMuted) {
                setTimeout(() => playPopClickFx(), 20);
              }
            }}
            aria-label={isMuted ? 'Aktifkan suara efek' : 'Bisukan suara efek'}
            title={isMuted ? 'Aktifkan suara efek' : 'Bisukan suara efek'}
            className="p-2 rounded-full hover:bg-emerald-50 dark:hover:bg-white/[0.08] text-slate-600 dark:text-slate-300 cursor-pointer shrink-0 transition-colors"
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-rose-500 dark:text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            )}
          </button>

          {isVerifiedAccount && authUser ? (
            <div className="inline-flex items-center gap-1 pl-0.5">
              <button
                type="button"
                data-testid="nav-profile-trigger"
                onClick={() => {
                  playPopClickFx();
                  onNavigate('profile');
                }}
                title={`${authUser.displayName} (${authUser.email})`}
                className="inline-flex items-center gap-2 py-1 px-1.5 rounded-full hover:bg-emerald-50/70 dark:hover:bg-white/[0.06] text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer whitespace-nowrap transition-colors"
              >
                {authUser.photoURL ? (
                  <img
                    src={authUser.photoURL}
                    alt={authUser.displayName}
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded-full object-cover shrink-0 ring-2 ring-emerald-400/50"
                  />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 text-slate-950 font-extrabold text-[10px] flex items-center justify-center shrink-0">
                    {(authUser.displayName || 'G').charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="max-w-[78px] truncate hidden sm:inline">
                  {authUser.displayName}
                </span>
              </button>

              <button
                type="button"
                data-testid="nav-logout-btn"
                onClick={() => {
                  playPopClickFx();
                  onLogout();
                }}
                aria-label="Keluar dari akun Gmail"
                title="Keluar dari akun Gmail"
                className="p-2 rounded-full hover:bg-rose-50 dark:hover:bg-rose-500/15 text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-300 cursor-pointer shrink-0 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : isAnonymousGuest ? (
            <div className="inline-flex items-center gap-1.5 pl-0.5">
              <button
                type="button"
                data-testid="nav-login-btn"
                onClick={() => {
                  playPopClickFx();
                  onOpenLogin();
                }}
                className="arcade-btn px-3 py-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Masuk Gmail</span>
                <span className="sm:hidden">Masuk</span>
              </button>
              <button
                type="button"
                data-testid="nav-logout-btn"
                onClick={() => {
                  playPopClickFx();
                  onLogout();
                }}
                aria-label="Keluar dari sesi Tamu Cloud"
                title="Keluar dari sesi Tamu Cloud"
                className="p-2 rounded-full hover:bg-rose-50 dark:hover:bg-rose-500/15 text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-300 cursor-pointer shrink-0 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              data-testid="nav-login-btn"
              onClick={() => {
                playPopClickFx();
                onOpenLogin();
              }}
              className="arcade-btn px-3 sm:px-3.5 py-1.5 rounded-full bg-slate-900 hover:bg-emerald-600 dark:bg-gradient-to-r dark:from-emerald-400 dark:to-teal-400 dark:hover:from-emerald-300 dark:hover:to-teal-300 text-white dark:text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Masuk Gmail</span>
              <span className="sm:hidden">Masuk</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
