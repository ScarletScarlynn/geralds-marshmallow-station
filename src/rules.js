export const TIP_THRESHOLD = 6;
export const GRAVITY = 0.08;
export const NUDGE_FORCE = 8;
export const CATCH_WINDOW = 22;
export const MAX_WOBBLE = 12;

const INCIDENT_NAMES = [
  'The Great Cocoa Splash',
  'The Gravity Betrayal',
  'The Side-Eye of the Butler',
  'The Overboard Marshmallow',
  'The Tray Uprising',
  'The Soggy Apology'
];

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function createGameState(width, height) {
  const radius = Math.min(width * 0.04, 28);
  const mugW = Math.min(width * 0.25, 140);
  const mugH = Math.min(height * 0.12, 70);
  const mugX = width / 2;
  const mugY = height * 0.75;
  const tower = [];
  for (let i = 0; i < 3; i++) {
    tower.push({
      x: mugX,
      y: mugY - mugH / 2 - radius * 1.5 - i * radius * 1.5,
    });
  }
  return {
    width,
    height,
    radius,
    gerald: { x: width / 2, y: height * 0.2, wobble: 0, lastNudge: 0 },
    towerTilt: 0,
    tower,
    totalMarshmallows: tower.length,
    falling: null,
    mug: { x: mugX, y: mugY, w: mugW, h: mugH },
    incidents: [],
    catches: 0,
    spills: 0,
    phase: 'playing',
    time: 0,
    nextIncidentId: 1,
  };
}

export function nudge(state, direction, time = state.time) {
  if (state.phase !== 'playing') return false;
  const dir = Math.sign(direction) || 0;
  if (dir === 0) return false;
  state.time = time;
  state.gerald.wobble = clamp(state.gerald.wobble + dir * 2, -MAX_WOBBLE, MAX_WOBBLE);
  state.gerald.lastNudge = time;
  state.towerTilt = clamp(state.towerTilt + dir * 1.5, -10, 10);

  let tipped = false;
  if (!state.falling && Math.abs(state.towerTilt) >= TIP_THRESHOLD) {
    tipped = tipTower(state);
    if (tipped) {
      state.towerTilt *= 0.5;
    }
  }
  if (state.falling) {
    state.falling.x += dir * NUDGE_FORCE;
    state.falling.vy -= 1.2;
  }
  return tipped;
}

function tipTower(state) {
  if (state.tower.length === 0) return false;
  const m = state.tower.pop();
  state.falling = { x: m.x, y: m.y, vy: 0 };
  return true;
}

export function update(state, dt = 1) {
  if (state.phase !== 'playing') return;
  state.time += dt;
  if (!state.falling) {
    state.towerTilt *= 0.95;
    if (state.time - state.gerald.lastNudge > 0.3) {
      state.gerald.wobble *= 0.95;
    }
    return;
  }
  const m = state.falling;
  m.vy += GRAVITY * dt;
  m.y += m.vy * dt;

  if (m.x - state.radius < 0) m.x = state.radius;
  if (m.x + state.radius > state.width) m.x = state.width - state.radius;

  if (state.time - state.gerald.lastNudge > 0.3) {
    state.gerald.wobble *= 0.95;
  }

  const mug = state.mug;
  const mugTop = mug.y - mug.h / 2;
  if (m.y + state.radius >= mugTop && m.y - state.radius <= mugTop + CATCH_WINDOW) {
    if (Math.abs(m.x - mug.x) < mug.w / 2) {
      catchMarshmallow(state);
    } else {
      spillMarshmallow(state);
    }
  } else if (m.y - state.radius > state.height) {
    spillMarshmallow(state);
  }
}

function catchMarshmallow(state) {
  if (!state.falling) return;
  state.falling = null;
  state.catches += 1;
  if (state.tower.length === 0 && state.catches + state.spills === state.totalMarshmallows) {
    state.phase = 'won';
  } else {
    state.phase = 'caught';
  }
}

function spillMarshmallow(state) {
  if (!state.falling) return;
  state.falling = null;
  state.spills += 1;
  state.incidents.push({
    id: state.nextIncidentId,
    name: `Incident ${state.nextIncidentId}: ${INCIDENT_NAMES[(state.nextIncidentId - 1) % INCIDENT_NAMES.length]}`,
    unnecessarySorries: Math.abs(Math.round(state.gerald.wobble)),
    time: state.time,
  });
  state.nextIncidentId += 1;
  if (state.tower.length === 0 && state.catches + state.spills === state.totalMarshmallows) {
    state.phase = 'lost';
  } else {
    state.phase = 'spilled';
  }
}

export function resetRound(state) {
  if (state.falling || state.phase === 'won' || state.phase === 'lost') return false;
  state.phase = 'playing';
  state.towerTilt = 0;
  return true;
}

export function buildClosingLog(state) {
  const lines = [
    'The storm settles over the marshmallow station.',
    'Gerald straightens his apron and offers a slow, dignity-restoring bow.',
    'The marshmallow graveyard observes a moment of silence.',
  ];
  lines.push(`Marshmallows served: ${state.catches}. Spills: ${state.spills}. Incidents logged: ${state.incidents.length}.`);
  if (state.incidents.length > 0) {
    lines.push('Incident log:');
  }
  for (const incident of state.incidents) {
    lines.push(`  ${incident.name} — ${incident.unnecessarySorries} unnecessary sorries.`);
  }
  if (state.phase === 'won') {
    lines.push('The final mug is served, and the cocoa is at peace.');
  } else if (state.phase === 'lost') {
    lines.push('The station has gone dark, but the graveyard will be remembered.');
  }
  return lines;
}

export function buildJarReport(state) {
  const earned = state.catches * 2;
  const costs = state.spills * 1;
  const netCredits = Math.max(0, earned - costs);
  return {
    catches: state.catches,
    spills: state.spills,
    earnedCredits: earned,
    cleanupCosts: costs,
    netCredits,
    text: `Joint jar report: ${state.catches} catches put ${earned} credits in, ${state.spills} spills took ${costs} cleanup credits out. Net for the blanket fund: ${netCredits} credits.`
  };
}
