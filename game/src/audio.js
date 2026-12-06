// audio.js — Web Audio 合成音效，无音频文件。
// 乐谱表：每条音色由频率、时长、波形、滑音、延迟、音量描述。
// 首次交互时才创建 AudioContext（浏览器要求用户手势后才能发声）。

let audioCtx = null;
let muted = false;
let masterGain = null;

export const SCORE = {
  footstep: { freq: 150, dur: 0.07, type: 'triangle', slide: -50, gain: 0.1 },
  pickup: { freq: 620, dur: 0.14, type: 'sine', slide: 260, gain: 0.18 },
  light: { freq: 320, dur: 0.5, type: 'sine', slide: 320, gain: 0.18 },
  door: { freq: 120, dur: 0.7, type: 'sawtooth', slide: -50, gain: 0.1 },
  refuse: { freq: 220, dur: 0.16, type: 'square', slide: -70, gain: 0.06 },
  meow: { freq: 520, dur: 0.3, type: 'sine', slide: 180, gain: 0.12 },
  // 胜利小调：C 大调上行，523 / 659 / 784 / 1046
  win: [
    { freq: 523.25, dur: 0.22, type: 'sine', slide: 0, delay: 0, gain: 0.18 },
    { freq: 659.25, dur: 0.22, type: 'sine', slide: 0, delay: 0.2, gain: 0.18 },
    { freq: 783.99, dur: 0.22, type: 'sine', slide: 0, delay: 0.4, gain: 0.18 },
    { freq: 1046.5, dur: 0.55, type: 'sine', slide: 0, delay: 0.6, gain: 0.2 },
  ],
};

export function ensureAudio() {
  if (!audioCtx) {
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctor();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.9;
      masterGain.connect(audioCtx.destination);
    } catch (err) {
      audioCtx = null;
      return null;
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

export function setMuted(m) {
  muted = !!m;
  if (masterGain && audioCtx) {
    masterGain.gain.value = muted ? 0 : 0.9;
  }
}

export function isMuted() {
  return muted;
}

export function playTone(note) {
  if (muted) return;
  const ctx = ensureAudio();
  if (!ctx || !masterGain) return;
  const freq = note.freq || 440;
  const dur = note.dur || 0.15;
  const type = note.type || 'sine';
  const slide = note.slide || 0;
  const delay = note.delay || 0;
  const gain = Math.min(0.25, Math.max(0.01, note.gain || 0.15));
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide !== 0) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  }
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(masterGain);
  try {
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch (err) {
    // 极少数情况下 stop 早于 start 会抛错：停掉这个音，不影响游戏。
    try {
      osc.stop();
    } catch (ignored) {
      // 已停或未启动，无需处理
    }
  }
}

// 按名字播一条音效；win 是多音符小调，按延迟依次播出。
export function play(name) {
  const entry = SCORE[name];
  if (!entry) return;
  if (Array.isArray(entry)) {
    for (const note of entry) playTone(note);
  } else {
    playTone(entry);
  }
}
