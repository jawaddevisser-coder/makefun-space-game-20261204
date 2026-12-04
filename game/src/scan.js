// Scanning and harvesting: hold near a world to chart it, then mine it. A scan takes a
// moment and answers with a discovery; a harvest trickles ore out of a scanned world
// until it runs dry. Both are the ship's work, and the log records every find.
import { HARVEST, SCAN, SCORE } from './config.js';
import { PLANET_TYPES } from './planets.js';

export function nearestBody(state, range) {
  let best = null;
  let bestDist = range;
  for (const body of state.bodies) {
    const d = Math.hypot(body.x - state.ship.x, body.y - state.ship.y) - body.radius;
    if (d < bestDist) {
      bestDist = d;
      best = body;
    }
  }
  return best;
}

/**
 * Advance scanning/harvesting for one step. `keys` holds scan/harvest held flags.
 * Returns events the game turns into log lines and sounds.
 */
export function stepSurvey(state, keys, dt) {
  const events = [];
  const target = nearestBody(state, Math.max(SCAN.range, HARVEST.range));
  state.surveyTarget = target;
  if (!target) {
    for (const body of state.bodies) body.scanProgress = Math.max(0, body.scanProgress - dt * 0.5);
    return events;
  }
  const dist = Math.hypot(target.x - state.ship.x, target.y - state.ship.y) - target.radius;
  if (keys.scan && !target.scanned && dist < SCAN.range) {
    target.scanProgress += dt / SCAN.seconds;
    if (target.scanProgress >= 1) {
      target.scanned = true;
      target.scanProgress = 1;
      state.ship.data += target.dataValue;
      state.ship.scannedCount += 1;
      state.score += SCORE.discovery + target.dataValue * SCORE.dataPoint;
      events.push({ type: 'discovery', body: target });
    }
  } else if (target.scanned && keys.harvest && target.ore > 0 && dist < HARVEST.range) {
    const gained = Math.min(target.ore, HARVEST.orePerSecond * dt);
    target.ore -= gained;
    state.ship.ore += gained;
    state.ship.harvestedTotal += gained;
    state.score += gained * SCORE.orePoint;
    state.harvestTick += dt;
    if (state.harvestTick > 2) {
      state.harvestTick = 0;
      events.push({ type: 'harvest', body: target, amount: HARVEST.orePerSecond * 2 });
    }
  }
  return events;
}

/** One line for the discovery log when a world is charted. */
export function discoveryLine(body) {
  const type = PLANET_TYPES[body.type];
  if (body.kind === 'station') {
    return `CHARTED ${body.name} — ${type.label} "${body.epithet}" · +${body.dataValue} DATA · trade ore for fuel here`;
  }
  return `CHARTED ${body.name} — ${type.label} "${body.epithet}" · ${body.ore} ${type.oreName} · +${body.dataValue} DATA`;
}
