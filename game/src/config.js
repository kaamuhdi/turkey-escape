// Turkey Trot: Great Escape — tuning and stage table.
// One file holds every number the rest of the game shares, so a balance
// change lives here and nowhere else.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;
export const GROUND_Y = 660;
export const TURKEY_X = 230;
export const STEP = 1 / 60;

export const GRAVITY = 1900;
export const JUMP_VELOCITY = -1100;
export const BASE_SPEED = 260;
export const SLOW_SPEED = 175;
export const SPRINT_SPEED = 345;
export const ESCAPE_DISTANCE = 1500; // metres to the forest gate
export const METRES_PER_PX = 1 / 20;

export const MAX_LIVES = 3;
export const MAX_HEAT = 100;
export const CORN_POINTS = 50;
export const STAGE_BONUS = 250;

// How the farmer's heat (0..100) moves. Heat is the chase: stumbles and
// slow running feed it, clean running and hiding bleed it off.
export const HEAT = {
  stumble: 18,
  hit: 22,
  slowPerSecond: 12,
  cleanPerSecond: 8,
  hidePerSecond: 32,
  sprintPerSecond: 5,
};
export const INVULN_SECONDS = 1.5;
export const STUMBLE_SECONDS = 0.5;

// The three stretches of the escape. Each stage raises the pace, changes
// the palette and the ground, and mixes new hazards into the spawn table.
export const STAGES = [
  {
    name: 'FARMYARD',
    from: 0,
    to: 400,
    speedBonus: 0,
    skyTop: '#f7b733',
    skyBottom: '#fde9c8',
    ground: '#8a6b3d',
    groundTop: '#a8842f',
    accent: '#c2571b',
    spawnGap: [300, 460],
    weights: { fence: 5, mud: 3, haybale: 2, haystack: 2, knife: 1, oven: 0, corn: 5 },
  },
  {
    name: 'BARN',
    from: 400,
    to: 900,
    speedBonus: 22,
    skyTop: '#e2703a',
    skyBottom: '#f6c453',
    ground: '#6e4a26',
    groundTop: '#8a5f33',
    accent: '#7a2e0e',
    spawnGap: [260, 400],
    weights: { fence: 4, mud: 2, haybale: 4, haystack: 3, knife: 3, oven: 0, corn: 5 },
  },
  {
    name: 'KITCHEN',
    from: 900,
    to: 1500,
    speedBonus: 46,
    skyTop: '#f2e3c6',
    skyBottom: '#e8b4a0',
    ground: '#b9a58c',
    groundTop: '#d8c9ae',
    accent: '#a33327',
    spawnGap: [220, 340],
    weights: { fence: 3, mud: 1, haybale: 3, haystack: 2, knife: 5, oven: 3, corn: 5 },
  },
];

export const BEST_SCORE_KEY = 'turkey-trot-best-score';
export const BEST_DISTANCE_KEY = 'turkey-trot-best-distance';
