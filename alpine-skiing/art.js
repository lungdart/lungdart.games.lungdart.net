// Every picture in the game, drawn with canvas paths. Each function draws at the origin;
// the caller translates (and rotates) first.

export const INK = "#1d2333";

function poly(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
}
function fillInk(ctx, fill, lw = 3) {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = lw;
  ctx.strokeStyle = INK;
  ctx.stroke();
}
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

// ------------------------------------------------------------------ the skier
// Feet at (0,0), facing +x. `pose`: tuck, jump, glide, rocket.
export function drawSkier(ctx, a, pose = "tuck", t = 0) {
  const u = 5.2;
  const P = {
    tuck: { hip: [-1.6, -5.4], knee: [1.8, -3.4], sh: [1.6, -9.4], head: [3.4, -11.9], hand: [4.6, -7.2], elbow: [3.6, -8.6], pole: [-6.5, -2.2], hand2: [3.4, -6.8] },
    jump: { hip: [-1.0, -6.4], knee: [1.6, -4.0], sh: [0.9, -10.6], head: [2.4, -13.3], hand: [4.4, -10.0], elbow: [3.0, -10.6], pole: [-4.2, -5.0], hand2: [3.0, -9.0] },
    glide: { hip: [-0.8, -6.6], knee: [1.2, -3.8], sh: [1.2, -11.0], head: [3.0, -13.4], hand: [6.6, -12.0], elbow: [4.0, -11.6], pole: [9.5, -14.5], hand2: [-3.8, -11.2] },
    rocket: { hip: [-0.2, -6.8], knee: [0.9, -3.6], sh: [0.4, -11.2], head: [1.4, -13.9], hand: [2.6, -17.4], elbow: [1.9, -14.6], pole: [4.8, -20.5], hand2: [3.2, -16.8] },
  }[pose];
  const X = (p) => p[0] * u, Y = (p) => p[1] * u;
  const line = (pts, w, c) => {
    ctx.beginPath();
    ctx.moveTo(X(pts[0]), Y(pts[0]));
    for (const p of pts.slice(1)) ctx.lineTo(X(p), Y(p));
    ctx.lineWidth = w * u + 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineWidth = w * u;
    ctx.strokeStyle = c;
    ctx.stroke();
  };
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const wave = Math.sin(t * 18);

  // Cape streams out behind.
  if (a.accessory === "cape") {
    const [sx, sy] = [X(P.sh), Y(P.sh)];
    poly(ctx, [[sx - 4, sy - 4], [sx - 9 * u, sy + (1.5 + wave) * u], [sx - 8 * u, sy + (4 - wave) * u], [sx - 2, sy + 3 * u]]);
    fillInk(ctx, "#d62839", 2.5);
  }
  // Back pole
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "#555";
  ctx.beginPath();
  ctx.moveTo(X(P.hand2), Y(P.hand2));
  ctx.lineTo(X(P.hand2) + (P.pole[0] - P.hand[0]) * u, Y(P.hand2) + (P.pole[1] - P.hand[1]) * u);
  ctx.stroke();
  // Skis, with the tip turned up
  ctx.beginPath();
  ctx.moveTo(-8.5 * u, 0.2 * u);
  ctx.lineTo(8 * u, 0.2 * u);
  ctx.quadraticCurveTo(10 * u, 0.2 * u, 10.4 * u, -1.4 * u);
  ctx.lineWidth = 0.9 * u + 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 0.9 * u;
  ctx.strokeStyle = "#ff3b3b";
  ctx.stroke();
  // Leg and boot
  line([[0.3, -1.2], P.knee, P.hip], 2.1, a.pants);
  ctx.beginPath();
  ctx.roundRect(-1.4 * u, -1.9 * u, 3.4 * u, 1.9 * u, 0.5 * u);
  fillInk(ctx, a.shoes, 2.5);
  // Back arm
  line([P.sh, P.hand2], 1.4, shade(a.shirt, 0.75));
  // Torso
  line([P.hip, P.sh], 3.3, a.shirt);
  // Head and hair
  drawHead(ctx, a, X(P.head), Y(P.head), 2.15 * u, wave);
  // Front arm and pole
  line([P.sh, P.elbow, P.hand], 1.5, a.shirt);
  ctx.beginPath();
  ctx.arc(X(P.hand), Y(P.hand), 0.75 * u, 0, Math.PI * 2);
  fillInk(ctx, a.skin, 2);
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#444";
  ctx.beginPath();
  ctx.moveTo(X(P.hand), Y(P.hand));
  ctx.lineTo(X(P.pole), Y(P.pole));
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(X(P.pole) + (P.hand[0] - P.pole[0]) * u * 0.12, Y(P.pole) + (P.hand[1] - P.pole[1]) * u * 0.12, 0.6 * u, 0, Math.PI * 2);
  fillInk(ctx, "#ffd23f", 1.5);
  ctx.restore();
}

