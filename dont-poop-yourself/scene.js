// Everything you see: the house, the hero, the cat and the ending effects.

export const W = 960, H = 540, FLOOR = 470;
export const SPOT = { couch: 250, room: 250, door: 645, bath: 790, toilet: 866, front: 120 };
const COUCH_HIP = 404, TOILET_HIP = 408;

const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
const fillRR = (c, x, y, w, h, r, fill, stroke, lw = 3) => {
  rr(c, x, y, w, h, r);
  c.fillStyle = fill; c.fill();
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
};
const circle = (c, x, y, r, fill) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); };
const INK = "#3a2a1e";

// ---------------------------------------------------------------- the house

function drawLiving(c, S, t) {
  c.fillStyle = "#f4d3a1"; c.fillRect(0, 0, 600, FLOOR);
  c.fillStyle = "#efc68f";
  for (let x = 8; x < 600; x += 40) c.fillRect(x, 22, 14, FLOOR - 22);
  c.fillStyle = "#a8703f"; c.fillRect(0, FLOOR, 600, H - FLOOR);
  c.strokeStyle = "#8c5a30"; c.lineWidth = 2;
  for (let y = FLOOR + 18; y < H; y += 18) { c.beginPath(); c.moveTo(0, y); c.lineTo(600, y); c.stroke(); }
  for (let i = 0; i < 14; i++) { const y = FLOOR + 18 * (i % 4); const x = (i * 97) % 600; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 18); c.stroke(); }
  c.fillStyle = "#fff3e0"; c.fillRect(0, FLOOR - 10, 600, 10);

  drawFrontDoor(c, S, t);
  drawWindow(c, S, t);

  // "Home Sweet Home" sampler
  fillRR(c, 455, 150, 110, 70, 4, "#fffaf0", "#8b5a2b", 6);
  c.fillStyle = "#c0392b"; c.font = "bold 15px 'Trebuchet MS', sans-serif"; c.textAlign = "center";
  c.fillText("Home Sweet", 510, 180); c.fillText("Home ♥", 510, 200);

  // floor lamp
  c.fillStyle = "#555"; c.fillRect(398, 300, 5, FLOOR - 300); c.fillRect(386, FLOOR - 6, 30, 6);
  const g = c.createRadialGradient(400, 300, 5, 400, 300, 120);
  g.addColorStop(0, "rgba(255,230,150,0.45)"); g.addColorStop(1, "rgba(255,230,150,0)");
  c.fillStyle = g; c.fillRect(280, 180, 240, 240);
  c.beginPath(); c.moveTo(380, 300); c.lineTo(420, 300); c.lineTo(412, 268); c.lineTo(388, 268); c.closePath();
  c.fillStyle = "#ffe08a"; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke();

  drawCouch(c, S);

  // coffee table, with the leftover taco and the game controller
  fillRR(c, 420, 418, 70, 9, 3, "#7a4a24", INK, 2);
  c.fillStyle = "#7a4a24"; c.fillRect(426, 427, 6, FLOOR - 427); c.fillRect(478, 427, 6, FLOOR - 427);
  fillRR(c, 428, 410, 40, 8, 4, "#fff", "#999", 1.5);
  if (S.fx !== "taco") drawTaco(c, 446, 410, 0.8);
  if (S.fx !== "gamer") { fillRR(c, 470, 410, 16, 8, 4, "#444"); circle(c, 474, 413, 1.6, "#e74c3c"); circle(c, 481, 413, 1.6, "#2ecc71"); }

  // TV
  fillRR(c, 505, 425, 85, 45, 4, "#6b4226", INK, 2);
  fillRR(c, 508, 345, 80, 76, 6, "#222", INK, 2);
  c.fillStyle = "#222"; c.fillRect(543, 420, 10, 6);
  drawTVScreen(c, S, t, 514, 351, 68, 62);
}

