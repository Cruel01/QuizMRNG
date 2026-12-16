import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLeaderboardPdfReportData, sanitizePdfText } from './pdfExport';
import {
  aggregateTeamLeaderboard,
  applyBossDamageToState,
  applySurvivalOutcome,
  applyWagerOutcome,
  ARENA_MODE_DECK,
  areDebuffsAllowedInSession,
  buildAdminQuickActionDescriptors,
  buildCompletedClassSummary,
  buildCsvContent,
  buildCustomPracticeDeck,
  buildRoomThemeCssVars,
  buildUserQuizHistoryEntry,
  buildVoyageCheckpoints,
  calculateEarnedPoints,
  canUserDirectManageRoom,
  clampSidebarTooltipY,
  cloneSharedPackToPersonalPack,
  normalizeRoomThemeColor,
  ROOM_THEME_PRESETS,
  resolveInitialSidebarCollapsed,
  computeAdminQuestionInsights,
  computeAdminStats,
  computeBossDamage,
  computePlayerPerformanceStats,
  computeQuestionBankBreakdown,
  computeUserProfileStats,
  computeWagerOptions,
  createInitialBossState,
  createStartedSessionState,
  createToggledClassDisabledSession,
  DEBUFF_POWERUP_IDS,
  isClassDeactivated,
  duplicateQuestionPack,
  evaluateAnswer,
  evaluateEarnedBadges,
  extractJoinedRoomsFromHistory,
  filterCompletedClassSummaries,
  filterOwnedRooms,
  filterQuestionPacks,
  filterUserQuizHistory,
  formatCountdownClock,
  formatRemainingTimePhrase,
  generateDefaultRoomCode,
  generateQuestionPackShareCode,
  generateSafeDocId,
  generateSmartHint,
  getAdminQuickActionState,
  getAnswerSpeedBadge,
  getDebuffMilestones,
  getEffectiveParticipationMode,
  getEffectiveQuestionTime,
  getEnabledPowerups,
  getFeverMultiplier,
  getGameplayModeLabel,
  getPowerupDisplaySpec,
  getArenaModeCardByMode,
  getQuestionAnswerKeyDetails,
  getRecentRoomsForLobby,
  getRoomLifecycleStatusLabel,
  getRoomListenerPlan,
  getSessionLockFlags,
  getSessionRemainingSeconds,
  getShuffledMatchRightIndices,
  getShuffledOrderQuestionIndices,
  getStreakRewardTarget,
  getVoyageProgressState,
  getWaitingReactions,
  grantPowerupToSlots,
  isBlitzQuestion,
  isCloudParticipantUser,
  isDebuffPowerup,
  isFreeSessionMode,
  isFreshWaitingReaction,
  isGamificationActive,
  isGlobalQuizTimerActive,
  isLiveSessionMode,
  isMilestoneDropActive,
  isPowerupEnabled,
  isSessionStarted,
  isSessionTimeExpired,
  isStreakRewardActive,
  isTeamParticipationAvailable,
  isVerifiedAccountUser,
  isWagerQuestion,
  mergeCompletedClassSummaries,
  mergeLiveAndFinishedLeaderboard,
  mergeUserLifetimeStats,
  normalizeGameplayMode,
  normalizeRecentRoomCode,
  parseClassGateInput,
  pickSabotageTarget,
  recordRecentRoomAccess,
  resolveBackdropTheme,
  resolveRoomLifecycleStatus,
  rollAllowedPowerup,
  rollIslandPackageReward,
  rollIslandRewardPowerup,
  rollWeightedPowerup,
  sanitizeRoomCode,
  sanitizeShareCode,
  shouldArchiveCompletedGalleryEntry,
  shouldShowAppShellNav,
  shouldSubscribeQuestionPacks,
  shouldUpsertUserProfileOnAuth,
  STALE_ACTIVE_PLAYER_MS,
  togglePowerupInList,
  VOYAGE_ISLAND_THEMES,
} from './engine';
import { AVATAR_PRESETS, getAvatarPreset } from './avatars';
import { buildQrSvgPath, generateQrMatrix } from './qrCode';
import {
  ALL_POWERUP_IDS,
  BONUS_INTERACTIVE_QUESTIONS,
  DEFAULT_QUESTIONS,
} from './questions';
import { generateGoogleSitesHtml } from './googleSitesExport';
import {
  buildQuestionCsvTemplate,
  exportQuestionsToCsv,
  parseQuestionsImport,
} from './questionImport';
import type {
  ActivePlayer,
  AuthUserProfile,
  OwnedRoom,
  PlayerRecord,
  QuestionPack,
  QuizSettings,
  RecentRoomEntry,
  SharedQuestionPack,
  UserQuizHistoryEntry,
} from './types';

test('streak target & debuff milestones scale cleanly with question count', () => {
  assert.equal(getStreakRewardTarget(30), 8);
  assert.equal(getStreakRewardTarget(10), 3);
  assert.deepEqual(getDebuffMilestones(30), [10, 15, 20, 30]);
  assert.deepEqual(getDebuffMilestones(10), [5, 10]);
});

test('evaluateAnswer handles MC, TF, MS, and normalized TEXT answers', () => {
  const mc = DEFAULT_QUESTIONS[0];
  assert.equal(evaluateAnswer(mc, 0).isCorrect, true);
  assert.equal(evaluateAnswer(mc, 2).isCorrect, false);

  const ms = DEFAULT_QUESTIONS[2]; // answer [0, 2]
  assert.equal(evaluateAnswer(ms, [2, 0]).isCorrect, true);
  assert.equal(evaluateAnswer(ms, [0, 1]).isCorrect, false);

  const txt = DEFAULT_QUESTIONS[3]; // femur / tulang paha
  assert.equal(evaluateAnswer(txt, '  Femur  ').isCorrect, true);
  assert.equal(evaluateAnswer(txt, 'tulang kering').isCorrect, false);
});

test('calculateEarnedPoints computes speed bonus, global timer flat curve, and 2x multiplier', () => {
  assert.equal(calculateEarnedPoints(false, 20, 25, true), 0);
  assert.equal(calculateEarnedPoints(true, 25, 25, false), 1000);
  assert.equal(calculateEarnedPoints(true, 25, 25, true), 2000);
  assert.equal(calculateEarnedPoints(true, 0, 25, false), 600);
  // Global timer mode gives 850 base + up to 150 pace bonus
  assert.equal(calculateEarnedPoints(true, 1800, 1800, false, true), 1000);
  assert.equal(calculateEarnedPoints(true, 0, 1800, false, true), 850);
  assert.equal(calculateEarnedPoints(true, 0, 1800, true, true), 1700);
});

test('isGlobalQuizTimerActive & formatCountdownClock behave accurately', () => {
  assert.equal(isGlobalQuizTimerActive('free', { quizDurationMinutes: 0 }), false);
  assert.equal(isGlobalQuizTimerActive('unconfigured', { quizDurationMinutes: 30 }), false);
  assert.equal(isGlobalQuizTimerActive('live_started', { quizDurationMinutes: 30 }), true);
  assert.equal(isGlobalQuizTimerActive('free', { quizDurationMinutes: 15 }), true);

  assert.equal(formatCountdownClock(1800), '30:00');
  assert.equal(formatCountdownClock(65), '01:05');
  assert.equal(formatCountdownClock(-5), '00:00');
});

test('isGamificationActive defaults to true and respects explicit false', () => {
  assert.equal(isGamificationActive(undefined), true);
  assert.equal(isGamificationActive(null), true);
  assert.equal(isGamificationActive({ gamificationEnabled: true }), true);
  assert.equal(isGamificationActive({ gamificationEnabled: false }), false);
});

test('selective gamification controls filter enabled powerups, streak rewards, milestone drops, and island rewards', () => {
  assert.deepEqual(getEnabledPowerups(undefined), ALL_POWERUP_IDS);
  assert.deepEqual(getEnabledPowerups({ gamificationEnabled: false, enabledPowerups: ['DOUBLE_SCORE'] }), []);
  assert.deepEqual(getEnabledPowerups({ gamificationEnabled: true, enabledPowerups: ['DOUBLE_SCORE'] }), ['DOUBLE_SCORE']);
  assert.deepEqual(getEnabledPowerups({ gamificationEnabled: true, enabledPowerups: [] }), []);
  // Ignores unknown/invalid IDs safely
  assert.deepEqual(
    getEnabledPowerups({
      gamificationEnabled: true,
      enabledPowerups: ['DOUBLE_SCORE', 'UNKNOWN_POWERUP' as unknown as 'DOUBLE_SCORE'],
    }),
    ['DOUBLE_SCORE']
  );

  assert.equal(isPowerupEnabled({ gamificationEnabled: true, enabledPowerups: ['DOUBLE_SCORE'] }, 'DOUBLE_SCORE'), true);
  assert.equal(isPowerupEnabled({ gamificationEnabled: true, enabledPowerups: ['DOUBLE_SCORE'] }, 'TORNADO'), false);

  assert.equal(isStreakRewardActive({ gamificationEnabled: true, enabledPowerups: ['DOUBLE_SCORE'], streakEnabled: true }), true);
  assert.equal(isStreakRewardActive({ gamificationEnabled: true, enabledPowerups: ['DOUBLE_SCORE'], streakEnabled: false }), false);
  assert.equal(isStreakRewardActive({ gamificationEnabled: true, enabledPowerups: [], streakEnabled: true }), false);

  // Milestone drops require at least one enabled debuff AND milestoneDropsEnabled !== false
  assert.equal(isMilestoneDropActive({ gamificationEnabled: true, enabledPowerups: ['DOUBLE_SCORE'], milestoneDropsEnabled: true }), false);
  assert.equal(isMilestoneDropActive({ gamificationEnabled: true, enabledPowerups: ['DOUBLE_SCORE', 'TORNADO'], milestoneDropsEnabled: true }), true);
  assert.equal(isMilestoneDropActive({ gamificationEnabled: true, enabledPowerups: ['DOUBLE_SCORE', 'TORNADO'], milestoneDropsEnabled: false }), false);

  // Rolling strictly respects enabledPowerups
  assert.equal(rollAllowedPowerup(null, ['DOUBLE_SCORE'], () => 0.99), 'DOUBLE_SCORE');
  assert.equal(rollAllowedPowerup('debuff', ['DOUBLE_SCORE'], () => 0.5), null);
  assert.equal(rollAllowedPowerup(null, [], () => 0.5), null);
  assert.equal(rollIslandRewardPowerup(true, ['DOUBLE_SCORE'], true, () => 0.1), 'DOUBLE_SCORE');
  assert.equal(rollIslandRewardPowerup(false, ['DOUBLE_SCORE'], true, () => 0.1), null);
  assert.equal(rollIslandRewardPowerup(true, [], false, () => 0.5), null);

  // togglePowerupInList maintains canonical order
  const toggledOff = togglePowerupInList([...ALL_POWERUP_IDS], 'FIFTY_FIFTY');
  assert.ok(!toggledOff.includes('FIFTY_FIFTY'));
  const toggledOn = togglePowerupInList(toggledOff, 'FIFTY_FIFTY');
  assert.deepEqual(toggledOn, ALL_POWERUP_IDS);
});

test('isTeamParticipationAvailable & getEffectiveParticipationMode restrict teams strictly to voyage mode', () => {
  assert.equal(isTeamParticipationAvailable(undefined), false);
  assert.equal(isTeamParticipationAvailable({ gameplayMode: 'classic' }), false);
  assert.equal(isTeamParticipationAvailable({ gameplayMode: 'voyage' }), true);

  assert.equal(
    getEffectiveParticipationMode({ gameplayMode: 'classic', participationMode: 'team' }),
    'solo'
  );
  assert.equal(
    getEffectiveParticipationMode({ gameplayMode: 'classic', participationMode: 'either' }),
    'solo'
  );
  assert.equal(
    getEffectiveParticipationMode({ gameplayMode: 'voyage', participationMode: 'team' }),
    'team'
  );
  assert.equal(
    getEffectiveParticipationMode({ gameplayMode: 'voyage', participationMode: 'either' }),
    'either'
  );
});

test('parseClassGateInput validates codes, maps UMUM/DEFAULT to empty room, and sanitizes custom codes', () => {
  const emptyRes = parseClassGateInput('   ');
  assert.equal(emptyRes.valid, false);
  assert.ok(emptyRes.error && emptyRes.error.length > 0);

  const umumRes = parseClassGateInput('umum');
  assert.equal(umumRes.valid, true);
  assert.equal(umumRes.roomCode, '');
  assert.equal(umumRes.displayLabel, 'Umum');

  const defaultRes = parseClassGateInput('default');
  assert.equal(defaultRes.valid, true);
  assert.equal(defaultRes.roomCode, '');

  const customRes = parseClassGateInput(' kelas 8a! ');
  assert.equal(customRes.valid, true);
  assert.equal(customRes.roomCode, 'KELAS8A');
  assert.equal(customRes.displayLabel, '#KELAS8A');
});

