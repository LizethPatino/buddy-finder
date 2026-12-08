/** Tests for converting between UTC and London wall-clock time (GMT and BST). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { fromLondonInput, toLondonInput } from '../src/utils/londonTime.ts';

test('winter (GMT): London time equals UTC', () => {
  assert.equal(fromLondonInput('2026-12-09T19:00'), '2026-12-09T19:00:00.000Z');
  assert.equal(toLondonInput('2026-12-09T19:00:00Z'), '2026-12-09T19:00');
});

test('summer (BST): London is one hour ahead of UTC', () => {
  assert.equal(fromLondonInput('2026-07-01T19:00'), '2026-07-01T18:00:00.000Z');
  assert.equal(toLondonInput('2026-07-01T18:00:00Z'), '2026-07-01T19:00');
});

test('round trip keeps the same wall time', () => {
  for (const wall of ['2026-01-15T09:30', '2026-03-29T03:00', '2026-10-25T00:59', '2026-08-31T23:45']) {
    assert.equal(toLondonInput(fromLondonInput(wall)), wall);
  }
});

test('the hour skipped when clocks go forward is rejected', () => {
  assert.equal(fromLondonInput('2026-03-29T01:30'), null);
});

test('malformed values are rejected', () => {
  assert.equal(fromLondonInput(''), null);
  assert.equal(fromLondonInput('9 Dec 2026'), null);
});
