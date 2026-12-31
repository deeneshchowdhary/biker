// One play session, in any mode.
import * as THREE from 'three';
import { Track } from './road.js';
import { Obstacles } from './obstacles.js';
import { Player } from './player.js';
import { Rival } from './rivals.js';
import { Items, ITEMS } from './items.js';
import { Sports } from './sports.js';
import { audio } from './audio.js';
import { ROAD_W as W, mulberry32, clamp } from './util.js';

const _a = new THREE.Vector3(), _b = new THREE.Vector3();
const RIVAL_COLORS = [0x2f7cf6, 0x34c759, 0xff9500, 0x9b59ff, 0xff6fb5, 0x1fc8c8, 0xffc61a, 0xe8413b];
const RIVAL_HELMETS = [0xffd60a, 0xf5f5f5, 0xff70a6, 0x2ecc71, 0x3a86ff, 0xff9500];
const NOODLES = [0x3cf07a, 0x4fd6ff, 0xffe14d, 0xb47bff, 0xff8a3c, 0xff5fa2];
const RIVAL_BIKES = ['superbike', 'gp', 'hyper', 'classic', 'motocross', 'superbike'];
const RIVAL_KARTS = ['bubble', 'monster', 'rocket', 'zoomer', 'bubble', 'monster', 'rocket'];
const RIVAL_CYCLES = ['road', 'aero', 'road', 'fatty'];
const RIVAL_SNOW = ['skis', 'board', 'skis', 'sled', 'skis'];
const RIVAL_BOATS = ['kayak', 'canoe', 'raft', 'kayak', 'duck'];
const VEHICLE = { kart: 'kart', cycle: 'cycle', ski: 'snow', kayak: 'kayak' };
const DIFF = {
  easy: { rival: 27, top: 31.5, aggro: 0.2, bonkGap: 8, avoid: 0.6 },
  normal: { rival: 30, top: 34.5, aggro: 0.4, bonkGap: 5, avoid: 0.8 },
  hard: { rival: 32.5, top: 37, aggro: 0.6, bonkGap: 3.5, avoid: 0.93 },
};
const PLACE_WORDS = ['Hooray! You came first!', 'Great riding! Second place!', 'Yay! Third place!', 'You finished! Well done!'];

export function makeCfg(mode, s) {
  const D = DIFF[s.difficulty] || DIFF.easy;
  const sunday = mode === 'sunday', battle = mode === 'battle', kart = mode === 'kart', cycle = mode === 'cycle', ski = mode === 'ski', kayak = mode === 'kayak', sport = cycle || ski || kayak;
  const maxSpeed = sunday ? 24 : cycle ? 22 : ski ? 31 : kayak ? 23 : 34;
  const pace = sport ? maxSpeed / 34 : 1; // rivals keep the same pace against you in every sport
  return {
    mode,
    kart,
    cycle, ski, kayak, sport,
    ranked: mode === 'race' || kart || sport,
    difficulty: s.difficulty,
    length: sunday ? 3000 : battle ? 6000 : kart ? 7000 : cycle ? 4600 : ski ? 3600 : kayak ? 4000 : 5000,
    timeLimit: battle ? 90 : 0,
    maxSpeed,
    autoGo: sunday || ski || s.autoGo, // gravity does the work on skis
    assist: sunday || s.assist,
    assistStrength: sunday ? 1.0 : 0.5,
    rivals: sunday ? 2 : kart ? 7 : cycle ? 9 : 5,
    friendly: sunday,
    rivalSpeed: D.rival * pace * (sport ? 1.06 : 1),
    rivalTop: D.top * pace * (sport ? 1.2 : 1),
    band: sport ? 90 : 150, // boosts are frequent here, so rivals catch up faster
    pack: battle,
    bonking: s.bonking && !kart && !sport,
    rivalBonk: s.bonking && !sunday && !kart && !sport,
    aggro: battle ? Math.min(1, D.aggro * 2.2) : D.aggro,
    bonkGap: battle ? D.bonkGap * 0.6 : D.bonkGap,
    avoid: D.avoid,
    reach: sunday ? 1.6 : 1.2,
  };
}

