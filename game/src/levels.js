// The three stretches of the escape: which stage a distance belongs to,
// how fast the world runs there, and what the scenery looks like. The
// renderer asks this module for the stage and draws from its palette.

import { STAGES } from './config.js';

export function stageFor(distance) {
  for (let i = STAGES.length - 1; i >= 0; i -= 1) {
    if (distance >= STAGES[i].from) return { index: i, ...STAGES[i] };
  }
  return { index: 0, ...STAGES[0] };
}

export function stageSpeed(stage, baseSpeed) {
  return baseSpeed + stage.speedBonus;
}

/** A distance in metres, shown with one decimal. */
export function formatDistance(distance) {
  return `${distance.toFixed(1)} m`;
}

/** How far through the escape, 0..1, for the progress bar. */
export function escapeProgress(distance, escapeDistance) {
  return Math.max(0, Math.min(1, distance / escapeDistance));
}

/** The next stage boundary ahead of a distance, or null past the last. */
export function nextStageBoundary(distance) {
  for (const stage of STAGES) {
    if (distance < stage.from) return stage;
  }
  return null;
}
