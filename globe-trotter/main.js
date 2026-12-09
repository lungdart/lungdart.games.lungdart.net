// Globe Trotter: name every country in a region. Fewest guesses wins. One trip a day per mode.
// Modes: "map" (name the red country), "flag" (name the flag), "practice" (click the countries you missed).
import { GeoMap, REGIONS } from "./map.js";
import { buildIndex, check } from "./match.js";
import * as sfx from "./sound.js";

const GIVE_UP_AFTER = 0, GIVE_UP_COST = 5, SKIP_COST = 1;
const TRIP_MODES = ["map", "flag"];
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
let DATA, FLAGS, INDEX, BY_ID, BY_NAME;
let store = load();
let map = null, inset = null;
let busy = false;

function load() {
  let s = {};
  try {
    s = JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {}
  // Older saves kept one map-mode trip at the top level.
  const modes = s.modes || { map: { streak: s.streak || 0, lastDone: s.lastDone || null, trip: s.trip || null } };
  for (const k of TRIP_MODES) {
    modes[k] = { streak: 0, lastDone: null, trip: null, ...modes[k] };
    if (modes[k].trip && modes[k].trip.day !== today()) modes[k].trip = null;
  }
  let missed = s.missed;
  if (!missed) {
    // First run with practice mode: start the list from today's misses.
    const set = new Set();
    for (const k of TRIP_MODES) {
      const t = modes[k].trip;
      if (!t) continue;
      for (const r of t.results) if (r.gaveUp || r.tries) set.add(r.id);
      if (!t.done && t.cur.wrong.length) set.add(t.order[t.idx]);
    }
    missed = [...set];
  }
  return { modes, missed, practice: s.practice || null, mode: s.mode || "map" };
}
const save = () => localStorage.setItem(KEY, JSON.stringify(store));
const M = () => store.modes[store.mode];
const currentStreak = () => (M().lastDone === today() || M().lastDone === yesterday() ? M().streak : 0);
const trip = () => M().trip;
const current = () => BY_ID.get(trip().order[trip().idx]);
const addMissed = (id) => {
  if (!store.missed.includes(id)) store.missed.push(id);
};
// Points for one country: 0 for a first try, +1 per wrong guess, a flat GIVE_UP_COST for giving up,
// +SKIP_COST each time it was skipped. Worked out from what was saved, so older saved trips score the same way.
const pointsFor = (r) => (r.gaveUp ? GIVE_UP_COST : r.tries) + (r.skips || 0) * SKIP_COST;
const pendingPoints = (c) => c.wrong.length + (c.skips || 0) * SKIP_COST;
const totalScore = (t) =>
  t.results.reduce((a, r) => a + pointsFor(r), 0) +
  (t.done ? 0 : pendingPoints(t.cur)) +
  Object.values(t.carry || {}).reduce((a, c) => a + pendingPoints(c), 0);
const regionTitle = (r) => `${REGIONS[r].emoji} ${r === "World" ? "The Whole World" : r}`;

function show(id) {
  for (const s of document.querySelectorAll(".screen")) s.hidden = s.id !== id;
}

// ------------------------------------------------------------------- home
function renderHome() {
  show("home");
  practiceToken++;
  busy = false;
  $("#reveal").hidden = true;
  for (const b of document.querySelectorAll("#modes button")) b.classList.toggle("on", b.dataset.mode === store.mode);
  $("#pcount").textContent = store.missed.length;
  for (const m of ["map", "flag", "practice"]) $("#rules-" + m).hidden = store.mode !== m;
  const practice = store.mode === "practice";
  $("#regions").hidden = practice;
  $("#streak").hidden = practice;
  $("#practice-home").hidden = !practice;
  if (practice) return renderPracticeHome();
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
      ? `You've finished today's ${store.mode === "flag" ? "flag " : ""}trip. Come back tomorrow for a new one!`
      : `Today's ${store.mode === "flag" ? "flag " : ""}trip is ${t.region}. Pick it up where you left off!`
    : `Pick one region for today's ${store.mode === "flag" ? "flag " : ""}trip. You only get one a day!`;
}

function startTrip(region) {
  const ids = DATA.countries.filter((c) => region === "World" || c.region === region).map((c) => c.id);
  const rnd = seeded(today() + "|" + region + (store.mode === "flag" ? "|flag" : ""));
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  M().trip = { day: today(), region, order: ids, idx: 0, results: [], cur: { wrong: [] }, carry: {}, done: false };
  save();
}

// ------------------------------------------------------------------- game
function setPracticeUI(on) {
  $("#guess-form").hidden = on;
  $("#wrong").hidden = on;
  $("#ptask").hidden = !on;
  $(".mapwrap").classList.toggle("pick", on);
  $("#score-label").textContent = on ? "✅" : "Score";
  if (on) {
    $("#giveup").hidden = $("#skip").hidden = true;
    $(".mapwrap").hidden = false;
    $("#flagwrap").hidden = true;
    $("#inset").hidden = true;
  }
}

function renderGame() {
  show("game");
  setPracticeUI(false);
  const t = trip();
  const flag = store.mode === "flag";
  $(".mapwrap").hidden = flag;
  $("#flagwrap").hidden = !flag;
  const key = "trip|" + t.region;
  if (!flag && (!map || map.key !== key)) {
    map = new GeoMap($("#map"), DATA, t.region);
    map.key = key;
    inset = new GeoMap($("#inset svg"), DATA, t.region);
    inset.ring.style.display = "none";
    for (const d of inset.dots.values()) d.setAttribute("r", 0.18);
    for (const r of t.results) for (const m of [map, inset]) m.setState(r.id, r.gaveUp ? "gaveup" : "got");
  }
  $("#region-name").textContent = `${regionTitle(t.region)}${flag ? " · 🚩 Flags" : ""}`;
  $("#guess").placeholder = flag ? "Whose flag is this?" : "Which country is red?";
  nextCountry();
}

function nextCountry() {
  const t = trip();
  if (t.idx >= t.order.length) return finish();
  const c = current();
  // coming back to a country you skipped: bring back its wrong guesses and skips
  if (t.carry && t.carry[c.id]) {
    t.cur = t.carry[c.id];
    delete t.carry[c.id];
    save();
  }
  updateHud();
  renderWrong();
  const input = $("#guess");
  input.value = "";
  input.disabled = false;
  if (!matchMedia("(pointer: coarse)").matches) input.focus();
  if (store.mode === "flag") {
    $("#big-flag").src = flagUrl(c.id);
    setFeedback(t.cur.skips ? "This one's back! Whose flag is this?" : "Whose flag is this?", "");
    return;
  }
  for (const m of [map, inset]) m.setState(c.id, "target");
  const pt = map.point(c);
  const z = inset.zoomBox(c);
  $("#inset").hidden = z.big;
  // put the zoom box in the corner farthest from the target so it never covers it
  const [bx, by, bw, bh] = map.box;
  const right = (pt.cx - bx) / bw < 0.5, bottom = (pt.cy - by) / bh < 0.5;
  Object.assign($("#inset").style, { left: right ? "auto" : "10px", right: right ? "10px" : "auto", top: bottom ? "auto" : "10px", bottom: bottom ? "10px" : "auto" });
  inset.svg.setAttribute("viewBox", z.box.join(" "));
  setFeedback(t.cur.skips ? "This one's back! Which country is this?" : "Which country is this?", "");
}

function updateHud() {
  const t = trip();
  $("#progress").textContent = `${t.idx + (t.done ? 0 : 1) > t.order.length ? t.order.length : t.idx + 1} / ${t.order.length}`;
  $("#bar").style.width = `${(100 * t.idx) / t.order.length}%`;
  $("#score").textContent = totalScore(t);
  $("#giveup").hidden = t.cur.wrong.length < GIVE_UP_AFTER;
  $("#skip").hidden = t.order.length - t.idx < 2; // nothing to skip to on the last one
}

function renderWrong() {
  const ul = $("#wrong");
  ul.innerHTML = "";
  for (const w of trip().cur.wrong) {
    const li = document.createElement("li");
    const other = BY_NAME.get(w);
    if (store.mode === "flag" && other) {
      const img = document.createElement("img");
      img.src = flagUrl(other.id);
      img.alt = "";
      li.appendChild(img);
    }
    li.appendChild(document.createTextNode(w));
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
  // some countries share a flag: in flag mode either name counts
  if (store.mode === "flag" && r.kind === "wrong" && FLAGS[r.id] === FLAGS[c.id]) return win(false);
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
  addMissed(c.id);
  save();
  sfx.play("wrong");
  shake();
  if (store.mode === "flag") {
    setFeedback(`Nope, it's not ${other.name}. Try again!`, "bad");
  } else {
    map.flash(other.id);
    inset.flash(other.id);
    setFeedback(`Nope, that's ${other.name}${map.paths.has(other.id) || map.dots.has(other.id) ? " (flashing orange)" : ""}. Try again!`, "bad");
  }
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

// Skip: +1 point, and the country goes to the back of the line to come back to.
function skip() {
  const t = trip();
  if (busy || t.order.length - t.idx < 2) return;
  const c = current();
  sfx.play("click");
  t.carry = t.carry || {};
  t.carry[c.id] = { wrong: t.cur.wrong, skips: (t.cur.skips || 0) + 1 };
  t.cur = { wrong: [] };
  t.order.splice(t.idx, 1);
  t.order.push(c.id);
  addMissed(c.id);
  save();
  if (store.mode === "map") for (const m of [map, inset]) m.setState(c.id, null);
  hero.sad();
  nextCountry();
  setFeedback(`Skipped (+${SKIP_COST}). It'll come back at the end!`, "warn");
}

function win(gaveUp) {
  const t = trip(), c = current();
  const wrong = t.cur.wrong.length;
  const result = { id: c.id, gaveUp, tries: wrong };
  if (t.cur.skips) result.skips = t.cur.skips;
  const strokes = pointsFor(result);
  t.results.push(result);
  t.cur = { wrong: [] };
  t.idx++;
  if (t.idx >= t.order.length) t.done = true;
  if (gaveUp) addMissed(c.id);
  save();
  if (store.mode === "map") for (const m of [map, inset]) m.setState(c.id, gaveUp ? "gaveup" : "got");
  $("#guess").disabled = true;
  updateHud();
  // the reveal card
  const label = gaveUp
    ? "It was…"
    : wrong === 0 && !result.skips
      ? "FIRST TRY! 🎯"
      : wrong === 1
        ? "Nice one!"
        : wrong === 2
          ? "Got it!"
          : "Phew, you got it!";
  $("#reveal-label").textContent = label;
  $("#reveal-label").className = gaveUp ? "sad" : wrong === 0 && !result.skips ? "great" : "";
  $("#reveal-flag").hidden = false;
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
    sfx.play(wrong === 0 && !result.skips ? "big" : "fanfare");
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
  if (store.mode === "practice") return renderHome();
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
    const m = M();
    m.streak = m.lastDone === yesterday() ? m.streak + 1 : m.lastDone === today() ? m.streak : 1;
    m.lastDone = today();
    save();
    sfx.play("finish");
    confetti(250);
  }
  renderResults();
}

function shareText() {
  const t = trip();
  const score = totalScore(t);
  const first = t.results.filter((r) => !r.gaveUp && r.tries === 0 && !r.skips).length;
  const gave = t.results.filter((r) => r.gaveUp).length;
  const streak = currentStreak();
  const url = location.origin + location.pathname.replace(/index\.html$/, "");
  return [
    `🌍 Globe Trotter${store.mode === "flag" ? " 🚩 Flags" : ""} · ${t.region === "World" ? "The Whole World" : t.region} · ${prettyDay(t.day)}`,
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
  $("#res-region").textContent = `${regionTitle(t.region)}${store.mode === "flag" ? " · 🚩 Flags" : ""} · ${prettyDay(t.day)}`;
  $("#res-score").textContent = score;
  const first = t.results.filter((r) => !r.gaveUp && r.tries === 0 && !r.skips).length;
  const gave = t.results.filter((r) => r.gaveUp).length;
  $("#res-stats").textContent = `${t.order.length} countries · 🎯 ${first} first try · 🏳️ ${gave} gave up`;
  $("#res-streak").textContent = `${"🔥".repeat(Math.min(currentStreak(), 5))} ${currentStreak()} day streak`;
  $("#share-preview").textContent = shareText();
  const grid = $("#res-grid");
  grid.innerHTML = "";
  for (const r of t.results) {
    const c = BY_ID.get(r.id);
    const d = document.createElement("div");
    d.className = "cell" + (r.gaveUp ? " gaveup" : r.tries === 0 && !r.skips ? " first" : "");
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
  let changed = false;
  for (const k of TRIP_MODES) {
    const m = store.modes[k];
    if (m.trip && m.trip.day !== today()) (m.trip = null), (changed = true);
  }
  if (changed) {
    save();
    if ($("#reveal").hidden && store.mode !== "practice") renderHome();
  }
}, 1000);

// --------------------------------------------------------------- practice
// Every country you missed (a wrong guess, a skip or a give-up) goes on a list. Practice shows its name
// and flag; you get one click on the map. Right takes it off the list; wrong shows you where it is and
// sends it to the back of the line. Practice ends when you've got every one right.
let practiceToken = 0;

function renderPracticeHome() {
  const box = $("#practice-list");
  box.innerHTML = "";
  for (const id of store.missed) {
    const c = BY_ID.get(id);
    if (!c) continue;
    const d = document.createElement("div");
    d.className = "cell";
    d.innerHTML = `<img alt="" src="${flagUrl(id)}"><span class="n"></span>`;
    d.querySelector(".n").textContent = c.name;
    box.appendChild(d);
  }
  const n = store.missed.length;
  $("#practice-start").hidden = !n;
  $("#practice-start").textContent = store.practice ? `Keep practicing (${n} left) →` : `Practice ${n} ${n === 1 ? "country" : "countries"} →`;
  $("#practice-note").textContent = n
    ? "These are the countries you've missed. Get each one right to clear it off the list!"
    : "Nothing to practice yet! Countries you miss in Map or Flags mode will show up here.";
  $("#home-note").textContent = "";
}

function startPractice() {
  const missed = new Set(store.missed);
  const p = store.practice || { queue: [], right: 0 };
  p.queue = p.queue.filter((id) => missed.has(id));
  const fresh = store.missed.filter((id) => !p.queue.includes(id));
  for (let i = fresh.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [fresh[i], fresh[j]] = [fresh[j], fresh[i]];
  }
  p.queue.push(...fresh);
  store.practice = p;
  save();
  show("game");
  setPracticeUI(true);
  practiceNext();
}

function practiceNext() {
  practiceToken++;
  const p = store.practice;
  if (!p.queue.length) return practiceDone();
  const c = BY_ID.get(p.queue[0]);
  const region = REGIONS[c.region] ? c.region : "World";
  const key = "practice|" + region;
  if (!map || map.key !== key) {
    map = new GeoMap($("#map"), DATA, region);
    map.key = key;
  } else for (const id of new Set([...map.paths.keys(), ...map.dots.keys()])) map.setState(id, null);
  map.ring.style.display = "none";
  $("#ptask-flag").src = flagUrl(c.id);
  $("#ptask-name").textContent = c.name;
  $("#region-name").textContent = `🎯 Practice · ${regionTitle(region)}`;
  practiceHud();
  $("#pnext").hidden = true;
  setFeedback(`Click ${c.name} on the map!`, "");
  busy = false;
}

function practiceHud() {
  const p = store.practice;
  $("#progress").textContent = `${p.queue.length} left`;
  $("#score").textContent = p.right;
  $("#bar").style.width = `${(100 * p.right) / (p.right + p.queue.length || 1)}%`;
}

// Which country did that click mean? The shape under the pointer, or else the nearest tiny-country dot.
function pickCountry(e) {
  const region = map.key.split("|")[1];
  const inRegion = (id) => id && BY_ID.has(id) && (region === "World" || BY_ID.get(id).region === region);
  const id = e.target.getAttribute && e.target.getAttribute("data-id");
  if (inRegion(id)) return id;
  const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(map.svg.getScreenCTM().inverse());
  let best = null, bd = map.box[2] * 0.025;
  for (const [did, d] of map.dots) {
    const dist = Math.hypot(d.cx.baseVal.value - pt.x, d.cy.baseVal.value - pt.y);
    if (dist < bd) (bd = dist), (best = did);
  }
  return best;
}

function practiceClick(e) {
  if (store.mode !== "practice" || $("#game").hidden || busy || !store.practice) return;
  sfx.unlock();
  const id = pickCountry(e);
  if (!id) return setFeedback("Click on one of the countries!", "warn");
  const p = store.practice;
  const c = BY_ID.get(p.queue.shift());
  busy = true;
  if (id === c.id) {
    p.right++;
    store.missed = store.missed.filter((x) => x !== c.id);
    save();
    map.setState(c.id, "got");
    sfx.play("fanfare");
    confetti(70);
    hero.cheer();
    setFeedback(`Yes! That's ${c.name}! 🎉`, "good");
    practiceHud();
    const tok = practiceToken;
    setTimeout(() => tok === practiceToken && practiceNext(), 1300);
  } else {
    p.queue.push(c.id);
    save();
    map.flash(id);
    map.setState(c.id, "target");
    map.point(c);
    sfx.play("wrong");
    hero.sad();
    setFeedback(`Nope, that's ${BY_ID.get(id).name}. ${c.name} is the red one. It'll come back later!`, "bad");
    $("#pnext").hidden = false;
    $("#pnext").focus();
  }
}

function practiceDone() {
  const p = store.practice;
  store.practice = null;
  save();
  sfx.play("finish");
  confetti(250);
  hero.cheer();
  $("#reveal-label").textContent = "All cleared! 🏆";
  $("#reveal-label").className = "great";
  $("#reveal-flag").hidden = true;
  $("#reveal-name").textContent = "You got every one right!";
  $("#reveal-points").textContent = `${p.right} ${p.right === 1 ? "country" : "countries"} learned`;
  $("#next").textContent = "Home";
  $("#reveal").hidden = false;
  busy = true;
  setTimeout(() => $("#next").focus(), 50);
}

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
  BY_NAME = new Map(DATA.countries.map((c) => [c.name, c]));
  store.missed = store.missed.filter((id) => BY_ID.has(id));
  INDEX = buildIndex(DATA.countries);
  $("#guess-form").onsubmit = guess;
  $("#giveup").onclick = () => {
    if (busy) return;
    win(true);
  };
  $("#skip").onclick = skip;
  $("#next").onclick = next;
  $("#map").addEventListener("click", practiceClick);
  $("#pnext").onclick = () => {
    sfx.play("click");
    practiceNext();
  };
  $("#practice-start").onclick = () => {
    sfx.unlock();
    sfx.play("click");
    startPractice();
  };
  for (const b of document.querySelectorAll("#modes button"))
    b.onclick = () => {
      sfx.unlock();
      sfx.play("click");
      store.mode = b.dataset.mode;
      save();
      renderHome();
    };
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
    } else if (!$("#pnext").hidden && !$("#game").hidden && e.key === "Enter" && document.activeElement !== $("#pnext")) {
      e.preventDefault();
      practiceNext();
    }
  });
  if (!["map", "flag", "practice"].includes(store.mode)) store.mode = "map";
  const t = store.mode === "practice" ? null : trip();
  if (t && t.done) renderResults();
  else renderHome();
}
boot();
