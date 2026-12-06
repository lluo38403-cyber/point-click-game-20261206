// Sound, synthesised, never downloaded: one file, one job. Every effect is a few
// oscillators and a gain envelope through the Web Audio API, so the game ships zero
// audio files and still clicks, pours, purrs and creaks. Nothing plays before the
// player's first gesture, and M or the speaker button silences it all.

/**
 * All effects, each a small score: a list of tones.
 * {hz} start frequency, {len} seconds, {wave} oscillator shape,
 * {glide} end frequency (optional), {delay} start offset in seconds (optional).
 */
const SCORES = {
  click: [{ hz: 660, len: 0.06, wave: 'triangle', glide: 520 }],
  deny: [{ hz: 180, len: 0.12, wave: 'square', glide: 140 }],
  pickup: [
    { hz: 523, len: 0.09, wave: 'sine' },
    { hz: 784, len: 0.14, wave: 'sine', delay: 0.07 },
  ],
  pour: [
    { hz: 300, len: 0.5, wave: 'sine', glide: 180 },
    { hz: 90, len: 0.5, wave: 'triangle', delay: 0.05 },
  ],
  strike: [
    { hz: 1400, len: 0.05, wave: 'sawtooth', glide: 900 },
    { hz: 392, len: 0.4, wave: 'sine', delay: 0.08 },
    { hz: 523, len: 0.5, wave: 'sine', delay: 0.16 },
  ],
  creak: [{ hz: 120, len: 0.7, wave: 'sawtooth', glide: 70 }],
  rattle: [
    { hz: 220, len: 0.06, wave: 'square' },
    { hz: 220, len: 0.06, wave: 'square', delay: 0.1 },
  ],
  purr: [
    { hz: 55, len: 0.5, wave: 'sine' },
    { hz: 82, len: 0.5, wave: 'sine', delay: 0.1 },
  ],
  // A soft footstep: short, low, quiet — one per stride, never a thud.
  step: [{ hz: 140, len: 0.05, wave: 'sine', glide: 90 }],
  win: [
    { hz: 523, len: 0.18, wave: 'sine' },
    { hz: 659, len: 0.18, wave: 'sine', delay: 0.14 },
    { hz: 784, len: 0.18, wave: 'sine', delay: 0.28 },
    { hz: 1047, len: 0.5, wave: 'sine', delay: 0.42 },
  ],
};

export function createSfx() {
  let ac = null;
  let silenced = false;

  function ensure() {
    if (!ac) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ac = new AC();
      } catch {
        ac = null;
      }
    }
    if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  }

  return {
    /** Call on the first user gesture: browsers only allow sound after one. */
    unlock() {
      ensure();
    },
    get muted() {
      return silenced;
    },
    toggleMute() {
      silenced = !silenced;
      return silenced;
    },
    play(name) {
      if (silenced) return;
      const ctx = ensure();
      if (!ctx) return;
      const tones = SCORES[name];
      if (!tones) return;
      const t0 = ctx.currentTime;
      for (const tone of tones) {
        const start = t0 + (tone.delay ?? 0);
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = tone.wave;
        osc.frequency.setValueAtTime(tone.hz, start);
        if (tone.glide) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(20, tone.glide), start + tone.len);
        }
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.12, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + tone.len);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + tone.len + 0.05);
      }
    },
  };
}
