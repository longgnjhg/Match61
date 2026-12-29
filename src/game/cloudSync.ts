import { mergeRemotePlayerProfile } from './rewards';
import type { PlayerProgress } from './types';

export type RemoteProfile = Partial<PlayerProgress> | null;
export type CloudWrite = 'progress' | 'daily' | 'leaderboard';

export interface CloudBackend {
  /** Null means the player has no saved profile. Must throw when that is not known. */
  fetchProfile(uid: string): Promise<RemoteProfile>;
  /** Must throw when the write did not happen, so that it can be tried again. */
  write(progress: PlayerProgress, action: CloudWrite): Promise<void>;
  /** The cloud profile has been read: the game should merge it into its own progress. */
  onProfile(remote: RemoteProfile, authName: string | null): void;
}

/**
 * Sends progress to the cloud without ever losing what is already there.
 *
 * Nothing is written until the account's profile has been read and merged, as a write from a
 * new device would otherwise replace the player's save. Writes go one at a time and always
 * carry the newest progress, so a slow one cannot land on top of a later one. Whatever fails
 * waits for the next save, or for `retry`.
 */
export function createCloudSync(backend: CloudBackend) {
  let account: { uid: string; authName: string | null } | null = null;
  let loading: Promise<{ remote: RemoteProfile } | null> | null = null;
  let pending: { progress: PlayerProgress; actions: Set<CloudWrite> } | null = null;
  let draining = false;
  let writing: Promise<unknown> = Promise.resolve();

  /** Reads the profile once per sign-in. Resolves to null when it could not be read. */
  function load(): Promise<{ remote: RemoteProfile } | null> {
    const owner = account;
    if (!owner) return Promise.resolve(null);
    if (loading) return loading;
    const attempt = (async () => {
      try {
        const remote = await backend.fetchProfile(owner.uid);
        if (account !== owner) return null;
        if (pending) {
          pending.progress = mergeRemotePlayerProfile(pending.progress, remote, owner.authName);
        }
        backend.onProfile(remote, owner.authName);
        return { remote };
      } catch {
        if (account === owner) loading = null;
        return null;
      }
    })();
    loading = attempt;
    return attempt;
  }

  async function drain(): Promise<void> {
    if (draining) return;
    draining = true;
    try {
      while (account && pending) {
        const owner = account;
        if (!(await load())) {
          if (account === owner) return;
          continue;
        }
        const job = pending;
        pending = null;
        if (!job) continue;
        const failed = new Set<CloudWrite>();
        for (const action of job.actions) {
          if (account !== owner) break;
          writing = backend.write(job.progress, action).catch(() => failed.add(action));
          await writing;
        }
        if (account === owner && failed.size > 0) {
          // Saves made meanwhile are newer, so only the names of the failed writes carry over.
          const newer = pending as typeof job | null;
          pending = {
            progress: newer?.progress ?? job.progress,
            actions: new Set([...failed, ...(newer?.actions ?? [])]),
          };
          return;
        }
      }
    } finally {
      draining = false;
    }
  }

  return {
    /** Call when someone signs in. Safe to repeat for the same account. */
    open(uid: string, authName: string | null) {
      if (account?.uid !== uid) {
        account = { uid, authName };
        loading = null;
        pending = null;
      }
      return load();
    },
    /** Drops what is unsent. Resolves once no write is under way either. */
    async close(): Promise<void> {
      account = null;
      loading = null;
      pending = null;
      await writing;
    },
    /** Does nothing while signed out. */
    save(progress: PlayerProgress, ...actions: CloudWrite[]): Promise<void> {
      if (!account) return Promise.resolve();
      pending = { progress, actions: new Set([...(pending?.actions ?? []), ...actions]) };
      return drain();
    },
    /** Tries again after a failure, for example when the connection returns. */
    async retry(): Promise<void> {
      await load();
      await drain();
    },
  };
}

/** What to tell the player when Google sign-in fails. Null when they simply closed it. */
export function describeSignInError(error: unknown): string | null {
  switch ((error as { code?: unknown } | null)?.code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
    case 'auth/user-cancelled':
      return null;
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in window. Allow pop-ups for this site and try again.';
    case 'auth/network-request-failed':
      return 'No connection. Check your internet and try again.';
    default:
      return 'Unable to sign in with Google right now.';
  }
}

/** What to tell the player when their account could not be deleted. Null when they backed out. */
export function describeDeleteError(error: unknown): string | null {
  switch ((error as { code?: unknown } | null)?.code) {
    case 'auth/user-mismatch':
      return 'That is a different Google account. Choose the one you are signed in with.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
    case 'auth/user-cancelled':
    case 'auth/popup-blocked':
    case 'auth/network-request-failed':
      return describeSignInError(error);
    default:
      return 'Your account could not be deleted. Check your connection and try again.';
  }
}
