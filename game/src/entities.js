// The things that swim, drift and burst in the reef. Entities are plain
// objects; each kind has one update function here and one draw function in
// render.js, so a new kind is two small functions, never a rewrite.
import { EELS, FIELD, ORB, PICKUPS, PULSE } from './config.js';
import { chance, pick, range } from './random.js';

export function makePlayer() {
  return {
    x: FIELD.width / 2,
    y: FIELD.height / 2,
    vx: 0,
    vy: 0,
    radius: 14,
    angle: 0,
    lives: 3,
    light: 6,
    invulnerable: 0,
    pulseCooldown: 0,
    flicker: 0,
  };
}

export function makeOrb(rng, x, y) {
  return {
    kind: 'orb',
    x: x ?? range(rng, 30, FIELD.width - 30),
    y: y ?? range(rng, -20, FIELD.height * 0.6),
    radius: ORB.radius,
    vy: range(rng, ORB.fallSpeed * 0.6, ORB.fallSpeed * 1.4),
    swayPhase: rng() * Math.PI * 2,
    swaySpeed: range(rng, 0.6, 1.4),
    age: 0,
  };
}

export function makePickup(rng, x, y, kind) {
  kind = kind ?? (rng() < PICKUPS.star.chance / (PICKUPS.star.chance + PICKUPS.heart.chance) ? 'star' : 'heart');
  return {
    kind,
    x,
    y,
    radius: kind === 'star' ? PICKUPS.star.radius : PICKUPS.heart.radius,
    vy: 34,
    swayPhase: rng() * Math.PI * 2,
    swaySpeed: 1.1,
    age: 0,
  };
}

export function makeEel(rng, kind, wave) {
  const def = EELS[kind];
  // Eels slip in from the left or right edge, above the floor.
  const fromLeft = rng() < 0.5;
  return {
    kind,
    x: fromLeft ? -def.radius - 4 : FIELD.width + def.radius + 4,
    y: range(rng, 70, FIELD.height - 60),
    radius: def.radius,
    hp: def.hp,
    speed: def.speed * (1 + (wave - 1) * 0.06),
    lungeSpeed: def.lungeSpeed ?? 0,
    state: 'hunt',
    stateTime: 0,
    windup: 0,
    vx: 0,
    vy: 0,
    swayPhase: rng() * Math.PI * 2,
    swaySpeed: range(rng, 1.2, 2.2),
    age: 0,
    flash: 0,
  };
}

export function makePulse(x, y, angle) {
  return {
    kind: 'pulse',
    x,
    y,
    vx: Math.cos(angle) * PULSE.speed,
    vy: Math.sin(angle) * PULSE.speed,
    radius: PULSE.radius,
    life: PULSE.lifeSeconds,
  };
}

export function makeParticle(rng, x, y, color, count, speed) {
  const parts = [];
  for (let i = 0; i < count; i += 1) {
    const a = rng() * Math.PI * 2;
    const s = speed * (0.3 + rng() * 0.7);
    parts.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      radius: 1 + rng() * 2.6,
      color,
      life: 0.4 + rng() * 0.45,
      age: 0,
    });
  }
  return parts;
}

/** Pick the next eel kind a wave's budget can afford, weighted to the wave. */
export function nextEelKind(rng, wave, budgetLeft, mawUsed) {
  const kinds = ['drifter'];
  if (wave >= EELS.dart.firstWave) kinds.push('dart', 'dart');
  if (wave >= EELS.splitter.firstWave) kinds.push('splitter');
  if (wave >= EELS.maw.firstWave && !mawUsed) kinds.push('maw');
  const affordable = kinds.filter((k) => EELS[k].cost <= budgetLeft);
  if (affordable.length === 0) return null;
  return pick(rng, affordable);
}

/** A dart eel's telegraphed lunge: wind up, then burst at the player. */
export function updateEel(eel, dt, player, rng) {
  eel.age += dt;
  if (eel.flash > 0) eel.flash -= dt;
  const dx = player.x - eel.x;
  const dy = player.y - eel.y;
  const dist = Math.hypot(dx, dy) || 1;
  const nx = dx / dist;
  const ny = dy / dist;

  if (eel.kind === 'dart' && eel.state === 'windup') {
    eel.stateTime -= dt;
    eel.vx *= 0.9;
    eel.vy *= 0.9;
    if (eel.stateTime <= 0) {
      eel.state = 'lunge';
      eel.stateTime = 0.55;
      eel.vx = nx * eel.lungeSpeed;
      eel.vy = ny * eel.lungeSpeed;
    }
  } else if (eel.kind === 'dart' && eel.state === 'lunge') {
    eel.stateTime -= dt;
    if (eel.stateTime <= 0) {
      eel.state = 'hunt';
      eel.stateTime = 0;
    }
  } else if (eel.kind === 'dart' && eel.state === 'hunt' && dist < 190 && chance(rng, 0.02)) {
    eel.state = 'windup';
    eel.stateTime = 0.45;
    eel.vx = 0;
    eel.vy = 0;
  } else {
    // Drifters, splitters and the maw all chase, with a sine sway so their
    // path reads as swimming, not sliding.
    const sway = Math.sin(eel.age * eel.swaySpeed + eel.swayPhase) * 0.45;
    const px = -ny * sway;
    const py = nx * sway;
    eel.vx = (nx + px) * eel.speed;
    eel.vy = (ny + py) * eel.speed;
  }
  eel.x += eel.vx * dt;
  eel.y += eel.vy * dt;
  // The reef keeps its eels: clamp inside, they circle back rather than leave.
  if (eel.y < 56) eel.y = 56;
  if (eel.y > FIELD.height - 24) eel.y = FIELD.height - 24;
  if (eel.x < -60) eel.x = -60;
  if (eel.x > FIELD.width + 60) eel.x = FIELD.width + 60;
}

export function updateOrb(orb, dt, rng) {
  orb.age += dt;
  orb.y += orb.vy * dt;
  orb.x += Math.sin(orb.age * orb.swaySpeed + orb.swayPhase) * 14 * dt;
  if (orb.y > FIELD.height + 12) {
    orb.y = -12;
    orb.x = 30 + rng() * (FIELD.width - 60);
  }
}

export function updateParticle(p, dt) {
  p.age += dt;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.vx *= 0.96;
  p.vy *= 0.96;
}
