// Small shared helpers.

export const ROAD_W = 6; // half-width of the road in metres

export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;

export function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export const pick = (arr, rng = Math.random) => arr[Math.floor(rng() * arr.length)];

export function pickWeighted(arr, rng = Math.random) {
  let total = 0;
  for (const a of arr) total += a.w ?? 1;
  let r = rng() * total;
  for (const a of arr) { r -= a.w ?? 1; if (r <= 0) return a; }
  return arr[arr.length - 1];
}

// First index in a list sorted by .d whose d >= value.
export function lowerBound(arr, d) {
  let lo = 0, hi = arr.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (arr[mid].d < d) lo = mid + 1; else hi = mid; }
  return lo;
}

// Smooth 2D value noise in 0..1, for rolling hills and colour patches.
function hash2(x, z) {
  let h = Math.imul(x, 374761393) + Math.imul(z, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function noise2(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi), b = hash2(xi + 1, zi), c = hash2(xi, zi + 1), d = hash2(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
// Rolling hills, 0..1, from world x and z in metres.
export const hills = (x, z) => noise2(x / 80, z / 80) * 0.7 + noise2(x / 26 + 31, z / 26 + 17) * 0.3;
