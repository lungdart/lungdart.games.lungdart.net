// Alpine Skiing: an homage to Aggressive Alpine Skiing (Mausland, 2005).
import * as C from "./course.js";
import * as Art from "./art.js";
import { Sound } from "./audio.js";

const W = 960, H = 600;
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const DEBUG = params.has("debug");
const BOT = params.has("bot");
if (params.has("shot")) document.body.classList.add("shot");

const SLOPE = Math.atan(0.5);
const CS = Math.cos(SLOPE), SN = Math.sin(SLOPE);
const AX = 200, AY = 190; // where the camera's slope point sits on screen
const MOVE = 240; // left/right speed along the slope
const OFF_MIN = -130, OFF_MAX = 560;
const START_OFF = 150;
const YETI_DOWN = 70; // how far down the slope face (beside the run) yetis stand
const YETI_RANGE = 640; // a yeti throws while it's this close ahead (on screen)
const HOUSE_ROOF = 50; // drawn wall+roof size; see houseTop()
const BEST_KEY = "alpine-skiing-best", LAST_KEY = "alpine-skiing-last";

const sound = new Sound();
const DEFAULT_AVATAR = { skin: "#f2c9a0", hair: "#8a5a2b", hairStyle: "spiky", shirt: "#3b82c4", pants: "#3d4a5c", shoes: "#2a2a2a", accessory: "none" };
let avatar = { ...DEFAULT_AVATAR };
import("https://games.lungdart.net/avatar.js")
  .then((m) => m.getAvatar())
  .then((a) => (avatar = { ...DEFAULT_AVATAR, ...a }))
  .catch(() => {});

