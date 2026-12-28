// Web Audio API procedural cartoon sound effects (100% offline)

let ctx = null;

function ensureCtx() {
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function tone(freq, dur = 0.1, type = 'sine', vol = 0.12, delay = 0, slideTo = null) {
  const c = ensureCtx();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  const t = c.currentTime + delay;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g);
  g.connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export const audio = {
  enabled: true,
  tap() {
    if (!this.enabled) return;
    tone(560, 0.06, 'triangle', 0.1, 0, 740);
  },
  drag() {
    if (!this.enabled) return;
    tone(320, 0.05, 'sine', 0.05, 0, 400);
  },
  wrong() {
    if (!this.enabled) return;
    tone(220, 0.16, 'sawtooth', 0.1, 0, 140);
    tone(160, 0.22, 'sawtooth', 0.1, 0.12, 110);
  },
  crack() {
    if (!this.enabled) return;
    tone(900, 0.05, 'square', 0.07, 0, 260);
  },
  win() {
    if (!this.enabled) return;
    tone(523.25, 0.12, 'triangle', 0.14, 0);
    tone(659.25, 0.12, 'triangle', 0.14, 0.1);
    tone(783.99, 0.14, 'triangle', 0.14, 0.2);
    tone(1046.5, 0.36, 'sine', 0.16, 0.3);
  },
};
