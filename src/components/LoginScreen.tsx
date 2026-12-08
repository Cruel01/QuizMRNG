import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  Copy,
  Loader2,
  Moon,
  Sun,
  UserRound,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { playPopClickFx } from '../quiz/soundFx';
import type { ThemeMode } from '../quiz/theme';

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

function NusantaraMascotSvg() {
  return (
    <svg
      viewBox="0 0 420 340"
      className="relative z-10 w-full max-w-[320px] lg:max-w-[390px] h-auto select-none anim-float-gentle"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="nsHorizonGlow" cx="50%" cy="54%" r="46%">
          <stop offset="0%" stopColor="#10b981" stopOpacity="0.18" />
          <stop offset="55%" stopColor="#fbbf24" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="nsBodyGrad" x1="35%" y1="10%" x2="65%" y2="95%">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="55%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id="nsBellyGrad" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="#fffbeb" />
          <stop offset="100%" stopColor="#fde68a" />
        </linearGradient>
        <linearGradient id="nsCloakGrad" x1="20%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#059669" />
          <stop offset="65%" stopColor="#0284c7" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id="nsGoldBead" x1="25%" y1="20%" x2="80%" y2="85%">
          <stop offset="0%" stopColor="#fef3c7" />
          <stop offset="50%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#92400e" />
        </linearGradient>
        <linearGradient id="nsLeafGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
        <linearGradient id="nsLeafSky" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6ee7b7" />
          <stop offset="100%" stopColor="#0ea5e9" />
        </linearGradient>
      </defs>

      <ellipse cx="215" cy="182" rx="170" ry="132" fill="url(#nsHorizonGlow)" />

      <path
        d="M 55 276 Q 135 256 215 274 T 375 270"
        fill="none"
        stroke="#10b981"
        strokeOpacity="0.32"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M 92 292 Q 165 278 228 290 T 346 286"
        fill="none"
        stroke="#f59e0b"
        strokeOpacity="0.3"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      <g>
        <ellipse cx="98" cy="112" rx="9" ry="4.5" transform="rotate(-28 98 112)" fill="url(#nsLeafGold)" opacity="0.9" />
        <ellipse cx="122" cy="78" rx="6" ry="3" transform="rotate(20 122 78)" fill="url(#nsLeafSky)" opacity="0.85" />
        <ellipse cx="322" cy="86" rx="10" ry="4.5" transform="rotate(24 322 86)" fill="url(#nsLeafGold)" opacity="0.9" />
        <ellipse cx="348" cy="136" rx="7.5" ry="3.5" transform="rotate(-18 348 136)" fill="url(#nsLeafSky)" opacity="0.85" />
        <ellipse cx="86" cy="236" rx="8" ry="3.8" transform="rotate(32 86 236)" fill="url(#nsLeafSky)" opacity="0.85" />
        <ellipse cx="332" cy="242" rx="9.5" ry="4" transform="rotate(-22 332 242)" fill="url(#nsLeafGold)" opacity="0.85" />
        <path d="M 284 56 L 287 64 L 295 67 L 287 70 L 284 78 L 281 70 L 273 67 L 281 64 Z" fill="#f59e0b" opacity="0.9" />
        <path d="M 134 252 L 136 257 L 141 259 L 136 261 L 134 266 L 132 261 L 127 259 L 132 257 Z" fill="#10b981" opacity="0.85" />
      </g>

      <ellipse cx="215" cy="284" rx="72" ry="12" fill="#0f172a" opacity="0.2" />

      <path
        d="M 134 176 Q 92 162 84 180 Q 82 194 114 202 Q 128 205 142 198 Z"
        fill="url(#nsBodyGrad)"
      />
      <path
        d="M 296 176 Q 338 162 346 180 Q 348 194 316 202 Q 302 205 288 198 Z"
        fill="url(#nsBodyGrad)"
      />

      <path
        d="M 142 178 C 142 108 170 68 215 68 C 260 68 288 108 288 178 C 288 232 268 256 215 256 C 162 256 142 232 142 178 Z"
        fill="url(#nsBodyGrad)"
      />

      <ellipse cx="215" cy="184" rx="52" ry="52" fill="url(#nsBellyGrad)" opacity="0.92" />

      <path
        d="M 136 188 Q 215 212 294 188 L 302 236 Q 262 260 215 260 Q 168 260 128 236 Z"
        fill="url(#nsCloakGrad)"
      />
      <path
        d="M 144 198 Q 215 220 286 198"
        fill="none"
        stroke="#fbbf24"
        strokeWidth="3.5"
        strokeLinecap="round"
        opacity="0.9"
      />

      <g>
        <circle cx="152" cy="164" r="10" fill="url(#nsGoldBead)" />
        <circle cx="169" cy="176" r="11" fill="url(#nsGoldBead)" />
        <circle cx="190" cy="184" r="11.5" fill="url(#nsGoldBead)" />
        <circle cx="215" cy="187" r="13" fill="url(#nsGoldBead)" />
        <circle cx="240" cy="184" r="11.5" fill="url(#nsGoldBead)" />
        <circle cx="261" cy="176" r="11" fill="url(#nsGoldBead)" />
        <circle cx="278" cy="164" r="10" fill="url(#nsGoldBead)" />
        <path
          d="M 215 178 L 217.5 184.5 L 224 187 L 217.5 189.5 L 215 196 L 212.5 189.5 L 206 187 L 212.5 184.5 Z"
          fill="#0f172a"
        />
      </g>

      <path
        d="M 203 72 Q 212 46 226 56 Q 219 64 228 70 Q 215 74 203 72 Z"
        fill="#f59e0b"
      />

      <circle cx="215" cy="96" r="4" fill="#ea580c" opacity="0.88" />
      <ellipse cx="177" cy="128" rx="9" ry="5" fill="#fb7185" opacity="0.45" />
      <ellipse cx="253" cy="128" rx="9" ry="5" fill="#fb7185" opacity="0.45" />
      <path
        d="M 181 116 Q 190 107 199 116"
        fill="none"
        stroke="#0f172a"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <path
        d="M 231 116 Q 240 107 249 116"
        fill="none"
        stroke="#0f172a"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <path
        d="M 205 123 Q 215 117 225 123 L 215 137 Z"
        fill="#f97316"
        stroke="#c2410c"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      <path
        d="M 188 256 L 184 268 M 184 268 L 177 272 M 184 268 L 190 273"
        stroke="#f97316"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M 242 256 L 246 268 M 246 268 L 240 273 M 246 268 L 253 272"
        stroke="#f97316"
        strokeWidth="3.5"
        strokeLinecap="round"
      />

      <g transform="translate(298, 200) rotate(-6)">
        <path d="M 18 2 V 28" stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M 20 4 Q 36 14 33 26 L 20 26 Z" fill="#fbbf24" />
        <path d="M 16 8 Q 4 16 7 26 L 16 26 Z" fill="#fef3c7" opacity="0.92" />
        <path d="M 3 28 H 35 L 29 36 H 9 Z" fill="#0284c7" stroke="#7dd3fc" strokeWidth="1" />
      </g>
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
      className="relative w-full py-4 sm:py-8 lg:py-10"
    >
      {/* Top minimal open header row */}
      <div className="relative z-10 flex items-center justify-between gap-4 pb-6 lg:pb-10">
        <div className="inline-flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-full bg-gradient-to-br from-lime-400 via-emerald-500 to-teal-500 text-slate-950 inline-flex items-center justify-center shrink-0 shadow-sm">
            <Zap className="w-4 h-4 stroke-[2.5]" />
          </span>
          <div className="leading-tight">
            <span className="font-display font-extrabold text-base text-slate-900 dark:text-white tracking-tight block">
              Kuis Nusantara
            </span>
            <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 block">
              arena trivia
            </span>
          </div>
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

      {/* Open 2-Zone Editorial Hero Layout (Zero Boxes) */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left Zone: Open Canvas Typography & Sleek Actions */}
        <div className="lg:col-span-5 order-2 lg:order-1 space-y-6 max-w-md mx-auto lg:mx-0 w-full">
          <div className="space-y-4">
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.08]">
              Mulai Bermain
              <span className="block mt-1">
                Kuis Trivia{' '}
                <span
                  aria-hidden="true"
                  className="inline-block h-[2.5px] w-14 bg-slate-900 dark:bg-emerald-400 align-middle ml-2 rounded-full"
                />
              </span>
            </h1>

            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Masuk dengan akun Gmail untuk mengelola kelas atau ikut bermain langsung sebagai tamu di arena real-time.
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              data-testid="login-error-alert"
              className="border-b border-t border-rose-300 dark:border-rose-500/40 bg-rose-50/70 dark:bg-rose-500/10 px-4 py-3 text-xs text-rose-800 dark:text-rose-200 leading-relaxed space-y-2 rounded-xl"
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

          <div className="space-y-3.5 pt-1">
            <button
              type="button"
              data-testid="google-login-btn"
              disabled={!authReady || anySigningIn}
              onClick={() => {
                playPopClickFx();
                onSignInWithGoogle();
              }}
              className="arcade-btn w-full min-h-[52px] bg-white hover:bg-slate-50 dark:bg-white/95 dark:hover:bg-white disabled:bg-slate-200 disabled:text-slate-500 text-slate-900 border border-slate-200/90 dark:border-transparent font-extrabold text-sm px-5 py-3.5 rounded-full inline-flex items-center justify-center gap-3 cursor-pointer disabled:cursor-wait whitespace-nowrap shadow-md"
            >
              {isSigningIn ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-slate-700" />
                  <span>Menghubungkan Gmail...</span>
                </>
              ) : (
                <>
                  <GoogleLogoSvg />
                  <span>Masuk dengan Gmail</span>
                </>
              )}
            </button>

            <button
              type="button"
              data-testid="anonymous-login-btn"
              disabled={!authReady || anySigningIn}
              onClick={() => {
                playPopClickFx();
                onSignInAnonymously();
              }}
              className="arcade-btn w-full min-h-[48px] bg-gradient-to-r from-lime-400 via-emerald-400 to-teal-400 hover:from-lime-300 hover:via-emerald-300 hover:to-teal-300 disabled:opacity-60 text-slate-950 font-extrabold text-sm px-5 py-3 rounded-full inline-flex items-center justify-center gap-2.5 cursor-pointer disabled:cursor-wait whitespace-nowrap"
            >
              {isSigningInAnonymous ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-slate-900 shrink-0" />
                  <span>Menyiapkan Sesi Tamu...</span>
                </>
              ) : (
                <>
                  <UserRound className="w-4 h-4 text-slate-900 shrink-0" />
                  <span>Masuk sebagai Tamu (Cloud)</span>
                </>
              )}
            </button>
          </div>

          <div className="pt-2 space-y-2">
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Tamu Cloud dapat mengikuti Ruang Tunggu &amp; Leaderboard tanpa perlu akun Gmail.
            </p>
            <div className="flex items-center gap-4 pt-1">
              <button
                type="button"
                data-testid="guest-login-btn"
                disabled={anySigningIn}
                onClick={() => {
                  playPopClickFx();
                  onContinueAsGuest();
                }}
                className="group inline-flex items-center gap-3 text-xs sm:text-sm font-bold text-slate-900 dark:text-emerald-300 hover:text-emerald-600 dark:hover:text-emerald-200 cursor-pointer transition-colors"
              >
                <span>Mode Lokal tanpa Cloud</span>
                <span
                  aria-hidden="true"
                  className="inline-block h-[2px] w-10 bg-slate-900 dark:bg-emerald-400 group-hover:w-14 transition-all"
                />
              </button>
            </div>
          </div>
        </div>

        {/* Right Zone: Organic Asymmetric Blob Stage (Zero Card Frame) */}
        <div className="lg:col-span-7 order-1 lg:order-2 flex flex-col items-center justify-center relative py-4 lg:py-6">
          <div className="relative w-full flex items-center justify-center max-h-[250px] sm:max-h-[300px] lg:max-h-[420px]">
            {/* Subtle dot-matrix behind mascot */}
            <div
              aria-hidden="true"
              className="hidden sm:block absolute left-8 bottom-6 w-24 h-24 dot-matrix-light opacity-70 dark:opacity-40"
            />

            {/* Organic Asymmetric Artville Gradient Blob */}
            <svg
              viewBox="0 0 540 460"
              aria-hidden="true"
              className="absolute inset-0 m-auto w-[300px] sm:w-[390px] lg:w-[490px] h-auto pointer-events-none select-none"
            >
              <defs>
                <linearGradient id="loginHeroBlobLight" x1="10%" y1="90%" x2="90%" y2="10%">
                  <stop offset="0%" stopColor="#fde047" stopOpacity="0.82" />
                  <stop offset="48%" stopColor="#34d399" stopOpacity="0.88" />
                  <stop offset="100%" stopColor="#2dd4bf" stopOpacity="0.92" />
                </linearGradient>
                <linearGradient id="loginHeroBlobDark" x1="10%" y1="90%" x2="90%" y2="10%">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
                  <stop offset="55%" stopColor="#06b6d4" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity="0.28" />
                </linearGradient>
              </defs>
              <path
                d="M126,72 C215,18 365,36 444,124 C518,206 508,336 418,392 C328,448 168,434 92,356 C16,278 38,126 126,72 Z"
                fill={isDark ? 'url(#loginHeroBlobDark)' : 'url(#loginHeroBlobLight)'}
              />
              <path
                d="M465,356 C485,342 512,356 506,380 C500,404 468,412 454,394 C442,378 446,368 465,356 Z"
                fill={isDark ? 'url(#loginHeroBlobDark)' : 'url(#loginHeroBlobLight)'}
                opacity="0.85"
              />
            </svg>

            <NusantaraMascotSvg />
          </div>

          <div className="hidden lg:flex items-center gap-5 mt-5 text-xs text-slate-500 dark:text-slate-400 font-medium">
            <span>Mode Klasik</span>
            <span aria-hidden="true">·</span>
            <span>Pelayaran Pulau</span>
            <span aria-hidden="true">·</span>
            <span>Survival 3 Nyawa</span>
            <span aria-hidden="true">·</span>
            <span>Co-op Boss Raid</span>
          </div>
        </div>
      </div>
    </motion.section>
  );
};