// ------------------------------------------------------------------ helpers
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
function mixColor(a, b, k) {
  const pa = a.match(/\w\w/g).map((x) => parseInt(x, 16));
  const pb = b.match(/\w\w/g).map((x) => parseInt(x, 16));
  return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], k))).join(",")})`;
}

// Scenery that never changes between runs.
const SCENE = (() => {
  const r = rng(7);
  const bgTrees = [], fgTrees = [], bumps = [];
  for (let s = -600; s < C.COURSE_PX + 2400; s += 120 + r() * 300) bgTrees.push({ s, down: 34 + r() * 40, k: 0.5 + r() * 0.3 });
  for (let s = -400; s < C.COURSE_PX + 2400; s += 260 + r() * 420) fgTrees.push({ s, down: 90 + r() * 170, k: 0.9 + r() * 0.6 });
  for (let s = -400; s < C.COURSE_PX + 2400; s += 60 + r() * 140) bumps.push({ s, down: 14 + r() * 160, w: 16 + r() * 30 });
  const range = (n, base, amp, seed) => {
    const q = rng(seed), pts = [];
    for (let i = 0; i <= n; i++) pts.push([(i / n) * 1920, base - (i % 2 ? amp * (0.5 + q() * 0.5) : amp * q() * 0.3)]);
    pts[n][1] = pts[0][1];
    return pts;
  };
  const stars = [];
  const q = rng(11);
  for (let i = 0; i < 160; i++) stars.push([q() * W, q() * H * 2, q() < 0.15 ? 2 : 1]);
  const clouds = [];
  for (let i = 0; i < 6; i++) clouds.push([i * 340 + q() * 120, 40 + q() * 120, 0.7 + q() * 0.6]);
  return { bgTrees, fgTrees, bumps, far: range(16, 300, 170, 3), near: range(22, 360, 110, 5), stars, clouds };
})();

// --------------------------------------------------------------------- state
let g = null;
let mode = "title"; // title, ready, play, crash, finish, over
let modeT = 0;
let clock = 0;
let paused = false;
let result = null;

function newRun() {
  const objs = C.buildCourse();
  const groups = {};
  for (const o of objs) if (o.group) (groups[o.group] ??= { total: 0, got: 0 }).total++;
  const at = parseFloat(params.get("at"));
  g = {
    objs, groups,
    camS: at ? at * C.PX_PER_M - START_OFF : 0,
    camH: 0,
    off: START_OFF,
    ps: 0, ph: 0, vy: 0, grav: C.G,
    grounded: true, air: null, spin: 0, spinRate: 0,
    score: 0, letters: new Set(), stars: 0, starTotal: objs.filter((o) => ["star", "gem", "flake"].includes(o.kind)).length,
    parts: [], pops: [], balls: [],
    banner: null, static: 0, cocoa: false,
    stingers: new Set(), crash: null, rand: rng(2005), bonusRoll: null,
    lastScore: +localStorage.getItem(LAST_KEY) || null,
  };
  g.ps = g.camS + g.off;
  for (const m of [1500, 1000, 500]) if (metersLeft() <= m) g.stingers.add(m);
}

function start() {
  sound.init();
  newRun();
  mode = params.has("at") ? "play" : "ready";
  modeT = 0;
  result = null;
  sound.play("shred");
}

// ------------------------------------------------------------------- input
const keys = {};
const touch = { on: false, left: false, right: false, jump: false, ids: new Map() };
const GAME_KEYS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space", "Enter"];
addEventListener("keydown", (e) => {
  if (GAME_KEYS.includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys[e.code] = true;
  sound.init();
  if (e.code === "KeyM") sound.toggleMute();
  if (e.code === "KeyP" && (mode === "play" || mode === "ready")) paused = !paused;
  if (e.code === "Escape" && mode !== "title") toTitle();
  if (e.code === "Enter" || (e.code === "Space" && mode !== "play")) {
    if (mode === "title" || (mode === "over" && modeT > 0.8)) start();
  }
});
addEventListener("keyup", (e) => (keys[e.code] = false));
addEventListener("blur", () => {
  for (const k in keys) keys[k] = false;
  if (mode === "play") paused = true;
});

const left = () => keys.ArrowLeft || keys.KeyA || touch.left;
const right = () => keys.ArrowRight || keys.KeyD || touch.right;
const up = () => keys.ArrowUp || keys.KeyW || keys.KeyN || keys.Space || touch.jump;

const BTN = { left: [84, 516, 56], right: [210, 516, 56], jump: [W - 104, 506, 72] };
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return [((e.clientX - r.left) * W) / r.width, ((e.clientY - r.top) * H) / r.height];
}
function hitButton([x, y]) {
  for (const [name, [bx, by, br]] of Object.entries(BTN)) if (Math.hypot(x - bx, y - by) < br + 14) return name;
  return null;
}
function syncTouch() {
  touch.left = touch.right = touch.jump = false;
  for (const b of touch.ids.values()) if (b) touch[b] = true;
}
canvas.addEventListener("pointerdown", (e) => {
  sound.init();
  if (e.pointerType === "touch") {
    touch.on = true;
    document.body.classList.add("touch");
  }
  const p = canvasPos(e);
  if (Math.hypot(p[0] - (W - 26), p[1] - 94) < 22) return sound.toggleMute();
  if (mode === "title" || (mode === "over" && modeT > 0.8)) return start();
  if (paused) return (paused = false);
  if (touch.on) {
    canvas.setPointerCapture(e.pointerId);
    touch.ids.set(e.pointerId, hitButton(p));
    syncTouch();
  }
});
canvas.addEventListener("pointermove", (e) => {
  if (!touch.ids.has(e.pointerId)) return;
  touch.ids.set(e.pointerId, hitButton(canvasPos(e)));
  syncTouch();
});
for (const ev of ["pointerup", "pointercancel"])
  canvas.addEventListener(ev, (e) => {
    touch.ids.delete(e.pointerId);
    syncTouch();
  });

function toTitle() {
  mode = "title";
  modeT = 0;
  paused = false;
  sound.play("shred");
}

// ----------------------------------------------------------------- effects
function pop(s, h, text, color = "#fff", size = 20) {
  g.pops.push({ s, h, text, color, size, t: 0 });
}
function banner(text, color = "#ffd23f", sub = "", dur = 1.6) {
  g.banner = { text, color, sub, t: 0, dur };
}
function burst(s, h, n, colors, speed = 220, life = 0.8) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random() * 0.7);
    g.parts.push({ s, h, vs: Math.cos(a) * v, vh: Math.sin(a) * v + 80, life, t: 0, c: colors[i % colors.length], r: 2 + Math.random() * 3 });
  }
}
function addScore(n, s, h, color, size) {
  g.score += n;
  pop(s, h, `+${n}`, color, size);
}

// ------------------------------------------------------------------ update
function update(dt) {
  clock += dt;
  modeT += dt;
  if (!g) newRun();
  if (mode === "title") {
    g.camS += C.SPEED * 0.35 * dt;
    if (g.camS > C.COURSE_PX - 2000) g.camS = 0;
    g.ps = g.camS + g.off;
    g.objs.forEach((o) => (o.taken = false));
    return;
  }
  if (paused) return;
  if (mode === "ready") {
    if (modeT < 1.3 && Math.floor((modeT - dt) / 0.65) !== Math.floor(modeT / 0.65)) sound.fx("count");
    if (modeT >= 1.6) {
      mode = "play";
      modeT = 0;
      sound.fx("go");
      banner("GO!", "#7CFC00", "", 0.8);
    }
    updateParticles(dt);
    return;
  }
  if (mode === "play") updatePlay(dt);
  else if (mode === "crash") updateCrash(dt);
  else if (mode === "finish") updateFinish(dt);
  updateParticles(dt);
}

function updatePlay(dt) {
  if (BOT) bot();
  if (params.has("trace") && Math.round(clock * 120) % 6 === 0) {
    (g.trace ??= []).push([Math.round(g.ps / 1.2) / 10, Math.round(g.ph), Math.round(g.off), (keys.ArrowLeft ? "L" : "") + (keys.ArrowRight ? "R" : "") + (keys.ArrowUp ? "U" : ""), g.balls.length]);
    if (g.trace.length > 40) g.trace.shift();
  }
  g.camS += C.SPEED * dt;
  if (left()) g.off -= MOVE * dt;
  if (right()) g.off += MOVE * dt;
  g.off = clamp(g.off, OFF_MIN, OFF_MAX);
  g.ps = g.camS + g.off;

  if (up() && g.grounded) {
    g.grounded = false;
    g.vy = C.JUMP_V;
    g.grav = C.G;
    g.air = "jump";
    sound.fx("jump");
  }
  if (!g.grounded) {
    g.vy -= g.grav * dt;
    g.ph += g.vy * dt;
    g.spin += g.spinRate * dt;
    if (g.ph <= 0 && g.vy < 0) land();
  } else {
    // snow spray off the skis
    if (Math.random() < 0.7)
      g.parts.push({ s: g.ps - 30, h: 4, vs: -120 - Math.random() * 120, vh: 60 + Math.random() * 120, life: 0.45, t: 0, c: "#ffffff", r: 2 + Math.random() * 2.5 });
  }
  if (g.static > 0) g.static -= dt;

  const pS0 = g.ps - 12, pS1 = g.ps + 14, pH0 = g.ph, pH1 = g.ph + 56;
  for (const o of g.objs) {
    if (o.s > g.ps + 700) break;
    if (o.taken) continue;
    switch (o.kind) {
      case "star":
      case "gem":
      case "flake":
      case "letter":
      case "cocoa":
      case "sat": {
        const r = o.kind === "sat" ? 46 : o.kind === "flake" ? 12 : 17;
        const cs = clamp(o.s, pS0, pS1), ch = clamp(o.h, pH0, pH1);
        if (Math.hypot(o.s - cs, o.h - ch) < r) take(o);
        break;
      }
      case "house": {
        const a = Math.max(pS0, o.s), b = Math.min(pS1, o.s + C.HOUSE_W);
        if (a < b) {
          const top = Math.max(houseTop(a - o.s), houseTop(b - o.s), a < o.s + C.HOUSE_W / 2 && b > o.s + C.HOUSE_W / 2 ? houseTop(C.HOUSE_W / 2) : 0);
          if (pH0 < top - 5) return crash("house");
        }
        break;
      }
      case "gondola": // the snowman riding the lift lobs snowballs down at you
        if (o.s - g.ps < YETI_RANGE && o.s - g.ps > 40) {
          o.cool = (o.cool ?? 0.5) - dt;
          if (o.cool <= 0) throwBall(o, o.s + C.GONDOLA.w / 2, C.GONDOLA.lo + 20);
        }
        break;
      case "tunnel":
        if (pS1 > o.s && pS0 < o.e && pH1 > C.CEILING) return crash("tunnel");
        break;
      case "ramp":
        if (g.grounded && g.ps >= o.s && g.ps <= o.s + C.RAMP_W) launch(o);
        break;
      case "yeti":
        if (o.s - g.ps < YETI_RANGE && o.s - g.ps > 70) {
          o.cool -= dt;
          if (o.cool <= 0) throwBall(o, o.s + 18, -YETI_DOWN + 90);
        }
        break;
    }
  }

  for (const b of g.balls) {
    b.t += dt;
    if (b.t >= b.T && !b.done) {
      b.done = true;
      sound.fx("splat");
      burst(b.s1, 4, 14, ["#ffffff", "#d6e8f7"], 160, 0.5);
      if (Math.abs(g.ps - b.s1) < 26 && g.ph < 24) return crash("snowball");
    }
  }
  g.balls = g.balls.filter((b) => b.t < b.T + 0.05);

  const left_m = metersLeft();
  for (const [at, text] of [[1500, "SHRED! SHRED! SHRED!"], [1000, "MAXIMUM ALPINE!"], [500, "FULL SEND!"]])
    if (left_m <= at && !g.stingers.has(at)) {
      g.stingers.add(at);
      sound.shout(text);
      banner(text, "#ff4f6d", `${at} m to go`, 1.8);
    }

  if (g.bonusRoll) {
    g.bonusRoll.t += dt;
    if (g.bonusRoll.t >= 0.85 && !g.bonusRoll.done) {
      g.bonusRoll.done = true;
      addScore(g.bonusRoll.value, g.bonusRoll.s, g.bonusRoll.h, "#ffd23f", 34);
      sound.fx("bonus");
    }
  }

  // Big air: the camera climbs with you (and for the space jump, keeps the sky above you in view).
  const lead = g.air === "space" ? -60 : g.air === "super" || g.air === "long" ? 10 : 170;
  const target = Math.max(0, g.ph - lead);
  g.camH += (target - g.camH) * Math.min(1, dt * (g.air && g.air !== "jump" ? 14 : 5));

  if (g.ps >= C.COURSE_PX) finish();
}

function houseTop(rel) {
  // Matches the drawn cabin: low eave uphill, peak in the middle, higher eave downhill.
  const drop = C.HOUSE_W * SN, eave = HOUSE_ROOF * 0.62, peak = drop / 2 + HOUSE_ROOF + 4;
  const half = C.HOUSE_W / 2;
  return rel < half ? lerp(eave, peak, rel / half) : lerp(peak, drop + eave, (rel - half) / half);
}

function land() {
  const big = g.air && g.air !== "jump";
  g.ph = 0;
  g.vy = 0;
  g.grounded = true;
  g.air = null;
  g.spin = 0;
  g.spinRate = 0;
  g.grav = C.G;
  sound.fx("land");
  burst(g.ps, 2, big ? 26 : 8, ["#ffffff", "#e3f2ff"], big ? 260 : 140, 0.6);
}

function launch(o) {
  const L = C.LAUNCH[o.type];
  g.grounded = false;
  g.vy = L.vy;
  g.grav = L.g;
  g.air = o.type;
  g.ph = 1;
  if (o.type === "super") {
    g.spinRate = (-Math.PI * 2) / ((2 * L.vy) / L.g);
    g.static = 1.2;
    banner("SUPER JUMP!", "#ff4f6d");
    sound.fx("ramp");
  } else if (o.type === "long") {
    banner("LONG JUMP!", "#4fa3ff");
    sound.fx("ramp");
  } else if (o.type === "space") {
    g.static = 2.5;
    banner("SPACE JUMP!!!", "#c77dff", "", 2.2);
    sound.fx("space");
    sound.shout("To space!");
  } else sound.fx("jump");
}

function take(o) {
  o.taken = true;
  const H0 = o.h;
  switch (o.kind) {
    case "star":
      addScore(100, o.s, H0, "#ffd23f");
      sound.fx("star");
      g.stars++;
      break;
    case "gem":
      addScore(150, o.s, H0, "#7fe3ff");
      sound.fx("gem");
      g.stars++;
      break;
    case "flake":
      addScore(25, o.s, H0, "#ffffff", 16);
      sound.fx("flake");
      g.stars++;
      break;
    case "letter":
      g.letters.add(o.ch);
      addScore(250, o.s, H0, Art.LETTER_COLORS[o.ch], 24);
      sound.fx("letter");
      burst(o.s, o.h, 14, [Art.LETTER_COLORS[o.ch], "#fff"]);
      if (g.letters.size === 6) {
        g.score += 5000;
        banner("A·L·P·I·N·E  BONUS!", "#ffd23f", "+5000", 2.2);
        sound.fx("bonus");
      }
      break;
    case "cocoa":
      g.cocoa = !g.cocoa;
      addScore(50, o.s, H0, "#ffb3a7");
      banner("COCOA MODE!", "#ff9b85", "new tune unlocked", 1.8);
      sound.fx("bonus");
      sound.play(g.cocoa ? "cocoa" : "shred");
      break;
    case "sat":
      g.satHit = true;
      g.bonusRoll = { t: 0, value: 1000 + Math.floor(Math.random() * 2000), s: o.s, h: o.h + 30 };
      sound.fx("beep");
      sound.fx("roll");
      burst(o.s, o.h, 24, ["#ffd23f", "#2f5bd3", "#fff"], 300, 1);
      banner("RANDOM BONUS!", "#ffd23f", "", 1.6);
      break;
  }
  if (o.group) {
    const gr = g.groups[o.group];
    if (++gr.got === gr.total && gr.total >= 5) {
      g.score += 500;
      pop(o.s + 30, o.h + 40, "PERFECT! +500", "#ff4fa3", 26);
      sound.fx("perfect");
    }
  }
}

function throwBall(o, s0 = o.s + 18, h0 = 150) {
  const T = 1.1;
  let s1 = g.ps + C.SPEED * T + lerp(-25, 35, g.rand());
  // Never make you dodge a snowball and jump a cabin at the same moment.
  if (g.objs.some((h) => h.kind === "house" && s1 > h.s - 320 && s1 < h.s + C.HOUSE_W + 260)) return (o.cool = 0.3);
  o.cool = 1.25;
  g.balls.push({ s0, h0, s1, T, t: 0 });
  sound.fx("throw");
}

function metersLeft() {
  return Math.max(0, Math.ceil(C.COURSE_M - g.ps / C.PX_PER_M));
}

function crash(kind) {
  mode = "crash";
  modeT = 0;
  g.crash = { kind, at: Math.round(g.ps / C.PX_PER_M), s: g.ps, h: g.ph, vs: kind === "gondola" || kind === "tunnel" ? -60 : 120, vh: 380, rot: 0 };
  g.static = 0;
  sound.fx(kind === "tunnel" || kind === "gondola" ? "bonk" : "crash");
  sound.fx("crash");
  sound.stopMusic();
  burst(g.ps, g.ph + 20, 30, ["#ffffff", "#d6e8f7", "#ffd23f"], 300, 0.9);
  banner("WIPEOUT!", "#ff4f6d", "", 2);
}

function updateCrash(dt) {
  const c = g.crash;
  g.camS += C.SPEED * Math.max(0, 1 - modeT * 1.6) * dt;
  c.vh -= 1300 * dt;
  c.s += c.vs * dt;
  c.h += c.vh * dt;
  c.rot += 11 * dt * Math.max(0, 1 - modeT / 1.4);
  if (c.h < 0) {
    c.h = 0;
    c.vh = Math.abs(c.vh) * 0.35;
    c.vs *= 0.6;
  }
  const target = Math.max(0, c.h - 170);
  g.camH += (target - g.camH) * Math.min(1, dt * 4);
  if (modeT > 2.1) endRun(false);
}

function finish() {
  mode = "finish";
  modeT = 0;
  g.score += 5000;
  banner("FINISH!", "#7CFC00", "+5000", 2.5);
  sound.stopMusic();
  sound.fx("fanfare");
  sound.shout("Champion!");
  burst(g.ps, 80, 60, ["#ff4f6d", "#ffd23f", "#4fa3ff", "#7CFC00", "#c77dff"], 400, 1.6);
}

function updateFinish(dt) {
  const k = Math.max(0, 1 - modeT / 2.2);
  g.camS += C.SPEED * k * dt;
  g.ps = g.camS + g.off;
  if (!g.grounded) {
    g.vy -= g.grav * dt;
    g.ph += g.vy * dt;
    if (g.ph <= 0) land();
  }
  g.camH += (0 - g.camH) * Math.min(1, dt * 4);
  if (Math.random() < 0.3) burst(g.ps + 200 * Math.random(), 150 + Math.random() * 150, 3, ["#ff4f6d", "#ffd23f", "#4fa3ff", "#7CFC00"], 120, 1.2);
  if (modeT > 3.2) endRun(true);
}

function endRun(finished) {
  const best = +localStorage.getItem(BEST_KEY) || 0;
  result = {
    finished,
    score: g.score,
    left: finished ? 0 : metersLeft(),
    best: Math.max(best, g.score),
    newBest: g.score > best,
    compare: g.lastScore == null ? null : g.score > g.lastScore ? "better" : g.score < g.lastScore ? "worse" : "same",
    kind: g.crash?.kind,
    at: g.crash?.at ?? null,
    letters: g.letters.size,
    sat: !!g.satHit,
    trace: g.trace,
    stars: g.stars,
    starTotal: g.starTotal,
  };
  localStorage.setItem(BEST_KEY, String(result.best));
  localStorage.setItem(LAST_KEY, String(g.score));
  mode = "over";
  modeT = 0;
  if (!finished) sound.fx("over");
  else sound.play("shred");
  if (params.has("report")) {
    const el = document.getElementById("report") || document.body.appendChild(Object.assign(document.createElement("pre"), { id: "report" }));
    el.textContent = JSON.stringify(result);
    document.title = "RESULT " + JSON.stringify(result);
  }
}

function updateParticles(dt) {
  for (const p of g.parts) {
    p.t += dt;
    p.s += p.vs * dt;
    p.h += p.vh * dt;
    p.vh -= 500 * dt;
  }
  g.parts = g.parts.filter((p) => p.t < p.life);
  for (const p of g.pops) p.t += dt;
  g.pops = g.pops.filter((p) => p.t < 1.1);
  if (g.banner) {
    g.banner.t += dt;
    if (g.banner.t > g.banner.dur) g.banner = null;
  }
}

// An autopilot, for testing that the course can be cleared (?bot).
function bot() {
  for (const k of ["ArrowLeft", "ArrowRight", "ArrowUp"]) keys[k] = false;
  const near = (kind, a, b) => g.objs.find((o) => o.kind === kind && o.s + (o.kind === "tunnel" ? o.e - o.s : 70) > g.ps + a && o.s < g.ps + b);
  const safeToJump = !g.objs.some((o) => o.kind === "tunnel" && g.ps + 300 > o.s - 20 && g.ps < o.e + 20);
  if (g.grounded) {
    const h = g.objs.find((o) => o.kind === "house" && o.s - g.ps > 30 && o.s - g.ps < 64);
    if (h && safeToJump) keys.ArrowUp = true;
    const houseSoon = g.objs.some((o) => o.kind === "house" && o.s - g.ps > -90 && o.s - g.ps < 260);
    for (const b of g.balls) {
      const remain = b.T - b.t;
      if (Math.abs(b.s1 - (g.ps + C.SPEED * remain)) < 40) {
        const land = g.ps + C.SPEED * 0.8;
        const landClear = !g.objs.some((o) => o.kind === "house" && o.s < land + 30 && o.s + C.HOUSE_W > land - 40);
        if (remain > 0.35) keys[houseSoon ? "ArrowRight" : "ArrowLeft"] = true;
        else if (remain < 0.25 && safeToJump && landClear) keys.ArrowUp = true;
      }
    }
    if (!keys.ArrowLeft && g.off > START_OFF + 10) keys.ArrowLeft = true;
    if (!keys.ArrowLeft && g.off < START_OFF - 10) keys.ArrowRight = true;
  } else if (g.air === "space" && g.vy > 0) {
    const sat = g.objs.find((o) => o.kind === "sat" && !o.taken);
    if (sat) {
      const at = g.ps + (C.SPEED * g.vy) / g.grav;
      if (at < sat.s - 10) keys.ArrowRight = true;
      else if (at > sat.s + 10) keys.ArrowLeft = true;
    }
  }
}

// ------------------------------------------------------------------- render
function P(s, h) {
  return [AX + (s - g.camS) * CS, AY + (s - g.camS) * SN - h + g.camH];
}
const onScreen = (s, pad = 300) => s > g.camS - 400 - pad && s < g.camS + 900 + pad;

function render() {
  const space = clamp((g.camH - 150) / 900, 0, 1);
  drawSky(space);
  drawSlope();
  drawBackObjects();
  if (mode !== "title") drawPlayer();
  drawFrontObjects();
  drawParticles();
  if (mode === "title") return drawTitle();
  drawHUD();
  drawBanner();
  if (mode === "ready") drawReady();
  if (touch.on && (mode === "play" || mode === "ready")) drawButtons();
  if (paused) drawPaused();
  if (mode === "over") drawResults();
}

function drawSky(space) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, mixColor("#2f7de1", "#02030a", space));
  sky.addColorStop(1, mixColor("#cbe9ff", "#0b0d2a", space));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  if (space > 0) {
    ctx.fillStyle = `rgba(255,255,255,${space})`;
    for (const [x, y, r] of SCENE.stars) ctx.fillRect(x, ((y + g.camH * 0.08) % (H * 2)) - H * 0.3, r, r);
  }
  // sun
  const sy = 92 + g.camH * 0.12;
  if (sy < H + 80 && space < 0.95) {
    ctx.globalAlpha = 1 - space;
    const glow = ctx.createRadialGradient(812, sy, 10, 812, sy, 110);
    glow.addColorStop(0, "rgba(255,244,180,0.9)");
    glow.addColorStop(1, "rgba(255,244,180,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(700, sy - 110, 224, 220);
    ctx.beginPath();
    ctx.arc(812, sy, 40, 0, Math.PI * 2);
    ctx.fillStyle = "#fff4b0";
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // clouds
  ctx.fillStyle = `rgba(255,255,255,${0.85 * (1 - space)})`;
  for (const [cx, cy, k] of SCENE.clouds) {
    const x = ((((cx - g.camS * 0.06 - clock * 8) % 2040) + 2040) % 2040) - 200;
    const y = cy + g.camH * 0.2;
    for (const [dx, dy, r] of [[0, 0, 26], [28, -12, 32], [60, 0, 24], [30, 8, 24]]) {
      ctx.beginPath();
      ctx.arc(x + dx * k, y + dy * k, r * k, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // mountain ranges
  drawRange(SCENE.far, 0.05, mixColor("#9cc3ec", "#20264a", space), "#ffffff", 0.3);
  drawRange(SCENE.near, 0.12, mixColor("#6f9fd6", "#191d3a", space), "#eef6ff", 0.45);
}

function drawRange(pts, factor, color, snow, vk) {
  const off = -((g.camS * CS * factor) % 1920);
  const dy = g.camH * vk;
  for (const base of [off, off + 1920]) {
    if (base > W || base + 1920 < 0) continue;
    ctx.beginPath();
    ctx.moveTo(base, H + 400);
    for (const [x, y] of pts) ctx.lineTo(base + x, y + dy);
    ctx.lineTo(base + 1920, H + 400);
    ctx.fillStyle = color;
    ctx.fill();
    // snow caps
    ctx.fillStyle = snow;
    for (let i = 1; i < pts.length - 1; i++) {
      const [x, y] = pts[i];
      if (y > pts[i - 1][1] || y > pts[i + 1][1]) continue;
      const [lx, ly] = pts[i - 1], [rx, ry] = pts[i + 1];
      ctx.beginPath();
      ctx.moveTo(base + x, y + dy);
      ctx.lineTo(base + lerp(x, lx, 0.3), lerp(y, ly, 0.3) + dy);
      ctx.lineTo(base + lerp(x, lx, 0.15), lerp(y, ly, 0.22) + dy + 6);
      ctx.lineTo(base + x, y + dy + 4);
      ctx.lineTo(base + lerp(x, rx, 0.15), lerp(y, ry, 0.22) + dy + 6);
      ctx.lineTo(base + lerp(x, rx, 0.3), lerp(y, ry, 0.3) + dy);
      ctx.fill();
    }
  }
}

function drawSlope() {
  // the village past the finish, sitting on the snow
  for (let i = 0; i < 7; i++) {
    const s = C.COURSE_PX + 260 + i * 190;
    if (!onScreen(s)) continue;
    const [x, y] = P(s, -4);
    ctx.save();
    ctx.translate(x, y);
    if (i === 3) Art.drawChurch(ctx);
    else Art.drawChalet(ctx, 70 + (i % 3) * 12, 46 + (i % 2) * 10, ["#c67b4e", "#e9c46a", "#e76f51", "#a8dadc"][i % 4]);
    ctx.restore();
  }
  // the snow
  const [x0, y0] = P(g.camS - 900, 0);
  const [x1, y1] = P(g.camS + 2400, 0);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.lineTo(x1, H + 2000);
  ctx.lineTo(x0, H + 2000);
  ctx.closePath();
  const snow = ctx.createLinearGradient(0, AY + g.camH - 100, 0, AY + g.camH + 500);
  snow.addColorStop(0, "#ffffff");
  snow.addColorStop(1, "#d3e9fb");
  ctx.fillStyle = snow;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#9cc7ea";
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  // little bumps for a sense of speed
  ctx.strokeStyle = "rgba(140,185,225,0.55)";
  ctx.lineWidth = 2.5;
  for (const b of SCENE.bumps) {
    if (!onScreen(b.s)) continue;
    const [x, y] = P(b.s, 0);
    ctx.beginPath();
    ctx.ellipse(x, y + b.down, b.w, 4, SLOPE, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  }
  // small trees just down the slope face, behind you
  for (const t of SCENE.bgTrees) {
    if (!onScreen(t.s)) continue;
    const [x, y] = P(t.s, -t.down);
    ctx.save();
    ctx.translate(x, y);
    Art.drawPine(ctx, t.k);
    ctx.restore();
  }
}

function drawBackObjects() {
  for (const o of g.objs) {
    if (o.kind === "tunnel") {
      if (o.e < g.camS - 500 || o.s > g.camS + 1300) continue;
      const pts = [P(o.s, 0), P(o.e, 0), P(o.e, C.CEILING), P(o.s, C.CEILING)];
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fillStyle = "rgba(42,46,74,0.85)";
      ctx.fill();
      continue;
    }
    if (o.kind === "gondola" && onScreen(o.s, 900)) {
      // the cable, held up by lift towers standing in the snow
      const [ax, ay] = P(o.s - 260, 250), [bx, by] = P(o.s + 330, 250);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = INK2;
      ctx.stroke();
      for (const ts of [o.s - 260, o.s + 330]) {
        if (!onScreen(ts)) continue;
        const [x0, y0] = P(ts, -6), [x1, y1] = P(ts, 262);
        ctx.save();
        ctx.translate(x0, y0);
        Art.drawLiftTower(ctx, y0 - y1);
        ctx.restore();
      }
    }
    if (!onScreen(o.s)) continue;
    if (o.kind === "yeti") {
      // standing on its snow mound just beside the run, down the slope face
      const [x, y] = P(o.s, -YETI_DOWN);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1.3, 1.3);
      Art.drawYeti(ctx, clock, o.cool < 0.45 && o.s - g.ps < YETI_RANGE && o.s - g.ps > 70 ? 1 - o.cool / 0.45 : 0);
      ctx.restore();
    }
  }
  // snowball shadows
  for (const b of g.balls) {
    const k = b.t / b.T;
    const [x, y] = P(b.s1, 0);
    ctx.fillStyle = `rgba(30,50,90,${0.15 + 0.35 * k})`;
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 6 + 16 * k, 3 + 4 * k, SLOPE, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const o of g.objs) {
    if (!onScreen(o.s) || o.taken) continue;
    const t = clock + o.s * 0.01;
    switch (o.kind) {
      case "ramp": {
        const [x, y] = P(o.s, 0);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(SLOPE);
        Art.drawRamp(ctx, o.type, C.RAMP_W);
        ctx.restore();
        break;
      }
      case "house": {
        const [x, y] = P(o.s + C.HOUSE_W / 2, 0);
        ctx.save();
        ctx.translate(x, y);
        Art.drawHouse(ctx, C.HOUSE_W * CS, HOUSE_ROOF, C.HOUSE_W * SN, o.variant, t);
        ctx.restore();
        break;
      }
      case "gondola": {
        const [x, y] = P(o.s + C.GONDOLA.w / 2, 250);
        ctx.save();
        ctx.translate(x, y);
        const near = o.s - g.ps < YETI_RANGE && o.s - g.ps > 40;
        Art.drawGondola(ctx, t, 250 - C.GONDOLA.hi, 250 - C.GONDOLA.lo, near && o.cool < 0.45 ? 1 - o.cool / 0.45 : 0);
        ctx.restore();
        break;
      }
    }
  }
  if (mode !== "title") {
    const [x, y] = P(C.COURSE_PX, 0);
    if (x < W + 200) {
      ctx.save();
      ctx.translate(x, y);
      Art.drawFinish(ctx, clock);
      ctx.restore();
    }
  }
  for (const o of g.objs) {
    if (!onScreen(o.s) || o.taken) continue;
    const t = clock + o.s * 0.01;
    const draw = {
      star: () => Art.drawStar(ctx, 15, t),
      gem: () => Art.drawGem(ctx, 15, t),
      flake: () => Art.drawFlake(ctx, 10, t),
      letter: () => Art.drawLetter(ctx, o.ch, t),
      cocoa: () => Art.drawCocoa(ctx, t),
      sat: () => {
        Art.drawSatellite(ctx, t);
        ctx.font = '900 18px "Arial Black", Impact, sans-serif';
        ctx.textAlign = "center";
        ctx.lineWidth = 4;
        ctx.strokeStyle = Art.INK;
        ctx.fillStyle = "#ffd23f";
        const bob = Math.sin(clock * 5) * 4;
        ctx.strokeText("? RANDOM ?", 0, 70 + bob);
        ctx.fillText("? RANDOM ?", 0, 70 + bob);
      },
    }[o.kind];
    if (!draw) continue;
    const [x, y] = P(o.s, o.h);
    ctx.save();
    ctx.translate(x, y);
    draw();
    ctx.restore();
  }
}
const INK2 = "#3a3f55";

function drawPlayer() {
  if (mode === "crash") {
    const c = g.crash;
    const [x, y] = P(c.s, c.h);
    ctx.save();
    ctx.translate(x, y - 24);
    ctx.rotate(SLOPE + c.rot);
    ctx.translate(0, 24);
    Art.drawSkier(ctx, avatar, "jump", clock);
    ctx.restore();
    // dizzy stars
    for (let i = 0; i < 3; i++) {
      const a = clock * 5 + (i * Math.PI * 2) / 3;
      ctx.save();
      ctx.translate(x + Math.cos(a) * 28, y - 80 + Math.sin(a) * 8);
      Art.drawStar(ctx, 7, 0);
      ctx.restore();
    }
    return;
  }
  // shadow on the snow while airborne
  if (!g.grounded) {
    const [sx, sy] = P(g.ps, 0);
    const k = clamp(1 - g.ph / 400, 0.2, 1);
    ctx.fillStyle = `rgba(30,50,90,${0.25 * k})`;
    ctx.beginPath();
    ctx.ellipse(sx, sy + 2, 34 * k, 6 * k, SLOPE, 0, Math.PI * 2);
    ctx.fill();
  }
  const [x, y] = P(g.ps, g.ph);
  let ang = SLOPE, pose = "tuck";
  if (!g.grounded) {
    pose = "jump";
    ang = SLOPE - clamp(g.vy / 2200, -0.35, 0.45);
    if (g.air === "super") ang = SLOPE + g.spin;
    if (g.air === "long") pose = "glide";
    if (g.air === "space") {
      pose = g.vy > 0 ? "rocket" : "jump";
      ang = g.vy > 0 ? -0.1 : SLOPE - clamp(g.vy / 2200, -0.35, 0.45);
    }
  }
  ctx.save();
  ctx.translate(x, y - 28);
  ctx.rotate(ang);
  ctx.translate(0, 28);
  Art.drawSkier(ctx, avatar, pose, clock);
  ctx.restore();
  if (g.air === "space" && g.vy > 0) {
    // rocket flame
    for (let i = 0; i < 3; i++)
      g.parts.push({ s: g.ps - 10 + Math.random() * 20, h: g.ph - 6, vs: -40 + Math.random() * 80, vh: -260, life: 0.35, t: 0, c: ["#ffd23f", "#ff9f1c", "#ff4f6d"][i], r: 4 + Math.random() * 4 });
  }
  if (DEBUG) {
    const [a, b] = P(g.ps - 12, g.ph), [c2, d] = P(g.ps + 14, g.ph + 56);
    ctx.strokeStyle = "red";
    ctx.strokeRect(a, d, c2 - a, b - d);
  }
}

function drawFrontObjects() {
  for (const b of g.balls) {
    const k = b.t / b.T;
    const s = lerp(b.s0, b.s1, k), h = lerp(b.h0, 0, k) + 140 * 4 * k * (1 - k);
    const [x, y] = P(s, h);
    ctx.save();
    ctx.translate(x, y);
    Art.drawSnowball(ctx);
    ctx.restore();
  }
  for (const o of g.objs) {
    if (o.kind !== "tunnel" || o.e < g.camS - 500 || o.s > g.camS + 1300) continue;
    // the rock roof, in front of the skier
    const r = rng(o.s);
    const top = [];
    for (let s = o.e + 40; s >= o.s - 40; s -= 60) top.push(P(s, C.CEILING + 190 + r() * 90));
    const lip = [P(o.s - 30, C.CEILING), P(o.e + 30, C.CEILING)];
    ctx.beginPath();
    ctx.moveTo(...lip[0]);
    ctx.lineTo(...lip[1]);
    for (const p of top) ctx.lineTo(...p);
    ctx.closePath();
    ctx.fillStyle = "#6c757d";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = Art.INK;
    ctx.stroke();
    // snow on top, icicles below
    ctx.beginPath();
    top.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.lineWidth = 12;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();
    ctx.fillStyle = "#cfefff";
    for (let s = o.s; s < o.e; s += 34) {
      const [x, y] = P(s, C.CEILING);
      ctx.beginPath();
      ctx.moveTo(x - 6, y - 1);
      ctx.lineTo(x, y + 14 + (s % 3) * 4);
      ctx.lineTo(x + 6, y + 2);
      ctx.fill();
    }
  }
  for (const t of SCENE.fgTrees) {
    if (!onScreen(t.s)) continue;
    const [x, y] = P(t.s, -t.down);
    ctx.save();
    ctx.translate(x, y);
    Art.drawPine(ctx, t.k);
    ctx.restore();
  }
}

function drawParticles() {
  for (const p of g.parts) {
    const [x, y] = P(p.s, p.h);
    ctx.globalAlpha = 1 - p.t / p.life;
    ctx.fillStyle = p.c;
    ctx.beginPath();
    ctx.arc(x, y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const p of g.pops) {
    const [x, y] = P(p.s, p.h + p.t * 70);
    ctx.globalAlpha = 1 - Math.max(0, p.t - 0.6) / 0.5;
    text(p.text, x, y, p.size, p.color, "center");
  }
  ctx.globalAlpha = 1;
  if (g.bonusRoll && !g.bonusRoll.done) {
    const [x, y] = P(g.bonusRoll.s, g.bonusRoll.h);
    text(String(1000 + Math.floor(Math.random() * 2000)), x, y, 34, "#ffd23f", "center");
  }
}

function text(str, x, y, size, color = "#fff", align = "left", stroke = Art.INK) {
  ctx.font = `900 ${size}px "Arial Black", Impact, system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(3, size / 5);
  ctx.strokeStyle = stroke;
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function drawHUD() {
  const noisy = g.static > 0;
  text("SCORE", 18, 30, 14, "#cfe6ff");
  text(String(g.score).padStart(6, "0"), 18, 62, 32, "#fff");
  "ALPINE".split("").forEach((ch, i) => {
    const has = g.letters.has(ch);
    ctx.save();
    ctx.translate(30 + i * 30, 88);
    ctx.globalAlpha = has ? 1 : 0.35;
    if (has) Art.drawLetter(ctx, ch, 0, 24);
    else {
      ctx.beginPath();
      ctx.roundRect(-12, -12, 24, 24, 6);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = Art.INK;
      ctx.stroke();
      ctx.fillStyle = Art.INK;
      ctx.font = '900 15px "Arial Black", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(ch, 0, 1);
    }
    ctx.restore();
  });
  const m = mode === "title" ? C.COURSE_M : metersLeft();
  text(`${m} m`, W - 20, 52, 36, m <= 500 ? "#ff8fa3" : "#fff", "right");
  const bw = 200, bx = W - 20 - bw;
  ctx.fillStyle = "rgba(29,35,51,0.6)";
  ctx.beginPath();
  ctx.roundRect(bx, 62, bw, 10, 5);
  ctx.fill();
  ctx.fillStyle = "#7CFC00";
  ctx.beginPath();
  ctx.roundRect(bx, 62, bw * (1 - m / C.COURSE_M), 10, 5);
  ctx.fill();
  // mute toggle
  ctx.save();
  ctx.translate(W - 26, 94);
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.strokeStyle = Art.INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-10, -4);
  ctx.lineTo(-5, -4);
  ctx.lineTo(1, -10);
  ctx.lineTo(1, 10);
  ctx.lineTo(-5, 4);
  ctx.lineTo(-10, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  if (sound.muted) {
    ctx.moveTo(5, -5);
    ctx.lineTo(13, 5);
    ctx.moveTo(13, -5);
    ctx.lineTo(5, 5);
  } else {
    ctx.arc(2, 0, 7, -0.8, 0.8);
    ctx.moveTo(6, -10);
    ctx.arc(2, 0, 12, -0.8, 0.8);
  }
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
  if (g.cocoa) {
    ctx.save();
    ctx.translate(W - 64, 98);
    ctx.scale(0.6, 0.6);
    Art.drawCocoa(ctx, clock);
    ctx.restore();
  }
  // TV-static over the HUD during big stunts
  if (noisy) {
    for (const [x, y, w, h] of [[10, 10, 190, 100], [W - 230, 10, 220, 70]]) {
      for (let i = 0; i < 260; i++) {
        const v = Math.floor(Math.random() * 255);
        ctx.fillStyle = `rgba(${v},${v},${v},0.85)`;
        ctx.fillRect(x + Math.random() * w, y + Math.random() * h, 4, 3);
      }
      if (Math.random() < 0.5) {
        ctx.fillStyle = "rgba(255,255,255,0.25)";
        ctx.fillRect(x, y + Math.random() * h, w, 6);
      }
    }
  }
}

