import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpen,
  DoorOpen,
  Home,
  LayoutGrid,
  LogIn,
  LogOut,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  Sun,
  UserRound,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { clampSidebarTooltipY, isVerifiedAccountUser } from '../quiz/engine';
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
  sidebarCollapsed: boolean;
  onToggleSidebarCollapsed: () => void;
  onNavigate: (screen: ScreenName) => void;
  onOpenLogin: () => void;
  onLogout: () => void;
}

interface SidebarFloatingTipState {
  id: string;
  label: string;
  hint?: string;
  badge?: string | number;
  isActive?: boolean;
  y: number;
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
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      className="w-full flex items-center justify-between sm:justify-end gap-2 mb-2 pb-2 border-b border-slate-200/50 dark:border-white/[0.06]"
    >
      <div className="w-full sm:w-auto flex items-center justify-between sm:justify-end gap-2.5 min-w-0">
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
          className="inline-flex items-center gap-1.5 py-1 px-2.5 rounded-full bg-slate-900/[0.03] dark:bg-white/[0.04] hover:bg-emerald-50/80 dark:hover:bg-white/[0.08] border border-slate-200/70 dark:border-white/[0.08] text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer whitespace-nowrap transition-colors min-w-0"
        >
          <DoorOpen
            className={`w-3.5 h-3.5 shrink-0 ${
              hasCustomTheme ? '' : 'text-emerald-600 dark:text-emerald-400'
            }`}
            style={hasCustomTheme ? { color: 'var(--room-accent)' } : undefined}
          />
          <span
            className={`font-mono-num font-extrabold ${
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
          className={`px-3 py-1 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-all shrink-0 ${
            hasCustomTheme
              ? 'room-accent-btn'
              : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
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
  sidebarCollapsed,
  onToggleSidebarCollapsed,
  onNavigate,
  onOpenLogin,
  onLogout,
}) => {
  const isVerifiedAccount = isVerifiedAccountUser(authUser);
  const isAnonymousGuest = Boolean(authUser?.isAnonymous);
  const isDark = themeMode === 'dark';
  const [hoverTip, setHoverTip] = useState<SidebarFloatingTipState | null>(null);

  useEffect(() => {
    if (!sidebarCollapsed) {
      setHoverTip(null);
    }
  }, [sidebarCollapsed]);

  const handleTipTrigger = (
    e: React.MouseEvent<HTMLElement> | React.FocusEvent<HTMLElement>,
    meta: Omit<SidebarFloatingTipState, 'y'>
  ) => {
    if (!sidebarCollapsed) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pointerY = 'clientY' in e ? e.clientY : null;
    const y = clampSidebarTooltipY(
      pointerY,
      rect.top,
      rect.height,
      typeof window !== 'undefined' ? window.innerHeight : 900
    );
    setHoverTip({ ...meta, y });
  };

  const navItems: Array<{
    id: ScreenName;
    label: string;
    shortCore: string;
    hint: string;
    count?: number;
    icon: React.ReactNode;
  }> = [
    {
      id: 'lobby',
      label: 'Beranda',
      shortCore: 'Beranda',
      hint: 'Halaman utama & ruang',
      icon: <Home className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'my_classes',
      label: 'Kelas Saya',
      shortCore: 'Kelas',
      hint: 'Kelola kelas pribadi',
      count: isVerifiedAccount ? ownedRoomsCount : undefined,
      icon: <DoorOpen className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'question_banks',
      label: 'Bank Soal',
      shortCore: 'Soal',
      hint: 'Paket soal & impor',
      count: isVerifiedAccount ? questionPacksCount : undefined,
      icon: <BookOpen className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'gallery',
      label: 'Galeri',
      shortCore: 'Galeri',
      hint: 'Arsip kelas selesai',
      count: galleryCount > 0 ? galleryCount : undefined,
      icon: <LayoutGrid className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'profile',
      label: 'Profil',
      shortCore: 'Profil',
      hint: 'Akun & lencana',
      icon: <UserRound className="w-4 h-4 shrink-0" />,
    },
  ];

  return (
    <>
      {/* DESKTOP (lg+): Collapsible Left Sidebar Rail + Floating Hover UX */}
      <aside
        data-testid="side-nav-rail"
        data-collapsed={sidebarCollapsed ? 'true' : 'false'}
        aria-label="Navigasi Samping"
        onMouseLeave={() => setHoverTip(null)}
        className={`hidden lg:flex fixed left-0 top-0 bottom-0 z-30 flex-col justify-between py-4 bg-white/90 dark:bg-[#080e24]/90 border-r border-slate-200/70 dark:border-white/[0.08] backdrop-blur-md transition-[width,padding,background-color,border-color] duration-200 ease-out ${
          sidebarCollapsed ? 'w-[72px] px-2.5' : 'w-[204px] px-3.5'
        }`}
      >
        {/* Rail Edge Collapse / Expand Toggle */}
        <button
          type="button"
          data-testid="sidebar-collapse-toggle"
          onClick={() => {
            playPopClickFx();
            setHoverTip(null);
            onToggleSidebarCollapsed();
          }}
          onMouseEnter={(e) =>
            handleTipTrigger(e, {
              id: 'sidebar-toggle',
              label: 'Buka Sidebar',
              hint: 'Tampilkan label menu',
            })
          }
          onMouseMove={(e) =>
            handleTipTrigger(e, {
              id: 'sidebar-toggle',
              label: 'Buka Sidebar',
              hint: 'Tampilkan label menu',
            })
          }
          onFocus={(e) =>
            handleTipTrigger(e, {
              id: 'sidebar-toggle',
              label: 'Buka Sidebar',
              hint: 'Tampilkan label menu',
            })
          }
          onBlur={() => setHoverTip(null)}
          aria-expanded={!sidebarCollapsed}
          aria-label={
            sidebarCollapsed
              ? 'Perluas sidebar penuh'
              : 'Ciutkan sidebar menjadi ikon saja'
          }
          title={sidebarCollapsed ? undefined : 'Ciutkan sidebar (ikon saja)'}
          className="absolute top-1/2 -translate-y-1/2 -right-3.5 z-40 w-7 h-7 rounded-full bg-white dark:bg-[#0d142e] border border-slate-200/90 dark:border-white/[0.14] text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-300 hover:border-emerald-400/60 shadow-md inline-flex items-center justify-center cursor-pointer transition-colors"
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="w-3.5 h-3.5" />
          ) : (
            <PanelLeftClose className="w-3.5 h-3.5" />
          )}
        </button>

