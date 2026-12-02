// The game itself: one world, stepped at a fixed 60 Hz. It owns the player,
// the eels, the orbs, the score and the wave — the render file only draws
// what this file says is there, and the shot file only steers it.
import {
  COLORS, COMBO, EELS, FIELD, ORB, PICKUPS, PLAYER,
  spawnInterval, waveBudget, waveClearBonus,
} from './config.js';
import { mulberry32, range } from './random.js';
import {
  makeEel, makeOrb, makeParticle, makePickup, makePlayer, makePulse,
  nextEelKind, updateEel, updateOrb, updateParticle,
} from './entities.js';

export const EVENT_OVER = 1;
export const EVENT_WAVE_CLEAR = 2;

export function createWorld(seed) {
  const world = {
    seed,
    rng: mulberry32(seed),
    screen: 'title',
    player: makePlayer(),
    eels: [],
    orbs: [],
    pickups: [],
    pulses: [],
    particles: [],
    bubbles: [],
    score: 0,
    best: 0,
    wave: 1,
    combo: 0,
    comboTimer: 0,
    spawnQueue: 0,
    spawnTimer: 0,
    mawUsed: false,
    banner: '',
    bannerTimer: 0,
    shake: 0,
    time: 0,
    stats: { shots: 0, kills: 0, orbs: 0 },
  };
  seedBubbles(world);
  seedOrbs(world, 9);
  return world;
}

function seedBubbles(world) {
  for (let i = 0; i < 26; i += 1) {
    world.bubbles.push({
      x: range(world.rng, 0, FIELD.width),
      y: range(world.rng, 0, FIELD.height),
      r: range(world.rng, 1.5, 5),
      speed: range(world.rng, 8, 26),
      sway: range(world.rng, 0.4, 1.2),
      phase: world.rng() * Math.PI * 2,
    });
  }
}

function seedOrbs(world, count) {
  for (let i = 0; i < count; i += 1) world.orbs.push(makeOrb(world.rng));
}

export function reset(world) {
  const best = world.best;
  const seed = world.seed;
  const fresh = createWorld(seed);
  Object.assign(world, fresh);
  world.best = best;
  world.seed = seed;
  world.rng = mulberry32(seed);
}

export function startGame(world) {
  reset(world);
  world.screen = 'playing';
  world.banner = 'WAVE 1';
  world.bannerTimer = 1.6;
  world.spawnQueue = waveBudget(1);
  world.spawnTimer = 0.8;
}

/** One fixed step. `steer` is {x, y} (-1..1), `fire` a boolean, `aim` the pulse angle. Returns event flags. */
export function step(world, dt, steer, fire, aimAngle) {
  world.time += dt;
  let events = 0;
  if (world.bannerTimer > 0) world.bannerTimer -= dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 3);

  for (const b of world.bubbles) {
    b.y -= b.speed * dt;
    b.x += Math.sin(world.time * b.sway + b.phase) * 6 * dt;
    if (b.y < -8) {
      b.y = FIELD.height + 8;
      b.x = range(world.rng, 0, FIELD.width);
    }
  }
  for (const o of world.orbs) updateOrb(o, dt, world.rng);
  for (const p of world.pickups) {
    p.age += dt;
    p.y += p.vy * dt;
    p.x += Math.sin(p.age * p.swaySpeed + p.swayPhase) * 12 * dt;
  }
  world.pickups = world.pickups.filter((p) => p.y < FIELD.height + 16);
  for (const p of world.particles) updateParticle(p, dt);
  world.particles = world.particles.filter((p) => p.age < p.life);

  if (world.screen !== 'playing') return events;

  const player = world.player;
  if (player.invulnerable > 0) player.invulnerable -= dt;
  if (player.pulseCooldown > 0) player.pulseCooldown -= dt;
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }

  // Steering: smooth acceleration with drag, and the fish turns to face
  // where it swims. Mouse users steer by holding the pointer: the fish
  // swims toward it.
  player.vx += steer.x * PLAYER.accel * dt;
  player.vy += steer.y * PLAYER.accel * dt;
  const drag = Math.exp(-PLAYER.drag * dt);
  player.vx *= drag;
  player.vy *= drag;
  const speed = Math.hypot(player.vx, player.vy);
  if (speed > PLAYER.maxSpeed) {
    player.vx = (player.vx / speed) * PLAYER.maxSpeed;
    player.vy = (player.vy / speed) * PLAYER.maxSpeed;
  }
  player.x = Math.min(FIELD.width - player.radius, Math.max(player.radius, player.x + player.vx * dt));
  player.y = Math.min(FIELD.height - player.radius, Math.max(56 + player.radius, player.y + player.vy * dt));
  if (speed > 20) player.angle = Math.atan2(player.vy, player.vx);

  // Firing spends light; an orb gives it back. Shooting is a choice, not a
  // free action: every pulse is one orb's worth of light.
  if (fire && player.pulseCooldown <= 0 && player.light >= PLAYER.pulseCost) {
    player.light -= PLAYER.pulseCost;
    player.pulseCooldown = 0.22;
    world.pulses.push(makePulse(player.x, player.y, aimAngle));
    world.stats.shots += 1;
  }

  // Waves: spend the budget on eels, one at a time, until it runs out.
  if (world.spawnQueue > 0) {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      world.spawnTimer = spawnInterval(world.wave);
      const kind = nextEelKind(world.rng, world.wave, world.spawnQueue, world.mawUsed);
      if (kind) {
        world.spawnQueue -= EELS[kind].cost;
        if (kind === 'maw') world.mawUsed = true;
        world.eels.push(makeEel(world.rng, kind, world.wave));
      } else {
        world.spawnQueue = 0;
      }
    }
  }

  for (const eel of world.eels) updateEel(eel, dt, player, world.rng);

  for (const pulse of world.pulses) {
    pulse.x += pulse.vx * dt;
    pulse.y += pulse.vy * dt;
    pulse.life -= dt;
  }
  world.pulses = world.pulses.filter((p) => p.life > 0 && p.x > -20 && p.x < FIELD.width + 20 && p.y > -20 && p.y < FIELD.height + 20);

  // Pulses meet eels.
  for (const pulse of world.pulses) {
    for (const eel of world.eels) {
      if (eel.hp <= 0) continue;
      const d = Math.hypot(eel.x - pulse.x, eel.y - pulse.y);
      if (d < eel.radius + pulse.radius + 2) {
        pulse.life = 0;
        eel.hp -= 1;
        eel.flash = 0.12;
        world.particles.push(...makeParticle(world.rng, pulse.x, pulse.y, COLORS.pulse, 5, 120));
        if (eel.hp <= 0) killEel(world, eel);
        break;
      }
    }
  }
  world.eels = world.eels.filter((e) => e.hp > 0);

  // The player meets orbs, pickups and eels.
  for (const orb of world.orbs) {
    const d = Math.hypot(orb.x - player.x, orb.y - player.y);
    if (d < orb.radius + player.radius + 2) {
      collectOrb(world, orb);
    }
  }
  world.orbs = world.orbs.filter((o) => o.collected !== true);
  while (world.orbs.length < 9) world.orbs.push(makeOrb(world.rng));

  for (const p of world.pickups) {
    const d = Math.hypot(p.x - player.x, p.y - player.y);
    if (d < p.radius + player.radius + 2) {
      collectPickup(world, p);
      p.collected = true;
    }
  }
  world.pickups = world.pickups.filter((p) => p.collected !== true);

  if (player.invulnerable <= 0) {
    for (const eel of world.eels) {
      const d = Math.hypot(eel.x - player.x, eel.y - player.y);
      if (d < eel.radius + player.radius - 3) {
        hurtPlayer(world, eel);
        break;
      }
    }
  }

  // Wave clear: the queue spent and the reef empty of eels.
  if (world.spawnQueue <= 0 && world.eels.length === 0 && world.screen === 'playing') {
    const bonus = waveClearBonus(world.wave);
    world.score += bonus;
    world.wave += 1;
    world.spawnQueue = waveBudget(world.wave);
    world.spawnTimer = 1.2;
    world.mawUsed = false;
    world.banner = `WAVE ${world.wave}  ·  +${bonus}`;
    world.bannerTimer = 1.8;
    events |= EVENT_WAVE_CLEAR;
  }

  if (world.score > world.best) world.best = world.score;
  return events;
}

