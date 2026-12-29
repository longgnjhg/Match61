import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSharedSave } from './sharedSave';

test('a save made by another tab is taken over once, and our own never is', (t) => {
  const store = new Map<string, string>([['save', 'a']]);
  const page = new EventTarget();
  const globals = { localStorage: { getItem: (k: string) => store.get(k) ?? null }, window: page, document: page };
  for (const [name, value] of Object.entries(globals)) {
    const before = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { value, configurable: true });
    t.after(() => {
      if (before) Object.defineProperty(globalThis, name, before);
      else Reflect.deleteProperty(globalThis, name);
    });
  }
  const shared = createSharedSave('save');
  let taken = 0;
  const stop = shared.watch(() => taken++);
  const fire = (type: string) => page.dispatchEvent(new Event(type));

  store.set('save', 'ours');
  shared.saved();
  fire('visibilitychange');
  assert.equal(taken, 0);

  store.set('save', 'theirs');
  fire('storage');
  fire('visibilitychange');
  assert.equal(taken, 1);

  // Cleared browser data must not wipe the game in progress.
  store.delete('save');
  fire('storage');
  assert.equal(taken, 1);

  stop();
  store.set('save', 'later');
  fire('storage');
  assert.equal(taken, 1);
});