export class Race {
  constructor({ stage, hud, world, worldIndex, mode, settings, look, sticker }) {
    this.stage = stage;
    this.hud = hud;
    this.cfg = makeCfg(mode, settings);
    // Cycling is all about climbs, so every ordinary world gets bigger hills.
    if (this.cfg.cycle && !world.modes) world = { ...world, hills: world.hills * 1.5, rampChance: 0.04 };
    this.world = world;
    this.worldIndex = worldIndex;
    stage.setWorld(world);
    // Scenic worlds stretch every road out so there is more to look at.
    this.track = new Track(world, Math.round(this.cfg.length * (world.lengthScale ?? 1)), 1000 + worldIndex * 77 + (this.cfg.kart ? 5 : 0));
    stage.scene.add(this.track.group);
    const rng = mulberry32((Math.random() * 1e9) | 0);
    this.obs = new Obstacles(this.track, world, mode, rng, { difficulty: settings.difficulty, sticker });
    this.obs.onStomp = (o) => {
      if (Math.abs(o.d - this.player.d) < 70) { audio.stomp(); this.shake = Math.max(this.shake, 0.25); }
    };
    stage.scene.add(this.obs.group);

    const vehicle = VEHICLE[mode] || 'bike';
    this.player = new Player({ ...look, vehicle, noodle: 0xff5fa2 });
    const colors = RIVAL_COLORS.filter((c) => c !== look.color);
    this.rivals = [];
    for (let i = 0; i < this.cfg.rivals; i++) {
      const r = new Rival({
        vehicle, cycle: RIVAL_CYCLES[i % RIVAL_CYCLES.length], snow: RIVAL_SNOW[i % RIVAL_SNOW.length], kayak: RIVAL_BOATS[i % RIVAL_BOATS.length], kart: RIVAL_KARTS[i % RIVAL_KARTS.length], bike: RIVAL_BIKES[i % RIVAL_BIKES.length], color: colors[i % colors.length], helmet: RIVAL_HELMETS[i % RIVAL_HELMETS.length],
        jersey: colors[(i + 3) % colors.length], noodle: NOODLES[i % NOODLES.length], pet: 'none',
      }, 0.95 + rng() * 0.09, rng);
      if (this.cfg.friendly) { r.d = -3 - i * 3; r.x = i % 2 ? 0.55 : -0.55; }
      else { r.d = 6 + Math.floor(i / 2) * 6; r.x = i % 2 ? 0.5 : -0.5; if (i === 4 && this.cfg.rivals === 5) r.x = 0; }
      this.rivals.push(r);
    }
    this.racers = [this.player, ...this.rivals];
    this.items = this.cfg.kart ? new Items(this, rng) : null;
    if (this.items) stage.scene.add(this.items.group);
    this.sports = this.cfg.sport ? new Sports(this, rng) : null;
    if (this.sports) stage.scene.add(this.sports.group);
    this.score = 0; // slalom gates or sprint points
    for (const r of this.racers) {
      r.bike.beam.visible = !!world.night && !this.cfg.ski && !this.cfg.kayak;
      stage.scene.add(r.root);
      r.updateModel(this.track, 0);
    }

    // Racers, hazards, gates and power-ups cast real shadows (the ground and road receive them).
    for (const g of [...this.racers.map((r) => r.root), this.obs.group, this.sports?.group, this.items?.group]) {
      g?.traverse((o) => { if (o.isMesh && !o.material.transparent) o.castShadow = true; });
    }

    this.state = 'countdown';
    this.countT = 3.999;
    this.lastCount = 4;
    this.time = 0;
    this.clock = 0;
    this.coins = 0; this.stars = 0; this.bonks = 0; this.itemHits = 0; this.stickerFound = false;
    this.finishCount = 0;
    this.endT = 0;
    this.lastPlayerBonked = -99;
    this.lastBump = 0;
    this.shake = 0;
    this.camReady = false;
    this.lookAt = new THREE.Vector3();
    this.done = false;
    this.onDone = null;
    this.onPause = null;
    hud.start(this);
    this.updateCamera(0);
  }

