import { ALL_POWERUP_IDS, MAX_POWERUP_SLOTS, POWERUP_CATALOG } from './questions';
import type {
  ActivePlayer,
  AuthUserProfile,
  CompletedClassSummary,
  GameplayMode,
  MergedLeaderboardRow,
  OwnedRoom,
  PlayerRecord,
  PowerupId,
  PowerupKind,
  Question,
  QuestionHistoryItem,
  QuestionPack,
  QuizSettings,
  SessionMode,
  SessionState,
  SharedQuestionPack,
  TeamLeaderboardEntry,
  UserQuizHistoryEntry,
  VoyageCheckpoint,
  VoyageProgressState,
  WaitingPlayer,
} from './types';

export const STALE_ACTIVE_PLAYER_MS = 30 * 60 * 1000; // 30 menit
export const DEFAULT_FIREBASE_APP_ID = 'quizmrng-public-v1';

export function sanitizeRoomCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 20);
}

export function getRoomFirebaseAppId(roomCode: string): string {
  const clean = sanitizeRoomCode(roomCode);
  if (!clean || clean === 'DEFAULT') return DEFAULT_FIREBASE_APP_ID;
  return `quizmrng-room-${clean}`;
}

export function generateDefaultRoomCode(prefix = 'RUANG'): string {
  const cleanPrefix = sanitizeRoomCode(prefix).slice(0, 10) || 'RUANG';
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return sanitizeRoomCode(`${cleanPrefix}-${suffix}`);
}

export function sanitizeImageUrl(raw?: string): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('/')
  ) {
    return trimmed;
  }
  return '';
}

export interface CategorySummaryItem {
  key: string;
  label: string;
  count: number;
  hint: string;
  accent: string;
  kind: 'animals' | 'logic' | 'nusantara' | 'custom';
}

const KNOWN_CATEGORY_META: Record<
  string,
  Pick<CategorySummaryItem, 'hint' | 'accent' | 'kind'>
> = {
  'Manusia & Hewan': {
    hint: 'Anatomi tubuh, satwa unik, dan adaptasi biologi.',
    accent: 'text-emerald-400',
    kind: 'animals',
  },
  'Logika & Hitungan': {
    hint: 'Teka-teki logika, deret angka, dan aritmatika cepat.',
    accent: 'text-sky-400',
    kind: 'logic',
  },
  'Wawasan Nusantara': {
    hint: 'Geografi kepulauan, flora-fauna endemik, dan budaya.',
    accent: 'text-amber-400',
    kind: 'nusantara',
  },
};

export function getDynamicCategoryStats(
  questions: Question[]
): CategorySummaryItem[] {
  const counts = new Map<string, number>();
  questions.forEach((q) => {
    const key = (q.category || 'Umum').trim() || 'Umum';
    counts.set(key, (counts.get(key) || 0) + 1);
  });

  const customAccents = [
    'text-fuchsia-400',
    'text-cyan-400',
    'text-rose-400',
    'text-emerald-400',
  ];
  let customIdx = 0;

  return Array.from(counts.entries()).map(([key, count]) => {
    const known = KNOWN_CATEGORY_META[key];
    if (known) {
      return {
        key,
        label: key,
        count,
        hint: known.hint,
        accent: known.accent,
        kind: known.kind,
      };
    }
    const accent = customAccents[customIdx % customAccents.length];
    customIdx++;
    return {
      key,
      label: key,
      count,
      hint: `Topik khusus kategori ${key} (${count} pertanyaan siap dikerjakan).`,
      accent,
      kind: 'custom',
    };
  });
}

export function prepareQuizDeck(
  questions: Question[],
  settings: Pick<QuizSettings, 'shuffleQuestions' | 'questionLimit'>,
  rng: () => number = Math.random
): Question[] {
  const deck = [...questions];
  if (settings.shuffleQuestions) {
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
  }
  const limit = Math.max(0, Math.floor(Number(settings.questionLimit) || 0));
  if (limit > 0 && limit < deck.length) {
    return deck.slice(0, limit);
  }
  return deck;
}

export function computeShuffledOrder(
  length: number,
  shouldShuffle: boolean,
  rng: () => number = Math.random
): number[] {
  const arr = Array.from({ length }, (_, i) => i);
  if (shouldShuffle && arr.length > 1) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  }
  return arr;
}

export function getPlayerRankInfo(
  leaderboard: PlayerRecord[],
  deviceId: string
): { rank: number | null; total: number } {
  const sorted = [...leaderboard].sort((a, b) => (b.score || 0) - (a.score || 0));
  const idx = sorted.findIndex((p) => p.deviceId === deviceId);
  return {
    rank: idx >= 0 ? idx + 1 : null,
    total: sorted.length,
  };
}

