// The farmer: the chase behind the turkey. He never teleports — his
// nearness is the heat meter, and heat is what the player's choices move:
// stumbles and slow running feed it, clean running bleeds it, hiding
// drops it fast. At full heat he catches the bird.

import { MAX_HEAT, TURKEY_X } from './config.js';

export const FARMER_WIDTH = 58;
export const FARMER_HEIGHT = 96;

export function createFarmer() {
  return {
    heat: 0, // 0 (far behind, out of sight) .. 100 (caught)
    state: 'chasing', // chasing | searching | caught | cheering
    searchTimer: 0,
    runPhase: 0,
    spotted: false, // true while the heat is climbing fast
  };
}

/** Where the farmer stands on screen, from the heat. */
export function farmerX(farmer) {
  // Heat 0: off the left edge. Heat 100: right behind the turkey.
  return -90 + (farmer.heat / MAX_HEAT) * (TURKEY_X - 40 + 90);
}

export function farmerBox(farmer) {
  return { x: farmerX(farmer), y: 660 - FARMER_HEIGHT, w: FARMER_WIDTH, h: FARMER_HEIGHT };
}

/**
 * Advance the farmer one step. `pace` is one of 'clean' | 'slow' |
 * 'sprint' | 'hidden' | 'stumble'. Returns 'caught' when the heat tops out.
 */
export function stepFarmer(farmer, dt, pace, heatRates) {
  farmer.runPhase += dt * 9;
  const wasSpotted = farmer.spotted;
  farmer.spotted = false;
  if (farmer.state === 'caught' || farmer.state === 'cheering') return null;

  if (pace === 'hidden') {
    farmer.state = 'searching';
    farmer.searchTimer = 0.6;
    farmer.heat = Math.max(0, farmer.heat - heatRates.hidePerSecond * dt);
  } else {
    if (farmer.state === 'searching') {
      farmer.searchTimer -= dt;
      if (farmer.searchTimer <= 0) farmer.state = 'chasing';
      farmer.heat = Math.max(0, farmer.heat - heatRates.hidePerSecond * 0.4 * dt);
    } else {
      farmer.state = 'chasing';
    }
    const drain =
      pace === 'slow'
        ? heatRates.slowPerSecond
        : pace === 'stumble'
          ? 10
          : pace === 'sprint'
            ? -heatRates.sprintPerSecond * 0.4
            : -heatRates.cleanPerSecond;
    farmer.heat = Math.max(0, Math.min(MAX_HEAT, farmer.heat + drain * dt));
    if (pace === 'slow') farmer.spotted = farmer.heat > 55;
  }
  if (farmer.heat >= MAX_HEAT) {
    farmer.state = 'caught';
    return 'caught';
  }
  if (farmer.spotted && !wasSpotted) return 'spotted';
  return null;
}

export function addHeat(farmer, amount) {
  farmer.heat = Math.min(MAX_HEAT, farmer.heat + amount);
  if (farmer.heat >= MAX_HEAT) farmer.state = 'caught';
}