  update(dt, inp) {
    const P = this.player, cfg = this.cfg;
    this.clock += dt;
    if (inp.pressed('pause')) { this.onPause?.(); return; }
    if (inp.pressed('horn')) audio.horn(P.look.horn);

    if (this.state === 'countdown') {
      this.countT -= dt;
      const n = Math.ceil(this.countT);
      if (n !== this.lastCount) {
        this.lastCount = n;
        if (n > 0) {
          this.hud.countdown(String(n));
          audio.beep(false);
          audio.speak(['One', 'Two', 'Three'][n - 1]);
          if (!cfg.sport) audio.engineStart(cfg.kart ? 'kart' : 'bike');
          audio.engineBlip();
        } else { this.state = 'racing'; this.hud.countdown('GO!'); audio.beep(true); audio.speak('Go!'); audio.engineBlip(); }
      }
    } else if (this.state === 'racing') {
      this.time += dt;
      if (inp.pressed('boost')) { if (P.tryBoost()) { audio.boost(); this.hud.toast('⚡'); } else audio.denied(); }
      if (cfg.bonking && (inp.pressed('bonkL') || inp.pressed('bonkR'))) this.playerBonk(inp.pressed('bonkL') ? -1 : 1);
      if (this.items && (inp.pressed('item') || inp.pressed('bonkL') || inp.pressed('bonkR'))) {
        if (!this.items.use(P) && !P.rolling) audio.denied();
      }
      if (cfg.mode !== 'sunday') P.boostMeter = Math.min(1, P.boostMeter + dt * 0.025);
      if (cfg.timeLimit && this.time >= cfg.timeLimit) this.endSession();
    }

    if (this.state !== 'countdown') {
      P.control(dt, inp, this);
      for (const r of this.rivals) r.control(dt, this);
      for (const r of this.racers) this.stepRacer(r, dt);
      this.bikeBumps();
      if (cfg.rivalBonk && this.state === 'racing') this.rivalBonks(dt);
      this.checkFinish();
    }
    this.obs.update(dt, this.clock, P.d);
    if (this.items) { this.items.update(dt, this.clock, P.d); this.kartFx(dt); }
    if (this.sports) {
      this.sports.update(dt, this.clock, P.d);
      if (cfg.ski) this.snowSpray(dt);
      if (cfg.kayak) this.paddleSplash(dt);
      const pace = Math.min(1, P.speed / (cfg.maxSpeed * 1.4));
      audio.wind(pace, cfg.ski ? Math.min(1, Math.abs(P.vx)) * pace : 0);
      if (cfg.cycle && !P.throttle) audio.freewheel(P.speed, dt);
    }
    // Soft blob shadows stand in for real ones once shadows are off on a slower iPad.
    const blobs = !this.stage.shadows;
    for (const r of this.racers) { r.updateModel(this.track, dt); r.bike.shadow.visible = blobs; }
    for (const g of this.track.grassMeshes) g.visible = !blobs;
    this.exhaustSmoke(dt);
    audio.crowd(this.track.animateCrowds(this.clock, P.d));
    this.passBys();
    this.stage.confetti.update(dt);
    this.stage.sparks.update(dt);
    this.stage.smoke.update(dt);
    this.updateCamera(dt);
    this.hud.update(this);
    audio.engineSet(P.speed, !!P.throttle, P.boostT > 0, dt);
    if (this.state === 'finished') {
      this.endT += dt;
      if (this.endT > 3 && !this.done) { this.done = true; this.onDone?.(this.results()); }
    }
  }

  // Puffs from the silencer once a bike is going fast, and lots while boosting.
  exhaustSmoke(dt) {
    const P = this.player;
    for (const r of this.racers) {
      if (Math.abs(r.d - P.d) > 45 || !r.bike.exhausts.length) continue;
      const rate = Math.max(0, r.speed / this.cfg.maxSpeed - 0.6) * 60 + (r.boostT > 0 ? 35 : 0);
      r.smokeAcc = (r.smokeAcc || 0) + rate * dt;
      if (r.smokeAcc < 1) continue;
      r.root.updateMatrixWorld(true);
      for (; r.smokeAcc >= 1; r.smokeAcc--) {
        for (const ex of r.bike.exhausts) this.stage.smoke.puff(ex.getWorldPosition(_a));
      }
    }
  }

