// Keyboard and pointer, read once a frame. Movement keys give a direction
// vector; confirm starts or restarts, pause toggles the pause screen, dash
// fires the burst, and the pointer steers the drone toward it while held.
// Pointer events cover mouse and touch alike, so a finger drag flies the
// drone on a phone or tablet exactly the way a held mouse button does.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_DASH = 4;
export const ACTION_MUTE = 8;

const MOVE_KEYS = {
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
};

export function createInput(canvas) {
  const held = new Set();
  let actions = 0;
  let mouse = { x: 0, y: 0, down: false, active: false };
  let mouseSeen = false;

  function onKeyDown(event) {
    if (event.repeat) return;
    if (MOVE_KEYS[event.code]) {
      held.add(event.code);
      event.preventDefault();
      return;
    }
    if (event.code === 'Space' || event.code === 'Enter') {
      actions |= ACTION_CONFIRM | ACTION_DASH;
      event.preventDefault();
    } else if (event.code === 'KeyR') {
      actions |= ACTION_CONFIRM;
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyM') {
      actions |= ACTION_MUTE;
    }
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function trackPointer(event) {
    const rect = canvas.getBoundingClientRect();
    mouse = { x: event.clientX - rect.left, y: event.clientY - rect.top, down: mouse.down, active: true };
    mouseSeen = true;
  }

  function onPointerDown(event) {
    trackPointer(event);
    mouse.down = true;
    if (event.button === 2) actions |= ACTION_DASH;
    else actions |= ACTION_CONFIRM;
  }

  function onPointerUp() {
    mouse.down = false;
  }

  function onContextMenu(event) {
    event.preventDefault();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointermove', trackPointer);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('contextmenu', onContextMenu);

  return {
    /** The held movement direction, normalized, or [0, 0] when nothing is held. */
    direction() {
      let x = 0;
      let y = 0;
      for (const code of held) {
        const [dx, dy] = MOVE_KEYS[code];
        x += dx;
        y += dy;
      }
      if (x === 0 && y === 0) return [0, 0];
      const len = Math.hypot(x, y);
      return [x / len, y / len];
    },
    /** The mouse position in canvas pixels, and whether it has ever moved. */
    mousePosition() {
      return { ...mouse, seen: mouseSeen };
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
