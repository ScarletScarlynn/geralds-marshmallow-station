import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('index.html has the pokeable setup', () => {
  assert.match(html, /<canvas id=['"]game['"]>/);
  assert.match(html, /requestAnimationFrame/);
  assert.match(html, /AudioContext|webkitAudioContext/);
  assert.match(html, /pointerdown/);
  assert.match(html, /keydown/);
  assert.doesNotMatch(html, /<script[^>]+src=["']https?:\/\//);
  assert.match(html, /id=['"]restartBtn['"]|id=['"]ending['"]/);
});
