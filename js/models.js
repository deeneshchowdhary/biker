// Low-poly models built in code. Every model is merged into one vertex-coloured
// geometry so each object costs a single draw call.
import * as THREE from 'three';
import { ROAD_W as W, pick } from './util.js';

export const MAT = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
export const MAT_GLOW = new THREE.MeshBasicMaterial({ vertexColors: true });
// Smooth and a little glossy, for bikes and riders (racing paint and leathers).
export const MAT_SHINY = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x3a3a3a });
export const MAT_COIN = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x4a3000 });

const HALF_PI = Math.PI / 2;
const DARK = 0x2a2a33, METAL = 0xc9ced8, SKIN = 0xf5c592, PANTS = 0x37589a, WHITE = 0xffffff, LIGHT = 0xfff3a6;

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
const _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _qq = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0);

export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (rt, rb, h, seg = 10) => new THREE.CylinderGeometry(rt, rb, h, seg);
export const sph = (r, ws = 10, hs = 8) => new THREE.SphereGeometry(r, ws, hs);
export const cone = (r, h, seg = 8) => new THREE.ConeGeometry(r, h, seg);
const dome = (r, ws = 12, hs = 6) => new THREE.SphereGeometry(r, ws, hs, 0, Math.PI * 2, 0, HALF_PI);

// A coloured, transformed part ready for merge().
export function P(geo, color, o = {}) {
  if (o.q) _q.copy(o.q); else _q.setFromEuler(_e.set(o.rx || 0, o.ry || 0, o.rz || 0));
  _p.set(o.x || 0, o.y || 0, o.z || 0);
  const s = o.s ?? 1;
  _s.set(o.sx ?? s, o.sy ?? s, o.sz ?? s);
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  g.applyMatrix4(_m.compose(_p, _q, _s));
  return { g, color };
}

// A box or rod stretched between two points.
export function seg(a, b, t, color, round = false) {
  _a.fromArray(a); _b.fromArray(b);
  const len = _a.distanceTo(_b);
  _qq.setFromUnitVectors(_up, _b.sub(_a).normalize());
  const geo = round ? cyl(t / 2, t / 2, len, 8) : box(t, len, t);
  return P(geo, color, { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, q: _qq });
}

// A rounded limb (capsule) between two points.
export function cap(a, b, r, color) {
  _a.fromArray(a); _b.fromArray(b);
  const len = Math.max(0.001, _a.distanceTo(_b));
  _qq.setFromUnitVectors(_up, _b.sub(_a).normalize());
  return P(new THREE.CapsuleGeometry(r, len, 2, 7), color, { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, q: _qq });
}

