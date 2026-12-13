import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInAnonymously,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  where,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  applyBossDamageToState,
  createInitialBossState,
  DEFAULT_FIREBASE_APP_ID,
  generateQuestionPackShareCode,
  generateSafeDocId,
  getRoomFirebaseAppId,
  normalizeGameplayMode,
  normalizeRoomThemeColor,
  sanitizeRoomCode,
  sanitizeShareCode,
  shouldUpsertUserProfileOnAuth,
} from './engine';
import { DEFAULT_QUESTIONS, DEFAULT_QUIZ_SETTINGS } from './questions';
import type {
  ActivePlayer,
  AuthUserProfile,
  BossPresetId,
  BossRaidState,
  CloudStatus,
  CompletedClassSummary,
  GameplayMode,
  LiveReactionEvent,
  LiveReactionKind,
  OwnedRoom,
  PlayerRecord,
  Question,
  QuestionPack,
  QuizSettings,
  SabotageEvent,
  SessionState,
  SharedQuestionPack,
  UserBadgeRecord,
  UserLifetimeStats,
  UserQuizHistoryEntry,
  WaitingPlayer,
} from './types';

export const FIREBASE_CONFIG = firebaseConfig;
export const FIREBASE_APP_ID = DEFAULT_FIREBASE_APP_ID;
export const PRIMARY_ADMIN_EMAIL = 'ryandradvn@gmail.com';

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
export const db: Firestore = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth: Auth = getAuth(app);

let currentAppId = DEFAULT_FIREBASE_APP_ID;
let cachedSessionHostUid: string | undefined;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Connection check runs lazily via active Firestore listeners instead of cold-boot reads.

export function getActiveFirebaseAppId(): string {
  return currentAppId;
}

export function isPrimaryAdminEmail(email?: string | null): boolean {
  return (email || '').trim().toLowerCase() === PRIMARY_ADMIN_EMAIL;
}

export function isVerifiedFirebaseUser(user: User | null | undefined): user is User {
  return Boolean(user && !user.isAnonymous && user.emailVerified && user.email);
}

export function isCloudParticipantFirebaseUser(user: User | null | undefined): user is User {
  return Boolean(user && (user.isAnonymous || (user.emailVerified && user.email)));
}

async function resolveAdminRole(user: User): Promise<boolean> {
  if (!isVerifiedFirebaseUser(user)) return false;
  if (isPrimaryAdminEmail(user.email)) return true;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function syncRoomQuestionCountCloud(
  roomCode: string,
  questionCount: number
): Promise<boolean> {
  const uid = getAuthenticatedUid();
  const cleanCode = sanitizeRoomCode(roomCode);
  if (!uid || !cleanCode || cleanCode === 'UMUM' || cleanCode === 'DEFAULT') {
    return false;
  }
  const safeCount = Math.max(1, Math.min(250, Math.floor(Number(questionCount) || 1)));
  try {
    const roomRef = doc(db, 'rooms', cleanCode);
    const roomSnap = await getDoc(roomRef);
    if (!roomSnap.exists()) return false;
    const existing = roomSnap.data() as OwnedRoom;
    await setDoc(
      roomRef,
      stripUndefined({
        ...existing,
        questionCount: safeCount,
        updatedAt: Date.now(),
      })
    );
    return true;
  } catch {
    return false;
  }
}

function toAuthProfile(
  user: User,
  isAdmin: boolean,
  stored?: Partial<{
    displayName: string;
    bio: string;
    institution: string;
    defaultAvatarId: string;
    lastRoomCode: string;
    badges: UserBadgeRecord[];
    lifetimeStats: UserLifetimeStats;
  }> | null
): AuthUserProfile {
  if (user.isAnonymous) {
    return {
      uid: user.uid,
      email: '',
      displayName: 'Tamu Cloud',
      photoURL: '',
      emailVerified: false,
      isAnonymous: true,
      isAdmin: false,
    };
  }
  const fallbackName = (user.displayName || user.email?.split('@')[0] || 'Peserta').slice(0, 80);
  return {
    uid: user.uid,
    email: (user.email || '').slice(0, 254),
    displayName: (stored?.displayName?.trim() || fallbackName).slice(0, 80),
    photoURL: (user.photoURL || '').slice(0, 512),
    bio: stored?.bio ? String(stored.bio).slice(0, 160) : undefined,
    institution: stored?.institution ? String(stored.institution).slice(0, 80) : undefined,
    defaultAvatarId: stored?.defaultAvatarId ? String(stored.defaultAvatarId).slice(0, 32) : undefined,
    lastRoomCode: stored?.lastRoomCode ? String(stored.lastRoomCode).slice(0, 20) : undefined,
    badges: Array.isArray(stored?.badges) ? stored.badges.slice(0, 32) : undefined,
    lifetimeStats: stored?.lifetimeStats ? stored.lifetimeStats : undefined,
    emailVerified: Boolean(user.emailVerified),
    isAnonymous: false,
    isAdmin,
  };
}

async function fetchStoredUserProfileDoc(uid: string): Promise<Record<string, unknown> | null> {
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (snap.exists()) {
      return snap.data() as Record<string, unknown>;
    }
  } catch {
    // fallback safely
  }
  return null;
}

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

export async function upsertUserProfileToCloud(
  profile: AuthUserProfile,
  lastRoomCode?: string
): Promise<boolean> {
  if (
    !isVerifiedFirebaseUser(auth.currentUser) ||
    auth.currentUser.uid !== profile.uid ||
    !profile.email ||
    profile.email.trim().length < 3
  ) {
    return false;
  }
  const path = `users/${profile.uid}`;
  const payload = stripUndefined({
    uid: profile.uid.slice(0, 128),
    email: profile.email.slice(0, 254),
    displayName: (profile.displayName || 'Peserta').slice(0, 80),
    photoURL: profile.photoURL ? profile.photoURL.slice(0, 512) : undefined,
    bio: profile.bio !== undefined ? profile.bio.slice(0, 160) : undefined,
    institution: profile.institution !== undefined ? profile.institution.slice(0, 80) : undefined,
    defaultAvatarId: profile.defaultAvatarId ? profile.defaultAvatarId.slice(0, 32) : undefined,
    role: profile.isAdmin ? 'admin' : 'player',
    badges: Array.isArray(profile.badges) ? profile.badges.slice(0, 32) : undefined,
    lifetimeStats: profile.lifetimeStats ? profile.lifetimeStats : undefined,
    lastRoomCode:
      lastRoomCode !== undefined
        ? lastRoomCode.slice(0, 20)
        : profile.lastRoomCode
          ? profile.lastRoomCode.slice(0, 20)
          : undefined,
    updatedAt: new Date().toISOString().slice(0, 64),
  });
  try {
    await setDoc(doc(db, 'users', profile.uid), payload, { merge: true });
    return true;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // Non-fatal fallback for offline preview
    }
    return false;
  }
}

export async function saveUserProgressionToCloud(
  profile: AuthUserProfile,
  badges: UserBadgeRecord[],
  lifetimeStats: UserLifetimeStats
): Promise<boolean> {
  return upsertUserProfileToCloud({
    ...profile,
    badges,
    lifetimeStats,
  });
}

