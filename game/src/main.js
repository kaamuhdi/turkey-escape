// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens:
// title, play, paused and game over.
//
// ?seed=N fixes the spawn pattern. ?shot=title|play|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import {
  BEST_DISTANCE_KEY,
  BEST_SCORE_KEY,
  ESCAPE_DISTANCE,
  MAX_LIVES,
  STEP,
} from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createWorld, EVENT_CORN, EVENT_ESCAPED, EVENT_HIT, EVENT_OVER, EVENT_SPOTTED, EVENT_STAGE, EVENT_STUMBLE, resetWorld, stepWorld } from './world.js';
import {
  ACTION_CONFIRM,
  ACTION_DUCK,
  ACTION_JUMP,
  ACTION_MUTE,
  ACTION_PAUSE,
  ACTION_SLOW,
  ACTION_SPRINT,
  createInput,
} from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return {
      score: Number.parseInt(window.localStorage.getItem(BEST_SCORE_KEY) ?? '0', 10) || 0,
      distance: Number.parseFloat(window.localStorage.getItem(BEST_DISTANCE_KEY) ?? '0') || 0,
    };
  } catch {
    return { score: 0, distance: 0 };
  }
}

function saveBest(best) {
  try {
    window.localStorage.setItem(BEST_SCORE_KEY, String(Math.floor(best.score)));
    window.localStorage.setItem(BEST_DISTANCE_KEY, String(best.distance));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  // A small debug handle for the screenshot run: what the staged world holds.
  window.__shotDebug = {
    get particles() {
      return world.particles.length;
    },
    get obstacles() {
      return world.hazards.obstacles.map((o) => o.kind);
    },
  };
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, scene.best, audio.muted);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let jumpQueued = false;

  // A small debug handle for play-testing: the live state, read-only.
  window.__turkey = {
    get screen() {
      return screen;
    },
    get state() {
      const next = world.hazards.obstacles
        .filter((o) => o.state !== 'gone' && o.kind !== 'haystack' && o.x + o.w >= world.turkey.x)
        .sort((a, b) => a.x - b.x)[0];
      const haystack = world.hazards.obstacles
        .filter((o) => o.kind === 'haystack' && o.state !== 'gone' && o.x + o.w >= world.turkey.x)
        .sort((a, b) => a.x - b.x)[0];
      return {
        distance: world.distance,
        score: world.score,
        lives: world.lives,
        heat: world.farmer.heat,
        over: world.over,
        escaped: world.escaped,
        reason: world.reason,
        corn: world.cornCollected,
        turkeyY: world.turkey.y,
        onGround: world.turkey.onGround,
        hidden: world.turkey.hidden,
        obstacles: world.hazards.obstacles.length,
        nextObstacle: next ? { kind: next.kind, x: next.x, state: next.state } : null,
        nextHaystack: haystack ? { x: haystack.x } : null,
      };
    },
  };

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.unlock();
    audio.click();
    resetWorld(world);
    world.stageBanner = 2.2;
    accumulator = 0;
    jumpQueued = false;
    screen = SCREEN_PLAY;
    audio.startMusic();
    announce(`Playing. ${MAX_LIVES} lives. Run ${ESCAPE_DISTANCE} metres to the forest.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    audio.stopMusic();
    const isBest = Math.floor(world.score) > best.score;
    if (isBest) {
      best = { score: Math.floor(world.score), distance: world.distance };
      saveBest(best);
    }
    if (world.escaped) {
      audio.escaped();
      announce(`Escaped! Score ${Math.floor(world.score)}. Best ${best.score}.`);
    } else {
      audio.caught();
      announce(`Caught at ${world.distance.toFixed(1)} metres. Score ${Math.floor(world.score)}.`);
    }
  }

  function handleActions() {
    // Read the one-shot queue exactly once per frame: handleActions keeps
    // confirm/pause/mute and hands the jump bit to the next step.
    const actions = input.takeActions();
    if (actions & ACTION_JUMP) jumpQueued = true;
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      if (!muted && screen === SCREEN_PLAY) audio.startMusic();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      audio.stopMusic();
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      audio.startMusic();
      announce('Playing.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      stepWorld(world, STEP, { jump: false, duck: false, slow: false, sprint: false }, true);
      return;
    }
    const held = input.heldActions();
    const jump = jumpQueued;
    jumpQueued = false;
    const events = stepWorld(
      world,
      STEP,
      {
        jump,
        duck: Boolean(held & ACTION_DUCK),
        slow: Boolean(held & ACTION_SLOW),
        sprint: Boolean(held & ACTION_SPRINT),
      },
      false,
    );
    if (events & EVENT_OVER) endGame();
    else if (events & EVENT_ESCAPED) endGame();
    else {
      if (events & EVENT_HIT) {
        audio.hit();
        announce(world.lives === 1 ? 'Hit. 1 life left.' : `Hit. ${world.lives} lives left.`);
      }
      if (events & EVENT_STUMBLE) {
        audio.stumble();
        announce('Stumbled in the mud — the farmer is closer.');
      }
      if (events & EVENT_CORN) audio.corn();
      if (events & EVENT_STAGE) audio.stage();
      if (events & EVENT_SPOTTED) audio.spotted();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, screen, best, audio.muted);
  }

  // Leaving the tab pauses a running game rather than letting the farmer
  // close in unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      audio.stopMusic();
      announce('Paused.');
    }
  });

  announce('Turkey Trot. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