function drawTVScreen(c, S, t, x, y, w, h) {
  c.save();
  rr(c, x, y, w, h, 3); c.clip();
  if (S.fx === "gamer") {
    c.fillStyle = "#000"; c.fillRect(x, y, w, h);
    c.fillStyle = Math.floor(t * 3) % 2 ? "#ff4444" : "#ffdd44";
    c.font = "bold 13px monospace"; c.textAlign = "center";
    c.fillText("GAME", x + w / 2, y + 26); c.fillText("OVER", x + w / 2, y + 42);
  } else if (S.tv) {
    c.fillStyle = "#1e5aa8"; c.fillRect(x, y, w, h);
    // a little news anchor and a UFO picture
    circle(c, x + 18, y + 26, 8, "#f2c9a0"); c.fillStyle = "#333"; c.fillRect(x + 8, y + 34, 20, 16);
    c.fillStyle = "#0b1640"; c.fillRect(x + 36, y + 12, 26, 22);
    c.fillStyle = "#cfd8dc"; c.beginPath(); c.ellipse(x + 49, y + 24, 9, 3, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#c0392b"; c.fillRect(x, y + h - 14, w, 14);
    c.fillStyle = "#fff"; c.font = "bold 9px sans-serif"; c.textAlign = "left";
    c.fillText("BREAKING: UFO SPOTTED!!  BREAKING: UFO", x + w - ((t * 30) % 220), y + h - 4);
  } else {
    c.fillStyle = "#1b1f2a"; c.fillRect(x, y, w, h);
    c.fillStyle = "rgba(255,255,255,0.08)"; c.beginPath(); c.moveTo(x + 6, y + 4); c.lineTo(x + 26, y + 4); c.lineTo(x + 6, y + 30); c.fill();
  }
  c.restore();
}

function drawCouch(c, S) {
  const body = "#d0485e", dark = "#a8344a";
  fillRR(c, 140, 338, 220, 70, 18, body, INK);
  fillRR(c, 150, 392, 200, 34, 10, "#e15b72", INK);
  c.strokeStyle = dark; c.lineWidth = 2; c.beginPath(); c.moveTo(250, 396); c.lineTo(250, 424); c.stroke();
  fillRR(c, 124, 370, 34, 64, 12, body, INK);
  fillRR(c, 342, 370, 34, 64, 12, body, INK);
  c.fillStyle = "#5b3a1e"; c.fillRect(138, 434, 10, FLOOR - 434); c.fillRect(352, 434, 10, FLOOR - 434);
  fillRR(c, 300, 372, 34, 26, 8, "#ffd23f", INK, 2); // a cushion
}

function drawFrontDoor(c, S, t) {
  fillRR(c, 12, 292, 78, FLOOR - 292, 3, "#fff", INK, 2);
  if (S.frontDoor === "closed") {
    fillRR(c, 18, 298, 66, FLOOR - 298, 2, "#8b5a2b", INK, 2);
    c.strokeStyle = "#6e4420"; c.lineWidth = 2;
    c.strokeRect(26, 310, 50, 60); c.strokeRect(26, 384, 50, 70);
    circle(c, 74, 392, 4, "#f1c40f");
    circle(c, 51, 330, 3, "#333");
  } else {
    // open doorway: the night outside
    const g = c.createLinearGradient(0, 298, 0, FLOOR);
    g.addColorStop(0, "#0b1640"); g.addColorStop(1, "#243a7a");
    c.fillStyle = g; c.fillRect(18, 298, 66, FLOOR - 298);
    c.fillStyle = "#1d6b3a"; c.fillRect(18, FLOOR - 22, 66, 22);
    if (S.frontDoor === "broken") {
      c.save(); c.translate(96, FLOOR - 4); c.rotate(-0.12);
      fillRR(c, 0, -14, 120, 14, 2, "#8b5a2b", INK, 2);
      c.restore();
      c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(22, 330); c.lineTo(34, 340); c.lineTo(26, 352); c.stroke();
    } else {
      c.fillStyle = "#8b5a2b"; c.beginPath(); c.moveTo(84, 298); c.lineTo(98, 288); c.lineTo(98, FLOOR + 8); c.lineTo(84, FLOOR); c.fill();
      c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
    }
  }
}

function drawWindow(c, S, t) {
  const x = 150, y = 96, w = 170, h = 140;
  fillRR(c, x - 8, y - 8, w + 16, h + 16, 4, "#fff", INK, 2);
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, "#0b1640"); g.addColorStop(1, "#2a4690");
  c.fillStyle = g; c.fillRect(x, y, w, h);
  c.fillStyle = "#fff";
  for (let i = 0; i < 18; i++) {
    const sx = x + ((i * 53) % w), sy = y + ((i * 37) % (h - 40));
    c.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + i));
    c.fillRect(sx, sy, 2, 2);
  }
  c.globalAlpha = 1;
  circle(c, x + 30, y + 30, 14, "#fdf6c9");
  circle(c, x + 36, y + 26, 12, "#1a2a60");
  // neighbour's shed and fence
  c.fillStyle = "#14213d"; c.fillRect(x + 96, y + h - 40, 54, 40);
  c.beginPath(); c.moveTo(x + 90, y + h - 40); c.lineTo(x + 123, y + h - 60); c.lineTo(x + 156, y + h - 40); c.fill();
  c.fillStyle = "#1a2744"; c.fillRect(x, y + h - 16, w, 16);
  if (S.fx !== "ufo") drawUFO(c, x + 122 + Math.sin(t * 0.9) * 10, y + 52 + Math.sin(t * 2.1) * 3, 0.45, t);
  // window cross and curtains
  c.fillStyle = "#fff"; c.fillRect(x + w / 2 - 3, y, 6, h); c.fillRect(x, y + h / 2 - 3, w, 6);
  c.fillStyle = "#4caf7a";
  c.beginPath(); c.moveTo(x - 14, y - 14); c.lineTo(x + 22, y - 14); c.quadraticCurveTo(x + 4, y + 70, x + 16, y + h + 14); c.lineTo(x - 14, y + h + 14); c.fill();
  c.beginPath(); c.moveTo(x + w + 14, y - 14); c.lineTo(x + w - 22, y - 14); c.quadraticCurveTo(x + w - 4, y + 70, x + w - 16, y + h + 14); c.lineTo(x + w + 14, y + h + 14); c.fill();
  c.fillStyle = "#7a4a24"; c.fillRect(x - 20, y - 18, w + 40, 6);
}

export function drawUFO(c, x, y, s, t) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = "rgba(160,255,230,0.55)"; c.beginPath(); c.ellipse(0, -12, 26, 22, 0, Math.PI, 0); c.fill();
  c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
  c.fillStyle = "#cfd8dc"; c.beginPath(); c.ellipse(0, 0, 60, 16, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  c.fillStyle = "#90a4ae"; c.beginPath(); c.ellipse(0, 6, 40, 7, 0, 0, Math.PI); c.fill();
  const cols = ["#ff5252", "#ffd740", "#69f0ae", "#40c4ff"];
  for (let i = 0; i < 5; i++) circle(c, -40 + i * 20, 2, 5, cols[(i + Math.floor(t * 6)) % 4]);
  c.restore();
}

function drawHall(c, S, t) {
  c.fillStyle = "#e3b87c"; c.fillRect(596, 22, 94, FLOOR - 22);
  c.fillStyle = "#a8703f"; c.fillRect(596, FLOOR, 94, H - FLOOR);
  c.fillStyle = "#fff3e0"; c.fillRect(596, FLOOR - 10, 94, 10);
  c.fillStyle = "#c89a5e"; c.fillRect(596, 22, 4, FLOOR - 22); c.fillRect(686, 22, 4, FLOOR - 22);
  fillRR(c, 606, 292, 78, FLOOR - 292, 3, "#fff", INK, 2);
  if (S.doorOpen) {
    c.fillStyle = S.light ? "#bfe6f0" : "#151a2c"; c.fillRect(612, 298, 66, FLOOR - 298);
    if (S.light) { c.fillStyle = "#e9eef3"; c.fillRect(612, FLOOR - 20, 66, 20); }
    c.fillStyle = "#c98a4b"; c.beginPath(); c.moveTo(612, 298); c.lineTo(628, 306); c.lineTo(628, FLOOR - 4); c.lineTo(612, FLOOR); c.fill();
    c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
  } else {
    fillRR(c, 612, 298, 66, FLOOR - 298, 2, "#c98a4b", INK, 2);
    c.strokeStyle = "#a86f38"; c.lineWidth = 2;
    c.strokeRect(620, 310, 50, 60); c.strokeRect(620, 384, 50, 70);
    circle(c, 670, 392, 4, "#f1c40f");
    fillRR(c, 630, 318, 30, 22, 4, "#fff", INK, 1.5);
    drawMiniToilet(c, 645, 336, 0.32, "#3a86ff");
  }
}

function drawMiniToilet(c, x, y, s, col) {
  c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = col;
  c.fillRect(6, -46, 20, 26);
  c.beginPath(); c.moveTo(-26, -22); c.lineTo(26, -22); c.quadraticCurveTo(24, 0, 6, 2); c.lineTo(-10, 2); c.quadraticCurveTo(-26, -4, -26, -22); c.fill();
  c.fillRect(-8, 0, 16, 10);
  c.restore();
}

