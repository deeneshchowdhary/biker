// The track: a chain of 6 m segments, each with a curve amount, plus hills.
// Positions are described as distance along the road (d) and sideways offset.
// Geometry is split into chunks so the GPU skips chunks that are off screen.
import * as THREE from 'three';
import { MAT_GLOW, PROPS, checkerTexture } from './models.js';
import { MAT_GROUND, MAT_SNOW, MAT_ROAD, MAT_WATER, MAT_SOFT } from './look.js';
import { ROAD_W as W, mulberry32, lowerBound, noise2, hills } from './util.js';

export const SEG = 6;
const BACK = 60; // road that exists behind the start line
const CHUNK_SEGS = 64;
const PROP_CHUNK = 400;
const HALF_PI = Math.PI / 2;
// Living things and stones get a little colour variety, so no two trees look quite alike.
const NATURAL = new Set(['tree', 'pine', 'bush', 'palm', 'fern', 'rock', 'reeds', 'hayroll', 'sunflowers', 'flowers', 'lavender', 'cow']);
// Things too high or too small to need a shadow.
const NO_SHADOW = new Set(['cloud', 'balloon', 'mountain', 'volcano', 'grass']);

// Smooth shading for the ground: every corner shared by several triangles gets their average normal.
function smoothNormals(g) {
  g.computeVertexNormals();
  const p = g.attributes.position.array, n = g.attributes.normal.array, shared = new Map();
  for (let i = 0; i < p.length; i += 3) {
    const k = `${Math.round(p[i] * 20)},${Math.round(p[i + 1] * 20)},${Math.round(p[i + 2] * 20)}`;
    let e = shared.get(k);
    if (!e) shared.set(k, (e = [0, 0, 0]));
    e[0] += n[i]; e[1] += n[i + 1]; e[2] += n[i + 2]; e.push(i);
  }
  for (const e of shared.values()) {
    const l = Math.hypot(e[0], e[1], e[2]) || 1;
    for (let j = 3; j < e.length; j++) { const i = e[j]; n[i] = e[0] / l; n[i + 1] = e[1] / l; n[i + 2] = e[2] / l; }
  }
}

// How high the ground beside the road sits, relative to the road, at a given offset.
export function bankHeight(off, bank) {
  const a = Math.abs(off);
  if (a <= W + 3) return 0;
  if (a <= 26) return bank * 0.35 * ((a - (W + 3)) / (26 - (W + 3)));
  return bank * (0.35 + 0.65 * Math.min(1, (a - 26) / 34));
}

export class Track {
  constructor(world, length, seed) {
    this.world = world;
    this.length = length;
    const rng = mulberry32(seed);
    const n = Math.ceil((length + BACK + 500) / SEG) + 1;
    this.n = n;
    this.curv = new Float32Array(n);
    this.hd = new Float32Array(n);
    this.px = new Float32Array(n);
    this.py = new Float32Array(n);
    this.pz = new Float32Array(n);
    this.generate(rng);
    this.group = new THREE.Group();
    if (world.river) this.riverY = bankHeight(world.river.to, world.bank) - 0.7;
    this.buildRoad();
    this.buildProps(rng);
    this.buildLines();
  }