function drawBanner() {
  const b = g.banner;
  if (!b) return;
  const k = Math.min(1, b.t / 0.15);
  const scale = 0.4 + 0.6 * k + Math.max(0, 0.15 - Math.abs(b.t - 0.2)) * 1.2;
  const fade = 1 - clamp((b.t - (b.dur - 0.3)) / 0.3, 0, 1);
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(W / 2, g.air === "space" ? 440 : 200);
  ctx.scale(scale, scale);
  ctx.rotate(Math.sin(clock * 20) * 0.02);
  text(b.text, 0, 0, b.text.length > 14 ? 46 : 64, b.color, "center");
  if (b.sub) text(b.sub, 0, 44, 24, "#fff", "center");
  ctx.restore();
}

function drawReady() {
  const k = modeT % 0.65 / 0.65;
  ctx.save();
  ctx.translate(W / 2, 230);
  ctx.scale(1 + 0.1 * (1 - k), 1 + 0.1 * (1 - k));
  text("GET READY!", 0, 0, 64, "#ffd23f", "center");
  ctx.restore();
  text("← → move     ↑ / SPACE jump", W / 2, 290, 20, "#fff", "center");
  text("jump the cabins • stay low in tunnels • dodge the snowballs from yetis and the ski lift", W / 2, 320, 15, "#cfe6ff", "center");
}

