import '../styles/styles.css';
import { initializeApp } from 'firebase/app';
import { sanitizePvpRoster, type PvpRosterProgress } from '../pvp/config/customCharacter';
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
  deleteDoc,
  doc,
  documentId,
  getCountFromServer,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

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
  diag?: Record<string, unknown>;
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
  username: string;
  skulls: number;
  highScore: number;
  bestWave: number;
  totalKills: number;
  pvpHeads: number;
  pvpWins: number;
  pvpMatches: number;
  upgrades: PlayerUpgrades;
  pvpRoster?: PvpRosterProgress;
}

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  username: string;
  selectedAvatar: string;
  highScore: number;
  bestWave: number;
  totalKills: number;
  pvpHeads: number;
  pvpWins: number;
  updatedAtMs: number;
}

export interface AuthUserSummary {
  uid: string;
  displayName: string;
  email: string | null;
  photoURL: string | null;
  emailVerified: boolean;
}

export interface UsernameLookupResult {
  uid: string;
  username: string;
  displayName: string;
  selectedAvatar: string;
  pvpHeads: number;
}

export interface PvpInviteRecord {
  id: string;
  fromUid: string;
  fromUsername: string;
  toUid: string;
  toUsername: string;
  roomId: string;
  heroId: string;
  status: 'pending' | 'accepted' | 'declined' | 'cancelled';
  createdAtMs: number;
}

export interface PvpPresenceRecord {
  uid: string;
  username: string;
  heroId: string;
  seekingRandom: boolean;
  roomId: string;
  updatedAtMs: number;
}

export interface PvpRoomSignalRecord {
  roomId: string;
  kind: 'random' | 'invite';
  hostUid: string;
  guestUid: string;
  hostUsername: string;
  guestUsername: string;
  hostHero: string;
  guestHero: string;
  offerSdp: string;
  answerSdp: string;
  hostCandidates: string[];
  guestCandidates: string[];
  status: 'waiting' | 'active' | 'closed';
  updatedAtMs: number;
}

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

const USERNAME_REGEX = /^[a-z0-9_]{3,20}$/;

const ALLOWED_PLAYER_ROOT_KEYS = new Set([
  'uid',
  'displayName',
  'username',
  'skulls',
  'highScore',
  'bestWave',
  'totalKills',
  'pvpHeads',
  'pvpWins',
  'pvpMatches',
  'upgrades',
  'pvpRoster',
  'createdAt',
  'updatedAt',
]);

const OPTIONAL_PLAYER_ROOT_KEYS = new Set(['pvpRoster']);

const ALLOWED_UPGRADE_KEYS = new Set([
  'maxHpLevel',
  'staminaLevel',
  'damageLevel',
  'drawSpeedLevel',
  'unlockedArrows',
  'selectedAvatar',
  'unlockedAvatars',
  'unlockedHelmets',
  'equippedHelmet',
  'unlockedChests',
  'equippedChest',
  'unlockedArms',
  'equippedArms',
  'replayEnabled',
]);

interface CloudPlayerDocMeta {
  exists: boolean;
  hasValidUid: boolean;
  hasValidCreatedAt: boolean;
  existingCreatedAt: Timestamp | null;
  extraRootKeys: string[];
  needsMigration: boolean;
}

const playerDocMetaByUid = new Map<string, CloudPlayerDocMeta>();
const claimedUsernameByUid = new Map<string, string>();
const maxPvpStatsByUid = new Map<string, { pvpHeads: number; pvpWins: number; pvpMatches: number }>();
const lastCloudPvpByUid = new Map<string, { pvpHeads: number; pvpWins: number; pvpMatches: number }>();
const lastRawSchemaByUid = new Map<string, Record<string, unknown>>();
const lastWriteDiagByPath = new Map<string, Record<string, unknown>>();
const lastSyncedSignatureByUid = new Map<string, string>();
const pvpRosterFallbackByUid = new Set<string>();
let playerWriteChain: Promise<void> = Promise.resolve();