export function subscribeAuthState(
  onAuthChange: (user: AuthUserProfile | null, ready: boolean) => void
): () => void {
  return onAuthStateChanged(auth, async (firebaseUser) => {
    if (!firebaseUser) {
      onAuthChange(null, true);
      return;
    }
    if (firebaseUser.isAnonymous) {
      onAuthChange(toAuthProfile(firebaseUser, false, null), true);
      return;
    }
    if (!isVerifiedFirebaseUser(firebaseUser)) {
      // Clear leftover unverified sessions so guest mode stays local
      void signOut(auth).catch(() => {});
      onAuthChange(null, true);
      return;
    }
    const [isAdmin, stored] = await Promise.all([
      resolveAdminRole(firebaseUser),
      fetchStoredUserProfileDoc(firebaseUser.uid),
    ]);
    const profile = toAuthProfile(firebaseUser, isAdmin, stored as Partial<AuthUserProfile> | null);
    onAuthChange(profile, true);
    if (shouldUpsertUserProfileOnAuth(profile, stored)) {
      void upsertUserProfileToCloud(profile);
    }
  });
}

export function mapAuthErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Jendela login Google ditutup sebelum selesai.';
    case 'auth/popup-blocked':
      return 'Popup login diblokir oleh browser. Izinkan popup untuk melanjutkan login Gmail.';
    case 'auth/unauthorized-domain': {
      const host =
        typeof window !== 'undefined' && window.location?.hostname
          ? window.location.hostname
          : '';
      return host
        ? `Domain "${host}" belum terdaftar di Firebase Authorized Domains (project ${FIREBASE_CONFIG.projectId} → Authentication → Settings → Authorized domains). Tambahkan domain ini di Firebase Console atau gunakan "Masuk sebagai Tamu (Cloud)".`
        : `Domain aplikasi belum terdaftar di Firebase Authorized Domains (project ${FIREBASE_CONFIG.projectId}).`;
    }
    case 'auth/email-not-verified':
      return 'Gunakan akun Gmail yang sudah terverifikasi untuk masuk ke Cloud.';
    case 'auth/operation-not-allowed':
    case 'auth/admin-restricted-operation':
      return 'Login Tamu Cloud (Anonymous) belum diaktifkan di Firebase Console project ini. Aktifkan Anonymous di Authentication → Sign-in method, atau lanjutkan lewat Mode Lokal.';
    case 'auth/network-request-failed':
      return 'Koneksi internet bermasalah. Periksa jaringan lalu coba lagi.';
    default:
      return 'Login Cloud belum berhasil. Silakan coba lagi atau gunakan Mode Lokal.';
  }
}

export async function signInAnonymouslyCloud(): Promise<AuthUserProfile> {
  const cred = await signInAnonymously(auth);
  return toAuthProfile(cred.user, false, null);
}

export async function signInWithGooglePopup(
  currentRoomCode?: string
): Promise<AuthUserProfile> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  if (!isVerifiedFirebaseUser(cred.user)) {
    await signOut(auth).catch(() => {});
    throw { code: 'auth/email-not-verified' };
  }
  const [isAdmin, stored] = await Promise.all([
    resolveAdminRole(cred.user),
    fetchStoredUserProfileDoc(cred.user.uid),
  ]);
  const profile = toAuthProfile(cred.user, isAdmin, stored as Partial<AuthUserProfile> | null);
  await upsertUserProfileToCloud(profile, currentRoomCode);
  return profile;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export interface FirebaseCallbacks {
  deviceId: string;
  roomCode: string;
  isAuthenticated: boolean;
  onStatusChange: (status: CloudStatus, label: string) => void;
  onLeaderboardUpdate: (records: PlayerRecord[], foundSelf: PlayerRecord | null) => void;
  onQuestionsUpdate: (questions: Question[]) => void;
  onSessionUpdate: (session: SessionState) => void;
  onSettingsUpdate: (settings: QuizSettings) => void;
  onWaitingPlayersUpdate?: (players: WaitingPlayer[]) => void;
  onActivePlayersUpdate?: (players: ActivePlayer[]) => void;
  onIncomingSabotage?: (event: SabotageEvent) => void;
  onBossStateUpdate?: (boss: BossRaidState | null) => void;
  onLiveReactionsUpdate?: (events: LiveReactionEvent[]) => void;
  includePresence?: boolean;
  includeBoss?: boolean;
  includeSabotage?: boolean;
  includeReactions?: boolean;
}

export function initFirebaseSync(callbacks: FirebaseCallbacks): () => void {
  const unsubscribers: (() => void)[] = [];

  const appId = getRoomFirebaseAppId(callbacks.roomCode);
  currentAppId = appId;
  cachedSessionHostUid = undefined;

  if (!callbacks.isAuthenticated || !isCloudParticipantFirebaseUser(auth.currentUser)) {
    callbacks.onStatusChange('connecting', 'Mode Lokal / Tamu');
    return () => {};
  }

  const basePath = `artifacts/${appId}/public/data`;
  const baseSegments = ['artifacts', appId, 'public', 'data'] as const;

  const logListenerError = (error: unknown, op: OperationType, path: string) => {
    try {
      handleFirestoreError(error, op, path);
    } catch {
      callbacks.onStatusChange('error', 'Cek Rules Firestore!');
    }
  };

  // 1. Leaderboard Real-Time
  const lbCol = collection(db, ...baseSegments, 'leaderboard');
  unsubscribers.push(
    onSnapshot(
      lbCol,
      (snapshot) => {
        callbacks.onStatusChange('connected', 'Cloud Terhubung');
        const list: PlayerRecord[] = [];
        let foundSelf: PlayerRecord | null = null;
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as PlayerRecord;
          list.push(data);
          if (data.deviceId === callbacks.deviceId) {
            foundSelf = data;
          }
        });
        callbacks.onLeaderboardUpdate(list, foundSelf);
      },
      (error) => {
        logListenerError(error, OperationType.LIST, `${basePath}/leaderboard`);
      }
    )
  );

  // 2. Bank Soal CRUD Real-Time
  const configDocRef = doc(db, ...baseSegments, 'config', 'questions_v2');
  unsubscribers.push(
    onSnapshot(
      configDocRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (Array.isArray(data.items) && data.items.length > 0) {
            callbacks.onQuestionsUpdate(data.items as Question[]);
          }
        }
      },
      (error) => {
        logListenerError(error, OperationType.GET, `${basePath}/config/questions_v2`);
      }
    )
  );

  // 3. Status Sesi Live / Bebas
  const sessionDocRef = doc(db, ...baseSegments, 'config', 'session');
  unsubscribers.push(
    onSnapshot(
      sessionDocRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const s = docSnap.data() as SessionState;
          if (s.hostUid) cachedSessionHostUid = s.hostUid;
          if (s && s.mode) {
            callbacks.onSessionUpdate(s);
          }
        } else {
          cachedSessionHostUid = undefined;
          callbacks.onSessionUpdate({
            mode: 'unconfigured',
            runId: 'default',
            updatedAt: 0,
          });
        }
      },
      (error) => {
        logListenerError(error, OperationType.GET, `${basePath}/config/session`);
      }
    )
  );

  // 4. Pengaturan Kuis & PIN Real-Time
  const settingsDocRef = doc(db, ...baseSegments, 'config', 'settings');
  unsubscribers.push(
    onSnapshot(
      settingsDocRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const cfg = docSnap.data() as QuizSettings;
          if (cfg && typeof cfg === 'object') {
            callbacks.onSettingsUpdate(cfg);
          }
        }
      },
      (error) => {
        logListenerError(error, OperationType.GET, `${basePath}/config/settings`);
      }
    )
  );

  // 5. Ruang Tunggu & Pemain Aktif Real-Time (optional when gated separately)
  if (
    callbacks.includePresence !== false &&
    callbacks.onWaitingPlayersUpdate &&
    callbacks.onActivePlayersUpdate
  ) {
    unsubscribers.push(
      subscribeRoomPresenceCloud(
        callbacks.roomCode,
        callbacks.isAuthenticated,
        {
          onWaitingPlayersUpdate: callbacks.onWaitingPlayersUpdate,
          onActivePlayersUpdate: callbacks.onActivePlayersUpdate,
        }
      )
    );
  }

  // 7. Sabotase / Debuff Real-Time (optional when gated separately)
  if (callbacks.includeSabotage !== false && callbacks.onIncomingSabotage) {
    unsubscribers.push(
      subscribeRoomSabotageCloud(
        callbacks.roomCode,
        callbacks.deviceId,
        callbacks.isAuthenticated,
        callbacks.onIncomingSabotage
      )
    );
  }

  // 8. Boss Raid Shared HP State (optional when gated separately)
  if (callbacks.includeBoss !== false && callbacks.onBossStateUpdate) {
    unsubscribers.push(
      subscribeRoomBossCloud(
        callbacks.roomCode,
        callbacks.isAuthenticated,
        callbacks.onBossStateUpdate
      )
    );
  }

  // 9. Live Cheers & Reactions Feed (optional when gated separately)
  if (callbacks.includeReactions !== false && callbacks.onLiveReactionsUpdate) {
    unsubscribers.push(
      subscribeRoomReactionsCloud(
        callbacks.roomCode,
        callbacks.isAuthenticated,
        callbacks.onLiveReactionsUpdate
      )
    );
  }

  return () => {
    unsubscribers.forEach((unsub) => {
      try {
        unsub();
      } catch {
        // ignore
      }
    });
  };
}

