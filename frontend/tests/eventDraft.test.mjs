/** Tests for validating the staff event form. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { validateDraft } from '../src/utils/eventDraft.ts';

const good = { title: ' Winter Social ', venue: "Students' Union", starts: '2026-07-01T19:00', meeting: '', url: '' };

test('a valid form becomes the API body, trimmed, with London time turned into UTC', () => {
  const { payload, errors } = validateDraft(good);
  assert.deepEqual(errors, {});
  assert.deepEqual(payload, {
    title: 'Winter Social', venue: "Students' Union", starts_at: '2026-07-01T18:00:00.000Z',
    meeting_point: null, native_url: null,
  });
});

test('missing title, venue and time are reported per field', () => {
  const { payload, errors } = validateDraft({ ...good, title: '  ', venue: '', starts: '' });
  assert.equal(payload, undefined);
  assert.deepEqual(Object.keys(errors).sort(), ['starts', 'title', 'venue']);
});

test('a time skipped by the clocks going forward is refused', () => {
  assert.match(validateDraft({ ...good, starts: '2026-03-29T01:30' }).errors.starts, /doesn.t exist/);
});

test('ticket links must be http or https', () => {
  assert.ok(validateDraft({ ...good, url: 'javascript:alert(1)' }).errors.url);
  assert.ok(validateDraft({ ...good, url: 'not a link' }).errors.url);
  assert.equal(validateDraft({ ...good, url: 'https://www.qmsu.org/e/1' }).payload.native_url, 'https://www.qmsu.org/e/1');
});