function drawBath(c, S, t) {
  c.fillStyle = "#c4e8f2"; c.fillRect(690, 22, 270, FLOOR - 22);
  c.strokeStyle = "#a6d5e3"; c.lineWidth = 2;
  for (let y = 300; y < FLOOR; y += 28) { c.beginPath(); c.moveTo(690, y); c.lineTo(960, y); c.stroke(); }
  for (let x = 704; x < 960; x += 28) { c.beginPath(); c.moveTo(x, 300); c.lineTo(x, FLOOR); c.stroke(); }
  c.fillStyle = "#e0f4f9"; c.fillRect(690, 294, 270, 6);
  for (let x = 690, i = 0; x < 960; x += 30, i++) {
    c.fillStyle = i % 2 ? "#e9eef3" : "#cdd7e0"; c.fillRect(x, FLOOR, 30, 35);
    c.fillStyle = i % 2 ? "#cdd7e0" : "#e9eef3"; c.fillRect(x, FLOOR + 35, 30, 35);
  }
  // light bulb
  c.strokeStyle = "#555"; c.lineWidth = 2; c.beginPath(); c.moveTo(830, 22); c.lineTo(830, 62); c.stroke();
  fillRR(c, 824, 58, 12, 8, 2, "#888");
  if (S.light) {
    const g = c.createRadialGradient(830, 74, 4, 830, 74, 160);
    g.addColorStop(0, "rgba(255,245,170,0.6)"); g.addColorStop(1, "rgba(255,245,170,0)");
    c.fillStyle = g; c.fillRect(690, 22, 270, 230);
  }
  circle(c, 830, 74, 11, S.light ? "#fff4a8" : "#d5d5d5");
  c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.arc(830, 74, 11, 0, Math.PI * 2); c.stroke();
  // light switch
  fillRR(c, 700, 318, 16, 26, 3, "#fff", INK, 1.5);
  fillRR(c, 705, S.light ? 322 : 330, 6, 10, 2, "#bbb");
  // towel
  c.fillStyle = "#777"; c.fillRect(880, 228, 60, 4);
  fillRR(c, 886, 230, 46, 62, 4, "#ff8fab", INK, 2);
  c.fillStyle = "#fff"; c.fillRect(888, 262, 42, 6); c.fillRect(888, 274, 42, 4);
  // mirror
  fillRR(c, 740, 254, 70, 82, 30, "#e0e0e0", INK, 2);
  rr(c, 746, 260, 58, 70, 26); c.fillStyle = "#d8f3ff"; c.fill();
  c.strokeStyle = "rgba(255,255,255,0.9)"; c.lineWidth = 4;
  c.beginPath(); c.moveTo(760, 300); c.lineTo(780, 276); c.stroke();
  c.beginPath(); c.moveTo(770, 312); c.lineTo(786, 292); c.stroke();
  // vanity
  fillRR(c, 735, 396, 82, FLOOR - 396, 3, "#f6efe4", INK, 2);
  if (S.cabinetOpen) {
    c.fillStyle = "#4a3a2a"; c.fillRect(741, 404, 70, FLOOR - 412);
    // plunger and rubber duck
    c.fillStyle = "#8b5a2b"; c.fillRect(752, 414, 4, 36); fillRR(c, 744, 446, 20, 10, 5, "#c0392b");
    circle(c, 788, 452, 7, "#ffd23f"); circle(c, 794, 445, 5, "#ffd23f"); c.fillStyle = "#ff8c00"; c.fillRect(798, 444, 5, 3);
    if (S.spare) drawRoll(c, 772, 424, true);
    c.fillStyle = "#f6efe4"; c.beginPath(); c.moveTo(741, 404); c.lineTo(728, 398); c.lineTo(728, FLOOR + 4); c.lineTo(741, FLOOR - 8); c.fill();
    c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
  } else {
    c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(741, 404, 70, FLOOR - 412);
    circle(c, 802, 432, 3, "#999");
  }
  fillRR(c, 730, 386, 92, 12, 4, "#e8e8e8", INK, 2);
  fillRR(c, 770, 370, 6, 18, 2, "#b0bec5", INK, 1.5); fillRR(c, 770, 368, 18, 5, 2, "#b0bec5", INK, 1.5);
  fillRR(c, 798, 378, 14, 9, 4, "#9be7a5", INK, 1.5);
  // toilet paper holder
  c.fillStyle = "#999"; c.fillRect(824, 366, 22, 3);
  drawRoll(c, 835, 380, S.roll === "full");
  // magazine basket
  fillRR(c, 934, 446, 24, 24, 3, "#c79a5b", INK, 2);
  c.save(); c.translate(946, 446); c.rotate(-0.25); fillRR(c, -8, -18, 16, 22, 2, "#e74c3c", INK, 1.5); c.restore();
  drawToilet(c, S, t);
}

function drawRoll(c, x, y, full) {
  if (full) {
    fillRR(c, x - 12, y - 10, 24, 22, 6, "#fff", "#9aa", 1.5);
    c.fillStyle = "#fff"; c.fillRect(x - 10, y + 10, 10, 12);
    c.strokeStyle = "#9aa"; c.lineWidth = 1; c.strokeRect(x - 10, y + 10, 10, 12);
  } else {
    fillRR(c, x - 6, y - 7, 12, 14, 3, "#c4935a", INK, 1.5);
  }
}

function drawToilet(c, S, t) {
  const white = "#fbfbfb", edge = "#7f97a3";
  fillRR(c, 880, 314, 60, 10, 4, white, edge, 2);
  fillRR(c, 886, 322, 50, 84, 6, white, edge, 2);
  fillRR(c, 866, 334, 22, 6, 3, "#b0bec5", edge, 1.5);
  fillRR(c, 848, 426, 44, FLOOR - 426, 8, white, edge, 2);
  c.beginPath(); c.moveTo(824, 412); c.lineTo(910, 412); c.quadraticCurveTo(908, 440, 882, 446); c.lineTo(852, 446); c.quadraticCurveTo(826, 440, 824, 412); c.closePath();
  c.fillStyle = white; c.fill(); c.strokeStyle = edge; c.lineWidth = 2; c.stroke();
  fillRR(c, 820, 404, 92, 9, 4, "#ffffff", edge, 2);
  if (S.lidUp) fillRR(c, 874, 318, 11, 90, 5, "#ffffff", edge, 2);
  else fillRR(c, 818, 396, 94, 9, 5, "#f2f7fa", edge, 2);
}

// ---------------------------------------------------------------- characters