export function subscribeRoomPresenceCloud(
  roomCode: string,
  isAuthenticated: boolean,
  handlers: {
    onWaitingPlayersUpdate: (players: WaitingPlayer[]) => void;
    onActivePlayersUpdate: (players: ActivePlayer[]) => void;
  }
): () => void {
  if (!isAuthenticated || !isCloudParticipantFirebaseUser(auth.currentUser)) {
    return () => {};
  }
  const appId = getRoomFirebaseAppId(roomCode);
  const basePath = `artifacts/${appId}/public/data`;
  const baseSegments = ['artifacts', appId, 'public', 'data'] as const;
  const unsubs: (() => void)[] = [];

  const waitCol = collection(db, ...baseSegments, 'waiting_room');
  unsubs.push(
    onSnapshot(
      waitCol,
      (snapshot) => {
        const wList: WaitingPlayer[] = [];
        snapshot.forEach((d) => wList.push(d.data() as WaitingPlayer));
        wList.sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
        handlers.onWaitingPlayersUpdate(wList);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, `${basePath}/waiting_room`);
        } catch {
          // ignore
        }
      }
    )
  );

  const activeCol = collection(db, ...baseSegments, 'active_players');
  unsubs.push(
    onSnapshot(
      activeCol,
      (snapshot) => {
        const aList: ActivePlayer[] = [];
        snapshot.forEach((d) => aList.push(d.data() as ActivePlayer));
        handlers.onActivePlayersUpdate(aList);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, `${basePath}/active_players`);
        } catch {
          // ignore
        }
      }
    )
  );

  return () => {
    unsubs.forEach((fn) => {
      try {
        fn();
      } catch {
        // ignore
      }
    });
  };
}

export function subscribeRoomBossCloud(
  roomCode: string,
  isAuthenticated: boolean,
  onBossStateUpdate: (boss: BossRaidState | null) => void
): () => void {
  if (!isAuthenticated || !isCloudParticipantFirebaseUser(auth.currentUser)) {
    return () => {};
  }
  const appId = getRoomFirebaseAppId(roomCode);
  const basePath = `artifacts/${appId}/public/data`;
  const bossDocRef = doc(db, 'artifacts', appId, 'public', 'data', 'config', 'boss_state');
  return onSnapshot(
    bossDocRef,
    (docSnap) => {
      onBossStateUpdate(docSnap.exists() ? (docSnap.data() as BossRaidState) : null);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, `${basePath}/config/boss_state`);
      } catch {
        // ignore
      }
    }
  );
}

export function subscribeRoomSabotageCloud(
  roomCode: string,
  deviceId: string,
  isAuthenticated: boolean,
  onIncomingSabotage: (event: SabotageEvent) => void
): () => void {
  if (!isAuthenticated || !deviceId || !isCloudParticipantFirebaseUser(auth.currentUser)) {
    return () => {};
  }
  let lastHandledSabotageTs = 0;
  const appId = getRoomFirebaseAppId(roomCode);
  const basePath = `artifacts/${appId}/public/data`;
  const sabotageDocRef = doc(db, 'artifacts', appId, 'public', 'data', 'sabotage', deviceId);
  return onSnapshot(
    sabotageDocRef,
    (docSnap) => {
      if (docSnap.exists()) {
        const sData = docSnap.data() as SabotageEvent;
        if (
          sData &&
          sData.createdAt &&
          sData.createdAt > lastHandledSabotageTs &&
          Date.now() - sData.createdAt < 20000
        ) {
          lastHandledSabotageTs = sData.createdAt;
          onIncomingSabotage(sData);
        }
      }
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, `${basePath}/sabotage/${deviceId}`);
      } catch {
        // ignore
      }
    }
  );
}

export function subscribeRoomReactionsCloud(
  roomCode: string,
  isAuthenticated: boolean,
  onLiveReactionsUpdate: (events: LiveReactionEvent[]) => void
): () => void {
  if (!isAuthenticated || !isCloudParticipantFirebaseUser(auth.currentUser)) {
    return () => {};
  }
  const appId = getRoomFirebaseAppId(roomCode);
  const basePath = `artifacts/${appId}/public/data`;
  const reactCol = collection(db, 'artifacts', appId, 'public', 'data', 'live_reactions');
  return onSnapshot(
    reactCol,
    (snapshot) => {
      const cutoff = Date.now() - 16_000;
      const items: LiveReactionEvent[] = [];
      snapshot.forEach((d) => {
        const ev = d.data() as LiveReactionEvent;
        if (ev && ev.createdAt && ev.createdAt >= cutoff) {
          items.push(ev);
        }
      });
      items.sort((a, b) => a.createdAt - b.createdAt);
      onLiveReactionsUpdate(items.slice(-18));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, `${basePath}/live_reactions`);
      } catch {
        // ignore
      }
    }
  );
}

function getAuthenticatedUid(): string | null {
  const user = auth.currentUser;
  if (!isVerifiedFirebaseUser(user)) return null;
  return user.uid;
}

function getCloudParticipantUid(): string | null {
  const user = auth.currentUser;
  if (!isCloudParticipantFirebaseUser(user)) return null;
  return user.uid;
}

export async function saveSessionStateToCloud(payload: SessionState): Promise<void> {
  const uid = getAuthenticatedUid();
  if (!uid) return;
  const path = `artifacts/${currentAppId}/public/data/config/session`;
  const hostUid = payload.hostUid || cachedSessionHostUid || uid;
  cachedSessionHostUid = hostUid;
  try {
    const ref = doc(db, 'artifacts', currentAppId, 'public', 'data', 'config', 'session');
    await setDoc(
      ref,
      stripUndefined({
        ...payload,
        runId: (payload.runId || 'default').slice(0, 64),
        hostUid: hostUid.slice(0, 128),
      })
    );
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // ignore network/permission failure in non-critical background call
    }
  }
}

export async function saveQuizSettingsToCloud(settings: QuizSettings): Promise<void> {
  const uid = getAuthenticatedUid();
  if (!uid) return;
  const path = `artifacts/${currentAppId}/public/data/config/settings`;
  try {
    const ref = doc(db, 'artifacts', currentAppId, 'public', 'data', 'config', 'settings');
    await setDoc(
      ref,
      stripUndefined({
        ...settings,
        adminPin: (settings.adminPin || '6767').slice(0, 20),
        updatedAt: Date.now(),
      })
    );
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // ignore
    }
  }
}