export function merge(parts) {
  let n = 0;
  for (const p of parts) n += p.g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let o = 0;
  for (const { g, color } of parts) {
    const cnt = g.attributes.position.count;
    pos.set(g.attributes.position.array, o * 3);
    nor.set(g.attributes.normal.array, o * 3);
    _c.set(color);
    for (let i = 0; i < cnt; i++) {
      const k = (o + i) * 3;
      col[k] = _c.r; col[k + 1] = _c.g; col[k + 2] = _c.b;
    }
    o += cnt;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.computeBoundingSphere();
  return out;
}

export const mesh = (parts, mat = MAT) => new THREE.Mesh(merge(parts), mat);

// ---------------------------------------------------------------- bikes

const BIKES = {
  // Formula One style racer: rounded body, front and rear wings, sidepods, slick tyres.
  classic: {
    wheelR: 0.36, wf: -0.8, wb: 0.75, seatY: 0.98, seatZ: 0.3, barY: 0.96, barZ: -0.5, tuck: true, slick: 0xffd23f,
    body: (C) => {
      const ACC = 0xffd23f;
      const parts = [
        cap([0, 0.7, -0.78], [0, 0.78, 0.55], 0.27, C),
        P(sph(0.25, 14, 10), C, { y: 0.66, z: -0.98, sz: 1.7, sy: 0.75 }),
        P(sph(0.1, 10, 8), DARK, { y: 0.88, z: -0.98, sz: 0.5 }),
        P(sph(0.22, 14, 8, 0, Math.PI * 2, 0, HALF_PI), 0x9fe3ff, { y: 0.9, z: -0.66, sx: 0.85, sz: 1.5, rx: -0.45 }),
        cap([0, 0.96, -0.1], [0, 0.94, 0.4], 0.12, DARK),
        P(box(0.03, 0.26, 0.55), C, { y: 1.05, z: 0.62, rx: -0.15 }),
        // front wing
        P(box(1.15, 0.05, 0.3), DARK, { y: 0.22, z: -1.32 }),
        P(box(1.05, 0.04, 0.18), ACC, { y: 0.3, z: -1.25, rx: -0.3 }),
        seg([0, 0.55, -1.0], [0, 0.24, -1.28], 0.05, DARK),
        // rear wing
        P(box(0.92, 0.06, 0.32), DARK, { y: 1.36, z: 0.98 }),
        P(box(0.88, 0.05, 0.18), ACC, { y: 1.46, z: 0.93, rx: 0.3 }),
        // centre exhaust and red rain light
        P(cyl(0.08, 0.09, 0.4, 10), METAL, { y: 0.62, z: 0.95, rx: HALF_PI }),
        P(box(0.14, 0.08, 0.03), 0xff2020, { y: 0.8, z: 1.08 }),
        seg([0, 0.36, -0.8], [0, 0.95, -0.55], 0.1, 0xd4a017, true),
        seg([0, 0.45, 0.1], [0, 0.36, 0.75], 0.1, DARK),
        P(box(0.62, 0.05, 0.05), DARK, { y: 0.96, z: -0.5 }),
      ];
      for (const s of [-1, 1]) {
        parts.push(
          cap([s * 0.3, 0.56, -0.5], [s * 0.3, 0.52, 0.3], 0.13, C),
          P(sph(0.09, 8, 6), DARK, { x: s * 0.3, y: 0.56, z: -0.62, sz: 0.4 }),
          cap([s * 0.27, 0.74, -0.85], [s * 0.27, 0.78, 0.5], 0.035, WHITE),
          P(box(0.04, 0.24, 0.38), C, { x: s * 0.57, y: 0.3, z: -1.3 }),
          P(box(0.04, 0.42, 0.42), C, { x: s * 0.46, y: 1.32, z: 0.97 }),
          seg([s * 0.12, 0.92, 0.72], [s * 0.12, 1.34, 0.92], 0.05, DARK),
          P(cyl(0.12, 0.12, 0.02, 12), WHITE, { x: s * 0.42, y: 0.56, z: -0.1, rz: HALF_PI }),
          P(cyl(0.055, 0.055, 0.025, 8), DARK, { x: s * 0.432, y: 0.56, z: -0.1, rz: HALF_PI }),
          P(sph(0.05, 8, 6), LIGHT, { x: s * 0.1, y: 0.72, z: -1.37 }),
        );
      }
      return parts;
    },
  },
  // Angular sport bike with gold forks and a two-tone fairing.
  superbike: {
    wheelR: 0.36, wf: -0.82, wb: 0.76, seatY: 0.98, seatZ: 0.3, barY: 0.96, barZ: -0.5, tuck: true,
    body: (C) => {
      const parts = [
        P(box(0.5, 0.4, 1.0), C, { y: 0.66, z: -0.3 }),
        P(box(0.52, 0.18, 0.62), WHITE, { y: 0.52, z: -0.22 }),
        P(box(0.4, 0.12, 0.7), DARK, { y: 0.38, z: -0.25 }),
        P(box(0.44, 0.3, 0.36), C, { y: 0.9, z: -0.7, rx: 0.55 }),
        P(box(0.3, 0.08, 0.18), DARK, { y: 0.78, z: -0.88 }),
        P(box(0.36, 0.3, 0.04), 0x557799, { y: 1.1, z: -0.62, rx: 0.8 }),
        P(box(0.42, 0.22, 0.45), C, { y: 0.93, z: -0.2 }),
        P(box(0.34, 0.1, 0.4), DARK, { y: 0.96, z: 0.25 }),
        P(box(0.3, 0.18, 0.6), C, { y: 1.02, z: 0.62, rx: -0.3 }),
        P(box(0.31, 0.05, 0.61), WHITE, { y: 1.09, z: 0.62, rx: -0.3 }),
        P(box(0.2, 0.06, 0.06), 0xff3030, { y: 1.05, z: 0.92 }),
        seg([0, 0.36, -0.82], [0, 0.95, -0.55], 0.1, 0xd4a017, true),
        seg([0, 0.45, 0.1], [0, 0.36, 0.76], 0.1, DARK),
        P(box(0.62, 0.05, 0.05), DARK, { y: 0.96, z: -0.5 }),
        P(cyl(0.09, 0.1, 0.4, 8), METAL, { x: 0.2, y: 0.45, z: 0.45, rx: HALF_PI - 0.1 }),
      ];
      for (const s of [-1, 1]) {
        parts.push(
          P(box(0.13, 0.05, 0.04), LIGHT, { x: s * 0.11, y: 0.9, z: -0.87, rz: s * 0.3 }),
          P(box(0.02, 0.1, 0.22), DARK, { x: s * 0.26, y: 0.72, z: -0.48 }),
          P(box(0.02, 0.1, 0.22), DARK, { x: s * 0.26, y: 0.72, z: -0.2 }),
          P(cyl(0.13, 0.13, 0.02, 12), WHITE, { x: s * 0.26, y: 0.6, z: 0.05, rz: HALF_PI }),
        );
      }
      return parts;
    },
  },
  // Long, rounded "hyper" bike with a bulbous aero fairing and twin exhausts.
  hyper: {
    wheelR: 0.37, wf: -0.92, wb: 0.82, seatY: 0.96, seatZ: 0.38, barY: 0.98, barZ: -0.48, tuck: true,
    body: (C) => {
      const parts = [
        P(sph(0.42, 12, 8), C, { y: 0.7, z: -0.32, sx: 0.62, sy: 0.82, sz: 1.55 }),
        P(sph(0.3, 12, 8), C, { y: 0.88, z: -0.75, sx: 0.8, sy: 0.82, sz: 1.15 }),
        P(box(0.14, 0.08, 0.04), LIGHT, { y: 0.97, z: -1.06, rx: 0.4 }),
        P(box(0.12, 0.07, 0.04), LIGHT, { y: 0.86, z: -1.08 }),
        P(box(0.36, 0.26, 0.04), 0x557799, { y: 1.1, z: -0.74, rx: 0.9 }),
        P(sph(0.28, 10, 8), C, { y: 0.95, z: -0.12, sx: 0.75, sz: 1.2 }),
        P(box(0.36, 0.1, 0.42), DARK, { y: 0.95, z: 0.32 }),
        P(sph(0.24, 10, 8), C, { y: 1.04, z: 0.68, sx: 0.72, sz: 1.5 }),
        P(box(0.4, 0.12, 0.8), DARK, { y: 0.36, z: -0.3 }),
        seg([0, 0.37, -0.92], [0, 0.98, -0.62], 0.1, METAL, true),
        seg([0, 0.45, 0.15], [0, 0.37, 0.82], 0.1, DARK),
        P(box(0.62, 0.05, 0.05), DARK, { y: 0.98, z: -0.48 }),
      ];
      for (const s of [-1, 1]) {
        parts.push(
          P(box(0.03, 0.08, 1.05), WHITE, { x: s * 0.255, y: 0.74, z: -0.32 }),
          P(cyl(0.07, 0.07, 0.05, 10), DARK, { x: s * 0.2, y: 0.83, z: -0.92, rx: HALF_PI }),
          P(cyl(0.09, 0.11, 0.75, 10), METAL, { x: s * 0.22, y: 0.45, z: 0.58, rx: HALF_PI - 0.15 }),
        );
      }
      return parts;
    },
  },
  // MotoGP-style racer: winglets, nose number plate and a tall tail.
  gp: {
    wheelR: 0.34, wf: -0.8, wb: 0.74, seatY: 0.94, seatZ: 0.32, barY: 0.9, barZ: -0.48, tuck: true,
    body: (C) => {
      const parts = [
        P(box(0.46, 0.42, 1.0), C, { y: 0.62, z: -0.3 }),
        P(box(0.48, 0.06, 1.02), 0xffd23f, { y: 0.7, z: -0.3 }),
        P(box(0.48, 0.06, 1.02), WHITE, { y: 0.78, z: -0.3 }),
        P(box(0.4, 0.12, 0.7), DARK, { y: 0.36, z: -0.25 }),
        P(box(0.42, 0.3, 0.32), C, { y: 0.85, z: -0.74, rx: 0.6 }),
        P(cyl(0.13, 0.13, 0.02, 14), WHITE, { y: 0.9, z: -0.88, rx: HALF_PI + 0.6 }),
        P(box(0.3, 0.2, 0.04), 0x9fe3ff, { y: 1.02, z: -0.6, rx: 0.9 }),
        P(box(0.4, 0.2, 0.42), C, { y: 0.88, z: -0.2 }),
        P(box(0.32, 0.08, 0.36), DARK, { y: 0.93, z: 0.25 }),
        P(box(0.3, 0.34, 0.55), C, { y: 1.02, z: 0.62, rx: -0.15 }),
        P(box(0.31, 0.06, 0.56), 0xffd23f, { y: 1.18, z: 0.62, rx: -0.15 }),
        P(cyl(0.08, 0.1, 0.45, 8), 0x55555f, { x: 0.18, y: 0.72, z: 0.82, rx: HALF_PI - 0.4 }),
        seg([0, 0.34, -0.8], [0, 0.9, -0.55], 0.1, 0xd4a017, true),
        seg([0, 0.42, 0.1], [0, 0.34, 0.74], 0.1, DARK),
        P(box(0.56, 0.05, 0.05), DARK, { y: 0.9, z: -0.48 }),
      ];
      for (const s of [-1, 1]) {
        parts.push(
          P(box(0.22, 0.03, 0.18), DARK, { x: s * 0.33, y: 0.82, z: -0.66, rz: s * 0.15 }),
          P(box(0.2, 0.03, 0.16), DARK, { x: s * 0.32, y: 0.72, z: -0.64, rz: s * 0.15 }),
          P(box(0.08, 0.05, 0.04), LIGHT, { x: s * 0.1, y: 0.8, z: -0.88 }),
        );
      }
      return parts;
    },
  },
  // Motocross dirt bike: tall forks, high fenders, rider stands tall.
  motocross: {
    wheelR: 0.42, wf: -0.86, wb: 0.78, seatY: 1.14, seatZ: 0.22, barY: 1.4, barZ: -0.55,
    body: (C) => [
      P(box(0.24, 0.3, 0.8), DARK, { y: 0.76, z: -0.05 }),
      P(box(0.44, 0.3, 0.45), C, { y: 1.02, z: -0.25 }),
      P(box(0.5, 0.24, 0.26), WHITE, { y: 0.9, z: -0.42 }),
      P(box(0.3, 0.1, 0.9), DARK, { y: 1.14, z: 0.2 }),
      P(box(0.28, 0.06, 0.7), C, { y: 1.12, z: 0.78, rx: -0.25 }),
      P(box(0.24, 0.05, 0.62), C, { y: 0.98, z: -0.95, rx: 0.12 }),
      P(box(0.32, 0.28, 0.04), WHITE, { y: 1.22, z: -0.72, rx: -0.25 }),
      seg([0.1, 0.42, -0.86], [0.1, 1.32, -0.58], 0.09, 0xd4a017, true),
      seg([-0.1, 0.42, -0.86], [-0.1, 1.32, -0.58], 0.09, 0xd4a017, true),
      seg([0, 0.55, 0.1], [0, 0.42, 0.78], 0.1, METAL),
      P(box(0.82, 0.06, 0.06), DARK, { y: 1.4, z: -0.55 }),
      P(cyl(0.06, 0.08, 0.6, 8), METAL, { x: 0.22, y: 0.98, z: 0.55, rx: HALF_PI - 0.3 }),
    ],
  },
  scooter: {
    wheelR: 0.24, wf: -0.62, wb: 0.6, seatY: 0.8, seatZ: 0.3, barY: 1.15, barZ: -0.6,
    body: (C) => [
      P(box(0.42, 0.12, 1.25), C, { y: 0.3 }),
      P(box(0.46, 0.34, 0.6), C, { y: 0.55, z: 0.36 }),
      P(box(0.36, 0.1, 0.5), DARK, { y: 0.78, z: 0.32 }),
      P(box(0.42, 0.8, 0.14), C, { y: 0.66, z: -0.52, rx: 0.15 }),
      seg([0, 0.24, -0.62], [0, 1.15, -0.6], 0.08, METAL, true),
      P(box(0.8, 0.06, 0.06), DARK, { y: 1.15, z: -0.6 }),
      P(cyl(0.1, 0.1, 0.08, 12), LIGHT, { y: 0.98, z: -0.64, rx: HALF_PI }),
    ],
  },
  chopper: {
    wheelR: 0.38, wf: -1.25, wb: 0.8, seatY: 0.8, seatZ: 0.36, barY: 1.42, barZ: -0.6,
    body: (C) => [
      P(box(0.26, 0.2, 1.4), DARK, { y: 0.48, z: 0.05 }),
      P(box(0.4, 0.3, 0.6), C, { y: 0.82, z: -0.25 }),
      P(box(0.42, 0.12, 0.55), DARK, { y: 0.8, z: 0.4 }),
      P(box(0.1, 0.55, 0.1), METAL, { y: 1.05, z: 0.66 }),
      seg([0.12, 0.38, -1.25], [0.12, 1.3, -0.62], 0.08, METAL, true),
      seg([-0.12, 0.38, -1.25], [-0.12, 1.3, -0.62], 0.08, METAL, true),
      P(box(0.05, 0.3, 0.05), METAL, { x: 0.34, y: 1.36, z: -0.6 }),
      P(box(0.05, 0.3, 0.05), METAL, { x: -0.34, y: 1.36, z: -0.6 }),
      P(box(0.8, 0.06, 0.06), DARK, { y: 1.42, z: -0.6 }),
      P(cyl(0.13, 0.13, 0.08, 12), LIGHT, { y: 1.12, z: -0.8, rx: HALF_PI }),
      P(cyl(0.06, 0.06, 1.0, 8), METAL, { x: 0.24, y: 0.35, z: 0.4, rx: HALF_PI }),
    ],
  },
  banana: {
    wheelR: 0.34, wf: -0.8, wb: 0.75, seatY: 0.86, seatZ: 0.22, barY: 1.18, barZ: -0.62,
    body: (C) => [
      P(new THREE.TorusGeometry(0.95, 0.2, 8, 18, Math.PI * 0.55), 0xffd93b, { y: 1.5, rz: -HALF_PI - Math.PI * 0.275, ry: HALF_PI }),
      P(sph(0.11, 6, 4), 0x6b4a1c, { y: 0.9, z: 0.72 }),
      P(sph(0.11, 6, 4), 0x6b4a1c, { y: 0.9, z: -0.72 }),
      P(box(0.2, 0.2, 1.1), C, { y: 0.42 }),
      P(box(0.34, 0.1, 0.5), DARK, { y: 0.8, z: 0.22 }),
      seg([0, 0.34, -0.8], [0, 1.18, -0.62], 0.08, METAL, true),
      P(box(0.85, 0.06, 0.06), DARK, { y: 1.18, z: -0.62 }),
    ],
  },
  rocket: {
    wheelR: 0.28, wf: -0.75, wb: 0.75, seatY: 0.98, seatZ: 0.25, barY: 1.12, barZ: -0.6,
    flame: true,
    body: (C) => [
      P(cyl(0.3, 0.3, 1.6, 12), C, { y: 0.66, rx: HALF_PI }),
      P(cone(0.3, 0.55, 12), WHITE, { y: 0.66, z: -1.07, rx: -HALF_PI }),
      P(box(0.06, 0.45, 0.4), WHITE, { x: 0.3, y: 0.75, z: 0.65, rz: -0.5 }),
      P(box(0.06, 0.45, 0.4), WHITE, { x: -0.3, y: 0.75, z: 0.65, rz: 0.5 }),
      P(cyl(0.22, 0.26, 0.2, 12), DARK, { y: 0.66, z: 0.85, rx: HALF_PI }),
      P(cyl(0.1, 0.1, 0.04, 10), 0x9fe3ff, { x: 0.29, y: 0.72, z: -0.4, rz: HALF_PI }),
      P(cyl(0.1, 0.1, 0.04, 10), 0x9fe3ff, { x: -0.29, y: 0.72, z: -0.4, rz: HALF_PI }),
      P(box(0.36, 0.1, 0.55), DARK, { y: 0.98, z: 0.25 }),
      seg([0, 0.9, -0.55], [0, 1.12, -0.6], 0.06, METAL, true),
      P(box(0.85, 0.06, 0.06), DARK, { y: 1.12, z: -0.6 }),
    ],
  },
};

// A rounded racer in leathers and a full-face helmet. Racing bikes put them in a low tuck.
function riderParts(b, suit, helmet) {
  const { seatY: sy, seatZ: sz, barY, barZ, tuck } = b;
  const hipY = sy + 0.14;
  const sh = [0, sy + (tuck ? 0.5 : 0.68), sz - (tuck ? 0.5 : 0.22)];
  const hy = sy + (tuck ? 0.78 : 1.0), hz = sz - (tuck ? 0.72 : 0.3);
  const knee = tuck ? [sy - 0.08, sz - 0.3] : [sy + 0.05, sz - 0.5];
  const foot = tuck ? [sy - 0.42, sz + 0.05] : [sy - 0.4, sz - 0.45];
  const VISOR = 0x1d2238;
  const parts = [
    P(sph(0.21, 14, 10), suit, { y: hipY, z: sz, sx: 1.05, sy: 0.8 }),
    cap([0, hipY, sz], sh, 0.2, suit),
    P(sph(0.14, 12, 8), suit, tuck ? { y: sh[1] + 0.13, z: sh[2] + 0.2 } : { y: sh[1] - 0.04, z: sh[2] + 0.17 }),
    P(sph(0.255, 12, 9), helmet, { y: hy, z: hz }),
    P(new THREE.SphereGeometry(0.262, 12, 4, 1.5 * Math.PI - 0.85, 1.7, Math.PI * 0.36, Math.PI * 0.26), VISOR, { y: hy, z: hz }),
    P(new THREE.TorusGeometry(0.256, 0.03, 4, 12, Math.PI), WHITE, { y: hy, z: hz, ry: HALF_PI }),
  ];
  for (const s of [-1, 1]) {
    const shoulder = [s * 0.21, sh[1], sh[2]], hand = [s * 0.33, barY, barZ];
    const elbow = [s * 0.31, (sh[1] + barY) / 2 - 0.05, (sh[2] + barZ) / 2 + 0.06];
    const hip = [s * 0.15, hipY, sz - 0.05], kn = [s * 0.25, knee[0], knee[1]], ft = [s * 0.22, foot[0], foot[1]];
    parts.push(
      P(sph(0.05, 8, 6), WHITE, { x: s * 0.08, y: hy + 0.01, z: hz - 0.25, sz: 0.5 }),
      P(sph(0.026, 6, 4), DARK, { x: s * 0.08, y: hy + 0.01, z: hz - 0.272 }),
      P(sph(0.1, 10, 8), WHITE, { x: shoulder[0], y: shoulder[1] + 0.02, z: shoulder[2] }),
      cap(shoulder, elbow, 0.075, suit),
      cap(elbow, hand, 0.068, suit),
      P(sph(0.078, 10, 8), DARK, { x: hand[0], y: hand[1], z: hand[2] }),
      cap(hip, kn, 0.1, suit),
      cap(kn, ft, 0.085, suit),
      P(sph(0.065, 8, 6), WHITE, { x: s * 0.33, y: knee[0], z: knee[1] }),
      cap([s * 0.22, foot[0] - 0.04, foot[1] + 0.06], [s * 0.22, foot[0] - 0.04, foot[1] - 0.16], 0.07, DARK),
    );
  }
  return parts;
}

const PET_COLORS = { dog: 0xa8743f, cat: 0xf39c34, duck: 0xffd83a, bunny: 0xf7f2ee };

function petParts(pet, C) {
  if (!PET_COLORS[pet]) return [];
  const x = 0.78, py = 0.78, pz = 0.05, col = PET_COLORS[pet];
  const parts = [
    P(box(0.5, 0.32, 0.85), C, { x, y: 0.42, z: 0.1 }),
    P(cyl(0.2, 0.2, 0.12, 12), DARK, { x: x + 0.1, y: 0.2, z: 0.1, rz: HALF_PI }),
    seg([0.15, 0.45, 0.1], [x - 0.25, 0.42, 0.1], 0.06, METAL, true),
    P(sph(0.2, 10, 8), col, { x, y: py - 0.12, z: pz + 0.05, sy: 0.9 }),
    P(sph(0.17, 10, 8), col, { x, y: py + 0.14, z: pz - 0.05 }),
    P(sph(0.03, 6, 4), DARK, { x: x - 0.06, y: py + 0.18, z: pz - 0.2 }),
    P(sph(0.03, 6, 4), DARK, { x: x + 0.06, y: py + 0.18, z: pz - 0.2 }),
  ];
  for (const s of [-1, 1]) {
    if (pet === 'dog') parts.push(P(box(0.06, 0.16, 0.1), 0x6b4423, { x: x + s * 0.15, y: py + 0.12, z: pz - 0.05 }));
    if (pet === 'cat') parts.push(P(cone(0.06, 0.12, 4), col, { x: x + s * 0.09, y: py + 0.3, z: pz - 0.05 }));
    if (pet === 'bunny') parts.push(P(box(0.06, 0.3, 0.08), col, { x: x + s * 0.06, y: py + 0.42, z: pz - 0.03 }));
  }
  if (pet === 'dog') parts.push(P(sph(0.08, 6, 5), 0xd9b48a, { x, y: py + 0.1, z: pz - 0.2 }), P(sph(0.035, 6, 4), DARK, { x, y: py + 0.12, z: pz - 0.28 }));
  if (pet === 'cat' || pet === 'bunny') parts.push(P(sph(0.03, 6, 4), 0xff8fa3, { x, y: py + 0.1, z: pz - 0.21 }));
  if (pet === 'duck') parts.push(P(box(0.14, 0.05, 0.12), 0xff8c1a, { x, y: py + 0.1, z: pz - 0.22 }));
  return parts;
}

function wheelMesh(r, slick) {
  const w = slick ? 0.26 : 0.16;
  const parts = [
    P(cyl(r, r, w, 16), DARK, { rz: HALF_PI }),
    P(cyl(r * 0.5, r * 0.5, w + 0.02, 10), METAL, { rz: HALF_PI }),
    P(box(w + 0.04, r * 1.7, 0.07), METAL),
  ];
  // Slicks carry a coloured stripe on each sidewall, like racing tyres.
  if (slick) for (const s of [-1, 1]) parts.push(P(new THREE.TorusGeometry(r * 0.78, 0.022, 4, 20), slick, { x: s * (w / 2 + 0.005), ry: HALF_PI }));
  return new THREE.Mesh(merge(parts), MAT_SHINY);
}

// Headlight pool on the road ahead, shown at night. Additive so overlapping beams brighten.
let beamMat = null;
const BEAM_GEO = new THREE.PlaneGeometry(4, 10);
function beamMesh() {
  if (!beamMat) {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 128;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 120, 4, 32, 90, 70);
    grad.addColorStop(0, 'rgba(255,240,170,0.9)');
    grad.addColorStop(1, 'rgba(255,240,170,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 128);
    beamMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
  }
  const m = new THREE.Mesh(BEAM_GEO, beamMat);
  m.rotation.x = -HALF_PI;
  m.position.set(0, 0.07, -5.6);
  m.visible = false;
  return m;
}

let shadowMat = null;
const SHADOW_GEO = new THREE.PlaneGeometry(1.4, 2.6);
function shadowMesh() {
  if (!shadowMat) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 4, 32, 32, 32);
    grad.addColorStop(0, 'rgba(0,0,0,0.55)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    shadowMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false });
  }
  const m = new THREE.Mesh(SHADOW_GEO, shadowMat);
  m.rotation.x = -HALF_PI;
  m.position.y = 0.05;
  return m;
}

// look: { bike, color, helmet, jersey, pet, noodle }
// Where each bike's silencer ends, for exhaust smoke.
const EXHAUST = {
  classic: [[0, 0.62, 1.16]], superbike: [[0.2, 0.47, 0.66]], hyper: [[0.22, 0.5, 0.95], [-0.22, 0.5, 0.95]],
  gp: [[0.18, 0.82, 1.02]], motocross: [[0.22, 1.06, 0.84]], scooter: [[0.15, 0.28, 0.65]],
  chopper: [[0.24, 0.35, 0.92]], banana: [[0.15, 0.3, 0.7]],
};

