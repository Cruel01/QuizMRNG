import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  Copy,
  Loader2,
  UserRound,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { playPopClickFx } from '../quiz/soundFx';

interface LoginScreenProps {
  authReady: boolean;
  isSigningIn: boolean;
  isSigningInAnonymous: boolean;
  authError: string;
  canReturnToGuestLobby: boolean;
  isMuted: boolean;
  onToggleMute: () => void;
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
      className="w-full max-w-[360px] lg:max-w-[400px] h-auto select-none anim-float-gentle"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="nsHorizonGlow" cx="50%" cy="54%" r="46%">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.22" />
          <stop offset="55%" stopColor="#fbbf24" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#0B1120" stopOpacity="0" />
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
          <stop offset="0%" stopColor="#0284c7" />
          <stop offset="65%" stopColor="#0369a1" />
          <stop offset="100%" stopColor="#0c4a6e" />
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
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="100%" stopColor="#0ea5e9" />
        </linearGradient>
      </defs>

      {/* Atmospheric horizon aura */}
      <ellipse cx="215" cy="182" rx="170" ry="132" fill="url(#nsHorizonGlow)" />

      {/* Soft sea-horizon wave arcs */}
      <path
        d="M 55 276 Q 135 256 215 274 T 375 270"
        fill="none"
        stroke="#38bdf8"
        strokeOpacity="0.28"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M 92 292 Q 165 278 228 290 T 346 286"
        fill="none"
        stroke="#fbbf24"
        strokeOpacity="0.25"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* Floating Nusantara leaves & compass sparks */}
      <g>
        <ellipse cx="98" cy="112" rx="9" ry="4.5" transform="rotate(-28 98 112)" fill="url(#nsLeafGold)" opacity="0.9" />
        <ellipse cx="122" cy="78" rx="6" ry="3" transform="rotate(20 122 78)" fill="url(#nsLeafSky)" opacity="0.8" />
        <ellipse cx="322" cy="86" rx="10" ry="4.5" transform="rotate(24 322 86)" fill="url(#nsLeafGold)" opacity="0.9" />
        <ellipse cx="348" cy="136" rx="7.5" ry="3.5" transform="rotate(-18 348 136)" fill="url(#nsLeafSky)" opacity="0.85" />
        <ellipse cx="86" cy="236" rx="8" ry="3.8" transform="rotate(32 86 236)" fill="url(#nsLeafSky)" opacity="0.8" />
        <ellipse cx="332" cy="242" rx="9.5" ry="4" transform="rotate(-22 332 242)" fill="url(#nsLeafGold)" opacity="0.85" />
        <path d="M 284 56 L 287 64 L 295 67 L 287 70 L 284 78 L 281 70 L 273 67 L 281 64 Z" fill="#fde68a" opacity="0.9" />
        <path d="M 134 252 L 136 257 L 141 259 L 136 261 L 134 266 L 132 261 L 127 259 L 132 257 Z" fill="#7dd3fc" opacity="0.85" />
      </g>

      {/* Soft floating shadow */}
      <ellipse cx="215" cy="284" rx="72" ry="12" fill="#020617" opacity="0.45" />

      {/* Left & Right Wings / Hands */}
      <path
        d="M 134 176 Q 92 162 84 180 Q 82 194 114 202 Q 128 205 142 198 Z"
        fill="url(#nsBodyGrad)"
      />
      <path
        d="M 296 176 Q 338 162 346 180 Q 348 194 316 202 Q 302 205 288 198 Z"
        fill="url(#nsBodyGrad)"
      />

      {/* Rounded 3D-style Kapten Garuda Body */}
      <path
        d="M 142 178 C 142 108 170 68 215 68 C 260 68 288 108 288 178 C 288 232 268 256 215 256 C 162 256 142 232 142 178 Z"
        fill="url(#nsBodyGrad)"
      />

      {/* Warm cream chest */}
      <ellipse cx="215" cy="184" rx="52" ry="52" fill="url(#nsBellyGrad)" opacity="0.92" />

      {/* Ocean-blue Sailor / Explorer Cloak */}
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

      {/* Explorer Captain Sash & Golden Beads */}
      <g>
        <circle cx="152" cy="164" r="10" fill="url(#nsGoldBead)" />
        <circle cx="169" cy="176" r="11" fill="url(#nsGoldBead)" />
        <circle cx="190" cy="184" r="11.5" fill="url(#nsGoldBead)" />
        <circle cx="215" cy="187" r="13" fill="url(#nsGoldBead)" />
        <circle cx="240" cy="184" r="11.5" fill="url(#nsGoldBead)" />
        <circle cx="261" cy="176" r="11" fill="url(#nsGoldBead)" />
        <circle cx="278" cy="164" r="10" fill="url(#nsGoldBead)" />
        {/* Compass star inside center medallion */}
        <path
          d="M 215 178 L 217.5 184.5 L 224 187 L 217.5 189.5 L 215 196 L 212.5 189.5 L 206 187 L 212.5 184.5 Z"
          fill="#0f172a"
        />
      </g>

      {/* Cute Garuda Crown Tuft */}
      <path
        d="M 203 72 Q 212 46 226 56 Q 219 64 228 70 Q 215 74 203 72 Z"
        fill="#f59e0b"
      />

      {/* Nusantara forehead dot & peaceful eyes */}
      <circle cx="215" cy="96" r="4" fill="#ea580c" opacity="0.88" />
      {/* Rosy cheeks */}
      <ellipse cx="177" cy="128" rx="9" ry="5" fill="#fb7185" opacity="0.45" />
      <ellipse cx="253" cy="128" rx="9" ry="5" fill="#fb7185" opacity="0.45" />
      {/* Happy curved eyes */}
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
      {/* Smiling beak */}
      <path
        d="M 205 123 Q 215 117 225 123 L 215 137 Z"
        fill="#f97316"
        stroke="#c2410c"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Little tucked feet */}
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

      {/* Mini floating Pinisi sailboat emblem bottom-right */}
      <g transform="translate(298, 200) rotate(-6)">
        <path d="M 18 2 V 28" stroke="#fde68a" strokeWidth="2.2" strokeLinecap="round" />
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
  onSignInWithGoogle,
  onSignInAnonymously,
  onContinueAsGuest,
  onBackToLobby,
}) => {
  const anySigningIn = isSigningIn || isSigningInAnonymous;
  const [copiedDomain, setCopiedDomain] = useState(false);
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
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      aria-label="Halaman Login"
      data-testid="login-screen"
      className="relative overflow-hidden rounded-[28px] border border-[#23304C] bg-[#131C31]/90 p-5 sm:p-8 lg:p-10 shadow-2xl"
    >
      {/* Subtle ambient Nusantara horizon depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-sky-500/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-amber-400/10 blur-3xl"
      />

      {/* Top utility controls */}
      <div className="relative z-10 flex items-center justify-end gap-2 mb-4 lg:mb-2">
        {canReturnToGuestLobby && onBackToLobby && (
          <button
            type="button"
            onClick={() => {
              playPopClickFx();
              onBackToLobby();
            }}
            className="arcade-btn px-3 py-1.5 rounded-lg bg-[#0B1120] hover:bg-slate-800 border border-[#23304C] text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali</span>
          </button>
        )}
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
          className="arcade-btn p-2 rounded-lg bg-[#0B1120] hover:bg-slate-800 border border-[#23304C] text-slate-200 cursor-pointer"
        >
          {isMuted ? (
            <VolumeX className="w-4 h-4 text-rose-400" />
          ) : (
            <Volume2 className="w-4 h-4 text-emerald-400" />
          )}
        </button>
      </div>

      {/* Showcase 2-Zone Layout */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
        {/* Left Zone: Focused Inner Login Card */}
        <div className="lg:col-span-5 order-2 lg:order-1">
          <div className="bg-[#0B1120] border border-[#23304C] rounded-2xl p-6 sm:p-7 shadow-xl space-y-5">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-300">
                <span className="w-6 h-6 rounded-lg bg-amber-400 text-slate-950 inline-flex items-center justify-center shrink-0">
                  <Zap className="w-3.5 h-3.5 stroke-[2.5]" />
                </span>
                <span className="whitespace-nowrap">Kuis Trivia Nusantara</span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                Masuk
              </h1>

              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Gunakan akun Gmail atau masuk sebagai tamu untuk memilih ruang kelas.
              </p>
            </div>

            {authError && (
              <div
                role="alert"
                data-testid="login-error-alert"
                className="rounded-xl bg-rose-500/10 border border-rose-500/40 px-3.5 py-2.5 text-xs text-rose-200 leading-relaxed space-y-2"
              >
                <p>{authError}</p>
                {isUnauthorizedDomainError && currentHost && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-rose-500/25">
                    <code className="text-[11px] font-mono-num text-amber-200 break-all">
                      {currentHost}
                    </code>
                    <button
                      type="button"
                      onClick={() => {
                        playPopClickFx();
                        handleCopyDomain();
                      }}
                      className="arcade-btn px-2.5 py-1 rounded-lg bg-[#0B1120] hover:bg-slate-800 border border-rose-400/40 text-[11px] font-bold text-white inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      {copiedDomain ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span>Tersalin!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 text-amber-300" />
                          <span>Salin Domain</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-3 pt-1">
              <button
                type="button"
                data-testid="google-login-btn"
                disabled={!authReady || anySigningIn}
                onClick={() => {
                  playPopClickFx();
                  onSignInWithGoogle();
                }}
                className="arcade-btn w-full min-h-[48px] bg-white hover:bg-slate-100 disabled:bg-slate-300 disabled:text-slate-600 text-slate-950 font-extrabold text-sm px-4 py-3 rounded-xl inline-flex items-center justify-center gap-2.5 cursor-pointer disabled:cursor-wait whitespace-nowrap"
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

              <div className="relative flex items-center py-0.5">
                <div className="flex-grow border-t border-[#23304C]" />
                <span className="shrink-0 px-3 text-[11px] font-semibold text-slate-500">
                  atau
                </span>
                <div className="flex-grow border-t border-[#23304C]" />
              </div>

              <button
                type="button"
                data-testid="anonymous-login-btn"
                disabled={!authReady || anySigningIn}
                onClick={() => {
                  playPopClickFx();
                  onSignInAnonymously();
                }}
                className="arcade-btn w-full min-h-[44px] bg-[#131C31] hover:bg-slate-800 disabled:opacity-60 text-slate-100 font-bold text-sm px-4 py-2.5 rounded-xl border border-[#23304C] inline-flex items-center justify-center gap-2 cursor-pointer disabled:cursor-wait whitespace-nowrap"
              >
                {isSigningInAnonymous ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-amber-300 shrink-0" />
                    <span>Menyiapkan Sesi Tamu...</span>
                  </>
                ) : (
                  <>
                    <UserRound className="w-4 h-4 text-amber-300 shrink-0" />
                    <span>Masuk sebagai Tamu (Cloud)</span>
                  </>
                )}
              </button>
            </div>

            <div className="pt-1 text-center space-y-1.5">
              <p className="text-[11px] text-slate-400">
                Tamu Cloud ikut Ruang Tunggu &amp; Leaderboard tanpa perlu akun Gmail.
              </p>
              <button
                type="button"
                data-testid="guest-login-btn"
                disabled={anySigningIn}
                onClick={() => {
                  playPopClickFx();
                  onContinueAsGuest();
                }}
                className="text-[11px] font-semibold text-sky-300 hover:text-sky-200 underline underline-offset-4 cursor-pointer"
              >
                Atau latihan di Mode Lokal tanpa Cloud
              </button>
            </div>
          </div>
        </div>

        {/* Right Zone: Nusantara Navigator Mascot Stage */}
        <div className="lg:col-span-7 order-1 lg:order-2 flex items-center justify-center py-1 lg:py-4">
          <div className="w-full flex items-center justify-center max-h-[190px] sm:max-h-[240px] lg:max-h-none">
            <NusantaraMascotSvg />
          </div>
        </div>
      </div>
    </motion.section>
  );
};