export function drawCat(c, x, y, mood, t) {
  const fur = "#f29a3a", str = "#d9761f";
  c.save(); c.translate(x, y);
  c.strokeStyle = INK; c.lineWidth = 2;
  if (mood === "sleep") {
    c.fillStyle = fur; c.beginPath(); c.ellipse(4, -12, 28, 14 + Math.sin(t * 2) * 1, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.strokeStyle = str; c.lineWidth = 3;
    for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-2 + i * 10, -25); c.lineTo(2 + i * 10, -14); c.stroke(); }
    c.strokeStyle = INK; c.lineWidth = 2;
    c.fillStyle = fur; c.beginPath(); c.ellipse(26, -4, 16, 5, 0.1, 0, Math.PI * 2); c.fill(); c.stroke();
    catHead(c, -20, -16, false);
    c.fillStyle = "rgba(40,40,80,0.8)"; c.font = "bold 14px sans-serif"; c.textAlign = "left";
    const z = (t * 0.8) % 1;
    c.globalAlpha = 1 - z; c.fillText("z", -30 - z * 10, -40 - z * 26); c.globalAlpha = 1;
  } else if (mood === "angry") {
    c.translate(0, -Math.abs(Math.sin(t * 14)) * 6);
    c.fillStyle = fur; c.beginPath(); c.moveTo(-26, 0); c.quadraticCurveTo(0, -56, 26, 0); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = INK;
    for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI; c.beginPath(); c.moveTo(Math.cos(a) * 20, -14 + Math.sin(a) * 22); c.lineTo(Math.cos(a) * 30, -14 + Math.sin(a) * 32); c.stroke(); }
    c.fillStyle = fur; c.fillRect(-22, -6, 6, 8); c.fillRect(16, -6, 6, 8);
    c.beginPath(); c.moveTo(24, -10); c.lineTo(40, -50); c.lineTo(46, -46); c.lineTo(30, -8); c.fill(); c.stroke();
    catHead(c, -30, -26, true);
  } else {
    c.fillStyle = fur; c.beginPath(); c.ellipse(0, -18, 15, 20, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(12, -4); c.quadraticCurveTo(36, -2, 30, -26); c.lineWidth = 6; c.strokeStyle = fur; c.stroke();
    c.lineWidth = 2; c.strokeStyle = INK;
    catHead(c, 0, -44, true);
  }
  c.restore();
}

function catHead(c, x, y, open) {
  const fur = "#f29a3a";
  c.fillStyle = fur;
  c.beginPath(); c.moveTo(x - 11, y - 4); c.lineTo(x - 9, y - 18); c.lineTo(x - 1, y - 8); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(x + 11, y - 4); c.lineTo(x + 9, y - 18); c.lineTo(x + 1, y - 8); c.fill(); c.stroke();
  c.beginPath(); c.arc(x, y, 12, 0, Math.PI * 2); c.fill(); c.stroke();
  if (open) {
    circle(c, x - 5, y - 1, 3.2, "#fff"); circle(c, x + 5, y - 1, 3.2, "#fff");
    circle(c, x - 5, y - 1, 1.6, "#222"); circle(c, x + 5, y - 1, 1.6, "#222");
  } else {
    c.beginPath(); c.arc(x - 5, y - 1, 3, 0.2, Math.PI - 0.2); c.stroke();
    c.beginPath(); c.arc(x + 5, y - 1, 3, 0.2, Math.PI - 0.2); c.stroke();
  }
  circle(c, x, y + 4, 1.8, "#e17aa0");
}

