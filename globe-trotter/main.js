// Globe Trotter: name every country in a region. Fewest guesses wins. One trip a day.
import { GeoMap, REGIONS } from "./map.js";
import { buildIndex, check } from "./match.js";
import * as sfx from "./sound.js";

const GIVE_UP_AFTER = 0, GIVE_UP_COST = 5;
const KEY = "globe-trotter-v1";
const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
if (params.has("reset")) localStorage.removeItem(KEY);

// ------------------------------------------------------------------ dates
const pad2 = (n) => String(n).padStart(2, "0");
const dayKey = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const now = () => (params.get("day") ? new Date(params.get("day") + "T12:00:00") : new Date());
const today = () => dayKey(now());
const yesterday = () => {
  const d = now();
  d.setDate(d.getDate() - 1);
  return dayKey(d);
};
const prettyDay = (k) => new Date(k + "T12:00:00").toLocaleDateString(undefined, { month: "short", day: "numeric" });

// Everyone gets the same order for the same day and region.
function seeded(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 3432918353), (h = (h << 13) | (h >>> 19));
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

// ------------------------------------------------------------------ state
let DATA, FLAGS, INDEX, BY_ID;
let store = load();
let map = null, inset = null;
let busy = false;

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY)) || {};
    if (s.trip && s.trip.day !== today()) s.trip = null;
    return { streak: 0, lastDone: null, ...s };
  } catch {
    return { streak: 0, lastDone: null, trip: null };
  }
}
const save = () => localStorage.setItem(KEY, JSON.stringify(store));
const currentStreak = () => (store.lastDone === today() || store.lastDone === yesterday() ? store.streak : 0);
const trip = () => store.trip;
const current = () => BY_ID.get(trip().order[trip().idx]);
// Points for one country: 0 for a first try, +1 per wrong guess, a flat GIVE_UP_COST for giving up.
// Worked out from what was saved (not a stored total), so older saved trips score the same way.
const pointsFor = (r) => (r.gaveUp ? GIVE_UP_COST : r.tries);
const totalScore = (t) => t.results.reduce((a, r) => a + pointsFor(r), 0) + (t.done ? 0 : t.cur.wrong.length);

function show(id) {
  for (const s of document.querySelectorAll(".screen")) s.hidden = s.id !== id;
}

// ------------------------------------------------------------------- home
function renderHome() {
  show("home");
  const t = trip();
  const box = $("#regions");
  box.innerHTML = "";
  const streak = currentStreak();
  $("#streak").textContent = streak ? `🔥 ${streak} day streak` : "Start a streak today!";
  for (const [name, R] of Object.entries(REGIONS)) {
    const n = name === "World" ? DATA.countries.length : DATA.countries.filter((c) => c.region === name).length;
    const b = document.createElement("button");
    b.className = "region";
    const mine = t && t.region === name;
    b.disabled = !!t && !mine;
    b.innerHTML = `<span class="emoji">${R.emoji}</span><span class="rname">${name === "World" ? "The Whole World" : name}</span><span class="count">${
      mine ? (t.done ? "Done today ✔" : `Continue · ${t.idx}/${t.order.length}`) : `${n} countries`
    }</span>`;
    b.onclick = () => {
      sfx.unlock();
      sfx.play("click");
      if (mine && t.done) return renderResults();
      if (!t) startTrip(name);
      renderGame();
    };
    box.appendChild(b);
  }
  $("#home-note").textContent = t
    ? t.done
      ? "You've finished today's trip. Come back tomorrow for a new one!"
      : `Today's trip is ${t.region}. Pick it up where you left off!`
    : "Pick one region for today's trip. You only get one trip a day!";
}

function startTrip(region) {
  const ids = DATA.countries.filter((c) => region === "World" || c.region === region).map((c) => c.id);
  const rnd = seeded(today() + "|" + region);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  store.trip = { day: today(), region, order: ids, idx: 0, results: [], cur: { wrong: [] }, done: false };
  save();
}

// ------------------------------------------------------------------- game
function renderGame() {
  show("game");
  const t = trip();
  if (!map || map.region !== t.region) {
    map = new GeoMap($("#map"), DATA, t.region);
    map.region = t.region;
    inset = new GeoMap($("#inset svg"), DATA, t.region);
    inset.ring.style.display = "none";
    for (const d of inset.dots.values()) d.setAttribute("r", 0.18);
    for (const r of t.results) for (const m of [map, inset]) m.setState(r.id, r.gaveUp ? "gaveup" : "got");
  }
  $("#region-name").textContent = `${REGIONS[t.region].emoji} ${t.region === "World" ? "The Whole World" : t.region}`;
  nextCountry();
}

