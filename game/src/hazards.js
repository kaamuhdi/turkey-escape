// Hazards and corn: what the spawner deals, how each obstacle moves and
// what it does to the turkey. Kinds: fence and haybale (jump them), mud
// (jump it or stumble through), knife (telegraphed, falls, then sticks as
// a jumpable spike), oven (tall, kitchen only), haystack (duck inside to
// hide). Corn is the score pickup, often arced over an obstacle.

import { GROUND_Y, VIEW_WIDTH } from './config.js';
import { weightedPick } from './random.js';

export const KIND_FENCE = 'fence';
export const KIND_MUD = 'mud';
export const KIND_HAYBALE = 'haybale';
export const KIND_KNIFE = 'knife';
export const KIND_OVEN = 'oven';
export const KIND_HAYSTACK = 'haystack';
export const KIND_CORN = 'corn';

const SIZES = {
  fence: { w: 44, h: 72 },
  mud: { w: 130, h: 16 },
  haybale: { w: 74, h: 74 },
  knife: { w: 26, h: 92 },
  oven: { w: 96, h: 96 },
  haystack: { w: 96, h: 84 },
  corn: { w: 30, h: 42 },
};

export function createHazards() {
  return {
    obstacles: [], // {kind, x, y, w, h, state, t, vy}
    corn: [], // {x, y, taken, bob}
    nextSpawnX: VIEW_WIDTH + 200,
    knifeWarn: null,
  };
}

function makeObstacle(kind, x) {
  const size = SIZES[kind];
  const y = kind === KIND_MUD ? GROUND_Y - size.h : GROUND_Y - size.h;
  return { kind, x, y, w: size.w, h: size.h, state: 'solid', t: 0, vy: 0, warned: false };
}

function makeCorn(x, y, rng) {
  return { x, y, w: SIZES.corn.w, h: SIZES.corn.h, taken: false, bob: rng ? rng.range(0, 6.28) : 0 };
}

/** Deal one obstacle (and maybe corn with it) at the given x. */
export function spawnOne(hazards, rng, stage, x) {
  const kind = weightedPick(rng, stage.weights);
  if (kind === KIND_CORN) {
    // A lone corn arc, no obstacle with it.
    const baseY = GROUND_Y - 220;
    for (let i = 0; i < 3; i += 1) {
      hazards.corn.push(makeCorn(x + i * 46, baseY - Math.sin((i / 2) * Math.PI) * 60, rng));
    }
    return;
  }
  const obstacle = makeObstacle(kind, x);
  if (kind === KIND_KNIFE) {
    // A knife warns first: it hangs above its landing spot, glinting, and
    // only starts its countdown once it is close to the turkey — otherwise
    // it would fall and vanish long before the turkey reaches it.
    obstacle.state = 'warning';
    obstacle.t = 0.55;
    obstacle.y = -140;
    obstacle.targetX = x;
    obstacle.warned = false;
  }
  hazards.obstacles.push(obstacle);
  // Corn often arcs over a jumpable obstacle, rewarding the jump: the
  // arc sits on the jump's flight path, so the turkey flies through it.
  if ((kind === KIND_FENCE || kind === KIND_HAYBALE || kind === KIND_MUD) && rng.chance(0.6)) {
    const topY = GROUND_Y - SIZES[kind].h - 250;
    for (let i = 0; i < 3; i += 1) {
      hazards.corn.push(makeCorn(x + obstacle.w / 2 - 46 + i * 46, topY - Math.sin((i / 2) * Math.PI) * 20, rng));
    }
  }
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/**
 * Scroll and update every obstacle and corn cob one step. Returns the
 * haystack the turkey overlaps right now (for hiding), or null.
 */
export function stepHazards(hazards, dt, speed, turkeyBox, ducking) {
  const move = speed * dt;
  let hideSpot = null;
  for (const obstacle of hazards.obstacles) {
    // Every obstacle scrolls with the world, knives included: a falling
    // knife tracks the ground spot it is about to hit.
    obstacle.x -= move;
    if (obstacle.kind === KIND_KNIFE) {
      if (obstacle.state === 'warning') {
        // The countdown starts only once the knife is near the turkey.
        if (!obstacle.warned && obstacle.x < 230 + 520) {
          obstacle.warned = true;
          obstacle.t = 0.55;
        }
        if (obstacle.warned) obstacle.t -= dt;
        obstacle.y = -140 + Math.sin(obstacle.t * 20) * 4;
        if (obstacle.warned && obstacle.t <= 0) {
          obstacle.state = 'falling';
          obstacle.vy = 0;
        }
      } else if (obstacle.state === 'falling') {
        obstacle.vy += 2600 * dt;
        obstacle.y += obstacle.vy * dt;
        if (obstacle.y >= GROUND_Y - obstacle.h) {
          obstacle.y = GROUND_Y - obstacle.h;
          obstacle.state = 'stuck';
          obstacle.t = 1.4;
        }
      } else if (obstacle.state === 'stuck') {
        obstacle.t -= dt;
        if (obstacle.t <= 0) obstacle.state = 'gone';
      }
    }
    if (obstacle.kind === KIND_HAYSTACK && obstacle.state === 'solid') {
      if (overlaps(turkeyBox, obstacle)) hideSpot = obstacle;
    }
  }
  hazards.obstacles = hazards.obstacles.filter(
    (o) => o.x + o.w > -80 && o.state !== 'gone',
  );
  for (const cob of hazards.corn) {
    cob.x -= move;
    cob.bob += dt * 4;
  }
  hazards.corn = hazards.corn.filter((c) => !c.taken && c.x > -60);
  return hideSpot;
}

/**
 * Check the turkey against everything. Returns a list of events:
 * 'hit' (lost a life), 'stumble' (mud, no life lost), 'corn' (picked up).
 * `invuln` is the turkey's remaining invulnerability time.
 */
export function checkCollisions(hazards, box, invuln) {
  const events = [];
  if (invuln <= 0) {
    for (const obstacle of hazards.obstacles) {
      if (obstacle.state === 'warning' || obstacle.state === 'gone') continue;
      if (obstacle.kind === KIND_HAYSTACK) continue;
      if (obstacle.kind === KIND_MUD) {
        // Mud only trips a turkey running on the ground through it.
        if (box.y + box.h >= GROUND_Y - 2 && overlaps(box, obstacle)) {
          events.push('stumble');
          obstacle.state = 'gone';
        }
        continue;
      }
      if (overlaps(box, obstacle)) {
        events.push('hit');
        obstacle.state = 'gone';
        break;
      }
    }
  }
  for (const cob of hazards.corn) {
    // A generous pickup box: the beak counts, not just the body.
    if (!cob.taken && overlaps(box, { x: cob.x - 6, y: cob.y + Math.sin(cob.bob) * 4 - 6, w: cob.w + 12, h: cob.h + 12 })) {
      cob.taken = true;
      events.push('corn');
    }
  }
  return events;
}

/** The next obstacle the turkey is about to meet, for the autopilot. */
export function nextObstacle(hazards, turkeyX) {
  let best = null;
  for (const obstacle of hazards.obstacles) {
    if (obstacle.state === 'gone') continue;
    if (obstacle.kind === KIND_HAYSTACK || obstacle.kind === KIND_CORN) continue;
    if (obstacle.x + obstacle.w < turkeyX) continue;
    if (!best || obstacle.x < best.x) best = obstacle;
  }
  return best;
}