export function filterQuestionsForAdmin(
  questions: Question[],
  query: string,
  categoryFilter: string = 'ALL',
  typeFilter: string = 'ALL'
): Array<{ question: Question; index: number }> {
  const qLower = query.trim().toLowerCase();
  return questions
    .map((question, index) => ({ question, index }))
    .filter(({ question }) => {
      if (categoryFilter !== 'ALL' && question.category !== categoryFilter) {
        return false;
      }
      if (typeFilter !== 'ALL' && question.type !== typeFilter) {
        return false;
      }
      if (qLower) {
        const hay = `${question.question} ${question.category} ${question.explanation || ''}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });
}

export function getStreakRewardTarget(totalQuestions: number): number {
  return Math.max(3, Math.round((totalQuestions || 30) * 0.25));
}

export function getDebuffMilestones(totalQuestions: number): number[] {
  const milestones: number[] = [];
  if (totalQuestions >= 6) {
    milestones.push(Math.ceil(totalQuestions / 2));
  }
  for (let m = 10; m <= totalQuestions; m += 10) {
    if (!milestones.includes(m)) {
      milestones.push(m);
    }
  }
  return milestones.sort((a, b) => a - b);
}

export function normalizeTextAnswer(input: string): string {
  return input.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function evaluateAnswer(
  question: Question,
  selection: number | number[] | string
): {
  isCorrect: boolean;
  userAnswerText: string;
  correctAnswerText: string;
} {
  if (question.type === 'MC' || question.type === 'TF') {
    const selectedIdx = typeof selection === 'number' ? selection : -1;
    const correctIdx = typeof question.answer === 'number' ? question.answer : 0;
    const opts = question.options || [];
    return {
      isCorrect: selectedIdx === correctIdx,
      userAnswerText: opts[selectedIdx] ?? 'Tidak dijawab',
      correctAnswerText: opts[correctIdx] ?? '',
    };
  }

  if (question.type === 'MS') {
    const selectedArr = Array.isArray(selection)
      ? [...selection].sort((a, b) => a - b)
      : [];
    const correctArr = Array.isArray(question.answer)
      ? [...question.answer].sort((a, b) => a - b)
      : [];
    const opts = question.options || [];
    const isCorrect =
      selectedArr.length === correctArr.length &&
      selectedArr.every((v, i) => v === correctArr[i]);
    return {
      isCorrect,
      userAnswerText: selectedArr.map((i) => opts[i]).filter(Boolean).join(', '),
      correctAnswerText: correctArr.map((i) => opts[i]).filter(Boolean).join(', '),
    };
  }

  // TEXT
  const raw = typeof selection === 'string' ? selection : '';
  const normalized = normalizeTextAnswer(raw);
  const accepted = question.acceptedAnswers || [];
  const isCorrect =
    normalized.length > 0 &&
    accepted.some((ans) => normalizeTextAnswer(ans) === normalized);
  return {
    isCorrect,
    userAnswerText: raw.trim(),
    correctAnswerText: (accepted[0] || '').toUpperCase(),
  };
}

export function getCorrectAnswerDisplay(question: Question): string {
  const opts = question.options || [];
  if (question.type === 'MC' || question.type === 'TF') {
    const idx = typeof question.answer === 'number' ? question.answer : 0;
    return opts[idx] ?? '';
  }
  if (question.type === 'MS') {
    const arr = Array.isArray(question.answer) ? question.answer : [];
    return arr.map((i) => opts[i]).filter(Boolean).join(', ');
  }
  return ((question.acceptedAnswers || [])[0] || '').toUpperCase();
}

export function isGlobalQuizTimerActive(
  sessionMode: SessionMode,
  settings: Pick<QuizSettings, 'quizDurationMinutes'>,
  sessionState?: Partial<SessionState> | null
): boolean {
  const rawMins =
    sessionState?.durationMinutes !== undefined
      ? sessionState.durationMinutes
      : settings.quizDurationMinutes;
  const mins = Number(rawMins) || 0;
  if (mins <= 0) return false;
  return sessionMode !== 'unconfigured' && sessionMode !== 'ended';
}

export function formatCountdownClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function createStartedSessionState(
  mode: 'free' | 'live_started',
  runId: string,
  durationMinutes: number,
  now: number = Date.now()
): SessionState {
  const mins = Math.max(0, Math.floor(Number(durationMinutes) || 0));
  const next: SessionState = {
    mode,
    runId,
    updatedAt: now,
    startedAt: now,
    durationMinutes: mins,
  };
  if (mins > 0) {
    next.endsAt = now + mins * 60_000;
  }
  return next;
}

export function getSessionRemainingSeconds(
  sessionState: Partial<SessionState> | null | undefined,
  settings: Pick<QuizSettings, 'quizDurationMinutes'>,
  now: number = Date.now()
): number | null {
  if (sessionState?.mode === 'ended') return 0;
  if (
    !sessionState ||
    (sessionState.mode !== 'free' && sessionState.mode !== 'live_started')
  ) {
    return null;
  }
  if (typeof sessionState.endsAt === 'number' && sessionState.endsAt > 0) {
    return Math.max(0, Math.ceil((sessionState.endsAt - now) / 1000));
  }
  if (typeof sessionState.startedAt === 'number') {
    const rawMins =
      sessionState.durationMinutes !== undefined
        ? sessionState.durationMinutes
        : settings.quizDurationMinutes;
    const mins = Math.max(0, Math.floor(Number(rawMins) || 0));
    if (mins > 0) {
      return Math.max(
        0,
        Math.ceil((sessionState.startedAt + mins * 60_000 - now) / 1000)
      );
    }
  }
  return null;
}

export function isSessionTimeExpired(
  sessionState: Partial<SessionState> | null | undefined,
  settings: Pick<QuizSettings, 'quizDurationMinutes'>,
  now: number = Date.now()
): boolean {
  if (
    !sessionState ||
    (sessionState.mode !== 'free' && sessionState.mode !== 'live_started')
  ) {
    return false;
  }
  return getSessionRemainingSeconds(sessionState, settings, now) === 0;
}

export function formatRemainingTimePhrase(remainingSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number(remainingSeconds) || 0));
  if (safe <= 0) return 'Waktu Sesi Habis';
  if (safe < 60) {
    return `Tinggal ${safe} detik lagi (${formatCountdownClock(safe)})`;
  }
  const mins = Math.floor(safe / 60);
  return `Tinggal ${mins} menit lagi (${formatCountdownClock(safe)})`;
}

export const VOYAGE_ISLAND_NAMES = [
  'Pulau Rempah Maluku',
  'Teluk Karang Raja Ampat',
  'Tanjung Komodo',
  'Selat Keris Jawa',
  'Pantai Zamrud Sumatera',
  'Pulau Harta Karun Nusantara',
];

export function buildVoyageCheckpoints(totalQuestions: number): VoyageCheckpoint[] {
  const safeTotal = Math.max(1, Math.floor(Number(totalQuestions) || 1));
  const totalIslands = safeTotal < 5 ? 1 : Math.floor(safeTotal / 5);
  const checkpoints: VoyageCheckpoint[] = [];
  for (let i = 0; i < totalIslands; i++) {
    const qNum = safeTotal < 5 ? safeTotal : Math.min(safeTotal, (i + 1) * 5);
    const prevQ = i === 0 ? 0 : checkpoints[i - 1].questionNumber;
    const baseName =
      i === totalIslands - 1
        ? VOYAGE_ISLAND_NAMES[VOYAGE_ISLAND_NAMES.length - 1]
        : VOYAGE_ISLAND_NAMES[i % (VOYAGE_ISLAND_NAMES.length - 1)];
    checkpoints.push({
      islandIndex: i,
      islandNumber: i + 1,
      name:
        totalIslands > VOYAGE_ISLAND_NAMES.length && i < totalIslands - 1
          ? `${baseName} ${Math.floor(i / (VOYAGE_ISLAND_NAMES.length - 1)) + 1}`
          : baseName,
      questionNumber: qNum,
      legStartQuestion: prevQ + 1,
      positionPercent: Math.round((qNum / safeTotal) * 100),
    });
  }
  return checkpoints;
}

export function getVoyageProgressState(
  answeredCount: number,
  totalQuestions: number,
  visitedIslands: number[] = []
): VoyageProgressState {
  const safeTotal = Math.max(1, Math.floor(Number(totalQuestions) || 1));
  const safeAnswered = Math.max(0, Math.min(safeTotal, Math.floor(answeredCount || 0)));
  const checkpoints = buildVoyageCheckpoints(safeTotal);
  const totalIslands = checkpoints.length;

  let completedIslands = 0;
  for (const cp of checkpoints) {
    if (safeAnswered >= cp.questionNumber) completedIslands++;
  }

  const rawDockedIsland =
    safeAnswered > 0
      ? checkpoints.find((cp) => cp.questionNumber === safeAnswered) || null
      : null;
  const hasVisitedDocked = Boolean(
    rawDockedIsland && visitedIslands.includes(rawDockedIsland.islandNumber)
  );
  const dockedIsland =
    hasVisitedDocked && safeAnswered < safeTotal ? null : rawDockedIsland;

  const currentLegIndex = dockedIsland
    ? dockedIsland.islandIndex
    : Math.min(
        totalIslands - 1,
        completedIslands >= totalIslands ? totalIslands - 1 : completedIslands
      );
  const targetIsland = checkpoints[currentLegIndex] || null;
  const legStart = targetIsland ? targetIsland.legStartQuestion - 1 : 0;
  const legEnd = targetIsland ? targetIsland.questionNumber : safeTotal;
  const legSpan = Math.max(1, legEnd - legStart);
  const qInLeg = dockedIsland
    ? legSpan
    : Math.max(0, safeAnswered - legStart);

  let legStep: 0 | 1 | 2 | 3 = 0;
  if (dockedIsland || qInLeg >= legSpan) {
    legStep = 3;
  } else if (qInLeg >= Math.max(3, Math.ceil(legSpan * 0.6))) {
    legStep = 2;
  } else if (qInLeg >= 1) {
    legStep = 1;
  }

  return {
    checkpoints,
    totalIslands,
    completedIslands,
    currentLegIndex,
    legStep,
    nextIsland: targetIsland,
    dockedIsland,
    shipPercent: Math.min(100, Math.round((safeAnswered / safeTotal) * 100)),
  };
}

export function aggregateTeamLeaderboard(
  records: Array<
    Pick<PlayerRecord, 'name' | 'teamName' | 'score' | 'correct'>
  >
): TeamLeaderboardEntry[] {
  const map = new Map<string, TeamLeaderboardEntry>();
  for (const rec of records) {
    const rawTeam = (rec.teamName || '').trim();
    const isSolo = !rawTeam;
    const key = isSolo
      ? `SOLO::${(rec.name || 'Peserta').trim().toLowerCase()}`
      : `TEAM::${rawTeam.toLowerCase()}`;
    const displayName = isSolo ? `Solo · ${rec.name || 'Peserta'}` : rawTeam;
    const existing = map.get(key);
    if (!existing) {
      map.set(key, {
        teamName: displayName,
        isSolo,
        memberCount: 1,
        members: [rec.name || 'Peserta'],
        totalScore: rec.score || 0,
        avgScore: rec.score || 0,
        totalCorrect: rec.correct || 0,
      });
    } else {
      existing.memberCount += 1;
      existing.members.push(rec.name || 'Peserta');
      existing.totalScore += rec.score || 0;
      existing.totalCorrect += rec.correct || 0;
      existing.avgScore = Math.round(existing.totalScore / existing.memberCount);
    }
  }
  return Array.from(map.values()).sort((a, b) => b.totalScore - a.totalScore);
}

export function mergeLiveAndFinishedLeaderboard(
  finished: PlayerRecord[],
  activePlayers: ActivePlayer[],
  defaultTotalQuestions: number,
  now: number = Date.now()
): MergedLeaderboardRow[] {
  const map = new Map<string, MergedLeaderboardRow>();

  for (const p of finished) {
    const id = p.deviceId || p.id;
    map.set(id, {
      deviceId: id,
      name: p.name,
      teamName: p.teamName,
      avatarId: p.avatarId,
      score: p.score || 0,
      correct: p.correct || 0,
      currentQuestion: p.totalQuestions || defaultTotalQuestions,
      totalQuestions: p.totalQuestions || defaultTotalQuestions,
      status: 'finished',
    });
  }

  for (const ap of filterFreshActivePlayers(activePlayers, now)) {
    if (!ap.deviceId || map.has(ap.deviceId)) continue;
    map.set(ap.deviceId, {
      deviceId: ap.deviceId,
      name: ap.name,
      teamName: ap.teamName,
      avatarId: ap.avatarId,
      score: ap.score ?? 0,
      correct: ap.correct ?? 0,
      currentQuestion: ap.currentQuestion || 1,
      totalQuestions: ap.totalQuestions || defaultTotalQuestions,
      status: 'playing',
    });
  }

  return Array.from(map.values()).sort((a, b) => b.score - a.score);
}

export function calculateEarnedPoints(
  isCorrect: boolean,
  timeLeft: number,
  totalTime: number,
  doubleScoreActive: boolean,
  isGlobalTimer: boolean = false
): number {
  if (!isCorrect) return 0;
  const safeTotal = Math.max(1, totalTime);
  const clampedLeft = Math.max(0, Math.min(safeTotal, timeLeft));
  const base = isGlobalTimer
    ? 850 + Math.round((clampedLeft / safeTotal) * 150)
    : 600 + Math.round((clampedLeft / safeTotal) * 400);
  return doubleScoreActive ? base * 2 : base;
}

export function rollWeightedPowerup(
  onlyKind: PowerupKind | null = null,
  rng: () => number = Math.random
): PowerupId {
  const pool = Object.values(POWERUP_CATALOG).filter(
    (item) => !onlyKind || item.kind === onlyKind
  );
  const totalWeight = pool.reduce((sum, item) => sum + item.weight, 0);
  let r = rng() * totalWeight;
  for (const item of pool) {
    if (r < item.weight) return item.id;
    r -= item.weight;
  }
  return pool[0]?.id ?? 'FIFTY_FIFTY';
}

export function rollAllowedPowerup(
  onlyKind: PowerupKind | null = null,
  allowedIds?: PowerupId[],
  rng: () => number = Math.random
): PowerupId | null {
  const allowedSet = allowedIds ? new Set(allowedIds) : null;
  const pool = Object.values(POWERUP_CATALOG).filter(
    (item) =>
      (!onlyKind || item.kind === onlyKind) &&
      (!allowedSet || allowedSet.has(item.id))
  );
  if (pool.length === 0) return null;
  const totalWeight = pool.reduce((sum, item) => sum + item.weight, 0);
  let r = rng() * totalWeight;
  for (const item of pool) {
    if (r < item.weight) return item.id;
    r -= item.weight;
  }
  return pool[0]?.id ?? null;
}

export function rollIslandRewardPowerup(
  gamificationEnabled: boolean,
  allowedIds?: PowerupId[],
  favorDebuff: boolean = false,
  rng: () => number = Math.random
): PowerupId | null {
  if (!gamificationEnabled) return null;
  const activeIds = allowedIds ?? ALL_POWERUP_IDS;
  if (activeIds.length === 0) return null;
  if (favorDebuff) {
    if (activeIds.includes('TORNADO') && rng() < 0.45) {
      return 'TORNADO';
    }
    const debuff = rollAllowedPowerup('debuff', activeIds, rng);
    if (debuff) return debuff;
  }
  return rollAllowedPowerup(null, activeIds, rng);
}

export function grantPowerupToSlots(
  inventory: (PowerupId | null)[],
  powerupId: PowerupId
): {
  nextInventory: (PowerupId | null)[];
  granted: boolean;
  bonusPoints: number;
} {
  const next = [...inventory];
  while (next.length < MAX_POWERUP_SLOTS) next.push(null);

  const emptyIdx = next.findIndex((slot) => slot === null);
  if (emptyIdx === -1) {
    return {
      nextInventory: next,
      granted: false,
      bonusPoints: 50,
    };
  }
  next[emptyIdx] = powerupId;
  return {
    nextInventory: next,
    granted: true,
    bonusPoints: 0,
  };
}

export interface PowerupDisplaySpec {
  id: PowerupId;
  name: string;
  classicName: string;
  voyageName: string;
  desc: string;
  actionLabel: string;
  shortEffect: string;
  kind: PowerupKind;
  isVoyage: boolean;
}

const CLASSIC_POWERUP_UI: Record<
  PowerupId,
  { actionLabel: string; shortEffect: string }
> = {
  DOUBLE_SCORE: {
    actionLabel: 'Aktifkan 2x',
    shortEffect: 'Poin soal ini x2',
  },
  FIFTY_FIFTY: {
    actionLabel: 'Hapus 2 Opsi',
    shortEffect: 'Buang 2 opsi salah',
  },
  SHIELD: {
    actionLabel: 'Pasang Perisai',
    shortEffect: 'Kebal Debuff lawan',
  },
  FREEZE_LEADER: {
    actionLabel: 'Bekukan #1',
    shortEffect: 'Bekukan #1 (4 detik)',
  },
  GLITCH_SHUFFLE: {
    actionLabel: 'Acak Lawan',
    shortEffect: 'Acak opsi lawan',
  },
  TORNADO: {
    actionLabel: 'Kirim Badai',
    shortEffect: 'Guncang & acak (5 detik)',
  },
};

export const VOYAGE_POWERUP_OVERRIDES: Record<
  PowerupId,
  { name: string; desc: string; actionLabel: string; shortEffect: string }
> = {
  DOUBLE_SCORE: {
    name: 'Layar Emas 2x',
    desc: 'Angin buritan menggandakan poin pelayaran pada soal aktif ini!',
    actionLabel: 'Pasang Layar',
    shortEffect: 'Poin berlayar x2',
  },
  FIFTY_FIFTY: {
    name: 'Teropong Bajak Laut',
    desc: 'Teropong navigator menyingkirkan 2 opsi jawaban yang salah.',
    actionLabel: 'Pakai Teropong',
    shortEffect: 'Buang 2 opsi salah',
  },
  SHIELD: {
    name: 'Lambung Baja',
    desc: 'Melindungi kapal otomatis dari serangan Debuff bajak laut lawan.',
    actionLabel: 'Lapisi Kapal',
    shortEffect: 'Kebal badai & jangkar',
  },
  FREEZE_LEADER: {
    name: 'Jangkar Es #1',
    desc: 'Melempar jangkar es ke kapal pemimpin klasemen selama 4 detik!',
    actionLabel: 'Lempar Jangkar',
    shortEffect: 'Tahan kapal #1 (4d)',
  },
  GLITCH_SHUFFLE: {
    name: 'Kabut Kompas',
    desc: 'Mengirim kabut laut yang mengacak arah kompas & opsi lawan!',
    actionLabel: 'Kirim Kabut',
    shortEffect: 'Acak kompas lawan',
  },
  TORNADO: {
    name: 'Puting Beliung Samudra',
    desc: 'Badai pusaran 5 detik mengguncang dek kapal & mengacak opsi lawan!',
    actionLabel: 'Kirim Badai',
    shortEffect: 'Badai 5d + acak opsi',
  },
};

export function getPowerupDisplaySpec(
  id: PowerupId,
  gameplayMode: 'classic' | 'voyage' = 'classic'
): PowerupDisplaySpec {
  const base = POWERUP_CATALOG[id];
  const classicUi = CLASSIC_POWERUP_UI[id];
  const voyageUi = VOYAGE_POWERUP_OVERRIDES[id];
  const isVoyage = gameplayMode === 'voyage';

  return {
    id,
    name: isVoyage ? voyageUi.name : base.name,
    classicName: base.name,
    voyageName: voyageUi.name,
    desc: isVoyage ? voyageUi.desc : base.desc,
    actionLabel: isVoyage ? voyageUi.actionLabel : classicUi.actionLabel,
    shortEffect: isVoyage ? voyageUi.shortEffect : classicUi.shortEffect,
    kind: base.kind,
    isVoyage,
  };
}

export function filterFreshActivePlayers(
  activePlayers: ActivePlayer[],
  now: number = Date.now()
): ActivePlayer[] {
  return activePlayers.filter((p) => {
    const refTime = p.lastSeen ?? p.startedAt ?? 0;
    return now - refTime <= STALE_ACTIVE_PLAYER_MS;
  });
}

export function pickSabotageTarget(
  activePlayers: ActivePlayer[],
  leaderboardPlayers: PlayerRecord[],
  selfDeviceId: string,
  now: number = Date.now()
): { deviceId: string; name: string; score: number } | null {
  const freshActive = filterFreshActivePlayers(activePlayers, now).filter(
    (p) => p.deviceId && p.deviceId !== selfDeviceId
  );

  if (freshActive.length > 0) {
    const sorted = [...freshActive].sort(
      (a, b) => (b.score ?? 0) - (a.score ?? 0)
    );
    return {
      deviceId: sorted[0].deviceId,
      name: sorted[0].name,
      score: sorted[0].score ?? 0,
    };
  }

  const lbCandidates = leaderboardPlayers.filter(
    (p) => p.deviceId && p.deviceId !== selfDeviceId
  );
  if (lbCandidates.length > 0) {
    const sorted = [...lbCandidates].sort(
      (a, b) => (b.score ?? 0) - (a.score ?? 0)
    );
    return {
      deviceId: sorted[0].deviceId,
      name: sorted[0].name,
      score: sorted[0].score ?? 0,
    };
  }

  return null;
}

export function isFreeSessionMode(mode: SessionMode): boolean {
  return mode === 'free_waiting' || mode === 'free';
}

export function isLiveSessionMode(mode: SessionMode): boolean {
  return mode === 'live_waiting' || mode === 'live_started';
}

export function isSessionStarted(mode: SessionMode): boolean {
  return mode === 'free' || mode === 'live_started';
}

export function getSessionLockFlags(
  sessionMode: SessionMode,
  waitingPlayers: WaitingPlayer[],
  activePlayers: ActivePlayer[],
  leaderboardPlayers: PlayerRecord[],
  now: number = Date.now()
) {
  const freshActive = filterFreshActivePlayers(activePlayers, now);
  const hasFreeEngagement =
    leaderboardPlayers.length > 0 ||
    freshActive.some((p) => p.mode === 'free' || !p.mode);
  const hasLiveEngagement =
    sessionMode === 'live_started' ||
    freshActive.some((p) => p.mode === 'live_started') ||
    (leaderboardPlayers.length > 0 && isLiveSessionMode(sessionMode));

  const isFreeLockedOut = isLiveSessionMode(sessionMode) && hasLiveEngagement;
  const isLiveLockedOut = isFreeSessionMode(sessionMode) && hasFreeEngagement;

  return {
    hasFreeEngagement,
    hasLiveEngagement,
    isFreeLockedOut,
    isLiveLockedOut,
    freshActiveCount: freshActive.length,
    waitingCount: waitingPlayers.length,
  };
}

export function computeAdminStats(
  leaderboard: PlayerRecord[],
  questions: Question[]
) {
  const totalPlayers = leaderboard.length;
  const totalQ = Math.max(1, questions.length);

  if (totalPlayers === 0) {
    return {
      totalPlayers: 0,
      avgScore: 0,
      maxScore: 0,
      avgCorrectPct: 0,
      questionStats: questions.map((q, idx) => ({
        index: idx,
        category: q.category,
        question: q.question,
        answeredCount: 0,
        correctTimes: 0,
        accuracyPct: 0,
      })),
    };
  }

  const sumScore = leaderboard.reduce((acc, p) => acc + (p.score || 0), 0);
  const maxScore = Math.max(...leaderboard.map((p) => p.score || 0));
  const avgCorrectPct = Math.round(
    leaderboard.reduce(
      (acc, p) => acc + ((p.correct || 0) / (p.totalQuestions || totalQ)) * 100,
      0
    ) / totalPlayers
  );

  const questionStats = questions.map((q, idx) => {
    let answeredCount = 0;
    let correctTimes = 0;
    leaderboard.forEach((p) => {
      if (!Array.isArray(p.history)) return;
      const match =
        (q.id && p.history.find((h) => h.questionId === q.id)) ||
        p.history.find((h) => h.question === q.question) ||
        p.history[idx];
      if (match) {
        answeredCount++;
        if (match.isCorrect) correctTimes++;
      }
    });
    return {
      index: idx,
      category: q.category,
      question: q.question,
      answeredCount,
      correctTimes,
      accuracyPct:
        answeredCount > 0 ? Math.round((correctTimes / answeredCount) * 100) : 0,
    };
  });

  return {
    totalPlayers,
    avgScore: Math.round(sumScore / totalPlayers),
    maxScore,
    avgCorrectPct,
    questionStats,
  };
}

export function buildCsvContent(
  leaderboard: PlayerRecord[],
  questions: Question[]
): string {
  const headers = [
    'Rank',
    'Nama Peserta',
    'Tim',
    'Benar',
    'Total Soal',
    'Skor',
    'Soal Salah',
    'Soal Tercepat',
    'Total Waktu (Detik)',
    'Waktu Selesai',
    'ID Perangkat',
  ];

  const sorted = [...leaderboard].sort((a, b) => (b.score || 0) - (a.score || 0));
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    return `"${str.replace(/"/g, '""')}"`;
  };

  const rows = sorted.map((p, idx) => {
    const hist = Array.isArray(p.history) ? p.history : [];
    const wrongList =
      hist
        .map((h, i) => (!h.isCorrect ? `No.${i + 1}` : null))
        .filter(Boolean)
        .join('; ') || 'Tidak ada';

    let totalSec = 0;
    let fastStr = '-';
    let minSec = Infinity;
    hist.forEach((h, i) => {
      if (typeof h.timeTaken === 'number') {
        totalSec += h.timeTaken;
        if (h.timeTaken < minSec) {
          minSec = h.timeTaken;
          fastStr = `No.${i + 1} (${h.timeTaken}d)`;
        }
      }
    });

    return [
      idx + 1,
      escapeCell(p.name || ''),
      escapeCell(p.teamName || 'Solo'),
      p.correct || 0,
      p.totalQuestions || questions.length,
      p.score || 0,
      escapeCell(wrongList),
      escapeCell(fastStr),
      totalSec || '-',
      escapeCell(
        p.completedAt ? new Date(p.completedAt).toLocaleString('id-ID') : '-'
      ),
      escapeCell(p.deviceId || '-'),
    ].join(',');
  });

  return '\uFEFF' + [headers.join(','), ...rows].join('\n');
}

