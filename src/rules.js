export const MUG_COUNT = 3;

export function createInitialState() {
  return {
    mugs: Array(MUG_COUNT).fill(false),
    marshmallow: {
      x: 0.5,
      y: 0,
      vy: 0,
      active: true,
    },
    geraldWobble: 0,
    incidents: [],
    phase: 'playing',
    lastMugServed: null,
    jointJar: 0,
    time: 0,
  };
}

export function nudge(state, direction) {
  if (state.phase !== 'playing' || !state.marshmallow.active) return;
  state.marshmallow.x = Math.max(0.05, Math.min(0.95, state.marshmallow.x + direction * 0.08));
  state.marshmallow.vy = Math.min(state.marshmallow.vy, -1.2);
  state.geraldWobble += direction * 2;
}

export function update(state, dt) {
  if (state.phase !== 'playing') return false;
  const mm = state.marshmallow;
  if (!mm.active) return false;
  mm.vy += 0.15 * dt * 60;
  mm.y += mm.vy * dt;
  if (mm.y > 0.9) {
    spill(state);
    return true;
  }
  const mugXPositions = [0.25, 0.5, 0.75];
  const mugCatchWindow = 0.1;
  for (let i = 0; i < MUG_COUNT; i++) {
    if (!state.mugs[i]) {
      const mugX = mugXPositions[i];
      if (mm.y > 0.65 && mm.y < 0.7 && Math.abs(mm.x - mugX) < mugCatchWindow) {
        catchMarshmallow(state, i);
        return true;
      }
    }
  }
  return false;
}

export function catchMarshmallow(state, mugIndex) {
  if (state.phase !== 'playing') return;
  state.mugs[mugIndex] = true;
  state.marshmallow.active = false;
  state.lastMugServed = mugIndex;
  const remaining = state.mugs.filter(filled => !filled).length;
  if (remaining === 0) {
    state.phase = 'won';
    state.jointJar += 10;
  } else {
    resetMarshmallow(state);
  }
}

export function spill(state) {
  if (state.phase !== 'playing') return;
  state.incidents.push({
    id: state.incidents.length + 1,
    description: 'Spill',
    sorries: 'Unnecessary',
  });
  state.jointJar -= 2;
  resetMarshmallow(state);
}

function resetMarshmallow(state) {
  state.marshmallow.x = 0.5;
  state.marshmallow.y = 0;
  state.marshmallow.vy = 0;
  state.marshmallow.active = true;
}

export function startNewNight(state) {
  Object.assign(state, createInitialState());
}
