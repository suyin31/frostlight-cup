// The match: kickoff, play, goal, full time. Possession is real: a player who
// reaches a slow ball on the ground takes it and dribbles it; a pass, a through
// ball or a shot releases it; an opponent who reaches the carrier can tackle it
// away. The clock only runs while the ball is in play, and at 0:00 the whistle
// ends the match. Three minutes, 5-a-side, first to the final whistle wins.
import { FIELD, MATCH, PITCH, PLAYER, STEP, TEAMS } from './config.js';
import { createRandom } from './random.js';
import { ballCrossedGoalLine, ballSpeed, createBall, CROSSBAR_HEIGHT, stepBall } from './ballPhysics.js';
import { createCrowd, crowdErupts, crowdWatchBall, crowdWaveStep } from './crowd.js';
import { goalkeeperDive, goalkeeperPosition, markNearestOpponent, pressBallCarrier } from './pressing.js';
import { choosePassTarget, distanceToGoal, leadPassToTeammate, shootAtGoal, throughBall } from './passing.js';
import { createPlayers, movePlayerToward, nearestPlayer, resetPlayersToFormation, stepPlayerCooldowns } from './players.js';

export const EVENT_GOAL = 1;
export const EVENT_OVER = 2;

export const PHASE_KICKOFF = 'kickoff';
export const PHASE_PLAY = 'play';
export const PHASE_GOAL = 'goal';
export const PHASE_FULLTIME = 'fulltime';

export function createWorld(seed) {
  const rng = createRandom(seed);
  const world = {
    rng,
    home: createPlayers('home'),
    away: createPlayers('away'),
    ball: createBall(FIELD.width / 2, (PITCH.top + PITCH.bottom) / 2),
    crowd: createCrowd(rng),
    score: { home: 0, away: 0 },
    clock: MATCH.seconds,
    phase: PHASE_KICKOFF,
    phaseTimer: MATCH.kickoffCountdown,
    banner: 'FROSTLIGHT CUP',
    bannerSub: 'Kick off — first to the final whistle',
    possession: null,
    controlledId: 'home-4',
    kickoffTeam: 'home',
    goalScorer: null,
  };
  resetPlayersToFormation(world.home);
  resetPlayersToFormation(world.away);
  return world;
}

export function resetMatch(world) {
  world.score = { home: 0, away: 0 };
  world.clock = MATCH.seconds;
  world.phase = PHASE_KICKOFF;
  world.phaseTimer = MATCH.kickoffCountdown;
  world.banner = 'FROSTLIGHT CUP';
  world.bannerSub = 'Kick off — first to the final whistle';
  world.possession = null;
  world.kickoffTeam = 'home';
  resetPlayersToFormation(world.home);
  resetPlayersToFormation(world.away);
  world.ball = createBall(FIELD.width / 2, (PITCH.top + PITCH.bottom) / 2);
}

function allPlayers(world) {
  return [...world.home, ...world.away];
}

function teamPlayers(world, team) {
  return team === 'home' ? world.home : world.away;
}

function otherTeam(team) {
  return team === 'home' ? 'away' : 'home';
}

function placeKickoff(world) {
  resetPlayersToFormation(world.home);
  resetPlayersToFormation(world.away);
  world.ball = createBall(FIELD.width / 2, (PITCH.top + PITCH.bottom) / 2);
  const kickers = teamPlayers(world, world.kickoffTeam);
  const striker = kickers.find((p) => p.role === 'striker');
  const midfielder = kickers.find((p) => p.role === 'midfielder');
  if (striker && midfielder) {
    // The striker stands on the ball, the midfielder behind it toward their
    // own half: the same shape whichever way the kicking team attacks.
    const attackX = TEAMS[world.kickoffTeam].attackX;
    striker.x = FIELD.width / 2;
    striker.y = (PITCH.top + PITCH.bottom) / 2;
    midfielder.x = FIELD.width / 2 - attackX * 44;
    midfielder.y = (PITCH.top + PITCH.bottom) / 2;
  }
  // Opponents stay outside the centre circle at kickoff, as in real soccer:
  // without this the defending midfielder stands on the ball and the kickoff
  // is passed away under pressure before it starts.
  const centreX = FIELD.width / 2;
  const centreY = (PITCH.top + PITCH.bottom) / 2;
  for (const player of teamPlayers(world, otherTeam(world.kickoffTeam))) {
    const dx = player.x - centreX;
    const dy = player.y - centreY;
    const dist = Math.hypot(dx, dy);
    if (dist < 130 && dist > 0) {
      player.x = centreX + (dx / dist) * 130;
      player.y = centreY + (dy / dist) * 130;
    }
  }
  world.possession = striker ?? null;
  world.controlledId = world.kickoffTeam === 'home' ? 'home-4' : 'home-3';
  world.phase = PHASE_KICKOFF;
  world.phaseTimer = MATCH.kickoffCountdown;
}

