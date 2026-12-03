export const GOOGLE_SITES_BODY_MARKUP = `<body id="app-body" class="min-h-screen flex flex-col items-center justify-start px-3 pt-4 pb-20 sm:p-6">
  <div class="w-full max-w-4xl mx-auto min-w-0">

    <!-- 0. LOGIN -->
    <section id="screen-login" aria-label="Halaman Login" class="hidden relative overflow-hidden rounded-[28px] border border-[#23304C] bg-[#131C31]/90 p-5 sm:p-8 lg:p-10 shadow-2xl">
      <div aria-hidden="true" class="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-sky-500/10 blur-3xl"></div>
      <div aria-hidden="true" class="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-amber-400/10 blur-3xl"></div>

      <div class="relative z-10 flex items-center justify-end gap-2 mb-4 lg:mb-2">
        <button type="button" id="btn-login-back" onclick="playPopClickFx(); handleGuestLoginClick()" class="hidden arcade-btn px-3 py-1.5 rounded-lg bg-[#0B1120] hover:bg-slate-800 border border-[#23304C] text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
          <span>← Kembali</span>
        </button>
        <button type="button" onclick="toggleMute()" data-mute-btn="true" aria-label="Bisukan suara efek" title="Bisukan suara efek"
          class="arcade-btn p-2 rounded-lg bg-[#0B1120] hover:bg-slate-800 border border-[#23304C] text-slate-200 cursor-pointer">
        </button>
      </div>

      <div class="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
        <div class="lg:col-span-5 order-2 lg:order-1">
          <div class="bg-[#0B1120] border border-[#23304C] rounded-2xl p-6 sm:p-7 shadow-xl space-y-5">
            <div class="space-y-2">
              <div class="inline-flex items-center gap-2 text-xs font-bold text-amber-300">
                <span class="w-6 h-6 rounded-lg bg-amber-400 text-slate-950 inline-flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-3.5 h-3.5" aria-hidden="true">
                    <path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>
                  </svg>
                </span>
                <span class="whitespace-nowrap">Kuis Trivia Nusantara</span>
              </div>
              <h1 class="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">Masuk</h1>
              <p class="text-xs sm:text-sm text-slate-400 leading-relaxed">Gunakan akun Gmail atau masuk sebagai tamu untuk memilih ruang kelas.</p>
            </div>
            <div id="login-error-alert" role="alert" class="hidden rounded-xl bg-rose-500/10 border border-rose-500/40 px-3.5 py-2.5 text-xs text-rose-200 leading-relaxed"></div>
            <div class="space-y-3 pt-1">
              <button type="button" id="btn-google-login" onclick="playPopClickFx(); handleGoogleLoginClick()"
                class="arcade-btn w-full min-h-[48px] bg-white hover:bg-slate-100 disabled:bg-slate-300 disabled:text-slate-600 text-slate-950 font-extrabold text-sm px-4 py-3 rounded-xl inline-flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap">
                <svg viewBox="0 0 24 24" class="w-5 h-5 shrink-0" aria-hidden="true">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"/>
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"/>
                  <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"/>
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"/>
                </svg>
                <span id="btn-google-login-text">Masuk dengan Gmail</span>
              </button>
              <div class="relative flex items-center py-0.5">
                <div class="flex-grow border-t border-[#23304C]"></div>
                <span class="shrink-0 px-3 text-[11px] font-semibold text-slate-500">atau</span>
                <div class="flex-grow border-t border-[#23304C]"></div>
              </div>
              <button type="button" id="btn-anonymous-login" onclick="playPopClickFx(); handleAnonymousLoginClick()"
                class="arcade-btn w-full min-h-[44px] bg-[#131C31] hover:bg-slate-800 disabled:opacity-60 text-slate-100 font-bold text-sm px-4 py-2.5 rounded-xl border border-[#23304C] inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap">
                <span id="btn-anonymous-login-text">Masuk sebagai Tamu (Cloud)</span>
              </button>
            </div>
            <div class="pt-1 text-center space-y-1.5">
              <p class="text-[11px] text-slate-400">Tamu Cloud ikut Ruang Tunggu &amp; Leaderboard tanpa perlu akun Gmail.</p>
              <button type="button" id="btn-guest-login" onclick="playPopClickFx(); handleGuestLoginClick()"
                class="text-[11px] font-semibold text-sky-300 hover:text-sky-200 underline underline-offset-4 cursor-pointer">
                Atau latihan di Mode Lokal tanpa Cloud
              </button>
            </div>
          </div>
        </div>

        <div class="lg:col-span-7 order-1 lg:order-2 flex items-center justify-center py-1 lg:py-4">
          <div class="w-full flex items-center justify-center max-h-[190px] sm:max-h-[240px] lg:max-h-none">
            <svg viewBox="0 0 420 340" class="w-full max-w-[360px] lg:max-w-[400px] h-auto select-none anim-float-gentle" aria-hidden="true">
              <defs>
                <radialGradient id="nsHorizonGlow" cx="50%" cy="54%" r="46%">
                  <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.22"/>
                  <stop offset="55%" stop-color="#fbbf24" stop-opacity="0.1"/>
                  <stop offset="100%" stop-color="#0B1120" stop-opacity="0"/>
                </radialGradient>
                <linearGradient id="nsBodyGrad" x1="35%" y1="10%" x2="65%" y2="95%">
                  <stop offset="0%" stop-color="#fde68a"/>
                  <stop offset="55%" stop-color="#f59e0b"/>
                  <stop offset="100%" stop-color="#b45309"/>
                </linearGradient>
                <linearGradient id="nsBellyGrad" x1="50%" y1="0%" x2="50%" y2="100%">
                  <stop offset="0%" stop-color="#fffbeb"/>
                  <stop offset="100%" stop-color="#fde68a"/>
                </linearGradient>
                <linearGradient id="nsCloakGrad" x1="20%" y1="0%" x2="85%" y2="100%">
                  <stop offset="0%" stop-color="#0284c7"/>
                  <stop offset="65%" stop-color="#0369a1"/>
                  <stop offset="100%" stop-color="#0c4a6e"/>
                </linearGradient>
                <linearGradient id="nsGoldBead" x1="25%" y1="20%" x2="80%" y2="85%">
                  <stop offset="0%" stop-color="#fef3c7"/>
                  <stop offset="50%" stop-color="#fbbf24"/>
                  <stop offset="100%" stop-color="#92400e"/>
                </linearGradient>
                <linearGradient id="nsLeafGold" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#fde68a"/>
                  <stop offset="100%" stop-color="#f59e0b"/>
                </linearGradient>
                <linearGradient id="nsLeafSky" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#7dd3fc"/>
                  <stop offset="100%" stop-color="#0ea5e9"/>
                </linearGradient>
              </defs>
              <ellipse cx="215" cy="182" rx="170" ry="132" fill="url(#nsHorizonGlow)"/>
              <path d="M 55 276 Q 135 256 215 274 T 375 270" fill="none" stroke="#38bdf8" stroke-opacity="0.28" stroke-width="3" stroke-linecap="round"/>
              <path d="M 92 292 Q 165 278 228 290 T 346 286" fill="none" stroke="#fbbf24" stroke-opacity="0.25" stroke-width="2.5" stroke-linecap="round"/>
              <g>
                <ellipse cx="98" cy="112" rx="9" ry="4.5" transform="rotate(-28 98 112)" fill="url(#nsLeafGold)" opacity="0.9"/>
                <ellipse cx="122" cy="78" rx="6" ry="3" transform="rotate(20 122 78)" fill="url(#nsLeafSky)" opacity="0.8"/>
                <ellipse cx="322" cy="86" rx="10" ry="4.5" transform="rotate(24 322 86)" fill="url(#nsLeafGold)" opacity="0.9"/>
                <ellipse cx="348" cy="136" rx="7.5" ry="3.5" transform="rotate(-18 348 136)" fill="url(#nsLeafSky)" opacity="0.85"/>
                <ellipse cx="86" cy="236" rx="8" ry="3.8" transform="rotate(32 86 236)" fill="url(#nsLeafSky)" opacity="0.8"/>
                <ellipse cx="332" cy="242" rx="9.5" ry="4" transform="rotate(-22 332 242)" fill="url(#nsLeafGold)" opacity="0.85"/>
                <path d="M 284 56 L 287 64 L 295 67 L 287 70 L 284 78 L 281 70 L 273 67 L 281 64 Z" fill="#fde68a" opacity="0.9"/>
                <path d="M 134 252 L 136 257 L 141 259 L 136 261 L 134 266 L 132 261 L 127 259 L 132 257 Z" fill="#7dd3fc" opacity="0.85"/>
              </g>
              <ellipse cx="215" cy="284" rx="72" ry="12" fill="#020617" opacity="0.45"/>
              <path d="M 134 176 Q 92 162 84 180 Q 82 194 114 202 Q 128 205 142 198 Z" fill="url(#nsBodyGrad)"/>
              <path d="M 296 176 Q 338 162 346 180 Q 348 194 316 202 Q 302 205 288 198 Z" fill="url(#nsBodyGrad)"/>
              <path d="M 142 178 C 142 108 170 68 215 68 C 260 68 288 108 288 178 C 288 232 268 256 215 256 C 162 256 142 232 142 178 Z" fill="url(#nsBodyGrad)"/>
              <ellipse cx="215" cy="184" rx="52" ry="52" fill="url(#nsBellyGrad)" opacity="0.92"/>
              <path d="M 136 188 Q 215 212 294 188 L 302 236 Q 262 260 215 260 Q 168 260 128 236 Z" fill="url(#nsCloakGrad)"/>
              <path d="M 144 198 Q 215 220 286 198" fill="none" stroke="#fbbf24" stroke-width="3.5" stroke-linecap="round" opacity="0.9"/>
              <g>
                <circle cx="152" cy="164" r="10" fill="url(#nsGoldBead)"/>
                <circle cx="169" cy="176" r="11" fill="url(#nsGoldBead)"/>
                <circle cx="190" cy="184" r="11.5" fill="url(#nsGoldBead)"/>
                <circle cx="215" cy="187" r="13" fill="url(#nsGoldBead)"/>
                <circle cx="240" cy="184" r="11.5" fill="url(#nsGoldBead)"/>
                <circle cx="261" cy="176" r="11" fill="url(#nsGoldBead)"/>
                <circle cx="278" cy="164" r="10" fill="url(#nsGoldBead)"/>
                <path d="M 215 178 L 217.5 184.5 L 224 187 L 217.5 189.5 L 215 196 L 212.5 189.5 L 206 187 L 212.5 184.5 Z" fill="#0f172a"/>
              </g>
              <path d="M 203 72 Q 212 46 226 56 Q 219 64 228 70 Q 215 74 203 72 Z" fill="#f59e0b"/>
              <circle cx="215" cy="96" r="4" fill="#ea580c" opacity="0.88"/>
              <ellipse cx="177" cy="128" rx="9" ry="5" fill="#fb7185" opacity="0.45"/>
              <ellipse cx="253" cy="128" rx="9" ry="5" fill="#fb7185" opacity="0.45"/>
              <path d="M 181 116 Q 190 107 199 116" fill="none" stroke="#0f172a" stroke-width="4.2" stroke-linecap="round"/>
              <path d="M 231 116 Q 240 107 249 116" fill="none" stroke="#0f172a" stroke-width="4.2" stroke-linecap="round"/>
              <path d="M 205 123 Q 215 117 225 123 L 215 137 Z" fill="#f97316" stroke="#c2410c" stroke-width="1.5" stroke-linejoin="round"/>
              <path d="M 188 256 L 184 268 M 184 268 L 177 272 M 184 268 L 190 273" stroke="#f97316" stroke-width="3.5" stroke-linecap="round"/>
              <path d="M 242 256 L 246 268 M 246 268 L 240 273 M 246 268 L 253 272" stroke="#f97316" stroke-width="3.5" stroke-linecap="round"/>
              <g transform="translate(298, 200) rotate(-6)">
                <path d="M 18 2 V 28" stroke="#fde68a" stroke-width="2.2" stroke-linecap="round"/>
                <path d="M 20 4 Q 36 14 33 26 L 20 26 Z" fill="#fbbf24"/>
                <path d="M 16 8 Q 4 16 7 26 L 16 26 Z" fill="#fef3c7" opacity="0.92"/>
                <path d="M 3 28 H 35 L 29 36 H 9 Z" fill="#0284c7" stroke="#7dd3fc" stroke-width="1"/>
              </g>
            </svg>
          </div>
        </div>
      </div>
    </section>

    <!-- 1. LOBBY -->
    <section id="screen-start" aria-label="Beranda Kuis" class="hidden surface-card rounded-2xl p-5 sm:p-9 shadow-xl">
      <div id="lobby-header" class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#23304C] pb-6 mb-6">
        <div class="flex items-center gap-3.5">
          <div class="w-12 h-12 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 anim-float-gentle arcade-btn-amber">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-6 h-6" aria-hidden="true">
              <path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>
            </svg>
          </div>
          <div>
            <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">Kuis Trivia Nusantara</h1>
            <p class="text-xs sm:text-sm text-slate-400 mt-0.5">
              <span id="lobby-total-questions" class="font-mono-num text-slate-200 font-semibold">30</span> pertanyaan · <span id="lobby-subtitle-mode">Buff &amp; Debuff real-time</span><span id="lobby-meta-flags"></span>
            </p>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <div id="lobby-mode-status" class="inline-flex items-center gap-2 text-xs font-semibold text-amber-300">
            <svg id="lobby-header-hourglass" viewBox="0 0 24 24" fill="none" aria-hidden="true" class="w-4 h-4 shrink-0 anim-hourglass-flip">
              <path d="M6 3h12M6 21h12" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
              <path d="M7.5 3v3.8c0 2.1 1.6 3.7 3.7 4.7l.8.5.8-.5c2.1-1 3.7-2.6 3.7-4.7V3" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>
              <path d="M7.5 21v-3.8c0-2.1 1.6-3.7 3.7-4.7l.8-.5.8.5c2.1 1 3.7 2.6 3.7 4.7V21" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>
              <path d="M9.3 6.2h5.4c-.3 1.4-1.4 2.5-2.7 3.1-1.3-.6-2.4-1.7-2.7-3.1Z" fill="currentColor" fill-opacity="0.45"/>
              <circle cx="12" cy="13.5" r="0.95" fill="currentColor" class="anim-sand-drop"/>
              <path d="M8.8 19.5c.8-1.4 2-2.2 3.2-2.2s2.4.8 3.2 2.2H8.8Z" fill="currentColor" fill-opacity="0.85"/>
            </svg>
            <span id="lobby-mode-text">Menunggu Admin memilih mode kuis</span>
          </div>

          <div class="flex flex-wrap items-center gap-1.5">
            <button type="button" id="btn-open-gallery" onclick="playPopClickFx(); openGalleryScreen()" title="Lihat Galeri Kelas Selesai"
              class="arcade-btn px-2.5 py-1.5 rounded-lg bg-[#0B1120] hover:bg-slate-800 border border-[#23304C] text-xs font-bold text-amber-300 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
              <span>Galeri Kelas (<span id="lobby-gallery-count">0</span>)</span>
            </button>
            <button type="button" id="btn-lobby-room" onclick="openRoomModal()" title="Ganti Kode Ruangan / Kelas"
              class="hidden arcade-btn px-2.5 py-1.5 rounded-lg bg-[#0B1120] hover:bg-slate-800 border border-[#23304C] text-xs font-bold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-3.5 h-3.5 text-sky-400" aria-hidden="true">
                <path d="M13 4h3a2 2 0 0 1 2 2v14"/><path d="M2 20h3"/><path d="M13 20h9"/><path d="M10 12v.01"/><path d="M13 4.562v16.157a1 1 0 0 1-1.242.97L5 20V5.562a2 2 0 0 1 1.515-1.94l4-1A2 2 0 0 1 13 4.561Z"/>
              </svg>
              <span id="lobby-room-label" class="font-mono-num">Umum</span>
            </button>

            <div id="lobby-auth-account" class="hidden inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0B1120] border border-emerald-500/35 text-xs">
              <span id="lobby-auth-name" class="text-slate-200 font-semibold max-w-[110px] truncate"></span>
              <button type="button" id="btn-lobby-logout" onclick="playPopClickFx(); handleGoogleLogoutClick()" title="Keluar dari akun Gmail"
                class="text-rose-300 hover:text-rose-200 font-bold cursor-pointer whitespace-nowrap">Keluar</button>
            </div>
            <button type="button" id="btn-open-login" onclick="playPopClickFx(); openLoginScreen()" title="Masuk dengan akun Gmail"
              class="arcade-btn px-2.5 py-1.5 rounded-lg bg-[#0B1120] hover:bg-slate-800 border border-[#23304C] text-xs font-bold text-emerald-300 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
              <span>Masuk Gmail</span>
            </button>

            <button type="button" onclick="toggleMute()" data-mute-btn="true" aria-label="Bisukan suara efek" title="Bisukan suara efek"
              class="arcade-btn p-2 rounded-lg bg-[#0B1120] hover:bg-slate-800 border border-[#23304C] text-slate-200 cursor-pointer">
            </button>
          </div>
        </div>
      </div>

      <!-- GERBANG KODE KELAS -->
      <div id="lobby-room-gate" class="max-w-lg mx-auto bg-[#0B1120] border border-sky-400/35 rounded-2xl p-6 sm:p-7 text-center space-y-4">
        <div class="w-12 h-12 rounded-2xl bg-sky-400/15 border border-sky-400/30 text-sky-300 flex items-center justify-center mx-auto">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-6 h-6" aria-hidden="true"><path d="M13 4h3a2 2 0 0 1 2 2v14"/><path d="M2 20h3"/><path d="M13 20h9"/><path d="M10 12v.01"/><path d="M13 4.562v16.157a1 1 0 0 1-1.242.97L5 20V5.562a2 2 0 0 1 1.515-1.94l4-1A2 2 0 0 1 13 4.561Z"/></svg>
        </div>
        <div class="space-y-1.5">
          <h2 class="text-lg sm:text-xl font-extrabold text-white">Masukkan Kode Kelas</h2>
          <p class="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-md mx-auto">
            Masukkan kode kelas dari penyelenggara agar kamu dapat mengakses kuis dan ruang tunggu. Ketik <strong class="text-slate-200 font-mono-num">UMUM</strong> jika menggunakan ruang default.
          </p>
        </div>
        <div class="space-y-3 text-left">
          <div>
            <label for="lobby-room-gate-input" class="block text-xs font-semibold text-slate-300 mb-1.5">Kode Kelas / Ruangan</label>
            <input id="lobby-room-gate-input" type="text" maxlength="20" placeholder="Contoh: KELAS8A atau UMUM"
              oninput="this.value=this.value.toUpperCase(); document.getElementById('lobby-room-gate-error').classList.add('hidden')"
              onkeydown="if(event.key==='Enter') submitLobbyRoomGate()"
              class="w-full px-4 py-3.5 rounded-xl bg-white text-slate-950 font-mono-num font-bold text-center text-base sm:text-lg tracking-wider uppercase placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400">
            <p id="lobby-room-gate-error" class="hidden text-rose-400 text-xs mt-1.5 font-medium text-center" role="alert"></p>
          </div>
          <button type="button" onclick="submitLobbyRoomGate()" class="arcade-btn w-full bg-sky-400 hover:bg-sky-300 text-slate-950 font-extrabold text-sm sm:text-base py-3.5 px-6 rounded-xl cursor-pointer inline-flex items-center justify-center gap-2">
            Masuk Kelas
          </button>
        </div>
      </div>

      <div id="lobby-completed-classes-preview" class="hidden mt-6 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="text-xs sm:text-sm font-bold text-slate-200">Kelas yang Sebelumnya Selesai</h3>
          <button type="button" onclick="playPopClickFx(); openGalleryScreen()" class="text-xs font-bold text-amber-300 hover:text-amber-200 underline cursor-pointer">
            Buka Mode Galeri &amp; Kotak Memanjang →
          </button>
        </div>
        <div id="lobby-completed-classes-preview-grid" class="grid grid-cols-1 sm:grid-cols-2 gap-3"></div>
      </div>

      <!-- KONTEN LOBBY SETELAH KODE KELAS DIMASUKKAN -->
      <div id="lobby-unlocked-content" class="hidden">
        <!-- Tab Interaktif: Kategori Soal vs Buff & Debuff -->
        <div class="flex items-center justify-between gap-3 mb-4">
          <div role="tablist" aria-label="Informasi Kuis" class="inline-flex items-center gap-1 p-1 bg-[#0B1120] border border-[#23304C] rounded-xl">
            <button id="tab-btn-categories" type="button" role="tab" aria-selected="true" onclick="switchLobbyTab('categories')" class="px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap bg-amber-400 text-slate-950">
              Kategori Soal (3)
            </button>
            <button id="tab-btn-powerups" type="button" role="tab" aria-selected="false" onclick="switchLobbyTab('powerups')" class="px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap text-slate-300 hover:text-white">
              Buff &amp; Debuff (6)
            </button>
          </div>
          <span id="lobby-cat-hint-label" class="text-[11px] text-slate-400 hidden sm:inline">Klik kartu kategori untuk lihat topik</span>
        </div>

        <!-- Panel Tab: Kategori Soal Dinamis -->
        <div id="lobby-panel-categories" class="mb-6 space-y-3">
          <div id="lobby-categories-grid" class="grid grid-cols-1 sm:grid-cols-3 gap-3"></div>
          <div id="category-hint-drawer" class="hidden bg-[#0B1120] border border-[#23304C] rounded-xl px-4 py-3 text-xs text-slate-300 flex items-center justify-between gap-2">
            <span id="category-hint-text"></span>
            <span class="text-[11px] text-slate-400 shrink-0 font-mono-num">MC · TF · MS · Isian · Urutan · Pasangan</span>
          </div>
        </div>

        <!-- Panel Tab: Buff & Debuff (Dinamis sesuai pilihan Admin) -->
        <div id="lobby-panel-powerups" class="hidden grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-6"></div>

        <!-- Banner Pemulihan Sesi -->
        <div id="recoverable-progress-banner" class="hidden bg-sky-500/10 border border-sky-400/30 rounded-xl p-4 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 class="text-sm font-bold text-sky-300">Sesi Sebelumnya Ditemukan</h2>
            <p id="recoverable-progress-info" class="text-xs text-slate-300 mt-0.5"></p>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button type="button" onclick="resumeRecoverableProgress()" class="arcade-btn bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-xs px-4 py-2.5 rounded-lg cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap">
              Lanjutkan
            </button>
            <button type="button" onclick="discardRecoverableProgress()" class="bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs px-3 py-2.5 rounded-lg cursor-pointer whitespace-nowrap">
              Abaikan
            </button>
          </div>
        </div>

        <!-- Status Tunggu Admin -->
        <div id="awaiting-admin-mode-banner" class="bg-[#0B1120] border border-[#23304C] rounded-xl p-6 text-center mb-6">
          <div class="w-12 h-12 rounded-2xl bg-amber-400/10 border border-amber-400/25 text-amber-300 flex items-center justify-center mx-auto mb-3">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" class="w-6 h-6 anim-hourglass-flip">
              <path d="M6 3h12M6 21h12" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
              <path d="M7.5 3v3.8c0 2.1 1.6 3.7 3.7 4.7l.8.5.8-.5c2.1-1 3.7-2.6 3.7-4.7V3" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>
              <path d="M7.5 21v-3.8c0-2.1 1.6-3.7 3.7-4.7l.8-.5.8.5c2.1 1 3.7 2.6 3.7 4.7V21" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>
              <path d="M9.3 6.2h5.4c-.3 1.4-1.4 2.5-2.7 3.1-1.3-.6-2.4-1.7-2.7-3.1Z" fill="currentColor" fill-opacity="0.45"/>
              <circle cx="12" cy="13.5" r="0.95" fill="currentColor" class="anim-sand-drop"/>
              <path d="M8.8 19.5c.8-1.4 2-2.2 3.2-2.2s2.4.8 3.2 2.2H8.8Z" fill="currentColor" fill-opacity="0.85"/>
            </svg>
          </div>
          <h2 class="font-bold text-base sm:text-lg text-white">Menunggu Penyelenggara (Admin)</h2>
          <p class="text-xs sm:text-sm text-slate-400 mt-1 max-w-md mx-auto leading-relaxed">
            Kuis belum dibuka. Halaman ini otomatis aktif begitu Admin memilih pelaksanaan secara <strong class="text-emerald-300">Mode Bebas</strong> atau <strong class="text-amber-300">Mode Live</strong>.
          </p>
        </div>

        <!-- Status Sesi Diakhiri / Waktu Habis -->
        <div id="ended-session-banner" class="hidden bg-[#0B1120] border border-rose-400/35 rounded-xl p-6 text-center mb-6">
          <div class="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-400/30 text-rose-300 flex items-center justify-center mx-auto mb-3">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-6 h-6" aria-hidden="true"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
          </div>
          <h2 id="ended-session-title" class="font-bold text-base sm:text-lg text-rose-300">Sesi Kuis Telah Diakhiri Admin</h2>
          <p id="ended-session-desc" class="text-xs sm:text-sm text-slate-300 mt-1 max-w-md mx-auto leading-relaxed">
            Penyelenggara telah mengakhiri sesi kuis di kelas ini. Kamu masih dapat melihat Papan Peringkat atau menunggu Admin membuka sesi baru.
          </p>
        </div>

        <!-- Panel Mode Bebas vs Mode Live + Input Nama Pemain & Tim -->
        <div id="lobby-input-container" class="hidden max-w-xl mx-auto mb-6 rounded-2xl border border-emerald-500/35 bg-[#0B1120] overflow-hidden">
          <div id="lobby-mode-panel-header" class="px-5 py-4 border-b border-emerald-500/20 bg-emerald-500/[0.08] flex items-start gap-3">
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <h2 id="lobby-mode-panel-title" class="text-sm sm:text-base font-extrabold text-emerald-300">Mode Bebas · Kerjakan Mandiri</h2>
                <span id="lobby-mode-panel-count" class="text-[11px] font-mono-num text-slate-300">Langsung mulai</span>
              </div>
              <p id="lobby-mode-panel-desc" class="text-xs text-slate-300 mt-1 leading-relaxed"></p>
              <div id="lobby-mode-panel-meta" class="flex flex-wrap items-center gap-2 text-[11px] text-slate-400 mt-2 font-mono-num"></div>
              <div id="lobby-session-countdown" class="hidden mt-2.5 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-400/15 border border-amber-400/35 text-xs font-bold text-amber-200 font-mono-num">
                <span id="lobby-session-countdown-text">Sisa Waktu Sesi: -</span>
              </div>
            </div>
          </div>

          <div class="p-5 space-y-3.5">
            <div id="lobby-participation-wrap" class="hidden flex items-center justify-between gap-2 bg-[#131C31] border border-[#23304C] p-1.5 rounded-xl">
              <button id="btn-part-solo" type="button" onclick="selectTeamChoice('solo')" class="flex-1 py-2 rounded-lg text-xs font-bold cursor-pointer bg-amber-400 text-slate-950">Solo</button>
              <button id="btn-part-team" type="button" onclick="selectTeamChoice('team')" class="flex-1 py-2 rounded-lg text-xs font-bold cursor-pointer text-slate-300 hover:text-white">Tim / Kru</button>
            </div>
            <div>
              <div class="flex items-center justify-between mb-2">
                <label id="player-name-label" for="player-name" class="block text-xs sm:text-sm font-semibold text-slate-300">Nama Pemain</label>
                <span id="lobby-replay-hint" class="hidden text-[11px] font-semibold text-emerald-400">Mode Latihan aktif · Boleh main ulang</span>
              </div>
              <input id="player-name" type="text" maxlength="20" placeholder="Masukkan namamu di sini..." onkeydown="if(event.key==='Enter') handleLobbyStartClick()"
                class="w-full px-4 py-3.5 rounded-xl bg-white text-slate-950 font-bold text-base sm:text-lg placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400">
            </div>
            <div id="lobby-team-input-wrap" class="hidden">
              <label for="player-team-name" class="block text-xs sm:text-sm font-semibold text-sky-300 mb-1.5">Nama Tim / Kru Kapal</label>
              <input id="player-team-name" type="text" maxlength="20" placeholder="Contoh: Garuda / Tim Bajak Laut A" onkeydown="if(event.key==='Enter') handleLobbyStartClick()"
                class="w-full px-4 py-3 rounded-xl bg-[#131C31] border border-sky-400/50 text-white font-bold text-sm sm:text-base placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-400">
            </div>
            <div id="lobby-avatar-wrap" class="space-y-2 pt-1">
              <div class="flex items-center justify-between gap-2 text-xs">
                <span id="lobby-avatar-picker-title" class="font-semibold text-slate-300">Lencana Pemain</span>
                <span id="lobby-avatar-selected-label" class="font-bold text-amber-300">Elang Emas</span>
              </div>
              <div id="lobby-avatar-grid" role="group" aria-label="Pilih Lencana atau Warna Layar Kapal" class="grid grid-cols-6 gap-2"></div>
            </div>
            <p id="name-error" class="hidden text-rose-400 text-xs mt-1 font-medium" role="alert">Silakan masukkan nama terlebih dahulu.</p>
          </div>
        </div>

        <!-- Banner Sudah Selesai -->
        <div id="already-played-banner" class="hidden bg-[#0B1120] border border-amber-400/30 rounded-xl p-5 text-center mb-6">
          <div class="w-11 h-11 rounded-full bg-amber-400/15 text-amber-300 flex items-center justify-center mx-auto mb-2.5">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5" aria-hidden="true"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
          </div>
          <h2 class="font-bold text-base sm:text-lg text-amber-300">Kuis Terkunci (Sudah Dikerjakan)</h2>
          <p id="already-played-info" class="text-xs sm:text-sm text-slate-300 mt-1 max-w-md mx-auto"></p>
        </div>

        <!-- Aksi Utama Lobby -->
        <div class="flex flex-col sm:flex-row justify-center gap-3 max-w-xl mx-auto">
          <button id="btn-start-quiz" type="button" onclick="handleLobbyStartClick()" disabled
            class="flex-1 bg-slate-800/80 text-slate-400 font-bold text-sm sm:text-base py-3.5 px-6 rounded-xl border border-slate-700 cursor-not-allowed inline-flex items-center justify-center gap-2 whitespace-nowrap">
            Menunggu Admin...
          </button>
          <button id="btn-lobby-leaderboard" type="button" onclick="playPopClickFx(); showLeaderboardFromLobby()"
            class="hidden arcade-btn bg-[#0B1120] hover:bg-slate-800 text-slate-100 font-semibold text-sm sm:text-base py-3.5 px-5 rounded-xl border border-[#23304C] cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4 text-amber-400" aria-hidden="true"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>
            <span>Lihat Leaderboard</span>
          </button>
        </div>
      </div>
    </section>

    <!-- 1B. GALERI KELAS SELESAI -->
    <section id="screen-gallery" aria-label="Galeri Kelas Selesai" class="hidden surface-card rounded-2xl p-5 sm:p-8 shadow-xl space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#23304C] pb-5">
        <div class="space-y-1">
          <div class="text-xs font-semibold text-amber-300">Arsip &amp; Riwayat Sesi Kelas</div>
          <h2 id="gallery-screen-title" class="text-xl sm:text-2xl font-extrabold text-white">Galeri Kelas Selesai (0)</h2>
          <p class="text-xs sm:text-sm text-slate-400">Pilih mode tampilan Galeri (grid kartu) atau Kotak Memanjang untuk melihat hasil kelas yang sudah selesai.</p>
        </div>
        <button type="button" onclick="playPopClickFx(); showScreen('lobby'); updateLobbyUI();" class="arcade-btn bg-[#0B1120] hover:bg-slate-800 text-slate-100 border border-[#23304C] font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl cursor-pointer whitespace-nowrap self-start sm:self-auto">
          ← Kembali ke Beranda
        </button>
      </div>

      <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <input id="gallery-search-input" type="text" oninput="renderGalleryScreen()" placeholder="Cari kode kelas, mode, atau nama juara..." class="flex-1 max-w-md px-4 py-2.5 rounded-xl bg-[#0B1120] border border-[#23304C] text-white text-xs sm:text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400">
        <div role="group" aria-label="Mode Tampilan Galeri" class="inline-flex items-center gap-1 p-1 bg-[#0B1120] border border-[#23304C] rounded-xl self-start sm:self-auto">
          <button id="btn-gallery-mode-grid" type="button" onclick="playPopClickFx(); setGalleryLayoutMode('gallery')" class="px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer bg-amber-400 text-slate-950">Grid Galeri</button>
          <button id="btn-gallery-mode-wide" type="button" onclick="playPopClickFx(); setGalleryLayoutMode('wide')" class="px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer text-slate-300 hover:text-white">Kotak Memanjang</button>
        </div>
      </div>

      <div id="gallery-empty-state" class="hidden bg-[#0B1120] border border-[#23304C] rounded-2xl p-8 text-center space-y-2">
        <h3 class="text-base font-bold text-white">Belum Ada Kelas yang Selesai</h3>
        <p class="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">Setiap sesi kuis yang diakhiri Admin akan otomatis tersimpan di galeri ini.</p>
      </div>
      <div id="gallery-cards-grid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"></div>
    </section>

    <!-- 2. WAITING ROOM -->
    <section id="screen-waiting" aria-label="Ruang Tunggu" class="hidden relative surface-card border border-amber-400/35 rounded-2xl p-6 sm:p-9 shadow-xl text-center">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[#23304C] pb-4 mb-6 text-left">
        <div class="flex flex-wrap items-center gap-2 text-xs text-slate-300 font-mono-num">
          <span id="waiting-mode-badge" class="font-bold text-amber-300">Ruang Tunggu · Mode Live</span>
          <span class="text-slate-600" aria-hidden="true">·</span>
          <span id="waiting-room-badge" class="text-sky-300 font-bold">Umum</span>
          <span class="text-slate-600 hidden sm:inline" aria-hidden="true">·</span>
          <span id="waiting-gameplay-label" class="hidden sm:inline text-slate-300">Kuis Klasik Serentak</span>
        </div>
        <div class="flex items-center gap-2">
          <button id="btn-waiting-live-lb" type="button" onclick="playPopClickFx(); openLiveLeaderboardModal()" class="hidden arcade-btn px-3 py-2 rounded-lg bg-[#0B1120] border border-[#23304C] text-xs font-bold text-amber-300 hover:bg-slate-800 cursor-pointer">
            Klasemen
          </button>
          <button type="button" onclick="toggleMute()" data-mute-btn="true" aria-label="Bisukan suara efek" title="Bisukan suara efek"
            class="arcade-btn p-2 rounded-lg bg-[#0B1120] border border-[#23304C] text-slate-200 hover:bg-slate-800 cursor-pointer">
          </button>
        </div>
      </div>
      <div id="waiting-icon-box" class="w-14 h-14 rounded-2xl bg-amber-400/15 border border-amber-400/30 text-amber-300 flex items-center justify-center mx-auto mb-4">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" class="w-9 h-9">
          <circle cx="12" cy="12" r="7" stroke="currentColor" stroke-width="1.6" class="anim-radar-ping"/>
          <circle cx="12" cy="12" r="7.5" stroke="currentColor" stroke-opacity="0.3" stroke-width="1.5"/>
          <circle cx="12" cy="12" r="3.2" fill="currentColor"/>
        </svg>
      </div>
      <h2 id="waiting-heading" class="text-xl sm:text-3xl font-extrabold text-white mb-2">Menunggu Admin Memulai Sesi Live</h2>
      <p id="waiting-desc" class="text-slate-400 text-xs sm:text-sm max-w-lg mx-auto mb-6 leading-relaxed">
        Tetap buka halaman ini. Layar pertanyaan akan terbuka secara serentak untuk seluruh peserta segera setelah Admin menekan tombol <strong class="text-amber-300">Mulai Live Sekarang</strong>.
      </p>
      <div class="max-w-lg mx-auto mb-3 bg-[#0B1120] border border-[#23304C] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-left text-xs">
        <div class="flex items-center gap-2.5 min-w-0">
          <span id="waiting-my-avatar" class="shrink-0"></span>
          <div class="min-w-0">
            <div class="text-[11px] text-slate-400">Identitas Kamu</div>
            <div id="waiting-my-name" class="font-bold text-white truncate">Peserta</div>
          </div>
        </div>
        <span id="waiting-status-tag" class="font-mono-num text-[11px] font-bold text-emerald-400">Siap Mulai Serentak</span>
      </div>
      <div id="waiting-reactions-bar" class="max-w-lg mx-auto mb-4 flex flex-wrap items-center justify-center gap-1.5">
        <span class="text-[11px] text-slate-400 mr-1">Sapa peserta lain:</span>
        <div id="waiting-reactions-list" class="flex flex-wrap items-center justify-center gap-1.5"></div>
      </div>
      <div id="waiting-timer-banner" class="hidden max-w-lg mx-auto mb-4 bg-amber-400/10 border border-amber-400/30 rounded-xl px-4 py-2.5 flex items-center justify-center gap-2 text-xs font-bold text-amber-200 font-mono-num">
        <span id="waiting-timer-text">Durasi Kuis: 0 Menit</span>
      </div>
      <div class="bg-[#0B1120] border border-[#23304C] rounded-xl p-4 sm:p-5 max-w-lg mx-auto mb-6 text-left">
        <div class="flex items-center justify-between text-xs font-semibold text-slate-400 mb-3">
          <span>Peserta Standby di Ruang Tunggu</span>
          <span id="waiting-count-badge" class="font-mono-num text-emerald-400 font-bold">0 Bergabung</span>
        </div>
        <div id="waiting-players-list" class="flex flex-wrap gap-2 max-h-52 overflow-y-auto"></div>
      </div>
      <button type="button" onclick="playPopClickFx(); leaveWaitingRoom()" class="inline-flex items-center gap-1.5 text-xs sm:text-sm text-slate-400 hover:text-white underline py-2 px-4 cursor-pointer">
        Ganti Nama / Keluar Ruang Tunggu
      </button>
    </section>

    <!-- PRE-QUIZ 3-2-1 COUNTDOWN OVERLAY -->
    <div id="pre-countdown-overlay" role="status" aria-live="assertive" class="hidden fixed inset-0 bg-slate-950/85 backdrop-blur-sm z-50 flex flex-col items-center justify-center p-6 text-center">
      <div class="text-xs font-bold uppercase tracking-widest text-amber-300 mb-3">Bersiap Memulai Kuis</div>
      <div id="pre-countdown-number" class="anim-countdown-pop w-28 h-28 rounded-3xl bg-amber-400 text-slate-950 font-mono-num font-extrabold text-6xl flex items-center justify-center arcade-btn-amber">3</div>
      <button type="button" onclick="skipPreCountdown()" class="mt-6 text-xs text-slate-400 hover:text-white underline cursor-pointer">
        Lewati Hitung Mundur
      </button>
    </div>

    <!-- 3. QUIZ SCREEN -->
    <section id="screen-quiz" aria-label="Arena Kuis" class="hidden space-y-3 sm:space-y-4">
      <div class="surface-card rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2 text-xs sm:text-sm text-slate-300 min-w-0">
          <span id="quiz-progress-text" class="font-mono-num font-bold text-white shrink-0">1 / 30</span>
          <span class="text-slate-600" aria-hidden="true">·</span>
          <span id="quiz-category-badge" class="font-semibold text-amber-300 truncate">Kategori</span>
          <span class="text-slate-600 hidden sm:inline" aria-hidden="true">·</span>
          <span id="quiz-type-badge" class="text-slate-400 hidden sm:inline">Pilihan Ganda</span>
        </div>

        <div class="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0">
          <div id="survival-hearts-hud" class="hidden inline-flex items-center gap-1 rounded-lg bg-[#0B1120] border border-rose-400/40 px-2.5 py-1 text-xs font-extrabold text-rose-300" aria-label="Sisa nyawa hati"></div>
          <div id="quiz-fever-badge" class="hidden inline-flex items-center gap-1 rounded-lg bg-amber-400/20 border border-amber-400/55 px-2.5 py-1 text-xs font-extrabold text-amber-200 anim-fever-pulse"></div>
          <div id="quiz-active-buffs" class="hidden flex items-center gap-2 text-xs font-bold"></div>
          <div id="quiz-timer-box" class="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold font-mono-num text-slate-300">
            <svg id="quiz-hourglass-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true" class="w-4 h-4 text-amber-300 anim-hourglass-flip">
              <path d="M6 3h12M6 21h12" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
              <path d="M7.5 3v3.8c0 2.1 1.6 3.7 3.7 4.7l.8.5.8-.5c2.1-1 3.7-2.6 3.7-4.7V3" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>
              <path d="M7.5 21v-3.8c0-2.1 1.6-3.7 3.7-4.7l.8-.5.8.5c2.1 1 3.7 2.6 3.7 4.7V21" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>
              <path d="M9.3 6.2h5.4c-.3 1.4-1.4 2.5-2.7 3.1-1.3-.6-2.4-1.7-2.7-3.1Z" fill="currentColor" fill-opacity="0.45"/>
              <circle cx="12" cy="13.5" r="0.95" fill="currentColor" class="anim-sand-drop"/>
              <path d="M8.8 19.5c.8-1.4 2-2.2 3.2-2.2s2.4.8 3.2 2.2H8.8Z" fill="currentColor" fill-opacity="0.85"/>
            </svg>
            <span id="timer-text" class="text-white">25d</span>
          </div>
          <div class="relative inline-flex items-center gap-1.5 bg-[#0B1120] border border-[#23304C] px-3 py-1 rounded-lg">
            <svg viewBox="0 0 24 24" fill="currentColor" class="w-3.5 h-3.5 text-amber-400" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
            <span id="current-score" class="font-mono-num font-extrabold text-sm sm:text-base text-white">0</span>
            <span id="score-pop-burst" class="hidden pointer-events-none absolute -top-2 right-1 text-[11px] font-mono-num font-extrabold text-emerald-400 whitespace-nowrap anim-score-pop">+0</span>
          </div>
          <button id="btn-quiz-live-lb" type="button" onclick="playPopClickFx(); openLiveLeaderboardModal()" title="Klasemen Sementara"
            class="hidden arcade-btn px-2.5 py-1.5 rounded-lg bg-[#0B1120] border border-[#23304C] text-xs font-bold text-amber-300 hover:bg-slate-800 cursor-pointer">
            Klasemen
          </button>
          <button type="button" onclick="toggleMute()" data-mute-btn="true" aria-label="Bisukan suara efek" title="Bisukan suara efek"
            class="arcade-btn p-2 rounded-lg bg-[#0B1120] border border-[#23304C] text-slate-300 hover:text-white cursor-pointer">
          </button>
        </div>
      </div>

      <div class="w-full bg-[#0B1120] border border-[#23304C] h-2 rounded-full overflow-hidden">
        <div id="timer-bar" class="h-full bg-emerald-400 transition-all duration-1000 ease-linear" style="width:100%"></div>
      </div>

      <!-- Roadmap Peta Pelayaran Harta Karun (Tampil di Mode Voyage) -->
      <div id="voyage-roadmap-box" class="hidden surface-card rounded-xl p-3.5 sm:px-4 space-y-2.5"></div>

      <!-- HUD Boss Raid Nusantara -->
      <div id="boss-raid-hud" class="hidden rounded-2xl border-2 border-rose-500/45 bg-gradient-to-br from-rose-950/55 via-[#131C31] to-[#0B1120] p-4 shadow-xl space-y-2.5"></div>

      <!-- Banner Ronde Blitz & Mode Serentak -->
      <div id="quiz-blitz-banner" class="hidden rounded-xl border border-amber-400/55 bg-gradient-to-r from-amber-500/20 via-rose-500/15 to-amber-500/20 px-4 py-2.5 flex items-center justify-between gap-2 text-xs text-amber-100">
        <span class="font-extrabold inline-flex items-center gap-1.5 text-amber-300">RONDE BLITZ CEPAT! · Poin 2x lipat &amp; waktu dipercepat!</span>
        <span class="font-mono-num font-black px-2 py-0.5 rounded bg-amber-400 text-slate-950 shrink-0">2X SKOR</span>
      </div>
      <div id="quiz-host-paced-banner" class="hidden rounded-xl border border-sky-400/45 bg-sky-500/15 px-4 py-2.5 flex items-center justify-between gap-2 text-xs text-sky-100">
        <span class="font-bold">Mode Serentak Dikontrol Host · Soal disinkronkan langsung oleh Admin</span>
        <span id="quiz-host-paced-phase" class="font-mono-num font-extrabold text-sky-300 shrink-0">Menjawab</span>
      </div>

      <!-- Banner Debuff Puting Beliung -->
      <div id="tornado-banner" role="alert" class="hidden bg-rose-950/90 border border-rose-400/60 rounded-xl px-4 py-2.5 flex items-center justify-between gap-2 text-xs text-rose-100 shadow-lg">
        <span id="tornado-banner-text" class="font-bold">Angin Puting Beliung mengguncang kapal!</span>
        <span id="tornado-countdown-badge" class="font-mono-num font-extrabold px-2 py-0.5 rounded bg-rose-400 text-slate-950 shrink-0">5d</span>
      </div>

      <!-- Dek Arsenal Buff & Debuff (Menonjol & Bertema Pelayaran) -->
      <div id="quiz-gamification-bar" class="rounded-2xl border-2 border-[#23304C] bg-[#131C31] p-3.5 sm:p-4 space-y-3 shadow-lg">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div class="space-y-1.5 min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span id="quiz-arsenal-title" class="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-white">Arsenal Buff &amp; Debuff</span>
              <span id="quiz-streak-box" class="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400">
                <span class="text-slate-600" aria-hidden="true">·</span>
                <span id="streak-counter-badge" class="inline-flex items-center gap-1 font-extrabold text-amber-300 shrink-0 font-mono-num">
                  <svg id="streak-flame-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true" class="w-4 h-4 text-slate-500">
                    <path d="M12 2.5c2 3 4.8 5.4 4.8 9.2a4.8 4.8 0 1 1-9.6 0c0-1.9.7-3.4 1.6-4.7.3 1.1 1 1.8 1.9 2.1C10.5 6.8 11 4.5 12 2.5Z" fill="currentColor" fill-opacity="0.25" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
                    <path d="M12 11.2c1 1.3 1.7 2.4 1.7 3.7a1.7 1.7 0 1 1-3.4 0c0-.9.4-1.8 1.7-3.7Z" fill="currentColor"/>
                  </svg>
                  <span id="streak-counter-text">Streak 0/8</span>
                </span>
                <span id="streak-combo-label" class="hidden font-mono-num font-extrabold text-xs text-emerald-400"></span>
              </span>
            </div>
            <div id="quiz-streak-progress-wrap" class="flex flex-col sm:flex-row sm:items-center gap-2">
              <div id="streak-segments" class="grid gap-1 w-full sm:w-44 shrink-0" aria-hidden="true"></div>
              <span id="streak-rule-label" class="text-[11px] text-slate-300">Item tiap 8 benar · Drop Debuff di soal #10, #15, #20, #30</span>
            </div>
            <div id="quiz-streak-disabled-note" class="hidden text-[11px] text-slate-300 font-medium"></div>
          </div>
          <div id="quiz-arsenal-status" class="shrink-0 text-xs font-bold text-slate-400">0/2 Slot Terisi</div>
        </div>

        <div id="powerup-slots-container" class="grid grid-cols-1 sm:grid-cols-2 gap-3"></div>
      </div>

      <!-- Kartu Pertanyaan -->
      <div id="quiz-card" class="relative surface-card rounded-2xl p-5 sm:p-8 shadow-xl overflow-hidden">
        <div id="quiz-card-active-buffs" class="hidden mb-4 flex flex-wrap items-center gap-2.5"></div>
        <div id="freeze-overlay" role="alert" class="hidden absolute inset-0 z-30 bg-sky-950/95 backdrop-blur-sm flex flex-col items-center justify-center text-center p-6 border border-sky-400/40 rounded-2xl">
          <div class="w-14 h-14 rounded-2xl bg-sky-400/20 text-sky-300 flex items-center justify-center mb-3 animate-bounce">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-8 h-8" aria-hidden="true"><line x1="2" x2="22" y1="12" y2="12"/><line x1="12" x2="12" y1="2" y2="22"/><path d="m20 16-4-4 4-4"/><path d="m4 8 4 4-4 4"/><path d="m16 4-4 4-4-4"/><path d="m8 20 4-4 4 4"/></svg>
          </div>
          <h3 id="freeze-overlay-title" class="text-xl sm:text-2xl font-extrabold text-sky-200 mb-1">Layarmu Dibekukan!</h3>
          <p id="freeze-attacker-info" class="text-xs sm:text-sm text-sky-100/90 max-w-sm mb-3"></p>
          <div id="freeze-countdown-text" class="bg-sky-300 text-slate-950 font-extrabold px-4 py-1.5 rounded-lg text-xs sm:text-sm font-mono-num">Mencair dalam 4 detik...</div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs text-slate-400">
          <div class="flex items-center gap-2">
            <span id="quiz-type-badge-mobile" class="sm:hidden">Pilihan Ganda</span>
            <span id="quiz-kbd-hint" class="hidden sm:inline text-[11px] text-slate-500">Pintasan keyboard: tekan 1–4 / A–D</span>
          </div>
          <button id="btn-quiz-hint" type="button" onclick="revealQuestionHint()" class="hidden arcade-btn inline-flex items-center gap-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/45 px-2.5 py-1 text-xs font-extrabold text-sky-200 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">
            <span>Petunjuk (<span id="quiz-hints-left" class="font-mono-num">2</span>)</span>
          </button>
        </div>

        <div id="quiz-hint-drawer" class="hidden mb-4 rounded-xl border border-sky-400/40 bg-sky-500/10 px-3.5 py-2.5 text-xs text-sky-100"></div>

        <!-- Panel Taruhan Poin (Opsional di Ronde Taruhan) -->
        <div id="quiz-wager-picker" class="hidden mb-5 rounded-xl border-2 border-amber-400/50 bg-amber-400/10 p-3.5 sm:p-4 space-y-2.5"></div>

        <h2 id="question-text" class="text-lg sm:text-2xl font-bold leading-snug text-white mb-5"></h2>

        <!-- Opsional Gambar Soal -->
        <div id="quiz-image-wrap" class="hidden mb-5">
          <button id="quiz-image-box" type="button" onclick="openQuizImageZoom()" aria-label="Perbesar ilustrasi soal" class="group relative w-full rounded-xl overflow-hidden border border-[#23304C] hover:border-sky-400/60 bg-[#0B1120] max-h-60 flex items-center justify-center cursor-zoom-in transition">
            <img id="quiz-image-el" alt="Ilustrasi soal" referrerpolicy="no-referrer" onerror="if(window.handleQuizImageError)window.handleQuizImageError()" class="max-h-60 w-auto object-contain mx-auto">
            <span class="absolute bottom-2 right-2 px-2 py-1 rounded-md bg-slate-950/85 border border-slate-700 text-[11px] font-bold text-slate-200 opacity-85 group-hover:opacity-100">
              Perbesar
            </span>
          </button>
          <div id="quiz-image-fallback" class="hidden rounded-xl border border-dashed border-[#23304C] bg-[#0B1120] p-4 flex items-center justify-center gap-2 text-xs text-slate-400">
            <span>Gambar soal gagal dimuat dari tautan eksternal.</span>
          </div>
        </div>

        <div id="options-container" class="space-y-2.5"></div>

        <div id="submit-complex-container" class="mt-5 hidden">
          <button id="btn-submit-complex" type="button" onclick="submitComplexAnswer()" class="arcade-btn-amber w-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold py-3.5 rounded-xl cursor-pointer">
            Kirim Jawaban
          </button>
        </div>

        <div id="quiz-host-paced-waiting-card" class="hidden mt-5 rounded-xl bg-sky-500/15 border border-sky-400/50 p-4 flex items-center gap-3 text-xs sm:text-sm text-sky-100">
          <div>
            <div class="font-extrabold text-white">Jawabanmu sudah terkunci!</div>
            <p class="text-xs text-sky-200/90 mt-0.5">Menunggu Host / Admin membuka pembahasan dan nilai untuk seluruh peserta...</p>
          </div>
        </div>
      </div>

      <!-- Mode Penonton Survival Battle Royale -->
      <div id="survival-spectator-overlay" class="hidden rounded-2xl border-2 border-rose-500/50 bg-gradient-to-b from-rose-950/60 to-[#131C31] p-5 sm:p-6 text-center space-y-4">
        <div class="text-xs font-extrabold uppercase tracking-wider text-rose-300">Tereliminasi · Mode Penonton Survival</div>
        <h3 id="spectator-title" class="text-xl sm:text-2xl font-extrabold text-white">Nyawamu Habis!</h3>
        <p id="spectator-desc" class="text-xs sm:text-sm text-slate-300 max-w-md mx-auto">Skor akhirmu sudah diamankan. Kamu tetap bisa menyemangati peserta yang bertahan atau langsung melihat papan peringkat.</p>
        <div class="flex flex-wrap items-center justify-center gap-2.5">
          <button type="button" onclick="openLiveLeaderboardModal()" class="arcade-btn bg-[#0B1120] hover:bg-slate-800 border border-[#23304C] text-amber-300 font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer">Pantau Klasemen Live</button>
          <button type="button" onclick="finishQuiz()" class="arcade-btn-amber bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs px-4 py-2.5 rounded-xl cursor-pointer">Lihat Papan Peringkat</button>
        </div>
      </div>

      <!-- Bilah Reaksi & Sorakan Langsung -->
      <div id="quiz-live-reaction-bar" class="surface-card rounded-xl px-3.5 py-2.5 space-y-2">
        <div id="quiz-live-reaction-stream" class="hidden flex flex-wrap gap-1.5"></div>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-[11px] font-bold text-slate-400">Sorakan Live:</span>
          <div class="flex flex-wrap items-center gap-1.5">
            <button type="button" onclick="sendLiveReaction('cheer')" class="arcade-btn px-2.5 py-1 rounded-lg bg-[#0B1120] hover:bg-slate-800 border border-[#23304C] text-[11px] font-bold text-emerald-300 cursor-pointer">Semangat!</button>
            <button type="button" onclick="sendLiveReaction('fire')" class="arcade-btn px-2.5 py-1 rounded-lg bg-[#0B1120] hover:bg-slate-800 border border-[#23304C] text-[11px] font-bold text-amber-300 cursor-pointer">Panas!</button>
            <button type="button" onclick="sendLiveReaction('clap')" class="arcade-btn px-2.5 py-1 rounded-lg bg-[#0B1120] hover:bg-slate-800 border border-[#23304C] text-[11px] font-bold text-sky-300 cursor-pointer">Keren!</button>
            <button type="button" onclick="sendLiveReaction('shock')" class="arcade-btn px-2.5 py-1 rounded-lg bg-[#0B1120] hover:bg-slate-800 border border-[#23304C] text-[11px] font-bold text-fuchsia-300 cursor-pointer">Gokil!</button>
            <button type="button" onclick="sendLiveReaction('boss_alert')" class="arcade-btn px-2.5 py-1 rounded-lg bg-[#0B1120] hover:bg-slate-800 border border-[#23304C] text-[11px] font-bold text-rose-300 cursor-pointer">Serang!</button>
          </div>
        </div>
      </div>

      <!-- Popup Feedback & Pembahasan di Tengah Layar -->
      <div id="feedback-box" role="dialog" aria-modal="true" aria-labelledby="feedback-title" class="hidden fixed inset-0 z-40 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
        <div id="feedback-card" class="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-[#131C31] rounded-2xl border shadow-2xl">
          <div id="feedback-inner" class="p-5 sm:p-6">
            <div class="flex items-center justify-between gap-3 mb-2.5">
              <div class="flex items-center gap-2.5 min-w-0">
                <div id="feedback-icon" class="w-7 h-7 rounded-full flex items-center justify-center shrink-0"></div>
                <h3 id="feedback-title" class="font-extrabold text-sm sm:text-base"></h3>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <span id="feedback-speed-badge" class="hidden px-2 py-0.5 rounded text-[11px] font-extrabold border"></span>
                <span id="feedback-points" class="font-mono-num font-bold text-xs sm:text-sm text-amber-300 shrink-0"></span>
              </div>
            </div>
            <div id="feedback-mechanics-badges" class="hidden mb-3 flex flex-wrap gap-2 text-xs font-bold"></div>
            <p id="feedback-explanation" class="text-xs sm:text-sm text-slate-200 leading-relaxed"></p>
            <div id="feedback-host-paced-wait" class="hidden mt-5 rounded-xl bg-[#0B1120] border border-[#23304C] py-3 px-4 text-center text-xs font-bold text-sky-300">
              Menunggu Host melanjutkan ke soal berikutnya...
            </div>
            <button id="btn-next-question" type="button" onclick="playPopClickFx(); nextQuestion()" class="arcade-btn mt-5 w-full bg-white hover:bg-slate-200 text-slate-950 font-extrabold text-sm sm:text-base py-3 rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer">
              Lanjut Soal Berikutnya
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- 4. LEADERBOARD -->
    <section id="screen-leaderboard" aria-label="Papan Peringkat" class="hidden relative surface-card rounded-2xl p-5 sm:p-9 shadow-xl overflow-hidden">
      <div id="confetti-container" aria-hidden="true" class="hidden pointer-events-none absolute inset-x-0 top-0 h-28 overflow-hidden"></div>

      <div class="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#23304C] pb-5 mb-6">
        <div class="flex items-center gap-3">
          <div class="w-11 h-11 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 arcade-btn-amber">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-6 h-6" aria-hidden="true"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>
          </div>
          <div>
            <h2 class="text-xl sm:text-2xl font-extrabold text-white">Papan Peringkat</h2>
            <p class="text-xs sm:text-sm text-slate-400">Klasemen skor tertinggi seluruh peserta secara real-time</p>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button id="btn-replay-quiz" type="button" onclick="playPopClickFx(); replayQuizFromLeaderboard()" class="hidden arcade-btn-amber bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs px-3.5 py-2.5 rounded-lg inline-flex items-center gap-1.5 cursor-pointer">
            Main Lagi
          </button>
          <button type="button" onclick="playPopClickFx(); manualRefreshLeaderboard()" class="arcade-btn bg-[#0B1120] hover:bg-slate-800 text-amber-300 font-bold text-xs px-3.5 py-2.5 rounded-lg border border-[#23304C] cursor-pointer">
            Refresh
          </button>
          <button type="button" onclick="playPopClickFx(); backToLobbyFromLeaderboard()" class="arcade-btn bg-[#0B1120] hover:bg-slate-800 text-white font-semibold text-xs px-3.5 py-2.5 rounded-lg border border-[#23304C] cursor-pointer">
            Beranda
          </button>
          <button type="button" onclick="toggleMute()" data-mute-btn="true" aria-label="Bisukan suara efek" title="Bisukan suara efek"
            class="arcade-btn p-2 rounded-lg bg-[#0B1120] border border-[#23304C] text-slate-200 hover:bg-slate-800 cursor-pointer">
          </button>
        </div>
      </div>

      <div id="lb-boss-outcome-banner" class="hidden relative z-10 rounded-xl border p-4 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div id="lb-boss-outcome-title" class="text-sm sm:text-base font-extrabold text-white"></div>
          <p id="lb-boss-outcome-desc" class="text-xs text-slate-300 mt-0.5"></p>
        </div>
        <div id="lb-boss-my-damage" class="font-mono-num text-sm font-extrabold text-amber-300 shrink-0"></div>
      </div>

      <div id="lb-player-summary" class="hidden relative z-10 bg-[#0B1120] border border-amber-400/35 rounded-xl p-4 sm:p-5 mb-5 space-y-4">
        <div class="flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div class="flex items-center gap-3 min-w-0">
            <span id="lb-my-avatar" class="hidden sm:inline-flex shrink-0"></span>
            <div class="min-w-0">
              <div class="text-xs text-slate-400 font-medium">Hasil Permainanmu</div>
              <div id="lb-my-name" class="text-lg sm:text-xl font-extrabold text-white mt-0.5 truncate"></div>
              <div id="lb-my-rank-info" class="hidden text-xs font-bold text-amber-300 mt-1 font-mono-num"></div>
            </div>
          </div>
          <div class="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
            <div>
              <div class="text-xs text-slate-400">Benar</div>
              <div id="lb-my-correct" class="font-mono-num text-lg sm:text-xl font-extrabold text-emerald-400">0/30</div>
            </div>
            <div class="h-8 w-px bg-[#23304C]"></div>
            <div>
              <div class="text-xs text-slate-400">Total Skor</div>
              <div id="lb-my-score" class="font-mono-num text-xl sm:text-2xl font-extrabold text-amber-400">0</div>
            </div>
            <button id="btn-download-certificate" type="button" onclick="playPopClickFx(); downloadStandaloneCertificate()" class="arcade-btn bg-sky-400 hover:bg-sky-300 text-slate-950 font-extrabold text-xs px-3.5 py-2.5 rounded-lg inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" class="w-3.5 h-3.5" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
              <span>Unduh Kartu Hasil (PNG)</span>
            </button>
          </div>
        </div>
        <div id="lb-perf-stats" class="hidden grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3 border-t border-[#23304C]/80">
          <div class="bg-[#131C31] border border-[#23304C] rounded-lg px-3 py-2 text-left">
            <div class="text-[11px] text-slate-400">Akurasi</div>
            <div id="lb-stat-accuracy" class="font-mono-num text-sm sm:text-base font-extrabold text-emerald-300">0%</div>
          </div>
          <div class="bg-[#131C31] border border-[#23304C] rounded-lg px-3 py-2 text-left">
            <div class="text-[11px] text-slate-400">Rata-rata Waktu</div>
            <div id="lb-stat-avg" class="font-mono-num text-sm sm:text-base font-extrabold text-sky-300">0 dtk</div>
          </div>
          <div class="bg-[#131C31] border border-[#23304C] rounded-lg px-3 py-2 text-left">
            <div class="text-[11px] text-slate-400">Tercepat</div>
            <div id="lb-stat-fastest" class="font-mono-num text-sm sm:text-base font-extrabold text-amber-300">-</div>
          </div>
          <div class="bg-[#131C31] border border-[#23304C] rounded-lg px-3 py-2 text-left">
            <div class="text-[11px] text-slate-400">Streak Terbaik</div>
            <div id="lb-stat-streak" class="font-mono-num text-sm sm:text-base font-extrabold text-purple-300">0x</div>
          </div>
        </div>
      </div>

      <div id="lb-podium" class="hidden relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-5 items-end"></div>

      <div id="lb-standings-tabs" class="hidden relative z-10 inline-flex items-center gap-1 p-1 bg-[#0B1120] border border-[#23304C] rounded-xl mb-3">
        <button id="lb-tab-individual" type="button" onclick="switchLeaderboardTab('individual')" class="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer bg-amber-400 text-slate-950">Individu</button>
        <button id="lb-tab-team" type="button" onclick="switchLeaderboardTab('team')" class="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer text-slate-300 hover:text-white">Tim / Kru</button>
      </div>

      <div class="relative z-10 bg-[#0B1120] border border-[#23304C] rounded-xl overflow-hidden mb-7">
        <div id="leaderboard-table-head" class="grid grid-cols-12 px-4 py-3 text-xs font-semibold text-slate-400 border-b border-[#23304C]">
          <div class="col-span-2 text-center">Rank</div>
          <div class="col-span-5">Nama Pemain</div>
          <div class="col-span-2 text-center">Benar</div>
          <div class="col-span-3 text-right">Skor</div>
        </div>
        <div id="leaderboard-list" class="divide-y divide-[#23304C]/70 max-h-80 overflow-y-auto"></div>
      </div>

      <div id="review-section" class="hidden relative z-10">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <h3 class="text-base sm:text-lg font-extrabold text-white">Kunci Jawaban &amp; Pembahasan</h3>
          <div role="tablist" aria-label="Filter Pembahasan" class="inline-flex items-center gap-1 p-1 bg-[#0B1120] border border-[#23304C] rounded-xl w-fit">
            <button id="btn-review-all" type="button" role="tab" aria-selected="true" onclick="setReviewFilter('all')" class="px-3 py-1 rounded-lg text-xs font-bold cursor-pointer bg-amber-400 text-slate-950">Semua (0)</button>
            <button id="btn-review-wrong" type="button" role="tab" aria-selected="false" onclick="setReviewFilter('wrong')" class="px-3 py-1 rounded-lg text-xs font-bold cursor-pointer text-slate-300 hover:text-white">Salah Saja (0)</button>
          </div>
        </div>
        <div id="review-list" class="space-y-2.5 max-h-96 overflow-y-auto pr-1"></div>
      </div>
    </section>

    <!-- 5. ADMIN DASHBOARD (5 Tabs) -->
    <section id="screen-admin" aria-label="Dashboard Admin" class="hidden surface-card rounded-2xl p-5 sm:p-8 shadow-xl">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#23304C] pb-5 mb-5">
        <div>
          <div class="flex flex-wrap items-center gap-2 mb-1.5">
            <span class="text-xs font-semibold text-amber-300">Panel Penyelenggara</span>
            <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/30 text-sky-300 text-xs font-mono-num font-bold">
              Ruang Aktif: <span id="admin-room-badge">Umum (Default)</span>
            </span>
          </div>
          <h2 class="text-xl sm:text-2xl font-extrabold text-white">Kontrol Sesi &amp; Statistik Kuis</h2>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" onclick="playPopClickFx(); openAdminProjector()" class="arcade-btn bg-sky-400 hover:bg-sky-300 text-slate-950 font-extrabold text-xs sm:text-sm py-2.5 px-3.5 rounded-lg inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
            Mode Proyektor
          </button>
          <button type="button" onclick="playPopClickFx(); exportScoresCsv()" class="arcade-btn bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm py-2.5 px-4 rounded-lg cursor-pointer whitespace-nowrap">
            Unduh CSV
          </button>
          <button type="button" onclick="playPopClickFx(); closeAdminDashboard()" class="arcade-btn bg-[#0B1120] hover:bg-slate-800 text-white font-semibold text-xs sm:text-sm py-2.5 px-4 rounded-lg border border-[#23304C] cursor-pointer whitespace-nowrap">
            Tutup
          </button>
        </div>
      </div>

      <!-- 5 Tabs -->
      <div role="tablist" aria-label="Menu Admin" class="flex flex-nowrap overflow-x-auto sm:flex-wrap gap-1.5 p-1 bg-[#0B1120] border border-[#23304C] rounded-xl mb-6">
        <button id="admin-tab-session" type="button" role="tab" aria-selected="true" onclick="switchAdminTab('session')" class="px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap bg-amber-400 text-slate-950">Kontrol Sesi</button>
        <button id="admin-tab-gamification" type="button" role="tab" aria-selected="false" onclick="switchAdminTab('gamification')" class="px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap text-slate-300 hover:text-white">Gamifikasi</button>
        <button id="admin-tab-settings" type="button" role="tab" aria-selected="false" onclick="switchAdminTab('settings')" class="px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap text-slate-300 hover:text-white">Pengaturan &amp; Tampilan</button>
        <button id="admin-tab-stats" type="button" role="tab" aria-selected="false" onclick="switchAdminTab('stats')" class="px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap text-slate-300 hover:text-white">Statistik &amp; Peserta (0)</button>
        <button id="admin-tab-questions" type="button" role="tab" aria-selected="false" onclick="switchAdminTab('questions')" class="px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap text-slate-300 hover:text-white">Bank Soal (30)</button>
      </div>

      <!-- TAB 1: KONTROL SESI -->
      <div id="admin-panel-session" class="space-y-5">
        <!-- LANGKAH 1: KODE RUANGAN (PRIORITAS PERTAMA) -->
        <div id="admin-room-step-card" class="bg-[#0B1120] border border-sky-400/50 rounded-xl p-5">
          <div class="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div class="flex items-center gap-2">
              <span class="px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 font-mono-num text-[11px] font-extrabold">LANGKAH 1</span>
              <h3 class="text-base font-bold text-white">Atur &amp; Konfirmasi Kode Ruangan</h3>
            </div>
            <span id="admin-room-status-pill" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-bold">Konfirmasi Ruang Dulu</span>
          </div>

          <div class="bg-[#131C31] border border-[#23304C] rounded-lg px-4 py-3 mb-4 flex flex-wrap items-center justify-between gap-2">
            <div class="text-xs text-slate-300">
              Kamu sedang berada di kode ruang:
              <strong id="admin-current-room-display" class="font-mono-num text-sky-300 text-sm ml-1">UMUM (Default)</strong>
              <span id="admin-room-draft-hint" class="hidden ml-2 text-amber-300 font-semibold"></span>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <button type="button" onclick="playPopClickFx(); openAdminQrModal()" class="bg-amber-400/15 hover:bg-amber-400/25 text-amber-300 border border-amber-400/35 font-bold text-xs px-3 py-1.5 rounded-lg cursor-pointer whitespace-nowrap">QR Code</button>
              <button type="button" onclick="adminCopyRoomLink()" class="bg-[#0B1120] hover:bg-slate-800 text-slate-200 border border-[#23304C] font-bold text-xs px-3 py-1.5 rounded-lg cursor-pointer whitespace-nowrap">Salin Link Ruang</button>
            </div>
          </div>

          <p class="text-xs text-slate-400 mb-3 leading-relaxed">
            Disarankan membuat kode ruangan sendiri (mis. <code class="text-amber-300">KELAS8A</code> atau <code class="text-amber-300">IPA-PAGI</code>) agar bank soal dan leaderboard terpisah, atau klik <strong class="text-slate-200">Buat Kode Acak</strong> untuk generate default. Kosongkan jika ingin tetap memakai Ruang Umum.
          </p>

          <div class="flex flex-wrap gap-2">
            <input id="admin-room-input" type="text" maxlength="20" oninput="onAdminRoomInputChange()" placeholder="Ketik kode buatan sendiri (Kosong = Umum)" class="flex-1 min-w-[200px] px-3.5 py-2.5 rounded-lg bg-[#131C31] border border-[#23304C] text-white font-mono-num font-bold text-xs uppercase">
            <button type="button" onclick="generateAdminRoomCode()" class="bg-[#131C31] hover:bg-slate-800 text-amber-300 border border-[#23304C] font-bold text-xs px-3.5 py-2.5 rounded-lg cursor-pointer whitespace-nowrap">Buat Kode Acak</button>
            <button id="btn-confirm-room-step" type="button" onclick="adminConfirmRoomStep()" class="arcade-btn bg-sky-400 hover:bg-sky-300 text-slate-950 font-extrabold text-xs px-4 py-2.5 rounded-lg cursor-pointer whitespace-nowrap">Konfirmasi Ruang Ini</button>
          </div>
        </div>

        <!-- LANGKAH 2: MODE PELAKSANAAN -->
        <div class="bg-[#0B1120] border border-[#23304C] rounded-xl p-5">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-1">
            <div class="flex items-center gap-2">
              <span class="px-2 py-0.5 rounded bg-amber-400/20 text-amber-300 font-mono-num text-[11px] font-extrabold">LANGKAH 2</span>
              <h3 class="text-base font-bold text-white">Mode Pelaksanaan (Bebas vs Live Bareng)</h3>
            </div>
            <span id="admin-mode-step-lock-tag" class="text-[11px] font-bold text-amber-300">Selesaikan Langkah 1 dulu</span>
          </div>
          <p class="text-xs text-slate-400 mb-4 leading-relaxed">
            Pilih mode di bawah (bisa bebas gonta-ganti antara Mode Bebas &amp; Mode Live selama kuis belum dimulai). Tekan <strong class="text-emerald-300">Mulai Kuis Sekarang</strong> saat konfigurasi siap agar peserta bisa mulai mengerjakan.
          </p>
          <div id="admin-mode-locked-banner" class="mb-4 bg-amber-500/10 border border-amber-400/30 rounded-lg px-4 py-2.5 text-xs text-amber-200">
            Atur atau konfirmasi kode ruangan di <strong>Langkah 1</strong> terlebih dahulu untuk membuka kontrol Mode Pelaksanaan.
          </div>
          <div id="admin-step2-timer-bar" class="mb-4 p-3.5 rounded-lg bg-[#131C31] border border-[#23304C] space-y-2.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="text-xs font-bold text-white">Durasi Sesi Kuis (Dihitung dari tombol Mulai)</span>
              <span id="admin-session-countdown-badge" class="hidden px-2.5 py-0.5 rounded bg-amber-400/15 border border-amber-400/35 text-amber-200 font-mono-num text-[11px] font-bold">Sisa: -</span>
            </div>
            <div class="flex flex-wrap items-center gap-1.5">
              <button type="button" data-step2-dur="0" onclick="adminSetDurationMinutes(0)" class="px-2.5 py-1 rounded text-[11px] font-mono-num font-bold border bg-[#0B1120] text-slate-300 border-[#23304C] cursor-pointer">Per-Soal</button>
              <button type="button" data-step2-dur="5" onclick="adminSetDurationMinutes(5)" class="px-2.5 py-1 rounded text-[11px] font-mono-num font-bold border bg-[#0B1120] text-slate-300 border-[#23304C] cursor-pointer">5m</button>
              <button type="button" data-step2-dur="10" onclick="adminSetDurationMinutes(10)" class="px-2.5 py-1 rounded text-[11px] font-mono-num font-bold border bg-[#0B1120] text-slate-300 border-[#23304C] cursor-pointer">10m</button>
              <button type="button" data-step2-dur="15" onclick="adminSetDurationMinutes(15)" class="px-2.5 py-1 rounded text-[11px] font-mono-num font-bold border bg-[#0B1120] text-slate-300 border-[#23304C] cursor-pointer">15m</button>
              <button type="button" data-step2-dur="30" onclick="adminSetDurationMinutes(30)" class="px-2.5 py-1 rounded text-[11px] font-mono-num font-bold border bg-[#0B1120] text-slate-300 border-[#23304C] cursor-pointer">30m</button>
              <button type="button" data-step2-dur="45" onclick="adminSetDurationMinutes(45)" class="px-2.5 py-1 rounded text-[11px] font-mono-num font-bold border bg-[#0B1120] text-slate-300 border-[#23304C] cursor-pointer">45m</button>
              <button type="button" data-step2-dur="60" onclick="adminSetDurationMinutes(60)" class="px-2.5 py-1 rounded text-[11px] font-mono-num font-bold border bg-[#0B1120] text-slate-300 border-[#23304C] cursor-pointer">60m</button>
              <div class="flex items-center gap-1 ml-auto">
                <input id="admin-step2-quiz-duration" type="number" min="0" max="180" value="0" class="w-14 px-2 py-1 rounded bg-[#0B1120] border border-[#23304C] text-white text-xs font-mono-num font-bold text-center">
                <button id="btn-step2-apply-duration" type="button" onclick="adminApplyStep2DurationCustom()" class="bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-[11px] px-2.5 py-1 rounded cursor-pointer">Set</button>
              </div>
            </div>
          </div>
          <div class="flex flex-wrap gap-2.5 mb-4">
            <button id="btn-mode-free" type="button" onclick="adminSetSessionMode(currentSessionMode === 'free' ? 'free' : 'free_waiting')" class="px-4 py-2.5 rounded-lg text-xs font-bold border bg-[#131C31] text-slate-200 border-[#23304C] cursor-pointer whitespace-nowrap">Mode Bebas</button>
            <button id="btn-mode-live-wait" type="button" onclick="adminSetSessionMode(currentSessionMode === 'live_started' ? 'live_started' : 'live_waiting')" class="px-4 py-2.5 rounded-lg text-xs font-bold border bg-[#131C31] text-slate-200 border-[#23304C] cursor-pointer whitespace-nowrap">Mode Live</button>
            <button id="btn-mode-live-start" type="button" onclick="adminStartConfiguredMode()" class="px-4 py-2.5 rounded-lg text-xs font-extrabold bg-emerald-400 hover:bg-emerald-300 text-slate-950 cursor-pointer whitespace-nowrap">Mulai Kuis Sekarang</button>
            <button id="btn-mode-end" type="button" onclick="adminEndSession()" class="px-4 py-2.5 rounded-lg text-xs font-extrabold bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/40 cursor-pointer whitespace-nowrap">Akhiri Sesi Kuis</button>
            <button id="btn-mode-reset" type="button" onclick="adminResetSessionMode()" class="px-4 py-2.5 rounded-lg text-xs font-bold bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 cursor-pointer whitespace-nowrap">Reset Mode</button>
          </div>
          <div id="admin-session-status-banner" class="bg-[#131C31] border border-[#23304C] rounded-lg px-4 py-3 text-xs text-slate-300"></div>
          <div id="admin-host-paced-panel" class="hidden mt-4 pt-4 border-t border-[#23304C] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div class="space-y-0.5">
              <div class="flex items-center gap-2">
                <span class="text-xs font-extrabold text-sky-300">Kontrol Host-Paced Serentak</span>
                <span id="admin-host-q-badge" class="px-2 py-0.5 rounded bg-sky-500/20 border border-sky-400/40 text-[11px] font-mono-num font-bold text-sky-200">Soal #1</span>
              </div>
              <p id="admin-host-phase-label" class="text-[11px] text-slate-400">Fase: Peserta Menjawab — Klik Buka Pembahasan setelah selesai menjawab.</p>
            </div>
            <div class="flex flex-wrap items-center gap-2 shrink-0">
              <button id="btn-host-reveal" type="button" onclick="adminRevealHostQuestion()" class="arcade-btn bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs px-3.5 py-2 rounded-lg cursor-pointer">Buka Pembahasan</button>
              <button id="btn-host-advance" type="button" onclick="adminAdvanceHostQuestion()" class="arcade-btn bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-xs px-3.5 py-2 rounded-lg cursor-pointer">Lanjut Soal Berikutnya</button>
            </div>
          </div>
        </div>

        <!-- Ruang Tunggu & Monitor Live (2 Kolom Seimbang) -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div class="bg-[#0B1120] border border-[#23304C] rounded-xl p-5">
            <div class="flex items-center justify-between gap-2 mb-3">
              <div id="admin-waiting-title" class="text-sm font-bold text-white">Peserta Standby di Ruang Tunggu (0)</div>
              <span id="admin-waiting-mode-badge" class="text-[11px] font-mono-num text-slate-400">Standby</span>
            </div>
            <div id="admin-waiting-list" class="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto pr-1"></div>
          </div>

          <div class="bg-[#0B1120] border border-[#23304C] rounded-xl p-5">
            <div class="flex items-center justify-between gap-2 mb-3">
              <h3 id="admin-active-count-title" class="text-sm font-bold text-white">Pantau Live: Sedang Mengerjakan (0)</h3>
              <span class="text-[11px] text-slate-400">Update tiap soal</span>
            </div>
            <div id="admin-active-players-list"></div>
          </div>
        </div>

        <!-- Klasemen Leaderboard Live Admin -->
        <div class="bg-[#0B1120] border border-[#23304C] rounded-xl p-5">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 id="admin-live-lb-title" class="text-sm font-bold text-white">Klasemen Leaderboard Live</h3>
            <div class="inline-flex items-center gap-1 p-1 bg-[#131C31] border border-[#23304C] rounded-lg">
              <button id="admin-lb-tab-ind" type="button" onclick="switchAdminLbTab('individual')" class="px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer bg-amber-400 text-slate-950">Individu</button>
              <button id="admin-lb-tab-team" type="button" onclick="switchAdminLbTab('team')" class="px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer text-slate-300 hover:text-white">Tim</button>
            </div>
          </div>
          <div id="admin-live-lb-list" class="max-h-56 overflow-y-auto space-y-1.5 pr-1"></div>
        </div>
      </div>

      <!-- TAB 2: GAMIFIKASI -->
      <div id="admin-panel-gamification" class="hidden space-y-5">
        <div class="bg-[#0B1120] border border-[#23304C] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <h3 class="text-base font-bold text-white">Aktifkan Fitur Gamifikasi</h3>
              <span id="admin-gamification-status-badge" class="px-2 py-0.5 rounded-md text-[11px] font-extrabold border bg-emerald-500/15 border-emerald-400/35 text-emerald-300">Aktif</span>
            </div>
            <p id="admin-gamification-status-desc" class="text-xs text-slate-400 leading-relaxed max-w-2xl">
              Pemain mendapatkan Streak kombo, Buff (Skor 2x, 50:50, Perisai), serta Debuff serangan lawan (Bekukan #1, Acak Opsi, Puting Beliung) saat kuis berlangsung.
            </p>
          </div>
          <button id="setting-gamification-enabled" type="button" role="switch" aria-checked="true" aria-label="Aktifkan Fitur Gamifikasi" onclick="adminToggleGamification()" class="arcade-btn px-4 py-2.5 rounded-lg text-xs font-extrabold border inline-flex items-center gap-2.5 cursor-pointer shrink-0 whitespace-nowrap bg-emerald-400 hover:bg-emerald-300 text-slate-950 border-emerald-300">
            <span id="admin-gamification-switch-track" class="w-8 h-4 rounded-full p-0.5 transition-colors inline-flex items-center bg-slate-950/30 justify-end">
              <span class="w-3 h-3 rounded-full bg-white shadow"></span>
            </span>
            <span id="admin-gamification-switch-text">Gamifikasi ON</span>
          </button>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div class="bg-[#0B1120] border border-[#23304C] rounded-xl p-5 space-y-3">
            <div class="flex items-center justify-between gap-2">
              <span class="text-sm font-bold text-white">Mode Gameplay (4 Mode)</span>
              <span id="admin-voyage-island-badge" class="text-[11px] font-mono-num text-sky-300 font-bold"></span>
            </div>
            <div class="grid grid-cols-2 gap-2.5">
              <button id="btn-gameplay-classic" type="button" onclick="adminSetGameplayMode('classic')" class="px-3.5 py-2.5 rounded-lg text-xs font-bold border cursor-pointer bg-amber-400 text-slate-950 border-amber-300">Kuis Klasik</button>
              <button id="btn-gameplay-voyage" type="button" onclick="adminSetGameplayMode('voyage')" class="px-3.5 py-2.5 rounded-lg text-xs font-bold border cursor-pointer bg-[#131C31] text-slate-300 border-[#23304C]">Berlayar Harta Karun</button>
              <button id="btn-gameplay-survival" type="button" onclick="adminSetGameplayMode('survival')" class="px-3.5 py-2.5 rounded-lg text-xs font-bold border cursor-pointer bg-[#131C31] text-slate-300 border-[#23304C]">Survival Battle Royale</button>
              <button id="btn-gameplay-boss_raid" type="button" onclick="adminSetGameplayMode('boss_raid')" class="px-3.5 py-2.5 rounded-lg text-xs font-bold border cursor-pointer bg-[#131C31] text-slate-300 border-[#23304C]">Boss Raid Nusantara</button>
            </div>
            <p id="admin-gameplay-gamification-note" class="text-xs text-slate-400 leading-relaxed">
              Pilih gaya bermain kelas: Kuis Klasik, Pelayaran 12 Pulau, Survival 3 Nyawa Hati, atau Co-op Boss Raid Nusantara.
            </p>
            <div id="admin-survival-lives-wrap" class="hidden pt-2 border-t border-[#23304C] space-y-2">
              <div class="flex items-center justify-between text-xs">
                <span class="font-bold text-rose-300">Jumlah Nyawa Awal (Survival)</span>
                <span id="admin-survival-lives-label" class="font-mono-num text-white font-bold">3 Hati</span>
              </div>
              <div class="flex gap-1.5">
                <button type="button" data-lives-val="1" onclick="adminSetStartingLives(1)" class="flex-1 py-1.5 rounded-lg text-xs font-mono-num font-bold border bg-[#131C31] text-slate-300 border-[#23304C] cursor-pointer">1</button>
                <button type="button" data-lives-val="2" onclick="adminSetStartingLives(2)" class="flex-1 py-1.5 rounded-lg text-xs font-mono-num font-bold border bg-[#131C31] text-slate-300 border-[#23304C] cursor-pointer">2</button>
                <button type="button" data-lives-val="3" onclick="adminSetStartingLives(3)" class="flex-1 py-1.5 rounded-lg text-xs font-mono-num font-bold border bg-rose-500 text-white border-rose-400 cursor-pointer">3</button>
                <button type="button" data-lives-val="4" onclick="adminSetStartingLives(4)" class="flex-1 py-1.5 rounded-lg text-xs font-mono-num font-bold border bg-[#131C31] text-slate-300 border-[#23304C] cursor-pointer">4</button>
                <button type="button" data-lives-val="5" onclick="adminSetStartingLives(5)" class="flex-1 py-1.5 rounded-lg text-xs font-mono-num font-bold border bg-[#131C31] text-slate-300 border-[#23304C] cursor-pointer">5</button>
              </div>
            </div>
            <div id="admin-boss-preset-wrap" class="hidden pt-2 border-t border-[#23304C] space-y-2">
              <div class="text-xs font-bold text-rose-300">Pilih Bos Nusantara (Boss Raid Co-op)</div>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button id="btn-boss-buto_ijo" type="button" onclick="adminSetBossPreset('buto_ijo')" class="p-2.5 rounded-lg text-left text-xs font-bold border bg-[#131C31] text-slate-200 border-[#23304C] cursor-pointer">Buto Ijo · 2200 HP</button>
                <button id="btn-boss-naga_basuki" type="button" onclick="adminSetBossPreset('naga_basuki')" class="p-2.5 rounded-lg text-left text-xs font-bold border bg-rose-500 text-white border-rose-400 cursor-pointer">Naga Basuki · 2800 HP</button>
                <button id="btn-boss-kraken_jawa" type="button" onclick="adminSetBossPreset('kraken_jawa')" class="p-2.5 rounded-lg text-left text-xs font-bold border bg-[#131C31] text-slate-200 border-[#23304C] cursor-pointer">Kraken Jawa · 3400 HP</button>
              </div>
            </div>
          </div>

          <div class="space-y-4">
            <div id="admin-part-card" class="bg-[#0B1120] border border-[#23304C] rounded-xl p-5 space-y-3 transition-opacity">
              <div class="flex items-center justify-between gap-2">
                <div class="text-sm font-bold text-white">Kepesertaan (Solo / Tim)</div>
                <span id="admin-part-scope-note" class="text-[11px] font-mono-num text-slate-400">Khusus Mode Berlayar</span>
              </div>
              <div class="grid grid-cols-3 gap-2">
                <button id="btn-part-mode-either" type="button" onclick="adminSetParticipationMode('either')" class="px-3 py-2.5 rounded-lg text-xs font-bold border cursor-pointer bg-emerald-400 text-slate-950 border-emerald-300">Bebas</button>
                <button id="btn-part-mode-solo" type="button" onclick="adminSetParticipationMode('solo')" class="px-3 py-2.5 rounded-lg text-xs font-bold border cursor-pointer bg-[#131C31] text-slate-300 border-[#23304C]">Solo Saja</button>
                <button id="btn-part-mode-team" type="button" onclick="adminSetParticipationMode('team')" class="px-3 py-2.5 rounded-lg text-xs font-bold border cursor-pointer bg-[#131C31] text-slate-300 border-[#23304C]">Tim Saja</button>
              </div>
              <p id="admin-part-desc" class="text-xs text-slate-400 leading-relaxed">
                Saat memakai Kuis Klasik, seluruh peserta otomatis bermain individu dan pilihan Solo / Tim disembunyikan dari beranda.
              </p>
            </div>

            <div class="bg-[#0B1120] border border-[#23304C] rounded-xl p-5 space-y-2.5">
              <div class="text-sm font-bold text-white">Mekanik Tambahan &amp; Ritme Kuis</div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label class="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#131C31] border border-[#23304C] cursor-pointer text-xs">
                  <span class="font-bold text-white">Mode Serentak (Host)</span>
                  <input id="setting-host-paced" type="checkbox" onchange="adminToggleSetting('hostPaced', this.checked)" class="accent-sky-400 w-4 h-4 cursor-pointer">
                </label>
                <label class="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#131C31] border border-[#23304C] cursor-pointer text-xs">
                  <span class="font-bold text-white">Ronde Taruhan Poin</span>
                  <input id="setting-wager-enabled" type="checkbox" onchange="adminToggleSetting('wagerEnabled', this.checked)" class="accent-amber-400 w-4 h-4 cursor-pointer">
                </label>
                <label class="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#131C31] border border-[#23304C] cursor-pointer text-xs">
                  <span class="font-bold text-white">Ronde Blitz Cepat 2x</span>
                  <input id="setting-blitz-enabled" type="checkbox" onchange="adminToggleSetting('blitzEnabled', this.checked)" class="accent-amber-400 w-4 h-4 cursor-pointer">
                </label>
                <label class="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#131C31] border border-[#23304C] cursor-pointer text-xs">
                  <span class="font-bold text-white">Mode Fever Kombo</span>
                  <input id="setting-fever-enabled" type="checkbox" onchange="adminToggleSetting('feverEnabled', this.checked)" class="accent-amber-400 w-4 h-4 cursor-pointer">
                </label>
              </div>
              <div class="flex items-center justify-between gap-2 pt-1 text-xs">
                <span class="font-bold text-slate-200">Kuota Tombol Petunjuk / Game</span>
                <select id="setting-hints-per-game" onchange="adminSetHintsPerGame(this.value)" class="px-2.5 py-1.5 rounded-lg bg-[#131C31] border border-[#23304C] text-white font-mono-num font-bold text-xs">
                  <option value="0">0 (Nonaktif)</option>
                  <option value="1">1 Petunjuk</option>
                  <option value="2">2 Petunjuk</option>
                  <option value="3">3 Petunjuk</option>
                  <option value="5">5 Petunjuk</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div class="bg-[#0B1120] border border-[#23304C] rounded-xl p-5 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 id="admin-gamification-catalog-title" class="text-sm font-bold text-white">Pilih Fitur Buff &amp; Debuff (6/6 Aktif)</h3>
            <div class="flex flex-wrap items-center gap-2 text-[11px] font-mono-num">
              <span id="admin-gamification-streak-rule" class="px-2 py-0.5 rounded bg-[#131C31] border border-[#23304C] text-amber-300">Streak: 8 benar</span>
              <span id="admin-gamification-debuff-rule" class="px-2 py-0.5 rounded bg-[#131C31] border border-[#23304C] text-sky-300">Drop Debuff: #10, #15, #20, #30</span>
            </div>
          </div>

          <div id="admin-gamification-mechanics-row" class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 transition-opacity">
            <button id="setting-streak-enabled" type="button" role="switch" aria-checked="true" onclick="adminToggleGamificationMechanic('streakEnabled')" class="p-3 rounded-xl border text-left flex items-center justify-between gap-3 cursor-pointer bg-amber-400/10 border-amber-400/35">
              <div>
                <div id="setting-streak-title" class="text-xs font-bold text-white">Hadiah Streak Benar</div>
                <div class="text-[11px] text-slate-400 mt-0.5">Beri Buff/Debuff aktif setiap menjawab benar beruntun.</div>
              </div>
              <span id="setting-streak-badge" class="px-2 py-0.5 rounded text-[11px] font-mono-num font-extrabold shrink-0 bg-emerald-500/20 text-emerald-300">ON</span>
            </button>
            <button id="setting-milestone-drops-enabled" type="button" role="switch" aria-checked="true" onclick="adminToggleGamificationMechanic('milestoneDropsEnabled')" class="p-3 rounded-xl border text-left flex items-center justify-between gap-3 cursor-pointer bg-sky-400/10 border-sky-400/35">
              <div>
                <div class="text-xs font-bold text-white">Drop Debuff Milestone Soal</div>
                <div id="setting-milestone-desc" class="text-[11px] text-slate-400 mt-0.5">Beri Debuff acak di tengah kuis agar persaingan seru.</div>
              </div>
              <span id="setting-milestone-badge" class="px-2 py-0.5 rounded text-[11px] font-mono-num font-extrabold shrink-0 bg-emerald-500/20 text-emerald-300">ON</span>
            </button>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span class="text-xs text-slate-400">Klik item di bawah untuk menyalakan/mematikan satu per satu, atau pilih cepat:</span>
            <div id="admin-gamification-presets" class="flex flex-wrap items-center gap-1.5">
              <button type="button" data-preset="all" onclick="adminApplyPowerupPreset('all')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer bg-amber-400 text-slate-950 border-amber-300">Semua (6)</button>
              <button type="button" data-preset="buffs" onclick="adminApplyPowerupPreset('buffs')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer bg-[#131C31] hover:bg-slate-800 text-slate-200 border-[#23304C]">Buff Saja</button>
              <button type="button" data-preset="double" onclick="adminApplyPowerupPreset('double')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer bg-[#131C31] hover:bg-slate-800 text-slate-200 border-[#23304C]">Hanya Skor 2x</button>
              <button type="button" data-preset="none" onclick="adminApplyPowerupPreset('none')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer bg-[#131C31] hover:bg-slate-800 text-slate-200 border-[#23304C]">Kosongkan</button>
            </div>
          </div>

          <div id="admin-gamification-catalog-grid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 transition-opacity"></div>
        </div>
      </div>

      <!-- TAB 3: PENGATURAN & TAMPILAN -->
      <div id="admin-panel-settings" class="hidden grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div class="bg-[#0B1120] border border-[#23304C] rounded-xl p-5 space-y-3">
          <div class="text-sm font-bold text-white">Pengaturan Kuis, Timer &amp; Tampilan</div>

          <div class="p-3 rounded-lg bg-[#131C31] border border-[#23304C] space-y-2">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-bold text-white">Timer Kuis Global (Menit)</span>
              <span id="admin-timer-mode-badge" class="text-[11px] font-mono-num font-bold text-slate-400">Per-Soal</span>
            </div>
            <div class="flex flex-wrap gap-1.5">
              <button type="button" onclick="adminSetDurationMinutes(0)" class="px-2.5 py-1 rounded bg-[#0B1120] hover:bg-slate-800 border border-[#23304C] text-[11px] font-mono-num font-bold text-slate-200 cursor-pointer">Per-Soal (0)</button>
              <button type="button" onclick="adminSetDurationMinutes(5)" class="px-2.5 py-1 rounded bg-[#0B1120] hover:bg-slate-800 border border-[#23304C] text-[11px] font-mono-num font-bold text-slate-200 cursor-pointer">5m</button>
              <button type="button" onclick="adminSetDurationMinutes(10)" class="px-2.5 py-1 rounded bg-[#0B1120] hover:bg-slate-800 border border-[#23304C] text-[11px] font-mono-num font-bold text-slate-200 cursor-pointer">10m</button>
              <button type="button" onclick="adminSetDurationMinutes(15)" class="px-2.5 py-1 rounded bg-[#0B1120] hover:bg-slate-800 border border-[#23304C] text-[11px] font-mono-num font-bold text-slate-200 cursor-pointer">15m</button>
              <button type="button" onclick="adminSetDurationMinutes(30)" class="px-2.5 py-1 rounded bg-[#0B1120] hover:bg-slate-800 border border-[#23304C] text-[11px] font-mono-num font-bold text-amber-300 cursor-pointer">30m</button>
              <button type="button" onclick="adminSetDurationMinutes(45)" class="px-2.5 py-1 rounded bg-[#0B1120] hover:bg-slate-800 border border-[#23304C] text-[11px] font-mono-num font-bold text-slate-200 cursor-pointer">45m</button>
              <button type="button" onclick="adminSetDurationMinutes(60)" class="px-2.5 py-1 rounded bg-[#0B1120] hover:bg-slate-800 border border-[#23304C] text-[11px] font-mono-num font-bold text-slate-200 cursor-pointer">60m</button>
            </div>
            <div class="flex items-center gap-1.5 pt-1">
              <input id="setting-quiz-duration" type="number" min="0" max="180" value="0" class="w-20 px-2.5 py-1.5 rounded bg-[#0B1120] border border-[#23304C] text-white text-xs font-mono-num font-bold text-center">
              <button type="button" onclick="adminApplyDurationCustom()" class="bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs px-3 py-1.5 rounded cursor-pointer">Simpan Timer</button>
            </div>
          </div>

          <label class="flex items-start justify-between gap-3 cursor-pointer p-2.5 rounded-lg bg-[#131C31] border border-[#23304C]">
            <div>
              <div class="text-xs font-bold text-white">Tampilkan Leaderboard Live ke Pemain</div>
              <div class="text-[11px] text-slate-400">Menambahkan tombol Klasemen di layar tunggu &amp; kuis peserta.</div>
            </div>
            <input id="setting-show-live-lb" type="checkbox" onchange="adminToggleSetting('showLiveLeaderboardToPlayers', this.checked)" class="mt-1 accent-amber-400 w-4 h-4 cursor-pointer">
          </label>

          <label class="flex items-start justify-between gap-3 cursor-pointer p-2.5 rounded-lg bg-[#131C31] border border-[#23304C]">
            <div>
              <div class="text-xs font-bold text-white">Mode Latihan (Boleh Main Ulang)</div>
              <div class="text-[11px] text-slate-400">Buka kunci 1x per perangkat agar peserta bisa mengulang kuis.</div>
            </div>
            <input id="setting-allow-replay" type="checkbox" onchange="adminToggleSetting('allowReplay', this.checked)" class="mt-1 accent-amber-400 w-4 h-4 cursor-pointer">
          </label>

          <label class="flex items-start justify-between gap-3 cursor-pointer p-2.5 rounded-lg bg-[#131C31] border border-[#23304C]">
            <div>
              <div class="text-xs font-bold text-white">Acak Urutan Soal per Pemain</div>
              <div class="text-[11px] text-slate-400">Mencegah saling contek urutan nomor antar peserta.</div>
            </div>
            <input id="setting-shuffle-questions" type="checkbox" onchange="adminToggleSetting('shuffleQuestions', this.checked)" class="mt-1 accent-amber-400 w-4 h-4 cursor-pointer">
          </label>

          <label class="flex items-start justify-between gap-3 cursor-pointer p-2.5 rounded-lg bg-[#131C31] border border-[#23304C]">
            <div>
              <div class="text-xs font-bold text-white">Acak Posisi Opsi A–D</div>
              <div class="text-[11px] text-slate-400">Posisi opsi pilihan ganda &amp; multi-pilih diacak otomatis.</div>
            </div>
            <input id="setting-shuffle-options" type="checkbox" onchange="adminToggleSetting('shuffleOptions', this.checked)" class="mt-1 accent-amber-400 w-4 h-4 cursor-pointer">
          </label>

          <label class="flex items-start justify-between gap-3 cursor-pointer p-2.5 rounded-lg bg-[#131C31] border border-[#23304C]">
            <div>
              <div class="text-xs font-bold text-white">Mode Ringkas (Embed Google Sites)</div>
              <div class="text-[11px] text-slate-400">Menghemat padding vertikal untuk bingkai situs sempit.</div>
            </div>
            <input id="setting-compact-mode" type="checkbox" onchange="adminToggleSetting('compactMode', this.checked)" class="mt-1 accent-amber-400 w-4 h-4 cursor-pointer">
          </label>

          <div class="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#131C31] border border-[#23304C]">
            <div>
              <label for="setting-question-limit" class="text-xs font-bold text-white block">Batas Jumlah Soal / Sesi</label>
              <span id="setting-limit-hint" class="text-[11px] text-slate-400">Isi 0 untuk memakai semua soal.</span>
            </div>
            <div class="flex items-center gap-1.5">
              <input id="setting-question-limit" type="number" min="0" max="200" value="0" class="w-16 px-2.5 py-1.5 rounded bg-[#0B1120] border border-[#23304C] text-white text-xs font-mono-num font-bold text-center">
              <button type="button" onclick="adminApplyQuestionLimit()" class="bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs px-3 py-1.5 rounded cursor-pointer">Terapkan</button>
            </div>
          </div>
        </div>

        <div class="space-y-4">
          <div class="bg-[#0B1120] border border-[#23304C] rounded-xl p-5 space-y-3">
            <div class="text-sm font-bold text-white">Ubah PIN Admin</div>
            <p class="text-xs text-slate-400 leading-relaxed">PIN ini digunakan untuk membuka Panel Penyelenggara di ruangan aktif saat ini.</p>
            <div class="flex gap-2">
              <input id="admin-change-pin-input" type="text" maxlength="10" placeholder="Minimal 4 karakter" class="flex-1 px-3 py-2 rounded-lg bg-[#131C31] border border-[#23304C] text-white font-mono-num font-bold text-xs tracking-widest">
              <button type="button" onclick="adminSaveNewPin()" class="bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs px-4 py-2 rounded-lg cursor-pointer whitespace-nowrap">Simpan PIN</button>
            </div>
          </div>

          <div class="bg-[#0B1120] border border-[#23304C] rounded-xl p-5 space-y-3">
            <div class="text-sm font-bold text-white">Pemulihan Bank Soal Bawaan</div>
            <p class="text-xs text-slate-400 leading-relaxed">Kembalikan daftar soal pada ruangan aktif menjadi 30 soal trivia Nusantara bawaan apabila ingin memulai ulang materi.</p>
            <button type="button" onclick="askResetDefaultQuestions()" class="w-full bg-[#131C31] hover:bg-slate-800 text-amber-300 border border-[#23304C] font-bold text-xs px-4 py-2.5 rounded-lg cursor-pointer whitespace-nowrap">
              Muat Ulang 30 Soal Default
            </button>
          </div>

          <div class="bg-[#0B1120] border border-[#23304C] rounded-xl p-5 space-y-2.5">
            <div class="text-sm font-bold text-white">Ringkasan Konfigurasi Aktif</div>
            <dl class="divide-y divide-[#23304C]/70 text-xs">
              <div class="py-2 flex items-center justify-between gap-2">
                <dt class="text-slate-400">Ruang Aktif</dt>
                <dd id="admin-summary-room" class="font-mono-num font-bold text-sky-300">UMUM</dd>
              </div>
              <div class="py-2 flex items-center justify-between gap-2">
                <dt class="text-slate-400">Fitur Gamifikasi</dt>
                <dd id="admin-summary-gamification" class="font-mono-num font-bold text-emerald-400">Aktif</dd>
              </div>
              <div class="py-2 flex items-center justify-between gap-2">
                <dt class="text-slate-400">Mode Gameplay</dt>
                <dd id="admin-summary-gameplay" class="font-mono-num font-bold text-white">Kuis Klasik</dd>
              </div>
              <div class="py-2 flex items-center justify-between gap-2">
                <dt class="text-slate-400">Timer Kuis</dt>
                <dd id="admin-summary-timer" class="font-mono-num font-bold text-amber-300">Per-Soal</dd>
              </div>
              <div class="py-2 flex items-center justify-between gap-2">
                <dt class="text-slate-400">Tampilan &amp; Soal</dt>
                <dd id="admin-summary-display" class="font-mono-num font-bold text-slate-200 text-right">30 Soal · Normal</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      <!-- TAB 2: STATISTIK & PESERTA -->
      <div id="admin-panel-stats" class="hidden space-y-6">
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono-num">
          <div class="bg-[#0B1120] border border-[#23304C] rounded-xl p-4"><div class="text-xs text-slate-400 font-sans">Total Peserta</div><div id="stat-total-players" class="text-2xl sm:text-3xl font-extrabold text-white mt-1">0</div></div>
          <div class="bg-[#0B1120] border border-[#23304C] rounded-xl p-4"><div class="text-xs text-slate-400 font-sans">Rata-rata Skor</div><div id="stat-avg-score" class="text-2xl sm:text-3xl font-extrabold text-amber-400 mt-1">0</div></div>
          <div class="bg-[#0B1120] border border-[#23304C] rounded-xl p-4"><div class="text-xs text-slate-400 font-sans">Skor Tertinggi</div><div id="stat-max-score" class="text-2xl sm:text-3xl font-extrabold text-emerald-400 mt-1">0</div></div>
          <div class="bg-[#0B1120] border border-[#23304C] rounded-xl p-4"><div class="text-xs text-slate-400 font-sans">Rata-rata Benar</div><div id="stat-avg-correct" class="text-2xl sm:text-3xl font-extrabold text-sky-400 mt-1">0%</div></div>
        </div>
        <div id="admin-question-insights" class="hidden grid grid-cols-1 md:grid-cols-2 gap-3"></div>
        <div>
          <h3 class="text-sm font-bold text-white mb-3">Statistik Ketepatan Per Soal</h3>
          <div id="admin-question-stats" class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1"></div>
        </div>
        <div>
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <h3 class="text-sm font-bold text-white">Data Peserta &amp; Kontrol Kunci Perangkat</h3>
            <button type="button" onclick="askResetAllParticipants()" class="text-xs bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 font-bold px-3 py-1.5 rounded-lg w-fit cursor-pointer">
              Reset Semua Skor Peserta
            </button>
          </div>
          <div class="bg-[#0B1120] border border-[#23304C] rounded-xl overflow-x-auto">
            <table class="w-full text-left text-xs sm:text-sm">
              <thead class="text-slate-400 border-b border-[#23304C] text-xs">
                <tr>
                  <th class="py-3 px-4">Rank</th><th class="py-3 px-4">Nama Peserta</th><th class="py-3 px-4 text-center">Benar</th><th class="py-3 px-4 text-right">Skor</th><th class="py-3 px-4">Waktu Selesai</th><th class="py-3 px-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody id="admin-participants-tbody" class="divide-y divide-[#23304C]/70"></tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- TAB 3: BANK SOAL CRUD & CSV IMPORT -->
      <div id="admin-panel-questions" class="hidden space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 id="admin-bank-title" class="text-base font-bold text-white">Kelola Bank Soal (30 Soal)</h3>
            <p class="text-xs text-slate-400">Target streak &amp; milestone debuff otomatis menyesuaikan jumlah soal.</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" onclick="playPopClickFx(); adminAddBonusInteractiveQuestions()" class="arcade-btn bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-400/40 font-bold text-xs sm:text-sm py-2.5 px-3.5 rounded-lg cursor-pointer whitespace-nowrap">
              +4 Soal Urutan/Pasangan
            </button>
            <button type="button" onclick="playPopClickFx(); openImportModal()" class="arcade-btn bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm py-2.5 px-3.5 rounded-lg inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
              Impor CSV / Excel
            </button>
            <button type="button" onclick="playPopClickFx(); exportQuestionsCsv()" class="arcade-btn bg-[#0B1120] hover:bg-slate-800 text-slate-200 border border-[#23304C] font-bold text-xs sm:text-sm py-2.5 px-3.5 rounded-lg inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
              Ekspor Soal CSV
            </button>
            <button type="button" onclick="playPopClickFx(); openCrudModal(-1)" class="arcade-btn-amber bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm py-2.5 px-3.5 rounded-lg cursor-pointer whitespace-nowrap">
              + Tambah Soal
            </button>
          </div>
        </div>

        <!-- Search & Filter Bank Soal -->
        <div class="grid grid-cols-1 sm:grid-cols-12 gap-2.5 bg-[#0B1120] border border-[#23304C] rounded-xl p-3">
          <div class="sm:col-span-6">
            <input id="admin-q-search" type="search" aria-label="Cari pertanyaan di bank soal" oninput="renderAdminBankSoal()" placeholder="Cari teks soal atau kata kunci..."
              class="w-full px-3 py-2 rounded-lg bg-[#131C31] border border-[#23304C] text-white text-xs placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400">
          </div>
          <div class="sm:col-span-3">
            <select id="admin-q-cat-filter" aria-label="Filter kategori soal" onchange="renderAdminBankSoal()" class="w-full px-3 py-2 rounded-lg bg-[#131C31] border border-[#23304C] text-white text-xs font-semibold"></select>
          </div>
          <div class="sm:col-span-3">
            <select id="admin-q-type-filter" aria-label="Filter tipe soal" onchange="renderAdminBankSoal()" class="w-full px-3 py-2 rounded-lg bg-[#131C31] border border-[#23304C] text-white text-xs font-semibold">
              <option value="ALL">Semua Tipe</option>
              <option value="MC">Pilihan Ganda (MC)</option>
              <option value="TF">Benar/Salah (TF)</option>
              <option value="MS">Pilih Beberapa (MS)</option>
              <option value="TEXT">Isian Singkat (TEXT)</option>
              <option value="ORDER">Susun Urutan (ORDER)</option>
              <option value="MATCH">Pasangkan Kartu (MATCH)</option>
            </select>
          </div>
        </div>

        <div id="admin-questions-list" class="space-y-2.5 max-h-[28rem] overflow-y-auto pr-1"></div>
      </div>
    </section>
  </div>

  <!-- FLOATING STATUS & ADMIN -->
  <div id="floating-status-bar" class="fixed bottom-3 right-3 sm:bottom-4 sm:right-4 flex items-center gap-2 z-40">
    <div class="bg-[#131C31]/95 text-slate-300 text-[11px] px-3 py-1.5 rounded-lg border border-[#23304C] flex items-center gap-1.5 shadow-lg">
      <span id="cloud-status-dot" class="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0"></span>
      <span id="cloud-status-text" class="truncate">Menghubungkan Cloud...</span>
    </div>
    <button type="button" onclick="playPopClickFx(); openAdminPinModal()" class="bg-[#131C31]/95 hover:bg-slate-800 text-slate-100 text-xs font-semibold px-3 py-1.5 rounded-lg border border-[#23304C] inline-flex items-center gap-1.5 shadow-lg cursor-pointer">
      <span>Admin</span>
    </button>
  </div>

  <!-- MODAL RUANGAN / KELAS -->
  <div id="modal-room" role="dialog" aria-modal="true" class="hidden fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
    <div class="surface-card rounded-2xl p-6 max-w-sm w-full shadow-2xl text-center relative">
      <button type="button" aria-label="Tutup modal ruangan" onclick="closeRoomModal()" class="absolute top-4 right-4 text-slate-400 hover:text-white cursor-pointer">✕</button>
      <h3 class="text-lg font-extrabold text-white mb-1">Pilih Ruangan / Kelas</h3>
      <p class="text-xs text-slate-400 mb-4">Masukkan kode ruangan dari penyelenggara, atau kosongkan untuk ruang umum.</p>
      <input id="room-modal-input" type="text" maxlength="20" onkeydown="if(event.key==='Enter') applyRoomFromModal()" placeholder="Contoh: KELAS8A (Kosong = Umum)"
        class="w-full px-4 py-3 rounded-xl bg-white text-slate-950 font-mono-num font-bold text-center text-sm tracking-wider mb-4 uppercase focus:outline-none focus:ring-2 focus:ring-sky-400">
      <div class="flex gap-2">
        <button type="button" onclick="closeRoomModal()" class="flex-1 bg-[#0B1120] hover:bg-slate-800 text-white font-semibold py-2.5 rounded-xl border border-[#23304C] cursor-pointer">Batal</button>
        <button type="button" onclick="playPopClickFx(); applyRoomFromModal()" class="flex-1 bg-sky-400 hover:bg-sky-300 text-slate-950 font-extrabold py-2.5 rounded-xl cursor-pointer">Masuk Ruang</button>
      </div>
    </div>
  </div>

  <!-- MODAL ADMIN PIN -->
  <div id="modal-admin-pin" role="dialog" aria-modal="true" class="hidden fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
    <div class="surface-card rounded-2xl p-6 max-w-sm w-full shadow-2xl text-center relative">
      <button type="button" aria-label="Tutup modal admin" onclick="closeAdminPinModal()" class="absolute top-4 right-4 text-slate-400 hover:text-white cursor-pointer">✕</button>
      <h3 class="text-lg font-extrabold text-white mb-1">Akses Dashboard Admin</h3>
      <p class="text-xs text-slate-400 mb-4">Masukkan PIN Admin untuk mengontrol sesi Live &amp; kelola bank soal.</p>
      <button type="button" id="btn-verified-admin-enter" onclick="enterVerifiedAdmin()"
        class="hidden arcade-btn w-full bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-xs py-2.5 px-3 rounded-xl mb-3 cursor-pointer">
        Masuk Admin Langsung
      </button>
      <input id="admin-pin-input" type="password" maxlength="10" onkeydown="if(event.key==='Enter') verifyAdminPin()" placeholder="Masukkan PIN Admin"
        class="w-full px-4 py-3 rounded-xl bg-white text-slate-950 font-mono-num font-bold text-center text-lg tracking-widest mb-2 focus:outline-none focus:ring-2 focus:ring-amber-400">
      <p id="admin-pin-error" class="hidden text-rose-400 text-xs mb-3" role="alert">PIN salah! Silakan coba lagi.</p>
      <div class="flex gap-2 mt-4">
        <button type="button" onclick="closeAdminPinModal()" class="flex-1 bg-[#0B1120] hover:bg-slate-800 text-white font-semibold py-2.5 rounded-xl border border-[#23304C] cursor-pointer">Batal</button>
        <button type="button" onclick="verifyAdminPin()" class="flex-1 bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold py-2.5 rounded-xl cursor-pointer">Masuk</button>
      </div>
    </div>
  </div>

  <!-- MODAL DETAIL PESERTA -->
  <div id="modal-player-detail" role="dialog" aria-modal="true" class="hidden fixed inset-0 bg-slate-950/85 z-50 flex items-center justify-center p-4">
    <div class="surface-card rounded-2xl p-5 sm:p-7 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
      <div class="flex items-start justify-between gap-3 border-b border-[#23304C] pb-4 mb-4">
        <div>
          <div class="text-xs text-amber-300 font-semibold">Analisis Detail Peserta</div>
          <h3 id="detail-player-name" class="text-xl font-extrabold text-white mt-0.5"></h3>
          <p id="detail-player-meta" class="text-xs text-slate-400 mt-0.5 break-all"></p>
        </div>
        <button type="button" onclick="closePlayerDetailModal()" class="px-3 py-1.5 rounded-lg bg-[#0B1120] border border-[#23304C] text-slate-300 hover:text-white cursor-pointer text-xs font-bold">Tutup</button>
      </div>
      <div id="detail-metrics-grid" class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4 font-mono-num"></div>
      <div id="detail-history-list" class="space-y-2 max-h-72 overflow-y-auto pr-1"></div>
    </div>
  </div>

  <!-- MODAL KONFIRMASI HAPUS / RESET (IN-PAGE) -->
  <div id="modal-confirm-action" role="dialog" aria-modal="true" class="hidden fixed inset-0 bg-slate-950/85 z-50 flex items-center justify-center p-4">
    <div class="bg-[#131C31] border border-rose-500/30 rounded-2xl p-6 max-w-sm w-full text-center shadow-2xl">
      <h3 id="confirm-action-title" class="text-lg font-extrabold text-white mb-1"></h3>
      <p id="confirm-action-desc" class="text-xs text-slate-300 mb-5"></p>
      <div class="flex gap-2">
        <button type="button" onclick="closeConfirmActionModal()" class="flex-1 bg-[#0B1120] text-white font-bold py-2.5 rounded-lg border border-[#23304C] cursor-pointer">Batal</button>
        <button id="confirm-action-submit" type="button" onclick="executeConfirmAction()" class="flex-1 bg-rose-500 hover:bg-rose-400 text-white font-extrabold py-2.5 rounded-lg cursor-pointer">Ya, Lanjutkan</button>
      </div>
    </div>
  </div>

  <!-- MODAL KONFIRMASI RESET MODE -->
  <div id="modal-confirm-reset-mode" role="dialog" aria-modal="true" class="hidden fixed inset-0 bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
    <div class="bg-[#131C31] border border-rose-500/35 rounded-2xl p-6 max-w-md w-full text-center shadow-2xl space-y-4">
      <div>
        <h3 class="text-lg font-extrabold text-white mb-1.5">Anda yakin ingin mereset mode ini?</h3>
        <p class="text-xs sm:text-sm text-rose-200 font-semibold mb-1.5">Mereset mode dapat menyebabkan leaderboard ter-reset juga.</p>
        <p class="text-xs text-slate-300 leading-relaxed">Status sesi, ruang tunggu, dan peserta aktif akan dikembalikan ke Menunggu Admin. Jika ada skor peserta, hasil kelas akan diarsipkan ke Galeri Kelas terlebih dahulu.</p>
      </div>
      <label class="flex items-start gap-2.5 text-left p-3 rounded-xl bg-[#0B1120] border border-[#23304C] cursor-pointer">
        <input id="reset-mode-clear-lb-checkbox" type="checkbox" checked class="mt-0.5 rounded accent-rose-500 cursor-pointer">
        <span class="text-xs text-slate-200 leading-snug"><strong>Ikut reset leaderboard &amp; kunci perangkat</strong> pada ruangan ini agar sesi baru dimulai dari nol.</span>
      </label>
      <div class="flex gap-2">
        <button type="button" onclick="closeResetModeConfirmModal()" class="flex-1 bg-[#0B1120] hover:bg-slate-800 text-white font-bold py-2.5 rounded-xl border border-[#23304C] cursor-pointer">Batal</button>
        <button type="button" onclick="confirmResetModeAction()" class="flex-1 bg-rose-500 hover:bg-rose-400 text-white font-extrabold py-2.5 rounded-xl cursor-pointer">Ya, Reset Mode</button>
      </div>
    </div>
  </div>

  <!-- MODAL DETAIL GALERI KELAS -->
  <div id="modal-gallery-detail" role="dialog" aria-modal="true" class="hidden fixed inset-0 bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
    <div class="surface-card rounded-2xl p-5 sm:p-7 max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl">
      <div class="flex items-start justify-between gap-3 border-b border-[#23304C] pb-4 mb-4">
        <div>
          <div class="text-xs font-semibold text-amber-300 mb-0.5">Arsip Hasil Kuis Kelas</div>
          <h3 id="gallery-detail-title" class="text-lg sm:text-xl font-extrabold text-white font-mono-num"></h3>
          <p id="gallery-detail-meta" class="text-xs text-slate-400 mt-0.5"></p>
        </div>
        <button type="button" onclick="closeGalleryDetailModal()" class="px-2.5 py-1 rounded-lg bg-[#0B1120] border border-[#23304C] text-slate-300 hover:text-white cursor-pointer text-xs font-bold">✕</button>
      </div>
      <div id="gallery-detail-list" class="flex-1 overflow-y-auto bg-[#0B1120] border border-[#23304C] rounded-xl divide-y divide-[#23304C]/70 mb-4"></div>
      <div class="flex gap-2">
        <button type="button" onclick="closeGalleryDetailModal()" class="flex-1 bg-[#0B1120] hover:bg-slate-800 text-white font-bold text-xs sm:text-sm py-2.5 rounded-xl border border-[#23304C] cursor-pointer">Tutup</button>
        <button id="gallery-detail-enter-btn" type="button" class="flex-1 bg-sky-400 hover:bg-sky-300 text-slate-950 font-extrabold text-xs sm:text-sm py-2.5 rounded-xl cursor-pointer">Masuk Kelas Ini</button>
      </div>
    </div>
  </div>

  <!-- MODAL CRUD SOAL -->
  <div id="modal-admin-crud" role="dialog" aria-modal="true" class="hidden fixed inset-0 bg-slate-950/85 z-50 flex items-center justify-center p-4">
    <div class="surface-card rounded-2xl p-5 sm:p-7 max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
      <div class="flex items-center justify-between mb-4">
        <h3 id="crud-modal-title" class="text-lg font-extrabold text-white">Tambah Soal Baru</h3>
        <button type="button" onclick="closeCrudModal()" class="text-slate-400 hover:text-white cursor-pointer">✕</button>
      </div>
      <input type="hidden" id="crud-edit-index" value="-1">
      <div class="space-y-3.5 text-sm">
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label for="crud-category" class="block text-xs font-semibold text-slate-300 mb-1">Kategori</label>
            <select id="crud-category" onchange="toggleCrudCustomCategory()" class="w-full px-3 py-2 rounded-lg bg-[#0B1120] border border-[#23304C] text-white text-xs font-semibold"></select>
          </div>
          <div>
            <label for="crud-type" class="block text-xs font-semibold text-slate-300 mb-1">Tipe Soal</label>
            <select id="crud-type" onchange="toggleCrudTypeFields()" class="w-full px-3 py-2 rounded-lg bg-[#0B1120] border border-[#23304C] text-white text-xs font-semibold">
              <option value="MC">Multiple Choice</option>
              <option value="TF">True or False</option>
              <option value="MS">Multiple Select</option>
              <option value="TEXT">Isian Singkat</option>
              <option value="ORDER">Susun Urutan (ORDER)</option>
              <option value="MATCH">Pasangkan Kartu (MATCH)</option>
            </select>
          </div>
          <div>
            <label for="crud-time" class="block text-xs font-semibold text-slate-300 mb-1">Waktu (Detik)</label>
            <input id="crud-time" type="number" min="10" max="120" value="25" class="w-full px-3 py-2 rounded-lg bg-[#0B1120] border border-[#23304C] text-white text-xs font-mono-num font-bold">
          </div>
        </div>
        <div id="crud-custom-cat-wrap" class="hidden">
          <label for="crud-custom-category" class="block text-xs font-semibold text-slate-300 mb-1">Nama Kategori Baru</label>
          <input id="crud-custom-category" type="text" placeholder="Contoh: Sejarah Kemerdekaan" class="w-full px-3.5 py-2 rounded-lg bg-white text-slate-950 text-xs font-bold">
        </div>
        <div>
          <label for="crud-question" class="block text-xs font-semibold text-slate-300 mb-1">Teks Pertanyaan</label>
          <textarea id="crud-question" rows="2" placeholder="Tulis pertanyaan di sini..." class="w-full px-3.5 py-2.5 rounded-lg bg-white text-slate-950 font-semibold text-sm"></textarea>
        </div>
        <div>
          <label for="crud-image-url" class="block text-xs font-semibold text-slate-300 mb-1">URL Gambar Soal (Opsional)</label>
          <input id="crud-image-url" type="url" placeholder="https://contoh.com/gambar-peta.jpg" class="w-full px-3.5 py-2 rounded-lg bg-[#0B1120] border border-[#23304C] text-white text-xs">
        </div>
        <div id="crud-options-wrapper" class="space-y-2">
          <div class="text-xs font-semibold text-slate-300">Opsi Jawaban (A - D)</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div class="flex items-center gap-2 bg-[#0B1120] border border-[#23304C] p-1.5 rounded-lg"><span class="w-7 h-7 rounded bg-amber-400 text-slate-950 font-extrabold text-xs flex items-center justify-center shrink-0">A</span><input id="crud-opt-0" type="text" placeholder="Opsi A..." class="w-full px-2.5 py-1.5 rounded bg-white text-slate-950 text-xs font-semibold"></div>
            <div class="flex items-center gap-2 bg-[#0B1120] border border-[#23304C] p-1.5 rounded-lg"><span class="w-7 h-7 rounded bg-amber-400 text-slate-950 font-extrabold text-xs flex items-center justify-center shrink-0">B</span><input id="crud-opt-1" type="text" placeholder="Opsi B..." class="w-full px-2.5 py-1.5 rounded bg-white text-slate-950 text-xs font-semibold"></div>
            <div class="flex items-center gap-2 bg-[#0B1120] border border-[#23304C] p-1.5 rounded-lg"><span class="w-7 h-7 rounded bg-amber-400 text-slate-950 font-extrabold text-xs flex items-center justify-center shrink-0">C</span><input id="crud-opt-2" type="text" placeholder="Opsi C..." class="w-full px-2.5 py-1.5 rounded bg-white text-slate-950 text-xs font-semibold"></div>
            <div class="flex items-center gap-2 bg-[#0B1120] border border-[#23304C] p-1.5 rounded-lg"><span class="w-7 h-7 rounded bg-amber-400 text-slate-950 font-extrabold text-xs flex items-center justify-center shrink-0">D</span><input id="crud-opt-3" type="text" placeholder="Opsi D..." class="w-full px-2.5 py-1.5 rounded bg-white text-slate-950 text-xs font-semibold"></div>
          </div>
        </div>
        <div id="crud-answer-mc-wrap">
          <label for="crud-answer-mc" class="block text-xs font-semibold text-slate-300 mb-1">Kunci Jawaban Benar</label>
          <select id="crud-answer-mc" class="w-full px-3 py-2 rounded-lg bg-[#0B1120] border border-[#23304C] text-white text-xs font-bold">
            <option value="0">Opsi A</option><option value="1">Opsi B</option><option value="2">Opsi C</option><option value="3">Opsi D</option>
          </select>
        </div>
        <div id="crud-answer-tf-wrap" class="hidden">
          <label for="crud-answer-tf" class="block text-xs font-semibold text-slate-300 mb-1">Kunci Jawaban Benar</label>
          <select id="crud-answer-tf" class="w-full px-3 py-2 rounded-lg bg-[#0B1120] border border-[#23304C] text-white text-xs font-bold">
            <option value="0">Benar (True)</option><option value="1">Salah (False)</option>
          </select>
        </div>
        <div id="crud-answer-ms-wrap" class="hidden">
          <div class="text-xs font-semibold text-slate-300 mb-1">Centang Kunci Jawaban Benar</div>
          <div class="flex flex-wrap gap-4 bg-[#0B1120] border border-[#23304C] p-3 rounded-lg text-xs">
            <label class="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" class="crud-ms-chk" value="0"> Opsi A</label>
            <label class="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" class="crud-ms-chk" value="1"> Opsi B</label>
            <label class="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" class="crud-ms-chk" value="2"> Opsi C</label>
            <label class="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" class="crud-ms-chk" value="3"> Opsi D</label>
          </div>
        </div>
        <div id="crud-answer-text-wrap" class="hidden">
          <label for="crud-answer-text" class="block text-xs font-semibold text-slate-300 mb-1">Kata Kunci Diterima (pisahkan koma)</label>
          <input id="crud-answer-text" type="text" placeholder="Contoh: jakarta, dki jakarta" class="w-full px-3.5 py-2 rounded-lg bg-white text-slate-950 text-xs font-semibold">
        </div>
        <div id="crud-order-wrap" class="hidden">
          <label for="crud-order-items" class="block text-xs font-semibold text-slate-300 mb-1">Daftar Item Urutan Benar (1 baris = 1 item, dari pertama ke terakhir, 2–6 item)</label>
          <textarea id="crud-order-items" rows="4" placeholder="Sumatera&#10;Jawa&#10;Kalimantan&#10;Papua" class="w-full px-3.5 py-2 rounded-lg bg-white text-slate-950 text-xs font-semibold"></textarea>
        </div>
        <div id="crud-match-wrap" class="hidden">
          <label for="crud-match-pairs" class="block text-xs font-semibold text-slate-300 mb-1">Pasangan Kartu Benar (format Kiri = Kanan, 1 baris = 1 pasangan, 2–6 pasangan)</label>
          <textarea id="crud-match-pairs" rows="4" placeholder="Rumah Gadang = Sumatera Barat&#10;Joglo = Jawa Tengah &amp; DIY" class="w-full px-3.5 py-2 rounded-lg bg-white text-slate-950 text-xs font-semibold"></textarea>
        </div>
        <div>
          <label for="crud-hint" class="block text-xs font-semibold text-slate-300 mb-1">Petunjuk Soal / Hint (Opsional)</label>
          <input id="crud-hint" type="text" placeholder="Kosongkan untuk memakai petunjuk otomatis..." class="w-full px-3.5 py-2 rounded-lg bg-[#0B1120] border border-[#23304C] text-white text-xs">
        </div>
        <div class="grid grid-cols-2 gap-2">
          <label class="flex items-center gap-2 p-2.5 rounded-lg bg-[#0B1120] border border-[#23304C] cursor-pointer text-xs">
            <input id="crud-is-wager" type="checkbox" class="accent-amber-400 w-4 h-4">
            <span class="font-bold text-amber-200">Ronde Taruhan Poin</span>
          </label>
          <label class="flex items-center gap-2 p-2.5 rounded-lg bg-[#0B1120] border border-[#23304C] cursor-pointer text-xs">
            <input id="crud-is-blitz" type="checkbox" class="accent-amber-400 w-4 h-4">
            <span class="font-bold text-sky-200">Ronde Blitz Cepat (2x)</span>
          </label>
        </div>
        <div>
          <label for="crud-explanation" class="block text-xs font-semibold text-slate-300 mb-1">Penjelasan / Pembahasan</label>
          <textarea id="crud-explanation" rows="2" placeholder="Penjelasan singkat jawaban benar..." class="w-full px-3.5 py-2 rounded-lg bg-white text-slate-950 text-xs font-medium"></textarea>
        </div>
        <p id="crud-error" class="hidden text-rose-400 text-xs font-semibold"></p>
        <div class="flex gap-2 pt-2">
          <button type="button" onclick="closeCrudModal()" class="flex-1 bg-[#0B1120] hover:bg-slate-800 text-white font-bold py-2.5 rounded-lg border border-[#23304C] cursor-pointer">Batal</button>
          <button type="button" onclick="saveCrudQuestion()" class="flex-1 bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold py-2.5 rounded-lg cursor-pointer">Simpan Soal</button>
        </div>
      </div>
    </div>
  </div>

  <!-- MODAL IMPOR CSV / SPREADSHEET / JSON -->
  <div id="modal-admin-import" role="dialog" aria-modal="true" class="hidden fixed inset-0 bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
    <div class="surface-card rounded-2xl p-5 sm:p-7 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl space-y-4">
      <div class="flex items-start justify-between gap-3 border-b border-[#23304C] pb-4">
        <div>
          <div class="text-xs font-semibold text-emerald-400 mb-0.5">Konversi Otomatis Bank Soal</div>
          <h3 class="text-lg sm:text-xl font-extrabold text-white">Impor Soal dari CSV / Excel / Google Sheets</h3>
          <p class="text-xs text-slate-400 mt-1">Mendukung file <code class="text-amber-300">.csv</code> (koma atau titik-koma Excel Indonesia), salinan tabel Google Sheets / Excel, maupun <code class="text-amber-300">.json</code>.</p>
        </div>
        <button type="button" aria-label="Tutup modal impor" onclick="closeImportModal()" class="px-2.5 py-1 rounded-lg bg-[#0B1120] border border-[#23304C] text-slate-300 hover:text-white cursor-pointer text-xs font-bold">✕</button>
      </div>
      <div class="flex flex-wrap items-center justify-between gap-2 bg-[#0B1120] border border-[#23304C] rounded-xl p-3.5">
        <div class="flex flex-wrap items-center gap-2">
          <label class="bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs px-3.5 py-2 rounded-lg inline-flex items-center gap-1.5 cursor-pointer">
            <span>Pilih File CSV / TXT / JSON</span>
            <input type="file" accept=".csv,.tsv,.txt,.json,text/csv,text/plain,application/json" onchange="handleImportFileUpload(event)" class="sr-only">
          </label>
          <span id="import-file-name" class="text-xs text-emerald-300 font-semibold"></span>
        </div>
        <button type="button" onclick="downloadQuestionCsvTemplate()" class="bg-[#131C31] hover:bg-slate-800 text-sky-300 border border-[#23304C] font-bold text-xs px-3.5 py-2 rounded-lg cursor-pointer">
          Unduh Template CSV
        </button>
      </div>
      <div class="text-[11px] text-slate-400 bg-[#0B1120]/70 border border-[#23304C] rounded-lg px-3.5 py-2.5 leading-relaxed">
        Urutan kolom: <code class="text-slate-200 font-mono-num">kategori, tipe, waktu, pertanyaan, opsi_a, opsi_b, opsi_c, opsi_d, jawaban, pembahasan, gambar, petunjuk, taruhan, blitz</code>. Tipe mendukung <strong class="text-slate-200">MC, TF, MS, TEXT, ORDER</strong> (isi jawaban urut dipisah <code class="text-amber-300">|</code>), dan <strong class="text-slate-200">MATCH</strong> (pasangan <code class="text-amber-300">Kiri=Kanan | Kiri2=Kanan2</code>).
      </div>
      <div>
        <label for="csv-import-textarea" class="block text-xs font-semibold text-slate-300 mb-1.5">Atau tempel isi CSV / salinan sel Excel &amp; Google Sheets di sini</label>
        <textarea id="csv-import-textarea" rows="5" oninput="updateImportPreview()" placeholder="kategori,tipe,waktu,pertanyaan,opsi_a,opsi_b,opsi_c,opsi_d,jawaban,pembahasan,gambar" class="w-full p-3 rounded-xl bg-[#050914] border border-[#23304C] text-slate-200 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-amber-400"></textarea>
      </div>
      <div id="import-preview-summary" class="hidden space-y-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span id="import-valid-count" class="font-bold text-emerald-400"></span>
          <span id="import-error-count" class="hidden font-bold text-rose-400"></span>
        </div>
        <div id="import-errors-box" class="hidden bg-rose-500/10 border border-rose-500/30 rounded-xl p-3 max-h-28 overflow-y-auto space-y-1 text-xs text-rose-200"></div>
        <div id="import-preview-list" class="hidden bg-[#0B1120] border border-[#23304C] rounded-xl p-3 max-h-44 overflow-y-auto space-y-2"></div>
      </div>
      <div class="flex flex-col sm:flex-row gap-2 pt-2">
        <button id="btn-import-append" type="button" disabled onclick="confirmQuestionImport('append')" class="flex-1 bg-emerald-400 hover:bg-emerald-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-xs sm:text-sm py-2.5 px-4 rounded-xl cursor-pointer disabled:cursor-not-allowed">Tambahkan ke Bank Soal (+0)</button>
        <button id="btn-import-replace" type="button" disabled onclick="confirmQuestionImport('replace')" class="flex-1 bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-xs sm:text-sm py-2.5 px-4 rounded-xl cursor-pointer disabled:cursor-not-allowed">Gantikan Bank Soal (0 Soal)</button>
        <button type="button" onclick="closeImportModal()" class="bg-[#0B1120] hover:bg-slate-800 text-white font-bold text-xs sm:text-sm py-2.5 px-4 rounded-xl border border-[#23304C] cursor-pointer">Batal</button>
      </div>
    </div>
  </div>

  <!-- MODAL MINIGAME PULAU HARTA KARUN -->
  <div id="modal-island-minigame" role="dialog" aria-modal="true" class="hidden fixed inset-0 bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
    <div class="surface-card border border-cyan-400/40 rounded-2xl p-5 sm:p-7 max-w-md w-full shadow-2xl space-y-4 text-center">
      <div>
        <div id="island-minigame-sub" class="text-xs font-bold uppercase tracking-wider text-cyan-300 mb-1">Berlabuh di Pulau</div>
        <h3 id="island-minigame-title" class="text-xl font-extrabold text-white"></h3>
        <p id="island-minigame-desc" class="text-xs text-slate-300 mt-1"></p>
      </div>
      <div id="island-minigame-body" class="space-y-3"></div>
    </div>
  </div>

  <!-- MODAL KLASEMEN LIVE (UNTUK PEMAIN) -->
  <div id="modal-live-leaderboard" role="dialog" aria-modal="true" class="hidden fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
    <div class="surface-card rounded-2xl p-5 sm:p-6 max-w-xl w-full max-h-[88vh] flex flex-col shadow-2xl">
      <div class="flex items-center justify-between gap-3 border-b border-[#23304C] pb-3.5 mb-4">
        <div>
          <h3 class="text-base sm:text-lg font-extrabold text-white">Klasemen Sementara (Live)</h3>
          <p class="text-[11px] text-slate-400">Menggabungkan peserta yang sedang bermain &amp; yang sudah selesai</p>
        </div>
        <button type="button" onclick="closeLiveLeaderboardModal()" class="p-1.5 rounded-lg bg-[#0B1120] border border-[#23304C] text-slate-300 hover:text-white cursor-pointer text-xs font-bold">✕</button>
      </div>
      <div class="inline-flex items-center gap-1 p-1 bg-[#0B1120] border border-[#23304C] rounded-xl w-fit mb-3">
        <button id="live-lb-tab-ind" type="button" onclick="switchLiveLbModalTab('individual')" class="px-3 py-1 rounded-lg text-xs font-bold cursor-pointer bg-amber-400 text-slate-950">Individu</button>
        <button id="live-lb-tab-team" type="button" onclick="switchLiveLbModalTab('team')" class="px-3 py-1 rounded-lg text-xs font-bold cursor-pointer text-slate-300 hover:text-white">Tim / Kru</button>
      </div>
      <div id="live-lb-modal-body" class="flex-1 overflow-y-auto bg-[#0B1120] border border-[#23304C] rounded-xl divide-y divide-[#23304C]/70"></div>
    </div>
  </div>

  <!-- MODAL LIGHTBOX ZOOM GAMBAR SOAL -->
  <div id="modal-quiz-image-zoom" role="dialog" aria-modal="true" aria-label="Perbesar ilustrasi soal" onclick="if(event.target===this) closeQuizImageZoom()" class="hidden fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4">
    <div class="relative max-w-4xl w-full bg-[#0B1120] border border-[#23304C] rounded-2xl p-3 sm:p-4 shadow-2xl space-y-3">
      <div class="flex items-center justify-between gap-3 px-1">
        <span id="quiz-zoom-title" class="text-xs font-bold text-slate-300 truncate">Ilustrasi Soal</span>
        <button type="button" onclick="closeQuizImageZoom()" class="px-3 py-1 rounded-lg bg-[#131C31] hover:bg-slate-800 border border-[#23304C] text-xs font-bold text-white cursor-pointer">Tutup (Esc)</button>
      </div>
      <div class="max-h-[78vh] overflow-auto flex items-center justify-center rounded-xl bg-slate-950/70 p-2">
        <img id="quiz-zoom-img" alt="Ilustrasi soal diperbesar" referrerpolicy="no-referrer" class="max-h-[72vh] w-auto object-contain rounded-lg">
      </div>
    </div>
  </div>

  <!-- MODAL QR CODE UNDANGAN RUANG -->
  <div id="modal-admin-qr" role="dialog" aria-modal="true" aria-label="QR Code Undangan Ruang" onclick="if(event.target===this) closeAdminQrModal()" class="hidden fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
    <div class="surface-card border border-amber-400/35 rounded-2xl p-6 max-w-sm w-full shadow-2xl text-center space-y-4">
      <div>
        <div class="text-xs font-bold text-amber-300">Undangan Peserta Instan</div>
        <h3 id="admin-qr-room-label" class="text-lg font-extrabold text-white mt-0.5 font-mono-num">Ruang Umum</h3>
        <p class="text-xs text-slate-400 mt-1">Pindai QR code di bawah untuk langsung masuk ke ruang kuis ini.</p>
      </div>
      <div id="admin-qr-svg-wrap" class="bg-white p-3.5 rounded-2xl inline-flex items-center justify-center mx-auto shadow-lg"></div>
      <div id="admin-qr-url-text" class="bg-[#0B1120] border border-[#23304C] rounded-lg px-3 py-2 text-[11px] font-mono-num text-slate-300 break-all"></div>
      <div class="flex gap-2">
        <button type="button" onclick="copyQrRoomLink()" class="flex-1 bg-sky-400 hover:bg-sky-300 text-slate-950 font-extrabold text-xs py-2.5 rounded-xl cursor-pointer">Salin Link</button>
        <button type="button" onclick="closeAdminQrModal()" class="flex-1 bg-[#0B1120] hover:bg-slate-800 text-white font-bold text-xs py-2.5 rounded-xl border border-[#23304C] cursor-pointer">Tutup</button>
      </div>
    </div>
  </div>

  <!-- OVERLAY MODE PROYEKTOR / LAYAR PENUH -->
  <div id="modal-admin-projector" role="dialog" aria-modal="true" aria-label="Mode Proyektor Klasemen Langsung" class="hidden fixed inset-0 z-50 bg-[#0B1120] overflow-y-auto p-5 sm:p-8 flex flex-col">
    <div class="max-w-6xl w-full mx-auto flex-1 flex flex-col gap-6">
      <div class="flex flex-wrap items-center justify-between gap-4 border-b border-[#23304C] pb-4">
        <div class="space-y-1">
          <div class="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span id="projector-room-badge" class="px-2.5 py-1 rounded-md bg-sky-500/20 text-sky-300 font-mono-num">Ruang: Umum</span>
            <span id="projector-mode-label" class="px-2.5 py-1 rounded-md bg-amber-400/15 text-amber-300">Mode Live · Klasik</span>
            <span id="projector-countdown-badge" class="hidden px-2.5 py-1 rounded-md bg-emerald-500/20 text-emerald-300 font-mono-num">Sisa Waktu: 00:00</span>
          </div>
          <h2 class="text-2xl sm:text-3xl font-extrabold text-white">Tampilan Proyektor Kelas</h2>
        </div>
        <button type="button" onclick="closeAdminProjector()" class="arcade-btn bg-[#131C31] hover:bg-slate-800 text-white border border-[#23304C] font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl cursor-pointer">Keluar Proyektor (Esc)</button>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1">
        <div class="lg:col-span-4 surface-card rounded-2xl p-6 flex flex-col items-center justify-center text-center space-y-4">
          <div class="text-xs font-bold uppercase tracking-wider text-amber-300">Gabung Sekarang</div>
          <div id="projector-qr-svg" class="bg-white p-3.5 rounded-2xl shadow-xl inline-flex items-center justify-center"></div>
          <div>
            <div class="text-xs text-slate-400">Kode Ruang</div>
            <div id="projector-room-code" class="text-3xl font-extrabold font-mono-num text-white tracking-wider mt-0.5">UMUM</div>
          </div>
          <div class="w-full grid grid-cols-2 gap-2 pt-2 border-t border-[#23304C] text-xs">
            <div class="bg-[#0B1120] rounded-xl p-2.5">
              <div class="text-slate-400">Standby</div>
              <div id="projector-standby-count" class="text-xl font-extrabold font-mono-num text-sky-300">0</div>
            </div>
            <div class="bg-[#0B1120] rounded-xl p-2.5">
              <div class="text-slate-400">Aktif/Selesai</div>
              <div id="projector-playing-count" class="text-xl font-extrabold font-mono-num text-emerald-300">0</div>
            </div>
          </div>
          <div id="projector-waiting-wrap" class="hidden w-full text-left pt-2">
            <div class="text-[11px] font-bold text-slate-400 mb-1.5">Peserta Standby Terbaru</div>
            <div id="projector-waiting-list" class="flex flex-wrap gap-1.5"></div>
          </div>
        </div>

        <div class="lg:col-span-8 surface-card rounded-2xl p-6 flex flex-col space-y-4">
          <div id="projector-boss-hud" class="hidden rounded-xl border border-rose-500/45 bg-rose-950/35 p-4 space-y-2"></div>
          <div id="projector-podium" class="hidden grid grid-cols-3 gap-2.5 items-end"></div>
          <div class="flex items-center justify-between">
            <h3 class="text-lg sm:text-xl font-extrabold text-white">Klasemen Langsung (Top 8)</h3>
            <span id="projector-standings-subtitle" class="text-xs text-slate-400 font-mono-num">Menunggu peserta memulai...</span>
          </div>
          <div id="projector-standings-list" class="space-y-2.5 flex-1"></div>
          <div id="projector-reactions-feed" class="hidden pt-2 border-t border-[#23304C] flex flex-wrap gap-1.5"></div>
        </div>
      </div>
    </div>
  </div>

  <div id="toast-banner" role="status" class="hidden fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-[#131C31] text-white border border-amber-400/50 px-5 py-3 rounded-xl shadow-2xl text-xs sm:text-sm font-bold max-w-[calc(100vw-2rem)] text-center"></div>
`;