test('buildVoyageCheckpoints scales islands cleanly as totalQuestions / 5', () => {
  const cp30 = buildVoyageCheckpoints(30);
  assert.equal(cp30.length, 6);
  assert.deepEqual(
    cp30.map((c) => c.questionNumber),
    [5, 10, 15, 20, 25, 30]
  );

  const cp12 = buildVoyageCheckpoints(12);
  assert.equal(cp12.length, 2);
  assert.deepEqual(
    cp12.map((c) => c.questionNumber),
    [5, 10]
  );

  const cp3 = buildVoyageCheckpoints(3);
  assert.equal(cp3.length, 1);
  assert.equal(cp3[0].questionNumber, 3);
});

test('getVoyageProgressState advances through 3 steps per 5-question leg and docks at island', () => {
  const s0 = getVoyageProgressState(0, 30);
  assert.equal(s0.legStep, 0);
  assert.equal(s0.dockedIsland, null);
  assert.equal(s0.completedIslands, 0);

  const s1 = getVoyageProgressState(1, 30);
  assert.equal(s1.legStep, 1);
  assert.equal(s1.dockedIsland, null);

  const s3 = getVoyageProgressState(3, 30);
  assert.equal(s3.legStep, 2);
  assert.equal(s3.dockedIsland, null);

  const s5 = getVoyageProgressState(5, 30);
  assert.equal(s5.legStep, 3);
  assert.equal(s5.completedIslands, 1);
  assert.equal(s5.dockedIsland?.islandNumber, 1);
  assert.equal(s5.dockedIsland?.name, 'Pulau Rempah Maluku');

  const s6 = getVoyageProgressState(6, 30);
  assert.equal(s6.currentLegIndex, 1);
  assert.equal(s6.legStep, 1);
  assert.equal(s6.dockedIsland, null);

  // Immediately after finishing Island 1 minigame (still at 5/30 answered), player departs toward Pulau 2
  const s5Departed = getVoyageProgressState(5, 30, [1]);
  assert.equal(s5Departed.dockedIsland, null);
  assert.equal(s5Departed.legStep, 0);
  assert.equal(s5Departed.nextIsland?.islandNumber, 2);
});

test('grantPowerupToSlots caps at 2 slots and converts overflow to +50 pts', () => {
  const step1 = grantPowerupToSlots([null, null], 'SHIELD');
  assert.equal(step1.granted, true);
  assert.deepEqual(step1.nextInventory, ['SHIELD', null]);

  const step2 = grantPowerupToSlots(step1.nextInventory, 'DOUBLE_SCORE');
  assert.equal(step2.granted, true);
  assert.deepEqual(step2.nextInventory, ['SHIELD', 'DOUBLE_SCORE']);

  const step3 = grantPowerupToSlots(step2.nextInventory, 'FIFTY_FIFTY');
  assert.equal(step3.granted, false);
  assert.equal(step3.bonusPoints, 50);
  assert.deepEqual(step3.nextInventory, ['SHIELD', 'DOUBLE_SCORE']);
});

test('rollWeightedPowerup filters by kind and includes TORNADO debuff', () => {
  const buff = rollWeightedPowerup('buff', () => 0.5);
  assert.ok(['DOUBLE_SCORE', 'FIFTY_FIFTY', 'SHIELD'].includes(buff));
  const debuffLow = rollWeightedPowerup('debuff', () => 0.1);
  const debuffHigh = rollWeightedPowerup('debuff', () => 0.99);
  assert.ok(['FREEZE_LEADER', 'GLITCH_SHUFFLE', 'TORNADO'].includes(debuffLow));
  assert.equal(debuffHigh, 'TORNADO');
});

test('aggregateTeamLeaderboard & mergeLiveAndFinishedLeaderboard combine solo/team and active/finished players', () => {
  const finished: PlayerRecord[] = [
    {
      id: 'P1',
      deviceId: 'D1',
      name: 'Budi',
      teamName: 'Garuda',
      score: 2000,
      correct: 3,
      totalQuestions: 5,
      history: [],
      completedAt: '',
    },
    {
      id: 'P2',
      deviceId: 'D2',
      name: 'Sari',
      teamName: 'Garuda',
      score: 1500,
      correct: 2,
      totalQuestions: 5,
      history: [],
      completedAt: '',
    },
    {
      id: 'P3',
      deviceId: 'D3',
      name: 'Andi',
      score: 1800,
      correct: 3,
      totalQuestions: 5,
      history: [],
      completedAt: '',
    },
  ];
  const now = 1_000_000_000;
  const active: ActivePlayer[] = [
    {
      deviceId: 'D1',
      name: 'Budi',
      teamName: 'Garuda',
      mode: 'live_started',
      score: 900,
      currentQuestion: 2,
      totalQuestions: 5,
      startedAt: now,
      lastSeen: now,
    },
    {
      deviceId: 'D4',
      name: 'Citra',
      teamName: 'Elang',
      mode: 'live_started',
      score: 2500,
      currentQuestion: 4,
      totalQuestions: 5,
      startedAt: now,
      lastSeen: now,
    },
  ];

  const merged = mergeLiveAndFinishedLeaderboard(finished, active, 5, now);
  assert.equal(merged.length, 4);
  assert.equal(merged[0].name, 'Citra');
  assert.equal(merged[0].status, 'playing');
  // Finished D1 overrides stale active D1
  const budi = merged.find((r) => r.deviceId === 'D1');
  assert.equal(budi?.status, 'finished');
  assert.equal(budi?.score, 2000);

  const teams = aggregateTeamLeaderboard(merged);
  assert.equal(teams[0].teamName, 'Garuda');
  assert.equal(teams[0].memberCount, 2);
  assert.equal(teams[0].totalScore, 3500);
  assert.equal(teams[0].avgScore, 1750);
  assert.equal(teams[1].teamName, 'Elang');
  assert.equal(teams[2].isSolo, true);
});

test('pickSabotageTarget prioritizes fresh active in-game leader over finished leaderboard', () => {
  const now = 1_000_000_000;
  const active: ActivePlayer[] = [
    { deviceId: 'SELF', name: 'Aku', mode: 'live_started', score: 3000, startedAt: now, lastSeen: now },
    { deviceId: 'OPP1', name: 'Sinta', mode: 'live_started', score: 1800, startedAt: now, lastSeen: now },
    { deviceId: 'OPP2', name: 'Raka', mode: 'live_started', score: 2500, startedAt: now, lastSeen: now },
    { deviceId: 'STALE', name: 'Hantu', mode: 'live_started', score: 9999, startedAt: now - STALE_ACTIVE_PLAYER_MS - 1000, lastSeen: now - STALE_ACTIVE_PLAYER_MS - 1000 },
  ];
  const lb: PlayerRecord[] = [
    { id: 'FIN1', deviceId: 'FIN1', name: 'Budi', score: 5000, correct: 10, totalQuestions: 30, history: [], completedAt: '' },
  ];

  const target = pickSabotageTarget(active, lb, 'SELF', now);
  assert.deepEqual(target, { deviceId: 'OPP2', name: 'Raka', score: 2500 });

  // Fallback to leaderboard when no fresh active opponents exist
  const fallback = pickSabotageTarget([], lb, 'SELF', now);
  assert.deepEqual(fallback, { deviceId: 'FIN1', name: 'Budi', score: 5000 });
});

test('getSessionLockFlags ignores stale active players and locks opposing modes cleanly', () => {
  const now = 1_000_000_000;
  const staleOnly: ActivePlayer[] = [
    { deviceId: 'OLD', name: 'Old', mode: 'free', startedAt: now - STALE_ACTIVE_PLAYER_MS - 5000 },
  ];
  const unlocked = getSessionLockFlags('free', [], staleOnly, [], now);
  assert.equal(unlocked.isLiveLockedOut, false);
  assert.equal(unlocked.isFreeLockedOut, false);

  const lockedLive = getSessionLockFlags(
    'free',
    [],
    [{ deviceId: 'A1', name: 'A1', mode: 'free', startedAt: now, lastSeen: now }],
    [],
    now
  );
  assert.equal(lockedLive.isLiveLockedOut, true);
  assert.equal(lockedLive.isFreeLockedOut, false);
});

test('computeAdminStats & buildCsvContent format metrics, team column, and handle # safely', () => {
  const records: PlayerRecord[] = [
    {
      id: 'D1',
      deviceId: 'D1',
      name: 'Sari "Pro"',
      teamName: 'Garuda',
      score: 1800,
      correct: 2,
      totalQuestions: 2,
      completedAt: '2026-11-23T06:00:00.000Z',
      history: [
        {
          questionId: 'mh-01',
          questionIndex: 0,
          question: 'Q1',
          category: 'Manusia & Hewan',
          userAnswer: 'Gurita',
          correctAnswer: 'Gurita',
          isCorrect: true,
          timeTaken: 4,
          maxTime: 25,
          pointsEarned: 900,
          explanation: 'Exp1',
        },
        {
          questionId: 'mh-02',
          questionIndex: 1,
          question: 'Q2',
          category: 'Manusia & Hewan',
          userAnswer: 'Benar',
          correctAnswer: 'Benar',
          isCorrect: true,
          timeTaken: 2,
          maxTime: 20,
          pointsEarned: 900,
          explanation: 'Exp2',
        },
      ],
    },
  ];
  const stats = computeAdminStats(records, DEFAULT_QUESTIONS.slice(0, 2));
  assert.equal(stats.totalPlayers, 1);
  assert.equal(stats.avgScore, 1800);
  assert.equal(stats.avgCorrectPct, 100);

  const csv = buildCsvContent(records, DEFAULT_QUESTIONS.slice(0, 2));
  assert.ok(csv.startsWith('\uFEFFRank,Nama Peserta,Tim,'));
  assert.ok(csv.includes('"Sari ""Pro"""'));
  assert.ok(csv.includes('"Garuda"'));
  assert.ok(csv.includes('No.2 (2d)'));
});

