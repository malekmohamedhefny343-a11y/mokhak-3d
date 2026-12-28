// Offline procedural sound effects using Web Audio API

let audioCtx = null;

function getCtx() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, duration = 0.12, type = 'sine', gainVal = 0.12, delay = 0) {
  const ctx = getCtx();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
  gain.gain.setValueAtTime(gainVal, ctx.currentTime + delay);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + delay);
  osc.stop(ctx.currentTime + delay + duration + 0.02);
}

export const sfx = {
  enabled: true,
  tap() {
    if (!this.enabled) return;
    playTone(520, 0.07, 'triangle', 0.1);
  },
  wrong() {
    if (!this.enabled) return;
    playTone(210, 0.14, 'sawtooth', 0.09, 0);
    playTone(165, 0.2, 'sawtooth', 0.09, 0.1);
  },
  merge() {
    if (!this.enabled) return;
    playTone(440, 0.1, 'triangle', 0.12, 0);
    playTone(660, 0.15, 'triangle', 0.12, 0.08);
    playTone(880, 0.18, 'sine', 0.12, 0.16);
  },
  win() {
    if (!this.enabled) return;
    playTone(523.25, 0.14, 'triangle', 0.13, 0);
    playTone(659.25, 0.14, 'triangle', 0.13, 0.1);
    playTone(783.99, 0.16, 'triangle', 0.13, 0.2);
    playTone(1046.5, 0.35, 'sine', 0.14, 0.3);
  },
};
