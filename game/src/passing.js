// Passing and shooting: the lead pass, the through ball and the shot.
// A lead pass is aimed ahead of the receiver's run, not at their feet, so a
// move builds instead of stopping. A through ball splits the defence into the
// space behind it. A shot picks the corner the keeper is not covering.
import { BALL, PITCH, PLAYER, TEAMS } from './config.js';
import { kickBall, risingShot } from './ballPhysics.js';

function receiverLead(receiver, seconds) {
  return { x: receiver.x + receiver.vx * seconds, y: receiver.y + receiver.vy * seconds };
}

/**
 * The best team-mate to pass to: furthest up the pitch without a marker on them.
 * The goalkeeper is never a pass target: a keeper who takes the ball has to
 * give it straight back, and a pass back to them stalls the attack. `rng` adds
 * a small seeded tie-break so two identical situations do not always play out
 * the same way.
 */
export function choosePassTarget(passer, teammates, opponents, rng = null) {
  const attackX = TEAMS[passer.team].attackX;
  let best = null;
  let bestScore = -Infinity;
  for (const mate of teammates) {
    if (mate === passer || mate.role === 'goalkeeper') continue;
    const progress = (mate.x - passer.x) * attackX;
    let nearestMarker = Infinity;
    for (const foe of opponents) {
      nearestMarker = Math.min(nearestMarker, Math.hypot(foe.x - mate.x, foe.y - mate.y));
    }
    const jitter = rng ? rng() * 30 : 0;
    const score = progress * 1.2 + Math.min(nearestMarker, 220) - Math.hypot(mate.x - passer.x, mate.y - passer.y) * 0.25 + jitter;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

export function leadPassToTeammate(ball, passer, receiver) {
  const lead = receiverLead(receiver, 0.45);
  const angle = Math.atan2(lead.y - ball.y, lead.x - ball.x);
  kickBall(ball, angle, BALL.passSpeed);
  ball.lastTouch = passer.team;
  passer.kickCooldown = PLAYER.kickCooldown;
  return receiver;
}

export function throughBall(ball, passer, runner, opponents) {
  const attackX = TEAMS[passer.team].attackX;
  // Into the space just ahead of the runner, never a hopeful ball into an
  // empty goalmouth: the runner has to reach it first, and a defender or the
  // keeper between them can cut it out.
  const target = {
    x: runner.x + runner.vx * 0.4 + attackX * 110,
    y: runner.y + runner.vy * 0.4,
  };
  let blocked = false;
  for (const foe of opponents) {
    if (Math.abs(foe.x - target.x) < 60 && Math.abs(foe.y - target.y) < 60) blocked = true;
  }
  if (blocked) return leadPassToTeammate(ball, passer, runner);
  const angle = Math.atan2(target.y - ball.y, target.x - ball.x);
  kickBall(ball, angle, BALL.passSpeed);
  ball.lastTouch = passer.team;
  passer.kickCooldown = PLAYER.kickCooldown;
  return runner;
}

export function shootAtGoal(ball, shooter, keeper, rng = null) {
  const goalX = TEAMS[shooter.team].attackX > 0 ? PITCH.right : PITCH.left;
  // A shot is aimed at the corner the keeper is not covering, but no striker
  // is perfect: a seeded spread of up to 18 px either way means some shots
  // clip the post or fly wide instead of every shot finding the net.
  const spread = rng ? (rng() * 36 - 18) : 0;
  const angle = risingShot(ball, shooter.x, shooter.y, goalX, keeper.y, spread);
  ball.lastTouch = shooter.team;
  shooter.kickCooldown = PLAYER.kickCooldown;
  return angle;
}

export function distanceToGoal(player) {
  const goalX = TEAMS[player.team].attackX > 0 ? PITCH.right : PITCH.left;
  const mouthCentre = (PITCH.goalMouthTop + PITCH.goalMouthBottom) / 2;
  return Math.hypot(goalX - player.x, mouthCentre - player.y);
}