function nextCountry() {
  const t = trip();
  if (t.idx >= t.order.length) return finish();
  const c = current();
  for (const m of [map, inset]) m.setState(c.id, "target");
  const pt = map.point(c);
  const z = inset.zoomBox(c);
  $("#inset").hidden = z.big;
  // put the zoom box in the corner farthest from the target so it never covers it
  const [bx, by, bw, bh] = map.box;
  const right = (pt.cx - bx) / bw < 0.5, bottom = (pt.cy - by) / bh < 0.5;
  Object.assign($("#inset").style, { left: right ? "auto" : "10px", right: right ? "10px" : "auto", top: bottom ? "auto" : "10px", bottom: bottom ? "10px" : "auto" });
  inset.svg.setAttribute("viewBox", z.box.join(" "));
  updateHud();
  renderWrong();
  setFeedback("Which country is this?", "");
  const input = $("#guess");
  input.value = "";
  input.disabled = false;
  if (!matchMedia("(pointer: coarse)").matches) input.focus();
}

function updateHud() {
  const t = trip();
  $("#progress").textContent = `${t.idx + (t.done ? 0 : 1) > t.order.length ? t.order.length : t.idx + 1} / ${t.order.length}`;
  $("#bar").style.width = `${(100 * t.idx) / t.order.length}%`;
  $("#score").textContent = totalScore(t);
  $("#giveup").hidden = t.cur.wrong.length < GIVE_UP_AFTER;
}

function renderWrong() {
  const ul = $("#wrong");
  ul.innerHTML = "";
  for (const w of trip().cur.wrong) {
    const li = document.createElement("li");
    li.textContent = w;
    ul.appendChild(li);
  }
}

function setFeedback(text, kind) {
  const f = $("#feedback");
  f.textContent = text;
  f.className = kind;
}

function guess(e) {
  e.preventDefault();
  sfx.unlock();
  if (busy) return;
  const input = $("#guess");
  const raw = input.value.trim();
  const t = trip(), c = current();
  const r = check(raw, c.id, INDEX);
  if (r.kind === "empty") return;
  if (r.kind === "right") return win(false);
  if (r.kind === "unknown") {
    sfx.play("unknown");
    shake();
    setFeedback(`Hmm, "${raw}" isn't a country we know. Check the spelling!`, "warn");
    input.select();
    return;
  }
  const other = BY_ID.get(r.id);
  if (t.cur.wrong.includes(other.name)) {
    setFeedback(`You already tried ${other.name}!`, "warn");
    shake();
    input.select();
    return;
  }
  t.cur.wrong.push(other.name);
  save();
  sfx.play("wrong");
  shake();
  map.flash(other.id);
  inset.flash(other.id);
  setFeedback(`Nope, that's ${other.name}${map.paths.has(other.id) || map.dots.has(other.id) ? " (flashing orange)" : ""}. Try again!`, "bad");
  renderWrong();
  updateHud();
  hero.sad();
  input.value = "";
  if (!matchMedia("(pointer: coarse)").matches) input.focus();
}

function shake() {
  const f = $("#guess-form");
  f.classList.remove("shake");
  void f.offsetWidth;
  f.classList.add("shake");
}

function win(gaveUp) {
  const t = trip(), c = current();
  const wrong = t.cur.wrong.length;
  const result = { id: c.id, gaveUp, tries: wrong };
  const strokes = pointsFor(result);
  t.results.push(result);
  t.cur = { wrong: [] };
  t.idx++;
  if (t.idx >= t.order.length) t.done = true;
  save();
  for (const m of [map, inset]) m.setState(c.id, gaveUp ? "gaveup" : "got");
  $("#guess").disabled = true;
  updateHud();
  // the reveal card
  const label = gaveUp
    ? "It was…"
    : wrong === 0
      ? "FIRST TRY! 🎯"
      : wrong === 1
        ? "Nice one!"
        : wrong === 2
          ? "Got it!"
          : "Phew, you got it!";
  $("#reveal-label").textContent = label;
  $("#reveal-label").className = gaveUp ? "sad" : wrong === 0 ? "great" : "";
  $("#reveal-name").textContent = c.name;
  $("#reveal-flag").src = flagUrl(c.id);
  $("#reveal-flag").alt = `Flag of ${c.name}`;
  $("#reveal-points").textContent = strokes === 0 ? "0 points, perfect! ⛳" : `+${strokes} ${strokes === 1 ? "point" : "points"}`;
  $("#next").textContent = t.done ? "See my score! 🏁" : "Next country →";
  $("#reveal").hidden = false;
  busy = true;
  if (gaveUp) {
    sfx.play("giveup");
    hero.sad();
  } else {
    sfx.play(wrong === 0 ? "big" : "fanfare");
    confetti(wrong === 0 ? 160 : 90);
    hero.cheer();
  }
  setTimeout(() => $("#next").focus(), 50);
}

