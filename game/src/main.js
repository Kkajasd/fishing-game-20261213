// main.js — boot, input (keyboard and mouse, both first-class), the frame
// loop, and the deterministic screenshot scenes (?shot=cover|cast|shop|dusk)
// that pose the game's own simulation for the entry's screenshots. The poses
// set real world state — a hooked fish mid-leap, a counted log, an open
// shop — and freeze it; nothing is drawn that gameplay cannot produce.

import { SPECIES } from './config.js';
import { HarbourAudio } from './audio.js';
import { World } from './world.js';
import { SHOP_LAYOUT, render } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const audio = new HarbourAudio();
const world = new World(audio);
const keys = new Set();
let mouseDown = false;

function pressAction() {
  audio.unlock();
  if (world.helpOpen) { world.helpOpen = false; return; }
  if (world.shopOpen) return;
  if (world.mode === 'title') { world.startDay(); return; }
  if (world.mode === 'dayend') { world.nextDay(); return; }
  if (world.mode === 'caught') { world.mode = 'aim'; return; }
  if (world.mode === 'aim') world.beginCharge();
  else if (world.mode === 'bite') world.strike();
  else if (world.mode === 'reel') world.reelHeld = true;
}

function releaseAction() {
  if (world.mode === 'charge') world.releaseCast();
  world.reelHeld = false;
}

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const key = e.key.toLowerCase();
  keys.add(key);
  audio.unlock();
  if (key === ' ' || key === 'enter') {
    e.preventDefault();
    if (key === 'enter' && (world.mode === 'title' || world.mode === 'dayend')) pressAction();
    else if (key === ' ') pressAction();
  } else if (key === 'b') {
    if (world.mode !== 'title' && world.mode !== 'dayend') world.shopOpen = !world.shopOpen;
  } else if (key === 'escape') {
    world.shopOpen = false;
    world.helpOpen = false;
  } else if (key === 'h') world.helpOpen = !world.helpOpen;
  else if (key === 'p') world.paused = !world.paused;
  else if (key === 'm') world.say(audio.toggleMute() ? 'Sound off' : 'Sound on', 1.4);
  else if (world.shopOpen && ['1', '2', '3', '4'].includes(key)) world.buy(Number(key) - 1);
});

window.addEventListener('keyup', (e) => {
  const key = e.key.toLowerCase();
  keys.delete(key);
  if (key === ' ') releaseAction();
});

function canvasPos(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * (canvas.width / rect.width),
    y: (e.clientY - rect.top) * (canvas.height / rect.height),
  };
}

canvas.addEventListener('mousemove', (e) => {
  const { x } = canvasPos(e);
  if (world.mode === 'aim' || world.mode === 'charge') {
    world.aim = Math.max(0, Math.min(1, (x - 500) / 470));
  }
});

canvas.addEventListener('mousedown', (e) => {
  mouseDown = true;
  const pos = canvasPos(e);
  if (world.shopOpen) {
    const { x, y, w, rowH, top } = SHOP_LAYOUT;
    if (pos.x >= x + 24 && pos.x <= x + w - 24 && pos.y >= top) {
      const index = Math.floor((pos.y - top) / rowH);
      if (index >= 0 && index < 4) world.buy(index);
    }
    return;
  }
  pressAction();
});

window.addEventListener('mouseup', () => {
  if (mouseDown) releaseAction();
  mouseDown = false;
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// Touch mirrors the mouse: drag to aim, press and release to cast and reel.
canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  const touch = e.changedTouches[0];
  const { x } = canvasPos(touch);
  if (world.mode === 'aim' || world.mode === 'charge') {
    world.aim = Math.max(0, Math.min(1, (x - 500) / 470));
  }
  pressAction();
}, { passive: false });
canvas.addEventListener('touchmove', (e) => {
  e.preventDefault();
  const { x } = canvasPos(e.changedTouches[0]);
  if (world.mode === 'aim' || world.mode === 'charge') {
    world.aim = Math.max(0, Math.min(1, (x - 500) / 470));
  }
}, { passive: false });
canvas.addEventListener('touchend', (e) => {
  e.preventDefault();
  releaseAction();
}, { passive: false });