const memoryStorage: Record<string, string> = {};

export function safeGetStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return memoryStorage[key] ?? null;
  }
}

export function safeSetStorage(key: string, value: string): void {
  memoryStorage[key] = value;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore restricted third-party iframe storage errors
  }
}

export function safeRemoveStorage(key: string): void {
  delete memoryStorage[key];
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore restricted third-party iframe storage errors
  }
}

export function getOrCreateDeviceId(): string {
  const key = 'quiz_device_fingerprint_v1';
  let id = safeGetStorage(key);
  if (!id) {
    let tz = 'UTC';
    try {
      tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch {
      // ignore
    }
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : 'UA';
    const sw = typeof screen !== 'undefined' ? screen.width : 0;
    const sh = typeof screen !== 'undefined' ? screen.height : 0;
    const raw = [ua, `${sw}x${sh}`, tz, Math.random().toString(36).slice(2, 10)].join('|');
    let hash = 0;
    for (let i = 0; i < raw.length; i++) {
      hash = (hash << 5) - hash + raw.charCodeAt(i);
      hash |= 0;
    }
    id =
      'DEV-' +
      Math.abs(hash).toString(36).toUpperCase() +
      '-' +
      Date.now().toString(36).toUpperCase();
    safeSetStorage(key, id);
  }
  return id;
}

export function isGamificationActive(
  settings?: Partial<QuizSettings> | null
): boolean {
  return settings?.gamificationEnabled !== false;
}

export function isTeamParticipationAvailable(
  settings?: Partial<QuizSettings> | null
): boolean {
  return settings?.gameplayMode === 'voyage';
}

export function getEffectiveParticipationMode(
  settings?: Partial<QuizSettings> | null
): 'solo' | 'team' | 'either' {
  if (!isTeamParticipationAvailable(settings)) {
    return 'solo';
  }
  return settings?.participationMode || 'either';
}

export function getEnabledPowerups(
  settings?: Partial<QuizSettings> | null
): PowerupId[] {
  if (!isGamificationActive(settings)) return [];
  if (!settings || settings.enabledPowerups === undefined) {
    return [...ALL_POWERUP_IDS];
  }
  if (!Array.isArray(settings.enabledPowerups)) {
    return [...ALL_POWERUP_IDS];
  }
  const seen = new Set<PowerupId>();
  const valid: PowerupId[] = [];
  for (const id of settings.enabledPowerups) {
    if (id in POWERUP_CATALOG && !seen.has(id)) {
      seen.add(id);
      valid.push(id);
    }
  }
  return valid;
}

export function isPowerupEnabled(
  settings: Partial<QuizSettings> | null | undefined,
  id: PowerupId
): boolean {
  return getEnabledPowerups(settings).includes(id);
}

export function isStreakRewardActive(
  settings?: Partial<QuizSettings> | null
): boolean {
  if (!isGamificationActive(settings)) return false;
  if (settings?.streakEnabled === false) return false;
  return getEnabledPowerups(settings).length > 0;
}

export function isMilestoneDropActive(
  settings?: Partial<QuizSettings> | null
): boolean {
  if (!isGamificationActive(settings)) return false;
  if (settings?.milestoneDropsEnabled === false) return false;
  return getEnabledPowerups(settings).some(
    (id) => POWERUP_CATALOG[id]?.kind === 'debuff'
  );
}

export function togglePowerupInList(
  current: PowerupId[],
  id: PowerupId
): PowerupId[] {
  const exists = current.includes(id);
  const nextSet = new Set(current);
  if (exists) {
    nextSet.delete(id);
  } else {
    nextSet.add(id);
  }
  return ALL_POWERUP_IDS.filter((pid) => nextSet.has(pid));
}

export function parseClassGateInput(raw: string): {
  valid: boolean;
  roomCode: string;
  displayLabel: string;
  error?: string;
} {
  const clean = sanitizeRoomCode(raw);
  if (!clean) {
    return {
      valid: false,
      roomCode: '',
      displayLabel: '',
      error:
        'Silakan masukkan kode kelas terlebih dahulu (misalnya KELAS8A atau UMUM).',
    };
  }
  if (clean === 'UMUM' || clean === 'DEFAULT') {
    return {
      valid: true,
      roomCode: '',
      displayLabel: 'Umum',
    };
  }
  return {
    valid: true,
    roomCode: clean,
    displayLabel: `#${clean}`,
  };
}

export function buildCompletedClassSummary(params: {
  roomCode: string;
  sessionState: Partial<SessionState>;
  settings: Partial<QuizSettings>;
  leaderboard: Array<
    Pick<PlayerRecord, 'name' | 'teamName' | 'score' | 'correct' | 'totalQuestions'>
  >;
  totalQuestions: number;
  finishedAt?: number;
}): CompletedClassSummary {
  const cleanRoom = sanitizeRoomCode(params.roomCode || '');
  const isDefault = !cleanRoom || cleanRoom === 'UMUM' || cleanRoom === 'DEFAULT';
  const normalizedRoom = isDefault ? '' : cleanRoom;
  const scopeKey = normalizedRoom || 'UMUM';
  const runId = (params.sessionState.runId || 'default').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'default';
  const sorted = [...params.leaderboard].sort(
    (a, b) => (b.score || 0) - (a.score || 0)
  );
  const participantCount = sorted.length;
  const topScore = sorted[0]?.score ?? 0;
  const sumScore = sorted.reduce((acc, row) => acc + (row.score || 0), 0);
  const avgScore = participantCount > 0 ? Math.round(sumScore / participantCount) : 0;
  const topPlayerName = sorted[0]?.name || '-';
  const safeTotalQuestions = Math.max(1, Math.floor(Number(params.totalQuestions) || 1));
  const durationMinutes = Math.max(
    0,
    Math.floor(
      Number(
        params.sessionState.durationMinutes !== undefined
          ? params.sessionState.durationMinutes
          : params.settings.quizDurationMinutes
      ) || 0
    )
  );
  const finishedAt =
    params.finishedAt ??
    params.sessionState.endedAt ??
    params.sessionState.updatedAt ??
    Date.now();

  return {
    id: `${scopeKey}__${runId}`,
    roomCode: normalizedRoom,
    displayRoom: normalizedRoom ? `#${normalizedRoom}` : 'UMUM',
    runId,
    gameplayMode: params.settings.gameplayMode === 'voyage' ? 'voyage' : 'classic',
    durationMinutes,
    totalQuestions: safeTotalQuestions,
    participantCount,
    topScore,
    avgScore,
    topPlayerName,
    topPlayers: sorted.slice(0, 10).map((r) => ({
      name: r.name,
      teamName: r.teamName,
      avatarId: (r as { avatarId?: string }).avatarId,
      score: r.score || 0,
      correct: r.correct || 0,
      totalQuestions: r.totalQuestions || safeTotalQuestions,
    })),
    finishedAt,
  };
}

export function mergeCompletedClassSummaries(
  cloudItems: CompletedClassSummary[],
  localItems: CompletedClassSummary[]
): CompletedClassSummary[] {
  const map = new Map<string, CompletedClassSummary>();
  for (const item of [...localItems, ...cloudItems]) {
    if (!item || !item.id) continue;
    const prev = map.get(item.id);
    if (
      !prev ||
      (item.participantCount || 0) > (prev.participantCount || 0) ||
      ((item.participantCount || 0) === (prev.participantCount || 0) &&
        (item.finishedAt || 0) >= (prev.finishedAt || 0))
    ) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values()).sort(
    (a, b) => (b.finishedAt || 0) - (a.finishedAt || 0)
  );
}

export function filterCompletedClassSummaries(
  items: CompletedClassSummary[],
  query: string
): CompletedClassSummary[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  return items.filter((item) => {
    const hay = `${item.displayRoom} ${item.roomCode} ${item.topPlayerName} ${
      item.gameplayMode === 'voyage' ? 'berlayar' : 'klasik'
    }`.toLowerCase();
    return hay.includes(q);
  });
}

export const WAITING_REACTIONS_CLASSIC = ['Siap!', 'Semangat!', 'Gas!', 'Hadir!'] as const;
export const WAITING_REACTIONS_VOYAGE = ['Siap Berlayar!', 'Angkat Sauh!', 'Gas Kru!', 'Ayo!'] as const;
export const WAITING_REACTION_TTL_MS = 12_000;

export function getWaitingReactions(gameplayMode: GameplayMode = 'classic'): readonly string[] {
  return gameplayMode === 'voyage'
    ? WAITING_REACTIONS_VOYAGE
    : WAITING_REACTIONS_CLASSIC;
}

export function isFreshWaitingReaction(
  player: Pick<WaitingPlayer, 'reaction' | 'reactionAt'>,
  now: number = Date.now()
): boolean {
  if (!player.reaction || !player.reactionAt) return false;
  return now - player.reactionAt <= WAITING_REACTION_TTL_MS;
}

export interface AnswerSpeedBadge {
  label: 'Kilat!' | 'Cepat!' | 'Tepat!';
  tier: 'lightning' | 'fast' | 'steady';
}

export function getAnswerSpeedBadge(
  timeTaken: number,
  maxTime: number,
  isCorrect: boolean,
  isTimeout: boolean
): AnswerSpeedBadge | null {
  if (!isCorrect || isTimeout) return null;
  const safeMax = Math.max(5, Number(maxTime) || 25);
  const ratio = Math.max(0, Number(timeTaken) || 0) / safeMax;
  if (timeTaken <= 4 || ratio <= 0.25) {
    return { label: 'Kilat!', tier: 'lightning' };
  }
  if (timeTaken <= 9 || ratio <= 0.52) {
    return { label: 'Cepat!', tier: 'fast' };
  }
  return { label: 'Tepat!', tier: 'steady' };
}

export interface PlayerPerformanceStats {
  accuracyPct: number;
  avgTimeSec: number;
  fastestTimeSec: number | null;
  bestStreak: number;
  totalTimeSec: number;
}

export function computePlayerPerformanceStats(
  history: QuestionHistoryItem[] | undefined,
  totalQuestions: number
): PlayerPerformanceStats {
  const list = Array.isArray(history) ? history : [];
  const denom = Math.max(1, totalQuestions || list.length || 1);
  let correctCount = 0;
  let streak = 0;
  let bestStreak = 0;
  let totalTimeSec = 0;
  let timedCount = 0;
  let fastest: number | null = null;

  for (const item of list) {
    if (item.isCorrect) {
      correctCount++;
      streak++;
      if (streak > bestStreak) bestStreak = streak;
    } else {
      streak = 0;
    }
    if (typeof item.timeTaken === 'number' && item.timeTaken >= 0) {
      totalTimeSec += item.timeTaken;
      timedCount++;
      if (fastest === null || item.timeTaken < fastest) {
        fastest = item.timeTaken;
      }
    }
  }

  return {
    accuracyPct: Math.round((correctCount / denom) * 100),
    avgTimeSec: timedCount > 0 ? Math.round((totalTimeSec / timedCount) * 10) / 10 : 0,
    fastestTimeSec: fastest,
    bestStreak,
    totalTimeSec,
  };
}

export interface AdminQuestionInsights {
  hardestQuestion: {
    index: number;
    question: string;
    category: string;
    accuracyPct: number;
    answeredCount: number;
  } | null;
  fastestQuestion: {
    index: number;
    question: string;
    category: string;
    avgTimeSec: number;
  } | null;
}

export function computeAdminQuestionInsights(
  questionStats: Array<{
    index: number;
    category: string;
    question: string;
    answeredCount: number;
    correctTimes: number;
    accuracyPct: number;
  }>,
  leaderboard: PlayerRecord[],
  questions: Question[]
): AdminQuestionInsights {
  const answered = questionStats.filter((q) => q.answeredCount > 0);
  const hardest =
    answered.length > 0
      ? [...answered].sort((a, b) => a.accuracyPct - b.accuracyPct)[0]
      : null;

  let fastestQuestion: AdminQuestionInsights['fastestQuestion'] = null;
  if (leaderboard.length > 0 && questions.length > 0) {
    let bestAvg = Infinity;
    questions.forEach((q, idx) => {
      let sum = 0;
      let count = 0;
      for (const p of leaderboard) {
        const hist = Array.isArray(p.history) ? p.history : [];
        const match =
          (q.id && hist.find((h) => h.questionId === q.id)) ||
          hist.find((h) => h.question === q.question) ||
          hist[idx];
        if (match && typeof match.timeTaken === 'number' && match.timeTaken > 0) {
          sum += match.timeTaken;
          count++;
        }
      }
      if (count > 0) {
        const avg = Math.round((sum / count) * 10) / 10;
        if (avg < bestAvg) {
          bestAvg = avg;
          fastestQuestion = {
            index: idx,
            question: q.question,
            category: q.category,
            avgTimeSec: avg,
          };
        }
      }
    });
  }

  return {
    hardestQuestion: hardest
      ? {
          index: hardest.index,
          question: hardest.question,
          category: hardest.category,
          accuracyPct: hardest.accuracyPct,
          answeredCount: hardest.answeredCount,
        }
      : null,
    fastestQuestion,
  };
}

export function sanitizeShareCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 24);
}

