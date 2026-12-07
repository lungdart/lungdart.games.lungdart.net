// Turning what someone typed into a country, forgiving spelling slips.

export function norm(s) {
  return s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/\bst\.?\s/g, "saint ")
    .replace(/[^a-z ]/g, " ")
    .replace(/\b(the|of|and)\b/g, " ")
    .replace(/\s+/g, "");
}

// Names that fit more than one country: either answer counts.
const SHARED = { congo: ["CD", "CG"], korea: ["KR", "KP"] };

export function buildIndex(countries) {
  const index = new Map();
  const add = (name, id) => {
    const k = norm(name);
    if (k.length < 2) return;
    if (!index.has(k)) index.set(k, new Set());
    index.get(k).add(id);
  };
  for (const c of countries) for (const n of c.names) add(n, c.id);
  for (const [k, ids] of Object.entries(SHARED)) for (const id of ids) add(k, id);
  return index;
}

// Edit distance where swapping two neighbouring letters counts as one slip.
function lev(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let pp = null;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (pp && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cur[j] = Math.min(cur[j], pp[j - 2] + 1);
      best = Math.min(best, cur[j]);
    }
    if (best > max) return max + 1;
    pp = prev;
    prev = cur;
  }
  return prev[b.length];
}

// → { kind: "right" } | { kind: "wrong", id } | { kind: "unknown" } | { kind: "empty" }
export function check(input, answer, index) {
  const n = norm(input);
  if (!n) return { kind: "empty" };
  const exact = index.get(n);
  if (exact) return exact.has(answer) ? { kind: "right" } : { kind: "wrong", id: [...exact][0] };
  const tol = n.length >= 8 ? 2 : n.length >= 5 ? 1 : 0;
  if (!tol) return { kind: "unknown" };
  let best = tol + 1;
  let ids = new Set();
  for (const [k, set] of index) {
    const d = lev(n, k, tol);
    if (d < best) (best = d), (ids = new Set(set));
    else if (d === best) for (const id of set) ids.add(id);
  }
  if (best > tol) return { kind: "unknown" };
  if (ids.has(answer)) return { kind: "right" };
  if (ids.size === 1) return { kind: "wrong", id: [...ids][0] };
  return { kind: "unknown" };
}
