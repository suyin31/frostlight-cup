// Every tuning number and colour in one place. The playfield is a fixed 1280x720
// logical area; the renderer scales it to the window, so no rule below depends on
// the screen size. The pitch runs left to right, goals on the short ends.
export const FIELD = { width: 1280, height: 720 };

export const STEP = 1 / 60;

export const PITCH = {
  left: 96,
  top: 96,
  right: 1184,
  bottom: 624,
  goalMouthTop: 292,
  goalMouthBottom: 428,
  goalDepth: 30,
};

export const MATCH = {
  seconds: 180,
  playersPerTeam: 5,
  kickoffCountdown: 1.2,
  goalCelebration: 2.5,
};

export const BALL = {
  radius: 9,
  friction: 0.4,
  stopSpeed: 12,
  passSpeed: 430,
  shotSpeed: 600,
  shotRise: 170,
  gravity: 620,
  maxSpeed: 980,
};

export const PLAYER = {
  radius: 15,
  accel: 1500,
  maxSpeed: 265,
  sprintSpeed: 345,
  sprintDrain: 30,
  staminaRecover: 20,
  kickRange: 30,
  kickCooldown: 0.35,
};

export const TEAMS = {
  home: {
    key: 'home',
    name: 'Frostlight FC',
    short: 'FRO',
    kit: '#38bdf8',
    kitTrim: '#f0f9ff',
    socks: '#0c4a6e',
    attackX: 1,
  },
  away: {
    key: 'away',
    name: 'Ember Rovers',
    short: 'EMB',
    kit: '#fb923c',
    kitTrim: '#431407',
    socks: '#7c2d12',
    attackX: -1,
  },
};

// 5-a-side spots, as fractions of the pitch: goalkeeper, two defenders,
// one midfielder, one striker. Each side mirrors the other.
export const FORMATION = [
  { role: 'goalkeeper', x: 0.04, y: 0.5 },
  { role: 'defender', x: 0.24, y: 0.28 },
  { role: 'defender', x: 0.24, y: 0.72 },
  { role: 'midfielder', x: 0.48, y: 0.5 },
  { role: 'striker', x: 0.68, y: 0.5 },
];

export const PALETTE = {
  grassA: '#2f9e44',
  grassB: '#2b8f3e',
  line: 'rgba(255,255,255,0.92)',
  lineSoft: 'rgba(255,255,255,0.55)',
  stand: '#16213a',
  crowdDot: '#e2e8f0',
  text: '#f8fafc',
  muted: '#cbd5e1',
  banner: '#0f172a',
  gold: '#fbbf24',
  shadow: 'rgba(0,0,0,0.35)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