export function generateQuestionPackShareCode(prefix = 'SOAL'): string {
  const cleanPrefix = sanitizeShareCode(prefix).slice(0, 8) || 'SOAL';
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `${cleanPrefix}-${suffix}`;
}

export function generateSafeDocId(prefix = 'item', now: number = Date.now()): string {
  const cleanPrefix =
    prefix
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '')
      .slice(0, 20) || 'item';
  const rand = Math.random().toString(36).slice(2, 8);
  return `${cleanPrefix}-${now.toString(36)}-${rand}`.slice(0, 128);
}

export function isVerifiedAccountUser(
  authUser: AuthUserProfile | null | undefined
): authUser is AuthUserProfile {
  return Boolean(authUser && !authUser.isAnonymous && authUser.emailVerified);
}

export function isCloudParticipantUser(
  authUser: AuthUserProfile | null | undefined
): authUser is AuthUserProfile {
  return Boolean(authUser && (authUser.isAnonymous || authUser.emailVerified));
}

export function canUserDirectManageRoom(
  authUser: AuthUserProfile | null | undefined,
  roomCode: string,
  ownedRooms: OwnedRoom[] = [],
  sessionHostUid?: string
): boolean {
  if (!isVerifiedAccountUser(authUser)) return false;
  if (authUser.isAdmin) return true;
  if (sessionHostUid && sessionHostUid === authUser.uid) return true;
  const cleanRoom = sanitizeRoomCode(roomCode);
  if (!cleanRoom) return false;
  return ownedRooms.some(
    (r) =>
      sanitizeRoomCode(r.roomCode) === cleanRoom && r.hostUid === authUser.uid
  );
}

