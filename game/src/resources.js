// The resource economy: fuel is the clock. Thrust burns it, the lights sip it, the
// star's corona refills it at the price of hull, and derelict stations trade ore for it.
// Every route choice is a fuel choice, and the far worlds pay the most for the trip.
import { FUEL, SHIP, STAR_REFUEL, STATION } from './config.js';

/**
 * Advance fuel and hull for one step. Returns events (refuel, trade, hazard, empty).
 */
export function stepResources(state, dt) {
  const events = [];
  const ship = state.ship;
  // The lights sip fuel even drifting.
  ship.fuel -= 0.12 * dt;
  // Star corona: free fuel, hot hull.
  const starDist = Math.hypot(ship.x, ship.y);
  if (starDist < STAR_REFUEL.range + 170) {
    const gained = Math.min(FUEL.max - ship.fuel, STAR_REFUEL.fuelPerSecond * dt);
    if (gained > 0.01) {
      ship.fuel += gained;
      state.coronaFuel = (state.coronaFuel ?? 0) + gained;
      state.coronaNote += dt;
      if (state.coronaNote > 1.2 && state.coronaFuel >= 1) {
        events.push({ type: 'corona', amount: Math.round(state.coronaFuel) });
        state.coronaNote = 0;
        state.coronaFuel = 0;
      }
    }
    ship.hull -= SHIP.hazardHull * 0.4 * dt;
  }
  // Planet collision ring: scrape the surface, lose hull.
  for (const body of state.bodies) {
    const d = Math.hypot(body.x - ship.x, body.y - ship.y);
    if (d < body.radius + SHIP.radius * 0.4) {
      ship.hull -= SHIP.hazardHull * dt;
      // Bounce the ship off so it cannot sit inside the planet.
      const nx = (ship.x - body.x) / Math.max(1, d);
      const ny = (ship.y - body.y) / Math.max(1, d);
      ship.x = body.x + nx * (body.radius + SHIP.radius * 0.4);
      ship.y = body.y + ny * (body.radius + SHIP.radius * 0.4);
      const along = ship.vx * nx + ship.vy * ny;
      if (along < 0) {
        ship.vx -= 1.6 * along * nx;
        ship.vy -= 1.6 * along * ny;
      }
      state.scrapeNote += dt;
      if (state.scrapeNote > 1) {
        state.scrapeNote = 0;
        events.push({ type: 'scrape', body });
      }
    }
  }
  if (ship.fuel <= 0) {
    ship.fuel = 0;
    if (!state.fuelEmpty) {
      state.fuelEmpty = true;
      events.push({ type: 'fuel-empty' });
    }
  } else {
    state.fuelEmpty = false;
  }
  if (ship.hull <= 0) {
    ship.hull = 0;
    events.push({ type: 'hull-lost' });
  }
  return events;
}

/** Trade ore for fuel at a derelict station in range; returns the fuel gained, or 0. */
export function tradeAtStation(state) {
  const ship = state.ship;
  const station = state.bodies.find(
    (b) => b.kind === 'station' && Math.hypot(b.x - ship.x, b.y - ship.y) - b.radius < STATION.range,
  );
  if (!station) return 0;
  if (ship.ore < STATION.oreCost) return -1;
  if (ship.fuel >= FUEL.max - 1) return -2;
  ship.ore -= STATION.oreCost;
  ship.fuel = Math.min(FUEL.max, ship.fuel + STATION.fuelGiven);
  return STATION.fuelGiven;
}