function next() {
  if ($("#reveal").hidden) return;
  sfx.play("click");
  $("#reveal").hidden = true;
  busy = false;
  nextCountry();
}

function flagUrl(id) {
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(FLAGS[id]);
}

// ----------------------------------------------------------------- finish
function finish() {
  const t = trip();
  if (!t.counted) {
    t.counted = true;
    store.streak = store.lastDone === yesterday() ? store.streak + 1 : store.lastDone === today() ? store.streak : 1;
    store.lastDone = today();
    save();
    sfx.play("finish");
    confetti(250);
  }
  renderResults();
}

function shareText() {
  const t = trip();
  const score = totalScore(t);
  const first = t.results.filter((r) => !r.gaveUp && r.tries === 0).length;
  const gave = t.results.filter((r) => r.gaveUp).length;
  const streak = currentStreak();
  const url = location.origin + location.pathname.replace(/index\.html$/, "");
  return [
    `🌍 Globe Trotter · ${t.region === "World" ? "The Whole World" : t.region} · ${prettyDay(t.day)}`,
    `🧭 Score ${score} for ${t.order.length} countries (0 is perfect)`,
    `🎯 ${first} first try${gave ? ` · 🏳️ ${gave} gave up` : ""}`,
    `${"🔥".repeat(Math.min(streak, 5))} ${streak} day streak`,
    url,
  ].join("\n");
}

function renderResults() {
  show("results");
  const t = trip();
  const score = totalScore(t);
  $("#res-region").textContent = `${REGIONS[t.region].emoji} ${t.region === "World" ? "The Whole World" : t.region} · ${prettyDay(t.day)}`;
  $("#res-score").textContent = score;
  const first = t.results.filter((r) => !r.gaveUp && r.tries === 0).length;
  const gave = t.results.filter((r) => r.gaveUp).length;
  $("#res-stats").textContent = `${t.order.length} countries · 🎯 ${first} first try · 🏳️ ${gave} gave up`;
  $("#res-streak").textContent = `${"🔥".repeat(Math.min(currentStreak(), 5))} ${currentStreak()} day streak`;
  $("#share-preview").textContent = shareText();
  const grid = $("#res-grid");
  grid.innerHTML = "";
  for (const r of t.results) {
    const c = BY_ID.get(r.id);
    const d = document.createElement("div");
    d.className = "cell" + (r.gaveUp ? " gaveup" : r.tries === 0 ? " first" : "");
    d.innerHTML = `<img alt="" src="${flagUrl(c.id)}"><span class="n">${c.name}</span><span class="s">${r.gaveUp ? "🏳️ " : ""}${pointsFor(r)}</span>`;
    grid.appendChild(d);
  }
  tickCountdown();
}

async function share() {
  sfx.play("click");
  const text = shareText();
  try {
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      await navigator.share({ text });
      return;
    }
  } catch {}
  try {
    await navigator.clipboard.writeText(text);
    toast("Copied! Paste it to share 📋");
  } catch {
    toast("Select the text above to copy it");
  }
}

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (t.hidden = true), 2200);
}

function tickCountdown() {
  const n = new Date();
  const mid = new Date(n);
  mid.setHours(24, 0, 0, 0);
  const s = Math.max(0, Math.floor((mid - n) / 1000));
  $("#countdown").textContent = `Next trip in ${pad2(Math.floor(s / 3600))}:${pad2(Math.floor((s % 3600) / 60))}:${pad2(s % 60)}`;
}
setInterval(() => {
  if (!$("#results").hidden) tickCountdown();
  // a new day began while the page was open
  if (store.trip && store.trip.day !== today()) {
    store.trip = null;
    save();
    if ($("#reveal").hidden) renderHome();
  }
}, 1000);

