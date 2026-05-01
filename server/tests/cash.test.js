import assert from 'node:assert/strict';
import test from 'node:test';

import {
  cashValue,
  generateCombinations,
  recommendCash,
  subtractCounts
} from '../src/services/cash.js';

test('generateCombinations returns exact valid note mixes', () => {
  const combinations = generateCombinations(700, {
    notes_100: 10,
    notes_200: 10,
    notes_500: 10
  });

  assert.ok(combinations.length > 0);
  assert.ok(combinations.every((item) => cashValue(item) === 700));
});

test('generateCombinations rejects impossible amounts', () => {
  assert.deepEqual(generateCombinations(750, { notes_100: 10, notes_200: 10, notes_500: 10 }), []);
  assert.deepEqual(generateCombinations(500, { notes_100: 1, notes_200: 0, notes_500: 0 }), []);
});

test('recommendCash avoids spending notes needed by forecast when possible', () => {
  const recommendation = recommendCash({
    amount: 500,
    inventory: { notes_100: 20, notes_200: 20, notes_500: 1 },
    forecastDemand: { notes_100: 5, notes_200: 5, notes_500: 5 }
  });

  assert.notEqual(recommendation, null);
  assert.equal(recommendation.notes.notes_500, 0);
});

test('subtractCounts updates each denomination independently', () => {
  assert.deepEqual(
    subtractCounts(
      { notes_100: 4, notes_200: 3, notes_500: 2 },
      { notes_100: 1, notes_200: 2, notes_500: 0 }
    ),
    { notes_100: 3, notes_200: 1, notes_500: 2 }
  );
});
