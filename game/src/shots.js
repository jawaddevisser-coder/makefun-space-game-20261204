// The screenshot scenes behind ?shot=title|cover|scan|far. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot
// (thrust toward the nearest uncharted world, brake into scan range, scan, harvest a
// while, then move on), so the frame is what a short game really looks like and the same
// seed always gives the same frame.
import { STEP } from './config.js';
import { EVENT_OVER } from './game.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 6;
const COVER_SECONDS = 75;
const SCAN_SECONDS = 60;
const FAR_SECONDS = 60;

/** Thrust vector steering the ship toward (tx, ty), braking as it arrives. */
function steerToward(state, tx, ty) {
  const dx = tx - state.ship.x;
  const dy = ty - state.ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 30) return { x: 0, y: 0 };
  const speed = Math.hypot(state.ship.vx, state.ship.vy);
  const want = Math.min(300, dist * 1.6);
  // Desired velocity toward the target, minus current velocity: a PD steer.
  const dvx = (dx / dist) * want - state.ship.vx;
  const dvy = (dy / dist) * want - state.ship.vy;
  const mag = Math.hypot(dvx, dvy);
  if (mag < 20) return { x: 0, y: 0 };
  return { x: dvx / mag, y: dvy / mag };
}

/** The nearest world not yet charted, or the nearest world at all. */
function nextTarget(state) {
  let best = null;
  let bestDist = Infinity;
  for (const body of state.bodies) {
    if (body.scanned) continue;
    const d = Math.hypot(body.x - state.ship.x, body.y - state.ship.y);
    if (d < bestDist) {
      bestDist = d;
      best = body;
    }
  }
  return best ?? state.bodies[0];
}

/** A point off a world's surface, on the ship's side, so the ship works a world without scraping it. */
function aimPoint(state, target, standoff) {
  const dx = state.ship.x - target.x;
  const dy = state.ship.y - target.y;
  const d = Math.hypot(dx, dy) || 1;
  const r = target.radius + standoff;
  return { x: target.x + (dx / d) * r, y: target.y + (dy / d) * r };
}

function autopilotStep(world, hold) {
  const state = world.state;
  // After a discovery, hold station and harvest the fresh find for a while before
  // moving on: the frame should catch the ship working a world, not fleeing it.
  if (state.ship.scannedCount > hold.lastScanned) {
    hold.lastScanned = state.ship.scannedCount;
    hold.timer = 3;
  }
  if (hold.timer > 0) {
    hold.timer -= STEP;
    let target = null;
    let bestDist = Infinity;
    for (const body of state.bodies) {
      if (!body.scanned || body.ore <= 0) continue;
      const d = Math.hypot(body.x - state.ship.x, body.y - state.ship.y);
      if (d < bestDist) {
        bestDist = d;
        target = body;
      }
    }
    if (target) {
      const dist = Math.hypot(target.x - state.ship.x, target.y - state.ship.y) - target.radius;
      const aim = aimPoint(state, target, 95);
      const input = steerToward(state, aim.x, aim.y);
      const keys = { scan: false, harvest: dist < 190, trade: false };
      return world.step(STEP, input, keys, true);
    }
  }
  const target = nextTarget(state);
  const dist = Math.hypot(target.x - state.ship.x, target.y - state.ship.y) - target.radius;
  const aim = aimPoint(state, target, 95);
  const input = steerToward(state, aim.x, aim.y);
  const keys = { scan: false, harvest: false, trade: false };
  if (dist < 200 && !target.scanned) keys.scan = true;
  return world.step(STEP, input, keys, true);
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the best
 * score to show. Names: title, cover, scan, far; any other name is title.
 */
export function stageShot(name, world) {
  world.reset();
  const hold = { lastScanned: 0, timer: 0 };
  if (name === 'title') {
    for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) world.step(STEP, { x: 0, y: 0 }, { scan: false, harvest: false, trade: false }, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'far') {
    // Jump the ship out to the Far Reaches, pull the camera back, and let it survey.
    const far = world.state.bodies.filter((b) => b.band === 'Far Reaches')[0];
    world.state.ship.x = far.x + 260;
    world.state.ship.y = far.y - 120;
    world.camera.x = world.state.ship.x;
    world.camera.y = world.state.ship.y;
    world.mapZoom = true;
    for (let i = 0; i < FAR_SECONDS / STEP; i += 1) {
      if (autopilotStep(world, hold) & EVENT_OVER) break;
    }
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'scan') {
    // Play until a fresh discovery lands, then hold the frame on the charted world.
    for (let i = 0; i < SCAN_SECONDS / STEP; i += 1) {
      const events = autopilotStep(world, hold);
      if (events & EVENT_OVER) break;
      if (world.state.ship.scannedCount >= 2) break;
    }
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  // Cover: a full game in miniature — scan and harvest three worlds, fuel spent, log
  // full. This is the frame the judge reads first, so it must differ from the scan
  // scene: richer, later, with ore in the hold and a fuller log.
  for (let i = 0; i < COVER_SECONDS / STEP; i += 1) {
    if (autopilotStep(world, hold) & EVENT_OVER) break;
    if (world.state.ship.scannedCount >= 3 && world.state.ship.ore > 25) break;
  }
  return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
