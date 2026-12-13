import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  Copy,
  Loader2,
  Monitor,
  Moon,
  Smartphone,
  Sun,
  Tablet,
  UserRound,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { playPopClickFx } from '../quiz/soundFx';
import type { ThemeMode } from '../quiz/theme';
import { ArenaModeDeck, NusantaraHorizonBackdrop } from './ArenaModeDeck';

interface LoginScreenProps {
  authReady: boolean;
  isSigningIn: boolean;
  isSigningInAnonymous: boolean;
  authError: string;
  canReturnToGuestLobby: boolean;
  isMuted: boolean;
  onToggleMute: () => void;
  themeMode: ThemeMode;
  onToggleTheme: () => void;
  onSignInWithGoogle: () => void;
  onSignInAnonymously: () => void;
  onContinueAsGuest: () => void;
  onBackToLobby?: () => void;
}

function GoogleLogoSvg() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-5 h-5 shrink-0"
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  authReady,
  isSigningIn,
  isSigningInAnonymous,
  authError,
  canReturnToGuestLobby,
  isMuted,
  onToggleMute,
  themeMode,
  onToggleTheme,
  onSignInWithGoogle,
  onSignInAnonymously,
  onContinueAsGuest,
  onBackToLobby,
}) => {
  const anySigningIn = isSigningIn || isSigningInAnonymous;
  const [copiedDomain, setCopiedDomain] = useState(false);
  const isDark = themeMode === 'dark';
  const currentHost =
    typeof window !== 'undefined' && window.location?.hostname
      ? window.location.hostname
      : '';
  const isUnauthorizedDomainError = authError.includes('Authorized Domains');

  const handleCopyDomain = () => {
    if (!currentHost || typeof navigator === 'undefined' || !navigator.clipboard) return;
    navigator.clipboard
      .writeText(currentHost)
      .then(() => {
        setCopiedDomain(true);
        window.setTimeout(() => setCopiedDomain(false), 2000);
      })
      .catch(() => {});
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      aria-label="Halaman Login"
      data-testid="login-screen"
      className="relative w-full pt-2 pb-12 sm:py-3 lg:py-4 overflow-hidden rounded-3xl"
    >
      <NusantaraHorizonBackdrop isDark={isDark} />

      {/* Top minimal open header row */}
      <div className="relative z-10 flex items-center justify-between gap-4 pb-3 lg:pb-4">
        <div className="inline-flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-full bg-gradient-to-br from-lime-400 via-emerald-500 to-teal-500 text-slate-950 inline-flex items-center justify-center shrink-0 shadow-sm">
            <Zap className="w-4 h-4 stroke-[2.5]" />
          </span>
          <span className="font-display font-extrabold text-base text-slate-900 dark:text-white tracking-tight">
            Kuis Nusantara
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {canReturnToGuestLobby && onBackToLobby && (
            <button
              type="button"
              onClick={() => {
                playPopClickFx();
                onBackToLobby();
              }}
              className="px-3.5 py-1.5 rounded-full hover:bg-emerald-50 dark:hover:bg-white/[0.06] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali</span>
            </button>
          )}

          <button
            type="button"
            data-testid="theme-toggle-btn"
            onClick={() => {
              playPopClickFx();
              onToggleTheme();
            }}
            aria-label={isDark ? 'Aktifkan Mode Terang' : 'Aktifkan Mode Gelap'}
            title={isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
            className="p-2.5 rounded-full hover:bg-emerald-50 dark:hover:bg-white/[0.08] text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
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
            className="p-2.5 rounded-full hover:bg-emerald-50 dark:hover:bg-white/[0.08] text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-rose-500 dark:text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            )}
          </button>
        </div>
      </div>

      {/* Open 2-Zone Editorial Hero Layout */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center py-2 lg:py-4">
        {/* SPOTLIGHT #1 (Dominant): Sign-In Stage */}
        <div className="lg:col-span-5 order-1 w-full max-w-lg mx-auto lg:mx-0">
          <div className="glass-tile rounded-3xl p-5 sm:p-6 border-emerald-500/25 dark:border-emerald-400/20 shadow-xl space-y-4">
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-700 dark:text-emerald-300">
                Arena Kuis Interaktif
              </span>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.55rem] font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.06]">
                Mulai Bermain Kuis Trivia
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Masuk dengan Gmail untuk kelola kelas &amp; riwayat, atau langsung bergabung sebagai tamu.
              </p>
            </div>

            {authError && (
              <div
                role="alert"
                data-testid="login-error-alert"
                className="border border-rose-300 dark:border-rose-500/40 bg-rose-50/70 dark:bg-rose-500/10 px-4 py-3 text-xs text-rose-800 dark:text-rose-200 leading-relaxed space-y-2 rounded-xl"
              >
                <p>{authError}</p>
                {isUnauthorizedDomainError && currentHost && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-rose-200/70 dark:border-rose-500/25">
                    <code className="text-[11px] font-mono-num text-amber-700 dark:text-amber-200 break-all">
                      {currentHost}
                    </code>
                    <button
                      type="button"
                      onClick={() => {
                        playPopClickFx();
                        handleCopyDomain();
                      }}
                      className="px-3 py-1 rounded-full bg-white hover:bg-slate-50 dark:bg-white/10 dark:hover:bg-white/20 text-[11px] font-bold text-slate-900 dark:text-white inline-flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
                    >
                      {copiedDomain ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                          <span>Tersalin!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 text-amber-600 dark:text-amber-300" />
                          <span>Salin Domain</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Spotlight Primary CTA (Largest) */}
            <div className="space-y-3 pt-1">
              <button
                type="button"
                data-testid="google-login-btn"
                disabled={!authReady || anySigningIn}
                onClick={() => {
                  playPopClickFx();
                  onSignInWithGoogle();
                }}
                className="arcade-btn w-full min-h-[54px] bg-gradient-to-r from-lime-400 via-emerald-400 to-teal-400 hover:from-lime-300 hover:via-emerald-300 hover:to-teal-300 disabled:opacity-60 text-slate-950 font-extrabold text-base px-6 py-3.5 rounded-full inline-flex items-center justify-center gap-3 cursor-pointer disabled:cursor-wait whitespace-nowrap shadow-lg"
              >
                {isSigningIn ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin text-slate-900" />
                    <span>Menghubungkan Gmail...</span>
                  </>
                ) : (
                  <>
                    <span className="w-7 h-7 rounded-full bg-white flex items-center justify-center shrink-0">
                      <GoogleLogoSvg />
                    </span>
                    <span>Masuk dengan Gmail</span>
                  </>
                )}
              </button>

              {/* Secondary & Tertiary Guest Options (Smaller Scale) */}
              <div className="flex items-center gap-3 pt-0.5">
                <div className="h-px flex-1 bg-slate-200 dark:bg-white/[0.1]" />
                <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                  atau akses cepat tanpa akun
                </span>
                <div className="h-px flex-1 bg-slate-200 dark:bg-white/[0.1]" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="anonymous-login-btn"
                  disabled={!authReady || anySigningIn}
                  onClick={() => {
                    playPopClickFx();
                    onSignInAnonymously();
                  }}
                  className="min-h-[42px] bg-white/80 hover:bg-slate-50 dark:bg-white/[0.05] dark:hover:bg-white/[0.1] border border-slate-200/80 dark:border-white/[0.12] disabled:opacity-60 text-slate-800 dark:text-slate-100 font-bold text-xs px-4 py-2 rounded-full inline-flex items-center justify-center gap-2 cursor-pointer disabled:cursor-wait whitespace-nowrap transition-colors"
                >
                  {isSigningInAnonymous ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                      <span>Menyiapkan...</span>
                    </>
                  ) : (
                    <>
                      <UserRound className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span>Tamu (Cloud)</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  data-testid="guest-login-btn"
                  disabled={anySigningIn}
                  onClick={() => {
                    playPopClickFx();
                    onContinueAsGuest();
                  }}
                  className="min-h-[42px] bg-slate-900/[0.025] hover:bg-slate-900/[0.06] dark:bg-white/[0.025] dark:hover:bg-white/[0.07] border border-slate-200/60 dark:border-white/[0.08] text-slate-600 dark:text-slate-300 font-semibold text-xs px-4 py-2 rounded-full inline-flex items-center justify-center cursor-pointer whitespace-nowrap transition-colors"
                >
                  <span>Mode Lokal (Offline)</span>
                </button>
              </div>
            </div>

            {/* Clean multi-device support line */}
            <div className="pt-2 border-t border-slate-200/60 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <span>Main serentak lintas perangkat:</span>
              <div className="inline-flex items-center gap-3 text-slate-700 dark:text-slate-200 font-semibold">
                <span className="inline-flex items-center gap-1">
                  <Monitor className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Desktop</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Tablet className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  <span>Tablet</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Smartphone className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  <span>Ponsel</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Zone: Interactive 3D Flippable Arena Mode Deck */}
        <div className="lg:col-span-7 order-2 flex flex-col items-center justify-center relative py-1">
          <ArenaModeDeck variant="deck" />
          <p className="mt-2.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 text-center">
            Ketuk kartu tengah untuk melihat taktik mode · Geser untuk menjelajahi 4 arena
          </p>
        </div>
      </div>
    </motion.section>
  );
};
