// world.js — the simulation of one day on Gullmere Pier: aiming and casting,
// the patient wait, the bite, the tension duel of the reel, the catch card,
// the day log, the tackle shop, and dusk. Rendering lives in render.js and
// only ever reads this state; input arrives from main.js as method calls.

import { DAY_SECONDS, SPECIES, START_COINS, START_QUOTA, UPGRADES, VIEW, ZONES } from './config.js';

// Small seeded RNG so screenshot scenes are identical every capture.
export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

export class World {
  constructor(audio) {
    this.audio = audio;
    this.rng = makeRng(20261213);
    this.t = 0;
    this.mode = 'title'; // title aim charge cast wait bite reel caught dayend
    this.shopOpen = false;
    this.helpOpen = false;
    this.paused = false;
    this.frozen = false; // screenshot scenes hold still
    this.day = 1;
    this.dayT = 0.04;
    this.coins = START_COINS;
    this.quota = START_QUOTA;
    this.upgrades = { rod: 0, line: 0, lure: 0, lantern: 0 };
    this.catches = [];       // today's log entries
    this.allTimeCatches = 0;
    this.earnedToday = 0;
    this.bestToday = null;
    this.aim = 0.62;         // 0..1 across the water
    this.power = 0;
    this.powerDir = 1;
    this.bobber = { x: 560, y: VIEW.waterY, vx: 0, vy: 0, dip: 0 };
    this.castFrom = { x: 430, y: 300 };
    this.zone = ZONES[1];
    this.golden = { x: 760, active: true, timer: 14 }; // a shimmering feeding spot
    this.waitTimer = 0;
    this.nibbleTimer = 0;
    this.biteWindow = 0;
    this.shadow = { x: 700, y: 520, angle: 0, species: null, approach: 0 };
    this.hooked = null;      // {species, kg, value, dist, tension, strain, surge, surgeTimer, leap, x, y}
    this.lastCatch = null;
    this.caughtTimer = 0;
    this.banner = '';
    this.bannerTimer = 0;
    this.particles = [];
    this.floaters = [];
    this.ripples = [];
    this.ambientFish = [];
    this.birds = [];
    this.clouds = [];
    this.reelHeld = false;
    this.clickTimer = 0;
    this.gullTimer = 6;
    for (let i = 0; i < 9; i++) {
      this.ambientFish.push({
        x: 120 + this.rng() * 840, y: 500 + this.rng() * 170,
        dir: this.rng() < 0.5 ? -1 : 1, speed: 14 + this.rng() * 30,
        size: 16 + this.rng() * 30, phase: this.rng() * 9,
      });
    }
    for (let i = 0; i < 7; i++) {
      this.clouds.push({ x: this.rng() * 1280, y: 36 + this.rng() * 150, s: 0.6 + this.rng() * 1.1, speed: 3 + this.rng() * 6 });
    }
    for (let i = 0; i < 5; i++) {
      this.birds.push({ x: this.rng() * 1280, y: 70 + this.rng() * 130, speed: 22 + this.rng() * 26, phase: this.rng() * 9 });
    }
  }

  // ---- derived values -----------------------------------------------------
  dayLength() { return DAY_SECONDS + this.upgrades.lantern * 35; }
  rodTip() {
    const bend = this.mode === 'reel' && this.hooked ? this.hooked.tension * 46
      : this.mode === 'charge' ? this.power * 30 : 6;
    return { x: 452 - bend * 0.4, y: 268 + bend };
  }
  handPos() { return { x: 356, y: 352 }; }
  targetX() { return 500 + this.aim * 470; }
  say(text, seconds = 2.6) { this.banner = text; this.bannerTimer = seconds; }

  // ---- flow ---------------------------------------------------------------
  startDay() {
    this.dayT = 0.02;
    this.catches = [];
    this.earnedToday = 0;
    this.bestToday = null;
    this.hooked = null;
    this.mode = 'aim';
    this.say(`Day ${this.day} — the harbourmaster wants ${this.quota} coins by dusk`, 3.6);
  }

  beginCharge() {
    if (this.mode !== 'aim' || this.shopOpen) return;
    this.mode = 'charge';
    this.power = 0;
    this.powerDir = 1;
  }

  releaseCast() {
    if (this.mode !== 'charge') return;
    const tip = this.rodTip();
    const wanted = this.targetX();
    const reach = 0.45 + this.power * 0.75;         // power scales the throw
    const landX = clamp(tip.x + (wanted - tip.x) * reach, 470, 985);
    const flight = 0.85 + this.power * 0.45;
    this.bobber.x = tip.x;
    this.bobber.y = tip.y;
    this.bobber.vx = (landX - tip.x) / flight;
    this.bobber.vy = (VIEW.waterY - tip.y) / flight - 0.5 * 620 * flight;
    this.castFlight = flight;
    this.mode = 'cast';
    this.audio.cast();
  }

