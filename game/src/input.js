// Keyboard and mouse, read once per frame by the world. Keys are tracked by
// their physical code, so WASD and the arrow keys both steer. The mouse
// position is kept in the game's logical coordinates (the canvas scales it).
export function createInput() {
  return {
    keys: new Set(),
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    // Set by the main loop when the pointer moves, so the fish can follow it.
    pointerActive: false,
  };
}

const STEER_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
]);

export function attachInput(input, canvas, toLogical) {
  window.addEventListener('keydown', (event) => {
    if (STEER_KEYS.has(event.code) || event.code === 'Space') event.preventDefault();
    input.keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.mouseDown = false;
  });
  canvas.addEventListener('pointermove', (event) => {
    const p = toLogical(event.clientX, event.clientY);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.pointerActive = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toLogical(event.clientX, event.clientY);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.pointerActive = true;
    input.mouseDown = true;
  });
  window.addEventListener('pointerup', () => {
    input.mouseDown = false;
  });
}

/** -1/0/1 on each axis from the held steering keys. */
export function steerVector(input) {
  const k = input.keys;
  const x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
  const y = (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0);
  return { x, y };
}

export function wantsPulse(input) {
  return input.keys.has('Space') || input.mouseDown;
}