export interface UserProfileStats {
  totalRoomsCreated: number;
  totalPacksCreated: number;
  totalQuizzesPlayed: number;
  bestScore: number;
  avgAccuracyPct: number;
  totalCorrectAnswers: number;
}

export function computeUserProfileStats(
  ownedRooms: OwnedRoom[],
  packs: QuestionPack[],
  history: UserQuizHistoryEntry[]
): UserProfileStats {
  const totalRoomsCreated = ownedRooms.length;
  const totalPacksCreated = packs.length;
  const totalQuizzesPlayed = history.length;

  if (totalQuizzesPlayed === 0) {
    return {
      totalRoomsCreated,
      totalPacksCreated,
      totalQuizzesPlayed: 0,
      bestScore: 0,
      avgAccuracyPct: 0,
      totalCorrectAnswers: 0,
    };
  }

  let bestScore = 0;
  let sumAcc = 0;
  let totalCorrectAnswers = 0;

  for (const h of history) {
    if ((h.score || 0) > bestScore) bestScore = h.score || 0;
    sumAcc += h.accuracyPct || 0;
    totalCorrectAnswers += h.correct || 0;
  }

  return {
    totalRoomsCreated,
    totalPacksCreated,
    totalQuizzesPlayed,
    bestScore,
    avgAccuracyPct: Math.round(sumAcc / totalQuizzesPlayed),
    totalCorrectAnswers,
  };
}

