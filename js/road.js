// The track: a chain of 6 m segments, each with a curve amount, plus hills.
// Positions are described as distance along the road (d) and sideways offset.
// Geometry is split into chunks so the GPU skips chunks that are off screen.
import * as THREE from 'three';
import { MAT, MAT_GLOW, PROPS, checkerTexture } from './models.js';
import { ROAD_W as W, mulberry32, lowerBound } from './util.js';

export const SEG = 6;
const BACK = 60; // road that exists behind the start line
const CHUNK_SEGS = 64;
const PROP_CHUNK = 400;
const HALF_PI = Math.PI / 2;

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

  // Ground height beside the road, relative to the road, at lateral offset off on one side.
  groundAt(off, side, d, z = 0) {
    const w = this.world, sea = w.sea, a = Math.abs(off);
    if (sea && side === sea.side) {
      if (a <= W + 3) return 0;
      if (a <= sea.shore) return (-0.6 * (a - (W + 3))) / (sea.shore - (W + 3));
      return this.seaY - this.heightAt(d);
    }
    if (w.farOut && a > 60) {
      const t = Math.min(1, (a - 60) / (w.farOut - 60));
      return bankHeight(60, w.bank) * (1 - t) + (this.groundY + this.drop * z - this.heightAt(d)) * t;
    }
    return bankHeight(off, w.bank);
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
    const w = this.world, bank = w.bank, sea = w.sea;
    // On the inside of a tight bend, pull far ground in so it can't fold over itself.
    const pullIn = (i, off) => {
      const k = this.curv[i];
      return off * k > 0 && Math.abs(off) > 0.85 / Math.abs(k) ? Math.sign(off) * (0.85 / Math.abs(k)) : off;
    };
    const far = (i, off) => this.groundY + this.drop * (this.pz[i] + Math.sin(this.hd[i]) * pullIn(i, off)) - this.py[i];
    // One side of the road, from the kerb outwards: [inner, outer, kind, innerY?, outerY?].
    const side = (s) => {
      const r = w.river;
      let out = [[W, W + 0.7, 'r'], [W + 0.7, W + 3, 'g']];
      if (r && r.side === s) {
        const wy = this.riverY;
        out.push([W + 3, r.from - 1.5, 'g'], [r.from - 1.5, r.from, 'sand', undefined, wy], [r.from, r.to, 'water', wy, wy],
          [r.to, r.to + 1.5, 'sand', wy, undefined], [r.to + 1.5, 60, 'g']);
      } else out.push([W + 3, 26, 'g'], [26, 60, 'g']);
      out.push([60, w.farOut ?? 140, 'far']);
      // Mirror to the left (negative offsets), keeping each band's low-to-high order.
      return s > 0 ? out : out.map(([a, b, k, ya, yb]) => [-b, -a, k, yb, ya]);
    };
    // A sea side is built separately below, because its cliff edge moves with the road's height.
    const bands = [...(sea?.side === -1 ? [] : side(-1).reverse()), [-W, W, 'road'], ...(sea?.side === 1 ? [] : side(1))];
    const col = new THREE.Color();
    const { px, py, pz, hd } = this;
    for (let c0 = 0; c0 < this.n - 1; c0 += CHUNK_SEGS) {
      const c1 = Math.min(this.n - 1, c0 + CHUNK_SEGS);
      const maxQuads = (c1 - c0) * (bands.length + 2 + (sea ? 6 : 0));
      const pos = new Float32Array(maxQuads * 18), cols = new Float32Array(maxQuads * 18);
      let v = 0;
      const vert = (i, off, y, c) => {
        off = pullIn(i, off);
        pos[v] = px[i] + Math.cos(hd[i]) * off; pos[v + 1] = py[i] + y; pos[v + 2] = pz[i] + Math.sin(hd[i]) * off;
        cols[v] = c.r; cols[v + 1] = c.g; cols[v + 2] = c.b;
        v += 3;
      };
      const quadV = (i, o0a, o1a, o0b, o1b, y0a, y1a, y0b, y1b, hex) => {
        col.set(hex);
        vert(i, o0a, y0a, col); vert(i, o1a, y1a, col); vert(i + 1, o1b, y1b, col);
        vert(i, o0a, y0a, col); vert(i + 1, o1b, y1b, col); vert(i + 1, o0b, y0b, col);
      };
      const quad = (i, o0, o1, y0a, y1a, y0b, y1b, hex) => quadV(i, o0, o1, o0, o1, y0a, y1a, y0b, y1b, hex);
      // One band on the sea side, from inner to outer offset, kept low-to-high so it faces up.
      const seaBand = (i, inA, outA, inB, outB, yiA, yoA, yiB, yoB, hex) => {
        if (sea.side > 0) quadV(i, inA, outA, inB, outB, yiA, yoA, yiB, yoB, hex);
        else quadV(i, -outA, -inA, -outB, -inB, yoA, yiA, yoB, yiB, hex);
      };
      for (let i = c0; i < c1; i++) {
        const alt = Math.floor(i / 3) % 2;
        for (const [o0, o1, kind, ya, yb] of bands) {
          const hex = kind === 'road' ? w.road[alt] : kind === 'r' ? w.rumble[i % 2]
            : kind === 'water' ? w.river.color[alt] : kind === 'sand' ? w.river.sand : w.ground[alt];
          if (kind === 'far') {
            const inner = o0 < 0 ? o1 : o0;
            const yi = bankHeight(inner, bank);
            const fa = far(i, o0 < 0 ? o0 : o1), fb = far(i + 1, o0 < 0 ? o0 : o1);
            const [y0a, y1a, y0b, y1b] = o0 < 0 ? [fa, yi, fb, yi] : [yi, fa, yi, fb];
            quad(i, o0, o1, y0a, y1a, y0b, y1b, w.ground[1]);
          } else {
            const y0 = ya ?? bankHeight(o0, bank), y1 = yb ?? bankHeight(o1, bank);
            quad(i, o0, o1, y0, y1, y0, y1, hex);
          }
        }
        if (sea) {
          const sa = this.seaY - py[i], sb = this.seaY - py[i + 1], ca = this.cliffAt(i), cb = this.cliffAt(i + 1);
          seaBand(i, W, W + 0.7, W, W + 0.7, 0, 0, 0, 0, w.rumble[i % 2]);
          seaBand(i, W + 0.7, sea.shore, W + 0.7, sea.shore, 0, -0.6, 0, -0.6, w.ground[alt]);
          seaBand(i, sea.shore, ca, sea.shore, cb, -0.6, sa, -0.6, sb, sea.sand);
          seaBand(i, ca, ca + 1.6, cb, cb + 1.6, sa + 0.03, sa + 0.03, sb + 0.03, sb + 0.03, sea.foam);
          seaBand(i, ca + 1.6, sea.far, cb + 1.6, sea.far, sa, sa, sb, sb, sea.color[alt]);
        }
        if (i % 3 === 0) for (const lane of [-W / 3, W / 3]) quad(i, lane - 0.12, lane + 0.12, 0.02, 0.02, 0.02, 0.02, w.line);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos.slice(0, v), 3));
      g.setAttribute('color', new THREE.BufferAttribute(cols.slice(0, v), 3));
      g.computeVertexNormals();
      g.computeBoundingSphere();
      this.group.add(new THREE.Mesh(g, MAT));
    }
  }

  buildProps(rng) {
    const w = this.world;
    const defs = w.props.map((def) => ({ ...def, geo: PROPS[def.m]() }));
    if (w.arch) defs.push({ m: 'arch', geo: PROPS.arch(), every: w.arch.every, center: true, tint: w.arch.tint });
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
        const im = new THREE.InstancedMesh(def.geo, def.glow ? MAT_GLOW : MAT, list.length);
        const crowd = def.m.startsWith('crowd') ? { im, base: [], d: list.map((it) => it.d) } : null;
        list.forEach((it, i) => {
          const h = this.pointAt(it.d, it.off * it.side, pos);
          if (it.onRiver) pos.y += this.riverY;
          else if (it.onSea) pos.y = this.seaY;
          else if (it.off) pos.y += this.groundAt(it.off, it.side, it.d, pos.z) - 0.05 + (it.y || 0);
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