export async function joinWaitingRoomCloud(player: WaitingPlayer): Promise<void> {
  const uid = getCloudParticipantUid();
  if (!uid || !player.deviceId) return;
  const path = `artifacts/${currentAppId}/public/data/waiting_room/${player.deviceId}`;
  try {
    const ref = doc(
      db,
      'artifacts',
      currentAppId,
      'public',
      'data',
      'waiting_room',
      player.deviceId
    );
    await setDoc(
      ref,
      stripUndefined({
        ...player,
        deviceId: player.deviceId.slice(0, 128),
        ownerUid: uid.slice(0, 128),
        name: (player.name || 'Peserta').slice(0, 40),
        teamName: player.teamName ? player.teamName.slice(0, 40) : undefined,
        avatarId: player.avatarId ? player.avatarId.slice(0, 32) : undefined,
        reaction: player.reaction ? player.reaction.slice(0, 32) : undefined,
      })
    );
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // ignore
    }
  }
}

export async function leaveWaitingRoomCloud(deviceId: string): Promise<void> {
  const uid = getCloudParticipantUid();
  if (!uid || !deviceId) return;
  const path = `artifacts/${currentAppId}/public/data/waiting_room/${deviceId}`;
  try {
    const ref = doc(
      db,
      'artifacts',
      currentAppId,
      'public',
      'data',
      'waiting_room',
      deviceId
    );
    await deleteDoc(ref);
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.DELETE, path);
    } catch {
      // ignore
    }
  }
}

export async function upsertActivePlayerCloud(player: ActivePlayer): Promise<void> {
  const uid = getCloudParticipantUid();
  if (!uid || !player.deviceId) return;
  const path = `artifacts/${currentAppId}/public/data/active_players/${player.deviceId}`;
  try {
    const ref = doc(
      db,
      'artifacts',
      currentAppId,
      'public',
      'data',
      'active_players',
      player.deviceId
    );
    await setDoc(
      ref,
      stripUndefined({
        ...player,
        deviceId: player.deviceId.slice(0, 128),
        ownerUid: uid.slice(0, 128),
        name: (player.name || 'Peserta').slice(0, 40),
        teamName: player.teamName ? player.teamName.slice(0, 40) : undefined,
        avatarId: player.avatarId ? player.avatarId.slice(0, 32) : undefined,
      })
    );
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // ignore
    }
  }
}

export async function unregisterActivePlayerCloud(deviceId: string): Promise<void> {
  const uid = getCloudParticipantUid();
  if (!uid || !deviceId) return;
  const path = `artifacts/${currentAppId}/public/data/active_players/${deviceId}`;
  try {
    const ref = doc(
      db,
      'artifacts',
      currentAppId,
      'public',
      'data',
      'active_players',
      deviceId
    );
    await deleteDoc(ref);
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.DELETE, path);
    } catch {
      // ignore
    }
  }
}

export async function clearActiveSessionPlayersCloud(): Promise<void> {
  const uid = getAuthenticatedUid();
  if (!uid) return;
  const basePath = `artifacts/${currentAppId}/public/data`;
  try {
    const activeCol = collection(
      db,
      'artifacts',
      currentAppId,
      'public',
      'data',
      'active_players'
    );
    const waitCol = collection(
      db,
      'artifacts',
      currentAppId,
      'public',
      'data',
      'waiting_room'
    );
    const [snapA, snapW] = await Promise.all([getDocs(activeCol), getDocs(waitCol)]);
    const dels: Promise<void>[] = [];
    snapA.forEach((d) => dels.push(deleteDoc(d.ref)));
    snapW.forEach((d) => dels.push(deleteDoc(d.ref)));
    await Promise.all(dels);
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.DELETE, `${basePath}/active_players`);
    } catch {
      // ignore
    }
  }
}

export async function saveScoreToCloud(record: PlayerRecord): Promise<boolean> {
  const uid = getCloudParticipantUid();
  if (!uid || !record.deviceId) return false;
  const path = `artifacts/${currentAppId}/public/data/leaderboard/${record.deviceId}`;
  try {
    const ref = doc(
      db,
      'artifacts',
      currentAppId,
      'public',
      'data',
      'leaderboard',
      record.deviceId
    );
    await setDoc(
      ref,
      stripUndefined({
        ...record,
        id: (record.id || record.deviceId).slice(0, 128),
        deviceId: record.deviceId.slice(0, 128),
        ownerUid: uid.slice(0, 128),
        name: (record.name || 'Peserta').slice(0, 40),
        teamName: record.teamName ? record.teamName.slice(0, 40) : undefined,
        avatarId: record.avatarId ? record.avatarId.slice(0, 32) : undefined,
        history: Array.isArray(record.history) ? record.history.slice(0, 250) : [],
        completedAt: (record.completedAt || new Date().toISOString()).slice(0, 64),
      })
    );
    return true;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // ignore
    }
    return false;
  }
}

export async function fetchCloudLeaderboardOnce(): Promise<PlayerRecord[] | null> {
  const uid = getCloudParticipantUid();
  if (!uid) return null;
  const path = `artifacts/${currentAppId}/public/data/leaderboard`;
  try {
    const lbCol = collection(
      db,
      'artifacts',
      currentAppId,
      'public',
      'data',
      'leaderboard'
    );
    const snap = await getDocs(lbCol);
    const list: PlayerRecord[] = [];
    snap.forEach((d) => list.push(d.data() as PlayerRecord));
    return list;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.LIST, path);
    } catch {
      // ignore
    }
    return null;
  }
}

export async function saveQuestionsToCloud(questions: Question[]): Promise<boolean> {
  const uid = getAuthenticatedUid();
  if (!uid) return false;
  const path = `artifacts/${currentAppId}/public/data/config/questions_v2`;
  try {
    const ref = doc(
      db,
      'artifacts',
      currentAppId,
      'public',
      'data',
      'config',
      'questions_v2'
    );
    await setDoc(
      ref,
      stripUndefined({
        items: questions.slice(0, 250),
        updatedAt: new Date().toISOString().slice(0, 64),
      })
    );
    return true;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // ignore
    }
    return false;
  }
}

export async function sendSabotageToCloud(payload: SabotageEvent): Promise<void> {
  const uid = getCloudParticipantUid();
  if (!uid || !payload.targetDeviceId) return;
  const path = `artifacts/${currentAppId}/public/data/sabotage/${payload.targetDeviceId}`;
  try {
    const ref = doc(
      db,
      'artifacts',
      currentAppId,
      'public',
      'data',
      'sabotage',
      payload.targetDeviceId
    );
    await setDoc(
      ref,
      stripUndefined({
        ...payload,
        targetDeviceId: payload.targetDeviceId.slice(0, 128),
        targetName: (payload.targetName || 'Pemain').slice(0, 40),
        attackerDeviceId: payload.attackerDeviceId.slice(0, 128),
        attackerUid: uid.slice(0, 128),
        attackerName: (payload.attackerName || 'Pemain').slice(0, 40),
      })
    );
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // ignore
    }
  }
}

export async function deleteSingleParticipantFromCloud(
  targetDeviceId: string
): Promise<void> {
  const uid = getAuthenticatedUid();
  if (!uid || !targetDeviceId) return;
  const path = `artifacts/${currentAppId}/public/data/leaderboard/${targetDeviceId}`;
  try {
    const ref = doc(
      db,
      'artifacts',
      currentAppId,
      'public',
      'data',
      'leaderboard',
      targetDeviceId
    );
    await deleteDoc(ref);
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.DELETE, path);
    } catch {
      // ignore
    }
  }
}

