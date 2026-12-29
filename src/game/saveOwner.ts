/**
 * Whose progress the save on this device is, so that two people signing in on one device do not
 * end up with each other's name, coins and levels.
 *
 * A save nobody has signed in with yet belongs to whoever does so first: that is how a guest keeps
 * their progress. From then on it is that account's, signed in or not. When another account signs
 * in, the save is put aside under its owner's name and comes back with them, as it can hold
 * progress that never reached the cloud.
 */
const OWNER_KEY = 'royal_crush_save_owner';

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/**
 * Makes the save in `saveKey` the account's own. Returns true when it was replaced and must be
 * read again; it is empty then if the account has not played on this device before.
 */
export function claimSave(saveKey: string, uid: string, store: Store = localStorage): boolean {
  try {
    const owner = store.getItem(OWNER_KEY);
    if (owner === uid) return false;
    if (owner === null) {
      store.setItem(OWNER_KEY, uid);
      return false;
    }
    const asideKey = (account: string) => `${saveKey}:${account}`;
    const theirs = store.getItem(saveKey);
    // Throws when storage is full, before anything has been replaced.
    if (theirs !== null) store.setItem(asideKey(owner), theirs);
    const mine = store.getItem(asideKey(uid));
    if (mine === null) store.removeItem(saveKey);
    else store.setItem(saveKey, mine);
    store.setItem(OWNER_KEY, uid);
    store.removeItem(asideKey(uid));
    return true;
  } catch {
    return false;
  }
}

/** The account is gone: its save stays here as a guest's, for whoever signs in next. */
export function releaseSave(store: Store = localStorage): void {
  try {
    store.removeItem(OWNER_KEY);
  } catch {
    // Storage is blocked, so there was no owner to forget.
  }
}
