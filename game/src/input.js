// Keyboard and mouse: WASD or arrows to move, Space to pass, S to shoot,
// Shift to sprint, P to pause, R to restart after full time. A mouse click
// passes toward the click when the carrier has the ball, or shoots at the goal
// when the click is near it. Actions are edge-triggered and consumed once.
import { STEP } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;

export function createInput(canvas) {
  const keys = new Set();
  let passQueued = false;
  let shootQueued = false;
  let confirmQueued = false;
  let pauseQueued = false;
  let restartQueued = false;
  let click = null;

  function code(e) {
    return e.code;
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(code(e));
    if (e.code === 'Space') passQueued = true;
    if (e.code === 'KeyJ' || e.code === 'Enter') shootQueued = true;
    if (e.code === 'Space' || e.code === 'Enter') confirmQueued = true;
    if (e.code === 'KeyP' || e.code === 'Escape') pauseQueued = true;
    if (e.code === 'KeyR') restartQueued = true;
  });
  window.addEventListener('keyup', (e) => keys.delete(code(e)));
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    click = {
      x: ((e.clientX - rect.left) / rect.width) * 1280,
      y: ((e.clientY - rect.top) / rect.height) * 720,
    };
    confirmQueued = true;
  });
  canvas.addEventListener('blur', () => keys.clear());

  return {
    direction() {
      let dx = 0;
      let dy = 0;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) dx -= 1;
      if (keys.has('ArrowRight') || keys.has('KeyD')) dx += 1;
      if (keys.has('ArrowUp') || keys.has('KeyW')) dy -= 1;
      if (keys.has('ArrowDown') || keys.has('KeyS')) dy += 1;
      if (dx !== 0 && dy !== 0) {
        dx *= Math.SQRT1_2;
        dy *= Math.SQRT1_2;
      }
      return { dx, dy, sprint: keys.has('ShiftLeft') || keys.has('ShiftRight') };
    },
    takeActions() {
      let actions = 0;
      if (confirmQueued) actions |= ACTION_CONFIRM;
      if (pauseQueued) actions |= ACTION_PAUSE;
      if (restartQueued) actions |= ACTION_RESTART;
      confirmQueued = false;
      pauseQueued = false;
      restartQueued = false;
      return actions;
    },
    takePassShoot() {
      const result = { pass: passQueued, shoot: shootQueued, click };
      passQueued = false;
      shootQueued = false;
      click = null;
      return result;
    },
  };
}

export { STEP };