export function buildBike(look) {
  const b = BIKES[look.bike] || BIKES.classic;
  const root = new THREE.Group();
  const lean = new THREE.Group();
  lean.rotation.order = 'YXZ';
  root.add(lean);
  const body = mesh([...b.body(look.color), ...riderParts(b, look.jersey ?? look.color, look.helmet), ...petParts(look.pet, look.color)], MAT_SHINY);
  lean.add(body);
  const wheels = [wheelMesh(b.wheelR, b.slick), wheelMesh(b.wheelR, b.slick)];
  wheels[0].position.set(0, b.wheelR, b.wf);
  wheels[1].position.set(0, b.wheelR, b.wb);
  lean.add(...wheels);
  const noodle = new THREE.Group();
  noodle.position.set(0, b.seatY + (b.tuck ? 0.55 : 0.72), b.seatZ - (b.tuck ? 0.4 : 0.15));
  const noodleColor = look.noodle ?? 0xff5fa2;
  noodle.add(mesh([P(cyl(0.08, 0.08, 1.5, 8), noodleColor, { y: 0.8 }), P(sph(0.085, 8, 4), noodleColor, { y: 1.55 })]));
  noodle.rotation.set(0.7, 0, -0.2);
  lean.add(noodle);
  let flame = null;
  if (b.flame) {
    flame = mesh([P(cone(0.2, 0.7, 10), 0xff8a00, { rx: HALF_PI, z: 0.35 }), P(cone(0.11, 0.45, 8), 0xfff176, { rx: HALF_PI, z: 0.25 })], MAT_GLOW);
    flame.position.set(0, 0.66, 0.95);
    lean.add(flame);
  }
  const exhausts = (EXHAUST[look.bike] || []).map((p) => {
    const o = new THREE.Object3D();
    o.position.fromArray(p);
    lean.add(o);
    return o;
  });
  const beam = beamMesh();
  root.add(beam);
  const shadow = shadowMesh();
  root.add(shadow);
  const dispose = () => root.traverse((o) => { if (o.isMesh && o.geometry !== SHADOW_GEO && o.geometry !== BEAM_GEO) o.geometry.dispose(); });
  return { root, lean, body, wheels, wheelR: b.wheelR, noodle, flame, shadow, exhausts, beam, dispose };
}

// ---------------------------------------------------------------- karts

// A chunky cartoon driver sitting in a kart (big round helmet, hands on the wheel).
function kartDriverParts(lift, suit, helmet) {
  const VISOR = 0x1d2238;
  const hip = [0, 0.42 + lift, 0.2], sh = [0, 0.86 + lift, 0.14];
  const hy = 1.17 + lift, hz = 0.1;
  const parts = [
    P(sph(0.22, 12, 8), suit, { y: hip[1], z: hip[2], sx: 1.1, sy: 0.8 }),
    cap(hip, sh, 0.21, suit),
    P(sph(0.29, 14, 10), helmet, { y: hy, z: hz }),
    P(new THREE.SphereGeometry(0.297, 12, 4, 1.5 * Math.PI - 0.85, 1.7, Math.PI * 0.36, Math.PI * 0.26), VISOR, { y: hy, z: hz }),
    P(new THREE.TorusGeometry(0.29, 0.035, 4, 12, Math.PI), WHITE, { y: hy, z: hz, ry: HALF_PI }),
  ];
  for (const s of [-1, 1]) {
    const shoulder = [s * 0.22, sh[1], sh[2]], hand = [s * 0.15, 0.72 + lift, -0.3];
    const elbow = [s * 0.3, (sh[1] + hand[1]) / 2 - 0.06, -0.08];
    parts.push(
      P(sph(0.055, 8, 6), WHITE, { x: s * 0.09, y: hy + 0.01, z: hz - 0.28, sz: 0.5 }),
      P(sph(0.028, 6, 4), DARK, { x: s * 0.09, y: hy + 0.01, z: hz - 0.305 }),
      P(sph(0.1, 10, 8), WHITE, { x: shoulder[0], y: shoulder[1] + 0.02, z: shoulder[2] }),
      cap(shoulder, elbow, 0.075, suit),
      cap(elbow, hand, 0.068, suit),
      P(sph(0.075, 10, 8), DARK, { x: hand[0], y: hand[1], z: hand[2] }),
      cap([s * 0.14, hip[1], hip[2]], [s * 0.16, 0.36 + lift, -0.6], 0.1, suit),
    );
  }
  return parts;
}

// Steering column and wheel, shared by every kart.
const kartWheelParts = (lift) => [
  seg([0, 0.3 + lift, -0.58], [0, 0.7 + lift, -0.36], 0.05, DARK, true),
  P(new THREE.TorusGeometry(0.17, 0.035, 6, 16), DARK, { y: 0.72 + lift, z: -0.34, rx: -0.55 }),
];

const KARTS = {
  // A classic racing go-kart: low tray, nose fairing, side pods and an antenna flag.
  zoomer: {
    front: [0.6, -0.72, 0.22], rear: [0.62, 0.7, 0.28], lift: 0, exhaust: [[0.34, 0.42, 1.08]],
    body: (C) => {
      const ACC = 0xffd23f;
      const parts = [
        P(box(1.0, 0.08, 1.9), DARK, { y: 0.16 }),
        P(sph(0.42, 14, 10), C, { y: 0.3, z: -0.82, sx: 1.45, sy: 0.55, sz: 0.95 }),
        P(box(1.25, 0.08, 0.1), METAL, { y: 0.22, z: -1.18 }),
        P(cyl(0.16, 0.16, 0.02, 14), WHITE, { y: 0.47, z: -0.98, rx: HALF_PI - 0.5 }),
        P(cyl(0.07, 0.07, 0.025, 10), DARK, { y: 0.475, z: -0.99, rx: HALF_PI - 0.5 }),
        P(box(0.5, 0.12, 0.45), DARK, { y: 0.32, z: 0.2 }),
        P(box(0.52, 0.55, 0.1), C, { y: 0.58, z: 0.46, rx: -0.2 }),
        P(box(0.34, 0.3, 0.32), METAL, { x: 0.26, y: 0.38, z: 0.78 }),
        P(cyl(0.06, 0.07, 0.35, 8), DARK, { x: 0.34, y: 0.42, z: 0.95, rx: HALF_PI }),
        P(box(1.34, 0.1, 0.1), METAL, { y: 0.25, z: 1.08 }),
        seg([-0.38, 0.3, 0.9], [-0.38, 1.85, 0.98], 0.025, METAL, true),
        P(box(0.02, 0.26, 0.42), ACC, { x: -0.38, y: 1.72, z: 1.18 }),
        ...kartWheelParts(0),
      ];
      for (const s of [-1, 1]) {
        parts.push(
          cap([s * 0.52, 0.28, -0.32], [s * 0.52, 0.28, 0.36], 0.14, C),
          P(box(0.04, 0.06, 0.6), WHITE, { x: s * 0.66, y: 0.32, z: 0.02 }),
          P(sph(0.06, 8, 6), LIGHT, { x: s * 0.28, y: 0.42, z: -1.12 }),
        );
      }
      return parts;
    },
  },
  // A round bumper-car kart with a squishy ring all the way round.
  bubble: {
    front: [0.55, -0.62, 0.24], rear: [0.58, 0.62, 0.26], lift: 0.1, exhaust: [[0, 0.4, 1.0]],
    body: (C) => {
      const parts = [
        P(dome(0.8, 18, 6), C, { y: 0.18, sx: 0.9, sy: 0.55, sz: 1.2 }),
        P(new THREE.TorusGeometry(0.78, 0.13, 8, 24), 0xffd23f, { y: 0.22, rx: HALF_PI, sx: 0.95, sy: 1.27 }),
        P(box(0.5, 0.14, 0.45), DARK, { y: 0.48, z: 0.2 }),
        P(sph(0.3, 12, 8), C, { y: 0.72, z: 0.5, sx: 1.0, sy: 1.1, sz: 0.45 }),
        P(cyl(0.07, 0.08, 0.3, 8), METAL, { y: 0.4, z: 0.95, rx: HALF_PI }),
        P(sph(0.12, 10, 8), WHITE, { x: 0.35, y: 0.55, z: -0.7 }),
        P(sph(0.12, 10, 8), WHITE, { x: -0.35, y: 0.55, z: -0.7 }),
        P(sph(0.06, 8, 6), DARK, { x: 0.35, y: 0.56, z: -0.81 }),
        P(sph(0.06, 8, 6), DARK, { x: -0.35, y: 0.56, z: -0.81 }),
        seg([0, 0.7, 0.55], [0, 1.7, 0.6], 0.025, METAL, true),
        P(sph(0.1, 8, 6), 0xff4f8b, { y: 1.72, z: 0.6 }),
        ...kartWheelParts(0.1),
      ];
      return parts;
    },
  },
  // Big wheels, a raised chassis and a roll cage.
  monster: {
    front: [0.72, -0.72, 0.42], rear: [0.72, 0.72, 0.42], lift: 0.32, exhaust: [[0.28, 1.0, 0.85], [-0.28, 1.0, 0.85]],
    body: (C) => {
      const parts = [
        P(box(1.0, 0.14, 1.9), DARK, { y: 0.5 }),
        P(box(1.1, 0.3, 0.7), C, { y: 0.66, z: -0.72 }),
        P(box(1.05, 0.06, 0.72), WHITE, { y: 0.8, z: -0.72 }),
        P(box(0.5, 0.14, 0.45), DARK, { y: 0.64, z: 0.2 }),
        P(box(1.0, 0.36, 0.5), C, { y: 0.74, z: 0.75 }),
        P(box(1.3, 0.12, 0.14), 0xffd23f, { y: 0.5, z: -1.1 }),
        P(box(1.3, 0.12, 0.14), 0xffd23f, { y: 0.5, z: 1.08 }),
        ...kartWheelParts(0.32),
      ];
      for (const s of [-1, 1]) {
        parts.push(
          seg([s * 0.42, 0.6, 0.45], [s * 0.36, 1.75, 0.38], 0.07, METAL, true),
          seg([s * 0.42, 0.6, -0.15], [s * 0.36, 1.75, 0.3], 0.07, METAL, true),
          P(cyl(0.07, 0.08, 0.5, 8), METAL, { x: s * 0.28, y: 0.85, z: 0.85 }),
          P(sph(0.08, 8, 6), LIGHT, { x: s * 0.36, y: 0.72, z: -1.08 }),
        );
      }
      parts.push(seg([-0.37, 1.75, 0.34], [0.37, 1.75, 0.34], 0.07, METAL, true));
      return parts;
    },
  },
  // A pointy rocket kart with fins and a jet that glows.
  rocket: {
    front: [0.6, -0.78, 0.22], rear: [0.64, 0.68, 0.28], lift: 0, flame: [0, 0.42, 1.25],
    body: (C) => {
      const parts = [
        P(box(0.9, 0.08, 1.8), DARK, { y: 0.16 }),
        P(cyl(0.3, 0.36, 1.2, 14), C, { y: 0.36, z: -0.45, rx: HALF_PI, sx: 1.2, sz: 0.7 }),
        P(cone(0.3, 0.7, 14), WHITE, { y: 0.36, z: -1.4, rx: -HALF_PI, sx: 1.2, sz: 0.7 }),
        P(box(0.5, 0.12, 0.45), DARK, { y: 0.32, z: 0.2 }),
        P(cyl(0.26, 0.32, 0.5, 12), C, { y: 0.42, z: 0.8, rx: HALF_PI }),
        P(cyl(0.2, 0.26, 0.2, 12), DARK, { y: 0.42, z: 1.1, rx: HALF_PI }),
        P(box(0.06, 0.6, 0.45), 0xffd23f, { y: 0.85, z: 0.85 }),
        ...kartWheelParts(0),
      ];
      for (const s of [-1, 1]) {
        parts.push(
          P(box(0.06, 0.4, 0.45), 0xffd23f, { x: s * 0.36, y: 0.55, z: 0.85, rz: s * -0.7 }),
          P(cyl(0.08, 0.08, 0.03, 10), 0x9fe3ff, { x: s * 0.36, y: 0.42, z: -0.6, rz: HALF_PI }),
        );
      }
      return parts;
    },
  },
};

export function buildKart(look) {
  const k = KARTS[look.kart] || KARTS.zoomer;
  const root = new THREE.Group();
  const lean = new THREE.Group();
  lean.rotation.order = 'YXZ';
  root.add(lean);
  const body = mesh([...k.body(look.color), ...kartDriverParts(k.lift, look.jersey ?? look.color, look.helmet)], MAT_SHINY);
  lean.add(body);
  const wheels = [], steer = [];
  for (const [[x, z, r], front] of [[k.front, true], [k.rear, false]]) {
    for (const s of [-1, 1]) {
      const w = wheelMesh(r, 0xffd23f);
      w.userData.r = r;
      wheels.push(w);
      if (front) {
        const pivot = new THREE.Group();
        pivot.position.set(s * x, r, z);
        pivot.add(w);
        lean.add(pivot);
        steer.push(pivot);
      } else {
        w.position.set(s * x, r, z);
        lean.add(w);
      }
    }
  }
  let flame = null;
  if (k.flame) {
    flame = mesh([P(cone(0.22, 0.8, 10), 0xff8a00, { rx: HALF_PI, z: 0.4 }), P(cone(0.12, 0.5, 8), 0xfff176, { rx: HALF_PI, z: 0.28 })], MAT_GLOW);
    flame.position.fromArray(k.flame);
    lean.add(flame);
  }
  const exhausts = (k.exhaust || []).map((p) => {
    const o = new THREE.Object3D();
    o.position.fromArray(p);
    lean.add(o);
    return o;
  });
  const beam = beamMesh();
  root.add(beam);
  const shadow = shadowMesh();
  root.add(shadow);
  const dispose = () => root.traverse((o) => { if (o.isMesh && o.geometry !== SHADOW_GEO && o.geometry !== BEAM_GEO) o.geometry.dispose(); });
  return {
    root, lean, body, wheels, wheelR: k.rear[2], noodle: new THREE.Group(), flame, shadow, exhausts, beam, dispose,
    kart: true, steer, shadowScale: [1.2, 0.95],
  };
}

// ---------------------------------------------------------------- bicycles

// Every bicycle shares one frame layout; the styles change tyres, wheels and trim.
const CYCLES = {
  road: { tyre: 0.028, trim: WHITE },
  aero: { tyre: 0.035, trim: 0xffd23f, disc: true },
  fatty: { tyre: 0.1, trim: 0x2ecc71 },
};
const CYC_R = 0.36, HIP = [0.98, 0.2], CRANK = [0.34, 0.02], CRANK_R = 0.17, LEG = 0.46;

function cycleWheel(k, color, disc) {
  const r = CYC_R - k.tyre;
  const parts = [
    P(new THREE.TorusGeometry(r, k.tyre, 6, 24), DARK, { ry: HALF_PI }),
    P(new THREE.TorusGeometry(r - k.tyre, 0.016, 4, 24), k.trim, { ry: HALF_PI }),
    P(cyl(0.04, 0.04, 0.1, 8), METAL, { rz: HALF_PI }),
  ];
  if (disc) parts.push(P(cyl(r - k.tyre, r - k.tyre, 0.03, 24), color, { rz: HALF_PI }), P(box(0.035, r * 1.6, 0.07), k.trim));
  else for (let s = 0; s < 4; s++) parts.push(P(box(0.01, r * 2 - 0.06, 0.012), METAL, { rx: (s * Math.PI) / 4 }));
  return new THREE.Mesh(merge(parts), MAT_SHINY);
}