  generate(rng) {
    const { n, curv } = this;
    const maxCurve = this.world.curve;
    let i = Math.ceil((BACK + 200) / SEG); // straight start grid
    let heading = 0;
    while (i < n) {
      let len = Math.floor((60 + rng() * 220) / SEG);
      if (rng() < (this.world.straights ?? 0.3)) { i += len * (this.world.straightLen ?? 1); continue; }
      const amt = maxCurve * (0.45 + rng() * 0.55);
      let sign = rng() < 0.5 ? -1 : 1;
      if (heading > 0.3) sign = -1; else if (heading < -0.3) sign = 1;
      // Ease the curve in and out, and never turn more than ~0.9 rad in one bend,
      // so the road keeps heading forward and never crosses itself.
      len = Math.max(4, Math.min(len, Math.floor((0.9 * Math.PI) / (2 * amt * SEG))));
      for (let k = 0; k < len && i < n; k++, i++) {
        curv[i] = sign * amt * Math.sin((Math.PI * (k + 0.5)) / len);
        heading += curv[i] * SEG;
      }
    }
    // Ski slopes drop steadily. Height falls with world z, so the far ground is one tilted plane.
    const drop = (this.drop = this.world.drop ?? 0);
    const ph1 = rng() * 6.28, ph2 = rng() * 6.28, hills = this.world.hills;
    const elev = (d) => {
      if (d <= 0) return 0;
      const ramp = Math.min(1, d / 300);
      return hills * ramp * (0.6 * Math.sin(d * 0.0045 + ph1) + 0.4 * Math.sin(d * 0.012 + ph2) - (0.6 * Math.sin(ph1) + 0.4 * Math.sin(ph2)) * (1 - ramp));
    };
    const { hd, px, py, pz } = this;
    pz[0] = BACK;
    let minY = 0;
    for (let k = 0; k < n; k++) {
      py[k] = elev(k * SEG - BACK);
      minY = Math.min(minY, py[k]);
      py[k] += drop * pz[k];
      if (k === n - 1) break;
      const hm = hd[k] + curv[k] * SEG * 0.5;
      hd[k + 1] = hd[k] + curv[k] * SEG;
      px[k + 1] = px[k] + Math.sin(hm) * SEG;
      pz[k + 1] = pz[k] - Math.cos(hm) * SEG;
    }
    this.groundY = minY + Math.min(0, this.world.bank) - 3;
    // The sea sits just above the ground plane, which takes the sea's colour.
    if (this.world.sea) this.seaY = this.groundY + 0.4;
  }

  // Extra height of the rolling hills at a metres out on one side: none near the road, fading out at the far edge.
  hillAmp(a, side) {
    const w = this.world, H = w.hillsFar ?? 9;
    if (!H || (w.sea && side === w.sea.side)) return 0;
    const start = w.river && side === w.river.side ? w.river.to + 8 : 28, end = w.farOut ?? 140;
    if (a <= start) return 0;
    const t = Math.min(1, (a - start) / 40), f = Math.min(1, Math.max(0, (end - a) / (end * 0.25)));
    return H * t * t * (3 - 2 * t) * f;
  }

  // Ground height beside the road, relative to the road, at lateral offset off on one side.
  // x and z are the world position, for the rolling hills.
  groundAt(off, side, d, z = 0, x = 0) {
    const w = this.world, sea = w.sea, a = Math.abs(off);
    if (sea && side === sea.side) {
      if (a <= W + 3) return 0;
      if (a <= sea.shore) return (-0.6 * (a - (W + 3))) / (sea.shore - (W + 3));
      return this.seaY - this.heightAt(d);
    }
    let y = bankHeight(off, w.bank);
    if (a > 60) {
      const t = Math.min(1, (a - 60) / ((w.farOut ?? 140) - 60));
      y = bankHeight(60, w.bank) * (1 - t) + (this.groundY + this.drop * z - this.heightAt(d)) * t;
    }
    return y + this.hillAmp(a, side) * hills(x, z);
  }

  // Where the cliff or beach meets the water: further out where the road is high up.
  cliffAt(i) {
    const sea = this.world.sea;
    return sea.shore + 5 + Math.max(0, this.py[i] - this.seaY) * 0.8;
  }

  // Writes the world position of (d, lateral metres) into out; returns the heading.
  pointAt(d, lat, out) {
    const f = (d + BACK) / SEG;
    let i = Math.floor(f);
    if (i < 0) i = 0; else if (i > this.n - 2) i = this.n - 2;
    const t = f - i;
    const h = this.hd[i] + (this.hd[i + 1] - this.hd[i]) * t;
    out.set(
      this.px[i] + (this.px[i + 1] - this.px[i]) * t + Math.cos(h) * lat,
      this.py[i] + (this.py[i + 1] - this.py[i]) * t,
      this.pz[i] + (this.pz[i + 1] - this.pz[i]) * t + Math.sin(h) * lat,
    );
    return h;
  }

