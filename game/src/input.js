// Keyboard and mouse/touch input, read as one small action set per frame.
// Keys: Space / Up / W jump, Down / S duck and hide, Left / A slow down,
// Right / D sprint, P or Esc pause, M mute. Mouse and touch: a click or tap
// jumps, holding the pointer ducks, and the on-screen JUMP / HIDE / pause
// buttons (drawn by render.js) answer the same way.

export const ACTION_JUMP = 1;
export const ACTION_DUCK = 2;
export const ACTION_SLOW = 4;
export const ACTION_SPRINT = 8;
export const ACTION_CONFIRM = 16;
export const ACTION_PAUSE = 32;
export const ACTION_MUTE = 64;

// Button boxes in view coordinates, shared with the renderer.
export const BUTTONS = {
  jump: { x: 1130, y: 690, w: 120, h: 80, label: 'JUMP' },
  hide: { x: 30, y: 690, w: 120, h: 80, label: 'HIDE' },
  pause: { x: 1212, y: 18, w: 50, h: 50, label: 'II' },
};

const JUMP_KEYS = new Set([' ', 'ArrowUp', 'w', 'W']);
const DUCK_KEYS = new Set(['ArrowDown', 's', 'S']);
const SLOW_KEYS = new Set(['ArrowLeft', 'a', 'A']);
const SPRINT_KEYS = new Set(['ArrowRight', 'd', 'D']);
const PAUSE_KEYS = new Set(['p', 'P', 'Escape']);
const MUTE_KEYS = new Set(['m', 'M']);

function inBox(x, y, box) {
  return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
}

export function createInput(canvas) {
  const held = new Set();
  let queued = 0;
  let pointerDown = false;
  let pointerHeld = false;
  let pointerX = 0;
  let pointerY = 0;

  function viewPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 800,
    };
  }

  function onKeyDown(event) {
    const key = event.key;
    if (JUMP_KEYS.has(key) || DUCK_KEYS.has(key) || SLOW_KEYS.has(key) || SPRINT_KEYS.has(key)) {
      event.preventDefault();
    }
    if (JUMP_KEYS.has(key) && !event.repeat) queued |= ACTION_JUMP | ACTION_CONFIRM;
    if (PAUSE_KEYS.has(key) && !event.repeat) queued |= ACTION_PAUSE;
    if (MUTE_KEYS.has(key) && !event.repeat) queued |= ACTION_MUTE;
    held.add(key);
  }

  function onKeyUp(event) {
    held.delete(event.key);
  }

  function onPointerDown(event) {
    event.preventDefault();
    const point = viewPoint(event);
    pointerDown = true;
    pointerHeld = true;
    pointerX = point.x;
    pointerY = point.y;
    if (inBox(point.x, point.y, BUTTONS.pause)) {
      queued |= ACTION_PAUSE;
      return;
    }
    if (inBox(point.x, point.y, BUTTONS.jump)) {
      queued |= ACTION_JUMP | ACTION_CONFIRM;
      return;
    }
    if (inBox(point.x, point.y, BUTTONS.hide)) {
      queued |= ACTION_DUCK;
      return;
    }
    // Anywhere else on the canvas: a tap jumps.
    queued |= ACTION_JUMP | ACTION_CONFIRM;
  }

  function onPointerUp() {
    pointerHeld = false;
  }

  function onPointerMove(event) {
    if (!pointerHeld) return;
    const point = viewPoint(event);
    pointerX = point.x;
    pointerY = point.y;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  function hasAny(set) {
    for (const key of set) if (held.has(key)) return true;
    return false;
  }

  return {
    /** Held state this frame (duck / slow / sprint are holds). */
    heldActions() {
      let actions = 0;
      if (hasAny(DUCK_KEYS)) actions |= ACTION_DUCK;
      if (hasAny(SLOW_KEYS)) actions |= ACTION_SLOW;
      if (hasAny(SPRINT_KEYS)) actions |= ACTION_SPRINT;
      if (pointerHeld && inBox(pointerX, pointerY, BUTTONS.hide)) actions |= ACTION_DUCK;
      return actions;
    },
    /** One-shot actions since the last read (jump / confirm / pause / mute). */
    takeActions() {
      const actions = queued;
      queued = 0;
      pointerDown = false;
      return actions;
    },
  };
}