function enqueuePlayerWrite<T>(task: () => Promise<T>): Promise<T> {
  const run = playerWriteChain.catch(() => undefined).then(task);
  playerWriteChain = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

function asFirestoreTimestamp(val: unknown): Timestamp | null {
  if (val instanceof Timestamp) {
    return val;
  }
  if (
    val &&
    typeof val === 'object' &&
    typeof (val as { toDate?: unknown }).toDate === 'function' &&
    typeof (val as { seconds?: unknown }).seconds === 'number' &&
    typeof (val as { nanoseconds?: unknown }).nanoseconds === 'number'
  ) {
    return new Timestamp(
      (val as { seconds: number }).seconds,
      (val as { nanoseconds: number }).nanoseconds
    );
  }
  return null;
}

function buildProfileSyncSignature(
  displayName: string,
  progress: PlayerProgress,
  includePvpRoster = true
): string {
  if (includePvpRoster) {
    return JSON.stringify({ displayName, progress });
  }
  const { pvpRoster: _omit, ...core } = progress;
  void _omit;
  return JSON.stringify({ displayName, core });
}

function recordCloudSnapshotMeta(uid: string, rawCloud: Record<string, unknown>): CloudPlayerDocMeta {
  const rootKeys = Object.keys(rawCloud);
  const extraRootKeys = rootKeys.filter((key) => !ALLOWED_PLAYER_ROOT_KEYS.has(key));
  const missingRootKeys = Array.from(ALLOWED_PLAYER_ROOT_KEYS).filter((key) => !(key in rawCloud));
  const rawUpgrades =
    rawCloud.upgrades && typeof rawCloud.upgrades === 'object' && !Array.isArray(rawCloud.upgrades)
      ? (rawCloud.upgrades as Record<string, unknown>)
      : null;
  const upgradeKeys = rawUpgrades ? Object.keys(rawUpgrades) : [];
  lastRawSchemaByUid.set(uid, {
    rootKeys,
    extraRootKeys,
    missingRootKeys,
    uidType: typeof rawCloud.uid,
    uidMatches: rawCloud.uid === uid,
    createdAtType: asFirestoreTimestamp(rawCloud.createdAt)
      ? 'Timestamp'
      : rawCloud.createdAt === null
        ? 'null'
        : typeof rawCloud.createdAt,
    updatedAtType: asFirestoreTimestamp(rawCloud.updatedAt) ? 'Timestamp' : typeof rawCloud.updatedAt,
    usernameType: typeof rawCloud.username,
    usernameLen: typeof rawCloud.username === 'string' ? rawCloud.username.length : -1,
    usernameValid: typeof rawCloud.username === 'string' && USERNAME_REGEX.test(rawCloud.username),
    displayNameType: typeof rawCloud.displayName,
    displayNameLen: typeof rawCloud.displayName === 'string' ? rawCloud.displayName.length : -1,
    rawNums: {
      skulls: rawCloud.skulls ?? null,
      highScore: rawCloud.highScore ?? null,
      bestWave: rawCloud.bestWave ?? null,
      totalKills: rawCloud.totalKills ?? null,
      pvpHeads: rawCloud.pvpHeads ?? null,
      pvpWins: rawCloud.pvpWins ?? null,
      pvpMatches: rawCloud.pvpMatches ?? null,
    },
    upgradeKeysCount: upgradeKeys.length,
    missingUpgradeKeys: Array.from(ALLOWED_UPGRADE_KEYS).filter((k) => !upgradeKeys.includes(k)),
    extraUpgradeKeys: upgradeKeys.filter((k) => !ALLOWED_UPGRADE_KEYS.has(k)),
  });

  const existingCreatedAt = asFirestoreTimestamp(rawCloud.createdAt);
  const needsMigration = needsPlayerDocMigration(uid, rawCloud);
  const meta: CloudPlayerDocMeta = {
    exists: true,
    hasValidUid: rawCloud.uid === uid,
    hasValidCreatedAt: Boolean(existingCreatedAt),
    existingCreatedAt,
    extraRootKeys,
    needsMigration,
  };
  playerDocMetaByUid.set(uid, meta);

  const cleanUsername = sanitizeUsernameField(rawCloud.username);
  if (cleanUsername) {
    claimedUsernameByUid.set(uid, cleanUsername);
  }
  const prev = maxPvpStatsByUid.get(uid) || { pvpHeads: 0, pvpWins: 0, pvpMatches: 0 };
  const pvpHeads = typeof rawCloud.pvpHeads === 'number' && Number.isFinite(rawCloud.pvpHeads)
    ? Math.max(0, Math.floor(rawCloud.pvpHeads))
    : 0;
  const pvpWins = typeof rawCloud.pvpWins === 'number' && Number.isFinite(rawCloud.pvpWins)
    ? Math.max(0, Math.floor(rawCloud.pvpWins))
    : 0;
  const pvpMatches = typeof rawCloud.pvpMatches === 'number' && Number.isFinite(rawCloud.pvpMatches)
    ? Math.max(0, Math.floor(rawCloud.pvpMatches))
    : 0;
  lastCloudPvpByUid.set(uid, { pvpHeads, pvpWins, pvpMatches });
  maxPvpStatsByUid.set(uid, {
    pvpHeads: Math.max(prev.pvpHeads, pvpHeads),
    pvpWins: Math.max(prev.pvpWins, pvpWins),
    pvpMatches: Math.max(prev.pvpMatches, pvpMatches),
  });
  return meta;
}

function applyMonotonicProgressFloor(uid: string, progress: PlayerProgress): PlayerProgress {
  const safe = sanitizeProgress(progress);
  const lockedUsername = claimedUsernameByUid.get(uid) || '';
  const maxPvp = maxPvpStatsByUid.get(uid);
  return {
    ...safe,
    username: lockedUsername || safe.username,
    pvpHeads: Math.max(safe.pvpHeads, maxPvp?.pvpHeads ?? 0),
    pvpWins: Math.max(safe.pvpWins, maxPvp?.pvpWins ?? 0),
    pvpMatches: Math.max(safe.pvpMatches, maxPvp?.pvpMatches ?? 0),
  };
}

function clampPvpDeltaForRule(uid: string, progress: PlayerProgress, docExists: boolean): PlayerProgress {
  if (!docExists) return progress;
  const cloudPvp = lastCloudPvpByUid.get(uid);
  if (!cloudPvp) return progress;
  return {
    ...progress,
    pvpHeads: Math.min(Math.max(progress.pvpHeads, cloudPvp.pvpHeads), cloudPvp.pvpHeads + 5),
    pvpWins: Math.min(Math.max(progress.pvpWins, cloudPvp.pvpWins), cloudPvp.pvpWins + 5),
    pvpMatches: Math.min(Math.max(progress.pvpMatches, cloudPvp.pvpMatches), cloudPvp.pvpMatches + 5),
  };
}

function needsPlayerDocMigration(uid: string, rawCloud: Record<string, unknown>): boolean {
  if (rawCloud.uid !== uid) return true;
  if (!asFirestoreTimestamp(rawCloud.createdAt)) return true;
  for (const key of Object.keys(rawCloud)) {
    if (!ALLOWED_PLAYER_ROOT_KEYS.has(key)) return true;
  }
  for (const reqKey of ALLOWED_PLAYER_ROOT_KEYS) {
    if (OPTIONAL_PLAYER_ROOT_KEYS.has(reqKey)) continue;
    if (!(reqKey in rawCloud)) return true;
  }
  const rawUpgrades = rawCloud.upgrades;
  if (!rawUpgrades || typeof rawUpgrades !== 'object' || Array.isArray(rawUpgrades)) {
    return true;
  }
  const upgradeObj = rawUpgrades as Record<string, unknown>;
  for (const key of Object.keys(upgradeObj)) {
    if (!ALLOWED_UPGRADE_KEYS.has(key)) return true;
  }
  for (const reqKey of ALLOWED_UPGRADE_KEYS) {
    if (!(reqKey in upgradeObj)) return true;
  }
  return false;
}

async function writePlayerDocCleanly(
  uid: string,
  displayName: string,
  progress: PlayerProgress,
  meta: CloudPlayerDocMeta,
  caller: string
): Promise<PlayerProgress> {
  const safe = clampPvpDeltaForRule(uid, applyMonotonicProgressFloor(uid, progress), meta.exists);
  const playerRef = doc(db, 'players', uid);
  const useUpdate = meta.exists && meta.hasValidUid && meta.hasValidCreatedAt && !meta.needsMigration;
  const writeMode = useUpdate ? 'updateDoc' : 'setDoc';
  let writtenPayloadKeys: string[] = [];

  const shouldIncludeRoster = Boolean(safe.pvpRoster) && !pvpRosterFallbackByUid.has(uid);
  let savedWithRoster = shouldIncludeRoster;
  let actualWriteMode = writeMode;

  try {
    if (useUpdate) {
      const coreUpdatePayload: Record<string, unknown> = {
        displayName,
        username: safe.username,
        skulls: safe.skulls,
        highScore: safe.highScore,
        bestWave: safe.bestWave,
        totalKills: safe.totalKills,
        pvpHeads: safe.pvpHeads,
        pvpWins: safe.pvpWins,
        pvpMatches: safe.pvpMatches,
        upgrades: safe.upgrades,
        updatedAt: serverTimestamp(),
      };
      const updatePayload: Record<string, unknown> = shouldIncludeRoster && safe.pvpRoster
        ? { ...coreUpdatePayload, pvpRoster: sanitizePvpRoster(safe.pvpRoster) }
        : coreUpdatePayload;
      writtenPayloadKeys = Object.keys(updatePayload);
      try {
        await updateDoc(playerRef, updatePayload);
      } catch (updateErr) {
        const updateErrCode =
          updateErr && typeof updateErr === 'object' && 'code' in updateErr
            ? String((updateErr as { code: unknown }).code)
            : '';
        if (updateErrCode !== 'permission-denied' || !shouldIncludeRoster || !safe.pvpRoster) {
          throw updateErr;
        }
        // Step 2: Retry full clean document write (preserves uid & createdAt) for legacy docs
        let repaired = false;
        if (meta.hasValidCreatedAt && meta.existingCreatedAt) {
          const repairPayload: Record<string, unknown> = {
            uid,
            ...coreUpdatePayload,
            pvpRoster: sanitizePvpRoster(safe.pvpRoster),
            createdAt: meta.existingCreatedAt,
          };
          writtenPayloadKeys = Object.keys(repairPayload);
          actualWriteMode = 'setDoc:repairWithRoster';
          try {
            await setDoc(playerRef, repairPayload);
            repaired = true;
          } catch (repairErr) {
            const repairCode =
              repairErr && typeof repairErr === 'object' && 'code' in repairErr
                ? String((repairErr as { code: unknown }).code)
                : '';
            if (repairCode !== 'permission-denied') {
              throw repairErr;
            }
          }
        }
        if (!repaired) {
          // Step 3: Verify whether live rules specifically reject pvpRoster while allowing core profile saves
          writtenPayloadKeys = Object.keys(coreUpdatePayload);
          actualWriteMode = 'updateDoc:coreOnly';
          await updateDoc(playerRef, coreUpdatePayload);
          savedWithRoster = false;
          pvpRosterFallbackByUid.add(uid);
          console.warn(
            '[fb-sync] Core profile saved to Firestore, but live rules rejected the pvpRoster field on players/' +
              uid +
              '. Custom outfit & PvP roster upgrades are kept saved locally for this session.'
          );
        }
      }
    } else {
      const coreFullPayload: Record<string, unknown> = {
        uid,
        displayName,
        username: safe.username,
        skulls: safe.skulls,
        highScore: safe.highScore,
        bestWave: safe.bestWave,
        totalKills: safe.totalKills,
        pvpHeads: safe.pvpHeads,
        pvpWins: safe.pvpWins,
        pvpMatches: safe.pvpMatches,
        upgrades: safe.upgrades,
        createdAt:
          meta.exists && meta.hasValidCreatedAt && meta.existingCreatedAt
            ? meta.existingCreatedAt
            : serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      const fullPayload: Record<string, unknown> = shouldIncludeRoster && safe.pvpRoster
        ? { ...coreFullPayload, pvpRoster: sanitizePvpRoster(safe.pvpRoster) }
        : coreFullPayload;
      writtenPayloadKeys = Object.keys(fullPayload);
      try {
        await setDoc(playerRef, fullPayload);
      } catch (setErr) {
        const setErrCode =
          setErr && typeof setErr === 'object' && 'code' in setErr
            ? String((setErr as { code: unknown }).code)
            : '';
        if (setErrCode !== 'permission-denied' || !shouldIncludeRoster || !safe.pvpRoster) {
          throw setErr;
        }
        writtenPayloadKeys = Object.keys(coreFullPayload);
        actualWriteMode = 'setDoc:coreOnly';
        await setDoc(playerRef, coreFullPayload);
        savedWithRoster = false;
        pvpRosterFallbackByUid.add(uid);
        console.warn(
          '[fb-sync] Core profile saved to Firestore, but live rules rejected the pvpRoster field on players/' +
            uid +
            '. Custom outfit & PvP roster upgrades are kept saved locally for this session.'
        );
      }
    }
  } catch (err) {
    const errCode =
      err && typeof err === 'object' && 'code' in err ? String((err as { code: unknown }).code) : 'unknown';
    const rawInfo = lastRawSchemaByUid.get(uid);
    const diagPayload: Record<string, unknown> = {
      caller,
      writeMode: actualWriteMode,
      errCode,
      exists: meta.exists,
      hasValidUid: meta.hasValidUid,
      hasValidCreatedAt: meta.hasValidCreatedAt,
      needsMigration: meta.needsMigration,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      usernameLen: safe.username.length,
      usernameValid: isValidUsernameFormat(safe.username),
      rawUsernameLen: rawInfo?.usernameLen ?? -1,
      rawExtraKeys: rawInfo?.extraRootKeys ?? [],
      rawMissingKeys: rawInfo?.missingRootKeys ?? [],
      rawMissingUpgrades: rawInfo?.missingUpgradeKeys ?? [],
      rawExtraUpgrades: rawInfo?.extraUpgradeKeys ?? [],
      payloadKeysCount: writtenPayloadKeys.length,
      displayNameLen: displayName.length,
      outNums: {
        skulls: safe.skulls,
        highScore: safe.highScore,
        bestWave: safe.bestWave,
        totalKills: safe.totalKills,
        pvpHeads: safe.pvpHeads,
        pvpWins: safe.pvpWins,
        pvpMatches: safe.pvpMatches,
      },
      rawNums: rawInfo?.rawNums ?? null,
      upgradesDiag: {
        maxHpLevel: safe.upgrades.maxHpLevel,
        staminaLevel: safe.upgrades.staminaLevel,
        damageLevel: safe.upgrades.damageLevel,
        drawSpeedLevel: safe.upgrades.drawSpeedLevel,
        arrows: safe.upgrades.unlockedArrows.length,
        avatars: safe.upgrades.unlockedAvatars.length,
        helmets: safe.upgrades.unlockedHelmets.length,
        chests: safe.upgrades.unlockedChests.length,
        arms: safe.upgrades.unlockedArms.length,
        replayBool: typeof safe.upgrades.replayEnabled === 'boolean',
      },
      pvpRosterDiag: safe.pvpRoster
        ? {
            keysCount: Object.keys(safe.pvpRoster).length,
            activeMode: safe.pvpRoster.activeMode,
            selectedHero: safe.pvpRoster.selectedReadymadeHero,
            unlockedCount: safe.pvpRoster.unlockedReadymadeHeroes.length,
            unlockedItems: safe.pvpRoster.unlockedReadymadeHeroes,
            lookKeysCount: Object.keys(safe.pvpRoster.customLook).length,
            look: safe.pvpRoster.customLook,
            levels: safe.pvpRoster.customLevels,
          }
        : null,
      rawUsernameMatchesSafe:
        rawInfo && typeof rawInfo.usernameLen === 'number'
          ? claimedUsernameByUid.get(uid) === safe.username
          : null,
    };
    lastWriteDiagByPath.set(`players/${uid}`, diagPayload);
    console.error('[fb-write-diag]', JSON.stringify(diagPayload));
    throw err;
  }

  // Only update module-level caches AFTER Firestore write succeeds
  if (safe.username) {
    claimedUsernameByUid.set(uid, safe.username);
  }
  const prev = maxPvpStatsByUid.get(uid) || { pvpHeads: 0, pvpWins: 0, pvpMatches: 0 };
  maxPvpStatsByUid.set(uid, {
    pvpHeads: Math.max(prev.pvpHeads, safe.pvpHeads),
    pvpWins: Math.max(prev.pvpWins, safe.pvpWins),
    pvpMatches: Math.max(prev.pvpMatches, safe.pvpMatches),
  });
  lastCloudPvpByUid.set(uid, {
    pvpHeads: safe.pvpHeads,
    pvpWins: safe.pvpWins,
    pvpMatches: safe.pvpMatches,
  });
  const preservedCreatedAt = meta.exists && meta.hasValidCreatedAt ? meta.existingCreatedAt : null;
  playerDocMetaByUid.set(uid, {
    exists: true,
    hasValidUid: true,
    hasValidCreatedAt: Boolean(preservedCreatedAt),
    existingCreatedAt: preservedCreatedAt,
    extraRootKeys: [],
    needsMigration: false,
  });
  lastSyncedSignatureByUid.set(
    uid,
    buildProfileSyncSignature(displayName, safe, savedWithRoster && !pvpRosterFallbackByUid.has(uid))
  );
  return safe;
}

export function normalizeUsername(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 20);
}

export function isValidUsernameFormat(raw: string): boolean {
  return USERNAME_REGEX.test(raw);
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const diag = path ? lastWriteDiagByPath.get(path) : undefined;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    ...(diag ? { diag } : {}),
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

function sanitizeIdList(raw: unknown, defaults: string[], maxItems: number, maxItemLen = 32): string[] {
  const arr = Array.isArray(raw) ? raw : [];
  const cleaned = arr
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim().slice(0, maxItemLen));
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

export function sanitizeUsernameField(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const cleaned = raw.trim().toLowerCase();
  return USERNAME_REGEX.test(cleaned) ? cleaned : '';
}

export function sanitizeProgress(raw: Partial<PlayerProgress> | null | undefined): PlayerProgress {
  const u = (raw?.upgrades || {}) as Partial<PlayerUpgrades>;
  const unlockedArrows = sanitizeIdList(
    u.unlockedArrows,
    ['standard', 'fire', 'ice', 'deagle', 'sword'],
    24
  );
  const unlockedAvatars = sanitizeIdList(u.unlockedAvatars, ['ronin'], 12);
  const unlockedHelmets = sanitizeIdList(u.unlockedHelmets, ['none'], 12);
  const unlockedChests = sanitizeIdList(u.unlockedChests, ['none'], 12);
  const unlockedArms = sanitizeIdList(u.unlockedArms, ['none'], 12);

  return {
    username: sanitizeUsernameField(raw?.username),
    skulls: clampInt(raw?.skulls, 0, 9999999, 0),
    highScore: clampInt(raw?.highScore, 0, 999999999, 0),
    bestWave: clampInt(raw?.bestWave, 1, 9999, 1),
    totalKills: clampInt(raw?.totalKills, 0, 99999999, 0),
    pvpHeads: clampInt(raw?.pvpHeads, 0, 999999, 0),
    pvpWins: clampInt(raw?.pvpWins, 0, 999999, 0),
    pvpMatches: clampInt(raw?.pvpMatches, 0, 999999, 0),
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
    ...(raw?.pvpRoster ? { pvpRoster: sanitizePvpRoster(raw.pvpRoster) } : {}),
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
    username: cloud.username || local.username || '',
    skulls: Math.max(cloud.skulls, local.skulls),
    highScore: Math.max(cloud.highScore, local.highScore),
    bestWave: Math.max(cloud.bestWave, local.bestWave),
    totalKills: Math.max(cloud.totalKills, local.totalKills),
    pvpHeads: Math.max(cloud.pvpHeads, local.pvpHeads),
    pvpWins: Math.max(cloud.pvpWins, local.pvpWins),
    pvpMatches: Math.max(cloud.pvpMatches, local.pvpMatches),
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
    ...((cloud.pvpRoster || local.pvpRoster)
      ? {
          pvpRoster: sanitizePvpRoster({
            activeMode: local.pvpRoster?.activeMode ?? cloud.pvpRoster?.activeMode ?? 'custom',
            selectedReadymadeHero:
              local.pvpRoster?.selectedReadymadeHero ??
              cloud.pvpRoster?.selectedReadymadeHero ??
              'crimson',
            unlockedReadymadeHeroes: Array.from(
              new Set([
                ...(cloud.pvpRoster?.unlockedReadymadeHeroes ?? []),
                ...(local.pvpRoster?.unlockedReadymadeHeroes ?? []),
              ])
            ),
            customLook: local.pvpRoster?.customLook ?? cloud.pvpRoster?.customLook,
            customLevels: {
              health: Math.max(
                cloud.pvpRoster?.customLevels.health ?? 0,
                local.pvpRoster?.customLevels.health ?? 0
              ),
              stamina: Math.max(
                cloud.pvpRoster?.customLevels.stamina ?? 0,
                local.pvpRoster?.customLevels.stamina ?? 0
              ),
              armor: Math.max(
                cloud.pvpRoster?.customLevels.armor ?? 0,
                local.pvpRoster?.customLevels.armor ?? 0
              ),
            },
          }),
        }
      : {}),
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
  playerDocMetaByUid.clear();
  claimedUsernameByUid.clear();
  maxPvpStatsByUid.clear();
  lastCloudPvpByUid.clear();
  lastRawSchemaByUid.clear();
  lastWriteDiagByPath.clear();
  lastSyncedSignatureByUid.clear();
  pvpRosterFallbackByUid.clear();
  await signOut(auth);
}

export async function getIdToken(): Promise<string | null> {
  if (!auth.currentUser) return null;
  return auth.currentUser.getIdToken();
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

  return enqueuePlayerWrite(async () => {
    let existingCloud: PlayerProgress | null = null;
    let docMeta: CloudPlayerDocMeta = {
      exists: false,
      hasValidUid: false,
      hasValidCreatedAt: false,
      existingCreatedAt: null,
      extraRootKeys: [],
      needsMigration: false,
    };
    let needsMigration = false;
    try {
      const snap = await getDoc(doc(db, 'players', uid));
      if (snap.exists()) {
        const rawCloud = snap.data() as Record<string, unknown>;
        docMeta = recordCloudSnapshotMeta(uid, rawCloud);
        needsMigration = docMeta.needsMigration;
        existingCloud = sanitizeProgress(rawCloud as Partial<PlayerProgress>);
      } else {
        playerDocMetaByUid.set(uid, docMeta);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, playerPath);
    }

    if (!currentUser.emailVerified) {
      return existingCloud ?? sanitizeProgress(localProgress);
    }

    if (!existingCloud) {
      const initial = applyMonotonicProgressFloor(uid, { ...localProgress, username: '' });
      try {
        await writePlayerDocCleanly(uid, displayName, initial, docMeta, 'loadOrInit:create');
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, playerPath);
      }

      try {
        await setDoc(doc(db, 'leaderboard', uid), {
          uid,
          displayName,
          username: initial.username,
          selectedAvatar: initial.upgrades.selectedAvatar,
          highScore: initial.highScore,
          bestWave: initial.bestWave,
          totalKills: initial.totalKills,
          pvpHeads: initial.pvpHeads,
          pvpWins: initial.pvpWins,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, lbPath);
      }
      return initial;
    }

    const { merged: rawMerged, needsCloudUpdate } = mergeLocalAndCloudProgress(
      { ...localProgress, username: existingCloud.username },
      existingCloud
    );
    const flooredMerged = applyMonotonicProgressFloor(uid, rawMerged);
    const merged: PlayerProgress = {
      ...flooredMerged,
      pvpHeads: Math.min(flooredMerged.pvpHeads, existingCloud.pvpHeads + 5),
      pvpWins: Math.min(flooredMerged.pvpWins, existingCloud.pvpWins + 5),
      pvpMatches: Math.min(flooredMerged.pvpMatches, existingCloud.pvpMatches + 5),
    };

    if (needsCloudUpdate || needsMigration) {
      try {
        await writePlayerDocCleanly(uid, displayName, merged, docMeta, 'loadOrInit:update');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, playerPath);
      }
    } else {
      lastSyncedSignatureByUid.set(uid, buildProfileSyncSignature(displayName, merged));
    }

    try {
      await setDoc(doc(db, 'leaderboard', uid), {
        uid,
        displayName,
        username: merged.username,
        selectedAvatar: merged.upgrades.selectedAvatar,
        highScore: merged.highScore,
        bestWave: merged.bestWave,
        totalKills: merged.totalKills,
        pvpHeads: merged.pvpHeads,
        pvpWins: merged.pvpWins,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, lbPath);
    }

    return merged;
  });
}

export async function savePlayerProfile(progressInput: PlayerProgress): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) return;

  const uid = currentUser.uid;
  const displayName = sanitizeDisplayName(currentUser);
  const playerPath = `players/${uid}`;
  const lbPath = `leaderboard/${uid}`;

  await enqueuePlayerWrite(async () => {
    let docMeta = playerDocMetaByUid.get(uid);
    if (!docMeta || !docMeta.exists || !docMeta.hasValidUid || !docMeta.hasValidCreatedAt || docMeta.needsMigration) {
      try {
        const snap = await getDoc(doc(db, 'players', uid));
        if (snap.exists()) {
          docMeta = recordCloudSnapshotMeta(uid, snap.data() as Record<string, unknown>);
        } else {
          docMeta = {
            exists: false,
            hasValidUid: false,
            hasValidCreatedAt: false,
            existingCreatedAt: null,
            extraRootKeys: [],
            needsMigration: false,
          };
          playerDocMetaByUid.set(uid, docMeta);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, playerPath);
      }
    }

    const progress = clampPvpDeltaForRule(
      uid,
      applyMonotonicProgressFloor(uid, progressInput),
      docMeta.exists
    );
    const includeRoster = !pvpRosterFallbackByUid.has(uid);
    const signature = buildProfileSyncSignature(displayName, progress, includeRoster);
    if (
      docMeta.exists &&
      docMeta.hasValidUid &&
      docMeta.hasValidCreatedAt &&
      !docMeta.needsMigration &&
      lastSyncedSignatureByUid.get(uid) === signature
    ) {
      return;
    }

    try {
      await writePlayerDocCleanly(uid, displayName, progress, docMeta, 'savePlayerProfile');
    } catch (error) {
      handleFirestoreError(error, docMeta.exists ? OperationType.UPDATE : OperationType.CREATE, playerPath);
    }

    try {
      await setDoc(doc(db, 'leaderboard', uid), {
        uid,
        displayName,
        username: progress.username,
        selectedAvatar: progress.upgrades.selectedAvatar,
        highScore: progress.highScore,
        bestWave: progress.bestWave,
        totalKills: progress.totalKills,
        pvpHeads: progress.pvpHeads,
        pvpWins: progress.pvpWins,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, lbPath);
    }
  });
}

export async function claimUsername(
  rawUsername: string,
  progressInput: PlayerProgress
): Promise<{ ok: boolean; username?: string; updatedProgress?: PlayerProgress; error?: string }> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) {
    return { ok: false, error: 'Please sign in with a verified Google account first.' };
  }
  const username = normalizeUsername(rawUsername);
  if (!isValidUsernameFormat(username)) {
    return {
      ok: false,
      error: 'Username must be 3-20 characters using lowercase letters, numbers, or _.',
    };
  }

  const uid = currentUser.uid;
  const displayName = sanitizeDisplayName(currentUser);
  const localSafe = sanitizeProgress(progressInput);
  const usernameRef = doc(db, 'usernames', username);
  const playerRef = doc(db, 'players', uid);
  const lbRef = doc(db, 'leaderboard', uid);

  return enqueuePlayerWrite(async () => {
    let safeProgress = localSafe;
    let existingPlayerHeads = localSafe.pvpHeads;
    let existingPlayerWins = localSafe.pvpWins;
    let existingPlayerMatches = localSafe.pvpMatches;
    let docMeta: CloudPlayerDocMeta = {
      exists: false,
      hasValidUid: false,
      hasValidCreatedAt: false,
      existingCreatedAt: null,
      extraRootKeys: [],
      needsMigration: false,
    };

    try {
      const playerSnap = await getDoc(playerRef);
      if (playerSnap.exists()) {
        const rawCloud = playerSnap.data() as Record<string, unknown>;
        docMeta = recordCloudSnapshotMeta(uid, rawCloud);
        const existingSaved = sanitizeUsernameField(rawCloud.username);
        if (existingSaved && existingSaved !== username) {
          return {
            ok: false,
            error: `Your account already has a locked username (@${existingSaved}).`,
          };
        }
        const cloudSafe = sanitizeProgress(rawCloud as Partial<PlayerProgress>);
        existingPlayerHeads = cloudSafe.pvpHeads;
        existingPlayerWins = cloudSafe.pvpWins;
        existingPlayerMatches = cloudSafe.pvpMatches;
        safeProgress = mergeLocalAndCloudProgress(localSafe, cloudSafe).merged;
        safeProgress = {
          ...safeProgress,
          pvpHeads: Math.min(Math.max(safeProgress.pvpHeads, existingPlayerHeads), existingPlayerHeads + 5),
          pvpWins: Math.min(Math.max(safeProgress.pvpWins, existingPlayerWins), existingPlayerWins + 5),
          pvpMatches: Math.min(Math.max(safeProgress.pvpMatches, existingPlayerMatches), existingPlayerMatches + 5),
        };
      } else {
        playerDocMetaByUid.set(uid, docMeta);
      }
    } catch (readErr) {
      const msg = readErr instanceof Error ? readErr.message : String(readErr);
      console.error('[claimUsername] player pre-read failed:', readErr);
      return {
        ok: false,
        error: `Could not verify your profile before claiming username: ${msg}`,
      };
    }

    try {
      const lbSnap = await getDoc(lbRef);
      if (lbSnap.exists()) {
        const lbData = lbSnap.data() as Record<string, unknown>;
        const lbHeads = typeof lbData.pvpHeads === 'number' ? Math.floor(lbData.pvpHeads) : 0;
        const lbWins = typeof lbData.pvpWins === 'number' ? Math.floor(lbData.pvpWins) : 0;
        // Respect the +5 per-write rule ceiling on players/{uid} if leaderboard drifted
        safeProgress = {
          ...safeProgress,
          pvpHeads: Math.min(Math.max(safeProgress.pvpHeads, lbHeads), existingPlayerHeads + 5),
          pvpWins: Math.min(Math.max(safeProgress.pvpWins, lbWins), existingPlayerWins + 5),
        };
      }
    } catch (lbReadErr) {
      console.warn('[claimUsername] leaderboard pre-read warning:', lbReadErr);
    }

    safeProgress = applyMonotonicProgressFloor(uid, { ...safeProgress, username });
    safeProgress = { ...safeProgress, username };

    // Step 1: Atomically reserve /usernames/{username}
    try {
      await runTransaction(db, async (tx) => {
        const existingUsernameSnap = await tx.get(usernameRef);
        if (existingUsernameSnap.exists()) {
          const ownerUid = (existingUsernameSnap.data() as { uid?: string }).uid;
          if (ownerUid !== uid) {
            throw new Error('USERNAME_TAKEN');
          }
        }
        tx.set(usernameRef, {
          uid,
          username,
          displayName,
          selectedAvatar: safeProgress.upgrades.selectedAvatar,
          pvpHeads: safeProgress.pvpHeads,
          updatedAt: serverTimestamp(),
        });
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      console.error('[claimUsername] username reservation failed:', error);
      if (msg.includes('USERNAME_TAKEN')) {
        return { ok: false, error: `@${username} is already taken. Try another handle.` };
      }
      return {
        ok: false,
        error: `Could not reserve @${username}: ${msg}`,
      };
    }

    // Step 2: Persist username & full migrated profile cleanly to /players/{uid}
    try {
      safeProgress = await writePlayerDocCleanly(uid, displayName, safeProgress, docMeta, 'claimUsername');
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      console.error('[claimUsername] player profile update failed:', error);
      return {
        ok: false,
        error: `Could not save username to profile: ${msg}`,
      };
    }

    // Step 3: Update /leaderboard/{uid}
    try {
      await setDoc(lbRef, {
        uid,
        displayName,
        username,
        selectedAvatar: safeProgress.upgrades.selectedAvatar,
        highScore: safeProgress.highScore,
        bestWave: safeProgress.bestWave,
        totalKills: safeProgress.totalKills,
        pvpHeads: safeProgress.pvpHeads,
        pvpWins: safeProgress.pvpWins,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.warn('[claimUsername] leaderboard sync warning:', error);
    }

    return { ok: true, username, updatedProgress: safeProgress };
  });
}

export async function lookupPlayerByUsername(
  rawUsername: string
): Promise<UsernameLookupResult | null> {
  const username = normalizeUsername(rawUsername);
  if (!isValidUsernameFormat(username)) return null;
  const path = `usernames/${username}`;
  try {
    const snap = await getDoc(doc(db, 'usernames', username));
    if (!snap.exists()) return null;
    const d = snap.data() as Record<string, unknown>;
    return {
      uid: typeof d.uid === 'string' ? d.uid : '',
      username: typeof d.username === 'string' ? d.username : username,
      displayName: typeof d.displayName === 'string' ? d.displayName : username,
      selectedAvatar: typeof d.selectedAvatar === 'string' ? d.selectedAvatar : 'ronin',
      pvpHeads: typeof d.pvpHeads === 'number' ? d.pvpHeads : 0,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function sendPvpInvite(
  fromUsername: string,
  target: { uid: string; username: string },
  heroId: string,
  roomId: string
): Promise<string> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) {
    throw new Error('Sign in required to send invites.');
  }
  const cleanFrom = normalizeUsername(fromUsername);
  const cleanTo = normalizeUsername(target.username);
  if (!isValidUsernameFormat(cleanFrom) || !isValidUsernameFormat(cleanTo)) {
    throw new Error('Valid usernames are required to send an invite.');
  }
  const inviteId = `inv_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const invitePath = `pvpInvites/${inviteId}`;
  try {
    await setDoc(doc(db, 'pvpInvites', inviteId), {
      fromUid: currentUser.uid,
      fromUsername: cleanFrom,
      toUid: target.uid,
      toUsername: cleanTo,
      roomId: roomId.slice(0, 64),
      heroId: heroId.slice(0, 32),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return inviteId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, invitePath);
  }
}

export function subscribeIncomingInvites(
  callback: (invites: PvpInviteRecord[]) => void
): () => void {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    callback([]);
    return () => {};
  }
  const q = query(
    collection(db, 'pvpInvites'),
    where('toUid', '==', currentUser.uid),
    limit(15)
  );
  return onSnapshot(
    q,
    (snap) => {
      const now = Date.now();
      const items: PvpInviteRecord[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        const createdAtRaw = d.createdAt as { toMillis?: () => number } | undefined;
        const createdAtMs =
          typeof createdAtRaw?.toMillis === 'function' ? createdAtRaw.toMillis() : now;
        if (d.status === 'pending' && now - createdAtMs < 10 * 60 * 1000) {
          items.push({
            id: docSnap.id,
            fromUid: String(d.fromUid || ''),
            fromUsername: String(d.fromUsername || ''),
            toUid: String(d.toUid || ''),
            toUsername: String(d.toUsername || ''),
            roomId: String(d.roomId || ''),
            heroId: String(d.heroId || 'crimson'),
            status: 'pending',
            createdAtMs,
          });
        }
      });
      items.sort((a, b) => b.createdAtMs - a.createdAtMs);
      callback(items);
    },
    (err) => {
      console.warn('Incoming invites listener warning:', err);
    }
  );
}

export async function respondToPvpInvite(
  inviteId: string,
  status: 'accepted' | 'declined' | 'cancelled'
): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) return;
  const path = `pvpInvites/${inviteId}`;
  try {
    await updateDoc(doc(db, 'pvpInvites', inviteId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Invite response warning on', path, error);
  }
}

export async function recordPvpMatchResult(
  won: boolean,
  progressInput: PlayerProgress
): Promise<PlayerProgress> {
  const currentUser = auth.currentUser;
  const rawBase = currentUser
    ? applyMonotonicProgressFloor(currentUser.uid, progressInput)
    : sanitizeProgress(progressInput);
  const next: PlayerProgress = {
    ...rawBase,
    pvpHeads: rawBase.pvpHeads + (won ? 1 : 0),
    pvpWins: rawBase.pvpWins + (won ? 1 : 0),
    pvpMatches: rawBase.pvpMatches + 1,
  };
  if (!currentUser || !currentUser.emailVerified) {
    return next;
  }

  const uid = currentUser.uid;
  const displayName = sanitizeDisplayName(currentUser);
  return enqueuePlayerWrite(async () => {
    try {
      let docMeta = playerDocMetaByUid.get(uid);
      if (!docMeta || !docMeta.exists || !docMeta.hasValidUid || !docMeta.hasValidCreatedAt || docMeta.needsMigration) {
        const snap = await getDoc(doc(db, 'players', uid));
        if (snap.exists()) {
          docMeta = recordCloudSnapshotMeta(uid, snap.data() as Record<string, unknown>);
        } else {
          docMeta = {
            exists: false,
            hasValidUid: false,
            hasValidCreatedAt: false,
            existingCreatedAt: null,
            extraRootKeys: [],
            needsMigration: false,
          };
          playerDocMetaByUid.set(uid, docMeta);
        }
      }
      const floorBase = applyMonotonicProgressFloor(uid, progressInput);
      const syncedNext: PlayerProgress = {
        ...floorBase,
        pvpHeads: floorBase.pvpHeads + (won ? 1 : 0),
        pvpWins: floorBase.pvpWins + (won ? 1 : 0),
        pvpMatches: floorBase.pvpMatches + 1,
      };
      await writePlayerDocCleanly(uid, displayName, syncedNext, docMeta, 'recordPvpMatchResult');
      await setDoc(doc(db, 'leaderboard', uid), {
        uid,
        displayName,
        username: syncedNext.username,
        selectedAvatar: syncedNext.upgrades.selectedAvatar,
        highScore: syncedNext.highScore,
        bestWave: syncedNext.bestWave,
        totalKills: syncedNext.totalKills,
        pvpHeads: syncedNext.pvpHeads,
        pvpWins: syncedNext.pvpWins,
        updatedAt: serverTimestamp(),
      });
      if (isValidUsernameFormat(syncedNext.username)) {
        await setDoc(doc(db, 'usernames', syncedNext.username), {
          uid,
          username: syncedNext.username,
          displayName,
          selectedAvatar: syncedNext.upgrades.selectedAvatar,
          pvpHeads: syncedNext.pvpHeads,
          updatedAt: serverTimestamp(),
        });
      }
      return syncedNext;
    } catch (error) {
      console.warn('recordPvpMatchResult sync warning:', error);
      return next;
    }
  });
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
        username: typeof data.username === 'string' ? data.username : '',
        selectedAvatar: typeof data.selectedAvatar === 'string' ? data.selectedAvatar : 'ronin',
        highScore: typeof data.highScore === 'number' ? data.highScore : 0,
        bestWave: typeof data.bestWave === 'number' ? data.bestWave : 1,
        totalKills: typeof data.totalKills === 'number' ? data.totalKills : 0,
        pvpHeads: typeof data.pvpHeads === 'number' ? data.pvpHeads : 0,
        pvpWins: typeof data.pvpWins === 'number' ? data.pvpWins : 0,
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

export async function setPvpPresence(params: {
  username: string;
  heroId: string;
  seekingRandom: boolean;
  roomId?: string;
}): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) return;
  const cleanUser = normalizeUsername(params.username);
  if (!isValidUsernameFormat(cleanUser)) return;
  const path = `pvpPresence/${currentUser.uid}`;
  try {
    await setDoc(doc(db, 'pvpPresence', currentUser.uid), {
      uid: currentUser.uid,
      username: cleanUser,
      heroId: (params.heroId || 'crimson').slice(0, 32),
      seekingRandom: Boolean(params.seekingRandom),
      roomId: (params.roomId || '').slice(0, 64),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('setPvpPresence warning on', path, error);
  }
}

export async function clearPvpPresence(): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) return;
  try {
    await deleteDoc(doc(db, 'pvpPresence', currentUser.uid));
  } catch {
    // Ignore cleanup errors on tab close
  }
}

export function subscribePvpPresence(
  callback: (players: PvpPresenceRecord[]) => void
): () => void {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    callback([]);
    return () => {};
  }
  const q = query(collection(db, 'pvpPresence'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const now = Date.now();
      const rows: PvpPresenceRecord[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        const tsRaw = d.updatedAt as { toMillis?: () => number } | undefined;
        const updatedAtMs = typeof tsRaw?.toMillis === 'function' ? tsRaw.toMillis() : now;
        if (now - updatedAtMs <= 45000) {
          rows.push({
            uid: typeof d.uid === 'string' ? d.uid : docSnap.id,
            username: typeof d.username === 'string' ? d.username : '',
            heroId: typeof d.heroId === 'string' ? d.heroId : 'crimson',
            seekingRandom: Boolean(d.seekingRandom),
            roomId: typeof d.roomId === 'string' ? d.roomId : '',
            updatedAtMs,
          });
        }
      });
      callback(rows);
    },
    (err) => {
      console.warn('pvpPresence listener warning:', err);
    }
  );
}

function parsePvpRoomDoc(id: string, d: Record<string, unknown>): PvpRoomSignalRecord {
  const tsRaw = d.updatedAt as { toMillis?: () => number } | undefined;
  return {
    roomId: typeof d.roomId === 'string' ? d.roomId : id,
    kind: d.kind === 'invite' ? 'invite' : 'random',
    hostUid: typeof d.hostUid === 'string' ? d.hostUid : '',
    guestUid: typeof d.guestUid === 'string' ? d.guestUid : '',
    hostUsername: typeof d.hostUsername === 'string' ? d.hostUsername : '',
    guestUsername: typeof d.guestUsername === 'string' ? d.guestUsername : '',
    hostHero: typeof d.hostHero === 'string' ? d.hostHero : 'crimson',
    guestHero: typeof d.guestHero === 'string' ? d.guestHero : '',
    offerSdp: typeof d.offerSdp === 'string' ? d.offerSdp : '',
    answerSdp: typeof d.answerSdp === 'string' ? d.answerSdp : '',
    hostCandidates: Array.isArray(d.hostCandidates) ? d.hostCandidates.filter((x): x is string => typeof x === 'string').slice(0, 25) : [],
    guestCandidates: Array.isArray(d.guestCandidates) ? d.guestCandidates.filter((x): x is string => typeof x === 'string').slice(0, 25) : [],
    status: d.status === 'active' || d.status === 'closed' ? d.status : 'waiting',
    updatedAtMs: typeof tsRaw?.toMillis === 'function' ? tsRaw.toMillis() : Date.now(),
  };
}

export async function createPvpRoomSignal(payload: {
  roomId: string;
  kind: 'random' | 'invite';
  guestUid: string;
  hostUsername: string;
  guestUsername?: string;
  hostHero: string;
  offerSdp?: string;
  hostCandidates?: string[];
}): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) {
    throw new Error('Sign in required to create a PvP room.');
  }
  const cleanHost = normalizeUsername(payload.hostUsername);
  const cleanGuest = payload.guestUsername ? normalizeUsername(payload.guestUsername) : '';
  await setDoc(doc(db, 'pvpRooms', payload.roomId), {
    roomId: payload.roomId.slice(0, 64),
    kind: payload.kind,
    hostUid: currentUser.uid,
    guestUid: payload.guestUid,
    hostUsername: cleanHost,
    guestUsername: cleanGuest,
    hostHero: payload.hostHero.slice(0, 32),
    guestHero: '',
    offerSdp: (payload.offerSdp || '').slice(0, 16000),
    answerSdp: '',
    hostCandidates: (payload.hostCandidates || []).slice(0, 25).map((c) => c.slice(0, 1024)),
    guestCandidates: [],
    status: 'waiting',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function updatePvpRoomSignal(
  roomId: string,
  patch: Partial<{
    guestUsername: string;
    guestHero: string;
    offerSdp: string;
    answerSdp: string;
    hostCandidates: string[];
    guestCandidates: string[];
    status: 'waiting' | 'active' | 'closed';
  }>
): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) return;
  const cleanPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (typeof patch.guestUsername === 'string') cleanPatch.guestUsername = normalizeUsername(patch.guestUsername);
  if (typeof patch.guestHero === 'string') cleanPatch.guestHero = patch.guestHero.slice(0, 32);
  if (typeof patch.offerSdp === 'string') cleanPatch.offerSdp = patch.offerSdp.slice(0, 16000);
  if (typeof patch.answerSdp === 'string') cleanPatch.answerSdp = patch.answerSdp.slice(0, 16000);
  if (Array.isArray(patch.hostCandidates)) {
    cleanPatch.hostCandidates = patch.hostCandidates.slice(0, 25).map((c) => c.slice(0, 1024));
  }
  if (Array.isArray(patch.guestCandidates)) {
    cleanPatch.guestCandidates = patch.guestCandidates.slice(0, 25).map((c) => c.slice(0, 1024));
  }
  if (patch.status) cleanPatch.status = patch.status;
  await updateDoc(doc(db, 'pvpRooms', roomId), cleanPatch);
}

export async function getPvpRoomSignal(roomId: string): Promise<PvpRoomSignalRecord | null> {
  const currentUser = auth.currentUser;
  if (!currentUser) return null;
  const snap = await getDoc(doc(db, 'pvpRooms', roomId));
  if (!snap.exists()) return null;
  return parsePvpRoomDoc(snap.id, snap.data() as Record<string, unknown>);
}

export function subscribePvpRoomSignal(
  roomId: string,
  callback: (room: PvpRoomSignalRecord | null) => void
): () => void {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    callback(null);
    return () => {};
  }
  return onSnapshot(
    doc(db, 'pvpRooms', roomId),
    (snap) => {
      if (!snap.exists()) {
        callback(null);
        return;
      }
      callback(parsePvpRoomDoc(snap.id, snap.data() as Record<string, unknown>));
    },
    (err) => {
      console.warn('pvpRooms listener warning:', err);
    }
  );
}

export async function deletePvpRoomSignal(roomId: string): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) return;
  try {
    await deleteDoc(doc(db, 'pvpRooms', roomId));
  } catch {
    // Ignore cleanup errors
  }
}

const bridge = {
  subscribeAuth,
  signInWithGoogle,
  signOutUser,
  getIdToken,
  loadOrInitPlayerProfile,
  savePlayerProfile,
  claimUsername,
  lookupPlayerByUsername,
  sendPvpInvite,
  subscribeIncomingInvites,
  respondToPvpInvite,
  recordPvpMatchResult,
  setPvpPresence,
  clearPvpPresence,
  subscribePvpPresence,
  createPvpRoomSignal,
  updatePvpRoomSignal,
  getPvpRoomSignal,
  subscribePvpRoomSignal,
  deletePvpRoomSignal,
  normalizeUsername,
  isValidUsernameFormat,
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
