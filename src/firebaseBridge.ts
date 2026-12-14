import './styles.css';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  documentId,
  getCountFromServer,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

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

export interface PlayerUpgrades {
  maxHpLevel: number;
  staminaLevel: number;
  damageLevel: number;
  drawSpeedLevel: number;
  unlockedArrows: string[];
  selectedAvatar: string;
  unlockedAvatars: string[];
  unlockedHelmets: string[];
  equippedHelmet: string;
  unlockedChests: string[];
  equippedChest: string;
  unlockedArms: string[];
  equippedArms: string;
  replayEnabled: boolean;
}

export interface PlayerProgress {
  skulls: number;
  highScore: number;
  bestWave: number;
  totalKills: number;
  upgrades: PlayerUpgrades;
}

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  selectedAvatar: string;
  highScore: number;
  bestWave: number;
  totalKills: number;
  updatedAtMs: number;
}

export interface AuthUserSummary {
  uid: string;
  displayName: string;
  email: string | null;
  photoURL: string | null;
  emailVerified: boolean;
}

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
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

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? Math.floor(val) : fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizeIdList(raw: unknown, defaults: string[], maxItems: number): string[] {
  const arr = Array.isArray(raw) ? raw : [];
  const cleaned = arr
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim().slice(0, 32));
  const merged = Array.from(new Set([...defaults, ...cleaned]));
  return merged.slice(0, maxItems);
}

function sanitizeId(raw: unknown, allowed: string[], fallback: string): string {
  if (typeof raw === 'string' && allowed.includes(raw.trim())) {
    return raw.trim();
  }
  return fallback;
}

export function sanitizeDisplayName(user: { displayName?: string | null; email?: string | null }): string {
  const candidate = (user.displayName || user.email?.split('@')[0] || 'Archer').trim();
  const safe = candidate.replace(/\s+/g, ' ').slice(0, 48);
  return safe.length > 0 ? safe : 'Archer';
}

export function sanitizeProgress(raw: Partial<PlayerProgress> | null | undefined): PlayerProgress {
  const u = (raw?.upgrades || {}) as Partial<PlayerUpgrades>;
  const unlockedArrows = sanitizeIdList(
    u.unlockedArrows,
    ['standard', 'fire', 'ice', 'deagle'],
    24
  );
  const unlockedAvatars = sanitizeIdList(u.unlockedAvatars, ['ronin'], 12);
  const unlockedHelmets = sanitizeIdList(u.unlockedHelmets, ['none'], 12);
  const unlockedChests = sanitizeIdList(u.unlockedChests, ['none'], 12);
  const unlockedArms = sanitizeIdList(u.unlockedArms, ['none'], 12);

  return {
    skulls: clampInt(raw?.skulls, 0, 9999999, 0),
    highScore: clampInt(raw?.highScore, 0, 999999999, 0),
    bestWave: clampInt(raw?.bestWave, 1, 9999, 1),
    totalKills: clampInt(raw?.totalKills, 0, 99999999, 0),
    upgrades: {
      maxHpLevel: clampInt(u.maxHpLevel, 0, 50, 0),
      staminaLevel: clampInt(u.staminaLevel, 0, 50, 0),
      damageLevel: clampInt(u.damageLevel, 0, 50, 0),
      drawSpeedLevel: clampInt(u.drawSpeedLevel, 0, 50, 0),
      unlockedArrows,
      selectedAvatar: sanitizeId(u.selectedAvatar, unlockedAvatars, 'ronin'),
      unlockedAvatars,
      unlockedHelmets,
      equippedHelmet: sanitizeId(u.equippedHelmet, unlockedHelmets, 'none'),
      unlockedChests,
      equippedChest: sanitizeId(u.equippedChest, unlockedChests, 'none'),
      unlockedArms,
      equippedArms: sanitizeId(u.equippedArms, unlockedArms, 'none'),
      replayEnabled: typeof u.replayEnabled === 'boolean' ? u.replayEnabled : true,
    },
  };
}

