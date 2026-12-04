// What each kind of world looks like and what it is worth: the palette, surface marks
// and survey value of every planet type, plus the derelict stations.
export const PLANET_TYPES = {
  lava: {
    label: 'Lava world',
    base: '#7a1f0d', mid: '#c2410c', light: '#f97316', glow: '#ff6b35',
    oreName: 'Basalt ore', detail: 'cracks',
  },
  ice: {
    label: 'Ice world',
    base: '#1d4e6b', mid: '#7dd3fc', light: '#e0f2fe', glow: '#a5e3ff',
    oreName: 'Glacier ice', detail: 'cracks',
  },
  forest: {
    label: 'Forest world',
    base: '#14532d', mid: '#22c55e', light: '#86efac', glow: '#4ade80',
    oreName: 'Bio samples', detail: 'patches',
  },
  desert: {
    label: 'Desert world',
    base: '#7c4a12', mid: '#d97706', light: '#fcd34d', glow: '#fbbf24',
    oreName: 'Silica sand', detail: 'dunes',
  },
  gas: {
    label: 'Gas giant',
    base: '#4c1d95', mid: '#8b5cf6', light: '#c4b5fd', glow: '#a78bfa',
    oreName: 'Helium-3', detail: 'bands',
  },
  ocean: {
    label: 'Ocean world',
    base: '#0c2d6b', mid: '#2563eb', light: '#60a5fa', glow: '#38bdf8',
    oreName: 'Brine salts', detail: 'patches',
  },
  barren: {
    label: 'Barren rock',
    base: '#3f3f46', mid: '#71717a', light: '#a1a1aa', glow: '#9ca3af',
    oreName: 'Iron ore', detail: 'craters',
  },
  derelict: {
    label: 'Derelict station',
    base: '#334155', mid: '#64748b', light: '#cbd5e1', glow: '#f59e0b',
    oreName: 'Salvage', detail: 'panels',
  },
};

/** Seeded surface marks for one body, so its face is stable across frames. */
export function surfaceMarks(body) {
  let state = body.seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const marks = [];
  const count = body.type === 'gas' ? 5 : 9;
  for (let i = 0; i < count; i += 1) {
    marks.push({
      angle: next() * Math.PI * 2,
      dist: next() * 0.62,
      size: next() * 0.28 + 0.08,
      shade: next(),
    });
  }
  return marks;
}
