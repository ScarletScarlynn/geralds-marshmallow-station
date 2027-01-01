import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGameState, nudge, update, resetRound, TIP_THRESHOLD } from '../src/rules.js';

test('nudges tip the tower and release the next marshmallow', () => {
  const state = createGameState(400, 600);
  assert.equal(state.tower.length, 3);
  assert.equal(state.falling, null);
  let tipped = false;
  for (let i = 0; i < 10; i++) {
    tipped = nudge(state, 1, i);
    if (tipped) break;
  }
  assert.equal(tipped, true);
  assert.equal(state.tower.length, 2);
  assert.notEqual(state.falling, null);
  assert.ok(Math.abs(state.towerTilt) < TIP_THRESHOLD);
});

test('marshmallow caught inside mug width enters caught phase and increments catches', () => {
  const state = createGameState(400, 600);
  state.falling = { x: state.mug.x, y: state.mug.y - state.mug.h/2 - 5, vy: 2 };
  update(state);
  assert.equal(state.phase, 'caught');
  assert.equal(state.catches, 1);
  assert.equal(state.spills, 0);
  assert.equal(state.falling, null);
});

test('marshmallow outside mug width spills and logs a named incident with unnecessary sorries', () => {
  const state = createGameState(400, 600);
  state.falling = { x: state.mug.x + state.mug.w/2 + 20, y: state.mug.y - state.mug.h/2 - 5, vy: 2 };
  update(state);
  assert.equal(state.phase, 'spilled');
  assert.equal(state.spills, 1);
  assert.equal(state.catches, 0);
  assert.equal(state.incidents.length, 1);
  assert.match(state.incidents[0].name, /^Incident 1:/);
  assert.ok('unnecessarySorries' in state.incidents[0]);
});

test('incident tally increments only on spills, catch count only on catches', () => {
  const state = createGameState(400, 600);
  state.falling = { x: state.mug.x - 200, y: state.mug.y - state.mug.h/2 - 5, vy: 2 };
  update(state);
  resetRound(state);
  state.falling = { x: state.mug.x + 200, y: state.mug.y - state.mug.h/2 - 5, vy: 2 };
  update(state);
  resetRound(state);
  state.falling = { x: state.mug.x, y: state.mug.y - state.mug.h/2 - 5, vy: 2 };
  update(state);
  assert.equal(state.spills, 2);
  assert.equal(state.catches, 1);
  assert.equal(state.incidents.length, 2);
});
