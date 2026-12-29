import type { User } from 'firebase/auth';
import * as firebaseCloud from './firebase';
import type { CloudWrite } from './game/cloudSync';
import type { LeaderboardEntry, PlayerProgress } from './game/types';

/** Reports the signed-in user, or null when signed out. The game stays playable if offline. */
export function subscribeAuth(cb: (user: User | null) => void): () => void {
  try {
    return firebaseCloud.subscribeAuth(cb);
  } catch {
    return () => {};
  }
}

export const signInWithGoogle = async (): Promise<User | null> => firebaseCloud.signInWithGoogle();

export const signOutPlayer = async (): Promise<void> => firebaseCloud.signOutPlayer();

export const confirmPlayerIdentity = async (): Promise<void> =>
  firebaseCloud.confirmPlayerIdentity();

export const deletePlayerAccount = async (): Promise<void> => firebaseCloud.deletePlayerAccount();

export const fetchGlobalLeaderboard = (): Promise<LeaderboardEntry[]> =>
  firebaseCloud.fetchGlobalLeaderboard().catch(() => []);

/** Null means no profile exists yet; rejects when that could not be found out. */
export const fetchPlayerProfile = async (uid: string): Promise<Partial<PlayerProgress> | null> =>
  firebaseCloud.fetchPlayerProfile(uid);

/** Rejects when the write did not happen. Go through game/cloudSync.ts, which orders and retries. */
export const writeToCloud = async (progress: PlayerProgress, action: CloudWrite): Promise<void> =>
  action === 'leaderboard'
    ? firebaseCloud.syncLeaderboardEntry(progress)
    : firebaseCloud.syncPlayerProfile(progress, action);

export const fetchPaidWallet = async () => firebaseCloud.fetchPaidWallet();

export const currentUid = async (): Promise<string | null> => firebaseCloud.currentUid();

export const ensurePurchaseAccount = async (): Promise<string> =>
  firebaseCloud.ensurePurchaseAccount();

export const createCheckout = async (packId: string): Promise<{ url: string }> =>
  firebaseCloud.createCheckout(packId);

export const redeemPlay = async (productId: string, purchaseToken: string) =>
  firebaseCloud.redeemPlay(productId, purchaseToken);

export const spendPaidCoins = async (requestId: string, amount: number) =>
  firebaseCloud.spendPaidCoins(requestId, amount);
