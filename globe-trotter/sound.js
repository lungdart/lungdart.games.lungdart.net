// Little WebAudio jingles: no sound files needed.
let ctx = null;
let out = null;
export let muted = localStorage.getItem("globe-trotter-muted") === "1";

export function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    out = ctx.createGain();
    out.gain.value = muted ? 0 : 0.6;
    out.connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume();
}

export function toggleMute() {
  muted = !muted;
  localStorage.setItem("globe-trotter-muted", muted ? "1" : "0");
  if (out) out.gain.setTargetAtTime(muted ? 0 : 0.6, ctx.currentTime, 0.02);
  return muted;
}

function note(f, at, dur, type = "square", vol = 0.12, f2 = null) {
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.01);
  g.gain.setValueAtTime(vol, t + dur * 0.7);
  g.gain.linearRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.05);
}

// A soft chime: a sine with a faint overtone that just rings out.
function ding(f, at, vol = 0.09, len = 0.35) {
  const t = ctx.currentTime + at;
  for (const [mul, v] of [[1, vol], [2.76, vol * 0.18]]) {
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.value = f * mul;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + len + 0.02);
  }
}

export function play(name) {
  if (!ctx) return;
  const N = (f, at, d, type, vol) => {
    note(f, at, d, type, vol);
    if (type !== "triangle") note(f / 2, at, d, "triangle", 0.18);
  };
  switch (name) {
    case "fanfare": // got it: a gentle "ding-ding"
      ding(1047, 0, 0.08);
      ding(1319, 0.09, 0.08, 0.4);
      break;
    case "big": // first try: one more, brighter note
      ding(1047, 0, 0.08);
      ding(1319, 0.08, 0.08);
      ding(1568, 0.16, 0.08, 0.45);
      break;
    case "wrong":
      note(220, 0, 0.14, "square", 0.12);
      note(165, 0.15, 0.25, "square", 0.12);
      break;
    case "unknown":
      note(440, 0, 0.08, "triangle", 0.15);
      note(392, 0.09, 0.1, "triangle", 0.15);
      break;
    case "giveup": // wah wah wahhh
      [[392, 0], [370, 0.32], [349, 0.64]].forEach(([f, a]) => note(f, a, 0.3, "sawtooth", 0.07));
      note(330, 0.96, 0.8, "sawtooth", 0.07, 300);
      break;
    case "finish":
      [[523, 0], [523, 0.15], [523, 0.3], [698, 0.45], [880, 0.75], [1047, 1.05]].forEach(([f, a], i) => N(f, a, i === 5 ? 0.8 : 0.14, "square", 0.1));
      break;
    case "click":
      note(1200, 0, 0.04, "triangle", 0.1);
      break;
  }
}