function cyclistParts(suit, helmet) {
  const sh = [0, 1.3, -0.24], hy = 1.5, hz = -0.4;
  const parts = [
    P(sph(0.17, 12, 8), DARK, { y: HIP[0], z: HIP[1], sx: 1.05, sy: 0.85 }),
    cap([0, HIP[0] + 0.06, HIP[1] - 0.03], sh, 0.165, suit),
    P(box(0.18, 0.2, 0.02), WHITE, { y: 1.322, z: 0.061, rx: -1.0 }), // race number
    P(sph(0.16, 12, 10), SKIN, { y: hy, z: hz }),
    P(dome(0.2, 14, 6), helmet, { y: hy + 0.02, z: hz + 0.02, sz: 1.3 }),
    P(box(0.26, 0.06, 0.05), 0x1d2238, { y: hy + 0.01, z: hz - 0.145 }),
  ];
  for (const x of [-0.07, 0, 0.07]) parts.push(P(box(0.03, 0.03, 0.2), DARK, { x, y: hy + 0.2 - Math.abs(x) * 0.5, z: hz + 0.03 }));
  for (const s of [-1, 1]) {
    const a = [s * 0.17, sh[1], sh[2]], e = [s * 0.25, 1.1, -0.36], h = [s * 0.2, 0.98, -0.56];
    parts.push(cap(a, e, 0.06, suit), cap(e, h, 0.045, SKIN), P(sph(0.06, 8, 6), DARK, { x: h[0], y: h[1], z: h[2] }));
  }
  return parts;
}

function limb(len, r0, r1, color, extra = []) {
  return new THREE.Mesh(merge([P(cyl(r0, r1, len, 8), color, { y: -len / 2 }), P(sph(r0, 8, 6), color), ...extra]), MAT_SHINY);
}

// Shared end of buildCycle and buildSnow: shadow, headlight and the object the racer code expects.
function finishRide(root, lean, extra) {
  const beam = beamMesh(), shadow = shadowMesh();
  root.add(beam, shadow);
  const dispose = () => root.traverse((o) => { if (o.isMesh && o.geometry !== SHADOW_GEO && o.geometry !== BEAM_GEO) o.geometry.dispose(); });
  return { root, lean, wheels: [], wheelR: CYC_R, noodle: new THREE.Group(), flame: null, shadow, exhausts: [], beam, dispose, ...extra };
}

export function buildCycle(look) {
  const k = CYCLES[look.cycle] || CYCLES.road, C = look.color, suit = look.jersey ?? C;
  const root = new THREE.Group(), lean = new THREE.Group();
  lean.rotation.order = 'YXZ';
  root.add(lean);
  const bb = [0, CRANK[0], CRANK[1]], seat = [0, 0.86, 0.2], head = [0, 0.84, -0.42], rear = [0, CYC_R, 0.5], front = [0, CYC_R, -0.56];
  const t = k.disc ? 0.085 : 0.06;
  const body = mesh([
    seg(bb, seat, t, C, true), seg(bb, head, t * 1.2, C, true), seg([0, 0.8, 0.17], head, t, C, true),
    seg(head, [0, 0.95, -0.44], 0.05, DARK, true),
    P(box(0.14, 0.06, 0.3), DARK, { y: 0.9, z: 0.2 }),
    P(box(0.44, 0.04, 0.05), DARK, { y: 0.96, z: -0.48 }),
    P(cyl(0.035, 0.035, 0.2, 8), k.trim, { y: 0.56, z: -0.16, rx: 0.8 }),
    ...[-1, 1].flatMap((s) => [
      seg([s * 0.05, bb[1], bb[2]], [s * 0.07, rear[1], rear[2]], 0.03, C, true), seg([s * 0.04, 0.8, 0.18], [s * 0.07, rear[1], rear[2]], 0.025, C, true),
      seg([s * 0.05, head[1], head[2]], [s * 0.07, front[1], front[2]], 0.035, k.trim, true),
      seg([s * 0.2, 0.96, -0.48], [s * 0.2, 0.9, -0.6], 0.04, DARK, true),
    ]),
    ...cyclistParts(suit, look.helmet),
  ], MAT_SHINY);
  lean.add(body);
  const wheels = [cycleWheel(k, C, false), cycleWheel(k, C, k.disc)];
  wheels[0].position.fromArray(front);
  wheels[1].position.fromArray(rear);
  lean.add(...wheels);
  const crank = mesh([
    P(cyl(0.1, 0.1, 0.02, 16), METAL, { x: 0.07, rz: HALF_PI }),
    P(box(0.025, CRANK_R, 0.035), METAL, { x: 0.09, y: CRANK_R / 2 }), P(box(0.025, CRANK_R, 0.035), METAL, { x: -0.09, y: -CRANK_R / 2 }),
  ], MAT_SHINY);
  crank.position.set(...bb);
  lean.add(crank);
  const legs = [1, -1].map((s) => {
    const thigh = limb(LEG, 0.085, 0.065, DARK);
    const shin = limb(LEG, 0.06, 0.045, SKIN, [P(box(0.09, 0.08, 0.24), WHITE, { y: -LEG, z: -0.05 }), P(cyl(0.05, 0.05, 0.1, 8), WHITE, { y: -LEG + 0.09 })]);
    thigh.position.set(s * 0.11, HIP[0], HIP[1]);
    lean.add(thigh, shin);
    return { s, thigh, shin };
  });
  let angle = Math.random() * 6;
  // Turn the pedals and bend each knee so the feet follow them round.
  const animate = (r, dt) => {
    if (r.pedalling !== false) angle += Math.min(13, 3 + r.speed * 0.3) * (r.boostT > 0 ? 1.4 : 1) * dt * Math.min(1, r.speed / 3);
    crank.rotation.x = -angle;
    for (const l of legs) {
      const a = angle + (l.s < 0 ? Math.PI : 0);
      const fy = CRANK[0] + Math.cos(a) * CRANK_R + 0.04, fz = CRANK[1] - Math.sin(a) * CRANK_R;
      const dy = HIP[0] - fy, dz = fz - HIP[1], dist = Math.min(LEG * 2 - 0.01, Math.hypot(dy, dz));
      const th = Math.atan2(dz, dy) - Math.acos(dist / (2 * LEG));
      const ky = HIP[0] - Math.cos(th) * LEG, kz = HIP[1] + Math.sin(th) * LEG;
      l.thigh.rotation.x = -th;
      l.shin.position.set(l.s * 0.11, ky, kz);
      l.shin.rotation.x = -Math.atan2(fz - kz, ky - fy);
    }
    // Rock from side to side in a sprint.
    if (r.boostT > 0) lean.rotation.z += Math.sin(angle) * 0.1;
  };
  animate({ speed: 0 }, 0);
  return finishRide(root, lean, { body, wheels, animate, shadowScale: [0.7, 0.75] });
}

// ---------------------------------------------------------------- skis, snowboard and sled

// A skier in a tuck. turn swings the whole body round, for riding a snowboard side-on.
function skierParts(suit, helmet, turn, poles) {
  const parts = [
    P(sph(0.19, 12, 8), DARK, { y: 0.66, z: 0.2, sy: 0.85 }),
    cap([0, 0.72, 0.16], [0, 1.02, -0.14], 0.19, suit),
    P(sph(0.24, 14, 10), helmet, { y: 1.28, z: -0.26 }),
    P(new THREE.SphereGeometry(0.25, 12, 4, 1.5 * Math.PI - 0.8, 1.6, Math.PI * 0.38, Math.PI * 0.2), 0xff9d2e, { y: 1.28, z: -0.26 }),
    P(sph(0.07, 8, 6), WHITE, { y: 1.53, z: -0.22 }),
    P(new THREE.TorusGeometry(0.16, 0.055, 6, 14), 0xffd23f, { y: 1.08, z: -0.16, rx: HALF_PI - 0.4 }),
  ];
  for (const s of [-1, 1]) {
    const hand = [s * 0.27, 0.82, -0.46];
    parts.push(
      cap([s * 0.12, 0.64, 0.16], [s * 0.19, 0.48, -0.16], 0.095, DARK), cap([s * 0.19, 0.48, -0.16], [s * 0.18, 0.2, 0.06], 0.08, DARK),
      P(box(0.15, 0.2, 0.32), suit, { x: s * 0.18, y: 0.14, z: 0.02 }),
      cap([s * 0.2, 1.0, -0.12], [s * 0.34, 0.8, -0.18], 0.07, suit), cap([s * 0.34, 0.8, -0.18], hand, 0.06, suit),
      P(sph(0.08, 8, 6), DARK, { x: hand[0], y: hand[1], z: hand[2] }),
    );
    if (poles) parts.push(seg(hand, [s * 0.44, 0.62, 0.75], 0.03, METAL, true), P(cyl(0.07, 0.07, 0.02, 8), DARK, { x: s * 0.43, y: 0.64, z: 0.66, rx: HALF_PI }));
  }
  if (turn) for (const p of parts) p.g.rotateY(turn);
  return parts;
}

const SNOW = {
  skis: (look, suit) => {
    const parts = skierParts(suit, look.helmet, 0, true);
    for (const s of [-1, 1]) parts.push(
      P(box(0.14, 0.035, 1.9), look.color, { x: s * 0.18, y: 0.03 }), P(box(0.05, 0.04, 1.5), WHITE, { x: s * 0.18, y: 0.035 }),
      P(box(0.14, 0.035, 0.3), look.color, { x: s * 0.18, y: 0.09, z: -1.07, rx: 0.45 }),
    );
    return parts;
  },
  board: (look, suit) => [
    ...skierParts(suit, look.helmet, 0.95, false),
    P(box(0.38, 0.05, 1.5), look.color, { y: 0.04 }), P(box(0.12, 0.055, 1.4), 0xffd23f, { y: 0.043 }),
    P(box(0.38, 0.05, 0.28), look.color, { y: 0.09, z: -0.86, rx: 0.4 }), P(box(0.38, 0.05, 0.28), look.color, { y: 0.09, z: 0.86, rx: -0.4 }),
  ],
  sled: (look, suit) => {
    const parts = [...kartDriverParts(0, suit, look.helmet), seg([-0.25, 0.7, -0.34], [0.25, 0.7, -0.34], 0.05, 0x8b5a2b, true)];
    for (let x = -0.3; x <= 0.31; x += 0.2) parts.push(P(box(0.16, 0.06, 1.5), 0xc98a4b, { x, y: 0.3, z: 0.05 }));
    for (const s of [-1, 1]) parts.push(
      seg([s * 0.34, 0.05, 0.85], [s * 0.34, 0.05, -0.85], 0.07, look.color, true), seg([s * 0.34, 0.05, -0.85], [s * 0.34, 0.36, -1.1], 0.07, look.color, true),
      seg([s * 0.34, 0.05, 0.5], [s * 0.34, 0.3, 0.5], 0.05, look.color), seg([s * 0.34, 0.05, -0.45], [s * 0.34, 0.3, -0.45], 0.05, look.color),
    );
    return parts;
  },
};

export function buildSnow(look) {
  const root = new THREE.Group(), lean = new THREE.Group();
  lean.rotation.order = 'YXZ';
  root.add(lean);
  const body = mesh((SNOW[look.snow] || SNOW.skis)(look, look.jersey ?? look.color), MAT_SHINY);
  lean.add(body);
  // Carve: the nose swings into each turn.
  const animate = (r) => { lean.rotation.y -= Math.max(-0.5, Math.min(0.5, r.vx * 0.35)); };
  return finishRide(root, lean, { body, animate, shadowScale: [0.8, 0.85] });
}

// ---------------------------------------------------------------- kayaks and canoes

const VEST = 0xff9d2e, PADDLE = 0x2b2b38, WOOD = 0xb97a43;

// Every boat floats with its waterline at y = 0. seat: where the paddler's hips sit.
const BOATS = {
  kayak: { seat: [0.12, 0.15], hull: (C) => [
    P(sph(1, 16, 10), C, { y: 0.06, sx: 0.4, sy: 0.2, sz: 1.55 }),
    P(box(0.06, 0.03, 2.4), WHITE, { y: 0.255, z: 0.05 }),
    P(new THREE.TorusGeometry(0.27, 0.045, 6, 16), DARK, { y: 0.24, z: 0.15, rx: HALF_PI, sy: 1.3 }),
    P(cyl(0.26, 0.26, 0.04, 14), DARK, { y: 0.24, z: 0.15, sz: 1.3 }),
  ] },
  canoe: { seat: [0.22, 0.2], hull: (C) => [
    P(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, HALF_PI, HALF_PI), C, { y: 0.3, sx: 0.55, sy: 0.42, sz: 1.75 }),
    P(new THREE.CircleGeometry(1, 16), 0x8a5a2f, { y: 0.26, rx: -HALF_PI, sx: 0.5, sy: 1.68 }),
    P(new THREE.TorusGeometry(1, 0.035, 5, 24), WOOD, { y: 0.31, rx: HALF_PI, sx: 0.55, sy: 1.75 }),
    P(box(1.0, 0.05, 0.14), WOOD, { y: 0.26, z: 0.2 }), P(box(0.9, 0.05, 0.12), WOOD, { y: 0.26, z: -0.85 }),
    P(cone(0.08, 0.3, 6), C, { y: 0.38, z: -1.68 }), P(cone(0.08, 0.3, 6), C, { y: 0.38, z: 1.68 }),
  ] },
  raft: { seat: [0.24, 0.05], hull: (C) => [
    P(new THREE.TorusGeometry(0.72, 0.24, 8, 20), C, { y: 0.14, rx: HALF_PI, sy: 1.35 }),
    P(cyl(0.72, 0.72, 0.06, 18), 0x3a3a48, { y: 0.02, sz: 1.35 }),
    ...[0, 1, 2, 3, 4, 5].map((k) => P(sph(0.05, 6, 4), WHITE, { x: Math.cos(k + 0.5) * 0.98, y: 0.3, z: Math.sin(k + 0.5) * 1.32 })),
  ] },
  duck: { seat: [0.12, 0.25], hull: (C) => [
    P(sph(1, 16, 10), C, { y: 0.08, sx: 0.48, sy: 0.24, sz: 1.45 }),
    P(new THREE.TorusGeometry(0.29, 0.05, 6, 16), DARK, { y: 0.27, z: 0.25, rx: HALF_PI, sy: 1.25 }),
    P(cyl(0.28, 0.28, 0.04, 14), DARK, { y: 0.27, z: 0.25, sz: 1.25 }),
    seg([0, 0.2, -1.05], [0, 0.7, -1.3], 0.2, 0xffd83a, true),
    P(sph(0.24, 12, 8), 0xffd83a, { y: 0.82, z: -1.36 }),
    P(box(0.22, 0.07, 0.24), 0xff8c1a, { y: 0.78, z: -1.62 }),
    P(sph(0.045, 6, 4), DARK, { x: 0.12, y: 0.9, z: -1.53 }), P(sph(0.045, 6, 4), DARK, { x: -0.12, y: 0.9, z: -1.53 }),
    P(cone(0.16, 0.4, 6), 0xffd83a, { y: 0.38, z: 1.4, rx: -1.0 }),
  ] },
};

