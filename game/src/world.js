// The world: one run's whole state and the fixed-step advance. It owns
// the turkey, the farmer, the hazards, the score and the stage, and reports
// what happened as an event bitmask so main.js can play sounds and change
// screens without knowing the rules.

import {
  BASE_SPEED,
  CORN_POINTS,
  ESCAPE_DISTANCE,
  HEAT,
  INVULN_SECONDS,
  MAX_LIVES,
  METRES_PER_PX,
  SLOW_SPEED,
  SPRINT_SPEED,
  STAGE_BONUS,
  STEP,
} from './config.js';
import { createRandom } from './random.js';
import { createTurkey, stepTurkey, turkeyBox } from './turkey.js';
import { addHeat, createFarmer, stepFarmer } from './farmer.js';
import { checkCollisions, createHazards, nextObstacle, spawnOne, stepHazards } from './hazards.js';
import { stageFor, stageSpeed } from './levels.js';

export const EVENT_HIT = 1;
export const EVENT_STUMBLE = 2;
export const EVENT_CORN = 4;
export const EVENT_OVER = 8; // caught
export const EVENT_ESCAPED = 16;
export const EVENT_STAGE = 32;
export const EVENT_SPOTTED = 64;

export function createWorld(rng) {
  const world = {
    rng,
    turkey: createTurkey(),
    farmer: createFarmer(),
    hazards: createHazards(),
    distance: 0,
    distancePx: 0, // pixels scrolled, for the scenery parallax
    score: 0,
    cornCollected: 0,
    lives: MAX_LIVES,
    time: 0,
    stageIndex: 0,
    stageBanner: 0, // seconds left showing the stage name
    over: false,
    escaped: false,
    reason: '',
    particles: [],
    flashes: 0,
  };
  world.stageBanner = 2.2;
  return world;
}

export function resetWorld(world) {
  const fresh = createWorld(world.rng);
  Object.assign(world, fresh);
}

function addParticles(world, x, y, kind, count) {
  for (let i = 0; i < count; i += 1) {
    world.particles.push({
      x,
      y,
      vx: (world.rng.next() - 0.5) * 260,
      vy: -world.rng.next() * 260 - 40,
      life: 0.5 + world.rng.next() * 0.4,
      kind,
    });
  }
}

/**
 * Advance one fixed step. `input` is {jump, duck, slow, sprint} for this
 * frame; `attract` runs the world behind the title screen (no hazards hit,
 * no farmer). Returns an event bitmask.
 */
export function stepWorld(world, dt, input, attract) {
  if (world.over || world.escaped) return 0;
  let events = 0;
  world.time += dt;
  if (world.stageBanner > 0) world.stageBanner -= dt;
  if (world.flashes > 0) world.flashes -= dt;

  const stage = stageFor(world.distance);
  if (stage.index !== world.stageIndex) {
    world.stageIndex = stage.index;
    world.stageBanner = 2.2;
    world.score += STAGE_BONUS;
    events |= EVENT_STAGE;
  }

  let speed = stageSpeed(stage, BASE_SPEED);
  if (input.sprint) speed = stageSpeed(stage, SPRINT_SPEED);
  if (input.slow) speed = stageSpeed(stage, SLOW_SPEED);
  if (world.turkey.stumble > 0) speed = Math.min(speed, 130);
  if (world.turkey.hidden) speed = 0;
  world.distancePx += speed * dt;

  // Spawn ahead: keep the next obstacle just off the right edge.
  const hazards = world.hazards;
  if (hazards.nextSpawnX <= 1280 + 120) {
    const gap = stage.spawnGap[0] + world.rng.next() * (stage.spawnGap[1] - stage.spawnGap[0]);
    spawnOne(hazards, world.rng, stage, hazards.nextSpawnX);
    hazards.nextSpawnX = hazards.nextSpawnX + gap + 260;
  }
  hazards.nextSpawnX -= speed * dt;

  const box = turkeyBox(world.turkey);
  const hideSpot = stepHazards(hazards, dt, speed, box, input.duck);
  const { landed } = stepTurkey(world.turkey, dt, speed, input.jump, input.duck, hideSpot);
  if (landed) addParticles(world, world.turkey.x + 30, 660, 'dust', 3);

  if (!attract) {
    world.distance += speed * dt * METRES_PER_PX;
    world.score += speed * dt * METRES_PER_PX * 1;
  }

  // The farmer's pace follows what the turkey is doing.
  const pace = world.turkey.hidden ? 'hidden' : world.turkey.stumble > 0 ? 'stumble' : input.slow ? 'slow' : input.sprint ? 'sprint' : 'clean';
  const farmerEvent = stepFarmer(world.farmer, dt, pace, HEAT);
  if (farmerEvent === 'caught') {
    world.over = true;
    world.reason = 'caught';
    return events | EVENT_OVER;
  }
  if (farmerEvent === 'spotted') events |= EVENT_SPOTTED;

  if (!attract) {
    const hits = checkCollisions(hazards, turkeyBox(world.turkey), world.turkey.invuln);
    for (const hit of hits) {
      if (hit === 'hit') {
        world.lives -= 1;
        world.turkey.invuln = INVULN_SECONDS;
        world.turkey.stumble = 0.5;
        addHeat(world.farmer, HEAT.hit);
        addParticles(world, world.turkey.x + 30, world.turkey.y + 20, 'feather', 10);
        world.flashes = 0.25;
        events |= EVENT_HIT;
        if (world.lives <= 0) {
          world.over = true;
          world.reason = 'caught';
          world.farmer.state = 'caught';
          return events | EVENT_OVER;
        }
      } else if (hit === 'stumble') {
        world.turkey.stumble = 0.5;
        addHeat(world.farmer, HEAT.stumble);
        events |= EVENT_STUMBLE;
      } else if (hit === 'corn') {
        world.cornCollected += 1;
        world.score += CORN_POINTS;
        events |= EVENT_CORN;
      }
    }
  }

  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 900 * dt;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);

  if (!attract && world.distance >= ESCAPE_DISTANCE) {
    world.escaped = true;
    world.reason = 'escaped';
    world.farmer.state = 'cheering';
    return events | EVENT_ESCAPED;
  }
  return events;
}

/** The obstacle the autopilot should care about right now. */
export function upcomingObstacle(world) {
  return nextObstacle(world.hazards, world.turkey.x);
}

export { STEP };
