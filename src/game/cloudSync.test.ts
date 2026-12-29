import assert from 'node:assert/strict';
import test from 'node:test';
import { createCloudSync, describeDeleteError, describeSignInError, type CloudWrite, type RemoteProfile } from './cloudSync';
import { createDefaultProgress } from './rewards';
import type { PlayerProgress } from './types';

const at = (highestLevel: number): PlayerProgress => ({ ...createDefaultProgress(), highestLevel });

function setup(fetchProfile: (uid: string) => Promise<RemoteProfile>) {
  const writes: Array<[CloudWrite, number]> = [];
  const profiles: RemoteProfile[] = [];
  const state = { write: async () => {}, active: 0, mostActive: 0 } as {
    write: (progress: PlayerProgress, action: CloudWrite) => Promise<void>;
    active: number;
    mostActive: number;
  };
  const sync = createCloudSync({
    fetchProfile,
    write: async (progress, action) => {
      state.mostActive = Math.max(state.mostActive, ++state.active);
      try {
        await state.write(progress, action);
        writes.push([action, progress.highestLevel]);
      } finally {
        state.active--;
      }
    },
    onProfile: (remote) => profiles.push(remote),
  });
  return { sync, writes, profiles, state };
}

test('a cloud save that could not be read is never overwritten', async () => {
  let online = false;
  const { sync, writes, profiles } = setup(async () => {
    if (!online) throw new Error('unavailable');
    return { highestLevel: 80 };
  });
  assert.equal(await sync.open('a', null), null);
  await sync.save(at(2), 'progress');
  assert.deepEqual(writes, []);

  online = true;
  await sync.retry();
  assert.deepEqual(writes, [['progress', 80]]);
  assert.equal(profiles.length, 1);
});

test('a save made while the profile is loading is merged with it', async () => {
  let answer: (remote: RemoteProfile) => void = () => {};
  const { sync, writes } = setup(() => new Promise((resolve) => (answer = resolve)));
  void sync.open('a', null);
  const saved = sync.save(at(3), 'progress', 'leaderboard');
  answer({ highestLevel: 40 });
  await saved;
  assert.deepEqual(writes, [['progress', 40], ['leaderboard', 40]]);
});

test('writes go one at a time and end on the newest progress', async () => {
  const { sync, writes, state } = setup(async () => null);
  await sync.open('a', null);
  state.write = () => new Promise((resolve) => setTimeout(resolve, 5));
  const first = sync.save(at(2), 'progress');
  void sync.save(at(3), 'daily');
  void sync.save(at(4), 'progress');
  await first;
  assert.equal(state.mostActive, 1);
  assert.deepEqual(writes.at(-1)?.[1], 4);
  assert.ok(writes.some(([action, level]) => action === 'daily' && level === 4));
});

test('a failed write is kept and does not hold up the others', async () => {
  const { sync, writes, state } = setup(async () => null);
  await sync.open('a', null);
  state.write = async (_, action) => {
    if (action === 'progress') throw new Error('unavailable');
  };
  await sync.save(at(5), 'progress', 'leaderboard');
  assert.deepEqual(writes, [['leaderboard', 5]]);
  state.write = async () => {};
  await sync.retry();
  assert.deepEqual(writes.at(-1), ['progress', 5]);
});

test('one account never receives what was waiting for another', async () => {
  const answers: Record<string, (remote: RemoteProfile) => void> = {};
  const { sync, writes, profiles } = setup((uid) => new Promise((resolve) => (answers[uid] = resolve)));
  void sync.open('a', null);
  void sync.save(at(9), 'progress');
  void sync.close();
  await sync.save(at(9), 'progress');
  const opened = sync.open('b', null);
  answers.a({ highestLevel: 70 });
  answers.b(null);
  await opened;
  await sync.save(at(1), 'progress');
  assert.deepEqual(profiles, [null]);
  assert.deepEqual(writes, [['progress', 1]]);
});

test('closing the sign-in window is not an error, and others read as plain words', () => {
  assert.equal(describeSignInError({ code: 'auth/popup-closed-by-user' }), null);
  assert.match(describeSignInError({ code: 'auth/popup-blocked' }) ?? '', /pop-ups/);
  assert.doesNotMatch(describeSignInError(new Error('Firebase: Error (auth/x).')) ?? '', /Firebase/);
});

test('closing waits for a write under way, so nothing lands after an account is deleted', async () => {
  const { sync, writes, state } = setup(async () => null);
  await sync.open('a', null);
  let finish = () => {};
  state.write = () => new Promise((resolve) => (finish = resolve));
  void sync.save(at(2), 'progress', 'leaderboard');
  await new Promise((resolve) => setImmediate(resolve));
  let closed = false;
  const closing = sync.close().then(() => (closed = true));
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(closed, false);
  finish();
  await closing;
  // The leaderboard write that was still waiting is dropped.
  assert.deepEqual(writes, [['progress', 2]]);
});

test('backing out of deleting an account is not an error', () => {
  assert.equal(describeDeleteError({ code: 'auth/popup-closed-by-user' }), null);
  assert.match(describeDeleteError({ code: 'auth/user-mismatch' }) ?? '', /different Google account/);
  assert.match(describeDeleteError(new Error('x')) ?? '', /could not be deleted/);
});