  landBobber() {
    this.bobber.y = VIEW.waterY;
    this.zone = ZONES.find((z) => this.bobber.x <= z.maxX) || ZONES[2];
    const goldenHit = this.golden.active && Math.abs(this.bobber.x - this.golden.x) < 46;
    this.goldenHit = goldenHit;
    if (goldenHit) {
      this.say('Right in the golden ripple — something down there noticed…', 2.8);
      this.golden.active = false;
      this.golden.timer = 20 + this.rng() * 18;
      this.burst(this.bobber.x, VIEW.waterY, 26, '#ffd76a', 130);
    } else {
      this.say(`Cast into ${this.zone.name}. Now we wait…`, 2.0);
    }
    this.audio.splash(false);
    this.ripple(this.bobber.x, 46);
    this.burst(this.bobber.x, VIEW.waterY, 16, '#cfeef8', 110);
    this.mode = 'wait';
    const lure = this.upgrades.lure;
    this.waitTimer = (2.6 + this.rng() * 4.2) * (1 - lure * 0.14) * (goldenHit ? 0.55 : 1);
    this.nibbleTimer = this.waitTimer * 0.55;
    this.shadow.species = this.pickSpecies();
    this.shadow.approach = 0;
    this.shadow.x = this.bobber.x + (this.rng() < 0.5 ? -260 : 260);
    this.shadow.y = 540 + this.rng() * 60;
  }

  pickSpecies() {
    const lure = this.upgrades.lure;
    const weights = SPECIES.map((sp) => {
      let w = Math.pow(0.52, sp.rarity - 1);
      if (sp.zone === this.zone.key) w *= 3.2; else w *= 0.35;
      const [a, b] = sp.hours;
      const inHours = this.dayT >= a && this.dayT <= b;
      w *= inHours ? 2.4 : 0.25;
      if (sp.rarity >= 4) w *= 1 + lure * 0.55 + this.upgrades.lantern * 0.3;
      if (this.goldenHit) w *= sp.rarity >= 3 ? 3.4 : 0.7;
      return w;
    });
    let total = weights.reduce((s, w) => s + w, 0);
    let roll = this.rng() * total;
    for (let i = 0; i < SPECIES.length; i++) {
      roll -= weights[i];
      if (roll <= 0) return SPECIES[i];
    }
    return SPECIES[0];
  }

  startBite() {
    this.mode = 'bite';
    this.biteWindow = 0.95 + this.upgrades.lure * 0.22;
    this.bobber.dip = 1;
    this.audio.bite();
    this.ripple(this.bobber.x, 60);
    this.burst(this.bobber.x, VIEW.waterY, 20, '#ffffff', 130);
    this.say('A bite! Strike — SPACE or click!', 1.2);
  }

  strike() {
    if (this.mode !== 'bite') return;
    const sp = this.shadow.species || SPECIES[0];
    const kg = lerp(sp.kg[0], sp.kg[1], Math.pow(this.rng(), 1.4));
    const value = Math.max(2, Math.round(sp.coins * (0.55 + (kg / sp.kg[1]) * 0.9) * (this.goldenHit ? 1.5 : 1)));
    this.hooked = {
      species: sp, kg, value,
      dist: clamp((this.bobber.x - 430) / 560, 0.35, 1),
      tension: 0.35, strain: 0, surge: 0, surgeTimer: 1.6 + this.rng() * 1.6,
      leap: 0, leapTimer: 1.2, x: this.bobber.x, y: VIEW.waterY + 40,
    };
    this.mode = 'reel';
    this.audio.hook();
    this.say(sp.rarity >= 4 ? 'Something legendary is on the line!' : 'Hooked! Hold to reel — ease off when it surges!', 2.6);
  }

  landFish() {
    const h = this.hooked;
    const entry = {
      n: this.catches.length + 1, species: h.species, kg: h.kg, value: h.value,
      at: this.dayT,
    };
    this.catches.push(entry);
    this.allTimeCatches++;
    this.coins += h.value;
    const quotaWasMet = this.earnedToday >= this.quota;
    this.earnedToday += h.value;
    if (!quotaWasMet && this.earnedToday >= this.quota) {
      this.audio.quota();
      this.floaters.push({ x: 640, y: 210, text: 'Quota met!', t: 0, color: '#7fd8a8' });
      this.burst(640, 240, 40, '#7fd8a8', 200);
    }
    if (!this.bestToday || h.value > this.bestToday.value) this.bestToday = entry;
    this.lastCatch = entry;
    this.hooked = null;
    this.mode = 'caught';
    this.caughtTimer = 4.2;
    this.audio.caught(h.species.rarity);
    this.burst(430, VIEW.deckY - 60, 34, '#ffd76a', 170);
    this.floaters.push({ x: 430, y: VIEW.deckY - 130, text: `+${h.value} coins`, t: 0, color: '#ffd76a' });
  }

