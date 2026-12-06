// Sound, synthesised, never downloaded: one file, one job. Every effect is a few
// oscillators and a gain envelope through the Web Audio API, so the game ships zero
// audio files and still clicks, pours, purrs and creaks. Nothing plays before the
// player's first gesture, and M or the speaker button silences it all.

/** All effects, each a small recipe: [frequency, duration, shape, slide]. */
const RECIPES = {
  click: [{ f: 660, d: 0.06, type: 'triangle', to: 520 }],
  deny: [{ f: 180, d: 0.12, type: 'square', to: 140 }],
  pickup: [
    { f: 523, d: 0.09, type: 'sine' },
    { f: 784, d: 0.14, type: 'sine', at: 0.07 },
  ],
  pour: [
    { f: 300, d: 0.5, type: 'sine', to: 180 },
    { f: 90, d: 0.5, type: 'triangle', at: 0.05 },
  ],
  strike: [
    { f: 1400, d: 0.05, type: 'sawtooth', to: 900 },
    { f: 392, d: 0.4, type: 'sine', at: 0.08 },
    { f: 523, d: 0.5, type: 'sine', at: 0.16 },
  ],
  creak: [{ f: 120, d: 0.7, type: 'sawtooth', to: 70 }],
  rattle: [
    { f: 220, d: 0.06, type: 'square' },
    { f: 220, d: 0.06, type: 'square', at: 0.1 },
  ],
  purr: [
    { f: 55, d: 0.5, type: 'sine' },
    { f: 82, d: 0.5, type: 'sine', at: 0.1 },
  ],
  win: [
    { f: 523, d: 0.18, type: 'sine' },
    { f: 659, d: 0.18, type: 'sine', at: 0.14 },
    { f: 784, d: 0.18, type: 'sine', at: 0.28 },
    { f: 1047, d: 0.5, type: 'sine', at: 0.42 },
  ],
};

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  return {
    /** Call on the first user gesture: browsers only allow sound after one. */
    unlock() {
      ensure();
    },
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    play(name) {
      if (muted) return;
      const ac = ensure();
      if (!ac) return;
      const notes = RECIPES[name];
      if (!notes) return;
      const t0 = ac.currentTime;
      for (const n of notes) {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = n.type;
        osc.frequency.setValueAtTime(n.f, t0 + (n.at ?? 0));
        if (n.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, n.to), t0 + (n.at ?? 0) + n.d);
        gain.gain.setValueAtTime(0.0001, t0 + (n.at ?? 0));
        gain.gain.exponentialRampToValueAtTime(0.12, t0 + (n.at ?? 0) + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + (n.at ?? 0) + n.d);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(t0 + (n.at ?? 0));
        osc.stop(t0 + (n.at ?? 0) + n.d + 0.05);
      }
    },
  };
}