function givePossession(world, player) {
  world.possession = player;
  if (player.team === 'home') world.controlledId = player.id;
}

function tryGainPossession(world) {
  const ball = world.ball;
  if (ball.z > 0) return;
  // A ball right at a player's feet can be trapped even when it is travelling
  // fast; a ball further away has to slow down first. Without the trap, every
  // firm pass rolls straight past the defence and into the goal.
  const speed = ballSpeed(ball);
  if (speed > 650) return;
  // Nearest player wins the loose ball, not the first in the list: the list
  // is home players first, and first-in-list would hand the home team every
  // tie.
  let best = null;
  let bestDist = Infinity;
  for (const player of allPlayers(world)) {
    if (player.kickCooldown > 0) continue;
    // A keeper only claims a ball near their own goal: a keeper who picks the
    // ball up in midfield leaves an empty net behind them.
    if (player.role === 'goalkeeper') {
      const ownGoalX = TEAMS[player.team].attackX > 0 ? PITCH.left : PITCH.right;
      if (Math.abs(ball.x - ownGoalX) > 170) continue;
    }
    const dist = Math.hypot(player.x - ball.x, player.y - ball.y);
    const reach = speed > 520 ? 26 : PLAYER.kickRange;
    if (dist < reach && dist < bestDist) {
      bestDist = dist;
      best = player;
    }
  }
  if (best) {
    givePossession(world, best);
    ball.vx = 0;
    ball.vy = 0;
  }
}

function dribbleBall(world, dt) {
  const carrier = world.possession;
  if (!carrier) return;
  const speed = Math.hypot(carrier.vx, carrier.vy);
  const faceX = speed > 20 ? carrier.vx / speed : TEAMS[carrier.team].attackX;
  const faceY = speed > 20 ? carrier.vy / speed : 0;
  world.ball.x = carrier.x + faceX * 20;
  world.ball.y = carrier.y + faceY * 20;
  world.ball.vx = carrier.vx;
  world.ball.vy = carrier.vy;
  world.ball.trail.push({ x: world.ball.x, y: world.ball.y, z: 0 });
  if (world.ball.trail.length > 14) world.ball.trail.shift();
}

/**
 * A keeper parries a fast ball that reaches them: the ball is knocked away
 * from the goal at half speed instead of rolling in untouched. Without this a
 * firm pass played toward the goalmouth beats the keeper every time, because
 * the keeper only claims balls slow enough to trap.
 */
function goalkeeperParry(world, sound) {
  if (world.possession) return;
  const ball = world.ball;
  // Only a shot is parried: a slow ball rolling toward the goal is one the
  // keeper should come out and collect, and parrying it just hands the
  // rebound to the striker standing next to it while the keeper is on
  // cooldown — which is how every attack in the match was ending in a goal.
  if (ball.z > CROSSBAR_HEIGHT || ballSpeed(ball) < 500) return;
  for (const keeper of [...world.home, ...world.away].filter((p) => p.role === 'goalkeeper')) {
    if (keeper.kickCooldown > 0) continue;
    const ownGoalX = TEAMS[keeper.team].attackX > 0 ? PITCH.left : PITCH.right;
    if (Math.abs(ball.x - ownGoalX) > 200) continue;
    const dist = Math.hypot(keeper.x - ball.x, keeper.y - ball.y);
    if (dist > 70) continue;
    // A parry has to clear the danger, not drop the ball at the striker's
    // feet: a soft parry is regained and re-shot while the keeper is still on
    // cooldown, which turns every save into a goal a fifth of a second later.
    // Full speed back, so the ball stays above the trap speed while it leaves
    // the box and nobody can pick it up on the rebound.
    ball.vx = -ball.vx * 1.0;
    ball.vy = (ball.y - keeper.y) * 6 + (ball.vy * 0.5);
    ball.lastTouch = keeper.team;
    keeper.kickCooldown = 0.15;
    if (sound) sound.playKick(0.9);
    return;
  }
}

function tackleCarrier(world, carrier) {
  const foes = teamPlayers(world, otherTeam(carrier.team));
  for (const foe of foes) {
    if (foe.role === 'goalkeeper' || foe.kickCooldown > 0) continue;
    const dist = Math.hypot(foe.x - carrier.x, foe.y - carrier.y);
    if (dist < PLAYER.kickRange + 2) {
      foe.kickCooldown = PLAYER.kickCooldown;
      if (world.rng() < 0.55) {
        givePossession(world, foe);
        return true;
      }
      return false;
    }
  }
  return false;
}

