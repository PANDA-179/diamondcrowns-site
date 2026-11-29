// Three quiet cues, made with Web Audio. Off until the visitor asks for sound.
const KEY = 'dc-sound';
let on = false;
try {
  on = localStorage.getItem(KEY) === 'on';
} catch (err) {
  on = false;
}
let ctx = null;
const listeners = new Set();

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function seal(a) {
  const t = a.currentTime;
  const len = Math.floor(a.sampleRate * 0.3);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const noise = a.createBufferSource();
  noise.buffer = buf;
  const band = a.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 900;
  band.Q.value = 0.8;
  const ng = a.createGain();
  ng.gain.value = 0.18;
  noise.connect(band).connect(ng).connect(a.destination);
  noise.start(t);
  const thump = a.createOscillator();
  thump.frequency.setValueAtTime(90, t);
  thump.frequency.exponentialRampToValueAtTime(50, t + 0.25);
  const tg = a.createGain();
  tg.gain.setValueAtTime(0.35, t);
  tg.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
  thump.connect(tg).connect(a.destination);
  thump.start(t);
  thump.stop(t + 0.32);
}

function chime(a) {
  const t = a.currentTime;
  [1, 2.32, 4.25, 6.63].forEach((ratio, i) => {
    const o = a.createOscillator();
    o.type = 'sine';
    o.frequency.value = 1568 * ratio;
    const g = a.createGain();
    g.gain.setValueAtTime(0.08 / (i + 1), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4 / (1 + i * 0.5));
    o.connect(g).connect(a.destination);
    o.start(t);
    o.stop(t + 1.45);
  });
}

function vivat(a) {
  const t = a.currentTime;
  const lp = a.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 1400;
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.09, t + 0.8);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 2.5);
  lp.connect(g).connect(a.destination);
  [261.6, 329.6, 392, 523.3].forEach((f) => {
    const o = a.createOscillator();
    o.type = 'triangle';
    o.frequency.value = f;
    o.connect(lp);
    o.start(t);
    o.stop(t + 2.6);
  });
}

const CUES = { seal, chime, vivat };

export const sound = {
  on() {
    return on;
  },
  set(v) {
    on = Boolean(v);
    try {
      localStorage.setItem(KEY, on ? 'on' : 'off');
    } catch (err) {
      /* fine for this visit */
    }
    listeners.forEach((fn) => fn(on));
    document.dispatchEvent(new CustomEvent('dc:sound', { detail: { on } }));
  },
  play(name) {
    if (!on || !CUES[name]) return;
    try {
      const a = audio();
      if (a) CUES[name](a);
    } catch (err) {
      /* sound is a nicety */
    }
  },
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }
};
