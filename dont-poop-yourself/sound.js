// Little synthesized sound effects. Nothing loud.

let ac = null, out = null, noise = null;
let muted = localStorage.getItem("dpy-muted") === "1";
const VOL = 0.5;

export const isMuted = () => muted;
export function setMuted(m) {
  muted = m;
  localStorage.setItem("dpy-muted", m ? "1" : "0");
  if (out) out.gain.value = m ? 0 : VOL;
}

export function unlock() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    out = ac.createGain();
    out.gain.value = muted ? 0 : VOL;
    const comp = ac.createDynamicsCompressor();
    out.connect(comp).connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state === "suspended") ac.resume();
}

const ok = () => ac && ac.state === "running";
const env = (g, t, a, peak, d) => {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
};
function tone(type, f, t, dur, vol, f2, dest = out) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  env(g, t, 0.01, vol, dur);
  o.connect(g).connect(dest);
  o.start(t); o.stop(t + dur + 0.05);
  return o;
}
function hiss(t, dur, vol, type, f, f2, q = 1, a = 0.02) {
  const s = ac.createBufferSource(); s.buffer = noise; s.loop = true;
  const fl = ac.createBiquadFilter(); fl.type = type; fl.Q.value = q;
  fl.frequency.setValueAtTime(f, t);
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = ac.createGain(); env(g, t, a, vol, dur);
  s.connect(fl).connect(g).connect(out);
  s.start(t, Math.random()); s.stop(t + a + dur + 0.1);
}
function ding(f, t, vol = 0.12, len = 0.5) {
  tone("sine", f, t, len, vol);
  tone("sine", f * 2.01, t, len * 0.5, vol * 0.2);
}