function drawButtons() {
  for (const [name, [x, y, r]] of Object.entries(BTN)) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = touch[name] ? "rgba(255,255,255,0.55)" : "rgba(255,255,255,0.28)";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(29,35,51,0.5)";
    ctx.stroke();
    text(name === "left" ? "◀" : name === "right" ? "▶" : "JUMP", x, y + (name === "jump" ? 9 : 12), name === "jump" ? 24 : 34, "#fff", "center");
  }
}

function drawPaused() {
  ctx.fillStyle = "rgba(10,14,30,0.55)";
  ctx.fillRect(0, 0, W, H);
  text("PAUSED", W / 2, H / 2, 64, "#fff", "center");
  text(touch.on ? "tap to keep skiing" : "press P to keep skiing", W / 2, H / 2 + 44, 22, "#cfe6ff", "center");
}

function drawTitle() {
  ctx.fillStyle = "rgba(10,20,50,0.18)";
  ctx.fillRect(0, 0, W, H);
  // title, in icy block letters with snow on top
  ctx.save();
  ctx.translate(W / 2, 175);
  ctx.rotate(-0.06);
  ctx.drawImage(titleArt(), -titleArt().width / 2, -titleArt().height / 2);
  ctx.restore();
  // the player's skier, flying across
  ctx.save();
  ctx.translate(W / 2 + 250, 300 + Math.sin(clock * 3) * 8);
  ctx.rotate(-0.25 + Math.sin(clock * 3) * 0.05);
  ctx.scale(1.5, 1.5);
  Art.drawSkier(ctx, avatar, "jump", clock);
  ctx.restore();
  const blink = Math.sin(clock * 5) > -0.3;
  if (blink) text(touch.on ? "TAP TO START" : "PRESS ENTER TO START", W / 2, 350, 30, "#ffd23f", "center");
  text("← → move    ↑ / SPACE jump    M mute    P pause", W / 2, 392, 18, "#fff", "center");
  text("Grab stars • spell A-L-P-I-N-E • hit the SPACE ramp • reach the village", W / 2, 420, 16, "#cfe6ff", "center");
  const best = +localStorage.getItem(BEST_KEY) || 0;
  if (best) text(`BEST ${best}`, W / 2, 462, 22, "#7CFC00", "center");
  text("An homage to Aggressive Alpine Skiing (Mausland, 2005)", W / 2, H - 18, 14, "#e8f6ff", "center");
}