test('generateGoogleSitesHtml embeds current questions, Voyage/Timer/Tornado parity, Admin 3-tab CSV import, and excludes Publish & Embed', () => {
  const html = generateGoogleSitesHtml(
    DEFAULT_QUESTIONS,
    {
      allowReplay: true,
      shuffleQuestions: true,
      shuffleOptions: true,
      questionLimit: 10,
      compactMode: false,
      adminPin: '9988',
      quizDurationMinutes: 30,
      gameplayMode: 'voyage',
      participationMode: 'either',
      showLiveLeaderboardToPlayers: true,
      gamificationEnabled: true,
    },
    'KELAS8A'
  );
  assert.ok(html.includes('<!DOCTYPE html>'));
  assert.ok(html.includes('quizmrng.firebaseapp.com'));
  assert.ok(html.includes('firestoreDatabaseId'));
  assert.ok(html.includes('Gurita'));
  assert.ok(html.includes('URL.createObjectURL'));
  assert.ok(!html.includes('font-awesome'));

  // Parity UI & UX features: arcade buttons, countdown, mute, rooms, confetti, review filter, image support
  assert.ok(html.includes('arcade-btn-amber'));
  assert.ok(html.includes('pre-countdown-overlay'));
  assert.ok(html.includes('Lewati Hitung Mundur'));
  assert.ok(html.includes('toggleMute()'));
  assert.ok(html.includes('modal-room'));
  assert.ok(html.includes('KELAS8A'));
  assert.ok(html.includes('9988'));
  assert.ok(html.includes('confetti-container'));
  assert.ok(html.includes('Salah Saja'));
  assert.ok(html.includes('crud-image-url'));
  assert.ok(html.includes('admin-q-search'));
  assert.ok(html.includes('Pantau Live: Sedang Mengerjakan'));
  assert.ok(html.includes('setting-allow-replay'));
  assert.ok(html.includes('setting-question-limit'));
  assert.ok(html.includes('modal-confirm-action'));

  // Global Timer, Voyage Harta Karun, Puting Beliung, Solo/Tim, Live Leaderboard parity
  assert.ok(html.includes('Berlayar Harta Karun'));
  assert.ok(html.includes('Puting Beliung'));
  assert.ok(html.includes('modal-island-minigame'));
  assert.ok(html.includes('modal-live-leaderboard'));
  assert.ok(html.includes('voyage-roadmap-box'));
  assert.ok(html.includes('tornado-banner'));
  assert.ok(html.includes('Timer Kuis Global'));
  assert.ok(html.includes('Klasemen Leaderboard Live'));

  // Admin Step 1 (Room Priority) & Step 2 (Mode Pelaksanaan lock)
  assert.ok(html.includes('admin-current-room-display'));
  assert.ok(html.includes('admin-mode-locked-banner'));
  assert.ok(html.includes('generateAdminRoomCode'));
  assert.ok(html.includes('adminConfirmRoomStep'));
  assert.ok(html.includes('Buat Kode Acak'));
  assert.ok(html.includes('LANGKAH 1'));
  assert.ok(html.includes('LANGKAH 2'));

  // Admin tabs (5 tabs including Gamifikasi & Pengaturan & Tampilan) & CSV import parity without Publish & Embed or browser dialogs
  assert.ok(html.includes('Kontrol Sesi'));
  assert.ok(html.includes('admin-tab-gamification'));
  assert.ok(html.includes('admin-tab-settings'));
  assert.ok(html.includes('Pengaturan &amp; Tampilan'));
  assert.ok(html.includes('setting-gamification-enabled'));
  assert.ok(html.includes('setting-streak-enabled'));
  assert.ok(html.includes('setting-milestone-drops-enabled'));
  assert.ok(html.includes('adminTogglePowerupItem'));
  assert.ok(html.includes('adminApplyPowerupPreset'));
  assert.ok(html.includes('adminToggleGamificationMechanic'));
  assert.ok(html.includes('Hanya Skor 2x'));
  assert.ok(html.includes('renderLobbyPowerups'));
  assert.ok(html.includes('quiz-gamification-bar'));
  assert.ok(html.includes('quiz-arsenal-title'));
  assert.ok(html.includes('Layar Emas 2x'));
  assert.ok(html.includes('Teropong Bajak Laut'));
  assert.ok(html.includes('Lambung Baja'));
  assert.ok(html.includes('Jangkar Es #1'));
  assert.ok(html.includes('Kabut Kompas'));
  assert.ok(html.includes('Puting Beliung Samudra'));
  assert.ok(html.includes('Statistik &amp; Peserta'));
  assert.ok(html.includes('Bank Soal'));
  assert.ok(html.includes('Impor CSV / Excel'));
  assert.ok(html.includes('Ekspor Soal CSV'));
  assert.ok(html.includes('modal-admin-import'));
  // Class room gate, mode differentiation, and waiting room parity
  assert.ok(html.includes('lobby-room-gate'));
  assert.ok(html.includes('lobby-room-gate-input'));
  assert.ok(html.includes('submitLobbyRoomGate'));
  assert.ok(html.includes('lobby-mode-panel-title'));
  assert.ok(html.includes('waiting-room-badge'));
  assert.ok(html.includes('waiting-mode-badge'));
  assert.ok(html.includes('free_waiting'));
  assert.ok(html.includes('Siap & Tunggu Start Admin'));
  assert.ok(html.includes('adminStartConfiguredMode'));
  assert.ok(html.includes('ended-session-banner'));
  assert.ok(html.includes('lobby-session-countdown'));
  assert.ok(html.includes('waiting-timer-banner'));
  assert.ok(html.includes('btn-mode-end'));
  assert.ok(html.includes('admin-step2-timer-bar'));
  assert.ok(html.includes('adminEndSession'));
  assert.ok(html.includes('Akhiri Sesi Kuis'));
  assert.ok(html.includes('mergeLiveAndFinishedLeaderboard(cloudLeaderboard'));
  assert.ok(html.includes('modal-confirm-reset-mode'));
  assert.ok(html.includes('Anda yakin ingin mereset mode ini?'));
  assert.ok(html.includes('Mereset mode dapat menyebabkan leaderboard ter-reset juga.'));
  assert.ok(html.includes('screen-gallery'));
  assert.ok(html.includes('setGalleryLayoutMode'));
  assert.ok(html.includes('Kotak Memanjang'));
  assert.ok(html.includes('Grid Galeri'));
  assert.ok(html.includes('archiveCurrentClassToGallery'));

  // QoL upgrades parity
  assert.ok(html.includes('lobby-avatar-grid'));
  assert.ok(html.includes('selectPlayerAvatar'));
  assert.ok(html.includes('waiting-reactions-list'));
  assert.ok(html.includes('sendWaitingReaction'));
  assert.ok(html.includes('openQuizImageZoom'));
  assert.ok(html.includes('feedback-speed-badge'));
  assert.ok(html.includes('downloadStandaloneCertificate'));
  assert.ok(html.includes('lb-podium'));
  assert.ok(html.includes('lb-perf-stats'));
  assert.ok(html.includes('openAdminQrModal'));
  assert.ok(html.includes('openAdminProjector'));
  assert.ok(html.includes('admin-question-insights'));

  // Login screen, Gmail auth, and guest fallback parity
  assert.ok(html.includes('id="screen-login"'));
  assert.ok(html.includes('nsHorizonGlow'));
  assert.ok(html.includes('Masuk dengan Gmail'));
  assert.ok(html.includes('Masuk sebagai Tamu'));
  assert.ok(!html.includes('Sinkronisasi Cloud Real-Time'));
  assert.ok(!html.includes('Kelas Tujuan'));
  assert.ok(html.includes('btn-google-login'));
  assert.ok(html.includes('btn-anonymous-login'));
  assert.ok(html.includes('btn-guest-login'));
  assert.ok(html.includes('btn-open-login'));
  assert.ok(html.includes('btn-verified-admin-enter'));
  assert.ok(html.includes('GoogleAuthProvider'));
  assert.ok(html.includes('signInAnonymously'));
  assert.ok(html.includes('signInWithPopup'));

  // New gameplay modes, ORDER/MATCH, Fever/Hints/Wager/Blitz, Host-Paced, Live Reactions, Podium & Boss Raid parity
  assert.ok(html.includes('survival-hearts-hud'));
  assert.ok(html.includes('boss-raid-hud'));
  assert.ok(html.includes('quiz-wager-picker'));
  assert.ok(html.includes('quiz-blitz-banner'));
  assert.ok(html.includes('btn-quiz-hint'));
  assert.ok(html.includes('quiz-fever-badge'));
  assert.ok(html.includes('quiz-live-reaction-bar'));
  assert.ok(html.includes('admin-host-paced-panel'));
  assert.ok(html.includes('BONUS_INTERACTIVE_QUESTIONS'));
  assert.ok(html.includes('Susun Urutan (ORDER)'));
  assert.ok(html.includes('Pasangkan Kartu (MATCH)'));
  assert.ok(html.includes('applyBossDamageTransactionCloud'));
  assert.ok(html.includes('sendLiveReactionToCloud'));
  assert.ok(html.includes('anim-podium-rise'));
  assert.ok(html.includes('anim-boss-hit'));
  assert.ok(html.includes('resolveTradeWindMinigame'));
  assert.ok(html.includes('rollIslandPackageReward'));
  assert.ok(html.includes('buto_ijo'));
  assert.ok(html.includes('naga_basuki'));
  assert.ok(html.includes('kraken_jawa'));
  assert.ok(html.includes('projector-boss-hud'));
  assert.ok(html.includes('projector-podium'));

  assert.ok(!html.includes('className='));
  assert.ok(!html.includes('Publish &amp; Embed'));
  assert.ok(!html.includes('Publish & Embed'));
  assert.ok(!html.includes('window.alert('));
  assert.ok(!html.includes('window.confirm('));

  const scriptMatches = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.ok(scriptMatches.length >= 1);
  // Ensure the inline quiz script parses cleanly with zero SyntaxError
  new Function(scriptMatches[0][1]);

  // Also verify Boss Raid / Survival / Host-Paced / Wager / Blitz settings embed cleanly
  const bossHtml = generateGoogleSitesHtml(
    DEFAULT_QUESTIONS,
    {
      allowReplay: false,
      shuffleQuestions: true,
      shuffleOptions: true,
      questionLimit: 10,
      compactMode: true,
      adminPin: '9988',
      quizDurationMinutes: 0,
      gameplayMode: 'boss_raid',
      startingLives: 3,
      bossPresetId: 'naga_basuki',
      hostPaced: true,
      wagerEnabled: true,
      blitzEnabled: true,
      feverEnabled: true,
      hintsPerGame: 2,
      participationMode: 'solo',
      showLiveLeaderboardToPlayers: true,
      gamificationEnabled: true,
    },
    'BOSS8A'
  );
  assert.ok(bossHtml.includes('BOSS8A'));
  assert.ok(bossHtml.includes('naga_basuki'));
  assert.match(bossHtml, /"hostPaced":\s*true/);
  const bossScripts = [...bossHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.ok(bossScripts.length >= 1);
  new Function(bossScripts[0][1]);
});

test('generateDefaultRoomCode generates valid uppercase room codes', () => {
  const c1 = generateDefaultRoomCode('KELAS');
  const c2 = generateDefaultRoomCode('ipa pagi!');
  assert.match(c1, /^KELAS-[A-Z0-9]{4}$/);
  assert.match(c2, /^IPAPAGI-[A-Z0-9]{4}$/);
  assert.equal(sanitizeRoomCode(c1), c1);
});

test('parseQuestionsImport handles comma CSV, Indonesian semicolon CSV, TSV paste, and JSON', () => {
  // 1. Comma CSV with quoted comma and all 4 question types
  const csv = [
    'kategori,tipe,waktu,pertanyaan,opsi_a,opsi_b,opsi_c,opsi_d,jawaban,pembahasan',
    '"Wawasan Nusantara",MC,30,"Apa ibu kota Kalimantan Timur, Indonesia?",Balikpapan,Samarinda,Pontianak,Banjarmasin,B,"Samarinda resmi menjadi ibu kota."',
    'Manusia & Hewan,TF,20,Paus termasuk mamalia laut.,Benar,Salah,,,Benar,Paus melahirkan dan menyusui.',
    'Logika & Hitungan,MS,25,Mana bilangan genap?,3,4,7,8,"B,D",4 dan 8 habis dibagi 2.',
    'Wawasan Nusantara,TEXT,25,Tari serempak dari Aceh?, , , , ,Saman; Tari Saman,Berasal dari suku Gayo.',
  ].join('\n');

  const resCsv = parseQuestionsImport(csv);
  assert.equal(resCsv.format, 'csv');
  assert.equal(resCsv.errors.length, 0);
  assert.equal(resCsv.questions.length, 4);
  assert.equal(resCsv.questions[0].answer, 1);
  assert.equal(resCsv.questions[1].type, 'TF');
  assert.equal(resCsv.questions[1].answer, 0);
  assert.deepEqual(resCsv.questions[2].answer, [1, 3]);
  assert.deepEqual(resCsv.questions[3].acceptedAnswers, ['Saman', 'Tari Saman']);

  // 2. Indonesian Excel semicolon CSV + invalid row reporting
  const semi = [
    'kategori;tipe;waktu;pertanyaan;opsi_a;opsi_b;opsi_c;opsi_d;jawaban;pembahasan',
    'Logika & Hitungan;MC;15;2 + 5 = ?;6;7;8;9;B;Penjumlahan dasar.',
    'Logika & Hitungan;MC;15;Soal tanpa opsi cukup;Hanya satu;;;;A;Harus error.',
  ].join('\n');
  const resSemi = parseQuestionsImport(semi);
  assert.equal(resSemi.format, 'semicolon-csv');
  assert.equal(resSemi.questions.length, 1);
  assert.equal(resSemi.errors.length, 1);
  assert.equal(resSemi.errors[0].rowNumber, 3);

  // 3. Google Sheets / Excel copy-paste (tab-delimited)
  const tsv = 'Wawasan Nusantara\tMC\t20\tGunung tertinggi di Jawa?\tMerapi\tSemeru\tBromo\tRinjani\tB\tMahameru.';
  const resTsv = parseQuestionsImport(tsv);
  assert.equal(resTsv.format, 'tsv');
  assert.equal(resTsv.questions.length, 1);
  assert.equal(resTsv.questions[0].answer, 1);

  // 4. Template & round-trip export (6 types: MC, TF, MS, TEXT, ORDER, MATCH)
  const tpl = buildQuestionCsvTemplate();
  const parsedTpl = parseQuestionsImport(tpl);
  assert.equal(parsedTpl.questions.length, 6);
  assert.equal(parsedTpl.errors.length, 0);
  assert.equal(parsedTpl.questions[4].type, 'ORDER');
  assert.equal(parsedTpl.questions[5].type, 'MATCH');

  const exportedAll = exportQuestionsToCsv(DEFAULT_QUESTIONS);
  const reimported = parseQuestionsImport(exportedAll);
  assert.equal(reimported.questions.length, DEFAULT_QUESTIONS.length);
  assert.equal(reimported.errors.length, 0);
});

test('pre-start session mode helpers & lock flags allow free switching before Start and lock after Start', () => {
  assert.equal(isFreeSessionMode('free_waiting'), true);
  assert.equal(isFreeSessionMode('free'), true);
  assert.equal(isFreeSessionMode('live_waiting'), false);

  assert.equal(isLiveSessionMode('live_waiting'), true);
  assert.equal(isLiveSessionMode('live_started'), true);
  assert.equal(isLiveSessionMode('free_waiting'), false);

  assert.equal(isSessionStarted('unconfigured'), false);
  assert.equal(isSessionStarted('free_waiting'), false);
  assert.equal(isSessionStarted('live_waiting'), false);
  assert.equal(isSessionStarted('free'), true);
  assert.equal(isSessionStarted('live_started'), true);

  assert.equal(isGlobalQuizTimerActive('free_waiting', { quizDurationMinutes: 20 }), true);

  const standbyPlayers = [
    { deviceId: 'w1', name: 'Budi', joinedAt: Date.now() },
  ];

  // With standby users in free_waiting or live_waiting (before Start), neither mode is locked out
  const freePreFlags = getSessionLockFlags('free_waiting', standbyPlayers, [], []);
  assert.equal(freePreFlags.isLiveLockedOut, false);
  assert.equal(freePreFlags.isFreeLockedOut, false);
  assert.equal(freePreFlags.waitingCount, 1);

  const livePreFlags = getSessionLockFlags('live_waiting', standbyPlayers, [], []);
  assert.equal(livePreFlags.isFreeLockedOut, false);
  assert.equal(livePreFlags.isLiveLockedOut, false);

  // Once live_started begins, Mode Bebas locks out
  const liveStartedFlags = getSessionLockFlags('live_started', [], [], []);
  assert.equal(liveStartedFlags.isFreeLockedOut, true);

  // Once an active free player starts, Mode Live locks out
  const freeStartedFlags = getSessionLockFlags(
    'free',
    [],
    [
      {
        deviceId: 'a1',
        name: 'Sari',
        mode: 'free',
        score: 900,
        correct: 1,
        currentQuestion: 1,
        totalQuestions: 30,
        startedAt: Date.now(),
        lastSeen: Date.now(),
      },
    ],
    []
  );
  assert.equal(freeStartedFlags.isLiveLockedOut, true);
});

test('mergeLiveAndFinishedLeaderboard preserves live correct count in Mode Bebas & prioritizes finished record', () => {
  const now = Date.now();
  const active: ActivePlayer[] = [
    {
      deviceId: 'dev-a',
      name: 'Andi',
      mode: 'free',
      score: 1850,
      correct: 2,
      currentQuestion: 3,
      totalQuestions: 30,
      startedAt: now,
      lastSeen: now,
    },
    {
      deviceId: 'dev-b',
      name: 'Bima',
      mode: 'free',
      score: 900,
      correct: 1,
      currentQuestion: 2,
      totalQuestions: 30,
      startedAt: now,
      lastSeen: now,
    },
  ];
  const finished: PlayerRecord[] = [
    {
      id: 'dev-b',
      deviceId: 'dev-b',
      name: 'Bima',
      score: 2500,
      correct: 3,
      totalQuestions: 30,
      history: [],
      completedAt: new Date(now).toISOString(),
    },
  ];

  const merged = mergeLiveAndFinishedLeaderboard(finished, active, 30, now);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].deviceId, 'dev-b');
  assert.equal(merged[0].status, 'finished');
  assert.equal(merged[0].correct, 3);
  assert.equal(merged[1].deviceId, 'dev-a');
  assert.equal(merged[1].status, 'playing');
  assert.equal(merged[1].correct, 2);
  assert.equal(merged[1].currentQuestion, 3);
});

