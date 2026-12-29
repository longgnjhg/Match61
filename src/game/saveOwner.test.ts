import assert from 'node:assert/strict';
import { test } from 'node:test';
import { claimSave, releaseSave } from './saveOwner';

function memoryStore() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
}

test('a guest save goes to the first account, and later accounts never see it', () => {
  const store = memoryStore();
  store.setItem('save', 'guest progress');
  assert.equal(claimSave('save', 'ann', store), false);
  assert.equal(store.getItem('save'), 'guest progress');
  // Signing out and in again changes nothing.
  assert.equal(claimSave('save', 'ann', store), false);

  store.setItem('save', 'ann, never synced');
  assert.equal(claimSave('save', 'bob', store), true);
  assert.equal(store.getItem('save'), null);

  store.setItem('save', 'bob');
  assert.equal(claimSave('save', 'ann', store), true);
  assert.equal(store.getItem('save'), 'ann, never synced');
  assert.equal(claimSave('save', 'bob', store), true);
  assert.equal(store.getItem('save'), 'bob');
});

test('a save that cannot be put aside is left as it is', () => {
  const store = memoryStore();
  store.setItem('save', 'ann');
  claimSave('save', 'ann', store);
  const full = { ...store, setItem: () => { throw new Error('quota'); } };
  assert.equal(claimSave('save', 'bob', full), false);
  assert.equal(store.getItem('save'), 'ann');
});

test('a save whose account was deleted is a guest save again', () => {
  const store = memoryStore();
  store.setItem('save', 'ann');
  claimSave('save', 'ann', store);
  releaseSave(store);
  assert.equal(claimSave('save', 'ann-again', store), false);
  assert.equal(store.getItem('save'), 'ann');
});