// The hero, drawn from the site character's settings.
// pose: stand | walk | sit | fallen | float | cheer | freeze | dance | jump
export function drawHero(c, av, x, y, o) {
  const m = o.mood || 0, t = o.t || 0;
  c.save(); c.translate(x, y);
  if (o.pose === "fallen") { c.translate(0, -22); c.rotate(-Math.PI / 2 * (o.facing || 1)); }
  if (o.pose === "float") c.rotate(Math.sin(t * 2.4) * 0.18);
  const sit = o.pose === "sit";
  const hip = sit ? 0 : -62;
  const legLen = o.legLen || 60;
  const walkA = o.pose === "walk" ? Math.sin(t * 12) * 0.35 : o.pose === "dance" ? Math.sin(t * 9) * 0.5 : 0;
  if (o.pose === "walk") c.translate(0, -Math.abs(Math.sin(t * 12)) * 3);
  if (o.pose === "dance") c.translate(Math.sin(t * 9) * 6, -Math.abs(Math.sin(t * 9)) * 8);

  // cape goes behind everything
  if (av.accessory === "cape") {
    c.fillStyle = "#c0392b";
    c.beginPath(); c.moveTo(-20, hip - 50); c.lineTo(20, hip - 50); c.lineTo(30 + Math.sin(t * 3) * 3, sit ? hip + 10 : hip + 34); c.lineTo(-30, sit ? hip + 10 : hip + 34); c.closePath(); c.fill();
  }
  // long hair goes behind the head
  const headY = hip - 74;
  if (av.hairStyle === "long") { c.fillStyle = av.hair; rr(c, -27, headY - 12, 54, 52, 14); c.fill(); }

  // legs
  if (sit) {
    // seen from the side: thighs forward, shins down to the floor
    c.save(); c.scale(o.legDir || 1, 1);
    for (const k of [0, 1]) {
      const dx = k ? 0 : -7, dy = k ? 0 : -3;
      const legCol = o.pantsDown ? av.skin : av.pants;
      fillRR(c, -14 + dx, -6 + dy, 50, 17, 8, legCol, INK, 2);
      fillRR(c, 22 + dx, 2 + dy, 15, legLen - 8 - dy, 6, legCol, INK, 2);
      if (o.pantsDown) fillRR(c, 18 + dx, legLen - 22, 23, 14, 5, av.pants, INK, 2);
      c.fillStyle = av.shoes; c.beginPath(); c.ellipse(34 + dx, legLen - 3, 13, 6, 0, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  } else {
    for (const s of [-1, 1]) {
      c.save(); c.translate(s * 9, hip); c.rotate(walkA * s);
      if (o.pantsDown) {
        fillRR(c, -7, 0, 14, 48, 5, av.skin, INK, 2);
        fillRR(c, -10, 40, 20, 14, 5, av.pants, INK, 2);
      } else fillRR(c, -8, 0, 16, 54, 5, av.pants, INK, 2);
      c.fillStyle = av.shoes; c.beginPath(); c.ellipse(s * 3, 58, 11, 6, 0, 0, Math.PI * 2); c.fill();
      c.restore();
    }
  }
  // hips: underwear, or trousers and belt
  if (o.pantsDown) {
    fillRR(c, -21, hip - 6, 42, 18, 5, "#ffffff", INK, 2);
    c.fillStyle = "#e74c3c"; c.font = "9px sans-serif"; c.textAlign = "center";
    c.fillText("♥", -10, hip + 6); c.fillText("♥", 4, hip + 3); c.fillText("♥", 14, hip + 9);
  } else {
    fillRR(c, -21, hip - 8, 42, 14, 5, av.pants, INK, 2);
    c.fillStyle = "#5b3a1e"; c.fillRect(-21, hip - 8, 42, 5);
    if (o.belt) fillRR(c, -5, hip - 10, 10, 9, 2, "#f1c40f", INK, 1.5);
    else { c.fillStyle = "#5b3a1e"; c.fillRect(4, hip - 4, 5, 12); fillRR(c, 2, hip + 6, 9, 8, 2, "#f1c40f", INK, 1.5); }
  }
  // body
  fillRR(c, -22, hip - 52, 44, 48, 12, av.shirt, INK, 2);

  // arms
  const armAt = (s) => {
    switch (o.pose) {
      case "cheer": case "freeze": case "float": return -s * (Math.PI - 0.5) + (o.pose === "cheer" ? Math.sin(t * 8) * 0.15 : 0);
      case "dance": return s > 0 ? -(Math.PI - 0.6) + Math.sin(t * 9) * 0.4 : 0.3 + Math.sin(t * 9) * 0.4;
      case "jump": return -s * 2.2;
      default:
        if (o.arms === "game") return s * 0.95;
        if (o.arms === "belly") return s * 0.85;
        return -s * 0.12 + walkA * 0.6 * s;
    }
  };
  for (const s of [-1, 1]) {
    c.save(); c.translate(s * 19, hip - 46); c.rotate(armAt(s));
    fillRR(c, -6, 0, 12, 38, 6, av.skin, INK, 2);
    fillRR(c, -7, -2, 14, 16, 6, av.shirt, INK, 2);
    circle(c, 0, 40, 6.5, av.skin);
    c.restore();
  }
  if (o.arms === "game" && !["cheer", "freeze", "float", "dance", "jump"].includes(o.pose)) {
    fillRR(c, -14, hip - 26, 28, 12, 6, "#444", INK, 2);
    circle(c, -6, hip - 20, 2, "#e74c3c"); circle(c, 6, hip - 20, 2, "#2ecc71");
  }

  // head
  fillRR(c, -6, hip - 56, 12, 8, 3, av.skin);
  circle(c, 0, headY, 24, av.skin);
  c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.arc(0, headY, 24, 0, Math.PI * 2); c.stroke();
  if (m > 0.82) { c.fillStyle = `rgba(110,190,70,${Math.min(0.45, (m - 0.82) * 2.4)})`; c.beginPath(); c.arc(0, headY + 4, 22, 0, Math.PI); c.fill(); }
  drawFace(c, o, headY, m, t);
  drawHair(c, av, headY, t);
  drawAccessory(c, av, headY);
  c.restore();
}

function drawFace(c, o, hy, m, t) {
  const f = o.face || (m > 0.75 ? "panic" : m > 0.45 ? "worried" : "calm");
  const fx = (o.facing || 1) * 2;
  c.strokeStyle = INK; c.lineWidth = 2; c.lineCap = "round";
  if (f === "sleep") {
    for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 9 + fx, hy - 2, 4, 0.2, Math.PI - 0.2); c.stroke(); }
  } else if (f === "dizzy") {
    for (const s of [-1, 1]) {
      const x = s * 9 + fx, y = hy - 2;
      c.beginPath(); c.moveTo(x - 4, y - 4); c.lineTo(x + 4, y + 4); c.moveTo(x + 4, y - 4); c.lineTo(x - 4, y + 4); c.stroke();
    }
  } else {
    const big = f === "panic" || f === "shock";
    for (const s of [-1, 1]) {
      c.fillStyle = "#fff"; c.beginPath(); c.ellipse(s * 9 + fx, hy - 2, big ? 7 : 5.5, big ? 8 : 6.5, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      circle(c, s * 9 + fx * 1.5, hy - 1, big ? 2 : 3, "#222");
    }
    if (f !== "calm" && f !== "happy") {
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 4 + fx, hy - 12); c.lineTo(s * 14 + fx, hy - 14 + (f === "panic" ? 3 : 0)); c.stroke(); }
    }
  }
  circle(c, fx * 2, hy + 4, 2.5, "rgba(0,0,0,0.25)");
  const my = hy + 12;
  c.beginPath();
  if (f === "happy") { c.arc(fx, my - 3, 8, 0.15, Math.PI - 0.15); c.fillStyle = "#7a2d2d"; c.fill(); c.stroke(); }
  else if (f === "calm") { c.arc(fx, my - 4, 6, 0.3, Math.PI - 0.3); c.stroke(); }
  else if (f === "worried") { c.moveTo(fx - 7, my); for (let i = 0; i <= 4; i++) c.lineTo(fx - 7 + i * 3.5, my + (i % 2 ? -2 : 1)); c.stroke(); }
  else if (f === "shock") { c.ellipse(fx, my, 5, 7, 0, 0, Math.PI * 2); c.fillStyle = "#5a1d1d"; c.fill(); c.stroke(); }
  else if (f === "sleep" || f === "dizzy") { c.arc(fx, my, 4, 0, Math.PI * 2); c.stroke(); }
  else { c.rect(fx - 8, my - 4, 16, 8); c.fillStyle = "#fff"; c.fill(); c.stroke(); c.beginPath(); c.moveTo(fx - 8, my); c.lineTo(fx + 8, my); c.moveTo(fx - 3, my - 4); c.lineTo(fx - 3, my + 4); c.moveTo(fx + 3, my - 4); c.lineTo(fx + 3, my + 4); c.stroke(); }
  if (m > 0.45 && f !== "happy" && f !== "sleep") {
    const d = (t * 1.2) % 1;
    c.fillStyle = "#7fd3ff"; c.beginPath(); c.ellipse(22, hy - 10 + d * 18, 3.5, 5, 0, 0, Math.PI * 2); c.fill();
    if (m > 0.75) { c.beginPath(); c.ellipse(-23, hy - 6 + ((d + 0.5) % 1) * 18, 3, 4.5, 0, 0, Math.PI * 2); c.fill(); }
  }
}

