// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
// The world itself is a star system 6000 units across, drawn through a following camera.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The star system the survey ship charts: radius of the whole charted volume. */
export const WORLD = { radius: 3000, starRadius: 170 };

export const SHIP = {
  radius: 16,
  accel: 420,
  maxSpeed: 340,
  drag: 0.55,
  /** Fuel burned per second at full thrust. */
  thrustFuel: 1.9,
  /** Fuel burned per second just keeping the lights on. */
  idleFuel: 0.12,
  hull: 100,
  /** Hull lost per second inside a planet's collision ring or the star's corona. */
  hazardHull: 14,
};

export const FUEL = { max: 100, start: 100 };
export const SCAN = { range: 230, seconds: 1.4 };
export const HARVEST = { range: 210, orePerSecond: 6, fuelPerSecond: 0 };
export const STATION = { range: 240, oreCost: 10, fuelGiven: 45 };
export const STAR_REFUEL = { range: 300, fuelPerSecond: 9 };

/** Distance bands from the star: the farther a world, the richer its survey value. */
export const BANDS = [
  { name: 'Inner Reach', min: 0, max: 900, value: 1.0, ore: 1.0 },
  { name: 'Middle Belt', min: 900, max: 1700, value: 1.6, ore: 1.4 },
  { name: 'Outer Drift', min: 1700, max: 2400, value: 2.4, ore: 1.9 },
  { name: 'Far Reaches', min: 2400, max: 3100, value: 3.5, ore: 2.6 },
];

export const SCORE = { discovery: 50, dataPoint: 10, orePoint: 2, surveyComplete: 400 };

export const PALETTE = {
  backdrop: '#05070f',
  deepSpace: '#0a0f22',
  nebulaA: '#1b2a52',
  nebulaB: '#3a1f4d',
  star: '#ffb347',
  starCore: '#fff3c4',
  panel: 'rgba(10, 16, 34, 0.82)',
  panelBorder: '#2c3d66',
  text: '#e8eefc',
  muted: '#93a1c0',
  accent: '#6fd3ff',
  fuel: '#ffb347',
  fuelLow: '#ff5d5d',
  ore: '#d8a24a',
  data: '#7fe0a8',
  log: '#9fd8ff',
  ship: '#cfe3ff',
  shipTrim: '#ff9d4d',
  scanRing: '#6fd3ff',
  danger: '#ff5d5d',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best survey score is kept between visits (this browser only). */
export const BEST_KEY = 'veyl-survey.best';
