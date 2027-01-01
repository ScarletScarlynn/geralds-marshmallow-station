import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGameState, nudge, update, resetRound, buildClosingLog, buildJarReport, TIP_THRESHOLD, NUDGE_FORCE } from '../src/rules.js';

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

test('nudging with an empty tower does not report a tip', () => {
  const state = createGameState(400, 600);
  state.tower = [];
  const tipped = nudge(state, 1, 0);
  assert.equal(tipped, false);
  assert.equal(state.falling, null);
});

test('nudging while falling moves the marshmallow and kicks it upward', () => {
  const state = createGameState(400, 600);
  state.falling = { x: state.mug.x, y: state.mug.y - 50, vy: 3 };
  const tipped = nudge(state, 1, 10);
  assert.equal(tipped, false);
  assert.equal(state.falling.x, state.mug.x + NUDGE_FORCE);
  assert.equal(state.falling.vy, 3 - 1.2);
});

test('winning after catching all marshmallows with empty tower', () => {
  const state = createGameState(400, 600);
  state.totalMarshmallows = 3;
  state.catches = 2;
  state.tower = [];
  state.falling = { x: state.mug.x, y: state.mug.y - state.mug.h/2 - 5, vy: 2 };
  update(state);
  assert.equal(state.phase, 'won');
  assert.equal(state.catches, 3);
  assert.equal(state.spills, 0);
});

test('losing after spilling with empty tower', () => {
  const state = createGameState(400, 600);
  state.totalMarshmallows = 3;
  state.spills = 2;
  state.tower = [];
  state.falling = { x: state.mug.x + state.mug.w/2 + 20, y: state.mug.y - state.mug.h/2 - 5, vy: 2 };
  update(state);
  assert.equal(state.phase, 'lost');
  assert.equal(state.spills, 3);
  assert.equal(state.catches, 0);
});

test('resetRound does not restart terminal win or loss phases', () => {
  const state = createGameState(400, 600);
  state.phase = 'won';
  assert.equal(resetRound(state), false);
  state.phase = 'lost';
  assert.equal(resetRound(state), false);
});

test('resetRound restarts round after non-terminal catch or spill', () => {
  const state = createGameState(400, 600);
  state.phase = 'caught';
  assert.equal(resetRound(state), true);
  assert.equal(state.phase, 'playing');
  state.phase = 'spilled';
  assert.equal(resetRound(state), true);
  assert.equal(state.phase, 'playing');
});

test('buildClosingLog includes Gerald bow, graveyard silence, and final mug line when won', () => {
  const state = createGameState(400, 600);
  state.phase = 'won';
  state.catches = 3;
  state.spills = 0;
  state.incidents = [];
  const lines = buildClosingLog(state);
  assert.ok(lines.some(line => line.includes('Gerald')));
  assert.ok(lines.some(line => line.includes('moment of silence')));
  assert.ok(lines.some(line => line.includes('final mug is served')));
});

test('buildClosingLog includes incident log entries and lost line when lost', () => {
  const state = createGameState(400, 600);
  state.phase = 'lost';
  state.catches = 0;
  state.spills = 3;
  state.incidents = [{ id: 1, name: 'Incident 1: The Great Cocoa Splash', unnecessarySorries: 2, time: 1 }];
  const lines = buildClosingLog(state);
  assert.ok(lines.some(line => line.includes('Incident 1:')));
  assert.ok(lines.some(line => line.includes('station has gone dark')));
});

test('buildJarReport calculates credits and cleanup costs', () => {
  const state = createGameState(400, 600);
  state.catches = 2;
  state.spills = 1;
  const report = buildJarReport(state);
  assert.equal(report.earnedCredits, 4);
  assert.equal(report.cleanupCosts, 1);
  assert.equal(report.netCredits, 3);
  assert.match(report.text, /Net for the blanket fund: 3 credits/);
});
