// All sound is synthesized with WebAudio: no audio files, no network, and
// nothing to load. The context starts on the first user gesture (browsers
// refuse it before one) and every call is guarded, so a headless run or a
// muted tab never throws.
export function createAudio() {
  return { ctx: null, muted: false };
}

function ensure(audio) {
  if (audio.ctx) {
    if (audio.ctx.state === 'suspended') audio.ctx.resume().catch(() => {});
    return audio.ctx;
  }
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audio.ctx = new Ctx();
    return audio.ctx;
  } catch {
    return null;
  }
}

function tone(audio, freq, dur, type, vol, slideTo) {
  if (audio.muted) return;
  const ctx = ensure(audio);
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch {
    // Sound is garnish: never let it break the game.
  }
}

export function sfxPickup(audio, combo) {
  tone(audio, 620 + combo * 45, 0.12, 'sine', 0.16, 940 + combo * 45);
}

export function sfxShoot(audio) {
  tone(audio, 880, 0.09, 'square', 0.07, 240);
}

export function sfxKill(audio) {
  tone(audio, 320, 0.16, 'triangle', 0.14, 90);
}

export function sfxHit(audio) {
  tone(audio, 140, 0.28, 'sawtooth', 0.2, 55);
}

export function sfxWave(audio) {
  tone(audio, 523, 0.12, 'sine', 0.12);
  setTimeout(() => tone(audio, 659, 0.12, 'sine', 0.12), 90);
  setTimeout(() => tone(audio, 784, 0.2, 'sine', 0.12), 180);
}

export function sfxOver(audio) {
  tone(audio, 392, 0.25, 'sine', 0.14, 330);
  setTimeout(() => tone(audio, 311, 0.25, 'sine', 0.14, 262), 220);
  setTimeout(() => tone(audio, 233, 0.5, 'sine', 0.14, 175), 440);
}

export function unlockAudio(audio) {
  ensure(audio);
}
