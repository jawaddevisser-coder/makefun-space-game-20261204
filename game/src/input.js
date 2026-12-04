// Keyboard and mouse input: thrust on WASD or arrows, E to scan, F to harvest, R to
// trade at a station, M to toggle the far map, P to pause, Space or click to confirm.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  const down = (event) => {
    const code = event.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) event.preventDefault();
    if (event.repeat) return;
    keys.add(code);
    if (code === 'Space' || code === 'Enter') actions |= ACTION_CONFIRM;
    if (code === 'KeyP' || code === 'Escape') actions |= ACTION_PAUSE;
  };
  const up = (event) => keys.delete(event.code);
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('pointerdown', () => {
    actions |= ACTION_CONFIRM;
  });
  window.addEventListener('blur', () => keys.clear());
  return {
    /** Thrust vector from the held keys, each axis -1..1. */
    direction() {
      const x = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
      const y = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0);
      return { x, y };
    },
    held(code) {
      return keys.has(code);
    },
    pressed(code) {
      if (!keys.has(code)) return false;
      keys.delete(code);
      return true;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
