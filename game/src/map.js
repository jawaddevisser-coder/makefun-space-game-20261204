// The star system itself: a procedurally named star, its planets on seeded orbits, two
// derelict stations, one wormhole anomaly, and the background starfield. Everything here
// comes from the world's seeded random, so a seed always charts the same system.
import { BANDS, WORLD } from './config.js';

const STAR_FIRST = ['Veyl', 'Kor', 'Thal', 'Zer', 'Ond', 'Ril', 'Ash', 'Bel', 'Dra', 'Sul', 'Mir', 'Hal'];
const STAR_LAST = ['a', 'or', 'is', 'yn', 'eth', 'ar', 'ia', 'os', 'un', 'el'];
const WORLD_EPITHETS = {
  lava: ['Cinder', 'Ember', 'Pyre', 'Magma', 'Ashfall'],
  ice: ['Frost', 'Glacier', 'Rime', 'Snowfall', 'Pale'],
  forest: ['Canopy', 'Verdant', 'Moss', 'Thicket', 'Grove'],
  desert: ['Dune', 'Arid', 'Sirocco', 'Dust', 'Parched'],
  gas: ['Banded', 'Storm', 'Vast', 'Swirl', 'Titan'],
  ocean: ['Tide', 'Abyss', 'Coral', 'Surge', 'Blue'],
  barren: ['Crag', 'Hollow', 'Dust', 'Rubble', 'Silent'],
  derelict: ['Hulk', 'Wreck', 'Silent', 'Lost', 'Drift'],
};

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

export function bandFor(distance) {
  for (const band of BANDS) if (distance >= band.min && distance < band.max) return band;
  return BANDS[BANDS.length - 1];
}

/** Build the whole system for one seed: star name, planets, stations, anomaly, starfield. */
export function buildSystem(random) {
  const starName = `${random.pick(STAR_FIRST)}${random.pick(STAR_LAST)}`;
  const starClass = random.pick(['G-type yellow', 'K-type orange', 'M-type red dwarf', 'F-type white']);
  const planets = [];
  const types = ['lava', 'ice', 'forest', 'desert', 'gas', 'ocean', 'barren'];
  // Nine worlds on widening orbits; the far ones are the richest survey targets.
  const radii = [520, 760, 1010, 1260, 1520, 1800, 2080, 2380, 2680];
  for (let i = 0; i < radii.length; i += 1) {
    const type = types[Math.floor(random.next() * types.length)];
    const angle = random.range(0, Math.PI * 2);
    const distance = radii[i] + random.range(-60, 60);
    const band = bandFor(distance);
    planets.push({
      id: i,
      kind: 'planet',
      type,
      name: `${starName} ${ROMAN[i]}`,
      epithet: random.pick(WORLD_EPITHETS[type]),
      x: Math.cos(angle) * distance,
      y: Math.sin(angle) * distance,
      radius: type === 'gas' ? random.range(64, 84) : random.range(34, 56),
      orbitRadius: distance,
      orbitAngle: angle,
      orbitSpeed: random.range(0.008, 0.02) * (random.next() < 0.5 ? 1 : -1),
      ore: Math.round(random.range(40, 90) * band.ore),
      dataValue: Math.round(random.range(8, 18) * band.value),
      band: band.name,
      scanned: false,
      scanProgress: 0,
      seed: random.int(1, 999999),
    });
  }
  const stations = [];
  for (let s = 0; s < 2; s += 1) {
    const angle = random.range(0, Math.PI * 2);
    const distance = s === 0 ? random.range(900, 1200) : random.range(1900, 2300);
    stations.push({
      id: 100 + s,
      kind: 'station',
      type: 'derelict',
      name: `${starName} ${ROMAN[s === 0 ? 2 : 6]} Relay`,
      epithet: random.pick(WORLD_EPITHETS.derelict),
      x: Math.cos(angle) * distance,
      y: Math.sin(angle) * distance,
      radius: 30,
      orbitRadius: distance,
      orbitAngle: angle,
      orbitSpeed: random.range(0.006, 0.012) * (random.next() < 0.5 ? 1 : -1),
      ore: 0,
      dataValue: Math.round(random.range(14, 22) * bandFor(distance).value),
      band: bandFor(distance).name,
      scanned: false,
      scanProgress: 0,
      seed: random.int(1, 999999),
    });
  }
  // One wormhole anomaly out in the Far Reaches: flying through it throws the ship
  // across the system and reveals the richest corner of the map.
  const wormAngle = random.range(0, Math.PI * 2);
  const anomaly = {
    kind: 'wormhole',
    name: 'Veyl Anomaly',
    x: Math.cos(wormAngle) * 2550,
    y: Math.sin(wormAngle) * 2550,
    radius: 70,
    used: false,
  };
  const stars = [];
  for (let i = 0; i < 900; i += 1) {
    stars.push({
      x: random.range(-WORLD.radius, WORLD.radius),
      y: random.range(-WORLD.radius, WORLD.radius),
      size: random.range(0.7, 2.6),
      twinkle: random.range(0, Math.PI * 2),
      tint: random.pick(['#ffffff', '#cfe0ff', '#ffe9b8', '#ffd2a8']),
    });
  }
  return { starName, starClass, planets, stations, anomaly, stars };
}

/** Every chartable body in the system, planets first, then stations. */
export function allBodies(system) {
  return [...system.planets, ...system.stations];
}
