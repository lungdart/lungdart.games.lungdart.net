// Draws the region map as SVG. Coordinates: x = longitude × cos(middle latitude), y = −latitude.

export const REGIONS = {
  Africa: { emoji: "🦁", lon: [-26, 60], lat: [-37, 38] },
  Europe: { emoji: "🏰", lon: [-25, 45], lat: [34, 71] },
  Asia: { emoji: "🐼", lon: [25, 150], lat: [-12, 56] },
  "North America": { emoji: "🦅", lon: [-170, -52], lat: [5, 75] },
  "South America": { emoji: "🦜", lon: [-93, -30], lat: [-56, 14] },
  Oceania: { emoji: "🐨", lon: [110, 200], lat: [-50, 22], wrap: true },
  World: { emoji: "🌍", lon: [-180, 180], lat: [-58, 84] },
};

const SVGNS = "http://www.w3.org/2000/svg";
const el = (name, attrs = {}) => {
  const e = document.createElementNS(SVGNS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
};

export class GeoMap {
  constructor(svg, data, regionName) {
    this.svg = svg;
    this.data = data;
    const R = REGIONS[regionName];
    this.R = R;
    this.k = Math.cos((((R.lat[0] + R.lat[1]) / 2) * Math.PI) / 180);
    this.paths = new Map();
    this.dots = new Map();
    svg.innerHTML = "";
    const [x0, x1] = R.lon.map((l) => l * this.k);
    const [y0, y1] = [-R.lat[1], -R.lat[0]];
    this.box = [x0, y0, x1 - x0, y1 - y0];
    svg.setAttribute("viewBox", this.box.join(" "));
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    const pad = 400;
    svg.appendChild(el("rect", { x: x0 - pad, y: y0 - pad, width: x1 - x0 + pad * 2, height: y1 - y0 + pad * 2, class: "sea" }));
    const g = el("g");
    svg.appendChild(g);
    for (const shape of data.land) g.appendChild(el("path", { d: this.pathD(shape), class: "land" }));
    for (const c of data.countries) {
      const inRegion = regionName === "World" || c.region === regionName;
      if (c.shape.length) {
        const p = el("path", { d: this.pathD(c.shape), class: inRegion ? "country" : "land", "data-id": c.id });
        g.appendChild(p);
        this.paths.set(c.id, p);
      }
    }
    // Tiny countries also get a dot so you can see them.
    const r = this.box[2] * 0.0045;
    for (const c of data.countries) {
      const inRegion = regionName === "World" || c.region === regionName;
      if (!inRegion || !c.small) continue;
      const [x, y] = this.xy(c.lon, c.lat);
      const d = el("circle", { cx: x, cy: y, r, class: "dot", "data-id": c.id });
      g.appendChild(d);
      this.dots.set(c.id, d);
    }
    this.ring = el("circle", { class: "ring", r: 1 });
    svg.appendChild(this.ring);
  }

  lonFix(lon) {
    return this.R.wrap && lon < -30 ? lon + 360 : lon;
  }
  xy(lon, lat) {
    return [this.lonFix(lon) * this.k, -lat];
  }

  pathD(shape) {
    const q = this.data.q;
    let d = "";
    for (const ring of shape) {
      let x = 0, y = 0;
      for (let i = 0; i < ring.length; i += 2) {
        x += ring[i];
        y += ring[i + 1];
        const [px, py] = this.xy(x / q, y / q);
        d += (i ? "L" : "M") + px.toFixed(2) + " " + py.toFixed(2);
      }
      d += "Z";
    }
    return d;
  }

  // Bounding box of a country in map units (the main part, ignoring far-flung islands).
  bounds(c) {
    if (!c.shape.length) {
      const [x, y] = this.xy(c.lon, c.lat);
      return [x - 0.5, y - 0.5, x + 0.5, y + 0.5];
    }
    const q = this.data.q;
    let best = null;
    for (const ring of c.shape) {
      let x = 0, y = 0, b = [1e9, 1e9, -1e9, -1e9];
      for (let i = 0; i < ring.length; i += 2) {
        x += ring[i];
        y += ring[i + 1];
        const [px, py] = this.xy(x / q, y / q);
        b = [Math.min(b[0], px), Math.min(b[1], py), Math.max(b[2], px), Math.max(b[3], py)];
      }
      const area = (b[2] - b[0]) * (b[3] - b[1]);
      if (!best || area > best.area) best = { b, area };
    }
    // grow to include nearby parts (within the main part's size)
    const [mx0, my0, mx1, my1] = best.b;
    const reach = Math.max(mx1 - mx0, my1 - my0, 1.5);
    let b = best.b.slice();
    for (const ring of c.shape) {
      let x = 0, y = 0;
      for (let i = 0; i < ring.length; i += 2) {
        x += ring[i];
        y += ring[i + 1];
        const [px, py] = this.xy(x / q, y / q);
        if (px > mx0 - reach && px < mx1 + reach && py > my0 - reach && py < my1 + reach)
          b = [Math.min(b[0], px), Math.min(b[1], py), Math.max(b[2], px), Math.max(b[3], py)];
      }
    }
    return b;
  }

  setState(id, state) {
    for (const node of [this.paths.get(id), this.dots.get(id)]) {
      if (!node) continue;
      node.classList.remove("target", "got", "gaveup");
      if (state) node.classList.add(state);
      if (state === "target") node.parentNode.appendChild(node); // draw on top
    }
  }

  flash(id) {
    for (const node of [this.paths.get(id), this.dots.get(id)]) {
      if (!node) continue;
      node.classList.remove("flash");
      void node.getBBox();
      node.classList.add("flash");
      setTimeout(() => node.classList.remove("flash"), 1600);
    }
  }

  // Pulsing ring around the target, sized so small countries are easy to spot.
  point(c) {
    const b = this.bounds(c);
    const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
    const r = Math.max(Math.hypot(b[2] - b[0], b[3] - b[1]) * 0.62, this.box[2] * 0.03);
    this.ring.setAttribute("cx", cx);
    this.ring.setAttribute("cy", cy);
    this.ring.setAttribute("r", r);
    this.ring.style.display = r > this.box[2] * 0.12 ? "none" : "";
    return { b, cx, cy };
  }

  // A zoomed-in view centred on the target, for the inset.
  zoomBox(c) {
    const b = this.bounds(c);
    const w = Math.max((b[2] - b[0]) * 2.6, (b[3] - b[1]) * 2.6 * 1.4, 7);
    const h = w / 1.4;
    const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
    return { box: [cx - w / 2, cy - h / 2, w, h], big: w > this.box[2] * 0.45 };
  }
}