function drawHair(c, av, hy, t) {
  c.fillStyle = av.hair;
  switch (av.hairStyle) {
    case "bald":
      c.fillStyle = "rgba(255,255,255,0.45)"; c.beginPath(); c.ellipse(-8, hy - 15, 6, 3, -0.4, 0, Math.PI * 2); c.fill();
      return;
    case "spiky":
      c.beginPath(); c.moveTo(-25, hy - 4);
      for (let i = 0; i <= 6; i++) { const x = -25 + i * 8.3; c.lineTo(x, hy - 20 - (i % 2 ? 0 : 0)); c.lineTo(x + 4, hy - 38 + Math.abs(i - 3) * 3); }
      c.lineTo(25, hy - 4); c.quadraticCurveTo(0, hy - 18, -25, hy - 4); c.fill();
      return;
    case "curly":
      for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI; circle(c, Math.cos(a) * 22, hy - 4 + Math.sin(a) * 20, 9, av.hair); }
      return;
    default:
      c.beginPath(); c.ellipse(0, hy - 12, 26, 16, 0, Math.PI, 0); c.fill();
      c.beginPath(); c.moveTo(-26, hy - 12); c.quadraticCurveTo(-10, hy - 4, 4, hy - 14); c.quadraticCurveTo(14, hy - 4, 26, hy - 12); c.fill();
      if (av.hairStyle === "ponytail") {
        c.beginPath(); c.ellipse(30, hy - 2, 8, 16, 0.4, 0, Math.PI * 2); c.fill();
        circle(c, 25, hy - 14, 4, "#e74c3c");
      }
  }
}

function drawAccessory(c, av, hy) {
  c.strokeStyle = INK; c.lineWidth = 2;
  switch (av.accessory) {
    case "cap":
      c.fillStyle = "#e74c3c"; c.beginPath(); c.ellipse(0, hy - 16, 26, 14, 0, Math.PI, 0); c.fill(); c.stroke();
      fillRR(c, 0, hy - 18, 36, 6, 3, "#c0392b", INK, 2);
      break;
    case "glasses":
      for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 9 + 2, hy - 2, 8, 0, Math.PI * 2); c.stroke(); }
      c.beginPath(); c.moveTo(-1, hy - 2); c.lineTo(5, hy - 2); c.stroke();
      break;
    case "crown":
      c.fillStyle = "#f1c40f"; c.beginPath(); c.moveTo(-16, hy - 20); c.lineTo(-16, hy - 38); c.lineTo(-8, hy - 28); c.lineTo(0, hy - 42); c.lineTo(8, hy - 28); c.lineTo(16, hy - 38); c.lineTo(16, hy - 20); c.closePath(); c.fill(); c.stroke();
      break;
    case "headband":
      c.fillStyle = "#e74c3c"; c.fillRect(-24, hy - 16, 48, 6);
      break;
  }
}

export function drawPoop(c, x, y, s = 1, face = true) {
  c.save(); c.translate(x, y); c.scale(s, s);
  const b = "#7a4a21";
  c.strokeStyle = "#4a2a10"; c.lineWidth = 2;
  for (const [w, h, yy] of [[26, 10, -8], [20, 9, -20], [13, 8, -30]]) { c.fillStyle = b; c.beginPath(); c.ellipse(0, yy, w, h, 0, 0, Math.PI * 2); c.fill(); c.stroke(); }
  c.fillStyle = b; c.beginPath(); c.moveTo(-6, -36); c.quadraticCurveTo(2, -46, 6, -42); c.quadraticCurveTo(4, -36, 6, -34); c.fill(); c.stroke();
  if (face) {
    circle(c, -7, -20, 4, "#fff"); circle(c, 7, -20, 4, "#fff");
    circle(c, -6, -19, 2, "#222"); circle(c, 8, -19, 2, "#222");
    c.beginPath(); c.arc(0, -12, 6, 0.2, Math.PI - 0.2); c.stroke();
  }
  c.restore();
}

function drawTaco(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = "#4caf50"; c.beginPath(); c.arc(0, 0, 16, Math.PI, 0); c.fill();
  circle(c, -6, -10, 3, "#e53935"); circle(c, 5, -12, 3, "#e53935");
  c.fillStyle = "#f4c542"; c.beginPath(); c.arc(0, 2, 18, Math.PI, 0); c.lineTo(14, 2); c.arc(0, 2, 14, 0, Math.PI, true); c.closePath(); c.fill();
  c.strokeStyle = "#b8860b"; c.lineWidth = 1.5; c.stroke();
  c.restore();
}

function drawPerson(c, x, y, shirt, hat, facing, t, armUp) {
  c.save(); c.translate(x, y); c.scale(facing, 1);
  for (const s of [-1, 1]) { fillRR(c, s * 9 - 8, -62, 16, 56, 5, shirt === "#1f3a68" ? "#1f3a68" : "#2d3e50", INK, 2); c.fillStyle = "#111"; c.beginPath(); c.ellipse(s * 9 + 3, -4, 11, 6, 0, 0, Math.PI * 2); c.fill(); }
  fillRR(c, -22, -114, 44, 56, 12, shirt, INK, 2);
  c.save(); c.translate(18, -106); c.rotate(armUp ? -2.2 : -1.3); fillRR(c, -6, 0, 12, 40, 6, shirt, INK, 2); circle(c, 0, 40, 6.5, "#c68c5a"); c.restore();
  circle(c, 0, -136, 24, "#c68c5a");
  c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.arc(0, -136, 24, 0, Math.PI * 2); c.stroke();
  circle(c, 8, -140, 3, "#222"); circle(c, -4, -140, 3, "#222");
  c.beginPath(); c.arc(4, -126, 7, 0, Math.PI); c.stroke();
  c.fillStyle = hat; c.beginPath(); c.ellipse(0, -152, 26, 13, 0, Math.PI, 0); c.fill(); c.stroke();
  fillRR(c, -4, -155, 36, 6, 3, hat, INK, 2);
  c.restore();
}

// ---------------------------------------------------------------- effects