// The title lettering: icy blue block letters with snow piled on top, drawn once.
let titleCanvas = null;
function titleArt() {
  if (titleCanvas) return titleCanvas;
  const c = document.createElement("canvas");
  c.width = 760;
  c.height = 260;
  const t = c.getContext("2d");
  const words = [["ALPINE", 110, 100], ["SKIING", 228, 118]];
  t.textAlign = "center";
  t.lineJoin = "round";
  // 1. letters
  for (const [w, y, size] of words) {
    t.font = `900 ${size}px "Arial Black", Impact, sans-serif`;
    const grad = t.createLinearGradient(0, y - size * 0.75, 0, y);
    grad.addColorStop(0, "#d9f0ff");
    grad.addColorStop(1, "#3d8bff");
    t.fillStyle = grad;
    t.fillText(w, 380, y);
  }
  // 2. snow on the top of each letter only
  t.globalCompositeOperation = "source-atop";
  t.fillStyle = "#ffffff";
  for (const [, y, size] of words) {
    const top = y - size * 0.73;
    t.beginPath();
    t.moveTo(0, top - 20);
    t.lineTo(760, top - 20);
    for (let x = 760; x >= 0; x -= 19) t.lineTo(x, top + 13 + Math.sin(x * 0.21) * 5 + (x % 57 < 10 ? 9 : 0));
    t.closePath();
    t.fill();
  }
  // 3. outline behind everything
  t.globalCompositeOperation = "destination-over";
  for (const [w, y, size] of words) {
    t.font = `900 ${size}px "Arial Black", Impact, sans-serif`;
    t.lineWidth = 16;
    t.strokeStyle = Art.INK;
    t.strokeText(w, 380, y);
  }
  return (titleCanvas = c);
}