export async function resetCloudLeaderboard(): Promise<void> {
  const uid = getAuthenticatedUid();
  if (!uid) return;
  const path = `artifacts/${currentAppId}/public/data/leaderboard`;
  try {
    const lbCol = collection(
      db,
      'artifacts',
      currentAppId,
      'public',
      'data',
      'leaderboard'
    );
    const snap = await getDocs(lbCol);
    const dels: Promise<void>[] = [];
    snap.forEach((d) => dels.push(deleteDoc(d.ref)));
    await Promise.all(dels);
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.DELETE, path);
    } catch {
      // ignore
    }
  }
}

export function subscribeCompletedClassesCloud(
  isAuthenticated: boolean,
  onUpdate: (items: CompletedClassSummary[]) => void
): () => void {
  if (!isAuthenticated || !isCloudParticipantFirebaseUser(auth.currentUser)) {
    return () => {};
  }
  const path = `artifacts/${DEFAULT_FIREBASE_APP_ID}/public/data/class_gallery`;
  let unsub: (() => void) | null = null;
  try {
    const colRef = collection(
      db,
      'artifacts',
      DEFAULT_FIREBASE_APP_ID,
      'public',
      'data',
      'class_gallery'
    );
    const q = query(colRef, orderBy('finishedAt', 'desc'), limit(24));
    unsub = onSnapshot(
      q,
      (snap) => {
        const items: CompletedClassSummary[] = [];
        snap.forEach((d) => {
          const data = d.data() as CompletedClassSummary;
          if (data && data.id) items.push(data);
        });
        items.sort((a, b) => (b.finishedAt || 0) - (a.finishedAt || 0));
        onUpdate(items);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch {
          // ignore gallery permission/network issue
        }
      }
    );
  } catch {
    // ignore
  }
  return () => {
    if (unsub) {
      try {
        unsub();
      } catch {
        // ignore
      }
    }
  };
}

export async function saveCompletedClassToCloud(
  summary: CompletedClassSummary
): Promise<void> {
  const uid = getAuthenticatedUid();
  if (!uid || !summary.id) return;
  const path = `artifacts/${DEFAULT_FIREBASE_APP_ID}/public/data/class_gallery/${summary.id}`;
  try {
    const ref = doc(
      db,
      'artifacts',
      DEFAULT_FIREBASE_APP_ID,
      'public',
      'data',
      'class_gallery',
      summary.id
    );
    await setDoc(
      ref,
      stripUndefined({
        ...summary,
        id: summary.id.slice(0, 128),
        hostUid: uid.slice(0, 128),
        roomCode: (summary.roomCode || '').slice(0, 20),
        displayRoom: (summary.displayRoom || 'UMUM').slice(0, 32),
        runId: (summary.runId || 'default').slice(0, 64),
        topPlayerName: (summary.topPlayerName || '-').slice(0, 40),
        topPlayers: Array.isArray(summary.topPlayers)
          ? summary.topPlayers.slice(0, 10)
          : [],
      })
    );
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // ignore
    }
  }
}

export async function deleteCompletedClassFromCloud(id: string): Promise<void> {
  const uid = getAuthenticatedUid();
  if (!uid || !id) return;
  const path = `artifacts/${DEFAULT_FIREBASE_APP_ID}/public/data/class_gallery/${id}`;
  try {
    const ref = doc(
      db,
      'artifacts',
      DEFAULT_FIREBASE_APP_ID,
      'public',
      'data',
      'class_gallery',
      id
    );
    await deleteDoc(ref);
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.DELETE, path);
    } catch {
      // ignore
    }
  }
}

// ---------------------------------------------------------------------------
// Per-Account Classroom Registry CRUD (/rooms/{roomCode})
// ---------------------------------------------------------------------------

export function subscribeOwnedRoomsCloud(
  uid: string | undefined,
  onUpdate: (rooms: OwnedRoom[]) => void
): () => void {
  const authedUid = getAuthenticatedUid();
  if (!uid || !authedUid || authedUid !== uid) {
    onUpdate([]);
    return () => {};
  }
  const path = 'rooms';
  try {
    const q = query(collection(db, 'rooms'), where('hostUid', '==', uid), limit(30));
    return onSnapshot(
      q,
      (snap) => {
        const list: OwnedRoom[] = [];
        snap.forEach((d) => {
          const data = d.data() as OwnedRoom;
          if (data && data.roomCode) list.push(data);
        });
        list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        onUpdate(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch {
          // ignore permission error on offline preview
        }
      }
    );
  } catch {
    return () => {};
  }
}

export async function fetchRoomMetaOnce(roomCode: string): Promise<OwnedRoom | null> {
  const uid = getCloudParticipantUid();
  const clean = sanitizeRoomCode(roomCode);
  if (!uid || !clean || clean === 'UMUM' || clean === 'DEFAULT' || clean.length < 2) {
    return null;
  }
  try {
    const snap = await getDoc(doc(db, 'rooms', clean));
    return snap.exists() ? (snap.data() as OwnedRoom) : null;
  } catch {
    return null;
  }
}

export interface RoomPracticeBundle {
  roomCode: string;
  displayRoom: string;
  title: string;
  themeColor?: string;
  gameplayMode: GameplayMode;
  questions: Question[];
  source: 'cloud' | 'default';
}

export async function fetchRoomPracticeDataOnce(
  rawRoomCode: string
): Promise<RoomPracticeBundle> {
  const cleanRaw = sanitizeRoomCode(rawRoomCode || '');
  const isPublic = !cleanRaw || cleanRaw === 'UMUM' || cleanRaw === 'DEFAULT';
  const normalizedCode = isPublic ? '' : cleanRaw;
  const appId = isPublic
    ? DEFAULT_FIREBASE_APP_ID
    : getRoomFirebaseAppId(normalizedCode);

  const fallbackResult: RoomPracticeBundle = {
    roomCode: normalizedCode,
    displayRoom: normalizedCode ? `#${normalizedCode}` : '#UMUM',
    title: normalizedCode ? `Kelas #${normalizedCode}` : 'Ruang Publik Nusantara',
    gameplayMode: 'classic',
    questions: DEFAULT_QUESTIONS,
    source: 'default',
  };

  const uid = getCloudParticipantUid();
  if (!uid) {
    return fallbackResult;
  }

  try {
    const [roomSnap, qSnap] = await Promise.all([
      isPublic ? Promise.resolve(null) : getDoc(doc(db, 'rooms', normalizedCode)),
      getDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'config', 'questions_v2')
      ),
    ]);

    const roomMeta =
      roomSnap && roomSnap.exists() ? (roomSnap.data() as OwnedRoom) : null;
    const rawQData = qSnap.exists() ? (qSnap.data() as { items?: Question[] }) : null;
    const cloudItems =
      rawQData && Array.isArray(rawQData.items) && rawQData.items.length > 0
        ? rawQData.items
        : null;

    return {
      roomCode: normalizedCode,
      displayRoom: normalizedCode ? `#${normalizedCode}` : '#UMUM',
      title:
        roomMeta?.title ||
        (normalizedCode ? `Kelas #${normalizedCode}` : 'Ruang Publik Nusantara'),
      themeColor: roomMeta?.themeColor,
      gameplayMode: normalizeGameplayMode(roomMeta?.gameplayMode),
      questions: cloudItems || DEFAULT_QUESTIONS,
      source: cloudItems || roomMeta ? 'cloud' : 'default',
    };
  } catch {
    return fallbackResult;
  }
}

