export type QuestionCategory =
  | 'Manusia & Hewan'
  | 'Logika & Hitungan'
  | 'Wawasan Nusantara';

export type QuestionType = 'MC' | 'TF' | 'MS' | 'TEXT';

export interface Question {
  id?: string;
  category: QuestionCategory | string;
  type: QuestionType;
  time: number;
  question: string;
  imageUrl?: string;
  options?: string[];
  answer?: number | number[];
  acceptedAnswers?: string[];
  explanation: string;
}

export type GameplayMode = 'classic' | 'voyage';

export type ParticipationMode = 'solo' | 'team' | 'either';

export interface QuizSettings {
  allowReplay: boolean;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  questionLimit: number;
  compactMode: boolean;
  adminPin: string;
  quizDurationMinutes: number;
  gameplayMode: GameplayMode;
  participationMode: ParticipationMode;
  showLiveLeaderboardToPlayers: boolean;
  gamificationEnabled: boolean;
  enabledPowerups?: PowerupId[];
  streakEnabled?: boolean;
  milestoneDropsEnabled?: boolean;
  updatedAt?: number;
}

export type PowerupId =
  | 'DOUBLE_SCORE'
  | 'FIFTY_FIFTY'
  | 'SHIELD'
  | 'FREEZE_LEADER'
  | 'GLITCH_SHUFFLE'
  | 'TORNADO';

export type PowerupKind = 'buff' | 'debuff';

export interface PowerupSpec {
  id: PowerupId;
  name: string;
  kind: PowerupKind;
  rarity: 'COMMON' | 'RARE' | 'LEGENDARY';
  weight: number;
  desc: string;
}

export interface QuestionHistoryItem {
  questionId?: string;
  questionIndex: number;
  question: string;
  category: string;
  userAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  timeTaken: number;
  maxTime: number;
  pointsEarned: number;
  explanation: string;
}

export interface PlayerRecord {
  id: string;
  deviceId: string;
  ownerUid?: string;
  name: string;
  teamName?: string;
  avatarId?: string;
  score: number;
  correct: number;
  totalQuestions: number;
  history: QuestionHistoryItem[];
  completedAt: string;
}

export type SessionMode =
  | 'unconfigured'
  | 'free_waiting'
  | 'free'
  | 'live_waiting'
  | 'live_started'
  | 'ended';

export interface SessionState {
  mode: SessionMode;
  runId: string;
  hostUid?: string;
  updatedAt: number;
  startedAt?: number;
  durationMinutes?: number;
  endsAt?: number;
  endedAt?: number;
}

export interface WaitingPlayer {
  deviceId: string;
  ownerUid?: string;
  name: string;
  teamName?: string;
  avatarId?: string;
  reaction?: string;
  reactionAt?: number;
  joinedAt: number;
}

export interface ActivePlayer {
  deviceId: string;
  ownerUid?: string;
  name: string;
  teamName?: string;
  avatarId?: string;
  mode: SessionMode;
  score?: number;
  correct?: number;
  currentQuestion?: number;
  totalQuestions?: number;
  startedAt: number;
  lastSeen?: number;
}

export interface SabotageEvent {
  targetDeviceId: string;
  targetName: string;
  attackerDeviceId: string;
  attackerUid?: string;
  attackerName: string;
  type: 'FREEZE_LEADER' | 'GLITCH_SHUFFLE' | 'TORNADO';
  createdAt: number;
}

export interface InProgressState {
  deviceId: string;
  playerName: string;
  teamName?: string;
  avatarId?: string;
  runId: string;
  roomCode?: string;
  questionIds?: string[];
  currentQuestionIndex: number;
  score: number;
  correctCount: number;
  playerHistory: QuestionHistoryItem[];
  powerupInventory: (PowerupId | null)[];
  currentStreak: number;
  immuneQuestionsRemaining: number;
  awardedDebuffMilestones: number[];
  glitchShuffleActiveForNext: boolean;
  globalTimeLeftSeconds?: number;
  visitedIslands?: number[];
  savedAt: number;
}

export interface VoyageCheckpoint {
  islandIndex: number;
  islandNumber: number;
  name: string;
  questionNumber: number;
  legStartQuestion: number;
  positionPercent: number;
}

export interface VoyageProgressState {
  checkpoints: VoyageCheckpoint[];
  totalIslands: number;
  completedIslands: number;
  currentLegIndex: number;
  legStep: 0 | 1 | 2 | 3;
  nextIsland: VoyageCheckpoint | null;
  dockedIsland: VoyageCheckpoint | null;
  shipPercent: number;
}

export interface TeamLeaderboardEntry {
  teamName: string;
  isSolo: boolean;
  memberCount: number;
  members: string[];
  totalScore: number;
  avgScore: number;
  totalCorrect: number;
}

export interface MergedLeaderboardRow {
  deviceId: string;
  name: string;
  teamName?: string;
  avatarId?: string;
  score: number;
  correct: number;
  currentQuestion: number;
  totalQuestions: number;
  status: 'finished' | 'playing';
}

export interface CompletedClassPlayerPreview {
  name: string;
  teamName?: string;
  avatarId?: string;
  score: number;
  correct: number;
  totalQuestions: number;
}

export interface CompletedClassSummary {
  id: string;
  hostUid?: string;
  roomCode: string;
  displayRoom: string;
  runId: string;
  gameplayMode: GameplayMode;
  durationMinutes: number;
  totalQuestions: number;
  participantCount: number;
  topScore: number;
  avgScore: number;
  topPlayerName: string;
  topPlayers: CompletedClassPlayerPreview[];
  finishedAt: number;
}

export interface AuthUserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  bio?: string;
  institution?: string;
  defaultAvatarId?: string;
  lastRoomCode?: string;
  emailVerified: boolean;
  isAnonymous?: boolean;
  isAdmin: boolean;
}

export interface OwnedRoom {
  roomCode: string;
  hostUid: string;
  hostName: string;
  title: string;
  description?: string;
  gameplayMode: GameplayMode;
  questionCount: number;
  createdAt: number;
  updatedAt: number;
}

export interface QuestionPack {
  id: string;
  ownerUid: string;
  title: string;
  description?: string;
  categoryTag?: string;
  items: Question[];
  questionCount: number;
  isShared?: boolean;
  shareCode?: string;
  createdAt: number;
  updatedAt: number;
}

export interface SharedQuestionPack {
  shareCode: string;
  packId: string;
  authorUid: string;
  authorName: string;
  title: string;
  description?: string;
  categoryTag?: string;
  items: Question[];
  questionCount: number;
  updatedAt: number;
}

export interface UserQuizHistoryEntry {
  id: string;
  ownerUid: string;
  roomCode?: string;
  displayRoom: string;
  playerName: string;
  teamName?: string;
  avatarId?: string;
  gameplayMode: GameplayMode;
  score: number;
  correct: number;
  totalQuestions: number;
  accuracyPct: number;
  bestStreak: number;
  avgTimeSec: number;
  rank?: number;
  totalParticipants?: number;
  history: QuestionHistoryItem[];
  completedAt: string;
  createdAt: number;
}

export type CloudStatus = 'connecting' | 'connected' | 'error';

export type ScreenName =
  | 'login'
  | 'lobby'
  | 'my_classes'
  | 'question_banks'
  | 'gallery'
  | 'profile'
  | 'waiting'
  | 'quiz'
  | 'leaderboard'
  | 'admin';