test('Google Sites HTML renders answer feedback as centered popup modal and includes lightweight Voyage sea animations', () => {
  const html = generateGoogleSitesHtml(DEFAULT_QUESTIONS, undefined, 'POP01');
  assert.ok(html.includes('id="feedback-box" role="dialog" aria-modal="true"'));
  assert.ok(html.includes('id="feedback-card"'));
  assert.ok(html.includes('fixed inset-0 z-40 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center'));
  assert.ok(html.includes('@keyframes oceanWaveSlide'));
  assert.ok(html.includes('@keyframes windDrift'));
  assert.ok(html.includes('@keyframes palmSway'));
  assert.ok(html.includes('anim-sail-billow'));
  assert.ok(html.includes('anim-wake-pulse'));
});

test('Admin-anchored wall-clock session timer, expiry, and ended state behave consistently', () => {
  const t0 = 1_700_000_000_000;
  const free10 = createStartedSessionState('free', 'FREE-1', 10, t0);
  assert.equal(free10.mode, 'free');
  assert.equal(free10.startedAt, t0);
  assert.equal(free10.durationMinutes, 10);
  assert.equal(free10.endsAt, t0 + 600_000);

  const perSoal = createStartedSessionState('live_started', 'LIVE-1', 0, t0);
  assert.equal(perSoal.endsAt, undefined);
  assert.equal(perSoal.durationMinutes, 0);

  // Pre-start and unconfigured modes do not have a ticking remaining clock
  assert.equal(getSessionRemainingSeconds({ mode: 'unconfigured', updatedAt: t0 }, { quizDurationMinutes: 10 }, t0), null);
  assert.equal(getSessionRemainingSeconds({ mode: 'free_waiting', updatedAt: t0 }, { quizDurationMinutes: 10 }, t0), null);
  assert.equal(getSessionRemainingSeconds({ mode: 'live_waiting', updatedAt: t0 }, { quizDurationMinutes: 10 }, t0), null);

  // Late joiner sees exact remaining time from Admin startedAt/endsAt
  assert.equal(getSessionRemainingSeconds(free10, { quizDurationMinutes: 10 }, t0 + 125_000), 475);
  assert.equal(isSessionTimeExpired(free10, { quizDurationMinutes: 10 }, t0 + 125_000), false);

  // At/past endsAt -> remaining 0 & expired
  assert.equal(getSessionRemainingSeconds(free10, { quizDurationMinutes: 10 }, t0 + 600_000), 0);
  assert.equal(isSessionTimeExpired(free10, { quizDurationMinutes: 10 }, t0 + 600_000), true);

  // Per-soal active session has null remaining time and never expires globally
  assert.equal(getSessionRemainingSeconds(perSoal, { quizDurationMinutes: 0 }, t0 + 900_000), null);
  assert.equal(isSessionTimeExpired(perSoal, { quizDurationMinutes: 0 }, t0 + 900_000), false);

  // Ended session returns 0 remaining seconds and disables global timer badge
  assert.equal(getSessionRemainingSeconds({ mode: 'ended', updatedAt: t0 }, { quizDurationMinutes: 10 }, t0), 0);
  assert.equal(isGlobalQuizTimerActive('ended', { quizDurationMinutes: 10 }), false);
  assert.equal(isSessionStarted('ended'), false);

  // Indonesian countdown phrase formatting
  assert.equal(formatRemainingTimePhrase(595), 'Tinggal 9 menit lagi (09:55)');
  assert.equal(formatRemainingTimePhrase(42), 'Tinggal 42 detik lagi (00:42)');
  assert.equal(formatRemainingTimePhrase(0), 'Waktu Sesi Habis');
});

test('completed class gallery helpers build, merge, deduplicate, and filter summaries cleanly', () => {
  const finishedAt = 1_750_000_000_000;
  const summaryRoom = buildCompletedClassSummary({
    roomCode: ' kelas 8a ',
    sessionState: { runId: 'FREE-101', durationMinutes: 15, endedAt: finishedAt },
    settings: { gameplayMode: 'voyage', quizDurationMinutes: 15 },
    leaderboard: [
      { name: 'Sinta', teamName: 'Garuda', score: 1200, correct: 2, totalQuestions: 10 },
      { name: 'Budi', score: 2450, correct: 3, totalQuestions: 10 },
    ],
    totalQuestions: 10,
  });

  assert.equal(summaryRoom.id, 'KELAS8A__FREE-101');
  assert.equal(summaryRoom.roomCode, 'KELAS8A');
  assert.equal(summaryRoom.displayRoom, '#KELAS8A');
  assert.equal(summaryRoom.gameplayMode, 'voyage');
  assert.equal(summaryRoom.participantCount, 2);
  assert.equal(summaryRoom.topScore, 2450);
  assert.equal(summaryRoom.avgScore, 1825);
  assert.equal(summaryRoom.topPlayerName, 'Budi');
  assert.equal(summaryRoom.topPlayers[0].name, 'Budi');
  assert.equal(summaryRoom.topPlayers[1].teamName, 'Garuda');

  const summaryUmum = buildCompletedClassSummary({
    roomCode: 'UMUM',
    sessionState: { runId: 'LIVE-202', endedAt: finishedAt + 5000 },
    settings: { gameplayMode: 'classic', quizDurationMinutes: 0 },
    leaderboard: [{ name: 'Citra', score: 975, correct: 1, totalQuestions: 30 }],
    totalQuestions: 30,
  });

  assert.equal(summaryUmum.id, 'UMUM__LIVE-202');
  assert.equal(summaryUmum.roomCode, '');
  assert.equal(summaryUmum.displayRoom, 'UMUM');

  // Merge deduplicates by id, preferring higher participantCount / newer finishedAt, and sorts newest first
  const olderStaleRoom = { ...summaryRoom, participantCount: 1, topScore: 1200, finishedAt: finishedAt - 1000 };
  const merged = mergeCompletedClassSummaries([summaryRoom, summaryUmum], [olderStaleRoom]);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].id, 'UMUM__LIVE-202');
  assert.equal(merged[1].id, 'KELAS8A__FREE-101');
  assert.equal(merged[1].participantCount, 2);

  // Filter by room code, top player name, and gameplay mode keyword
  assert.equal(filterCompletedClassSummaries(merged, 'kelas8a').length, 1);
  assert.equal(filterCompletedClassSummaries(merged, 'citra').length, 1);
  assert.equal(filterCompletedClassSummaries(merged, 'berlayar').length, 1);
  assert.equal(filterCompletedClassSummaries(merged, 'klasik').length, 1);
  assert.equal(filterCompletedClassSummaries(merged, 'tidakada').length, 0);
  assert.equal(filterCompletedClassSummaries(merged, '  ').length, 2);
});

test('getPowerupDisplaySpec adapts names, descriptions, and action labels between classic and voyage modes', () => {
  for (const id of ALL_POWERUP_IDS) {
    const classic = getPowerupDisplaySpec(id, 'classic');
    const voyage = getPowerupDisplaySpec(id, 'voyage');

    assert.equal(classic.id, id);
    assert.equal(voyage.id, id);
    assert.equal(classic.kind, voyage.kind);
    assert.equal(classic.isVoyage, false);
    assert.equal(voyage.isVoyage, true);
    assert.ok(classic.name.length > 0 && classic.actionLabel.length > 0 && classic.shortEffect.length > 0);
    assert.ok(voyage.name.length > 0 && voyage.actionLabel.length > 0 && voyage.shortEffect.length > 0);
    assert.notEqual(voyage.name, classic.name);
  }

  assert.equal(getPowerupDisplaySpec('DOUBLE_SCORE', 'classic').name, 'Skor 2x');
  assert.equal(getPowerupDisplaySpec('DOUBLE_SCORE', 'voyage').name, 'Layar Emas 2x');
  assert.equal(getPowerupDisplaySpec('FIFTY_FIFTY', 'voyage').name, 'Teropong Bajak Laut');
  assert.equal(getPowerupDisplaySpec('SHIELD', 'voyage').name, 'Lambung Baja');
  assert.equal(getPowerupDisplaySpec('FREEZE_LEADER', 'voyage').name, 'Jangkar Es #1');
  assert.equal(getPowerupDisplaySpec('GLITCH_SHUFFLE', 'voyage').name, 'Kabut Kompas');
  assert.equal(getPowerupDisplaySpec('TORNADO', 'voyage').name, 'Puting Beliung Samudra');
});

test('QR code generator produces valid square matrix with finder patterns and SVG path', () => {
  const shortQr = generateQrMatrix('https://kuis.id/?room=8A');
  assert.ok(shortQr.length >= 21);
  assert.equal(shortQr.length, shortQr[0].length);
  // Top-left finder pattern outer dark border + inner 3x3 dark center
  assert.equal(shortQr[0][0], true);
  assert.equal(shortQr[0][6], true);
  assert.equal(shortQr[6][0], true);
  assert.equal(shortQr[3][3], true);
  assert.equal(shortQr[1][1], false);
  // Top-right & bottom-left finder centers
  const n = shortQr.length;
  assert.equal(shortQr[3][n - 4], true);
  assert.equal(shortQr[n - 4][3], true);

  const svgPath = buildQrSvgPath(shortQr);
  assert.ok(svgPath.startsWith('M0,0h1v1h-1z'));

  const longUrlQr = generateQrMatrix('https://ais-dev-vf6qz6wbtfql4irv3jhlyn-81073749038.asia-east1.run.app/?room=KELAS8A');
  assert.ok(longUrlQr.length >= 29);
  assert.equal(longUrlQr.length, longUrlQr[0].length);
});

