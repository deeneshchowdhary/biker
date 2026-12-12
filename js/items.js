// Kart Party power-ups: gift boxes, the item roulette, boost pads, honey splats,
// bouncing balls, bubble shields and rainbow power.
import * as THREE from 'three';
import { MAT, MAT_GLOW, MAT_SHINY, giftGeo, honeyGeo, ballGeo, padGeo } from './models.js';
import { ROAD_W as W, clamp, lowerBound } from './util.js';

export const ITEMS = {
  rocket: { icon: '🚀', say: 'Rocket!' },
  honey: { icon: '🍯', say: 'Honey splat!' },
  ball: { icon: '🏀', say: 'Boing ball!' },
  rainbow: { icon: '🌈', say: 'Rainbow power!' },
  shield: { icon: '🛡️', say: 'Bubble shield!' },
  magnet: { icon: '🧲', say: 'Coin magnet!' },
};
export const ITEM_ICONS = Object.values(ITEMS).map((i) => i.icon);

const GIFT_LANES = [-0.75, -0.25, 0.25, 0.75];
const GIFT_COLORS = [[0xff4f8b, 0xffe14d], [0x3a86ff, 0xffffff], [0x2ecc71, 0xff4f8b], [0xb47bff, 0xffe14d]];
const ROLL_TIME = 1.1;
const RAINBOW = [0xff3b30, 0xff9500, 0xffd60a, 0x34c759, 0x2f7cf6, 0xaf52de];
const _v = new THREE.Vector3(), _c = new THREE.Color();

// Racers at the back get the exciting catch-up items; the leader mostly gets traps and shields.
function rollItem(place, count, rng) {
  const f = count > 1 ? (place - 1) / (count - 1) : 0;
  const table = [
    ['rocket', 0.6 + 3 * f], ['rainbow', f > 0.35 ? 0.3 + 2.4 * f : 0], ['ball', 2],
    ['honey', 3 - 2 * f], ['shield', 2 - f], ['magnet', 1.2],
  ];
  let total = 0;
  for (const [, w] of table) total += w;
  let r = rng() * total;
  for (const [id, w] of table) { r -= w; if (r <= 0) return id; }
  return 'ball';
}

export class Items {
  constructor(race, rng) {
    this.race = race;
    this.track = race.track;
    this.rng = rng;
    this.group = new THREE.Group();
    this.gifts = [];
    this.pads = [];
    this.traps = [];
    this.balls = [];
    this.giftGeos = GIFT_COLORS.map(([a, b]) => giftGeo(a, b));
    this.honeyGeo = honeyGeo();
    this.ballGeo = ballGeo();
    this.padGeo = padGeo();
    this.bubbleGeo = new THREE.SphereGeometry(1.35, 18, 12);
    this.generate();
  }

  generate() {
    const L = this.track.length, rng = this.rng;
    // A row of gift boxes right across the road every so often.
    for (let d = 260; d < L - 200; d += 300 + rng() * 120) {
      GIFT_LANES.forEach((x, k) => {
        const m = new THREE.Mesh(this.giftGeos[(k + Math.floor(d)) % this.giftGeos.length], MAT_SHINY);
        const g = { d, x, mesh: m, away: 0 };
        this.place(m, d, x, 1.1);
        this.group.add(m);
        this.gifts.push(g);
      });
    }
    // Boost pads, in between the gift rows.
    for (let d = 420 + rng() * 150; d < L - 150; d += 220 + rng() * 200) {
      if (this.gifts.some((g) => Math.abs(g.d - d) < 30)) continue;
      const x = [-0.6, 0, 0.6][Math.floor(rng() * 3)];
      const m = new THREE.Mesh(this.padGeo, MAT_GLOW);
      this.place(m, d + 2.6, x, 0);
      this.group.add(m);
      this.pads.push({ d, x, mesh: m });
    }
    this.pads.sort((a, b) => a.d - b.d);
  }

