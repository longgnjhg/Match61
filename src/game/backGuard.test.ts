import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBackGuard } from './backGuard';

/** A browser history whose `back` arrives later, as the real one does. */
function fakeHistory() {
  const entries: unknown[] = [{ page: 1 }];
  let index = 0;
  let pendingBacks = 0;
  return {
    get state() {
      return entries[index];
    },
    get depth() {
      return index;
    },
    pushState(data: unknown) {
      entries.splice(index + 1, Infinity, data);
      index += 1;
    },
    back() {
      pendingBacks += 1;
    },
    /** Lets one requested step back happen. False when there was none. */
    arrive(): boolean {
      if (pendingBacks === 0) return false;
      pendingBacks -= 1;
      index -= 1;
      return true;
    },
  };
}

test('back closes one thing at a time and then leaves', () => {
  const history = fakeHistory();
  let open = 2;
  const guard = createBackGuard(history, () => {
    open -= 1;
  });
  guard.setWanted(true);
  assert.equal(history.depth, 1);
  assert.deepEqual(history.state, { page: 1, royalCrushBack: true });

  history.back();
  history.arrive();
  guard.handlePopState();
  assert.equal(open, 1);
  assert.equal(history.depth, 1, 'still guarded for what is left');

  history.back();
  history.arrive();
  guard.handlePopState();
  assert.equal(open, 0);
  guard.setWanted(false);
  assert.ok(history.arrive());
  guard.handlePopState();
  assert.equal(open, 0, 'removing the guard is not a press');
  assert.equal(history.depth, 0, 'the next press leaves the game');
});

test('closing with a button leaves no dead back press behind', () => {
  const history = fakeHistory();
  let presses = 0;
  const guard = createBackGuard(history, () => {
    presses += 1;
  });
  guard.setWanted(true);
  guard.setWanted(true);
  assert.equal(history.depth, 1, 'never more than one guard');
  guard.setWanted(false);
  history.arrive();
  guard.handlePopState();
  assert.equal(history.depth, 0);
  assert.equal(presses, 0);
});

test('opening something while the guard is being removed guards it again', () => {
  const history = fakeHistory();
  let presses = 0;
  const guard = createBackGuard(history, () => {
    presses += 1;
  });
  guard.setWanted(true);
  guard.setWanted(false);
  guard.setWanted(true);
  history.arrive();
  guard.handlePopState();
  assert.equal(presses, 0);
  assert.equal(history.depth, 1);
  assert.equal(history.arrive(), false);
});