function mergeLocalAndCloudProgress(localRaw: PlayerProgress, cloudRaw: PlayerProgress): {
  merged: PlayerProgress;
  needsCloudUpdate: boolean;
} {
  const local = sanitizeProgress(localRaw);
  const cloud = sanitizeProgress(cloudRaw);

  const unlockedArrows = Array.from(new Set([...cloud.upgrades.unlockedArrows, ...local.upgrades.unlockedArrows])).slice(0, 24);
  const unlockedAvatars = Array.from(new Set([...cloud.upgrades.unlockedAvatars, ...local.upgrades.unlockedAvatars])).slice(0, 12);
  const unlockedHelmets = Array.from(new Set([...cloud.upgrades.unlockedHelmets, ...local.upgrades.unlockedHelmets])).slice(0, 12);
  const unlockedChests = Array.from(new Set([...cloud.upgrades.unlockedChests, ...local.upgrades.unlockedChests])).slice(0, 12);
  const unlockedArms = Array.from(new Set([...cloud.upgrades.unlockedArms, ...local.upgrades.unlockedArms])).slice(0, 12);

  const merged: PlayerProgress = {
    skulls: Math.max(cloud.skulls, local.skulls),
    highScore: Math.max(cloud.highScore, local.highScore),
    bestWave: Math.max(cloud.bestWave, local.bestWave),
    totalKills: Math.max(cloud.totalKills, local.totalKills),
    upgrades: {
      maxHpLevel: Math.max(cloud.upgrades.maxHpLevel, local.upgrades.maxHpLevel),
      staminaLevel: Math.max(cloud.upgrades.staminaLevel, local.upgrades.staminaLevel),
      damageLevel: Math.max(cloud.upgrades.damageLevel, local.upgrades.damageLevel),
      drawSpeedLevel: Math.max(cloud.upgrades.drawSpeedLevel, local.upgrades.drawSpeedLevel),
      unlockedArrows,
      selectedAvatar: cloud.upgrades.selectedAvatar || local.upgrades.selectedAvatar,
      unlockedAvatars,
      unlockedHelmets,
      equippedHelmet: cloud.upgrades.equippedHelmet || local.upgrades.equippedHelmet,
      unlockedChests,
      equippedChest: cloud.upgrades.equippedChest || local.upgrades.equippedChest,
      unlockedArms,
      equippedArms: cloud.upgrades.equippedArms || local.upgrades.equippedArms,
      replayEnabled: cloud.upgrades.replayEnabled,
    },
  };

  const needsCloudUpdate = JSON.stringify(merged) !== JSON.stringify(cloud);
  return { merged, needsCloudUpdate };
}

function toUserSummary(user: User | null): AuthUserSummary | null {
  if (!user) return null;
  return {
    uid: user.uid,
    displayName: sanitizeDisplayName(user),
    email: user.email,
    photoURL: user.photoURL,
    emailVerified: user.emailVerified,
  };
}

export function subscribeAuth(
  callback: (state: { authReady: boolean; user: AuthUserSummary | null }) => void
): () => void {
  return onAuthStateChanged(auth, (firebaseUser) => {
    callback({
      authReady: true,
      user: toUserSummary(firebaseUser),
    });
  });
}