// A paddler in a life jacket. Returns the body parts and the arms-and-paddle parts, which swing together.
function paddlerParts(seat, suit, helmet) {
  const [hy, hz] = seat, sh = [0, hy + 0.55, hz - 0.08];
  const body = [
    P(sph(0.2, 12, 8), DARK, { y: hy + 0.05, z: hz, sy: 0.7 }),
    cap([0, hy + 0.08, hz], sh, 0.18, suit),
    P(box(0.44, 0.34, 0.34), VEST, { y: hy + 0.38, z: hz - 0.04 }),
    P(box(0.46, 0.06, 0.36), WHITE, { y: hy + 0.3, z: hz - 0.04 }),
    P(sph(0.17, 12, 10), SKIN, { y: sh[1] + 0.27, z: sh[2] - 0.02 }),
    P(dome(0.2, 14, 6), helmet, { y: sh[1] + 0.3, z: sh[2] - 0.01, sz: 1.1 }),
    P(box(0.3, 0.04, 0.12), helmet, { y: sh[1] + 0.3, z: sh[2] - 0.2 }),
  ];
  for (const s of [-1, 1]) body.push(
    P(sph(0.045, 8, 6), WHITE, { x: s * 0.07, y: sh[1] + 0.29, z: sh[2] - 0.16, sz: 0.6 }),
    P(sph(0.022, 6, 4), DARK, { x: s * 0.07, y: sh[1] + 0.29, z: sh[2] - 0.18 }),
    cap([s * 0.12, hy + 0.04, hz - 0.05], [s * 0.14, hy + 0.04, hz - 0.55], 0.08, DARK),
  );
  // Arms and paddle, around a pivot at the chest (the group sits at the shoulders).
  const arms = [seg([-1.05, 0, -0.3], [1.05, 0, -0.3], 0.05, PADDLE, true)];
  for (const s of [-1, 1]) arms.push(
    P(sph(0.16, 10, 6), s > 0 ? 0xffd23f : 0xff4f8b, { x: s * 1.2, z: -0.3, sx: 1.7, sy: 0.85, sz: 0.25 }),
    cap([s * 0.2, 0, 0.06], [s * 0.3, -0.12, -0.12], 0.065, suit),
    cap([s * 0.3, -0.12, -0.12], [s * 0.34, 0, -0.3], 0.055, SKIN),
    P(sph(0.065, 8, 6), DARK, { x: s * 0.34, z: -0.3 }),
  );
  return { body, arms, shoulder: sh };
}

export function buildKayak(look) {
  const k = BOATS[look.kayak] || BOATS.kayak, C = look.color;
  const root = new THREE.Group(), lean = new THREE.Group();
  lean.rotation.order = 'YXZ';
  root.add(lean);
  const { body: rider, arms, shoulder } = paddlerParts(k.seat, look.jersey ?? C, look.helmet);
  const body = mesh([...k.hull(C), ...rider], MAT_SHINY);
  lean.add(body);
  const stroke = mesh(arms, MAT_SHINY);
  stroke.position.fromArray(shoulder);
  stroke.rotation.order = 'YXZ';
  lean.add(stroke);
  let angle = Math.random() * 6, amp = 0, t = Math.random() * 9, half = Math.floor(angle / Math.PI);
  const ride = finishRide(root, lean, { body, shadowScale: [0.75, 1.25], leanScale: 0.25, strokes: 0, strokeSide: 1 });
  // Dip one blade, then the other; rest the paddle while drifting. Bob on the water.
  ride.animate = (r, dt) => {
    t += dt;
    const paddling = r.pedalling !== false && r.speed > 0.5 && r.spin <= 0;
    amp += ((paddling ? 1 : 0) - amp) * Math.min(1, dt * 5);
    if (paddling) angle += (2.4 + r.speed * 0.14) * (r.boostT > 0 ? 1.5 : 1) * dt;
    const h = Math.floor(angle / Math.PI);
    if (h !== half) { half = h; if (paddling) { ride.strokes++; ride.strokeSide = h % 2 ? -1 : 1; } }
    stroke.rotation.set(0, Math.cos(angle) * 0.35 * amp, Math.sin(angle) * 0.7 * amp);
    if (r.jumpY <= 0) {
      lean.position.y += Math.sin(t * 2.6) * 0.035;
      lean.rotation.x += Math.sin(t * 2.1) * 0.025;
    }
  };
  return ride;
}

const BUILDERS = { bike: buildBike, kart: buildKart, cycle: buildCycle, snow: buildSnow, kayak: buildKayak };
// The right vehicle for a look: a motorbike unless it says otherwise.
export const buildRide = (look) => (BUILDERS[look.vehicle] || buildBike)(look);

// ---------------------------------------------------------------- scenery