test('avatar presets, waiting reactions, speed badges, and performance stats behave deterministically', () => {
  assert.equal(AVATAR_PRESETS.length, 6);
  assert.equal(getAvatarPreset('samudra').voyageLabel, 'Layar Samudra');
  assert.equal(getAvatarPreset('unknown').id, 'garuda');

  assert.ok(getWaitingReactions('voyage').includes('Siap Berlayar!'));
  assert.ok(getWaitingReactions('classic').includes('Siap!'));
  const t0 = 1_700_000_000_000;
  assert.equal(isFreshWaitingReaction({ reaction: 'Gas!', reactionAt: t0 - 4000 }, t0), true);
  assert.equal(isFreshWaitingReaction({ reaction: 'Gas!', reactionAt: t0 - 20000 }, t0), false);

  assert.equal(getAnswerSpeedBadge(3, 25, true, false)?.label, 'Kilat!');
  assert.equal(getAnswerSpeedBadge(8, 25, true, false)?.label, 'Cepat!');
  assert.equal(getAnswerSpeedBadge(18, 25, true, false)?.label, 'Tepat!');
  assert.equal(getAnswerSpeedBadge(2, 25, false, false), null);
  assert.equal(getAnswerSpeedBadge(25, 25, true, true), null);

  const perf = computePlayerPerformanceStats(
    [
      { questionIndex: 0, question: 'Q1', category: 'C', userAnswer: 'A', correctAnswer: 'A', isCorrect: true, timeTaken: 4, maxTime: 25, pointsEarned: 900, explanation: '' },
      { questionIndex: 1, question: 'Q2', category: 'C', userAnswer: 'B', correctAnswer: 'B', isCorrect: true, timeTaken: 6, maxTime: 25, pointsEarned: 850, explanation: '' },
      { questionIndex: 2, question: 'Q3', category: 'C', userAnswer: 'X', correctAnswer: 'C', isCorrect: false, timeTaken: 8, maxTime: 25, pointsEarned: 0, explanation: '' },
      { questionIndex: 3, question: 'Q4', category: 'C', userAnswer: 'D', correctAnswer: 'D', isCorrect: true, timeTaken: 2, maxTime: 25, pointsEarned: 950, explanation: '' },
    ],
    4
  );
  assert.equal(perf.accuracyPct, 75);
  assert.equal(perf.avgTimeSec, 5);
  assert.equal(perf.fastestTimeSec, 2);
  assert.equal(perf.bestStreak, 2);
  assert.equal(perf.totalTimeSec, 20);

  const mockRecords: PlayerRecord[] = [
    {
      id: 'P1',
      deviceId: 'P1',
      name: 'Budi',
      score: 1800,
      correct: 1,
      totalQuestions: 2,
      completedAt: '',
      history: [
        { questionId: DEFAULT_QUESTIONS[0].id, questionIndex: 0, question: DEFAULT_QUESTIONS[0].question, category: 'C', userAnswer: 'A', correctAnswer: 'A', isCorrect: true, timeTaken: 3, maxTime: 25, pointsEarned: 900, explanation: '' },
        { questionId: DEFAULT_QUESTIONS[1].id, questionIndex: 1, question: DEFAULT_QUESTIONS[1].question, category: 'C', userAnswer: 'X', correctAnswer: 'B', isCorrect: false, timeTaken: 11, maxTime: 25, pointsEarned: 0, explanation: '' },
      ],
    },
  ];
  const stats = computeAdminStats(mockRecords, DEFAULT_QUESTIONS.slice(0, 2));
  const insights = computeAdminQuestionInsights(stats.questionStats, mockRecords, DEFAULT_QUESTIONS.slice(0, 2));
  assert.equal(insights.hardestQuestion?.index, 1);
  assert.equal(insights.hardestQuestion?.accuracyPct, 0);
  assert.equal(insights.fastestQuestion?.index, 0);
  assert.equal(insights.fastestQuestion?.avgTimeSec, 3);
});

test('multi-account ownership check, share code helpers, cloning, profile stats, and CRUD filters behave accurately', () => {
  assert.equal(sanitizeShareCode(' soal ipa 8a! '), 'SOALIPA8A');
  const shareCode = generateQuestionPackShareCode('ipa');
  assert.match(shareCode, /^IPA-[A-Z2-9]{6}$/);
  const docId = generateSafeDocId('Hist Room!', 1700000000);
  assert.match(docId, /^histroom-[a-z0-9]+-[a-z0-9]+$/);

  const regularUser: AuthUserProfile = {
    uid: 'user-a',
    email: 'guru@gmail.com',
    displayName: 'Bu Sari',
    photoURL: '',
    emailVerified: true,
    isAdmin: false,
  };
  const globalAdmin: AuthUserProfile = {
    ...regularUser,
    uid: 'admin-1',
    isAdmin: true,
  };
  const ownedRooms: OwnedRoom[] = [
    {
      roomCode: 'IPA8A',
      hostUid: 'user-a',
      hostName: 'Bu Sari',
      title: 'IPA Terpadu 8A',
      gameplayMode: 'voyage',
      questionCount: 15,
      createdAt: 1000,
      updatedAt: 2000,
    },
    {
      roomCode: 'MAT9B',
      hostUid: 'user-b',
      hostName: 'Pak Budi',
      title: 'Matematika 9B',
      gameplayMode: 'classic',
      questionCount: 20,
      createdAt: 1000,
      updatedAt: 1500,
    },
  ];

  const anonymousUser: AuthUserProfile = {
    uid: 'anon-1',
    email: '',
    displayName: 'Tamu Cloud',
    photoURL: '',
    emailVerified: false,
    isAnonymous: true,
    isAdmin: false,
  };

  // Null/unverified/anonymous rejected for room management; anonymous allowed for cloud participation only
  assert.equal(isVerifiedAccountUser(null), false);
  assert.equal(isVerifiedAccountUser(anonymousUser), false);
  assert.equal(isVerifiedAccountUser(regularUser), true);
  assert.equal(isCloudParticipantUser(null), false);
  assert.equal(isCloudParticipantUser(anonymousUser), true);
  assert.equal(isCloudParticipantUser(regularUser), true);

  assert.equal(canUserDirectManageRoom(null, 'IPA8A', ownedRooms), false);
  assert.equal(
    canUserDirectManageRoom({ ...regularUser, emailVerified: false }, 'IPA8A', ownedRooms),
    false
  );
  assert.equal(
    canUserDirectManageRoom({ ...anonymousUser, isAdmin: true }, 'IPA8A', ownedRooms, 'anon-1'),
    false
  );
  assert.equal(canUserDirectManageRoom(globalAdmin, 'UMUM', []), true);
  assert.equal(canUserDirectManageRoom(regularUser, 'ipa8a', ownedRooms), true);
  assert.equal(canUserDirectManageRoom(regularUser, 'OTHER', [], 'user-a'), true);
  assert.equal(canUserDirectManageRoom(regularUser, 'MAT9B', ownedRooms, 'user-b'), false);
  assert.equal(canUserDirectManageRoom(regularUser, '', ownedRooms), false);

  // Clone shared pack cleanly without keeping share status or source reference mutation
  const shared: SharedQuestionPack = {
    shareCode: 'IPA-99X8AB',
    packId: 'pack-orig',
    authorUid: 'user-b',
    authorName: 'Pak Budi',
    title: 'Bab Ekosistem',
    categoryTag: 'Biologi',
    items: DEFAULT_QUESTIONS.slice(0, 2),
    questionCount: 2,
    updatedAt: 5000,
  };
  const cloned = cloneSharedPackToPersonalPack(shared, 'user-a', 9000);
  assert.equal(cloned.ownerUid, 'user-a');
  assert.equal(cloned.title, 'Bab Ekosistem (Salinan)');
  assert.equal(cloned.isShared, false);
  assert.equal(cloned.questionCount, 2);
  assert.notEqual(cloned.items, shared.items);

  // Build history entry & aggregate user profile stats
  const playerRec: PlayerRecord = {
    id: 'dev-1',
    deviceId: 'dev-1',
    ownerUid: 'user-a',
    name: 'Bu Sari',
    score: 2600,
    correct: 3,
    totalQuestions: 4,
    completedAt: '2026-12-01T10:00:00.000Z',
    history: [
      { questionIndex: 0, question: 'Q1', category: 'C', userAnswer: 'A', correctAnswer: 'A', isCorrect: true, timeTaken: 4, maxTime: 25, pointsEarned: 900, explanation: '' },
      { questionIndex: 1, question: 'Q2', category: 'C', userAnswer: 'B', correctAnswer: 'B', isCorrect: true, timeTaken: 6, maxTime: 25, pointsEarned: 850, explanation: '' },
      { questionIndex: 2, question: 'Q3', category: 'C', userAnswer: 'C', correctAnswer: 'C', isCorrect: true, timeTaken: 8, maxTime: 25, pointsEarned: 850, explanation: '' },
      { questionIndex: 3, question: 'Q4', category: 'C', userAnswer: 'X', correctAnswer: 'D', isCorrect: false, timeTaken: 10, maxTime: 25, pointsEarned: 0, explanation: '' },
    ],
  };
  const hist1: UserQuizHistoryEntry = buildUserQuizHistoryEntry({
    ownerUid: 'user-a',
    roomCode: 'ipa8a',
    record: playerRec,
    gameplayMode: 'voyage',
    rank: 1,
    totalParticipants: 12,
    createdAt: 10_000,
  });
  assert.equal(hist1.displayRoom, '#IPA8A');
  assert.equal(hist1.accuracyPct, 75);
  assert.equal(hist1.bestStreak, 3);
  assert.equal(hist1.rank, 1);

  const hist2: UserQuizHistoryEntry = buildUserQuizHistoryEntry({
    ownerUid: 'user-a',
    roomCode: 'UMUM',
    record: { ...playerRec, score: 1900, correct: 2, history: playerRec.history.slice(0, 2) },
    gameplayMode: 'classic',
    rank: 4,
    totalParticipants: 10,
    createdAt: 20_000,
  });
  assert.equal(hist2.displayRoom, 'UMUM');
  assert.equal(hist2.roomCode, '');

  const packs: QuestionPack[] = [cloned];
  const profileStats = computeUserProfileStats([ownedRooms[0]], packs, [hist1, hist2]);
  assert.equal(profileStats.totalRoomsCreated, 1);
  assert.equal(profileStats.totalPacksCreated, 1);
  assert.equal(profileStats.totalQuizzesPlayed, 2);
  assert.equal(profileStats.bestScore, 2600);
  assert.equal(profileStats.totalCorrectAnswers, 5);
  assert.equal(profileStats.avgAccuracyPct, 63); // round((75 + 50) / 2)

  // Search & mode filters
  assert.equal(filterOwnedRooms(ownedRooms, 'berlayar').length, 1);
  assert.equal(filterOwnedRooms(ownedRooms, 'mat9b').length, 1);
  assert.equal(filterQuestionPacks(packs, 'biologi').length, 1);
  assert.equal(filterQuestionPacks(packs, 'kosong').length, 0);
  assert.equal(filterUserQuizHistory([hist1, hist2], '', 'voyage').length, 1);
  assert.equal(filterUserQuizHistory([hist1, hist2], 'umum', 'all').length, 1);

  // Joined rooms excludes ownedRooms (IPA8A) and aggregates playsCount for UMUM & MAT9B
  const histMat = buildUserQuizHistoryEntry({
    ownerUid: 'user-a',
    roomCode: 'MAT9B',
    record: { ...playerRec, score: 2100 },
    gameplayMode: 'classic',
    rank: 2,
    totalParticipants: 8,
    createdAt: 25_000,
  });
  const histUmumOlder = buildUserQuizHistoryEntry({
    ownerUid: 'user-a',
    roomCode: 'UMUM',
    record: { ...playerRec, score: 1100 },
    gameplayMode: 'classic',
    rank: 5,
    totalParticipants: 10,
    createdAt: 5_000,
  });
  const joined = extractJoinedRoomsFromHistory([hist1, hist2, histMat, histUmumOlder], [ownedRooms[0]]);
  assert.equal(joined.length, 2);
  assert.equal(joined[0].roomCode, 'MAT9B');
  assert.equal(joined[1].displayRoom, 'UMUM');
  assert.equal(joined[1].playsCount, 2);
  assert.equal(joined[1].lastScore, 1900);

  // Duplicate personal pack creates fresh non-shared copy without mutating source
  const dupPack = duplicateQuestionPack({ ...cloned, isShared: true, shareCode: 'SOAL-123456' }, 'user-a', 30_000);
  assert.equal(dupPack.ownerUid, 'user-a');
  assert.equal(dupPack.isShared, false);
  assert.equal(dupPack.shareCode, undefined);
  assert.equal(dupPack.title, 'Bab Ekosistem (Salinan) (Salinan)');
  assert.equal(dupPack.questionCount, 2);
  assert.notEqual(dupPack.items, cloned.items);
});

test('ORDER & MATCH evaluation, shufflers, smart hints, and CSV/JSON round-trip work cleanly', () => {
  const orderQ = BONUS_INTERACTIVE_QUESTIONS[0];
  assert.equal(evaluateAnswer(orderQ, [0, 1, 2, 3]).isCorrect, true);
  assert.equal(evaluateAnswer(orderQ, [1, 0, 2, 3]).isCorrect, false);
  assert.equal(evaluateAnswer(orderQ, -1).userAnswerText, 'Tidak dijawab');

  const shuffledOrder = getShuffledOrderQuestionIndices(4, () => 0.15);
  assert.equal(shuffledOrder.length, 4);
  assert.ok(!shuffledOrder.every((v, i) => v === i));

  const matchQ = BONUS_INTERACTIVE_QUESTIONS[2];
  assert.equal(evaluateAnswer(matchQ, [0, 1, 2, 3]).isCorrect, true);
  assert.equal(evaluateAnswer(matchQ, [1, 0, 2, 3]).isCorrect, false);
  const shuffledMatch = getShuffledMatchRightIndices(4, () => 0.2);
  assert.equal(shuffledMatch.length, 4);

  // Smart hints cover all 6 question types deterministically
  assert.ok(generateSmartHint(DEFAULT_QUESTIONS[0]).length > 10);
  assert.ok(generateSmartHint(DEFAULT_QUESTIONS[1]).length > 10);
  assert.ok(generateSmartHint(DEFAULT_QUESTIONS[2]).length > 10);
  assert.ok(generateSmartHint(DEFAULT_QUESTIONS[3]).length > 10);
  assert.ok(generateSmartHint(orderQ).includes('Sumatera'));
  assert.ok(generateSmartHint(matchQ).includes('Tongkonan'));

  // JSON import & CSV export round-trip for BONUS_INTERACTIVE_QUESTIONS
  const jsonText = JSON.stringify(BONUS_INTERACTIVE_QUESTIONS);
  const resJson = parseQuestionsImport(jsonText);
  assert.equal(resJson.format, 'json');
  assert.equal(resJson.errors.length, 0);
  assert.equal(resJson.questions.length, BONUS_INTERACTIVE_QUESTIONS.length);
  assert.equal(resJson.questions[0].type, 'ORDER');
  assert.equal(resJson.questions[2].type, 'MATCH');

  const csvOut = exportQuestionsToCsv(BONUS_INTERACTIVE_QUESTIONS);
  const resCsv = parseQuestionsImport(csvOut);
  assert.equal(resCsv.errors.length, 0);
  assert.equal(resCsv.questions.length, BONUS_INTERACTIVE_QUESTIONS.length);
  assert.deepEqual(resCsv.questions[0].orderItems, orderQ.orderItems);
  assert.deepEqual(resCsv.questions[2].matchPairs, matchQ.matchPairs);
});