        {/* Top: Brand Lockup */}
        <div className="space-y-4">
          <button
            type="button"
            data-testid="nav-brand-btn"
            onClick={() => {
              playPopClickFx();
              onNavigate('lobby');
            }}
            onMouseEnter={(e) =>
              handleTipTrigger(e, {
                id: 'brand',
                label: 'Kuis Nusantara',
                hint: 'Kembali ke Beranda',
              })
            }
            onMouseMove={(e) =>
              handleTipTrigger(e, {
                id: 'brand',
                label: 'Kuis Nusantara',
                hint: 'Kembali ke Beranda',
              })
            }
            onFocus={(e) =>
              handleTipTrigger(e, {
                id: 'brand',
                label: 'Kuis Nusantara',
                hint: 'Kembali ke Beranda',
              })
            }
            onBlur={() => setHoverTip(null)}
            aria-label="Kuis Nusantara"
            title={sidebarCollapsed ? undefined : 'Kuis Nusantara'}
            className={`w-full h-10 rounded-xl flex items-center gap-2.5 text-left cursor-pointer hover:bg-slate-900/[0.04] dark:hover:bg-white/[0.06] transition-colors ${
              sidebarCollapsed ? 'justify-center px-1' : 'justify-start px-2.5'
            }`}
          >
            <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-lime-400 via-emerald-500 to-teal-500 text-slate-950 flex items-center justify-center shrink-0 shadow-sm">
              <Zap className="w-4 h-4 stroke-[2.5]" />
            </span>
            {!sidebarCollapsed && (
              <span className="font-display font-extrabold text-sm text-slate-900 dark:text-white tracking-tight whitespace-nowrap truncate">
                Kuis Nusantara
              </span>
            )}
          </button>