  // A whoosh when a rival zips past close by.
  passBys() {
    const P = this.player;
    for (const r of this.rivals) {
      const rel = r.d - P.d;
      if (r.prevRel !== undefined && Math.sign(rel) !== Math.sign(r.prevRel) && Math.abs((r.x - P.x) * W) < 4 && Math.abs(r.speed - P.speed) > 2) {
        audio.passBy();
      }
      r.prevRel = rel;
    }
  }

  stepRacer(r, dt) {
    const P = this.player;
    r.tick(dt);
    r.d += r.speed * dt;
    if (this.sports && this.state === 'racing') this.sports.cross(r);
    r.puddle = null;
    this.obs.collide(r, this);
    if (this.items) this.items.collide(r, dt);
    if (r.puddle !== r.prevPuddle) {
      if (r.puddle) {
        r.slipDir = Math.random() < 0.5 ? -1 : 1;
        if (r === P) {
          audio.splash();
          this.burstAt(r, 14, [this.world.puddle.color, 0xffffff], 4);
        }
      }
      r.prevPuddle = r.puddle;
    }
    const ev = r.vertical(dt);
    // Karts and skiers do a spin off every ramp and land with a little boost.
    const tricks = this.cfg.kart || this.cfg.ski || this.cfg.kayak;
    if (tricks && ev === 'launch') r.trick = 0.7;
    if (tricks && ev === 'land') {
      r.boostT = Math.max(r.boostT, 0.8);
      if (r === P) this.hud.toast('🤸 Wheee!');
    }
    if (r === P) {
      if (ev === 'launch') audio.jump();
      if (ev === 'land') {
        if (this.cfg.kayak) { audio.splash(); this.burstAt(r, 26, [0xffffff, 0xbfe9ff, 0x7fd0ff], 5, 0.3); } else audio.land();
        this.shake = Math.max(this.shake, 0.15);
      }
      this.obs.pickups(r, this, r.magnet > 0 ? 6 : this.cfg.reach);
    }
  }

  onHazard(r, o) {
    if (o.move !== 'stomp') this.obs.knock(o, r);
    const hurt = r.hitObstacle();
    if (r === this.player) {
      audio.bump();
      this.burstAt(r, 18, [o.color, 0xffffff, 0xffd23f], 5);
      if (hurt) this.shake = 0.35;
    }
  }

  onPickup(type, item) {
    const P = this.player;
    if (type === 'coin') { this.coins++; audio.coin(); this.burstAt(P, 5, [0xffd23f, 0xfff1a8], 3, item.y); }
    if (type === 'star') {
      this.stars++;
      P.boostMeter = Math.min(1, P.boostMeter + 1 / 3);
      audio.star();
      this.hud.toast('⭐');
      this.burstAt(P, 16, [0xffe14d, 0xffffff], 4, item.y);
    }
    if (type === 'sticker') {
      this.stickerFound = true;
      audio.sticker();
      audio.speak('You found a sticker!');
      this.hud.toast('🌟 Sticker! 🌟');
      this.burstAt(P, 50, undefined, 7, 1.6);
    }
  }

  // ---- Pedal Tour, Ski Race and Kayak Race
  onGate(combo) {
    const P = this.player;
    this.score++;
    this.coins++;
    P.boostMeter = Math.min(1, P.boostMeter + 0.1);
    audio.gate(combo);
    this.burstAt(P, 10, [0xe63946, 0x2f7cf6, 0xffffff], 4, 1.2);
    if (combo % 5 === 0) {
      P.boostT = Math.max(P.boostT, 1.5);
      audio.boost();
      this.hud.toast(`🔥 ${combo} in a row!`);
    } else this.hud.toast(`🚩 ${combo}`);
  }

  onBanner(kind, place, points) {
    const icon = kind === 'summit' ? '⛰️' : '🟢';
    if (!points) { this.hud.toast(icon); return; }
    this.score += points;
    this.coins += points;
    audio.star();
    this.burstAt(this.player, 40, undefined, 6, 1.5);
    this.hud.toast(`${icon} +${points}`);
    if (place === 1) audio.speak(kind === 'summit' ? 'King of the mountain!' : 'You won the sprint!');
  }