function stink(c, x, y, t, s = 1) {
  c.save(); c.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    const ox = x + (i - 1) * 22 * s, ph = t * 3 + i * 2;
    c.strokeStyle = `rgba(110,170,60,${0.85 - i * 0.1})`; c.lineWidth = 4 * s;
    c.beginPath();
    for (let k = 0; k <= 10; k++) {
      const yy = y - k * 6 * s - ((t * 24) % (6 * s)), xx = ox + Math.sin(ph + k * 0.8) * 6 * s;
      k ? c.lineTo(xx, yy) : c.moveTo(xx, yy);
    }
    c.stroke();
  }
  for (let i = 0; i < 3; i++) {
    const a = t * (4 + i) + i * 2.1, fx = x + Math.cos(a) * 44 * s, fy = y - 40 * s + Math.sin(a * 1.3) * 22 * s;
    c.fillStyle = "rgba(255,255,255,0.8)"; c.beginPath(); c.ellipse(fx - 2, fy - 3, 3, 2, -0.5, 0, Math.PI * 2); c.ellipse(fx + 2, fy - 3, 3, 2, 0.5, 0, Math.PI * 2); c.fill();
    circle(c, fx, fy, 2.6, "#111");
  }
  c.restore();
}

export function drawBubble(c, x, y, text, kind = "say") {
  c.save();
  c.font = "bold 18px 'Trebuchet MS', sans-serif";
  const w = c.measureText(text).width + 24, h = 34;
  const bx = Math.max(6, Math.min(W - w - 6, x - w / 2)), by = Math.max(28, y - h);
  c.fillStyle = "#fff"; c.strokeStyle = INK; c.lineWidth = 2.5;
  rr(c, bx, by, w, h, 14); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(x - 8, by + h - 1); c.lineTo(x, by + h + 12); c.lineTo(x + 8, by + h - 1); c.fill();
  c.beginPath(); c.moveTo(x - 8, by + h); c.lineTo(x, by + h + 12); c.lineTo(x + 8, by + h); c.stroke();
  c.fillStyle = kind === "shout" ? "#c0392b" : INK; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText(text, bx + w / 2, by + h / 2 + 1);
  c.restore();
}

function confetti(c, S, t) {
  if (!S.particles.length) {
    for (let i = 0; i < 120; i++) S.particles.push({ x: Math.random() * W, y: -Math.random() * H, v: 60 + Math.random() * 120, r: Math.random() * 6, col: ["#ff5252", "#ffd740", "#69f0ae", "#40c4ff", "#e040fb"][i % 5] });
  }
  for (const p of S.particles) {
    const y = (p.y + S.fxT * p.v) % (H + 20);
    c.save(); c.translate(p.x + Math.sin(t * 2 + p.r) * 10, y); c.rotate(t * 3 + p.r);
    c.fillStyle = p.col; c.fillRect(-4, -2, 8, 4); c.restore();
  }
}

function heroAnchor(S) {
  if (S.seat === "couch") return { x: S.heroX, y: COUCH_HIP, top: COUCH_HIP - 104 };
  if (S.seat === "toilet") return { x: S.heroX, y: TOILET_HIP, top: TOILET_HIP - 104 };
  return { x: S.heroX, y: FLOOR, top: FLOOR - 166 };
}

function drawFxBack(c, S, t) {
  const a = heroAnchor(S), T = S.fxT;
  switch (S.fx) {
    case "ufo": {
      const ux = a.x, uy = 70 + Math.sin(t * 2) * 6;
      c.fillStyle = `rgba(190,255,160,${0.28 + Math.sin(t * 10) * 0.05})`;
      c.beginPath(); c.moveTo(ux - 30, uy + 10); c.lineTo(ux + 30, uy + 10); c.lineTo(ux + 90, FLOOR + 10); c.lineTo(ux - 90, FLOOR + 10); c.closePath(); c.fill();
      break;
    }
    case "disco":
      for (let i = 0; i < 7; i++) {
        c.fillStyle = ["rgba(255,82,82,.25)", "rgba(255,215,64,.25)", "rgba(105,240,174,.25)", "rgba(64,196,255,.25)", "rgba(224,64,251,.25)"][i % 5];
        circle(c, (i * 173 + t * 160 * (i % 2 ? 1 : -1)) % W + (i % 2 ? 0 : W) % W, 150 + Math.sin(t * 2 + i) * 120 + 120, 60, c.fillStyle);
      }
      break;
  }
}

