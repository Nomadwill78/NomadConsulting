import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const S = require('../website/mach-iv/scoring.js');

test('Mach IV has 20 items and 10 reverse-keyed', () => {
  assert.equal(S.MACH_IV_ITEMS.length, 20);
  assert.equal(S.MACH_IV_ITEMS.filter((i) => i.reverse).length, 10);
  assert.deepEqual(
    S.MACH_IV_ITEMS.map((i, n) => (i.reverse ? n + 1 : null)).filter(Boolean),
    [3, 4, 6, 7, 9, 10, 11, 14, 16, 17]
  );
});

test('all neutral answers score the midpoint of 80', () => {
  assert.equal(S.scoreMachIV(Array(20).fill(4)).total, 80);
});

test('agreeing with everything scores the midpoint, not the maximum', () => {
  // 10 forward items at 7 (70) + 10 reverse items at 8-7=1 (10) = 80
  assert.equal(S.scoreMachIV(Array(20).fill(7)).total, 80);
});

test('maximum and minimum Mach answers', () => {
  const max = S.MACH_IV_ITEMS.map((i) => (i.reverse ? 1 : 7));
  const min = S.MACH_IV_ITEMS.map((i) => (i.reverse ? 7 : 1));
  assert.equal(S.scoreMachIV(max).total, 140);
  assert.equal(S.scoreMachIV(min).total, 20);
});

test('Mach IV rejects missing or out-of-range answers', () => {
  assert.throws(() => S.scoreMachIV(Array(19).fill(4)));
  assert.throws(() => S.scoreMachIV([...Array(19).fill(4), 8]));
  assert.throws(() => S.scoreMachIV([...Array(19).fill(4), null]));
});

test('opportunity levels follow the plan thresholds', () => {
  assert.equal(S.opportunityLevel(12), 'low');
  assert.equal(S.opportunityLevel(13), 'elevated');
  assert.equal(S.opportunityLevel(24), 'elevated');
  assert.equal(S.opportunityLevel(25), 'high');
});

test('elevated opportunity with a missing information channel counts as high', () => {
  const ind = Array(20).fill(0);
  ind[0] = 2; // indicator 1
  for (let i = 4; i < 10; i++) ind[i] = 2; // total 14, elevated
  assert.equal(S.opportunitySignalHigh(ind), true);
  const ind2 = Array(20).fill(0);
  for (let i = 10; i < 17; i++) ind2[i] = 2; // total 14 from power indicators only
  assert.equal(S.opportunitySignalHigh(ind2), false);
});

test('behavior signal: one high or two elevated', () => {
  assert.equal(S.behaviorSignalHigh({ conductMean: 2.6, flaggedItems: 0, peopleTotal: 0 }), true);
  assert.equal(S.behaviorSignalHigh({ conductMean: 2.2, flaggedItems: 1, peopleTotal: 0 }), true);
  assert.equal(S.behaviorSignalHigh({ conductMean: 2.2, flaggedItems: 0, peopleTotal: 1 }), false);
  assert.equal(S.behaviorSignalHigh({ conductMean: null, flaggedItems: null, peopleTotal: 3 }), true);
});

test('tiers', () => {
  const low = Array(20).fill(0);
  const high = Array(20).fill(2);
  const quiet = { conductMean: 1.5, flaggedItems: 0, peopleTotal: 0 };
  const loud = { conductMean: 3, flaggedItems: 2, peopleTotal: 4 };
  assert.equal(S.assess({ indicators: low, behavior: quiet, overrides: [] }).tier, 1);
  assert.equal(S.assess({ indicators: high, behavior: quiet, overrides: [] }).tier, 2);
  assert.equal(S.assess({ indicators: low, behavior: loud, overrides: [] }).tier, 3);
  assert.equal(S.assess({ indicators: high, behavior: loud, overrides: [] }).tier, 4);
  assert.equal(S.assess({ indicators: low, behavior: quiet, overrides: ['diversion'] }).tier, 4);
});

test('top gaps list indicators scored 2 in priority order', () => {
  const ind = Array(20).fill(0);
  ind[16] = 2; ind[8] = 2; ind[0] = 2; ind[12] = 1;
  const r = S.assess({ indicators: ind, behavior: {}, overrides: [] });
  assert.deepEqual(r.gaps.map((g) => g.number), [1, 9, 17]);
});

test('a board-staff gap of 1.0 or more is an elevated signal', () => {
  assert.equal(S.behaviorLevels({ boardMean: 1, staffMean: 3 }).gap, 'elevated');
  assert.equal(S.behaviorLevels({ boardMean: 2.4, staffMean: 1.5 }).gap, 'low');
  assert.equal(S.behaviorLevels({ boardMean: 2 }).gap, null);
});

test('a board-staff gap cannot be averaged away (review finding)', () => {
  // Board 1 and staff 3 average to 2.0; the gap must still push the result to Tier 3.
  const r = S.assess({
    indicators: Array(20).fill(0),
    behavior: { conductMean: 2, flaggedItems: 0, peopleTotal: 0, boardMean: 1, staffMean: 3 },
    overrides: []
  });
  assert.equal(r.behaviorLevels.gap, 'elevated');
  assert.equal(r.tier, 3);
});

test('unpaid hours from paid staff raise a counsel notice at any tier (review finding)', () => {
  const signals = Array(10).fill(false);
  signals[6] = true; // C7
  const r = S.assess({ indicators: Array(20).fill(0), behavior: { conductMean: 1.2, flaggedItems: 0 }, signals, overrides: [] });
  assert.equal(r.tier, 1);
  assert.deepEqual(r.counselNotices, ['unpaid_hours']);
  assert.equal(r.behaviorLevels.people, 'low');
  const none = S.assess({ indicators: Array(20).fill(0), behavior: {}, signals: Array(10).fill(false), overrides: [] });
  assert.deepEqual(none.counselNotices, []);
});