test('Fever, Blitz, Wager, Boss Raid, Survival Battle Royale, Voyage themes, and Badges behave deterministically', () => {
  assert.equal(normalizeGameplayMode('boss_raid'), 'boss_raid');
  assert.equal(normalizeGameplayMode('survival'), 'survival');
  assert.equal(normalizeGameplayMode('unknown'), 'classic');
  assert.equal(getGameplayModeLabel('boss_raid'), 'Boss Raid Nusantara');

  // Fever tiers & Blitz + Wager calculation
  assert.equal(getFeverMultiplier(2, true).multiplier, 1);
  assert.equal(getFeverMultiplier(3, true).multiplier, 1.5);
  assert.equal(getFeverMultiplier(5, true).multiplier, 2);
  assert.equal(getFeverMultiplier(6, false).multiplier, 1);

  assert.equal(isBlitzQuestion(4, 10, null, { blitzEnabled: true }), true);
  assert.equal(isBlitzQuestion(1, 10, { isBlitz: true }, { blitzEnabled: false }), true);
  assert.equal(getEffectiveQuestionTime({ time: 30 }, true), 18);
  assert.equal(getEffectiveQuestionTime({ time: 10 }, true), 8);

  assert.equal(isWagerQuestion(5, 10, null, { wagerEnabled: true }), true);
  const opts = computeWagerOptions(1000);
  assert.deepEqual(opts.map((o) => o.amount), [0, 250, 500, 1000]);
  assert.deepEqual(applyWagerOutcome(1000, 800, 500, true), { nextScore: 2300, delta: 1300 });
  assert.deepEqual(applyWagerOutcome(1000, 0, 500, false), { nextScore: 500, delta: -500 });
  assert.deepEqual(applyWagerOutcome(200, 0, 500, false), { nextScore: 0, delta: -200 });

  // Blitz (2x) + Super Fever (2x) = 4x points
  assert.equal(calculateEarnedPoints(true, 25, 25, false, false, 2, true), 4000);

  // Boss Raid HP phases & counter-attack escalation
  const boss0 = createInitialBossState('run-1', 'naga_basuki', 2, 10, 1000);
  assert.equal(boss0.maxHp, 3750);
  assert.equal(boss0.phase, 1);
  const hitCrit = computeBossDamage(2000, 4, false);
  assert.equal(hitCrit.isCrit, true);
  assert.ok(hitCrit.damage > 800);
  const bossMid = applyBossDamageToState(boss0, 'Budi', 1800, true, 2000);
  assert.equal(bossMid.phase, 2);
  assert.equal(bossMid.bossCounterAttackAt, 2000);
  const bossDead = applyBossDamageToState(bossMid, 'Sari', 5000, true, 3000);
  assert.equal(bossDead.currentHp, 0);
  assert.equal(bossDead.defeatedAt, 3000);

  // Survival 3 hearts + shield immunity + 4-streak heal
  assert.deepEqual(applySurvivalOutcome(3, 3, false, true, 0), {
    nextLives: 3,
    lostLife: false,
    healedLife: false,
    eliminated: false,
    shielded: true,
  });
  assert.deepEqual(applySurvivalOutcome(1, 3, false, false, 0), {
    nextLives: 0,
    lostLife: true,
    healedLife: false,
    eliminated: true,
    shielded: false,
  });
  assert.deepEqual(applySurvivalOutcome(2, 3, true, false, 4), {
    nextLives: 3,
    lostLife: false,
    healedLife: true,
    eliminated: false,
    shielded: false,
  });

  // Voyage 12 unique Nusantara island themes & package rewards
  assert.equal(VOYAGE_ISLAND_THEMES.length, 12);
  const cp60 = buildVoyageCheckpoints(60);
  assert.equal(cp60.length, 12);
  assert.equal(cp60[0].name, 'Pulau Rempah Maluku');
  assert.equal(cp60[11].name, 'Pulau Harta Karun Nusantara');
  assert.equal(rollIslandPackageReward('treasure').bonusPoints, 300);

  // Badges & lifetime stats progression
  const bossRecord: PlayerRecord = {
    id: 'D1',
    deviceId: 'D1',
    name: 'Andi',
    score: 3600,
    correct: 5,
    totalQuestions: 5,
    livesLeft: 3,
    damageDealt: 1850,
    bestStreak: 5,
    completedAt: '2026-12-03T00:00:00.000Z',
    history: Array.from({ length: 5 }, (_, idx) => ({
      questionIndex: idx,
      question: `Q${idx + 1}`,
      category: 'Wawasan Nusantara',
      userAnswer: 'A',
      correctAnswer: 'A',
      isCorrect: true,
      timeTaken: 3,
      maxTime: 25,
      pointsEarned: 900,
      explanation: '',
    })),
  };
  const badgeEval = evaluateEarnedBadges({
    existingBadges: [],
    record: bossRecord,
    gameplayMode: 'boss_raid',
    rank: 1,
    totalParticipants: 4,
    bossDefeated: true,
    maxWagerWon: 400,
    totalPacksCreated: 2,
    now: 50_000,
  });
  assert.ok(badgeEval.newlyUnlocked.includes('first_voyage'));
  assert.ok(badgeEval.newlyUnlocked.includes('speed_lightning'));
  assert.ok(badgeEval.newlyUnlocked.includes('dragon_combo'));
  assert.ok(badgeEval.newlyUnlocked.includes('perfect_accuracy'));
  assert.ok(badgeEval.newlyUnlocked.includes('champion_rank1'));
  assert.ok(badgeEval.newlyUnlocked.includes('boss_slayer'));
  assert.ok(badgeEval.newlyUnlocked.includes('high_roller'));
  assert.ok(badgeEval.newlyUnlocked.includes('question_architect'));

  const stats = mergeUserLifetimeStats(undefined, {
    record: bossRecord,
    gameplayMode: 'boss_raid',
    rank: 1,
    bossDefeated: true,
  });
  assert.equal(stats.totalRuns, 1);
  assert.equal(stats.totalWins, 1);
  assert.equal(stats.bossesDefeated, 1);
  assert.equal(stats.bestStreak, 5);
  assert.equal(stats.totalDamageDealt, 1850);
});

test('normalizeRoomThemeColor and buildRoomThemeCssVars validate hex colors and compute accessible contrast', () => {
  assert.equal(ROOM_THEME_PRESETS.length >= 6, true);
  assert.equal(normalizeRoomThemeColor(' #8B5CF6 '), '#8b5cf6');
  assert.equal(normalizeRoomThemeColor('#abc'), '#aabbcc');
  assert.equal(normalizeRoomThemeColor('#10b981ff'), '#10b981');
  assert.equal(normalizeRoomThemeColor('not-a-hex'), undefined);
  assert.equal(normalizeRoomThemeColor(''), undefined);

  const violetVars = buildRoomThemeCssVars('#8b5cf6');
  assert.equal(violetVars['--room-accent'], '#8b5cf6');
  assert.equal(violetVars['--room-accent-rgb'], '139, 92, 246');
  assert.equal(violetVars['--room-tile-border'], 'rgba(139, 92, 246, 0.42)');
  assert.equal(violetVars['--room-accent-contrast'], '#ffffff');

  const amberVars = buildRoomThemeCssVars('#f59e0b');
  assert.equal(amberVars['--room-accent'], '#f59e0b');
  assert.equal(amberVars['--room-accent-contrast'], '#0f172a');

  const fallbackVars = buildRoomThemeCssVars(undefined);
  assert.equal(fallbackVars['--room-accent'], '#10b981');
});

test('recordRecentRoomAccess & getRecentRoomsForLobby deduplicate, enrich metadata, and cap to 3 most recent classes', () => {
  assert.equal(normalizeRecentRoomCode(' umum '), '');
  assert.equal(normalizeRecentRoomCode('DEFAULT'), '');
  assert.equal(normalizeRecentRoomCode('kelas-8a'), 'KELAS-8A');

  let list: RecentRoomEntry[] = [];
  list = recordRecentRoomAccess(list, { roomCode: 'UMUM', accessedAt: 100 });
  list = recordRecentRoomAccess(list, {
    roomCode: 'IPA7B',
    title: 'Biologi',
    accessedAt: 200,
  });
  list = recordRecentRoomAccess(list, { roomCode: 'MTK9A', accessedAt: 300 });
  list = recordRecentRoomAccess(list, { roomCode: 'IPS8C', accessedAt: 400 });
  // Re-visit IPA7B -> should jump to #1 without duplicating
  list = recordRecentRoomAccess(list, { roomCode: 'ipa7b', accessedAt: 500 });
  assert.equal(list.length, 4);
  assert.equal(list[0].roomCode, 'IPA7B');
  assert.equal(list[0].title, 'Biologi');

  // preserveTimestamp updates title/themeColor without changing order
  list = recordRecentRoomAccess(list, {
    roomCode: 'MTK9A',
    title: 'Aljabar Linear',
    themeColor: '#8b5cf6',
    preserveTimestamp: true,
  });
  assert.equal(list[0].roomCode, 'IPA7B');
  assert.equal(list.find((r) => r.roomCode === 'MTK9A')?.accessedAt, 300);
  assert.equal(list.find((r) => r.roomCode === 'MTK9A')?.themeColor, '#8b5cf6');

  const owned: OwnedRoom[] = [
    {
      roomCode: 'IPS8C',
      hostUid: 'u1',
      hostName: 'Guru',
      title: 'Sejarah Maritim',
      gameplayMode: 'voyage',
      themeColor: '#0ea5e9',
      questionCount: 20,
      createdAt: 10,
      updatedAt: 20,
    },
  ];
  const history: UserQuizHistoryEntry[] = [
    {
      id: 'h1',
      ownerUid: 'u1',
      roomCode: 'HIST9',
      displayRoom: '#HIST9',
      playerName: 'Andi',
      gameplayMode: 'survival',
      score: 1200,
      correct: 4,
      totalQuestions: 5,
      accuracyPct: 80,
      bestStreak: 3,
      avgTimeSec: 5,
      history: [],
      completedAt: '2026-12-01T00:00:00.000Z',
      createdAt: 450,
    },
  ];

  const top3 = getRecentRoomsForLobby(list, history, owned, 3);
  assert.equal(top3.length, 3);
  assert.deepEqual(
    top3.map((r) => r.roomCode),
    ['IPA7B', 'HIST9', 'IPS8C']
  );
  assert.equal(top3[2].title, 'Sejarah Maritim');
  assert.equal(top3[2].themeColor, '#0ea5e9');
  assert.equal(top3[2].gameplayMode, 'voyage');
});