  onSlip() {
    if (this.clock - (this.lastSlip ?? -99) < 6) return;
    this.lastSlip = this.clock;
    audio.whoosh();
    this.hud.toast('💨 Slipstream!');
  }

  // Skis throw up snow, most of all in a hard turn.
  snowSpray(dt) {
    for (const r of this.racers) {
      if (Math.abs(r.d - this.player.d) > 50 || r.jumpY > 0.1) continue;
      r.smokeAcc = (r.smokeAcc || 0) + dt * Math.min(1, r.speed / 12) * (6 + Math.abs(r.vx) * 28);
      for (; r.smokeAcc >= 1; r.smokeAcc--) {
        this.track.pointAt(r.d - 0.8, r.x * W + (Math.random() - 0.5) * 0.5, _a);
        _a.y += 0.1;
        this.stage.smoke.puff(_a);
      }
    }
  }

  // A little wake behind every boat, and a splash each time a paddle blade dips.
  paddleSplash(dt) {
    const P = this.player;
    for (const r of this.racers) {
      if (Math.abs(r.d - P.d) > 50 || r.jumpY > 0.1) continue;
      r.smokeAcc = (r.smokeAcc || 0) + dt * Math.min(1, r.speed / 10) * (4 + Math.abs(r.vx) * 10);
      for (; r.smokeAcc >= 1; r.smokeAcc--) {
        this.track.pointAt(r.d - 1.6, r.x * W + (Math.random() - 0.5) * 0.8, _a);
        _a.y += 0.05;
        this.stage.smoke.puff(_a);
      }
      const b = r.bike;
      if (b.strokes !== r.lastStroke) {
        r.lastStroke = b.strokes;
        this.track.pointAt(r.d + 0.3, r.x * W + b.strokeSide * 1.2, _a);
        _a.y += 0.1;
        this.stage.sparks.burst(_a, 5, [0xffffff, 0xbfe9ff], 2);
        if (r === P) audio.paddle();
      }
    }
  }

  // ---- Kart Party
  onGift() { audio.gift(); }

  onItemReady(id) {
    audio.itemReady();
    this.hud.toast(ITEMS[id].icon);
  }

  onPad() {
    if (this.clock - (this.lastPad || 0) < 0.5) return;
    this.lastPad = this.clock;
    audio.zoom();
    this.hud.toast('⏩');
  }

  onItemUsed(r, id) {
    const P = this.player, near = Math.abs(r.d - P.d) < 60;
    if (r === P) {
      audio.speak(ITEMS[id].say);
      if (id === 'rocket') { audio.boost(); this.burstAt(P, 30, [0xff8a00, 0xffe14d, 0xffffff], 5, 0.6); }
      else if (id === 'rainbow') { audio.star(); audio.boost(); }
      else if (id === 'shield') audio.bubble();
      else if (id === 'magnet') audio.star();
      else if (id === 'honey') audio.splat();
      else if (id === 'ball') audio.boingThrow();
    } else if (near) {
      if (id === 'ball') audio.boingThrow();
      if (id === 'rocket') audio.boost();
    }
  }

  onItemHit(r, kind, by) {
    const P = this.player;
    if (r === P) {
      audio.boing();
      this.shake = 0.3;
      this.hud.toast(kind === 'honey' ? '🍯 Sticky!' : '🏀 Boing!');
    } else if (by === P) {
      audio.bonk();
      this.hud.toast(kind === 'honey' ? '🍯 Splat!' : '🎯 Got one!');
      this.coins += 2;
      this.itemHits++;
    } else if (Math.abs(r.d - P.d) < 60) audio.splat();
  }