export const sfx = {
  key() { if (!ok()) return; tone("square", 1200, ac.currentTime, 0.02, 0.025); },
  rumble(k = 1) {
    if (!ok()) return;
    const t = ac.currentTime;
    const o = ac.createOscillator(); o.type = "sawtooth"; o.frequency.value = 46;
    const lfo = ac.createOscillator(); lfo.frequency.value = 6.5;
    const lg = ac.createGain(); lg.gain.value = 14; lfo.connect(lg).connect(o.frequency);
    const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 170;
    const g = ac.createGain(); env(g, t, 0.2, 0.4 * k, 1.1);
    o.connect(f).connect(g).connect(out);
    o.start(t); lfo.start(t); o.stop(t + 1.5); lfo.stop(t + 1.5);
    for (let i = 0; i < 3; i++) tone("sine", 180 + Math.random() * 120, t + 0.4 + i * 0.13, 0.08, 0.06 * k, 380 + Math.random() * 200);
  },
  thump() { if (!ok()) return; const t = ac.currentTime; tone("sine", 70, t, 0.12, 0.18, 40); tone("sine", 65, t + 0.16, 0.12, 0.12, 38); },
  fart(len = 0.8, pitch = 95, vol = 0.32) {
    if (!ok()) return;
    const t = ac.currentTime;
    const o = ac.createOscillator(); o.type = "sawtooth";
    o.frequency.setValueAtTime(pitch * 1.25, t);
    o.frequency.exponentialRampToValueAtTime(pitch * 0.7, t + len);
    const am = ac.createGain(); am.gain.value = 0.5;
    const lfo = ac.createOscillator(); lfo.type = "square";
    lfo.frequency.setValueAtTime(30, t); lfo.frequency.linearRampToValueAtTime(17, t + len);
    const lg = ac.createGain(); lg.gain.value = 0.5; lfo.connect(lg).connect(am.gain);
    const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 650; f.Q.value = 4;
    const g = ac.createGain(); env(g, t, 0.02, vol, len);
    o.connect(am).connect(f).connect(g).connect(out);
    o.start(t); lfo.start(t); o.stop(t + len + 0.1); lfo.stop(t + len + 0.1);
    hiss(t, len * 0.8, vol * 0.25, "bandpass", 500, 250, 2);
  },
  plop() { if (!ok()) return; const t = ac.currentTime; tone("sine", 900, t, 0.12, 0.2, 200); tone("sine", 700, t + 0.25, 0.1, 0.12, 180); },
  flush() {
    if (!ok()) return;
    const t = ac.currentTime;
    tone("square", 300, t, 0.05, 0.05);
    hiss(t + 0.05, 1.5, 0.3, "bandpass", 2000, 300, 0.7, 0.15);
    hiss(t + 0.3, 1.2, 0.18, "lowpass", 700, 150);
    for (let i = 0; i < 4; i++) tone("sine", 250 + i * 60, t + 1.3 + i * 0.09, 0.07, 0.07, 500);
  },
  water() { if (!ok()) return; hiss(ac.currentTime, 1.0, 0.12, "bandpass", 3000, 2500, 0.6, 0.1); },
  thud() { if (!ok()) return; const t = ac.currentTime; tone("sine", 140, t, 0.3, 0.5, 40); hiss(t, 0.15, 0.25, "lowpass", 500); },
  bonk() { if (!ok()) return; const t = ac.currentTime; tone("triangle", 320, t, 0.2, 0.3, 150); tone("sine", 900, t, 0.05, 0.08); },
  creak() {
    if (!ok()) return;
    const t = ac.currentTime;
    const o = tone("sawtooth", 190, t, 0.55, 0.06, 270);
    const lfo = ac.createOscillator(); lfo.frequency.value = 22; const lg = ac.createGain(); lg.gain.value = 25;
    lfo.connect(lg).connect(o.frequency); lfo.start(t); lfo.stop(t + 0.6);
  },
  click() { if (!ok()) return; const t = ac.currentTime; tone("square", 2400, t, 0.015, 0.06); tone("square", 1600, t + 0.03, 0.015, 0.04); },
  meow() {
    if (!ok()) return;
    const t = ac.currentTime;
    const o = ac.createOscillator(); o.type = "sawtooth";
    o.frequency.setValueAtTime(500, t); o.frequency.linearRampToValueAtTime(820, t + 0.18); o.frequency.linearRampToValueAtTime(560, t + 0.5);
    const f = ac.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 3;
    f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(1800, t + 0.2); f.frequency.linearRampToValueAtTime(1000, t + 0.5);
    const g = ac.createGain(); env(g, t, 0.05, 0.18, 0.45);
    o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + 0.6);
  },
  yowl() { if (!ok()) return; this.meow(); hiss(ac.currentTime + 0.3, 0.6, 0.18, "highpass", 3000); },
  purr() {
    if (!ok()) return;
    const t = ac.currentTime;
    const o = ac.createOscillator(); o.type = "sawtooth"; o.frequency.value = 26;
    const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 300;
    const g = ac.createGain(); env(g, t, 0.15, 0.2, 0.9);
    o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + 1.2);
  },
  ding() { if (!ok()) return; ding(1047, ac.currentTime, 0.1, 0.4); },
  win() { if (!ok()) return; const t = ac.currentTime; [523, 659, 784, 1047, 1319].forEach((f, i) => ding(f, t + i * 0.11, 0.1, 0.5)); },
  sad() {
    if (!ok()) return;
    const t = ac.currentTime;
    [392, 370, 349, 330].forEach((f, i) => {
      const last = i === 3, len = last ? 1.0 : 0.3;
      const o = ac.createOscillator(); o.type = "sawtooth"; o.frequency.value = f;
      if (last) { const l = ac.createOscillator(); l.frequency.value = 6; const lg = ac.createGain(); lg.gain.value = 8; l.connect(lg).connect(o.frequency); l.start(t + i * 0.34); l.stop(t + i * 0.34 + len + 0.1); }
      const fl = ac.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = 900;
      const g = ac.createGain(); env(g, t + i * 0.34, 0.03, 0.09, len);
      o.connect(fl).connect(g).connect(out); o.start(t + i * 0.34); o.stop(t + i * 0.34 + len + 0.1);
    });
  },
  meh() { if (!ok()) return; const t = ac.currentTime; tone("triangle", 440, t, 0.18, 0.12, 430); tone("triangle", 349, t + 0.22, 0.4, 0.12, 330); },
  siren() {
    if (!ok()) return;
    const t = ac.currentTime;
    for (let i = 0; i < 6; i++) tone("triangle", i % 2 ? 960 : 720, t + i * 0.28, 0.27, 0.07);
  },
  ufo() {
    if (!ok()) return;
    const t = ac.currentTime;
    const o = tone("sine", 300, t, 2.0, 0.12, 900);
    const l = ac.createOscillator(); l.frequency.value = 9; const lg = ac.createGain(); lg.gain.value = 120;
    l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + 2.1);
  },
  boing() {
    if (!ok()) return;
    const t = ac.currentTime;
    const o = tone("sine", 140, t, 0.45, 0.18, 520);
    const l = ac.createOscillator(); l.frequency.value = 18; const lg = ac.createGain(); lg.gain.value = 40;
    l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + 0.5);
  },
  doorbell() { if (!ok()) return; const t = ac.currentTime; ding(659, t, 0.14, 0.6); ding(523, t + 0.4, 0.14, 0.9); },
  magic() { if (!ok()) return; const t = ac.currentTime; [784, 988, 1175, 1568, 1976].forEach((f, i) => ding(f, t + i * 0.06, 0.07, 0.35)); },
  zip() { if (!ok()) return; hiss(ac.currentTime, 0.18, 0.15, "bandpass", 2500, 5000, 3); },
  phone() { if (!ok()) return; const t = ac.currentTime; for (let i = 0; i < 2; i++) { tone("sine", 440, t + i * 0.5, 0.35, 0.05); tone("sine", 480, t + i * 0.5, 0.35, 0.05); } },
};