  loseFish(reason) {
    this.hooked = null;
    this.mode = 'aim';
    if (reason === 'snap') { this.audio.snap(); this.say('The line snapped! Ease off when the meter screams.', 3); }
    else { this.audio.escape(); this.say('It shook the hook and vanished into the green…', 3); }
    this.burst(this.bobber.x, VIEW.waterY, 22, '#cfeef8', 140);
  }

  buy(index) {
    const up = UPGRADES[index];
    if (!up) return;
    const level = this.upgrades[up.id];
    if (level >= 3) { this.audio.denied(); this.say(`${up.name} is already the finest on the pier.`, 2.2); return; }
    const price = up.prices[level];
    if (this.coins < price) { this.audio.denied(); this.say(`Not enough coins — ${up.name} costs ${price}.`, 2.2); return; }
    this.coins -= price;
    this.upgrades[up.id]++;
    this.audio.buy();
    this.say(`${up.name} improved to level ${level + 1}!`, 2.4);
    this.burst(1120, 300, 24, '#ffd76a', 120);
  }

  endDay() {
    this.mode = 'dayend';
    this.hooked = null;
    this.audio.bell();
  }

  nextDay() {
    this.day++;
    this.quota = Math.round(this.quota * 1.35 + 60);
    this.startDay();
  }

