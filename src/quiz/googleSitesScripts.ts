export function buildGoogleSitesScripts(
  serializedQuestions: string,
  serializedConfig: string,
  defaultAppId: string,
  serializedSettings: string,
  initialRoomCode: string
): string {
  return String.raw`  <script>
    var DEFAULT_QUESTIONS_DATA = ${serializedQuestions};
    var FIREBASE_CONFIG = ${serializedConfig};
    var DEFAULT_APP_ID = ${JSON.stringify(defaultAppId)};
    var DEFAULT_QUIZ_SETTINGS = ${serializedSettings};
    var INITIAL_ROOM_CODE = ${JSON.stringify(initialRoomCode)};
    var STALE_ACTIVE_PLAYER_MS = 30 * 60 * 1000;
    var MUTE_STORAGE_KEY = 'quiz_sfx_muted_v1';
    var ROOM_CODE_STORAGE_KEY = 'quiz_active_room_code_v1';
    var CLASS_GALLERY_STORAGE_KEY = 'quiz_completed_classes_gallery_v1';
    var AVATAR_STORAGE_KEY = 'quiz_player_avatar_v1';

    var AVATAR_PRESETS = [
      { id: 'garuda', label: 'Elang Emas', voyageLabel: 'Layar Emas', sailColor: '#fbbf24', trimColor: '#fef3c7', badgeBg: 'bg-amber-400/15', badgeBorder: 'border-amber-400/50', textColor: 'text-amber-300' },
      { id: 'samudra', label: 'Laksamana Biru', voyageLabel: 'Layar Samudra', sailColor: '#38bdf8', trimColor: '#e0f2fe', badgeBg: 'bg-sky-400/15', badgeBorder: 'border-sky-400/50', textColor: 'text-sky-300' },
      { id: 'zamrud', label: 'Penjelajah Zamrud', voyageLabel: 'Layar Zamrud', sailColor: '#34d399', trimColor: '#d1fae5', badgeBg: 'bg-emerald-400/15', badgeBorder: 'border-emerald-400/50', textColor: 'text-emerald-300' },
      { id: 'komodo', label: 'Ksatria Merah', voyageLabel: 'Layar Delima', sailColor: '#fb7185', trimColor: '#ffe4e6', badgeBg: 'bg-rose-400/15', badgeBorder: 'border-rose-400/50', textColor: 'text-rose-300' },
      { id: 'bintang', label: 'Navigasi Ungu', voyageLabel: 'Layar Bintang', sailColor: '#c084fc', trimColor: '#f3e8ff', badgeBg: 'bg-purple-400/15', badgeBorder: 'border-purple-400/50', textColor: 'text-purple-300' },
      { id: 'karang', label: 'Nakhoda Karang', voyageLabel: 'Layar Karang', sailColor: '#22d3ee', trimColor: '#cffafe', badgeBg: 'bg-cyan-400/15', badgeBorder: 'border-cyan-400/50', textColor: 'text-cyan-300' }
    ];
    function getAvatarPreset(id) {
      for (var i = 0; i < AVATAR_PRESETS.length; i++) {
        if (AVATAR_PRESETS[i].id === id) return AVATAR_PRESETS[i];
      }
      return AVATAR_PRESETS[0];
    }
    function getAvatarBadgeSvgHtml(avatarId, isVoyage, sizeClass) {
      var p = getAvatarPreset(avatarId);
      var boxCls = sizeClass || 'w-6 h-6';
      var iconHtml = isVoyage
        ? '<svg viewBox="0 0 24 24" class="w-4/6 h-4/6" aria-hidden="true"><path d="M12 3v12" stroke="' + p.trimColor + '" stroke-width="1.6" stroke-linecap="round"/><path d="M12.5 4.5 Q 19 8.5 17.5 14 L 12.5 14 Z" fill="' + p.sailColor + '"/><path d="M11.5 6.5 Q 6.5 10 7.5 14 L 11.5 14 Z" fill="' + p.trimColor + '" fill-opacity="0.88"/><path d="M4.5 15.5 H 19.5 L 17.2 19.5 H 6.8 Z" fill="#d97706"/></svg>'
        : '<svg viewBox="0 0 24 24" class="w-4/6 h-4/6" aria-hidden="true"><polygon points="12,3 19.5,7.5 19.5,16.5 12,21 4.5,16.5 4.5,7.5" fill="' + p.sailColor + '" fill-opacity="0.22" stroke="' + p.sailColor + '" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="12" r="3" fill="' + p.trimColor + '"/></svg>';
      return '<span class="inline-flex items-center justify-center rounded-lg border shrink-0 ' + boxCls + ' ' + p.badgeBg + ' ' + p.badgeBorder + '">' + iconHtml + '</span>';
    }
    var WAITING_REACTIONS_CLASSIC = ['Siap!', 'Semangat!', 'Gas!', 'Hadir!'];
    var WAITING_REACTIONS_VOYAGE = ['Siap Berlayar!', 'Angkat Sauh!', 'Gas Kru!', 'Ayo!'];
    var WAITING_REACTION_TTL_MS = 12000;
    function getWaitingReactions() {
      return isTeamParticipationAvailable() ? WAITING_REACTIONS_VOYAGE : WAITING_REACTIONS_CLASSIC;
    }
    function isFreshWaitingReaction(p) {
      if (!p || !p.reaction || !p.reactionAt) return false;
      return (Date.now() - p.reactionAt) <= WAITING_REACTION_TTL_MS;
    }
    function getAnswerSpeedBadge(timeTaken, maxTime, isCorrect, isTimeout) {
      if (!isCorrect || isTimeout) return null;
      var safeMax = Math.max(5, Number(maxTime) || 25);
      var ratio = Math.max(0, Number(timeTaken) || 0) / safeMax;
      if (timeTaken <= 4 || ratio <= 0.25) return { label: 'Kilat!', tier: 'lightning' };
      if (timeTaken <= 9 || ratio <= 0.52) return { label: 'Cepat!', tier: 'fast' };
      return { label: 'Tepat!', tier: 'steady' };
    }
    function computePlayerPerformanceStats(history, totalQuestions) {
      var list = Array.isArray(history) ? history : [];
      var denom = Math.max(1, totalQuestions || list.length || 1);
      var corr = 0; var streak = 0; var bestStreak = 0; var totalTimeSec = 0; var timedCount = 0; var fastest = null;
      for (var i = 0; i < list.length; i++) {
        var it = list[i];
        if (it.isCorrect) { corr++; streak++; if (streak > bestStreak) bestStreak = streak; }
        else streak = 0;
        if (typeof it.timeTaken === 'number' && it.timeTaken >= 0) {
          totalTimeSec += it.timeTaken;
          timedCount++;
          if (fastest === null || it.timeTaken < fastest) fastest = it.timeTaken;
        }
      }
      return {
        accuracyPct: Math.round((corr / denom) * 100),
        avgTimeSec: timedCount > 0 ? Math.round((totalTimeSec / timedCount) * 10) / 10 : 0,
        fastestTimeSec: fastest,
        bestStreak: bestStreak,
        totalTimeSec: totalTimeSec
      };
    }

    var ALL_POWERUP_IDS = ['DOUBLE_SCORE', 'FIFTY_FIFTY', 'SHIELD', 'FREEZE_LEADER', 'GLITCH_SHUFFLE', 'TORNADO'];
    var POWERUPS = {
      DOUBLE_SCORE: { id: 'DOUBLE_SCORE', name: 'Skor 2x', kind: 'buff', weight: 10, desc: 'Menggandakan poin pada soal aktif ini!', actionLabel: 'Aktifkan 2x', shortEffect: 'Poin soal ini x2' },
      FIFTY_FIFTY: { id: 'FIFTY_FIFTY', name: '50:50', kind: 'buff', weight: 25, desc: 'Menghapus 2 opsi jawaban yang salah.', actionLabel: 'Hapus 2 Opsi', shortEffect: 'Buang 2 opsi salah' },
      SHIELD: { id: 'SHIELD', name: 'Perisai', kind: 'buff', weight: 20, desc: 'Menangkal otomatis serangan Debuff lawan.', actionLabel: 'Pasang Perisai', shortEffect: 'Kebal Debuff lawan' },
      FREEZE_LEADER: { id: 'FREEZE_LEADER', name: 'Bekukan #1', kind: 'debuff', weight: 18, desc: 'Membekukan layar peringkat #1 aktif selama 4 detik!', actionLabel: 'Bekukan #1', shortEffect: 'Bekukan #1 (4 detik)' },
      GLITCH_SHUFFLE: { id: 'GLITCH_SHUFFLE', name: 'Acak Opsi', kind: 'debuff', weight: 20, desc: 'Mengacak posisi tombol opsi lawan pada soal berikutnya.', actionLabel: 'Acak Lawan', shortEffect: 'Acak opsi lawan' },
      TORNADO: { id: 'TORNADO', name: 'Puting Beliung', kind: 'debuff', weight: 22, desc: 'Badai angin 5 detik mengguncang layar & mengacak opsi lawan!', actionLabel: 'Kirim Badai', shortEffect: 'Guncang & acak (5 detik)' }
    };
    var VOYAGE_POWERUP_OVERRIDES = {
      DOUBLE_SCORE: { name: 'Layar Emas 2x', desc: 'Angin buritan menggandakan poin pelayaran pada soal aktif ini!', actionLabel: 'Pasang Layar', shortEffect: 'Poin berlayar x2' },
      FIFTY_FIFTY: { name: 'Teropong Bajak Laut', desc: 'Teropong navigator menyingkirkan 2 opsi jawaban yang salah.', actionLabel: 'Pakai Teropong', shortEffect: 'Buang 2 opsi salah' },
      SHIELD: { name: 'Lambung Baja', desc: 'Melindungi kapal otomatis dari serangan Debuff bajak laut lawan.', actionLabel: 'Lapisi Kapal', shortEffect: 'Kebal badai & jangkar' },
      FREEZE_LEADER: { name: 'Jangkar Es #1', desc: 'Melempar jangkar es ke kapal pemimpin klasemen selama 4 detik!', actionLabel: 'Lempar Jangkar', shortEffect: 'Tahan kapal #1 (4d)' },
      GLITCH_SHUFFLE: { name: 'Kabut Kompas', desc: 'Mengirim kabut laut yang mengacak arah kompas & opsi lawan!', actionLabel: 'Kirim Kabut', shortEffect: 'Acak kompas lawan' },
      TORNADO: { name: 'Puting Beliung Samudra', desc: 'Badai pusaran 5 detik mengguncang dek kapal & mengacak opsi lawan!', actionLabel: 'Kirim Badai', shortEffect: 'Badai 5d + acak opsi' }
    };
    function getPowerupDisplaySpec(id, mode) {
      var base = POWERUPS[id];
      if (!base) return null;
      var useVoy = (mode || (settings && settings.gameplayMode)) === 'voyage';
      var ov = VOYAGE_POWERUP_OVERRIDES[id];
      return {
        id: id,
        name: useVoy && ov ? ov.name : base.name,
        desc: useVoy && ov ? ov.desc : base.desc,
        actionLabel: useVoy && ov ? ov.actionLabel : base.actionLabel,
        shortEffect: useVoy && ov ? ov.shortEffect : base.shortEffect,
        kind: base.kind,
        isVoyage: useVoy
      };
    }
    function getPowerupSvgHtml(id, sizeCls, mode) {
      var sz = sizeCls || 'w-4 h-4';
      var useVoy = (mode || (settings && settings.gameplayMode)) === 'voyage';
      if (id === 'DOUBLE_SCORE') return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="' + sz + ' text-amber-300" aria-hidden="true"><path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/></svg>';
      if (id === 'FIFTY_FIFTY') {
        if (useVoy) return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="' + sz + ' text-sky-300" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>';
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="' + sz + ' text-sky-300" aria-hidden="true"><circle cx="6" cy="6" r="3"/><path d="M8.12 8.12 12 12"/><path d="M20 4 8.12 15.88"/><circle cx="6" cy="18" r="3"/><path d="M14.8 14.8 20 20"/></svg>';
      }
      if (id === 'SHIELD') return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="' + sz + ' text-emerald-300" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/></svg>';
      if (id === 'FREEZE_LEADER') {
        if (useVoy) return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="' + sz + ' text-cyan-300" aria-hidden="true"><circle cx="12" cy="5" r="3"/><line x1="12" x2="12" y1="22" y2="8"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/></svg>';
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="' + sz + ' text-cyan-300" aria-hidden="true"><line x1="2" x2="22" y1="12" y2="12"/><line x1="12" x2="12" y1="2" y2="22"/><path d="m20 16-4-4 4-4"/><path d="m4 8 4 4-4 4"/><path d="m16 4-4 4-4-4"/><path d="m8 20 4-4 4 4"/></svg>';
      }
      if (id === 'GLITCH_SHUFFLE') return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="' + sz + ' text-fuchsia-300" aria-hidden="true"><path d="m18 14 4 4-4 4"/><path d="m18 2 4 4-4 4"/><path d="M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22"/><path d="M2 6h1.972a4 4 0 0 1 3.6 2.2"/><path d="M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45"/></svg>';
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="' + sz + ' text-rose-300" aria-hidden="true"><path d="M21 4H3"/><path d="M18 8H6"/><path d="M19 12H9"/><path d="M16 16h-6"/><path d="M11 20H9"/></svg>';
    }

    var memoryStorage = {};
    function safeGetStorage(k) {
      try { return window.localStorage.getItem(k); } catch (e) { return memoryStorage[k] || null; }
    }
    function safeSetStorage(k, v) {
      memoryStorage[k] = v;
      try { window.localStorage.setItem(k, v); } catch (e) {}
    }
    function safeRemoveStorage(k) {
      delete memoryStorage[k];
      try { window.localStorage.removeItem(k); } catch (e) {}
    }
    function escapeHtml(s) {
      return String(s == null ? '' : s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function sanitizeRoomCode(raw) {
      return String(raw || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 20);
    }
    function getRoomFirebaseAppId(code) {
      var clean = sanitizeRoomCode(code);
      if (!clean || clean === 'DEFAULT') return DEFAULT_APP_ID;
      return 'quizmrng-room-' + clean;
    }
    function sanitizeImageUrl(raw) {
      if (typeof raw !== 'string') return '';
      var t = raw.trim();
      if (!t) return '';
      if (t.indexOf('https://') === 0 || t.indexOf('http://') === 0 || t.indexOf('data:image/') === 0 || t.indexOf('/') === 0) {
        return t;
      }
      return '';
    }
    function readUrlParam(name) {
      try {
        var params = new URLSearchParams(window.location.search);
        return params.get(name);
      } catch (e) { return null; }
    }

    function getOrCreateDeviceId() {
      var k = 'quiz_device_fingerprint_v1';
      var id = safeGetStorage(k);
      if (!id) {
        var tz = 'UTC';
        try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {}
        var raw = [navigator.userAgent || 'UA', screen.width + 'x' + screen.height, tz, Math.random().toString(36).slice(2, 10)].join('|');
        var h = 0;
        for (var i = 0; i < raw.length; i++) { h = ((h << 5) - h + raw.charCodeAt(i)) | 0; }
        id = 'DEV-' + Math.abs(h).toString(36).toUpperCase() + '-' + Date.now().toString(36).toUpperCase();
        safeSetStorage(k, id);
      }
      return id;
    }

    var myDeviceId = getOrCreateDeviceId();
    var initialParamRoom = readUrlParam('room');
    var activeRoomCode = initialParamRoom !== null
      ? sanitizeRoomCode(initialParamRoom)
      : sanitizeRoomCode(INITIAL_ROOM_CODE || '');
    var initialCompactFlag = readUrlParam('compact') === '1';
    var isAutostartDemo = readUrlParam('autostart') === '1';

    function getStorageScope() { return activeRoomCode || 'default'; }
    function getCustomQuestionsKey() { return 'quiz_custom_questions_v2_' + getStorageScope(); }
    function getSettingsKey() { return 'quiz_settings_v1_' + getStorageScope(); }
    function getCompletedRecordKey() { return 'quiz_completed_record_' + getStorageScope() + '_' + myDeviceId; }
    function getInProgressKey() { return 'quiz_in_progress_v1_' + getStorageScope() + '_' + myDeviceId; }

    var questions = DEFAULT_QUESTIONS_DATA.slice();
    var settings = Object.assign({}, DEFAULT_QUIZ_SETTINGS);
    if (initialCompactFlag) settings.compactMode = true;

    function loadScopedLocalState() {
      var qRaw = safeGetStorage(getCustomQuestionsKey()) || (!activeRoomCode ? safeGetStorage('quiz_custom_questions_v2') : null);
      if (qRaw) {
        try {
          var qp = JSON.parse(qRaw);
          if (Array.isArray(qp) && qp.length > 0) questions = qp;
          else questions = DEFAULT_QUESTIONS_DATA.slice();
        } catch (e) { questions = DEFAULT_QUESTIONS_DATA.slice(); }
      } else {
        questions = DEFAULT_QUESTIONS_DATA.slice();
      }

      var sRaw = safeGetStorage(getSettingsKey());
      settings = Object.assign({}, DEFAULT_QUIZ_SETTINGS);
      if (sRaw) {
        try {
          var sp = JSON.parse(sRaw);
          if (sp && typeof sp === 'object') Object.assign(settings, sp);
        } catch (e) {}
      }
      if (initialCompactFlag) settings.compactMode = true;

      var recRaw = safeGetStorage(getCompletedRecordKey()) || (!activeRoomCode ? safeGetStorage('quiz_completed_record_' + myDeviceId) : null);
      mySavedRecord = null;
      if (recRaw) {
        try { mySavedRecord = JSON.parse(recRaw); } catch (e) { mySavedRecord = null; }
      }
      hasPlayedThisDevice = Boolean(mySavedRecord);

      recoverableProgress = null;
      var ipRaw = safeGetStorage(getInProgressKey());
      if (ipRaw) {
        try {
          var parsedIp = JSON.parse(ipRaw);
          if (parsedIp && parsedIp.playerName && (Date.now() - (parsedIp.savedAt || 0) < STALE_ACTIVE_PLAYER_MS)) {
            recoverableProgress = parsedIp;
          }
        } catch (e) {}
      }
    }

    var mySavedRecord = null;
    var hasPlayedThisDevice = false;
    var recoverableProgress = null;
    loadScopedLocalState();

    // Runtime Game State
    var roomGateUnlocked = (initialParamRoom !== null) || isAutostartDemo;
    var currentSessionMode = isAutostartDemo ? 'free' : 'unconfigured';
    var currentLiveRunId = isAutostartDemo ? 'autostart' : 'default';
    var currentSessionState = { mode: currentSessionMode, runId: currentLiveRunId, updatedAt: 0 };
    var sessionCountdownInterval = null;
    var autoFinishTriggered = false;
    var waitingPlayers = [];
    var activePlayers = [];
    var cloudLeaderboard = [];
    var PRIMARY_ADMIN_EMAIL = 'ryandradvn@gmail.com';
    var currentAuthUser = null;
    var guestMode = false;
    var authReady = false;
    var isSigningIn = false;
    var isSigningInAnonymous = false;
    var activeScreen = isAutostartDemo ? 'lobby' : 'login';
    var lobbyTab = 'categories';
    var selectedCategoryHint = null;
    var adminTab = 'session';
    var adminRoomConfirmed = false;
    var reviewFilter = 'all';
    var cloudClassGallery = [];
    var completedClassesGallery = [];
    var galleryLayoutMode = 'gallery';
    var activeGalleryDetailId = null;

    var playDeck = questions.slice();
    var playerName = '';
    var playerAvatarId = safeGetStorage(AVATAR_STORAGE_KEY) || 'garuda';
    var teamModeChoice = 'solo';
    var teamName = '';
    var waitingJoinedAt = 0;
    var currentQuestionIndex = 0;
    var score = 0;
    var correctCount = 0;
    var timeLeft = 25;
    var timerInterval = null;
    var globalTimeLeft = 0;
    var totalGlobalSeconds = 0;
    var globalTimerInterval = null;
    var preCountdownValue = null;
    var preCountdownTimer = null;
    var playerHistory = [];
    var powerupInventory = [null, null];
    var currentStreak = 0;
    var doubleScoreActive = false;
    var powerupUsedThisQuestion = false;
    var immuneQuestionsRemaining = 0;
    var glitchShuffleForNext = false;
    var awardedDebuffMilestones = [];
    var isFrozen = false;
    var freezeInterval = null;
    var tornadoCountdown = 0;
    var tornadoAttackerName = '';
    var tornadoInterval = null;
    var dockedIslandModal = null;
    var visitedIslands = [];
    var helmAnimInterval = null;
    var lbStandingsTab = 'individual';
    var adminLbTab = 'individual';
    var liveLbModalTab = 'individual';
    var currentOptionOrder = [0, 1, 2, 3];
    var eliminatedIndices = [];
    var selectedMultipleIndices = [];
    var questionFeedbackShown = false;
    var isImageZoomOpen = false;
    var isAdminQrModalOpen = false;
    var isAdminProjectorOpen = false;
    var pendingConfirmCallback = null;
    var importPreviewResult = { questions: [], errors: [], format: 'csv' };

    // New gameplay state (Survival, Boss Raid, Wager, Blitz, Fever, Hint, ORDER/MATCH, Host-Paced, Reactions)
    var hintsLeft = 2;
    var hintRevealedThisQuestion = false;
    var feverStreak = 0;
    var pendingWagerChoices = [];
    var selectedWager = 0;
    var maxWagerWon = 0;
    var livesLeft = 3;
    var maxLives = 3;
    var isEliminated = false;
    var bossState = null;
    var damageDealt = 0;
    var liveReactions = [];
    var lastReactionSentAt = 0;
    var orderSelection = [];
    var matchSelection = [];
    var matchRightOrder = [];
    var matchActiveLeft = null;
    var currentQuestionIsBlitz = false;
    var currentQuestionIsWager = false;
    var lastFeedbackMeta = {};
    var hostPacedSyncedIndex = -1;
    var hostPacedSyncedPhase = 'question';

    var BOSS_PRESETS = {
      buto_ijo: { id: 'buto_ijo', name: 'Buto Ijo Penjaga Hutan', subtitle: 'Raksasa Zamrud Tanah Jawa', baseHp: 2200, weakness: 'Logika & Wawasan' },
      naga_basuki: { id: 'naga_basuki', name: 'Naga Basuki Sang Samudra', subtitle: 'Naga Penjaga Kawah & Lautan', baseHp: 2800, weakness: 'Kecepatan & Kombo' },
      kraken_jawa: { id: 'kraken_jawa', name: 'Kraken Laut Jawa', subtitle: 'Penguasa Palung Nusantara', baseHp: 3400, weakness: 'Kerja Sama Tim' }
    };
    var LIVE_REACTION_PRESETS = [
      { kind: 'cheer', label: 'Semangat!', badgeCls: 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200' },
      { kind: 'fire', label: 'Panas!', badgeCls: 'bg-amber-500/20 border-amber-400/50 text-amber-200' },
      { kind: 'clap', label: 'Keren!', badgeCls: 'bg-sky-500/20 border-sky-400/50 text-sky-200' },
      { kind: 'shock', label: 'Gokil!', badgeCls: 'bg-fuchsia-500/20 border-fuchsia-400/50 text-fuchsia-200' },
      { kind: 'boss_alert', label: 'Serang!', badgeCls: 'bg-rose-500/20 border-rose-400/50 text-rose-200' }
    ];
    var BONUS_INTERACTIVE_QUESTIONS = [
      {
        id: 'int-order-01', category: 'Wawasan Nusantara', type: 'ORDER', time: 30,
        question: 'Urutkan pulau-pulau besar Indonesia berikut dari wilayah paling BARAT hingga paling TIMUR!',
        orderItems: ['Sumatera', 'Jawa', 'Kalimantan', 'Papua'],
        hint: 'Dimulai dari ujung barat Nusantara (Sumatera) menuju ujung timur.',
        explanation: 'Secara geografis dari barat ke timur, urutannya adalah Sumatera -> Jawa -> Kalimantan -> Papua.'
      },
      {
        id: 'int-order-02', category: 'Logika & Hitungan', type: 'ORDER', time: 30,
        question: 'Susun tahapan siklus hidup kupu-kupu berikut dari fase paling awal hingga dewasa!',
        orderItems: ['Telur', 'Ulat (Larva)', 'Kepompong (Pupa)', 'Kupu-kupu Dewasa'],
        hint: 'Fase awal menetas dari induk, lalu memakan daun sebelum bermetamorfosis.',
        explanation: 'Metamorfosis sempurna kupu-kupu berlangsung berurutan: Telur -> Ulat -> Kepompong -> Kupu-kupu.'
      },
      {
        id: 'int-match-01', category: 'Wawasan Nusantara', type: 'MATCH', time: 35,
        question: 'Pasangkan setiap rumah adat tradisional di sebelah kiri dengan daerah asalnya yang tepat!',
        matchPairs: [
          { left: 'Rumah Gadang', right: 'Sumatera Barat' },
          { left: 'Joglo', right: 'Jawa Tengah & DIY' },
          { left: 'Tongkonan', right: 'Toraja (Sulawesi Selatan)' },
          { left: 'Honai', right: 'Papua Pegunungan' }
        ],
        hint: 'Tongkonan identik dengan ukiran Toraja, sedangkan Honai berbentuk bulat dari Papua.',
        explanation: 'Rumah Gadang berasal dari Minangkabau (Sumbar), Joglo dari Jawa, Tongkonan dari Toraja, dan Honai dari Papua.'
      },
      {
        id: 'int-match-02', category: 'Manusia & Hewan', type: 'MATCH', time: 35,
        question: 'Pasangkan organ tubuh manusia berikut dengan fungsi utamanya!',
        matchPairs: [
          { left: 'Jantung', right: 'Memompa darah ke seluruh tubuh' },
          { left: 'Paru-paru', right: 'Pertukaran oksigen & karbon dioksida' },
          { left: 'Ginjal', right: 'Menyaring limbah menjadi urine' },
          { left: 'Hati (Liver)', right: 'Menetralkan racun & produksi empedu' }
        ],
        hint: 'Paru-paru berperan dalam pernapasan, sedangkan ginjal memproduksi urine.',
        explanation: 'Setiap organ vital bekerja selaras: jantung memompa darah, paru-paru menukar gas, ginjal menyaring urine, dan hati menetralisir racun.'
      }
    ];

    // ==================== WEB AUDIO SYNTH SFX ====================
    var audioCtx = null;
    var isMuted = safeGetStorage(MUTE_STORAGE_KEY) === '1';

    function getAudioCtx() {
      if (!audioCtx) {
        var C = window.AudioContext || window.webkitAudioContext;
        if (C) audioCtx = new C();
      }
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(function() {});
      }
      return audioCtx;
    }
    function playTone(freq, dur, type, gainVal, delay, endFreq) {
      if (isMuted) return;
      var ctx = getAudioCtx();
      if (!ctx) return;
      try {
        var now = ctx.currentTime + (delay || 0);
        var osc = ctx.createOscillator();
        var g = ctx.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freq, now);
        if (endFreq && endFreq !== freq) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
        }
        g.gain.setValueAtTime(gainVal || 0.08, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(now); osc.stop(now + dur + 0.02);
      } catch (e) {}
    }
    function playPopClickFx() { playTone(460, 0.06, 'sine', 0.045, 0, 680); }
    function playCountdownTickFx(step) { playTone(step === 3 ? 440 : step === 2 ? 523.25 : 659.25, 0.14, 'triangle', 0.09, 0); }
    function playCountdownGoFx() {
      playTone(523.25, 0.09, 'triangle', 0.08, 0);
      playTone(783.99, 0.11, 'triangle', 0.09, 0.07);
      playTone(1046.5, 0.22, 'triangle', 0.1, 0.14);
    }
    function playUrgentTickFx() { playTone(880, 0.045, 'square', 0.025, 0, 660); }
    function playCorrectFx() {
      playTone(523.25, 0.1, 'triangle', 0.09, 0);
      playTone(659.25, 0.12, 'triangle', 0.09, 0.07);
      playTone(783.99, 0.18, 'sine', 0.08, 0.14);
    }
    function playStreakComboFx(streak) {
      var boost = Math.min(8, Math.max(0, streak - 2));
      var root = 587.33 * Math.pow(2, boost / 12);
      playTone(root, 0.1, 'sine', 0.07, 0);
      playTone(root * 1.25, 0.12, 'triangle', 0.08, 0.06);
      playTone(root * 1.5, 0.18, 'triangle', 0.08, 0.12);
    }
    function playWrongFx() {
      playTone(230, 0.16, 'sawtooth', 0.055, 0, 175);
      playTone(170, 0.22, 'sawtooth', 0.05, 0.1, 130);
    }
    function playPowerupFx() {
      playTone(587.33, 0.09, 'sine', 0.08, 0);
      playTone(880, 0.11, 'triangle', 0.08, 0.06);
      playTone(1174.66, 0.18, 'sine', 0.07, 0.12);
    }
    function playFreezeFx() {
      playTone(987.77, 0.08, 'sine', 0.07, 0);
      playTone(740, 0.12, 'sine', 0.07, 0.06);
      playTone(523.25, 0.22, 'sine', 0.06, 0.12);
    }
    function playTornadoFx() {
      playTone(170, 0.25, 'sawtooth', 0.065, 0, 340);
      playTone(320, 0.28, 'triangle', 0.06, 0.14, 150);
      playTone(220, 0.3, 'sawtooth', 0.05, 0.3, 120);
    }
    function playIslandDockFx() {
      playTone(392.0, 0.1, 'triangle', 0.08, 0);
      playTone(493.88, 0.12, 'triangle', 0.085, 0.08);
      playTone(587.33, 0.15, 'triangle', 0.09, 0.16);
      playTone(783.99, 0.24, 'sine', 0.08, 0.24);
    }
    function playChestRewardFx() {
      playTone(587.33, 0.09, 'sine', 0.08, 0);
      playTone(783.99, 0.11, 'triangle', 0.085, 0.07);
      playTone(1046.5, 0.22, 'triangle', 0.095, 0.14);
    }
    function playFinishFx() {
      playTone(523.25, 0.11, 'triangle', 0.08, 0);
      playTone(659.25, 0.11, 'triangle', 0.08, 0.09);
      playTone(783.99, 0.13, 'triangle', 0.08, 0.18);
      playTone(1046.5, 0.28, 'triangle', 0.095, 0.28);
      playTone(1318.51, 0.32, 'sine', 0.065, 0.36);
    }

    var MUTE_ON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4 text-emerald-400" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
    var MUTE_OFF_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4 text-rose-400" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" x2="16" y1="9" y2="15"/><line x1="16" x2="22" y1="9" y2="15"/></svg>';

    function updateMuteButtonsUI() {
      var btns = document.querySelectorAll('[data-mute-btn="true"]');
      for (var i = 0; i < btns.length; i++) {
        btns[i].innerHTML = isMuted ? MUTE_OFF_SVG : MUTE_ON_SVG;
        var label = isMuted ? 'Aktifkan suara efek' : 'Bisukan suara efek';
        btns[i].setAttribute('aria-label', label);
        btns[i].setAttribute('title', label);
      }
    }
    function toggleMute() {
      isMuted = !isMuted;
      safeSetStorage(MUTE_STORAGE_KEY, isMuted ? '1' : '0');
      updateMuteButtonsUI();
      if (!isMuted) playPopClickFx();
    }

    var toastTimer = null;
    function showToast(msg) {
      var el = document.getElementById('toast-banner');
      if (!el) return;
      el.textContent = msg;
      el.classList.remove('hidden');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function() { el.classList.add('hidden'); }, 3400);
    }

    function applyCompactModeUI() {
      var body = document.getElementById('app-body');
      var lobby = document.getElementById('screen-start');
      var quizCard = document.getElementById('quiz-card');
      var qText = document.getElementById('question-text');
      if (body) {
        body.className = 'min-h-screen flex flex-col items-center justify-start px-3 pb-20 ' + (settings.compactMode ? 'pt-2 sm:p-4' : 'pt-4 sm:p-6');
      }
      if (lobby) {
        lobby.className = 'surface-card rounded-2xl shadow-xl ' + (settings.compactMode ? 'p-4 sm:p-6' : 'p-5 sm:p-9') + (activeScreen !== 'lobby' ? ' hidden' : '');
      }
      if (quizCard) {
        quizCard.className = 'relative surface-card rounded-2xl shadow-xl overflow-hidden ' + (settings.compactMode ? 'p-4 sm:p-6' : 'p-5 sm:p-8');
      }
      if (qText) {
        qText.className = 'font-bold leading-snug text-white ' + (settings.compactMode ? 'text-base sm:text-xl mb-4' : 'text-lg sm:text-2xl mb-5');
      }
    }

    function updateLoginScreenUI() {
      var backBtn = document.getElementById('btn-login-back');
      if (backBtn) backBtn.classList.toggle('hidden', !(guestMode || (currentAuthUser && currentAuthUser.isAnonymous)));
      var anyBusy = isSigningIn || isSigningInAnonymous;
      var gBtn = document.getElementById('btn-google-login');
      var gTxt = document.getElementById('btn-google-login-text');
      if (gBtn) gBtn.disabled = anyBusy;
      if (gTxt) gTxt.textContent = isSigningIn ? 'Menghubungkan Gmail...' : 'Masuk dengan Gmail';
      var aBtn = document.getElementById('btn-anonymous-login');
      var aTxt = document.getElementById('btn-anonymous-login-text');
      if (aBtn) aBtn.disabled = anyBusy;
      if (aTxt) aTxt.textContent = isSigningInAnonymous ? 'Menyiapkan Sesi Tamu...' : 'Masuk sebagai Tamu (Cloud)';
    }
    function showLoginError(msg) {
      var el = document.getElementById('login-error-alert');
      if (!el) return;
      if (msg) {
        el.textContent = msg;
        el.classList.remove('hidden');
      } else {
        el.textContent = '';
        el.classList.add('hidden');
      }
    }
    function openLoginScreen() {
      showLoginError('');
      showScreen('login');
    }
    function handleGuestLoginClick() {
      showLoginError('');
      guestMode = true;
      showScreen('lobby');
      updateLobbyUI();
    }
    function handleAnonymousLoginClick() {
      if (isSigningIn || isSigningInAnonymous) return;
      showLoginError('');
      if (!window.signInAnonymouslyCloud) {
        showLoginError('Layanan login Tamu Cloud sedang dimuat. Silakan coba sesaat lagi.');
        return;
      }
      isSigningInAnonymous = true;
      updateLoginScreenUI();
      window.signInAnonymouslyCloud().then(function(profile) {
        isSigningInAnonymous = false;
        currentAuthUser = profile;
        guestMode = false;
        showScreen('lobby');
        updateLobbyUI();
        showToast('Masuk sebagai Tamu Cloud');
      }).catch(function(err) {
        isSigningInAnonymous = false;
        updateLoginScreenUI();
        showLoginError((err && err.friendlyMessage) ? err.friendlyMessage : 'Login Tamu Cloud gagal. Silakan coba Mode Lokal.');
      });
    }
    function handleGoogleLoginClick() {
      if (isSigningIn || isSigningInAnonymous) return;
      showLoginError('');
      if (!window.signInWithGooglePopupCloud) {
        showLoginError('Layanan login Gmail sedang dimuat. Silakan coba sesaat lagi.');
        return;
      }
      isSigningIn = true;
      updateLoginScreenUI();
      window.signInWithGooglePopupCloud().then(function(profile) {
        isSigningIn = false;
        currentAuthUser = profile;
        guestMode = false;
        var pInput = document.getElementById('player-name');
        if (pInput && !pInput.value.trim() && profile.displayName) {
          pInput.value = String(profile.displayName).slice(0, 20);
        }
        showScreen('lobby');
        updateLobbyUI();
        showToast('Masuk sebagai ' + profile.displayName);
      }).catch(function(err) {
        isSigningIn = false;
        updateLoginScreenUI();
        showLoginError((err && err.friendlyMessage) ? err.friendlyMessage : 'Login Gmail gagal. Silakan coba lagi atau masuk sebagai Tamu.');
      });
    }
    function handleGoogleLogoutClick() {
      if (window.signOutFirebaseCloud) {
        window.signOutFirebaseCloud().catch(function() {});
      }
      currentAuthUser = null;
      guestMode = false;
      closeAdminPinModal();
      showLoginError('');
      showScreen('login');
      updateLobbyUI();
      showToast('Berhasil keluar dari sesi.');
    }
    window.onAuthProfileChanged = function(profile) {
      authReady = true;
      currentAuthUser = profile || null;
      if (profile) {
        guestMode = false;
        if (!profile.isAnonymous) {
          var pInput = document.getElementById('player-name');
          if (pInput && !pInput.value.trim() && profile.displayName) {
            pInput.value = String(profile.displayName).slice(0, 20);
          }
        }
        if (activeScreen === 'login' && !isAutostartDemo) {
          showScreen('lobby');
        }
      }
      updateLoginScreenUI();
      updateLobbyUI();
    };

    function showScreen(name) {
      activeScreen = name;
      var ids = ['login', 'lobby', 'gallery', 'waiting', 'quiz', 'leaderboard', 'admin'];
      for (var i = 0; i < ids.length; i++) {
        var sec = document.getElementById(ids[i] === 'lobby' ? 'screen-start' : 'screen-' + ids[i]);
        if (sec) sec.classList.toggle('hidden', ids[i] !== name);
      }
      var floatingBar = document.getElementById('floating-status-bar');
      if (floatingBar) floatingBar.classList.toggle('hidden', name === 'login');
      if (name === 'login') updateLoginScreenUI();
      window.scrollTo(0, 0);
    }

    // ==================== ENGINE HELPERS ====================
    function getDynamicCategoryStats(qList) {
      var counts = {};
      var order = [];
      for (var i = 0; i < qList.length; i++) {
        var key = String(qList[i].category || 'Umum').trim() || 'Umum';
        if (!counts[key]) { counts[key] = 0; order.push(key); }
        counts[key]++;
      }
      var known = {
        'Manusia & Hewan': { hint: 'Anatomi tubuh, satwa unik, dan adaptasi biologi.', accent: 'text-emerald-400', kind: 'animals' },
        'Logika & Hitungan': { hint: 'Teka-teki logika, deret angka, dan aritmatika cepat.', accent: 'text-sky-400', kind: 'logic' },
        'Wawasan Nusantara': { hint: 'Geografi kepulauan, flora-fauna endemik, dan budaya.', accent: 'text-amber-400', kind: 'nusantara' }
      };
      var customAccents = ['text-fuchsia-400', 'text-cyan-400', 'text-rose-400', 'text-emerald-400'];
      var cIdx = 0;
      return order.map(function(key) {
        var k = known[key];
        if (k) return { key: key, label: key, count: counts[key], hint: k.hint, accent: k.accent, kind: k.kind };
        var acc = customAccents[cIdx % customAccents.length]; cIdx++;
        return { key: key, label: key, count: counts[key], hint: 'Topik khusus kategori ' + key + ' (' + counts[key] + ' pertanyaan siap dikerjakan).', accent: acc, kind: 'custom' };
      });
    }

    function prepareQuizDeck(src, cfg) {
      var deck = src.slice();
      if (cfg.shuffleQuestions) {
        for (var i = deck.length - 1; i > 0; i--) {
          var j = Math.floor(Math.random() * (i + 1));
          var tmp = deck[i]; deck[i] = deck[j]; deck[j] = tmp;
        }
      }
      var limit = Math.max(0, Math.floor(Number(cfg.questionLimit) || 0));
      if (limit > 0 && limit < deck.length) return deck.slice(0, limit);
      return deck;
    }

    function computeShuffledOrder(len, shouldShuffle) {
      var arr = [];
      for (var i = 0; i < len; i++) arr.push(i);
      if (shouldShuffle && arr.length > 1) {
        for (var k = arr.length - 1; k > 0; k--) {
          var j = Math.floor(Math.random() * (k + 1));
          var tmp = arr[k]; arr[k] = arr[j]; arr[j] = tmp;
        }
      }
      return arr;
    }

    function getStreakRewardTarget(n) { return Math.max(3, Math.round((n || 30) * 0.25)); }
    function getDebuffMilestones(n) {
      var ms = [];
      if (n >= 6) ms.push(Math.ceil(n / 2));
      for (var m = 10; m <= n; m += 10) { if (ms.indexOf(m) === -1) ms.push(m); }
      return ms.sort(function(a, b) { return a - b; });
    }
    function getCorrectAnswerDisplay(q) {
      if (q.type === 'MC' || q.type === 'TF') return (q.options || [])[q.answer] || '';
      if (q.type === 'MS') return (q.answer || []).map(function(i) { return (q.options || [])[i]; }).filter(Boolean).join(', ');
      if (q.type === 'ORDER') return (q.orderItems || []).join(' -> ');
      if (q.type === 'MATCH') return (q.matchPairs || []).map(function(p) { return p.left + ' = ' + p.right; }).join(' | ');
      return ((q.acceptedAnswers || [])[0] || '').toUpperCase();
    }
    function normalizeGameplayMode(raw) {
      if (raw === 'voyage' || raw === 'survival' || raw === 'boss_raid') return raw;
      return 'classic';
    }
    function getGameplayModeLabel(mode) {
      var gm = normalizeGameplayMode(mode);
      if (gm === 'voyage') return 'Berlayar Harta Karun';
      if (gm === 'survival') return 'Survival Battle Royale';
      if (gm === 'boss_raid') return 'Boss Raid Nusantara';
      return 'Kuis Klasik';
    }
    function getShuffledIndicesNonIdentity(len) {
      var arr = [];
      for (var i = 0; i < len; i++) arr.push(i);
      if (len <= 1) return arr;
      for (var a = 0; a < 5; a++) {
        for (var i = arr.length - 1; i > 0; i--) {
          var j = Math.floor(Math.random() * (i + 1));
          var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
        }
        var same = arr.every(function(v, idx) { return v === idx; });
        if (!same) return arr;
      }
      var swapped = arr.slice();
      var t = swapped[0]; swapped[0] = swapped[1]; swapped[1] = t;
      return swapped;
    }
    function generateSmartHint(q) {
      if (q && q.hint && String(q.hint).trim()) return String(q.hint).trim();
      if (!q) return 'Baca pertanyaan dengan cermat dan eliminasi opsi yang kurang tepat.';
      if (q.type === 'ORDER' && q.orderItems && q.orderItems.length > 0) {
        return 'Urutan pertama dimulai dari "' + q.orderItems[0] + '", dan urutan terakhir adalah "' + q.orderItems[q.orderItems.length - 1] + '".';
      }
      if (q.type === 'MATCH' && q.matchPairs && q.matchPairs.length > 0) {
        var fp = q.matchPairs[0];
        return 'Salah satu pasangan yang pasti tepat: "' + fp.left + '" dipasangkan dengan "' + fp.right + '".';
      }
      if (q.type === 'TEXT') {
        var first = ((q.acceptedAnswers || [])[0] || '').trim();
        if (first) return 'Jawaban terdiri dari ' + first.length + ' huruf dan diawali huruf "' + first.slice(0, 2).toUpperCase() + '...".';
      }
      if (q.type === 'MS' && Array.isArray(q.answer)) {
        return 'Terdapat tepat ' + q.answer.length + ' jawaban benar pada soal ini. Perhatikan setiap kata kunci!';
      }
      if (q.type === 'TF') return 'Cermati kata mutlak ("selalu", "tidak pernah") yang sering menentukan Benar/Salah.';
      var opts = q.options || [];
      var corr = typeof q.answer === 'number' ? q.answer : 0;
      var wrongIdx = -1;
      for (var i = 0; i < opts.length; i++) { if (i !== corr) { wrongIdx = i; break; } }
      if (wrongIdx >= 0 && opts[wrongIdx]) return 'Eliminasi cerdas: "' + opts[wrongIdx] + '" bukan jawaban yang dicari.';
      return 'Perhatikan kata kunci utama di pertanyaan dan kaitkan dengan topik ' + q.category + '.';
    }
    function getFeverMultiplier(streak, feverOn) {
      if (feverOn === false) return { multiplier: 1, tier: 'none', label: '' };
      if (streak >= 5) return { multiplier: 2, tier: 'super', label: 'SUPER FEVER 2x!' };
      if (streak >= 3) return { multiplier: 1.5, tier: 'fever', label: 'FEVER 1.5x!' };
      return { multiplier: 1, tier: 'none', label: '' };
    }
    function isBlitzQuestion(qIdx, total, q, cfg) {
      if (q && q.isBlitz) return true;
      if (!cfg || !cfg.blitzEnabled) return false;
      if (total >= 4 && qIdx === total - 1) return true;
      return qIdx > 0 && (qIdx + 1) % 5 === 0;
    }
    function getEffectiveQuestionTime(q, isBlitz) {
      var base = Math.max(8, Math.round(Number(q && q.time) || 25));
      if (!isBlitz) return base;
      return Math.max(8, Math.round(base * 0.6));
    }
    function isWagerQuestion(qIdx, total, q, cfg) {
      if (q && q.isWagerRound) return true;
      if (!cfg || !cfg.wagerEnabled) return false;
      if (total < 4) return qIdx === total - 1;
      return qIdx === Math.floor(total / 2) || qIdx === total - 1;
    }
    function computeWagerOptions(currScore) {
      var safe = Math.max(0, Math.round(currScore || 0));
      var basePool = Math.max(200, safe);
      var pcts = [
        { pct: 0, label: 'Aman (0)' },
        { pct: 0.25, label: '25%' },
        { pct: 0.5, label: '50%' },
        { pct: 1, label: 'All-In!' }
      ];
      return pcts.map(function(item) {
        return { label: item.label, amount: item.pct === 0 ? 0 : Math.max(50, Math.round(basePool * item.pct)) };
      });
    }
    function applyWagerOutcome(currScore, baseEarned, wagerAmt, isCorrect) {
      var safeScore = Math.max(0, Math.round(currScore || 0));
      var stake = Math.max(0, Math.round(wagerAmt || 0));
      if (stake === 0) return { nextScore: safeScore + baseEarned, delta: 0 };
      if (isCorrect) return { nextScore: safeScore + baseEarned + stake, delta: stake };
      var lost = Math.min(safeScore, stake);
      return { nextScore: Math.max(0, safeScore - lost), delta: -lost };
    }
    function createInitialBossState(runId, presetId, pCount, qCount, now) {
      var preset = BOSS_PRESETS[presetId] || BOSS_PRESETS.naga_basuki;
      var safeP = Math.max(1, Math.round(pCount || 1));
      var safeQ = Math.max(5, Math.round(qCount || 10));
      var maxHp = Math.round(preset.baseHp + Math.max(0, safeP - 1) * 950 + Math.max(0, safeQ - 10) * 90);
      return {
        runId: runId || 'default',
        bossId: preset.id,
        bossName: preset.name,
        maxHp: maxHp,
        currentHp: maxHp,
        phase: 1,
        totalDamageDealt: 0,
        hitsCount: 0,
        updatedAt: now || Date.now()
      };
    }
    function computeBossDamage(pointsEarned, streak, isBlitz) {
      var pts = Math.max(0, Math.round(pointsEarned || 0));
      if (pts <= 0) return { damage: 0, isCrit: false };
      var isCrit = streak >= 3 || Boolean(isBlitz) || pts >= 1600;
      var base = Math.max(120, Math.round(pts * 0.3));
      return { damage: isCrit ? Math.round(base * 1.45) : base, isCrit: isCrit };
    }
    function applyBossDamageToState(prev, attackerName, dmg, isCrit, now) {
      var cleanDmg = Math.max(0, Math.round(dmg || 0));
      var nextHp = Math.max(0, (prev.currentHp || 0) - cleanDmg);
      var ratio = prev.maxHp > 0 ? (nextHp / prev.maxHp) : 0;
      var nextPhase = ratio <= 0.3 ? 3 : (ratio <= 0.65 ? 2 : 1);
      var escalated = nextPhase > (prev.phase || 1) && nextHp > 0;
      var ts = now || Date.now();
      return Object.assign({}, prev, {
        currentHp: nextHp,
        phase: nextPhase,
        totalDamageDealt: (prev.totalDamageDealt || 0) + cleanDmg,
        hitsCount: (prev.hitsCount || 0) + (cleanDmg > 0 ? 1 : 0),
        lastAttackerName: attackerName || prev.lastAttackerName,
        lastHitDamage: cleanDmg > 0 ? cleanDmg : prev.lastHitDamage,
        lastHitCrit: isCrit,
        lastHitAt: cleanDmg > 0 ? ts : prev.lastHitAt,
        bossCounterAttackAt: escalated ? ts : prev.bossCounterAttackAt,
        defeatedAt: nextHp <= 0 ? (prev.defeatedAt || ts) : prev.defeatedAt,
        updatedAt: ts
      });
    }
    function applySurvivalOutcome(currLives, maxL, isCorrect, shielded, streakAfter) {
      if (isCorrect) {
        var shouldHeal = currLives < maxL && streakAfter > 0 && streakAfter % 4 === 0;
        var nl = shouldHeal ? Math.min(maxL, currLives + 1) : currLives;
        return { nextLives: nl, lostLife: false, healedLife: nl > currLives, eliminated: false, shielded: false };
      }
      if (shielded) {
        return { nextLives: currLives, lostLife: false, healedLife: false, eliminated: false, shielded: true };
      }
      var next = Math.max(0, currLives - 1);
      return { nextLives: next, lostLife: next < currLives, healedLife: false, eliminated: next <= 0, shielded: false };
    }
    function rollIslandPackageReward(biome) {
      var b = biome || 'spice';
      if (b === 'treasure') return { title: 'Peti Harta Karun Emas', bonusPoints: 300, extraHint: 1, healHeart: false };
      if (b === 'coral') return { title: 'Paket Kompas Karang', bonusPoints: 160, extraHint: 1, healHeart: false };
      if (b === 'volcanic') return { title: 'Jimat Api Vulkanik', bonusPoints: 200, extraHint: 0, healHeart: true };
      if (b === 'highland') return { title: 'Gulungan Navigasi Tinggi', bonusPoints: 180, extraHint: 1, healHeart: false };
      if (b === 'emerald') return { title: 'Bekal Jamrud Nusantara', bonusPoints: 220, extraHint: 0, healHeart: true };
      return { title: 'Paket Rempah Nusantara', bonusPoints: 150, extraHint: 0, healHeart: false };
    }
    function filterFreshActivePlayers(list) {
      var now = Date.now();
      return (list || []).filter(function(p) {
        var ref = p.lastSeen || p.startedAt || 0;
        return now - ref <= STALE_ACTIVE_PLAYER_MS;
      });
    }
    function isFreeSessionMode(m) {
      return m === 'free_waiting' || m === 'free';
    }
    function isLiveSessionMode(m) {
      return m === 'live_waiting' || m === 'live_started';
    }
    function getSessionLockFlags() {
      var fresh = filterFreshActivePlayers(activePlayers);
      var hasFree = cloudLeaderboard.length > 0 || fresh.some(function(p) { return p.mode === 'free' || !p.mode; });
      var hasLive = currentSessionMode === 'live_started' || fresh.some(function(p) { return p.mode === 'live_started'; }) || (cloudLeaderboard.length > 0 && isLiveSessionMode(currentSessionMode));
      return {
        hasFreeEngagement: hasFree,
        hasLiveEngagement: hasLive,
        isFreeLockedOut: isLiveSessionMode(currentSessionMode) && hasLive,
        isLiveLockedOut: isFreeSessionMode(currentSessionMode) && hasFree,
        freshActiveCount: fresh.length,
        waitingCount: waitingPlayers.length
      };
    }
    function getConfiguredPowerups() {
      if (!settings || settings.enabledPowerups === undefined || !Array.isArray(settings.enabledPowerups)) {
        return ALL_POWERUP_IDS.slice();
      }
      var seen = {};
      var res = [];
      for (var i = 0; i < settings.enabledPowerups.length; i++) {
        var pid = settings.enabledPowerups[i];
        if (POWERUPS[pid] && !seen[pid]) {
          seen[pid] = true;
          res.push(pid);
        }
      }
      return res;
    }
    function getEnabledPowerups() {
      if (!isGamificationActive()) return [];
      return getConfiguredPowerups();
    }
    function isPowerupEnabled(id) {
      return getEnabledPowerups().indexOf(id) !== -1;
    }
    function isStreakRewardActive() {
      if (!isGamificationActive()) return false;
      if (settings && settings.streakEnabled === false) return false;
      return getEnabledPowerups().length > 0;
    }
    function isMilestoneDropActive() {
      if (!isGamificationActive()) return false;
      if (settings && settings.milestoneDropsEnabled === false) return false;
      var list = getEnabledPowerups();
      for (var i = 0; i < list.length; i++) {
        if (POWERUPS[list[i]] && POWERUPS[list[i]].kind === 'debuff') return true;
      }
      return false;
    }
    function rollPowerup(onlyKind) {
      var allowed = getEnabledPowerups();
      var pool = allowed.map(function(k) { return POWERUPS[k]; }).filter(function(p) { return p && (!onlyKind || p.kind === onlyKind); });
      if (pool.length === 0) return null;
      var total = pool.reduce(function(s, p) { return s + p.weight; }, 0);
      var r = Math.random() * total;
      for (var i = 0; i < pool.length; i++) {
        if (r < pool[i].weight) return pool[i].id;
        r -= pool[i].weight;
      }
      return pool[0] ? pool[0].id : null;
    }

    function isGlobalQuizTimerActive() {
      var rawMins = (currentSessionState && currentSessionState.durationMinutes !== undefined)
        ? currentSessionState.durationMinutes
        : settings.quizDurationMinutes;
      var mins = Number(rawMins) || 0;
      return mins > 0 && currentSessionMode !== 'unconfigured' && currentSessionMode !== 'ended';
    }
    function formatCountdownClock(totalSecs) {
      var safe = Math.max(0, Math.floor(Number(totalSecs) || 0));
      var m = Math.floor(safe / 60);
      var s = safe % 60;
      return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
    }
    function createStartedSessionState(mode, runId, durationMinutes, now) {
      var ts = now || Date.now();
      var mins = Math.max(0, Math.floor(Number(durationMinutes) || 0));
      var st = {
        mode: mode,
        runId: runId,
        updatedAt: ts,
        startedAt: ts,
        durationMinutes: mins
      };
      if (mins > 0) {
        st.endsAt = ts + mins * 60000;
      }
      if (settings && settings.hostPaced && mode === 'live_started') {
        st.syncQuestionIndex = 0;
        st.syncPhase = 'question';
        st.syncQuestionStartedAt = ts;
      }
      return st;
    }
    function getSessionRemainingSeconds(now) {
      var ts = now || Date.now();
      if (currentSessionMode === 'ended') return 0;
      if (currentSessionMode !== 'free' && currentSessionMode !== 'live_started') return null;
      if (currentSessionState && typeof currentSessionState.endsAt === 'number' && currentSessionState.endsAt > 0) {
        return Math.max(0, Math.ceil((currentSessionState.endsAt - ts) / 1000));
      }
      if (currentSessionState && typeof currentSessionState.startedAt === 'number') {
        var rawMins = currentSessionState.durationMinutes !== undefined ? currentSessionState.durationMinutes : settings.quizDurationMinutes;
        var mins = Math.max(0, Math.floor(Number(rawMins) || 0));
        if (mins > 0) {
          return Math.max(0, Math.ceil((currentSessionState.startedAt + mins * 60000 - ts) / 1000));
        }
      }
      return null;
    }
    function isSessionTimeExpired(now) {
      if (currentSessionMode !== 'free' && currentSessionMode !== 'live_started') return false;
      return getSessionRemainingSeconds(now) === 0;
    }
    function formatRemainingTimePhrase(remSecs) {
      var safe = Math.max(0, Math.floor(Number(remSecs) || 0));
      if (safe <= 0) return 'Waktu Sesi Habis';
      if (safe < 60) return 'Tinggal ' + safe + ' detik lagi (' + formatCountdownClock(safe) + ')';
      var mins = Math.floor(safe / 60);
      return 'Tinggal ' + mins + ' menit lagi (' + formatCountdownClock(safe) + ')';
    }
    function refreshLiveCountdownBadges() {
      var rem = getSessionRemainingSeconds();
      var lobbyCd = document.getElementById('lobby-session-countdown');
      var lobbyCdTxt = document.getElementById('lobby-session-countdown-text');
      if (lobbyCd && lobbyCdTxt) {
        if ((currentSessionMode === 'free' || currentSessionMode === 'live_started') && rem !== null && rem > 0) {
          lobbyCd.classList.remove('hidden');
          lobbyCdTxt.textContent = 'Sisa Waktu Sesi: ' + formatRemainingTimePhrase(rem);
        } else {
          lobbyCd.classList.add('hidden');
        }
      }
      var adminCd = document.getElementById('admin-session-countdown-badge');
      if (adminCd) {
        if ((currentSessionMode === 'free' || currentSessionMode === 'live_started') && rem !== null) {
          adminCd.classList.remove('hidden');
          adminCd.textContent = 'Sisa: ' + formatRemainingTimePhrase(rem);
        } else {
          adminCd.classList.add('hidden');
        }
      }
      var projCd = document.getElementById('projector-countdown-badge');
      if (projCd) {
        if ((currentSessionMode === 'free' || currentSessionMode === 'live_started') && rem !== null) {
          projCd.classList.remove('hidden');
          projCd.textContent = 'Sisa Waktu: ' + formatCountdownClock(rem);
        } else {
          projCd.classList.add('hidden');
        }
      }
    }
    function handleSessionClockTick() {
      if (isAutostartDemo) return;
      var endedOrExpired = currentSessionMode === 'ended' || isSessionTimeExpired();
      refreshLiveCountdownBadges();
      if (endedOrExpired) {
        if (activeScreen === 'waiting') {
          if (window.leaveWaitingRoomCloud) window.leaveWaitingRoomCloud(myDeviceId);
          showScreen('lobby');
          showToast(currentSessionMode === 'ended' ? 'Sesi kuis telah diakhiri oleh Admin.' : 'Waktu sesi kuis telah habis.');
        } else if (activeScreen === 'quiz' && !autoFinishTriggered) {
          autoFinishTriggered = true;
          clearInterval(timerInterval);
          clearInterval(globalTimerInterval);
          showToast(currentSessionMode === 'ended' ? 'Sesi kuis telah diakhiri oleh Admin! Mengumpulkan hasil...' : 'Waktu sesi kuis telah habis! Mengumpulkan hasil...');
          setTimeout(function() { finishQuiz(); }, 0);
        } else if (activeScreen === 'lobby' || activeScreen === 'admin' || activeScreen === 'leaderboard') {
          updateLobbyUI();
          if (activeScreen === 'leaderboard') renderLeaderboardScreen();
        }
        if (cloudLeaderboard.length > 0) archiveCurrentClassToGallery();
      }
    }
    function ensureSessionCountdownInterval() {
      clearInterval(sessionCountdownInterval);
      refreshLiveCountdownBadges();
      if (isAutostartDemo) return;
      if (currentSessionMode !== 'free' && currentSessionMode !== 'live_started') return;
      sessionCountdownInterval = setInterval(handleSessionClockTick, 1000);
    }
    var VOYAGE_ISLAND_THEMES = [
      { name: 'Pulau Rempah Maluku', biome: 'spice', subtitle: 'Aroma cengkeh & pala sambut kapalmu' },
      { name: 'Teluk Karang Raja Ampat', biome: 'coral', subtitle: 'Terumbu warna-warni & arus tenang' },
      { name: 'Tanjung Komodo', biome: 'volcanic', subtitle: 'Savana eksotis di tepian karang' },
      { name: 'Selat Keris Jawa', biome: 'highland', subtitle: 'Kabut pagi & candi pesisir selatan' },
      { name: 'Pantai Zamrud Sumatera', biome: 'emerald', subtitle: 'Ombak biru & nyiur hijau membentang' },
      { name: 'Teluk Berau Kalimantan', biome: 'coral', subtitle: 'Laguna ubur-ubur bening tanpa sengat' },
      { name: 'Bunaken Bintang Laut', biome: 'coral', subtitle: 'Palung laut dalam dengan mercusuar' },
      { name: 'Lembah Baliem Papua', biome: 'highland', subtitle: 'Angin pegunungan timur yang sejuk' },
      { name: 'Nusa Penida Tebing Emas', biome: 'volcanic', subtitle: 'Tebing kapur megah menghadap samudra' },
      { name: 'Kepulauan Derawan', biome: 'emerald', subtitle: 'Pelabuhan penyu hijau & pasir putih' },
      { name: 'Gunung Krakatau Selat Sunda', biome: 'volcanic', subtitle: 'Perairan hangat dekat kawah purba' },
      { name: 'Pulau Harta Karun Nusantara', biome: 'treasure', subtitle: 'Titik akhir ekspedisi peti emas' }
    ];
    function buildVoyageCheckpoints(totalQ) {
      var safeTotal = Math.max(1, Math.floor(Number(totalQ) || 1));
      var totalIslands = safeTotal < 5 ? 1 : Math.floor(safeTotal / 5);
      var cps = [];
      for (var i = 0; i < totalIslands; i++) {
        var qNum = safeTotal < 5 ? safeTotal : Math.min(safeTotal, (i + 1) * 5);
        var prevQ = i === 0 ? 0 : cps[i - 1].questionNumber;
        var theme = i === totalIslands - 1 ? VOYAGE_ISLAND_THEMES[VOYAGE_ISLAND_THEMES.length - 1] : VOYAGE_ISLAND_THEMES[i % (VOYAGE_ISLAND_THEMES.length - 1)];
        cps.push({
          islandIndex: i,
          islandNumber: i + 1,
          name: (totalIslands > VOYAGE_ISLAND_THEMES.length && i < totalIslands - 1) ? (theme.name + ' ' + (Math.floor(i / (VOYAGE_ISLAND_THEMES.length - 1)) + 1)) : theme.name,
          biome: theme.biome,
          subtitle: theme.subtitle,
          questionNumber: qNum,
          legStartQuestion: prevQ + 1,
          positionPercent: Math.round((qNum / safeTotal) * 100)
        });
      }
      return cps;
    }
    function getVoyageProgressState(answeredCnt, totalQ, visitedList) {
      var safeTotal = Math.max(1, Math.floor(Number(totalQ) || 1));
      var safeAns = Math.max(0, Math.min(safeTotal, Math.floor(answeredCnt || 0)));
      var visited = Array.isArray(visitedList) ? visitedList : [];
      var cps = buildVoyageCheckpoints(safeTotal);
      var totalIslands = cps.length;
      var completedIslands = 0;
      var rawDocked = null;
      for (var i = 0; i < cps.length; i++) {
        if (safeAns >= cps[i].questionNumber) completedIslands++;
        if (safeAns > 0 && cps[i].questionNumber === safeAns) rawDocked = cps[i];
      }
      var hasVisitedDocked = Boolean(rawDocked && visited.indexOf(rawDocked.islandNumber) !== -1);
      var dockedIsland = (hasVisitedDocked && safeAns < safeTotal) ? null : rawDocked;
      var curLeg = dockedIsland ? dockedIsland.islandIndex : Math.min(totalIslands - 1, completedIslands >= totalIslands ? totalIslands - 1 : completedIslands);
      var target = cps[curLeg] || null;
      var legStart = target ? target.legStartQuestion - 1 : 0;
      var legEnd = target ? target.questionNumber : safeTotal;
      var legSpan = Math.max(1, legEnd - legStart);
      var qInLeg = dockedIsland ? legSpan : Math.max(0, safeAns - legStart);
      var legStep = 0;
      if (dockedIsland || qInLeg >= legSpan) legStep = 3;
      else if (qInLeg >= Math.max(3, Math.ceil(legSpan * 0.6))) legStep = 2;
      else if (qInLeg >= 1) legStep = 1;
      return {
        checkpoints: cps, totalIslands: totalIslands, completedIslands: completedIslands,
        currentLegIndex: curLeg, legStep: legStep, nextIsland: target, dockedIsland: dockedIsland,
        shipPercent: Math.min(100, Math.round((safeAns / safeTotal) * 100))
      };
    }
    function isGamificationActive() {
      return !settings || settings.gamificationEnabled !== false;
    }
    function isTeamParticipationAvailable() {
      return settings && settings.gameplayMode === 'voyage';
    }
    function getEffectiveParticipationMode() {
      if (!isTeamParticipationAvailable()) return 'solo';
      return (settings && settings.participationMode) || 'either';
    }
    function parseClassGateInput(raw) {
      var clean = sanitizeRoomCode(raw);
      if (!clean) {
        return { valid: false, roomCode: '', displayLabel: '', error: 'Silakan masukkan kode kelas terlebih dahulu (misalnya KELAS8A atau UMUM).' };
      }
      if (clean === 'UMUM' || clean === 'DEFAULT') {
        return { valid: true, roomCode: '', displayLabel: 'Umum' };
      }
      return { valid: true, roomCode: clean, displayLabel: '#' + clean };
    }
    function aggregateTeamLeaderboard(records) {
      var map = {};
      var order = [];
      (records || []).forEach(function(rec) {
        var rawTeam = String(rec.teamName || '').trim();
        var isSolo = !rawTeam;
        var key = isSolo ? ('SOLO::' + String(rec.name || 'Peserta').trim().toLowerCase()) : ('TEAM::' + rawTeam.toLowerCase());
        var disp = isSolo ? ('Solo · ' + (rec.name || 'Peserta')) : rawTeam;
        if (!map[key]) {
          map[key] = { teamName: disp, isSolo: isSolo, memberCount: 1, members: [rec.name || 'Peserta'], totalScore: rec.score || 0, avgScore: rec.score || 0, totalCorrect: rec.correct || 0 };
          order.push(key);
        } else {
          var ex = map[key];
          ex.memberCount++;
          ex.members.push(rec.name || 'Peserta');
          ex.totalScore += (rec.score || 0);
          ex.totalCorrect += (rec.correct || 0);
          ex.avgScore = Math.round(ex.totalScore / ex.memberCount);
        }
      });
      return order.map(function(k) { return map[k]; }).sort(function(a, b) { return b.totalScore - a.totalScore; });
    }
    function mergeLiveAndFinishedLeaderboard(finished, activeList, defaultTotal) {
      var map = {};
      var keys = [];
      (finished || []).forEach(function(p) {
        var id = p.deviceId || p.id;
        map[id] = {
          deviceId: id, name: p.name, teamName: p.teamName || '', avatarId: p.avatarId,
          score: p.score || 0, correct: p.correct || 0,
          currentQuestion: p.totalQuestions || defaultTotal, totalQuestions: p.totalQuestions || defaultTotal,
          status: 'finished',
          livesLeft: p.livesLeft, isEliminated: Boolean(p.isEliminated), damageDealt: p.damageDealt || 0
        };
        keys.push(id);
      });
      filterFreshActivePlayers(activeList).forEach(function(ap) {
        if (!ap.deviceId || map[ap.deviceId]) return;
        map[ap.deviceId] = {
          deviceId: ap.deviceId, name: ap.name, teamName: ap.teamName || '', avatarId: ap.avatarId,
          score: ap.score || 0, correct: ap.correct || 0,
          currentQuestion: ap.currentQuestion || 1, totalQuestions: ap.totalQuestions || defaultTotal,
          status: 'playing',
          livesLeft: ap.livesLeft, isEliminated: Boolean(ap.isEliminated), damageDealt: ap.damageDealt || 0
        };
        keys.push(ap.deviceId);
      });
      return keys.map(function(k) { return map[k]; }).sort(function(a, b) { return b.score - a.score; });
    }
    function pickSabotageTarget() {
      var freshOpp = filterFreshActivePlayers(activePlayers).filter(function(p) { return p.deviceId && p.deviceId !== myDeviceId; });
      if (freshOpp.length > 0) {
        freshOpp.sort(function(a, b) { return (b.score || 0) - (a.score || 0); });
        return freshOpp[0];
      }
      var lbOpp = (cloudLeaderboard || []).filter(function(p) { return p.deviceId && p.deviceId !== myDeviceId; });
      if (lbOpp.length > 0) {
        lbOpp.sort(function(a, b) { return (b.score || 0) - (a.score || 0); });
        return lbOpp[0];
      }
      return null;
    }
    function getResolvedTeamName() {
      var pm = getEffectiveParticipationMode();
      if (pm === 'solo') return '';
      if (pm === 'team') return (teamName || '').trim();
      return teamModeChoice === 'team' ? (teamName || '').trim() : '';
    }

    // ==================== LOBBY RENDERING & ROOM MODAL ====================
    function getCatGlyphSvg(cat) {
      if (cat.kind === 'animals') {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true"><circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z"/></svg>';
      }
      if (cat.kind === 'logic') {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true"><path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z"/><path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z"/></svg>';
      }
      if (cat.kind === 'nusantara') {
        return '<svg viewBox="0 0 24 24" fill="none" class="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/><path d="M15.8 8.2l-2.2 5.4-5.4 2.2 2.2-5.4 5.4-2.2Z" fill="currentColor" fill-opacity="0.25" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="12" r="1.1" fill="currentColor"/></svg>';
      }
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4 shrink-0 ' + cat.accent + '" aria-hidden="true"><path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/></svg>';
    }

    function renderLobbyCategories() {
      var cats = getDynamicCategoryStats(questions);
      var tabBtn = document.getElementById('tab-btn-categories');
      if (tabBtn) tabBtn.textContent = 'Kategori Soal (' + cats.length + ')';

      var grid = document.getElementById('lobby-categories-grid');
      if (!grid) return;
      grid.innerHTML = cats.map(function(cat) {
        var isSel = selectedCategoryHint === cat.key;
        var cls = 'arcade-btn text-left rounded-xl p-4 border flex sm:flex-col items-center sm:items-start justify-between gap-2 cursor-pointer ' +
          (isSel ? 'bg-slate-800/80 border-amber-400/70' : 'bg-[#0B1120] border-[#23304C] hover:border-slate-500');
        return '<button type="button" onclick="toggleCategoryHint(\'' + encodeURIComponent(cat.key).replace(/'/g, '%27') + '\')" aria-expanded="' + (isSel ? 'true' : 'false') + '" class="' + cls + '">' +
          '<div class="flex items-center gap-2 text-slate-200 text-xs sm:text-sm font-medium min-w-0">' + getCatGlyphSvg(cat) + '<span class="truncate">' + escapeHtml(cat.label) + '</span></div>' +
          '<div class="font-mono-num font-bold text-base sm:text-xl text-white shrink-0">' + cat.count + ' Soal</div>' +
        '</button>';
      }).join('');

      var drawer = document.getElementById('category-hint-drawer');
      var txt = document.getElementById('category-hint-text');
      var found = cats.filter(function(c) { return c.key === selectedCategoryHint; })[0];
      if (found && drawer && txt) {
        drawer.classList.remove('hidden');
        txt.innerHTML = '<strong class="' + found.accent + '">' + escapeHtml(found.label) + ':</strong> ' + escapeHtml(found.hint);
      } else if (drawer) {
        drawer.classList.add('hidden');
      }
    }

    function toggleCategoryHint(encodedKey) {
      playPopClickFx();
      var key = decodeURIComponent(encodedKey);
      selectedCategoryHint = selectedCategoryHint === key ? null : key;
      renderLobbyCategories();
    }

    function switchLobbyTab(tab) {
      playPopClickFx();
      lobbyTab = tab;
      var btnCat = document.getElementById('tab-btn-categories');
      var btnPow = document.getElementById('tab-btn-powerups');
      var pCat = document.getElementById('lobby-panel-categories');
      var pPow = document.getElementById('lobby-panel-powerups');
      var hintLbl = document.getElementById('lobby-cat-hint-label');
      var activeCls = 'px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap bg-amber-400 text-slate-950';
      var idleCls = 'px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap text-slate-300 hover:text-white';
      btnCat.className = tab === 'categories' ? activeCls : idleCls;
      btnPow.className = tab === 'powerups' ? activeCls : idleCls;
      btnCat.setAttribute('aria-selected', tab === 'categories' ? 'true' : 'false');
      btnPow.setAttribute('aria-selected', tab === 'powerups' ? 'true' : 'false');
      pCat.classList.toggle('hidden', tab !== 'categories');
      pPow.classList.toggle('hidden', tab !== 'powerups');
      if (hintLbl) hintLbl.classList.toggle('hidden', tab !== 'categories');
    }

    function submitLobbyRoomGate() {
      playPopClickFx();
      var inp = document.getElementById('lobby-room-gate-input');
      var errEl = document.getElementById('lobby-room-gate-error');
      var res = parseClassGateInput(inp ? inp.value : '');
      if (!res.valid) {
        if (errEl) {
          errEl.textContent = res.error;
          errEl.classList.remove('hidden');
        }
        if (inp) inp.focus();
        return;
      }
      if (errEl) errEl.classList.add('hidden');
      switchRoomScope(res.roomCode);
      roomGateUnlocked = true;
      updateLobbyUI();
      showToast('Berhasil masuk kelas ' + res.displayLabel + '!');
    }

    function renderLobbyPowerups() {
      var panel = document.getElementById('lobby-panel-powerups');
      var btnPow = document.getElementById('tab-btn-powerups');
      var enabled = getEnabledPowerups();
      var voy = isVoyageGameplay();
      if (btnPow) btnPow.textContent = 'Buff & Debuff (' + enabled.length + ')';
      if (!panel) return;
      panel.innerHTML = enabled.map(function(id) {
        var item = getPowerupDisplaySpec(id);
        if (!item) return '';
        var isBuff = item.kind === 'buff';
        return '<div class="bg-[#0B1120] border ' + (isBuff ? 'border-emerald-400/35' : 'border-rose-400/35') + ' rounded-xl p-3.5 flex items-start gap-3">' +
          '<div class="w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ' + (isBuff ? 'bg-emerald-500/10 border-emerald-400/35' : 'bg-rose-500/10 border-rose-400/35') + '">' + getPowerupSvgHtml(item.id, 'w-4 h-4') + '</div>' +
          '<div class="min-w-0">' +
            '<div class="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-extrabold text-white"><span>' + escapeHtml(item.name) + '</span><span class="text-slate-500">·</span><span class="' + (isBuff ? 'text-emerald-400' : 'text-rose-400') + '">' + (isBuff ? (voy ? 'Buff Kapal' : 'Buff') : (voy ? 'Debuff Bajak Laut' : 'Debuff')) + '</span></div>' +
            '<p class="text-xs text-slate-300 mt-1 leading-snug">' + escapeHtml(item.desc) + '</p>' +
          '</div></div>';
      }).join('');
    }

    function loadLocalClassGallery() {
      var raw = safeGetStorage(CLASS_GALLERY_STORAGE_KEY);
      if (!raw) return [];
      try {
        var parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch (e) { return []; }
    }
    function saveLocalClassGallery(items) {
      try { safeSetStorage(CLASS_GALLERY_STORAGE_KEY, JSON.stringify((items || []).slice(0, 60))); } catch (e) {}
    }
    function buildCompletedClassSummary(roomCode, sessionObj, cfg, lb, totalQ, finishedAt) {
      var cleanRoom = sanitizeRoomCode(roomCode || '');
      var isDef = !cleanRoom || cleanRoom === 'UMUM' || cleanRoom === 'DEFAULT';
      var normRoom = isDef ? '' : cleanRoom;
      var scopeKey = normRoom || 'UMUM';
      var runId = String((sessionObj && sessionObj.runId) || 'default').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'default';
      var sorted = (lb || []).slice().sort(function(a, b) { return (b.score || 0) - (a.score || 0); });
      var cnt = sorted.length;
      var topScore = cnt > 0 ? (sorted[0].score || 0) : 0;
      var sumScore = sorted.reduce(function(acc, r) { return acc + (r.score || 0); }, 0);
      var avgScore = cnt > 0 ? Math.round(sumScore / cnt) : 0;
      var topPlayerName = cnt > 0 ? (sorted[0].name || '-') : '-';
      var safeTotalQ = Math.max(1, Math.floor(Number(totalQ) || 1));
      var rawDur = (sessionObj && sessionObj.durationMinutes !== undefined) ? sessionObj.durationMinutes : (cfg && cfg.quizDurationMinutes);
      var durMins = Math.max(0, Math.floor(Number(rawDur) || 0));
      var finTs = finishedAt || (sessionObj && sessionObj.endedAt) || (sessionObj && sessionObj.updatedAt) || Date.now();
      return {
        id: scopeKey + '__' + runId,
        roomCode: normRoom,
        displayRoom: normRoom ? ('#' + normRoom) : 'UMUM',
        runId: runId,
        gameplayMode: (cfg && cfg.gameplayMode === 'voyage') ? 'voyage' : 'classic',
        durationMinutes: durMins,
        totalQuestions: safeTotalQ,
        participantCount: cnt,
        topScore: topScore,
        avgScore: avgScore,
        topPlayerName: topPlayerName,
        topPlayers: sorted.slice(0, 10).map(function(r) {
          return {
            name: r.name,
            teamName: r.teamName || '',
            avatarId: r.avatarId || undefined,
            score: r.score || 0,
            correct: r.correct || 0,
            totalQuestions: r.totalQuestions || safeTotalQ
          };
        }),
        finishedAt: finTs
      };
    }
    function mergeCompletedClassSummaries(cloudItems, localItems) {
      var map = {};
      var order = [];
      var combined = (localItems || []).concat(cloudItems || []);
      for (var i = 0; i < combined.length; i++) {
        var item = combined[i];
        if (!item || !item.id) continue;
        var prev = map[item.id];
        if (!prev || (item.participantCount || 0) > (prev.participantCount || 0) || ((item.participantCount || 0) === (prev.participantCount || 0) && (item.finishedAt || 0) >= (prev.finishedAt || 0))) {
          if (!prev) order.push(item.id);
          map[item.id] = item;
        }
      }
      return order.map(function(id) { return map[id]; }).sort(function(a, b) { return (b.finishedAt || 0) - (a.finishedAt || 0); });
    }
    function archiveCurrentClassToGallery() {
      if (isAutostartDemo) return;
      var summary = buildCompletedClassSummary(activeRoomCode, currentSessionState, settings, cloudLeaderboard, questions.length, (currentSessionState && currentSessionState.endedAt) || Date.now());
      completedClassesGallery = mergeCompletedClassSummaries(cloudClassGallery, [summary].concat(loadLocalClassGallery()));
      saveLocalClassGallery(completedClassesGallery);
      renderLobbyGalleryPreview();
      if (activeScreen === 'gallery') renderGalleryScreen();
      if (window.saveCompletedClassToCloud) window.saveCompletedClassToCloud(summary);
    }
    function formatGalleryDateTime(ts) {
      try {
        return new Date(ts).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      } catch (e) { return '-'; }
    }
    function renderLobbyGalleryPreview() {
      var countEl = document.getElementById('lobby-gallery-count');
      if (countEl) countEl.textContent = String(completedClassesGallery.length);
      var wrap = document.getElementById('lobby-completed-classes-preview');
      var grid = document.getElementById('lobby-completed-classes-preview-grid');
      if (!wrap || !grid) return;
      if (roomGateUnlocked || completedClassesGallery.length === 0) {
        wrap.classList.add('hidden');
        return;
      }
      wrap.classList.remove('hidden');
      grid.innerHTML = completedClassesGallery.slice(0, 4).map(function(item) {
        var isVoy = item.gameplayMode === 'voyage';
        return '<div class="bg-[#0B1120] border border-[#23304C] hover:border-amber-400/50 rounded-xl p-4 flex flex-col justify-between gap-3 transition-colors">' +
          '<div class="flex items-start justify-between gap-2">' +
            '<div class="min-w-0">' +
              '<div class="flex items-center gap-2">' +
                '<span class="font-mono-num font-extrabold text-sm text-white">' + escapeHtml(item.displayRoom) + '</span>' +
                '<span class="text-[11px] font-bold ' + (isVoy ? 'text-sky-300' : 'text-emerald-300') + '">' + (isVoy ? 'Berlayar' : 'Klasik') + '</span>' +
              '</div>' +
              '<div class="text-[11px] text-slate-400 mt-0.5">' + escapeHtml(formatGalleryDateTime(item.finishedAt)) + '</div>' +
            '</div>' +
            '<span class="font-mono-num text-xs font-extrabold text-amber-300">' + item.participantCount + ' Peserta</span>' +
          '</div>' +
          '<div class="flex items-center justify-between gap-2 pt-2 border-t border-[#23304C]/70 text-xs">' +
            '<span class="text-slate-300 truncate">Juara: <strong class="text-white">' + escapeHtml(item.topPlayerName) + '</strong> (<span class="font-mono-num text-amber-300">' + item.topScore + '</span>)</span>' +
            '<button type="button" onclick="playPopClickFx(); openGalleryDetailModal(\'' + escapeHtml(item.id) + '\')" class="text-sky-300 hover:text-sky-200 font-bold shrink-0 cursor-pointer">Detail</button>' +
          '</div>' +
        '</div>';
      }).join('');
    }
    function openGalleryScreen() {
      showScreen('gallery');
      renderGalleryScreen();
    }
    function setGalleryLayoutMode(mode) {
      galleryLayoutMode = mode === 'wide' ? 'wide' : 'gallery';
      renderGalleryScreen();
    }
    function openGalleryDetailModal(id) {
      var item = completedClassesGallery.filter(function(c) { return c.id === id; })[0];
      if (!item) return;
      activeGalleryDetailId = id;
      var modal = document.getElementById('modal-gallery-detail');
      var titleEl = document.getElementById('gallery-detail-title');
      var metaEl = document.getElementById('gallery-detail-meta');
      var listEl = document.getElementById('gallery-detail-list');
      var enterBtn = document.getElementById('gallery-detail-enter-btn');
      if (titleEl) titleEl.textContent = item.displayRoom;
      if (metaEl) metaEl.textContent = (item.gameplayMode === 'voyage' ? 'Berlayar Harta Karun' : 'Kuis Klasik') + ' · ' + item.participantCount + ' Peserta · ' + formatGalleryDateTime(item.finishedAt);
      if (listEl) {
        if (!item.topPlayers || item.topPlayers.length === 0) {
          listEl.innerHTML = '<div class="py-6 text-center text-xs text-slate-400">Belum ada skor peserta yang tercatat pada sesi ini.</div>';
        } else {
          listEl.innerHTML = item.topPlayers.map(function(p, idx) {
            return '<div class="flex items-center justify-between gap-3 px-4 py-2.5 text-xs sm:text-sm">' +
              '<div class="flex items-center gap-2.5 min-w-0">' +
                '<span class="font-mono-num font-bold w-6 text-slate-300">#' + (idx + 1) + '</span>' +
                '<div class="min-w-0"><div class="font-bold text-white truncate">' + escapeHtml(p.name) + '</div>' +
                (p.teamName ? ('<div class="text-[11px] text-sky-300 truncate">Tim ' + escapeHtml(p.teamName) + '</div>') : '') + '</div>' +
              '</div>' +
              '<div class="text-right shrink-0 font-mono-num"><div class="font-extrabold text-amber-400">' + p.score + '</div><div class="text-[10px] text-slate-400">' + p.correct + '/' + p.totalQuestions + ' benar</div></div>' +
            '</div>';
          }).join('');
        }
      }
      if (enterBtn) {
        enterBtn.onclick = function() {
          playPopClickFx();
          closeGalleryDetailModal();
          enterRoomFromGallery(item.roomCode);
        };
      }
      if (modal) modal.classList.remove('hidden');
    }
    function closeGalleryDetailModal() {
      activeGalleryDetailId = null;
      var modal = document.getElementById('modal-gallery-detail');
      if (modal) modal.classList.add('hidden');
    }
    function enterRoomFromGallery(roomCode) {
      switchRoomScope(roomCode || '');
      roomGateUnlocked = true;
      showScreen('lobby');
      updateLobbyUI();
      showToast('Masuk ke kelas ' + (roomCode ? ('#' + roomCode) : 'Umum') + '.');
    }
    function renderGalleryScreen() {
      var titleEl = document.getElementById('gallery-screen-title');
      var btnGrid = document.getElementById('btn-gallery-mode-grid');
      var btnWide = document.getElementById('btn-gallery-mode-wide');
      var emptyEl = document.getElementById('gallery-empty-state');
      var gridEl = document.getElementById('gallery-cards-grid');
      var qInp = document.getElementById('gallery-search-input');
      var query = qInp ? String(qInp.value || '').trim().toLowerCase() : '';
      var isWide = galleryLayoutMode === 'wide';

      if (titleEl) titleEl.textContent = 'Galeri Kelas Selesai (' + completedClassesGallery.length + ')';
      if (btnGrid && btnWide) {
        btnGrid.className = 'px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ' + (!isWide ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white');
        btnWide.className = 'px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ' + (isWide ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white');
      }

      var filtered = completedClassesGallery.filter(function(item) {
        if (!query) return true;
        var hay = (item.displayRoom + ' ' + item.roomCode + ' ' + item.topPlayerName + ' ' + (item.gameplayMode === 'voyage' ? 'berlayar' : 'klasik')).toLowerCase();
        return hay.indexOf(query) !== -1;
      });

      if (!gridEl || !emptyEl) return;
      if (filtered.length === 0) {
        emptyEl.classList.remove('hidden');
        gridEl.classList.add('hidden');
        gridEl.innerHTML = '';
        return;
      }
      emptyEl.classList.add('hidden');
      gridEl.classList.remove('hidden');
      gridEl.className = isWide ? 'grid grid-cols-1 gap-3' : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4';

      gridEl.innerHTML = filtered.map(function(item) {
        var isVoy = item.gameplayMode === 'voyage';
        if (isWide) {
          return '<div class="bg-[#0B1120] border border-[#23304C] hover:border-amber-400/50 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors">' +
            '<div class="flex items-start gap-3.5 min-w-0">' +
              '<div class="w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 font-mono-num font-extrabold text-xs ' + (isVoy ? 'bg-sky-400/15 border-sky-400/30 text-sky-300' : 'bg-emerald-400/15 border-emerald-400/30 text-emerald-300') + '">' + (isVoy ? 'VOY' : 'KLS') + '</div>' +
              '<div class="min-w-0">' +
                '<div class="flex flex-wrap items-center gap-2">' +
                  '<span class="font-mono-num font-extrabold text-base sm:text-lg text-white">' + escapeHtml(item.displayRoom) + '</span>' +
                  '<span class="text-xs font-bold ' + (isVoy ? 'text-sky-300' : 'text-emerald-300') + '">' + (isVoy ? 'Berlayar Harta Karun' : 'Kuis Klasik') + '</span>' +
                '</div>' +
                '<div class="text-xs text-slate-400 mt-0.5">' + escapeHtml(formatGalleryDateTime(item.finishedAt)) + ' · ' + item.totalQuestions + ' Soal' + (item.durationMinutes > 0 ? (' · ' + item.durationMinutes + ' Menit') : '') + '</div>' +
              '</div>' +
            '</div>' +
            '<div class="flex flex-wrap items-center gap-4 sm:gap-6 text-xs">' +
              '<div><div class="text-slate-400">Peserta</div><div class="font-mono-num font-extrabold text-white text-sm">' + item.participantCount + '</div></div>' +
              '<div><div class="text-slate-400">Juara #1</div><div class="font-bold text-amber-300 text-sm truncate max-w-[140px]">' + escapeHtml(item.topPlayerName) + '</div></div>' +
              '<div><div class="text-slate-400">Skor Tertinggi</div><div class="font-mono-num font-extrabold text-emerald-400 text-sm">' + item.topScore + '</div></div>' +
            '</div>' +
            '<div class="flex items-center gap-2 shrink-0">' +
              '<button type="button" onclick="playPopClickFx(); openGalleryDetailModal(\'' + escapeHtml(item.id) + '\')" class="arcade-btn bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs px-3.5 py-2 rounded-xl cursor-pointer">Lihat Hasil</button>' +
              '<button type="button" onclick="playPopClickFx(); enterRoomFromGallery(\'' + escapeHtml(item.roomCode) + '\')" class="bg-[#131C31] hover:bg-slate-800 text-sky-300 border border-[#23304C] font-bold text-xs px-3.5 py-2 rounded-xl cursor-pointer">Masuk Kelas</button>' +
            '</div>' +
          '</div>';
        }
        return '<div class="bg-[#0B1120] border border-[#23304C] hover:border-amber-400/50 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors">' +
          '<div class="space-y-3">' +
            '<div class="flex items-start justify-between gap-2">' +
              '<div>' +
                '<div class="font-mono-num font-extrabold text-lg text-white">' + escapeHtml(item.displayRoom) + '</div>' +
                '<div class="text-xs font-bold mt-0.5 ' + (isVoy ? 'text-sky-300' : 'text-emerald-300') + '">' + (isVoy ? 'Berlayar Harta Karun' : 'Kuis Klasik') + '</div>' +
              '</div>' +
              '<span class="font-mono-num text-xs font-bold text-slate-300">' + item.participantCount + ' Peserta</span>' +
            '</div>' +
            '<div class="grid grid-cols-2 gap-2 bg-[#131C31] border border-[#23304C] rounded-xl p-3 text-xs">' +
              '<div><div class="text-slate-400">Skor #1</div><div class="font-mono-num font-extrabold text-amber-400 text-sm mt-0.5">' + item.topScore + '</div></div>' +
              '<div><div class="text-slate-400">Rata-rata</div><div class="font-mono-num font-extrabold text-emerald-400 text-sm mt-0.5">' + item.avgScore + '</div></div>' +
            '</div>' +
            '<div class="text-xs text-slate-300 space-y-1">' +
              '<div class="truncate">Juara: <strong class="text-white">' + escapeHtml(item.topPlayerName) + '</strong></div>' +
              '<div class="text-[11px] text-slate-400">' + escapeHtml(formatGalleryDateTime(item.finishedAt)) + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="flex gap-2 pt-2 border-t border-[#23304C]/70">' +
            '<button type="button" onclick="playPopClickFx(); openGalleryDetailModal(\'' + escapeHtml(item.id) + '\')" class="flex-1 arcade-btn bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs px-2.5 py-2 rounded-xl cursor-pointer whitespace-nowrap">Lihat Hasil</button>' +
            '<button type="button" onclick="playPopClickFx(); enterRoomFromGallery(\'' + escapeHtml(item.roomCode) + '\')" class="flex-1 bg-[#131C31] hover:bg-slate-800 text-sky-300 border border-[#23304C] font-bold text-xs px-2.5 py-2 rounded-xl cursor-pointer whitespace-nowrap">Masuk Kelas</button>' +
          '</div>' +
        '</div>';
      }).join('');
    }
    completedClassesGallery = loadLocalClassGallery();

    function selectPlayerAvatar(id) {
      playPopClickFx();
      playerAvatarId = getAvatarPreset(id).id;
      safeSetStorage(AVATAR_STORAGE_KEY, playerAvatarId);
      renderLobbyAvatarPicker();
    }
    function renderLobbyAvatarPicker() {
      var grid = document.getElementById('lobby-avatar-grid');
      var titleEl = document.getElementById('lobby-avatar-picker-title');
      var selLbl = document.getElementById('lobby-avatar-selected-label');
      var isVoy = isTeamParticipationAvailable();
      var chosen = getAvatarPreset(playerAvatarId);
      if (titleEl) titleEl.textContent = isVoy ? 'Warna Layar Kapal' : 'Lencana Pemain';
      if (selLbl) selLbl.textContent = isVoy ? chosen.voyageLabel : chosen.label;
      if (!grid) return;
      grid.innerHTML = AVATAR_PRESETS.map(function(av) {
        var active = av.id === chosen.id;
        var cls = 'flex flex-col items-center justify-center p-2 rounded-xl border transition cursor-pointer ' +
          (active ? 'bg-[#131C31] border-amber-400 ring-2 ring-amber-400/35' : 'bg-[#0B1120] border-[#23304C] hover:border-slate-500');
        var lbl = isVoy ? av.voyageLabel : av.label;
        return '<button type="button" onclick="selectPlayerAvatar(\'' + av.id + '\')" aria-pressed="' + (active ? 'true' : 'false') + '" aria-label="' + escapeHtml(lbl) + '" title="' + escapeHtml(lbl) + '" class="' + cls + '">' +
          getAvatarBadgeSvgHtml(av.id, isVoy, 'w-7 h-7') +
        '</button>';
      }).join('');
    }

    function updateLobbyUI() {
      applyCompactModeUI();
      renderLobbyCategories();
      renderLobbyPowerups();
      renderLobbyGalleryPreview();
      renderLobbyAvatarPicker();

      var accWrap = document.getElementById('lobby-auth-account');
      var accName = document.getElementById('lobby-auth-name');
      var openLoginBtn = document.getElementById('btn-open-login');
      if (accWrap && openLoginBtn) {
        if (currentAuthUser && !currentAuthUser.isAnonymous) {
          accWrap.classList.remove('hidden');
          openLoginBtn.classList.add('hidden');
          if (accName) accName.textContent = currentAuthUser.displayName || currentAuthUser.email || 'Akun Gmail';
        } else if (currentAuthUser && currentAuthUser.isAnonymous) {
          accWrap.classList.remove('hidden');
          openLoginBtn.classList.remove('hidden');
          if (accName) accName.textContent = 'Tamu Cloud';
        } else {
          accWrap.classList.add('hidden');
          openLoginBtn.classList.remove('hidden');
        }
      }

      var gateBox = document.getElementById('lobby-room-gate');
      var unlockedBox = document.getElementById('lobby-unlocked-content');
      var btnRoomHeader = document.getElementById('btn-lobby-room');
      var statusEl = document.getElementById('lobby-mode-status');
      var textEl = document.getElementById('lobby-mode-text');
      var hgEl = document.getElementById('lobby-header-hourglass');

      var gamActive = isGamificationActive();
      var enabledPow = getEnabledPowerups();
      var showPowTab = gamActive && enabledPow.length > 0;
      var voyageMode = isTeamParticipationAvailable();
      var limit = Math.max(0, Math.floor(Number(settings.questionLimit) || 0));
      var effectiveCount = (limit > 0 && limit < questions.length) ? limit : questions.length;
      var targetStr = (limit > 0 && limit < questions.length) ? (limit + ' dari ' + questions.length) : String(questions.length);
      var durMins = Number(
        (currentSessionState && currentSessionState.durationMinutes !== undefined)
          ? currentSessionState.durationMinutes
          : settings.quizDurationMinutes
      ) || 0;
      var sessionExpired = isSessionTimeExpired();
      var sessionEnded = currentSessionMode === 'ended' || sessionExpired;

      document.getElementById('lobby-total-questions').textContent = targetStr;
      var gmMode = normalizeGameplayMode(settings.gameplayMode);
      var subModeEl = document.getElementById('lobby-subtitle-mode');
      if (subModeEl) {
        if (gmMode === 'voyage') {
          subModeEl.textContent = 'Berlayar Harta Karun';
          subModeEl.className = 'text-sky-300 font-semibold';
        } else if (gmMode === 'survival') {
          subModeEl.textContent = 'Survival Battle Royale (' + (settings.startingLives || 3) + ' Nyawa)';
          subModeEl.className = 'text-rose-300 font-semibold';
        } else if (gmMode === 'boss_raid') {
          var bp = BOSS_PRESETS[settings.bossPresetId || 'naga_basuki'] || BOSS_PRESETS.naga_basuki;
          subModeEl.textContent = 'Boss Raid · ' + bp.name;
          subModeEl.className = 'text-rose-300 font-semibold';
        } else if (!gamActive || enabledPow.length === 0) {
          subModeEl.textContent = 'Kuis interaktif real-time';
          subModeEl.className = '';
        } else if (enabledPow.length === 1) {
          subModeEl.textContent = 'Fitur ' + getPowerupDisplaySpec(enabledPow[0]).name + ' aktif';
          subModeEl.className = '';
        } else {
          var hasDebuff = enabledPow.some(function(pid) { return POWERUPS[pid] && POWERUPS[pid].kind === 'debuff'; });
          subModeEl.textContent = hasDebuff ? 'Buff & Debuff real-time' : 'Buff real-time aktif';
          subModeEl.className = '';
        }
      }
      var flagsStr = (gmMode === 'voyage' ? (' · ' + buildVoyageCheckpoints(effectiveCount).length + ' Pulau') : '') +
        (settings.hostPaced ? ' · Serentak Host' : '') +
        (settings.wagerEnabled ? ' · Taruhan Poin' : '') +
        (settings.blitzEnabled ? ' · Ronde Blitz' : '') +
        (durMins > 0 ? (' · Timer Global ' + durMins + ' Menit') : '') +
        (settings.allowReplay ? ' · Mode Latihan' : '') +
        (settings.shuffleQuestions ? ' · Soal Acak' : '');
      document.getElementById('lobby-meta-flags').textContent = flagsStr;
      document.getElementById('lobby-room-label').textContent = activeRoomCode ? ('#' + activeRoomCode) : 'Umum';
      document.getElementById('admin-room-badge').textContent = activeRoomCode ? ('#' + activeRoomCode) : 'Umum (Default)';

      if (gateBox) gateBox.classList.toggle('hidden', roomGateUnlocked);
      if (unlockedBox) unlockedBox.classList.toggle('hidden', !roomGateUnlocked);
      if (btnRoomHeader) btnRoomHeader.classList.toggle('hidden', !roomGateUnlocked);
      if (statusEl) statusEl.classList.toggle('hidden', !roomGateUnlocked);

      var btnPowTab = document.getElementById('tab-btn-powerups');
      if (btnPowTab) btnPowTab.classList.toggle('hidden', !showPowTab);
      if (!showPowTab && lobbyTab === 'powerups') {
        lobbyTab = 'categories';
        var btnCatEl = document.getElementById('tab-btn-categories');
        var pCatEl = document.getElementById('lobby-panel-categories');
        var pPowEl = document.getElementById('lobby-panel-powerups');
        var hintEl = document.getElementById('lobby-cat-hint-label');
        if (btnCatEl) {
          btnCatEl.className = 'px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap bg-amber-400 text-slate-950';
          btnCatEl.setAttribute('aria-selected', 'true');
        }
        if (pCatEl) pCatEl.classList.remove('hidden');
        if (pPowEl) pPowEl.classList.add('hidden');
        if (hintEl) hintEl.classList.remove('hidden');
      }

      var effectivePartMode = getEffectiveParticipationMode();
      var showPartChoice = voyageMode && effectivePartMode === 'either';
      var showTeamInp = voyageMode && (effectivePartMode === 'team' || (effectivePartMode === 'either' && teamModeChoice === 'team'));
      var partWrap = document.getElementById('lobby-participation-wrap');
      var teamWrap = document.getElementById('lobby-team-input-wrap');
      var pNameLbl = document.getElementById('player-name-label');
      if (partWrap) partWrap.classList.toggle('hidden', !showPartChoice);
      if (teamWrap) teamWrap.classList.toggle('hidden', !showTeamInp);
      if (pNameLbl) pNameLbl.textContent = showTeamInp ? 'Nama Pelaut / Anggota' : 'Nama Pemain';

      var btnSolo = document.getElementById('btn-part-solo');
      var btnTeam = document.getElementById('btn-part-team');
      if (btnSolo && btnTeam) {
        btnSolo.className = 'flex-1 py-2 rounded-lg text-xs font-bold cursor-pointer ' + (teamModeChoice === 'solo' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white');
        btnTeam.className = 'flex-1 py-2 rounded-lg text-xs font-bold cursor-pointer ' + (teamModeChoice === 'team' ? 'bg-sky-400 text-slate-950' : 'text-slate-300 hover:text-white');
      }
      var btnWaitLb = document.getElementById('btn-waiting-live-lb');
      if (btnWaitLb) btnWaitLb.classList.toggle('hidden', !settings.showLiveLeaderboardToPlayers);

      if (sessionEnded) {
        statusEl.className = 'inline-flex items-center gap-2 text-xs font-semibold text-rose-400' + (roomGateUnlocked ? '' : ' hidden');
        textEl.textContent = currentSessionMode === 'ended' ? 'Sesi Kuis Diakhiri Admin' : 'Waktu Sesi Kuis Habis';
        hgEl.classList.add('hidden');
      } else if (currentSessionMode === 'unconfigured') {
        statusEl.className = 'inline-flex items-center gap-2 text-xs font-semibold text-amber-300' + (roomGateUnlocked ? '' : ' hidden');
        textEl.textContent = 'Menunggu Admin memilih mode kuis';
        hgEl.classList.remove('hidden');
      } else if (currentSessionMode === 'free_waiting') {
        statusEl.className = 'inline-flex items-center gap-2 text-xs font-semibold text-emerald-300' + (roomGateUnlocked ? '' : ' hidden');
        textEl.textContent = 'Mode Bebas · Menunggu Start Admin';
        hgEl.classList.remove('hidden');
      } else if (currentSessionMode === 'free') {
        statusEl.className = 'inline-flex items-center gap-2 text-xs font-semibold text-emerald-400' + (roomGateUnlocked ? '' : ' hidden');
        textEl.textContent = 'Mode Bebas · Kuis Dibuka';
        hgEl.classList.add('hidden');
      } else if (currentSessionMode === 'live_waiting') {
        statusEl.className = 'inline-flex items-center gap-2 text-xs font-semibold text-amber-300' + (roomGateUnlocked ? '' : ' hidden');
        textEl.textContent = 'Mode Live · Ruang Tunggu Dibuka';
        hgEl.classList.remove('hidden');
      } else {
        statusEl.className = 'inline-flex items-center gap-2 text-xs font-semibold text-rose-400' + (roomGateUnlocked ? '' : ' hidden');
        textEl.textContent = 'Mode Live · Sesi Berlangsung';
        hgEl.classList.add('hidden');
      }

      var effectiveLocked = hasPlayedThisDevice && !settings.allowReplay;
      var recBanner = document.getElementById('recoverable-progress-banner');
      if (recoverableProgress && !effectiveLocked && !sessionEnded && roomGateUnlocked) {
        recBanner.classList.remove('hidden');
        document.getElementById('recoverable-progress-info').innerHTML =
          'Lanjutkan sebagai <strong class="text-white">' + escapeHtml(recoverableProgress.playerName) + '</strong> di soal #' +
          ((recoverableProgress.currentQuestionIndex || 0) + 1) + ' (Skor <span class="font-mono-num">' + (recoverableProgress.score || 0) + '</span>).';
      } else {
        recBanner.classList.add('hidden');
      }

      var awaitBanner = document.getElementById('awaiting-admin-mode-banner');
      var endedBanner = document.getElementById('ended-session-banner');
      var endedTitle = document.getElementById('ended-session-title');
      var endedDesc = document.getElementById('ended-session-desc');
      var inputBox = document.getElementById('lobby-input-container');
      var modeHeader = document.getElementById('lobby-mode-panel-header');
      var modeTitle = document.getElementById('lobby-mode-panel-title');
      var modeCount = document.getElementById('lobby-mode-panel-count');
      var modeDesc = document.getElementById('lobby-mode-panel-desc');
      var modeMeta = document.getElementById('lobby-mode-panel-meta');
      var playedBanner = document.getElementById('already-played-banner');
      var replayHint = document.getElementById('lobby-replay-hint');
      var btnStart = document.getElementById('btn-start-quiz');
      var btnLb = document.getElementById('btn-lobby-leaderboard');
      var freshCnt = filterFreshActivePlayers(activePlayers).length;

      if (btnLb) btnLb.classList.toggle('hidden', !(cloudLeaderboard.length > 0 || freshCnt > 0 || hasPlayedThisDevice || sessionEnded || settings.showLiveLeaderboardToPlayers));

      if (effectiveLocked) {
        awaitBanner.classList.add('hidden');
        if (endedBanner) endedBanner.classList.add('hidden');
        inputBox.classList.add('hidden');
        playedBanner.classList.remove('hidden');
        document.getElementById('already-played-info').textContent = mySavedRecord
          ? ('Kamu sudah menyelesaikan kuis sebagai ' + mySavedRecord.name + ' dengan skor ' + mySavedRecord.score + ' (' + mySavedRecord.correct + '/' + (mySavedRecord.totalQuestions || questions.length) + ' benar).')
          : 'Perangkat ini sudah menyelesaikan kuis 1 kali dan terekam di Leaderboard.';
        btnStart.disabled = true;
        btnStart.className = 'flex-1 bg-slate-800/80 text-slate-500 font-bold text-sm sm:text-base py-3.5 px-6 rounded-xl border border-slate-700 cursor-not-allowed inline-flex items-center justify-center gap-2 whitespace-nowrap';
        btnStart.textContent = 'Kuis Sudah Selesai';
      } else if (sessionEnded) {
        awaitBanner.classList.add('hidden');
        if (endedBanner) endedBanner.classList.remove('hidden');
        if (endedTitle) endedTitle.textContent = currentSessionMode === 'ended' ? 'Sesi Kuis Telah Diakhiri Admin' : 'Waktu Sesi Kuis Habis';
        if (endedDesc) {
          endedDesc.textContent = currentSessionMode === 'ended'
            ? 'Penyelenggara telah mengakhiri sesi kuis di kelas ini. Kamu masih dapat melihat Papan Peringkat atau menunggu Admin membuka sesi baru.'
            : 'Waktu pengerjaan yang ditetapkan Admin untuk sesi ini sudah habis. Kamu masih dapat melihat Papan Peringkat atau menunggu sesi berikutnya.';
        }
        inputBox.classList.add('hidden');
        playedBanner.classList.add('hidden');
        btnStart.disabled = true;
        btnStart.className = 'flex-1 bg-slate-800/80 text-rose-300/70 font-bold text-sm sm:text-base py-3.5 px-6 rounded-xl border border-rose-500/30 cursor-not-allowed inline-flex items-center justify-center gap-2 whitespace-nowrap';
        btnStart.textContent = 'Sesi Kuis Berakhir';
      } else if (currentSessionMode === 'unconfigured') {
        awaitBanner.classList.remove('hidden');
        if (endedBanner) endedBanner.classList.add('hidden');
        inputBox.classList.add('hidden');
        playedBanner.classList.add('hidden');
        btnStart.disabled = true;
        btnStart.className = 'flex-1 bg-slate-800/80 text-slate-400 font-bold text-sm sm:text-base py-3.5 px-6 rounded-xl border border-slate-700 cursor-not-allowed inline-flex items-center justify-center gap-2 whitespace-nowrap';
        btnStart.textContent = 'Menunggu Admin...';
      } else {
        var isLive = isLiveSessionMode(currentSessionMode);
        awaitBanner.classList.add('hidden');
        if (endedBanner) endedBanner.classList.add('hidden');
        inputBox.classList.remove('hidden');
        playedBanner.classList.add('hidden');
        inputBox.className = 'max-w-xl mx-auto mb-6 rounded-2xl border bg-[#0B1120] overflow-hidden ' + (isLive ? 'border-amber-400/35' : 'border-emerald-500/35');
        if (modeHeader) {
          modeHeader.className = 'px-5 py-4 border-b flex items-start gap-3 ' + (isLive ? 'bg-amber-400/[0.08] border-amber-400/20' : 'bg-emerald-500/[0.08] border-emerald-500/20');
        }
        if (modeTitle) {
          modeTitle.className = 'text-sm sm:text-base font-extrabold ' + (isLive ? 'text-amber-300' : 'text-emerald-300');
          modeTitle.textContent = currentSessionMode === 'free_waiting'
            ? 'Mode Bebas · Siap (Menunggu Start Admin)'
            : currentSessionMode === 'free'
              ? 'Mode Bebas · Kerjakan Mandiri'
              : currentSessionMode === 'live_waiting'
                ? 'Mode Live · Ruang Tunggu Serentak'
                : 'Mode Live · Arena Sedang Berlangsung';
        }
        if (modeCount) {
          modeCount.textContent = isLive
            ? (currentSessionMode === 'live_waiting' ? (waitingPlayers.length + ' di ruang tunggu') : (freshCnt + ' sedang bermain'))
            : (currentSessionMode === 'free_waiting' ? (waitingPlayers.length + ' standby · Tunggu Start') : (freshCnt + ' sedang bermain'));
        }
        if (modeDesc) {
          modeDesc.textContent = currentSessionMode === 'free_waiting'
            ? 'Admin sedang menyiapkan konfigurasi Mode Bebas. Masukkan namamu untuk masuk daftar standby—kuis baru bisa dimulai setelah Admin menekan tombol Start.'
            : currentSessionMode === 'free'
              ? 'Akses Mode Bebas sudah dibuka Admin! Kerjakan kapan saja sesuai kecepatanmu sendiri sambil memantau klasemen real-time.'
              : currentSessionMode === 'live_waiting'
                ? 'Masukkan namamu untuk masuk ke Ruang Tunggu Live. Kuis akan dimulai serentak ketika Admin menekan Mulai Live.'
                : 'Sesi Live sudah dimulai! Masukkan namamu untuk langsung menyusul masuk bersama peserta lainnya.';
        }
        if (modeMeta) {
          var timerLbl = durMins > 0
            ? ((currentSessionMode === 'free_waiting' || currentSessionMode === 'live_waiting') ? ('Timer Global ' + durMins + ' Menit · Dihitung saat Admin klik Mulai') : ('Timer ' + durMins + ' Menit'))
            : 'Timer per soal';
          if (!isLive) {
            modeMeta.innerHTML = '<span>' + (currentSessionMode === 'free_waiting' ? 'Menunggu tombol Start Admin' : 'Leaderboard real-time aktif') + '</span><span>·</span><span>' + timerLbl + '</span>' + (settings.allowReplay ? '<span>·</span><span class="text-emerald-300">Boleh ulang</span>' : '');
          } else {
            var standbyNames = waitingPlayers.slice(0, 3).map(function(w) { return escapeHtml(w.name); }).join(', ');
            var extraStandby = waitingPlayers.length > 3 ? (' +' + (waitingPlayers.length - 3)) : '';
            modeMeta.innerHTML = '<span class="text-amber-200">Sesi serentak</span><span>·</span><span>' + timerLbl + '</span>' +
              ((currentSessionMode === 'live_waiting' && waitingPlayers.length > 0) ? ('<span>·</span><span>Standby: ' + standbyNames + extraStandby + '</span>') : '');
          }
        }
        refreshLiveCountdownBadges();
        if (replayHint) replayHint.classList.toggle('hidden', !(settings.allowReplay && hasPlayedThisDevice));
        btnStart.disabled = false;
        if (currentSessionMode === 'free_waiting') {
          btnStart.className = 'arcade-btn flex-1 bg-emerald-400/90 hover:bg-emerald-300 text-slate-950 font-extrabold text-sm sm:text-base py-3.5 px-6 rounded-xl cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap';
          btnStart.textContent = 'Siap & Tunggu Start Admin';
        } else if (currentSessionMode === 'free') {
          btnStart.className = 'arcade-btn flex-1 bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-sm sm:text-base py-3.5 px-6 rounded-xl cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap';
          btnStart.textContent = (hasPlayedThisDevice && settings.allowReplay)
            ? 'Main Lagi Sekarang'
            : (voyageMode ? 'Mulai Berlayar Mandiri' : 'Mulai Kuis Mandiri');
        } else {
          btnStart.className = 'arcade-btn-amber flex-1 bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm sm:text-base py-3.5 px-6 rounded-xl cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap';
          btnStart.textContent = currentSessionMode === 'live_waiting' ? 'Masuk Ruang Tunggu Live' : 'Gabung Arena Live Sekarang';
        }
      }

      if (activeScreen === 'waiting' && (currentSessionMode === 'live_started' || currentSessionMode === 'free') && !effectiveLocked && !sessionEnded && playerName) {
        startGameplay(playerName, currentSessionMode, currentLiveRunId, false, false);
      }
      if (activeScreen === 'waiting') {
        renderWaitingRoom();
      }
      if (activeScreen === 'admin') {
        renderAdminSessionControls();
        renderAdminGamificationControls();
        renderAdminSettingsControls();
      }
    }

    function selectTeamChoice(mode) {
      playPopClickFx();
      teamModeChoice = mode === 'team' ? 'team' : 'solo';
      updateLobbyUI();
    }

    function openRoomModal() {
      playPopClickFx();
      document.getElementById('room-modal-input').value = activeRoomCode;
      document.getElementById('modal-room').classList.remove('hidden');
      setTimeout(function() { document.getElementById('room-modal-input').focus(); }, 40);
    }
    function closeRoomModal() {
      document.getElementById('modal-room').classList.add('hidden');
    }
    function switchRoomScope(rawCode) {
      var san = sanitizeRoomCode(rawCode);
      var clean = (san === 'UMUM' || san === 'DEFAULT') ? '' : san;
      if (clean === activeRoomCode) return;
      activeRoomCode = clean;
      safeSetStorage(ROOM_CODE_STORAGE_KEY, clean);
      cloudLeaderboard = [];
      waitingPlayers = [];
      activePlayers = [];
      currentSessionMode = 'unconfigured';
      currentLiveRunId = 'default';
      currentSessionState = { mode: 'unconfigured', runId: 'default', updatedAt: 0 };
      autoFinishTriggered = false;
      clearInterval(sessionCountdownInterval);
      loadScopedLocalState();
      if (window.switchFirebaseRoom) window.switchFirebaseRoom(clean);
      updateLobbyUI();
      renderWaitingRoom();
      if (activeScreen === 'admin') {
        renderAdminSessionControls();
        renderAdminStats();
        renderAdminBankSoal();
      }
    }
    function applyRoomFromModal() {
      playPopClickFx();
      var val = document.getElementById('room-modal-input').value;
      switchRoomScope(val);
      roomGateUnlocked = true;
      closeRoomModal();
      updateLobbyUI();
      showToast(activeRoomCode ? ('Bergabung ke Ruangan #' + activeRoomCode) : 'Beralih ke Ruangan Umum');
    }

    function handleLobbyStartClick() {
      playPopClickFx();
      var effectiveLocked = hasPlayedThisDevice && !settings.allowReplay;
      var sessionEnded = currentSessionMode === 'ended' || isSessionTimeExpired();
      if (effectiveLocked || currentSessionMode === 'unconfigured' || sessionEnded) {
        if (sessionEnded) showToast('Sesi kuis telah berakhir. Lihat Leaderboard atau tunggu Admin membuka sesi baru.');
        return;
      }
      var inp = document.getElementById('player-name');
      var teamInp = document.getElementById('player-team-name');
      var name = (inp.value || '').trim();
      var tVal = teamInp ? (teamInp.value || '').trim() : '';
      var err = document.getElementById('name-error');
      if (!name) { err.textContent = 'Silakan masukkan nama terlebih dahulu.'; err.classList.remove('hidden'); inp.focus(); return; }
      var pm = getEffectiveParticipationMode();
      if ((pm === 'team' || (pm === 'either' && teamModeChoice === 'team')) && !tVal) {
        err.textContent = 'Silakan masukkan nama tim / kru terlebih dahulu.';
        err.classList.remove('hidden');
        if (teamInp) teamInp.focus();
        return;
      }
      err.classList.add('hidden');
      playerName = name;
      teamName = tVal;

      var resolvedTeam = getResolvedTeamName();
      if (currentSessionMode === 'live_waiting' || currentSessionMode === 'free_waiting') {
        waitingJoinedAt = Date.now();
        showScreen('waiting');
        renderWaitingRoom();
        if (window.joinWaitingRoomCloud) window.joinWaitingRoomCloud({ deviceId: myDeviceId, name: name, teamName: resolvedTeam || undefined, avatarId: playerAvatarId, joinedAt: waitingJoinedAt });
      } else {
        startGameplay(name, currentSessionMode, currentLiveRunId, false, false);
      }
    }

    function sendWaitingReaction(label) {
      playPopClickFx();
      var existing = null;
      for (var i = 0; i < waitingPlayers.length; i++) {
        if (waitingPlayers[i].deviceId === myDeviceId) { existing = waitingPlayers[i]; break; }
      }
      var keptJoinedAt = (existing && existing.joinedAt) || waitingJoinedAt || Date.now();
      waitingJoinedAt = keptJoinedAt;
      var payload = {
        deviceId: myDeviceId,
        name: (playerName || 'Peserta').trim(),
        teamName: getResolvedTeamName() || undefined,
        avatarId: playerAvatarId,
        joinedAt: keptJoinedAt,
        reaction: label,
        reactionAt: Date.now()
      };
      if (existing) {
        existing.reaction = label;
        existing.reactionAt = payload.reactionAt;
        existing.avatarId = playerAvatarId;
      } else {
        waitingPlayers.push(payload);
      }
      renderWaitingRoom();
      if (window.joinWaitingRoomCloud) window.joinWaitingRoomCloud(payload);
    }

    function renderWaitingRoom() {
      var badge = document.getElementById('waiting-count-badge');
      var listEl = document.getElementById('waiting-players-list');
      var roomBadge = document.getElementById('waiting-room-badge');
      var gmLbl = document.getElementById('waiting-gameplay-label');
      var myNameEl = document.getElementById('waiting-my-name');
      var waitSec = document.getElementById('screen-waiting');
      var modeBadge = document.getElementById('waiting-mode-badge');
      var iconBox = document.getElementById('waiting-icon-box');
      var headingEl = document.getElementById('waiting-heading');
      var descEl = document.getElementById('waiting-desc');
      var statusTagEl = document.getElementById('waiting-status-tag');
      var waitTimerBox = document.getElementById('waiting-timer-banner');
      var waitTimerText = document.getElementById('waiting-timer-text');
      var isVoy = isTeamParticipationAvailable();
      var resolvedTeam = getResolvedTeamName();
      var isFreeWait = currentSessionMode === 'free_waiting' || currentSessionMode === 'free';
      var isUnconf = currentSessionMode === 'unconfigured';
      var durMins = Number(
        (currentSessionState && currentSessionState.durationMinutes !== undefined)
          ? currentSessionState.durationMinutes
          : settings.quizDurationMinutes
      ) || 0;

      if (waitSec) {
        waitSec.className = (activeScreen === 'waiting' ? '' : 'hidden ') + 'relative surface-card rounded-2xl p-6 sm:p-9 shadow-xl text-center border ' + (isFreeWait ? 'border-emerald-400/35' : 'border-amber-400/35');
      }
      if (modeBadge) {
        modeBadge.textContent = isFreeWait ? 'Ruang Tunggu · Mode Bebas' : 'Ruang Tunggu · Mode Live';
        modeBadge.className = 'font-bold ' + (isFreeWait ? 'text-emerald-300' : 'text-amber-300');
      }
      if (iconBox) {
        iconBox.className = 'w-14 h-14 rounded-2xl border flex items-center justify-center mx-auto mb-4 ' +
          (isFreeWait ? 'bg-emerald-400/15 border-emerald-400/30 text-emerald-300' : 'bg-amber-400/15 border-amber-400/30 text-amber-300');
      }
      if (headingEl) {
        headingEl.textContent = isUnconf
          ? 'Menunggu Admin Memilih Mode'
          : isFreeWait
            ? 'Mode Bebas Siap · Menunggu Start Admin'
            : 'Menunggu Admin Memulai Sesi Live';
      }
      if (descEl) {
        descEl.innerHTML = isUnconf
          ? 'Admin sedang meninjau ulang mode pelaksanaan. Tampilan ini akan otomatis menyesuaikan secara real-time.'
          : isFreeWait
            ? 'Admin memilih <strong class="text-emerald-300">Mode Bebas</strong>. Kuis akan langsung terbuka otomatis segera setelah Admin menekan tombol <strong class="text-emerald-300">Mulai Mode Bebas</strong>.'
            : 'Tetap buka halaman ini. Layar pertanyaan akan terbuka secara serentak untuk seluruh peserta segera setelah Admin menekan tombol <strong class="text-amber-300">Mulai Live Sekarang</strong>.';
      }
      if (statusTagEl) {
        statusTagEl.textContent = isFreeWait ? 'Standby Mode Bebas' : 'Siap Mulai Serentak';
      }
      if (waitTimerBox && waitTimerText) {
        if (durMins > 0) {
          waitTimerBox.classList.remove('hidden');
          waitTimerText.textContent = 'Durasi Kuis: ' + durMins + ' Menit · Dihitung sejak Admin menekan Mulai';
        } else {
          waitTimerBox.classList.add('hidden');
        }
      }

      if (roomBadge) roomBadge.textContent = activeRoomCode ? ('#' + activeRoomCode) : 'Umum';
      if (gmLbl) gmLbl.textContent = isVoy ? 'Berlayar Harta Karun' : (isFreeWait ? 'Kuis Mandiri' : 'Kuis Klasik Serentak');
      var myAvatarBox = document.getElementById('waiting-my-avatar');
      if (myAvatarBox) myAvatarBox.innerHTML = getAvatarBadgeSvgHtml(playerAvatarId, isVoy, 'w-8 h-8');
      if (myNameEl) {
        myNameEl.textContent = (playerName || 'Peserta') + (isVoy ? (resolvedTeam ? (' · Tim ' + resolvedTeam) : ' · Solo') : '');
      }
      var reactListEl = document.getElementById('waiting-reactions-list');
      if (reactListEl) {
        reactListEl.innerHTML = getWaitingReactions().map(function(label) {
          return '<button type="button" onclick="sendWaitingReaction(\'' + escapeHtml(label) + '\')" class="px-2.5 py-1 rounded-lg bg-[#0B1120] hover:bg-slate-800 border border-[#23304C] hover:border-amber-400/50 text-[11px] font-bold text-slate-200 cursor-pointer transition">' + escapeHtml(label) + '</button>';
        }).join('');
      }
      if (badge) badge.textContent = waitingPlayers.length + ' Bergabung';
      if (!listEl) return;
      if (waitingPlayers.length === 0) {
        listEl.innerHTML = '<p class="text-xs text-slate-500 text-center py-4 w-full">Menghubungkan ke daftar ruang tunggu...</p>';
        return;
      }
      listEl.innerHTML = waitingPlayers.map(function(p) {
        var isMe = p.deviceId === myDeviceId;
        var cls = isMe ? 'bg-amber-400 text-slate-950' : 'bg-[#131C31] text-slate-200 border border-[#23304C]';
        var tTag = (isVoy && p.teamName) ? (' · ' + escapeHtml(p.teamName)) : '';
        var freshReact = isFreshWaitingReaction(p);
        var avHtml = getAvatarBadgeSvgHtml(p.avatarId || (isMe ? playerAvatarId : 'garuda'), isVoy, 'w-5 h-5');
        var reactHtml = freshReact ? ('<span class="px-1.5 py-0.5 rounded bg-sky-400 text-slate-950 text-[10px] font-extrabold">' + escapeHtml(p.reaction) + '</span>') : '';
        return '<span class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold ' + cls + '">' + avHtml + '<span>' + escapeHtml(p.name) + tTag + (isMe ? ' (Kamu)' : '') + '</span>' + reactHtml + '</span>';
      }).join('');
    }
    function leaveWaitingRoom() {
      if (window.leaveWaitingRoomCloud) window.leaveWaitingRoomCloud(myDeviceId);
      showScreen('lobby');
    }

    function resumeRecoverableProgress() {
      if (!recoverableProgress) return;
      if (currentSessionMode === 'ended' || isSessionTimeExpired()) {
        safeRemoveStorage(getInProgressKey());
        recoverableProgress = null;
        updateLobbyUI();
        showToast('Sesi kuis telah diakhiri Admin atau waktunya sudah habis.');
        return;
      }
      playPopClickFx();
      autoFinishTriggered = false;
      var src = questions.length > 0 ? questions : DEFAULT_QUESTIONS_DATA;
      playDeck = src.slice();
      var nextIdx = recoverableProgress.currentQuestionIndex || 0;
      if ((recoverableProgress.playerHistory || []).length > nextIdx) nextIdx++;
      if (nextIdx >= playDeck.length) nextIdx = playDeck.length - 1;
      playerName = recoverableProgress.playerName;
      if (recoverableProgress.teamName) { teamModeChoice = 'team'; teamName = recoverableProgress.teamName; }
      var cloudRem = getSessionRemainingSeconds();
      var effDurMins = Number(
        (currentSessionState && currentSessionState.durationMinutes !== undefined)
          ? currentSessionState.durationMinutes
          : settings.quizDurationMinutes
      ) || 0;
      if (cloudRem !== null && effDurMins > 0) {
        totalGlobalSeconds = Math.max(60, Math.round(effDurMins * 60));
        globalTimeLeft = cloudRem;
      } else if (typeof recoverableProgress.globalTimeLeftSeconds === 'number' && recoverableProgress.globalTimeLeftSeconds > 0) {
        totalGlobalSeconds = Math.max(recoverableProgress.globalTimeLeftSeconds, (Number(settings.quizDurationMinutes) || 0) * 60);
        globalTimeLeft = recoverableProgress.globalTimeLeftSeconds;
      }
      visitedIslands = recoverableProgress.visitedIslands || [];
      score = recoverableProgress.score || 0;
      correctCount = recoverableProgress.correctCount || 0;
      playerHistory = recoverableProgress.playerHistory || [];
      powerupInventory = recoverableProgress.powerupInventory || [null, null];
      currentStreak = recoverableProgress.currentStreak || 0;
      immuneQuestionsRemaining = recoverableProgress.immuneQuestionsRemaining || 0;
      awardedDebuffMilestones = recoverableProgress.awardedDebuffMilestones || [];
      glitchShuffleForNext = Boolean(recoverableProgress.glitchShuffleActiveForNext);
      maxLives = Math.max(1, Math.min(5, Math.round(Number(settings.startingLives) || 3)));
      livesLeft = maxLives;
      isEliminated = false;
      hintsLeft = Math.max(0, Math.min(5, Math.round(settings.hintsPerGame !== undefined ? Number(settings.hintsPerGame) : 2)));
      hintRevealedThisQuestion = false;
      feverStreak = 0;
      damageDealt = 0;
      selectedWager = 0;
      maxWagerWon = 0;
      pendingWagerChoices = [];
      lastFeedbackMeta = {};
      currentQuestionIndex = nextIdx;
      recoverableProgress = null;
      preCountdownValue = null;
      document.getElementById('pre-countdown-overlay').classList.add('hidden');
      showScreen('quiz');
      loadQuestion();
      startGlobalTimer();
      showToast('Sesi sebelumnya dipulihkan!');
    }
    function discardRecoverableProgress() {
      playPopClickFx();
      safeRemoveStorage(getInProgressKey());
      recoverableProgress = null;
      updateLobbyUI();
    }

    // ==================== COUNTDOWN & QUIZ ENGINE ====================
    function startPreCountdown() {
      clearTimeout(preCountdownTimer);
      clearInterval(timerInterval);
      clearInterval(globalTimerInterval);
      preCountdownValue = 3;
      var ov = document.getElementById('pre-countdown-overlay');
      var num = document.getElementById('pre-countdown-number');
      ov.classList.remove('hidden');
      num.textContent = '3';
      playCountdownTickFx(3);

      function step() {
        preCountdownTimer = setTimeout(function() {
          if (preCountdownValue === null) return;
          if (preCountdownValue <= 1) {
            preCountdownValue = null;
            ov.classList.add('hidden');
            playCountdownGoFx();
            startQuestionTimer();
            startGlobalTimer();
          } else {
            preCountdownValue = preCountdownValue - 1;
            num.classList.remove('anim-countdown-pop');
            void num.offsetWidth;
            num.classList.add('anim-countdown-pop');
            num.textContent = String(preCountdownValue);
            playCountdownTickFx(preCountdownValue);
            step();
          }
        }, 850);
      }
      step();
    }
    function skipPreCountdown() {
      clearTimeout(preCountdownTimer);
      preCountdownValue = null;
      document.getElementById('pre-countdown-overlay').classList.add('hidden');
      playCountdownGoFx();
      startQuestionTimer();
      startGlobalTimer();
    }

    function startGameplay(name, modeUsed, runIdUsed, localOnly, skipCountdown) {
      autoFinishTriggered = false;
      playerName = name;
      var resolvedTeam = getResolvedTeamName();
      var src = questions.length > 0 ? questions : DEFAULT_QUESTIONS_DATA;
      playDeck = prepareQuizDeck(src, settings);

      var effDurMins = Number(
        (currentSessionState && currentSessionState.durationMinutes !== undefined)
          ? currentSessionState.durationMinutes
          : settings.quizDurationMinutes
      ) || 0;
      var globalEnabled = effDurMins > 0 && modeUsed !== 'unconfigured' && modeUsed !== 'ended';
      totalGlobalSeconds = globalEnabled ? Math.max(60, Math.round(effDurMins * 60)) : 0;
      var cloudRem = getSessionRemainingSeconds();
      globalTimeLeft = globalEnabled ? (cloudRem !== null ? cloudRem : totalGlobalSeconds) : 0;

      var gmNow = normalizeGameplayMode(settings.gameplayMode);
      maxLives = Math.max(1, Math.min(5, Math.round(Number(settings.startingLives) || 3)));
      livesLeft = maxLives;
      isEliminated = false;
      hintsLeft = Math.max(0, Math.min(5, Math.round(settings.hintsPerGame !== undefined ? Number(settings.hintsPerGame) : 2)));
      hintRevealedThisQuestion = false;
      feverStreak = 0;
      selectedWager = 0;
      maxWagerWon = 0;
      pendingWagerChoices = [];
      damageDealt = 0;
      orderSelection = [];
      matchSelection = [];
      matchRightOrder = [];
      matchActiveLeft = null;
      lastFeedbackMeta = {};
      hostPacedSyncedIndex = -1;
      hostPacedSyncedPhase = 'question';

      if (gmNow === 'boss_raid') {
        var presetId = settings.bossPresetId || 'naga_basuki';
        var estPlayers = Math.max(1, activePlayers.length + 1, waitingPlayers.length);
        bossState = createInitialBossState(runIdUsed, presetId, estPlayers, playDeck.length, Date.now());
        if (!localOnly && window.initBossRaidStateToCloud) {
          window.initBossRaidStateToCloud(bossState);
        }
      } else {
        bossState = null;
      }

      if (!localOnly) {
        if (window.leaveWaitingRoomCloud) window.leaveWaitingRoomCloud(myDeviceId);
        if (window.upsertActivePlayerCloud) {
          window.upsertActivePlayerCloud({
            deviceId: myDeviceId, name: name, teamName: resolvedTeam || undefined, avatarId: playerAvatarId,
            mode: modeUsed, score: 0, correct: 0, currentQuestion: 1, totalQuestions: playDeck.length,
            livesLeft: gmNow === 'survival' ? livesLeft : undefined,
            damageDealt: gmNow === 'boss_raid' ? 0 : undefined,
            startedAt: Date.now(), lastSeen: Date.now()
          });
        }
      }

      currentQuestionIndex = (settings.hostPaced && modeUsed === 'live_started' && currentSessionState && typeof currentSessionState.syncQuestionIndex === 'number')
        ? Math.max(0, Math.min(playDeck.length - 1, currentSessionState.syncQuestionIndex))
        : 0;
      score = 0;
      correctCount = 0;
      playerHistory = [];
      powerupInventory = [null, null];
      currentStreak = 0;
      awardedDebuffMilestones = [];
      immuneQuestionsRemaining = 0;
      glitchShuffleForNext = false;
      isFrozen = false;
      tornadoCountdown = 0;
      tornadoAttackerName = '';
      dockedIslandModal = null;
      visitedIslands = [];
      clearInterval(freezeInterval);
      clearInterval(tornadoInterval);
      clearInterval(globalTimerInterval);
      document.getElementById('freeze-overlay').classList.add('hidden');
      document.getElementById('tornado-banner').classList.add('hidden');
      document.getElementById('modal-island-minigame').classList.add('hidden');
      document.getElementById('confetti-container').classList.add('hidden');
      var specOv = document.getElementById('survival-spectator-overlay');
      if (specOv) specOv.classList.add('hidden');
      var qCardEl = document.getElementById('quiz-card');
      if (qCardEl) qCardEl.classList.remove('hidden');
      recoverableProgress = null;

      showScreen('quiz');
      loadQuestion();

      if (skipCountdown) {
        preCountdownValue = null;
        document.getElementById('pre-countdown-overlay').classList.add('hidden');
        startQuestionTimer();
        startGlobalTimer();
      } else {
        startPreCountdown();
      }

      if (!localOnly) {
        safeSetStorage(getInProgressKey(), JSON.stringify({
          deviceId: myDeviceId, playerName: name, teamName: resolvedTeam || undefined,
          runId: runIdUsed, roomCode: activeRoomCode,
          currentQuestionIndex: currentQuestionIndex, score: 0, correctCount: 0,
          playerHistory: [], powerupInventory: [null, null], currentStreak: 0,
          immuneQuestionsRemaining: 0, awardedDebuffMilestones: [],
          glitchShuffleActiveForNext: false, globalTimeLeftSeconds: globalTimeLeft || undefined,
          visitedIslands: [], savedAt: Date.now()
        }));
      }
    }

    function renderPowerupSlots() {
      var gamBar = document.getElementById('quiz-gamification-bar');
      var gamActive = isGamificationActive();
      var enabledList = getEnabledPowerups();
      var showBar = gamActive && enabledList.length > 0;
      var voy = isVoyageGameplay();
      if (gamBar) gamBar.classList.toggle('hidden', !showBar);
      var buffsElGate = document.getElementById('quiz-active-buffs');
      var cardBuffsGate = document.getElementById('quiz-card-active-buffs');
      if (!showBar) {
        if (buffsElGate) buffsElGate.classList.add('hidden');
        if (cardBuffsGate) cardBuffsGate.classList.add('hidden');
        return;
      }

      var hasReadyItem = powerupInventory.some(function(x) { return Boolean(x); });
      if (gamBar) {
        gamBar.className = 'rounded-2xl border-2 p-3.5 sm:p-4 space-y-3 transition-colors ' + (
          hasReadyItem && !powerupUsedThisQuestion && !questionFeedbackShown
            ? 'bg-[#12203B] border-amber-400/55 shadow-lg'
            : voy
              ? 'bg-[#101C36] border-sky-400/35 shadow-lg'
              : 'bg-[#131C31] border-[#23304C] shadow-lg'
        );
      }
      var titleEl = document.getElementById('quiz-arsenal-title');
      if (titleEl) {
        titleEl.textContent = voy ? 'Bekal Kapal · Buff & Debuff' : 'Arsenal Buff & Debuff';
      }

      var streakTarget = getStreakRewardTarget(playDeck.length);
      var container = document.getElementById('powerup-slots-container');
      var html = '';
      var filledCount = 0;
      for (var i = 0; i < 2; i++) {
        var id = powerupInventory[i];
        var spec = id ? getPowerupDisplaySpec(id) : null;
        if (!spec) {
          html += '<div class="rounded-xl border border-dashed border-[#2B3D63] bg-[#0B1120]/70 px-3.5 py-3 flex items-center gap-3 min-h-[76px]">' +
            '<div class="w-10 h-10 rounded-xl bg-[#131C31] border border-[#23304C] text-slate-500 font-mono-num font-extrabold text-sm flex items-center justify-center shrink-0">' + (i + 1) + '</div>' +
            '<div class="min-w-0 text-left">' +
              '<div class="text-xs font-bold text-slate-300">' + (voy ? ('Peti Bekal #' + (i + 1) + ' Kosong') : ('Slot Item #' + (i + 1) + ' Kosong')) + '</div>' +
              '<p class="text-[11px] text-slate-400 mt-0.5 leading-snug">' + (voy ? ('Jawab ' + streakTarget + 'x beruntun atau berlabuh di pulau untuk dapat Buff/Debuff.') : ('Raih streak ' + streakTarget + 'x benar untuk mengisi slot ini.')) + '</p>' +
            '</div>' +
          '</div>';
        } else {
          filledCount++;
          var dis = powerupUsedThisQuestion || isFrozen || questionFeedbackShown;
          var isBuff = spec.kind === 'buff';
          var isDouble = id === 'DOUBLE_SCORE';
          var cardStyle = isBuff
            ? (isDouble ? 'border-amber-400/70 bg-amber-500/10' : 'border-emerald-400/65 bg-emerald-500/10')
            : 'border-rose-400/70 bg-rose-500/10';
          var medStyle = isBuff
            ? (isDouble ? 'bg-amber-400/20 border-amber-400/50' : 'bg-emerald-400/20 border-emerald-400/50')
            : 'bg-rose-400/20 border-rose-400/50';
          var kindTxtCls = isBuff ? (isDouble ? 'text-amber-300' : 'text-emerald-300') : 'text-rose-300';
          var btnCls = isBuff
            ? 'arcade-btn-amber bg-amber-400 hover:bg-amber-300 text-slate-950'
            : 'arcade-btn bg-rose-400 hover:bg-rose-300 text-slate-950';

          var debuffPreviewHtml = '';
          if (!isBuff) {
            var sabTarget = pickSabotageTarget();
            debuffPreviewHtml = '<div class="mt-1 text-[11px] font-semibold text-rose-200/90 truncate">' +
              (sabTarget ? ('Target: ' + escapeHtml(sabTarget.name) + ' (' + (sabTarget.score || 0) + ' poin)') : 'Mode Solo: +100 poin bonus') +
            '</div>';
          }

          html += '<div title="' + escapeHtml(spec.desc) + '" class="rounded-xl border-2 ' + cardStyle + ' p-3 sm:p-3.5 flex items-center justify-between gap-3 shadow-md">' +
            '<div class="flex items-start gap-3 min-w-0">' +
              '<div class="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ' + medStyle + '">' + getPowerupSvgHtml(id, 'w-5 h-5') + '</div>' +
              '<div class="min-w-0">' +
                '<div class="text-sm font-extrabold text-white leading-tight">' + escapeHtml(spec.name) + '</div>' +
                '<div class="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mt-1 text-[11px] sm:text-xs leading-snug">' +
                  '<span class="font-bold ' + kindTxtCls + '">' + (isBuff ? (voy ? 'Buff Kapal' : 'Buff') : (voy ? 'Debuff Bajak Laut' : 'Debuff')) + '</span>' +
                  '<span class="text-slate-500" aria-hidden="true">·</span>' +
                  '<span class="text-slate-300">' + escapeHtml(spec.shortEffect) + '</span>' +
                '</div>' +
                debuffPreviewHtml +
              '</div>' +
            '</div>' +
            '<button type="button" ' + (dis ? 'disabled' : '') + ' onclick="activatePowerup(' + i + ')" class="min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ' + btnCls + '">' + escapeHtml(spec.actionLabel) + '</button>' +
          '</div>';
        }
      }
      container.innerHTML = html;

      var statusEl = document.getElementById('quiz-arsenal-status');
      if (statusEl) {
        if (filledCount === 0) {
          statusEl.className = 'shrink-0 text-xs font-bold text-slate-400';
          statusEl.textContent = '0/2 Slot Terisi';
        } else if (powerupUsedThisQuestion) {
          statusEl.className = 'shrink-0 text-xs font-bold text-slate-300 bg-[#0B1120] border border-[#23304C] rounded-lg px-2.5 py-1';
          statusEl.textContent = '1 item sudah dipakai di soal ini';
        } else {
          statusEl.className = 'shrink-0 text-xs font-bold text-amber-200 bg-amber-400/15 border border-amber-400/45 rounded-lg px-2.5 py-1 font-mono-num';
          statusEl.textContent = filledCount + ' Item Siap Dipakai!';
        }
      }

      var streakBox = document.getElementById('quiz-streak-box');
      var streakProgWrap = document.getElementById('quiz-streak-progress-wrap');
      var streakOffNote = document.getElementById('quiz-streak-disabled-note');
      var streakOn = !(settings && settings.streakEnabled === false);
      if (streakBox) streakBox.classList.toggle('hidden', !streakOn);
      if (streakProgWrap) streakProgWrap.classList.toggle('hidden', !streakOn);
      if (streakOffNote) {
        streakOffNote.classList.toggle('hidden', streakOn);
        if (!streakOn) {
          streakOffNote.innerHTML = 'Item aktif: <span class="text-amber-300 font-bold">' +
            enabledList.map(function(pid) { return escapeHtml(getPowerupDisplaySpec(pid).name); }).join(', ') + '</span>';
        }
      }

      var milestones = getDebuffMilestones(playDeck.length);
      var showMs = isMilestoneDropActive() && milestones.length > 0;
      document.getElementById('streak-counter-text').textContent = 'Streak ' + currentStreak + '/' + streakTarget;
      var comboEl = document.getElementById('streak-combo-label');
      if (currentStreak >= 2) {
        comboEl.textContent = 'Kombo x' + currentStreak + '!';
        comboEl.classList.remove('hidden');
      } else {
        comboEl.classList.add('hidden');
      }
      var flameSvg = document.getElementById('streak-flame-svg');
      if (flameSvg) {
        flameSvg.className.baseVal = 'w-4 h-4 ' + (currentStreak > 0 ? 'text-amber-400 anim-flame-dance' : 'text-slate-500');
      }
      var rewardPrefix = enabledList.length === 1 ? (getPowerupDisplaySpec(enabledList[0]).name + ' tiap ' + streakTarget + ' benar') : ('Raih item tiap ' + streakTarget + ' jawaban benar');
      document.getElementById('streak-rule-label').textContent = rewardPrefix + (showMs ? ' · Drop Debuff di soal #' + milestones.join(', #') : '') + (voy ? ' · Hadiah pulau' : '');

      var segs = document.getElementById('streak-segments');
      segs.style.gridTemplateColumns = 'repeat(' + streakTarget + ', minmax(0, 1fr))';
      var sHtml = '';
      for (var k = 0; k < streakTarget; k++) {
        sHtml += '<div class="h-1.5 rounded-full ' + (k < currentStreak ? 'bg-amber-400' : 'bg-[#0B1120]') + '"></div>';
      }
      segs.innerHTML = sHtml;

      var buffsEl = document.getElementById('quiz-active-buffs');
      var tags = [];
      if (doubleScoreActive) tags.push('<span class="rounded-lg bg-amber-400/20 border border-amber-400/45 px-2 py-0.5 text-amber-200">' + (voy ? 'Layar 2x' : '2x') + '</span>');
      if (immuneQuestionsRemaining > 0) tags.push('<span class="rounded-lg bg-emerald-400/20 border border-emerald-400/45 px-2 py-0.5 text-emerald-200">' + (voy ? 'Lambung Baja' : 'Perisai') + '</span>');
      if (tags.length > 0) {
        buffsEl.innerHTML = tags.join(' ');
        buffsEl.classList.remove('hidden');
      } else {
        buffsEl.classList.add('hidden');
      }

      if (cardBuffsGate) {
        var cardTags = [];
        if (doubleScoreActive) {
          cardTags.push('<div class="inline-flex items-center gap-2 rounded-xl bg-amber-400/15 border border-amber-400/50 px-3 py-1.5 text-xs font-extrabold text-amber-200">' + (voy ? 'Layar Emas 2x Aktif — Poin berlayar soal ini digandakan!' : 'Skor 2x Aktif — Poin soal ini digandakan!') + '</div>');
        }
        if (immuneQuestionsRemaining > 0) {
          cardTags.push('<div class="inline-flex items-center gap-2 rounded-xl bg-emerald-400/15 border border-emerald-400/50 px-3 py-1.5 text-xs font-extrabold text-emerald-200">' + (voy ? ('Lambung Baja Aktif — Kebal serangan lawan (' + immuneQuestionsRemaining + ' soal)') : ('Perisai Aktif — Kebal Debuff lawan (' + immuneQuestionsRemaining + ' soal)')) + '</div>');
        }
        if (cardTags.length > 0) {
          cardBuffsGate.innerHTML = cardTags.join('');
          cardBuffsGate.classList.remove('hidden');
        } else {
          cardBuffsGate.classList.add('hidden');
        }
      }
    }

    function grantPowerupToSlot(id, reason) {
      var idx = powerupInventory.indexOf(null);
      if (idx === -1) {
        score += 50;
        document.getElementById('current-score').textContent = String(score);
        showToast('Slot penuh! ' + reason + ' dikonversi menjadi +50 poin.');
        return;
      }
      powerupInventory[idx] = id;
      renderPowerupSlots();
      showToast(reason + ': Dapat item ' + getPowerupDisplaySpec(id).name + '!');
    }

    function handleQuizImageError() {
      document.getElementById('quiz-image-box').classList.add('hidden');
      document.getElementById('quiz-image-fallback').classList.remove('hidden');
    }
    function openQuizImageZoom() {
      var imgEl = document.getElementById('quiz-image-el');
      var zoomModal = document.getElementById('modal-quiz-image-zoom');
      var zoomImg = document.getElementById('quiz-zoom-img');
      var zoomTitle = document.getElementById('quiz-zoom-title');
      if (!imgEl || !imgEl.src || !zoomModal || !zoomImg) return;
      zoomImg.src = imgEl.src;
      if (zoomTitle) zoomTitle.textContent = 'Ilustrasi Soal ' + (currentQuestionIndex + 1);
      isImageZoomOpen = true;
      zoomModal.classList.remove('hidden');
    }
    function closeQuizImageZoom() {
      var zoomModal = document.getElementById('modal-quiz-image-zoom');
      isImageZoomOpen = false;
      if (zoomModal) zoomModal.classList.add('hidden');
    }

    function renderSurvivalHeartsHud() {
      var el = document.getElementById('survival-hearts-hud');
      if (!el) return;
      if (normalizeGameplayMode(settings.gameplayMode) !== 'survival') {
        el.classList.add('hidden');
        return;
      }
      el.classList.remove('hidden');
      var hearts = '';
      for (var i = 0; i < maxLives; i++) {
        var alive = i < livesLeft;
        hearts += '<svg viewBox="0 0 24 24" fill="' + (alive ? '#fb7185' : 'none') + '" stroke="' + (alive ? '#fb7185' : '#475569') + '" stroke-width="2" class="w-4 h-4"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>';
      }
      el.innerHTML = hearts + ' <span class="ml-1 font-mono-num">' + livesLeft + '/' + maxLives + '</span>';
    }
    function renderFeverBadge() {
      var el = document.getElementById('quiz-fever-badge');
      if (!el) return;
      var fInfo = getFeverMultiplier(feverStreak, settings.feverEnabled !== false);
      if (fInfo.multiplier <= 1) {
        el.classList.add('hidden');
      } else {
        el.classList.remove('hidden');
        el.textContent = fInfo.label + ' (' + feverStreak + 'x)';
      }
    }
    function renderBossRaidHud(animateHit) {
      var box = document.getElementById('boss-raid-hud');
      if (!box) return;
      if (normalizeGameplayMode(settings.gameplayMode) !== 'boss_raid' || !bossState) {
        box.classList.add('hidden');
        return;
      }
      box.classList.remove('hidden');
      var pct = bossState.maxHp > 0 ? Math.max(0, Math.min(100, Math.round((bossState.currentHp / bossState.maxHp) * 100))) : 0;
      var defeated = bossState.currentHp <= 0;
      var barCls = defeated ? 'bg-emerald-400' : pct <= 30 ? 'bg-rose-500' : pct <= 65 ? 'bg-amber-400' : 'bg-rose-400';
      box.className = 'rounded-2xl border-2 border-rose-500/45 bg-gradient-to-br from-rose-950/55 via-[#131C31] to-[#0B1120] p-4 shadow-xl space-y-2.5 ' + (animateHit ? 'anim-boss-hit' : '');
      box.innerHTML =
        '<div class="flex flex-wrap items-center justify-between gap-2">' +
          '<div class="flex items-center gap-2.5 min-w-0">' +
            '<span class="px-2 py-0.5 rounded bg-rose-500 text-white font-mono-num text-[11px] font-black uppercase">FASE ' + bossState.phase + '</span>' +
            '<span class="text-sm sm:text-base font-extrabold text-white truncate">' + escapeHtml(bossState.bossName) + '</span>' +
          '</div>' +
          '<div class="flex items-center gap-3 text-xs font-mono-num shrink-0">' +
            '<span class="text-amber-300 font-bold">Damage-mu: ' + damageDealt + '</span>' +
            '<span class="text-rose-200 font-extrabold">' + bossState.currentHp + ' / ' + bossState.maxHp + ' HP</span>' +
          '</div>' +
        '</div>' +
        '<div class="w-full h-3 rounded-full bg-[#0B1120] border border-[#23304C] overflow-hidden">' +
          '<div class="h-full transition-all duration-300 ' + barCls + '" style="width:' + pct + '%"></div>' +
        '</div>' +
        (bossState.lastAttackerName ? ('<div class="text-[11px] text-slate-300">' + (defeated ? '<strong class="text-emerald-300">BOS KALAH!</strong> Pukul penutup oleh ' : 'Serangan terakhir: ') + '<strong class="text-white">' + escapeHtml(bossState.lastAttackerName) + '</strong> (-' + (bossState.lastHitDamage || 0) + ' HP' + (bossState.lastHitCrit ? ' CRIT!' : '') + ')</div>') : '<div class="text-[11px] text-slate-400">Jawab benar &amp; rangkai kombo untuk menghancurkan HP Bos bersama tim!</div>');
    }
    function renderHintButtonAndDrawer(q) {
      var btn = document.getElementById('btn-quiz-hint');
      var cntEl = document.getElementById('quiz-hints-left');
      var drawer = document.getElementById('quiz-hint-drawer');
      var maxQuota = settings.hintsPerGame !== undefined ? Number(settings.hintsPerGame) : 2;
      if (cntEl) cntEl.textContent = String(hintsLeft);
      if (btn) {
        btn.classList.toggle('hidden', maxQuota <= 0);
        btn.disabled = hintsLeft <= 0 || hintRevealedThisQuestion || questionFeedbackShown || isEliminated;
      }
      if (drawer) {
        if (hintRevealedThisQuestion && q) {
          drawer.classList.remove('hidden');
          drawer.innerHTML = '<strong class="text-sky-300">Petunjuk:</strong> ' + escapeHtml(generateSmartHint(q));
        } else {
          drawer.classList.add('hidden');
        }
      }
    }
    function revealQuestionHint() {
      var q = playDeck[currentQuestionIndex];
      if (!q || hintsLeft <= 0 || hintRevealedThisQuestion || questionFeedbackShown) return;
      playPopClickFx();
      hintsLeft--;
      hintRevealedThisQuestion = true;
      renderHintButtonAndDrawer(q);
      showToast('Petunjuk dibuka! Sisa petunjuk: ' + hintsLeft);
    }
    function renderWagerPicker() {
      var box = document.getElementById('quiz-wager-picker');
      if (!box) return;
      if (!currentQuestionIsWager || questionFeedbackShown) {
        box.classList.add('hidden');
        return;
      }
      box.classList.remove('hidden');
      box.innerHTML =
        '<div class="flex flex-wrap items-center justify-between gap-2">' +
          '<div><div class="text-xs sm:text-sm font-extrabold text-amber-300">Ronde Taruhan Poin!</div>' +
          '<p class="text-[11px] text-slate-300">Pilih taruhan sebelum menjawab. Benar = bonus taruhan, Salah = taruhan hangus.</p></div>' +
          '<span class="font-mono-num text-xs font-extrabold text-white bg-[#0B1120] border border-[#23304C] px-2.5 py-1 rounded-lg">Taruhan: ' + selectedWager + '</span>' +
        '</div>' +
        '<div class="grid grid-cols-4 gap-2">' +
          pendingWagerChoices.map(function(opt) {
            var active = selectedWager === opt.amount;
            return '<button type="button" onclick="selectQuestionWager(' + opt.amount + ')" class="arcade-btn py-2 px-2 rounded-lg text-xs font-extrabold border cursor-pointer ' +
              (active ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-[#0B1120] hover:bg-slate-800 text-slate-200 border-[#23304C]') + '">' +
              '<div>' + escapeHtml(opt.label) + '</div><div class="font-mono-num text-[10px] opacity-80">' + opt.amount + '</div></button>';
          }).join('') +
        '</div>';
    }
    function selectQuestionWager(amount) {
      if (questionFeedbackShown) return;
      playPopClickFx();
      selectedWager = Math.max(0, Math.round(Number(amount) || 0));
      renderWagerPicker();
    }
    function sendLiveReaction(kind) {
      var now = Date.now();
      if (now - lastReactionSentAt < 1800) { showToast('Tunggu sebentar sebelum kirim sorakan lagi.'); return; }
      lastReactionSentAt = now;
      playPopClickFx();
      var spec = LIVE_REACTION_PRESETS.filter(function(r) { return r.kind === kind; })[0] || LIVE_REACTION_PRESETS[0];
      var ev = {
        id: 'rx-' + now,
        senderDeviceId: myDeviceId,
        senderName: (playerName || 'Peserta').slice(0, 20),
        kind: spec.kind,
        label: spec.label,
        createdAt: now
      };
      liveReactions = liveReactions.filter(function(x) { return x.senderDeviceId !== myDeviceId && (now - (x.createdAt || 0)) <= 16000; }).concat([ev]);
      renderLiveReactionsStream();
      if (!isAutostartDemo && window.sendLiveReactionToCloud) {
        window.sendLiveReactionToCloud(ev);
      }
    }
    function renderLiveReactionsStream() {
      var now = Date.now();
      var fresh = (liveReactions || []).filter(function(r) { return r && (now - (r.createdAt || 0)) <= 16000; }).slice(-8);
      var streamEl = document.getElementById('quiz-live-reaction-stream');
      if (streamEl) {
        if (fresh.length === 0) {
          streamEl.classList.add('hidden');
          streamEl.innerHTML = '';
        } else {
          streamEl.classList.remove('hidden');
          streamEl.innerHTML = fresh.map(function(r) {
            var sp = LIVE_REACTION_PRESETS.filter(function(x) { return x.kind === r.kind; })[0] || LIVE_REACTION_PRESETS[0];
            return '<span class="anim-reaction-float inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ' + sp.badgeCls + '">' +
              '<strong>' + escapeHtml(r.senderName) + ':</strong> ' + escapeHtml(r.label || sp.label) + '</span>';
          }).join('');
        }
      }
      var projRx = document.getElementById('projector-reactions-feed');
      if (projRx && isAdminProjectorOpen) {
        if (fresh.length === 0) {
          projRx.classList.add('hidden');
        } else {
          projRx.classList.remove('hidden');
          projRx.innerHTML = fresh.map(function(r) {
            var sp = LIVE_REACTION_PRESETS.filter(function(x) { return x.kind === r.kind; })[0] || LIVE_REACTION_PRESETS[0];
            return '<span class="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ' + sp.badgeCls + '">' +
              escapeHtml(r.senderName) + ': ' + escapeHtml(r.label || sp.label) + '</span>';
          }).join('');
        }
      }
    }

    function loadQuestion() {
      clearInterval(timerInterval);
      var q = playDeck[currentQuestionIndex];
      if (!q) return;

      questionFeedbackShown = false;
      doubleScoreActive = false;
      powerupUsedThisQuestion = false;
      hintRevealedThisQuestion = false;
      eliminatedIndices = [];
      selectedMultipleIndices = [];
      orderSelection = q.type === 'ORDER' ? getShuffledIndicesNonIdentity((q.orderItems || []).length) : [];
      var mLen = (q.matchPairs || []).length;
      matchRightOrder = q.type === 'MATCH' ? getShuffledIndicesNonIdentity(mLen) : [];
      matchSelection = [];
      for (var mi = 0; mi < mLen; mi++) matchSelection.push(-1);
      matchActiveLeft = q.type === 'MATCH' && mLen > 0 ? 0 : null;
      if (immuneQuestionsRemaining > 0) immuneQuestionsRemaining--;

      currentQuestionIsBlitz = isBlitzQuestion(currentQuestionIndex, playDeck.length, q, settings);
      currentQuestionIsWager = isWagerQuestion(currentQuestionIndex, playDeck.length, q, settings);
      pendingWagerChoices = currentQuestionIsWager ? computeWagerOptions(score) : [];
      selectedWager = 0;

      var qNum = currentQuestionIndex + 1;
      if (isMilestoneDropActive()) {
        var ms = getDebuffMilestones(playDeck.length);
        if (ms.indexOf(qNum) !== -1 && awardedDebuffMilestones.indexOf(qNum) === -1) {
          var rolledMs = rollPowerup('debuff');
          if (rolledMs) {
            awardedDebuffMilestones.push(qNum);
            grantPowerupToSlot(rolledMs, 'Bonus Soal #' + qNum);
          }
        }
      }

      document.getElementById('quiz-progress-text').textContent = qNum + ' / ' + playDeck.length;
      document.getElementById('quiz-category-badge').textContent = q.category;
      var typeNames = { MC: 'Pilihan Ganda', TF: 'Benar / Salah', MS: 'Pilih Beberapa', TEXT: 'Isian Singkat', ORDER: 'Susun Urutan', MATCH: 'Pasangkan Kartu' };
      document.getElementById('quiz-type-badge').textContent = typeNames[q.type] || q.type;
      document.getElementById('quiz-type-badge-mobile').textContent = typeNames[q.type] || q.type;
      document.getElementById('current-score').textContent = String(score);
      document.getElementById('score-pop-burst').classList.add('hidden');
      document.getElementById('question-text').textContent = q.question;
      document.getElementById('feedback-box').classList.add('hidden');
      var hpWaitCard = document.getElementById('quiz-host-paced-waiting-card');
      if (hpWaitCard) hpWaitCard.classList.add('hidden');

      var blitzBanner = document.getElementById('quiz-blitz-banner');
      if (blitzBanner) blitzBanner.classList.toggle('hidden', !currentQuestionIsBlitz);
      var hpBanner = document.getElementById('quiz-host-paced-banner');
      var hpActive = Boolean(settings.hostPaced && currentSessionMode === 'live_started');
      if (hpBanner) hpBanner.classList.toggle('hidden', !hpActive);
      var hpPhaseEl = document.getElementById('quiz-host-paced-phase');
      if (hpPhaseEl) hpPhaseEl.textContent = (currentSessionState && currentSessionState.syncPhase === 'reveal') ? 'Pembahasan Dibuka' : 'Menjawab';

      var kbdHint = document.getElementById('quiz-kbd-hint');
      if (kbdHint) {
        if (q.type === 'TEXT' || q.type === 'ORDER' || q.type === 'MATCH') kbdHint.classList.add('hidden');
        else if (q.type === 'MS') { kbdHint.classList.remove('hidden'); kbdHint.textContent = 'Pintasan keyboard: 1–4 / A–D pilih opsi, Enter kirim'; }
        else { kbdHint.classList.remove('hidden'); kbdHint.textContent = 'Pintasan keyboard: tekan 1–' + (q.type === 'TF' ? '2 / A–B' : '4 / A–D'); }
      }

      // Optional image
      var imgWrap = document.getElementById('quiz-image-wrap');
      var imgBox = document.getElementById('quiz-image-box');
      var imgEl = document.getElementById('quiz-image-el');
      var imgFallback = document.getElementById('quiz-image-fallback');
      var safeUrl = sanitizeImageUrl(q.imageUrl);
      if (safeUrl) {
        imgWrap.classList.remove('hidden');
        imgBox.classList.remove('hidden');
        imgFallback.classList.add('hidden');
        imgEl.alt = 'Ilustrasi soal ' + qNum;
        imgEl.src = safeUrl;
      } else {
        imgWrap.classList.add('hidden');
        imgEl.removeAttribute('src');
      }

      timeLeft = getEffectiveQuestionTime(q, currentQuestionIsBlitz);
      updateTimerDisplay();
      renderSurvivalHeartsHud();
      renderFeverBadge();
      renderBossRaidHud(false);
      renderHintButtonAndDrawer(q);
      renderWagerPicker();
      renderPowerupSlots();
      renderVoyageRoadmap();
      renderLiveReactionsStream();
      var btnQuizLb = document.getElementById('btn-quiz-live-lb');
      if (btnQuizLb) btnQuizLb.classList.toggle('hidden', !settings.showLiveLeaderboardToPlayers);

      var optLen = (q.options || []).length;
      var canGlitch = isGamificationActive() && glitchShuffleForNext;
      var shouldShuffleOpts = (q.type === 'MC' || q.type === 'MS') && (canGlitch || settings.shuffleOptions);
      currentOptionOrder = computeShuffledOrder(optLen, shouldShuffleOpts);

      var optContainer = document.getElementById('options-container');
      if (canGlitch && (q.type === 'MC' || q.type === 'MS')) {
        glitchShuffleForNext = false;
        optContainer.classList.add('glitch-active');
        setTimeout(function() { optContainer.classList.remove('glitch-active'); }, 750);
      } else {
        glitchShuffleForNext = false;
      }

      renderQuestionOptions();
    }

    function renderVoyageRoadmap() {
      var box = document.getElementById('voyage-roadmap-box');
      if (!box) return;
      if (settings.gameplayMode !== 'voyage') {
        box.classList.add('hidden');
        return;
      }
      box.classList.remove('hidden');
      var vp = getVoyageProgressState(playerHistory.length, playDeck.length, visitedIslands);
      var rTeam = getResolvedTeamName();
      var shipLeft = Math.max(7, Math.min(86, vp.shipPercent));
      var totalQ = Math.max(1, playDeck.length);
      var wavePath = 'M0 8 Q 15 2 30 8 T 60 8 T 90 8 T 120 8 T 150 8 T 180 8 T 210 8 T 240 8 V 20 H 0 Z';
      var buoysHtml = vp.checkpoints.map(function(cp) {
        var rawPct = (cp.questionNumber / totalQ) * 100;
        var pct = Math.max(12, Math.min(85, Math.round(rawPct * 0.86 + 6)));
        var reached = playerHistory.length >= cp.questionNumber;
        var isTarget = !reached && vp.nextIsland && vp.nextIsland.islandIndex === cp.islandIndex;
        return '<div class="absolute bottom-[15px] -translate-x-1/2 pointer-events-none" style="left:' + pct + '%">' +
          (isTarget ? '<span class="absolute -inset-1.5 rounded-full border border-amber-300/70 anim-beacon-ripple"></span>' : '') +
          '<span class="block w-2.5 h-2.5 rounded-full border ' +
            (reached ? 'bg-emerald-400 border-emerald-200' : isTarget ? 'bg-amber-400 border-amber-100' : 'bg-[#0B1120] border-sky-400/50') +
          '"></span></div>';
      }).join('');
      var stepsHtml = [1, 2, 3].map(function(step) {
        var reached = vp.legStep >= step;
        return '<span class="px-2 py-0.5 rounded font-mono-num text-[10px] font-bold border ' +
          (reached ? 'bg-cyan-400/20 border-cyan-400/60 text-cyan-200' : 'bg-[#0B1120] border-[#23304C] text-slate-500') + '">' +
          step + (step === 3 ? ' · Berlabuh' : '') + '</span>';
      }).join('');
      var islandsHtml = vp.checkpoints.map(function(cp) {
        var visited = playerHistory.length >= cp.questionNumber;
        var isNext = vp.nextIsland && vp.nextIsland.islandNumber === cp.islandNumber;
        return '<div class="rounded-lg border px-2 py-1.5 text-left transition-colors ' +
          (visited ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300' :
          isNext ? 'bg-sky-500/15 border-sky-400/50 text-sky-200' :
          'bg-[#0B1120] border-[#23304C] text-slate-400') + '">' +
          '<div class="font-mono-num text-[10px] font-extrabold">P' + cp.islandNumber + ' #' + cp.questionNumber + '</div>' +
          '<div class="text-[10px] font-semibold truncate">' + escapeHtml(cp.name.replace(/^Pulau\s+/i, '')) + '</div>' +
        '</div>';
      }).join('');
      var gridColsClass = vp.checkpoints.length <= 1 ? 'grid-cols-1' : vp.checkpoints.length === 2 ? 'grid-cols-2' : vp.checkpoints.length === 3 ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6';
      var avPreset = getAvatarPreset(playerAvatarId);
      box.innerHTML =
        '<div class="flex flex-wrap items-center justify-between gap-2 text-xs">' +
          '<div class="flex items-center gap-2 font-bold text-cyan-300"><span>Peta Pelayaran Harta Karun</span>' +
            (rTeam ? '<span class="px-2 py-0.5 rounded bg-sky-500/15 border border-sky-400/30 text-sky-300 text-[11px] font-bold">Tim ' + escapeHtml(rTeam) + '</span>' : '') +
          '</div>' +
          '<div class="font-mono-num text-[11px] text-slate-300 font-bold">Pulau ' + vp.completedIslands + '/' + vp.totalIslands + ' · Langkah ' + vp.legStep + '/3</div>' +
        '</div>' +
        '<div aria-hidden="true" class="relative h-14 sm:h-16 w-full rounded-xl overflow-hidden border border-sky-400/25 bg-gradient-to-b from-[#081326] via-[#0B223C] to-[#0A314E]">' +
          '<svg viewBox="0 0 360 56" preserveAspectRatio="none" class="absolute inset-0 w-full h-full pointer-events-none">' +
            '<g class="anim-wind-drift"><path d="M28 15 H 66 Q 72 15 70 11" fill="none" stroke="#7dd3fc" stroke-width="1.2" stroke-linecap="round" opacity="0.55"/><path d="M36 20 H 58" fill="none" stroke="#bae6fd" stroke-width="1" stroke-linecap="round" opacity="0.35"/></g>' +
            '<g class="anim-wind-drift-delayed"><path d="M175 13 H 214 Q 221 13 219 9" fill="none" stroke="#7dd3fc" stroke-width="1.2" stroke-linecap="round" opacity="0.5"/></g>' +
          '</svg>' +
          '<div class="absolute inset-x-0 bottom-2.5 h-5 overflow-hidden pointer-events-none opacity-65"><svg viewBox="0 0 240 20" preserveAspectRatio="none" class="w-[200%] h-full anim-wave-slide"><path d="' + wavePath + '" fill="#0284c7" fill-opacity="0.45"/></svg></div>' +
          '<div class="absolute left-5 right-12 bottom-[19px] h-[2px] border-t border-dashed border-sky-300/25"></div>' +
          '<div class="absolute left-5 bottom-[18px] h-[3px] rounded-full bg-gradient-to-r from-sky-400/30 via-cyan-300/60 to-amber-300/80 transition-all duration-500" style="width:max(0px,calc(' + shipLeft + '% - 1.25rem))"></div>' +
          buoysHtml +
          '<div class="absolute right-2 bottom-2.5 w-11 h-11 pointer-events-none flex items-end justify-center"><svg viewBox="0 0 44 40" class="w-full h-full overflow-visible"><g class="anim-palm-sway" style="transform-origin:26px 30px"><path d="M25 30 Q 27 21 24 14" fill="none" stroke="#92400e" stroke-width="2.2" stroke-linecap="round"/><path d="M24 14 Q 17 11 14 16 Q 19 15 24 14 Z" fill="#10b981"/><path d="M24 14 Q 29 9 35 14 Q 29 14 24 14 Z" fill="#34d399"/><path d="M24 14 Q 22 7 28 8 Q 26 11 24 14 Z" fill="#059669"/></g><path d="M7 33 Q 22 22 38 33 Z" fill="#f59e0b" fill-opacity="0.9"/><path d="M16 28 V 18" stroke="#fef3c7" stroke-width="1.4"/><path d="M16 18 L 22 20.5 L 16 23 Z" fill="#fbbf24"/></svg></div>' +
          '<div class="absolute bottom-[13px] -translate-x-1/2 transition-all duration-500 ease-out pointer-events-none z-10 flex items-end" style="left:' + shipLeft + '%">' +
            '<div class="anim-wake-pulse -mr-1.5 mb-1 flex items-center gap-0.5"><span class="block w-1.5 h-0.5 rounded-full bg-cyan-200/70"></span><span class="block w-3 h-0.5 rounded-full bg-sky-200/90"></span></div>' +
            '<svg viewBox="0 0 36 32" class="w-8 h-7 sm:w-9 sm:h-8 anim-ship-bob"><line x1="18" y1="5" x2="18" y2="24" stroke="#fde68a" stroke-width="1.8" stroke-linecap="round"/><path d="M18 5 L 24 7 L 18 9 Z" fill="' + avPreset.sailColor + '"/><g class="anim-sail-billow" style="transform-origin:18px 14px"><path d="M19 8 Q 29 13 27 21 L 19 21 Z" fill="' + avPreset.sailColor + '" stroke="' + avPreset.trimColor + '" stroke-width="0.7"/><path d="M17 10 Q 10 15 11 21 L 17 21 Z" fill="' + avPreset.trimColor + '" fill-opacity="0.88"/></g><path d="M6 22 H 30 L 26 28 H 10 Z" fill="#b45309" stroke="#fef3c7" stroke-width="0.9" stroke-linejoin="round"/></svg>' +
          '</div>' +
          '<div class="absolute inset-x-0 bottom-0 h-4 overflow-hidden pointer-events-none z-20"><svg viewBox="0 0 240 20" preserveAspectRatio="none" class="w-[200%] h-full anim-wave-slide-reverse"><path d="' + wavePath + '" fill="#38bdf8" fill-opacity="0.32"/></svg></div>' +
        '</div>' +
        '<div class="flex flex-wrap items-center justify-between gap-2 text-[11px]">' +
          '<div class="flex items-center gap-1.5">' + stepsHtml + '</div>' +
          (vp.nextIsland ? '<span class="text-slate-300 font-medium">Menuju: <strong class="text-amber-300">' + escapeHtml(vp.nextIsland.name) + '</strong> (Soal #' + vp.nextIsland.questionNumber + ')</span>' : '') +
        '</div>' +
        '<div class="grid ' + gridColsClass + ' gap-1.5">' + islandsHtml + '</div>';
    }

    function renderQuestionOptions() {
      var q = playDeck[currentQuestionIndex];
      var optContainer = document.getElementById('options-container');
      var submitContainer = document.getElementById('submit-complex-container');
      var letters = ['A', 'B', 'C', 'D'];
      optContainer.innerHTML = '';

      if (q.type === 'MC' || q.type === 'TF') {
        submitContainer.classList.add('hidden');
        for (var i = 0; i < currentOptionOrder.length; i++) {
          (function(dispIdx, origIdx) {
            var isElim = eliminatedIndices.indexOf(origIdx) !== -1;
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.dataset.origIdx = String(origIdx);
            btn.disabled = isElim || isFrozen || questionFeedbackShown;
            btn.className = 'arcade-btn w-full text-left p-4 rounded-xl border font-semibold text-sm sm:text-base flex items-center gap-3.5 min-h-[52px] cursor-pointer disabled:cursor-default ' +
              (isElim ? 'bg-[#0B1120] border-[#23304C] text-slate-500 opacity-25 line-through' : 'bg-[#0B1120] hover:bg-slate-800/90 border-[#23304C] text-slate-100');
            btn.innerHTML = '<span class="w-8 h-8 rounded-lg bg-[#131C31] text-slate-300 border border-[#23304C] flex items-center justify-center font-extrabold text-xs shrink-0">' + letters[dispIdx] + '</span><span class="flex-1">' + escapeHtml((q.options || [])[origIdx]) + '</span>';
            btn.onclick = function() { selectSingleAnswer(origIdx, btn); };
            optContainer.appendChild(btn);
          })(i, currentOptionOrder[i]);
        }
      } else if (q.type === 'MS') {
        submitContainer.classList.remove('hidden');
        for (var m = 0; m < currentOptionOrder.length; m++) {
          (function(dispIdx, origIdx) {
            var isElim = eliminatedIndices.indexOf(origIdx) !== -1;
            var isSel = selectedMultipleIndices.indexOf(origIdx) !== -1;
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.dataset.origIdx = String(origIdx);
            btn.disabled = isElim || isFrozen || questionFeedbackShown;
            btn.setAttribute('aria-pressed', isSel ? 'true' : 'false');
            btn.className = 'arcade-btn w-full text-left p-4 rounded-xl border font-semibold text-sm sm:text-base flex items-center justify-between gap-3.5 min-h-[52px] cursor-pointer disabled:cursor-default ' +
              (isElim ? 'bg-[#0B1120] border-[#23304C] text-slate-500 opacity-25 line-through' :
              isSel ? 'bg-amber-400/15 border-amber-400 text-white' : 'bg-[#0B1120] hover:bg-slate-800/80 border-[#23304C] text-slate-100');
            btn.innerHTML = '<div class="flex items-center gap-3 min-w-0"><span class="w-7 h-7 rounded-lg bg-[#131C31] text-slate-300 border border-[#23304C] flex items-center justify-center font-extrabold text-xs shrink-0">' + letters[dispIdx] + '</span><span>' + escapeHtml((q.options || [])[origIdx]) + '</span></div>' +
              '<span class="w-6 h-6 rounded border flex items-center justify-center shrink-0 ' + (isSel ? 'bg-amber-400 border-amber-400 text-slate-950 font-black' : 'border-slate-600') + '">' + (isSel ? '✓' : '') + '</span>';
            btn.onclick = function() { playPopClickFx(); toggleMultipleOption(origIdx); };
            optContainer.appendChild(btn);
          })(m, currentOptionOrder[m]);
        }
      } else if (q.type === 'ORDER') {
        submitContainer.classList.remove('hidden');
        var oItems = q.orderItems || [];
        var noteEl = document.createElement('p');
        noteEl.className = 'text-xs text-slate-400 mb-2';
        noteEl.textContent = 'Susun item dari urutan pertama (#1) hingga terakhir menggunakan tombol panah.';
        optContainer.appendChild(noteEl);
        for (var oi = 0; oi < orderSelection.length; oi++) {
          (function(pos, origIdx) {
            var row = document.createElement('div');
            row.className = 'rounded-xl border border-[#23304C] bg-[#0B1120] p-3 flex items-center justify-between gap-2.5';
            row.innerHTML =
              '<div class="flex items-center gap-2.5 min-w-0">' +
                '<span class="w-7 h-7 rounded-lg bg-amber-400 text-slate-950 font-mono-num font-black text-xs flex items-center justify-center shrink-0">#' + (pos + 1) + '</span>' +
                '<span class="text-sm font-bold text-white truncate">' + escapeHtml(oItems[origIdx]) + '</span>' +
              '</div>' +
              '<div class="flex items-center gap-1 shrink-0">' +
                '<button type="button" ' + (pos === 0 || isFrozen || questionFeedbackShown ? 'disabled ' : '') + 'onclick="moveOrderItem(' + pos + ', -1)" class="px-2.5 py-1.5 rounded-lg bg-[#131C31] hover:bg-slate-800 border border-[#23304C] text-xs font-extrabold text-white cursor-pointer disabled:opacity-30">Naik</button>' +
                '<button type="button" ' + (pos === orderSelection.length - 1 || isFrozen || questionFeedbackShown ? 'disabled ' : '') + 'onclick="moveOrderItem(' + pos + ', 1)" class="px-2.5 py-1.5 rounded-lg bg-[#131C31] hover:bg-slate-800 border border-[#23304C] text-xs font-extrabold text-white cursor-pointer disabled:opacity-30">Turun</button>' +
              '</div>';
            optContainer.appendChild(row);
          })(oi, orderSelection[oi]);
        }
      } else if (q.type === 'MATCH') {
        submitContainer.classList.remove('hidden');
        var pairs = q.matchPairs || [];
        var mHint = document.createElement('p');
        mHint.className = 'text-xs text-slate-400 mb-2';
        mHint.textContent = 'Klik kartu sebelah kiri lalu klik pasangannya di sebelah kanan.';
        optContainer.appendChild(mHint);
        var grid = document.createElement('div');
        grid.className = 'grid grid-cols-1 sm:grid-cols-2 gap-3';
        var leftCol = document.createElement('div');
        leftCol.className = 'space-y-2';
        var rightCol = document.createElement('div');
        rightCol.className = 'space-y-2';
        for (var li = 0; li < pairs.length; li++) {
          (function(leftIdx) {
            var pairedRightIdx = matchSelection[leftIdx];
            var isAct = matchActiveLeft === leftIdx;
            var lb = document.createElement('button');
            lb.type = 'button';
            lb.disabled = isFrozen || questionFeedbackShown;
            lb.className = 'arcade-btn w-full text-left p-3 rounded-xl border text-xs sm:text-sm font-bold cursor-pointer ' +
              (isAct ? 'bg-amber-400/20 border-amber-400 text-amber-100' : pairedRightIdx >= 0 ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-100' : 'bg-[#0B1120] border-[#23304C] text-white');
            lb.innerHTML = '<div>' + escapeHtml(pairs[leftIdx].left) + '</div>' +
              '<div class="text-[11px] font-semibold mt-0.5 ' + (pairedRightIdx >= 0 ? 'text-emerald-300' : 'text-slate-400') + '">' +
                (pairedRightIdx >= 0 ? ('-> ' + escapeHtml(pairs[pairedRightIdx].right)) : 'Belum dipasangkan') +
              '</div>';
            lb.onclick = function() { playPopClickFx(); matchActiveLeft = leftIdx; renderQuestionOptions(); };
            leftCol.appendChild(lb);
          })(li);
        }
        for (var ri = 0; ri < matchRightOrder.length; ri++) {
          (function(rightIdx) {
            var usedByLeft = matchSelection.indexOf(rightIdx);
            var rb = document.createElement('button');
            rb.type = 'button';
            rb.disabled = isFrozen || questionFeedbackShown;
            rb.className = 'arcade-btn w-full text-left p-3 rounded-xl border text-xs sm:text-sm font-bold cursor-pointer ' +
              (usedByLeft >= 0 ? 'bg-sky-500/20 border-sky-400/55 text-sky-100' : 'bg-[#0B1120] hover:bg-slate-800 border-[#23304C] text-slate-200');
            rb.innerHTML = '<div>' + escapeHtml(pairs[rightIdx].right) + '</div>' +
              (usedByLeft >= 0 ? ('<div class="text-[10px] text-sky-300 mt-0.5">Dipilih untuk: ' + escapeHtml(pairs[usedByLeft].left) + '</div>') : '');
            rb.onclick = function() {
              playPopClickFx();
              var tgtLeft = matchActiveLeft;
              if (tgtLeft === null || tgtLeft < 0 || tgtLeft >= pairs.length) {
                tgtLeft = matchSelection.indexOf(-1);
                if (tgtLeft === -1) tgtLeft = 0;
              }
              for (var k = 0; k < matchSelection.length; k++) {
                if (matchSelection[k] === rightIdx) matchSelection[k] = -1;
              }
              matchSelection[tgtLeft] = rightIdx;
              var nextEmpty = matchSelection.indexOf(-1);
              matchActiveLeft = nextEmpty >= 0 ? nextEmpty : null;
              renderQuestionOptions();
            };
            rightCol.appendChild(rb);
          })(matchRightOrder[ri]);
        }
        grid.appendChild(leftCol);
        grid.appendChild(rightCol);
        optContainer.appendChild(grid);
      } else {
        submitContainer.classList.remove('hidden');
        var inp = document.createElement('input');
        inp.type = 'text';
        inp.id = 'text-answer-input';
        inp.placeholder = 'Ketik jawabanmu di sini...';
        inp.autocomplete = 'off';
        inp.disabled = isFrozen || questionFeedbackShown;
        inp.className = 'w-full px-4 py-3.5 rounded-xl bg-white text-slate-950 font-bold text-base sm:text-lg placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400 disabled:bg-slate-200';
        inp.onkeydown = function(e) { if (e.key === 'Enter' && !questionFeedbackShown) submitComplexAnswer(); };
        optContainer.appendChild(inp);
        setTimeout(function() { if (!isFrozen && !questionFeedbackShown) inp.focus(); }, 60);
      }
      updateSubmitComplexDisabled();
    }

    function moveOrderItem(pos, delta) {
      if (questionFeedbackShown || isFrozen) return;
      var np = pos + delta;
      if (np < 0 || np >= orderSelection.length) return;
      playPopClickFx();
      var tmp = orderSelection[pos];
      orderSelection[pos] = orderSelection[np];
      orderSelection[np] = tmp;
      renderQuestionOptions();
    }
    function toggleMultipleOption(origIdx) {
      if (questionFeedbackShown || isFrozen || preCountdownValue !== null) return;
      var pos = selectedMultipleIndices.indexOf(origIdx);
      if (pos === -1) selectedMultipleIndices.push(origIdx);
      else selectedMultipleIndices.splice(pos, 1);
      renderQuestionOptions();
    }
    function updateSubmitComplexDisabled() {
      var q = playDeck[currentQuestionIndex];
      var btn = document.getElementById('btn-submit-complex');
      if (!btn || !q) return;
      var dis = isFrozen || questionFeedbackShown;
      if (q.type === 'MS') dis = dis || selectedMultipleIndices.length === 0;
      else if (q.type === 'ORDER') dis = dis || orderSelection.length === 0;
      else if (q.type === 'MATCH') dis = dis || matchSelection.some(function(v) { return v < 0; });
      btn.disabled = dis;
    }

    function updateTimerDisplay() {
      var isGlobal = isGlobalQuizTimerActive();
      var q = playDeck[currentQuestionIndex];
      var total = isGlobal ? Math.max(1, totalGlobalSeconds) : ((q && q.time) || 25);
      var rem = isGlobal ? globalTimeLeft : timeLeft;
      var pct = Math.max(0, Math.min(100, (rem / total) * 100));
      var tEl = document.getElementById('timer-text');
      var bar = document.getElementById('timer-bar');
      var box = document.getElementById('quiz-timer-box');
      var hg = document.getElementById('quiz-hourglass-svg');
      var urgentThreshold = isGlobal ? 30 : 5;
      var isUrgent = (!questionFeedbackShown || isGlobal) && !isFrozen && !dockedIslandModal && rem <= urgentThreshold && rem > 0;
      tEl.textContent = isGlobal ? ('Sisa Kuis ' + formatCountdownClock(rem)) : (Math.max(0, rem) + 'd');
      tEl.className = rem <= urgentThreshold ? 'text-rose-400 font-bold' : 'text-white';
      bar.style.width = pct + '%';
      bar.className = 'h-full transition-all duration-1000 ease-linear ' + (rem <= urgentThreshold ? 'bg-rose-500' : pct <= 45 ? 'bg-amber-400' : 'bg-emerald-400');
      if (box) box.className = 'inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold font-mono-num ' + (isUrgent ? 'text-rose-400 anim-urgent-tick' : 'text-slate-300');
      if (hg) hg.className.baseVal = 'w-4 h-4 ' + (isUrgent ? 'text-rose-400 anim-hourglass-fast' : 'text-amber-300 anim-hourglass-flip');
    }

    function startQuestionTimer() {
      clearInterval(timerInterval);
      if (isGlobalQuizTimerActive() || isFrozen || dockedIslandModal || questionFeedbackShown || preCountdownValue !== null) return;
      timerInterval = setInterval(function() {
        if (isGlobalQuizTimerActive() || isFrozen || dockedIslandModal || questionFeedbackShown || preCountdownValue !== null) return;
        timeLeft--;
        if (timeLeft <= 5 && timeLeft > 0) playUrgentTickFx();
        updateTimerDisplay();
        if (timeLeft <= 0) {
          clearInterval(timerInterval);
          handleTimeout();
        }
      }, 1000);
    }

    function startGlobalTimer() {
      clearInterval(globalTimerInterval);
      if (!isGlobalQuizTimerActive() || totalGlobalSeconds <= 0) return;
      if (currentSessionState && currentSessionState.endsAt && !isAutostartDemo) {
        var syncDeadline = function() {
          if (activeScreen !== 'quiz' || preCountdownValue !== null) return false;
          var rem = Math.max(0, Math.ceil((currentSessionState.endsAt - Date.now()) / 1000));
          globalTimeLeft = rem;
          updateTimerDisplay();
          if (rem <= 0) {
            clearInterval(globalTimerInterval);
            if (!autoFinishTriggered) {
              autoFinishTriggered = true;
              showToast('Waktu sesi kuis telah habis! Mengumpulkan hasil...');
              finishQuiz();
            }
            return true;
          }
          if (rem <= 10) playUrgentTickFx();
          return false;
        };
        if (syncDeadline()) return;
        globalTimerInterval = setInterval(syncDeadline, 1000);
        return;
      }
      updateTimerDisplay();
      globalTimerInterval = setInterval(function() {
        if (activeScreen !== 'quiz' || preCountdownValue !== null || isFrozen || dockedIslandModal) return;
        globalTimeLeft--;
        if (globalTimeLeft <= 10 && globalTimeLeft > 0) playUrgentTickFx();
        updateTimerDisplay();
        if (globalTimeLeft <= 0) {
          clearInterval(globalTimerInterval);
          if (!autoFinishTriggered) {
            autoFinishTriggered = true;
            showToast('Waktu kuis global habis! Mengumpulkan hasil...');
            finishQuiz();
          }
        }
      }, 1000);
    }

    function selectSingleAnswer(origIdx, clickedBtn) {
      if (questionFeedbackShown || isFrozen || preCountdownValue !== null) return;
      clearInterval(timerInterval);
      var q = playDeck[currentQuestionIndex];
      var ok = origIdx === q.answer;
      var btns = document.getElementById('options-container').querySelectorAll('button');
      for (var i = 0; i < btns.length; i++) {
        btns[i].disabled = true;
        var bOrig = Number(btns[i].dataset.origIdx);
        if (bOrig === q.answer) {
          btns[i].className = 'w-full text-left p-4 rounded-xl border font-extrabold text-sm sm:text-base flex items-center gap-3.5 min-h-[52px] bg-emerald-500 border-emerald-300 text-slate-950';
        } else if (btns[i] === clickedBtn && !ok) {
          btns[i].className = 'w-full text-left p-4 rounded-xl border font-semibold text-sm sm:text-base flex items-center gap-3.5 min-h-[52px] bg-rose-600 border-rose-400 text-white';
        } else {
          btns[i].className = 'w-full text-left p-4 rounded-xl border font-semibold text-sm sm:text-base flex items-center gap-3.5 min-h-[52px] bg-[#0B1120] border-[#23304C] text-slate-400 opacity-40';
        }
      }
      finalizeQuestion(ok, (q.options || [])[origIdx] || '', (q.options || [])[q.answer] || '', false);
    }

    function submitComplexAnswer() {
      if (questionFeedbackShown || isFrozen || preCountdownValue !== null) return;
      var q = playDeck[currentQuestionIndex];
      if (q.type === 'MS') {
        if (selectedMultipleIndices.length === 0) return;
        clearInterval(timerInterval);
        var sortedSel = selectedMultipleIndices.slice().sort(function(a, b) { return a - b; });
        var sortedAns = (q.answer || []).slice().sort(function(a, b) { return a - b; });
        var ok = sortedSel.length === sortedAns.length && sortedSel.every(function(v, i) { return v === sortedAns[i]; });
        var btns = document.getElementById('options-container').querySelectorAll('button');
        for (var i = 0; i < btns.length; i++) {
          btns[i].disabled = true;
          var bOrig = Number(btns[i].dataset.origIdx);
          if (sortedAns.indexOf(bOrig) !== -1) {
            btns[i].className = 'w-full text-left p-4 rounded-xl border font-extrabold text-sm sm:text-base flex items-center justify-between gap-3.5 min-h-[52px] bg-emerald-500 border-emerald-300 text-slate-950';
          } else if (sortedSel.indexOf(bOrig) !== -1) {
            btns[i].className = 'w-full text-left p-4 rounded-xl border font-semibold text-sm sm:text-base flex items-center justify-between gap-3.5 min-h-[52px] bg-rose-600 border-rose-400 text-white';
          } else {
            btns[i].className = 'w-full text-left p-4 rounded-xl border font-semibold text-sm sm:text-base flex items-center justify-between gap-3.5 min-h-[52px] bg-[#0B1120] border-[#23304C] text-slate-400 opacity-40';
          }
        }
        document.getElementById('submit-complex-container').classList.add('hidden');
        var uTxt = sortedSel.map(function(i) { return (q.options || [])[i]; }).join(', ');
        var cTxt = sortedAns.map(function(i) { return (q.options || [])[i]; }).join(', ');
        finalizeQuestion(ok, uTxt, cTxt, false);
      } else if (q.type === 'ORDER') {
        if (orderSelection.length === 0) return;
        clearInterval(timerInterval);
        document.getElementById('submit-complex-container').classList.add('hidden');
        var oItems = q.orderItems || [];
        var okOrd = orderSelection.every(function(v, idx) { return v === idx; });
        var uOrd = orderSelection.map(function(i) { return oItems[i]; }).join(' -> ');
        finalizeQuestion(okOrd, uOrd, oItems.join(' -> '), false);
      } else if (q.type === 'MATCH') {
        var pairs = q.matchPairs || [];
        if (matchSelection.length !== pairs.length || matchSelection.some(function(v) { return v < 0; })) return;
        clearInterval(timerInterval);
        document.getElementById('submit-complex-container').classList.add('hidden');
        var okMatch = matchSelection.every(function(v, idx) { return v === idx; });
        var uMatch = pairs.map(function(p, idx) { return p.left + '=' + (pairs[matchSelection[idx]] ? pairs[matchSelection[idx]].right : '-'); }).join(' | ');
        finalizeQuestion(okMatch, uMatch, getCorrectAnswerDisplay(q), false);
      } else if (q.type === 'TEXT') {
        var inp = document.getElementById('text-answer-input');
        var raw = (inp ? inp.value : '').trim();
        if (!raw) { if (inp) inp.focus(); return; }
        clearInterval(timerInterval);
        inp.disabled = true;
        document.getElementById('submit-complex-container').classList.add('hidden');
        var norm = raw.toLowerCase().replace(/\s+/g, ' ');
        var accepted = (q.acceptedAnswers || []).map(function(s) { return String(s).trim().toLowerCase().replace(/\s+/g, ' '); });
        var okText = accepted.indexOf(norm) !== -1;
        finalizeQuestion(okText, raw, ((q.acceptedAnswers || [])[0] || '').toUpperCase(), false);
      }
    }

    function handleTimeout() {
      if (questionFeedbackShown) return;
      var q = playDeck[currentQuestionIndex];
      document.getElementById('submit-complex-container').classList.add('hidden');
      if (q.type === 'MC' || q.type === 'TF') {
        var btns = document.getElementById('options-container').querySelectorAll('button');
        for (var i = 0; i < btns.length; i++) {
          btns[i].disabled = true;
          if (Number(btns[i].dataset.origIdx) === q.answer) {
            btns[i].className = 'w-full text-left p-4 rounded-xl border font-extrabold text-sm sm:text-base flex items-center gap-3.5 min-h-[52px] bg-emerald-500 border-emerald-300 text-slate-950';
          } else {
            btns[i].className = 'w-full text-left p-4 rounded-xl border font-semibold text-sm sm:text-base flex items-center gap-3.5 min-h-[52px] bg-[#0B1120] border-[#23304C] text-slate-400 opacity-40';
          }
        }
      } else if (q.type === 'TEXT') {
        var inp = document.getElementById('text-answer-input');
        if (inp) inp.disabled = true;
      }
      finalizeQuestion(false, 'Waktu Habis', getCorrectAnswerDisplay(q), true);
    }

    function openQuestionFeedbackPopup(isCorrect, correctAns, isTimeout, earned, q, meta) {
      var box = document.getElementById('feedback-box');
      var card = document.getElementById('feedback-card');
      var inner = document.getElementById('feedback-inner');
      var ico = document.getElementById('feedback-icon');
      var title = document.getElementById('feedback-title');
      var pts = document.getElementById('feedback-points');
      var exp = document.getElementById('feedback-explanation');
      var nextBtn = document.getElementById('btn-next-question');
      var hpWaitDiv = document.getElementById('feedback-host-paced-wait');
      var mechEl = document.getElementById('feedback-mechanics-badges');
      var hpActive = Boolean(settings.hostPaced && currentSessionMode === 'live_started');
      var isRevealPhase = !hpActive || (currentSessionState && currentSessionState.syncPhase === 'reveal');
      var hpWaitCard = document.getElementById('quiz-host-paced-waiting-card');
      if (hpWaitCard) hpWaitCard.classList.toggle('hidden', !hpActive || isRevealPhase);

      if (!isRevealPhase) {
        box.classList.add('hidden');
        return;
      }
      box.classList.remove('hidden');
      if (isCorrect) {
        if (card) card.className = 'w-full max-w-lg max-h-[90vh] overflow-y-auto bg-[#131C31] rounded-2xl border shadow-2xl border-emerald-400/50';
        if (inner) inner.className = 'p-5 sm:p-6 bg-emerald-500/10';
        ico.className = 'w-7 h-7 rounded-full flex items-center justify-center shrink-0 bg-emerald-400 text-slate-950 font-black';
        ico.textContent = '✓';
        title.className = 'font-extrabold text-sm sm:text-base text-emerald-300';
        title.textContent = 'Jawaban Benar!';
      } else {
        if (card) card.className = 'w-full max-w-lg max-h-[90vh] overflow-y-auto bg-[#131C31] rounded-2xl border shadow-2xl border-rose-400/50';
        if (inner) inner.className = 'p-5 sm:p-6 bg-rose-500/10';
        ico.className = 'w-7 h-7 rounded-full flex items-center justify-center shrink-0 bg-rose-500 text-white font-black';
        ico.textContent = '✕';
        title.className = 'font-extrabold text-sm sm:text-base text-rose-300';
        title.textContent = isTimeout ? ('Waktu Habis! (Jawaban: ' + correctAns + ')') : ('Kurang Tepat (Jawaban: ' + correctAns + ')');
      }
      pts.textContent = '+' + earned + ' poin';

      if (mechEl) {
        var mb = [];
        if (meta && meta.wagerDelta) {
          mb.push('<span class="rounded-lg px-2.5 py-1 border font-mono-num ' + (meta.wagerDelta > 0 ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200' : 'bg-rose-500/20 border-rose-400/50 text-rose-200') + '">Taruhan: ' + (meta.wagerDelta > 0 ? ('+' + meta.wagerDelta) : meta.wagerDelta) + ' poin</span>');
        }
        if (meta && meta.bossDamageDealt > 0) {
          mb.push('<span class="rounded-lg px-2.5 py-1 border bg-rose-500/20 border-rose-400/50 text-rose-200 font-mono-num">Damage Bos: -' + meta.bossDamageDealt + ' HP' + (meta.bossIsCrit ? ' (CRIT!)' : '') + '</span>');
        }
        if (meta && meta.lostLife) mb.push('<span class="rounded-lg px-2.5 py-1 border bg-rose-500/20 border-rose-400/50 text-rose-200">-1 Nyawa Hati</span>');
        if (meta && meta.shieldedLife) mb.push('<span class="rounded-lg px-2.5 py-1 border bg-emerald-500/20 border-emerald-400/50 text-emerald-200">Perisai Menjaga Nyawamu!</span>');
        if (meta && meta.healedLife) mb.push('<span class="rounded-lg px-2.5 py-1 border bg-emerald-500/20 border-emerald-400/50 text-emerald-200">Kombo 4x! +1 Nyawa Hati Pulih</span>');
        if (mb.length > 0) {
          mechEl.innerHTML = mb.join('');
          mechEl.classList.remove('hidden');
        } else {
          mechEl.classList.add('hidden');
        }
      }

      var speedBadgeEl = document.getElementById('feedback-speed-badge');
      var qDur = (q && q.time) || 25;
      var tTaken = (playerHistory[playerHistory.length - 1] && playerHistory[playerHistory.length - 1].timeTaken) || qDur;
      var speedObj = getAnswerSpeedBadge(tTaken, qDur, isCorrect, isTimeout);
      if (speedBadgeEl) {
        if (speedObj) {
          speedBadgeEl.textContent = speedObj.label;
          speedBadgeEl.className = 'px-2 py-0.5 rounded text-[11px] font-extrabold border ' + (
            speedObj.tier === 'lightning' ? 'bg-amber-400/20 text-amber-200 border-amber-400/50'
              : speedObj.tier === 'fast' ? 'bg-sky-400/20 text-sky-200 border-sky-400/50'
                : 'bg-emerald-400/15 text-emerald-200 border-emerald-400/40'
          );
          speedBadgeEl.classList.remove('hidden');
        } else {
          speedBadgeEl.classList.add('hidden');
        }
      }
      exp.textContent = (q && q.explanation) || '';

      if (hpWaitDiv && nextBtn) {
        hpWaitDiv.classList.toggle('hidden', !hpActive);
        nextBtn.classList.toggle('hidden', hpActive);
      }
      var vp = settings.gameplayMode === 'voyage' ? getVoyageProgressState(playerHistory.length, playDeck.length) : null;
      var willDock = Boolean(vp && vp.dockedIsland && visitedIslands.indexOf(vp.dockedIsland.islandNumber) === -1);
      if (nextBtn) nextBtn.textContent = willDock ? ('Berlabuh di ' + vp.dockedIsland.name) : ((currentQuestionIndex + 1 < playDeck.length) ? 'Lanjut Soal Berikutnya' : 'Lihat Hasil & Leaderboard');
    }

    function finalizeQuestion(isCorrect, userAns, correctAns, isTimeout) {
      questionFeedbackShown = true;
      var isGlobal = isGlobalQuizTimerActive();
      var q = playDeck[currentQuestionIndex];
      var qDur = getEffectiveQuestionTime(q, currentQuestionIsBlitz);
      var total = isGlobal ? Math.max(1, totalGlobalSeconds) : qDur;
      var rem = isGlobal ? globalTimeLeft : timeLeft;
      var timeTaken = isTimeout ? total : (isGlobal ? Math.max(1, Math.min(qDur, 25)) : Math.max(1, qDur - timeLeft));
      var gmNow = normalizeGameplayMode(settings.gameplayMode);

      if (isCorrect) {
        feverStreak++;
      } else {
        feverStreak = 0;
      }
      var fInfo = getFeverMultiplier(feverStreak, settings.feverEnabled !== false);

      var baseEarned = 0;
      if (isCorrect) {
        var clamped = Math.max(0, Math.min(total, rem));
        baseEarned = isGlobal ? (850 + Math.round((clamped / total) * 150)) : (600 + Math.round((clamped / total) * 400));
        if (doubleScoreActive) baseEarned *= 2;
        if (currentQuestionIsBlitz) baseEarned *= 2;
        if (fInfo.multiplier > 1) baseEarned = Math.round(baseEarned * fInfo.multiplier);
      }

      var wagerRes = currentQuestionIsWager ? applyWagerOutcome(score, baseEarned, selectedWager, isCorrect) : { nextScore: score + baseEarned, delta: 0 };
      var earned = Math.max(0, baseEarned + (wagerRes.delta > 0 ? wagerRes.delta : 0));
      if (wagerRes.delta > maxWagerWon) maxWagerWon = wagerRes.delta;

      score = wagerRes.nextScore;

      if (isCorrect) {
        correctCount++;
        if (isStreakRewardActive()) {
          currentStreak++;
          if (currentStreak >= 2) playStreakComboFx(currentStreak);
          else playCorrectFx();
        } else {
          currentStreak = 0;
          playCorrectFx();
        }

        var pop = document.getElementById('score-pop-burst');
        if (pop && earned > 0) {
          pop.textContent = '+' + earned;
          pop.classList.remove('hidden', 'anim-score-pop');
          void pop.offsetWidth;
          pop.classList.add('anim-score-pop');
        }

        if (isStreakRewardActive()) {
          var streakTarget = getStreakRewardTarget(playDeck.length);
          if (currentStreak >= streakTarget) {
            currentStreak = 0;
            var rolledSt = rollPowerup(null);
            if (rolledSt) grantPowerupToSlot(rolledSt, 'Streak ' + streakTarget + ' Benar');
          }
        }
      } else {
        playWrongFx();
        currentStreak = 0;
      }

      // Boss Raid Damage
      var bossDmgInfo = { damage: 0, isCrit: false };
      if (gmNow === 'boss_raid' && isCorrect && bossState) {
        bossDmgInfo = computeBossDamage(earned, feverStreak, currentQuestionIsBlitz);
        damageDealt += bossDmgInfo.damage;
        bossState = applyBossDamageToState(bossState, playerName, bossDmgInfo.damage, bossDmgInfo.isCrit, Date.now());
        renderBossRaidHud(true);
        if (!isAutostartDemo && window.applyBossDamageTransactionCloud) {
          window.applyBossDamageTransactionCloud(playerName, bossDmgInfo.damage, bossDmgInfo.isCrit);
        }
      }

      // Survival Battle Royale Lives
      var survRes = { nextLives: livesLeft, lostLife: false, healedLife: false, eliminated: false, shielded: false };
      if (gmNow === 'survival') {
        survRes = applySurvivalOutcome(livesLeft, maxLives, isCorrect, immuneQuestionsRemaining > 0, feverStreak);
        livesLeft = survRes.nextLives;
        isEliminated = survRes.eliminated;
        renderSurvivalHeartsHud();
        if (isEliminated) {
          var qCard = document.getElementById('quiz-card');
          var specOv = document.getElementById('survival-spectator-overlay');
          if (qCard) qCard.classList.add('hidden');
          if (specOv) specOv.classList.remove('hidden');
        }
      }

      document.getElementById('current-score').textContent = String(score);
      renderFeverBadge();
      renderWagerPicker();
      renderHintButtonAndDrawer(q);
      renderPowerupSlots();

      playerHistory.push({
        questionId: q.id,
        questionIndex: currentQuestionIndex,
        question: q.question,
        category: q.category,
        userAnswer: userAns,
        correctAnswer: correctAns,
        isCorrect: isCorrect,
        timeTaken: timeTaken,
        maxTime: qDur,
        pointsEarned: earned,
        explanation: q.explanation
      });

      renderVoyageRoadmap();

      var resolvedTeam = getResolvedTeamName();
      if (!isAutostartDemo) {
        if (window.upsertActivePlayerCloud) {
          window.upsertActivePlayerCloud({
            deviceId: myDeviceId, name: playerName, teamName: resolvedTeam || undefined, avatarId: playerAvatarId, mode: currentSessionMode, score: score, correct: correctCount,
            currentQuestion: currentQuestionIndex + 1, totalQuestions: playDeck.length,
            livesLeft: gmNow === 'survival' ? livesLeft : undefined,
            isEliminated: gmNow === 'survival' ? isEliminated : undefined,
            damageDealt: gmNow === 'boss_raid' ? damageDealt : undefined,
            startedAt: Date.now(), lastSeen: Date.now()
          });
        }
        safeSetStorage(getInProgressKey(), JSON.stringify({
          deviceId: myDeviceId, playerName: playerName, teamName: resolvedTeam || undefined, runId: currentLiveRunId, roomCode: activeRoomCode,
          currentQuestionIndex: currentQuestionIndex, score: score, correctCount: correctCount,
          playerHistory: playerHistory, powerupInventory: powerupInventory, currentStreak: currentStreak,
          immuneQuestionsRemaining: immuneQuestionsRemaining, awardedDebuffMilestones: awardedDebuffMilestones,
          glitchShuffleActiveForNext: glitchShuffleForNext, globalTimeLeftSeconds: isGlobal ? globalTimeLeft : undefined,
          visitedIslands: visitedIslands, savedAt: Date.now()
        }));
      }

      lastFeedbackMeta = {
        isCorrect: isCorrect, correctAns: correctAns, isTimeout: isTimeout, earned: earned, q: q,
        meta: {
          wagerDelta: wagerRes.delta,
          bossDamageDealt: bossDmgInfo.damage,
          bossIsCrit: bossDmgInfo.isCrit,
          lostLife: survRes.lostLife,
          healedLife: survRes.healedLife,
          shieldedLife: survRes.shielded
        }
      };
      if (!isEliminated) {
        openQuestionFeedbackPopup(isCorrect, correctAns, isTimeout, earned, q, lastFeedbackMeta.meta);
      }
    }

    function advanceAfterQuestion() {
      currentQuestionIndex++;
      if (currentQuestionIndex < playDeck.length) {
        loadQuestion();
        startQuestionTimer();
      } else {
        finishQuiz();
      }
    }

    function nextQuestion() {
      if (settings.hostPaced && currentSessionMode === 'live_started') return;
      var vp = settings.gameplayMode === 'voyage' ? getVoyageProgressState(playerHistory.length, playDeck.length) : null;
      if (vp && vp.dockedIsland && visitedIslands.indexOf(vp.dockedIsland.islandNumber) === -1) {
        document.getElementById('feedback-box').classList.add('hidden');
        playIslandDockFx();
        openIslandMinigameModal(vp.dockedIsland);
        return;
      }
      advanceAfterQuestion();
    }

    function openIslandMinigameModal(island) {
      dockedIslandModal = island;
      clearInterval(helmAnimInterval);
      var ov = document.getElementById('modal-island-minigame');
      var sub = document.getElementById('island-minigame-sub');
      var ttl = document.getElementById('island-minigame-title');
      var desc = document.getElementById('island-minigame-desc');
      var body = document.getElementById('island-minigame-body');
      sub.textContent = 'Berlabuh di Pulau #' + island.islandNumber;
      ttl.textContent = island.name;
      ov.classList.remove('hidden');

      var kindIdx = island.islandIndex % 4;
      if (kindIdx === 0) {
        desc.textContent = isGamificationActive()
          ? 'Pilih 1 dari 3 peti harta karun kuno untuk memperoleh Buff atau Debuff!'
          : 'Pilih 1 dari 3 peti harta karun kuno untuk memperoleh bonus poin pelayaran!';
        body.innerHTML = '<div class="grid grid-cols-3 gap-2.5">' +
          [0, 1, 2].map(function(idx) {
            return '<button type="button" onclick="resolveIslandMinigameReward(80)" class="arcade-btn bg-[#0B1120] hover:bg-amber-400/15 border border-[#23304C] hover:border-amber-400 rounded-xl p-4 flex flex-col items-center gap-1.5 cursor-pointer">' +
              '<span class="text-xs font-mono-num text-amber-300 font-black">PETI</span><span class="text-xs font-extrabold text-white">Peti #' + (idx + 1) + '</span></button>';
          }).join('') + '</div>';
      } else if (kindIdx === 1) {
        desc.textContent = 'Hentikan jarum kemudi di zona tengah yang tenang untuk hadiah maksimal!';
        body.innerHTML = '<div class="bg-[#0B1120] border border-[#23304C] rounded-xl p-4 space-y-3">' +
          '<div class="relative h-6 rounded-full bg-slate-900 border border-[#23304C] overflow-hidden">' +
            '<div class="absolute inset-y-0 bg-emerald-400/30 border-x border-emerald-400/60" style="left:38%;width:24%"></div>' +
            '<div id="helm-needle-el" class="absolute inset-y-0 w-2 bg-amber-400 rounded-full" style="left:20%"></div>' +
          '</div>' +
          '<button type="button" onclick="stopHelmMinigame()" class="arcade-btn-amber w-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold py-2.5 rounded-xl cursor-pointer">Tahan Kemudi Sekarang!</button>' +
        '</div>';
        var pos = 12, dir = 1;
        window._helmPos = 12;
        helmAnimInterval = setInterval(function() {
          pos += dir * 6;
          if (pos >= 92) { pos = 92; dir = -1; }
          if (pos <= 8) { pos = 8; dir = 1; }
          window._helmPos = pos;
          var n = document.getElementById('helm-needle-el');
          if (n) n.style.left = 'calc(' + pos + '% - 4px)';
        }, 48);
      } else if (kindIdx === 2) {
        var dirs = ['Utara', 'Timur', 'Selatan', 'Barat'];
        var tgt = dirs[Math.floor(Math.random() * dirs.length)];
        window._compassTarget = tgt;
        desc.textContent = 'Bidik arah bintang penuntun (' + tgt + ') agar kapal melaju kencang!';
        body.innerHTML = '<div class="grid grid-cols-2 gap-2.5">' +
          dirs.map(function(d) {
            return '<button type="button" onclick="resolveCompassMinigame(\'' + d + '\')" class="arcade-btn bg-[#0B1120] hover:bg-sky-400/15 border border-[#23304C] hover:border-sky-400 rounded-xl p-3 text-xs font-extrabold text-white cursor-pointer">Arah ' + d + '</button>';
          }).join('') + '</div>';
      } else {
        var windChallenge = [
          { windLabel: 'Badai Monsoon Kencang', best: '15' },
          { windLabel: 'Angin Musim Barat Sedang', best: '45' },
          { windLabel: 'Angin Laut Tenang', best: '90' }
        ][Math.floor(Math.random() * 3)];
        window._tradeWindBest = windChallenge.best;
        desc.textContent = 'Kondisi laut: ' + windChallenge.windLabel + '. Setel sudut layar kapal paling aman & cepat!';
        body.innerHTML = '<div class="space-y-2">' +
          [
            { angle: '15', label: 'Layar Rapat (15 deg) · Tahan Badai' },
            { angle: '45', label: 'Layar Serong (45 deg) · Angin Kencang' },
            { angle: '90', label: 'Layar Terkembang Penuh (90 deg) · Angin Halus' }
          ].map(function(opt) {
            return '<button type="button" onclick="resolveTradeWindMinigame(\'' + opt.angle + '\')" class="arcade-btn w-full rounded-xl p-3.5 border bg-[#0B1120] hover:bg-slate-800 border-[#23304C] hover:border-sky-400 text-xs font-extrabold text-white cursor-pointer">' + escapeHtml(opt.label) + '</button>';
          }).join('') + '</div>';
      }
    }
    function stopHelmMinigame() {
      clearInterval(helmAnimInterval);
      var p = window._helmPos || 50;
      var inCenter = p >= 38 && p <= 62;
      resolveIslandMinigameReward(inCenter ? 120 : 60);
    }
    function resolveCompassMinigame(picked) {
      resolveIslandMinigameReward(picked === window._compassTarget ? 120 : 60);
    }
    function resolveTradeWindMinigame(pickedAngle) {
      resolveIslandMinigameReward(pickedAngle === window._tradeWindBest ? 140 : 75);
    }
    function resolveIslandMinigameReward(bonusPts) {
      playChestRewardFx();
      var gamActive = isGamificationActive();
      var itemId = gamActive ? rollPowerup(null) : null;
      var spec = itemId ? getPowerupDisplaySpec(itemId, 'voyage') : null;
      var pkg = rollIslandPackageReward(dockedIslandModal && dockedIslandModal.biome);
      var totalBonus = bonusPts + (pkg ? pkg.bonusPoints : 0);
      var body = document.getElementById('island-minigame-body');
      window._pendingIslandReward = { powerupId: itemId, bonusPoints: totalBonus, extraHint: pkg.extraHint || 0, healHeart: Boolean(pkg.healHeart), packageTitle: pkg.title };
      var cardBorder = spec ? (spec.kind === 'buff' ? 'bg-emerald-500/10 border-emerald-400/50' : 'bg-rose-500/10 border-rose-400/50') : 'bg-emerald-500/10 border-emerald-400/40';
      body.innerHTML = '<div class="border-2 ' + cardBorder + ' rounded-xl p-4 space-y-2 text-left">' +
        '<div class="text-xs font-bold uppercase text-amber-300">' + escapeHtml(pkg.title) + '</div>' +
        '<div class="text-lg font-extrabold text-white">' + escapeHtml(spec ? spec.name : 'Harta Karun Ekspedisi') + '</div>' +
        '<p class="text-xs text-slate-200">' + escapeHtml(spec ? spec.desc : 'Ekspedisi pulau berhasil! Bonus poin langsung ditambahkan ke skor pelayaranmu.') + '</p>' +
        (pkg.extraHint ? '<div class="text-[11px] font-bold text-sky-300">+ ' + pkg.extraHint + ' Petunjuk Soal Tambahan</div>' : '') +
        (spec ? ('<div class="text-[11px] font-bold text-slate-300">Kategori: <span class="' + (spec.kind === 'buff' ? 'text-emerald-300' : 'text-rose-300') + '">' + (spec.kind === 'buff' ? 'Buff Kapal (Keuntungan)' : 'Debuff Bajak Laut (Serang Lawan)') + '</span></div>') : '') +
        '<div class="font-mono-num text-sm font-extrabold text-amber-300">+' + totalBonus + ' Poin Pelayaran</div>' +
      '</div>' +
      '<button type="button" onclick="claimIslandMinigameReward()" class="arcade-btn-amber w-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold py-3 rounded-xl cursor-pointer">Lanjutkan Berlayar</button>';
    }
    function claimIslandMinigameReward() {
      playPopClickFx();
      clearInterval(helmAnimInterval);
      var rew = window._pendingIslandReward || { powerupId: null, bonusPoints: 80 };
      var docked = dockedIslandModal;
      if (docked && visitedIslands.indexOf(docked.islandNumber) === -1) visitedIslands.push(docked.islandNumber);
      dockedIslandModal = null;
      document.getElementById('modal-island-minigame').classList.add('hidden');
      score += rew.bonusPoints;
      if (rew.extraHint) hintsLeft += rew.extraHint;
      if (rew.powerupId && isGamificationActive()) {
        grantPowerupToSlot(rew.powerupId, 'Berlabuh di ' + (docked ? docked.name : 'Pulau'));
      } else {
        showToast('Berlabuh di ' + (docked ? docked.name : 'Pulau') + ': +' + rew.bonusPoints + ' poin ekspedisi!');
      }
      document.getElementById('current-score').textContent = String(score);
      advanceAfterQuestion();
    }

    function activatePowerup(slotIdx) {
      if (!isGamificationActive()) return;
      if (powerupUsedThisQuestion || isFrozen || questionFeedbackShown || preCountdownValue !== null) return;
      var id = powerupInventory[slotIdx];
      var q = playDeck[currentQuestionIndex];
      if (!id || !q) return;
      var itemSpec = getPowerupDisplaySpec(id);
      if (id === 'FIFTY_FIFTY' && q.type !== 'MC' && q.type !== 'MS') {
        showToast(itemSpec.name + ' hanya bisa dipakai pada soal pilihan ganda!');
        return;
      }
      powerupInventory[slotIdx] = null;
      powerupUsedThisQuestion = true;
      playPowerupFx();
      renderPowerupSlots();

      if (id === 'DOUBLE_SCORE') {
        doubleScoreActive = true;
        renderPowerupSlots();
        showToast(itemSpec.name + ' aktif untuk soal ini!');
      } else if (id === 'FIFTY_FIFTY') {
        var corr = Array.isArray(q.answer) ? q.answer : [q.answer];
        var wrong = [];
        for (var i = 0; i < (q.options || []).length; i++) {
          if (corr.indexOf(i) === -1) wrong.push(i);
        }
        wrong.sort(function() { return Math.random() - 0.5; });
        eliminatedIndices = wrong.slice(0, 2);
        renderQuestionOptions();
        showToast(itemSpec.name + ': 2 opsi jawaban yang salah telah dihapus!');
      } else if (id === 'SHIELD') {
        immuneQuestionsRemaining = Math.max(immuneQuestionsRemaining, 2);
        renderPowerupSlots();
        showToast(itemSpec.name + ' aktif! Kamu kebal terhadap Debuff lawan.');
      } else if (id === 'FREEZE_LEADER' || id === 'GLITCH_SHUFFLE' || id === 'TORNADO') {
        var target = pickSabotageTarget();
        if (!target) {
          score += 100;
          document.getElementById('current-score').textContent = String(score);
          showToast('Belum ada lawan aktif — kamu mendapat +100 poin bonus!');
        } else {
          if (window.sendSabotageToCloud) {
            window.sendSabotageToCloud({
              targetDeviceId: target.deviceId, targetName: target.name,
              attackerDeviceId: myDeviceId, attackerName: playerName, type: id, createdAt: Date.now()
            });
          }
          showToast('Debuff ' + itemSpec.name + ' dikirim ke ' + target.name + '!');
        }
      }
    }

    function triggerIncomingFreeze(attacker) {
      if (activeScreen !== 'quiz' || !isGamificationActive()) return;
      var voy = isVoyageGameplay();
      if (immuneQuestionsRemaining > 0) {
        showToast(getPowerupDisplaySpec('SHIELD').name + ' menangkis serangan ' + (attacker || 'lawan') + '!');
        return;
      }
      immuneQuestionsRemaining = 1;
      isFrozen = true;
      clearInterval(timerInterval);
      clearInterval(freezeInterval);
      playFreezeFx();
      var ov = document.getElementById('freeze-overlay');
      ov.classList.remove('hidden');
      var ovTitle = document.getElementById('freeze-overlay-title');
      if (ovTitle) ovTitle.textContent = voy ? 'Kapal Tertahan Jangkar Es!' : 'Layarmu Dibekukan!';
      document.getElementById('freeze-attacker-info').textContent = (attacker || 'Pemain lain') + (voy ? ' melempar Jangkar Es ke kapalmu! Timer dijeda hingga es mencair.' : ' mengirim serangan es! Timer dijeda sementara hingga es mencair.');
      var left = 4;
      document.getElementById('freeze-countdown-text').textContent = 'Mencair dalam ' + left + ' detik...';
      renderPowerupSlots();
      renderQuestionOptions();
      freezeInterval = setInterval(function() {
        left--;
        document.getElementById('freeze-countdown-text').textContent = 'Mencair dalam ' + Math.max(0, left) + ' detik...';
        if (left <= 0) {
          clearInterval(freezeInterval);
          isFrozen = false;
          ov.classList.add('hidden');
          renderPowerupSlots();
          renderQuestionOptions();
          if (!questionFeedbackShown) startQuestionTimer();
        }
      }, 1000);
    }

    function triggerIncomingTornado(attacker) {
      if (activeScreen !== 'quiz' || !isGamificationActive()) return;
      var voy = isVoyageGameplay();
      if (immuneQuestionsRemaining > 0) {
        showToast(getPowerupDisplaySpec('SHIELD').name + ' menangkis badai dari ' + (attacker || 'lawan') + '!');
        return;
      }
      immuneQuestionsRemaining = 1;
      playTornadoFx();
      clearInterval(tornadoInterval);
      tornadoCountdown = 5;
      tornadoAttackerName = attacker || 'Pemain lain';
      var q = playDeck[currentQuestionIndex];
      if (!questionFeedbackShown && q && (q.type === 'MC' || q.type === 'MS')) {
        currentOptionOrder = computeShuffledOrder((q.options || []).length, true);
        renderQuestionOptions();
      }
      var card = document.getElementById('quiz-card');
      var banner = document.getElementById('tornado-banner');
      var bText = document.getElementById('tornado-banner-text');
      var bBadge = document.getElementById('tornado-countdown-badge');
      if (card) card.classList.add('tornado-storm-active');
      if (banner) banner.classList.remove('hidden');
      if (bText) bText.textContent = (voy ? 'Puting Beliung Samudra dari ' : 'Angin Puting Beliung dari ') + tornadoAttackerName + ' mengguncang dek & mengacak opsi!';
      if (bBadge) bBadge.textContent = '5d';
      showToast(getPowerupDisplaySpec('TORNADO').name + ' dari ' + tornadoAttackerName + ' menyerang 5 detik!');
      tornadoInterval = setInterval(function() {
        tornadoCountdown--;
        if (bBadge) bBadge.textContent = Math.max(0, tornadoCountdown) + 'd';
        if (tornadoCountdown <= 0) {
          clearInterval(tornadoInterval);
          if (card) card.classList.remove('tornado-storm-active');
          if (banner) banner.classList.add('hidden');
        }
      }, 1000);
    }

    // Keyboard shortcuts on Quiz screen & modal Esc closures
    window.addEventListener('keydown', function(e) {
      if (e.key === 'Escape') {
        if (isImageZoomOpen) { closeQuizImageZoom(); return; }
        if (isAdminQrModalOpen) { closeAdminQrModal(); return; }
        if (isAdminProjectorOpen) { closeAdminProjector(); return; }
      }
      if (activeScreen !== 'quiz' || isFrozen || preCountdownValue !== null || dockedIslandModal || isImageZoomOpen) return;
      var t = e.target;
      var isTyping = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
      if (questionFeedbackShown) {
        if (e.key === 'Enter') { e.preventDefault(); nextQuestion(); }
        return;
      }
      if (isTyping) return;
      var q = playDeck[currentQuestionIndex];
      if (!q) return;
      var keyMap = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, b: 1, c: 2, d: 3 };
      var k = String(e.key || '').toLowerCase();
      if (q.type === 'MC' || q.type === 'TF') {
        if (k in keyMap && keyMap[k] < currentOptionOrder.length) {
          var origIdx = currentOptionOrder[keyMap[k]];
          if (eliminatedIndices.indexOf(origIdx) === -1) {
            e.preventDefault();
            var btns = document.getElementById('options-container').querySelectorAll('button');
            for (var i = 0; i < btns.length; i++) {
              if (Number(btns[i].dataset.origIdx) === origIdx) { selectSingleAnswer(origIdx, btns[i]); break; }
            }
          }
        }
      } else if (q.type === 'MS') {
        if (k in keyMap && keyMap[k] < currentOptionOrder.length) {
          var mOrig = currentOptionOrder[keyMap[k]];
          if (eliminatedIndices.indexOf(mOrig) === -1) {
            e.preventDefault();
            playPopClickFx();
            toggleMultipleOption(mOrig);
          }
        } else if (e.key === 'Enter' && selectedMultipleIndices.length > 0) {
          e.preventDefault();
          submitComplexAnswer();
        }
      }
    });

    // ==================== LEADERBOARD & CONFETTI ====================
    function renderConfetti(active) {
      var box = document.getElementById('confetti-container');
      if (!box) return;
      if (!active) { box.classList.add('hidden'); box.innerHTML = ''; return; }
      var pieces = [
        ['6%', '0s', 'bg-amber-400', 'w-2 h-3'],
        ['14%', '0.25s', 'bg-emerald-400', 'w-2.5 h-2.5 rounded-full'],
        ['22%', '0.1s', 'bg-sky-400', 'w-2 h-3'],
        ['31%', '0.35s', 'bg-rose-400', 'w-2 h-2.5'],
        ['42%', '0.15s', 'bg-amber-300', 'w-2.5 h-2.5 rounded-full'],
        ['53%', '0.4s', 'bg-emerald-300', 'w-2 h-3'],
        ['64%', '0.08s', 'bg-fuchsia-400', 'w-2 h-2.5'],
        ['74%', '0.3s', 'bg-sky-300', 'w-2.5 h-2.5 rounded-full'],
        ['84%', '0.18s', 'bg-amber-400', 'w-2 h-3'],
        ['92%', '0.42s', 'bg-emerald-400', 'w-2 h-2.5']
      ];
      box.innerHTML = pieces.map(function(p) {
        return '<span class="absolute top-0 rounded-sm anim-confetti ' + p[2] + ' ' + p[3] + '" style="left:' + p[0] + ';animation-delay:' + p[1] + '"></span>';
      }).join('');
      box.classList.remove('hidden');
    }

    function finishQuiz() {
      clearInterval(timerInterval);
      clearInterval(globalTimerInterval);
      clearInterval(tornadoInterval);
      clearInterval(helmAnimInterval);
      playFinishFx();
      renderConfetti(true);
      if (!isAutostartDemo && window.unregisterActivePlayerCloud) window.unregisterActivePlayerCloud(myDeviceId);
      safeRemoveStorage(getInProgressKey());
      recoverableProgress = null;

      var resolvedTeam = getResolvedTeamName();
      var gmFin = normalizeGameplayMode(settings.gameplayMode);
      var rec = {
        id: myDeviceId, deviceId: myDeviceId, name: playerName,
        teamName: resolvedTeam || undefined,
        avatarId: playerAvatarId,
        score: score, correct: correctCount, totalQuestions: playDeck.length,
        livesLeft: gmFin === 'survival' ? livesLeft : undefined,
        isEliminated: gmFin === 'survival' ? isEliminated : undefined,
        damageDealt: gmFin === 'boss_raid' ? damageDealt : undefined,
        history: playerHistory, completedAt: new Date().toISOString()
      };
      if (!isAutostartDemo) safeSetStorage(getCompletedRecordKey(), JSON.stringify(rec));
      mySavedRecord = rec;
      hasPlayedThisDevice = true;

      var idx = -1;
      for (var i = 0; i < cloudLeaderboard.length; i++) {
        if (cloudLeaderboard[i].deviceId === myDeviceId) { idx = i; break; }
      }
      if (idx >= 0) cloudLeaderboard[idx] = rec;
      else cloudLeaderboard.push(rec);

      showScreen('leaderboard');
      renderLeaderboardScreen();
      if (!isAutostartDemo && window.saveScoreToCloud) window.saveScoreToCloud(rec);
    }

    function showLeaderboardFromLobby() {
      renderConfetti(false);
      showScreen('leaderboard');
      renderLeaderboardScreen();
    }
    function backToLobbyFromLeaderboard() {
      renderConfetti(false);
      showScreen('lobby');
      updateLobbyUI();
    }
    function replayQuizFromLeaderboard() {
      renderConfetti(false);
      var nameToUse = (playerName || (mySavedRecord && mySavedRecord.name) || '').trim();
      if (nameToUse) {
        startGameplay(nameToUse, currentSessionMode, currentLiveRunId, isAutostartDemo, false);
      } else {
        showScreen('lobby');
        updateLobbyUI();
      }
    }
    function manualRefreshLeaderboard() {
      if (window.fetchCloudLeaderboardOnce) {
        window.fetchCloudLeaderboardOnce().then(function(list) {
          if (list) { cloudLeaderboard = list; renderLeaderboardScreen(); }
        });
      } else {
        renderLeaderboardScreen();
      }
    }

    function setReviewFilter(mode) {
      playPopClickFx();
      reviewFilter = mode;
      renderReviewSection();
    }

    function renderReviewSection() {
      var revSec = document.getElementById('review-section');
      var revList = document.getElementById('review-list');
      if (!mySavedRecord || !Array.isArray(mySavedRecord.history) || mySavedRecord.history.length === 0) {
        revSec.classList.add('hidden');
        return;
      }
      revSec.classList.remove('hidden');
      var hist = mySavedRecord.history;
      var wrongCount = hist.filter(function(h) { return !h.isCorrect; }).length;
      var btnAll = document.getElementById('btn-review-all');
      var btnWrong = document.getElementById('btn-review-wrong');
      btnAll.textContent = 'Semua (' + hist.length + ')';
      btnWrong.textContent = 'Salah Saja (' + wrongCount + ')';
      btnAll.className = 'px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ' + (reviewFilter === 'all' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white');
      btnWrong.className = 'px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ' + (reviewFilter === 'wrong' ? 'bg-rose-500 text-white' : 'text-slate-300 hover:text-white');
      btnAll.setAttribute('aria-selected', reviewFilter === 'all' ? 'true' : 'false');
      btnWrong.setAttribute('aria-selected', reviewFilter === 'wrong' ? 'true' : 'false');

      var items = [];
      for (var i = 0; i < hist.length; i++) {
        if (reviewFilter === 'all' || !hist[i].isCorrect) items.push({ item: hist[i], idx: i });
      }
      if (items.length === 0) {
        revList.innerHTML = '<div class="bg-emerald-500/10 border border-emerald-400/30 rounded-xl p-5 text-center text-sm text-emerald-300 font-semibold">Sempurna! Tidak ada jawaban yang salah pada sesi ini.</div>';
        return;
      }
      revList.innerHTML = items.map(function(entry) {
        var h = entry.item; var idx = entry.idx;
        return '<div class="p-4 rounded-xl border ' + (h.isCorrect ? 'bg-emerald-500/5 border-emerald-400/30' : 'bg-rose-500/5 border-rose-400/30') + '">' +
          '<div class="flex items-center justify-between gap-2 text-xs mb-1.5">' +
            '<span class="font-bold ' + (h.isCorrect ? 'text-emerald-400' : 'text-rose-400') + '">Soal ' + (idx + 1) + ' · ' + (h.isCorrect ? 'Benar' : 'Salah') + '</span>' +
            '<span class="text-slate-400">' + escapeHtml(h.category) + '</span>' +
          '</div>' +
          '<p class="font-bold text-sm text-white mb-2">' + escapeHtml(h.question) + '</p>' +
          '<div class="text-xs space-y-1 mb-2">' +
            '<div class="' + (h.isCorrect ? 'text-emerald-300' : 'text-rose-300') + '"><strong>Jawabanmu:</strong> ' + escapeHtml(h.userAnswer) + '</div>' +
            (!h.isCorrect ? '<div class="text-emerald-300"><strong>Kunci Jawaban:</strong> ' + escapeHtml(h.correctAnswer) + '</div>' : '') +
          '</div>' +
          '<p class="text-xs text-slate-300 bg-[#0B1120] border border-[#23304C] p-2.5 rounded-lg">' + escapeHtml(h.explanation) + '</p>' +
        '</div>';
      }).join('');
    }

    function switchLeaderboardTab(tab) {
      playPopClickFx();
      lbStandingsTab = tab === 'team' ? 'team' : 'individual';
      renderLeaderboardScreen();
    }

    function openLiveLeaderboardModal() {
      document.getElementById('modal-live-leaderboard').classList.remove('hidden');
      renderLiveLeaderboardModal();
    }
    function closeLiveLeaderboardModal() {
      document.getElementById('modal-live-leaderboard').classList.add('hidden');
    }
    function switchLiveLbModalTab(tab) {
      playPopClickFx();
      liveLbModalTab = tab === 'team' ? 'team' : 'individual';
      renderLiveLeaderboardModal();
    }
    function renderLiveLeaderboardModal() {
      var modal = document.getElementById('modal-live-leaderboard');
      if (!modal || modal.classList.contains('hidden')) return;
      var indBtn = document.getElementById('live-lb-tab-ind');
      var teamBtn = document.getElementById('live-lb-tab-team');
      var body = document.getElementById('live-lb-modal-body');
      var merged = mergeLiveAndFinishedLeaderboard(cloudLeaderboard, activePlayers, playDeck.length || questions.length);
      var teams = aggregateTeamLeaderboard(merged);
      indBtn.textContent = 'Individu (' + merged.length + ')';
      teamBtn.textContent = 'Tim / Kru (' + teams.length + ')';
      indBtn.className = 'px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ' + (liveLbModalTab === 'individual' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white');
      teamBtn.className = 'px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ' + (liveLbModalTab === 'team' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white');
      var isVoyLb = isTeamParticipationAvailable();
      if (liveLbModalTab === 'individual') {
        body.innerHTML = merged.length === 0
          ? '<div class="p-6 text-center text-xs text-slate-400">Belum ada peserta aktif maupun selesai.</div>'
          : merged.map(function(row, idx) {
              var isMe = row.deviceId === myDeviceId;
              return '<div class="flex items-center justify-between gap-2 px-4 py-2.5 text-xs ' + (isMe ? 'bg-amber-400/10' : '') + '">' +
                '<div class="flex items-center gap-2.5 min-w-0"><span class="font-mono-num font-bold text-slate-300 w-7">#' + (idx + 1) + '</span>' +
                getAvatarBadgeSvgHtml(row.avatarId || (isMe ? playerAvatarId : 'garuda'), isVoyLb, 'w-6 h-6') +
                '<div class="min-w-0"><div class="font-bold text-white truncate">' + escapeHtml(row.name) + (isMe ? ' <span class="text-amber-300">(Kamu)</span>' : '') + '</div>' +
                '<div class="text-[11px] text-slate-400">' + (row.teamName ? ('Tim ' + escapeHtml(row.teamName) + ' · ') : '') + (row.status === 'finished' ? 'Selesai' : ('Soal ' + row.currentQuestion + '/' + row.totalQuestions)) + '</div></div></div>' +
                '<span class="font-mono-num font-extrabold text-amber-400 shrink-0">' + row.score + '</span></div>';
            }).join('');
      } else {
        body.innerHTML = teams.length === 0
          ? '<div class="p-6 text-center text-xs text-slate-400">Belum ada tim atau peserta.</div>'
          : teams.map(function(t, idx) {
              return '<div class="flex items-center justify-between gap-2 px-4 py-2.5 text-xs">' +
                '<div class="flex items-center gap-2.5 min-w-0"><span class="font-mono-num font-bold text-sky-300 w-7">#' + (idx + 1) + '</span>' +
                '<div class="min-w-0"><div class="font-bold text-white truncate">' + escapeHtml(t.teamName) + '</div>' +
                '<div class="text-[11px] text-slate-400 truncate">' + t.memberCount + ' anggota: ' + escapeHtml(t.members.join(', ')) + '</div></div></div>' +
                '<span class="font-mono-num font-extrabold text-amber-400 shrink-0">' + t.totalScore + '</span></div>';
            }).join('');
      }
    }

    function downloadStandaloneCertificate() {
      if (!mySavedRecord || typeof document === 'undefined') return;
      var canvas = document.createElement('canvas');
      canvas.width = 1200; canvas.height = 675;
      var ctx = canvas.getContext('2d');
      if (!ctx) return;
      var sorted = mergeLiveAndFinishedLeaderboard(cloudLeaderboard, activePlayers, playDeck.length || questions.length);
      var rIdx = -1;
      for (var i = 0; i < sorted.length; i++) {
        if (sorted[i].deviceId === myDeviceId) { rIdx = i; break; }
      }
      var rank = rIdx >= 0 ? (rIdx + 1) : null;
      var totalQ = mySavedRecord.totalQuestions || playDeck.length || questions.length;
      var perf = computePlayerPerformanceStats(mySavedRecord.history, totalQ);
      var preset = getAvatarPreset(mySavedRecord.avatarId || playerAvatarId);
      var isVoy = isTeamParticipationAvailable();

      function rRect(x, y, w, h, r) {
        ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
      }
      var grad = ctx.createLinearGradient(0, 0, 1200, 675);
      grad.addColorStop(0, '#0B1120'); grad.addColorStop(0.55, '#131C31'); grad.addColorStop(1, '#0D1B2A');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, 1200, 675);

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)'; ctx.lineWidth = 2;
      for (var a = 0; a < 4; a++) { ctx.beginPath(); ctx.arc(1050, 110, 140 + a * 55, 0, Math.PI * 2); ctx.stroke(); }

      rRect(34, 34, 1132, 607, 26);
      ctx.fillStyle = 'rgba(19, 28, 49, 0.72)'; ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = preset.sailColor; ctx.stroke();

      rRect(48, 48, 1104, 579, 20);
      ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)'; ctx.stroke();

      ctx.fillStyle = preset.sailColor;
      ctx.font = '700 20px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(isVoy ? 'SERTIFIKAT EKSPEDISI BERLAYAR HARTA KARUN' : 'KARTU PRESTASI KUIS TRIVIA NUSANTARA', 86, 108);

      ctx.fillStyle = '#94A3B8';
      ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
      var roomLbl = activeRoomCode ? ('Kelas #' + activeRoomCode) : 'Kelas Umum';
      var dateLbl = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
      ctx.fillText(roomLbl + '  ·  ' + dateLbl, 86, 140);

      ctx.save();
      ctx.beginPath(); ctx.arc(150, 268, 62, 0, Math.PI * 2);
      ctx.fillStyle = '#0B1120'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = preset.sailColor; ctx.stroke();
      ctx.fillStyle = preset.sailColor; ctx.beginPath(); ctx.moveTo(150, 224); ctx.lineTo(182, 272); ctx.lineTo(150, 272); ctx.closePath(); ctx.fill();
      ctx.fillStyle = preset.trimColor; ctx.beginPath(); ctx.moveTo(146, 234); ctx.lineTo(122, 272); ctx.lineTo(146, 272); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#D97706'; ctx.beginPath(); ctx.moveTo(116, 278); ctx.lineTo(184, 278); ctx.lineTo(172, 294); ctx.lineTo(128, 294); ctx.closePath(); ctx.fill();
      ctx.restore();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 50px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(String(mySavedRecord.name || 'Peserta').slice(0, 24), 240, 254, 870);

      var rankTitle = rank === 1
        ? (isVoy ? 'Juara #1 · Nakhoda Terbaik' : 'Juara #1 · Peringkat Pertama')
        : (rank ? ('Peringkat #' + rank + ' dari ' + Math.max(1, sorted.length) + ' Peserta') : 'Peserta Ekspedisi Kuis');
      ctx.fillStyle = '#CBD5E1';
      ctx.font = '600 23px "Plus Jakarta Sans", system-ui, sans-serif';
      var subTxt = mySavedRecord.teamName
        ? (rankTitle + '  ·  Tim ' + mySavedRecord.teamName)
        : (rankTitle + '  ·  ' + (isVoy ? preset.voyageLabel : preset.label));
      ctx.fillText(subTxt, 240, 298, 870);

      var cards = [
        { label: 'TOTAL SKOR', value: String(mySavedRecord.score || 0), accent: '#FBBF24' },
        { label: 'AKURASI JAWABAN', value: perf.accuracyPct + '% (' + (mySavedRecord.correct || 0) + '/' + totalQ + ')', accent: '#34D399' },
        { label: 'STREAK TERBAIK', value: perf.bestStreak + 'x Beruntun', accent: '#38BDF8' },
        { label: 'RATA-RATA KECEPATAN', value: perf.avgTimeSec + ' dtk / soal', accent: '#F472B6' }
      ];
      cards.forEach(function(st, idx) {
        var cx = 86 + idx * 262;
        rRect(cx, 368, 242, 148, 16);
        ctx.fillStyle = '#0B1120'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#23304C'; ctx.stroke();
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 14px "Plus Jakarta Sans", system-ui, sans-serif'; ctx.fillText(st.label, cx + 22, 410, 198);
        ctx.fillStyle = st.accent;
        var valSz = 26;
        ctx.font = '800 ' + valSz + 'px "JetBrains Mono", "Plus Jakarta Sans", monospace';
        while (valSz > 18 && ctx.measureText(st.value).width > 198) {
          valSz -= 2;
          ctx.font = '800 ' + valSz + 'px "JetBrains Mono", "Plus Jakarta Sans", monospace';
        }
        ctx.fillText(st.value, cx + 22, 464, 198);
      });

      ctx.fillStyle = '#64748B';
      ctx.font = '600 16px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('Dihasilkan otomatis oleh Arena Kuis Trivia Nusantara · Terima kasih telah berpartisipasi!', 86, 578);

      var slug = String(mySavedRecord.name || 'peserta').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'peserta';
      var a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = 'kartu-hasil-' + slug + '.png';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      showToast('Kartu Hasil (PNG) berhasil diunduh!');
    }

    function renderLeaderboardScreen() {
      var sorted = mergeLiveAndFinishedLeaderboard(cloudLeaderboard, activePlayers, playDeck.length || questions.length);
      var isVoy = isTeamParticipationAvailable();
      var replayBtn = document.getElementById('btn-replay-quiz');
      if (replayBtn) {
        var canReplay = settings.allowReplay && (currentSessionMode === 'free' || currentSessionMode === 'live_started') && !isSessionTimeExpired();
        replayBtn.classList.toggle('hidden', !canReplay);
      }

      var hasTeams = sorted.some(function(p) { return Boolean(p.teamName && String(p.teamName).trim()); });
      var tabsWrap = document.getElementById('lb-standings-tabs');
      var tInd = document.getElementById('lb-tab-individual');
      var tTeam = document.getElementById('lb-tab-team');
      var teams = aggregateTeamLeaderboard(sorted);
      if (tabsWrap) tabsWrap.classList.toggle('hidden', !hasTeams);
      if (tInd && tTeam) {
        tInd.textContent = 'Individu (' + sorted.length + ')';
        tTeam.textContent = 'Tim / Kru (' + teams.length + ')';
        tInd.className = 'px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ' + (lbStandingsTab === 'individual' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white');
        tTeam.className = 'px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ' + (lbStandingsTab === 'team' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white');
      }

      var sumBox = document.getElementById('lb-player-summary');
      var perfBox = document.getElementById('lb-perf-stats');
      var myAvEl = document.getElementById('lb-my-avatar');
      if (mySavedRecord) {
        sumBox.classList.remove('hidden');
        if (myAvEl) myAvEl.innerHTML = getAvatarBadgeSvgHtml(mySavedRecord.avatarId || playerAvatarId, isVoy, 'w-11 h-11');
        document.getElementById('lb-my-name').innerHTML = escapeHtml(mySavedRecord.name) + (mySavedRecord.teamName ? (' <span class="text-xs font-bold text-sky-300">· Tim ' + escapeHtml(mySavedRecord.teamName) + '</span>') : '');
        var totalMyQ = mySavedRecord.totalQuestions || playDeck.length || questions.length;
        document.getElementById('lb-my-correct').textContent = mySavedRecord.correct + '/' + totalMyQ;
        document.getElementById('lb-my-score').textContent = String(mySavedRecord.score);
        var rankIdx = -1;
        for (var r = 0; r < sorted.length; r++) { if (sorted[r].deviceId === myDeviceId) { rankIdx = r; break; } }
        var rankEl = document.getElementById('lb-my-rank-info');
        if (rankIdx >= 0) {
          rankEl.classList.remove('hidden');
          rankEl.textContent = 'Peringkatmu saat ini: #' + (rankIdx + 1) + ' dari ' + sorted.length + ' peserta';
        } else {
          rankEl.classList.add('hidden');
        }
        if (perfBox && Array.isArray(mySavedRecord.history) && mySavedRecord.history.length > 0) {
          var perf = computePlayerPerformanceStats(mySavedRecord.history, totalMyQ);
          perfBox.classList.remove('hidden');
          document.getElementById('lb-stat-accuracy').textContent = perf.accuracyPct + '%';
          document.getElementById('lb-stat-avg').textContent = perf.avgTimeSec + ' dtk';
          document.getElementById('lb-stat-fastest').textContent = perf.fastestTimeSec !== null ? (perf.fastestTimeSec + ' dtk') : '-';
          document.getElementById('lb-stat-streak').textContent = perf.bestStreak + 'x';
        } else if (perfBox) {
          perfBox.classList.add('hidden');
        }
      } else {
        sumBox.classList.add('hidden');
        if (perfBox) perfBox.classList.add('hidden');
      }

      var bossOutBanner = document.getElementById('lb-boss-outcome-banner');
      if (bossOutBanner) {
        if (normalizeGameplayMode(settings.gameplayMode) === 'boss_raid' && bossState) {
          var isDefeated = Boolean(bossState.defeatedAt || bossState.currentHp <= 0);
          bossOutBanner.className = 'relative z-10 rounded-xl border p-4 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ' +
            (isDefeated ? 'bg-emerald-500/15 border-emerald-400/50' : 'bg-rose-500/15 border-rose-400/45');
          var boTitle = document.getElementById('lb-boss-outcome-title');
          var boDesc = document.getElementById('lb-boss-outcome-desc');
          var boDmg = document.getElementById('lb-boss-my-damage');
          if (boTitle) boTitle.textContent = isDefeated ? ('Kemenangan Co-op! ' + bossState.bossName + ' Dikalahkan!') : (bossState.bossName + ' Masih Bertahan (' + bossState.currentHp + '/' + bossState.maxHp + ' HP)');
          if (boDesc) boDesc.textContent = isDefeated ? 'Kerja sama tim berhasil menumbangkan bos Nusantara!' : 'Terus serang lebih cepat dan jaga Fever kombo pada ronde berikutnya.';
          if (boDmg) boDmg.textContent = 'Kontribusi Damage: ' + damageDealt;
          bossOutBanner.classList.remove('hidden');
        } else {
          bossOutBanner.classList.add('hidden');
        }
      }

      var podiumEl = document.getElementById('lb-podium');
      if (podiumEl) {
        if (!(hasTeams && lbStandingsTab === 'team') && sorted.length >= 2) {
          var slots = [
            { entry: sorted[1], rank: 2, orderCls: 'order-2 sm:order-1', boxCls: 'bg-[#0B1120] border-slate-400/35 sm:pt-4', badgeCls: 'bg-slate-300 text-slate-950', delay: '140ms' },
            { entry: sorted[0], rank: 1, orderCls: 'order-1 sm:order-2', boxCls: 'bg-gradient-to-b from-amber-500/15 to-[#0B1120] border-amber-400/60 shadow-lg sm:pb-6', badgeCls: 'bg-amber-400 text-slate-950', delay: '0ms' },
            { entry: sorted[2], rank: 3, orderCls: 'order-3 sm:order-3', boxCls: 'bg-[#0B1120] border-amber-700/40 sm:pt-5', badgeCls: 'bg-amber-700 text-white', delay: '280ms' }
          ];
          podiumEl.classList.remove('hidden');
          podiumEl.innerHTML = slots.map(function(s) {
            if (!s.entry) return '<div class="hidden sm:block order-3"></div>';
            var isMePod = s.entry.deviceId === myDeviceId;
            return '<div class="' + s.orderCls + ' anim-podium-rise rounded-xl border p-3.5 text-center space-y-1.5 ' + s.boxCls + '" style="animation-delay:' + s.delay + '">' +
              '<div class="flex items-center justify-center gap-2">' +
                '<span class="inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-black font-mono-num ' + s.badgeCls + '">#' + s.rank + '</span>' +
                getAvatarBadgeSvgHtml(s.entry.avatarId || (isMePod ? playerAvatarId : 'garuda'), isVoy, 'w-7 h-7') +
              '</div>' +
              '<div class="font-extrabold text-sm text-white truncate">' + escapeHtml(s.entry.name) + (isMePod ? ' <span class="text-amber-300 text-[11px]">(Kamu)</span>' : '') + '</div>' +
              '<div class="font-mono-num text-lg font-extrabold text-amber-400">' + (s.entry.score || 0) + '</div>' +
              '<div class="text-[11px] text-slate-400 font-mono-num">' + (s.entry.correct || 0) + '/' + (s.entry.totalQuestions || questions.length) + ' benar</div>' +
            '</div>';
          }).join('');
        } else {
          podiumEl.classList.add('hidden');
          podiumEl.innerHTML = '';
        }
      }

      var headEl = document.getElementById('leaderboard-table-head');
      var listEl = document.getElementById('leaderboard-list');
      if (hasTeams && lbStandingsTab === 'team') {
        if (headEl) headEl.innerHTML = '<div class="col-span-2 text-center">Rank</div><div class="col-span-5">Tim / Kru</div><div class="col-span-2 text-center">Anggota</div><div class="col-span-3 text-right">Total Skor</div>';
        listEl.innerHTML = teams.map(function(t, idx) {
          return '<div class="grid grid-cols-12 items-center px-4 py-3 text-sm">' +
            '<div class="col-span-2 text-center font-mono-num font-bold text-sky-300">#' + (idx + 1) + '</div>' +
            '<div class="col-span-5 truncate pr-2"><div class="font-bold text-white truncate">' + escapeHtml(t.teamName) + '</div><div class="text-[11px] text-slate-400 truncate">' + escapeHtml(t.members.join(', ')) + '</div></div>' +
            '<div class="col-span-2 text-center font-mono-num text-slate-300">' + t.memberCount + '</div>' +
            '<div class="col-span-3 text-right font-mono-num font-extrabold text-amber-400">' + t.totalScore + '</div></div>';
        }).join('');
      } else {
        if (headEl) headEl.innerHTML = '<div class="col-span-2 text-center">Rank</div><div class="col-span-5">Nama Pemain</div><div class="col-span-2 text-center">Benar</div><div class="col-span-3 text-right">Skor</div>';
        if (sorted.length === 0) {
          listEl.innerHTML = '<div class="p-8 text-center text-sm text-slate-400">Belum ada peserta yang bermain atau menyelesaikan kuis.</div>';
        } else {
          listEl.innerHTML = sorted.map(function(p, i) {
            var rank = i + 1;
            var isMe = p.deviceId === myDeviceId;
            var badge = rank === 1 ? '<span class="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-400 text-slate-950 font-black">#1</span>' :
              rank === 2 ? '<span class="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-300 text-slate-950 font-black">#2</span>' :
              rank === 3 ? '<span class="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-700 text-white font-black">#3</span>' :
              '<span class="text-slate-300 font-bold">#' + rank + '</span>';
            var statusLbl = p.status === 'finished'
              ? '<span class="text-emerald-400">Selesai</span>'
              : '<span class="text-sky-300">Bermain · Soal ' + p.currentQuestion + '/' + p.totalQuestions + '</span>';
            var extraMeta = '';
            if (p.isEliminated) extraMeta += '<span class="text-rose-400"> · Eliminasi</span>';
            else if (typeof p.livesLeft === 'number') extraMeta += '<span class="text-rose-300"> · ' + p.livesLeft + ' Nyawa</span>';
            if (p.damageDealt > 0) extraMeta += '<span class="text-amber-300"> · ' + p.damageDealt + ' Dmg</span>';
            return '<div class="grid grid-cols-12 items-center px-4 py-3 text-sm ' + (isMe ? 'bg-amber-400/10 font-bold' : '') + '">' +
              '<div class="col-span-2 flex justify-center font-mono-num">' + badge + '</div>' +
              '<div class="col-span-5 flex items-center gap-2.5 min-w-0 pr-2 text-white">' +
                getAvatarBadgeSvgHtml(p.avatarId || (isMe ? playerAvatarId : 'garuda'), isVoy, 'w-7 h-7') +
                '<div class="min-w-0 flex-1"><div class="truncate">' + escapeHtml(p.name) + (isMe ? ' <span class="text-xs text-amber-300 font-semibold">(Kamu)</span>' : '') + '</div>' +
                '<div class="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold truncate">' +
                  (p.teamName ? ('<span class="text-sky-300">Tim ' + escapeHtml(p.teamName) + ' ·</span>') : '') +
                  '<span class="font-mono-num">' + statusLbl + extraMeta + '</span>' +
                '</div></div></div>' +
              '<div class="col-span-2 text-center font-mono-num text-emerald-400 font-semibold">' + (p.correct || 0) + '/' + (p.totalQuestions || questions.length) + '</div>' +
              '<div class="col-span-3 text-right font-mono-num font-extrabold text-amber-400">' + (p.score || 0) + '</div>' +
            '</div>';
          }).join('');
        }
      }
      renderReviewSection();
    }

    // ==================== ADMIN DASHBOARD (3 TABS ONLY) ====================
    function openAdminPinModal() {
      document.getElementById('admin-pin-input').value = '';
      document.getElementById('admin-pin-error').classList.add('hidden');
      var vBtn = document.getElementById('btn-verified-admin-enter');
      if (vBtn) {
        if (currentAuthUser && currentAuthUser.isAdmin) {
          vBtn.textContent = 'Masuk Admin Langsung (' + currentAuthUser.email + ')';
          vBtn.classList.remove('hidden');
        } else {
          vBtn.classList.add('hidden');
        }
      }
      document.getElementById('modal-admin-pin').classList.remove('hidden');
      setTimeout(function() {
        if (!(currentAuthUser && currentAuthUser.isAdmin)) {
          document.getElementById('admin-pin-input').focus();
        }
      }, 40);
    }
    function closeAdminPinModal() { document.getElementById('modal-admin-pin').classList.add('hidden'); }
    function enterAdminScreenDirect() {
      playPopClickFx();
      closeAdminPinModal();
      adminRoomConfirmed = false;
      var ri = document.getElementById('admin-room-input');
      if (ri) ri.value = activeRoomCode;
      showScreen('admin');
      switchAdminTab(adminTab);
      renderAdminSessionControls();
      renderAdminStats();
      renderAdminBankSoal();
    }
    function enterVerifiedAdmin() {
      if (!(currentAuthUser && currentAuthUser.isAdmin)) return;
      enterAdminScreenDirect();
    }
    function verifyAdminPin() {
      var val = (document.getElementById('admin-pin-input').value || '').trim();
      var validPin = settings.adminPin || DEFAULT_QUIZ_SETTINGS.adminPin || '6767';
      if (val === validPin) {
        enterAdminScreenDirect();
      } else {
        playWrongFx();
        document.getElementById('admin-pin-error').classList.remove('hidden');
      }
    }
    function closeAdminDashboard() { roomGateUnlocked = true; showScreen('lobby'); updateLobbyUI(); }

    function switchAdminTab(tab) {
      playPopClickFx();
      adminTab = tab;
      var tabs = ['session', 'gamification', 'settings', 'stats', 'questions'];
      var activeCls = 'px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap bg-amber-400 text-slate-950';
      var idleCls = 'px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap text-slate-300 hover:text-white';
      for (var i = 0; i < tabs.length; i++) {
        var t = tabs[i];
        var btn = document.getElementById('admin-tab-' + t);
        var panel = document.getElementById('admin-panel-' + t);
        if (btn) {
          btn.className = t === tab ? activeCls : idleCls;
          btn.setAttribute('aria-selected', t === tab ? 'true' : 'false');
        }
        if (panel) panel.classList.toggle('hidden', t !== tab);
      }
      if (tab === 'session') renderAdminSessionControls();
      else if (tab === 'gamification') renderAdminGamificationControls();
      else if (tab === 'settings') renderAdminSettingsControls();
      else if (tab === 'stats') renderAdminStats();
      else renderAdminBankSoal();
    }

    function updateAdminRoomStepUI() {
      var curDisplay = document.getElementById('admin-current-room-display');
      var statusPill = document.getElementById('admin-room-status-pill');
      var stepCard = document.getElementById('admin-room-step-card');
      var inp = document.getElementById('admin-room-input');
      var confirmBtn = document.getElementById('btn-confirm-room-step');
      var draftHint = document.getElementById('admin-room-draft-hint');
      var cleanDraft = sanitizeRoomCode(inp ? inp.value : activeRoomCode);

      if (curDisplay) curDisplay.textContent = activeRoomCode ? ('#' + activeRoomCode) : 'UMUM (Default)';
      if (statusPill) {
        statusPill.textContent = adminRoomConfirmed ? 'Ruang Terkonfirmasi' : 'Konfirmasi Ruang Dulu';
        statusPill.className = adminRoomConfirmed
          ? 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold'
          : 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-bold';
      }
      if (stepCard) {
        stepCard.className = 'bg-[#0B1120] border rounded-xl p-5 ' + (adminRoomConfirmed ? 'border-emerald-500/35' : 'border-sky-400/50');
      }
      if (confirmBtn) {
        confirmBtn.textContent = cleanDraft !== activeRoomCode ? 'Buka & Konfirmasi Ruang' : 'Konfirmasi Ruang Ini';
      }
      if (draftHint) {
        if (cleanDraft !== activeRoomCode) {
          draftHint.textContent = '(Draf baru: ' + (cleanDraft ? ('#' + cleanDraft) : 'UMUM') + ' — belum diterapkan)';
          draftHint.classList.remove('hidden');
        } else {
          draftHint.classList.add('hidden');
        }
      }
    }

    function renderAdminSessionControls() {
      var flags = getSessionLockFlags();
      updateAdminRoomStepUI();

      var lockTag = document.getElementById('admin-mode-step-lock-tag');
      var lockBanner = document.getElementById('admin-mode-locked-banner');
      if (lockTag) lockTag.classList.toggle('hidden', adminRoomConfirmed);
      if (lockBanner) lockBanner.classList.toggle('hidden', adminRoomConfirmed);

      var step2DurInp = document.getElementById('admin-step2-quiz-duration');
      var step2DurBtn = document.getElementById('btn-step2-apply-duration');
      var curDurMins = Number(settings.quizDurationMinutes) || 0;
      if (step2DurInp) {
        step2DurInp.disabled = !adminRoomConfirmed;
        step2DurInp.value = String(curDurMins);
      }
      if (step2DurBtn) {
        step2DurBtn.disabled = !adminRoomConfirmed;
        step2DurBtn.className = adminRoomConfirmed
          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-[11px] px-2.5 py-1 rounded cursor-pointer'
          : 'bg-slate-800 text-slate-600 font-extrabold text-[11px] px-2.5 py-1 rounded cursor-not-allowed';
      }
      var step2Bar = document.getElementById('admin-step2-timer-bar');
      if (step2Bar) {
        var durBtns = step2Bar.querySelectorAll('[data-step2-dur]');
        for (var di = 0; di < durBtns.length; di++) {
          var pVal = Number(durBtns[di].getAttribute('data-step2-dur')) || 0;
          durBtns[di].disabled = !adminRoomConfirmed;
          durBtns[di].className = 'px-2.5 py-1 rounded text-[11px] font-mono-num font-bold border ' +
            (!adminRoomConfirmed
              ? 'bg-slate-900 text-slate-600 border-slate-800 cursor-not-allowed'
              : (curDurMins === pVal ? 'bg-amber-400 text-slate-950 border-amber-300 cursor-pointer' : 'bg-[#0B1120] text-slate-300 border-[#23304C] hover:text-white cursor-pointer'));
        }
      }
      refreshLiveCountdownBadges();

      var btnFree = document.getElementById('btn-mode-free');
      var btnWait = document.getElementById('btn-mode-live-wait');
      var btnStart = document.getElementById('btn-mode-live-start');
      var btnEnd = document.getElementById('btn-mode-end');
      var btnReset = document.getElementById('btn-mode-reset');

      var freeDis = !adminRoomConfirmed || currentSessionMode === 'ended' || flags.isFreeLockedOut;
      btnFree.disabled = freeDis;
      btnFree.textContent = !adminRoomConfirmed ? 'Mode Bebas (Terkunci)' : (flags.isFreeLockedOut ? 'Mode Bebas (Terkunci)' : 'Mode Bebas');
      btnFree.className = 'px-4 py-2.5 rounded-lg text-xs font-bold border whitespace-nowrap ' +
        (freeDis ? 'bg-slate-900 text-slate-600 border-slate-800 cursor-not-allowed' :
        isFreeSessionMode(currentSessionMode) ? 'bg-emerald-400 text-slate-950 border-emerald-300 cursor-pointer' : 'bg-[#131C31] text-slate-200 border-[#23304C] cursor-pointer');

      var waitDis = !adminRoomConfirmed || currentSessionMode === 'ended' || flags.isLiveLockedOut;
      btnWait.disabled = waitDis;
      btnWait.textContent = !adminRoomConfirmed ? 'Mode Live (Terkunci)' : (flags.isLiveLockedOut ? 'Mode Live (Terkunci)' : 'Mode Live');
      btnWait.className = 'px-4 py-2.5 rounded-lg text-xs font-bold border whitespace-nowrap ' +
        (waitDis ? 'bg-slate-900 text-slate-600 border-slate-800 cursor-not-allowed' :
        isLiveSessionMode(currentSessionMode) ? 'bg-amber-400 text-slate-950 border-amber-300 cursor-pointer' : 'bg-[#131C31] text-slate-200 border-[#23304C] cursor-pointer');

      var startDis = !adminRoomConfirmed || (currentSessionMode !== 'free_waiting' && currentSessionMode !== 'live_waiting');
      btnStart.disabled = startDis;
      btnStart.textContent = currentSessionMode === 'free_waiting'
        ? 'Mulai Mode Bebas'
        : currentSessionMode === 'live_waiting'
          ? 'Mulai Live Sekarang'
          : (currentSessionMode === 'free' || currentSessionMode === 'live_started')
            ? 'Kuis Sedang Berjalan'
            : currentSessionMode === 'ended'
              ? 'Sesi Sudah Berakhir'
              : 'Mulai Kuis Sekarang';
      btnStart.className = 'px-4 py-2.5 rounded-lg text-xs font-extrabold whitespace-nowrap ' +
        (startDis ? 'bg-slate-900 text-slate-600 border border-slate-800 cursor-not-allowed' : 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 cursor-pointer');

      if (btnEnd) {
        var endDis = !adminRoomConfirmed || (currentSessionMode !== 'free' && currentSessionMode !== 'live_started');
        btnEnd.disabled = endDis;
        btnEnd.className = 'px-4 py-2.5 rounded-lg text-xs font-extrabold border whitespace-nowrap ' +
          (endDis ? 'bg-slate-900 text-slate-600 border-slate-800 cursor-not-allowed' : 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border-amber-400/40 cursor-pointer');
      }

      if (btnReset) {
        btnReset.disabled = !adminRoomConfirmed;
        btnReset.className = 'px-4 py-2.5 rounded-lg text-xs font-bold border whitespace-nowrap ' +
          (!adminRoomConfirmed ? 'bg-slate-900 text-slate-600 border-slate-800 cursor-not-allowed' : 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border-rose-500/30 cursor-pointer');
      }

      var banner = document.getElementById('admin-session-status-banner');
      if (currentSessionMode === 'unconfigured') banner.innerHTML = 'Status: <strong class="text-amber-300">Menunggu Admin</strong> — Pilih <strong>Mode Bebas</strong> atau <strong>Mode Live</strong> terlebih dahulu.';
      else if (currentSessionMode === 'free_waiting') banner.innerHTML = 'Status: <strong class="text-emerald-300">Mode Bebas Siap (Menunggu Start)</strong> — ' + waitingPlayers.length + ' peserta standby. Kamu masih bebas mengubah pengaturan atau ganti ke Mode Live sebelum menekan <strong>Mulai Mode Bebas</strong>.';
      else if (currentSessionMode === 'free') banner.innerHTML = 'Status: <strong class="text-emerald-400">' + (isSessionTimeExpired() ? 'Mode Bebas · Waktu Habis' : 'Mode Bebas Berlangsung') + '</strong> — ' + flags.freshActiveCount + ' peserta sedang bermain, ' + cloudLeaderboard.length + ' peserta selesai.';
      else if (currentSessionMode === 'live_waiting') banner.innerHTML = 'Status: <strong class="text-amber-300">Mode Live Siap (Ruang Tunggu Dibuka)</strong> — ' + waitingPlayers.length + ' peserta standby. Kamu masih bisa beralih ke Mode Bebas sebelum menekan <strong>Mulai Live Sekarang</strong>.';
      else if (currentSessionMode === 'ended') banner.innerHTML = 'Status: <strong class="text-rose-300">Sesi Diakhiri Admin</strong> — Hasil peserta telah dikumpulkan dan leaderboard tetap tersimpan. Klik <strong>Reset Mode</strong> untuk membuka sesi baru.';
      else banner.innerHTML = 'Status: <strong class="text-rose-400">' + (isSessionTimeExpired() ? 'Mode Live · Waktu Habis' : 'Live Berlangsung') + '</strong> — ' + flags.freshActiveCount + ' peserta aktif bermain.';

      var hpPanel = document.getElementById('admin-host-paced-panel');
      if (hpPanel) {
        var hpShow = Boolean(settings.hostPaced && currentSessionMode === 'live_started');
        hpPanel.classList.toggle('hidden', !hpShow);
        if (hpShow) {
          var hpIdx = Number(currentSessionState && currentSessionState.syncQuestionIndex) || 0;
          var hpPhase = (currentSessionState && currentSessionState.syncPhase) || 'question';
          var qBadge = document.getElementById('admin-host-q-badge');
          var pLabel = document.getElementById('admin-host-phase-label');
          var btnRev = document.getElementById('btn-host-reveal');
          if (qBadge) qBadge.textContent = 'Soal #' + (hpIdx + 1);
          if (pLabel) {
            pLabel.textContent = hpPhase === 'reveal'
              ? 'Fase: Pembahasan Dibuka — Klik Lanjut Soal Berikutnya saat siap.'
              : 'Fase: Peserta Menjawab — Klik Buka Pembahasan setelah peserta menjawab.';
          }
          if (btnRev) {
            btnRev.disabled = hpPhase === 'reveal';
            btnRev.className = hpPhase === 'reveal'
              ? 'arcade-btn bg-slate-800 text-slate-500 font-extrabold text-xs px-3.5 py-2 rounded-lg cursor-not-allowed'
              : 'arcade-btn bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs px-3.5 py-2 rounded-lg cursor-pointer';
          }
        }
      }

      // Live Monitor
      var fresh = filterFreshActivePlayers(activePlayers).sort(function(a, b) { return (b.score || 0) - (a.score || 0); });
      document.getElementById('admin-active-count-title').textContent = 'Pantau Live: Sedang Mengerjakan (' + fresh.length + ')';
      var activeBox = document.getElementById('admin-active-players-list');
      if (fresh.length === 0) {
        activeBox.innerHTML = '<p class="text-xs text-slate-500">Belum ada peserta yang sedang aktif menjawab kuis saat ini.</p>';
      } else {
        activeBox.innerHTML = '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">' +
          fresh.map(function(ap) {
            return '<div class="bg-[#131C31] border border-[#23304C] rounded-lg px-3 py-2 flex items-center justify-between gap-2 text-xs">' +
              '<div class="min-w-0"><div class="font-bold text-white truncate">' + escapeHtml(ap.name) + (ap.teamName ? (' <span class="text-sky-300">(' + escapeHtml(ap.teamName) + ')</span>') : '') + '</div><div class="text-[11px] text-slate-400 font-mono-num">Soal ' + (ap.currentQuestion || 1) + '/' + (ap.totalQuestions || questions.length) + '</div></div>' +
              '<div class="font-mono-num font-extrabold text-amber-400 shrink-0">' + (ap.score || 0) + '</div>' +
            '</div>';
          }).join('') + '</div>';
      }

      renderAdminLiveLeaderboard();

      // Waiting list summary in Kontrol Sesi
      var wTitle = document.getElementById('admin-waiting-title');
      if (wTitle) wTitle.textContent = 'Peserta Standby di Ruang Tunggu (' + waitingPlayers.length + ')';
      var wModeBadge = document.getElementById('admin-waiting-mode-badge');
      if (wModeBadge) {
        wModeBadge.textContent = isFreeSessionMode(currentSessionMode) ? 'Standby Mode Bebas' : isLiveSessionMode(currentSessionMode) ? 'Standby Live' : 'Standby';
      }
      var wBox = document.getElementById('admin-waiting-list');
      if (wBox) {
        wBox.innerHTML = waitingPlayers.length === 0
          ? '<span class="text-xs text-slate-500">Belum ada peserta standby di ruang tunggu.</span>'
          : waitingPlayers.map(function(p) { return '<span class="px-2.5 py-1 rounded-md bg-[#131C31] border border-[#23304C] text-xs text-slate-200 font-semibold">' + escapeHtml(p.name) + (p.teamName ? (' · ' + escapeHtml(p.teamName)) : '') + '</span>'; }).join('');
      }

      renderAdminGamificationControls();
      renderAdminSettingsControls();
    }

    function renderAdminGamificationControls() {
      var gamActive = isGamificationActive();
      var gm = normalizeGameplayMode(settings.gameplayMode);
      var pm = settings.participationMode || 'either';
      var effectiveCount = (Number(settings.questionLimit) > 0 && Number(settings.questionLimit) < questions.length) ? Number(settings.questionLimit) : questions.length;
      var islandCount = buildVoyageCheckpoints(effectiveCount).length;

      var swBtn = document.getElementById('setting-gamification-enabled');
      var swBadge = document.getElementById('admin-gamification-status-badge');
      var swDesc = document.getElementById('admin-gamification-status-desc');
      var swTrack = document.getElementById('admin-gamification-switch-track');
      var swText = document.getElementById('admin-gamification-switch-text');
      if (swBtn) {
        swBtn.setAttribute('aria-checked', gamActive ? 'true' : 'false');
        swBtn.className = 'arcade-btn px-4 py-2.5 rounded-lg text-xs font-extrabold border inline-flex items-center gap-2.5 cursor-pointer shrink-0 whitespace-nowrap ' +
          (gamActive ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 border-emerald-300' : 'bg-[#131C31] hover:bg-slate-800 text-slate-200 border-[#23304C]');
      }
      if (swBadge) {
        swBadge.textContent = gamActive ? 'Aktif' : 'Nonaktif';
        swBadge.className = 'px-2 py-0.5 rounded-md text-[11px] font-extrabold border ' +
          (gamActive ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300' : 'bg-slate-800 border-slate-700 text-slate-400');
      }
      if (swDesc) {
        swDesc.textContent = gamActive
          ? 'Pemain mendapatkan Streak kombo, Buff (Skor 2x, 50:50, Perisai), serta Debuff serangan lawan (Bekukan #1, Acak Opsi, Puting Beliung) saat kuis berlangsung.'
          : 'Mode kuis murni tanpa item Buff, Debuff, sabotase lawan, maupun pelacak Streak. Skor murni dihitung dari ketepatan jawaban dan kecepatan.';
      }
      if (swTrack) {
        swTrack.className = 'w-8 h-4 rounded-full p-0.5 transition-colors inline-flex items-center ' + (gamActive ? 'bg-slate-950/30 justify-end' : 'bg-slate-700 justify-start');
      }
      if (swText) swText.textContent = gamActive ? 'Gamifikasi ON' : 'Gamifikasi OFF';

      var islandBadge = document.getElementById('admin-voyage-island-badge');
      if (islandBadge) islandBadge.textContent = gm === 'voyage' ? (islandCount + ' Pulau (' + effectiveCount + ' soal ÷ 5)') : getGameplayModeLabel(gm);
      var gmNote = document.getElementById('admin-gameplay-gamification-note');
      if (gmNote) {
        if (gm === 'survival') gmNote.textContent = 'Mode Survival Battle Royale: tiap pemain memulai dengan nyawa hati, salah menjawab mengurangi 1 hati, streak 4x memulihkan 1 hati.';
        else if (gm === 'boss_raid') gmNote.textContent = 'Mode Boss Raid Nusantara: seluruh pemain berkolaborasi menjatuhkan Bos lewat jawaban cepat, Blitz, dan kombo Fever.';
        else gmNote.textContent = gamActive
          ? 'Pada mode Berlayar Harta Karun, setiap 5 soal kapal berlayar 3 langkah dan berlabuh di pulau minigame untuk meraih Buff atau Debuff.'
          : 'Mode Berlayar Harta Karun tetap menampilkan peta pelayaran & pulau minigame, namun hadiah hanya berupa bonus poin tanpa Buff/Debuff.';
      }
      var modeStyleMap = {
        classic: 'bg-amber-400 text-slate-950 border-amber-300',
        voyage: 'bg-sky-400 text-slate-950 border-sky-300',
        survival: 'bg-rose-500 text-white border-rose-400',
        boss_raid: 'bg-rose-500 text-white border-amber-400'
      };
      ['classic', 'voyage', 'survival', 'boss_raid'].forEach(function(mKey) {
        var bGm = document.getElementById('btn-gameplay-' + mKey);
        if (bGm) {
          bGm.className = 'px-3.5 py-2.5 rounded-lg text-xs font-bold border cursor-pointer ' +
            (gm === mKey ? modeStyleMap[mKey] : 'bg-[#131C31] text-slate-300 border-[#23304C]');
        }
      });

      var survWrap = document.getElementById('admin-survival-lives-wrap');
      if (survWrap) {
        survWrap.classList.toggle('hidden', gm !== 'survival');
        var curLives = Math.max(1, Math.min(5, Math.round(Number(settings.startingLives) || 3)));
        var lLbl = document.getElementById('admin-survival-lives-label');
        if (lLbl) lLbl.textContent = curLives + ' Hati';
        var lBtns = survWrap.querySelectorAll('[data-lives-val]');
        for (var li = 0; li < lBtns.length; li++) {
          var lv = Number(lBtns[li].getAttribute('data-lives-val'));
          lBtns[li].className = 'flex-1 py-1.5 rounded-lg text-xs font-mono-num font-bold border cursor-pointer ' +
            (curLives === lv ? 'bg-rose-500 text-white border-rose-400' : 'bg-[#131C31] text-slate-300 border-[#23304C]');
        }
      }

      var bossWrap = document.getElementById('admin-boss-preset-wrap');
      if (bossWrap) {
        bossWrap.classList.toggle('hidden', gm !== 'boss_raid');
        var curBoss = settings.bossPresetId || 'naga_basuki';
        ['buto_ijo', 'naga_basuki', 'kraken_jawa'].forEach(function(bk) {
          var bb = document.getElementById('btn-boss-' + bk);
          if (bb) {
            bb.className = 'p-2.5 rounded-lg text-left text-xs font-bold border cursor-pointer ' +
              (curBoss === bk ? 'bg-rose-500 text-white border-rose-400' : 'bg-[#131C31] text-slate-200 border-[#23304C]');
          }
        });
      }

      var hpChk = document.getElementById('setting-host-paced');
      if (hpChk) hpChk.checked = Boolean(settings.hostPaced);
      var wgChk = document.getElementById('setting-wager-enabled');
      if (wgChk) wgChk.checked = Boolean(settings.wagerEnabled);
      var blChk = document.getElementById('setting-blitz-enabled');
      if (blChk) blChk.checked = Boolean(settings.blitzEnabled);
      var fvChk = document.getElementById('setting-fever-enabled');
      if (fvChk) fvChk.checked = settings.feverEnabled !== false;
      var hSel = document.getElementById('setting-hints-per-game');
      if (hSel) hSel.value = String(settings.hintsPerGame !== undefined ? settings.hintsPerGame : 2);

      var isVoy = gm === 'voyage';
      var partCard = document.getElementById('admin-part-card');
      var partNote = document.getElementById('admin-part-scope-note');
      var partDesc = document.getElementById('admin-part-desc');
      if (partCard) partCard.className = 'bg-[#0B1120] border border-[#23304C] rounded-xl p-5 space-y-3 transition-opacity ' + (isVoy ? 'opacity-100' : 'opacity-65');
      if (partNote) partNote.textContent = isVoy ? 'Aktif di Berlayar' : 'Khusus Mode Berlayar';
      if (partDesc) {
        partDesc.textContent = isVoy
          ? 'Atur apakah pelaut boleh memilih bermain Solo atau Tim / Kru di halaman beranda.'
          : 'Saat memakai mode selain Berlayar, seluruh peserta otomatis bermain individu dan pilihan Solo / Tim disembunyikan dari beranda.';
      }
      ['either', 'solo', 'team'].forEach(function(pKey) {
        var b = document.getElementById('btn-part-mode-' + pKey);
        if (b) {
          b.disabled = !isVoy;
          b.className = 'px-3 py-2.5 rounded-lg text-xs font-bold border ' +
            (!isVoy
              ? 'cursor-not-allowed opacity-60 bg-[#131C31] text-slate-400 border-[#23304C]'
              : (pm === pKey ? 'cursor-pointer bg-emerald-400 text-slate-950 border-emerald-300' : 'cursor-pointer bg-[#131C31] text-slate-300 border-[#23304C]'));
        }
      });

      var confList = getConfiguredPowerups();
      var streakOn = !(settings && settings.streakEnabled === false);
      var msOn = !(settings && settings.milestoneDropsEnabled === false);
      var hasDebuffs = confList.some(function(id) { return POWERUPS[id] && POWERUPS[id].kind === 'debuff'; });

      var catTitle = document.getElementById('admin-gamification-catalog-title');
      if (catTitle) catTitle.textContent = 'Pilih Fitur Buff & Debuff (' + confList.length + '/' + ALL_POWERUP_IDS.length + ' Aktif)';
      var streakRule = document.getElementById('admin-gamification-streak-rule');
      var debuffRule = document.getElementById('admin-gamification-debuff-rule');
      var stTarget = getStreakRewardTarget(effectiveCount);
      var dbMs = getDebuffMilestones(effectiveCount);
      if (streakRule) streakRule.textContent = 'Streak: ' + (streakOn ? (stTarget + ' benar') : 'OFF');
      if (debuffRule) debuffRule.textContent = 'Drop Debuff: ' + (msOn && hasDebuffs && dbMs.length ? ('#' + dbMs.join(', #')) : 'Nonaktif');

      var mechRow = document.getElementById('admin-gamification-mechanics-row');
      if (mechRow) mechRow.className = 'grid grid-cols-1 sm:grid-cols-2 gap-2.5 transition-opacity ' + (gamActive ? 'opacity-100' : 'opacity-50');
      var stBtn = document.getElementById('setting-streak-enabled');
      var stTitle = document.getElementById('setting-streak-title');
      var stBadge = document.getElementById('setting-streak-badge');
      if (stTitle) stTitle.textContent = 'Hadiah Streak Benar (' + stTarget + 'x)';
      if (stBtn) {
        stBtn.disabled = !gamActive;
        stBtn.setAttribute('aria-checked', streakOn ? 'true' : 'false');
        stBtn.className = 'p-3 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors ' +
          (!gamActive ? 'cursor-not-allowed bg-[#131C31] border-[#23304C]' : streakOn ? 'cursor-pointer bg-amber-400/10 border-amber-400/35' : 'cursor-pointer bg-[#131C31] border-[#23304C]');
      }
      if (stBadge) {
        stBadge.textContent = streakOn ? 'ON' : 'OFF';
        stBadge.className = 'px-2 py-0.5 rounded text-[11px] font-mono-num font-extrabold shrink-0 ' + (streakOn ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400');
      }
      var msBtn = document.getElementById('setting-milestone-drops-enabled');
      var msDesc = document.getElementById('setting-milestone-desc');
      var msBadge = document.getElementById('setting-milestone-badge');
      if (msDesc) msDesc.textContent = hasDebuffs ? 'Beri Debuff acak di tengah kuis agar persaingan seru.' : 'Aktifkan minimal 1 item Debuff di bawah agar drop berjalan.';
      if (msBtn) {
        msBtn.disabled = !gamActive;
        msBtn.setAttribute('aria-checked', msOn ? 'true' : 'false');
        msBtn.className = 'p-3 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors ' +
          (!gamActive ? 'cursor-not-allowed bg-[#131C31] border-[#23304C]' : msOn ? 'cursor-pointer bg-sky-400/10 border-sky-400/35' : 'cursor-pointer bg-[#131C31] border-[#23304C]');
      }
      if (msBadge) {
        msBadge.textContent = msOn ? 'ON' : 'OFF';
        msBadge.className = 'px-2 py-0.5 rounded text-[11px] font-mono-num font-extrabold shrink-0 ' + (msOn && hasDebuffs ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400');
      }

      var presetMap = {
        all: ALL_POWERUP_IDS,
        buffs: ['DOUBLE_SCORE', 'FIFTY_FIFTY', 'SHIELD'],
        double: ['DOUBLE_SCORE'],
        none: []
      };
      var presetsWrap = document.getElementById('admin-gamification-presets');
      if (presetsWrap) {
        var pBtns = presetsWrap.querySelectorAll('[data-preset]');
        for (var pi = 0; pi < pBtns.length; pi++) {
          var pKey = pBtns[pi].getAttribute('data-preset');
          var targetArr = presetMap[pKey] || [];
          var isMatch = confList.length === targetArr.length && targetArr.every(function(x) { return confList.indexOf(x) !== -1; });
          pBtns[pi].disabled = !gamActive;
          pBtns[pi].className = 'px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ' +
            (!gamActive ? 'cursor-not-allowed opacity-50 bg-[#131C31] text-slate-400 border-[#23304C]' : isMatch ? 'cursor-pointer bg-amber-400 text-slate-950 border-amber-300' : 'cursor-pointer bg-[#131C31] hover:bg-slate-800 text-slate-200 border-[#23304C]');
        }
      }

      var catGrid = document.getElementById('admin-gamification-catalog-grid');
      if (catGrid) {
        var voy = isVoyageGameplay();
        catGrid.className = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 transition-opacity ' + (gamActive ? 'opacity-100' : 'opacity-50');
        catGrid.innerHTML = ALL_POWERUP_IDS.map(function(key) {
          var item = getPowerupDisplaySpec(key);
          var isBuff = item.kind === 'buff';
          var isItemOn = confList.indexOf(key) !== -1;
          var cardCls = !gamActive
            ? 'cursor-not-allowed bg-[#131C31] border-[#23304C]'
            : isItemOn
              ? (isBuff ? 'cursor-pointer bg-[#131C31] border-emerald-400/50 hover:border-emerald-300' : 'cursor-pointer bg-[#131C31] border-rose-400/50 hover:border-rose-300')
              : 'cursor-pointer bg-[#0B1120] border-[#23304C] opacity-60 hover:opacity-85';
          return '<button type="button" ' + (!gamActive ? 'disabled ' : '') + 'aria-pressed="' + (isItemOn ? 'true' : 'false') + '" onclick="adminTogglePowerupItem(\'' + key + '\')" class="rounded-xl p-3.5 border text-left flex items-start justify-between gap-2.5 transition-all ' + cardCls + '">' +
            '<div class="flex items-start gap-3 min-w-0">' +
              '<div class="w-8 h-8 rounded-lg bg-[#0B1120] border border-[#23304C] flex items-center justify-center shrink-0">' + getPowerupSvgHtml(key, 'w-4 h-4') + '</div>' +
              '<div class="min-w-0">' +
                '<div class="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs font-bold text-white"><span>' + escapeHtml(item.name) + '</span><span class="text-slate-500">·</span><span class="' + (isBuff ? 'text-emerald-400' : 'text-rose-400') + '">' + (isBuff ? (voy ? 'Buff Kapal' : 'Buff') : (voy ? 'Debuff Bajak Laut' : 'Debuff')) + '</span></div>' +
                '<p class="text-[11px] text-slate-400 mt-1 leading-snug">' + escapeHtml(item.desc) + '</p>' +
              '</div>' +
            '</div>' +
            '<span class="px-2 py-0.5 rounded text-[10px] font-mono-num font-extrabold shrink-0 ' + (isItemOn ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400') + '">' + (isItemOn ? 'ON' : 'OFF') + '</span>' +
          '</button>';
        }).join('');
      }
    }

    function adminTogglePowerupItem(id) {
      if (!isGamificationActive()) return;
      playPopClickFx();
      var cur = getConfiguredPowerups();
      var nextList;
      if (cur.indexOf(id) !== -1) {
        nextList = cur.filter(function(x) { return x !== id; });
      } else {
        nextList = ALL_POWERUP_IDS.filter(function(x) { return x === id || cur.indexOf(x) !== -1; });
      }
      saveAndSyncSettings(Object.assign({}, settings, { enabledPowerups: nextList }));
      renderAdminGamificationControls();
      renderAdminSettingsControls();
      var toggledName = getPowerupDisplaySpec(id).name;
      showToast(nextList.indexOf(id) !== -1 ? (toggledName + ' dinyalakan.') : (toggledName + ' dimatikan.'));
    }

    function adminApplyPowerupPreset(preset) {
      if (!isGamificationActive()) return;
      playPopClickFx();
      var list = ALL_POWERUP_IDS.slice();
      var msg = 'Semua 6 item Buff & Debuff diaktifkan.';
      if (preset === 'buffs') {
        list = ['DOUBLE_SCORE', 'FIFTY_FIFTY', 'SHIELD'];
        msg = 'Hanya item Buff (Skor 2x, 50:50, Perisai) yang diaktifkan.';
      } else if (preset === 'double') {
        list = ['DOUBLE_SCORE'];
        msg = 'Hanya Buff Skor 2x yang dinyalakan.';
      } else if (preset === 'none') {
        list = [];
        msg = 'Semua item Buff & Debuff dimatikan.';
      }
      saveAndSyncSettings(Object.assign({}, settings, { enabledPowerups: list }));
      renderAdminGamificationControls();
      renderAdminSettingsControls();
      showToast(msg);
    }

    function adminToggleGamificationMechanic(key) {
      if (!isGamificationActive()) return;
      playPopClickFx();
      var curVal = !(settings && settings[key] === false);
      var patch = {};
      patch[key] = !curVal;
      saveAndSyncSettings(Object.assign({}, settings, patch));
      renderAdminGamificationControls();
      showToast(key === 'streakEnabled'
        ? (!curVal ? 'Hadiah Streak jawaban benar diaktifkan.' : 'Hadiah Streak jawaban benar dimatikan.')
        : (!curVal ? 'Drop Debuff otomatis diaktifkan.' : 'Drop Debuff otomatis dimatikan.'));
    }

    function renderAdminSettingsControls() {
      var durMins = Number(settings.quizDurationMinutes) || 0;
      var effectiveCount = (Number(settings.questionLimit) > 0 && Number(settings.questionLimit) < questions.length) ? Number(settings.questionLimit) : questions.length;
      var islandCount = buildVoyageCheckpoints(effectiveCount).length;

      var timerBadge = document.getElementById('admin-timer-mode-badge');
      if (timerBadge) timerBadge.textContent = durMins > 0 ? (durMins + ' Menit Global') : 'Per-Soal';
      var durInp = document.getElementById('setting-quiz-duration');
      if (durInp) durInp.value = String(durMins);
      var liveLbChk = document.getElementById('setting-show-live-lb');
      if (liveLbChk) liveLbChk.checked = Boolean(settings.showLiveLeaderboardToPlayers);

      var replayChk = document.getElementById('setting-allow-replay');
      if (replayChk) replayChk.checked = Boolean(settings.allowReplay);
      var shufQChk = document.getElementById('setting-shuffle-questions');
      if (shufQChk) shufQChk.checked = Boolean(settings.shuffleQuestions);
      var shufOChk = document.getElementById('setting-shuffle-options');
      if (shufOChk) shufOChk.checked = Boolean(settings.shuffleOptions);
      var compChk = document.getElementById('setting-compact-mode');
      if (compChk) compChk.checked = Boolean(settings.compactMode);
      var qLimInp = document.getElementById('setting-question-limit');
      if (qLimInp) qLimInp.value = String(settings.questionLimit || 0);
      var limHint = document.getElementById('setting-limit-hint');
      if (limHint) limHint.textContent = 'Isi 0 untuk memakai semua (' + questions.length + ') soal.';
      var pinInp = document.getElementById('admin-change-pin-input');
      if (pinInp) pinInp.value = settings.adminPin || '6767';

      var sumRoom = document.getElementById('admin-summary-room');
      var sumGam = document.getElementById('admin-summary-gamification');
      var sumPlay = document.getElementById('admin-summary-gameplay');
      var sumTimer = document.getElementById('admin-summary-timer');
      var sumDisp = document.getElementById('admin-summary-display');
      if (sumRoom) sumRoom.textContent = activeRoomCode ? ('#' + activeRoomCode) : 'UMUM';
      if (sumGam) {
        var gActive = isGamificationActive();
        var gCount = getEnabledPowerups().length;
        sumGam.textContent = gActive ? ('Aktif (' + gCount + '/' + ALL_POWERUP_IDS.length + ' item)') : 'Nonaktif';
        sumGam.className = 'font-mono-num font-bold ' + (gActive ? 'text-emerald-400' : 'text-slate-400');
      }
      if (sumPlay) {
        var gmSum = normalizeGameplayMode(settings.gameplayMode);
        sumPlay.textContent = gmSum === 'voyage' ? ('Berlayar (' + islandCount + ' Pulau)') : getGameplayModeLabel(gmSum);
      }
      if (sumTimer) sumTimer.textContent = durMins > 0 ? ('Global ' + durMins + ' Menit') : 'Per-Soal';
      if (sumDisp) sumDisp.textContent = effectiveCount + ' Soal · ' + (settings.compactMode ? 'Ringkas' : 'Normal');
    }

    function adminToggleGamification() {
      playPopClickFx();
      var nextVal = !isGamificationActive();
      var next = Object.assign({}, settings, { gamificationEnabled: nextVal });
      saveAndSyncSettings(next);
      renderAdminGamificationControls();
      renderAdminSettingsControls();
      showToast(nextVal ? 'Fitur Gamifikasi (Buff, Debuff & Streak) diaktifkan!' : 'Fitur Gamifikasi dimatikan (mode kuis murni).');
    }

    function switchAdminLbTab(tab) {
      playPopClickFx();
      adminLbTab = tab === 'team' ? 'team' : 'individual';
      renderAdminLiveLeaderboard();
    }
    function renderAdminLiveLeaderboard() {
      var listEl = document.getElementById('admin-live-lb-list');
      var indBtn = document.getElementById('admin-lb-tab-ind');
      var teamBtn = document.getElementById('admin-lb-tab-team');
      if (!listEl) return;
      var merged = mergeLiveAndFinishedLeaderboard(cloudLeaderboard, activePlayers, questions.length);
      var teams = aggregateTeamLeaderboard(merged);
      if (indBtn && teamBtn) {
        indBtn.textContent = 'Individu (' + merged.length + ')';
        teamBtn.textContent = 'Tim (' + teams.length + ')';
        indBtn.className = 'px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ' + (adminLbTab === 'individual' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white');
        teamBtn.className = 'px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ' + (adminLbTab === 'team' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white');
      }
      if (adminLbTab === 'individual') {
        listEl.innerHTML = merged.length === 0
          ? '<p class="text-xs text-slate-500 py-4 text-center">Belum ada data skor live maupun selesai.</p>'
          : merged.map(function(r, i) {
              return '<div class="flex items-center justify-between gap-2 bg-[#131C31] border border-[#23304C] rounded-lg px-3 py-1.5 text-xs">' +
                '<div class="min-w-0 flex items-center gap-2"><span class="font-mono-num font-bold text-slate-300">#' + (i + 1) + '</span>' +
                '<span class="font-bold text-white truncate">' + escapeHtml(r.name) + '</span>' +
                (r.teamName ? ('<span class="text-[10px] text-sky-300 truncate">(' + escapeHtml(r.teamName) + ')</span>') : '') + '</div>' +
                '<div class="flex items-center gap-2 shrink-0"><span class="text-[10px] ' + (r.status === 'finished' ? 'text-emerald-400' : 'text-amber-300') + '">' + (r.status === 'finished' ? 'Selesai' : ('Soal ' + r.currentQuestion)) + '</span><span class="font-mono-num font-extrabold text-amber-400">' + r.score + '</span></div></div>';
            }).join('');
      } else {
        listEl.innerHTML = teams.length === 0
          ? '<p class="text-xs text-slate-500 py-4 text-center">Belum ada data tim.</p>'
          : teams.map(function(t, i) {
              return '<div class="flex items-center justify-between gap-2 bg-[#131C31] border border-[#23304C] rounded-lg px-3 py-1.5 text-xs">' +
                '<div class="min-w-0"><div class="font-bold text-white truncate">#' + (i + 1) + ' · ' + escapeHtml(t.teamName) + '</div>' +
                '<div class="text-[10px] text-slate-400 truncate">' + t.memberCount + ' anggota</div></div>' +
                '<span class="font-mono-num font-extrabold text-amber-400 shrink-0">' + t.totalScore + '</span></div>';
            }).join('');
      }
    }

    function saveAndSyncSettings(next) {
      settings = next;
      safeSetStorage(getSettingsKey(), JSON.stringify(next));
      if (window.saveQuizSettingsToCloud) window.saveQuizSettingsToCloud(next);
      updateLobbyUI();
    }
    function adminToggleSetting(key, checked) {
      playPopClickFx();
      var next = Object.assign({}, settings);
      next[key] = Boolean(checked);
      saveAndSyncSettings(next);
      renderAdminSessionControls();
    }
    function adminSetGameplayMode(mode) {
      playPopClickFx();
      var cleanMode = normalizeGameplayMode(mode);
      var next = Object.assign({}, settings, { gameplayMode: cleanMode });
      saveAndSyncSettings(next);
      renderAdminGamificationControls();
      renderAdminSettingsControls();
      showToast('Mode ' + getGameplayModeLabel(cleanMode) + ' diaktifkan!');
    }
    function adminSetStartingLives(val) {
      playPopClickFx();
      var clean = Math.max(1, Math.min(5, Math.round(Number(val) || 3)));
      var next = Object.assign({}, settings, { startingLives: clean });
      saveAndSyncSettings(next);
      renderAdminGamificationControls();
      showToast('Nyawa Survival diatur ke ' + clean + ' hati.');
    }
    function adminSetBossPreset(presetId) {
      playPopClickFx();
      var clean = BOSS_PRESETS[presetId] ? presetId : 'naga_basuki';
      var next = Object.assign({}, settings, { bossPresetId: clean });
      saveAndSyncSettings(next);
      renderAdminGamificationControls();
      showToast('Bos Raid dipilih: ' + BOSS_PRESETS[clean].name + '!');
    }
    function adminSetHintsPerGame(val) {
      playPopClickFx();
      var clean = Math.max(0, Math.min(5, Math.round(Number(val) || 0)));
      var next = Object.assign({}, settings, { hintsPerGame: clean });
      saveAndSyncSettings(next);
      showToast(clean > 0 ? ('Kuota petunjuk diatur ke ' + clean + ' per sesi.') : 'Tombol petunjuk dinonaktifkan.');
    }
    function adminRevealHostQuestion() {
      playPopClickFx();
      if (!adminRoomConfirmed || currentSessionMode !== 'live_started') return;
      var curIdx = Number(currentSessionState && currentSessionState.syncQuestionIndex) || 0;
      var nextState = Object.assign({}, currentSessionState, {
        mode: 'live_started',
        runId: currentLiveRunId,
        syncQuestionIndex: curIdx,
        syncPhase: 'reveal',
        updatedAt: Date.now()
      });
      currentSessionState = nextState;
      if (window.saveSessionStateToCloud) window.saveSessionStateToCloud(nextState);
      renderAdminSessionControls();
      showToast('Pembahasan Soal #' + (curIdx + 1) + ' dibuka untuk seluruh peserta.');
    }
    function adminAdvanceHostQuestion() {
      playPopClickFx();
      if (!adminRoomConfirmed || currentSessionMode !== 'live_started') return;
      var curIdx = Number(currentSessionState && currentSessionState.syncQuestionIndex) || 0;
      var nextIdx = curIdx + 1;
      var effCount = (Number(settings.questionLimit) > 0 && Number(settings.questionLimit) < questions.length) ? Number(settings.questionLimit) : questions.length;
      if (nextIdx >= effCount) {
        adminEndSession();
        return;
      }
      var nextState = Object.assign({}, currentSessionState, {
        mode: 'live_started',
        runId: currentLiveRunId,
        syncQuestionIndex: nextIdx,
        syncPhase: 'question',
        updatedAt: Date.now()
      });
      currentSessionState = nextState;
      if (window.saveSessionStateToCloud) window.saveSessionStateToCloud(nextState);
      renderAdminSessionControls();
      showToast('Melanjutkan seluruh peserta ke Soal #' + (nextIdx + 1) + '!');
    }
    function adminSetParticipationMode(mode) {
      playPopClickFx();
      var next = Object.assign({}, settings, { participationMode: mode });
      saveAndSyncSettings(next);
      showToast('Mode kepesertaan diatur ke: ' + mode.toUpperCase());
    }
    function adminSetDurationMinutes(mins) {
      playPopClickFx();
      var clean = Math.max(0, Math.min(180, Math.floor(Number(mins) || 0)));
      var inp = document.getElementById('setting-quiz-duration');
      if (inp) inp.value = String(clean);
      var step2Inp = document.getElementById('admin-step2-quiz-duration');
      if (step2Inp) step2Inp.value = String(clean);
      var next = Object.assign({}, settings, { quizDurationMinutes: clean });
      saveAndSyncSettings(next);
      if (currentSessionMode === 'free' || currentSessionMode === 'live_started') {
        var anchor = (currentSessionState && currentSessionState.startedAt) ? currentSessionState.startedAt : Date.now();
        var updatedSession = Object.assign({}, currentSessionState, {
          mode: currentSessionMode,
          runId: currentLiveRunId,
          durationMinutes: clean,
          updatedAt: Date.now()
        });
        if (clean > 0) updatedSession.endsAt = anchor + clean * 60000;
        else delete updatedSession.endsAt;
        currentSessionState = updatedSession;
        if (window.saveSessionStateToCloud) window.saveSessionStateToCloud(updatedSession);
        ensureSessionCountdownInterval();
      }
      showToast(clean > 0 ? ('Timer sesi kuis diatur ke ' + clean + ' menit (dihitung saat Admin tekan Mulai).') : 'Timer kembali ke mode Per-Soal.');
    }
    function adminApplyDurationCustom() {
      var val = document.getElementById('setting-quiz-duration').value;
      adminSetDurationMinutes(val);
    }
    function adminApplyStep2DurationCustom() {
      var val = document.getElementById('admin-step2-quiz-duration').value;
      adminSetDurationMinutes(val);
    }
    function adminApplyQuestionLimit() {
      playPopClickFx();
      var val = Math.max(0, Math.floor(Number(document.getElementById('setting-question-limit').value) || 0));
      document.getElementById('setting-question-limit').value = String(val);
      var next = Object.assign({}, settings, { questionLimit: val });
      saveAndSyncSettings(next);
      showToast('Batas jumlah soal disimpan.');
    }
    function onAdminRoomInputChange() {
      updateAdminRoomStepUI();
    }
    function generateAdminRoomCode() {
      playPopClickFx();
      var alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      var suffix = '';
      for (var i = 0; i < 4; i++) suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
      var generated = sanitizeRoomCode('RUANG-' + suffix);
      var inp = document.getElementById('admin-room-input');
      if (inp) inp.value = generated;
      updateAdminRoomStepUI();
      showToast('Kode acak #' + generated + ' dibuat — ubah bila perlu, lalu klik Konfirmasi Ruang.');
    }
    function adminConfirmRoomStep() {
      playPopClickFx();
      var inp = document.getElementById('admin-room-input');
      var raw = inp ? inp.value : '';
      var clean = sanitizeRoomCode(raw);
      if (inp) inp.value = clean;
      adminRoomConfirmed = true;
      if (clean !== activeRoomCode) {
        switchRoomScope(clean);
      } else {
        renderAdminSessionControls();
      }
      showToast(clean ? ('Ruang #' + clean + ' dikonfirmasi! Sekarang kamu bisa mengatur Mode Pelaksanaan.') : 'Ruang Utama (Umum) dikonfirmasi! Sekarang kamu bisa mengatur Mode Pelaksanaan.');
    }
    function adminCopyRoomLink() {
      playPopClickFx();
      var clean = sanitizeRoomCode(document.getElementById('admin-room-input').value);
      try {
        var u = new URL(window.location.href);
        if (clean) u.searchParams.set('room', clean); else u.searchParams.delete('room');
        navigator.clipboard.writeText(u.toString()).then(function() { showToast('Tautan undangan ruangan berhasil disalin!'); });
      } catch (e) { showToast('Gunakan parameter ?room=KODE di URL.'); }
    }
    function adminSaveNewPin() {
      playPopClickFx();
      var val = (document.getElementById('admin-change-pin-input').value || '').trim();
      if (val.length < 4 || val.length > 10) { showToast('PIN Admin harus 4–10 karakter.'); return; }
      var next = Object.assign({}, settings, { adminPin: val });
      saveAndSyncSettings(next);
      showToast('PIN Admin berhasil diperbarui & disimpan ke Cloud!');
    }

    function adminEndSession() {
      playPopClickFx();
      if (!adminRoomConfirmed) { showToast('Konfirmasi Kode Ruangan di Langkah 1 terlebih dahulu.'); return; }
      var now = Date.now();
      var endedState = Object.assign({}, currentSessionState, {
        mode: 'ended',
        runId: currentLiveRunId,
        endedAt: now,
        updatedAt: now
      });
      currentSessionMode = 'ended';
      currentSessionState = endedState;
      clearInterval(sessionCountdownInterval);
      archiveCurrentClassToGallery();
      if (window.saveSessionStateToCloud) window.saveSessionStateToCloud(endedState);
      updateLobbyUI();
      showToast('Sesi kuis diakhiri Admin! Hasil peserta dikumpulkan dan diarsipkan ke Galeri Kelas.');
    }
    function adminSetSessionMode(newMode) {
      playPopClickFx();
      if (!adminRoomConfirmed) { showToast('Konfirmasi Kode Ruangan di Langkah 1 terlebih dahulu.'); return; }
      if (newMode === 'ended') { adminEndSession(); return; }
      if (currentSessionMode === 'ended') { showToast('Sesi sudah diakhiri. Klik Reset Mode terlebih dahulu untuk membuka sesi baru.'); return; }
      var flags = getSessionLockFlags();
      if (isFreeSessionMode(newMode) && flags.isFreeLockedOut) { showToast('Mode Bebas terkunci karena sesi Live sudah berjalan!'); return; }
      if (isLiveSessionMode(newMode) && flags.isLiveLockedOut) { showToast('Mode Live terkunci karena sudah ada peserta mengerjakan di Mode Bebas!'); return; }
      var now = Date.now();
      if (newMode === 'live_started') currentLiveRunId = 'LIVE-' + now;
      else if (newMode === 'free') currentLiveRunId = 'FREE-' + now;
      var payload = (newMode === 'free' || newMode === 'live_started')
        ? createStartedSessionState(newMode, currentLiveRunId, settings.quizDurationMinutes, now)
        : { mode: newMode, runId: currentLiveRunId, updatedAt: now };
      currentSessionMode = newMode;
      currentSessionState = payload;
      ensureSessionCountdownInterval();
      if (window.saveSessionStateToCloud) window.saveSessionStateToCloud(payload);
      updateLobbyUI();
      var msgs = {
        free_waiting: 'Mode Bebas dipilih! Atur konfigurasi lalu klik Mulai Mode Bebas agar peserta dapat bermain.',
        free: Number(settings.quizDurationMinutes) > 0 ? ('Mode Bebas DIMULAI (' + settings.quizDurationMinutes + ' menit)!') : 'Mode Bebas DIMULAI! Seluruh peserta kini dapat mengerjakan kuis.',
        live_waiting: 'Mode Live dipilih! Ruang tunggu dibuka — klik Mulai Live Sekarang untuk memulai serentak.',
        live_started: Number(settings.quizDurationMinutes) > 0 ? ('Kuis Live DIMULAI serentak (' + settings.quizDurationMinutes + ' menit)!') : 'Kuis Live DIMULAI serentak!'
      };
      showToast(msgs[newMode] || 'Mode diperbarui.');
    }
    function adminStartConfiguredMode() {
      if (currentSessionMode === 'free_waiting') adminSetSessionMode('free');
      else if (currentSessionMode === 'live_waiting') adminSetSessionMode('live_started');
    }
    function adminResetSessionMode() {
      playPopClickFx();
      if (!adminRoomConfirmed) { showToast('Konfirmasi Kode Ruangan di Langkah 1 terlebih dahulu.'); return; }
      var chk = document.getElementById('reset-mode-clear-lb-checkbox');
      if (chk) chk.checked = true;
      var modal = document.getElementById('modal-confirm-reset-mode');
      if (modal) modal.classList.remove('hidden');
    }
    function closeResetModeConfirmModal() {
      var modal = document.getElementById('modal-confirm-reset-mode');
      if (modal) modal.classList.add('hidden');
    }
    function confirmResetModeAction() {
      playPopClickFx();
      var chk = document.getElementById('reset-mode-clear-lb-checkbox');
      var alsoClearLb = chk ? Boolean(chk.checked) : true;
      closeResetModeConfirmModal();
      if (cloudLeaderboard.length > 0) archiveCurrentClassToGallery();
      currentSessionMode = 'unconfigured';
      currentLiveRunId = 'reset-' + Date.now();
      currentSessionState = { mode: 'unconfigured', runId: currentLiveRunId, updatedAt: Date.now() };
      autoFinishTriggered = false;
      clearInterval(sessionCountdownInterval);
      if (window.saveSessionStateToCloud) window.saveSessionStateToCloud(currentSessionState);
      if (window.clearActiveSessionPlayersCloud) window.clearActiveSessionPlayersCloud();
      if (alsoClearLb) {
        cloudLeaderboard = [];
        mySavedRecord = null;
        hasPlayedThisDevice = false;
        safeRemoveStorage(getCompletedRecordKey());
        if (window.resetCloudLeaderboard) window.resetCloudLeaderboard();
        renderAdminStats();
        renderAdminLiveLeaderboard();
      }
      updateLobbyUI();
      showToast(alsoClearLb ? 'Mode sesi dan leaderboard berhasil direset ke Menunggu Admin.' : 'Mode sesi dikembalikan ke Menunggu Admin (leaderboard tetap dipertahankan).');
    }

    function openConfirmActionModal(title, desc, cb) {
      pendingConfirmCallback = cb;
      document.getElementById('confirm-action-title').textContent = title;
      document.getElementById('confirm-action-desc').textContent = desc;
      document.getElementById('modal-confirm-action').classList.remove('hidden');
    }
    function closeConfirmActionModal() {
      pendingConfirmCallback = null;
      document.getElementById('modal-confirm-action').classList.add('hidden');
    }
    function executeConfirmAction() {
      var cb = pendingConfirmCallback;
      closeConfirmActionModal();
      if (cb) cb();
    }

    function askResetDefaultQuestions() {
      playPopClickFx();
      openConfirmActionModal('Muat Ulang 30 Soal Default?', 'Bank soal saat ini akan diganti dengan 30 soal bawaan.', function() {
        syncQuestionsToStorageAndCloud(DEFAULT_QUESTIONS_DATA.slice());
        showToast('30 soal default berhasil dimuat ulang!');
      });
    }

    // ==================== QR CODE SVG & PROJECTOR MODE ====================
    var QR_GF_EXP = [];
    var QR_GF_LOG = [];
    (function initQrGalois() {
      var x = 1;
      for (var i = 0; i < 255; i++) {
        QR_GF_EXP[i] = x;
        QR_GF_LOG[x] = i;
        x = x << 1;
        if (x & 0x100) x ^= 0x11d;
      }
      for (var j = 255; j < 512; j++) QR_GF_EXP[j] = QR_GF_EXP[j - 255];
    })();
    function qrGfMul(a, b) {
      if (a === 0 || b === 0) return 0;
      return QR_GF_EXP[QR_GF_LOG[a] + QR_GF_LOG[b]];
    }
    function qrComputeEc(data, ecCount) {
      var poly = [1];
      for (var i = 0; i < ecCount; i++) {
        var nxt = new Array(poly.length + 1);
        for (var z = 0; z < nxt.length; z++) nxt[z] = 0;
        var f = QR_GF_EXP[i];
        for (var j = 0; j < poly.length; j++) {
          nxt[j] ^= poly[j];
          nxt[j + 1] ^= qrGfMul(poly[j], f);
        }
        poly = nxt;
      }
      var res = new Array(data.length + ecCount);
      for (var k = 0; k < res.length; k++) res[k] = k < data.length ? data[k] : 0;
      for (var d = 0; d < data.length; d++) {
        var coef = res[d];
        if (coef !== 0) {
          for (var g = 0; g < poly.length; g++) res[d + g] ^= qrGfMul(poly[g], coef);
        }
      }
      return res.slice(data.length);
    }
    var QR_SPECS_L = [
      { v: 1, s: 21, dc: 19, ec: 7, b: 1, al: [] },
      { v: 2, s: 25, dc: 34, ec: 10, b: 1, al: [6, 18] },
      { v: 3, s: 29, dc: 55, ec: 15, b: 1, al: [6, 22] },
      { v: 4, s: 33, dc: 80, ec: 20, b: 1, al: [6, 26] },
      { v: 5, s: 37, dc: 108, ec: 26, b: 1, al: [6, 30] },
      { v: 6, s: 41, dc: 136, ec: 18, b: 2, al: [6, 34] },
      { v: 7, s: 45, dc: 156, ec: 20, b: 2, al: [6, 22, 38] }
    ];
    function generateQrMatrix(text) {
      var encStr = unescape(encodeURIComponent(text || 'https://kuis'));
      var bytes = [];
      for (var i = 0; i < encStr.length; i++) bytes.push(encStr.charCodeAt(i));
      var spec = QR_SPECS_L[QR_SPECS_L.length - 1];
      for (var si = 0; si < QR_SPECS_L.length; si++) {
        if (12 + bytes.length * 8 <= QR_SPECS_L[si].dc * 8) { spec = QR_SPECS_L[si]; break; }
      }
      var clip = bytes.slice(0, Math.max(0, spec.dc - 2));
      var bits = [];
      function pushB(val, cnt) { for (var bi = cnt - 1; bi >= 0; bi--) bits.push((val >>> bi) & 1); }
      pushB(4, 4); pushB(clip.length, 8);
      for (var ci = 0; ci < clip.length; ci++) pushB(clip[ci], 8);
      var term = Math.min(4, spec.dc * 8 - bits.length);
      for (var ti = 0; ti < term; ti++) bits.push(0);
      while (bits.length % 8 !== 0) bits.push(0);
      var dataCw = [];
      for (var wi = 0; wi < bits.length; wi += 8) {
        var v = 0; for (var b8 = 0; b8 < 8; b8++) v = (v << 1) | bits[wi + b8];
        dataCw.push(v);
      }
      var padTog = true;
      while (dataCw.length < spec.dc) { dataCw.push(padTog ? 0xec : 0x11); padTog = !padTog; }
      var bSize = Math.floor(dataCw.length / spec.b);
      var dBlks = []; var eBlks = [];
      for (var bl = 0; bl < spec.b; bl++) {
        var chk = dataCw.slice(bl * bSize, (bl + 1) * bSize);
        dBlks.push(chk); eBlks.push(qrComputeEc(chk, spec.ec));
      }
      var finalCw = [];
      for (var i1 = 0; i1 < bSize; i1++) { for (var b1 = 0; b1 < spec.b; b1++) finalCw.push(dBlks[b1][i1]); }
      for (var i2 = 0; i2 < spec.ec; i2++) { for (var b2 = 0; b2 < spec.b; b2++) finalCw.push(eBlks[b2][i2]); }

      var n = spec.s;
      var mods = []; var fn = [];
      for (var r = 0; r < n; r++) {
        mods[r] = []; fn[r] = [];
        for (var c = 0; c < n; c++) { mods[r][c] = false; fn[r][c] = false; }
      }
      function finder(top, left) {
        for (var fr = -1; fr <= 7; fr++) {
          for (var fc = -1; fc <= 7; fc++) {
            var rr = top + fr; var cc = left + fc;
            if (rr < 0 || rr >= n || cc < 0 || cc >= n) continue;
            var outB = fr === -1 || fr === 7 || fc === -1 || fc === 7;
            var outer = fr === 0 || fr === 6 || fc === 0 || fc === 6;
            var inner = fr >= 2 && fr <= 4 && fc >= 2 && fc <= 4;
            mods[rr][cc] = !outB && (outer || inner); fn[rr][cc] = true;
          }
        }
      }
      finder(0, 0); finder(0, n - 7); finder(n - 7, 0);
      for (var ti2 = 8; ti2 < n - 8; ti2++) {
        mods[6][ti2] = ti2 % 2 === 0; mods[ti2][6] = ti2 % 2 === 0;
        fn[6][ti2] = true; fn[ti2][6] = true;
      }
      for (var ar = 0; ar < spec.al.length; ar++) {
        for (var ac = 0; ac < spec.al.length; ac++) {
          var cr = spec.al[ar]; var cc2 = spec.al[ac];
          if ((cr === 6 && cc2 === 6) || (cr === 6 && cc2 === n - 7) || (cr === n - 7 && cc2 === 6)) continue;
          for (var dr = -2; dr <= 2; dr++) {
            for (var dc2 = -2; dc2 <= 2; dc2++) {
              mods[cr + dr][cc2 + dc2] = Math.max(Math.abs(dr), Math.abs(dc2)) !== 1;
              fn[cr + dr][cc2 + dc2] = true;
            }
          }
        }
      }
      function fmtBits(mask) {
        var d = (1 << 3) | (mask & 7);
        var rem = d << 10; var poly = 1335;
        for (var fi = 14; fi >= 10; fi--) { if ((rem >>> fi) & 1) rem ^= poly << (fi - 10); }
        return ((d << 10) | rem) ^ 21522;
      }
      function writeFmt(mat, mask) {
        var fb = fmtBits(mask);
        for (var fi2 = 0; fi2 < 15; fi2++) {
          var bt = ((fb >>> fi2) & 1) === 1;
          var vr = fi2 < 6 ? fi2 : fi2 < 8 ? fi2 + 1 : n - 15 + fi2;
          mat[vr][8] = bt; fn[vr][8] = true;
          var hc = fi2 < 8 ? n - 1 - fi2 : fi2 < 9 ? 15 - fi2 : 14 - fi2;
          mat[8][hc] = bt; fn[8][hc] = true;
        }
        mat[n - 8][8] = true; fn[n - 8][8] = true;
      }
      writeFmt(mods, 0);
      if (spec.v >= 7) {
        for (var vi = 0; vi < 18; vi++) {
          var vb = ((0x07c94 >>> vi) & 1) === 1;
          var va = Math.floor(vi / 3); var vbb = n - 11 + (vi % 3);
          mods[va][vbb] = vb; mods[vbb][va] = vb; fn[va][vbb] = true; fn[vbb][va] = true;
        }
      }
      var allB = [];
      for (var fi3 = 0; fi3 < finalCw.length; fi3++) {
        for (var bi2 = 7; bi2 >= 0; bi2--) allB.push((finalCw[fi3] >>> bi2) & 1);
      }
      var idxB = 0; var up = true;
      for (var right = n - 1; right >= 1; right -= 2) {
        if (right === 6) right = 5;
        for (var vert = 0; vert < n; vert++) {
          var rr2 = up ? n - 1 - vert : vert;
          for (var lr = 0; lr < 2; lr++) {
            var cc3 = right - lr;
            if (!fn[rr2][cc3]) { mods[rr2][cc3] = idxB < allB.length ? allB[idxB] === 1 : false; idxB++; }
          }
        }
        up = !up;
      }
      function mCond(m, r2, c2) {
        if (m === 0) return (r2 + c2) % 2 === 0;
        if (m === 1) return r2 % 2 === 0;
        if (m === 2) return c2 % 3 === 0;
        if (m === 3) return (r2 + c2) % 3 === 0;
        if (m === 4) return (Math.floor(r2 / 2) + Math.floor(c2 / 3)) % 2 === 0;
        if (m === 5) return ((r2 * c2) % 2) + ((r2 * c2) % 3) === 0;
        if (m === 6) return (((r2 * c2) % 2) + ((r2 * c2) % 3)) % 2 === 0;
        return (((r2 + c2) % 2) + ((r2 * c2) % 3)) % 2 === 0;
      }
      function penalty(mat) {
        var p = 0;
        for (var pr = 0; pr < n; pr++) {
          var rc = mat[pr][0]; var rl = 1;
          for (var pc = 1; pc < n; pc++) {
            if (mat[pr][pc] === rc) rl++;
            else { if (rl >= 5) p += 3 + (rl - 5); rc = mat[pr][pc]; rl = 1; }
          }
          if (rl >= 5) p += 3 + (rl - 5);
        }
        for (var pc2 = 0; pc2 < n; pc2++) {
          var cc4 = mat[0][pc2]; var cl = 1;
          for (var pr2 = 1; pr2 < n; pr2++) {
            if (mat[pr2][pc2] === cc4) cl++;
            else { if (cl >= 5) p += 3 + (cl - 5); cc4 = mat[pr2][pc2]; cl = 1; }
          }
          if (cl >= 5) p += 3 + (cl - 5);
        }
        for (var pr3 = 0; pr3 < n - 1; pr3++) {
          for (var pc3 = 0; pc3 < n - 1; pc3++) {
            var vv = mat[pr3][pc3];
            if (mat[pr3][pc3 + 1] === vv && mat[pr3 + 1][pc3] === vv && mat[pr3 + 1][pc3 + 1] === vv) p += 3;
          }
        }
        return p;
      }
      var bestMat = mods; var bestPen = Infinity;
      for (var mask = 0; mask < 8; mask++) {
        var cand = [];
        for (var mr = 0; mr < n; mr++) {
          cand[mr] = [];
          for (var mc = 0; mc < n; mc++) {
            cand[mr][mc] = fn[mr][mc] ? mods[mr][mc] : (mCond(mask, mr, mc) ? !mods[mr][mc] : mods[mr][mc]);
          }
        }
        writeFmt(cand, mask);
        var pen = penalty(cand);
        if (pen < bestPen) { bestPen = pen; bestMat = cand; }
      }
      return bestMat;
    }
    function buildQrSvgHtml(text, px) {
      var mat = generateQrMatrix(text);
      var size = mat.length;
      var parts = [];
      for (var r = 0; r < size; r++) {
        for (var c = 0; c < size; c++) {
          if (mat[r][c]) parts.push('M' + c + ',' + r + 'h1v1h-1z');
        }
      }
      var sz = px || 196;
      return '<svg viewBox="-2 -2 ' + (size + 4) + ' ' + (size + 4) + '" width="' + sz + '" height="' + sz + '" role="img" aria-label="QR Code undangan ruang" shape-rendering="crispEdges">' +
        '<rect x="-2" y="-2" width="' + (size + 4) + '" height="' + (size + 4) + '" fill="#FFFFFF" rx="2"/>' +
        '<path d="' + parts.join('') + '" fill="#0B1120"/>' +
      '</svg>';
    }
    function getRoomInviteUrl() {
      var base = (typeof window !== 'undefined' && window.location) ? window.location.href.split('?')[0].split('#')[0] : '';
      return activeRoomCode ? (base + '?room=' + encodeURIComponent(activeRoomCode)) : base;
    }
    function openAdminQrModal() {
      var url = getRoomInviteUrl();
      var modal = document.getElementById('modal-admin-qr');
      var lbl = document.getElementById('admin-qr-room-label');
      var svgWrap = document.getElementById('admin-qr-svg-wrap');
      var urlTxt = document.getElementById('admin-qr-url-text');
      if (lbl) lbl.textContent = activeRoomCode ? ('Ruang #' + activeRoomCode) : 'Ruang Umum';
      if (svgWrap) svgWrap.innerHTML = buildQrSvgHtml(url, 210);
      if (urlTxt) urlTxt.textContent = url;
      isAdminQrModalOpen = true;
      if (modal) modal.classList.remove('hidden');
    }
    function closeAdminQrModal() {
      isAdminQrModalOpen = false;
      var modal = document.getElementById('modal-admin-qr');
      if (modal) modal.classList.add('hidden');
    }
    function copyQrRoomLink() {
      playPopClickFx();
      var url = getRoomInviteUrl();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function() { showToast('Link undangan disalin!'); }).catch(function() { showToast('Salin link dari kotak di atas.'); });
      } else {
        showToast('Salin link dari kotak di atas.');
      }
    }
    function openAdminProjector() {
      isAdminProjectorOpen = true;
      var modal = document.getElementById('modal-admin-projector');
      if (modal) modal.classList.remove('hidden');
      renderAdminProjector();
    }
    function closeAdminProjector() {
      isAdminProjectorOpen = false;
      var modal = document.getElementById('modal-admin-projector');
      if (modal) modal.classList.add('hidden');
    }
    function renderAdminProjector() {
      if (!isAdminProjectorOpen) return;
      var url = getRoomInviteUrl();
      var isVoy = isTeamParticipationAvailable();
      var gmProj = normalizeGameplayMode(settings.gameplayMode);
      var merged = mergeLiveAndFinishedLeaderboard(cloudLeaderboard, activePlayers, questions.length);
      var rBadge = document.getElementById('projector-room-badge');
      var mLbl = document.getElementById('projector-mode-label');
      var qrEl = document.getElementById('projector-qr-svg');
      var rCode = document.getElementById('projector-room-code');
      var sCnt = document.getElementById('projector-standby-count');
      var pCnt = document.getElementById('projector-playing-count');
      var wWrap = document.getElementById('projector-waiting-wrap');
      var wList = document.getElementById('projector-waiting-list');
      var subEl = document.getElementById('projector-standings-subtitle');
      var stList = document.getElementById('projector-standings-list');
      var projBoss = document.getElementById('projector-boss-hud');
      var projPod = document.getElementById('projector-podium');

      if (rBadge) rBadge.textContent = 'Ruang: ' + (activeRoomCode ? ('#' + activeRoomCode) : 'Umum');
      if (mLbl) mLbl.textContent = (isLiveSessionMode(currentSessionMode) ? 'Mode Live' : isFreeSessionMode(currentSessionMode) ? 'Mode Bebas' : 'Menunggu Mode') + ' · ' + getGameplayModeLabel(gmProj);
      if (qrEl && qrEl.getAttribute('data-url') !== url) {
        qrEl.innerHTML = buildQrSvgHtml(url, 184);
        qrEl.setAttribute('data-url', url);
      }
      if (rCode) rCode.textContent = activeRoomCode || 'UMUM';
      if (sCnt) sCnt.textContent = String(waitingPlayers.length);
      if (pCnt) pCnt.textContent = String(merged.length);
      if (wWrap && wList) {
        wWrap.classList.toggle('hidden', waitingPlayers.length === 0);
        wList.innerHTML = waitingPlayers.slice(0, 12).map(function(w) {
          return '<span class="px-2 py-0.5 rounded bg-[#0B1120] border border-[#23304C] text-[11px] font-semibold text-slate-200">' + escapeHtml(w.name) + '</span>';
        }).join('');
      }
      if (projBoss) {
        if (gmProj === 'boss_raid' && bossState) {
          var hpPctProj = bossState.maxHp > 0 ? Math.max(0, Math.min(100, Math.round((bossState.currentHp / bossState.maxHp) * 100))) : 0;
          projBoss.classList.remove('hidden');
          projBoss.innerHTML =
            '<div class="flex items-center justify-between gap-2 text-xs font-extrabold">' +
              '<span class="text-white">' + escapeHtml(bossState.bossName) + ' · Fase ' + (bossState.phase || 1) + '</span>' +
              '<span class="font-mono-num text-rose-200">' + bossState.currentHp + ' / ' + bossState.maxHp + ' HP (' + hpPctProj + '%)</span>' +
            '</div>' +
            '<div class="h-3 rounded-full bg-[#0B1120] border border-rose-500/35 overflow-hidden"><div class="h-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all" style="width:' + hpPctProj + '%"></div></div>' +
            (bossState.lastAttackerName ? '<div class="text-[11px] text-amber-200">Serangan terakhir: <strong>' + escapeHtml(bossState.lastAttackerName) + '</strong> (-' + (bossState.lastDamage || 0) + ' HP)</div>' : '');
        } else {
          projBoss.classList.add('hidden');
        }
      }
      if (projPod) {
        if (merged.length >= 2) {
          var pSlots = [
            { entry: merged[1], rank: 2, cls: 'border-slate-400/40 bg-[#0B1120]', badge: 'bg-slate-300 text-slate-950', delay: '140ms' },
            { entry: merged[0], rank: 1, cls: 'border-amber-400/60 bg-amber-400/10 pb-5', badge: 'bg-amber-400 text-slate-950', delay: '0ms' },
            { entry: merged[2], rank: 3, cls: 'border-amber-700/45 bg-[#0B1120]', badge: 'bg-amber-700 text-white', delay: '280ms' }
          ];
          projPod.classList.remove('hidden');
          projPod.innerHTML = pSlots.map(function(sl) {
            if (!sl.entry) return '<div></div>';
            return '<div class="anim-podium-rise rounded-xl border p-3 text-center space-y-1 ' + sl.cls + '" style="animation-delay:' + sl.delay + '">' +
              '<div class="inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-black font-mono-num ' + sl.badge + '">#' + sl.rank + '</div>' +
              '<div class="text-sm font-extrabold text-white truncate">' + escapeHtml(sl.entry.name) + '</div>' +
              '<div class="font-mono-num text-base font-extrabold text-amber-400">' + (sl.entry.score || 0) + '</div>' +
            '</div>';
          }).join('');
        } else {
          projPod.classList.add('hidden');
        }
      }
      if (subEl) subEl.textContent = merged.length > 0 ? (merged.length + ' peserta tercatat') : 'Menunggu peserta memulai...';
      if (stList) {
        if (merged.length === 0) {
          stList.innerHTML = '<div class="flex-1 rounded-xl border border-dashed border-[#23304C] flex items-center justify-center p-8 text-center text-sm text-slate-400">Belum ada skor masuk. Peserta dapat memindai QR code di samping kiri.</div>';
        } else {
          stList.innerHTML = merged.slice(0, 8).map(function(p, idx) {
            var rCls = idx === 0 ? 'bg-amber-400 text-slate-950' : idx === 1 ? 'bg-slate-300 text-slate-950' : idx === 2 ? 'bg-amber-700 text-white' : 'bg-[#131C31] text-slate-300 border border-[#23304C]';
            return '<div class="rounded-xl border border-[#23304C] bg-[#0B1120] px-4 py-3 flex items-center justify-between gap-3">' +
              '<div class="flex items-center gap-3 min-w-0">' +
                '<span class="w-8 h-8 rounded-lg flex items-center justify-center font-mono-num text-sm font-black shrink-0 ' + rCls + '">#' + (idx + 1) + '</span>' +
                getAvatarBadgeSvgHtml(p.avatarId || 'garuda', isVoy, 'w-8 h-8') +
                '<div class="min-w-0"><div class="text-base sm:text-lg font-extrabold text-white truncate">' + escapeHtml(p.name) + '</div>' +
                '<div class="text-xs text-slate-400 font-mono-num">' + (p.teamName ? ('Tim ' + escapeHtml(p.teamName) + ' · ') : '') + (p.status === 'finished' ? 'Selesai' : ('Soal ' + p.currentQuestion + '/' + p.totalQuestions)) + '</div></div>' +
              '</div>' +
              '<div class="text-right shrink-0"><div class="text-xl sm:text-2xl font-extrabold font-mono-num text-amber-400">' + (p.score || 0) + '</div>' +
              '<div class="text-[11px] font-mono-num text-emerald-400">' + (p.correct || 0) + '/' + (p.totalQuestions || questions.length) + ' benar</div></div>' +
            '</div>';
          }).join('');
        }
      }
      renderLiveReactionsStream();
      refreshLiveCountdownBadges();
    }

    function renderAdminStats() {
      var sorted = cloudLeaderboard.slice().sort(function(a, b) { return (b.score || 0) - (a.score || 0); });
      var isVoy = isTeamParticipationAvailable();
      document.getElementById('admin-tab-stats').textContent = 'Statistik & Peserta (' + sorted.length + ')';
      var total = sorted.length;
      document.getElementById('stat-total-players').textContent = String(total);
      if (total === 0) {
        document.getElementById('stat-avg-score').textContent = '0';
        document.getElementById('stat-max-score').textContent = '0';
        document.getElementById('stat-avg-correct').textContent = '0%';
      } else {
        var sum = sorted.reduce(function(a, p) { return a + (p.score || 0); }, 0);
        var mx = Math.max.apply(null, sorted.map(function(p) { return p.score || 0; }));
        var avgPct = Math.round(sorted.reduce(function(a, p) { return a + ((p.correct || 0) / (p.totalQuestions || questions.length || 1)) * 100; }, 0) / total);
        document.getElementById('stat-avg-score').textContent = String(Math.round(sum / total));
        document.getElementById('stat-max-score').textContent = String(mx);
        document.getElementById('stat-avg-correct').textContent = avgPct + '%';
      }

      var qStatsData = questions.map(function(q, idx) {
        var ansCount = 0; var corrCount = 0;
        for (var i = 0; i < sorted.length; i++) {
          var hist = sorted[i].history;
          if (!Array.isArray(hist)) continue;
          var match = hist.filter(function(h) { return (q.id && h.questionId === q.id) || h.question === q.question; })[0] || hist[idx];
          if (match) { ansCount++; if (match.isCorrect) corrCount++; }
        }
        return { index: idx, question: q.question, category: q.category, answeredCount: ansCount, correctTimes: corrCount, accuracyPct: ansCount > 0 ? Math.round((corrCount / ansCount) * 100) : 0 };
      });

      var insightsEl = document.getElementById('admin-question-insights');
      if (insightsEl) {
        var answeredQs = qStatsData.filter(function(item) { return item.answeredCount > 0; });
        var hardest = answeredQs.length > 0 ? answeredQs.slice().sort(function(a, b) { return a.accuracyPct - b.accuracyPct; })[0] : null;
        var fastestQ = null;
        if (sorted.length > 0 && questions.length > 0) {
          var bestAvg = Infinity;
          questions.forEach(function(q, qIdx) {
            var sumT = 0; var cntT = 0;
            for (var si = 0; si < sorted.length; si++) {
              var hList = Array.isArray(sorted[si].history) ? sorted[si].history : [];
              var m = hList.filter(function(h) { return (q.id && h.questionId === q.id) || h.question === q.question; })[0] || hList[qIdx];
              if (m && typeof m.timeTaken === 'number' && m.timeTaken > 0) { sumT += m.timeTaken; cntT++; }
            }
            if (cntT > 0) {
              var avgT = Math.round((sumT / cntT) * 10) / 10;
              if (avgT < bestAvg) { bestAvg = avgT; fastestQ = { index: qIdx, question: q.question, avgTimeSec: avgT }; }
            }
          });
        }
        if (hardest || fastestQ) {
          insightsEl.classList.remove('hidden');
          insightsEl.innerHTML =
            (hardest ? ('<div class="bg-[#0B1120] border border-rose-500/35 rounded-xl p-4 space-y-1"><div class="flex items-center justify-between text-xs"><span class="font-extrabold text-rose-300">Soal Paling Sulit</span><span class="font-mono-num font-bold text-rose-200">Akurasi ' + hardest.accuracyPct + '% (' + hardest.answeredCount + ' penjawab)</span></div><p class="text-xs text-slate-200 font-semibold">#' + (hardest.index + 1) + ' · ' + escapeHtml(hardest.question) + '</p></div>') : '') +
            (fastestQ ? ('<div class="bg-[#0B1120] border border-sky-400/35 rounded-xl p-4 space-y-1"><div class="flex items-center justify-between text-xs"><span class="font-extrabold text-sky-300">Soal Tercepat Dijawab</span><span class="font-mono-num font-bold text-sky-200">Rata-rata ' + fastestQ.avgTimeSec + ' detik</span></div><p class="text-xs text-slate-200 font-semibold">#' + (fastestQ.index + 1) + ' · ' + escapeHtml(fastestQ.question) + '</p></div>') : '');
        } else {
          insightsEl.classList.add('hidden');
          insightsEl.innerHTML = '';
        }
      }

      var qStatsEl = document.getElementById('admin-question-stats');
      qStatsEl.innerHTML = qStatsData.map(function(qs) {
        return '<div class="bg-[#0B1120] border border-[#23304C] rounded-xl p-3">' +
          '<div class="flex justify-between text-xs font-semibold mb-1"><span class="text-slate-300">Soal ' + (qs.index + 1) + ' · ' + escapeHtml(qs.category) + '</span><span class="font-mono-num text-emerald-400">' + qs.accuracyPct + '% (' + qs.correctTimes + '/' + qs.answeredCount + ')</span></div>' +
          '<p class="text-xs text-slate-400 truncate mb-2">' + escapeHtml(qs.question) + '</p>' +
          '<div class="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden"><div class="bg-emerald-400 h-full" style="width:' + qs.accuracyPct + '%"></div></div>' +
        '</div>';
      }).join('');

      var tbody = document.getElementById('admin-participants-tbody');
      if (sorted.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="py-8 text-center text-slate-400 text-xs">Belum ada data peserta.</td></tr>';
      } else {
        tbody.innerHTML = sorted.map(function(p, idx) {
          var tStr = p.completedAt ? new Date(p.completedAt).toLocaleString('id-ID') : '-';
          return '<tr class="hover:bg-slate-800/30">' +
            '<td class="py-3 px-4 font-mono-num font-bold">#' + (idx + 1) + '</td>' +
            '<td class="py-3 px-4 font-bold text-white"><div class="flex items-center gap-2">' + getAvatarBadgeSvgHtml(p.avatarId || 'garuda', isVoy, 'w-6 h-6') + '<span>' + escapeHtml(p.name) + '</span></div></td>' +
            '<td class="py-3 px-4 text-center font-mono-num text-emerald-400 font-bold">' + (p.correct || 0) + '/' + (p.totalQuestions || questions.length) + '</td>' +
            '<td class="py-3 px-4 text-right font-mono-num font-extrabold text-amber-400">' + (p.score || 0) + '</td>' +
            '<td class="py-3 px-4 text-xs text-slate-400">' + escapeHtml(tStr) + '</td>' +
            '<td class="py-3 px-4 text-center"><div class="inline-flex items-center gap-1.5">' +
              '<button type="button" onclick="openPlayerDetail(\'' + escapeHtml(p.deviceId || p.id) + '\')" class="bg-[#131C31] hover:bg-slate-800 text-sky-300 border border-[#23304C] text-xs font-bold px-2.5 py-1.5 rounded-lg cursor-pointer">Detail</button>' +
              '<button type="button" onclick="askDeleteParticipant(\'' + escapeHtml(p.deviceId || p.id) + '\')" class="bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-xs font-bold px-2.5 py-1.5 rounded-lg cursor-pointer">Hapus</button>' +
            '</div></td>' +
          '</tr>';
        }).join('');
      }
    }

    function openPlayerDetail(devId) {
      var p = cloudLeaderboard.filter(function(item) { return (item.deviceId || item.id) === devId; })[0];
      if (!p) return;
      document.getElementById('detail-player-name').textContent = p.name;
      document.getElementById('detail-player-meta').textContent = 'ID: ' + (p.deviceId || '-') + ' · Selesai: ' + (p.completedAt ? new Date(p.completedAt).toLocaleString('id-ID') : '-');
      var hist = Array.isArray(p.history) ? p.history : [];
      var totalDur = 0; var fastIdx = null; var fastTime = Infinity;
      for (var i = 0; i < hist.length; i++) {
        if (typeof hist[i].timeTaken === 'number') {
          totalDur += hist[i].timeTaken;
          if (hist[i].timeTaken < fastTime) { fastTime = hist[i].timeTaken; fastIdx = i + 1; }
        }
      }
      document.getElementById('detail-metrics-grid').innerHTML =
        '<div class="bg-[#0B1120] border border-[#23304C] rounded-xl p-3"><div class="text-[11px] text-slate-400 font-sans">Skor</div><div class="text-lg font-extrabold text-amber-400">' + (p.score || 0) + '</div></div>' +
        '<div class="bg-[#0B1120] border border-[#23304C] rounded-xl p-3"><div class="text-[11px] text-slate-400 font-sans">Akurasi</div><div class="text-lg font-extrabold text-emerald-400">' + (p.correct || 0) + '/' + (p.totalQuestions || questions.length) + '</div></div>' +
        '<div class="bg-[#0B1120] border border-[#23304C] rounded-xl p-3"><div class="text-[11px] text-slate-400 font-sans">Tercepat</div><div class="text-sm font-extrabold text-sky-400 mt-0.5">' + (fastIdx ? ('Soal #' + fastIdx + ' (' + fastTime + 'd)') : '-') + '</div></div>' +
        '<div class="bg-[#0B1120] border border-[#23304C] rounded-xl p-3"><div class="text-[11px] text-slate-400 font-sans">Total Waktu</div><div class="text-lg font-extrabold text-slate-200">' + (totalDur > 0 ? (totalDur + 'd') : '-') + '</div></div>';

      document.getElementById('detail-history-list').innerHTML = hist.map(function(h, idx) {
        return '<div class="p-3 rounded-xl border text-xs ' + (h.isCorrect ? 'bg-emerald-500/5 border-emerald-400/30' : 'bg-rose-500/5 border-rose-400/30') + '">' +
          '<div class="flex justify-between font-bold mb-1"><span class="' + (h.isCorrect ? 'text-emerald-300' : 'text-rose-300') + '">Soal #' + (idx + 1) + ' · ' + (h.isCorrect ? 'BENAR' : 'SALAH') + '</span><span class="font-mono-num text-slate-300">' + h.timeTaken + 'd · +' + h.pointsEarned + '</span></div>' +
          '<p class="font-semibold text-white mb-1">' + escapeHtml(h.question) + '</p>' +
          '<div class="text-slate-300">Jawaban: <strong>' + escapeHtml(h.userAnswer) + '</strong>' + (!h.isCorrect ? (' <span class="text-emerald-300 ml-2">(Kunci: ' + escapeHtml(h.correctAnswer) + ')</span>') : '') + '</div>' +
        '</div>';
      }).join('');
      document.getElementById('modal-player-detail').classList.remove('hidden');
    }
    function closePlayerDetailModal() { document.getElementById('modal-player-detail').classList.add('hidden'); }

    function askDeleteParticipant(devId) {
      var p = cloudLeaderboard.filter(function(item) { return (item.deviceId || item.id) === devId; })[0];
      if (!p) return;
      openConfirmActionModal('Hapus Peserta Ini?', 'Skor milik ' + p.name + ' (' + p.score + ' poin) akan dihapus dan perangkatnya diizinkan bermain lagi.', function() {
        cloudLeaderboard = cloudLeaderboard.filter(function(item) { return (item.deviceId || item.id) !== devId; });
        if (devId === myDeviceId) {
          safeRemoveStorage(getCompletedRecordKey());
          if (!activeRoomCode) safeRemoveStorage('quiz_completed_record_' + myDeviceId);
          mySavedRecord = null;
          hasPlayedThisDevice = false;
        }
        if (window.deleteSingleParticipantFromCloud) window.deleteSingleParticipantFromCloud(devId);
        renderAdminStats();
        updateLobbyUI();
        showToast('Data & kunci perangkat untuk ' + p.name + ' berhasil dihapus.');
      });
    }

    function askResetAllParticipants() {
      openConfirmActionModal('Reset Semua Data Peserta?', 'Seluruh skor di Leaderboard akan dihapus sehingga peserta dapat bermain kembali dari awal.', function() {
        safeRemoveStorage(getCompletedRecordKey());
        if (!activeRoomCode) safeRemoveStorage('quiz_completed_record_' + myDeviceId);
        mySavedRecord = null;
        hasPlayedThisDevice = false;
        cloudLeaderboard = [];
        if (window.resetCloudLeaderboard) window.resetCloudLeaderboard();
        renderAdminStats();
        updateLobbyUI();
        showToast('Seluruh skor peserta & kunci perangkat berhasil direset.');
      });
    }

    // ==================== BANK SOAL, CRUD & CSV/JSON IMPORT ====================
    function renderAdminBankSoal() {
      document.getElementById('admin-tab-questions').textContent = 'Bank Soal (' + questions.length + ')';
      document.getElementById('admin-bank-title').textContent = 'Kelola Bank Soal (' + questions.length + ' Soal)';

      var cats = getDynamicCategoryStats(questions);
      var catSel = document.getElementById('admin-q-cat-filter');
      var prevCat = catSel.value || 'ALL';
      catSel.innerHTML = '<option value="ALL">Semua Kategori (' + questions.length + ')</option>' +
        cats.map(function(c) { return '<option value="' + escapeHtml(c.key) + '">' + escapeHtml(c.label) + ' (' + c.count + ')</option>'; }).join('');
      catSel.value = cats.some(function(c) { return c.key === prevCat; }) ? prevCat : 'ALL';

      var query = (document.getElementById('admin-q-search').value || '').trim().toLowerCase();
      var catFilter = catSel.value || 'ALL';
      var typeFilter = document.getElementById('admin-q-type-filter').value || 'ALL';

      var matched = [];
      for (var i = 0; i < questions.length; i++) {
        var q = questions[i];
        if (catFilter !== 'ALL' && q.category !== catFilter) continue;
        if (typeFilter !== 'ALL' && q.type !== typeFilter) continue;
        if (query) {
          var hay = (q.question + ' ' + q.category + ' ' + (q.explanation || '')).toLowerCase();
          if (hay.indexOf(query) === -1) continue;
        }
        matched.push({ q: q, idx: i });
      }

      var listEl = document.getElementById('admin-questions-list');
      if (matched.length === 0) {
        listEl.innerHTML = '<div class="bg-[#0B1120] border border-[#23304C] rounded-xl p-6 text-center text-xs text-slate-400">Tidak ada soal yang cocok dengan pencarian/filter saat ini.</div>';
        return;
      }
      listEl.innerHTML = matched.map(function(entry) {
        var q = entry.q; var idx = entry.idx;
        return '<div class="bg-[#0B1120] border border-[#23304C] rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">' +
          '<div class="min-w-0">' +
            '<div class="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-1">' +
              '<span class="font-mono-num font-bold text-white">#' + (idx + 1) + '</span><span>·</span>' +
              '<span class="text-amber-300 font-semibold">' + escapeHtml(q.category) + '</span><span>·</span>' +
              '<span class="font-mono-num">' + q.type + ' (' + (q.time || 25) + 'd)</span>' +
              (q.isWagerRound ? '<span>·</span><span class="text-amber-300 font-bold">Taruhan</span>' : '') +
              (q.isBlitz ? '<span>·</span><span class="text-rose-300 font-bold">Blitz 2x</span>' : '') +
              (q.imageUrl ? '<span>·</span><span class="text-sky-400 font-semibold">Bergambar</span>' : '') +
            '</div>' +
            '<p class="text-xs sm:text-sm font-semibold text-slate-100">' + escapeHtml(q.question) + '</p>' +
          '</div>' +
          '<div class="flex items-center gap-2 shrink-0">' +
            '<button type="button" onclick="playPopClickFx(); openCrudModal(' + idx + ')" class="bg-[#131C31] hover:bg-slate-800 text-amber-300 border border-[#23304C] text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer">Edit</button>' +
            '<button type="button" onclick="playPopClickFx(); askDeleteQuestion(' + idx + ')" class="bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer">Hapus</button>' +
          '</div>' +
        '</div>';
      }).join('');
    }

    function syncQuestionsToStorageAndCloud(nextList) {
      questions = nextList;
      safeSetStorage(getCustomQuestionsKey(), JSON.stringify(nextList));
      if (window.saveQuestionsToCloud) window.saveQuestionsToCloud(nextList);
      renderAdminBankSoal();
      updateLobbyUI();
    }

    function adminAddBonusInteractiveQuestions() {
      var missing = BONUS_INTERACTIVE_QUESTIONS.filter(function(bq) {
        return !questions.some(function(ex) { return ex.id === bq.id || ex.question === bq.question; });
      });
      if (missing.length === 0) {
        showToast('Seluruh 4 soal Urutan & Pasangan Nusantara sudah ada di Bank Soal!');
        return;
      }
      var next = questions.concat(missing);
      syncQuestionsToStorageAndCloud(next);
      showToast(missing.length + ' soal Susun Urutan & Pasangkan Kartu berhasil ditambahkan!');
    }

    function toggleCrudCustomCategory() {
      var val = document.getElementById('crud-category').value;
      document.getElementById('crud-custom-cat-wrap').classList.toggle('hidden', val !== '__CUSTOM__');
    }
    function toggleCrudTypeFields() {
      var tp = document.getElementById('crud-type').value;
      document.getElementById('crud-options-wrapper').classList.toggle('hidden', tp !== 'MC' && tp !== 'MS');
      document.getElementById('crud-answer-mc-wrap').classList.toggle('hidden', tp !== 'MC');
      document.getElementById('crud-answer-tf-wrap').classList.toggle('hidden', tp !== 'TF');
      document.getElementById('crud-answer-ms-wrap').classList.toggle('hidden', tp !== 'MS');
      document.getElementById('crud-answer-text-wrap').classList.toggle('hidden', tp !== 'TEXT');
      var ordWrap = document.getElementById('crud-order-wrap');
      var matWrap = document.getElementById('crud-match-wrap');
      if (ordWrap) ordWrap.classList.toggle('hidden', tp !== 'ORDER');
      if (matWrap) matWrap.classList.toggle('hidden', tp !== 'MATCH');
    }

    function openCrudModal(editIdx) {
      document.getElementById('crud-edit-index').value = String(editIdx);
      document.getElementById('crud-modal-title').textContent = editIdx >= 0 ? ('Edit Soal #' + (editIdx + 1)) : 'Tambah Soal Baru';
      document.getElementById('crud-error').classList.add('hidden');

      var cats = getDynamicCategoryStats(questions);
      var catSel = document.getElementById('crud-category');
      catSel.innerHTML = cats.map(function(c) { return '<option value="' + escapeHtml(c.key) + '">' + escapeHtml(c.label) + '</option>'; }).join('') +
        '<option value="__CUSTOM__">+ Kategori Baru...</option>';

      var ordEl = document.getElementById('crud-order-items');
      var matEl = document.getElementById('crud-match-pairs');
      var hintEl = document.getElementById('crud-hint');
      var wagerChk = document.getElementById('crud-is-wager');
      var blitzChk = document.getElementById('crud-is-blitz');

      if (editIdx >= 0 && questions[editIdx]) {
        var q = questions[editIdx];
        if (cats.some(function(c) { return c.key === q.category; })) {
          catSel.value = q.category;
          document.getElementById('crud-custom-category').value = '';
        } else {
          catSel.value = '__CUSTOM__';
          document.getElementById('crud-custom-category').value = q.category || '';
        }
        document.getElementById('crud-type').value = q.type;
        document.getElementById('crud-time').value = String(q.time || 25);
        document.getElementById('crud-question').value = q.question || '';
        document.getElementById('crud-image-url').value = q.imageUrl || '';
        document.getElementById('crud-explanation').value = q.explanation || '';
        if (hintEl) hintEl.value = q.hint || '';
        if (wagerChk) wagerChk.checked = Boolean(q.isWagerRound);
        if (blitzChk) blitzChk.checked = Boolean(q.isBlitz);
        for (var i = 0; i < 4; i++) document.getElementById('crud-opt-' + i).value = (q.options && q.options[i]) || '';
        document.getElementById('crud-answer-mc').value = String(q.type === 'MC' ? (q.answer || 0) : 0);
        document.getElementById('crud-answer-tf').value = String(q.type === 'TF' ? (q.answer || 0) : 0);
        var chks = document.querySelectorAll('.crud-ms-chk');
        for (var k = 0; k < chks.length; k++) chks[k].checked = q.type === 'MS' && Array.isArray(q.answer) && q.answer.indexOf(Number(chks[k].value)) !== -1;
        document.getElementById('crud-answer-text').value = q.type === 'TEXT' ? (q.acceptedAnswers || []).join(', ') : '';
        if (ordEl) ordEl.value = q.type === 'ORDER' ? (q.orderItems || []).join('\n') : '';
        if (matEl) matEl.value = q.type === 'MATCH' ? (q.matchPairs || []).map(function(p) { return p.left + ' = ' + p.right; }).join('\n') : '';
      } else {
        catSel.value = cats[0] ? cats[0].key : '__CUSTOM__';
        document.getElementById('crud-custom-category').value = '';
        document.getElementById('crud-type').value = 'MC';
        document.getElementById('crud-time').value = '25';
        document.getElementById('crud-question').value = '';
        document.getElementById('crud-image-url').value = '';
        document.getElementById('crud-explanation').value = '';
        if (hintEl) hintEl.value = '';
        if (wagerChk) wagerChk.checked = false;
        if (blitzChk) blitzChk.checked = false;
        for (var j = 0; j < 4; j++) document.getElementById('crud-opt-' + j).value = '';
        document.getElementById('crud-answer-mc').value = '0';
        document.getElementById('crud-answer-tf').value = '0';
        var chks2 = document.querySelectorAll('.crud-ms-chk');
        for (var m = 0; m < chks2.length; m++) chks2[m].checked = false;
        document.getElementById('crud-answer-text').value = '';
        if (ordEl) ordEl.value = '';
        if (matEl) matEl.value = '';
      }
      toggleCrudCustomCategory();
      toggleCrudTypeFields();
      document.getElementById('modal-admin-crud').classList.remove('hidden');
    }
    function closeCrudModal() { document.getElementById('modal-admin-crud').classList.add('hidden'); }

    function saveCrudQuestion() {
      var editIdx = Number(document.getElementById('crud-edit-index').value);
      var qText = (document.getElementById('crud-question').value || '').trim();
      var errEl = document.getElementById('crud-error');
      function fail(m) { errEl.textContent = m; errEl.classList.remove('hidden'); }
      if (!qText) return fail('Teks pertanyaan wajib diisi.');

      var catVal = document.getElementById('crud-category').value;
      var resolvedCat = catVal === '__CUSTOM__' ? (document.getElementById('crud-custom-category').value || '').trim() : catVal.trim();
      if (!resolvedCat) return fail('Nama kategori baru wajib diisi.');

      var rawImg = (document.getElementById('crud-image-url').value || '').trim();
      var cleanImg = sanitizeImageUrl(rawImg);
      if (rawImg && !cleanImg) return fail('URL gambar harus diawali https://, http://, atau /');

      var tp = document.getElementById('crud-type').value;
      var timeVal = Math.max(10, Math.min(120, Number(document.getElementById('crud-time').value) || 25));
      var expText = (document.getElementById('crud-explanation').value || '').trim() || 'Jawaban sesuai kunci yang ditetapkan admin.';
      var hintTxt = ((document.getElementById('crud-hint') && document.getElementById('crud-hint').value) || '').trim();
      var isWager = Boolean(document.getElementById('crud-is-wager') && document.getElementById('crud-is-wager').checked);
      var isBlitz = Boolean(document.getElementById('crud-is-blitz') && document.getElementById('crud-is-blitz').checked);

      var entry = {
        id: (editIdx >= 0 && questions[editIdx] && questions[editIdx].id) ? questions[editIdx].id : ('custom-' + Date.now()),
        category: resolvedCat, type: tp, time: timeVal, question: qText, explanation: expText
      };
      if (cleanImg) entry.imageUrl = cleanImg;
      if (hintTxt) entry.hint = hintTxt;
      if (isWager) entry.isWagerRound = true;
      if (isBlitz) entry.isBlitz = true;

      if (tp === 'MC') {
        var opts = [0, 1, 2, 3].map(function(i) { return (document.getElementById('crud-opt-' + i).value || '').trim(); });
        if (opts.some(function(o) { return !o; })) return fail('Keempat opsi jawaban A–D wajib diisi.');
        entry.options = opts;
        entry.answer = Number(document.getElementById('crud-answer-mc').value) || 0;
      } else if (tp === 'TF') {
        entry.options = ['Benar (True)', 'Salah (False)'];
        entry.answer = Number(document.getElementById('crud-answer-tf').value) || 0;
      } else if (tp === 'MS') {
        var msOpts = [0, 1, 2, 3].map(function(i) { return (document.getElementById('crud-opt-' + i).value || '').trim(); });
        var chks = document.querySelectorAll('.crud-ms-chk');
        var msAns = [];
        for (var i = 0; i < chks.length; i++) { if (chks[i].checked) msAns.push(Number(chks[i].value)); }
        if (msOpts.some(function(o) { return !o; }) || msAns.length === 0) return fail('Isi semua opsi A–D dan pilih minimal 1 jawaban benar.');
        entry.options = msOpts;
        entry.answer = msAns.sort(function(a, b) { return a - b; });
      } else if (tp === 'ORDER') {
        var ordRaw = (document.getElementById('crud-order-items') && document.getElementById('crud-order-items').value) || '';
        var ordItems = ordRaw.split(/\r?\n/).map(function(s) { return s.trim(); }).filter(Boolean).slice(0, 6);
        if (ordItems.length < 2) return fail('Masukkan 2–6 item urutan yang benar (1 baris per item).');
        entry.orderItems = ordItems;
      } else if (tp === 'MATCH') {
        var matRaw = (document.getElementById('crud-match-pairs') && document.getElementById('crud-match-pairs').value) || '';
        var pairs = matRaw.split(/\r?\n/).map(function(l) {
          var idxEq = l.indexOf('=');
          if (idxEq === -1) return null;
          var left = l.slice(0, idxEq).trim();
          var right = l.slice(idxEq + 1).trim();
          return (left && right) ? { left: left, right: right } : null;
        }).filter(Boolean).slice(0, 6);
        if (pairs.length < 2) return fail('Masukkan 2–6 pasangan Kiri = Kanan (1 baris per pasangan).');
        entry.matchPairs = pairs;
      } else {
        var acc = (document.getElementById('crud-answer-text').value || '').split(',').map(function(s) { return s.trim(); }).filter(Boolean);
        if (acc.length === 0) return fail('Masukkan minimal 1 kata kunci jawaban.');
        entry.acceptedAnswers = acc;
      }

      var next = questions.slice();
      if (editIdx >= 0) next[editIdx] = entry;
      else next.push(entry);
      syncQuestionsToStorageAndCloud(next);
      closeCrudModal();
      showToast(editIdx >= 0 ? ('Soal #' + (editIdx + 1) + ' diperbarui!') : 'Soal baru berhasil ditambahkan!');
    }

    function askDeleteQuestion(idx) {
      if (questions.length <= 1) { showToast('Minimal harus tersisa 1 soal di dalam kuis!'); return; }
      openConfirmActionModal('Hapus Soal #' + (idx + 1) + '?', questions[idx] ? questions[idx].question : '', function() {
        var next = questions.filter(function(_, i) { return i !== idx; });
        syncQuestionsToStorageAndCloud(next);
        showToast('Soal berhasil dihapus.');
      });
    }

    // ==================== CSV / TSV / JSON IMPORTER & EXPORTER ====================
    function detectCsvDelimiter(rawText) {
      var line = rawText.replace(/^\uFEFF/, '').split(/\r?\n/).filter(function(l) { return l.trim().length > 0; })[0] || '';
      var inQ = false, tabs = 0, semis = 0, commas = 0;
      for (var i = 0; i < line.length; i++) {
        var ch = line[i];
        if (ch === '"') inQ = !inQ;
        else if (!inQ) {
          if (ch === '\t') tabs++;
          else if (ch === ';') semis++;
          else if (ch === ',') commas++;
        }
      }
      if (tabs > 0 && tabs >= commas && tabs >= semis) return '\t';
      if (semis > 0 && semis >= commas) return ';';
      return ',';
    }
    function parseTabularRows(rawText) {
      var clean = rawText.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
      var delimiter = detectCsvDelimiter(clean);
      var rows = [], row = [], cell = '', inQ = false;
      for (var i = 0; i < clean.length; i++) {
        var ch = clean[i], nx = clean[i + 1];
        if (inQ) {
          if (ch === '"' && nx === '"') { cell += '"'; i++; }
          else if (ch === '"') inQ = false;
          else cell += ch;
        } else {
          if (ch === '"') inQ = true;
          else if (ch === delimiter) { row.push(cell.trim()); cell = ''; }
          else if (ch === '\n') {
            row.push(cell.trim());
            if (row.some(function(c) { return c.length > 0; })) rows.push(row);
            row = []; cell = '';
          } else cell += ch;
        }
      }
      row.push(cell.trim());
      if (row.some(function(c) { return c.length > 0; })) rows.push(row);
      return { delimiter: delimiter, rows: rows };
    }
    function normQType(raw) {
      var v = String(raw || '').trim().toUpperCase().replace(/\s+/g, ' ');
      if (!v || v === 'MC' || v === 'PG' || v === 'PILIHAN GANDA' || v === 'MULTIPLE CHOICE') return 'MC';
      if (v === 'TF' || v === 'BS' || v === 'BENAR SALAH' || v === 'BENAR/SALAH' || v === 'TRUE FALSE' || v === 'TRUE/FALSE' || v === 'TRUE OR FALSE') return 'TF';
      if (v === 'MS' || v === 'PGK' || v === 'PILIH BEBERAPA' || v === 'MULTIPLE SELECT' || v === 'CHECKBOX') return 'MS';
      if (v === 'TEXT' || v === 'ISIAN' || v === 'ISIAN SINGKAT' || v === 'ESSAY' || v === 'JAWABAN SINGKAT') return 'TEXT';
      if (v === 'ORDER' || v === 'URUT' || v === 'URUTAN' || v === 'SUSUN URUTAN' || v === 'TIMELINE') return 'ORDER';
      if (v === 'MATCH' || v === 'PASANGAN' || v === 'PASANGKAN' || v === 'PASANGKAN KARTU' || v === 'MENJODOHKAN') return 'MATCH';
      return null;
    }
    function parseCsvBoolean(v) {
      var l = String(v || '').trim().toLowerCase();
      return l === '1' || l === 'true' || l === 'ya' || l === 'yes' || l === 'y';
    }
    function parseQuestionsImportClient(rawText) {
      var trimmed = String(rawText || '').trim();
      if (!trimmed) return { questions: [], errors: [], format: 'csv' };
      if (trimmed[0] === '[' || trimmed[0] === '{') {
        try {
          var p = JSON.parse(trimmed);
          var arr = Array.isArray(p) ? p : (Array.isArray(p.items) ? p.items : (Array.isArray(p.questions) ? p.questions : null));
          if (!arr) return { questions: [], errors: [{ rowNumber: 1, message: 'Format JSON harus berupa array soal ([...]).' }], format: 'json' };
          var jq = [], je = [];
          arr.forEach(function(item, i) {
            var qTxt = typeof item.question === 'string' ? item.question.trim() : '';
            var qTp = normQType(item.type || 'MC');
            if (!qTxt || !qTp) { je.push({ rowNumber: i + 1, message: 'Pertanyaan atau tipe soal JSON tidak valid.' }); return; }
            var ent = {
              id: item.id || ('imp-' + Date.now() + '-' + i),
              category: (item.category || 'Wawasan Nusantara').trim(),
              type: qTp,
              time: Math.max(10, Math.min(120, Math.round(Number(item.time) || 25))),
              question: qTxt,
              explanation: (item.explanation || 'Jawaban sesuai kunci yang ditetapkan admin.').trim()
            };
            var img = sanitizeImageUrl(item.imageUrl || item.gambar || '');
            if (img) ent.imageUrl = img;
            if (typeof item.hint === 'string' && item.hint.trim()) ent.hint = item.hint.trim();
            if (item.isWagerRound) ent.isWagerRound = true;
            if (item.isBlitz) ent.isBlitz = true;
            if (qTp === 'TEXT') {
              ent.acceptedAnswers = Array.isArray(item.acceptedAnswers) ? item.acceptedAnswers.map(function(s) { return String(s).trim(); }).filter(Boolean) : [];
              if (ent.acceptedAnswers.length === 0) { je.push({ rowNumber: i + 1, message: 'Soal TEXT wajib memiliki acceptedAnswers.' }); return; }
            } else if (qTp === 'ORDER') {
              ent.orderItems = Array.isArray(item.orderItems) ? item.orderItems.map(function(s) { return String(s).trim(); }).filter(Boolean).slice(0, 6) : [];
              if (ent.orderItems.length < 2) { je.push({ rowNumber: i + 1, message: 'Soal ORDER wajib memiliki minimal 2 orderItems.' }); return; }
            } else if (qTp === 'MATCH') {
              ent.matchPairs = Array.isArray(item.matchPairs) ? item.matchPairs.filter(function(pr) { return pr && pr.left && pr.right; }).slice(0, 6) : [];
              if (ent.matchPairs.length < 2) { je.push({ rowNumber: i + 1, message: 'Soal MATCH wajib memiliki minimal 2 matchPairs.' }); return; }
            } else {
              ent.options = Array.isArray(item.options) ? item.options.map(function(s) { return String(s).trim(); }).filter(Boolean) : ['Benar (True)', 'Salah (False)'];
              ent.answer = qTp === 'MS' ? (Array.isArray(item.answer) ? item.answer.map(Number) : [0]) : (Number(item.answer) || 0);
            }
            jq.push(ent);
          });
          return { questions: jq, errors: je, format: 'json' };
        } catch (e) {
          return { questions: [], errors: [{ rowNumber: 1, message: 'JSON tidak valid.' }], format: 'json' };
        }
      }

      var tab = parseTabularRows(trimmed);
      var fmt = tab.delimiter === '\t' ? 'tsv' : tab.delimiter === ';' ? 'semicolon-csv' : 'csv';
      if (tab.rows.length === 0) return { questions: [], errors: [], format: fmt };
      var firstKeys = tab.rows[0].map(function(h) { return h.trim().toLowerCase().replace(/[\s-]+/g, '_'); });
      var headerHits = ['pertanyaan', 'question', 'soal', 'kategori', 'category', 'jawaban', 'kunci', 'answer', 'opsi_a'];
      var hasHeader = firstKeys.some(function(k) { return headerHits.indexOf(k) !== -1; });
      function fc(aliases, fb) {
        if (!hasHeader) return fb;
        for (var i = 0; i < firstKeys.length; i++) { if (aliases.indexOf(firstKeys[i]) !== -1) return i; }
        return -1;
      }
      var cols = {
        cat: fc(['kategori', 'category'], 0), tp: fc(['tipe', 'type', 'jenis', 'format'], 1),
        tm: fc(['waktu', 'time', 'durasi', 'detik'], 2), q: fc(['pertanyaan', 'question', 'soal', 'teks_pertanyaan'], 3),
        a: fc(['opsi_a', 'opsi1', 'pilihan_a', 'a', 'option_a'], 4), b: fc(['opsi_b', 'opsi2', 'pilihan_b', 'b', 'option_b'], 5),
        c: fc(['opsi_c', 'opsi3', 'pilihan_c', 'c', 'option_c'], 6), d: fc(['opsi_d', 'opsi4', 'pilihan_d', 'd', 'option_d'], 7),
        ans: fc(['jawaban', 'kunci', 'kunci_jawaban', 'answer', 'correct'], 8),
        exp: fc(['pembahasan', 'penjelasan', 'explanation', 'keterangan'], 9),
        img: fc(['gambar', 'image', 'image_url', 'url_gambar', 'foto'], 10),
        hint: fc(['petunjuk', 'hint', 'clue'], 11),
        wager: fc(['taruhan', 'wager', 'is_wager'], 12),
        blitz: fc(['blitz', 'is_blitz', 'cepat'], 13)
      };

      var outQ = [], outE = [], lMap = { A: 0, B: 1, C: 2, D: 3 };
      function resChoice(tok, opts) {
        var u = tok.trim().toUpperCase();
        if (!u) return null;
        if (u in lMap && lMap[u] < opts.length) return lMap[u];
        if (/^[1-4]$/.test(u)) { var n = Number(u) - 1; if (n < opts.length) return n; }
        for (var i = 0; i < opts.length; i++) { if (opts[i].toLowerCase() === tok.trim().toLowerCase()) return i; }
        return null;
      }
      for (var r = (hasHeader ? 1 : 0); r < tab.rows.length; r++) {
        var row = tab.rows[r], rn = r + 1;
        function g(idx) { return (idx >= 0 && idx < row.length) ? row[idx].trim() : ''; }
        var qt = g(cols.q);
        if (!qt) { outE.push({ rowNumber: rn, message: 'Teks pertanyaan kosong.' }); continue; }
        var pt = normQType(g(cols.tp));
        if (!pt) { outE.push({ rowNumber: rn, message: 'Tipe soal tidak dikenali.' }); continue; }
        var cat = g(cols.cat) || 'Wawasan Nusantara';
        var tmRaw = Number(g(cols.tm));
        var tm = (isFinite(tmRaw) && tmRaw > 0) ? Math.max(10, Math.min(120, Math.round(tmRaw))) : 25;
        var exp = g(cols.exp) || 'Jawaban sesuai kunci yang ditetapkan admin.';
        var imgUrl = sanitizeImageUrl(g(cols.img));
        var hintVal = g(cols.hint);
        var wagerVal = parseCsvBoolean(g(cols.wager));
        var blitzVal = parseCsvBoolean(g(cols.blitz));
        var rAns = g(cols.ans);
        var oA = g(cols.a), oB = g(cols.b), oC = g(cols.c), oD = g(cols.d);

        var entry = { id: 'imp-' + Date.now() + '-' + r, category: cat, type: pt, time: tm, question: qt, explanation: exp };
        if (imgUrl) entry.imageUrl = imgUrl;
        if (hintVal) entry.hint = hintVal;
        if (wagerVal) entry.isWagerRound = true;
        if (blitzVal) entry.isBlitz = true;

        if (pt === 'MC') {
          var opts = [oA, oB, oC, oD].filter(Boolean);
          var ci = resChoice(rAns, opts);
          if (opts.length < 2 || ci === null) { outE.push({ rowNumber: rn, message: 'Soal MC wajib minimal 2 opsi & kunci valid.' }); continue; }
          entry.options = opts; entry.answer = ci;
        } else if (pt === 'TF') {
          var tfOpts = [oA || 'Benar (True)', oB || 'Salah (False)'];
          var u = rAns.toUpperCase();
          var tfi = (u === 'B' || u === 'SALAH' || u === 'FALSE' || u === 'S' || u === '2' || u === 'TIDAK' || u === 'F') ? 1 :
            (u === 'A' || u === '0' || u === '1' || u === 'BENAR' || u === 'TRUE' || u === 'YA' || u === 'T') ? 0 : null;
          if (tfi === null) { outE.push({ rowNumber: rn, message: 'Kunci TF tidak valid.' }); continue; }
          entry.options = tfOpts; entry.answer = tfi;
        } else if (pt === 'MS') {
          var msOpts = [oA, oB, oC, oD].filter(Boolean);
          var toks = rAns.split(/[,;|+&]+/).map(function(s) { return s.trim(); }).filter(Boolean);
          var idxs = [];
          for (var ti = 0; ti < toks.length; ti++) {
            var idx = resChoice(toks[ti], msOpts);
            if (idx !== null && idxs.indexOf(idx) === -1) idxs.push(idx);
          }
          idxs.sort(function(a, b) { return a - b; });
          if (msOpts.length < 2 || idxs.length === 0) { outE.push({ rowNumber: rn, message: 'Soal MS wajib minimal 2 opsi & kunci valid.' }); continue; }
          entry.options = msOpts; entry.answer = idxs;
        } else if (pt === 'ORDER') {
          var ordList = (rAns ? rAns.split(/[|>;]+/) : [oA, oB, oC, oD]).map(function(s) { return s.trim(); }).filter(Boolean).slice(0, 6);
          if (ordList.length < 2) { outE.push({ rowNumber: rn, message: 'Soal ORDER wajib minimal 2 item dipisah |.' }); continue; }
          entry.orderItems = ordList;
        } else if (pt === 'MATCH') {
          var rawPairs = (rAns ? rAns.split(/[|;\n]+/) : [oA, oB, oC, oD]).map(function(s) { return s.trim(); }).filter(Boolean);
          var mPairs = rawPairs.map(function(tok) {
            var eqIdx = tok.indexOf('=');
            var colIdx = tok.indexOf(':');
            var sepIdx = eqIdx >= 0 ? eqIdx : colIdx;
            if (sepIdx <= 0) return null;
            var left = tok.slice(0, sepIdx).trim();
            var right = tok.slice(sepIdx + 1).trim();
            return (left && right) ? { left: left, right: right } : null;
          }).filter(Boolean).slice(0, 6);
          if (mPairs.length < 2) { outE.push({ rowNumber: rn, message: 'Soal MATCH wajib minimal 2 pasangan Kiri=Kanan.' }); continue; }
          entry.matchPairs = mPairs;
        } else {
          var acc = rAns.split(/[;|,]+/).map(function(s) { return s.trim(); }).filter(Boolean);
          if (acc.length === 0) { outE.push({ rowNumber: rn, message: 'Soal TEXT wajib mengisi kunci jawaban.' }); continue; }
          entry.acceptedAnswers = acc;
        }
        outQ.push(entry);
      }
      return { questions: outQ, errors: outE, format: fmt };
    }

    function openImportModal() {
      document.getElementById('csv-import-textarea').value = '';
      document.getElementById('import-file-name').textContent = '';
      updateImportPreview();
      document.getElementById('modal-admin-import').classList.remove('hidden');
    }
    function closeImportModal() { document.getElementById('modal-admin-import').classList.add('hidden'); }
    function handleImportFileUpload(ev) {
      var file = ev.target.files && ev.target.files[0];
      if (!file) return;
      document.getElementById('import-file-name').textContent = 'File: ' + file.name;
      var reader = new FileReader();
      reader.onload = function() {
        document.getElementById('csv-import-textarea').value = String(reader.result || '');
        updateImportPreview();
      };
      reader.readAsText(file, 'utf-8');
      ev.target.value = '';
    }
    function updateImportPreview() {
      var raw = document.getElementById('csv-import-textarea').value || '';
      var sumBox = document.getElementById('import-preview-summary');
      var bApp = document.getElementById('btn-import-append');
      var bRep = document.getElementById('btn-import-replace');
      if (!raw.trim()) {
        sumBox.classList.add('hidden');
        bApp.disabled = true; bRep.disabled = true;
        bApp.textContent = 'Tambahkan ke Bank Soal (+0)';
        bRep.textContent = 'Gantikan Bank Soal (0 Soal)';
        return;
      }
      importPreviewResult = parseQuestionsImportClient(raw);
      var qc = importPreviewResult.questions.length;
      var ec = importPreviewResult.errors.length;
      sumBox.classList.remove('hidden');
      document.getElementById('import-valid-count').textContent = qc + ' soal valid siap dikonversi (' + importPreviewResult.format.toUpperCase() + ')';
      var errCntEl = document.getElementById('import-error-count');
      var errBox = document.getElementById('import-errors-box');
      if (ec > 0) {
        errCntEl.classList.remove('hidden'); errCntEl.textContent = ec + ' baris dilewati';
        errBox.classList.remove('hidden');
        errBox.innerHTML = importPreviewResult.errors.map(function(er) { return '<div><strong>Baris ' + er.rowNumber + ':</strong> ' + escapeHtml(er.message) + '</div>'; }).join('');
      } else {
        errCntEl.classList.add('hidden'); errBox.classList.add('hidden');
      }
      var listBox = document.getElementById('import-preview-list');
      if (qc > 0) {
        listBox.classList.remove('hidden');
        listBox.innerHTML = importPreviewResult.questions.slice(0, 20).map(function(q, i) {
          return '<div class="border-b border-[#23304C]/70 last:border-none pb-2 last:pb-0 text-xs">' +
            '<div class="flex justify-between text-slate-400"><span><strong class="text-white">#' + (i + 1) + '</strong> · ' + escapeHtml(q.category) + ' · ' + q.type + '</span><span class="text-emerald-400 font-semibold">Kunci: ' + escapeHtml(getCorrectAnswerDisplay(q)) + '</span></div>' +
            '<p class="text-slate-100 font-semibold truncate">' + escapeHtml(q.question) + '</p></div>';
        }).join('');
      } else listBox.classList.add('hidden');

      bApp.disabled = qc === 0; bRep.disabled = qc === 0;
      bApp.textContent = 'Tambahkan ke Bank Soal (+' + qc + ')';
      bRep.textContent = 'Gantikan Bank Soal (' + qc + ' Soal)';
    }
    function confirmQuestionImport(mode) {
      var imp = importPreviewResult.questions;
      if (!imp || imp.length === 0) return;
      var next = mode === 'replace' ? imp : questions.concat(imp);
      syncQuestionsToStorageAndCloud(next);
      closeImportModal();
      showToast(mode === 'replace' ? ('Bank soal diganti dengan ' + imp.length + ' soal!') : (imp.length + ' soal berhasil ditambahkan!'));
    }

    function exportQuestionsToCsvString(qList) {
      var headers = ['kategori', 'tipe', 'waktu', 'pertanyaan', 'opsi_a', 'opsi_b', 'opsi_c', 'opsi_d', 'jawaban', 'pembahasan', 'gambar', 'petunjuk', 'taruhan', 'blitz'];
      var letters = ['A', 'B', 'C', 'D'];
      function esc(v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }
      var rows = qList.map(function(q) {
        var opts = q.options || [];
        var ans = '';
        if (q.type === 'MC' || q.type === 'TF') ans = letters[q.answer] || 'A';
        else if (q.type === 'MS') ans = (q.answer || []).map(function(i) { return letters[i]; }).filter(Boolean).join(',');
        else if (q.type === 'ORDER') ans = (q.orderItems || []).join(' | ');
        else if (q.type === 'MATCH') ans = (q.matchPairs || []).map(function(p) { return p.left + '=' + p.right; }).join(' | ');
        else ans = (q.acceptedAnswers || []).join('; ');
        var blankOpts = q.type === 'TEXT' || q.type === 'ORDER' || q.type === 'MATCH';
        return [
          esc(q.category), esc(q.type), q.time || 25, esc(q.question),
          esc(blankOpts ? '' : (opts[0] || '')), esc(blankOpts ? '' : (opts[1] || '')),
          esc(blankOpts ? '' : (opts[2] || '')), esc(blankOpts ? '' : (opts[3] || '')),
          esc(ans), esc(q.explanation || ''), esc(q.imageUrl || ''),
          esc(q.hint || ''), q.isWagerRound ? '1' : '', q.isBlitz ? '1' : ''
        ].join(',');
      });
      return '\uFEFF' + [headers.join(',')].concat(rows).join('\n');
    }
    function triggerCsvDownload(content, filename) {
      var blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function() { URL.revokeObjectURL(url); }, 1000);
    }
    function exportQuestionsCsv() {
      triggerCsvDownload(exportQuestionsToCsvString(questions), 'bank_soal_kuis_' + new Date().toISOString().slice(0, 10) + '.csv');
      showToast(questions.length + ' soal berhasil diekspor ke CSV!');
    }
    function downloadQuestionCsvTemplate() {
      var tpl = [
        { category: 'Wawasan Nusantara', type: 'MC', time: 25, question: 'Apa nama ibu kota Provinsi Kalimantan Timur?', options: ['Balikpapan', 'Samarinda', 'Pontianak', 'Banjarmasin'], answer: 1, explanation: 'Samarinda adalah ibu kota resmi Kalimantan Timur.' },
        { category: 'Manusia & Hewan', type: 'TF', time: 20, question: 'Lumba-lumba bernapas menggunakan paru-paru.', options: ['Benar (True)', 'Salah (False)'], answer: 0, explanation: 'Lumba-lumba adalah mamalia laut.' },
        BONUS_INTERACTIVE_QUESTIONS[0],
        BONUS_INTERACTIVE_QUESTIONS[2]
      ];
      triggerCsvDownload(exportQuestionsToCsvString(tpl), 'template_soal_kuis.csv');
      showToast('Template CSV soal berhasil diunduh!');
    }
    function exportScoresCsv() {
      var sorted = cloudLeaderboard.slice().sort(function(a, b) { return (b.score || 0) - (a.score || 0); });
      var headers = ['Rank', 'Nama Peserta', 'Tim', 'Benar', 'Total Soal', 'Skor', 'Soal Salah', 'Total Waktu (Detik)', 'Waktu Selesai', 'ID Perangkat'];
      function esc(v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }
      var rows = sorted.map(function(p, idx) {
        var hist = Array.isArray(p.history) ? p.history : [];
        var wrong = hist.map(function(h, i) { return !h.isCorrect ? ('No.' + (i + 1)) : null; }).filter(Boolean).join('; ') || 'Tidak ada';
        var totalSec = hist.reduce(function(s, h) { return s + (Number(h.timeTaken) || 0); }, 0);
        return [idx + 1, esc(p.name), esc(p.teamName || 'Solo'), p.correct || 0, p.totalQuestions || questions.length, p.score || 0, esc(wrong), totalSec || '-', esc(p.completedAt ? new Date(p.completedAt).toLocaleString('id-ID') : '-'), esc(p.deviceId || '-')].join(',');
      });
      triggerCsvDownload('\uFEFF' + [headers.join(',')].concat(rows).join('\n'), 'hasil_kuis_nusantara_' + new Date().toISOString().slice(0, 10) + '.csv');
      showToast('File CSV berhasil diunduh!');
    }

    // ==================== CLOUD CALLBACKS ====================
    window.onCloudStatus = function(ok, msg) {
      var dot = document.getElementById('cloud-status-dot');
      var txt = document.getElementById('cloud-status-text');
      if (dot) dot.className = 'w-2 h-2 rounded-full shrink-0 ' + (ok ? 'bg-emerald-400' : 'bg-rose-500');
      if (txt) txt.textContent = msg;
    };
    window.onCloudLeaderboard = function(list) {
      cloudLeaderboard = list || [];
      var found = null;
      for (var i = 0; i < cloudLeaderboard.length; i++) {
        if (cloudLeaderboard[i].deviceId === myDeviceId) { found = cloudLeaderboard[i]; break; }
      }
      if (found) {
        mySavedRecord = found;
        hasPlayedThisDevice = true;
        safeSetStorage(getCompletedRecordKey(), JSON.stringify(found));
      } else if (!isAutostartDemo) {
        if (safeGetStorage(getCompletedRecordKey())) safeRemoveStorage(getCompletedRecordKey());
        mySavedRecord = null;
        hasPlayedThisDevice = false;
      }
      updateLobbyUI();
      renderLiveLeaderboardModal();
      if ((currentSessionMode === 'ended' || isSessionTimeExpired()) && cloudLeaderboard.length > 0) {
        archiveCurrentClassToGallery();
      }
      if (activeScreen === 'leaderboard') renderLeaderboardScreen();
      if (activeScreen === 'admin') { renderAdminStats(); renderAdminLiveLeaderboard(); }
      renderAdminProjector();
    };
    window.onCloudClassGallery = function(items) {
      cloudClassGallery = items || [];
      completedClassesGallery = mergeCompletedClassSummaries(cloudClassGallery, loadLocalClassGallery());
      saveLocalClassGallery(completedClassesGallery);
      renderLobbyGalleryPreview();
      if (activeScreen === 'gallery') renderGalleryScreen();
    };
    window.onCloudQuestions = function(items) {
      if (Array.isArray(items) && items.length > 0) {
        questions = items;
        safeSetStorage(getCustomQuestionsKey(), JSON.stringify(items));
        updateLobbyUI();
        if (activeScreen === 'admin') renderAdminBankSoal();
      }
    };
    window.onCloudSession = function(s) {
      if (isAutostartDemo || !s || !s.mode) return;
      currentSessionState = s;
      currentSessionMode = s.mode;
      currentLiveRunId = s.runId || 'default';
      if (s.mode === 'unconfigured' || s.mode === 'free_waiting' || s.mode === 'live_waiting') {
        autoFinishTriggered = false;
      }
      if (activeScreen === 'quiz' && settings.hostPaced && s.mode === 'live_started' && !isEliminated) {
        var hpBadge = document.getElementById('quiz-host-paced-phase');
        if (hpBadge) hpBadge.textContent = s.syncPhase === 'reveal' ? 'Pembahasan' : 'Menjawab';
        if (typeof s.syncQuestionIndex === 'number' && s.syncQuestionIndex !== currentQuestionIndex) {
          if (s.syncQuestionIndex >= playDeck.length) {
            finishQuiz();
            return;
          }
          currentQuestionIndex = s.syncQuestionIndex;
          hostPacedSyncedIndex = s.syncQuestionIndex;
          hostPacedSyncedPhase = s.syncPhase || 'question';
          var fbBox = document.getElementById('feedback-box');
          if (fbBox) fbBox.classList.add('hidden');
          loadQuestion();
          startQuestionTimer();
        } else if (s.syncPhase === 'reveal' && hostPacedSyncedPhase !== 'reveal') {
          hostPacedSyncedPhase = 'reveal';
          if (questionFeedbackShown && lastFeedbackMeta && lastFeedbackMeta.q) {
            openQuestionFeedbackPopup(lastFeedbackMeta.isCorrect, lastFeedbackMeta.correctAns, lastFeedbackMeta.isTimeout, lastFeedbackMeta.earned, lastFeedbackMeta.q, lastFeedbackMeta.meta);
          } else if (!questionFeedbackShown) {
            handleTimeout();
          }
        }
      }
      ensureSessionCountdownInterval();
      handleSessionClockTick();
      updateLobbyUI();
      renderAdminProjector();
    };
    window.onCloudBossState = function(bState) {
      if (!bState || isAutostartDemo) return;
      bossState = bState;
      if (activeScreen === 'quiz') renderBossRaidHud(false);
      if (activeScreen === 'leaderboard') renderLeaderboardScreen();
      renderAdminProjector();
    };
    window.onCloudLiveReactions = function(items) {
      liveReactions = Array.isArray(items) ? items : [];
      if (activeScreen === 'quiz') renderLiveReactionsStream();
      if (isAdminProjectorOpen) renderLiveReactionsStream();
    };
    window.onCloudSettings = function(cfg) {
      if (isAutostartDemo || !cfg || typeof cfg !== 'object') return;
      settings = Object.assign({}, DEFAULT_QUIZ_SETTINGS, cfg);
      if (initialCompactFlag) settings.compactMode = true;
      safeSetStorage(getSettingsKey(), JSON.stringify(settings));
      updateLobbyUI();
    };
    window.onCloudWaiting = function(list) {
      waitingPlayers = list || [];
      renderWaitingRoom();
      if (activeScreen === 'admin') renderAdminSessionControls();
      renderAdminProjector();
    };
    window.onCloudActive = function(list) {
      activePlayers = list || [];
      updateLobbyUI();
      renderLiveLeaderboardModal();
      if (activeScreen === 'leaderboard') renderLeaderboardScreen();
      if (activeScreen === 'admin') renderAdminSessionControls();
      renderAdminProjector();
    };
    window.onCloudSabotage = function(ev) {
      if (!ev || ev.targetDeviceId !== myDeviceId || activeScreen !== 'quiz' || !isPowerupEnabled(ev.type)) return;
      if (ev.type === 'FREEZE_LEADER') triggerIncomingFreeze(ev.attackerName);
      else if (ev.type === 'TORNADO') triggerIncomingTornado(ev.attackerName);
      else if (ev.type === 'GLITCH_SHUFFLE') {
        if (immuneQuestionsRemaining > 0) {
          showToast('Perisai menangkis serangan ' + (ev.attackerName || 'lawan') + '!');
        } else {
          immuneQuestionsRemaining = 1;
          playFreezeFx();
          glitchShuffleForNext = true;
          showToast('Opsi jawabanmu akan diacak oleh ' + (ev.attackerName || 'lawan') + ' pada soal berikutnya!');
        }
      }
    };

    // Init UI immediately
    updateMuteButtonsUI();
    if (isAutostartDemo) {
      if (readUrlParam('voyage') === '1') settings.gameplayMode = 'voyage';
      var modeParam = readUrlParam('mode');
      if (modeParam) settings.gameplayMode = normalizeGameplayMode(modeParam);
      if (readUrlParam('wager') === '1') settings.wagerEnabled = true;
      if (readUrlParam('blitz') === '1') settings.blitzEnabled = true;
      if (readUrlParam('fever') === '0') settings.feverEnabled = false;
      if (readUrlParam('host_paced') === '1') settings.hostPaced = true;
      var livesParam = Number(readUrlParam('lives') || 0);
      if (livesParam >= 1 && livesParam <= 5) settings.startingLives = livesParam;
      var tParam = Number(readUrlParam('timer') || 0);
      if (isFinite(tParam) && tParam > 0) settings.quizDurationMinutes = tParam;
      currentSessionState = createStartedSessionState('free', 'autostart', settings.quizDurationMinutes, Date.now());
      var tmParam = (readUrlParam('team') || '').trim();
      if (tmParam) { teamModeChoice = 'team'; teamName = tmParam; }
      if (readUrlParam('live_lb') === '1') settings.showLiveLeaderboardToPlayers = true;
      var gamParam = readUrlParam('gamification');
      if (gamParam === '0') settings.gamificationEnabled = false;
      else if (gamParam === '1') settings.gamificationEnabled = true;
      updateLobbyUI();
      startGameplay('Pemain Uji', 'free', 'autostart', true, true);
    } else {
      showScreen('login');
      updateLobbyUI();
    }
  </script>

  <script type="module">
    import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
    import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInAnonymously, signInWithPopup, signOut } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
    import { getFirestore, collection, doc, getDoc, setDoc, deleteDoc, getDocs, onSnapshot, runTransaction } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

    var db = null;
    var auth = null;
    var isCloudAuthVerified = false;
    var isCloudParticipant = false;
    var currentRoomAppId = window.getRoomFirebaseAppId ? window.getRoomFirebaseAppId(window.activeRoomCode || '') : ${JSON.stringify(defaultAppId)};
    var activeUnsubs = [];
    var galleryUnsub = null;
    var lastSabotageTs = 0;

    function clearSubscriptions() {
      activeUnsubs.forEach(function(u) { try { u(); } catch (e) {} });
      activeUnsubs = [];
    }
    function clearGallerySubscription() {
      if (galleryUnsub) { try { galleryUnsub(); } catch (e) {} galleryUnsub = null; }
    }
    function getUid() {
      return (auth && auth.currentUser && auth.currentUser.uid) ? auth.currentUser.uid : undefined;
    }
    function mapGoogleAuthErr(err) {
      var code = (err && err.code) ? String(err.code) : '';
      if (code === 'auth/popup-closed-by-user') return 'Jendela login Google ditutup sebelum selesai.';
      if (code === 'auth/popup-blocked') return 'Popup login diblokir browser. Izinkan popup untuk situs ini lalu coba lagi.';
      if (code === 'auth/cancelled-popup-request') return 'Permintaan login sebelumnya masih berjalan.';
      if (code === 'auth/unauthorized-domain') {
        var h = (typeof window !== 'undefined' && window.location && window.location.hostname) ? window.location.hostname : '';
        return h
          ? ('Domain "' + h + '" belum diotorisasi di Firebase Console (Authentication → Settings → Authorized domains). Tambahkan domain ini atau masuk sebagai Tamu (Cloud).')
          : 'Domain belum diotorisasi di Firebase Console. Anda dapat masuk sebagai Tamu atau menambahkan domain ini.';
      }
      if (code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation') return 'Login Tamu Cloud (Anonymous) belum diaktifkan di Firebase Console. Aktifkan di Authentication → Sign-in method atau pilih Mode Lokal.';
      if (code === 'auth/network-request-failed') return 'Koneksi jaringan bermasalah. Periksa internet Anda.';
      return (err && err.message) ? String(err.message) : 'Gagal masuk ke Cloud.';
    }
    async function buildAuthProfile(user) {
      if (!user) return null;
      if (user.isAnonymous) {
        return {
          uid: user.uid,
          displayName: 'Tamu Cloud',
          email: '',
          photoURL: undefined,
          isAdmin: false,
          isAnonymous: true,
          emailVerified: false
        };
      }
      if (!user.emailVerified || !user.email) return null;
      var email = String(user.email || '').trim().toLowerCase();
      var isAdmin = email === 'ryandradvn@gmail.com';
      if (!isAdmin && db) {
        try {
          var aSnap = await getDoc(doc(db, 'admins', user.uid));
          if (aSnap.exists()) isAdmin = true;
        } catch (e) {}
      }
      var fallbackName = email ? email.split('@')[0] : 'Peserta';
      return {
        uid: user.uid,
        displayName: String(user.displayName || fallbackName).trim().slice(0, 60),
        email: String(user.email || ''),
        photoURL: user.photoURL || undefined,
        isAdmin: isAdmin,
        isAnonymous: false,
        emailVerified: Boolean(user.emailVerified)
      };
    }

    function subscribeGallery() {
      if (!db || !isCloudParticipant) return;
      clearGallerySubscription();
      galleryUnsub = onSnapshot(collection(db, 'artifacts', ${JSON.stringify(defaultAppId)}, 'public', 'data', 'class_gallery'), function(snap) {
        var gList = [];
        snap.forEach(function(d) { gList.push(d.data()); });
        if (window.onCloudClassGallery) window.onCloudClassGallery(gList);
      }, function() {});
    }

    function subscribeRoom(code) {
      if (!db || !isCloudParticipant) return;
      clearSubscriptions();
      currentRoomAppId = window.getRoomFirebaseAppId ? window.getRoomFirebaseAppId(code) : ${JSON.stringify(defaultAppId)};
      var base = ['artifacts', currentRoomAppId, 'public', 'data'];

      activeUnsubs.push(onSnapshot(collection(db, base[0], base[1], base[2], base[3], 'leaderboard'), function(snap) {
        if (window.onCloudStatus) window.onCloudStatus(true, 'Cloud Terhubung');
        var list = [];
        snap.forEach(function(d) { list.push(d.data()); });
        if (window.onCloudLeaderboard) window.onCloudLeaderboard(list);
      }, function() {
        if (window.onCloudStatus) window.onCloudStatus(false, 'Cek Rules Firestore!');
      }));

      activeUnsubs.push(onSnapshot(doc(db, base[0], base[1], base[2], base[3], 'config', 'questions_v2'), function(snap) {
        if (snap.exists() && snap.data().items && window.onCloudQuestions) window.onCloudQuestions(snap.data().items);
      }, function() {}));
      activeUnsubs.push(onSnapshot(doc(db, base[0], base[1], base[2], base[3], 'config', 'session'), function(snap) {
        if (!window.onCloudSession) return;
        if (snap.exists()) window.onCloudSession(snap.data());
        else window.onCloudSession({ mode: 'unconfigured', runId: 'default', updatedAt: 0 });
      }, function() {}));
      activeUnsubs.push(onSnapshot(doc(db, base[0], base[1], base[2], base[3], 'config', 'settings'), function(snap) {
        if (snap.exists() && window.onCloudSettings) window.onCloudSettings(snap.data());
      }, function() {}));
      activeUnsubs.push(onSnapshot(collection(db, base[0], base[1], base[2], base[3], 'waiting_room'), function(snap) {
        var list = [];
        snap.forEach(function(d) { list.push(d.data()); });
        list.sort(function(a, b) { return (a.joinedAt || 0) - (b.joinedAt || 0); });
        if (window.onCloudWaiting) window.onCloudWaiting(list);
      }, function() {}));
      activeUnsubs.push(onSnapshot(collection(db, base[0], base[1], base[2], base[3], 'active_players'), function(snap) {
        var list = [];
        snap.forEach(function(d) { list.push(d.data()); });
        if (window.onCloudActive) window.onCloudActive(list);
      }, function() {}));
      activeUnsubs.push(onSnapshot(doc(db, base[0], base[1], base[2], base[3], 'config', 'boss_state'), function(snap) {
        if (snap.exists() && window.onCloudBossState) window.onCloudBossState(snap.data());
      }, function() {}));
      activeUnsubs.push(onSnapshot(collection(db, base[0], base[1], base[2], base[3], 'live_reactions'), function(snap) {
        var rList = [];
        snap.forEach(function(d) { rList.push(d.data()); });
        rList.sort(function(a, b) { return (a.createdAt || 0) - (b.createdAt || 0); });
        if (window.onCloudLiveReactions) window.onCloudLiveReactions(rList);
      }, function() {}));
      activeUnsubs.push(onSnapshot(doc(db, base[0], base[1], base[2], base[3], 'sabotage', window.myDeviceId), function(snap) {
        if (snap.exists()) {
          var s = snap.data();
          if (s && s.createdAt && s.createdAt > lastSabotageTs && Date.now() - s.createdAt < 20000) {
            lastSabotageTs = s.createdAt;
            if (window.onCloudSabotage) window.onCloudSabotage(s);
          }
        }
      }, function() {}));
    }

    (function initCloud() {
      try {
        var app = initializeApp(window.FIREBASE_CONFIG);
        auth = getAuth(app);
        db = window.FIREBASE_CONFIG && window.FIREBASE_CONFIG.firestoreDatabaseId
          ? getFirestore(app, window.FIREBASE_CONFIG.firestoreDatabaseId)
          : getFirestore(app);
        onAuthStateChanged(auth, async function(user) {
          if (user && !user.isAnonymous && !user.emailVerified) {
            try { void signOut(auth); } catch (e) {}
          }
          var profile = await buildAuthProfile(user);
          isCloudParticipant = Boolean(profile);
          isCloudAuthVerified = Boolean(profile && !profile.isAnonymous && profile.emailVerified);
          if (window.onAuthProfileChanged) window.onAuthProfileChanged(profile);
          if (isCloudParticipant) {
            subscribeGallery();
            subscribeRoom(window.activeRoomCode || '');
          } else {
            clearSubscriptions();
            clearGallerySubscription();
            if (window.onCloudStatus) window.onCloudStatus(false, 'Mode Lokal / Tamu');
          }
        });
      } catch (err) {
        if (window.onAuthProfileChanged) window.onAuthProfileChanged(null);
        if (window.onCloudStatus) window.onCloudStatus(false, 'Mode Offline / Lokal');
      }
    })();

    function stripUndefined(val) {
      if (Array.isArray(val)) return val.map(stripUndefined);
      if (val && typeof val === 'object') {
        var out = {};
        Object.keys(val).forEach(function(k) {
          if (val[k] !== undefined) out[k] = stripUndefined(val[k]);
        });
        return out;
      }
      return val;
    }

    window.signInAnonymouslyCloud = async function() {
      if (!auth) throw new Error('Firebase Auth belum siap.');
      try {
        var cred = await signInAnonymously(auth);
        return await buildAuthProfile(cred.user);
      } catch (err) {
        if (err && !err.friendlyMessage) err.friendlyMessage = mapGoogleAuthErr(err);
        throw err;
      }
    };

    window.signInWithGooglePopupCloud = async function() {
      if (!auth) throw new Error('Firebase Auth belum siap.');
      var provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      try {
        var cred = await signInWithPopup(auth, provider);
        if (!cred.user || cred.user.isAnonymous || !cred.user.emailVerified) {
          var unv = new Error('Email belum terverifikasi');
          unv.friendlyMessage = 'Gunakan akun Gmail yang sudah terverifikasi.';
          throw unv;
        }
        var profile = await buildAuthProfile(cred.user);
        if (db && profile) {
          try {
            await setDoc(doc(db, 'users', profile.uid), stripUndefined({
              uid: profile.uid,
              displayName: profile.displayName,
              email: profile.email,
              photoURL: profile.photoURL,
              role: profile.isAdmin ? 'admin' : 'player',
              lastRoomCode: window.activeRoomCode || '',
              updatedAt: new Date().toISOString().slice(0, 64)
            }), { merge: true });
          } catch (e) {}
        }
        return profile;
      } catch (err) {
        if (err && !err.friendlyMessage) err.friendlyMessage = mapGoogleAuthErr(err);
        throw err;
      }
    };
    window.signOutFirebaseCloud = async function() {
      if (!auth) return;
      clearSubscriptions();
      clearGallerySubscription();
      isCloudAuthVerified = false;
      isCloudParticipant = false;
      await signOut(auth);
    };

    window.switchFirebaseRoom = function(newCode) {
      if (isCloudParticipant) subscribeRoom(newCode);
    };
    window.saveSessionStateToCloud = async function(payload) { if (!db || !isCloudAuthVerified) return; try { await setDoc(doc(db, 'artifacts', currentRoomAppId, 'public', 'data', 'config', 'session'), stripUndefined(Object.assign({}, payload, { hostUid: getUid() }))); } catch (e) {} };
    window.saveQuizSettingsToCloud = async function(cfg) { if (!db || !isCloudAuthVerified) return; try { await setDoc(doc(db, 'artifacts', currentRoomAppId, 'public', 'data', 'config', 'settings'), stripUndefined(Object.assign({}, cfg, { updatedAt: Date.now(), hostUid: getUid() }))); } catch (e) {} };
    window.joinWaitingRoomCloud = async function(p) { if (!db || !isCloudParticipant) return; try { await setDoc(doc(db, 'artifacts', currentRoomAppId, 'public', 'data', 'waiting_room', p.deviceId), stripUndefined(Object.assign({}, p, { ownerUid: getUid() }))); } catch (e) {} };
    window.leaveWaitingRoomCloud = async function(id) { if (!db || !isCloudParticipant || !id) return; try { await deleteDoc(doc(db, 'artifacts', currentRoomAppId, 'public', 'data', 'waiting_room', id)); } catch (e) {} };
    window.upsertActivePlayerCloud = async function(p) { if (!db || !isCloudParticipant || !p.deviceId) return; try { await setDoc(doc(db, 'artifacts', currentRoomAppId, 'public', 'data', 'active_players', p.deviceId), stripUndefined(Object.assign({}, p, { ownerUid: getUid() }))); } catch (e) {} };
    window.unregisterActivePlayerCloud = async function(id) { if (!db || !isCloudParticipant || !id) return; try { await deleteDoc(doc(db, 'artifacts', currentRoomAppId, 'public', 'data', 'active_players', id)); } catch (e) {} };
    window.clearActiveSessionPlayersCloud = async function() {
      if (!db || !isCloudAuthVerified) return;
      try {
        var sA = await getDocs(collection(db, 'artifacts', currentRoomAppId, 'public', 'data', 'active_players'));
        var sW = await getDocs(collection(db, 'artifacts', currentRoomAppId, 'public', 'data', 'waiting_room'));
        var dels = [];
        sA.forEach(function(d) { dels.push(deleteDoc(d.ref)); });
        sW.forEach(function(d) { dels.push(deleteDoc(d.ref)); });
        await Promise.all(dels);
      } catch (e) {}
    };
    window.saveScoreToCloud = async function(rec) { if (!db || !isCloudParticipant) return false; try { await setDoc(doc(db, 'artifacts', currentRoomAppId, 'public', 'data', 'leaderboard', rec.deviceId), stripUndefined(Object.assign({}, rec, { ownerUid: getUid() }))); return true; } catch (e) { return false; } };
    window.fetchCloudLeaderboardOnce = async function() {
      if (!db || !isCloudParticipant) return null;
      try {
        var snap = await getDocs(collection(db, 'artifacts', currentRoomAppId, 'public', 'data', 'leaderboard'));
        var list = []; snap.forEach(function(d) { list.push(d.data()); });
        return list;
      } catch (e) { return null; }
    };
    window.saveQuestionsToCloud = async function(items) { if (!db || !isCloudAuthVerified) return false; try { await setDoc(doc(db, 'artifacts', currentRoomAppId, 'public', 'data', 'config', 'questions_v2'), stripUndefined({ items: items, updatedAt: new Date().toISOString(), hostUid: getUid() })); return true; } catch (e) { return false; } };
    window.sendSabotageToCloud = async function(payload) { if (!db || !isCloudParticipant || !payload.targetDeviceId) return; try { await setDoc(doc(db, 'artifacts', currentRoomAppId, 'public', 'data', 'sabotage', payload.targetDeviceId), stripUndefined(Object.assign({}, payload, { attackerUid: getUid() }))); } catch (e) {} };
    window.deleteSingleParticipantFromCloud = async function(id) { if (!db || !isCloudAuthVerified || !id) return; try { await deleteDoc(doc(db, 'artifacts', currentRoomAppId, 'public', 'data', 'leaderboard', id)); } catch (e) {} };
    window.resetCloudLeaderboard = async function() {
      if (!db || !isCloudAuthVerified) return;
      try {
        var snap = await getDocs(collection(db, 'artifacts', currentRoomAppId, 'public', 'data', 'leaderboard'));
        var dels = []; snap.forEach(function(d) { dels.push(deleteDoc(d.ref)); });
        await Promise.all(dels);
      } catch (e) {}
    };
    window.saveCompletedClassToCloud = async function(summary) {
      if (!db || !isCloudAuthVerified || !summary || !summary.id) return;
      try { await setDoc(doc(db, 'artifacts', ${JSON.stringify(defaultAppId)}, 'public', 'data', 'class_gallery', summary.id), stripUndefined(Object.assign({}, summary, { hostUid: getUid() }))); } catch (e) {}
    };
    window.initBossRaidStateToCloud = async function(bState) {
      if (!db || !isCloudParticipant || !bState) return;
      try {
        var ref = doc(db, 'artifacts', currentRoomAppId, 'public', 'data', 'config', 'boss_state');
        var snap = await getDoc(ref);
        if (!snap.exists() || (snap.data() && snap.data().runId !== bState.runId)) {
          await setDoc(ref, stripUndefined(bState));
        }
      } catch (e) {}
    };
    window.applyBossDamageTransactionCloud = async function(attackerName, dmg, isCrit) {
      if (!db || !isCloudParticipant || dmg <= 0) return;
      try {
        var ref = doc(db, 'artifacts', currentRoomAppId, 'public', 'data', 'config', 'boss_state');
        await runTransaction(db, async function(tx) {
          var snap = await tx.get(ref);
          if (!snap.exists()) return;
          var cur = snap.data();
          var nextHp = Math.max(0, (Number(cur.currentHp) || 0) - dmg);
          var ratio = cur.maxHp > 0 ? nextHp / cur.maxHp : 0;
          var nextPhase = ratio <= 0.33 ? 3 : ratio <= 0.66 ? 2 : 1;
          var nextData = Object.assign({}, cur, {
            currentHp: nextHp,
            phase: nextPhase,
            totalHits: (Number(cur.totalHits) || 0) + 1,
            lastAttackerName: attackerName,
            lastDamage: dmg,
            lastDamageAt: Date.now()
          });
          if (nextPhase > (cur.phase || 1)) nextData.bossCounterAttackAt = Date.now();
          if (nextHp === 0 && !cur.defeatedAt) nextData.defeatedAt = Date.now();
          tx.set(ref, stripUndefined(nextData));
        });
      } catch (e) {}
    };
    window.sendLiveReactionToCloud = async function(item) {
      if (!db || !isCloudParticipant || !item || !item.deviceId) return;
      try {
        await setDoc(doc(db, 'artifacts', currentRoomAppId, 'public', 'data', 'live_reactions', item.deviceId), stripUndefined(Object.assign({}, item, { ownerUid: getUid() })));
      } catch (e) {}
    };
  </script>
</body>`;
}