export async function fetchRoomsSessionStatesOnce(
  roomCodes: string[]
): Promise<Record<string, SessionState>> {
  const uid = getCloudParticipantUid();
  if (!uid || !Array.isArray(roomCodes) || roomCodes.length === 0) {
    return {};
  }
  const uniqueCodes = Array.from(
    new Set(
      roomCodes
        .map((c) => sanitizeRoomCode(c))
        .filter((c) => Boolean(c) && c !== 'UMUM' && c !== 'DEFAULT')
    )
  ).slice(0, 40);

  if (uniqueCodes.length === 0) return {};

  const results = await Promise.allSettled(
    uniqueCodes.map(async (clean) => {
      const appId = getRoomFirebaseAppId(clean);
      const snap = await getDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'config', 'session')
      );
      return {
        clean,
        session: snap.exists() ? (snap.data() as SessionState) : null,
      };
    })
  );

  const map: Record<string, SessionState> = {};
  for (const res of results) {
    if (res.status === 'fulfilled' && res.value.session) {
      map[res.value.clean] = res.value.session;
    }
  }
  return map;
}

export async function fetchPublicUmumSessionOnce(): Promise<SessionState | null> {
  const uid = getCloudParticipantUid();
  if (!uid) return null;
  try {
    const snap = await getDoc(
      doc(
        db,
        'artifacts',
        DEFAULT_FIREBASE_APP_ID,
        'public',
        'data',
        'config',
        'session'
      )
    );
    return snap.exists() ? (snap.data() as SessionState) : null;
  } catch {
    return null;
  }
}

export async function saveSessionStateForRoomCloud(
  targetRoomCode: string,
  payload: SessionState
): Promise<boolean> {
  const uid = getAuthenticatedUid();
  if (!uid) return false;
  const clean = sanitizeRoomCode(targetRoomCode);
  const appId =
    !clean || clean === 'UMUM' || clean === 'DEFAULT'
      ? DEFAULT_FIREBASE_APP_ID
      : getRoomFirebaseAppId(clean);
  const path = `artifacts/${appId}/public/data/config/session`;
  const hostUid = payload.hostUid || uid;
  try {
    await setDoc(
      doc(db, 'artifacts', appId, 'public', 'data', 'config', 'session'),
      stripUndefined({
        ...payload,
        runId: (payload.runId || 'default').slice(0, 64),
        hostUid: hostUid.slice(0, 128),
      })
    );
    return true;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // ignore non-critical error
    }
    return false;
  }
}

export async function checkRoomAvailabilityCloud(rawRoomCode: string): Promise<{
  cleanCode: string;
  available: boolean;
  reason?: string;
}> {
  const uid = getAuthenticatedUid();
  const clean = sanitizeRoomCode(rawRoomCode);
  if (!clean || clean.length < 2) {
    return {
      cleanCode: clean,
      available: false,
      reason: 'Kode kelas minimal 2 karakter (huruf/angka, tanpa spasi).',
    };
  }
  if (clean === 'UMUM' || clean === 'DEFAULT') {
    return {
      cleanCode: clean,
      available: false,
      reason: 'Kode UMUM dan DEFAULT adalah ruang publik bawaan.',
    };
  }
  if (!uid) {
    return {
      cleanCode: clean,
      available: false,
      reason: 'Silakan masuk dengan akun Gmail terverifikasi.',
    };
  }
  try {
    const roomSnap = await getDoc(doc(db, 'rooms', clean));
    if (roomSnap.exists()) {
      const existing = roomSnap.data() as OwnedRoom;
      if (existing.hostUid === uid) {
        return {
          cleanCode: clean,
          available: false,
          reason: `Kode #${clean} sudah terdaftar di daftar kelas Anda.`,
        };
      }
      return {
        cleanCode: clean,
        available: false,
        reason: `Kode #${clean} sudah digunakan oleh ${existing.hostName || 'pembuat lain'}.`,
      };
    }

    const appId = getRoomFirebaseAppId(clean);
    const sessionSnap = await getDoc(
      doc(db, 'artifacts', appId, 'public', 'data', 'config', 'session')
    );
    if (sessionSnap.exists()) {
      const sess = sessionSnap.data() as SessionState;
      if (sess.hostUid && sess.hostUid !== uid) {
        return {
          cleanCode: clean,
          available: false,
          reason: `Ruang #${clean} sudah memiliki penyelenggara aktif.`,
        };
      }
    }
    return { cleanCode: clean, available: true };
  } catch {
    return {
      cleanCode: clean,
      available: false,
      reason: 'Gagal memeriksa ketersediaan kode kelas.',
    };
  }
}

export interface CreateOwnedRoomParams {
  roomCode: string;
  title: string;
  description?: string;
  gameplayMode: GameplayMode;
  themeColor?: string;
  quizDurationMinutes?: number;
  hostName: string;
  initialQuestions?: Question[];
}

export async function createOwnedRoomCloud(
  params: CreateOwnedRoomParams
): Promise<{ ok: boolean; room?: OwnedRoom; error?: string }> {
  const uid = getAuthenticatedUid();
  if (!uid) {
    return { ok: false, error: 'Login dengan akun Gmail terlebih dahulu.' };
  }
  const avail = await checkRoomAvailabilityCloud(params.roomCode);
  if (!avail.available) {
    return { ok: false, error: avail.reason || 'Kode kelas tidak tersedia.' };
  }
  const cleanCode = avail.cleanCode;
  const title = (params.title || '').trim().slice(0, 80);
  if (!title) {
    return { ok: false, error: 'Nama kelas wajib diisi.' };
  }

  const now = Date.now();
  const initialItems = (
    params.initialQuestions && params.initialQuestions.length > 0
      ? params.initialQuestions
      : DEFAULT_QUESTIONS
  ).slice(0, 250);

  const normalizedThemeColor = normalizeRoomThemeColor(params.themeColor);
  const roomDoc: OwnedRoom = stripUndefined({
    roomCode: cleanCode,
    hostUid: uid.slice(0, 128),
    hostName: (params.hostName || 'Penyelenggara').trim().slice(0, 80),
    title,
    description: params.description?.trim()
      ? params.description.trim().slice(0, 240)
      : undefined,
    gameplayMode: normalizeGameplayMode(params.gameplayMode),
    themeColor: normalizedThemeColor,
    questionCount: initialItems.length,
    createdAt: now,
    updatedAt: now,
  });

  const appId = getRoomFirebaseAppId(cleanCode);
  const initSession: SessionState = {
    mode: 'unconfigured',
    runId: `init-${now}`,
    hostUid: uid.slice(0, 128),
    updatedAt: now,
  };
  const initSettings: QuizSettings = {
    ...DEFAULT_QUIZ_SETTINGS,
    gameplayMode: roomDoc.gameplayMode,
    quizDurationMinutes: Math.max(0, Math.floor(Number(params.quizDurationMinutes) || 0)),
    updatedAt: now,
  };

  try {
    await setDoc(doc(db, 'rooms', cleanCode), roomDoc);
    await setDoc(
      doc(db, 'artifacts', appId, 'public', 'data', 'config', 'session'),
      stripUndefined(initSession)
    );
    await Promise.all([
      setDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'config', 'settings'),
        stripUndefined(initSettings)
      ),
      setDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'config', 'questions_v2'),
        stripUndefined({
          items: initialItems,
          updatedAt: new Date(now).toISOString().slice(0, 64),
        })
      ),
    ]);
    return { ok: true, room: roomDoc };
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.CREATE, `rooms/${cleanCode}`);
    } catch {
      // handled cleanly
    }
    return { ok: false, error: 'Gagal membuat kelas di Cloud Firestore.' };
  }
}

