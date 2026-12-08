// The crowd: dots in the stands around the pitch who watch the ball, jump when
// it flies near them and erupt when it crosses the line. The eruption is a wave
// that spreads from the goal end, so a goal reads in the stands as well as on
// the pitch.
import { FIELD, PITCH } from './config.js';

export function createCrowd(rng, count = 420) {
  const fans = [];
  for (let i = 0; i < count; i += 1) {
    const side = Math.floor(rng() * 4);
    let x;
    let y;
    if (side === 0) {
      x = PITCH.left + rng() * (PITCH.right - PITCH.left);
      y = 28 + rng() * 48;
    } else if (side === 1) {
      x = PITCH.left + rng() * (PITCH.right - PITCH.left);
      y = PITCH.bottom + 22 + rng() * 48;
    } else if (side === 2) {
      x = 18 + rng() * 48;
      y = PITCH.top + rng() * (PITCH.bottom - PITCH.top);
    } else {
      x = PITCH.right + 18 + rng() * 48;
      y = PITCH.top + rng() * (PITCH.bottom - PITCH.top);
    }
    fans.push({
      x,
      y,
      phase: rng() * Math.PI * 2,
      excitement: 0,
      waveAt: -1,
      colour: rng() < 0.5 ? '#e2e8f0' : '#fbbf24',
    });
  }
  return { fans, roar: 0, waveFront: -1 };
}

export function crowdWatchBall(crowd, ball, dt) {
  for (const fan of crowd.fans) {
    const near = Math.hypot(fan.x - ball.x, fan.y - ball.y);
    const target = near < 260 ? 0.5 : 0.12;
    fan.excitement += (target - fan.excitement) * Math.min(1, dt * 2);
  }
  crowd.roar = Math.max(0, crowd.roar - dt * 0.5);
}

export function crowdErupts(crowd, goalX) {
  crowd.roar = 1;
  crowd.waveFront = goalX;
  for (const fan of crowd.fans) {
    fan.waveAt = Math.abs(fan.x - goalX) / 900;
    fan.excitement = 1;
  }
}

export function crowdWaveStep(crowd, dt) {
  if (crowd.waveFront < 0) return;
  crowd.waveFront += dt * 900;
  if (crowd.waveFront > FIELD.width + 200) crowd.waveFront = -1;
}

export function fanJump(fan, time) {
  const wave = fan.waveAt >= 0 ? Math.max(0, 1 - Math.abs(time - fan.waveAt) * 2.4) : 0;
  const bounce = Math.sin(time * 6 + fan.phase) * 0.5 + 0.5;
  return fan.excitement * (2 + bounce * 3) + wave * 9;
}