// --------------------------------------------------------------- confetti
const fx = $("#fx");
const fctx = fx.getContext("2d");
let bits = [];
function confetti(n) {
  fx.width = innerWidth;
  fx.height = innerHeight;
  const colors = ["#ff4f6d", "#ffd23f", "#3ec1d3", "#7bd389", "#a06cd5", "#ff9f1c"];
  for (let i = 0; i < n; i++)
    bits.push({ x: innerWidth / 2 + (Math.random() - 0.5) * 200, y: innerHeight * 0.45, vx: (Math.random() - 0.5) * 16, vy: -6 - Math.random() * 12, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.4, c: colors[i % colors.length], t: 0 });
  if (bits.length === n) requestAnimationFrame(stepConfetti);
}
function stepConfetti() {
  fctx.clearRect(0, 0, fx.width, fx.height);
  for (const b of bits) {
    b.t++;
    b.vy += 0.35;
    b.vx *= 0.99;
    b.x += b.vx;
    b.y += b.vy;
    b.r += b.vr;
    fctx.save();
    fctx.translate(b.x, b.y);
    fctx.rotate(b.r);
    fctx.fillStyle = b.c;
    fctx.fillRect(-5, -3, 10, 6);
    fctx.restore();
  }
  bits = bits.filter((b) => b.y < fx.height + 20 && b.t < 400);
  if (bits.length) requestAnimationFrame(stepConfetti);
  else fctx.clearRect(0, 0, fx.width, fx.height);
}

// ------------------------------------------------------------ the traveler
// The player's own character from games.lungdart.net cheers you on.
const hero = (() => {
  const cv = $("#hero");
  const g = cv.getContext("2d");
  let avatar = null, draw = null, mood = "idle", moodT = 0;
  import("https://games.lungdart.net/avatar.js")
    .then(async (m) => {
      draw = m.drawAvatar;
      avatar = await m.getAvatar();
    })
    .catch(() => {});
  function frame(t) {
    g.clearRect(0, 0, cv.width, cv.height);
    const k = (t - moodT) / 1000;
    if (mood !== "idle" && k > 1.4) mood = "idle";
    let y = cv.height - 8, x = cv.width / 2, rot = 0;
    if (mood === "idle") y -= Math.abs(Math.sin(t / 400)) * 3;
    if (mood === "cheer") y -= Math.abs(Math.sin(k * 9)) * 26 * Math.max(0, 1 - k / 1.4);
    if (mood === "sad") rot = Math.sin(k * 30) * 0.12 * Math.max(0, 1 - k / 0.8);
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    if (draw && avatar) draw(g, avatar, 0, 0, cv.height - 22, { facing: 1 });
    else {
      g.font = `${cv.height - 30}px serif`;
      g.textAlign = "center";
      g.fillText("🧳", 0, -4);
    }
    g.restore();
    if (mood === "cheer") {
      g.font = "22px serif";
      g.textAlign = "center";
      g.fillText("🎉", x + 30, 26 + Math.sin(k * 6) * 4);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return {
    cheer: () => ((mood = "cheer"), (moodT = performance.now())),
    sad: () => ((mood = "sad"), (moodT = performance.now())),
  };
})();

// ------------------------------------------------------------------- boot
async function boot() {
  const [d, f] = await Promise.all([fetch("./data.json").then((r) => r.json()), fetch("./flags.json").then((r) => r.json())]);
  DATA = d;
  FLAGS = f;
  BY_ID = new Map(DATA.countries.map((c) => [c.id, c]));
  INDEX = buildIndex(DATA.countries);
  $("#guess-form").onsubmit = guess;
  $("#giveup").onclick = () => {
    if (busy) return;
    win(true);
  };
  $("#next").onclick = next;
  $("#home-btn").onclick = () => {
    sfx.play("click");
    renderHome();
  };
  $("#res-home").onclick = renderHome;
  $("#share").onclick = share;
  for (const b of document.querySelectorAll(".mute")) {
    b.textContent = sfx.muted ? "🔇" : "🔊";
    b.onclick = () => {
      const m = sfx.toggleMute();
      for (const x of document.querySelectorAll(".mute")) x.textContent = m ? "🔇" : "🔊";
    };
  }
  addEventListener("keydown", (e) => {
    if (!$("#reveal").hidden && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      next();
    }
  });
  const t = trip();
  if (t && t.done) renderResults();
  else renderHome();
}
boot();