export async function signInWithGoogle(): Promise<AuthUserSummary> {
  const result = await signInWithPopup(auth, googleProvider);
  const summary = toUserSummary(result.user);
  if (!summary) {
    throw new Error('Google sign-in did not return a user.');
  }
  return summary;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function loadOrInitPlayerProfile(
  localProgress: PlayerProgress
): Promise<PlayerProgress> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    return sanitizeProgress(localProgress);
  }
  const uid = currentUser.uid;
  const displayName = sanitizeDisplayName(currentUser);
  const playerPath = `players/${uid}`;
  const lbPath = `leaderboard/${uid}`;

  let existingCloud: PlayerProgress | null = null;
  try {
    const snap = await getDoc(doc(db, 'players', uid));
    if (snap.exists()) {
      existingCloud = sanitizeProgress(snap.data() as Partial<PlayerProgress>);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, playerPath);
  }

  if (!existingCloud) {
    const initial = sanitizeProgress(localProgress);
    try {
      await setDoc(doc(db, 'players', uid), {
        uid,
        displayName,
        skulls: initial.skulls,
        highScore: initial.highScore,
        bestWave: initial.bestWave,
        totalKills: initial.totalKills,
        upgrades: initial.upgrades,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, playerPath);
    }

    try {
      await setDoc(doc(db, 'leaderboard', uid), {
        uid,
        displayName,
        selectedAvatar: initial.upgrades.selectedAvatar,
        highScore: initial.highScore,
        bestWave: initial.bestWave,
        totalKills: initial.totalKills,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, lbPath);
    }
    return initial;
  }

  const { merged, needsCloudUpdate } = mergeLocalAndCloudProgress(localProgress, existingCloud);
  if (needsCloudUpdate) {
    try {
      await updateDoc(doc(db, 'players', uid), {
        displayName,
        skulls: merged.skulls,
        highScore: merged.highScore,
        bestWave: merged.bestWave,
        totalKills: merged.totalKills,
        upgrades: merged.upgrades,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, playerPath);
    }
  }

  // Ensure leaderboard entry exists or stays synced with player's high stats
  try {
    await setDoc(doc(db, 'leaderboard', uid), {
      uid,
      displayName,
      selectedAvatar: merged.upgrades.selectedAvatar,
      highScore: merged.highScore,
      bestWave: merged.bestWave,
      totalKills: merged.totalKills,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, lbPath);
  }

  return merged;
}

export async function savePlayerProfile(progressInput: PlayerProgress): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) return;

  const uid = currentUser.uid;
  const displayName = sanitizeDisplayName(currentUser);
  const progress = sanitizeProgress(progressInput);
  const playerPath = `players/${uid}`;
  const lbPath = `leaderboard/${uid}`;

  try {
    await updateDoc(doc(db, 'players', uid), {
      displayName,
      skulls: progress.skulls,
      highScore: progress.highScore,
      bestWave: progress.bestWave,
      totalKills: progress.totalKills,
      upgrades: progress.upgrades,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, playerPath);
  }

  try {
    await setDoc(doc(db, 'leaderboard', uid), {
      uid,
      displayName,
      selectedAvatar: progress.upgrades.selectedAvatar,
      highScore: progress.highScore,
      bestWave: progress.bestWave,
      totalKills: progress.totalKills,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, lbPath);
  }
}

export async function fetchTotalPlayerCount(): Promise<number> {
  const lbPath = 'leaderboard';
  try {
    const aggSnap = await getCountFromServer(collection(db, lbPath));
    return aggSnap.data().count;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, lbPath);
  }
}

export async function fetchLeaderboardAndCount(): Promise<{
  entries: LeaderboardEntry[];
  totalPlayers: number;
}> {
  const lbPath = 'leaderboard';
  try {
    const q = query(
      collection(db, lbPath),
      orderBy('highScore', 'desc'),
      orderBy(documentId()),
      limit(25)
    );
    const [docsSnap, countSnap] = await Promise.all([
      getDocs(q),
      getCountFromServer(collection(db, lbPath)),
    ]);

    const entries: LeaderboardEntry[] = docsSnap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const updatedAtRaw = data.updatedAt as { toMillis?: () => number } | undefined;
      return {
        uid: typeof data.uid === 'string' ? data.uid : d.id,
        displayName: typeof data.displayName === 'string' ? data.displayName : 'Archer',
        selectedAvatar: typeof data.selectedAvatar === 'string' ? data.selectedAvatar : 'ronin',
        highScore: typeof data.highScore === 'number' ? data.highScore : 0,
        bestWave: typeof data.bestWave === 'number' ? data.bestWave : 1,
        totalKills: typeof data.totalKills === 'number' ? data.totalKills : 0,
        updatedAtMs: typeof updatedAtRaw?.toMillis === 'function' ? updatedAtRaw.toMillis() : 0,
      };
    });

    return {
      entries,
      totalPlayers: countSnap.data().count,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, lbPath);
  }
}

const bridge = {
  subscribeAuth,
  signInWithGoogle,
  signOutUser,
  loadOrInitPlayerProfile,
  savePlayerProfile,
  fetchTotalPlayerCount,
  fetchLeaderboardAndCount,
};

declare global {
  interface Window {
    __RAGDOLL_FB__?: typeof bridge;
  }
}

if (typeof window !== 'undefined') {
  window.__RAGDOLL_FB__ = bridge;
  window.dispatchEvent(new CustomEvent('ragdoll-fb-ready', { detail: bridge }));
}