  // Drift sparks, mini-turbos and popping shields.
  kartFx(dt) {
    const P = this.player;
    if (P.driftT > 0.15) {
      const hot = P.driftT > 1.6, ready = P.driftT > 0.7;
      const colors = hot ? [0xff8a00, 0xffd23f] : ready ? [0x4fc3ff, 0xffffff] : [0xdddddd];
      this.sparkAcc = (this.sparkAcc || 0) + dt * (ready ? 40 : 16);
      for (; this.sparkAcc >= 1; this.sparkAcc--) {
        const side = Math.random() < 0.5 ? -0.62 : 0.62;
        this.track.pointAt(P.d - 0.7, (P.x * W) + side, _a);
        _a.y += 0.1;
        this.stage.sparks.burst(_a, 2, colors, 2);
      }
    }
    audio.squeal(P.driftT > 0.15 ? Math.min(1, P.driftT) : 0);
    if (P.miniTurbo) {
      audio.zoom();
      this.hud.toast(P.miniTurbo === 2 ? '🔥 Super turbo!' : '💨 Turbo!');
    }
    for (const r of this.racers) {
      if (!r.popped) continue;
      r.popped = false;
      if (Math.abs(r.d - P.d) < 60) { audio.pop(0.25); this.burstAt(r, 20, [0x9fe3ff, 0xffffff], 4, 1); }
      if (r === P) this.hud.toast('🛡️ Pop!');
    }
  }

  playerBonk(side) {
    const P = this.player;
    if (P.swing > 0 || P.spin > 0 || P.bonkCd > 0) return;
    let best = null, bestScore = 1e9;
    for (const r of this.rivals) {
      const dd = r.d - P.d, lat = (r.x - P.x) * W;
      if (Math.abs(dd) < 4.2 && Math.abs(lat) < 3.6 && r.spin <= 0 && Math.abs(r.jumpY - P.jumpY) < 1.5) {
        const score = Math.abs(dd) + Math.abs(lat) * 0.5;
        if (score < bestScore) { bestScore = score; best = r; }
      }
    }
    // Kids don't need to pick the right side: aim at whoever is in reach.
    P.startSwing(best ? Math.sign(best.x - P.x) || side : side);
    P.bonkCd = 0.55;
    audio.whoosh();
    if (best && best.bonked(1.5)) {
      this.bonks++;
      audio.bonk();
      this.burstAt(best, 40, undefined, 6, 1.4);
      this.hud.toast('💥 BONK!');
      if (this.cfg.mode === 'battle') this.coins += 2;
    }
  }

  rivalBonks(dt) {
    const P = this.player, cfg = this.cfg;
    for (const r of this.rivals) {
      if (r.bonkCd > 0 || r.spin > 0) continue;
      // Rivals bonk each other now and then, which is fun to watch.
      for (const o of this.rivals) {
        if (o === r || o.spin > 0 || Math.abs(o.d - r.d) > 2.5 || Math.abs(o.x - r.x) * W > 2.6) continue;
        if (Math.random() < dt * 0.3) {
          r.startSwing(Math.sign(o.x - r.x) || 1);
          r.bonkCd = 4;
          if (o.bonked(1.2) && Math.abs(o.d - P.d) < 60) { audio.bonk(); this.burstAt(o, 25, undefined, 5, 1.4); }
        }
      }
      const dd = r.d - P.d, lat = (P.x - r.x) * W;
      if (Math.abs(dd) < 2.6 && Math.abs(lat) < 2.8 && this.time - this.lastPlayerBonked > cfg.bonkGap && P.spin <= 0 && P.grace <= 0 && Math.random() < dt * 2) {
        r.startSwing(Math.sign(lat) || 1);
        r.bonkCd = 4;
        if (P.bonked(0.8)) {
          this.lastPlayerBonked = this.time;
          audio.boing();
          this.burstAt(P, 30, undefined, 5, 1.4);
          this.shake = 0.3;
        }
      }
    }
  }

