// Run with: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { formatTime, parseTime, clipName } from './time.js';

test('formats times', () => {
  assert.equal(formatTime(0), '0:00.0');
  assert.equal(formatTime(59.96), '1:00.0');
  assert.equal(formatTime(3723.5), '1:02:03.5');
});

test('parses times and rejects junk', () => {
  assert.equal(parseTime('90'), 90);
  assert.equal(parseTime('1:30.5'), 90.5);
  assert.equal(parseTime('1:02:03'), 3723);
  for (const bad of ['', 'abc', '-1', '1:', '1:2:3:4']) assert.equal(parseTime(bad), null);
});

test('builds a safe clip file name', () => {
  assert.equal(clipName('My talk.mov', 0, 5, 65), 'My talk_clip1_0-05.0_1-05.0.mp4');
});