export function buildUserQuizHistoryEntry(params: {
  id?: string;
  ownerUid: string;
  roomCode: string;
  record: PlayerRecord;
  gameplayMode: GameplayMode;
  rank: number | null;
  totalParticipants: number;
  createdAt?: number;
}): UserQuizHistoryEntry {
  const now = params.createdAt ?? Date.now();
  const cleanRoom = sanitizeRoomCode(params.roomCode || '');
  const normalizedRoom =
    !cleanRoom || cleanRoom === 'UMUM' || cleanRoom === 'DEFAULT'
      ? ''
      : cleanRoom;
  const totalQuestions = Math.max(
    1,
    params.record.totalQuestions || params.record.history?.length || 1
  );
  const perf = computePlayerPerformanceStats(params.record.history, totalQuestions);
  const rawId =
    params.id ||
    generateSafeDocId(`hist-${normalizedRoom || 'umum'}`, now);

  return {
    id: rawId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128),
    ownerUid: params.ownerUid,
    roomCode: normalizedRoom,
    displayRoom: normalizedRoom ? `#${normalizedRoom}` : 'UMUM',
    playerName: (params.record.name || 'Peserta').slice(0, 40),
    teamName: params.record.teamName
      ? params.record.teamName.slice(0, 40)
      : undefined,
    avatarId: params.record.avatarId,
    gameplayMode: params.gameplayMode === 'voyage' ? 'voyage' : 'classic',
    score: params.record.score || 0,
    correct: params.record.correct || 0,
    totalQuestions,
    accuracyPct: perf.accuracyPct,
    bestStreak: perf.bestStreak,
    avgTimeSec: perf.avgTimeSec,
    rank: params.rank ?? undefined,
    totalParticipants:
      params.totalParticipants > 0 ? params.totalParticipants : undefined,
    history: Array.isArray(params.record.history)
      ? params.record.history.slice(0, 250)
      : [],
    completedAt: params.record.completedAt || new Date(now).toISOString(),
    createdAt: now,
  };
}