          {/* Center: Vertical 5-Screen Navigation Links */}
          <nav
            aria-label="Navigasi Utama"
            className="flex flex-col gap-1.5 pt-2 border-t border-slate-200/60 dark:border-white/[0.07]"
          >
            {navItems.map((item) => {
              const isActive = activeScreen === item.id;
              const ariaText =
                typeof item.count === 'number' && item.count > 0
                  ? `${item.label} (${item.count})`
                  : item.label;
              const tipMeta = {
                id: item.id,
                label: item.label,
                hint: isActive ? 'Sedang dibuka' : item.hint,
                badge: item.count,
                isActive,
              };

              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`nav-link-${item.id}`}
                  aria-label={ariaText}
                  aria-current={isActive ? 'page' : undefined}
                  title={sidebarCollapsed ? undefined : ariaText}
                  onClick={() => {
                    playPopClickFx();
                    onNavigate(item.id);
                  }}
                  onMouseEnter={(e) => handleTipTrigger(e, tipMeta)}
                  onMouseMove={(e) => handleTipTrigger(e, tipMeta)}
                  onFocus={(e) => handleTipTrigger(e, tipMeta)}
                  onBlur={() => setHoverTip(null)}
                  className={`relative w-full h-10 rounded-xl flex items-center gap-2.5 whitespace-nowrap cursor-pointer transition-colors ${
                    sidebarCollapsed
                      ? 'justify-center px-1.5 text-xs'
                      : 'justify-between px-3 text-[13px]'
                  } ${
                    isActive
                      ? 'text-emerald-800 dark:text-emerald-200 font-bold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/[0.035] dark:hover:bg-white/[0.045] font-medium'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="sidebar-active-pill"
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-xl bg-emerald-500/12 dark:bg-emerald-400/15 border border-emerald-500/25 dark:border-emerald-400/25"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-2.5 min-w-0">
                    <span
                      className={
                        isActive
                          ? 'text-emerald-600 dark:text-emerald-300'
                          : ''
                      }
                    >
                      {item.icon}
                    </span>
                    {!sidebarCollapsed && (
                      <span className="truncate">{item.label}</span>
                    )}
                  </span>
                  {!sidebarCollapsed &&
                    typeof item.count === 'number' &&
                    item.count > 0 && (
                      <span className="relative z-10 font-mono-num text-[11px] font-bold text-emerald-700 dark:text-emerald-300 opacity-85">
                        {item.count}
                      </span>
                    )}
                  {sidebarCollapsed &&
                    typeof item.count === 'number' &&
                    item.count > 0 && (
                      <span
                        aria-hidden="true"
                        className="absolute top-1 right-1.5 z-10 min-w-[16px] h-4 px-1 rounded-full bg-emerald-500 text-slate-950 font-mono-num text-[9px] font-extrabold leading-none flex items-center justify-center shadow-sm"
                      >
                        {item.count}
                      </span>
                    )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom: Quick Display Controls & Account Action */}
        <div className="space-y-2.5 pt-3 border-t border-slate-200/60 dark:border-white/[0.07]">
          <div
            className={`flex items-center gap-1.5 ${
              sidebarCollapsed ? 'flex-col' : 'flex-row'
            }`}
          >
            <button
              type="button"
              data-testid="theme-toggle-btn"
              onClick={() => {
                playPopClickFx();
                onToggleTheme();
              }}
              onMouseEnter={(e) =>
                handleTipTrigger(e, {
                  id: 'theme',
                  label: isDark ? 'Mode Terang' : 'Mode Gelap',
                  hint: 'Ganti tampilan warna',
                })
              }
              onMouseMove={(e) =>
                handleTipTrigger(e, {
                  id: 'theme',
                  label: isDark ? 'Mode Terang' : 'Mode Gelap',
                  hint: 'Ganti tampilan warna',
                })
              }
              onFocus={(e) =>
                handleTipTrigger(e, {
                  id: 'theme',
                  label: isDark ? 'Mode Terang' : 'Mode Gelap',
                  hint: 'Ganti tampilan warna',
                })
              }
              onBlur={() => setHoverTip(null)}
              aria-label={isDark ? 'Aktifkan Mode Terang' : 'Aktifkan Mode Gelap'}
              title={
                sidebarCollapsed
                  ? undefined
                  : isDark
                    ? 'Ganti ke Mode Terang'
                    : 'Ganti ke Mode Gelap'
              }
              className={`h-9 rounded-xl bg-slate-900/[0.03] hover:bg-emerald-50 dark:bg-white/[0.04] dark:hover:bg-white/[0.09] text-slate-600 dark:text-slate-300 inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold cursor-pointer transition-colors ${
                sidebarCollapsed ? 'w-full' : 'flex-1'
              }`}
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-300 shrink-0" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700 shrink-0" />
              )}
              {!sidebarCollapsed && <span>{isDark ? 'Terang' : 'Gelap'}</span>}
            </button>

            <button
              type="button"
              onClick={() => {
                onToggleMute();
                if (isMuted) {
                  setTimeout(() => playPopClickFx(), 20);
                }
              }}
              onMouseEnter={(e) =>
                handleTipTrigger(e, {
                  id: 'mute',
                  label: isMuted ? 'Aktifkan Suara' : 'Bisukan Suara',
                  hint: isMuted ? 'Suara efek mati' : 'Suara efek aktif',
                })
              }
              onMouseMove={(e) =>
                handleTipTrigger(e, {
                  id: 'mute',
                  label: isMuted ? 'Aktifkan Suara' : 'Bisukan Suara',
                  hint: isMuted ? 'Suara efek mati' : 'Suara efek aktif',
                })
              }
              onFocus={(e) =>
                handleTipTrigger(e, {
                  id: 'mute',
                  label: isMuted ? 'Aktifkan Suara' : 'Bisukan Suara',
                  hint: isMuted ? 'Suara efek mati' : 'Suara efek aktif',
                })
              }
              onBlur={() => setHoverTip(null)}
              aria-label={isMuted ? 'Aktifkan suara efek' : 'Bisukan suara efek'}
              title={
                sidebarCollapsed
                  ? undefined
                  : isMuted
                    ? 'Aktifkan suara efek'
                    : 'Bisukan suara efek'
              }
              className={`h-9 rounded-xl bg-slate-900/[0.03] hover:bg-emerald-50 dark:bg-white/[0.04] dark:hover:bg-white/[0.09] text-slate-600 dark:text-slate-300 inline-flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
                sidebarCollapsed ? 'w-full' : 'w-10'
              }`}
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-rose-500 dark:text-rose-400" />
              ) : (
                <Volume2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              )}
            </button>
          </div>

          {isVerifiedAccount && authUser ? (
            <div
              className={`flex items-center gap-1.5 ${
                sidebarCollapsed ? 'flex-col' : 'flex-row'
              }`}
            >
              <button
                type="button"
                data-testid="nav-profile-trigger"
                onClick={() => {
                  playPopClickFx();
                  onNavigate('profile');
                }}
                onMouseEnter={(e) =>
                  handleTipTrigger(e, {
                    id: 'account-profile',
                    label: authUser.displayName,
                    hint: 'Buka Profil Akun',
                  })
                }
                onMouseMove={(e) =>
                  handleTipTrigger(e, {
                    id: 'account-profile',
                    label: authUser.displayName,
                    hint: 'Buka Profil Akun',
                  })
                }
                onFocus={(e) =>
                  handleTipTrigger(e, {
                    id: 'account-profile',
                    label: authUser.displayName,
                    hint: 'Buka Profil Akun',
                  })
                }
                onBlur={() => setHoverTip(null)}
                aria-label={`Profil ${authUser.displayName}`}
                title={
                  sidebarCollapsed
                    ? undefined
                    : `${authUser.displayName} (${authUser.email})`
                }
                className={`min-w-0 h-10 px-2 rounded-xl hover:bg-emerald-50/70 dark:hover:bg-white/[0.06] inline-flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer whitespace-nowrap transition-colors ${
                  sidebarCollapsed
                    ? 'w-full justify-center'
                    : 'flex-1 justify-start'
                }`}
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
                {!sidebarCollapsed && (
                  <span className="truncate">{authUser.displayName}</span>
                )}
              </button>

              <button
                type="button"
                data-testid="nav-logout-btn"
                onClick={() => {
                  playPopClickFx();
                  onLogout();
                }}
                onMouseEnter={(e) =>
                  handleTipTrigger(e, {
                    id: 'logout',
                    label: 'Keluar Akun',
                    hint: 'Akhiri sesi Gmail',
                  })
                }
                onMouseMove={(e) =>
                  handleTipTrigger(e, {
                    id: 'logout',
                    label: 'Keluar Akun',
                    hint: 'Akhiri sesi Gmail',
                  })
                }
                onFocus={(e) =>
                  handleTipTrigger(e, {
                    id: 'logout',
                    label: 'Keluar Akun',
                    hint: 'Akhiri sesi Gmail',
                  })
                }
                onBlur={() => setHoverTip(null)}
                aria-label="Keluar dari akun Gmail"
                title={sidebarCollapsed ? undefined : 'Keluar dari akun Gmail'}
                className={`h-9 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-500/15 text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-300 inline-flex items-center justify-center cursor-pointer shrink-0 transition-colors ${
                  sidebarCollapsed ? 'w-full' : 'w-9'
                }`}
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : isAnonymousGuest ? (
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                data-testid="nav-login-btn"
                onClick={() => {
                  playPopClickFx();
                  onOpenLogin();
                }}
                onMouseEnter={(e) =>
                  handleTipTrigger(e, {
                    id: 'login',
                    label: 'Masuk Gmail',
                    hint: 'Simpan progres ke Cloud',
                  })
                }
                onMouseMove={(e) =>
                  handleTipTrigger(e, {
                    id: 'login',
                    label: 'Masuk Gmail',
                    hint: 'Simpan progres ke Cloud',
                  })
                }
                onFocus={(e) =>
                  handleTipTrigger(e, {
                    id: 'login',
                    label: 'Masuk Gmail',
                    hint: 'Simpan progres ke Cloud',
                  })
                }
                onBlur={() => setHoverTip(null)}
                aria-label="Masuk Gmail"
                title={sidebarCollapsed ? undefined : 'Masuk Gmail'}
                className="arcade-btn w-full h-10 px-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <LogIn className="w-4 h-4 shrink-0" />
                {!sidebarCollapsed && <span>Masuk Gmail</span>}
              </button>
              <button
                type="button"
                data-testid="nav-logout-btn"
                onClick={() => {
                  playPopClickFx();
                  onLogout();
                }}
                onMouseEnter={(e) =>
                  handleTipTrigger(e, {
                    id: 'logout-guest',
                    label: 'Keluar Tamu',
                    hint: 'Akhiri sesi Tamu Cloud',
                  })
                }
                onMouseMove={(e) =>
                  handleTipTrigger(e, {
                    id: 'logout-guest',
                    label: 'Keluar Tamu',
                    hint: 'Akhiri sesi Tamu Cloud',
                  })
                }
                onFocus={(e) =>
                  handleTipTrigger(e, {
                    id: 'logout-guest',
                    label: 'Keluar Tamu',
                    hint: 'Akhiri sesi Tamu Cloud',
                  })
                }
                onBlur={() => setHoverTip(null)}
                aria-label="Keluar dari sesi Tamu Cloud"
                title={
                  sidebarCollapsed ? undefined : 'Keluar dari sesi Tamu Cloud'
                }
                className="w-full h-8 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-500/15 text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-300 text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                {!sidebarCollapsed && <span>Keluar Tamu</span>}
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
              onMouseEnter={(e) =>
                handleTipTrigger(e, {
                  id: 'login',
                  label: 'Masuk Gmail',
                  hint: 'Sinkronkan kelas & riwayat',
                })
              }
              onMouseMove={(e) =>
                handleTipTrigger(e, {
                  id: 'login',
                  label: 'Masuk Gmail',
                  hint: 'Sinkronkan kelas & riwayat',
                })
              }
              onFocus={(e) =>
                handleTipTrigger(e, {
                  id: 'login',
                  label: 'Masuk Gmail',
                  hint: 'Sinkronkan kelas & riwayat',
                })
              }
              onBlur={() => setHoverTip(null)}
              aria-label="Masuk Gmail"
              title={sidebarCollapsed ? undefined : 'Masuk Gmail'}
              className="arcade-btn w-full h-10 px-2.5 rounded-xl bg-slate-900 hover:bg-emerald-600 dark:bg-gradient-to-r dark:from-emerald-400 dark:to-teal-400 dark:hover:from-emerald-300 dark:hover:to-teal-300 text-white dark:text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              {!sidebarCollapsed && <span>Masuk Gmail</span>}
            </button>
          )}
        </div>
      </aside>

      {/* FLOATING CURSOR-AWARE TOOLTIP (Active when Sidebar is Collapsed on Desktop) */}
      <AnimatePresence>
        {sidebarCollapsed && hoverTip && (
          <div
            style={{ top: hoverTip.y }}
            className={`hidden lg:block fixed -translate-y-1/2 z-50 pointer-events-none ${
              hoverTip.id === 'sidebar-toggle' ? 'left-[94px]' : 'left-[82px]'
            }`}
          >
            <motion.div
              key="sidebar-floating-tooltip"
              data-testid="sidebar-floating-tooltip"
              role="tooltip"
              initial={{ opacity: 0, x: -6, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -4, scale: 0.96 }}
              transition={{ duration: 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="relative rounded-xl px-3 py-2 bg-white/95 dark:bg-[#0d142e]/95 border border-slate-200/90 dark:border-white/[0.14] shadow-xl shadow-slate-900/12 dark:shadow-slate-950/75 backdrop-blur-md min-w-[138px]"
            >
              {/* Left-pointing caret notch */}
              <span
                aria-hidden="true"
                className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rotate-45 bg-white dark:bg-[#0d142e] border-l border-b border-slate-200/90 dark:border-white/[0.14]"
              />
              <div className="relative flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  {hoverTip.isActive && (
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 shrink-0"
                    />
                  )}
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white whitespace-nowrap">
                    {hoverTip.label}
                  </span>
                </div>
                {hoverTip.badge !== undefined && hoverTip.badge !== '' && (
                  <span className="font-mono-num text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 shrink-0">
                    {hoverTip.badge}
                  </span>
                )}
              </div>
              {hoverTip.hint && (
                <div className="relative text-[10px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 whitespace-nowrap">
                  {hoverTip.hint}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MOBILE / TABLET (< lg): Compact Top Utility Header + Bottom 5-Tab Navigation Bar */}
      <header
        data-testid="mobile-top-bar"
        className="lg:hidden w-full h-12 px-4 bg-white/88 dark:bg-[#060919]/88 border-b border-slate-200/60 dark:border-white/[0.07] sticky top-0 z-30 backdrop-blur-md flex items-center justify-between transition-colors duration-200"
      >
        <button
          type="button"
          onClick={() => {
            playPopClickFx();
            onNavigate('lobby');
          }}
          className="inline-flex items-center gap-2 text-left shrink-0 cursor-pointer"
        >
          <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-lime-400 via-emerald-500 to-teal-500 text-slate-950 flex items-center justify-center shrink-0 shadow-sm">
            <Zap className="w-3.5 h-3.5 stroke-[2.5]" />
          </span>
          <span className="font-display font-extrabold text-sm text-slate-900 dark:text-white tracking-tight whitespace-nowrap">
            Kuis Nusantara
          </span>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              playPopClickFx();
              onToggleTheme();
            }}
            aria-label={isDark ? 'Aktifkan Mode Terang' : 'Aktifkan Mode Gelap'}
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
                onClick={() => {
                  playPopClickFx();
                  onNavigate('profile');
                }}
                aria-label={`Profil ${authUser.displayName}`}
                className="p-1 rounded-full hover:bg-emerald-50/70 dark:hover:bg-white/[0.06] cursor-pointer"
              >
                {authUser.photoURL ? (
                  <img
                    src={authUser.photoURL}
                    alt={authUser.displayName}
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded-full object-cover ring-2 ring-emerald-400/50"
                  />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 text-slate-950 font-extrabold text-[10px] flex items-center justify-center">
                    {(authUser.displayName || 'G').charAt(0).toUpperCase()}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  playPopClickFx();
                  onLogout();
                }}
                aria-label="Keluar dari akun Gmail"
                className="p-2 rounded-full hover:bg-rose-50 dark:hover:bg-rose-500/15 text-slate-500 hover:text-rose-600 dark:text-slate-400 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                playPopClickFx();
                onOpenLogin();
              }}
              className="arcade-btn px-3 py-1 rounded-full bg-slate-900 hover:bg-emerald-600 dark:bg-gradient-to-r dark:from-emerald-400 dark:to-teal-400 text-white dark:text-slate-950 text-xs font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Masuk</span>
            </button>
          )}
        </div>
      </header>

      <nav
        aria-label="Navigasi Bawah"
        data-testid="mobile-bottom-nav"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 px-1.5 bg-white/92 dark:bg-[#080e24]/92 border-t border-slate-200/70 dark:border-white/[0.08] backdrop-blur-md grid grid-cols-5 items-center"
      >
        {navItems.map((item) => {
          const isActive = activeScreen === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => {
                playPopClickFx();
                onNavigate(item.id);
              }}
              className={`relative h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                isActive
                  ? 'text-emerald-700 dark:text-emerald-300 font-bold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 inset-x-3 h-[2px] rounded-full bg-gradient-to-r from-emerald-400 to-teal-400"
                />
              )}
              {item.icon}
              <span>{item.shortCore}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