function drawFx(c, S, t) {
  const a = heroAnchor(S), T = S.fxT;
  switch (S.fx) {
    case "stink": stink(c, a.x, a.top + 30, t); break;
    case "floor": drawPoop(c, a.x - 46, FLOOR + 6, 0.9); stink(c, a.x - 46, FLOOR - 40, t, 0.8); break;
    case "fallen": drawPoop(c, a.x + 40 * S.facing, FLOOR + 6, 0.8); stink(c, a.x, FLOOR - 50, t, 0.8);
      for (let i = 0; i < 3; i++) { const an = t * 4 + i * 2.1; c.fillStyle = "#ffd23f"; c.font = "20px sans-serif"; c.textAlign = "center"; c.fillText("★", a.x - 110 * S.facing + Math.cos(an) * 26, FLOOR - 50 + Math.sin(an) * 9); }
      break;
    case "lid": drawPoop(c, 862, 398, 0.75); stink(c, 862, 360, t, 0.8); break;
    case "couch": drawPoop(c, 300, 396, 0.7); stink(c, 290, 340, t, 0.8); break;
    case "flood": {
      const lvl = Math.min(130, T * 55);
      for (let i = 0; i < 26; i++) {
        const k = (t * 2 + i * 0.37) % 1;
        circle(c, 866 + Math.sin(i * 7) * 30 * k, 400 - Math.sin(k * Math.PI) * 120, 6, "rgba(90,170,240,0.8)");
      }
      c.fillStyle = "rgba(70,150,230,0.55)";
      c.beginPath(); c.moveTo(0, H);
      for (let x = 0; x <= W; x += 20) c.lineTo(x, H - lvl + Math.sin(x / 40 + t * 3) * 5);
      c.lineTo(W, H); c.closePath(); c.fill();
      if (T > 1.2) { c.font = "34px sans-serif"; c.textAlign = "center"; c.fillText("🦆", 820 + Math.sin(t) * 40, H - lvl + 4); }
      break;
    }
    case "ufo": {
      const ux = a.x, uy = 70 + Math.sin(t * 2) * 6;
      drawUFO(c, ux, uy, 1.4, t);
      break;
    }
    case "police": {
      if (Math.floor(t * 5) % 2) { c.fillStyle = "rgba(255,40,40,0.2)"; } else { c.fillStyle = "rgba(40,90,255,0.2)"; }
      c.fillRect(0, 0, W, H);
      const ix = Math.min(T * 160, 120);
      drawPerson(c, 60 + ix, FLOOR, "#1f3a68", "#1f3a68", 1, t, true);
      drawPerson(c, 10 + ix * 0.8, FLOOR, "#1f3a68", "#1f3a68", 1, t, false);
      c.fillStyle = "rgba(255,255,200,0.25)"; c.beginPath(); c.moveTo(90 + ix, 330); c.lineTo(a.x, a.top + 40); c.lineTo(a.x, a.top + 120); c.closePath(); c.fill();
      if (T > 0.4) drawBubble(c, 70 + ix, FLOOR - 190, "FREEZE!", "shout");
      stink(c, a.x, a.top + 30, t);
      break;
    }
    case "pizza":
      drawPerson(c, 50, FLOOR, "#d32f2f", "#d32f2f", 1, t, false);
      fillRR(c, 66, 360, 46, 10, 2, "#e8c28a", INK, 2);
      if (T > 0.5) drawBubble(c, 60, FLOOR - 190, "Pizza...?", "say");
      stink(c, a.x, a.top + 30, t);
      break;
    case "gamer": stink(c, a.x, a.top + 30, t); break;
    case "taco": drawTaco(c, a.x + 18, a.top + 92, 0.9); stink(c, a.x, a.top + 30, t); break;
    case "disco": stink(c, a.x, a.top + 30, t); break;
    case "dream":
      if (T < 1.8) {
        c.fillStyle = "rgba(20,20,60,0.55)"; c.fillRect(0, 0, W, H);
        const bx = a.x + 110, by = a.top - 40;
        circle(c, a.x + 30, a.top + 10, 6, "#fff"); circle(c, a.x + 50, a.top - 8, 10, "#fff");
        c.fillStyle = "#fff"; c.beginPath(); c.ellipse(bx, by, 80, 52, 0, 0, Math.PI * 2); c.fill();
        drawMiniToilet(c, bx + 4, by + 30, 1.1, "#f1c40f");
        c.fillStyle = "#f1c40f"; c.font = "18px sans-serif"; c.textAlign = "center";
        c.fillText("✨", bx - 46, by - 18); c.fillText("✨", bx + 50, by - 8);
      } else {
        if (T < 2.1) { c.fillStyle = "rgba(255,255,255,0.8)"; c.fillRect(0, 0, W, H); }
        stink(c, a.x, a.top + 30, t);
      }
      break;
    case "confetti":
      confetti(c, S, t);
      for (let i = 0; i < 4; i++) { c.fillStyle = "#ffd23f"; c.font = "22px sans-serif"; c.textAlign = "center"; c.globalAlpha = 0.5 + 0.5 * Math.sin(t * 6 + i); c.fillText("✦", 866 + Math.cos(i * 1.6 + t) * 60, 380 + Math.sin(i * 1.6 + t) * 40); }
      c.globalAlpha = 1;
      break;
    case "germs":
      for (let i = 0; i < 6; i++) {
        const an = t * 3 + i, gx = a.x + Math.cos(an) * 34, gy = a.top + 110 + Math.sin(an * 1.4) * 22;
        circle(c, gx, gy, 9, "#7bd389");
        c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); c.arc(gx, gy, 9, 0, Math.PI * 2); c.stroke();
        circle(c, gx - 3, gy - 2, 1.8, "#222"); circle(c, gx + 3, gy - 2, 1.8, "#222");
        c.beginPath(); c.arc(gx, gy + 2, 3, 0, Math.PI); c.stroke();
      }
      break;
    case "surprise": stink(c, 866, 380, t, 0.9); break;
    case "stripes": stink(c, a.x, a.top + 70, t, 0.7); break;
    case "bounce": stink(c, a.x, a.top + 30, t); break;
  }
}

// ---------------------------------------------------------------- frame

export function draw(c, S, t, av) {
  c.save();
  c.clearRect(0, 0, W, H);
  if (S.shake > 0) c.translate((Math.random() - 0.5) * S.shake * 12, (Math.random() - 0.5) * S.shake * 8);
  drawLiving(c, S, t);
  drawHall(c, S, t);
  drawBath(c, S, t);
  drawFxBack(c, S, t);

  // the cat
  const catMood = S.fx === "cat" ? "angry" : S.cat === "lid" ? "sleep" : "sit";
  if (S.fx === "cat") drawCat(c, 866, 300, "angry", t);
  else if (S.cat === "lid") drawCat(c, 866, 398, catMood, t);

  // the hero
  const mood = S.pooped ? 0 : S.gut / 100;
  let pose = S.pose || (S.seat ? "sit" : S.walking ? "walk" : "stand");
  let hx = S.heroX, hy = FLOOR;
  if (pose === "sit") hy = S.seat === "couch" ? COUCH_HIP : TOILET_HIP;
  if (pose === "float") hy = FLOOR - Math.min(300, S.fxT * 80);
  if (pose === "jump") hy = (S.seat === "toilet" ? FLOOR - 40 : FLOOR) - Math.abs(Math.sin(S.fxT * 7)) * 50 * Math.max(0, 1 - S.fxT / 2.2);
  if (pose === "dance" && S.seat) hy = FLOOR;
  const arms = S.holding === "controller" ? "game" : !S.pooped && S.gut > 55 ? "belly" : "down";
  drawHero(c, av, hx, hy, {
    pose, mood, t, facing: S.facing, pantsDown: S.pantsDown, belt: S.belt,
    legLen: S.seat === "couch" ? FLOOR - COUCH_HIP : FLOOR - TOILET_HIP,
    legDir: S.seat === "toilet" ? -1 : 1,
    face: S.face || (S.pooped ? "happy" : null), arms,
  });
  if (S.cat === "floor" && S.fx !== "cat") drawCat(c, 712, FLOOR, "sit", t);

  // the dark bathroom
  if (!S.light && !(S.ended && S.pos === "bath")) {
    c.fillStyle = "rgba(6,8,24,0.84)"; c.fillRect(690, 22, 270, H - 22);
    if (S.doorOpen) {
      const g = c.createLinearGradient(690, 0, 820, 0);
      g.addColorStop(0, "rgba(255,225,170,0.22)"); g.addColorStop(1, "rgba(255,225,170,0)");
      c.fillStyle = g; c.beginPath(); c.moveTo(690, 298); c.lineTo(690, FLOOR); c.lineTo(840, H); c.lineTo(760, H); c.closePath(); c.fill();
    }
  }
  c.fillStyle = "#7a4b2a"; c.fillRect(0, 0, W, 22);
  c.fillStyle = "#5e3a20"; c.fillRect(0, 18, W, 4);
  drawFx(c, S, t);
  if (S.bubble && S.bubble.until > S.time) {
    const a = heroAnchor(S);
    drawBubble(c, a.x, (S.pose === "float" ? hy - 170 : a.top) - 8, S.bubble.text, S.bubble.kind);
  }
  c.restore();
}
