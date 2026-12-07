// All sound is made live with WebAudio: original chiptune tracks, effects and shouted stingers.

const SEMI = { C: 0, "C#": 1, Db: 1, D: 2, "D#": 3, Eb: 3, E: 4, F: 5, "F#": 6, Gb: 6, G: 7, "G#": 8, Ab: 8, A: 9, "A#": 10, Bb: 10, B: 11 };
export function hz(name) {
  const m = /^([A-G](?:#|b)?)(-?\d)$/.exec(name);
  const midi = (+m[2] + 1) * 12 + SEMI[m[1]];
  return 440 * 2 ** ((midi - 69) / 12);
}

// A bar is 8 eighth-note tokens: a note, "-" to hold the previous one, "." for silence.
function parse(bars) {
  const toks = bars.join(" ").trim().split(/\s+/);
  const ev = [];
  toks.forEach((tk, i) => {
    if (tk === "-" || tk === ".") return;
    let len = 1;
    while (toks[i + len] === "-") len++;
    ev.push({ step: i * 2, len: len * 2, f: hz(tk) });
  });
  return { ev, steps: toks.length * 2 };
}
const pump = (lo, hi) => `${lo} ${hi} ${lo} ${hi} ${lo} ${hi} ${lo} ${hi}`;
const CH = {
  Em: ["E5", "G5", "B5", "G5"],
  C: ["C5", "E5", "G5", "E5"],
  D: ["D5", "F#5", "A5", "F#5"],
  B: ["B4", "D#5", "F#5", "A5"],
};

// Off-beat bounce bass: silent on the beat, bouncing on every "and", octave up on 2 and 4.
const bounce = (lo, hi) => `. ${lo} . ${hi} . ${lo} . ${hi}`;
// Where the plucky chord stabs land in a bar (16ths).
const STABS = {
  hook: "..x..x....x..x..",
  off: "..x...x...x...x.",
  hit: "x...............",
};
const TRIAD = { Em: ["E4", "G4", "B4"], C: ["E4", "G4", "C5"], D: ["D4", "F#4", "A4"], B: ["D#4", "F#4", "B4"] };

// "Shred Anthem": the main theme. 146 BPM, E minor, silly bouncy techno-pop.
const SHRED_CHORDS = ["Em", "C", "D", "B", "Em", "C", "D", "B", "C", "D", "Em", "Em", "C", "D", "B", "B"];
const LOW = { Em: ["E2", "E3"], C: ["C2", "C3"], D: ["D2", "D3"], B: ["B1", "B2"] };
const SHRED = {
  bpm: 146,
  swing: 0,
  lead: parse([
    "E5 . E5 G5 - F#5 E5 D5",
    "E5 - - . C5 D5 E5 G5",
    "A5 . A5 G5 - F#5 D5 F#5",
    "F#5 - D#5 - B4 - . .",
    "E5 . E5 G5 - B5 A5 G5",
    "A5 - G5 E5 - C5 D5 E5",
    "F#5 G5 A5 - D6 - C6 B5",
    "B5 - - - D#5 F#5 A5 B5",
    "C6 . C6 . B5 . G5 .",
    "A5 . A5 . F#5 - D5 -",
    "E5 . G5 . B5 - E6 -",
    "D6 - B5 - G5 - E5 -",
    "C6 . C6 . B5 . G5 .",
    "A5 . A5 . D6 - F#6 -",
    "F#6 - - - D#6 - B5 -",
    "A5 - F#5 - D#5 - B4 -",
  ]),
  bass: parse(SHRED_CHORDS.map((c) => bounce(...LOW[c]))),
  stabs: SHRED_CHORDS.map((c, i) => [c, i === 15 ? "hit" : i >= 8 ? "off" : "hook"]),
  arp: SHRED_CHORDS.map((c, i) => (i >= 8 ? CH[c] : null)),
  drums: SHRED_CHORDS.map((_, i) => (i === 7 || i === 15 ? "fill" : i >= 8 ? "houseC" : "house")),
  crashAt: [0, 8],
  leadVoice: "squeak",
  bassVoice: "bounce",
  // cartoon noises at bar:step
  silly: { "3:12": "boing", "7:8": "slide", "8:0": "hoo", "11:12": "boing", "12:0": "hoo", "15:4": "zap", "15:12": "boingdown" },
};

// "Cocoa Groove": the hot-cocoa track. 120 BPM, swung, F major, bouncy.
const COCOA = {
  bpm: 120,
  swing: 0.34,
  lead: parse([
    "A4 . C5 . F5 - E5 D5",
    "D5 - A4 - . F4 A4 D5",
    "D5 - C5 Bb4 - A4 G4 F4",
    "G4 - - . C5 - E5 -",
    "F5 . A5 . C6 - A5 F5",
    "D5 - F5 - A5 - G5 F5",
    "Bb4 - D5 - F5 - D5 Bb4",
    "C5 - E5 - G5 - Bb5 -",
  ]),
  bass: parse([
    "F2 . A2 . C3 . D3 .",
    "D2 . F2 . A2 . C3 .",
    "Bb1 . D2 . F2 . G2 .",
    "C2 . E2 . G2 . Bb2 .",
    "F2 . A2 . C3 . D3 .",
    "D2 . F2 . A2 . C3 .",
    "Bb1 . D2 . F2 . G2 .",
    "C2 . E2 . G2 . Bb2 .",
  ]),
  arp: [],
  drums: ["bounce", "bounce", "bounce", "bounce", "bounce", "bounce", "bounce", "bouncefill"],
  crashAt: [0],
  leadVoice: "soft",
};

// k kick, s clap, r snare roll, h closed hat, o open hat, c cowbell
const DRUMS = {
  house: { k: "x...x...x...x...", s: "....x.......x...", h: ".x.x.x.x.x.x.x.x", o: "..x...x...x...x." },
  houseC: { k: "x...x...x...x...", s: "....x.......x...", h: ".x.x.x.x.x.x.x.x", o: "..x...x...x...x.", c: "x..x..x...x..x.." },
  fill: { k: "x...x...x...x.x.", s: "....x...........", r: "........x.x.xxxx", h: ".x.x.x.x........" },
  bounce: { k: "x.....x...x.....", s: "....x.......x...", h: "x.x.x.x.x.x.x.x." },
  bouncefill: { k: "x.....x...x.....", s: "....x.......x.xx", h: "x.x.x.x.x.x....." },
};

export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem("alpine-skiing-muted") === "1";
    this.song = null;
    this.timer = null;
  }

  // Must run from a user gesture (key press or tap).
  init() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = (this.ctx = new AC());
    this.master = c.createGain();
    this.master.gain.value = this.muted ? 0 : 0.8;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    this.master.connect(comp).connect(c.destination);
    this.music = c.createGain();
    this.music.gain.value = 0.72;
    this.music.connect(this.master);
    this.sfx = c.createGain();
    this.sfx.gain.value = 0.8;
    this.sfx.connect(this.master);
    const len = c.sampleRate;
    this.noise = c.createBuffer(1, len, c.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const pulse = (duty) => {
      const n = 48, re = new Float32Array(n), im = new Float32Array(n);
      for (let k = 1; k < n; k++) im[k] = ((2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty));
      return c.createPeriodicWave(re, im);
    };
    this.pulse25 = pulse(0.25);
    this.pulse12 = pulse(0.125);
  }

  toggleMute() {
    this.muted = !this.muted;
    localStorage.setItem("alpine-skiing-muted", this.muted ? "1" : "0");
    if (this.master) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.8, this.ctx.currentTime, 0.02);
  }

  // ------------------------------------------------------------ building blocks
  tone(f, t, dur, { type = "square", wave = null, vol = 0.1, dest = this.sfx, a = 0.004, rel = 0.04, f2 = null, detune = 0 } = {}) {
    const c = this.ctx;
    const o = c.createOscillator();
    if (wave) o.setPeriodicWave(wave);
    else o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    o.detune.value = detune;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + a);
    g.gain.setValueAtTime(vol, t + Math.max(a, dur - rel));
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  hiss(t, dur, { vol = 0.2, hp = 1000, lp = 18000, dest = this.sfx, sweepTo = null } = {}) {
    const c = this.ctx;
    const s = c.createBufferSource();
    s.buffer = this.noise;
    const h = c.createBiquadFilter();
    h.type = "highpass";
    h.frequency.value = hp;
    const l = c.createBiquadFilter();
    l.type = "lowpass";
    l.frequency.setValueAtTime(lp, t);
    if (sweepTo) l.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(h).connect(l).connect(g).connect(dest);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.02);
  }

  // The squeaky lead: a pulse wave that scoops up into each note, wobbles when held,
  // and (on long notes) drops off with a cartoon "bwoop".
  squeak(f, t, dur, drop) {
    const c = this.ctx, out = this.music;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.085, t + 0.005);
    g.gain.setValueAtTime(0.085, t + dur - 0.03);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    g.connect(out);
    const lfo = c.createOscillator();
    lfo.frequency.value = 7;
    const depth = c.createGain();
    depth.gain.setValueAtTime(0, t);
    depth.gain.linearRampToValueAtTime(dur > 0.2 ? 30 : 0, t + Math.min(dur, 0.25));
    lfo.connect(depth);
    for (const [wave, mul, lvl] of [[this.pulse25, 1, 1], [null, 2, 0.35]]) {
      const o = c.createOscillator();
      if (wave) o.setPeriodicWave(wave);
      else o.type = "triangle";
      const fm = f * mul;
      o.frequency.setValueAtTime(fm * 0.84, t);
      o.frequency.exponentialRampToValueAtTime(fm, t + 0.035);
      if (drop) {
        o.frequency.setValueAtTime(fm, t + dur - 0.09);
        o.frequency.exponentialRampToValueAtTime(fm * 0.55, t + dur);
      }
      depth.connect(o.detune);
      const og = c.createGain();
      og.gain.value = lvl;
      o.connect(og).connect(g);
      o.start(t);
      o.stop(t + dur + 0.03);
    }
    lfo.start(t);
    lfo.stop(t + dur + 0.03);
  }

  // Rubbery off-beat bass: a sawtooth through a squelchy filter that snaps shut, plus a sub.
  bounceBass(f, t, dur) {
    const c = this.ctx;
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.Q.value = 9;
    lp.frequency.setValueAtTime(2400, t);
    lp.frequency.exponentialRampToValueAtTime(260, t + 0.11);
    const g = c.createGain();
    g.gain.setValueAtTime(0.13, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    lp.connect(g).connect(this.music);
    const o = c.createOscillator();
    o.type = "sawtooth";
    o.frequency.value = f;
    o.connect(lp);
    o.start(t);
    o.stop(t + dur + 0.02);
    this.tone(f, t, dur, { type: "sine", vol: 0.2, dest: this.music, rel: 0.04 });
  }

  // A short, plucky chord stab (two detuned saws per note, filter snapping shut).
  stab(notes, t) {
    const c = this.ctx;
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.Q.value = 3;
    lp.frequency.setValueAtTime(5000, t);
    lp.frequency.exponentialRampToValueAtTime(700, t + 0.14);
    const g = c.createGain();
    g.gain.setValueAtTime(0.05, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    lp.connect(g).connect(this.music);
    for (const n of notes)
      for (const dt of [-14, 14]) {
        const o = c.createOscillator();
        o.type = "sawtooth";
        o.frequency.value = hz(n);
        o.detune.value = dt;
        o.connect(lp);
        o.start(t);
        o.stop(t + 0.2);
      }
  }

  clap(t, dest) {
    for (const d of [0, 0.011, 0.022]) this.hiss(t + d, 0.02, { vol: 0.22, hp: 900, lp: 3500, dest });
    this.hiss(t + 0.03, 0.14, { vol: 0.16, hp: 900, lp: 4000, dest });
  }

  cowbell(t, dest) {
    const c = this.ctx;
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 820;
    bp.Q.value = 3;
    const g = c.createGain();
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    bp.connect(g).connect(dest);
    for (const f of [562, 845]) {
      const o = c.createOscillator();
      o.type = "square";
      o.frequency.value = f;
      o.connect(bp);
      o.start(t);
      o.stop(t + 0.15);
    }
  }

  // Cartoon noises sprinkled through the song.
  silly(name, t) {
    const out = this.music;
    const T = (f, at, dur, o) => this.tone(f, t + at, dur, { dest: out, ...o });
    switch (name) {
      case "boing":
        T(180, 0, 0.09, { type: "sine", vol: 0.22, f2: 720 });
        T(720, 0.09, 0.22, { type: "sine", vol: 0.18, f2: 260 });
        break;
      case "boingdown":
        T(900, 0, 0.35, { type: "triangle", vol: 0.2, f2: 120 });
        break;
      case "slide": // slide whistle up into the chorus
        T(500, 0, 0.75, { type: "sine", vol: 0.1, f2: 2000, a: 0.03 });
        break;
      case "zap":
        T(2400, 0, 0.25, { type: "square", vol: 0.04, f2: 90 });
        break;
      case "hoo": {
        // a goofy "hoo!" from a sawtooth through a vowel-ish filter
        const c = this.ctx;
        const bp = c.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = 420;
        bp.Q.value = 4;
        const g = c.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.5, t + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        bp.connect(g).connect(out);
        const o = c.createOscillator();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(240, t);
        o.frequency.exponentialRampToValueAtTime(340, t + 0.12);
        o.frequency.exponentialRampToValueAtTime(260, t + 0.3);
        o.connect(bp);
        o.start(t);
        o.stop(t + 0.32);
        break;
      }
    }
  }

  kick(t, dest) {
    const c = this.ctx;
    const o = c.createOscillator();
    const g = c.createGain();
    o.frequency.setValueAtTime(200, t);
    o.frequency.exponentialRampToValueAtTime(50, t + 0.09);
    g.gain.setValueAtTime(0.75, t);
    this.hiss(t, 0.012, { vol: 0.25, hp: 2500, dest });
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(t + 0.22);
  }

  // ------------------------------------------------------------------- music
  play(name) {
    if (!this.ctx) return;
    const song = name === "cocoa" ? COCOA : SHRED;
    if (this.song === song) return;
    this.stopMusic();
    this.song = song;
    this.step = 0;
    this.next = this.ctx.currentTime + 0.08;
    this.timer = setInterval(() => this.tick(), 25);
  }

  stopMusic() {
    clearInterval(this.timer);
    this.timer = null;
    this.song = null;
  }

  tick() {
    const c = this.ctx, s = this.song;
    if (!s) return;
    const six = 60 / s.bpm / 4;
    while (this.next < c.currentTime + 0.15) {
      this.scheduleStep(this.step, this.next, six);
      this.next += six;
      this.step = (this.step + 1) % s.lead.steps;
    }
  }

  scheduleStep(step, t0, six) {
    const s = this.song, out = this.music;
    const t = step % 4 === 2 ? t0 + s.swing * six : t0;
    const bar = Math.floor(step / 16), inBar = step % 16;
    for (const e of s.lead.ev)
      if (e.step === step) {
        const dur = e.len * six * 0.92;
        if (s.leadVoice === "squeak") this.squeak(e.f, t, dur, e.len >= 6);
        else {
          this.tone(e.f, t, dur, { type: "triangle", vol: 0.16, dest: out, rel: 0.06 });
          this.tone(e.f * 2, t, dur * 0.6, { wave: this.pulse12, vol: 0.03, dest: out });
        }
      }
    for (const e of s.bass.ev)
      if (e.step === step) {
        const dur = e.len * six * 0.8;
        if (s.bassVoice === "bounce") this.bounceBass(e.f, t, dur);
        else {
          this.tone(e.f, t, dur, { type: "triangle", vol: 0.24, dest: out });
          this.tone(e.f, t, dur, { wave: this.pulse25, vol: 0.05, dest: out });
        }
      }
    const st = s.stabs && s.stabs[bar];
    if (st && STABS[st[1]][inBar] === "x") this.stab(TRIAD[st[0]], t);
    const arp = s.arp[bar];
    if (arp) this.tone(hz(arp[inBar % arp.length]) * 2, t, six * 0.6, { wave: this.pulse12, vol: 0.022, dest: out });
    const d = DRUMS[s.drums[bar]];
    if (d) {
      if (d.k[inBar] === "x") this.kick(t, out);
      if (d.s[inBar] === "x") this.clap(t, out);
      if (d.r && d.r[inBar] === "x") {
        this.hiss(t, 0.1, { vol: 0.12 + inBar * 0.012, hp: 1200, dest: out });
        this.tone(180 + inBar * 14, t, 0.05, { type: "triangle", vol: 0.12, dest: out });
      }
      if (d.h[inBar] === "x") this.hiss(t, 0.03, { vol: 0.06, hp: 8000, dest: out });
      if (d.o && d.o[inBar] === "x") this.hiss(t, 0.13, { vol: 0.08, hp: 7000, dest: out });
      if (d.c && d.c[inBar] === "x") this.cowbell(t, out);
    }
    const sl = s.silly && s.silly[`${bar}:${inBar}`];
    if (sl) this.silly(sl, t);
    if (inBar === 0 && s.crashAt.includes(bar)) this.hiss(t, 0.9, { vol: 0.12, hp: 4000, dest: out });
  }

  duck(seconds = 1.2) {
    if (!this.ctx) return;
    const g = this.music.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(0.18, t, 0.03);
    g.setTargetAtTime(0.72, t + seconds, 0.15);
  }

  // ----------------------------------------------------------------- effects
  fx(name) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const T = (f, at, dur, o) => this.tone(f, t + at, dur, o);
    switch (name) {
      case "star":
        T(1318, 0, 0.05, { vol: 0.08 });
        T(1976, 0.05, 0.09, { vol: 0.08 });
        break;
      case "gem":
        T(1568, 0, 0.05, { wave: this.pulse25, vol: 0.08 });
        T(2093, 0.05, 0.05, { wave: this.pulse25, vol: 0.08 });
        T(2637, 0.1, 0.08, { wave: this.pulse25, vol: 0.07 });
        break;
      case "flake":
        T(2349, 0, 0.04, { type: "triangle", vol: 0.12 });
        break;
      case "letter":
        [784, 988, 1175, 1568].forEach((f, i) => T(f, i * 0.06, 0.12, { type: "triangle", vol: 0.16 }));
        break;
      case "jump":
        T(300, 0, 0.16, { wave: this.pulse25, vol: 0.08, f2: 700 });
        break;
      case "land":
        this.hiss(t, 0.16, { vol: 0.25, hp: 300, lp: 2500 });
        break;
      case "ramp":
        T(200, 0, 0.45, { type: "sawtooth", vol: 0.07, f2: 1400 });
        this.hiss(t, 0.5, { vol: 0.12, hp: 800, lp: 3000, sweepTo: 12000 });
        break;
      case "space":
        T(120, 0, 1.6, { type: "sawtooth", vol: 0.08, f2: 2400 });
        T(180, 0.05, 1.6, { wave: this.pulse25, vol: 0.05, f2: 3600 });
        this.hiss(t, 1.8, { vol: 0.2, hp: 200, lp: 600, sweepTo: 9000 });
        break;
      case "crash":
        this.hiss(t, 0.5, { vol: 0.5, hp: 100, lp: 4000, sweepTo: 300 });
        T(440, 0.02, 0.5, { type: "square", vol: 0.1, f2: 55 });
        break;
      case "splat":
        this.hiss(t, 0.25, { vol: 0.4, hp: 200, lp: 1800 });
        break;
      case "throw":
        this.hiss(t, 0.25, { vol: 0.06, hp: 2000, lp: 6000, sweepTo: 1500 });
        break;
      case "perfect":
        [659, 784, 988, 1319, 1568, 1976].forEach((f, i) => T(f, i * 0.05, 0.1, { wave: this.pulse25, vol: 0.08 }));
        break;
      case "bonus":
        [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => T(f, i * 0.07, 0.14, { type: "square", vol: 0.07 }));
        break;
      case "roll":
        for (let i = 0; i < 14; i++) T(900 + (i % 2) * 500, i * 0.055, 0.03, { type: "square", vol: 0.05 });
        T(2093, 0.8, 0.3, { type: "triangle", vol: 0.15 });
        break;
      case "beep":
        T(1200, 0, 0.08, { type: "sine", vol: 0.1 });
        T(800, 0.1, 0.08, { type: "sine", vol: 0.1 });
        break;
      case "count":
        T(660, 0, 0.12, { wave: this.pulse25, vol: 0.1 });
        break;
      case "go":
        T(1320, 0, 0.35, { wave: this.pulse25, vol: 0.12 });
        break;
      case "bonk":
        T(160, 0, 0.18, { type: "square", vol: 0.15, f2: 60 });
        break;
      case "hit": // orchestra-style stab for the distance stingers
        for (const f of [165, 196, 247, 330, 392]) T(f, 0, 0.45, { type: "sawtooth", vol: 0.05, rel: 0.4 });
        this.hiss(t, 0.35, { vol: 0.3, hp: 500, lp: 5000, sweepTo: 600 });
        this.kick(t, this.sfx);
        break;
      case "over":
        [494, 466, 440, 415].forEach((f, i) => T(f, i * 0.28, 0.26, { wave: this.pulse25, vol: 0.1 }));
        T(392, 1.12, 0.7, { wave: this.pulse25, vol: 0.1, f2: 196 });
        break;
      case "fanfare":
        [
          [523, 0, 0.14], [659, 0.15, 0.14], [784, 0.3, 0.14], [1047, 0.45, 0.4],
          [784, 0.9, 0.14], [1047, 1.05, 0.7],
        ].forEach(([f, at, d]) => {
          T(f, at, d, { wave: this.pulse25, vol: 0.1 });
          T(f / 2, at, d, { type: "triangle", vol: 0.15 });
        });
        break;
    }
  }

  // A shouted stinger: a stab plus a voice (where the browser has one).
  shout(text) {
    this.fx("hit");
    this.duck(1.3);
    if (this.muted || !("speechSynthesis" in window)) return;
    try {
      const u = new SpeechSynthesisUtterance(text);
      const v = speechSynthesis.getVoices().find((v) => /^en/i.test(v.lang));
      if (v) u.voice = v;
      u.pitch = 0.4;
      u.rate = 1.15;
      u.volume = 1;
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    } catch {}
  }
}
