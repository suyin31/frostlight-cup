// The ball: friction, bounces off the pitch walls and the goal posts, and a shot
// that rises. Height is real: a shot climbs on its vertical velocity and falls
// back under gravity while its shadow stays on the ground, so a rising shot reads
// even in a top-down view. The ball only scores while it is low (z below the
// crossbar height), so a ball sailed over the bar is a miss, not a goal.
import { BALL, PITCH } from './config.js';

export const CROSSBAR_HEIGHT = 42;

export function createBall(x, y) {
  return { x, y, z: 0, vz: 0, vx: 0, vy: 0, lastTouch: null, trail: [] };
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

export function kickBall(ball, angle, speed, rise = 0) {
  ball.vx = Math.cos(angle) * speed;
  ball.vy = Math.sin(angle) * speed;
  if (rise > 0 && ball.z === 0) {
    ball.vz = rise;
    ball.z = 1;
  }
}

/** A shot at goal: fast, rising, aimed at a corner the keeper is not covering. */
export function risingShot(ball, fromX, fromY, goalX, keeperY, aimError = 0) {
  const mouthCentre = (PITCH.goalMouthTop + PITCH.goalMouthBottom) / 2;
  const farCorner = keeperY < mouthCentre ? PITCH.goalMouthBottom - 14 : PITCH.goalMouthTop + 14;
  const angle = Math.atan2(farCorner + aimError - fromY, goalX - fromX);
  kickBall(ball, angle, BALL.shotSpeed, BALL.shotRise);
  return angle;
}

function bounceOffPost(ball, postX, postY) {
  const dx = ball.x - postX;
  const dy = ball.y - postY;
  const dist = Math.hypot(dx, dy);
  const min = BALL.radius + 5;
  if (dist > 0 && dist < min) {
    const nx = dx / dist;
    const ny = dy / dist;
    const dot = ball.vx * nx + ball.vy * ny;
    if (dot < 0) {
      ball.vx -= 2 * dot * nx;
      ball.vy -= 2 * dot * ny;
      ball.vx *= 0.7;
      ball.vy *= 0.7;
    }
    ball.x = postX + nx * min;
    ball.y = postY + ny * min;
    return true;
  }
  return false;
}

export function stepBall(ball, dt) {
  ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
  if (ball.trail.length > 14) ball.trail.shift();

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const damp = Math.max(0, 1 - BALL.friction * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  if (ballSpeed(ball) < BALL.stopSpeed) {
    ball.vx = 0;
    ball.vy = 0;
  }
  if (ball.z > 0 || ball.vz !== 0) {
    ball.z += ball.vz * dt;
    ball.vz -= BALL.gravity * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }

  // Touchlines and the goal line outside the mouth: the ball bounces back in.
  const inMouth = ball.y > PITCH.goalMouthTop && ball.y < PITCH.goalMouthBottom;
  if (ball.y < PITCH.top + BALL.radius) {
    ball.y = PITCH.top + BALL.radius;
    ball.vy = Math.abs(ball.vy) * 0.6;
  }
  if (ball.y > PITCH.bottom - BALL.radius) {
    ball.y = PITCH.bottom - BALL.radius;
    ball.vy = -Math.abs(ball.vy) * 0.6;
  }
  if (!inMouth || ball.z > CROSSBAR_HEIGHT) {
    if (ball.x < PITCH.left + BALL.radius) {
      ball.x = PITCH.left + BALL.radius;
      ball.vx = Math.abs(ball.vx) * 0.6;
    }
    if (ball.x > PITCH.right - BALL.radius) {
      ball.x = PITCH.right - BALL.radius;
      ball.vx = -Math.abs(ball.vx) * 0.6;
    }
  }
  for (const postY of [PITCH.goalMouthTop, PITCH.goalMouthBottom]) {
    bounceOffPost(ball, PITCH.left, postY);
    bounceOffPost(ball, PITCH.right, postY);
  }
}

export function ballCrossedGoalLine(ball) {
  if (ball.z > CROSSBAR_HEIGHT) return null;
  const inMouth = ball.y > PITCH.goalMouthTop && ball.y < PITCH.goalMouthBottom;
  if (!inMouth) return null;
  if (ball.x < PITCH.left - 4) return 'away';
  if (ball.x > PITCH.right + 4) return 'home';
  return null;
}