  place(m, d, x, y) {
    const h = this.track.pointAt(d, x * W, _v);
    m.position.set(_v.x, _v.y + y, _v.z);
    m.rotation.y = -h;
  }

  // Every racer's place right now, for fair item rolls.
  placeOf(r) {
    let p = 1;
    for (const o of this.race.racers) if (o !== r && o.d > r.d) p++;
    return p;
  }

  update(dt, clock, viewD) {
    const race = this.race;
    for (const g of this.gifts) {
      const rel = g.d - viewD;
      if (g.away > 0) g.away -= dt;
      const vis = rel > -20 && rel < 320 && g.away <= 0;
      g.mesh.visible = vis;
      if (vis) {
        g.mesh.rotation.y += dt * 1.6;
        const h = this.track.heightAt(g.d);
        g.mesh.position.y = h + 1.1 + Math.sin(clock * 3 + g.x * 4) * 0.15;
      }
    }
    for (const p of this.pads) { const rel = p.d - viewD; p.mesh.visible = rel > -20 && rel < 320; }

    // Honey splats fade away after a while.
    for (const t of this.traps) {
      t.life -= dt;
      if (t.life < 1) t.mesh.scale.setScalar(Math.max(0.01, t.life));
    }
    this.removeDead(this.traps);

    // Balls bounce down the road and steer towards the racer ahead of whoever threw them.
    for (const b of this.balls) {
      b.life -= dt;
      b.t += dt;
      if (b.target && (b.target.finished || b.target.d < b.d - 5)) b.target = null;
      if (b.target) b.x += clamp((b.target.x - b.x) * 4, -1.6, 1.6) * dt;
      b.x = clamp(b.x, -1.1, 1.1);
      b.d += b.speed * dt;
      const h = this.track.pointAt(b.d, b.x * W, _v);
      b.mesh.position.set(_v.x, _v.y + 0.5 + Math.abs(Math.sin(b.t * 7)) * 0.9, _v.z);
      b.mesh.rotation.set(b.t * -12, -h, 0);
      for (const r of race.racers) {
        if (r === b.owner && b.t < 0.6) continue;
        if (Math.abs(r.d - b.d) < 1.7 && Math.abs((r.x - b.x) * W) < 1.6 && r.jumpY < 2) {
          b.life = 0;
          if (r.bonked(1.2)) race.onItemHit(r, 'ball', b.owner);
          race.burstAt(r, 22, [0xff7a1a, 0xffffff, 0xffd23f], 5, 1.0);
          break;
        }
      }
    }
    this.removeDead(this.balls);

    // Rivals use their items after a short think.
    for (const r of race.rivals) {
      if (!r.item || race.state !== 'racing') continue;
      r.useT -= dt;
      if (r.useT <= 0) this.use(r);
    }

    // Bubbles and rainbow glow around racers who have them.
    for (const r of race.racers) {
      const on = r.shield > 0 || r.rainbow > 0;
      if (!on && !r.bubble) continue;
      if (!r.bubble) {
        r.bubble = new THREE.Mesh(this.bubbleGeo, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.3, depthWrite: false }));
        r.bubble.position.y = 0.85;
        r.bubble.scale.set(1, 0.85, 1.25);
        r.root.add(r.bubble);
      }
      r.bubble.visible = on;
      if (!on) continue;
      if (r.rainbow > 0) {
        _c.set(RAINBOW[Math.floor(clock * 10) % RAINBOW.length]);
        r.bubble.material.color.copy(_c);
        r.bubble.material.opacity = 0.35;
        if (Math.abs(r.d - viewD) < 60 && Math.random() < dt * 30) race.burstAt(r, 2, RAINBOW, 2, 0.6);
      } else {
        r.bubble.material.color.set(0x9fe3ff);
        // Flicker when the shield is about to run out.
        r.bubble.material.opacity = r.shield < 2 && Math.floor(clock * 8) % 2 ? 0.1 : 0.3;
      }
    }
  }

  removeDead(list) {
    for (let i = list.length - 1; i >= 0; i--) {
      if (list[i].life > 0) continue;
      list[i].mesh.removeFromParent();
      list.splice(i, 1);
    }
  }

  // Gift boxes, boost pads and honey under one racer. Called once per racer per frame.
  collide(r, dt) {
    const race = this.race;
    if (r.rolling > 0) {
      r.rolling -= dt;
      if (r.rolling <= 0) {
        r.item = r.pending;
        r.useT = 1 + this.rng() * 3;
        if (r === race.player) race.onItemReady(r.item);
      }
    }
    // Gifts are sorted by distance, in rows of four.
    for (let i = lowerBound(this.gifts, r.d - 1.5); i < this.gifts.length && this.gifts[i].d < r.d + 1.5; i++) {
      const g = this.gifts[i];
      if (g.away > 0 || Math.abs((g.x - r.x) * W) > 1.5 || r.jumpY > 2.2) continue;
      g.away = 2.5;
      race.burstAt(r, r === race.player ? 24 : 8, [0xff4f8b, 0xffe14d, 0x3a86ff, 0x2ecc71, 0xffffff], 4, 1.1);
      if (!r.item && r.rolling <= 0 && race.state === 'racing') {
        r.pending = rollItem(this.placeOf(r), race.racers.length, this.rng);
        r.rolling = ROLL_TIME;
        if (r === race.player) race.onGift();
      }
    }
    for (let i = lowerBound(this.pads, r.d - 5.2); i < this.pads.length && this.pads[i].d <= r.d; i++) {
      const p = this.pads[i];
      if (r.jumpY < 0.4 && Math.abs((p.x - r.x) * W) < 1.9 && r.boostT < 0.9) {
        r.boostT = Math.max(r.boostT, 1.1);
        if (r === race.player) race.onPad();
      }
    }
    for (const t of this.traps) {
      if (t.life <= 0 || (t.owner === r && t.age(race.clock) < 0.8)) continue;
      if (Math.abs(r.d - t.d) < 1.6 && Math.abs((r.x - t.x) * W) < 1.7 && r.jumpY < 0.4) {
        t.life = 0;
        if (r.bonked(1.0)) race.onItemHit(r, 'honey', t.owner);
        race.burstAt(r, 18, [0xffb31a, 0xffc94a, 0xffffff], 4, 0.4);
      }
    }
  }

  use(r) {
    const race = this.race, id = r.item;
    if (!id || r.spin > 0) return false;
    r.item = null;
    if (id === 'rocket') r.boostT = Math.max(r.boostT, 2.6);
    else if (id === 'rainbow') r.rainbow = 6;
    else if (id === 'shield') r.shield = 14;
    else if (id === 'magnet') r.magnet = 8;
    else if (id === 'honey') {
      const m = new THREE.Mesh(this.honeyGeo, MAT);
      const born = race.clock;
      const t = { d: r.d - 3, x: r.x, mesh: m, life: 30, owner: r, age: (now) => now - born };
      this.place(m, t.d, t.x, 0.02);
      this.group.add(m);
      this.traps.push(t);
    } else if (id === 'ball') {
      let target = null;
      for (const o of race.racers) {
        if (o === r || o.finished || o.d <= r.d + 1 || o.d > r.d + 160) continue;
        if (!target || o.d < target.d) target = o;
      }
      const m = new THREE.Mesh(this.ballGeo, MAT_SHINY);
      this.group.add(m);
      this.balls.push({ d: r.d + 2.5, x: r.x, speed: Math.max(r.speed, 20) + 20, target, owner: r, life: 6, t: 0, mesh: m });
    }
    race.onItemUsed(r, id);
    return true;
  }

  dispose() {
    for (const g of [...this.giftGeos, this.honeyGeo, this.ballGeo, this.padGeo, this.bubbleGeo]) g.dispose();
    for (const r of this.race.racers) if (r.bubble) { r.bubble.material.dispose(); r.bubble.removeFromParent(); r.bubble = null; }
    this.group.removeFromParent();
  }
}