test('resolveRoomLifecycleStatus and filterOwnedRooms classify and filter Aktif, Selesai, and Draf rooms accurately', () => {
  const now = 1_750_000_600_000;
  const rooms: OwnedRoom[] = [
    {
      roomCode: 'AKTIF1',
      hostUid: 'u1',
      hostName: 'Bu Sari',
      title: 'Biologi Sel Aktif',
      gameplayMode: 'classic',
      questionCount: 15,
      createdAt: 100,
      updatedAt: 200,
    },
    {
      roomCode: 'TUNGGU1',
      hostUid: 'u1',
      hostName: 'Bu Sari',
      title: 'Fisika Waiting Room',
      gameplayMode: 'voyage',
      questionCount: 10,
      createdAt: 100,
      updatedAt: 210,
    },
    {
      roomCode: 'SELESAI1',
      hostUid: 'u1',
      hostName: 'Bu Sari',
      title: 'Kimia Organik Selesai',
      gameplayMode: 'survival',
      questionCount: 12,
      createdAt: 100,
      updatedAt: 220,
    },
    {
      roomCode: 'HABIS1',
      hostUid: 'u1',
      hostName: 'Bu Sari',
      title: 'Sejarah Waktu Habis',
      gameplayMode: 'boss_raid',
      questionCount: 20,
      createdAt: 100,
      updatedAt: 230,
    },
    {
      roomCode: 'DRAF1',
      hostUid: 'u1',
      hostName: 'Bu Sari',
      title: 'Rancangan Bank Soal Baru',
      gameplayMode: 'classic',
      questionCount: 30,
      createdAt: 100,
      updatedAt: 240,
    },
    {
      roomCode: 'ARSIP1',
      hostUid: 'u1',
      hostName: 'Bu Sari',
      title: 'Arsip Ujian Pekan Lalu',
      gameplayMode: 'classic',
      questionCount: 10,
      createdAt: 100,
      updatedAt: 250,
    },
  ];

  const completed = [
    { roomCode: 'ARSIP1', finishedAt: now - 50_000 },
  ];

  const statusMap = {
    AKTIF1: resolveRoomLifecycleStatus({
      room: rooms[0],
      sessionState: { mode: 'free', startedAt: now - 30_000, durationMinutes: 15, endsAt: now + 870_000 },
      completedClasses: completed,
      now,
    }),
    TUNGGU1: resolveRoomLifecycleStatus({
      room: rooms[1],
      sessionState: { mode: 'live_waiting', updatedAt: now },
      completedClasses: completed,
      now,
    }),
    SELESAI1: resolveRoomLifecycleStatus({
      room: rooms[2],
      sessionState: { mode: 'ended', endedAt: now - 10_000 },
      completedClasses: completed,
      now,
    }),
    HABIS1: resolveRoomLifecycleStatus({
      room: rooms[3],
      sessionState: { mode: 'free', startedAt: now - 700_000, durationMinutes: 10, endsAt: now - 100_000 },
      completedClasses: completed,
      now,
    }),
    DRAF1: resolveRoomLifecycleStatus({
      room: rooms[4],
      sessionState: { mode: 'unconfigured', updatedAt: now },
      completedClasses: completed,
      now,
    }),
    ARSIP1: resolveRoomLifecycleStatus({
      room: rooms[5],
      sessionState: null,
      completedClasses: completed,
      now,
    }),
  };

  assert.equal(statusMap.AKTIF1, 'active');
  assert.equal(statusMap.TUNGGU1, 'active');
  assert.equal(statusMap.SELESAI1, 'ended');
  assert.equal(statusMap.HABIS1, 'ended');
  assert.equal(statusMap.DRAF1, 'draft');
  assert.equal(statusMap.ARSIP1, 'ended');

  assert.equal(getRoomLifecycleStatusLabel('active'), 'Aktif');
  assert.equal(getRoomLifecycleStatusLabel('ended'), 'Selesai');
  assert.equal(getRoomLifecycleStatusLabel('draft'), 'Draf');

  assert.equal(filterOwnedRooms(rooms, '', 'all', statusMap).length, 6);
  assert.deepEqual(
    filterOwnedRooms(rooms, '', 'active', statusMap).map((r) => r.roomCode),
    ['AKTIF1', 'TUNGGU1']
  );
  assert.deepEqual(
    filterOwnedRooms(rooms, '', 'ended', statusMap).map((r) => r.roomCode),
    ['SELESAI1', 'HABIS1', 'ARSIP1']
  );
  assert.deepEqual(
    filterOwnedRooms(rooms, '', 'draft', statusMap).map((r) => r.roomCode),
    ['DRAF1']
  );
  // Combined status + search query filter
  assert.deepEqual(
    filterOwnedRooms(rooms, 'kimia', 'ended', statusMap).map((r) => r.roomCode),
    ['SELESAI1']
  );
  assert.equal(filterOwnedRooms(rooms, 'kimia', 'active', statusMap).length, 0);
  // Backwards compatibility when called with 2 args
  assert.equal(filterOwnedRooms(rooms, 'biologi').length, 1);
});

test('Mode Bebas and Local Practice exclude debuffs while keeping self-buffs active', () => {
  assert.equal(areDebuffsAllowedInSession('live_started', false), true);
  assert.equal(areDebuffsAllowedInSession('live_waiting', false), true);
  assert.equal(areDebuffsAllowedInSession('free', false), false);
  assert.equal(areDebuffsAllowedInSession('free_waiting', false), false);
  assert.equal(areDebuffsAllowedInSession('live_started', true), false);

  const allOn: Partial<QuizSettings> = {
    gamificationEnabled: true,
    enabledPowerups: [...ALL_POWERUP_IDS],
    streakEnabled: true,
    milestoneDropsEnabled: true,
  };

  assert.deepEqual(
    getEnabledPowerups(allOn, 'live_started', false),
    ALL_POWERUP_IDS
  );
  assert.deepEqual(getEnabledPowerups(allOn, 'free', false), [
    'DOUBLE_SCORE',
    'FIFTY_FIFTY',
    'SHIELD',
  ]);
  assert.deepEqual(getEnabledPowerups(allOn, 'free_waiting', false), [
    'DOUBLE_SCORE',
    'FIFTY_FIFTY',
    'SHIELD',
  ]);
  assert.deepEqual(getEnabledPowerups(allOn, 'live_started', true), [
    'DOUBLE_SCORE',
    'FIFTY_FIFTY',
    'SHIELD',
  ]);

  assert.equal(isMilestoneDropActive(allOn, 'live_started', false), true);
  assert.equal(isMilestoneDropActive(allOn, 'free', false), false);
  assert.equal(isMilestoneDropActive(allOn, 'free_waiting', false), false);
  assert.equal(isMilestoneDropActive(allOn, 'live_started', true), false);

  assert.equal(isStreakRewardActive(allOn, 'free', false), true);
  const onlyDebuffs: Partial<QuizSettings> = {
    gamificationEnabled: true,
    enabledPowerups: [...DEBUFF_POWERUP_IDS],
    streakEnabled: true,
  };
  assert.equal(isStreakRewardActive(onlyDebuffs, 'live_started', false), true);
  assert.equal(isStreakRewardActive(onlyDebuffs, 'free', false), false);
  assert.equal(isDebuffPowerup('TORNADO'), true);
  assert.equal(isDebuffPowerup('SHIELD'), false);
});

test('buildCustomPracticeDeck, getQuestionAnswerKeyDetails, and computeQuestionBankBreakdown work accurately', () => {
  const sample = [...DEFAULT_QUESTIONS.slice(0, 3), ...BONUS_INTERACTIVE_QUESTIONS];
  const subset = buildCustomPracticeDeck(sample, [2, 0, 2, 99, -1], false);
  assert.equal(subset.length, 2);
  assert.equal(subset[0].question, sample[2].question);
  assert.equal(subset[1].question, sample[0].question);

  const mcKey = getQuestionAnswerKeyDetails(DEFAULT_QUESTIONS[0]);
  assert.ok(mcKey.answerText.length > 0);
  assert.equal(mcKey.detailItems.length, 1);

  const orderKey = getQuestionAnswerKeyDetails(BONUS_INTERACTIVE_QUESTIONS[0]);
  assert.equal(orderKey.detailItems.length, 4);
  assert.ok(orderKey.detailItems[0].startsWith('1. '));

  const matchKey = getQuestionAnswerKeyDetails(BONUS_INTERACTIVE_QUESTIONS[2]);
  assert.equal(matchKey.detailItems.length, 4);
  assert.ok(matchKey.detailItems[0].includes('->'));

  const breakdown = computeQuestionBankBreakdown(sample);
  assert.equal(breakdown.total, sample.length);
  assert.equal(breakdown.byType.ORDER, 2);
  assert.equal(breakdown.byType.MATCH, 2);
  assert.ok(breakdown.avgTimeSec >= 10);
  assert.ok(breakdown.categoryCount >= 1);
});

test('getAdminQuickActionState derives session status, end-session eligibility, and counts cleanly', () => {
  const unconfigured = getAdminQuickActionState({
    sessionMode: 'unconfigured',
    questionCount: 30,
    leaderboardCount: 0,
    activePlayerCount: 0,
  });
  assert.equal(unconfigured.canEndSession, true);
  assert.equal(unconfigured.sessionStatusLabel, 'Menunggu Konfigurasi');
  assert.equal(unconfigured.hasQuestionsToSync, true);
  assert.equal(unconfigured.canResetLeaderboards, true);

  const liveWaiting = getAdminQuickActionState({
    sessionMode: 'live_waiting',
    questionCount: 15,
    leaderboardCount: 2,
    activePlayerCount: 4,
  });
  assert.equal(liveWaiting.canEndSession, true);
  assert.equal(liveWaiting.sessionStatusLabel, 'Siap Mulai');
  assert.equal(liveWaiting.activePlayerCount, 4);

  const running = getAdminQuickActionState({
    sessionMode: 'free',
    questionCount: 20,
    leaderboardCount: 5,
    activePlayerCount: 3,
  });
  assert.equal(running.canEndSession, true);
  assert.equal(running.sessionStatusLabel, 'Kuis Berjalan');

  const ended = getAdminQuickActionState({
    sessionMode: 'ended',
    questionCount: 0,
    leaderboardCount: 12,
    activePlayerCount: -2,
  });
  assert.equal(ended.canEndSession, false);
  assert.equal(ended.sessionStatusLabel, 'Sesi Selesai');
  assert.equal(ended.hasQuestionsToSync, false);
  assert.equal(ended.activePlayerCount, 0);

  const runningItems = buildAdminQuickActionDescriptors(running, false);
  assert.equal(runningItems.length, 4);
  assert.equal(runningItems[0].id, 'end_session');
  assert.equal(runningItems[0].disabled, false);
  assert.ok(runningItems[0].description.includes('Mengakhiri sesi'));
  assert.equal(runningItems[1].id, 'reset_mode');
  assert.equal(runningItems[1].disabled, false);
  assert.equal(runningItems[2].id, 'reset_leaderboards');
  assert.ok(runningItems[2].description.includes('5 skor'));
  assert.equal(runningItems[3].id, 'sync_questions');
  assert.equal(runningItems[3].disabled, false);
  assert.ok(runningItems[3].description.includes('20 soal'));

  const syncingItems = buildAdminQuickActionDescriptors(ended, true);
  assert.equal(syncingItems[0].disabled, true);
  assert.ok(syncingItems[0].description.includes('Sesi sudah berakhir'));
  assert.equal(syncingItems[1].disabled, false);
  assert.equal(syncingItems[3].disabled, true);
  assert.ok(syncingItems[3].description.includes('Menyinkronkan'));
});

test('isClassDeactivated, resolveRoomLifecycleStatus, and createToggledClassDisabledSession handle #UMUM and custom rooms cleanly', () => {
  const now = 1_750_000_900_000;
  assert.equal(isClassDeactivated(null), false);
  assert.equal(isClassDeactivated({ classDisabled: false }), false);
  assert.equal(isClassDeactivated({ classDisabled: true }), true);

  // Even if sessionState had an active mode label, classDisabled marks lifecycle as ended
  const disabledStatus = resolveRoomLifecycleStatus({
    room: { roomCode: 'KELAS8A' },
    sessionState: { mode: 'free', classDisabled: true, updatedAt: now },
    now,
  });
  assert.equal(disabledStatus, 'ended');

  // Deactivating #UMUM
  const disabledUmum = createToggledClassDisabledSession({
    roomCode: 'UMUM',
    prevSession: { mode: 'free', runId: 'FREE-1', hostUid: 'admin1', updatedAt: now - 5000 },
    disable: true,
    now,
  });
  assert.equal(disabledUmum.mode, 'ended');
  assert.equal(disabledUmum.classDisabled, true);
  assert.equal(disabledUmum.hostUid, 'admin1');
  assert.equal(disabledUmum.endedAt, now);

  // Reactivating #UMUM opens public free mode immediately
  const enabledUmum = createToggledClassDisabledSession({
    roomCode: '',
    prevSession: disabledUmum,
    disable: false,
    now: now + 1000,
  });
  assert.equal(enabledUmum.mode, 'free');
  assert.equal(enabledUmum.classDisabled, false);
  assert.ok(enabledUmum.runId.startsWith('FREE-'));

  // Reactivating a custom room restores clean unconfigured draft state
  const enabledCustom = createToggledClassDisabledSession({
    roomCode: 'BIO10',
    prevSession: { mode: 'ended', runId: 'old', hostUid: 'host2', classDisabled: true },
    disable: false,
    now: now + 2000,
  });
  assert.equal(enabledCustom.mode, 'unconfigured');
  assert.equal(enabledCustom.classDisabled, false);
  assert.equal(enabledCustom.hostUid, 'host2');
  assert.ok(enabledCustom.runId.startsWith('reset-'));
});

