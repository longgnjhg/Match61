import assert from 'node:assert/strict';
import test from 'node:test';
import { getActiveDailyChallengeStreak, recordDailyChallengeCompletion } from './dailyChallenge';
import { createDefaultProgress } from './rewards';

test('a Daily Blitz streak shows until a whole day is missed', () => {
  const day1 = recordDailyChallengeCompletion(createDefaultProgress(), 1000, '2026-12-31').updated;
  const { dailyChallenge } = recordDailyChallengeCompletion(day1, 1000, '2027-01-01').updated;

  assert.equal(getActiveDailyChallengeStreak(dailyChallenge, new Date('2027-01-01T23:59:00Z')), 2);
  assert.equal(getActiveDailyChallengeStreak(dailyChallenge, new Date('2027-01-02T23:59:00Z')), 2);
  assert.equal(getActiveDailyChallengeStreak(dailyChallenge, new Date('2027-01-03T00:00:00Z')), 0);
  assert.equal(getActiveDailyChallengeStreak(undefined), 0);
});
