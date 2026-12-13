// config.js — Lanterntide: the fish of Gullmere, the tackle shop's wares,
// the colours of one day from first light to lantern-light, and every number
// the simulation tunes itself by. All names, art direction and values here
// are original to this entry.

export const VIEW = { w: 1280, h: 720, waterY: 438, deckY: 472 };
export const DAY_SECONDS = 240;          // one full day on the pier
export const START_COINS = 40;
export const START_QUOTA = 420;          // coins the harbourmaster wants by dusk

// Cast zones by landing distance from the pier (bobber x in world pixels).
export const ZONES = [
  { key: 'shallows', name: 'the Shallows', maxX: 620 },
  { key: 'channel', name: 'the Channel', maxX: 820 },
  { key: 'deep', name: 'the Deep Water', maxX: 9999 },
];

// Twelve Gullmere species. `hours` is the slice of the day (0..1) when the
// species feeds hardest; `zone` is where it lives; rarity 1 (common) .. 5
// (legendary) drives stars on the catch card and the fight it puts up.
export const SPECIES = [
  { id: 'sprat', name: 'Copper Sprat', rarity: 1, kg: [0.1, 0.5], coins: 6, zone: 'shallows', hours: [0.05, 0.95], fight: 0.35, body: '#d98a4b', belly: '#f4d9ae', fin: '#a85a2c', pattern: 'stripe' },
  { id: 'perch', name: 'Ember Perch', rarity: 1, kg: [0.3, 1.1], coins: 11, zone: 'shallows', hours: [0.1, 0.8], fight: 0.5, body: '#c96f3f', belly: '#f2cf9f', fin: '#7e3f22', pattern: 'bars' },
  { id: 'dace', name: 'Silver Dace', rarity: 1, kg: [0.2, 0.8], coins: 9, zone: 'channel', hours: [0.15, 0.85], fight: 0.45, body: '#9fb6c4', belly: '#eef4f6', fin: '#5d7d8f', pattern: 'stripe' },
  { id: 'bream', name: 'Honey Bream', rarity: 2, kg: [0.8, 2.4], coins: 22, zone: 'channel', hours: [0.2, 0.75], fight: 0.6, body: '#c9a34e', belly: '#f0dcab', fin: '#8a6d2c', pattern: 'scales' },
  { id: 'trout', name: 'Gullmere Trout', rarity: 2, kg: [0.6, 2.2], coins: 30, zone: 'channel', hours: [0.0, 0.35], fight: 0.85, body: '#5f8f7b', belly: '#e8e3c8', fin: '#35594a', pattern: 'spots' },
  { id: 'pike', name: 'Reed Pike', rarity: 3, kg: [1.5, 4.5], coins: 48, zone: 'shallows', hours: [0.55, 0.95], fight: 1.0, body: '#5c7a3d', belly: '#d9ddb0', fin: '#3c5226', pattern: 'spots', long: true },
  { id: 'bass', name: 'Lantern Bass', rarity: 3, kg: [1.2, 3.8], coins: 55, zone: 'deep', hours: [0.6, 1.0], fight: 1.05, body: '#4a6b8a', belly: '#cfdde8', fin: '#2c445c', pattern: 'bars' },
  { id: 'koi', name: 'Dusk Koi', rarity: 3, kg: [1.0, 3.0], coins: 70, zone: 'channel', hours: [0.72, 1.0], fight: 0.8, body: '#e8e0d0', belly: '#ffffff', fin: '#c9563c', pattern: 'patches' },
  { id: 'eel', name: 'Velvet Eel', rarity: 4, kg: [0.8, 2.6], coins: 95, zone: 'deep', hours: [0.8, 1.0], fight: 1.15, body: '#3d3a5c', belly: '#8a86b8', fin: '#262442', pattern: 'stripe', long: true },
  { id: 'sturgeon', name: 'Old Sturgeon', rarity: 4, kg: [4, 11], coins: 140, zone: 'deep', hours: [0.3, 0.9], fight: 1.35, body: '#6b7078', belly: '#c9ccd2', fin: '#42464e', pattern: 'scales' },
  { id: 'moonfish', name: 'Moonmoth Fish', rarity: 5, kg: [0.7, 1.8], coins: 220, zone: 'deep', hours: [0.88, 1.0], fight: 1.2, body: '#cfd6f2', belly: '#ffffff', fin: '#8a94d8', pattern: 'spots', glow: true },
  { id: 'king', name: 'The Gullmere King', rarity: 5, kg: [6, 14], coins: 320, zone: 'deep', hours: [0.75, 1.0], fight: 1.6, body: '#b8862e', belly: '#f4e2ae', fin: '#7a5514', pattern: 'scales', glow: true },
];

// The tackle shop (key B). Three levels each; prices climb steeply so a good
// day buys one thing, a great day buys two.
export const UPGRADES = [
  { id: 'rod', name: 'Willow Rod', icon: 'rod', blurb: 'Reels faster, bends deeper', prices: [90, 200, 380] },
  { id: 'line', name: 'Braided Line', icon: 'line', blurb: 'Forgives a straining line', prices: [70, 160, 300] },
  { id: 'lure', name: 'Firefly Lure', icon: 'lure', blurb: 'Quicker bites, rarer fish', prices: [80, 180, 340] },
  { id: 'lantern', name: 'Harbour Lantern', icon: 'lantern', blurb: 'A longer day, richer dusk', prices: [100, 220, 400] },
];

// Sky keyframes across the day: [dayT, top, horizon, waterTop, waterDeep, sun]
export const SKY = [
  [0.00, '#2c3a63', '#e8907a', '#3d5a78', '#16283e', '#ffb27a'],
  [0.14, '#5d8fc4', '#f6c99b', '#4d84a8', '#1d3d5c', '#ffd9a0'],
  [0.38, '#4f9fd8', '#cfeaf2', '#3f96b8', '#17506e', '#fff3c4'],
  [0.62, '#5d9fd0', '#f2dfae', '#4390ae', '#1a4c66', '#ffe9ae'],
  [0.82, '#7a6aa8', '#f49a5e', '#4a6a92', '#1c3050', '#ffab5e'],
  [0.93, '#3c3a6e', '#e06a5e', '#33486e', '#122238', '#ff8a5e'],
  [1.00, '#141c3c', '#4a4a78', '#1e3050', '#0a1626', '#e8ecff'],
];

export const RARITY_NAMES = ['', 'Common', 'Fine', 'Rare', 'Very rare', 'Legendary'];

export function phaseName(dayT) {
  if (dayT < 0.12) return 'First light';
  if (dayT < 0.34) return 'Morning';
  if (dayT < 0.6) return 'Midday';
  if (dayT < 0.8) return 'Afternoon gold';
  if (dayT < 0.93) return 'Sunset';
  return 'Lantern-light';
}

export function clockLabel(dayT) {
  const mins = Math.round(360 + dayT * 840); // 06:00 .. 20:00
  const hh = String(Math.floor(mins / 60)).padStart(2, '0');
  const mm = String(mins % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}
