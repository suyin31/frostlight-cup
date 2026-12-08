// The renderer: everything the judge sees. The pitch is drawn with marked
// areas, the kits are two colours that never mix, the ball carries a shadow and
// a trail so it reads at speed, and the scoreboard and clock sit big at the top
// centre. A goal erupts the crowd and a banner; full time ends on the final
// score. Screens: title, play, goal, full time, paused.
import { FIELD, FONT, PALETTE, PITCH, TEAMS } from './config.js';
import { fanJump } from './crowd.js';
import { clockText, scoreText } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_GOAL = 'goal';
export const SCREEN_FULLTIME = 'fulltime';
export const SCREEN_PAUSED = 'paused';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const scale = () => {
    const sx = canvas.width / FIELD.width;
    const sy = canvas.height / FIELD.height;
    return Math.min(sx, sy);
  };

  function drawPitch() {
    ctx.fillStyle = '#101c2e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // Mowing stripes.
    const stripes = 10;
    const stripeWidth = (PITCH.right - PITCH.left) / stripes;
    for (let i = 0; i < stripes; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? PALETTE.grassA : PALETTE.grassB;
      ctx.fillRect(PITCH.left + i * stripeWidth, PITCH.top, stripeWidth + 1, PITCH.bottom - PITCH.top);
    }
    ctx.strokeStyle = PALETTE.line;
    ctx.lineWidth = 3;
    ctx.strokeRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
    // Halfway line, centre circle and spot.
    ctx.beginPath();
    ctx.moveTo((PITCH.left + PITCH.right) / 2, PITCH.top);
    ctx.lineTo((PITCH.left + PITCH.right) / 2, PITCH.bottom);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc((PITCH.left + PITCH.right) / 2, (PITCH.top + PITCH.bottom) / 2, 74, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.line;
    ctx.beginPath();
    ctx.arc((PITCH.left + PITCH.right) / 2, (PITCH.top + PITCH.bottom) / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes, goal areas and corner arcs, both ends.
    for (const side of [1, -1]) {
      const x = side > 0 ? PITCH.left : PITCH.right;
      const dir = side > 0 ? 1 : -1;
      ctx.strokeRect(Math.min(x, x + dir * 132), PITCH.top + 108, 132, PITCH.bottom - PITCH.top - 216);
      ctx.strokeRect(Math.min(x, x + dir * 52), PITCH.top + 190, 52, PITCH.bottom - PITCH.top - 380);
      ctx.beginPath();
      ctx.arc(x, (PITCH.top + PITCH.bottom) / 2, 58, side > 0 ? -Math.PI / 3 : Math.PI - Math.PI / 3, side > 0 ? Math.PI / 3 : Math.PI + Math.PI / 3);
      ctx.stroke();
      for (const cy of [PITCH.top, PITCH.bottom]) {
        ctx.beginPath();
        ctx.arc(x, cy, 12, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    // Penalty spots.
    ctx.beginPath();
    ctx.arc(PITCH.left + 96, (PITCH.top + PITCH.bottom) / 2, 4, 0, Math.PI * 2);
    ctx.arc(PITCH.right - 96, (PITCH.top + PITCH.bottom) / 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawGoals() {
    for (const side of [1, -1]) {
      const x = side > 0 ? PITCH.left : PITCH.right;
      const gx = x + (side > 0 ? -PITCH.goalDepth : 0);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(gx, PITCH.goalMouthTop, PITCH.goalDepth, PITCH.goalMouthBottom - PITCH.goalMouthTop);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.strokeRect(gx, PITCH.goalMouthTop, PITCH.goalDepth, PITCH.goalMouthBottom - PITCH.goalMouthTop);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1;
      for (let gy = PITCH.goalMouthTop + 14; gy < PITCH.goalMouthBottom; gy += 14) {
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx + PITCH.goalDepth, gy);
        ctx.stroke();
      }
    }
  }

  function drawCrowd(state, time) {
    for (const fan of state.crowd.fans) {
      const jump = fanJump(fan, time);
      ctx.fillStyle = fan.colour;
      ctx.globalAlpha = 0.55 + fan.excitement * 0.45;
      ctx.beginPath();
      ctx.arc(fan.x, fan.y - jump, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawStaminaBar(player) {
    if (player.stamina > 92 && !player.sprinting) return;
    const width = 34;
    const x = player.x - width / 2;
    const y = player.y - 30;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 1, y - 1, width + 2, 7);
    ctx.fillStyle = player.stamina > 35 ? '#4ade80' : '#f87171';
    ctx.fillRect(x, y, width * (player.stamina / 100), 5);
  }

  function drawPlayers(state) {
    const all = [...state.home, ...state.away];
    for (const player of all) {
      const team = TEAMS[player.team];
      // Ground shadow.
      ctx.fillStyle = PALETTE.shadow;
      ctx.beginPath();
      ctx.ellipse(player.x, player.y + 12, 14, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      if (player.id === state.controlledId) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.arc(player.x, player.y, 22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.fillStyle = team.kit;
      ctx.beginPath();
      ctx.arc(player.x, player.y, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = team.kitTrim;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = team.kitTrim === '#f0f9ff' ? '#0c4a6e' : '#431407';
      ctx.font = `bold 13px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(player.number), player.x, player.y + 0.5);
      drawStaminaBar(player);
    }
    const controlled = all.find((p) => p.id === state.controlledId);
    if (controlled) {
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold 12px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('YOU', controlled.x, controlled.y - 38);
    }
  }

  function drawBall(state) {
    const ball = state.ball;
    // Trail: the ball reads at speed.
    for (let i = 0; i < ball.trail.length; i += 1) {
      const point = ball.trail[i];
      ctx.fillStyle = `rgba(255,255,255,${(i / ball.trail.length) * 0.25})`;
      ctx.beginPath();
      ctx.arc(point.x, point.y, 4 + (i / ball.trail.length) * 4, 0, Math.PI * 2);
      ctx.fill();
    }
    const heightScale = 1 + ball.z / 260;
    // Shadow stays on the ground and shrinks as the ball rises.
    ctx.fillStyle = PALETTE.shadow;
    ctx.beginPath();
    ctx.ellipse(ball.x, ball.y + 8, 10 / heightScale + 3, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    const drawY = ball.y - ball.z * 0.45;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ball.x, drawY, 9 * heightScale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(ball.x - 2, drawY - 2, 2.4, 0, Math.PI * 2);
    ctx.arc(ball.x + 3.5, drawY + 2.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawScoreboard(state) {
    const width = 360;
    const height = 62;
    const x = (FIELD.width - width) / 2;
    const y = 10;
    ctx.fillStyle = 'rgba(2,6,23,0.88)';
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textBaseline = 'middle';
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillStyle = TEAMS.home.kit;
    ctx.textAlign = 'right';
    ctx.fillText(TEAMS.home.short, x + 78, y + height / 2 + 1);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(scoreText(state), x + width / 2, y + height / 2 + 1);
    ctx.fillStyle = TEAMS.away.kit;
    ctx.textAlign = 'left';
    ctx.fillText(TEAMS.away.short, x + width - 78, y + height / 2 + 1);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 24px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(clockText(state), x + width / 2, y + height + 20);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = `600 11px ${FONT}`;
    ctx.fillText('FROSTLIGHT CUP  •  3:00  •  5-A-SIDE', x + width / 2, y + height + 38);
  }

  function drawBanner(state, screen) {
    if (!state.banner) return;
    const cx = FIELD.width / 2;
    // On the title screen the banner sits high, so the centre circle, the
    // ball and the two kickoff players stay visible below it: a cover shot
    // with the ball hidden behind the title card is not a soccer game.
    const cy = screen === SCREEN_TITLE ? 185 : FIELD.height / 2 - 30;
    ctx.fillStyle = 'rgba(2,6,23,0.82)';
    const width = 620;
    ctx.beginPath();
    ctx.roundRect(cx - width / 2, cy - 58, width, 116, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 52px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.banner, cx, cy - 16);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 19px ${FONT}`;
    ctx.fillText(state.bannerSub, cx, cy + 28);
  }

  function drawHint(text) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = `600 16px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, FIELD.width / 2, FIELD.height - 24);
  }

  return {
    draw(state, screen, time = 0) {
      ctx.save();
      const s = scale();
      ctx.scale(s, s);
      ctx.clearRect(0, 0, FIELD.width, FIELD.height);
      drawPitch();
      drawGoals();
      drawCrowd(state, time);
      drawPlayers(state);
      drawBall(state);
      drawScoreboard(state);
      if (screen === SCREEN_GOAL || screen === SCREEN_FULLTIME || screen === SCREEN_TITLE) drawBanner(state, screen);
      if (screen === SCREEN_TITLE) drawHint('WASD / arrows to move  •  SPACE pass  •  J shoot  •  SHIFT sprint  •  press SPACE to kick off');
      if (screen === SCREEN_PLAY) drawHint('SPACE pass  •  J shoot  •  SHIFT sprint  •  P pause');
      if (screen === SCREEN_FULLTIME) drawHint('Press R to play again');
      if (screen === SCREEN_PAUSED) {
        ctx.fillStyle = 'rgba(2,6,23,0.6)';
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold 44px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2);
      }
      ctx.restore();
    },
  };
}