/** The autopilot: what a player does when nobody is holding the keys. */
export function autopilotAction(world, player) {
  const ball = world.ball;
  const goalX = TEAMS[player.team].attackX > 0 ? PITCH.right : PITCH.left;
  const mouthCentre = (PITCH.goalMouthTop + PITCH.goalMouthBottom) / 2;
  if (world.possession === player) {
    const dist = distanceToGoal(player);
    const presser = nearestPlayer(teamPlayers(world, otherTeam(player.team)), player.x, player.y);
    const pressed = presser && Math.hypot(presser.x - player.x, presser.y - player.y) < 70;
    if (dist < 240) return { dx: goalX - player.x, dy: mouthCentre - player.y, shoot: true, sprint: false };
    if (pressed) {
      const mate = choosePassTarget(player, teamPlayers(world, player.team), teamPlayers(world, otherTeam(player.team)), world.rng);
      if (mate && mate.role === 'striker') return { dx: 0, dy: 0, through: true, sprint: false };
      return { dx: 0, dy: 0, pass: true, sprint: false };
    }
    // A dribbler runs slower than a defender chasing without the ball: if
    // the carrier sprinted at full pace, the presser would never close the
    // gap and every attack would walk into the box.
    return { dx: goalX - player.x, dy: (mouthCentre - player.y) * 0.4, sprint: false };
  }
  if (world.possession && world.possession.team === player.team) {
    return { dx: player.homeX - player.x, dy: player.homeY - player.y, sprint: false };
  }
  return { dx: ball.x - player.x, dy: ball.y - player.y, sprint: true };
}

function aiMove(world, player, dt) {
  // A keeper with the ball distributes at once to a defender: keepers do not
  // dribble up the pitch. The distribution leaves the keeper able to parry
  // almost at once: a full kick cooldown after every collection meant the
  // keeper was defenceless against the rebound shot that followed.
  if (world.possession === player && player.role === 'goalkeeper') {
    const mate = choosePassTarget(player, teamPlayers(world, player.team), teamPlayers(world, otherTeam(player.team)), world.rng);
    if (mate) leadPassToTeammate(world.ball, player, mate);
    player.kickCooldown = 0.1;
    world.possession = null;
    return;
  }
  const action = autopilotAction(world, player);
  if (world.possession === player) {
    if (action.shoot) {
      const keeper = teamPlayers(world, otherTeam(player.team)).find((p) => p.role === 'goalkeeper');
      shootAtGoal(world.ball, player, keeper, world.rng);
      world.possession = null;
      return;
    }
    if (action.through) {
      const striker = teamPlayers(world, player.team).find((p) => p.role === 'striker');
      if (striker && striker !== player) throughBall(world.ball, player, striker, teamPlayers(world, otherTeam(player.team)));
      world.possession = null;
      return;
    }
    if (action.pass) {
      const mate = choosePassTarget(player, teamPlayers(world, player.team), teamPlayers(world, otherTeam(player.team)), world.rng);
      if (mate) leadPassToTeammate(world.ball, player, mate);
      world.possession = null;
      return;
    }
  }
  const len = Math.hypot(action.dx, action.dy);
  if (len > 8) {
    movePlayerToward(player, player.x + action.dx, player.y + action.dy, dt, action.sprint);
  } else {
    player.vx *= 0.8;
    player.vy *= 0.8;
  }
}