// ---- screenshot scenes ----------------------------------------------------
// Each pose drives the real world into a photogenic, honest state: catches
// already counted in the log, a fish on the line, the shop open over a
// midday pier, the day's worth tallied at lantern-light.
function seedLog(entries) {
  world.catches = entries.map(([id, kg, value], i) => ({
    n: i + 1,
    species: SPECIES.find((s) => s.id === id),
    kg, value, at: 0.1 + i * 0.09,
  }));
  world.earnedToday = entries.reduce((s, e) => s + e[2], 0);
  world.allTimeCatches = entries.length;
  world.bestToday = world.catches.reduce((a, b) => (b.value > a.value ? b : a), world.catches[0]);
}

function applyShot(name) {
  world.frozen = true;
  world.t = 12.4;
  if (name === 'cover') {
    // Sunset, a Dusk Koi leaping on the line, seven catches counted.
    world.mode = 'reel';
    world.dayT = 0.87;
    world.coins = 186;
    world.upgrades = { rod: 1, line: 1, lure: 1, lantern: 0 };
    seedLog([
      ['perch', 0.82, 14], ['dace', 0.61, 11], ['bream', 1.74, 30],
      ['trout', 1.48, 38], ['sprat', 0.34, 7], ['bass', 2.61, 66], ['pike', 3.12, 71],
    ]);
    const koi = SPECIES.find((s) => s.id === 'koi');
    world.bobber.x = 812;
    world.hooked = {
      species: koi, kg: 2.3, value: 96, dist: 0.52, tension: 0.68,
      strain: 0, surge: 1, surgeTimer: 1, leap: 0.5, leapTimer: 0,
      x: 648, y: 318,
    };
    world.banner = 'It surges — ease off, then reel!';
    world.bannerTimer = 9;
    world.ripple(648, 62);
    world.burst(648, 438, 30, '#eaf7fc', 190);
    world.burst(648, 360, 16, '#ffd76a', 110);
  } else if (name === 'cast') {
    // Morning: charging a cast toward the golden ripple.
    world.mode = 'charge';
    world.dayT = 0.24;
    world.coins = 74;
    world.aim = 0.62;
    world.power = 0.78;
    world.golden = { x: 792, active: true, timer: 0 };
    seedLog([['perch', 0.66, 12], ['dace', 0.48, 9], ['trout', 1.12, 29]]);
    world.banner = 'Morning trout feed in the channel…';
    world.bannerTimer = 9;
  } else if (name === 'shop') {
    // Midday in Old Maren's tackle shop, log full behind it.
    world.mode = 'aim';
    world.dayT = 0.5;
    world.coins = 312;
    world.upgrades = { rod: 1, line: 0, lure: 1, lantern: 0 };
    world.shopOpen = true;
    seedLog([
      ['sprat', 0.28, 6], ['perch', 0.94, 16], ['bream', 2.05, 36],
      ['dace', 0.7, 12], ['trout', 1.86, 44], ['bass', 2.2, 57],
    ]);
  } else if (name === 'dusk') {
    // Lantern-light: the Moonmoth Fish on the line, quota already met.
    world.mode = 'reel';
    world.dayT = 0.965;
    world.coins = 428;
    world.upgrades = { rod: 2, line: 1, lure: 2, lantern: 1 };
    seedLog([
      ['perch', 0.77, 13], ['bream', 1.9, 33], ['trout', 1.3, 34],
      ['pike', 3.6, 82], ['koi', 2.44, 98], ['bass', 3.05, 74],
      ['eel', 1.72, 112], ['dace', 0.55, 10],
    ]);
    const moon = SPECIES.find((s) => s.id === 'moonfish');
    world.bobber.x = 880;
    world.hooked = {
      species: moon, kg: 1.4, value: 214, dist: 0.66, tension: 0.58,
      strain: 0, surge: 0, surgeTimer: 1, leap: 0.5, leapTimer: 0,
      x: 742, y: 330,
    };
    world.banner = 'Lantern-light — the Moonmoth Fish rises!';
    world.bannerTimer = 9;
    world.ripple(742, 58);
    world.burst(742, 438, 26, '#cfd6f2', 170);
  }
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) applyShot(shot);

// ---- frame loop -----------------------------------------------------------
let last = performance.now();
let frames = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (keys.has('arrowleft') || keys.has('a')) world.aim = Math.max(0, world.aim - dt * 0.75);
  if (keys.has('arrowright') || keys.has('d')) world.aim = Math.min(1, world.aim + dt * 0.75);
  world.update(dt);
  render(ctx, world);
  frames++;
  if (shot && frames > 24) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
