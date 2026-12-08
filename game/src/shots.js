// The screenshot scenes behind ?shot=kickoff|play|goal|fulltime. Each one plays
// the real match forward from a fresh world for a fixed stretch, both teams
// steered by the same autopilot that drives the AI in a real game, so the frame
// is what a real match looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { SCREEN_FULLTIME, SCREEN_GOAL, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { PHASE_FULLTIME, PHASE_GOAL, PHASE_PLAY, createWorld, resetMatch, stepWorld } from './world.js';

const PLAY_SECONDS = 38;

function stepFor(world, seconds) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    stepWorld(world, STEP, null, null);
  }
}

/** Step until the first goal, then a beat into the celebration. */
function stepToGoal(world, seed) {
  const fresh = createWorld(seed);
  Object.assign(world, fresh);
  resetMatch(world);
  const cap = 160;
  for (let t = 0; t < cap; t += STEP) {
    const events = stepWorld(world, STEP, null, null);
    if (world.phase === PHASE_GOAL) {
      stepFor(world, 0.7);
      return true;
    }
    if (world.phase === PHASE_FULLTIME) return false;
  }
  return false;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the
 * crowd-clock time to draw with. Any other name stages the kickoff.
 */
export function stageShot(name, world, seed) {
  if (name === 'play') {
    resetMatch(world);
    stepFor(world, PLAY_SECONDS);
    return { screen: world.phase === PHASE_PLAY ? SCREEN_PLAY : SCREEN_TITLE, time: PLAY_SECONDS };
  }
  if (name === 'goal') {
    for (const attempt of [seed, seed + 101, seed + 202]) {
      if (stepToGoal(world, attempt)) {
        return { screen: SCREEN_GOAL, time: 1.2 };
      }
    }
    resetMatch(world);
    stepFor(world, PLAY_SECONDS);
    return { screen: SCREEN_PLAY, time: PLAY_SECONDS };
  }
  if (name === 'fulltime') {
    resetMatch(world);
    for (let t = 0; t < 400; t += STEP) {
      stepWorld(world, STEP, null, null);
      if (world.phase === PHASE_FULLTIME) break;
    }
    return { screen: SCREEN_FULLTIME, time: 190 };
  }
  resetMatch(world);
  stepFor(world, 0.6);
  return { screen: SCREEN_TITLE, time: 0.6 };
}