export function stepWorld(world, dt, input, sound) {
  let events = 0;
  crowdWaveStep(world.crowd, dt);
  crowdWatchBall(world.crowd, world.ball, dt);
  stepPlayerCooldowns(allPlayers(world), dt);

  if (world.phase === PHASE_KICKOFF) {
    world.phaseTimer -= dt;
    if (world.phaseTimer <= 0) {
      world.phase = PHASE_PLAY;
      world.banner = '';
      world.bannerSub = '';
      if (sound) sound.playWhistle(1);
    }
    return events;
  }

  if (world.phase === PHASE_GOAL) {
    world.phaseTimer -= dt;
    if (world.phaseTimer <= 0) placeKickoff(world);
    return events;
  }

  if (world.phase === PHASE_FULLTIME) return events;

  // PHASE_PLAY
  world.clock -= dt;
  if (world.clock <= 0) {
    world.clock = 0;
    world.phase = PHASE_FULLTIME;
    world.phaseTimer = 0;
    const home = world.score.home;
    const away = world.score.away;
    world.banner = 'FULL TIME';
    world.bannerSub = home === away ? `Dead level — ${home}–${away}` : home > away ? `Frostlight FC win ${home}–${away}` : `Ember Rovers win ${away}–${home}`;
    if (sound) sound.playWhistle(3);
    return EVENT_OVER;
  }

  const carrier = world.possession;
  const controlled = allPlayers(world).find((p) => p.id === world.controlledId) ?? world.home[4];

  // The human's player: keys drive it wherever the ball is; everyone else
  // plays itself, carrier included.
  if (input) {
    const len = Math.hypot(input.dx, input.dy);
    if (len > 0.1) {
      movePlayerToward(controlled, controlled.x + input.dx * 100, controlled.y + input.dy * 100, dt, input.sprint);
    } else {
      controlled.vx *= 0.8;
      controlled.vy *= 0.8;
      controlled.sprinting = false;
    }
    if (carrier === controlled && input.shoot) {
      const keeper = teamPlayers(world, 'away').find((p) => p.role === 'goalkeeper');
      shootAtGoal(world.ball, controlled, keeper, world.rng);
      world.possession = null;
      if (sound) sound.playKick(1);
    } else if (carrier === controlled && input.pass) {
      const mate = choosePassTarget(controlled, world.home, world.away, world.rng);
      if (mate) leadPassToTeammate(world.ball, controlled, mate);
      world.possession = null;
      if (sound) sound.playKick(0.7);
    }
  } else {
    aiMove(world, controlled, dt);
  }

  for (const player of allPlayers(world)) {
    if (player === controlled) continue;
    if (player === carrier) {
      aiMove(world, player, dt);
      continue;
    }
    if (player.role === 'goalkeeper') {
      // A dive and a hold-shape step pull in different directions in the same
      // step and cancel each other out, so the keeper commits to one: dive at
      // a shot in flight, hold the line otherwise.
      if (!goalkeeperDive(player, world.ball, dt)) goalkeeperPosition(player, world.ball, dt, !world.possession);
      continue;
    }
    if (world.possession && world.possession.team === player.team) {
      // Support run: hold shape, drift toward the attack.
      const attackX = TEAMS[player.team].attackX;
      movePlayerToward(player, player.homeX + attackX * 60, player.homeY, dt, false);
      continue;
    }
    if (!world.possession) {
      // The two nearest players from each team chase a loose ball; the rest
      // hold their shape. Everyone sprinting at the ball piles all eight
      // outfield players onto one spot, which is not soccer — but a single
      // chaser lets every attack die unchallenged.
      const mates = teamPlayers(world, player.team)
        .filter((p) => p.role !== 'goalkeeper')
        .map((p) => ({ p, d: Math.hypot(p.x - world.ball.x, p.y - world.ball.y) }))
        .sort((a, b) => a.d - b.d);
      if (mates[0] && mates[1] && (player === mates[0].p || player === mates[1].p)) {
        movePlayerToward(player, world.ball.x, world.ball.y, dt, true);
      } else {
        movePlayerToward(player, player.homeX, player.homeY, dt, false);
      }
      continue;
    }
    // Defending: nearest presses, the rest mark goal-side.
    const presser = nearestPlayer(teamPlayers(world, player.team), world.ball.x, world.ball.y);
    if (player === presser) pressBallCarrier(teamPlayers(world, player.team), world.ball, dt, carrier);
    else markNearestOpponent(player, teamPlayers(world, otherTeam(player.team)), dt);
  }

  if (world.possession) {
    dribbleBall(world, dt);
    tackleCarrier(world, world.possession);
  } else {
    stepBall(world.ball, dt);
    tryGainPossession(world);
    goalkeeperParry(world, sound);
  }

  const scored = ballCrossedGoalLine(world.ball);
  if (scored) {
    world.score[scored] += 1;
    world.goalScorer = scored;
    world.phase = PHASE_GOAL;
    world.phaseTimer = MATCH.goalCelebration;
    world.banner = 'GOAL!';
    world.bannerSub = `${TEAMS[scored].name} score — ${world.score.home}–${world.score.away}`;
    world.kickoffTeam = otherTeam(scored);
    crowdErupts(world.crowd, scored === 'home' ? PITCH.right : PITCH.left);
    if (sound) sound.playGoalRoar();
    events |= EVENT_GOAL;
  }
  return events;
}

export function clockText(world) {
  const total = Math.max(0, Math.ceil(world.clock));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function scoreText(world) {
  return `${world.score.home} – ${world.score.away}`;
}