  index(d) {
    const i = Math.floor((d + BACK) / SEG);
    return i < 0 ? 0 : i > this.n - 2 ? this.n - 2 : i;
  }

  curvAt(d) { return this.curv[this.index(d)]; }

  heightAt(d) {
    const f = (d + BACK) / SEG, i = this.index(d), t = Math.min(1, Math.max(0, f - i));
    return this.py[i] + (this.py[i + 1] - this.py[i]) * t;
  }

  // How steep the road is here: 0.1 climbs 1 m in every 10.
  gradeAt(d) { return (this.heightAt(d + 4) - this.heightAt(d - 4)) / 8; }

  buildRoad() {
    const w = this.world, bank = w.bank, sea = w.sea, waterRoad = !!w.waterRoad, end = w.farOut ?? 140;
    // Ski pistes are snow, so they take the soft ground texture rather than asphalt.
    const roadMesh = (B) => (waterRoad ? B.water : w.softRoad ? B.ground : B.road);
    // On the inside of a tight bend, pull far ground in so it can't fold over itself.
    const pullIn = (i, off) => {
      const k = this.curv[i];
      return off * k > 0 && Math.abs(off) > 0.85 / Math.abs(k) ? Math.sign(off) * (0.85 / Math.abs(k)) : off;
    };
    const { px, py, pz, hd } = this;
    // Ground height beside the road (before hills): the bank, then sloping out to the far ground.
    const baseY = (i, off) => {
      const a = Math.abs(off);
      if (a <= 60) return bankHeight(off, bank);
      const t = Math.min(1, (a - 60) / (end - 60));
      return bankHeight(60, bank) * (1 - t) + (this.groundY + this.drop * (pz[i] + Math.sin(hd[i]) * pullIn(i, off)) - py[i]) * t;
    };
    const steps = (a, b, n) => Array.from({ length: n }, (_, k) => [a + ((b - a) * k) / n, a + ((b - a) * (k + 1)) / n]);
    // One side of the road, from the kerb outwards: [inner, outer, kind, innerY?, outerY?].
    const side = (s) => {
      const r = w.river;
      const out = [[W, W + 0.7, 'r'], [W + 0.7, W + 3, 'g']];
      if (r && r.side === s) {
        const wy = this.riverY;
        out.push([W + 3, r.from - 1.5, 'g'], [r.from - 1.5, r.from, 'sand', undefined, wy], [r.from, r.to, 'water', wy, wy],
          [r.to, r.to + 1.5, 'sand', wy, undefined], ...steps(r.to + 1.5, 60, 4).map(([a, b]) => [a, b, 'g']));
      } else out.push([W + 3, 26, 'g'], [26, 36, 'g'], [36, 48, 'g'], [48, 60, 'g']);
      out.push(...steps(60, end, Math.max(3, Math.round((end - 60) / 30))).map(([a, b]) => [a, b, 'g']));
      // Mirror to the left (negative offsets), keeping each band's low-to-high order.
      return s > 0 ? out : out.map(([a, b, k, ya, yb]) => [-b, -a, k, yb, ya]);
    };
    // A sea side is built separately below, because its cliff edge moves with the road's height.
    const bands = [...(sea?.side === -1 ? [] : side(-1).reverse()), [-W, W, 'road'], ...(sea?.side === 1 ? [] : side(1))];
    const col = new THREE.Color();
    for (let c0 = 0; c0 < this.n - 1; c0 += CHUNK_SEGS) {
      const c1 = Math.min(this.n - 1, c0 + CHUNK_SEGS);
      // Ground, road and water are separate meshes, each with its own texture.
      const snowy = !!w.snowy;
      const B = { ground: { pos: [], col: [], uv: [], gain: snowy ? 1.1 : 1.18, vary: snowy ? 0.08 : 0.24, hue: snowy ? 0 : 0.14 }, road: { pos: [], col: [], uv: [], gain: 1.2, vary: 0.06, hue: 0 }, water: { pos: [], col: [], uv: [], gain: 1, vary: 0.08, hue: 0 } };
      const vert = (b, i, off, y, c, hill) => {
        const amp = hill ? this.hillAmp(Math.abs(off), Math.sign(off) || 1) : 0;
        const po = pullIn(i, off), x = px[i] + Math.cos(hd[i]) * po, z = pz[i] + Math.sin(hd[i]) * po;
        b.pos.push(x, py[i] + y + (amp ? amp * hills(x, z) : 0), z);
        // Gentle patches of lighter and darker colour, instead of stripes.
        const m = b.gain * (1 - b.vary / 2 + b.vary * (noise2(x / 23, z / 23) * 0.65 + noise2(x / 5 + 7, z / 5) * 0.35));
        // Larger drier (yellower) and lusher (bluer) patches across the ground.
        const dry = b.hue * (noise2(x / 70 + 50, z / 70) - 0.5) * 2;
        b.col.push(c.r * m * (1 + dry), c.g * m * (1 + dry * 0.35), c.b * m * (1 - dry));
        b.uv.push(off, (i - c0) * SEG); // metres; each texture's repeat sets its scale
      };
      const quadV = (b, i, o0a, o1a, o0b, o1b, y0a, y1a, y0b, y1b, hex, hill = false) => {
        col.set(hex);
        vert(b, i, o0a, y0a, col, hill); vert(b, i, o1a, y1a, col, hill); vert(b, i + 1, o1b, y1b, col, hill);
        vert(b, i, o0a, y0a, col, hill); vert(b, i + 1, o1b, y1b, col, hill); vert(b, i + 1, o0b, y0b, col, hill);
      };
      // One band on the sea side, from inner to outer offset, kept low-to-high so it faces up.
      const seaBand = (b, i, inA, outA, inB, outB, yiA, yoA, yiB, yoB, hex) => {
        if (sea.side > 0) quadV(b, i, inA, outA, inB, outB, yiA, yoA, yiB, yoB, hex);
        else quadV(b, i, -outA, -inA, -outB, -inB, yoA, yiA, yoB, yiB, hex);
      };
      for (let i = c0; i < c1; i++) {
        for (const [o0, o1, kind, ya, yb] of bands) {
          let b = B.ground, hex = w.ground[0];
          if (kind === 'road') { b = roadMesh(B); hex = w.road[0]; }
          else if (kind === 'r') { b = waterRoad ? B.ground : B.road; hex = waterRoad ? w.rumble[0] : w.rumble[i % 2]; }
          else if (kind === 'water') { b = B.water; hex = w.river.color[0]; }
          else if (kind === 'sand') hex = w.river.sand;
          quadV(b, i, o0, o1, o0, o1, ya ?? baseY(i, o0), yb ?? baseY(i, o1), ya ?? baseY(i + 1, o0), yb ?? baseY(i + 1, o1), hex, kind === 'g');
        }
        if (sea) {
          const sa = this.seaY - py[i], sb = this.seaY - py[i + 1], ca = this.cliffAt(i), cb = this.cliffAt(i + 1);
          seaBand(B.road, i, W, W + 0.7, W, W + 0.7, 0, 0, 0, 0, w.rumble[i % 2]);
          seaBand(B.ground, i, W + 0.7, sea.shore, W + 0.7, sea.shore, 0, -0.6, 0, -0.6, w.ground[0]);
          seaBand(B.ground, i, sea.shore, ca, sea.shore, cb, -0.6, sa, -0.6, sb, sea.sand);
          seaBand(B.ground, i, ca, ca + 1.6, cb, cb + 1.6, sa + 0.03, sa + 0.03, sb + 0.03, sb + 0.03, sea.foam);
          seaBand(B.water, i, ca + 1.6, sea.far, cb + 1.6, sea.far, sa, sa, sb, sb, sea.color[0]);
        }
        if (!waterRoad && i % 3 === 0) for (const lane of [-W / 3, W / 3]) quadV(roadMesh(B), i, lane - 0.12, lane + 0.12, lane - 0.12, lane + 0.12, 0.02, 0.02, 0.02, 0.02, w.line);
      }
      for (const [b, mat] of [[B.ground, snowy ? MAT_SNOW : MAT_GROUND], [B.road, MAT_ROAD], [B.water, MAT_WATER]]) {
        if (!b.pos.length) continue;
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
        smoothNormals(g);
        g.computeBoundingSphere();
        const m = new THREE.Mesh(g, mat);
        m.receiveShadow = true;
        this.group.add(m);
      }
    }
  }

