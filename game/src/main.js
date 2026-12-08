// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The match moves between title, play, goal and full
// time, with a pause on top.
//
// ?seed=N fixes the match. ?shot=kickoff|play|goal|fulltime (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createSound } from './audio.js';
import { createInput, ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART } from './input.js';
import { createRenderer, SCREEN_FULLTIME, SCREEN_GOAL, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { EVENT_OVER, PHASE_FULLTIME, PHASE_GOAL, createWorld, resetMatch, stepWorld } from './world.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 20261208;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const renderer = createRenderer(canvas);
const sound = createSound();

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, world, seed);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, scene.time);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let clock = 0;

  function startMatch() {
    resetMatch(world);
    accumulator = 0;
    screen = SCREEN_PLAY;
    sound.unlock();
    announce('Playing. Frostlight FC versus Ember Rovers, three minutes.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_RESTART && screen === SCREEN_FULLTIME) startMatch();
    else if (actions & ACTION_CONFIRM && screen === SCREEN_TITLE) startMatch();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    clock += dt;
    accumulator += dt;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        const passShoot = input.takePassShoot();
        const direction = input.direction();
        const events = stepWorld(world, STEP, {
          dx: direction.dx,
          dy: direction.dy,
          sprint: direction.sprint,
          pass: passShoot.pass,
          shoot: passShoot.shoot,
        }, sound);
        accumulator -= STEP;
        if (events & EVENT_OVER) {
          screen = SCREEN_FULLTIME;
          announce(`Full time. Frostlight ${world.score.home}, Ember ${world.score.away}.`);
        }
      }
    } else {
      accumulator = 0;
    }
    const view = screen === SCREEN_PAUSED ? SCREEN_PAUSED
      : world.phase === PHASE_GOAL ? SCREEN_GOAL
      : world.phase === PHASE_FULLTIME ? SCREEN_FULLTIME
      : screen;
    renderer.draw(world, view, clock);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Frostlight Cup. Press Space to kick off.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