export const PROPS = {
  // A leafy tree: a tapered trunk with a couple of branches and a lumpy crown in several greens.
  tree: () => merge([
    P(cyl(0.2, 0.36, 2.8, 8), 0x7a5230, { y: 1.4 }),
    seg([0, 2.2, 0], [0.75, 3.1, 0.2], 0.16, 0x7a5230, true), seg([0, 2.4, 0], [-0.6, 3.2, -0.3], 0.14, 0x7a5230, true),
    P(sph(1.45, 10, 7), 0x3a9a42, { y: 3.4, sy: 0.9 }),
    P(sph(1.05, 10, 7), 0x4cab4c, { x: 0.85, y: 3.7, z: 0.35 }),
    P(sph(1.0, 10, 7), 0x358f3c, { x: -0.8, y: 3.6, z: -0.3 }),
    P(sph(0.95, 10, 7), 0x5abb55, { x: 0.15, y: 4.5, z: -0.2 }),
    P(sph(0.8, 9, 6), 0x449f47, { x: -0.3, y: 3.2, z: 0.85 }),
  ]),
  bush: () => merge([
    P(sph(1, 12, 8), 0x45a64c, { y: 0.5, sy: 0.75 }), P(sph(0.75, 12, 8), 0x58b957, { x: 0.75, y: 0.45, z: 0.2, sy: 0.75 }),
    P(sph(0.65, 10, 8), 0x3b9443, { x: -0.6, y: 0.4, z: -0.25, sy: 0.8 }),
  ]),
  // A tuft of grass blades; the world tints it.
  grass: () => {
    const parts = [];
    for (let k = 0; k < 7; k++) {
      const a = k * 2.4, r = 0.12 + (k % 3) * 0.06, h = 0.45 + (k % 4) * 0.12;
      parts.push(P(cone(0.045, h, 3), k % 2 ? 0xf2fff0 : 0xd8f0d0, { x: Math.cos(a) * r, y: h / 2, z: Math.sin(a) * r, rx: Math.sin(a) * 0.35, rz: -Math.cos(a) * 0.35 }));
    }
    return merge(parts);
  },
  fence: () => {
    const parts = [];
    for (let z = -6; z <= 6; z += 3) parts.push(P(box(0.16, 1.1, 0.16), WHITE, { y: 0.55, z }));
    parts.push(P(box(0.08, 0.14, 12.1), WHITE, { y: 0.85 }), P(box(0.08, 0.14, 12.1), WHITE, { y: 0.45 }));
    return merge(parts);
  },
  barn: () => merge([
    P(box(6, 4, 7), 0xc0392b, { y: 2 }),
    P(cyl(3.6, 3.6, 7.4, 3), 0x8e2b20, { y: 5.08, rx: -HALF_PI, sz: 0.6 }),
    P(box(2.4, 3, 0.1), WHITE, { y: 1.5, z: 3.53 }),
    P(box(2.0, 2.6, 0.12), 0x8e2b20, { y: 1.4, z: 3.54 }),
  ]),
  cow: () => {
    const parts = [
      P(box(1.7, 0.85, 0.8), WHITE, { y: 1.1 }),
      P(box(0.6, 0.55, 0.82), DARK, { x: 0.2, y: 1.2 }),
      P(box(0.3, 0.3, 0.82), DARK, { x: -0.5, y: 1.0 }),
      P(box(0.55, 0.55, 0.5), WHITE, { x: 1.05, y: 1.45 }),
      P(box(0.2, 0.3, 0.42), 0xffb3c1, { x: 1.38, y: 1.35 }),
    ];
    for (const s of [-1, 1]) {
      parts.push(P(cone(0.06, 0.25, 5), 0xfff2cc, { x: 1.0, y: 1.82, z: s * 0.2 }));
      parts.push(P(box(0.18, 0.7, 0.18), WHITE, { x: 0.6, y: 0.35, z: s * 0.25 }), P(box(0.18, 0.7, 0.18), WHITE, { x: -0.6, y: 0.35, z: s * 0.25 }));
    }
    return merge(parts);
  },
  hayroll: () => merge([P(cyl(0.8, 0.8, 1.3, 10), 0xe9c46a, { y: 0.8, rz: HALF_PI })]),
  lollipop: () => merge([
    P(cyl(0.09, 0.09, 3, 6), WHITE, { y: 1.5 }),
    P(cyl(1.0, 1.0, 0.25, 16), WHITE, { y: 3.8, rx: HALF_PI }),
    P(cyl(0.62, 0.62, 0.27, 16), 0xffd6ea, { y: 3.8, rx: HALF_PI }),
    P(cyl(0.28, 0.28, 0.29, 12), WHITE, { y: 3.8, rx: HALF_PI }),
  ]),
  candycane: () => {
    const parts = [P(cyl(0.2, 0.2, 4, 8), WHITE, { y: 2 })];
    for (let y = 0.4; y < 4; y += 0.8) parts.push(P(cyl(0.21, 0.21, 0.32, 8), 0xe63946, { y }));
    parts.push(P(new THREE.TorusGeometry(0.6, 0.2, 6, 10, Math.PI), 0xe63946, { x: 0.6, y: 4 }));
    return merge(parts);
  },
  gumdrop: () => merge([
    P(dome(1.1, 10, 5), WHITE, { sy: 1.3 }),
    P(sph(0.12, 4, 3), 0xf0f0f0, { x: 0.5, y: 0.9, z: 0.6 }),
    P(sph(0.12, 4, 3), 0xf0f0f0, { x: -0.6, y: 0.7, z: 0.5 }),
  ]),
  cupcake: () => merge([
    P(cyl(1.0, 0.75, 1.1, 10), 0xd4a373, { y: 0.55 }),
    P(dome(1.15, 10, 5), 0xffc8dd, { y: 1.1, sy: 0.9 }),
    P(sph(0.25, 8, 6), 0xe63946, { y: 2.2 }),
  ]),
  rockwall: () => merge([
    P(box(7, 9, 9), WHITE, { y: 4.5 }),
    P(box(5, 5, 6), 0xf0f0f0, { x: 1, y: 10.5, z: -1 }),
    P(box(3, 3, 3), 0xe2e2e2, { x: -1.5, y: 14, z: 1 }),
  ]),
  palm: () => {
    const parts = [
      seg([0, 0, 0], [0.4, 2.6, 0], 0.5, 0x9c6b3c, true),
      seg([0.4, 2.6, 0], [1.0, 5, 0], 0.42, 0xa87a48, true),
      P(sph(0.22, 6, 4), 0x6b4423, { x: 1, y: 4.75, z: 0.25 }),
      P(sph(0.22, 6, 4), 0x6b4423, { x: 0.8, y: 4.8, z: -0.2 }),
    ];
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      parts.push(seg([1, 5, 0], [1 + Math.cos(a) * 2.4, 4.2, Math.sin(a) * 2.4], 0.5, k % 2 ? 0x2fa84f : 0x3fbf5a));
    }
    return merge(parts);
  },
  fern: () => merge([
    P(cone(0.9, 1.6, 6), 0x3f9e3f, { y: 0.8 }),
    P(cone(0.7, 1.3, 6), 0x52b552, { x: 0.6, y: 0.65, rz: -0.3 }),
    P(cone(0.7, 1.3, 6), 0x52b552, { x: -0.6, y: 0.65, rz: 0.3 }),
  ]),
  dino: () => {
    const G = 0x7bc96f;
    const parts = [
      P(sph(2.2, 10, 8), G, { y: 3.2, sx: 1.5 }),
      seg([2.2, 4.0, 0], [4.2, 8.0, 0], 1.1, G, true),
      P(sph(0.85, 8, 6), G, { x: 4.6, y: 8.3, sx: 1.4 }),
      seg([-3, 3.2, 0], [-6.2, 1.0, 0], 1.0, G, true),
      P(sph(0.5, 6, 4), 0x5aa85a, { y: 5.3 }),
      P(sph(0.45, 6, 4), 0x5aa85a, { x: 1.3, y: 5.0 }),
      P(sph(0.45, 6, 4), 0x5aa85a, { x: -1.3, y: 5.0 }),
    ];
    for (const s of [-1, 1]) {
      parts.push(P(sph(0.13, 6, 4), DARK, { x: 4.9, y: 8.6, z: s * 0.6 }));
      parts.push(P(cyl(0.5, 0.55, 2.2, 8), 0x6bb35f, { x: 1.6, y: 1.1, z: s * 1.0 }), P(cyl(0.5, 0.55, 2.2, 8), 0x6bb35f, { x: -1.6, y: 1.1, z: s * 1.0 }));
    }
    return merge(parts);
  },
  volcano: () => merge([
    P(cyl(5, 26, 28, 10), 0x6d4c41, { y: 14 }),
    P(cyl(4.6, 4.6, 0.6, 10), 0xff7043, { y: 27.9 }),
  ]),
  rock: () => merge([P(new THREE.DodecahedronGeometry(1.2), 0x8d8d8d, { y: 0.6, sy: 0.7 })]),
  // A fir tree: layers of branches getting smaller towards the top.
  pine: () => merge([
    P(cyl(0.18, 0.3, 1.6, 8), 0x6b4226, { y: 0.8 }),
    P(cone(1.9, 2.2, 8), 0x2a6347, { y: 1.9 }),
    P(cone(1.6, 2.0, 8), 0x2f6e4f, { y: 2.8 }),
    P(cone(1.3, 1.8, 8), 0x2a6347, { y: 3.7 }),
    P(cone(0.95, 1.6, 8), 0x337654, { y: 4.6 }),
    P(cone(0.55, 1.3, 8), 0x2f6e4f, { y: 5.5 }),
  ]),
  snowmanProp: () => merge(HAZ.snowman().parts),
  igloo: () => merge([
    P(dome(2.4, 12, 5), 0xeaf4ff),
    P(box(1.4, 1.3, 1.4), 0xdbe9f7, { y: 0.65, z: 2.3 }),
    P(box(0.9, 0.9, 0.1), 0x335577, { y: 0.5, z: 3.0 }),
  ]),
  ice: () => merge([
    P(new THREE.OctahedronGeometry(1.3), 0xbfe6ff, { y: 1.1, sy: 1.6 }),
    P(new THREE.OctahedronGeometry(0.7), 0xd9f2ff, { x: 1, y: 0.6, sy: 1.4 }),
  ]),
  mountain: () => merge([P(cone(30, 40, 8), 0x8fa6c0, { y: 20 }), P(cone(12.4, 16.5, 8), WHITE, { y: 31.75 })]),
  building: () => {
    const parts = [P(box(8, 10, 8), 0x403878, { y: 5 })];
    for (let y = 1.6; y < 10; y += 1.8) parts.push(P(box(8.08, 0.7, 8.08), WHITE, { y }));
    parts.push(P(box(8.3, 0.4, 8.3), WHITE, { y: 10.2 }));
    return merge(parts);
  },
  lamp: () => merge([
    P(cyl(0.12, 0.15, 6, 6), 0x9a9ac0, { y: 3 }),
    seg([0, 5.9, 0], [-1.8, 6.2, 0], 0.18, 0x9a9ac0),
    P(box(0.7, 0.2, 0.4), WHITE, { x: -1.9, y: 6.1 }),
  ]),
  // ---- Fans along the roadside
  crowd: () => crowdGeo(7),
  crowd2: () => crowdGeo(31),
  // ---- River Hills
  boat: () => merge([
    P(sph(0.9, 10, 6, 0, Math.PI * 2, HALF_PI, HALF_PI), 0xc0622f, { sx: 0.8, sz: 2.0, y: 0.25 }),
    P(box(1.3, 0.08, 2.6), 0x8b4a22, { y: 0.24 }),
    P(box(1.2, 0.12, 0.3), 0x8b4a22, { y: 0.3, z: 0.4 }),
    P(cyl(0.05, 0.05, 2.4, 6), 0x6b4423, { y: 1.4, z: -0.3 }),
    P(new THREE.ConeGeometry(0.9, 1.9, 3), WHITE, { y: 1.5, z: 0.05, sx: 0.08 }),
  ]),
  cabin: () => {
    const parts = [];
    for (let y = 0.25; y < 2.6; y += 0.5) parts.push(P(cyl(0.25, 0.25, 4.6, 8), y % 1 < 0.5 ? 0x8b5a2b : 0x7a4b22, { y, rz: HALF_PI }));
    parts.push(
      P(box(4.2, 2.6, 3.6), 0x8b5a2b, { y: 1.3 }),
      P(cyl(2.9, 2.9, 4.8, 3), 0x5b3a1e, { y: 3.4, rz: -HALF_PI, rx: -HALF_PI, sz: 0.55 }),
      P(box(0.9, 1.5, 0.1), 0x4a2c14, { y: 0.75, z: 1.82 }),
      P(box(0.8, 0.7, 0.1), 0xfff3a6, { x: 1.2, y: 1.5, z: 1.82 }),
      P(box(0.5, 1.6, 0.5), 0x7d7d85, { x: -1.4, y: 3.6, z: -0.6 }),
    );
    return merge(parts);
  },
  reeds: () => {
    const parts = [];
    for (let k = 0; k < 7; k++) {
      const a = k * 0.9, r = 0.3 + (k % 3) * 0.2;
      parts.push(seg([Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(a) * r * 1.4, 1.6 + (k % 3) * 0.3, Math.sin(a) * r * 1.4], 0.07, 0x5f9e3a));
      if (k % 2) parts.push(P(cyl(0.07, 0.07, 0.35, 6), 0x7a4b22, { x: Math.cos(a) * r * 1.35, y: 1.5 + (k % 3) * 0.3, z: Math.sin(a) * r * 1.35 }));
    }
    return merge(parts);
  },
  // ---- Sunset Circuit
  grandstand: () => {
    const parts = [];
    const crowd = [0xff4f8b, 0x3a86ff, 0xffd23f, 0x2ecc71, 0xffffff, 0xff8c42];
    for (let k = 0; k < 6; k++) {
      parts.push(P(box(1.6, 0.6, 30), 0x8a8f9c, { x: 1 + k * 1.5, y: 0.3 + k * 0.7 }));
      for (let z = -14; z < 14; z += 2) parts.push(P(box(0.45, 0.55, 0.5), crowd[(k * 5 + z + 20) % crowd.length], { x: 0.8 + k * 1.5, y: 0.95 + k * 0.7, z: z + (k % 2) }));
    }
    parts.push(P(box(10, 0.3, 31), 0xf2f2f2, { x: 4.8, y: 7 }), P(box(10.2, 0.6, 0.3), 0xe63946, { x: 4.8, y: 6.7, z: -15.5 }));
    for (const z of [-14, 0, 14]) parts.push(P(box(0.3, 7, 0.3), 0xcccccc, { x: 9.6, y: 3.5, z }));
    return merge(parts);
  },
  pitgarage: () => {
    const parts = [P(box(6, 4, 24), 0xf4f4f4, { x: 3, y: 2 }), P(box(6.2, 0.5, 24.2), 0x2f7cf6, { x: 3, y: 4.1 })];
    for (let z = -9; z <= 9; z += 6) parts.push(P(box(0.1, 2.8, 4.6), 0x30303a, { x: -0.02, y: 1.4, z }));
    return merge(parts);
  },
  tyrewall: () => {
    const parts = [];
    // Stacks alternate black and red/white, which reads as a tyre wall from the bike.
    let k = 0;
    for (let z = -5.4; z <= 5.4; z += 1.2, k++) parts.push(P(cyl(0.55, 0.55, 1.1, 6), [0x26262c, 0xe63946, 0x26262c, WHITE][k % 4], { y: 0.55, z }));
    return merge(parts);
  },
  billboard: () => merge([
    P(box(0.2, 2.2, 0.2), 0x9a9aaa, { y: 1.1, z: -2.6 }), P(box(0.2, 2.2, 0.2), 0x9a9aaa, { y: 1.1, z: 2.6 }),
    P(box(0.25, 1.6, 6.4), WHITE, { y: 2.6 }), P(box(0.27, 0.4, 6.4), 0x2b2140, { y: 2.2 }),
  ]),
  floodlight: () => merge([
    P(cyl(0.18, 0.25, 12, 6), 0x9a9aaa, { y: 6 }),
    P(box(0.5, 1.6, 2.6), 0x55555f, { y: 12.4 }),
    P(box(0.12, 1.3, 2.3), 0xfff6c8, { x: -0.28, y: 12.4 }),
  ]),
  ferris: () => {
    const parts = [P(new THREE.TorusGeometry(9, 0.35, 6, 28), WHITE, { y: 12 })];
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      parts.push(seg([0, 12, 0], [Math.cos(a) * 9, 12 + Math.sin(a) * 9, 0], 0.15, 0xdddddd));
      parts.push(P(box(1.2, 1.1, 1.2), [0xff4f8b, 0x3a86ff, 0xffd23f, 0x2ecc71, 0xff8c42][k % 5], { x: Math.cos(a) * 9, y: 12 + Math.sin(a) * 9 - 0.9 }));
    }
    parts.push(seg([0, 12, 0], [-5, 0, 1], 0.45, 0xbbbbbb), seg([0, 12, 0], [5, 0, 1], 0.45, 0xbbbbbb), seg([0, 12, 0], [-5, 0, -1], 0.45, 0xbbbbbb), seg([0, 12, 0], [5, 0, -1], 0.45, 0xbbbbbb));
    return merge(parts);
  },
  clockboard: () => {
    const parts = [
      P(box(0.6, 8, 0.6), 0x9a9aaa, { y: 4, z: -2.6 }), P(box(0.6, 8, 0.6), 0x9a9aaa, { y: 4, z: 2.6 }),
      P(box(0.5, 5, 6.4), 0x2b2140, { y: 8.5 }),
      P(cyl(2, 2, 0.1, 24), WHITE, { x: -0.3, y: 8.5, rz: HALF_PI }),
      P(box(0.1, 1.6, 0.18), DARK, { x: -0.36, y: 9.1 }),
      P(box(0.1, 0.18, 1.2), 0xe63946, { x: -0.37, y: 8.5, z: -0.5 }),
    ];
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      parts.push(P(box(0.1, 0.25, 0.25), DARK, { x: -0.35, y: 8.5 + Math.cos(a) * 1.7, z: Math.sin(a) * 1.7 }));
    }
    return merge(parts);
  },
  // ---- Sunny Coast
  lighthouse: () => {
    const parts = [P(new THREE.DodecahedronGeometry(3.2), 0x8d8d8d, { y: 0.8, sy: 0.5 })];
    for (let k = 0; k < 6; k++) {
      const r0 = 1.8 - k * 0.16, r1 = 1.8 - (k + 1) * 0.16;
      parts.push(P(cyl(r1, r0, 2.6, 14), k % 2 ? WHITE : 0xe63946, { y: 1.8 + k * 2.6 }));
    }
    parts.push(
      P(cyl(1.45, 1.45, 0.3, 14), DARK, { y: 17.5 }),
      P(cyl(0.9, 0.9, 1.6, 12), 0xfff3a6, { y: 18.4 }),
      P(cone(1.2, 1.4, 12), 0xe63946, { y: 19.9 }),
      P(sph(0.25, 8, 6), 0xffd23f, { y: 20.7 }),
    );
    return merge(parts);
  },
  sailboat: () => merge([
    P(new THREE.SphereGeometry(1.6, 10, 6, 0, Math.PI * 2, HALF_PI, HALF_PI), WHITE, { sx: 0.7, sz: 2.0, y: 0.35 }),
    P(box(2.1, 0.12, 4.6), 0xb07a4a, { y: 0.34 }),
    P(cyl(0.08, 0.08, 5.5, 6), 0x6b4423, { y: 3.0, z: -0.3 }),
    P(new THREE.ConeGeometry(1.8, 4.6, 3), WHITE, { y: 3.2, z: 0.6, sx: 0.06 }),
    P(new THREE.ConeGeometry(1.0, 3.2, 3), WHITE, { y: 2.4, z: -1.4, sx: 0.06 }),
    P(box(0.05, 0.4, 0.7), 0xe63946, { y: 5.9, z: -0.1 }),
  ]),
  cloud: () => merge([
    P(sph(4, 8, 6), WHITE, { sy: 0.6 }),
    P(sph(3, 8, 6), WHITE, { x: 4, y: 0.6, sy: 0.65 }),
    P(sph(3.2, 8, 6), WHITE, { x: -3.8, y: 0.3, sy: 0.6 }),
    P(sph(2.6, 8, 6), WHITE, { x: 1, y: 2, sy: 0.7 }),
  ]),
  balloon: () => {
    const parts = [P(sph(3, 12, 10), WHITE, { y: 7, sy: 1.15 })];
    for (let k = 0; k < 6; k++) parts.push(P(new THREE.SphereGeometry(3.04, 2, 10, (k * Math.PI) / 3, Math.PI / 6), 0xffd23f, { y: 7, sy: 1.15 }));
    parts.push(P(cone(1.6, 2.2, 10), WHITE, { y: 3.6, rx: Math.PI }), P(box(1.2, 0.9, 1.2), 0x8b5a2b, { y: 0.45 }));
    for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) parts.push(seg([x, 0.9, z], [x * 2.2, 3.2, z * 2.2], 0.05, DARK));
    return merge(parts);
  },
  umbrella: () => merge([
    P(cyl(0.06, 0.06, 2.6, 6), WHITE, { y: 1.3, rz: 0.12 }),
    P(cone(1.6, 0.8, 8), WHITE, { x: -0.15, y: 2.7, rz: 0.12 }),
    P(box(0.9, 0.04, 1.8), 0xff8fc8, { x: 0.9, y: 0.03 }),
  ]),
  beachhut: () => {
    const parts = [P(box(2.4, 2.4, 2.4), WHITE, { y: 1.2 }), P(cyl(1.9, 1.9, 2.6, 3), 0x2a6fb0, { y: 2.9, rz: HALF_PI, sx: 0.5 })];
    for (let x = -1.0; x <= 1.0; x += 0.5) parts.push(P(box(0.22, 2.42, 2.42), 0x5ec8ff, { x, y: 1.2 }));
    parts.push(P(box(0.9, 1.6, 0.06), 0x8b5a2b, { y: 0.8, z: -1.23 }));
    return merge(parts);
  },
  turbine: () => {
    const parts = [P(cyl(0.35, 0.6, 22, 8), WHITE, { y: 11 }), P(box(0.9, 0.9, 2), WHITE, { y: 22.2 }), P(sph(0.45, 8, 6), WHITE, { y: 22.2, z: -1.1 })];
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + 0.3;
      parts.push(seg([0, 22.2, -1.2], [Math.cos(a) * 9, 22.2 + Math.sin(a) * 9, -1.2], 0.45, WHITE));
    }
    return merge(parts);
  },
  flowers: () => {
    const parts = [];
    const C = [0xff4f8b, 0xffd23f, 0xffffff, 0xb47bff, 0xff8a3c];
    for (let k = 0; k < 9; k++) {
      const a = k * 2.1, r = 0.3 + (k % 3) * 0.45, x = Math.cos(a) * r, z = Math.sin(a) * r;
      parts.push(seg([x, 0, z], [x, 0.5, z], 0.05, 0x3f9a3a), P(sph(0.16, 6, 4), C[k % C.length], { x, y: 0.55, z }));
    }
    return merge(parts);
  },
  // ---- Pedal Tour mountains
  house: () => merge([
    P(box(4.4, 3.2, 5), WHITE, { y: 1.6 }), P(cyl(3.4, 3.4, 5.6, 3), 0xd9653b, { y: 4.1, rx: -HALF_PI, sz: 0.6 }),
    P(box(1, 1.9, 0.1), 0x6b4423, { y: 0.95, z: 2.52 }), P(box(0.7, 2, 0.7), 0xb9a58a, { x: 1.3, y: 5, z: -1 }),
    ...[-1.4, 1.4].flatMap((x) => [P(box(0.9, 1, 0.1), 0x3a86ff, { x, y: 2, z: 2.52 }), P(box(0.1, 1, 0.9), 0x3a86ff, { x: x > 0 ? 2.22 : -2.22, y: 2 })]),
  ]),
  church: () => merge([
    P(box(5, 5, 9), 0xf1e6d0, { y: 2.5 }), P(cyl(3.8, 3.8, 9.4, 3), 0x8a5a44, { y: 6.2, rx: -HALF_PI, sz: 0.7 }),
    P(box(3, 12, 3), 0xf1e6d0, { y: 6, z: 5 }), P(cone(2.6, 5, 4), 0x8a5a44, { y: 14.5, z: 5, ry: Math.PI / 4 }),
    P(cyl(0.8, 0.8, 3.1, 14), WHITE, { y: 10, z: 5, rz: HALF_PI }), P(sph(0.3, 8, 6), 0xffd23f, { y: 17.2, z: 5 }),
  ]),
  castle: () => {
    const S = 0xcfc4b2, parts = [P(box(14, 9, 12), S, { y: 4.5 }), P(box(5, 14, 5), S, { y: 7 }), P(cone(4.2, 5, 4), 0x4a6fa5, { y: 16.5, ry: Math.PI / 4 })];
    for (const x of [-7, 7]) for (const z of [-6, 6]) parts.push(P(cyl(2, 2.2, 13, 10), S, { x, y: 6.5, z }), P(cone(2.6, 5, 10), 0x4a6fa5, { x, y: 15.5, z }));
    return merge(parts);
  },
  lavender: () => {
    const parts = [];
    for (let k = -2; k <= 2; k++) parts.push(cap([k * 1.5, 0.25, -4], [k * 1.5, 0.25, 4], 0.45, k % 2 ? 0x8f6bd9 : 0xa583ea));
    return merge(parts);
  },
  sunflowers: () => {
    const parts = [];
    for (let k = 0; k < 8; k++) {
      const x = (k % 4) * 0.8 - 1.2, z = k < 4 ? -0.5 : 0.5, h = 1.3 + (k % 3) * 0.2;
      parts.push(seg([x, 0, z], [x, h, z], 0.07, 0x4f9a3a), P(cyl(0.34, 0.34, 0.06, 9), 0xffc81f, { x, y: h, z, rx: 1.1 }), P(cyl(0.15, 0.15, 0.08, 8), 0x6b4423, { x, y: h, z, rx: 1.1 }));
    }
    return merge(parts);
  },
  // ---- Ski slopes
  snownet: () => {
    const parts = [P(box(0.04, 0.1, 12), 0xff6a1f, { y: 1.05 }), P(box(0.04, 0.1, 12), 0xff6a1f, { y: 0.7 }), P(box(0.04, 0.1, 12), 0xff6a1f, { y: 0.35 })];
    for (let z = -6; z < 6; z += 2) parts.push(P(box(0.09, 1.3, 0.09), 0xff6a1f, { y: 0.6, z }));
    return merge(parts);
  },
  lift: () => {
    const parts = [P(cyl(0.3, 0.45, 13, 8), 0x7d8794, { y: 6.5 }), P(box(6, 0.4, 0.5), 0x7d8794, { y: 12.8 })];
    for (const s of [-1, 1]) parts.push(
      P(box(0.06, 0.06, 60), DARK, { x: s * 2.8, y: 13 }),
      ...[-15, 14].flatMap((z) => [seg([s * 2.8, 13, z], [s * 2.8, 10.4, z], 0.08, DARK), P(box(1.7, 0.14, 0.7), 0xe63946, { x: s * 2.8, y: 10.2, z }), P(box(1.7, 0.8, 0.1), 0xe63946, { x: s * 2.8, y: 10.6, z: z + 0.35 })]),
    );
    return merge(parts);
  },
  torch: () => merge([P(cyl(0.07, 0.1, 2, 6), 0x7a4b2a, { y: 1 }), P(sph(0.26, 8, 6), 0xff9d2e, { y: 2.2, sy: 1.5 }), P(sph(0.15, 8, 6), 0xfff3a6, { y: 2.15, sy: 1.6 })]),
  // ---- Kayak rivers
  waterfall: () => merge([
    P(box(14, 16, 6), 0x8f8a80, { y: 8, z: 1 }),
    P(new THREE.DodecahedronGeometry(4), 0x7d786f, { x: -6, y: 13, z: 1 }), P(new THREE.DodecahedronGeometry(3.5), 0x9a958b, { x: 6, y: 14, z: 0 }),
    P(box(6, 16.4, 0.4), 0xdff5ff, { y: 8, z: -2.1 }), P(box(3, 16.6, 0.5), 0xffffff, { x: -0.8, y: 8, z: -2.2 }),
    P(sph(4, 10, 6), WHITE, { y: 0.3, z: -3, sy: 0.4, sz: 0.6 }),
    P(box(15, 0.4, 7), 0x3a8f3a, { y: 16.2, z: 1 }),
  ]),
  arch: () => {
    const parts = [
      P(box(0.8, 7, 0.8), WHITE, { x: -(W + 1.6), y: 3.5 }),
      P(box(0.8, 7, 0.8), WHITE, { x: W + 1.6, y: 3.5 }),
      P(box(2 * W + 4, 0.9, 0.8), WHITE, { y: 7.2 }),
    ];
    for (let x = -W - 1; x <= W + 1; x += 2) parts.push(P(box(1, 0.92, 0.82), 0xe63946, { x, y: 7.2 }));
    for (const y of [1, 3, 5]) for (const s of [-1, 1]) parts.push(P(box(0.82, 0.8, 0.82), 0xe63946, { x: s * (W + 1.6), y }));
    return merge(parts);
  },
};

