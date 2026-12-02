// Lumen Reef — tuning and look. One place for every number the game runs on,
// so a balance change never means hunting through the other files.
export const FIELD = { width: 960, height: 600 };

export const PLAYER = {
  radius: 14,
  accel: 1900,
  maxSpeed: 265,
  drag: 4.2,
  startLives: 3,
  invulnerableSeconds: 1.6,
  lightMax: 6,
  lightStart: 6,
  pulseCost: 1,
};

export const PULSE = { radius: 5, speed: 540, lifeSeconds: 0.9 };

export const ORB = { radius: 8, value: 10, fallSpeed: 26, sway: 22 };

export const COMBO = { windowSeconds: 2.5, max: 8 };

// Enemy kinds. cost is the wave-budget price, score the kill reward,
// firstWave the earliest wave the kind appears in.
export const EELS = {
  drifter: { radius: 12, speed: 78, hp: 1, cost: 1, score: 25, firstWave: 1 },
  dart: { radius: 10, speed: 72, lungeSpeed: 300, hp: 1, cost: 2, score: 40, firstWave: 2 },
  splitter: { radius: 16, speed: 52, hp: 2, cost: 3, score: 60, firstWave: 3 },
  maw: { radius: 26, speed: 42, hp: 5, cost: 6, score: 150, firstWave: 5 },
};

export const PICKUPS = {
  star: { radius: 10, value: 50, chance: 0.05 },
  heart: { radius: 11, chance: 0.012 },
};

// Wave budget: the points a wave may spend on eels. Spawn pacing tightens
// as the waves climb, and the maw appears at most once per wave.
export function waveBudget(wave) {
  return 4 + wave * 2;
}

export function spawnInterval(wave) {
  return Math.max(0.55, 1.5 - wave * 0.09);
}

export function waveClearBonus(wave) {
  return 100 * wave;
}

export const COLORS = {
  deepTop: '#0a3547',
  deepBottom: '#020e1a',
  ray: 'rgba(64, 190, 220, 0.07)',
  kelp: '#0a2e22',
  kelpTip: '#0e4a33',
  bubble: 'rgba(150, 220, 240, 0.35)',
  player: '#ffe9a3',
  playerGlow: '#ffcf4d',
  pulse: '#fff3b0',
  orb: '#7fe7ff',
  orbCore: '#eafcff',
  star: '#ffd94d',
  heart: '#ff6b81',
  eel: '#16233d',
  eelBelly: '#27395f',
  eelEye: '#ff5470',
  mawEye: '#ff2e4d',
  text: '#dff6ff',
  textDim: '#8fc3d4',
  danger: '#ff5470',
};

export const STEP = 1 / 60;
