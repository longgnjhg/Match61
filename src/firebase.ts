import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  connectAuthEmulator,
  deleteUser,
  getAuth,
  signInAnonymously,
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithPopup,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  setLogLevel,
  updateDoc,
  where,
  type Firestore,
} from 'firebase/firestore/lite';
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions';
import firebaseConfig from '../firebase-applet-config.json';
import {
  buildDailyClaimFields,
  buildLeaderboardFields,
  buildProgressFields,
  sanitizeHexColor,
} from './game/cloudSave';
import type { LeaderboardEntry, PlayerProgress } from './game/types';

// Prevent Firestore Lite's internal HTTP logger from emitting noisy console errors
// (e.g. "RPC_ERROR HTTP error has no status") on Safari page reloads or flaky networks.
setLogLevel('silent');

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
let cachedDb: Firestore | null = null;

function resolveDb(): Firestore | null {
  if (cachedDb) return cachedDb;
  try {
    cachedDb = getFirestore(app, firebaseConfig.firestoreDatabaseId);
    return cachedDb;
  } catch (error) {
    console.warn('Firestore initialization deferred:', error);
    return null;
  }
}

export const db = resolveDb();
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
const functions = getFunctions(app);

// `VITE_FIREBASE_EMULATORS=true` runs sign-in, saves and payments against local emulators.
if (import.meta.env?.VITE_FIREBASE_EMULATORS === 'true') {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  if (db) connectFirestoreEmulator(db, '127.0.0.1', 8080);
  connectFunctionsEmulator(functions, '127.0.0.1', 5001);
}

async function call<Result>(name: string, data: object): Promise<Result> {
  return (await httpsCallable<object, Result>(functions, name)(data)).data;
}

export interface PaidWallet {
  balance: number;
  /** The server creates the wallet with a player's first payment, so none means none yet. */
  hasBought: boolean;
}

/** The server's paid-coin wallet for whoever is signed in, anonymously or not. */
export async function fetchPaidWallet(): Promise<PaidWallet> {
  await auth.authStateReady();
  const uid = auth.currentUser?.uid;
  if (!uid || !db) return { balance: 0, hasBought: false };
  const wallet = await getDoc(doc(db, 'wallets', uid));
  const balance = wallet.data()?.balance;
  return { balance: typeof balance === 'number' ? balance : 0, hasBought: wallet.exists() };
}

export async function currentUid(): Promise<string | null> {
  await auth.authStateReady();
  return auth.currentUser?.uid ?? null;
}

/**
 * The Android app cannot open Google's sign-in popup, so its purchases belong to an
 * anonymous account on that install.
 */
export async function ensurePurchaseAccount(): Promise<string> {
  await auth.authStateReady();
  return (auth.currentUser ?? (await signInAnonymously(auth)).user).uid;
}

export const createCheckout = (packId: string): Promise<{ url: string }> =>
  call('createCheckout', { packId });

export const redeemPlay = (
  productId: string,
  purchaseToken: string,
): Promise<{ status: 'credited' | 'pending' }> => call('redeemPlay', { productId, purchaseToken });

export const spendPaidCoins = (requestId: string, amount: number): Promise<{ balance: number }> =>
  call('spendPaidCoins', { requestId, amount });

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
  userId: string | null;
}

function isBrowserOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

function requireOnline(): void {
  if (isBrowserOffline()) throw new Error('Offline.');
}

function isTransientNetworkError(error: unknown): boolean {
  if (isBrowserOffline()) return true;
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '').toLowerCase()
      : '';
  const msg = (error instanceof Error ? error.message : String(error)).toLowerCase();

  // Never treat permission or rule denials as transient network errors.
  if (code.includes('permission') || msg.includes('permission') || msg.includes('insufficient')) {
    return false;
  }

  return (
    code === 'unavailable' ||
    code === 'deadline-exceeded' ||
    code === 'aborted' ||
    code === 'cancelled' ||
    msg.includes('load failed') ||
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('network request failed') ||
    msg.includes('http error has no status') ||
    msg.includes('request failed with error') ||
    msg.includes('timed out') ||
    msg.includes('aborted')
  );
}

function isMissingIndexError(error: unknown): boolean {
  return (error as { code?: unknown } | null)?.code === 'failed-precondition';
}

async function withNetworkRetry<T>(fn: () => Promise<T>, retries = 1): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (error) {
      if (attempt >= retries || !isTransientNetworkError(error) || isBrowserOffline()) {
        throw error;
      }
      attempt += 1;
      await new Promise((resolve) => setTimeout(resolve, 450 * attempt));
    }
  }
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    userId: auth.currentUser?.uid ?? null,
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function subscribeAuth(cb: (user: User | null) => void): () => void {
  // An anonymous purchase account is not a player sign-in as far as the game shows.
  return onAuthStateChanged(auth, (user) => cb(user?.isAnonymous ? null : user));
}

export async function signInWithGoogle(): Promise<User | null> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutPlayer(): Promise<void> {
  await signOut(auth);
}

/** Has the player sign in once more. Google only lets a recent sign-in delete an account. */
export async function confirmPlayerIdentity(): Promise<void> {
  requireOnline();
  if (!auth.currentUser) throw new Error('Not signed in.');
  await reauthenticateWithPopup(auth.currentUser, googleProvider);
}

/**
 * Deletes the leaderboard entry, the cloud save and then the account, which also signs out.
 * The account goes last, as nothing else may delete the other two: a failure can be tried again.
 */