test('buildLeaderboardPdfReportData & sanitizePdfText format KPIs, standings, teams, badges, and review safely', () => {
  assert.equal(
    sanitizePdfText('Juara #1 — Nusantara 🏆 “Hebat”'),
    'Juara #1 - Nusantara "Hebat"'
  );

  const exportedAt = new Date(2026, 11, 8, 10, 30).getTime();
  const report = buildLeaderboardPdfReportData({
    deviceId: 'dev-me',
    totalQuestions: 2,
    roomCode: 'KELAS 8A!',
    gameplayMode: 'voyage',
    exportedAt,
    leaderboard: [
      {
        id: 'rec-2',
        deviceId: 'dev-other',
        name: 'Rina',
        teamName: 'Garuda',
        score: 900,
        correct: 1,
        totalQuestions: 2,
        history: [],
        completedAt: new Date(exportedAt - 30000).toISOString(),
      },
      {
        id: 'rec-1',
        deviceId: 'dev-me',
        name: 'Budi',
        teamName: 'Garuda',
        score: 1850,
        correct: 2,
        totalQuestions: 2,
        badgesUnlocked: ['first_voyage', 'perfect_accuracy'],
        history: [
          {
            questionIndex: 0,
            question: 'Ibu kota Nusantara?',
            category: 'Wawasan Nusantara',
            userAnswer: 'Jakarta',
            correctAnswer: 'Jakarta',
            isCorrect: true,
            timeTaken: 3.2,
            maxTime: 20,
            pointsEarned: 950,
            explanation: 'Benar!',
          },
          {
            questionIndex: 1,
            question: '2 + 2 = ?',
            category: 'Logika & Hitungan',
            userAnswer: '5',
            correctAnswer: '4',
            isCorrect: false,
            timeTaken: 6.8,
            maxTime: 20,
            pointsEarned: 0,
            explanation: '2 ditambah 2 sama dengan 4.',
          },
        ],
        completedAt: new Date(exportedAt - 10000).toISOString(),
      },
    ],
    playerResult: {
      id: 'rec-1',
      deviceId: 'dev-me',
      name: 'Budi',
      teamName: 'Garuda',
      score: 1850,
      correct: 2,
      totalQuestions: 2,
      badgesUnlocked: ['first_voyage', 'perfect_accuracy'],
      history: [
        {
          questionIndex: 0,
          question: 'Ibu kota Nusantara?',
          category: 'Wawasan Nusantara',
          userAnswer: 'Jakarta',
          correctAnswer: 'Jakarta',
          isCorrect: true,
          timeTaken: 3.2,
          maxTime: 20,
          pointsEarned: 950,
          explanation: 'Benar!',
        },
        {
          questionIndex: 1,
          question: '2 + 2 = ?',
          category: 'Logika & Hitungan',
          userAnswer: '5',
          correctAnswer: '4',
          isCorrect: false,
          timeTaken: 6.8,
          maxTime: 20,
          pointsEarned: 0,
          explanation: '2 ditambah 2 sama dengan 4.',
        },
      ],
      completedAt: new Date(exportedAt - 10000).toISOString(),
    },
  });

  assert.equal(report.filename, 'laporan-leaderboard-kelas-8a-20261208.pdf');
  assert.equal(report.roomLabel, '#KELAS 8A!');
  assert.equal(report.kpis.totalParticipants, 2);
  assert.equal(report.kpis.highestScore, 1850);
  assert.equal(report.kpis.averageScore, 1375);
  assert.equal(report.kpis.averageAccuracyPct, 75);
  assert.equal(report.individualRows[0].name, 'Budi');
  assert.equal(report.individualRows[0].isMe, true);
  assert.equal(report.teamRows.length, 1);
  assert.equal(report.teamRows[0].teamName, 'Garuda');
  assert.equal(report.teamRows[0].totalScore, 2750);
  assert.deepEqual(report.playerSummary?.unlockedBadgeNames, [
    'Langkah Pertama Nusantara',
    'Cendekia Sempurna',
  ]);
  assert.equal(report.answerReview.length, 2);
  assert.equal(report.answerReview[1].correctAnswer, '4');

  const localReport = buildLeaderboardPdfReportData({
    deviceId: 'dev-me',
    totalQuestions: 1,
    leaderboard: [],
    playerResult: null,
    isLocalPractice: true,
    localPracticeRoomLabel: '#LATIHAN',
    exportedAt,
  });
  assert.equal(localReport.filename, 'ringkasan-latihan-umum-20261208.pdf');
  assert.equal(localReport.individualRows.length, 0);
  assert.equal(localReport.kpis.totalParticipants, 0);
});

test('getRoomListenerPlan gates Firestore listeners strictly by screen, gameplayMode, and sessionMode', () => {
  // Guest / offline or login screen attaches zero room listeners
  assert.deepEqual(
    getRoomListenerPlan({
      isCloudParticipant: false,
      screen: 'lobby',
      gameplayMode: 'boss_raid',
      sessionMode: 'live_started',
      isLocalPractice: false,
    }),
    {
      coreRoom: false,
      presence: false,
      bossState: false,
      sabotage: false,
      liveReactions: false,
      completedGallery: false,
    }
  );

  // Classic lobby does not open bossState, sabotage, or liveReactions
  assert.deepEqual(
    getRoomListenerPlan({
      isCloudParticipant: true,
      screen: 'lobby',
      gameplayMode: 'classic',
      sessionMode: 'free',
      isLocalPractice: false,
    }),
    {
      coreRoom: true,
      presence: true,
      bossState: false,
      sabotage: false,
      liveReactions: false,
      completedGallery: true,
    }
  );

  // Profile / Question Banks drop transient presence, boss, sabotage, reactions, gallery listeners
  assert.deepEqual(
    getRoomListenerPlan({
      isCloudParticipant: true,
      screen: 'profile',
      gameplayMode: 'boss_raid',
      sessionMode: 'live_started',
      isLocalPractice: false,
    }),
    {
      coreRoom: true,
      presence: false,
      bossState: false,
      sabotage: false,
      liveReactions: false,
      completedGallery: false,
    }
  );

  // Live Boss Raid quiz opens presence + boss + sabotage + reactions, without gallery
  assert.deepEqual(
    getRoomListenerPlan({
      isCloudParticipant: true,
      screen: 'quiz',
      gameplayMode: 'boss_raid',
      sessionMode: 'live_started',
      isLocalPractice: false,
    }),
    {
      coreRoom: true,
      presence: true,
      bossState: true,
      sabotage: true,
      liveReactions: true,
      completedGallery: false,
    }
  );

  // Mode Bebas / Local Practice never attaches sabotage listener
  const freeQuizPlan = getRoomListenerPlan({
    isCloudParticipant: true,
    screen: 'quiz',
    gameplayMode: 'classic',
    sessionMode: 'free',
    isLocalPractice: false,
  });
  assert.equal(freeQuizPlan.sabotage, false);
  assert.equal(freeQuizPlan.bossState, false);

  const localPracticePlan = getRoomListenerPlan({
    isCloudParticipant: true,
    screen: 'quiz',
    gameplayMode: 'boss_raid',
    sessionMode: 'live_started',
    isLocalPractice: true,
  });
  assert.equal(localPracticePlan.presence, false);
  assert.equal(localPracticePlan.sabotage, false);
  assert.equal(localPracticePlan.bossState, false);
});

test('ARENA_MODE_DECK & getArenaModeCardByMode provide 4 valid mode showcase cards', () => {
  assert.equal(ARENA_MODE_DECK.length, 4);
  for (const card of ARENA_MODE_DECK) {
    assert.ok(card.title.length > 0);
    assert.equal(card.backBullets.length, 3);
  }
  assert.equal(getArenaModeCardByMode('voyage').title, 'Berlayar Pulau');
  assert.equal(getArenaModeCardByMode('boss_raid').accentTone, 'amber');
  assert.equal(getArenaModeCardByMode('unknown' as never).id, 'classic');
});

test('shouldUpsertUserProfileOnAuth skips redundant profile write when auth fields are unchanged', () => {
  const profile = {
    email: 'ryandra@example.com',
    displayName: 'Ryandra',
    photoURL: 'https://example.com/a.png',
    isAdmin: true,
  };

  assert.equal(shouldUpsertUserProfileOnAuth(profile, null), true);
  assert.equal(
    shouldUpsertUserProfileOnAuth(profile, {
      email: 'ryandra@example.com',
      displayName: 'Ryandra',
      photoURL: 'https://example.com/a.png',
      role: 'admin',
    }),
    false
  );
  assert.equal(
    shouldUpsertUserProfileOnAuth(profile, {
      email: 'ryandra@example.com',
      displayName: 'Nama Lama',
      photoURL: 'https://example.com/a.png',
      role: 'admin',
    }),
    true
  );
  assert.equal(
    shouldUpsertUserProfileOnAuth(
      { ...profile, photoURL: '' },
      {
        email: 'ryandra@example.com',
        displayName: 'Ryandra',
        role: 'admin',
      }
    ),
    false
  );
});

test('shouldArchiveCompletedGalleryEntry deduplicates repeated writes and gates cloud write by authority', () => {
  const summary = {
    id: 'KELAS7A_run1',
    participantCount: 12,
    topScore: 950,
    avgScore: 720,
    topPlayerName: 'Budi',
  };

  const firstPlayerPass = shouldArchiveCompletedGalleryEntry({
    summary,
    lastFingerprint: null,
    canPersistCloud: false,
    isAutostartDemo: false,
  });
  assert.equal(firstPlayerPass.archiveLocal, true);
  assert.equal(firstPlayerPass.writeCloud, false);

  const hostFirstPass = shouldArchiveCompletedGalleryEntry({
    summary,
    lastFingerprint: null,
    canPersistCloud: true,
    isAutostartDemo: false,
  });
  assert.equal(hostFirstPass.archiveLocal, true);
  assert.equal(hostFirstPass.writeCloud, true);

  const duplicatePass = shouldArchiveCompletedGalleryEntry({
    summary,
    lastFingerprint: hostFirstPass.nextFingerprint,
    canPersistCloud: true,
    isAutostartDemo: false,
  });
  assert.equal(duplicatePass.archiveLocal, false);
  assert.equal(duplicatePass.writeCloud, false);

  const updatedScorePass = shouldArchiveCompletedGalleryEntry({
    summary: { ...summary, participantCount: 13, topScore: 980 },
    lastFingerprint: hostFirstPass.nextFingerprint,
    canPersistCloud: true,
    isAutostartDemo: false,
  });
  assert.equal(updatedScorePass.archiveLocal, true);
  assert.equal(updatedScorePass.writeCloud, true);
});

test('shouldSubscribeQuestionPacks only subscribes for verified users on pack-aware screens', () => {
  assert.equal(
    shouldSubscribeQuestionPacks({
      isVerifiedAccount: true,
      hasUid: true,
      screen: 'lobby',
    }),
    false
  );
  assert.equal(
    shouldSubscribeQuestionPacks({
      isVerifiedAccount: true,
      hasUid: true,
      screen: 'quiz',
    }),
    false
  );
  assert.equal(
    shouldSubscribeQuestionPacks({
      isVerifiedAccount: true,
      hasUid: true,
      screen: 'question_banks',
    }),
    true
  );
  assert.equal(
    shouldSubscribeQuestionPacks({
      isVerifiedAccount: true,
      hasUid: true,
      screen: 'my_classes',
    }),
    true
  );
  assert.equal(
    shouldSubscribeQuestionPacks({
      isVerifiedAccount: false,
      hasUid: true,
      screen: 'question_banks',
    }),
    false
  );
});

test('resolveBackdropTheme returns distinct pattern themes per screen and gameplayMode', () => {
  const loginSpec = resolveBackdropTheme({
    screen: 'login',
    gameplayMode: 'classic',
    isDark: false,
  });
  const lobbyVoyage = resolveBackdropTheme({
    screen: 'lobby',
    gameplayMode: 'voyage',
    isDark: true,
  });
  const lobbyBoss = resolveBackdropTheme({
    screen: 'lobby',
    gameplayMode: 'boss_raid',
    isDark: true,
  });
  const gallerySpec = resolveBackdropTheme({
    screen: 'gallery',
    gameplayMode: 'classic',
    isDark: false,
  });
  const profileSpec = resolveBackdropTheme({
    screen: 'profile',
    gameplayMode: 'classic',
    isDark: true,
  });
  const quizSurvival = resolveBackdropTheme({
    screen: 'quiz',
    gameplayMode: 'survival',
    isDark: true,
  });

  assert.equal(loginSpec.patternType, 'archipelago_shards');
  assert.equal(lobbyVoyage.patternType, 'arena_horizon');
  assert.notEqual(lobbyVoyage.primaryHex, lobbyBoss.primaryHex);
  assert.equal(gallerySpec.patternType, 'trophy_rays');
  assert.equal(profileSpec.patternType, 'orbital_crest');
  assert.equal(quizSurvival.patternType, 'focus_vectors');
  assert.equal(quizSurvival.primaryHex, '#f43f5e');
});

test('shouldShowAppShellNav hides shell navigation on login, waiting, and quiz focus screens', () => {
  assert.equal(shouldShowAppShellNav('login'), false);
  assert.equal(shouldShowAppShellNav('waiting'), false);
  assert.equal(shouldShowAppShellNav('quiz'), false);
  assert.equal(shouldShowAppShellNav('lobby'), true);
  assert.equal(shouldShowAppShellNav('my_classes'), true);
  assert.equal(shouldShowAppShellNav('question_banks'), true);
  assert.equal(shouldShowAppShellNav('gallery'), true);
  assert.equal(shouldShowAppShellNav('profile'), true);
  assert.equal(shouldShowAppShellNav('leaderboard'), true);
  assert.equal(shouldShowAppShellNav('admin'), true);
});

test('resolveInitialSidebarCollapsed respects saved preference and falls back cleanly by viewport width', () => {
  assert.equal(resolveInitialSidebarCollapsed('1', 1440), true);
  assert.equal(resolveInitialSidebarCollapsed('0', 1024), false);
  assert.equal(resolveInitialSidebarCollapsed(null, 1440), false);
  assert.equal(resolveInitialSidebarCollapsed(null, 1100), true);
});

test('clampSidebarTooltipY tracks pointer Y within item bounds and viewport safety', () => {
  // Pointer right inside item [100..140]
  assert.equal(clampSidebarTooltipY(126, 100, 40, 900), 126);
  // Keyboard focus fallback (null pointer) centers on item
  assert.equal(clampSidebarTooltipY(null, 100, 40, 900), 120);
  // Clamps near bottom of viewport
  assert.equal(clampSidebarTooltipY(895, 860, 40, 900), 872);
});