  // Gentle shoves so bikes never pass through each other.
  bikeBumps() {
    const all = this.racers, kart = this.cfg.kart, boat = this.cfg.kayak;
    const len = kart ? 2.2 : boat ? 2.8 : 1.9, wid = kart ? 1.5 : boat ? 1.1 : 0.95;
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i], b = all[j];
      if (Math.abs(a.d - b.d) > len || Math.abs(a.jumpY - b.jumpY) > 1) continue;
      const lat = (a.x - b.x) * W;
      if (Math.abs(lat) > wid) continue;
      // Rainbow power sends anyone you touch spinning.
      for (const [p, q] of [[a, b], [b, a]]) {
        if (p.rainbow > 0 && q.rainbow <= 0 && q.bonked(1.1)) {
          this.burstAt(q, 30, undefined, 5, 1.2);
          if (p === this.player) { audio.bonk(); this.coins += 2; this.itemHits++; } else if (q === this.player) { audio.boing(); this.shake = 0.3; }
        }
      }
      const push = ((wid - Math.abs(lat)) / W) * 0.5 * (Math.sign(lat) || 1);
      a.x += push; b.x -= push;
      if ((a === this.player || b === this.player) && this.clock - this.lastBump > 0.6) { this.lastBump = this.clock; audio.land(); }
    }
  }

  checkFinish() {
    if (this.cfg.timeLimit) return;
    for (const r of this.racers) {
      if (r.finished || r.d < this.track.length) continue;
      r.finished = true;
      r.finishOrder = ++this.finishCount;
      if (r === this.player) this.endSession();
    }
  }

  endSession() {
    if (this.state === 'finished') return;
    this.state = 'finished';
    const mode = this.cfg.mode;
    audio.fanfare();
    this.burstAt(this.player, 120, undefined, 9, 2);
    if (this.cfg.ranked) {
      const place = this.currentPlace();
      this.hud.countdown(['🥇', '🥈', '🥉'][place - 1] || '🏁');
      audio.speak(PLACE_WORDS[Math.min(place, 4) - 1]);
    } else if (mode === 'battle') {
      this.hud.countdown('💥');
      audio.speak(`Time's up! You bonked ${this.bonks} times!`);
    } else {
      this.hud.countdown('🌈');
      audio.speak('You did it! What a lovely ride!');
    }
  }

  currentPlace() {
    const P = this.player;
    if (P.finished) return P.finishOrder;
    let place = 1;
    for (const r of this.rivals) if (r.finished || r.d > P.d) place++;
    return place;
  }

  results() {
    return {
      mode: this.cfg.mode, worldIndex: this.worldIndex, place: this.cfg.ranked ? this.currentPlace() : 0,
      time: this.time, coins: this.coins, stars: this.stars, bonks: this.bonks, stickerFound: this.stickerFound, score: this.score, itemHits: this.itemHits,
    };
  }

  burstAt(r, count, colors, power, up = 1.2) {
    this.track.pointAt(r.d, r.x * W, _a);
    _a.y += up + r.jumpY;
    this.stage.confetti.burst(_a, count, colors, power);
  }

  updateCamera(dt) {
    const P = this.player, cam = this.stage.camera;
    const low = this.cfg.kart ? 0.75 : 1;
    const back = 6.5 + P.speed * 0.04, up = (2.6 + P.speed * 0.02) * low + (this.cfg.ski ? 0.5 : 0);
    this.track.pointAt(P.d - back, P.x * W * 0.8, _a);
    _a.y += up + P.jumpY * 0.6;
    this.track.pointAt(P.d + 10, P.x * W * 0.6, _b);
    _b.y += 1.0 + P.jumpY * 0.8;
    if (!this.camReady) { cam.position.copy(_a); this.lookAt.copy(_b); this.camReady = true; }
    else { cam.position.lerp(_a, 1 - Math.exp(-dt * 8)); this.lookAt.lerp(_b, 1 - Math.exp(-dt * 10)); }
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt);
      const s = this.shake * 0.6;
      cam.position.x += (Math.random() - 0.5) * s; cam.position.y += (Math.random() - 0.5) * s;
    }
    cam.lookAt(this.lookAt);
    this.stage.follow(P.root.position, dt);
    cam.rotateZ(-clamp(this.track.curvAt(P.d + 15) * P.speed * 0.25, -0.1, 0.1));
    const fov = 62 + P.speed * 0.22 + (P.boostT > 0 ? 8 : 0);
    if (Math.abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 4 || 1); cam.updateProjectionMatrix(); }
    const drop = this.track.drop, ground = this.stage.ground;
    ground.position.set(cam.position.x, this.track.groundY + drop * cam.position.z - (drop ? 0.4 : 0), cam.position.z);
    ground.rotation.x = -Math.PI / 2 - Math.atan(drop);
  }

  dispose() {
    audio.engineStop();
    audio.squeal(0);
    if (this.items) this.items.dispose();
    if (this.sports) this.sports.dispose();
    for (const r of this.racers) r.dispose();
    this.track.dispose();
    this.obs.dispose();
  }
}