export function cloneSharedPackToPersonalPack(
  shared: SharedQuestionPack,
  ownerUid: string,
  now: number = Date.now()
): QuestionPack {
  const clonedItems = (shared.items || []).slice(0, 250).map((q, idx) => ({
    ...q,
    id: q.id || `cloned-${now}-${idx + 1}`,
    options: Array.isArray(q.options) ? [...q.options] : undefined,
    answer: Array.isArray(q.answer) ? [...q.answer] : q.answer,
    acceptedAnswers: Array.isArray(q.acceptedAnswers)
      ? [...q.acceptedAnswers]
      : undefined,
  }));

  return {
    id: generateSafeDocId('pack', now),
    ownerUid,
    title: `${shared.title} (Salinan)`.slice(0, 100),
    description: shared.description
      ? shared.description.slice(0, 240)
      : `Disalin dari ${shared.authorName} (${shared.shareCode})`.slice(0, 240),
    categoryTag: shared.categoryTag ? shared.categoryTag.slice(0, 40) : undefined,
    items: clonedItems,
    questionCount: clonedItems.length,
    isShared: false,
    createdAt: now,
    updatedAt: now,
  };
}

export function filterOwnedRooms(
  rooms: OwnedRoom[],
  query: string
): OwnedRoom[] {
  const q = query.trim().toLowerCase();
  if (!q) return rooms;
  return rooms.filter((r) => {
    const hay = `${r.roomCode} ${r.title} ${r.description || ''} ${
      r.gameplayMode === 'voyage' ? 'berlayar' : 'klasik'
    }`.toLowerCase();
    return hay.includes(q);
  });
}