export async function updateOwnedRoomCloud(
  room: OwnedRoom,
  updates: {
    title: string;
    description?: string;
    gameplayMode: GameplayMode;
    themeColor?: string;
  }
): Promise<boolean> {
  const uid = getAuthenticatedUid();
  if (!uid) return false;
  const cleanCode = sanitizeRoomCode(room.roomCode);
  const title = updates.title.trim().slice(0, 80);
  if (!cleanCode || !title) return false;
  const now = Date.now();
  const nextThemeColor =
    updates.themeColor !== undefined
      ? normalizeRoomThemeColor(updates.themeColor)
      : normalizeRoomThemeColor(room.themeColor);
  const payload: OwnedRoom = stripUndefined({
    ...room,
    roomCode: cleanCode,
    title,
    description: updates.description?.trim()
      ? updates.description.trim().slice(0, 240)
      : undefined,
    gameplayMode: normalizeGameplayMode(updates.gameplayMode),
    themeColor: nextThemeColor,
    updatedAt: now,
  });

  try {
    await setDoc(doc(db, 'rooms', cleanCode), payload);
    const appId = getRoomFirebaseAppId(cleanCode);
    const settingsRef = doc(db, 'artifacts', appId, 'public', 'data', 'config', 'settings');
    const snap = await getDoc(settingsRef);
    const existingSettings = snap.exists()
      ? (snap.data() as QuizSettings)
      : DEFAULT_QUIZ_SETTINGS;
    await setDoc(
      settingsRef,
      stripUndefined({
        ...existingSettings,
        gameplayMode: payload.gameplayMode,
        updatedAt: now,
      })
    );
    return true;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.UPDATE, `rooms/${cleanCode}`);
    } catch {
      // ignore
    }
    return false;
  }
}

export async function deleteOwnedRoomCloud(roomCode: string): Promise<boolean> {
  const uid = getAuthenticatedUid();
  const cleanCode = sanitizeRoomCode(roomCode);
  if (!uid || !cleanCode || cleanCode === 'UMUM' || cleanCode === 'DEFAULT') {
    return false;
  }
  const appId = getRoomFirebaseAppId(cleanCode);
  try {
    // Delete room child configs before session doc because isRoomHost reads config/session
    await Promise.allSettled([
      deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'config', 'settings')),
      deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'config', 'questions_v2')),
    ]);
    await Promise.allSettled([
      deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'config', 'session')),
    ]);
    await deleteDoc(doc(db, 'rooms', cleanCode));
    return true;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.DELETE, `rooms/${cleanCode}`);
    } catch {
      // ignore
    }
    return false;
  }
}

// ---------------------------------------------------------------------------
// Personal Question Bank & Cross-Account Sharing CRUD
// ---------------------------------------------------------------------------

export function subscribeQuestionPacksCloud(
  uid: string | undefined,
  onUpdate: (packs: QuestionPack[]) => void
): () => void {
  const authedUid = getAuthenticatedUid();
  if (!uid || !authedUid || authedUid !== uid) {
    onUpdate([]);
    return () => {};
  }
  const path = `users/${uid}/question_packs`;
  try {
    const q = query(
      collection(db, 'users', uid, 'question_packs'),
      where('ownerUid', '==', uid),
      limit(40)
    );
    return onSnapshot(
      q,
      (snap) => {
        const list: QuestionPack[] = [];
        snap.forEach((d) => {
          const data = d.data() as QuestionPack;
          if (data && data.id) list.push(data);
        });
        list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        onUpdate(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch {
          // ignore
        }
      }
    );
  } catch {
    return () => {};
  }
}

export async function saveQuestionPackCloud(
  pack: Omit<QuestionPack, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt' | 'questionCount'> & {
    id?: string;
    createdAt?: number;
  },
  authorName?: string
): Promise<QuestionPack | null> {
  const uid = getAuthenticatedUid();
  if (!uid) return null;
  const items = Array.isArray(pack.items) && pack.items.length > 0
    ? pack.items.slice(0, 250)
    : DEFAULT_QUESTIONS.slice(0, 1);
  const now = Date.now();
  const id = (pack.id || generateSafeDocId('pack', now)).slice(0, 128);
  const shareCode = pack.shareCode ? sanitizeShareCode(pack.shareCode) : undefined;
  const saved: QuestionPack = stripUndefined({
    id,
    ownerUid: uid.slice(0, 128),
    title: (pack.title || 'Paket Soal Baru').trim().slice(0, 100),
    description: pack.description?.trim() ? pack.description.trim().slice(0, 240) : undefined,
    categoryTag: pack.categoryTag?.trim() ? pack.categoryTag.trim().slice(0, 40) : undefined,
    items,
    questionCount: items.length,
    isShared: Boolean(pack.isShared && shareCode && shareCode.length >= 4),
    shareCode: shareCode && shareCode.length >= 4 ? shareCode : undefined,
    createdAt: pack.createdAt || now,
    updatedAt: now,
  });

  const path = `users/${uid}/question_packs/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'question_packs', id), saved);
    if (saved.isShared && saved.shareCode) {
      const sharedSnap: SharedQuestionPack = stripUndefined({
        shareCode: saved.shareCode,
        packId: saved.id,
        authorUid: uid.slice(0, 128),
        authorName: (authorName || auth.currentUser?.displayName || 'Pembuat Soal').slice(0, 80),
        title: saved.title,
        description: saved.description,
        categoryTag: saved.categoryTag,
        items: saved.items,
        questionCount: saved.questionCount,
        updatedAt: now,
      });
      await setDoc(doc(db, 'shared_packs', saved.shareCode), sharedSnap);
    }
    return saved;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // ignore
    }
    return null;
  }
}

export async function toggleShareQuestionPackCloud(
  pack: QuestionPack,
  enableShare: boolean,
  authorName: string
): Promise<QuestionPack | null> {
  const uid = getAuthenticatedUid();
  if (!uid || pack.ownerUid !== uid) return null;
  const now = Date.now();
  const code = sanitizeShareCode(pack.shareCode || '') || generateQuestionPackShareCode();

  try {
    if (enableShare) {
      const sharedSnap: SharedQuestionPack = stripUndefined({
        shareCode: code,
        packId: pack.id,
        authorUid: uid.slice(0, 128),
        authorName: (authorName || 'Pembuat Soal').slice(0, 80),
        title: pack.title.slice(0, 100),
        description: pack.description?.slice(0, 240),
        categoryTag: pack.categoryTag?.slice(0, 40),
        items: pack.items.slice(0, 250),
        questionCount: pack.items.slice(0, 250).length,
        updatedAt: now,
      });
      await setDoc(doc(db, 'shared_packs', code), sharedSnap);
      const updated: QuestionPack = stripUndefined({
        ...pack,
        isShared: true,
        shareCode: code,
        updatedAt: now,
      });
      await setDoc(doc(db, 'users', uid, 'question_packs', pack.id), updated);
      return updated;
    } else {
      if (pack.shareCode) {
        await Promise.allSettled([
          deleteDoc(doc(db, 'shared_packs', sanitizeShareCode(pack.shareCode))),
        ]);
      }
      const updated: QuestionPack = stripUndefined({
        ...pack,
        isShared: false,
        shareCode: undefined,
        updatedAt: now,
      });
      await setDoc(doc(db, 'users', uid, 'question_packs', pack.id), updated);
      return updated;
    }
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, `shared_packs/${code}`);
    } catch {
      // ignore
    }
    return null;
  }
}

export async function fetchSharedPackByCodeCloud(
  rawCode: string
): Promise<SharedQuestionPack | null> {
  const uid = getAuthenticatedUid();
  const code = sanitizeShareCode(rawCode);
  if (!uid || code.length < 4) return null;
  const path = `shared_packs/${code}`;
  try {
    const snap = await getDoc(doc(db, 'shared_packs', code));
    return snap.exists() ? (snap.data() as SharedQuestionPack) : null;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.GET, path);
    } catch {
      // ignore
    }
    return null;
  }
}

export async function deleteQuestionPackCloud(pack: QuestionPack): Promise<boolean> {
  const uid = getAuthenticatedUid();
  if (!uid || pack.ownerUid !== uid) return false;
  const path = `users/${uid}/question_packs/${pack.id}`;
  try {
    if (pack.shareCode) {
      await Promise.allSettled([
        deleteDoc(doc(db, 'shared_packs', sanitizeShareCode(pack.shareCode))),
      ]);
    }
    await deleteDoc(doc(db, 'users', uid, 'question_packs', pack.id));
    return true;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.DELETE, path);
    } catch {
      // ignore
    }
    return false;
  }
}

export async function applyQuestionPackToRoomCloud(
  roomCode: string,
  packItems: Question[]
): Promise<boolean> {
  const uid = getAuthenticatedUid();
  const cleanCode = sanitizeRoomCode(roomCode);
  if (!uid || !cleanCode || !Array.isArray(packItems) || packItems.length === 0) {
    return false;
  }
  const appId = getRoomFirebaseAppId(cleanCode);
  const items = packItems.slice(0, 250);
  const now = Date.now();
  try {
    await setDoc(
      doc(db, 'artifacts', appId, 'public', 'data', 'config', 'questions_v2'),
      stripUndefined({
        items,
        updatedAt: new Date(now).toISOString().slice(0, 64),
      })
    );
    const roomSnap = await getDoc(doc(db, 'rooms', cleanCode));
    if (roomSnap.exists()) {
      const existing = roomSnap.data() as OwnedRoom;
      if (existing.hostUid === uid) {
        await setDoc(
          doc(db, 'rooms', cleanCode),
          stripUndefined({
            ...existing,
            questionCount: items.length,
            updatedAt: now,
          })
        );
      }
    }
    return true;
  } catch (error) {
    try {
      handleFirestoreError(
        error,
        OperationType.WRITE,
        `artifacts/${appId}/public/data/config/questions_v2`
      );
    } catch {
      // ignore
    }
    return false;
  }
}

// ---------------------------------------------------------------------------
// Personal Quiz History & Certificates (/users/{uid}/quiz_history/{recordId})
// ---------------------------------------------------------------------------

export function subscribeUserQuizHistoryCloud(
  uid: string | undefined,
  onUpdate: (items: UserQuizHistoryEntry[]) => void
): () => void {
  const authedUid = getAuthenticatedUid();
  if (!uid || !authedUid || authedUid !== uid) {
    onUpdate([]);
    return () => {};
  }
  const path = `users/${uid}/quiz_history`;
  try {
    const q = query(
      collection(db, 'users', uid, 'quiz_history'),
      where('ownerUid', '==', uid),
      limit(30)
    );
    return onSnapshot(
      q,
      (snap) => {
        const list: UserQuizHistoryEntry[] = [];
        snap.forEach((d) => {
          const data = d.data() as UserQuizHistoryEntry;
          if (data && data.id) list.push(data);
        });
        list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        onUpdate(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch {
          // ignore
        }
      }
    );
  } catch {
    return () => {};
  }
}

export async function saveUserQuizHistoryCloud(
  entry: UserQuizHistoryEntry
): Promise<boolean> {
  const uid = getAuthenticatedUid();
  if (!uid || entry.ownerUid !== uid || !entry.id) return false;
  const path = `users/${uid}/quiz_history/${entry.id}`;
  try {
    await setDoc(
      doc(db, 'users', uid, 'quiz_history', entry.id),
      stripUndefined({
        ...entry,
        id: entry.id.slice(0, 128),
        ownerUid: uid.slice(0, 128),
        roomCode: entry.roomCode ? entry.roomCode.slice(0, 20) : undefined,
        displayRoom: (entry.displayRoom || 'UMUM').slice(0, 32),
        playerName: (entry.playerName || 'Peserta').slice(0, 40),
        teamName: entry.teamName ? entry.teamName.slice(0, 40) : undefined,
        avatarId: entry.avatarId ? entry.avatarId.slice(0, 32) : undefined,
        history: Array.isArray(entry.history) ? entry.history.slice(0, 250) : [],
        completedAt: (entry.completedAt || new Date().toISOString()).slice(0, 64),
      })
    );
    return true;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // ignore
    }
    return false;
  }
}

export async function deleteUserQuizHistoryCloud(recordId: string): Promise<boolean> {
  const uid = getAuthenticatedUid();
  if (!uid || !recordId) return false;
  const path = `users/${uid}/quiz_history/${recordId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'quiz_history', recordId));
    return true;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.DELETE, path);
    } catch {
      // ignore
    }
    return false;
  }
}