  // ---- effects ------------------------------------------------------------
  burst(x, y, n, color, speed) {
    for (let i = 0; i < n; i++) {
      const a = this.rng() * Math.PI * 2;
      const v = (0.3 + this.rng() * 0.7) * speed;
      this.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.55,
        life: 0, max: 0.5 + this.rng() * 0.7, color, r: 1.6 + this.rng() * 2.6,
      });
    }
  }

  ripple(x, r) { this.ripples.push({ x, r: 6, max: r, t: 0 }); }

  // ---- per-frame update ---------------------------------------------------
  update(dt) {
    if (this.paused || this.frozen) return;
    this.t += dt;
    if (this.bannerTimer > 0) this.bannerTimer -= dt;

    for (const c of this.clouds) { c.x += c.speed * dt; if (c.x > 1420) c.x = -160; }
    for (const b of this.birds) { b.x += b.speed * dt; if (b.x > 1340) { b.x = -60; b.y = 60 + this.rng() * 140; } }
    for (const f of this.ambientFish) {
      f.x += f.dir * f.speed * dt;
      f.y += Math.sin(this.t * 1.4 + f.phase) * 6 * dt;
      if (f.x > 1010) f.dir = -1;
      if (f.x < 60) f.dir = 1;
    }
    this.particles = this.particles.filter((p) => {
      p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt;
      return p.life < p.max;
    });
    this.floaters = this.floaters.filter((f) => { f.t += dt; f.y -= 34 * dt; return f.t < 1.8; });
    this.ripples = this.ripples.filter((r) => { r.t += dt; r.r = lerp(6, r.max, Math.min(1, r.t / 1.1)); return r.t < 1.15; });

    this.gullTimer -= dt;
    if (this.gullTimer <= 0) { this.gullTimer = 7 + this.rng() * 12; if (this.mode !== 'title') this.audio.gull(); }

    if (!this.golden.active) {
      this.golden.timer -= dt;
      if (this.golden.timer <= 0) {
        this.golden.active = true;
        this.golden.x = 520 + this.rng() * 440;
      }
    }

    const playing = ['aim', 'charge', 'cast', 'wait', 'bite', 'reel', 'caught'].includes(this.mode);
    if (playing && !this.shopOpen) {
      this.dayT += dt / this.dayLength();
      if (this.dayT >= 1) { this.dayT = 1; this.endDay(); return; }
    }

    switch (this.mode) {
      case 'charge': {
        this.power += this.powerDir * dt * 0.85;
        if (this.power >= 1) { this.power = 1; this.powerDir = -1; }
        if (this.power <= 0) { this.power = 0; this.powerDir = 1; }
        break;
      }
      case 'cast': {
        this.bobber.vy += 620 * dt;
        this.bobber.x += this.bobber.vx * dt;
        this.bobber.y += this.bobber.vy * dt;
        if (this.bobber.y >= VIEW.waterY && this.bobber.vy > 0) this.landBobber();
        break;
      }
      case 'wait': {
        this.bobber.y = VIEW.waterY + Math.sin(this.t * 2.2) * 2.4;
        this.shadow.approach = clamp(this.shadow.approach + dt / Math.max(0.6, this.waitTimer), 0, 1);
        const e = this.shadow.approach;
        this.shadow.x = lerp(this.shadow.x, this.bobber.x + Math.sin(this.t * 1.7) * 34, dt * (0.4 + e * 1.6));
        this.shadow.y = lerp(this.shadow.y, VIEW.waterY + 46, dt * 0.8);
        this.nibbleTimer -= dt;
        if (this.nibbleTimer <= 0 && this.waitTimer > 0.7) {
          this.nibbleTimer = 0.7 + this.rng() * 0.9;
          this.bobber.dip = 0.45;
          this.audio.nibble();
          this.ripple(this.bobber.x, 30);
        }
        this.bobber.dip = Math.max(0, this.bobber.dip - dt * 2.4);
        this.waitTimer -= dt;
        if (this.waitTimer <= 0) this.startBite();
        break;
      }
      case 'bite': {
        this.bobber.y = VIEW.waterY + 7 + Math.sin(this.t * 26) * 2;
        this.biteWindow -= dt;
        if (this.biteWindow <= 0) {
          this.mode = 'wait';
          this.waitTimer = 1.6 + this.rng() * 2.6;
          this.nibbleTimer = 0.8;
          this.say('Too slow — it spat the lure out. Still hungry, though…', 2.4);
        }
        break;
      }
      case 'reel': {
        const h = this.hooked;
        const fight = h.species.fight;
        h.surgeTimer -= dt;
        if (h.surgeTimer <= 0) {
          h.surge = h.surge > 0 ? 0 : 0.9 + this.rng() * 0.7;
          h.surgeTimer = h.surge > 0 ? h.surge : 1.3 + this.rng() * 1.8;
          if (h.surge > 0) { this.audio.splash(false); this.ripple(h.x, 54); }
        }
        const surging = h.surge > 0;
        if (this.reelHeld) {
          const reelRate = (0.16 + this.upgrades.rod * 0.035) / (0.7 + fight * 0.55);
          h.dist -= reelRate * dt * (surging ? 0.35 : 1);
          h.tension += dt * (0.42 + fight * 0.3) * (surging ? 1.9 : 1);
          this.clickTimer -= dt;
          if (this.clickTimer <= 0) { this.clickTimer = 0.09; this.audio.reelClick(); }
        } else {
          h.tension -= dt * 0.85;
          h.dist += dt * 0.028 * fight * (surging ? 2.2 : 1); // it steals line back
        }
        h.tension = clamp(h.tension, 0, 1.15);
        h.dist = clamp(h.dist, 0, 1.05);
        if (h.tension > 0.86) {
          h.strain += dt;
          if (this.rng() < dt * 3) this.audio.strain();
          if (h.strain > 0.55 + this.upgrades.line * 0.35) { this.loseFish('snap'); break; }
        } else h.strain = Math.max(0, h.strain - dt * 1.6);
        if (h.dist >= 1.04) { this.loseFish('escape'); break; }
        // Fish position: from the cast point toward the pier, leaping now
        // and then — higher when it surges or nears the net.
        h.x = lerp(452, this.bobber.x, h.dist) + Math.sin(this.t * 3.1) * 10;
        h.leapTimer -= dt;
        if (h.leapTimer <= 0 && h.leap <= 0) {
          h.leap = 1;
          this.audio.splash(false);
          this.burst(h.x, VIEW.waterY, 18, '#eaf7fc', 150);
          this.ripple(h.x, 58);
        }
        if (h.leap > 0) {
          h.leap -= dt / 0.85;
          const p = 1 - Math.max(0, h.leap);
          h.y = VIEW.waterY - Math.sin(p * Math.PI) * (86 + fight * 44);
          if (h.leap <= 0) { h.leapTimer = 1.4 + this.rng() * 2.2; this.burst(h.x, VIEW.waterY, 14, '#eaf7fc', 120); }
        } else {
          h.y = VIEW.waterY + 34 + Math.sin(this.t * 4.2) * 9;
        }
        if (h.dist <= 0.02) this.landFish();
        break;
      }
      case 'caught': {
        this.caughtTimer -= dt;
        if (this.caughtTimer <= 0) this.mode = 'aim';
        break;
      }
      default: break;
    }
  }
}
