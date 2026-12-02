// Everything the eye sees. One canvas, one logical field (960×600), drawn
// each frame: the reef, the fish, the eels, the glow, the HUD and the
// screens. No DOM HUD: what a screenshot shows is exactly what the
// player sees, score at the top, lives in a corner, wave beside them.
import { COLORS, FIELD, PLAYER } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'playing';
export const SCREEN_OVER = 'over';
export const SCREEN_PAUSE = 'paused';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function glowCircle(ctx, x, y, r, core, halo) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
  g.addColorStop(0, halo);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawBackground(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, COLORS.deepTop);
  g.addColorStop(1, COLORS.deepBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Sun rays slanting down through the water.
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = COLORS.ray;
  for (let i = 0; i < 4; i += 1) {
    const x = 120 + i * 230 + Math.sin(world.time * 0.11 + i) * 18;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 90, 0);
    ctx.lineTo(x + 200, FIELD.height);
    ctx.lineTo(x + 40, FIELD.height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Kelp silhouettes on the floor, swaying.
  ctx.fillStyle = COLORS.kelp;
  for (let i = 0; i < 9; i += 1) {
    const x = 30 + i * 108;
    const h = 46 + ((i * 37) % 52);
    const sway = Math.sin(world.time * 0.7 + i * 1.3) * 8;
    ctx.beginPath();
    ctx.moveTo(x - 9, FIELD.height);
    ctx.quadraticCurveTo(x + sway, FIELD.height - h * 0.6, x + sway * 1.6, FIELD.height - h);
    ctx.quadraticCurveTo(x + 12 + sway, FIELD.height - h * 0.6, x + 9, FIELD.height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = COLORS.kelpTip;
  ctx.fillRect(0, FIELD.height - 10, FIELD.width, 10);

  // Bubbles rising.
  ctx.fillStyle = COLORS.bubble;
  for (const b of world.bubbles) {
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawOrb(ctx, orb) {
  const pulse = 1 + Math.sin(orb.age * 3 + orb.swayPhase) * 0.12;
  glowCircle(ctx, orb.x, orb.y, orb.radius * pulse, COLORS.orbCore, 'rgba(127, 231, 255, 0.35)');
  ctx.fillStyle = COLORS.orb;
  ctx.beginPath();
  ctx.arc(orb.x, orb.y, orb.radius * 0.45 * pulse, 0, Math.PI * 2);
  ctx.fill();
}

function drawPickup(ctx, p) {
  if (p.kind === 'star') {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.age * 1.5);
    ctx.fillStyle = COLORS.star;
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? p.radius : p.radius * 0.45;
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = COLORS.heart;
    ctx.beginPath();
    ctx.moveTo(0, p.radius * 0.7);
    ctx.bezierCurveTo(-p.radius * 1.2, -p.radius * 0.2, -p.radius * 0.6, -p.radius, 0, -p.radius * 0.35);
    ctx.bezierCurveTo(p.radius * 0.6, -p.radius, p.radius * 1.2, -p.radius * 0.2, 0, p.radius * 0.7);
    ctx.fill();
    ctx.restore();
  }
}

function drawPlayer(ctx, player, time) {
  const blink = player.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.angle);
  if (blink) ctx.globalAlpha = 0.35;
  // The little lanternfish, drawn to read as a fish even at a glance: an
  // oval body, a beating tail, a fin on top, and the lamp on its head
  // that gives the game its name.
  const tailBeat = Math.sin(time * 14) * 4;
  ctx.fillStyle = COLORS.player;
  ctx.beginPath();
  ctx.moveTo(-8, -2);
  ctx.lineTo(-22, -9 + tailBeat);
  ctx.lineTo(-22, 9 + tailBeat);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(2, 0, 15, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-2, -8);
  ctx.lineTo(4, -14);
  ctx.lineTo(8, -7);
  ctx.closePath();
  ctx.fill();
  // The lamp: a stalk and a glowing bulb on the head.
  ctx.strokeStyle = COLORS.player;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(8, -7);
  ctx.quadraticCurveTo(12, -13, 15, -11);
  ctx.stroke();
  ctx.fillStyle = COLORS.playerGlow;
  ctx.shadowColor = COLORS.playerGlow;
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.arc(16, -11, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  // Eye.
  ctx.fillStyle = '#10202e';
  ctx.beginPath();
  ctx.arc(9, -3, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEel(ctx, eel) {
  const flash = eel.flash > 0;
  ctx.save();
  ctx.translate(eel.x, eel.y);
  // The body: a dark serpent drawn as a chain of shrinking circles along
  // a sine, so it reads as swimming even standing still.
  const dir = eel.vx >= 0 ? 1 : -1;
  const segs = eel.kind === 'maw' ? 7 : 5;
  for (let i = segs - 1; i >= 0; i -= 1) {
    const t = i / segs;
    const r = eel.radius * (0.45 + 0.55 * (1 - t));
    const off = Math.sin(eel.age * 5 + i * 0.9) * eel.radius * 0.28;
    ctx.fillStyle = flash ? '#8fa8c8' : (i === 0 ? COLORS.eel : COLORS.eelBelly);
    ctx.beginPath();
    ctx.arc(-dir * i * eel.radius * 0.85, off, r, 0, Math.PI * 2);
    ctx.fill();
    // A faint rim so the serpent reads against the dark water.
    ctx.strokeStyle = 'rgba(130, 170, 225, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  // Eyes: the only bright thing on an eel, and the warning when a dart
  // winds up for its lunge.
  const eyeR = eel.kind === 'maw' ? 4 : 2.6;
  const glow = eel.state === 'windup' ? 14 : 6;
  ctx.fillStyle = eel.kind === 'maw' ? COLORS.mawEye : COLORS.eelEye;
  ctx.shadowColor = ctx.fillStyle;
  ctx.shadowBlur = glow;
  ctx.beginPath();
  ctx.arc(dir * eel.radius * 0.55, -eel.radius * 0.32, eyeR, 0, Math.PI * 2);
  ctx.arc(dir * eel.radius * 0.55, eel.radius * 0.32, eyeR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPulse(ctx, pulse) {
  glowCircle(ctx, pulse.x, pulse.y, pulse.radius, COLORS.pulse, 'rgba(255, 243, 176, 0.5)');
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    const t = 1 - p.age / p.life;
    ctx.globalAlpha = Math.max(0, t);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * t + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHeart(ctx, x, y, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = filled ? COLORS.heart : 'rgba(255, 107, 129, 0.25)';
  ctx.beginPath();
  ctx.moveTo(0, 7);
  ctx.bezierCurveTo(-11, -1, -6, -9, 0, -3.5);
  ctx.bezierCurveTo(6, -9, 11, -1, 0, 7);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, world) {
  const player = world.player;
  ctx.textBaseline = 'middle';

  // Wave, top left.
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`WAVE ${world.wave}`, 16, 26);

  // Score, top centre, big enough to read at a glance.
  ctx.font = '700 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(world.score.toLocaleString('en-US'), FIELD.width / 2, 26);
  if (world.combo > 1) {
    ctx.fillStyle = COLORS.star;
    ctx.font = '700 16px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`COMBO ×${world.combo}`, FIELD.width / 2, 52);
  }

  // Lives, top right corner.
  for (let i = 0; i < PLAYER.startLives; i += 1) {
    drawHeart(ctx, FIELD.width - 22 - i * 28, 26, i < player.lives);
  }

  // Light: the ammunition, as pips along the bottom centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '700 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('LIGHT', FIELD.width / 2, FIELD.height - 30);
  for (let i = 0; i < PLAYER.lightMax; i += 1) {
    const x = FIELD.width / 2 - ((PLAYER.lightMax - 1) * 16) / 2 + i * 16;
    ctx.fillStyle = i < player.light ? COLORS.pulse : 'rgba(255, 243, 176, 0.18)';
    ctx.beginPath();
    ctx.arc(x, FIELD.height - 14, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Wave banner, centre, fading.
  if (world.bannerTimer > 0) {
    ctx.globalAlpha = Math.min(1, world.bannerTimer);
    ctx.fillStyle = COLORS.text;
    ctx.font = '700 34px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(world.banner, FIELD.width / 2, FIELD.height / 2 - 60);
    ctx.globalAlpha = 1;
  }
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(1, 10, 20, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 64px "Trebuchet MS", Verdana, sans-serif';
  ctx.shadowColor = COLORS.playerGlow;
  ctx.shadowBlur = 26;
  ctx.fillText('LUMEN REEF', FIELD.width / 2, 210);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '400 21px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Light the deep — gather the glow, dodge the dark.', FIELD.width / 2, 258);
  ctx.fillStyle = COLORS.text;
  ctx.font = '400 17px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('WASD / arrows or mouse to swim  ·  SPACE or click to fire a light pulse', FIELD.width / 2, 312);
  ctx.fillText('A pulse costs 1 light — an orb gives it back. Chain orbs for a combo.', FIELD.width / 2, 340);
  const blink = 0.65 + 0.35 * Math.sin(world.time * 2.4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = COLORS.star;
  ctx.font = '700 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('ENTER or CLICK to dive', FIELD.width / 2, 408);
  ctx.globalAlpha = 1;
  if (world.best > 0) {
    ctx.fillStyle = COLORS.textDim;
    ctx.font = '400 16px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`Best dive: ${world.best.toLocaleString('en-US')}`, FIELD.width / 2, 452);
  }
}

function drawOver(ctx, world) {
  ctx.fillStyle = 'rgba(1, 6, 12, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.danger;
  ctx.font = '700 52px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('THE LIGHT FADES', FIELD.width / 2, 200);
  ctx.fillStyle = COLORS.text;
  ctx.font = '400 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`You reached wave ${world.wave}`, FIELD.width / 2, 258);
  ctx.font = '700 44px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(world.score.toLocaleString('en-US'), FIELD.width / 2, 318);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '400 18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`FINAL SCORE   ·   BEST ${world.best.toLocaleString('en-US')}`, FIELD.width / 2, 366);
  ctx.fillStyle = COLORS.star;
  ctx.font = '700 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Press R to dive again', FIELD.width / 2, 428);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(1, 10, 20, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 44px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 10);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '400 18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('P to resume  ·  R to restart', FIELD.width / 2, FIELD.height / 2 + 34);
}

/** Draw one frame. `screen` may override the world's screen (the shot file does). */
export function render(ctx, world, screen) {
  ctx.save();
  if (world.shake > 0) {
    const s = world.shake * 7;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawBackground(ctx, world);
  for (const orb of world.orbs) drawOrb(ctx, orb);
  for (const p of world.pickups) drawPickup(ctx, p);
  for (const eel of world.eels) drawEel(ctx, eel);
  for (const pulse of world.pulses) drawPulse(ctx, pulse);
  drawParticles(ctx, world.particles);
  if (world.screen === 'playing' || world.screen === 'paused' || world.screen === 'over') {
    drawPlayer(ctx, world.player, world.time);
  }
  drawHud(ctx, world);
  const show = screen ?? world.screen;
  if (show === SCREEN_TITLE) drawTitle(ctx, world);
  else if (show === SCREEN_OVER) drawOver(ctx, world);
  else if (show === SCREEN_PAUSE) drawPaused(ctx);
  // A hit flashes the reef red at the edges, so every death has a reason.
  if (world.player.invulnerable > 0.9 && world.screen === 'playing') {
    ctx.fillStyle = 'rgba(255, 84, 112, 0.10)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  ctx.restore();
}
