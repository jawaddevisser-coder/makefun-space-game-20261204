// The world: one seeded star system, the survey ship in it, and the mission clock. The
// game moves between title, play, paused and mission report; a mission ends when the fuel
// runs dry, the hull gives out, every world is charted, or the captain calls it done.
import { FUEL, SCORE, STEP, WORLD } from './config.js';
import { createRandom } from './random.js';
import { allBodies, bandFor, buildSystem } from './map.js';
import { createShip, stepShip } from './ship.js';
import { discoveryLine, stepSurvey } from './scan.js';
import { stepResources, tradeAtStation } from './resources.js';
import { createLog, logLine } from './log.js';

export const EVENT_OVER = 1;
export const EVENT_DISCOVERY = 2;

export function createWorld(random) {
  const world = {
    random,
    system: null,
    bodies: [],
    ship: null,
    log: null,
    score: 0,
    time: 0,
    flareTimer: 26,
    flareActive: 0,
    surveyTarget: null,
    harvestTick: 0,
    coronaNote: 0,
    scrapeNote: 0,
    fuelEmpty: false,
    mapZoom: false,
    over: false,
    overReason: '',
    camera: { x: 0, y: 0, zoom: 1 },
    state: null,
  };
  world.reset = () => resetWorld(world);
  world.step = (dt, input, keys, demo) => stepWorld(world, dt, input, keys, demo);
  world.reset();
  return world;
}

function resetWorld(world) {
  world.system = buildSystem(world.random);
  world.bodies = allBodies(world.system);
  world.ship = createShip();
  world.log = createLog();
  world.score = 0;
  world.time = 0;
  world.flareTimer = 26;
  world.flareActive = 0;
  world.surveyTarget = null;
  world.harvestTick = 0;
  world.coronaNote = 0;
  world.scrapeNote = 0;
  world.fuelEmpty = false;
  world.mapZoom = false;
  world.over = false;
  world.overReason = '';
  world.camera = { x: world.ship.x, y: world.ship.y, zoom: 1 };
  logLine(world.log, `Mission start — chart the ${world.system.starName} system (${world.system.starClass}).`);
  logLine(world.log, 'Fuel is the clock: thrust burns it, the star refills it, stations trade ore for it.');
  logLine(world.log, 'Far worlds pay best. Scan with E, harvest with F.');
  world.state = {
    ship: world.ship,
    system: world.system,
    bodies: world.bodies,
    log: world.log,
    score: world.score,
    time: world.time,
    camera: world.camera,
    mapZoom: world.mapZoom,
    flareActive: world.flareActive,
    surveyTarget: world.surveyTarget,
    overReason: world.overReason,
    over: world.over,
  };
  return world.state;
}

function stepWorld(world, dt, input, keys, demo) {
  let events = 0;
  world.time += dt;
  world.log.time = world.time;
  const ship = world.ship;
  // Planets and stations drift on their orbits.
  for (const body of world.bodies) {
    body.orbitAngle += body.orbitSpeed * dt;
    body.x = Math.cos(body.orbitAngle) * body.orbitRadius;
    body.y = Math.sin(body.orbitAngle) * body.orbitRadius;
  }
  // Solar flare: a gust from the star that shoves the ship and warns the log.
  world.flareTimer -= dt;
  if (world.flareTimer <= 0 && world.flareActive <= 0) {
    world.flareActive = 3;
    world.flareTimer = 34 + world.random.next() * 20;
    logLine(world.log, 'SOLAR FLARE — the star throws a gust across the system!');
    events |= 4;
  }
  if (world.flareActive > 0) {
    world.flareActive -= dt;
    const d = Math.max(1, Math.hypot(ship.x, ship.y));
    ship.vx += (ship.x / d) * 260 * dt;
    ship.vy += (ship.y / d) * 260 * dt;
  }
  // Wormhole anomaly: fly in and the ship is thrown to the far side, rich and strange.
  const anomaly = world.system.anomaly;
  if (!anomaly.used && Math.hypot(ship.x - anomaly.x, ship.y - anomaly.y) < anomaly.radius) {
    anomaly.used = true;
    const far = world.bodies.filter((b) => b.band === 'Far Reaches')[0];
    const target = far ?? world.bodies[world.bodies.length - 1];
    ship.x = target.x + 320;
    ship.y = target.y - 160;
    ship.vx = 0;
    ship.vy = 0;
    ship.data += 12;
    world.score += 12 * SCORE.dataPoint;
    logLine(world.log, 'WORMHOLE — thrown across the system! +12 DATA from the transit readings.');
    events |= 8;
  }
  const burned = stepShip(ship, input, dt);
  ship.fuel = Math.max(0, ship.fuel - burned);
  for (const event of stepSurvey(world, keys, dt)) {
    if (event.type === 'discovery') {
      logLine(world.log, discoveryLine(event.body));
      events |= EVENT_DISCOVERY;
    } else if (event.type === 'harvest') {
      logLine(world.log, `Harvested ore from ${event.body.name} (+${event.amount.toFixed(0)} ORE).`);
    }
  }
  if (keys.trade) {
    const gained = tradeAtStation(world);
    if (gained > 0) {
      logLine(world.log, `Traded 10 ORE for +${gained} FUEL at a derelict station.`);
      events |= 16;
    } else if (gained === -1) logLine(world.log, 'Station trade needs 10 ORE — harvest a world first.');
    else if (gained === -2) logLine(world.log, 'Fuel tanks already full.');
  }
  for (const event of stepResources(world, dt)) {
    if (event.type === 'corona') logLine(world.log, `Skimming the corona: +${event.amount} FUEL, hull heating up.`);
    else if (event.type === 'scrape') logLine(world.log, `Hull scrape on ${event.body.name} — keep clear of the surface.`);
    else if (event.type === 'fuel-empty') {
      logLine(world.log, 'FUEL EMPTY — the Kestrel drifts. Mission over.');
      endMission(world, 'Out of fuel');
    } else if (event.type === 'hull-lost') {
      logLine(world.log, 'HULL LOST — the Kestrel breaks apart. Mission over.');
      endMission(world, 'Hull lost');
    }
  }
  if (!world.over && world.ship.scannedCount >= world.bodies.length) {
    world.score += SCORE.surveyComplete;
    logLine(world.log, `SURVEY COMPLETE — every world in the ${world.system.starName} system charted! +${SCORE.surveyComplete} PTS.`);
    endMission(world, 'Survey complete');
  }
  // Camera follows the ship; map zoom pulls back to show the whole system.
  const targetZoom = world.mapZoom ? 0.42 : 1;
  world.camera.zoom += (targetZoom - world.camera.zoom) * Math.min(1, dt * 4);
  world.camera.x += (ship.x - world.camera.x) * Math.min(1, dt * 5);
  world.camera.y += (ship.y - world.camera.y) * Math.min(1, dt * 5);
  world.state.score = world.score;
  world.state.time = world.time;
  world.state.mapZoom = world.mapZoom;
  world.state.flareActive = world.flareActive;
  world.state.surveyTarget = world.surveyTarget;
  world.state.over = world.over;
  world.state.overReason = world.overReason;
  if (world.over) events |= EVENT_OVER;
  return events;
}

function endMission(world, reason) {
  world.over = true;
  world.overReason = reason;
}

export { STEP };