// A group of cheering fans behind a barrier, some waving flags.
function crowdGeo(seed) {
  let a = seed;
  const rnd = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  const SHIRTS = [0xff4f8b, 0x3a86ff, 0xffd23f, 0x2ecc71, 0xff8c42, 0x9b59ff, 0xffffff, 0xe63946];
  const SKINS = [0xf5c592, 0xe0a370, 0xb87a4b, 0x8d5a34, 0xffd9b3];
  const parts = [
    P(box(0.08, 0.9, 12.2), WHITE, { x: -0.4, y: 0.45 }),
    P(box(0.1, 0.18, 12.2), 0xe63946, { x: -0.4, y: 0.85 }),
  ];
  for (let k = 0; k < 10; k++) {
    const z = -5.4 + k * 1.2 + (rnd() - 0.5) * 0.4, x = 0.3 + (k % 2) * 0.9, h = 0.8 + rnd() * 0.45;
    const shirt = SHIRTS[Math.floor(rnd() * SHIRTS.length)];
    parts.push(
      P(cyl(0.2, 0.25, 0.95 * h, 6), shirt, { x, y: 0.47 * h, z }),
      P(sph(0.17, 6, 5), SKINS[Math.floor(rnd() * SKINS.length)], { x, y: 1.08 * h, z }),
      seg([x, 0.85 * h, z + 0.2], [x - 0.1, 1.45 * h, z + 0.35], 0.08, shirt),
    );
    if (rnd() < 0.35) parts.push(P(box(0.03, 0.35, 0.5), SHIRTS[Math.floor(rnd() * SHIRTS.length)], { x: x - 0.1, y: 1.55 * h, z: z + 0.6 }));
    if (rnd() < 0.3) parts.push(P(sph(0.18, 6, 3, 0, Math.PI * 2, 0, HALF_PI), SHIRTS[Math.floor(rnd() * SHIRTS.length)], { x, y: 1.14 * h, z }));
  }
  return merge(parts);
}

// ---------------------------------------------------------------- hazards
// Each returns { parts, hw, hl, h, color }: half width / half length / height in metres.

const GUM = [0xff4f8b, 0x3bceac, 0xffd23f, 0x5e60ce, 0xff8c42, 0x4fc3f7];

export const HAZ = {
  hay: () => ({
    hw: 0.8, hl: 0.7, h: 1.3, color: 0xf2c94c,
    parts: [
      P(cyl(0.65, 0.65, 1.5, 12), 0xf2c94c, { y: 0.65, rz: HALF_PI }),
      P(cyl(0.67, 0.67, 0.12, 12), 0xc99a1e, { x: 0.42, y: 0.65, rz: HALF_PI }),
      P(cyl(0.67, 0.67, 0.12, 12), 0xc99a1e, { x: -0.42, y: 0.65, rz: HALF_PI }),
    ],
  }),
  sheep: () => {
    const parts = [
      P(sph(0.62, 8, 6), WHITE, { y: 0.95, sz: 1.3 }),
      P(sph(0.38, 8, 6), WHITE, { y: 1.4, z: 0.3 }),
      P(sph(0.38, 8, 6), WHITE, { y: 1.38, z: -0.3 }),
      P(box(0.36, 0.42, 0.42), DARK, { y: 1.15, z: -0.88 }),
    ];
    for (const s of [-1, 1]) {
      parts.push(P(box(0.14, 0.08, 0.22), DARK, { x: s * 0.25, y: 1.25, z: -0.8 }));
      parts.push(P(sph(0.05, 6, 4), WHITE, { x: s * 0.1, y: 1.22, z: -1.1 }));
      parts.push(P(box(0.13, 0.55, 0.13), DARK, { x: s * 0.25, y: 0.28, z: 0.42 }), P(box(0.13, 0.55, 0.13), DARK, { x: s * 0.25, y: 0.28, z: -0.42 }));
    }
    return { hw: 0.6, hl: 0.75, h: 1.6, color: WHITE, parts };
  },
  tractor: () => {
    const G = 0x2e9e44;
    const parts = [
      P(box(1.3, 0.9, 2.4), G, { y: 1.0 }),
      P(box(1.25, 1.1, 1.0), G, { y: 2.0, z: 0.55 }),
      P(box(1.27, 0.55, 0.9), 0xaee6ff, { y: 2.15, z: 0.55 }),
      P(box(1.3, 0.12, 1.15), 0xf2c94c, { y: 2.6, z: 0.55 }),
      P(box(0.9, 0.3, 0.1), 0xdddddd, { y: 1.0, z: -1.22 }),
      seg([0.35, 1.4, -0.6], [0.35, 2.4, -0.6], 0.14, DARK, true),
    ];
    for (const s of [-1, 1]) {
      parts.push(P(cyl(0.78, 0.78, 0.42, 12), DARK, { x: s * 0.86, y: 0.78, z: 0.6, rz: HALF_PI }));
      parts.push(P(cyl(0.4, 0.4, 0.44, 10), 0xf2c94c, { x: s * 0.86, y: 0.78, z: 0.6, rz: HALF_PI }));
      parts.push(P(cyl(0.45, 0.45, 0.32, 10), DARK, { x: s * 0.75, y: 0.45, z: -0.85, rz: HALF_PI }));
    }
    return { hw: 1.15, hl: 1.4, h: 2.7, color: G, parts };
  },
  gumball: (rng) => {
    const c = pick(GUM, rng);
    return { hw: 0.85, hl: 0.85, h: 1.6, color: c, roll: 0.8, parts: [P(sph(0.8, 12, 10), c, { y: 0.8 }), P(sph(0.2, 6, 4), WHITE, { x: 0.35, y: 1.25, z: -0.4 })] };
  },
  bigGumdrop: (rng) => {
    const c = pick(GUM, rng);
    return {
      hw: 1.0, hl: 1.0, h: 1.4, color: c,
      parts: [P(dome(1.05, 10, 5), c, { sy: 1.3 }), P(sph(0.12, 4, 3), WHITE, { x: 0.4, y: 1.0, z: -0.5 }), P(sph(0.12, 4, 3), WHITE, { x: -0.5, y: 0.7, z: -0.6 })],
    };
  },
  foot: () => {
    const G = 0x5aa85a;
    const parts = [
      P(cyl(0.85, 1.0, 7, 10), G, { y: 4.3 }),
      P(box(2.2, 0.85, 2.7), G, { y: 0.43 }),
      P(sph(0.5, 8, 6), 0x4c944c, { x: 0.6, y: 1.2, z: 0.3 }),
    ];
    for (const x of [-0.7, 0, 0.7]) parts.push(P(cone(0.28, 0.7, 6), 0xfff6e0, { x, y: 0.4, z: -1.6, rx: -HALF_PI }));
    return { hw: 1.15, hl: 1.4, h: 0.9, color: G, parts };
  },
  boulder: () => ({
    hw: 0.95, hl: 0.9, h: 1.3, color: 0x8f8f8f,
    parts: [P(new THREE.DodecahedronGeometry(1.0), 0x8f8f8f, { y: 0.7, sy: 0.75 }), P(new THREE.DodecahedronGeometry(0.5), 0xa0a0a0, { x: 0.6, y: 0.4, z: 0.3 })],
  }),
  egg: () => ({
    hw: 0.75, hl: 0.75, h: 1.8, color: 0xfff4d6,
    parts: [
      P(sph(0.7, 10, 8), 0xfff4d6, { y: 0.9, sy: 1.3 }),
      P(sph(0.18, 6, 4), 0x7bc96f, { x: 0.55, y: 1.1, z: -0.3 }),
      P(sph(0.2, 6, 4), 0x7bc96f, { x: -0.4, y: 1.5, z: -0.45 }),
      P(sph(0.16, 6, 4), 0x7bc96f, { x: 0.1, y: 0.6, z: -0.65 }),
    ],
  }),
  snowman: () => {
    const parts = [
      P(sph(0.85, 10, 8), WHITE, { y: 0.8 }),
      P(sph(0.62, 10, 8), WHITE, { y: 1.95 }),
      P(sph(0.44, 10, 8), WHITE, { y: 2.8 }),
      P(cone(0.09, 0.45, 6), 0xff8c1a, { y: 2.8, z: -0.6, rx: -HALF_PI }),
      P(cyl(0.3, 0.3, 0.45, 10), DARK, { y: 3.35 }),
      P(cyl(0.45, 0.45, 0.06, 10), DARK, { y: 3.14 }),
      P(new THREE.TorusGeometry(0.5, 0.1, 6, 12), 0xe63946, { y: 2.4, rx: HALF_PI }),
      P(sph(0.06, 6, 4), DARK, { y: 2.0, z: -0.6 }),
      P(sph(0.06, 6, 4), DARK, { y: 1.7, z: -0.58 }),
    ];
    for (const s of [-1, 1]) parts.push(P(sph(0.05, 6, 4), DARK, { x: s * 0.15, y: 2.92, z: -0.4 }));
    return { hw: 0.85, hl: 0.85, h: 3.0, color: WHITE, parts };
  },
  penguin: () => {
    const O = 0xff9f1c;
    const parts = [
      P(sph(0.5, 10, 8), DARK, { y: 0.75, sy: 1.45 }),
      P(sph(0.4, 10, 8), WHITE, { y: 0.7, z: -0.16, sy: 1.3 }),
      P(cone(0.08, 0.22, 6), O, { y: 1.08, z: -0.52, rx: -HALF_PI }),
    ];
    for (const s of [-1, 1]) {
      parts.push(P(sph(0.07, 6, 4), WHITE, { x: s * 0.13, y: 1.2, z: -0.38 }));
      parts.push(P(sph(0.035, 6, 4), DARK, { x: s * 0.13, y: 1.2, z: -0.45 }));
      parts.push(P(box(0.2, 0.06, 0.3), O, { x: s * 0.15, y: 0.03, z: -0.15 }));
      parts.push(P(box(0.08, 0.55, 0.22), DARK, { x: s * 0.5, y: 0.8, rz: s * 0.4 }));
    }
    return { hw: 0.55, hl: 0.5, h: 1.5, color: DARK, parts };
  },
  log: () => ({
    hw: 1.6, hl: 0.5, h: 1.0, color: 0x8b5a2b,
    parts: [
      P(cyl(0.45, 0.45, 3.2, 10), 0x8b5a2b, { y: 0.45, rz: HALF_PI }),
      P(cyl(0.38, 0.38, 3.24, 10), 0xd9b48a, { y: 0.45, rz: HALF_PI }),
      P(cyl(0.12, 0.08, 0.5, 6), 0x7a4b22, { x: 0.4, y: 0.95, rz: 0.3 }),
    ],
  }),
  duck: () => {
    const parts = [
      P(sph(0.45, 10, 8), 0xffd83a, { y: 0.45, sz: 1.3 }),
      P(sph(0.3, 10, 8), 0xffd83a, { y: 0.95, z: -0.35 }),
      P(box(0.26, 0.08, 0.22), 0xff8c1a, { y: 0.9, z: -0.68 }),
      P(sph(0.2, 8, 6), 0xf5c400, { y: 0.55, z: 0.5, sy: 0.6 }),
    ];
    for (const s of [-1, 1]) parts.push(P(sph(0.05, 6, 4), DARK, { x: s * 0.13, y: 1.02, z: -0.58 }), P(sph(0.2, 8, 6), 0xf5c400, { x: s * 0.4, y: 0.5, sx: 0.4, sz: 1.1 }));
    return { hw: 0.5, hl: 0.6, h: 1.3, color: 0xffd83a, parts };
  },
  tyres: () => {
    const parts = [];
    for (let k = 0; k < 3; k++) parts.push(P(cyl(0.5, 0.5, 0.34, 12), 0x26262c, { y: 0.17 + k * 0.34 }), P(cyl(0.51, 0.51, 0.08, 12), k % 2 ? WHITE : 0xe63946, { y: 0.17 + k * 0.34 }));
    return { hw: 0.55, hl: 0.55, h: 1.05, color: 0x26262c, parts };
  },
  cone: () => ({
    hw: 0.55, hl: 0.55, h: 1.15, color: 0xff6d00,
    parts: [
      P(box(1.0, 0.1, 1.0), 0xff6d00, { y: 0.05 }),
      P(cone(0.42, 1.05, 10), 0xff6d00, { y: 0.62 }),
      P(cyl(0.2, 0.26, 0.18, 10), WHITE, { y: 0.62 }),
    ],
  }),
  beachball: () => {
    const parts = [P(sph(0.9, 12, 8), WHITE, { y: 0.9 })];
    [0xff3b30, 0x3a86ff, 0xffd23f].forEach((c, k) => {
      parts.push(P(new THREE.SphereGeometry(0.915, 3, 8, (k * 2 * Math.PI) / 3, Math.PI / 3), c, { y: 0.9 }));
    });
    return { hw: 0.9, hl: 0.9, h: 1.8, color: 0xff3b30, parts };
  },
  crab: () => {
    const R = 0xff5a3c;
    const parts = [P(sph(0.6, 10, 8), R, { y: 0.5, sy: 0.55, sx: 1.2 })];
    for (const s of [-1, 1]) {
      parts.push(
        seg([s * 0.2, 0.7, -0.2], [s * 0.2, 1.05, -0.25], 0.06, R),
        P(sph(0.1, 8, 6), WHITE, { x: s * 0.2, y: 1.1, z: -0.25 }),
        P(sph(0.05, 6, 4), DARK, { x: s * 0.2, y: 1.12, z: -0.34 }),
        seg([s * 0.6, 0.5, -0.2], [s * 0.85, 0.75, -0.55], 0.1, R),
        P(sph(0.22, 8, 6), R, { x: s * 0.9, y: 0.85, z: -0.65, sx: 0.7 }),
      );
      for (let k = 0; k < 3; k++) parts.push(seg([s * 0.55, 0.4, 0.1 + k * 0.15 - 0.1], [s * 0.95, 0.02, 0.2 + k * 0.2 - 0.1], 0.07, R));
    }
    return { hw: 1.0, hl: 0.6, h: 1.0, color: R, parts };
  },
  sandcastle: () => {
    const S = 0xf1d38a;
    const parts = [P(box(2.2, 0.8, 1.6), S, { y: 0.4 })];
    for (const [x, z] of [[-0.9, -0.6], [0.9, -0.6], [-0.9, 0.6], [0.9, 0.6]]) {
      parts.push(P(cyl(0.35, 0.4, 1.4, 8), S, { x, y: 0.7, z }), P(cone(0.42, 0.5, 8), 0xe8c070, { x, y: 1.65, z }));
    }
    parts.push(P(cyl(0.45, 0.5, 1.8, 8), S, { y: 0.9 }), seg([0, 1.8, 0], [0, 2.6, 0], 0.04, DARK), P(box(0.02, 0.3, 0.45), 0xff4f8b, { y: 2.45, z: -0.22 }));
    return { hw: 1.25, hl: 1.0, h: 1.9, color: S, parts };
  },
  // ---- Kayak rivers
  croc: () => {
    const G = 0x4f9d3a, D = 0x3d7f2c;
    const parts = [
      P(sph(1, 12, 8), G, { y: 0.1, sx: 0.55, sy: 0.3, sz: 1.5 }),
      P(sph(1, 10, 6), G, { y: 0.14, z: -1.55, sx: 0.4, sy: 0.22, sz: 0.75 }),
      P(cone(0.35, 1.4, 8), G, { y: 0.1, z: 1.9, rx: HALF_PI, sy: 1, sx: 0.6 }),
      P(box(0.6, 0.03, 0.9), WHITE, { y: 0.06, z: -1.75 }),
    ];
    for (let k = 0; k < 5; k++) parts.push(P(cone(0.09, 0.2, 4), D, { y: 0.38 - Math.abs(k - 2) * 0.02, z: -0.8 + k * 0.4 }));
    for (const s of [-1, 1]) parts.push(
      P(sph(0.12, 8, 6), G, { x: s * 0.17, y: 0.34, z: -1.25 }),
      P(sph(0.08, 8, 6), WHITE, { x: s * 0.17, y: 0.4, z: -1.31 }),
      P(sph(0.045, 6, 4), DARK, { x: s * 0.17, y: 0.42, z: -1.38 }),
      P(sph(0.04, 6, 4), D, { x: s * 0.1, y: 0.33, z: -2.2 }),
    );
    for (const p of parts) p.g.scale(1.35, 1.6, 1.3); // big enough to spot from far away
    return { hw: 1.3, hl: 2.1, h: 1.1, color: G, parts };
  },
  buoy: () => {
    const R = 0xe63946;
    return {
      hw: 0.8, hl: 0.8, h: 1.8, color: R,
      parts: [
        P(sph(0.7, 12, 8), R, { y: 0.25, sy: 0.75 }),
        P(cyl(0.72, 0.72, 0.2, 14), WHITE, { y: 0.3 }),
        P(cyl(0.08, 0.08, 1.2, 6), WHITE, { y: 1.1 }),
        P(box(0.05, 0.4, 0.55), 0xffd23f, { y: 1.5, z: 0.28 }),
      ],
    };
  },
};

