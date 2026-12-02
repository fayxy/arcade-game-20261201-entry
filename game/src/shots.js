// The screenshot scenes behind ?shot=play|title|wave|over. Each one plays
// the real rules forward from a fresh world for a fixed number of steps,
// steered by a simple autopilot — chase the nearest orb, keep clear of
// eels, fire when one lines up — so the frame is what a short game really
// looks like, and the same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 6;
const PLAY_SECONDS = 24;
const WAVE_SECONDS = 75;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** Where the fish wants to go: the nearest orb, unless an eel is close. */
function autopilotSteer(world, lazy) {
  const player = world.player;
  if (!lazy) {
    let threat = null;
    let threatDist = 130;
    for (const eel of world.eels) {
      const d = Math.hypot(eel.x - player.x, eel.y - player.y);
      if (d < threatDist) {
        threatDist = d;
        threat = eel;
      }
    }
    if (threat) {
      const dx = player.x - threat.x;
      const dy = player.y - threat.y;
      const d = Math.hypot(dx, dy) || 1;
      return { x: dx / d, y: dy / d };
    }
  }
  let orb = null;
  let best = Infinity;
  for (const o of world.orbs) {
    const d = Math.hypot(o.x - player.x, o.y - player.y);
    if (d < best) {
      best = d;
      orb = o;
    }
  }
  if (!orb) return { x: 0, y: 0 };
  const dx = orb.x - player.x;
  const dy = orb.y - player.y;
  const d = Math.hypot(dx, dy) || 1;
  if (d < 12) return { x: 0, y: 0 };
  return { x: dx / d, y: dy / d };
}

function autopilotAim(world) {
  const player = world.player;
  let eel = null;
  let best = Infinity;
  for (const e of world.eels) {
    const d = Math.hypot(e.x - player.x, e.y - player.y);
    if (d < best) {
      best = d;
      eel = e;
    }
  }
  if (!eel || best > 340) return Math.atan2(-player.vy, player.vx);
  return Math.atan2(eel.y - player.y, eel.x - player.x);
}

function autopilotFire(world, range) {
  const player = world.player;
  if (player.light < 2) return false;
  for (const eel of world.eels) {
    const d = Math.hypot(eel.x - player.x, eel.y - player.y);
    if (d < range) return true;
  }
  return false;
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * - title: the reef idles behind the title screen.
 * - play: a busy mid-game frame on wave 1–2, score on the board.
 * - wave: a later wave, eels crowding in, combo running.
 * - over: the autopilot plays badly on purpose (it never fires and steers
 *   late), so the fish is caught and the game-over screen shows a score.
 */
export function stageShot(name, world, stepFn) {
  world.screen = 'title';
  if (name === 'title') {
    for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) stepFn(world, STEP, { x: 0, y: 0 }, false, 0);
    return { screen: SCREEN_TITLE };
  }
  world.screen = 'playing';
  world.banner = 'WAVE 1';
  world.bannerTimer = 1.6;
  world.spawnQueue = 4 + 1 * 2;
  world.spawnTimer = 0.8;
  const seconds = name === 'wave' ? WAVE_SECONDS : name === 'over' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const lazy = name === 'over';
  // The play scene's pilot holds its fire until an eel is close, so the
  // reef stays crowded for the frame; the wave scene's fires at range.
  const fireRange = name === 'play' ? 180 : 300;
  for (let i = 0; i < seconds / STEP; i += 1) {
    const steer = autopilotSteer(world, lazy);
    const fire = lazy ? false : autopilotFire(world, fireRange);
    const aim = autopilotAim(world);
    const events = stepFn(world, STEP, steer, fire, aim);
    if (events & EVENT_OVER) break;
    // Break on a busy frame: several eels in the water and points already
    // on the board. Right after a wave clear the reef is empty, which
    // would photograph as a game with nothing in it.
    if (name === 'play' && world.eels.length >= 4 && world.score > 0) break;
    if (name === 'wave' && world.wave >= 3 && world.eels.length >= 5) break;
  }
  if (world.screen === 'over' || name === 'over') {
    return { screen: SCREEN_OVER };
  }
  return { screen: SCREEN_PLAY };
}

export { SCREEN_PAUSE };
