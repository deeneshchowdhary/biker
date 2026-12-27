// Pedal Tour, Ski Race and Kayak Race extras: slalom gates, sprint and summit banners,
// slipstreaming and the crown over the race leader.
import * as THREE from 'three';
import { MAT, MAT_SHINY, gateGeo, hangGateGeo, bannerGeo, crownGeo } from './models.js';
import { ROAD_W as W } from './util.js';

const GATE_W = 1.9; // half the gap between the flags
const GATE_REACH = GATE_W + 0.3; // a little kinder than it looks
const POINTS = [5, 3, 1];
const _v = new THREE.Vector3();

export class Sports {
  constructor(race, rng) {
    this.race = race;
    this.track = race.track;
    this.rng = rng;
    this.group = new THREE.Group();
    this.marks = []; // gates or banners, in road order
    this.combo = 0;
    this.slip = 0;
    if (race.cfg.ski || race.cfg.kayak) this.addGates();
    else this.addBanners();
    this.crown = new THREE.Mesh(crownGeo(), MAT_SHINY);
    this.group.add(this.crown);
  }

  add(d, x, geo, kind) {
    const mesh = new THREE.Mesh(geo, MAT);
    const h = this.track.pointAt(d, x * W, mesh.position);
    mesh.rotation.y = -h;
    this.group.add(mesh);
    this.marks.push({ d, x, kind, mesh, crossed: 0 });
  }

  addGates() {
    const colors = [0xe63946, 0x2f7cf6], cache = new Map();
    // Kayak gates hang from a wire across the river, so each sideways position needs its own model.
    const geoFor = (k, x) => {
      if (!this.race.cfg.kayak) x = 0;
      const key = k % 2 + ':' + x;
      if (!cache.has(key)) cache.set(key, this.race.cfg.kayak ? hangGateGeo(colors[k % 2], GATE_W, x * W) : gateGeo(colors[k % 2], GATE_W));
      return cache.get(key);
    };
    const busy = (d) => this.race.obs.items.some((o) => Math.abs(o.d - d) < 16);
    let x = 0, k = 0;
    for (let d = 150; d < this.track.length - 120; d += 75 + this.rng() * 30) {
      let at = d;
      while (busy(at) && at < d + 60) at += 6;
      // Swing from side to side, sometimes through the middle.
      x = x > 0.1 ? -0.5 : x < -0.1 ? (this.rng() < 0.3 ? 0 : 0.5) : this.rng() < 0.5 ? -0.5 : 0.5;
      this.add(at, x, geoFor(k++, x), 'gate');
      d = at;
    }
  }

  addBanners() {
    const L = this.track.length, summits = [];
    for (let d = 350; d < L - 250; d += 10) {
      const h = this.track.heightAt(d);
      let top = true;
      for (let o = 10; o <= 120 && top; o += 10) top = h > this.track.heightAt(d - o) && h >= this.track.heightAt(d + o);
      if (top && h - this.track.heightAt(d - 150) > 4) summits.push(d);
    }
    const orange = bannerGeo(0xff6a1f), green = bannerGeo(0x22a95b);
    const all = summits.map((d) => [d, orange, 'summit']);
    for (const f of [0.22, 0.5, 0.76]) if (!summits.some((d) => Math.abs(d - L * f) < 200)) all.push([L * f, green, 'sprint']);
    all.sort((a, b) => a[0] - b[0]);
    for (const [d, geo, kind] of all) this.add(d, 0, geo, kind);
    for (const g of [orange, green]) if (!all.some((a) => a[1] === g)) g.dispose();
  }

  // Called after a racer moves: did they go past the next gate or banner?
  cross(r) {
    r.mark = r.mark || 0;
    while (r.mark < this.marks.length && this.marks[r.mark].d <= r.d) {
      const m = this.marks[r.mark++], isPlayer = r === this.race.player;
      if (m.kind === 'gate') {
        if (isPlayer) {
          const hit = Math.abs((r.x - m.x) * W) < GATE_REACH;
          this.combo = hit ? this.combo + 1 : 0;
          if (hit) this.race.onGate(this.combo);
        } else {
          const next = this.marks[r.mark];
          if (next && this.rng() < 0.6) { r.targetX = next.x + (this.rng() - 0.5) * 0.3; r.laneT = 3.5; }
        }
      } else {
        const place = ++m.crossed;
        if (isPlayer) this.race.onBanner(m.kind, place, POINTS[place - 1] || 0);
      }
    }
  }

  // Tucking in close behind another cyclist saves energy and adds a little speed.
  draft(dt) {
    const P = this.race.player;
    const behind = P.speed > 8 && this.race.rivals.some((r) => {
      const gap = r.d - P.d;
      return gap > 1.2 && gap < 11 && Math.abs((r.x - P.x) * W) < 1.4;
    });
    const was = this.slip;
    this.slip = behind ? Math.min(2, this.slip + dt) : Math.max(0, this.slip - dt * 3);
    P.slip = this.slip > 0.4;
    if (P.slip) P.boostMeter = Math.min(1, P.boostMeter + dt * 0.1);
    if (was <= 0.4 && P.slip) this.race.onSlip();
  }

  update(dt, clock, viewD) {
    for (const m of this.marks) m.mesh.visible = m.d > viewD - 20 && m.d < viewD + 340;
    if (this.race.cfg.cycle && this.race.state === 'racing') this.draft(dt);
    let lead = this.race.racers[0];
    for (const r of this.race.racers) if (r.finishOrder === 1 || (lead.finishOrder !== 1 && r.d > lead.d)) lead = r;
    this.track.pointAt(lead.d, lead.x * W, _v);
    this.crown.position.set(_v.x, _v.y + lead.jumpY + 2.1 + Math.sin(clock * 4) * 0.08, _v.z);
    this.crown.rotation.y = clock * 2;
  }

  dispose() {
    this.crown.geometry.dispose();
    for (const g of new Set(this.marks.map((m) => m.mesh.geometry))) g.dispose();
    this.group.removeFromParent();
  }
}
