// Pressing and goalkeeping: the press that hunts the ball carrier, the mark that
// stays goal-side of a runner, and the keeper who holds the line and dives.
// A press is a trap, not a chase: the nearest defender closes the carrier while
// the next one cuts the passing lane to the striker.
import { PITCH, TEAMS } from './config.js';
import { movePlayerToward, nearestPlayer } from './players.js';

export function pressBallCarrier(defenders, ball, dt, carrier = null) {
  const presser = nearestPlayer(defenders, ball.x, ball.y);
  if (presser && presser.role !== 'goalkeeper') {
    // Run at the carrier's path, not at the ball: chasing the ball from
    // behind at the same speed never closes the gap, while stepping into the
    // carrier's lane forces a pass or a tackle.
    const targetX = carrier ? carrier.x + carrier.vx * 0.35 : ball.x;
    const targetY = carrier ? carrier.y + carrier.vy * 0.35 : ball.y;
    movePlayerToward(presser, targetX, targetY, dt, true);
  }
  return presser;
}

export function markNearestOpponent(marker, opponents, dt) {
  const foe = nearestPlayer(opponents, marker.homeX, marker.homeY);
  if (!foe) return;
  const goalX = TEAMS[marker.team].attackX > 0 ? PITCH.left : PITCH.right;
  const guardX = foe.x + (goalX - foe.x) * 0.25;
  const guardY = foe.y + ((PITCH.top + PITCH.bottom) / 2 - foe.y) * 0.15;
  movePlayerToward(marker, guardX, guardY, dt, false);
}

export function goalkeeperPosition(keeper, ball, dt, loose = false) {
  const ownGoalX = TEAMS[keeper.team].attackX > 0 ? PITCH.left : PITCH.right;
  const mouthCentre = (PITCH.goalMouthTop + PITCH.goalMouthBottom) / 2;
  const lineX = ownGoalX + (ownGoalX === PITCH.left ? 26 : -26);
  const trackY = mouthCentre + (ball.y - mouthCentre) * 0.35;
  const clampedY = Math.min(PITCH.goalMouthBottom - 12, Math.max(PITCH.goalMouthTop + 12, trackY));
  // A slow loose ball in the box is the keeper's to collect: coming out to
  // claim it beats standing on the line while a striker runs onto it.
  const ballSpeed = Math.hypot(ball.vx, ball.vy);
  if (loose && ball.z === 0 && ballSpeed < 350 && Math.abs(ball.x - ownGoalX) < 180) {
    movePlayerToward(keeper, ball.x, ball.y, dt, true);
    return;
  }
  // When the ball is in the final third the keeper is already at full pace
  // shadowing it: a keeper who starts a dive from a standstill cannot cover
  // the far corner in the quarter-second a close shot takes to arrive.
  const danger = Math.abs(ball.x - ownGoalX) < 320;
  movePlayerToward(keeper, lineX, clampedY, dt, danger);
}

/** A dive: the keeper throws himself at the ball's line when a shot is coming. */
export function goalkeeperDive(keeper, ball, dt) {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed < 500) return false;
  const ownGoalX = TEAMS[keeper.team].attackX > 0 ? PITCH.left : PITCH.right;
  const closing = (ownGoalX === PITCH.left ? ball.vx < -200 : ball.vx > 200);
  if (!closing) return false;
  const timeToLine = Math.abs((ownGoalX - ball.x) / ball.vx);
  if (timeToLine > 0.85) return false;
  const arriveY = ball.y + ball.vy * timeToLine;
  movePlayerToward(keeper, ownGoalX, arriveY, dt, true);
  return true;
}