  buildProps(rng) {
    const w = this.world;
    const defs = w.props.map((def) => ({ ...def, geo: PROPS[def.m]() }));
    if (w.arch) defs.push({ m: 'arch', geo: PROPS.arch(), every: w.arch.every, center: true, tint: w.arch.tint });
    // Tufts of grass along green roadsides, in a few shades of the world's grass colour.
    if (w.grass) {
      const c = new THREE.Color(w.grass);
      defs.push({ m: 'grass', geo: PROPS.grass(), every: 1.5, off: [W + 1, 24], scale: [0.7, 1.4], tint: [0.85, 1, 1.15, 1.3].map((k) => c.clone().multiplyScalar(k).getHex()) });
    }
    this.grassMeshes = [];
    const end = this.length + 450;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), sc = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0), right = new THREE.Vector3(1, 0, 0), q2 = new THREE.Quaternion(), col = new THREE.Color();
    this.crowds = [];
    this.crowdDs = [];
    for (const def of defs) {
      const items = [];
      if (def.center) {
        for (let d = def.every * 0.5; d < end; d += def.every) items.push({ d, off: 0, side: 1 });
      } else if (def.aligned) {
        for (let d = 20; d < end; d += def.every) {
          if (rng() > (def.chance ?? 1)) continue;
          for (const side of def.side ? [def.side] : [-1, 1]) items.push({ d, off: def.off[0], side });
        }
      } else {
        const r = w.river, sea = w.sea;
        let d = -50 + rng() * def.every;
        while (d < end) {
          if (def.onRiver) items.push({ d, off: (r.from + r.to) / 2 + (rng() - 0.5) * (r.to - r.from) * 0.5, side: r.side, onRiver: true });
          else {
            const side = def.side ?? (rng() < 0.5 ? -1 : 1);
            const it = { d, off: def.off[0] + rng() * (def.off[1] - def.off[0]), side, y: def.y ? def.y[0] + rng() * (def.y[1] - def.y[0]) : 0 };
            let ok = !(r && side === r.side && it.off > r.from - 2.5 && it.off < r.to + 2.5);
            if (sea && side === sea.side && !def.y) {
              // Boats and the lighthouse go out past the waves; beach things stay on the sand strip.
              if (def.onSea) { it.onSea = true; it.off = Math.max(it.off, this.cliffAt(this.index(d)) + 5); }
              else if (!def.shore || it.off > sea.shore - 0.8) ok = false;
            }
            if (ok) items.push(it);
          }
          d += def.every * (0.4 + rng() * 1.2);
        }
      }
      const chunks = new Map();
      for (const it of items) {
        const k = Math.floor((it.d + BACK) / PROP_CHUNK);
        if (!chunks.has(k)) chunks.set(k, []);
        chunks.get(k).push(it);
      }
      for (const list of chunks.values()) {
        const im = new THREE.InstancedMesh(def.geo, def.glow ? MAT_GLOW : MAT_SOFT, list.length);
        im.castShadow = !NO_SHADOW.has(def.m);
        if (def.m === 'grass') this.grassMeshes.push(im);
        const crowd = def.m.startsWith('crowd') ? { im, base: [], d: list.map((it) => it.d) } : null;
        list.forEach((it, i) => {
          const h = this.pointAt(it.d, it.off * it.side, pos);
          if (it.onRiver) pos.y += this.riverY;
          else if (it.onSea) pos.y = this.seaY;
          else if (it.off) pos.y += this.groundAt(it.off, it.side, it.d, pos.z, pos.x) - 0.05 + (it.y || 0);
          const yaw = def.aligned || def.center ? -h + (it.side < 0 ? Math.PI : 0) : rng() * Math.PI * 2;
          // Long roadside pieces follow the slope; everything else stands upright.
          if (def.aligned && !def.upright) {
            q.setFromAxisAngle(up, -h).multiply(q2.setFromAxisAngle(right, Math.atan(this.gradeAt(it.d))));
            if (it.side < 0) q.multiply(q2.setFromAxisAngle(up, Math.PI));
          } else q.setFromAxisAngle(up, yaw);
          const s = def.scale ? def.scale[0] + rng() * (def.scale[1] - def.scale[0]) : 1;
          const sy = def.sy ? def.sy[0] + rng() * (def.sy[1] - def.sy[0]) : 1;
          sc.set(s, s * sy, s);
          im.setMatrixAt(i, m4.compose(pos, q, sc));
          if (crowd) { crowd.base.push(m4.clone()); this.crowdDs.push({ d: it.d }); }
          if (def.tint) im.setColorAt(i, col.set(def.tint[Math.floor(rng() * def.tint.length)]));
          else if (NATURAL.has(def.m)) im.setColorAt(i, col.setScalar(0.8 + rng() * 0.2));
        });
        im.computeBoundingSphere();
        this.group.add(im);
        if (crowd) this.crowds.push(crowd);
      }
    }
  }

  // Fans near the player jump and cheer. Returns how close the nearest crowd is (0..1) for crowd noise.
  animateCrowds(time, viewD) {
    const m = this._m || (this._m = new THREE.Matrix4());
    for (const c of this.crowds) {
      let any = false;
      for (let i = 0; i < c.base.length; i++) {
        const rel = c.d[i] - viewD;
        if (rel < -20 || rel > 160) continue;
        any = true;
        m.copy(c.base[i]);
        m.elements[13] += Math.abs(Math.sin(time * 7 + c.d[i])) * 0.25;
        c.im.setMatrixAt(i, m);
      }
      if (any) c.im.instanceMatrix.needsUpdate = true;
    }
    if (!this.crowdDs.length) return 0;
    if (!this.crowdSorted) { this.crowdDs.sort((a, b) => a.d - b.d); this.crowdSorted = true; }
    const k = lowerBound(this.crowdDs, viewD);
    let near = 1e9;
    for (const j of [k - 1, k]) if (this.crowdDs[j]) near = Math.min(near, Math.abs(this.crowdDs[j].d - viewD));
    return Math.max(0, 1 - near / 70);
  }

  // Start line and the chequered finish banner.
  buildLines() {
    const pos = new THREE.Vector3();
    const tex = checkerTexture();
    this.finishMat = new THREE.MeshLambertMaterial({ map: tex });
    this.whiteMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const place = (d, obj) => {
      const h = this.pointAt(d, 0, pos);
      obj.position.copy(pos);
      obj.rotation.y = -h;
      this.group.add(obj);
    };
    const start = new THREE.Mesh(new THREE.PlaneGeometry(2 * W, 0.6), this.whiteMat);
    start.rotation.x = -HALF_PI + Math.atan(this.gradeAt(0));
    start.position.y = 0.03;
    const sg = new THREE.Group();
    sg.add(start);
    place(0, sg);

    const fg = new THREE.Group();
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(2 * W, 3), this.finishMat);
    strip.rotation.x = -HALF_PI + Math.atan(this.gradeAt(this.length));
    strip.position.y = 0.03;
    const banner = new THREE.Mesh(new THREE.BoxGeometry(2 * W + 3, 1.6, 0.3), this.finishMat);
    banner.position.y = 6.2;
    const postGeo = new THREE.BoxGeometry(0.6, 7, 0.6);
    for (const s of [-1, 1]) {
      const post = new THREE.Mesh(postGeo, this.whiteMat);
      post.position.set(s * (W + 1.2), 3.5, 0);
      fg.add(post);
    }
    fg.add(strip, banner);
    place(this.length, fg);
  }

  dispose() {
    this.group.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
      if (o.geometry) o.geometry.dispose();
    });
    this.finishMat.map.dispose();
    this.finishMat.dispose();
    this.whiteMat.dispose();
    this.group.removeFromParent();
  }
}