function collectOrb(world, orb) {
  orb.collected = true;
  world.combo = Math.min(COMBO.max, world.combo + 1);
  world.comboTimer = COMBO.windowSeconds;
  world.score += ORB.value * world.combo;
  world.stats.orbs += 1;
  if (world.player.light < PLAYER.lightMax) world.player.light += 1;
  world.particles.push(...makeParticle(world.rng, orb.x, orb.y, COLORS.orb, 6, 90));
}

function collectPickup(world, p) {
  if (p.kind === 'star') {
    world.score += PICKUPS.star.value;
    if (world.player.light < PLAYER.lightMax) world.player.light = Math.min(PLAYER.lightMax, world.player.light + 2);
    world.particles.push(...makeParticle(world.rng, p.x, p.y, COLORS.star, 10, 140));
  } else {
    if (world.player.lives < PLAYER.startLives) world.player.lives += 1;
    else world.score += 100;
    world.particles.push(...makeParticle(world.rng, p.x, p.y, COLORS.heart, 10, 120));
  }
}

function killEel(world, eel) {
  world.score += EELS[eel.kind].score;
  world.stats.kills += 1;
  world.particles.push(...makeParticle(world.rng, eel.x, eel.y, '#5a7ba6', 14, 180));
  if (eel.kind === 'splitter') {
    for (let i = 0; i < 2; i += 1) {
      const child = makeEel(world.rng, 'drifter', world.wave);
      child.x = eel.x + (i === 0 ? -14 : 14);
      child.y = eel.y;
      world.eels.push(child);
    }
  }
  // A kill sometimes leaves something behind: a star for luck, a heart
  // when the reef is feeling kind.
  const roll = world.rng();
  if (roll < PICKUPS.star.chance) world.pickups.push(makePickup(world.rng, eel.x, eel.y, 'star'));
  else if (roll < PICKUPS.star.chance + PICKUPS.heart.chance) world.pickups.push(makePickup(world.rng, eel.x, eel.y, 'heart'));
}

function hurtPlayer(world, eel) {
  const player = world.player;
  player.lives -= 1;
  player.invulnerable = PLAYER.invulnerableSeconds;
  world.combo = 0;
  world.comboTimer = 0;
  world.shake = 0.5;
  world.particles.push(...makeParticle(world.rng, player.x, player.y, COLORS.danger, 18, 220));
  // Knock the player away from what bit them, so one hit is never two.
  const dx = player.x - eel.x;
  const dy = player.y - eel.y;
  const d = Math.hypot(dx, dy) || 1;
  player.vx = (dx / d) * 320;
  player.vy = (dy / d) * 320;
  if (player.lives <= 0) {
    world.screen = 'over';
    if (world.score > world.best) world.best = world.score;
  }
}
