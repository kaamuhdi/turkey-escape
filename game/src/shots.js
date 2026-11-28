// The screenshot scenes behind ?shot=title|play|end. Each one plays the
// real rules forward from a fresh world, steered by a simple autopilot
// (jump the next obstacle in time, hide in a haystack when the farmer
// closes in, sprint on a clear stretch), so the frame is what a real game
// looks like and the same seed always gives the same frame.

import { STEP } from './config.js';
import { resetWorld, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 5;
const PLAY_SECONDS = 22;
const SAMPLE = STEP;
const HIDE_HEAT = 55; // hide in hay when the heat passes this
const HIDE_UNTIL = 25; // come out once the heat falls to this

function nextHaystack(world) {
  let best = null;
  for (const obstacle of world.hazards.obstacles) {
    if (obstacle.kind !== 'haystack' || obstacle.state === 'gone') continue;
    if (obstacle.x + obstacle.w < world.turkey.x) continue;
    if (!best || obstacle.x < best.x) best = obstacle;
  }
  return best;
}

function nextCorn(world) {
  let best = null;
  for (const cob of world.hazards.corn) {
    if (cob.taken) continue;
    if (cob.x < world.turkey.x) continue;
    if (!best || cob.x < best.x) best = cob;
  }
  return best;
}

/** The autopilot's input for this step: jump, duck, slow or sprint. */
function autopilot(world) {
  const turkey = world.turkey;
  const input = { jump: false, duck: false, slow: false, sprint: false };
  const obstacle = world.hazards.obstacles
    .filter((o) => o.state !== 'gone' && o.kind !== 'haystack' && o.x + o.w >= turkey.x)
    .sort((a, b) => a.x - b.x)[0];
  const haystack = nextHaystack(world);
  const corn = nextCorn(world);

  // Hiding: when the farmer is close and a haystack is just ahead, duck
  // into it and wait the heat out.
  if (world.farmer.heat > HIDE_HEAT && haystack && haystack.x - turkey.x < 260) {
    input.duck = true;
    if (turkey.hidden && world.farmer.heat < HIDE_UNTIL) input.duck = false;
    return input;
  }
  if (turkey.hidden) {
    input.duck = world.farmer.heat >= HIDE_UNTIL;
    return input;
  }

  if (obstacle && turkey.onGround) {
    const gap = obstacle.x - (turkey.x + turkey.width);
    // Take off so the turkey is high while it passes over the obstacle:
    // the jump's "high enough" window must still cover the obstacle's
    // whole width plus the turkey's own length when it lands.
    const trigger = Math.max(60, Math.min(150, 200 - obstacle.w));
    if (gap > 0 && gap < trigger) {
      // A knife still falling is not there yet: slow down and let it land.
      if (obstacle.kind === 'knife' && obstacle.state !== 'stuck') {
        input.slow = true;
      } else {
        input.jump = true;
      }
      return input;
    }
  }
  // A lone corn arc (no obstacle with it): hop up for it. Corn arced over
  // an obstacle is collected by the jump over that obstacle, so it never
  // needs its own earlier jump — an early jump would land on the obstacle.
  if (!obstacle && corn && turkey.onGround && corn.x - turkey.x < 200 && corn.y < 560) input.jump = true;
  // Clear road and a cool farmer: sprint for the distance.
  if (!obstacle && world.farmer.heat < 40) input.sprint = true;
  return input;
}

/**
 * Set `world` to the named scene (title, play or end; any other name is
 * title) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  resetWorld(world);
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < TITLE_SECONDS / STEP; index += 1) {
      stepWorld(world, STEP, { jump: false, duck: false, slow: false, sprint: false }, true);
    }
    return { screen: SCREEN_TITLE, best: { score: 0, distance: 0 } };
  }
  if (name === 'end') {
    // Fast-forward to the last stretch of the escape, with numbers that
    // match a real run there, then play the final metres for real.
    world.distance = 1485;
    world.distancePx = 1485 * 20;
    world.score = 1485 + 500 + 24 * 50;
    world.cornCollected = 24;
    world.time = 104;
    world.stageIndex = 2;
    world.stageBanner = 0;
    for (let index = 0; index < 600; index += 1) {
      stepWorld(world, STEP, autopilot(world), false);
      if (world.escaped || world.over) break;
    }
    return {
      screen: SCREEN_OVER,
      best: { score: world.score, distance: world.distance },
    };
  }
  for (let index = 0; index < PLAY_SECONDS / STEP; index += 1) {
    stepWorld(world, STEP, autopilot(world), false);
    if (world.escaped || world.over) break;
  }
  return { screen: SCREEN_PLAY, best: { score: world.score, distance: world.distance } };
}
