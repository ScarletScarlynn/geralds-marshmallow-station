import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState, nudge, update, catchMarshmallow, spill, startNewNight, MUG_COUNT } from '../src/rules.js';

test('initial state has three empty mugs and playing phase', () => {
  const state = createInitialState();
  assert.equal(state.mugs.length, 3);
  assert.equal(state.mugs.every(f => f === false), true);
  assert.equal(state.phase, 'playing');
});

test('nudge moves marshmallow and increases wobble', () => {
  const state = createInitialState();
  const startX = state.marshmallow.x;
  nudge(state, 1);
  assert.ok(state.marshmallow.x > startX);
  assert.ok(state.geraldWobble > 0);
});

test('catch fills mug and eventually wins', () => {
  const state = createInitialState();
  for (let i = 0; i < MUG_COUNT; i++) {
    state.marshmallow.x = [0.25, 0.5, 0.75][i];
    state.marshmallow.y = 0.68;
    update(state, 0.016);
    if (i < MUG_COUNT - 1) {
      assert.equal(state.phase, 'playing');
    } else {
      assert.equal(state.phase, 'won');
    }
    assert.equal(state.mugs[i], true);
  }
  assert.equal(state.phase, 'won');
});

test('spill adds incident and resets marshmallow', () => {
  const state = createInitialState();
  state.marshmallow.y = 0.95;
  update(state, 0.016);
  assert.equal(state.incidents.length, 1);
  assert.equal(state.marshmallow.active, true);
  assert.equal(state.phase, 'playing');
});