// ---------------------------------------------------------------------------
// Co-op Boss Raid & Live Reactions Sync
// ---------------------------------------------------------------------------

export async function initBossRaidStateToCloud(
  boss: BossRaidState
): Promise<boolean> {
  const uid = getAuthenticatedUid();
  if (!uid) return false;
  const path = `artifacts/${currentAppId}/public/data/config/boss_state`;
  try {
    const ref = doc(db, 'artifacts', currentAppId, 'public', 'data', 'config', 'boss_state');
    await setDoc(
      ref,
      stripUndefined({
        ...boss,
        runId: (boss.runId || 'default').slice(0, 64),
        bossName: (boss.bossName || 'Boss Nusantara').slice(0, 60),
      })
    );
    return true;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // ignore
    }
    return false;
  }
}

export async function applyBossDamageTransactionCloud(params: {
  runId: string;
  attackerName: string;
  damage: number;
  isCrit: boolean;
  bossPresetId?: BossPresetId;
  participantCount?: number;
  questionCount?: number;
}): Promise<BossRaidState | null> {
  const uid = getCloudParticipantUid();
  if (!uid || params.damage <= 0) return null;
  const path = `artifacts/${currentAppId}/public/data/config/boss_state`;
  const ref = doc(db, 'artifacts', currentAppId, 'public', 'data', 'config', 'boss_state');
  try {
    const updated = await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      const baseState = snap.exists()
        ? (snap.data() as BossRaidState)
        : createInitialBossState(
            params.runId,
            params.bossPresetId || 'naga_basuki',
            params.participantCount || 1,
            params.questionCount || 10
          );
      if (!snap.exists()) {
        // Only host/admin can create /config/boss_state by security rules
        return null;
      }
      if (baseState.runId !== params.runId) {
        return null;
      }
      const next = stripUndefined(
        applyBossDamageToState(
          baseState,
          params.attackerName || 'Peserta',
          params.damage,
          params.isCrit
        )
      );
      tx.set(ref, next);
      return next;
    });
    return updated;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // ignore gracefully if boss_state wasn't initialized by host yet
    }
    return null;
  }
}

export async function sendLiveReactionToCloud(params: {
  senderDeviceId: string;
  senderName: string;
  kind: LiveReactionKind;
  label: string;
}): Promise<void> {
  const uid = getCloudParticipantUid();
  if (!uid || !params.senderDeviceId) return;
  const reactionId = params.senderDeviceId.slice(0, 128);
  const path = `artifacts/${currentAppId}/public/data/live_reactions/${reactionId}`;
  try {
    const ref = doc(
      db,
      'artifacts',
      currentAppId,
      'public',
      'data',
      'live_reactions',
      reactionId
    );
    const payload: LiveReactionEvent = {
      id: reactionId,
      senderDeviceId: params.senderDeviceId.slice(0, 128),
      senderUid: uid.slice(0, 128),
      senderName: (params.senderName || 'Peserta').slice(0, 40),
      kind: params.kind,
      label: (params.label || 'Semangat!').slice(0, 32),
      createdAt: Date.now(),
    };
    await setDoc(ref, stripUndefined(payload));
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // ignore non-critical reaction failure
    }
  }
}