function drawHead(ctx, a, hx, hy, r, wave) {
  const hair = a.hair, style = a.hairStyle;
  // Hair that streams out behind
  if (style === "long") {
    poly(ctx, [[hx - r * 0.3, hy - r], [hx - r * 2.9, hy - r * 0.2 + wave * 3], [hx - r * 2.4, hy + r * 0.7 - wave * 2], [hx - r * 0.6, hy + r * 0.9]]);
    fillInk(ctx, hair, 2.5);
  }
  if (style === "ponytail") {
    poly(ctx, [[hx - r * 0.8, hy - r * 0.6], [hx - r * 2.6, hy - r * 0.6 + wave * 4], [hx - r * 2.3, hy + wave * 2], [hx - r * 0.9, hy]]);
    fillInk(ctx, hair, 2.5);
  }
  ctx.beginPath();
  ctx.arc(hx, hy, r, 0, Math.PI * 2);
  fillInk(ctx, a.skin, 3);
  if (style !== "bald") {
    ctx.beginPath();
    ctx.arc(hx, hy, r * 1.07, Math.PI * 0.82, Math.PI * 1.97);
    ctx.closePath();
    fillInk(ctx, hair, 2.5);
    if (style === "spiky")
      for (let k = 0; k < 4; k++) {
        const ang = Math.PI * (1.05 + k * 0.21);
        const bx = hx + Math.cos(ang) * r, by = hy + Math.sin(ang) * r;
        const tx = hx + Math.cos(ang - 0.35) * r * 1.85, ty = hy + Math.sin(ang - 0.35) * r * 1.6;
        poly(ctx, [[bx - 5, by + 2], [tx, ty], [bx + 5, by - 2]]);
        fillInk(ctx, hair, 2);
      }
    if (style === "curly")
      for (let k = 0; k < 5; k++) {
        const ang = Math.PI * (0.95 + k * 0.22);
        ctx.beginPath();
        ctx.arc(hx + Math.cos(ang) * r, hy + Math.sin(ang) * r, r * 0.42, 0, Math.PI * 2);
        fillInk(ctx, hair, 2);
      }
  }
  // Face, looking ahead
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(hx + r * 0.45, hy - r * 0.15, r * 0.13, 0, Math.PI * 2);
  ctx.arc(hx + r * 0.85, hy - r * 0.15, r * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.beginPath();
  ctx.arc(hx + r * 0.6, hy + r * 0.2, r * 0.32, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  if (a.accessory === "glasses") {
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(hx + r * 0.45, hy - r * 0.15, r * 0.27, 0, Math.PI * 2);
    ctx.moveTo(hx + r * 1.12, hy - r * 0.15);
    ctx.arc(hx + r * 0.85, hy - r * 0.15, r * 0.27, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (a.accessory === "headband") {
    ctx.save();
    ctx.beginPath();
    ctx.arc(hx, hy, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = "#d62839";
    ctx.fillRect(hx - r, hy - r * 0.72, r * 2, r * 0.32);
    ctx.restore();
    poly(ctx, [[hx - r, hy - r * 0.6], [hx - r * 1.9, hy - r * 0.9 + wave * 3], [hx - r * 1.8, hy - r * 0.3 + wave * 2]]);
    fillInk(ctx, "#d62839", 1.5);
  }
  if (a.accessory === "cap") {
    ctx.beginPath();
    ctx.arc(hx, hy - r * 0.2, r * 1.02, Math.PI, Math.PI * 2);
    ctx.closePath();
    fillInk(ctx, "#d62839", 2.5);
    ctx.beginPath();
    ctx.ellipse(hx + r * 1.1, hy - r * 0.25, r * 0.75, r * 0.2, 0, 0, Math.PI * 2);
    fillInk(ctx, "#b01e2d", 2);
  }
  if (a.accessory === "crown") {
    const b = hy - r * 0.85;
    poly(ctx, [[hx - r * 0.8, b], [hx - r * 0.9, b - r * 0.9], [hx - r * 0.4, b - r * 0.4], [hx, b - r], [hx + r * 0.4, b - r * 0.4], [hx + r * 0.9, b - r * 0.9], [hx + r * 0.8, b]]);
    fillInk(ctx, "#ffd23f", 2);
  }
}

// ----------------------------------------------------------------- pickups
export function drawStar(ctx, r, t) {
  ctx.save();
  ctx.rotate(Math.sin(t * 3) * 0.25);
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 ? r * 0.48 : r;
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push([Math.cos(ang) * rr, Math.sin(ang) * rr]);
  }
  poly(ctx, pts);
  fillInk(ctx, "#ffd23f", 2.5);
  poly(ctx, pts.map(([x, y]) => [x * 0.45 - r * 0.12, y * 0.45 - r * 0.15]));
  ctx.fillStyle = "#fff6b0";
  ctx.fill();
  ctx.restore();
}

export function drawGem(ctx, r, t) {
  const k = 0.75 + 0.25 * Math.abs(Math.sin(t * 4));
  ctx.save();
  ctx.scale(k, 1);
  poly(ctx, [[0, -r], [r * 0.85, -r * 0.25], [0, r], [-r * 0.85, -r * 0.25]]);
  fillInk(ctx, "#36c9ff", 2.5);
  poly(ctx, [[0, -r], [r * 0.85, -r * 0.25], [0, -r * 0.1], [-r * 0.85, -r * 0.25]]);
  ctx.fillStyle = "#b8f0ff";
  ctx.fill();
  ctx.restore();
}

export function drawFlake(ctx, r, t) {
  ctx.save();
  ctx.rotate(t * 2);
  ctx.lineCap = "round";
  for (const [w, c] of [[5, INK], [2.5, "#ffffff"]]) {
    ctx.lineWidth = w;
    ctx.strokeStyle = c;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const ang = (i * Math.PI) / 3;
      ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
      ctx.lineTo(-Math.cos(ang) * r, -Math.sin(ang) * r);
    }
    ctx.stroke();
  }
  ctx.restore();
}

const LETTER_COLORS = { A: "#ff5a5f", L: "#ff9f1c", P: "#2ec4b6", I: "#7b5cff", N: "#ff4fa3", E: "#3fbf3f" };
export function drawLetter(ctx, ch, t, size = 30) {
  ctx.save();
  ctx.rotate(Math.sin(t * 2.5) * 0.15);
  ctx.beginPath();
  ctx.roundRect(-size / 2, -size / 2, size, size, 7);
  fillInk(ctx, LETTER_COLORS[ch] || "#888", 3);
  ctx.fillStyle = "#fff";
  ctx.font = `900 ${size * 0.7}px "Arial Black", Impact, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.strokeText(ch, 0, 2);
  ctx.fillText(ch, 0, 2);
  ctx.restore();
}
export { LETTER_COLORS };

export function drawCocoa(ctx, t) {
  // steam
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const y = -16 - k * 4;
      const x = i * 7 + Math.sin(t * 5 + k + i) * 3;
      k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(15, 0, 7, -Math.PI / 2, Math.PI / 2);
  ctx.lineWidth = 6;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#e94e4e";
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(-14, -14, 28, 28, 5);
  fillInk(ctx, "#e94e4e", 3);
  ctx.fillStyle = "#6b3e26";
  ctx.fillRect(-11, -12, 22, 5);
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(-4, -13, 4, 0, Math.PI * 2);
  ctx.arc(4, -14, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.font = '900 9px "Arial Black", sans-serif';
  ctx.textAlign = "center";
  ctx.fillText("♥", 0, 7);
}

// --------------------------------------------------------------- obstacles
// A log cabin. Its middle sits on the slope at (0,0); `drop` is how much lower the slope is at its right edge.
export function drawHouse(ctx, w, hgt, drop, variant, t) {
  const L = -w / 2, R = w / 2;
  const base = 0; // floor level at the middle
  // foundation follows the slope
  // a snowbank fills the gap down to the slope
  ctx.beginPath();
  ctx.moveTo(L - 6, -drop / 2 - 3);
  ctx.lineTo(R + 4, -drop / 2 - 3);
  ctx.quadraticCurveTo(R + 14, drop / 4, R + 22, drop / 2 + 11);
  ctx.lineTo(L - 6, -drop / 2 + 1);
  ctx.closePath();
  fillInk(ctx, "#f4f9ff", 2.5);
  const wallTop = base - drop / 2 - hgt * 0.62;
  const walls = ["#a0612f", "#8c4f2b", "#b36b36"][variant];
  ctx.beginPath();
  ctx.rect(L + 4, wallTop, w - 8, base - drop / 2 - wallTop);
  fillInk(ctx, walls, 3);
  ctx.strokeStyle = "rgba(0,0,0,0.25)";
  ctx.lineWidth = 1.5;
  for (let y = wallTop + 7; y < base - drop / 2; y += 7) {
    ctx.beginPath();
    ctx.moveTo(L + 5, y);
    ctx.lineTo(R - 5, y);
    ctx.stroke();
  }
  // window with a warm light
  ctx.beginPath();
  ctx.rect(-10, wallTop + 9, 20, 16);
  fillInk(ctx, "#ffe08a", 2.5);
  ctx.beginPath();
  ctx.moveTo(0, wallTop + 9);
  ctx.lineTo(0, wallTop + 25);
  ctx.moveTo(-10, wallTop + 17);
  ctx.lineTo(10, wallTop + 17);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  // chimney + smoke
  ctx.beginPath();
  ctx.rect(R - 22, wallTop - 30, 10, 22);
  fillInk(ctx, "#7a7a7a", 2.5);
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.7 + i / 3) % 1;
    ctx.fillStyle = `rgba(230,230,240,${0.7 * (1 - k)})`;
    ctx.beginPath();
    ctx.arc(R - 17 - k * 22, wallTop - 36 - k * 40, 4 + k * 8, 0, Math.PI * 2);
    ctx.fill();
  }
  // roof with snow
  const peak = base - drop / 2 - hgt - 4;
  poly(ctx, [[L - 8, wallTop + 2], [0, peak], [R + 8, wallTop + 2]]);
  fillInk(ctx, "#5b3a29", 3);
  poly(ctx, [[L - 10, wallTop - 1], [0, peak - 5], [R + 10, wallTop - 1], [R + 2, wallTop - 4], [R - 6, wallTop + 3], [8, wallTop - 6], [-6, wallTop + 2], [L + 2, wallTop - 4]]);
  fillInk(ctx, "#ffffff", 2.5);
}

// A ski-lift tower: a steel post planted in the snow with a crossarm for the cable.
// Origin: the foot of the tower; height: up to the cable.
export function drawLiftTower(ctx, height) {
  ctx.lineCap = "round";
  ctx.lineWidth = 9;
  ctx.strokeStyle = INK;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -height + 10);
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#8d99ae";
  ctx.stroke();
  // crossarm and wheel
  ctx.beginPath();
  ctx.roundRect(-24, -height + 4, 48, 9, 3);
  fillInk(ctx, "#8d99ae", 2.5);
  ctx.beginPath();
  ctx.arc(0, -height + 2, 5, 0, Math.PI * 2);
  fillInk(ctx, "#555", 2);
  // a snowy footing so it sits in the slope
  ctx.beginPath();
  ctx.ellipse(0, 0, 16, 6, 0, Math.PI, 0);
  ctx.closePath();
  fillInk(ctx, "#ffffff", 2);
  ctx.lineCap = "butt";
}

// A gondola cabin hanging from its arm, with a snowman passenger who leans out and
// throws snowballs. wind (0..1) is how far into the wind-up he is. Origin: cable attach point.
export function drawGondola(ctx, t, top, bottom, wind = 0) {
  const sway = Math.sin(t * 2.2) * 0.06;
  ctx.save();
  ctx.rotate(sway);
  ctx.lineWidth = 5;
  ctx.strokeStyle = INK;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, top + 6);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  fillInk(ctx, "#555", 2);
  const w = 66, h = bottom - top;
  ctx.beginPath();
  ctx.roundRect(-w / 2, top, w, h, 10);
  fillInk(ctx, "#ffb703", 3.5);
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 7, top + 10, w - 14, h * 0.45, 6);
  fillInk(ctx, "#bfe9ff", 2.5);
  // snowman, peeking out of the window
  const px = 2, py = top + 10 + h * 0.45;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 7, top - 30, w - 14, h * 0.45 + 40, 6);
  ctx.clip();
  ctx.beginPath();
  ctx.arc(px, py - 2, 14, Math.PI, 0);
  fillInk(ctx, "#ffffff", 2.5);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(px, py - 24, 11, 0, Math.PI * 2);
  fillInk(ctx, "#ffffff", 2.5);
  // hat
  ctx.fillStyle = INK;
  ctx.fillRect(px - 10, py - 36, 20, 4);
  ctx.fillRect(px - 7, py - 48, 14, 13);
  ctx.fillStyle = "#e63946";
  ctx.fillRect(px - 7, py - 39, 14, 3);
  // coal eyes, mean brows, carrot nose
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(px - 4, py - 26, 1.8, 0, Math.PI * 2);
  ctx.arc(px + 4, py - 26, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.beginPath();
  ctx.moveTo(px - 7, py - 31);
  ctx.lineTo(px - 2, py - 29);
  ctx.moveTo(px + 7, py - 31);
  ctx.lineTo(px + 2, py - 29);
  ctx.stroke();
  poly(ctx, [[px, py - 23], [px + 12, py - 21], [px, py - 19]]);
  ctx.fillStyle = "#ff9f1c";
  ctx.fill();
  // stick arm out of the window, winding up with a snowball
  ctx.save();
  ctx.translate(px + 10, py - 12);
  ctx.rotate(-0.4 - wind * 1.6 + Math.sin(t * 5) * 0.1);
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#7a4a26";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(22, 0);
  ctx.stroke();
  if (wind > 0) {
    ctx.beginPath();
    ctx.arc(25, 0, 6, 0, Math.PI * 2);
    fillInk(ctx, "#ffffff", 2);
  }
  ctx.restore();
  ctx.fillStyle = "#fb8500";
  ctx.fillRect(-w / 2 + 3, top + h - 12, w - 6, 5);
  ctx.restore();
}

// A ramp sitting on the slope. Draw in slope-aligned coordinates.
export function drawRamp(ctx, type, w) {
  const style = {
    kick: { c: "#c98b4b", h: 26, label: "" },
    super: { c: "#e63946", h: 40, label: "SUPER" },
    long: { c: "#2b7bff", h: 34, label: "LONG" },
    space: { c: "#8b3dff", h: 48, label: "SPACE" },
  }[type];
  poly(ctx, [[-6, 0], [w, 0], [w, -style.h], [w - 6, -style.h - 2]]);
  fillInk(ctx, style.c, 3);
  ctx.strokeStyle = "rgba(255,255,255,0.6)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(2, -3);
  ctx.lineTo(w - 6, -style.h + 1);
  ctx.stroke();
  if (type === "space") {
    // little rocket fins
    poly(ctx, [[w - 2, -style.h], [w + 12, -style.h - 16], [w + 4, -style.h + 10]]);
    fillInk(ctx, "#ffd23f", 2);
  }
  if (style.label) {
    ctx.save();
    ctx.translate(w / 2 - 4, -style.h - 18);
    ctx.font = '900 14px "Arial Black", Impact, sans-serif';
    ctx.textAlign = "center";
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.strokeText(style.label, 0, 0);
    ctx.fillStyle = "#fff";
    ctx.fillText(style.label, 0, 0);
    ctx.restore();
  }
}

// A yeti on a rock, winding up a snowball. Origin: the rock's top middle.
export function drawYeti(ctx, t, wind) {
  // a snow mound to stand on
  ctx.beginPath();
  ctx.ellipse(0, 2, 40, 12, 0, Math.PI, 0);
  ctx.closePath();
  fillInk(ctx, "#ffffff", 2.5);
  const bob = Math.sin(t * 6) * 1.5;
  ctx.save();
  ctx.translate(0, -8 + bob);
  // body
  ctx.beginPath();
  ctx.ellipse(0, -30, 22, 30, 0, 0, Math.PI * 2);
  fillInk(ctx, "#eef6ff", 3);
  // fur tufts
  ctx.fillStyle = "#d4e6f7";
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(-12 + i * 8, -10, 5, 0, Math.PI);
    ctx.fill();
  }
  // face
  ctx.beginPath();
  ctx.ellipse(-6, -40, 11, 10, 0, 0, Math.PI * 2);
  fillInk(ctx, "#7fb3e0", 2.5);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-10, -43, 2.2, 0, Math.PI * 2);
  ctx.arc(-3, -43, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-6.5, -37, 4, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke();
  // throwing arm
  ctx.save();
  ctx.translate(14, -36);
  ctx.rotate(-0.4 - wind * 2.2);
  ctx.beginPath();
  ctx.ellipse(0, -14, 7, 16, 0, 0, Math.PI * 2);
  fillInk(ctx, "#eef6ff", 2.5);
  if (wind > 0.1) {
    ctx.beginPath();
    ctx.arc(0, -30, 8, 0, Math.PI * 2);
    fillInk(ctx, "#ffffff", 2.5);
  }
  ctx.restore();
  // other arm
  ctx.beginPath();
  ctx.ellipse(-20, -24, 6, 13, 0.4, 0, Math.PI * 2);
  fillInk(ctx, "#eef6ff", 2.5);
  ctx.restore();
}

export function drawSnowball(ctx, r = 9) {
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  fillInk(ctx, "#ffffff", 2.5);
  ctx.fillStyle = "#d6e8f7";
  ctx.beginPath();
  ctx.arc(r * 0.25, r * 0.3, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
}

export function drawSatellite(ctx, t) {
  ctx.save();
  ctx.rotate(Math.sin(t * 0.8) * 0.2 - 0.3);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.rect(side > 0 ? 20 : -68, -14, 48, 28);
    fillInk(ctx, "#2f5bd3", 2.5);
    ctx.strokeStyle = "#9fc0ff";
    ctx.lineWidth = 1.5;
    for (let k = 1; k < 4; k++) {
      const x = (side > 0 ? 20 : -68) + k * 12;
      ctx.beginPath();
      ctx.moveTo(x, -13);
      ctx.lineTo(x, 13);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(side * 14, 0);
    ctx.lineTo(side * 20, 0);
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.roundRect(-16, -20, 32, 40, 5);
  fillInk(ctx, "#e7b93b", 3);
  ctx.strokeStyle = "rgba(120,80,0,0.5)";
  ctx.lineWidth = 1.5;
  for (const y of [-8, 4]) {
    ctx.beginPath();
    ctx.moveTo(-15, y);
    ctx.lineTo(15, y);
    ctx.stroke();
  }
  // dish
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(0, -30);
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, -34, 12, 5, 0, 0, Math.PI * 2);
  fillInk(ctx, "#dddddd", 2.5);
  if (Math.sin(t * 8) > 0) {
    ctx.fillStyle = "#ff3b3b";
    ctx.beginPath();
    ctx.arc(0, -40, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ----------------------------------------------------------------- scenery
export function drawPine(ctx, s) {
  ctx.save();
  ctx.scale(s, s);
  ctx.fillStyle = "#6b4423";
  ctx.fillRect(-4, -12, 8, 14);
  const layers = [[-60, 20], [-42, 26], [-24, 32]];
  for (const [y, w] of layers) {
    poly(ctx, [[-w, y + 18], [0, y - 22], [w, y + 18]]);
    fillInk(ctx, "#1f7a4d", 2.5);
    poly(ctx, [[-w * 0.55, y - 2], [0, y - 22], [w * 0.55, y - 2], [w * 0.2, y + 2], [0, y - 3], [-w * 0.25, y + 3]]);
    ctx.fillStyle = "#fff";
    ctx.fill();
  }
  ctx.restore();
}

export function drawChurch(ctx) {
  ctx.beginPath();
  ctx.rect(-30, -60, 60, 60);
  fillInk(ctx, "#f4efe6", 3);
  ctx.beginPath();
  ctx.rect(-14, -130, 28, 72);
  fillInk(ctx, "#f4efe6", 3);
  poly(ctx, [[-18, -128], [0, -185], [18, -128]]);
  fillInk(ctx, "#c0392b", 3);
  poly(ctx, [[-38, -58], [0, -88], [38, -58]]);
  fillInk(ctx, "#c0392b", 3);
  ctx.beginPath();
  ctx.arc(0, -108, 8, 0, Math.PI * 2);
  fillInk(ctx, "#ffd23f", 2);
  ctx.beginPath();
  ctx.roundRect(-8, -26, 16, 26, [8, 8, 0, 0]);
  fillInk(ctx, "#6b4423", 2.5);
}

export function drawChalet(ctx, w, h, color) {
  ctx.beginPath();
  ctx.rect(-w / 2, -h, w, h);
  fillInk(ctx, color, 3);
  for (const x of [-w / 4, w / 4]) {
    ctx.beginPath();
    ctx.rect(x - 7, -h + 12, 14, 14);
    fillInk(ctx, "#ffe08a", 2);
  }
  poly(ctx, [[-w / 2 - 10, -h + 2], [0, -h - w * 0.45], [w / 2 + 10, -h + 2]]);
  fillInk(ctx, "#ffffff", 3);
}

export function drawFinish(ctx, t) {
  for (const x of [-70, 70]) {
    ctx.beginPath();
    ctx.rect(x - 5, -190, 10, 190);
    fillInk(ctx, "#ffffff", 2.5);
  }
  const wv = (x) => Math.sin(t * 4 + x * 0.05) * 3;
  poly(ctx, [[-70, -190 + wv(-70)], [70, -190 + wv(70)], [70, -150 + wv(70)], [-70, -150 + wv(-70)]]);
  fillInk(ctx, "#e63946", 3);
  ctx.fillStyle = "#fff";
  ctx.font = '900 24px "Arial Black", Impact, sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("FINISH", 0, -170);
  // checkered strip
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = i % 2 ? "#fff" : INK;
    ctx.fillRect(-70 + i * 10, -150 + wv(-70 + i * 10), 10, 6);
  }
}