// ---------------------------------------------------------------- pickups & road pieces

// colors: [ramp, side rails, middle stripe]. Kayak rivers make them light-blue waves with white foam.
export function rampGeo(len, h, w, colors = [0xffc93c, 0xe63946, 0xffffff]) {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(len, 0); s.lineTo(len, h); s.lineTo(0, 0);
  return merge([
    P(new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }), colors[0], { ry: HALF_PI, x: -w / 2 }),
    seg([-w / 2, 0.05, 0], [-w / 2, h + 0.05, -len], 0.22, colors[1]),
    seg([w / 2, 0.05, 0], [w / 2, h + 0.05, -len], 0.22, colors[1]),
    seg([0, 0.03, -0.3], [0, h * 0.8 + 0.03, -len * 0.8], 0.3, colors[2]),
  ]);
}

export const coinGeo = () => merge([
  P(cyl(0.45, 0.45, 0.12, 16), 0xffcc1a, { rx: HALF_PI }),
  P(cyl(0.3, 0.3, 0.14, 12), 0xffe680, { rx: HALF_PI }),
]);

function starShape(outer, inner) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? inner : outer;
    const a = (i / 10) * Math.PI * 2 + HALF_PI;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r); else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  return s;
}

export const starGeo = (outer = 0.6, color = 0xffe14d) =>
  merge([P(new THREE.ExtrudeGeometry(starShape(outer, outer * 0.45), { depth: 0.2, bevelEnabled: false }), color, { z: -0.1 })]);

export const stickerGeo = () => merge([
  P(new THREE.ExtrudeGeometry(starShape(0.9, 0.42), { depth: 0.25, bevelEnabled: false }), 0xff4fd8, { z: -0.125 }),
  P(new THREE.TorusGeometry(1.15, 0.08, 6, 24), 0xffffff),
]);

export function checkerTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  for (let x = 0; x < 8; x++) for (let y = 0; y < 2; y++) {
    g.fillStyle = (x + y) % 2 ? '#111' : '#fff';
    g.fillRect(x * 32, y * 32, 32, 32);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  return t;
}

// ---------------------------------------------------------------- kart power-ups

// A wrapped present with a ribbon and bow: driving through one gives a surprise power-up.
export const giftGeo = (color, ribbon) => merge([
  P(box(1.1, 1.1, 1.1), color),
  P(box(1.14, 1.14, 0.24), ribbon),
  P(box(0.24, 1.14, 1.14), ribbon),
  P(new THREE.TorusGeometry(0.2, 0.07, 6, 12), ribbon, { x: -0.2, y: 0.65, rz: 0.5, ry: HALF_PI }),
  P(new THREE.TorusGeometry(0.2, 0.07, 6, 12), ribbon, { x: 0.2, y: 0.65, rz: -0.5, ry: HALF_PI }),
]);

// A sticky honey splat with a tipped-over pot.
export const honeyGeo = () => merge([
  P(cyl(1.1, 1.2, 0.1, 16), 0xffb31a, { y: 0.05, sz: 0.8 }),
  P(sph(0.35, 8, 6), 0xffc94a, { x: 0.6, y: 0.08, z: 0.4, sy: 0.3 }),
  P(sph(0.3, 8, 6), 0xffc94a, { x: -0.7, y: 0.08, z: -0.2, sy: 0.3 }),
  P(cyl(0.38, 0.32, 0.6, 12), 0xc77b1e, { x: 0.1, y: 0.35, z: 0.2, rz: 1.2 }),
  P(cyl(0.4, 0.4, 0.08, 12), 0xffb31a, { x: -0.18, y: 0.45, z: 0.2, rz: 1.2 }),
  P(sph(0.12, 6, 4), WHITE, { x: 0.3, y: 0.2, z: -0.3, sy: 0.4 }),
]);

// A bouncy orange ball with seams.
export const ballGeo = () => merge([
  P(sph(0.5, 14, 10), 0xff7a1a),
  P(new THREE.TorusGeometry(0.505, 0.03, 4, 20), DARK),
  P(new THREE.TorusGeometry(0.505, 0.03, 4, 20), DARK, { ry: HALF_PI }),
  P(new THREE.TorusGeometry(0.505, 0.03, 4, 20), DARK, { rx: HALF_PI }),
]);

// A glowing boost pad with arrows pointing down the road.
export const padGeo = () => {
  const parts = [P(box(3.2, 0.04, 5.2), 0x1b2a6b, { y: 0.03 })];
  for (let k = 0; k < 3; k++) {
    const z = 1.4 - k * 1.5, c = k % 2 ? 0x22e4ff : 0xffe14d;
    for (const s of [-1, 1]) parts.push(P(box(1.3, 0.05, 0.36), c, { x: s * 0.5, y: 0.06, z, ry: -s * 0.6 }));
  }
  return merge(parts);
};

// ---------------------------------------------------------------- Pedal Tour and Ski Race

// A slalom gate: two flags, gateW metres either side of the middle.
export const gateGeo = (color, gateW) => merge([-1, 1].flatMap((s) => [
  P(cyl(0.06, 0.06, 2.3, 6), WHITE, { x: s * gateW, y: 1.1 }), P(box(0.95, 0.75, 0.05), color, { x: s * (gateW + 0.5), y: 1.8 }),
]));

// A canoe-slalom gate: two striped poles hanging from a wire across the river.
// off is the gate's sideways offset, so the wire's posts can stand on both banks.
export const hangGateGeo = (color, gateW, off) => {
  const top = 3.2, postX = W + 1.6, parts = [P(box(2 * postX, 0.05, 0.05), DARK, { x: -off, y: top })];
  for (const s of [-1, 1]) {
    parts.push(P(cyl(0.1, 0.12, top + 0.3, 8), WHITE, { x: -off + s * postX, y: (top + 0.3) / 2 }));
    parts.push(seg([s * gateW, top, 0], [s * gateW, top - 0.5, 0], 0.025, DARK));
    for (let k = 0; k < 5; k++) parts.push(P(cyl(0.07, 0.07, 0.44, 8), k % 2 ? WHITE : color, { x: s * gateW, y: 0.35 + k * 0.44 + 0.22 }));
  }
  parts.push(P(box(0.5, 0.4, 0.05), color, { y: top - 0.3 }), P(box(0.34, 0.24, 0.06), WHITE, { y: top - 0.3 }));
  return merge(parts);
};

// An inflatable arch over the road, for sprint and summit lines.
export const bannerGeo = (color) => {
  const parts = [P(box(2 * W, 0.03, 0.8), color, { y: 0.03 }), P(box(5, 1.3, 1.1), WHITE, { y: 6.3 })];
  const pts = [[-W - 1.4, 0], [-W - 1.2, 4], [-W + 0.6, 6.2], [W - 0.6, 6.2], [W + 1.2, 4], [W + 1.4, 0]];
  for (let k = 0; k < 5; k++) parts.push(cap([...pts[k], 0], [...pts[k + 1], 0], 0.55, k % 2 ? WHITE : color));
  for (const x of [-1.4, 0, 1.4]) parts.push(P(box(0.8, 0.8, 1.16), color, { x, y: 6.3, rz: Math.PI / 4 }));
  return merge(parts);
};

// Floats above whoever is leading the race.
export const crownGeo = () => {
  const parts = [P(cyl(0.3, 0.27, 0.18, 12), 0xffc61a)];
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2, x = Math.cos(a) * 0.26, z = Math.sin(a) * 0.26;
    parts.push(P(cone(0.08, 0.26, 4), 0xffc61a, { x, y: 0.2, z }), P(sph(0.04, 6, 4), 0xff4f8b, { x, y: 0.34, z }));
  }
  return merge(parts);
};
