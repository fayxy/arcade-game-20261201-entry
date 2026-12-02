// Lumen Reef — the loop that ties it together. A fixed 60 Hz step, a canvas
// that scales the 960×600 field to the window, and the screens: title,
// playing, paused, over. With ?shot=play|title|wave|over&seed=1 in the URL
// it stages one deterministic scene and draws it once, for screenshots.
import { FIELD, STEP } from './config.js';
import { attachInput, createInput, steerVector, wantsPulse } from './input.js';
import { createAudio, sfxHit, sfxKill, sfxOver, sfxPickup, sfxShoot, sfxWave, unlockAudio } from './audio.js';
import { createWorld, reset, startGame, step, EVENT_OVER, EVENT_WAVE_CLEAR } from './world.js';
import { render, SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? '1') || 1;

const world = createWorld(seed);
world.best = Number(window.localStorage?.getItem('lumen-reef-best') ?? 0) || 0;

const input = createInput();
const audio = createAudio();
let scale = 1;
let offsetX = 0;
let offsetY = 0;

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
  scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  offsetX = (canvas.width - FIELD.width * scale) / 2;
  offsetY = (canvas.height - FIELD.height * scale) / 2;
}

function toLogical(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  return {
    x: ((clientX - rect.left) * dpr - offsetX) / scale,
    y: ((clientY - rect.top) * dpr - offsetY) / scale,
  };
}

attachInput(input, canvas, toLogical);
window.addEventListener('resize', resize);
resize();

function aimAngle() {
  // Mouse users aim with the pointer; keyboard users fire where they swim.
  if (input.pointerActive) {
    return Math.atan2(input.mouseY - world.player.y, input.mouseX - world.player.x);
  }
  const v = steerVector(input);
  if (v.x !== 0 || v.y !== 0) return Math.atan2(v.y, v.x);
  return world.player.angle;
}

function announce() {
  if (!status) return;
  if (world.screen === 'playing') {
    status.textContent = `Score ${world.score}, wave ${world.wave}, ${world.player.lives} lives.`;
  } else if (world.screen === 'over') {
    status.textContent = `Game over. Final score ${world.score}. Press R to dive again.`;
  }
}

let paused = false;
let last = performance.now();
let acc = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!paused && world.screen === 'playing') {
    acc += dt;
    while (acc >= STEP) {
      acc -= STEP;
      const steer = steerVector(input);
      // Mouse hold steers toward the pointer instead of the keys.
      let s = steer;
      if (input.mouseDown && input.pointerActive && steer.x === 0 && steer.y === 0) {
        const dx = input.mouseX - world.player.x;
        const dy = input.mouseY - world.player.y;
        const d = Math.hypot(dx, dy);
        s = d > 10 ? { x: dx / d, y: dy / d } : { x: 0, y: 0 };
      }
      const before = { score: world.score, lives: world.player.lives, kills: world.stats.kills, orbs: world.stats.orbs, shots: world.stats.shots };
      const events = step(world, STEP, s, wantsPulse(input), aimAngle());
      if (world.stats.orbs > before.orbs) sfxPickup(audio, world.combo);
      if (world.stats.kills > before.kills) sfxKill(audio);
      if (world.player.lives < before.lives) sfxHit(audio);
      if (events & EVENT_WAVE_CLEAR) sfxWave(audio);
      if (events & EVENT_OVER) {
        sfxOver(audio);
        window.localStorage?.setItem('lumen-reef-best', String(world.best));
      }
      if (world.stats.shots > before.shots) sfxShoot(audio);
    }
    announce();
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#010a14';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  render(ctx, world, paused ? SCREEN_PAUSE : undefined);
  requestAnimationFrame(frame);
}

window.addEventListener('keydown', (event) => {
  unlockAudio(audio);
  if (event.code === 'KeyM') {
    audio.muted = !audio.muted;
    return;
  }
  if (event.code === 'KeyP' && world.screen === 'playing') {
    paused = !paused;
    return;
  }
  if (event.code === 'KeyR' && (world.screen === 'over' || world.screen === 'playing' || paused)) {
    paused = false;
    startGame(world);
    return;
  }
  if (event.code === 'Enter' && world.screen === 'title') {
    startGame(world);
  }
});

canvas.addEventListener('pointerdown', () => {
  unlockAudio(audio);
  if (world.screen === 'title') startGame(world);
});

// A staged screenshot: play the scene out once, draw it, and stop. The
// frame is a real render of the game's own code, from a fixed seed.
if (shotName) {
  const staged = stageShot(shotName, world, (w, dt, steer, fire, aim) => step(w, dt, steer, fire, aim));
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#010a14';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  render(ctx, world, staged.screen);
  document.title = `Lumen Reef — ${shotName}`;
} else {
  requestAnimationFrame(frame);
}
