import {
  ALL_POWERUP_IDS,
  BADGE_CATALOG,
  BOSS_PRESETS,
  MAX_POWERUP_SLOTS,
  POWERUP_CATALOG,
} from './questions';
import type {
  ActivePlayer,
  AuthUserProfile,
  BadgeId,
  BossPresetId,
  BossRaidState,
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
  QuestionType,
  QuizSettings,
  RecentRoomEntry,
  RoomLifecycleStatus,
  RoomStatusFilter,
  ScreenName,
  SessionMode,
  SessionState,
  SharedQuestionPack,
  TeamLeaderboardEntry,
  UserBadgeRecord,
  UserLifetimeStats,
  UserQuizHistoryEntry,
  VoyageCheckpoint,
  VoyageIslandBiome,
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
      userAnswerText:
        selectedArr.length > 0
          ? selectedArr.map((i) => opts[i]).filter(Boolean).join(', ')
          : 'Tidak dijawab',
      correctAnswerText: correctArr.map((i) => opts[i]).filter(Boolean).join(', '),
    };
  }

  if (question.type === 'ORDER') {
    const items = question.orderItems || [];
    const correctText = items.join(' → ');
    if (!Array.isArray(selection) || selection.length !== items.length) {
      return {
        isCorrect: false,
        userAnswerText: 'Tidak dijawab',
        correctAnswerText: correctText,
      };
    }
    const isCorrect = items.every(
      (expected, idx) =>
        normalizeTextAnswer(items[selection[idx]] || '') ===
        normalizeTextAnswer(expected)
    );
    const userAnswerText = selection
      .map((idx) => items[idx])
      .filter(Boolean)
      .join(' → ');
    return {
      isCorrect,
      userAnswerText: userAnswerText || 'Tidak dijawab',
      correctAnswerText: correctText,
    };
  }

  if (question.type === 'MATCH') {
    const pairs = question.matchPairs || [];
    const correctText = pairs.map((p) => `${p.left} = ${p.right}`).join('; ');
    if (
      !Array.isArray(selection) ||
      selection.length !== pairs.length ||
      pairs.length === 0
    ) {
      return {
        isCorrect: false,
        userAnswerText: 'Tidak dijawab',
        correctAnswerText: correctText,
      };
    }
    const isCorrect = pairs.every((pair, idx) => {
      const targetIdx = selection[idx];
      const chosenRight =
        typeof targetIdx === 'number' && targetIdx >= 0
          ? pairs[targetIdx]?.right
          : undefined;
      return (
        Boolean(chosenRight) &&
        normalizeTextAnswer(chosenRight || '') ===
          normalizeTextAnswer(pair.right)
      );
    });
    const userAnswerText = pairs
      .map((pair, idx) => {
        const targetIdx = selection[idx];
        const chosenRight =
          typeof targetIdx === 'number' && targetIdx >= 0
            ? pairs[targetIdx]?.right
            : '?';
        return `${pair.left} = ${chosenRight || '?'}`;
      })
      .join('; ');
    return {
      isCorrect,
      userAnswerText: userAnswerText || 'Tidak dijawab',
      correctAnswerText: correctText,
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
    userAnswerText: raw.trim() || 'Tidak dijawab',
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
  if (question.type === 'ORDER') {
    return (question.orderItems || []).join(' → ');
  }
  if (question.type === 'MATCH') {
    return (question.matchPairs || [])
      .map((p) => `${p.left} = ${p.right}`)
      .join('; ');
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

export interface VoyageIslandTheme {
  name: string;
  biome: VoyageIslandBiome;
  desc: string;
  bonusLabel: string;
}

export const VOYAGE_ISLAND_THEMES: VoyageIslandTheme[] = [
  {
    name: 'Pulau Rempah Maluku',
    biome: 'spice',
    desc: 'Sentra cengkeh dan pala beraroma hangat Nusantara.',
    bonusLabel: 'Peti Rempah Emas',
  },
  {
    name: 'Teluk Karang Raja Ampat',
    biome: 'coral',
    desc: 'Perairan jernih dengan gugusan terumbu karang terbaik dunia.',
    bonusLabel: 'Mutiara Karang Timur',
  },
  {
    name: 'Tanjung Komodo',
    biome: 'volcanic',
    desc: 'Sabana eksotis habitat naga purba Indonesia.',
    bonusLabel: 'Kompas Penjelajah',
  },
  {
    name: 'Selat Keris Jawa',
    biome: 'highland',
    desc: 'Jalur niaga pusaka kuno dan angin selat yang kencang.',
    bonusLabel: 'Layar Pusaka',
  },
  {
    name: 'Pantai Zamrud Sumatera',
    biome: 'emerald',
    desc: 'Garis pantai zamrud di kaki Bukit Barisan.',
    bonusLabel: 'Kristal Zamrud',
  },
  {
    name: 'Kawah Biru Ijen',
    biome: 'volcanic',
    desc: 'Api biru abadi di kaldera pegunungan Jawa Timur.',
    bonusLabel: 'Batu Belerang Emas',
  },
  {
    name: 'Danau Toba Sakti',
    biome: 'highland',
    desc: 'Danau vulkanik raksasa dengan Pulau Samosir di tengahnya.',
    bonusLabel: 'Perisai Batak',
  },
  {
    name: 'Taman Laut Bunaken',
    biome: 'coral',
    desc: 'Dinding karang megah Sulawesi Utara yang penuh biota laut.',
    bonusLabel: 'Teropong Samudra',
  },
  {
    name: 'Benteng Keraton Buton',
    biome: 'spice',
    desc: 'Benteng batu kapur terbesar peninggalan Kesultanan Buton.',
    bonusLabel: 'Gulungan Lontar',
  },
  {
    name: 'Lembah Baliem Papua',
    biome: 'emerald',
    desc: 'Lembah hijau berkabut di jantung pegunungan tengah Papua.',
    bonusLabel: 'Noken Keberuntungan',
  },
  {
    name: 'Kepulauan Derawan',
    biome: 'coral',
    desc: 'Habitat penyu hijau dan danau ubur-ubur tanpa sengat.',
    bonusLabel: 'Pundi Penyu Emas',
  },
  {
    name: 'Pulau Harta Karun Nusantara',
    biome: 'treasure',
    desc: 'Dermaga akhir ekspedisi tempat peti mahkota Nusantara berada.',
    bonusLabel: 'Mahkota Harta Karun',
  },
];

export const VOYAGE_ISLAND_NAMES = VOYAGE_ISLAND_THEMES.map((t) => t.name);

export function buildVoyageCheckpoints(totalQuestions: number): VoyageCheckpoint[] {
  const safeTotal = Math.max(1, Math.floor(Number(totalQuestions) || 1));
  const totalIslands = safeTotal < 5 ? 1 : Math.floor(safeTotal / 5);
  const checkpoints: VoyageCheckpoint[] = [];
  for (let i = 0; i < totalIslands; i++) {
    const qNum = safeTotal < 5 ? safeTotal : Math.min(safeTotal, (i + 1) * 5);
    const prevQ = i === 0 ? 0 : checkpoints[i - 1].questionNumber;
    const theme =
      i === totalIslands - 1
        ? VOYAGE_ISLAND_THEMES[VOYAGE_ISLAND_THEMES.length - 1]
        : VOYAGE_ISLAND_THEMES[i % (VOYAGE_ISLAND_THEMES.length - 1)];
    checkpoints.push({
      islandIndex: i,
      islandNumber: i + 1,
      name:
        totalIslands > VOYAGE_ISLAND_THEMES.length && i < totalIslands - 1
          ? `${theme.name} ${Math.floor(i / (VOYAGE_ISLAND_THEMES.length - 1)) + 1}`
          : theme.name,
      biome: theme.biome,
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
      livesLeft: p.livesLeft,
      maxLives: p.maxLives,
      eliminated: p.eliminated,
      damageDealt: p.damageDealt,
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
      livesLeft: ap.livesLeft,
      maxLives: ap.maxLives,
      eliminated: ap.eliminated,
      damageDealt: ap.damageDealt,
      status: 'playing',
    });
  }

  return Array.from(map.values()).sort((a, b) => (b.score || 0) - (a.score || 0));
}

export function calculateEarnedPoints(
  isCorrect: boolean,
  timeLeft: number,
  totalTime: number,
  doubleScoreActive: boolean,
  isGlobalTimer: boolean = false,
  feverMultiplier: number = 1,
  isBlitz: boolean = false
): number {
  if (!isCorrect) return 0;
  const safeTotal = Math.max(1, totalTime);
  const clampedLeft = Math.max(0, Math.min(safeTotal, timeLeft));
  const base = isGlobalTimer
    ? 850 + Math.round((clampedLeft / safeTotal) * 150)
    : 600 + Math.round((clampedLeft / safeTotal) * 400);
  const totalMultiplier =
    (doubleScoreActive ? 2 : 1) *
    (isBlitz ? 2 : 1) *
    Math.max(1, feverMultiplier || 1);
  return Math.round(base * totalMultiplier);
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
  gameplayMode: GameplayMode = 'classic'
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

export const DEBUFF_POWERUP_IDS: PowerupId[] = [
  'FREEZE_LEADER',
  'GLITCH_SHUFFLE',
  'TORNADO',
];

export function isDebuffPowerup(id: PowerupId): boolean {
  return POWERUP_CATALOG[id]?.kind === 'debuff';
}

export function areDebuffsAllowedInSession(
  sessionMode?: SessionMode,
  isLocalPractice: boolean = false
): boolean {
  if (isLocalPractice) return false;
  if (sessionMode === 'free' || sessionMode === 'free_waiting') {
    return false;
  }
  return true;
}

export function getEnabledPowerups(
  settings?: Partial<QuizSettings> | null,
  sessionMode?: SessionMode,
  isLocalPractice: boolean = false
): PowerupId[] {
  if (!isGamificationActive(settings)) return [];
  const debuffsAllowed = areDebuffsAllowedInSession(sessionMode, isLocalPractice);
  let baseList: PowerupId[];
  if (!settings || settings.enabledPowerups === undefined) {
    baseList = [...ALL_POWERUP_IDS];
  } else if (!Array.isArray(settings.enabledPowerups)) {
    baseList = [...ALL_POWERUP_IDS];
  } else {
    const seen = new Set<PowerupId>();
    const valid: PowerupId[] = [];
    for (const id of settings.enabledPowerups) {
      if (id in POWERUP_CATALOG && !seen.has(id)) {
        seen.add(id);
        valid.push(id);
      }
    }
    baseList = valid;
  }
  return debuffsAllowed
    ? baseList
    : baseList.filter((id) => !isDebuffPowerup(id));
}

export function isPowerupEnabled(
  settings: Partial<QuizSettings> | null | undefined,
  id: PowerupId,
  sessionMode?: SessionMode,
  isLocalPractice: boolean = false
): boolean {
  return getEnabledPowerups(settings, sessionMode, isLocalPractice).includes(id);
}

export function isStreakRewardActive(
  settings?: Partial<QuizSettings> | null,
  sessionMode?: SessionMode,
  isLocalPractice: boolean = false
): boolean {
  if (!isGamificationActive(settings)) return false;
  if (settings?.streakEnabled === false) return false;
  return getEnabledPowerups(settings, sessionMode, isLocalPractice).length > 0;
}

export function isMilestoneDropActive(
  settings?: Partial<QuizSettings> | null,
  sessionMode?: SessionMode,
  isLocalPractice: boolean = false
): boolean {
  if (!isGamificationActive(settings)) return false;
  if (settings?.milestoneDropsEnabled === false) return false;
  if (!areDebuffsAllowedInSession(sessionMode, isLocalPractice)) return false;
  return getEnabledPowerups(settings, sessionMode, isLocalPractice).some((id) =>
    isDebuffPowerup(id)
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
    gameplayMode: normalizeGameplayMode(params.settings.gameplayMode),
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
    const modeKeyword = getGameplayModeLabel(item.gameplayMode).toLowerCase();
    const hay = `${item.displayRoom} ${item.roomCode} ${item.topPlayerName} ${modeKeyword}`.toLowerCase();
    return hay.includes(q);
  });
}

export const WAITING_REACTIONS_CLASSIC = ['Siap!', 'Semangat!', 'Gas!', 'Hadir!'] as const;
export const WAITING_REACTIONS_VOYAGE = ['Siap Berlayar!', 'Angkat Sauh!', 'Gas Kru!', 'Ayo!'] as const;
export const WAITING_REACTIONS_SURVIVAL = ['Siap Bertahan!', '3 Nyawa!', 'Ayo Duel!', 'Gas!'] as const;
export const WAITING_REACTIONS_BOSS = ['Serang Bos!', 'Kombo Tim!', 'Siap Raid!', 'Gas!'] as const;
export const WAITING_REACTION_TTL_MS = 12_000;

export function getWaitingReactions(gameplayMode: GameplayMode = 'classic'): readonly string[] {
  switch (gameplayMode) {
    case 'voyage':
      return WAITING_REACTIONS_VOYAGE;
    case 'survival':
      return WAITING_REACTIONS_SURVIVAL;
    case 'boss_raid':
      return WAITING_REACTIONS_BOSS;
    default:
      return WAITING_REACTIONS_CLASSIC;
  }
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
    gameplayMode: normalizeGameplayMode(params.gameplayMode),
    score: params.record.score || 0,
    correct: params.record.correct || 0,
    totalQuestions,
    accuracyPct: perf.accuracyPct,
    bestStreak: perf.bestStreak,
    avgTimeSec: perf.avgTimeSec,
    rank: params.rank ?? undefined,
    totalParticipants:
      params.totalParticipants > 0 ? params.totalParticipants : undefined,
    damageDealt: params.record.damageDealt,
    survived: params.record.eliminated === undefined ? undefined : !params.record.eliminated,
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
    orderItems: Array.isArray(q.orderItems) ? [...q.orderItems] : undefined,
    matchPairs: Array.isArray(q.matchPairs)
      ? q.matchPairs.map((pair) => ({ ...pair }))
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

export function isClassDeactivated(
  sessionState?: Pick<SessionState, 'classDisabled'> | null
): boolean {
  return Boolean(sessionState?.classDisabled);
}

export function createToggledClassDisabledSession(params: {
  roomCode?: string | null;
  prevSession?: Partial<SessionState> | null;
  disable: boolean;
  hostUid?: string;
  now?: number;
}): SessionState {
  const now = params.now ?? Date.now();
  const clean = normalizeRecentRoomCode(params.roomCode);
  const hostUid = params.prevSession?.hostUid || params.hostUid;

  if (params.disable) {
    return {
      mode: 'ended',
      runId: params.prevSession?.runId || 'default',
      ...(hostUid ? { hostUid } : {}),
      updatedAt: now,
      endedAt: now,
      classDisabled: true,
    };
  }

  if (!clean) {
    return {
      mode: 'free',
      runId: `FREE-${now}`,
      ...(hostUid ? { hostUid } : {}),
      startedAt: now,
      updatedAt: now,
      classDisabled: false,
    };
  }

  return {
    mode: 'unconfigured',
    runId: `reset-${now}`,
    ...(hostUid ? { hostUid } : {}),
    updatedAt: now,
    classDisabled: false,
  };
}

export function resolveRoomLifecycleStatus(params: {
  room: Pick<OwnedRoom, 'roomCode'>;
  sessionState?: Partial<SessionState> | null;
  settings?: Pick<QuizSettings, 'quizDurationMinutes'> | null;
  completedClasses?: Pick<CompletedClassSummary, 'roomCode' | 'finishedAt'>[];
  now?: number;
}): RoomLifecycleStatus {
  const cleanCode = sanitizeRoomCode(params.room.roomCode);
  const sess = params.sessionState;
  const now = params.now ?? Date.now();

  if (sess && sess.classDisabled) {
    return 'ended';
  }

  if (sess && sess.mode) {
    if (sess.mode === 'ended') {
      return 'ended';
    }
    if (
      (sess.mode === 'free' || sess.mode === 'live_started') &&
      isSessionTimeExpired(
        sess,
        { quizDurationMinutes: params.settings?.quizDurationMinutes ?? 0 },
        now
      )
    ) {
      return 'ended';
    }
    if (
      sess.mode === 'free' ||
      sess.mode === 'live_started' ||
      sess.mode === 'free_waiting' ||
      sess.mode === 'live_waiting'
    ) {
      return 'active';
    }
    if (sess.mode === 'unconfigured') {
      return 'draft';
    }
  }

  if (cleanCode && Array.isArray(params.completedClasses)) {
    const hasCompleted = params.completedClasses.some(
      (c) => sanitizeRoomCode(c.roomCode) === cleanCode
    );
    if (hasCompleted) return 'ended';
  }

  return 'draft';
}

export function getRoomLifecycleStatusLabel(status: RoomLifecycleStatus): string {
  switch (status) {
    case 'active':
      return 'Aktif';
    case 'ended':
      return 'Selesai';
    default:
      return 'Draf';
  }
}

export function filterOwnedRooms(
  rooms: OwnedRoom[],
  query: string,
  statusFilter: RoomStatusFilter = 'all',
  roomStatusByCode?: Record<string, RoomLifecycleStatus>
): OwnedRoom[] {
  const q = query.trim().toLowerCase();
  return rooms.filter((r) => {
    if (statusFilter !== 'all' && roomStatusByCode) {
      const code = sanitizeRoomCode(r.roomCode);
      const status = roomStatusByCode[code] || 'draft';
      if (status !== statusFilter) return false;
    }
    if (!q) return true;
    const modeLabel = getGameplayModeLabel(r.gameplayMode).toLowerCase();
    const hay = `${r.roomCode} ${r.title} ${r.description || ''} ${modeLabel}`.toLowerCase();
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
        gameplayMode: normalizeGameplayMode(item.gameplayMode),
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
        existing.gameplayMode = normalizeGameplayMode(item.gameplayMode);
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
    orderItems: Array.isArray(q.orderItems) ? [...q.orderItems] : undefined,
    matchPairs: Array.isArray(q.matchPairs)
      ? q.matchPairs.map((pair) => ({ ...pair }))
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

// ---------------------------------------------------------------------------
// New Gameplay Mechanics: Modes, ORDER/MATCH Shufflers, Fever, Blitz, Wager,
// Smart Hints, Survival Battle Royale, Co-op Boss Raid, Voyage Chests & Badges
// ---------------------------------------------------------------------------

export function normalizeGameplayMode(raw?: string | null): GameplayMode {
  if (raw === 'voyage' || raw === 'survival' || raw === 'boss_raid') {
    return raw;
  }
  return 'classic';
}

export function getGameplayModeLabel(mode?: GameplayMode | string | null): string {
  switch (normalizeGameplayMode(mode)) {
    case 'voyage':
      return 'Berlayar Harta Karun';
    case 'survival':
      return 'Survival 3 Nyawa';
    case 'boss_raid':
      return 'Boss Raid Nusantara';
    default:
      return 'Mode Klasik';
  }
}

export function getShuffledOrderQuestionIndices(
  itemCount: number,
  rng: () => number = Math.random
): number[] {
  const arr = computeShuffledOrder(itemCount, itemCount > 1, rng);
  // Ensure shuffled order differs from sorted order when possible (>1 items)
  if (itemCount > 1 && arr.every((v, i) => v === i)) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

export function getShuffledMatchRightIndices(
  pairCount: number,
  rng: () => number = Math.random
): number[] {
  return getShuffledOrderQuestionIndices(pairCount, rng);
}

export function generateSmartHint(question: Question): string {
  if (question.hint && question.hint.trim().length > 0) {
    return question.hint.trim();
  }
  if (question.type === 'MC') {
    const idx = typeof question.answer === 'number' ? question.answer : 0;
    const correct = (question.options || [])[idx] || '';
    const words = correct.trim().split(/\s+/).filter(Boolean).length;
    const firstChar = correct.trim().charAt(0).toUpperCase() || '?';
    return `Petunjuk: Jawaban tepat berawalan huruf "${firstChar}" (${words} kata).`;
  }
  if (question.type === 'TF') {
    const exp = (question.explanation || '').trim();
    const snippet = exp.length > 72 ? `${exp.slice(0, 69)}...` : exp;
    return snippet ? `Konteks: ${snippet}` : 'Perhatikan kata kunci fakta mutlak dalam pernyataan.';
  }
  if (question.type === 'MS') {
    const arr = Array.isArray(question.answer) ? question.answer : [];
    const first = (question.options || [])[arr[0] ?? 0] || '';
    return `Terdapat ${arr.length} pilihan benar; salah satunya diawali huruf "${first.trim().charAt(0).toUpperCase() || '?'}".`;
  }
  if (question.type === 'ORDER') {
    const items = question.orderItems || [];
    if (items.length >= 2) {
      return `Langkah paling awal adalah "${items[0]}" dan paling akhir adalah "${items[items.length - 1]}".`;
    }
    return 'Cermati kronologi atau urutan besar ke kecil pada daftar.';
  }
  if (question.type === 'MATCH') {
    const pairs = question.matchPairs || [];
    if (pairs.length >= 1) {
      return `Pasangan pembuka: "${pairs[0].left}" cocok dengan "${pairs[0].right}".`;
    }
    return 'Cocokkan ciri khas utama item di sebelah kiri dengan pasangan di sebelah kanan.';
  }
  const firstAns = ((question.acceptedAnswers || [])[0] || '').trim();
  if (!firstAns) {
    return 'Jawab singkat menggunakan istilah baku bahasa Indonesia.';
  }
  const lettersOnly = firstAns.replace(/\s+/g, '');
  return `Kata kunci diawali huruf "${firstAns.charAt(0).toUpperCase()}" (${lettersOnly.length} huruf, ${firstAns.split(/\s+/).length} kata).`;
}

export interface FeverState {
  multiplier: 1 | 1.5 | 2;
  tierLabel: string;
  tier: 'none' | 'hot' | 'inferno';
}

export function getFeverMultiplier(
  streak: number,
  feverEnabled: boolean = true
): FeverState {
  if (!feverEnabled || streak < 3) {
    return { multiplier: 1, tierLabel: '', tier: 'none' };
  }
  if (streak < 5) {
    return { multiplier: 1.5, tierLabel: 'FEVER 1.5x', tier: 'hot' };
  }
  return { multiplier: 2, tierLabel: 'SUPER FEVER 2x', tier: 'inferno' };
}

export function isBlitzQuestion(
  questionIndex: number,
  totalQuestions: number,
  question?: Pick<Question, 'isBlitz'> | null,
  settings?: Partial<QuizSettings> | null
): boolean {
  if (question?.isBlitz) return true;
  if (settings?.blitzEnabled !== true) return false;
  const qNum = questionIndex + 1;
  return qNum % 5 === 0 || (totalQuestions >= 4 && questionIndex === totalQuestions - 1);
}

export function getEffectiveQuestionTime(
  question: Pick<Question, 'time'>,
  isBlitz: boolean
): number {
  const base = Math.max(10, Number(question.time) || 25);
  if (!isBlitz) return base;
  return Math.max(8, Math.round(base * 0.6));
}

export function isWagerQuestion(
  questionIndex: number,
  totalQuestions: number,
  question?: Pick<Question, 'isWagerRound'> | null,
  settings?: Partial<QuizSettings> | null
): boolean {
  if (question?.isWagerRound) return true;
  if (settings?.wagerEnabled !== true || totalQuestions < 4) return false;
  const midIdx = Math.floor(totalQuestions / 2);
  return questionIndex === midIdx || questionIndex === totalQuestions - 1;
}

export interface WagerOption {
  label: string;
  pct: number;
  amount: number;
}

export function computeWagerOptions(currentScore: number): WagerOption[] {
  const safeScore = Math.max(0, Math.floor(currentScore || 0));
  const roundStake = (pct: number) => {
    if (pct <= 0 || safeScore <= 0) return 0;
    const raw = Math.round((safeScore * pct) / 10) * 10;
    return Math.min(safeScore, Math.max(10, raw));
  };
  return [
    { label: 'Main Aman (0%)', pct: 0, amount: 0 },
    { label: 'Santai (25%)', pct: 25, amount: roundStake(0.25) },
    { label: 'Berani (50%)', pct: 50, amount: roundStake(0.5) },
    { label: 'All-In (100%)', pct: 100, amount: safeScore },
  ];
}

export function applyWagerOutcome(
  currentScore: number,
  earnedPoints: number,
  wagerAmount: number,
  isCorrect: boolean
): { nextScore: number; delta: number } {
  const safeCurrent = Math.max(0, Math.floor(currentScore || 0));
  const safeWager = Math.min(safeCurrent, Math.max(0, Math.floor(wagerAmount || 0)));
  if (isCorrect) {
    const delta = Math.max(0, Math.floor(earnedPoints || 0)) + safeWager;
    return { nextScore: safeCurrent + delta, delta };
  }
  return {
    nextScore: Math.max(0, safeCurrent - safeWager),
    delta: -safeWager,
  };
}

export function createInitialBossState(
  runId: string,
  bossPresetId: BossPresetId = 'naga_basuki',
  participantCount: number = 1,
  questionCount: number = 10,
  now: number = Date.now()
): BossRaidState {
  const preset = BOSS_PRESETS[bossPresetId] || BOSS_PRESETS.naga_basuki;
  const extraPlayers = Math.max(0, Math.floor(participantCount) - 1);
  const extraQuestions = Math.max(0, Math.floor(questionCount) - 10);
  const maxHp = preset.baseHp + extraPlayers * 950 + extraQuestions * 90;
  return {
    runId,
    bossId: preset.id,
    bossName: preset.name,
    maxHp,
    currentHp: maxHp,
    phase: 1,
    totalHits: 0,
    updatedAt: now,
  };
}

export function computeBossDamage(
  pointsEarned: number,
  streak: number,
  isBlitz: boolean = false
): { damage: number; isCrit: boolean } {
  if (pointsEarned <= 0) return { damage: 0, isCrit: false };
  const isCrit = streak >= 3 || isBlitz || pointsEarned >= 1600;
  const baseDmg = Math.max(120, Math.round(pointsEarned * 0.3));
  return {
    damage: isCrit ? Math.round(baseDmg * 1.45) : baseDmg,
    isCrit,
  };
}

export function applyBossDamageToState(
  state: BossRaidState,
  attackerName: string,
  damage: number,
  isCrit: boolean,
  now: number = Date.now()
): BossRaidState {
  const cleanDamage = Math.max(0, Math.round(damage || 0));
  const nextHp = Math.max(0, state.currentHp - cleanDamage);
  const ratio = state.maxHp > 0 ? nextHp / state.maxHp : 0;
  const nextPhase: 1 | 2 | 3 = ratio <= 0.3 ? 3 : ratio <= 0.65 ? 2 : 1;
  const phaseEscalated = nextPhase > state.phase && nextHp > 0;
  return {
    ...state,
    currentHp: nextHp,
    phase: nextPhase,
    totalHits: (state.totalHits || 0) + (cleanDamage > 0 ? 1 : 0),
    lastAttackerName: attackerName.slice(0, 40),
    lastDamage: cleanDamage,
    lastIsCrit: isCrit,
    bossCounterAttackAt: phaseEscalated ? now : state.bossCounterAttackAt,
    defeatedAt: nextHp === 0 ? state.defeatedAt || now : state.defeatedAt,
    updatedAt: now,
  };
}

export interface SurvivalOutcome {
  nextLives: number;
  lostLife: boolean;
  healedLife: boolean;
  eliminated: boolean;
  shielded: boolean;
}

export function applySurvivalOutcome(
  livesLeft: number,
  maxLives: number,
  isCorrect: boolean,
  isImmune: boolean,
  nextStreak: number
): SurvivalOutcome {
  const safeMax = Math.max(1, Math.min(5, Math.floor(maxLives || 3)));
  const safeLives = Math.max(0, Math.min(safeMax, Math.floor(livesLeft)));
  if (!isCorrect) {
    if (isImmune) {
      return {
        nextLives: safeLives,
        lostLife: false,
        healedLife: false,
        eliminated: safeLives <= 0,
        shielded: true,
      };
    }
    const nextLives = Math.max(0, safeLives - 1);
    return {
      nextLives,
      lostLife: true,
      healedLife: false,
      eliminated: nextLives === 0,
      shielded: false,
    };
  }
  const canHeal = nextStreak > 0 && nextStreak % 4 === 0 && safeLives < safeMax;
  return {
    nextLives: canHeal ? safeLives + 1 : safeLives,
    lostLife: false,
    healedLife: canHeal,
    eliminated: false,
    shielded: false,
  };
}

export interface IslandPackageReward {
  title: string;
  bonusPoints: number;
  extraHint: number;
  healHeart: boolean;
}

export function rollIslandPackageReward(
  biome: VoyageIslandBiome | undefined,
  rng: () => number = Math.random
): IslandPackageReward {
  const r = rng();
  if (biome === 'treasure') {
    return {
      title: 'Paket Mahkota Nusantara',
      bonusPoints: 300,
      extraHint: 1,
      healHeart: true,
    };
  }
  if (r < 0.35) {
    return {
      title: 'Bekal Navigator (+1 Petunjuk)',
      bonusPoints: 120,
      extraHint: 1,
      healHeart: false,
    };
  }
  if (r < 0.7) {
    return {
      title: 'Peti Rempah Emas (+200 Poin)',
      bonusPoints: 200,
      extraHint: 0,
      healHeart: false,
    };
  }
  return {
    title: 'Jimat Bahari (+150 Poin & Pemulihan)',
    bonusPoints: 150,
    extraHint: 0,
    healHeart: true,
  };
}

export function evaluateEarnedBadges(params: {
  existingBadges?: UserBadgeRecord[];
  record: PlayerRecord;
  gameplayMode: GameplayMode;
  rank: number | null;
  totalParticipants: number;
  bossDefeated?: boolean;
  visitedIslandsCount?: number;
  maxWagerWon?: number;
  totalPacksCreated?: number;
  roomCode?: string;
  now?: number;
}): {
  allBadges: UserBadgeRecord[];
  newlyUnlocked: BadgeId[];
} {
  const now = params.now ?? Date.now();
  const existingMap = new Map<BadgeId, UserBadgeRecord>();
  for (const b of params.existingBadges || []) {
    if (b?.id && b.id in BADGE_CATALOG && !existingMap.has(b.id)) {
      existingMap.set(b.id, b);
    }
  }

  const newlyUnlocked: BadgeId[] = [];
  const tryUnlock = (id: BadgeId, condition: boolean) => {
    if (!condition || existingMap.has(id)) return;
    existingMap.set(id, {
      id,
      unlockedAt: now,
      roomCode: params.roomCode ? sanitizeRoomCode(params.roomCode) : undefined,
    });
    newlyUnlocked.push(id);
  };

  const history = Array.isArray(params.record.history) ? params.record.history : [];
  const perf = computePlayerPerformanceStats(history, params.record.totalQuestions);
  const bestStreak = Math.max(perf.bestStreak, params.record.bestStreak || 0);
  const hasLightning = history.some(
    (h) => h.isCorrect && typeof h.timeTaken === 'number' && h.timeTaken <= 4
  );

  tryUnlock('first_voyage', history.length > 0 || (params.record.score || 0) > 0);
  tryUnlock('speed_lightning', hasLightning);
  tryUnlock('dragon_combo', bestStreak >= 5);
  tryUnlock(
    'perfect_accuracy',
    params.record.totalQuestions >= 3 &&
      params.record.correct >= params.record.totalQuestions
  );
  tryUnlock('champion_rank1', params.rank === 1 && params.totalParticipants >= 1);
  tryUnlock(
    'island_explorer',
    params.gameplayMode === 'voyage' && (params.visitedIslandsCount || 0) >= 3
  );
  tryUnlock(
    'boss_slayer',
    params.gameplayMode === 'boss_raid' && Boolean(params.bossDefeated)
  );
  tryUnlock(
    'last_survivor',
    params.gameplayMode === 'survival' && !params.record.eliminated && (params.record.livesLeft ?? 1) > 0
  );
  tryUnlock('high_roller', (params.maxWagerWon || 0) >= 300);
  tryUnlock('question_architect', (params.totalPacksCreated || 0) >= 1);

  return {
    allBadges: Array.from(existingMap.values()).sort(
      (a, b) => (a.unlockedAt || 0) - (b.unlockedAt || 0)
    ),
    newlyUnlocked,
  };
}

export function mergeUserLifetimeStats(
  prev: UserLifetimeStats | undefined,
  params: {
    record: PlayerRecord;
    gameplayMode: GameplayMode;
    rank: number | null;
    bossDefeated?: boolean;
  }
): UserLifetimeStats {
  const perf = computePlayerPerformanceStats(
    params.record.history,
    params.record.totalQuestions
  );
  const runStreak = Math.max(perf.bestStreak, params.record.bestStreak || 0);
  const survived =
    params.gameplayMode === 'survival' &&
    !params.record.eliminated &&
    (params.record.livesLeft ?? 1) > 0;

  return {
    totalRuns: (prev?.totalRuns || 0) + 1,
    totalWins: (prev?.totalWins || 0) + (params.rank === 1 ? 1 : 0),
    bossesDefeated:
      (prev?.bossesDefeated || 0) +
      (params.gameplayMode === 'boss_raid' && params.bossDefeated ? 1 : 0),
    survivalWins: (prev?.survivalWins || 0) + (survived ? 1 : 0),
    bestStreak: Math.max(prev?.bestStreak || 0, runStreak),
    totalDamageDealt:
      (prev?.totalDamageDealt || 0) + Math.max(0, params.record.damageDealt || 0),
  };
}

export const ROOM_THEME_PRESETS = [
  { id: 'emerald', label: 'Zamrud Nusantara', hex: '#10b981' },
  { id: 'sky', label: 'Biru Bahari', hex: '#0ea5e9' },
  { id: 'violet', label: 'Ungu Futuristik', hex: '#8b5cf6' },
  { id: 'amber', label: 'Emas Khatulistiwa', hex: '#f59e0b' },
  { id: 'rose', label: 'Merah Maritim', hex: '#f43f5e' },
  { id: 'indigo', label: 'Nila Kosmik', hex: '#6366f1' },
] as const;

export const DEFAULT_ROOM_THEME_COLOR = '#10b981';

export function normalizeRoomThemeColor(color?: string | null): string | undefined {
  if (typeof color !== 'string') return undefined;
  const trimmed = color.trim();
  if (!trimmed) return undefined;
  const hexMatch = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.exec(trimmed);
  if (!hexMatch) return undefined;
  const raw = hexMatch[1].toLowerCase();
  if (raw.length === 3) {
    return `#${raw[0]}${raw[0]}${raw[1]}${raw[1]}${raw[2]}${raw[2]}`;
  }
  return `#${raw.slice(0, 6)}`;
}

export function buildRoomThemeCssVars(
  themeColor?: string | null
): Record<string, string> {
  const normalized = normalizeRoomThemeColor(themeColor) || DEFAULT_ROOM_THEME_COLOR;
  const r = parseInt(normalized.slice(1, 3), 16);
  const g = parseInt(normalized.slice(3, 5), 16);
  const b = parseInt(normalized.slice(5, 7), 16);
  const luminance = (r * 299 + g * 587 + b * 114) / 1000;
  const contrastInk = luminance >= 145 ? '#0f172a' : '#ffffff';

  return {
    '--room-accent': normalized,
    '--room-accent-rgb': `${r}, ${g}, ${b}`,
    '--room-tile-border': `rgba(${r}, ${g}, ${b}, 0.42)`,
    '--room-tile-border-hover': `rgba(${r}, ${g}, ${b}, 0.72)`,
    '--room-tile-glow': `rgba(${r}, ${g}, ${b}, 0.28)`,
    '--room-accent-soft': `rgba(${r}, ${g}, ${b}, 0.14)`,
    '--room-accent-contrast': contrastInk,
  };
}

export function normalizeRecentRoomCode(raw?: string | null): string {
  const clean = sanitizeRoomCode(raw || '');
  return clean === 'UMUM' || clean === 'DEFAULT' ? '' : clean;
}

export function recordRecentRoomAccess(
  current: RecentRoomEntry[],
  params: {
    roomCode: string;
    title?: string;
    themeColor?: string;
    gameplayMode?: GameplayMode;
    accessedAt?: number;
    preserveTimestamp?: boolean;
  },
  maxStored: number = 12
): RecentRoomEntry[] {
  const clean = normalizeRecentRoomCode(params.roomCode);
  const existing = current.find(
    (item) => normalizeRecentRoomCode(item.roomCode) === clean
  );
  if (params.preserveTimestamp && !existing) {
    return current;
  }

  const nextAccessedAt = params.preserveTimestamp
    ? existing!.accessedAt
    : params.accessedAt ?? Date.now();
  const normalizedTheme =
    params.themeColor !== undefined
      ? normalizeRoomThemeColor(params.themeColor)
      : normalizeRoomThemeColor(existing?.themeColor);
  const trimmedTitle =
    params.title !== undefined ? params.title.trim() || undefined : existing?.title;

  const updated: RecentRoomEntry = {
    roomCode: clean,
    displayRoom: clean ? `#${clean}` : '#UMUM',
    title: trimmedTitle,
    themeColor: normalizedTheme,
    gameplayMode: params.gameplayMode ?? existing?.gameplayMode,
    accessedAt: nextAccessedAt,
  };

  const merged = [
    updated,
    ...current.filter((item) => normalizeRecentRoomCode(item.roomCode) !== clean),
  ].sort((a, b) => (b.accessedAt || 0) - (a.accessedAt || 0));

  return merged.slice(0, Math.max(1, maxStored));
}

export function getRecentRoomsForLobby(
  recent: RecentRoomEntry[],
  userQuizHistory: UserQuizHistoryEntry[] = [],
  ownedRooms: OwnedRoom[] = [],
  maxItems: number = 3
): RecentRoomEntry[] {
  const ownedByCode = new Map<string, OwnedRoom>();
  for (const room of ownedRooms) {
    const clean = normalizeRecentRoomCode(room.roomCode);
    if (clean) {
      ownedByCode.set(clean, room);
    }
  }

  const byCode = new Map<string, RecentRoomEntry>();

  const upsertCandidate = (candidate: RecentRoomEntry) => {
    const clean = normalizeRecentRoomCode(candidate.roomCode);
    const owned = clean ? ownedByCode.get(clean) : undefined;
    const prev = byCode.get(clean);
    const candidateTime = Number(candidate.accessedAt || 0);
    const prevTime = Number(prev?.accessedAt || 0);

    byCode.set(clean, {
      roomCode: clean,
      displayRoom: clean ? `#${clean}` : '#UMUM',
      title:
        owned?.title ||
        candidate.title ||
        prev?.title ||
        (clean ? undefined : 'Ruang Publik Nusantara'),
      themeColor:
        normalizeRoomThemeColor(owned?.themeColor) ||
        normalizeRoomThemeColor(candidate.themeColor) ||
        normalizeRoomThemeColor(prev?.themeColor),
      gameplayMode:
        owned?.gameplayMode || candidate.gameplayMode || prev?.gameplayMode,
      accessedAt: Math.max(candidateTime, prevTime),
    });
  };

  for (const entry of recent) {
    if (!entry) continue;
    upsertCandidate(entry);
  }

  for (const h of userQuizHistory) {
    if (!h) continue;
    const rawCode = h.roomCode ?? h.displayRoom;
    const clean = normalizeRecentRoomCode(rawCode);
    const parsedTime =
      Number(h.createdAt || 0) ||
      (h.completedAt ? Date.parse(h.completedAt) || 0 : 0);
    upsertCandidate({
      roomCode: clean,
      displayRoom: clean ? `#${clean}` : '#UMUM',
      gameplayMode: h.gameplayMode,
      accessedAt: parsedTime,
    });
  }

  return Array.from(byCode.values())
    .sort((a, b) => (b.accessedAt || 0) - (a.accessedAt || 0))
    .slice(0, Math.max(1, maxItems));
}

export function buildCustomPracticeDeck(
  questions: Question[],
  selectedIndices: number[],
  shouldShuffle: boolean = false,
  rng: () => number = Math.random
): Question[] {
  if (!Array.isArray(questions) || questions.length === 0) return [];
  const seen = new Set<number>();
  const picked: Question[] = [];
  for (const rawIdx of selectedIndices) {
    const idx = Math.floor(Number(rawIdx));
    if (
      Number.isFinite(idx) &&
      idx >= 0 &&
      idx < questions.length &&
      !seen.has(idx)
    ) {
      seen.add(idx);
      picked.push({ ...questions[idx] });
    }
  }
  if (shouldShuffle && picked.length > 1) {
    for (let i = picked.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [picked[i], picked[j]] = [picked[j], picked[i]];
    }
  }
  return picked;
}

export interface QuestionAnswerKeyDetails {
  answerText: string;
  detailItems: string[];
  explanation: string;
}

export function getQuestionAnswerKeyDetails(
  question: Question
): QuestionAnswerKeyDetails {
  const answerText = getCorrectAnswerDisplay(question);
  const explanation = (question.explanation || '').trim();
  const letters = ['A', 'B', 'C', 'D', 'E', 'F'];

  if (question.type === 'MC' || question.type === 'TF') {
    const idx = typeof question.answer === 'number' ? question.answer : 0;
    const opt = (question.options || [])[idx] || answerText;
    const prefix = letters[idx] ? `${letters[idx]}. ` : '';
    return {
      answerText,
      detailItems: opt ? [`${prefix}${opt}`] : [],
      explanation,
    };
  }

  if (question.type === 'MS') {
    const arr = Array.isArray(question.answer) ? question.answer : [];
    const opts = question.options || [];
    const detailItems = arr
      .filter((i) => typeof i === 'number' && opts[i] !== undefined)
      .map((i) => `${letters[i] ? `${letters[i]}. ` : ''}${opts[i]}`);
    return {
      answerText,
      detailItems,
      explanation,
    };
  }

  if (question.type === 'ORDER') {
    const items = question.orderItems || [];
    return {
      answerText,
      detailItems: items.map((item, idx) => `${idx + 1}. ${item}`),
      explanation,
    };
  }

  if (question.type === 'MATCH') {
    const pairs = question.matchPairs || [];
    return {
      answerText,
      detailItems: pairs.map((p) => `${p.left} -> ${p.right}`),
      explanation,
    };
  }

  const accepted = (question.acceptedAnswers || []).filter(Boolean);
  return {
    answerText,
    detailItems: accepted,
    explanation,
  };
}

export interface QuestionBankBreakdown {
  total: number;
  byType: Record<QuestionType, number>;
  avgTimeSec: number;
  categoryCount: number;
  withImageCount: number;
  withHintCount: number;
}

export function computeQuestionBankBreakdown(
  questions: Question[]
): QuestionBankBreakdown {
  const byType: Record<QuestionType, number> = {
    MC: 0,
    TF: 0,
    MS: 0,
    TEXT: 0,
    ORDER: 0,
    MATCH: 0,
  };
  const categories = new Set<string>();
  let totalTime = 0;
  let withImageCount = 0;
  let withHintCount = 0;

  for (const q of questions) {
    if (!q) continue;
    if (q.type in byType) {
      byType[q.type] += 1;
    }
    if (q.category && q.category.trim()) {
      categories.add(q.category.trim());
    }
    totalTime += Math.max(5, Number(q.time) || 25);
    if (q.imageUrl && q.imageUrl.trim()) withImageCount += 1;
    if (q.hint && q.hint.trim()) withHintCount += 1;
  }

  const total = questions.length;
  return {
    total,
    byType,
    avgTimeSec: total > 0 ? Math.round(totalTime / total) : 0,
    categoryCount: categories.size,
    withImageCount,
    withHintCount,
  };
}

export interface AdminQuickActionState {
  canEndSession: boolean;
  sessionStatusLabel: string;
  hasQuestionsToSync: boolean;
  questionCount: number;
  leaderboardCount: number;
  activePlayerCount: number;
  canResetLeaderboards: boolean;
}

export function getAdminQuickActionState(params: {
  sessionMode: SessionMode;
  questionCount: number;
  leaderboardCount: number;
  activePlayerCount?: number;
}): AdminQuickActionState {
  const questionCount = Math.max(0, Math.floor(Number(params.questionCount) || 0));
  const leaderboardCount = Math.max(
    0,
    Math.floor(Number(params.leaderboardCount) || 0)
  );
  const activePlayerCount = Math.max(
    0,
    Math.floor(Number(params.activePlayerCount) || 0)
  );

  let sessionStatusLabel = 'Menunggu Konfigurasi';
  if (params.sessionMode === 'ended') {
    sessionStatusLabel = 'Sesi Selesai';
  } else if (
    params.sessionMode === 'free' ||
    params.sessionMode === 'live_started'
  ) {
    sessionStatusLabel = 'Kuis Berjalan';
  } else if (
    params.sessionMode === 'free_waiting' ||
    params.sessionMode === 'live_waiting'
  ) {
    sessionStatusLabel = 'Siap Mulai';
  }

  return {
    canEndSession: params.sessionMode !== 'ended',
    sessionStatusLabel,
    hasQuestionsToSync: questionCount > 0,
    questionCount,
    leaderboardCount,
    activePlayerCount,
    canResetLeaderboards: true,
  };
}

export type AdminQuickActionId =
  | 'end_session'
  | 'reset_mode'
  | 'reset_leaderboards'
  | 'sync_questions';

export interface AdminQuickActionItemDescriptor {
  id: AdminQuickActionId;
  label: string;
  description: string;
  disabled: boolean;
}

export function buildAdminQuickActionDescriptors(
  state: AdminQuickActionState,
  isSyncingQuestions: boolean = false
): AdminQuickActionItemDescriptor[] {
  return [
    {
      id: 'end_session',
      label: 'End Session Immediately',
      description: state.canEndSession
        ? 'Mengakhiri sesi berjalan seketika & mengarsipkan hasil ke Galeri.'
        : 'Sesi sudah berakhir. Gunakan Reset Mode Sesi untuk membuka ulang.',
      disabled: !state.canEndSession,
    },
    {
      id: 'reset_mode',
      label: 'Reset Mode Sesi',
      description:
        'Membuka kunci Mode Bebas / Live dan mengatur ulang sesi dari awal.',
      disabled: false,
    },
    {
      id: 'reset_leaderboards',
      label: 'Reset All Leaderboards',
      description:
        state.leaderboardCount > 0
          ? `Menghapus ${state.leaderboardCount} skor peserta & kunci perangkat.`
          : 'Membersihkan seluruh papan skor & kunci perangkat untuk sesi baru.',
      disabled: !state.canResetLeaderboards,
    },
    {
      id: 'sync_questions',
      label: 'Sync Question Bank to Cloud',
      description: isSyncingQuestions
        ? `Menyinkronkan ${state.questionCount} soal ke Cloud Firestore...`
        : state.hasQuestionsToSync
          ? `Simpan & sinkronkan ${state.questionCount} soal aktif ke Cloud.`
          : 'Tambahkan minimal 1 soal sebelum menyinkronkan ke Cloud.',
      disabled: isSyncingQuestions || !state.hasQuestionsToSync,
    },
  ];
}

// ---------------------------------------------------------------------------
// Cost Optimization & Interactive Arena Mode Deck Helpers
// ---------------------------------------------------------------------------

export interface RoomListenerPlan {
  coreRoom: boolean;
  presence: boolean;
  bossState: boolean;
  sabotage: boolean;
  liveReactions: boolean;
  completedGallery: boolean;
}

export function getRoomListenerPlan(params: {
  isCloudParticipant: boolean;
  screen: ScreenName;
  gameplayMode: GameplayMode;
  sessionMode: SessionMode;
  isLocalPractice: boolean;
}): RoomListenerPlan {
  if (!params.isCloudParticipant || params.screen === 'login') {
    return {
      coreRoom: false,
      presence: false,
      bossState: false,
      sabotage: false,
      liveReactions: false,
      completedGallery: false,
    };
  }

  const isArenaScreen =
    params.screen === 'lobby' ||
    params.screen === 'waiting' ||
    params.screen === 'quiz' ||
    params.screen === 'leaderboard' ||
    params.screen === 'admin';

  const isPlayingLive =
    params.screen === 'quiz' && !params.isLocalPractice;

  return {
    coreRoom: true,
    presence: isArenaScreen && !params.isLocalPractice,
    bossState:
      isArenaScreen &&
      !params.isLocalPractice &&
      params.gameplayMode === 'boss_raid',
    sabotage:
      isPlayingLive &&
      areDebuffsAllowedInSession(params.sessionMode, params.isLocalPractice),
    liveReactions:
      !params.isLocalPractice &&
      (params.screen === 'waiting' ||
        params.screen === 'quiz' ||
        params.screen === 'admin'),
    completedGallery:
      params.screen === 'lobby' ||
      params.screen === 'gallery' ||
      params.screen === 'my_classes',
  };
}

export interface ArenaModeCardSpec {
  id: GameplayMode;
  code: string;
  title: string;
  subtitle: string;
  accentTone: 'emerald' | 'sky' | 'rose' | 'amber';
  frontHighlight: string;
  backRulesTitle: string;
  backBullets: [string, string, string];
  statLabel: string;
  statValue: string;
}

export const ARENA_MODE_DECK: ArenaModeCardSpec[] = [
  {
    id: 'classic',
    code: '01 / ARENA',
    title: 'Kuis Klasik',
    subtitle: 'Cepat · Tepat · Buff Real-Time',
    accentTone: 'emerald',
    frontHighlight:
      'Balapan skor instan dengan kombo Fever & kartu Buff strategis.',
    backRulesTitle: 'Taktik Mode Klasik',
    backBullets: [
      'Jawab secepat mungkin untuk memaksimalkan bonus waktu.',
      'Rangkai 3-5 jawaban benar beruntun untuk mengaktifkan Fever 2x.',
      'Simpan kartu Skor 2x, 50:50, atau Perisai dari streak kombo.',
    ],
    statLabel: 'Tempo',
    statValue: 'Kilat',
  },
  {
    id: 'voyage',
    code: '02 / EKSPEDISI',
    title: 'Berlayar Pulau',
    subtitle: 'Solo atau Tim · Mini-Game Pelabuhan',
    accentTone: 'sky',
    frontHighlight:
      'Layari kepulauan Nusantara per 5 soal & buka peti harta karun.',
    backRulesTitle: 'Taktik Berlayar Pulau',
    backBullets: [
      'Setiap 5 soal menuntaskan 1 leg pelayaran menuju pulau baru.',
      'Singgah di pulau memicu tantangan singkat berhadiah item.',
      'Dapat dimainkan Solo maupun beregu dengan klasemen Tim.',
    ],
    statLabel: 'Format',
    statValue: 'Tim / Solo',
  },
  {
    id: 'survival',
    code: '03 / BERTAHAN',
    title: 'Survival Hati',
    subtitle: 'Nyawa Terbatas · Battle Royale',
    accentTone: 'rose',
    frontHighlight:
      'Jaga jantung nyawa tetap menyala hingga soal terakhir.',
    backRulesTitle: 'Taktik Mode Survival',
    backBullets: [
      'Setiap kesalahan mengurangi 1 nyawa sesuai batas Admin.',
      'Pemain yang kehabisan nyawa langsung tereliminasi dari ronde.',
      'Gunakan 50:50 dan Petunjuk Pintar pada soal berisiko tinggi.',
    ],
    statLabel: 'Risiko',
    statValue: 'Tinggi',
  },
  {
    id: 'boss_raid',
    code: '04 / KO-OP',
    title: 'Boss Raid Nusantara',
    subtitle: 'Serangan Bersama · HP Bos Real-Time',
    accentTone: 'amber',
    frontHighlight:
      'Gabungkan damage seluruh kelas untuk menumbangkan Bos legendaris.',
    backRulesTitle: 'Taktik Boss Raid',
    backBullets: [
      'Jawaban benar memberi damage langsung ke bar HP Bos bersama.',
      'Kombo Fever & kartu Skor 2x memicu Critical Hit berlipat.',
      'Tumbangkan Bos bersama sebelum seluruh soal selesai.',
    ],
    statLabel: 'Aksi',
    statValue: 'Ko-op Kelas',
  },
];

export function getArenaModeCardByMode(
  mode?: GameplayMode | string | null
): ArenaModeCardSpec {
  const normalized = normalizeGameplayMode(mode);
  return (
    ARENA_MODE_DECK.find((card) => card.id === normalized) || ARENA_MODE_DECK[0]
  );
}

export function shouldUpsertUserProfileOnAuth(
  incomingProfile: {
    email: string;
    displayName: string;
    photoURL?: string;
    isAdmin: boolean;
  },
  storedDoc: Record<string, unknown> | null | undefined
): boolean {
  if (!storedDoc || typeof storedDoc !== 'object') {
    return true;
  }
  const expectedRole = incomingProfile.isAdmin ? 'admin' : 'player';
  const storedEmail = typeof storedDoc.email === 'string' ? storedDoc.email : '';
  const storedDisplayName =
    typeof storedDoc.displayName === 'string' ? storedDoc.displayName : '';
  const storedPhotoUrl =
    typeof storedDoc.photoURL === 'string' ? storedDoc.photoURL : '';
  const storedRole = typeof storedDoc.role === 'string' ? storedDoc.role : '';

  return (
    storedEmail !== (incomingProfile.email || '') ||
    storedDisplayName !== (incomingProfile.displayName || '') ||
    storedPhotoUrl !== (incomingProfile.photoURL || '') ||
    storedRole !== expectedRole
  );
}

export function buildCompletedGalleryFingerprint(
  summary: Pick<
    CompletedClassSummary,
    'id' | 'participantCount' | 'topScore' | 'avgScore' | 'topPlayerName'
  >
): string {
  return `${summary.id}:${summary.participantCount}:${summary.topScore}:${summary.avgScore}:${summary.topPlayerName}`;
}

export function shouldArchiveCompletedGalleryEntry(params: {
  summary: Pick<
    CompletedClassSummary,
    'id' | 'participantCount' | 'topScore' | 'avgScore' | 'topPlayerName'
  >;
  lastFingerprint: string | null;
  canPersistCloud: boolean;
  isAutostartDemo: boolean;
}): {
  archiveLocal: boolean;
  writeCloud: boolean;
  nextFingerprint: string;
} {
  const nextFingerprint = buildCompletedGalleryFingerprint(params.summary);
  if (params.isAutostartDemo) {
    return {
      archiveLocal: false,
      writeCloud: false,
      nextFingerprint: params.lastFingerprint ?? nextFingerprint,
    };
  }
  const changed = params.lastFingerprint !== nextFingerprint;
  return {
    archiveLocal: changed,
    writeCloud: changed && params.canPersistCloud,
    nextFingerprint,
  };
}

const QUESTION_PACK_ACTIVE_SCREENS = new Set<ScreenName>([
  'question_banks',
  'my_classes',
  'local_practice',
  'admin',
  'profile',
]);

export function shouldSubscribeQuestionPacks(params: {
  isVerifiedAccount: boolean;
  hasUid: boolean;
  screen: ScreenName;
}): boolean {
  if (!params.isVerifiedAccount || !params.hasUid) {
    return false;
  }
  return QUESTION_PACK_ACTIVE_SCREENS.has(params.screen);
}

export type BackdropPatternType =
  | 'archipelago_shards'
  | 'arena_horizon'
  | 'blueprint_grid'
  | 'matrix_weave'
  | 'trophy_rays'
  | 'orbital_crest'
  | 'focus_vectors'
  | 'podium_prism'
  | 'command_lattice';

export interface BackdropThemeSpec {
  themeId: string;
  patternType: BackdropPatternType;
  label: string;
  primaryHex: string;
  secondaryHex: string;
  tertiaryHex: string;
}

function getModePalettePair(mode: GameplayMode): {
  primaryHex: string;
  secondaryHex: string;
  tertiaryHex: string;
} {
  switch (normalizeGameplayMode(mode)) {
    case 'voyage':
      return {
        primaryHex: '#0ea5e9',
        secondaryHex: '#14b8a6',
        tertiaryHex: '#34d399',
      };
    case 'survival':
      return {
        primaryHex: '#f43f5e',
        secondaryHex: '#f59e0b',
        tertiaryHex: '#fb7185',
      };
    case 'boss_raid':
      return {
        primaryHex: '#f59e0b',
        secondaryHex: '#10b981',
        tertiaryHex: '#fb923c',
      };
    default:
      return {
        primaryHex: '#10b981',
        secondaryHex: '#14b8a6',
        tertiaryHex: '#a3e635',
      };
  }
}

export function resolveBackdropTheme(params: {
  screen: ScreenName;
  gameplayMode: GameplayMode;
  isDark?: boolean;
}): BackdropThemeSpec {
  const modePalette = getModePalettePair(params.gameplayMode);
  const modeKey = normalizeGameplayMode(params.gameplayMode);

  switch (params.screen) {
    case 'login':
      return {
        themeId: 'login-archipelago',
        patternType: 'archipelago_shards',
        label: 'Gerbang Nusantara',
        primaryHex: '#10b981',
        secondaryHex: '#14b8a6',
        tertiaryHex: '#a3e635',
      };
    case 'lobby':
    case 'waiting':
      return {
        themeId: `arena-${modeKey}`,
        patternType: 'arena_horizon',
        label: `Arena ${getGameplayModeLabel(modeKey)}`,
        ...modePalette,
      };
    case 'my_classes':
      return {
        themeId: 'my-classes-blueprint',
        patternType: 'blueprint_grid',
        label: 'Arsitektur Kelas',
        primaryHex: '#14b8a6',
        secondaryHex: '#10b981',
        tertiaryHex: '#0ea5e9',
      };
    case 'question_banks':
    case 'local_practice':
      return {
        themeId: 'question-banks-matrix',
        patternType: 'matrix_weave',
        label: 'Matriks Bank Soal',
        primaryHex: '#0ea5e9',
        secondaryHex: '#10b981',
        tertiaryHex: '#14b8a6',
      };
    case 'gallery':
      return {
        themeId: 'gallery-trophy',
        patternType: 'trophy_rays',
        label: 'Galeri Prestasi',
        primaryHex: '#f59e0b',
        secondaryHex: '#10b981',
        tertiaryHex: '#14b8a6',
      };
    case 'profile':
      return {
        themeId: 'profile-orbital',
        patternType: 'orbital_crest',
        label: 'Konstelasi Profil',
        primaryHex: '#10b981',
        secondaryHex: '#0ea5e9',
        tertiaryHex: '#6366f1',
      };
    case 'quiz':
      return {
        themeId: `quiz-focus-${modeKey}`,
        patternType: 'focus_vectors',
        label: 'Fokus Kuis Aktif',
        ...modePalette,
      };
    case 'leaderboard':
      return {
        themeId: 'leaderboard-podium',
        patternType: 'podium_prism',
        label: 'Podium Klasemen',
        primaryHex: '#f59e0b',
        secondaryHex: '#14b8a6',
        tertiaryHex: '#10b981',
      };
    case 'admin':
      return {
        themeId: 'admin-command',
        patternType: 'command_lattice',
        label: 'Kontrol Penyelenggara',
        primaryHex: '#f59e0b',
        secondaryHex: '#10b981',
        tertiaryHex: '#0ea5e9',
      };
    default:
      return {
        themeId: 'arena-classic',
        patternType: 'arena_horizon',
        label: 'Arena Klasik',
        primaryHex: '#10b981',
        secondaryHex: '#14b8a6',
        tertiaryHex: '#a3e635',
      };
  }
}

export function shouldShowAppShellNav(screen: ScreenName): boolean {
  return screen !== 'login' && screen !== 'quiz' && screen !== 'waiting';
}

export function resolveInitialSidebarCollapsed(
  storedPref: string | null | undefined,
  viewportWidth: number
): boolean {
  if (storedPref === '1' || storedPref === 'true') return true;
  if (storedPref === '0' || storedPref === 'false') return false;
  return viewportWidth > 0 && viewportWidth < 1280;
}

export function clampSidebarTooltipY(
  pointerY: number | null,
  itemTop: number,
  itemHeight: number,
  viewportHeight: number
): number {
  const itemCenter = itemTop + itemHeight / 2;
  const rawY =
    typeof pointerY === 'number' && Number.isFinite(pointerY)
      ? pointerY
      : itemCenter;
  const minBound = Math.max(20, itemTop - 4);
  const maxBound = Math.max(
    minBound,
    Math.min(viewportHeight - 28, itemTop + itemHeight + 4)
  );
  return Math.round(Math.min(maxBound, Math.max(minBound, rawY)));
}
