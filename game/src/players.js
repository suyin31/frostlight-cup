// The players: where they stand, how they run, and sprint stamina. Sprinting
// drains stamina and a drained player slows until it recovers; jogging recovers
// it. A controlled player is the one nearest the ball on the human team, and
// control switches the moment the ball changes feet.
import { FORMATION, PITCH, PLAYER, TEAMS } from './config.js';

export function createPlayers(teamKey) {
  const team = TEAMS[teamKey];
  const home = teamKey === 'home';
  return FORMATION.map((spot, index) => {
    const fx = home ? spot.x : 1 - spot.x;
    return {
      id: `${teamKey}-${index}`,
      team: teamKey,
      number: index + 1,
      role: spot.role,
      homeX: PITCH.left + fx * (PITCH.right - PITCH.left),
      homeY: PITCH.top + spot.y * (PITCH.bottom - PITCH.top),
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      stamina: 100,
      sprinting: false,
      kickCooldown: 0,
      hasBall: false,
    };
  });
}

export function resetPlayersToFormation(players) {
  for (const player of players) {
    player.x = player.homeX;
    player.y = player.homeY;
    player.vx = 0;
    player.vy = 0;
    player.stamina = 100;
    player.sprinting = false;
    player.hasBall = false;
  }
}

export function movePlayerToward(player, tx, ty, dt, sprint) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) {
    player.vx *= 0.8;
    player.vy *= 0.8;
    return;
  }
  const wantSprint = sprint && player.stamina > 8;
  const top = wantSprint ? PLAYER.sprintSpeed : PLAYER.maxSpeed;
  player.sprinting = wantSprint;
  if (wantSprint) player.stamina = Math.max(0, player.stamina - PLAYER.sprintDrain * dt);
  else player.stamina = Math.min(100, player.stamina + PLAYER.staminaRecover * dt);
  const ax = (dx / dist) * PLAYER.accel;
  const ay = (dy / dist) * PLAYER.accel;
  player.vx += ax * dt;
  player.vy += ay * dt;
  const speed = Math.hypot(player.vx, player.vy);
  if (speed > top) {
    player.vx = (player.vx / speed) * top;
    player.vy = (player.vy / speed) * top;
  }
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.x = Math.min(PITCH.right + 24, Math.max(PITCH.left - 24, player.x));
  player.y = Math.min(PITCH.bottom + 10, Math.max(PITCH.top - 10, player.y));
}

export function nearestPlayer(players, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const player of players) {
    const dist = Math.hypot(player.x - x, player.y - y);
    if (dist < bestDist) {
      bestDist = dist;
      best = player;
    }
  }
  return best;
}

export function stepPlayerCooldowns(players, dt) {
  for (const player of players) {
    if (player.kickCooldown > 0) player.kickCooldown -= dt;
  }
}

export function playerSpeed(player) {
  return Math.hypot(player.vx, player.vy);
}