export function filterQuestionPacks(
  packs: QuestionPack[],
  query: string
): QuestionPack[] {
  const q = query.trim().toLowerCase();
  if (!q) return packs;
  return packs.filter((p) => {
    const hay = `${p.title} ${p.description || ''} ${p.categoryTag || ''} ${
      p.shareCode || ''
    }`.toLowerCase();
    return hay.includes(q);
  });
}

export function filterUserQuizHistory(
  history: UserQuizHistoryEntry[],
  query: string,
  modeFilter: 'all' | GameplayMode = 'all'
): UserQuizHistoryEntry[] {
  const q = query.trim().toLowerCase();
  return history.filter((item) => {
    if (modeFilter !== 'all' && item.gameplayMode !== modeFilter) {
      return false;
    }
    if (!q) return true;
    const hay = `${item.displayRoom} ${item.roomCode || ''} ${
      item.playerName
    } ${item.teamName || ''}`.toLowerCase();
    return hay.includes(q);
  });
}

export interface JoinedRoomSummary {
  roomCode: string;
  displayRoom: string;
  gameplayMode: GameplayMode;
  lastScore: number;
  correct: number;
  totalQuestions: number;
  lastPlayedAt: number;
  playsCount: number;
}

export function extractJoinedRoomsFromHistory(
  history: UserQuizHistoryEntry[],
  ownedRooms: OwnedRoom[] = []
): JoinedRoomSummary[] {
  const ownedSet = new Set(
    ownedRooms.map((r) => sanitizeRoomCode(r.roomCode)).filter(Boolean)
  );
  const map = new Map<string, JoinedRoomSummary>();
  const sorted = [...history].sort(
    (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
  );

  for (const item of sorted) {
    const cleanRoom = sanitizeRoomCode(item.roomCode || '');
    const normalizedRoom =
      !cleanRoom || cleanRoom === 'UMUM' || cleanRoom === 'DEFAULT'
        ? ''
        : cleanRoom;
    if (normalizedRoom && ownedSet.has(normalizedRoom)) {
      continue;
    }
    const key = normalizedRoom || 'UMUM';
    const existing = map.get(key);
    if (!existing) {
      map.set(key, {
        roomCode: normalizedRoom,
        displayRoom: normalizedRoom ? `#${normalizedRoom}` : 'UMUM',
        gameplayMode: item.gameplayMode === 'voyage' ? 'voyage' : 'classic',
        lastScore: item.score || 0,
        correct: item.correct || 0,
        totalQuestions: item.totalQuestions || 1,
        lastPlayedAt: item.createdAt || 0,
        playsCount: 1,
      });
    } else {
      existing.playsCount += 1;
      if ((item.createdAt || 0) > existing.lastPlayedAt) {
        existing.lastPlayedAt = item.createdAt || 0;
        existing.lastScore = item.score || 0;
        existing.correct = item.correct || 0;
        existing.totalQuestions = item.totalQuestions || 1;
        existing.gameplayMode =
          item.gameplayMode === 'voyage' ? 'voyage' : 'classic';
      }
    }
  }

  return Array.from(map.values()).sort(
    (a, b) => b.lastPlayedAt - a.lastPlayedAt
  );
}

export function duplicateQuestionPack(
  pack: QuestionPack,
  ownerUid: string,
  now: number = Date.now()
): QuestionPack {
  const copiedItems = (pack.items || []).slice(0, 250).map((q, idx) => ({
    ...q,
    id: q.id || `dup-${now}-${idx + 1}`,
    options: Array.isArray(q.options) ? [...q.options] : undefined,
    answer: Array.isArray(q.answer) ? [...q.answer] : q.answer,
    acceptedAnswers: Array.isArray(q.acceptedAnswers)
      ? [...q.acceptedAnswers]
      : undefined,
  }));

  return {
    id: generateSafeDocId('pack', now),
    ownerUid,
    title: `${pack.title} (Salinan)`.slice(0, 100),
    description: pack.description ? pack.description.slice(0, 240) : undefined,
    categoryTag: pack.categoryTag ? pack.categoryTag.slice(0, 40) : undefined,
    items: copiedItems,
    questionCount: copiedItems.length,
    isShared: false,
    createdAt: now,
    updatedAt: now,
  };
}