function drawResults() {
  const r = result;
  const k = Math.min(1, modeT / 0.3);
  ctx.fillStyle = `rgba(10,14,30,${0.55 * k})`;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, 110 + (1 - k) * -40);
  text(r.finished ? "YOU MADE IT!" : "WIPEOUT!", 0, 0, 60, r.finished ? "#7CFC00" : "#ff4f6d", "center");
  ctx.restore();
  text(`SCORE  ${r.score}`, W / 2, 190, 40, "#fff", "center");
  if (r.newBest) text("NEW BEST!", W / 2, 228, 26, "#ffd23f", "center");
  else text(`BEST  ${r.best}`, W / 2, 228, 22, "#cfe6ff", "center");
  if (r.compare === "better") text("BETTER THAN LAST TIME!", W / 2, 278, 28, "#7CFC00", "center");
  if (r.compare === "worse") text("WORSE THAN LAST TIME...", W / 2, 278, 28, "#ff8fa3", "center");
  if (r.compare === "same") text("SAME AS LAST TIME!", W / 2, 278, 28, "#ffd23f", "center");
  const lines = [
    r.finished ? "You skied all 2450 m into the village!" : `${r.left} m to go`,
    `Pickups ${r.stars}/${r.starTotal}     Letters ${r.letters}/6`,
  ];
  lines.forEach((l, i) => text(l, W / 2, 330 + i * 30, 20, "#fff", "center"));
  const tips = {
    house: "TIP: press ↑ to jump over the cabins!",
    gondola: "TIP: don't jump under a gondola. Stay low!",
    tunnel: "TIP: keep your head down in the tunnels. No jumping!",
    snowball: "TIP: watch for snowball shadows. Jump or slow down!",
  };
  if (r.kind) text(tips[r.kind], W / 2, 410, 20, "#ffd23f", "center");
  if (modeT > 0.8 && Math.sin(clock * 5) > -0.3)
    text(touch.on ? "TAP TO GO AGAIN" : "ENTER TO GO AGAIN   •   ESC FOR TITLE", W / 2, 480, 24, "#fff", "center");
}

// --------------------------------------------------------------------- loop
let last = performance.now();
let acc = 0;
const STEP = 1 / 120;
function frame(now) {
  acc += Math.min(0.1, (now - last) / 1000);
  last = now;
  while (acc >= STEP) {
    update(STEP);
    acc -= STEP;
  }
  render();
  requestAnimationFrame(frame);
}
newRun();
if (params.has("auto") || params.has("sim")) start();
// ?sim&bot&report: play the whole run instantly, for testing.
if (params.has("sim")) for (let i = 0; i < 120 * 200 && mode !== "over"; i++) update(STEP);
// ?simfor=SECONDS: fast-forward, then freeze on that moment (for screenshots).
const simfor = parseFloat(params.get("simfor"));
if (simfor) {
  if (mode === "title") start();
  for (let i = 0; i < simfor * 120; i++) update(STEP);
  render();
} else requestAnimationFrame(frame);
