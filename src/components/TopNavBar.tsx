import React from 'react';
import {
  BookOpen,
  DoorOpen,
  Home,
  LayoutGrid,
  LogIn,
  LogOut,
  Moon,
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
      className="w-full bg-white/95 dark:bg-[#131A3A]/95 border-b border-slate-200 dark:border-[#253059] sticky top-0 z-30 backdrop-blur-md transition-colors duration-200"
    >
      <div className="max-w-6xl mx-auto px-3 sm:px-6 flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-3 sm:gap-x-6">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          data-testid="nav-brand-btn"
          onClick={() => {
            playPopClickFx();
            onNavigate('lobby');
          }}
          className="order-1 h-11 sm:h-14 inline-flex items-center gap-2.5 text-left shrink-0 cursor-pointer group"
        >
          <span className="w-7 h-7 rounded-lg bg-emerald-600 dark:bg-amber-400 text-white dark:text-slate-950 flex items-center justify-center shrink-0 transition-colors">
            <Zap className="w-4 h-4 stroke-[2.5]" />
          </span>
          <span className="font-display font-extrabold text-sm sm:text-base text-slate-900 dark:text-white tracking-tight whitespace-nowrap">
            Kuis Nusantara
          </span>
        </button>

        {/* Zone 2: Single-Row Navigation */}
        <nav
          aria-label="Navigasi Utama"
          className="order-3 sm:order-2 w-full sm:w-auto sm:flex-1 border-t border-slate-200 dark:border-[#253059]/80 sm:border-t-0 grid grid-cols-5 sm:flex sm:items-center sm:justify-center sm:gap-6 h-9 sm:h-14"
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
                className={`relative h-full sm:h-auto py-1.5 px-1 text-[11px] sm:text-sm font-semibold inline-flex items-center justify-center gap-1 sm:gap-1.5 whitespace-nowrap cursor-pointer transition-colors shrink-0 ${
                  isActive
                    ? 'text-emerald-700 dark:text-amber-300 font-bold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.icon}
                <span>
                  {item.mobilePrefixHide && (
                    <span className="hidden sm:inline">
                      {item.mobilePrefixHide}
                    </span>
                  )}
                  {item.shortCore}
                  {item.mobileSuffixHide && (
                    <span className="hidden sm:inline">
                      {item.mobileSuffixHide}
                    </span>
                  )}
                </span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span className="font-mono-num text-[10px] sm:text-[11px] text-slate-400 dark:text-slate-400">
                    ({item.count})
                  </span>
                )}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-1.5 right-1.5 h-0.5 rounded-full bg-emerald-600 dark:bg-amber-400"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Theme, Sound & Account Action */}
        <div className="order-2 sm:order-3 h-11 sm:h-14 flex items-center gap-1.5 sm:gap-2 shrink-0">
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
            className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-[#0E1430] dark:hover:bg-[#19234D] border border-slate-200 dark:border-[#253059] text-slate-700 dark:text-slate-200 cursor-pointer shrink-0 transition-colors"
          >
            {isDark ? (
              <Sun className="w-3.5 h-3.5 text-amber-300" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-indigo-600" />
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
            className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-[#0E1430] dark:hover:bg-[#19234D] border border-slate-200 dark:border-[#253059] text-slate-700 dark:text-slate-200 cursor-pointer shrink-0 transition-colors"
          >
            {isMuted ? (
              <VolumeX className="w-3.5 h-3.5 text-rose-500 dark:text-rose-400" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            )}
          </button>

          {isVerifiedAccount && authUser ? (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                data-testid="nav-profile-trigger"
                onClick={() => {
                  playPopClickFx();
                  onNavigate('profile');
                }}
                title={`${authUser.displayName} (${authUser.email})`}
                className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-[#0E1430] dark:hover:bg-[#19234D] border border-slate-200 dark:border-[#253059] text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer whitespace-nowrap transition-colors"
              >
                {authUser.photoURL ? (
                  <img
                    src={authUser.photoURL}
                    alt={authUser.displayName}
                    referrerPolicy="no-referrer"
                    className="w-5 h-5 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <span className="w-5 h-5 rounded-full bg-emerald-600 dark:bg-amber-400 text-white dark:text-slate-950 font-extrabold text-[10px] flex items-center justify-center shrink-0">
                    {(authUser.displayName || 'G').charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="max-w-[84px] truncate hidden sm:inline">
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
                className="p-2 rounded-lg bg-slate-100 hover:bg-rose-50 dark:bg-[#0E1430] dark:hover:bg-rose-500/20 border border-slate-200 dark:border-[#253059] text-slate-600 hover:text-rose-600 dark:text-slate-300 dark:hover:text-rose-200 cursor-pointer shrink-0 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : isAnonymousGuest ? (
            <div className="inline-flex items-center gap-1.5">
              <span className="hidden md:inline text-xs font-semibold text-sky-700 dark:text-sky-300 whitespace-nowrap mr-1">
                Tamu Cloud
              </span>
              <button
                type="button"
                data-testid="nav-login-btn"
                onClick={() => {
                  playPopClickFx();
                  onOpenLogin();
                }}
                className="arcade-btn px-2.5 sm:px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Masuk Gmail</span>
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
                className="p-2 rounded-lg bg-slate-100 hover:bg-rose-50 dark:bg-[#0E1430] dark:hover:bg-rose-500/20 border border-slate-200 dark:border-[#253059] text-slate-600 hover:text-rose-600 dark:text-slate-300 dark:hover:text-rose-200 cursor-pointer shrink-0 transition-colors"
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
              className="arcade-btn px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Masuk Gmail</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