export async function deletePlayerAccount(): Promise<void> {
  requireOnline();
  const user = auth.currentUser;
  if (!user) throw new Error('Not signed in.');
  const firestore = resolveDb();
  if (!firestore) throw new Error('Firestore is unavailable.');
  for (const path of ['leaderboard', 'players']) {
    await withNetworkRetry(() => deleteDoc(doc(firestore, path, user.uid)));
  }
  await deleteUser(user);
}

export async function fetchGlobalLeaderboard(): Promise<LeaderboardEntry[]> {
  if (isBrowserOffline()) return [];
  const firestore = resolveDb();
  if (!firestore) return [];
  const path = 'leaderboard';
  try {
    const publicEntries = [collection(firestore, path), where('isPublic', '==', true)] as const;
    const snap = await withNetworkRetry(() =>
      getDocs(query(...publicEntries, orderBy('totalScore', 'desc'), limit(50))),
    ).catch((error: unknown) => {
      // The ranked query needs the composite index in firestore.indexes.json. Until it is
      // deployed, fall back to an unranked page so the leaderboard still loads.
      if (!isMissingIndexError(error)) throw error;
      return withNetworkRetry(() => getDocs(query(...publicEntries, limit(50))));
    });
    const entries = snap.docs.map((d) => {
      const data = d.data();
      return {
        playerId: String(data.playerId ?? d.id),
        displayName: String(data.displayName ?? 'Player'),
        avatarColor: sanitizeHexColor(String(data.avatarColor ?? '#ec4899')),
        totalScore: Number(data.totalScore ?? 0),
        totalStars: Number(data.totalStars ?? 0),
        highestLevel: Number(data.highestLevel ?? 1),
        winStreak: Number(data.winStreak ?? 0),
      };
    });
    entries.sort((a, b) => b.totalScore - a.totalScore);
    return entries;
  } catch (error) {
    if (isTransientNetworkError(error)) {
      return [];
    }
    try {
      handleFirestoreError(error, OperationType.LIST, path);
    } catch {
      return [];
    }
  }
}

export async function syncLeaderboardEntry(progress: PlayerProgress): Promise<void> {
  requireOnline();
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const firestore = resolveDb();
  if (!firestore) throw new Error('Firestore is unavailable.');

  const path = `leaderboard/${user.uid}`;
  const docRef = doc(firestore, 'leaderboard', user.uid);
  const payload = {
    ...buildLeaderboardFields(progress, user.displayName),
    updatedAt: serverTimestamp(),
  };

  try {
    await withNetworkRetry(async () => {
      // Rules deployed before owners could read a missing entry answer "denied" for one, and
      // an entry that exists is always readable, so denied means there is none yet.
      const exists = await getDoc(docRef).then(
        (entry) => entry.exists(),
        (error: unknown) => {
          if ((error as { code?: unknown } | null)?.code === 'permission-denied') return false;
          throw error;
        },
      );
      if (exists) {
        await updateDoc(docRef, payload);
      } else {
        await setDoc(docRef, {
          playerId: user.uid,
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    if (isTransientNetworkError(error)) throw error;
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/** Null means no profile exists. Throws when that is not known, so nobody mistakes it for a new player. */
export async function fetchPlayerProfile(uid: string): Promise<Partial<PlayerProgress> | null> {
  requireOnline();
  const firestore = resolveDb();
  if (!firestore) throw new Error('Firestore is unavailable.');
  const path = `players/${uid}`;
  try {
    const snap = await withNetworkRetry(() => getDoc(doc(firestore, 'players', uid)));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      displayName: typeof d.displayName === 'string' ? d.displayName : undefined,
      coins: typeof d.coins === 'number' ? d.coins : undefined,
      highestLevel: typeof d.highestLevel === 'number' ? d.highestLevel : undefined,
      totalScore: typeof d.totalScore === 'number' ? d.totalScore : undefined,
      totalStars: typeof d.totalStars === 'number' ? d.totalStars : undefined,
      winStreak: typeof d.winStreak === 'number' ? d.winStreak : undefined,
      dailyStreak: typeof d.dailyStreak === 'number' ? d.dailyStreak : undefined,
      lastClaimDate: typeof d.lastClaimDate === 'string' ? d.lastClaimDate : undefined,
      boosters: d.boosters,
      levelStars: d.levelStars,
      levelBestScores: d.levelBestScores,
      sugarModeStats: d.sugarModeStats,
      claimedStarChests: d.claimedStarChests,
      claimedAchievements: d.claimedAchievements,
    };
  } catch (error) {
    if (isTransientNetworkError(error)) throw error;
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function syncPlayerProfile(
  progress: PlayerProgress,
  action: 'progress' | 'daily',
): Promise<void> {
  requireOnline();
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const firestore = resolveDb();
  if (!firestore) throw new Error('Firestore is unavailable.');

  const path = `players/${user.uid}`;
  const docRef = doc(firestore, 'players', user.uid);

  try {
    await withNetworkRetry(async () => {
      const existing = await getDoc(docRef);
      if (!existing.exists()) {
        await setDoc(docRef, {
          userId: user.uid,
          ...buildProgressFields(progress, user.displayName),
          ...buildDailyClaimFields(progress),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return;
      }
      await updateDoc(docRef, {
        ...(action === 'daily'
          ? buildDailyClaimFields(progress)
          : buildProgressFields(progress, user.displayName)),
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    if (isTransientNetworkError(error)) throw error;
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
