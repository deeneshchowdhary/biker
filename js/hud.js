// Place, timer, coins, stars, bonks, boost pips, speedometer and the progress bar.
import { audio } from './audio.js';
import { ITEMS, ITEM_ICONS } from './items.js';

const $ = (id) => document.getElementById(id);
// [km/h at the end of the dial, game speed (m/s) to a racing-feel km/h]
const DIAL = { motor: [320, 6.5], cycle: [120, 2.3], ski: [200, 3.6], kayak: [40, 0.9] };
export const SCORE_ICON = { cycle: '⛰️', ski: '🚩', kayak: '🚩' };
export const PLACE_ICON = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];
const ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th'];
const hex = (n) => '#' + n.toString(16).padStart(6, '0');

export function fmtTime(t) {
  const s = Math.max(0, Math.floor(t));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export class Hud {
  constructor() {
    this.root = $('hud');
    this.controls = $('controls');
    this.el = { place: $('hud-place'), time: $('hud-time'), coins: $('hud-coins'), stars: $('hud-stars'), bonks: $('hud-bonks') };
    this.bar = document.querySelector('#hud-progress .bar');
    this.countEl = $('countdown');
    this.toastEl = $('toast');
    this.pips = [...document.querySelectorAll('#boost-pips i')];
    this.boostBtn = document.querySelector('.ctl.boost');
    this.itemBtns = [...document.querySelectorAll('.itembtn')];
    this.itemIcons = this.itemBtns.map((b) => b.querySelector('.item-ico'));
    this.cache = {};
    this.dots = [];
    this.speedo = { root: $('speedo'), fill: $('speedo-fill'), needle: $('speedo-needle'), val: $('speedo-val'), gear: $('speedo-gear') };
    // Tick marks every 40 km/h around the 270° dial.
    const ticks = $('speedo-ticks');
    for (let k = 0; k <= 8; k++) {
      const a = ((135 + (k / 8) * 270) * Math.PI) / 180;
      const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      l.setAttribute('x1', 60 + Math.cos(a) * 31); l.setAttribute('y1', 60 + Math.sin(a) * 31);
      l.setAttribute('x2', 60 + Math.cos(a) * 37); l.setAttribute('y2', 60 + Math.sin(a) * 37);
      l.setAttribute('stroke', '#fff'); l.setAttribute('stroke-width', '2.5'); l.setAttribute('stroke-linecap', 'round');
      ticks.appendChild(l);
    }
  }

  set(key, text) {
    if (this.cache[key] === text) return;
    this.cache[key] = text;
    this.el[key].textContent = text;
  }

  start(race) {
    const mode = race.cfg.mode;
    this.cache = {};
    this.el.place.classList.toggle('hidden', !race.cfg.ranked);
    this.el.time.classList.toggle('hidden', mode === 'sunday');
    this.el.bonks.classList.toggle('hidden', !race.cfg.sport && (mode !== 'battle' || !race.cfg.bonking));
    this.el.stars.classList.toggle('hidden', mode === 'battle');
    $('hud-progress').classList.toggle('hidden', mode === 'battle');
    this.dots.forEach((d) => d.remove());
    this.dots = race.racers.map((r, i) => {
      const d = document.createElement('div');
      d.className = 'dot' + (i === 0 ? ' me' : '');
      d.style.background = hex(r.look.helmet);
      this.bar.appendChild(d);
      return d;
    });
    this.countEl.className = '';
    this.toastEl.className = '';
  }

  show() { this.root.classList.remove('hidden'); this.controls.classList.remove('hidden'); }
  hide() { this.root.classList.add('hidden'); this.controls.classList.add('hidden'); }

  update(race) {
    const p = race.player, cfg = race.cfg;
    if (cfg.ranked) {
      const place = race.currentPlace();
      this.set('place', `${PLACE_ICON[place - 1]} ${ORD[place - 1]}`);
    }
    if (cfg.mode === 'battle') this.set('time', `⏱ ${fmtTime(cfg.timeLimit - race.time + 0.99)}`);
    else this.set('time', `⏱ ${fmtTime(race.time)}`);
    this.set('coins', `🪙 ${race.coins}`);
    this.set('stars', `⭐ ${race.stars}`);
    this.set('bonks', cfg.sport ? `${SCORE_ICON[cfg.mode]} ${race.score}` : `💥 ${race.bonks}`);
    const [dialMax, scale] = DIAL[cfg.mode] || DIAL.motor;
    const kmh = Math.round(p.speed * scale), frac = Math.min(1, kmh / dialMax);
    if (this.cache.kmh !== kmh) {
      this.cache.kmh = kmh;
      const s = this.speedo;
      s.val.textContent = kmh;
      s.needle.setAttribute('transform', `rotate(${(225 + frac * 270).toFixed(1)} 60 60)`);
      s.fill.setAttribute('stroke-dasharray', `${(frac * 207.3).toFixed(1)} 276.5`);
      s.fill.setAttribute('stroke', frac > 0.85 ? '#ff3b30' : '#ffd23f');
      s.root.classList.toggle('redline', frac > 0.85);
    }
    const gear = p.speed < 1 ? 'N' : String((audio.eng?.gear ?? 0) + 1);
    if (this.cache.gear !== gear) { this.cache.gear = gear; this.speedo.gear.textContent = gear; }
    const L = race.track.length;
    race.racers.forEach((r, i) => { this.dots[i].style.left = `${Math.min(100, Math.max(0, (r.d / L) * 100))}%`; });
    if (cfg.kart) this.updateItem(p, race.clock);
    const m = Math.round(p.boostMeter * 30);
    if (this.cache.boost !== m) {
      this.cache.boost = m;
      this.pips.forEach((el, i) => el.classList.toggle('on', p.boostMeter >= (i + 1) / 3 - 0.001));
      this.boostBtn.classList.toggle('ready', p.boostMeter >= 0.33);
    }
  }

  // The item button: a spinning roulette after a gift box, then the item itself.
  updateItem(p, clock) {
    let icon = '🎁', state = 'empty';
    if (p.rolling > 0) {
      const k = Math.floor(clock * 14);
      icon = ITEM_ICONS[k % ITEM_ICONS.length];
      state = 'rolling';
      if (k !== this.lastRollTick) { this.lastRollTick = k; audio.tick(); }
    } else if (p.item) { icon = ITEMS[p.item].icon; state = 'ready'; }
    if (this.cache.item === icon + state) return;
    this.cache.item = icon + state;
    this.itemIcons.forEach((el) => { el.textContent = icon; });
    this.itemBtns.forEach((b) => { b.dataset.state = state; });
  }

  countdown(text) {
    const el = this.countEl;
    el.textContent = text;
    el.className = '';
    void el.offsetWidth; // restart the animation
    el.className = 'pop';
  }

  toast(text) {
    const el = this.toastEl;
    el.textContent = text;
    el.className = '';
    void el.offsetWidth;
    el.className = 'pop';
  }
}
