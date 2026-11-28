// The turkey: its physics, its pose, and what it is doing. The world owns
// the turkey's position; this module keeps the numbers and the animation
// phase so the renderer can draw a bird that runs, jumps, ducks and hides.

import { GRAVITY, GROUND_Y, JUMP_VELOCITY, TURKEY_X } from './config.js';

export const TURKEY_WIDTH = 62;
export const TURKEY_HEIGHT = 56;
export const TURKEY_DUCK_HEIGHT = 34;

export function createTurkey() {
  return {
    x: TURKEY_X,
    y: GROUND_Y - TURKEY_HEIGHT, // top edge
    vy: 0,
    width: TURKEY_WIDTH,
    height: TURKEY_HEIGHT,
    onGround: true,
    ducking: false,
    hidden: false,
    invuln: 0,
    runPhase: 0,
    stumble: 0,
    dust: 0,
  };
}

export function turkeyBox(turkey) {
  return {
    x: turkey.x,
    y: turkey.y,
    w: turkey.width,
    h: turkey.ducking ? TURKEY_DUCK_HEIGHT : TURKEY_HEIGHT,
  };
}

/**
 * Advance the turkey one step. Returns true when a landing happened.
 * `speed` is the world's current scroll speed (px/s); `wantJump`,
 * `wantDuck` and `wantHide` come from input; `hideSpot` is the haystack
 * the turkey overlaps right now, or null.
 */
export function stepTurkey(turkey, dt, speed, wantJump, wantDuck, hideSpot) {
  let landed = false;
  turkey.runPhase += (dt * speed) / 26;
  if (turkey.invuln > 0) turkey.invuln -= dt;
  if (turkey.stumble > 0) turkey.stumble -= dt;

  // Hiding: ducking inside a haystack stops the bird and the farmer's hunt.
  const wasHidden = turkey.hidden;
  turkey.hidden = wantDuck && hideSpot !== null && turkey.onGround;
  if (turkey.hidden) {
    turkey.vy = 0;
    turkey.ducking = true;
    return { landed, becameHidden: !wasHidden };
  }
  turkey.ducking = wantDuck && turkey.onGround;

  if (wantJump && turkey.onGround && !turkey.ducking) {
    turkey.vy = JUMP_VELOCITY;
    turkey.onGround = false;
  }
  if (!turkey.onGround) {
    turkey.vy += GRAVITY * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y >= GROUND_Y - TURKEY_HEIGHT) {
      turkey.y = GROUND_Y - TURKEY_HEIGHT;
      turkey.vy = 0;
      turkey.onGround = true;
      landed = true;
      turkey.dust = 0.35;
    }
  }
  if (turkey.dust > 0) turkey.dust -= dt;
  return { landed, becameHidden: false };
}
