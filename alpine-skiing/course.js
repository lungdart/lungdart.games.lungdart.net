// The course: one fixed, hand-placed run, the same every time, so you can learn it.
// Distances are in meters from the top; the HUD counts down from COURSE_M to 0.

export const PX_PER_M = 12;
export const COURSE_M = 2450;
export const COURSE_PX = COURSE_M * PX_PER_M;
export const SPEED = 280; // px/s along the slope
export const G = 1500; // gravity, px/s²
export const JUMP_V = 600; // normal jump

export const LAUNCH = {
  kick: { vy: 760, g: 1500 },
  super: { vy: 980, g: 1500 },
  long: { vy: 700, g: 650 },
  space: { vy: 2000, g: 900 },
};

export const HOUSE_W = 76; // along the slope
export const HOUSE_H = 66; // roof height above the slope at the house's middle
export const GONDOLA = { w: 70, lo: 100, hi: 176 };
export const CEILING = 150; // tunnel roof height above the slope
export const RAMP_W = 60;

const CENTER = 28; // the skier's middle, above their feet

export function buildCourse() {
  const objs = [];
  let group = 0;
  const m = (d) => d * PX_PER_M;
  const add = (o) => (objs.push(o), o);

  // A straight row of pickups. Ground stars are worth 100, high gems (need a jump) 150.
  const row = (d, n, kind = "star", h = 26, gap = 3.2) => {
    const gid = ++group;
    for (let i = 0; i < n; i++) add({ kind, s: m(d + i * gap), h, group: gid });
  };
  // Gems along the arc of a normal jump that starts at d.
  const hop = (d, n = 6) => {
    const gid = ++group;
    const T = (2 * JUMP_V) / G;
    for (let i = 0; i < n; i++) {
      const t = (T * (i + 0.5)) / n;
      add({ kind: "gem", s: m(d) + SPEED * t, h: JUMP_V * t - (G * t * t) / 2 + CENTER, group: gid });
    }
  };
  const flakes = (d, n, gap = 2.5) => {
    for (let i = 0; i < n; i++) add({ kind: "flake", s: m(d + i * gap), h: 20 + (i % 2) * 8 });
  };
  const house = (d) => add({ kind: "house", s: m(d), variant: Math.round(d) % 3 });
  const gondola = (d) => add({ kind: "gondola", s: m(d) });
  const letter = (d, ch, h = 30) => add({ kind: "letter", ch, s: m(d), h });
  const cocoa = (d, h = 30) => add({ kind: "cocoa", s: m(d), h });
  const tunnel = (d1, d2) => add({ kind: "tunnel", s: m(d1), e: m(d2) });
  // Yetis on rocks along a stretch, lobbing snowballs while they're on screen ahead of you.
  const yeti = (d1, d2) => {
    for (let d = d1 + 50; d <= d2; d += 55) add({ kind: "yeti", s: m(d), cool: 0.35 });
  };

  // A ramp, plus a trail of pickups along the flight it gives you.
  const ramp = (d, type) => {
    const r = add({ kind: "ramp", type, s: m(d) });
    const { vy, g } = LAUNCH[type];
    const s0 = r.s + 6;
    const at = (t) => ({ s: s0 + SPEED * t, h: vy * t - (g * t * t) / 2 + CENTER });
    const gid = ++group;
    if (type === "space") {
      const T = vy / g;
      for (let t = 0.15; t < T - 0.12; t += 0.12) add({ kind: "gem", ...at(t), group: gid });
      const top = at(T);
      add({ kind: "sat", s: top.s + 40, h: top.h + 10 });
    } else {
      const T = (2 * vy) / g;
      const n = type === "kick" ? 5 : type === "super" ? 9 : 11;
      for (let i = 1; i <= n; i++) add({ kind: "gem", ...at((T * i) / (n + 1)), group: gid });
    }
  };

  // ---------------------------------------------------------------- the run
  row(60, 6);
  flakes(110, 5);
  house(150);
  row(190, 6);
  hop(240);
  ramp(300, "kick");
  letter(360, "A");
  house(400);
  house(440);
  gondola(485);
  row(520, 6);
  letter(565, "L", 110);
  yeti(600, 760);
  flakes(610, 6, 4);
  house(700);
  ramp(780, "super");
  row(840, 6, "gem", 112);
  row(880, 6);
  gondola(920);
  gondola(962);
  tunnel(1000, 1090);
  row(1008, 8);
  letter(1060, "P");
  house(1120);
  hop(1114);
  cocoa(1180);
  ramp(1230, "long");
  row(1290, 6);
  house(1330);
  gondola(1380);
  letter(1420, "I", 112);
  yeti(1450, 1620);
  flakes(1460, 6, 4);
  house(1510);
  row(1560, 6);
  ramp(1650, "space");
  row(1770, 6);
  letter(1795, "N");
  house(1830);
  hop(1824);
  house(1870);
  hop(1864);
  house(1910);
  hop(1904);
  gondola(1960);
  tunnel(2000, 2080);
  row(2008, 7);
  yeti(2100, 2250);
  flakes(2110, 6, 4);
  letter(2150, "E", 112);
  house(2200);
  ramp(2260, "super");
  row(2300, 6, "gem", 112);
  row(2345, 12, "star", 26, 3.4);
  row(2400, 6, "gem", 112);

  // keep yetis from standing right behind a cabin
  const houses = objs.filter((o) => o.kind === "house");
  const out = objs.filter((o) => o.kind !== "yeti" || !houses.some((h) => Math.abs(h.s - o.s) < 160));
  out.sort((a, b) => a.s - b.s);
  return out;
}
