// World themes: colours, scenery, hazards and music.
// Prop and hazard names refer to builders in models.js.

const NEON = [0xff2bd6, 0x22e4ff, 0xffe14d, 0x7dff6a, 0xff8a3c, 0xa66bff];
const CANDY = [0xff8fc8, 0xc49bff, 0x8fe3ff, 0xffe08f, 0xa6ffcb, 0xff9f9f];
const CANDY_ROCK = [0xff9fd0, 0xf7b2e0, 0xd9a6ff, 0xffb8c9];

// What every ski run shares: white piste, orange nets, pine forest and chairlifts.
const PISTE = {
  ground: [0xe3eefa, 0xd8e6f5], road: [0xffffff, 0xf3f9ff], rumble: [0xffffff, 0x3a86ff], line: 0xd3e4f5,
  bank: 5, farOut: 300, puddle: { color: 0xa9dcff, effect: 'slip' },
};
const SKI_PROPS = [
  { m: 'crowd', aligned: true, every: 130, off: [12, 12], chance: 0.6 },
  { m: 'crowd2', aligned: true, every: 170, off: [12.5, 12.5], chance: 0.6 },
  { m: 'snownet', aligned: true, every: 12, off: [9.4, 9.4], chance: 0.75 },
  { m: 'pine', every: 6, off: [13, 55], scale: [0.9, 1.9] },
  { m: 'lift', aligned: true, every: 60, off: [24, 24], side: -1 },
  { m: 'cabin', every: 260, off: [20, 34], scale: [0.9, 1.2] },
  { m: 'mountain', every: 170, off: [150, 240], scale: [1.2, 2.2] },
];

// What every kayak river shares: the road is water, with sandy edges, wave ramps for rapids and whirlpools.
const RIVER = {
  road: [0x2e9be0, 0x2b93d8], rumble: [0xf0dca0, 0xe2cc8c], line: 0x6cc8ff,
  hills: 0, straights: 0.25, modes: ['kayak'], alwaysOpen: true,
  ramp: [0xa8e4ff, 0xffffff, 0xffffff], puddle: { color: 0x1c6db5, effect: 'slip', ring: 0xe6f7ff },
};
const BANK_FANS = [
  { m: 'crowd', aligned: true, every: 120, off: [12, 12], chance: 0.6 },
  { m: 'crowd2', aligned: true, every: 160, off: [12.5, 12.5], chance: 0.6 },
];

export const WORLDS = [
  {
    id: 'farm', name: 'Farm Country', icon: '🚜', card: '#6fcf4a',
    sky: 0x9bdcff, fogNear: 70, fogFar: 330,
    ground: [0x74c94f, 0x67bb44], road: [0x707078, 0x6a6a72], rumble: [0xffffff, 0xe5413b], line: 0xffffff,
    bank: -5, curve: 0.009, hills: 9, rampChance: 0.1,
    props: [
      { m: 'crowd', aligned: true, every: 130, off: [12, 12], chance: 0.6 },
      { m: 'crowd2', aligned: true, every: 170, off: [12.5, 12.5], chance: 0.6 },
      { m: 'tree', every: 15, off: [11, 45], scale: [0.8, 1.3] },
      { m: 'fence', aligned: true, every: 12, off: [9.6, 9.6], chance: 0.7 },
      { m: 'bush', every: 22, off: [10, 30], scale: [0.7, 1.2] },
      { m: 'barn', every: 260, off: [24, 40], scale: [0.9, 1.1] },
      { m: 'cow', every: 80, off: [13, 32], scale: [0.9, 1.1] },
      { m: 'hayroll', every: 55, off: [12, 38], scale: [0.9, 1.2] },
    ],
    hazards: [{ m: 'hay', w: 3 }, { m: 'sheep', w: 2, move: 'cross' }, { m: 'tractor', w: 1, move: 'sway' }],
    puddle: { color: 0x7a5230, effect: 'slow' },
    music: { bpm: 118, root: 60, scale: 'major', lead: 'square' },
  },
  {
    id: 'candy', name: 'Candy Canyon', icon: '🍭', card: '#ff7fc4',
    sky: 0xffd6f0, fogNear: 60, fogFar: 300,
    ground: [0xffa6d6, 0xff94cc], road: [0x7b4a36, 0x734531], rumble: [0xffffff, 0xff4fa3], line: 0xfff0a8,
    bank: 9, curve: 0.016, hills: 6, rampChance: 0.1,
    props: [
      { m: 'crowd', aligned: true, every: 130, off: [12, 12], chance: 0.6 },
      { m: 'crowd2', aligned: true, every: 170, off: [12.5, 12.5], chance: 0.6 },
      { m: 'rockwall', every: 12, off: [26, 36], scale: [0.9, 1.4], sy: [0.7, 1.5], tint: CANDY_ROCK },
      { m: 'lollipop', every: 20, off: [10, 22], scale: [0.8, 1.3], tint: CANDY },
      { m: 'candycane', every: 32, off: [10, 20], scale: [0.9, 1.2] },
      { m: 'gumdrop', every: 24, off: [10, 24], scale: [0.6, 1.3], tint: CANDY },
      { m: 'cupcake', every: 70, off: [12, 22], scale: [0.9, 1.3] },
    ],
    arch: { every: 380, tint: [0xffffff] },
    hazards: [{ m: 'gumball', w: 3, move: 'roll' }, { m: 'bigGumdrop', w: 2 }],
    puddle: { color: 0x4a2c1d, effect: 'slow' },
    music: { bpm: 128, root: 65, scale: 'major', lead: 'triangle' },
  },
  {
    id: 'dino', name: 'Dino Valley', icon: '🦕', card: '#3fae6a',
    sky: 0xb8ecff, fogNear: 60, fogFar: 320,
    ground: [0x58a84a, 0x4f9c42], road: [0x9c7b55, 0x957450], rumble: [0xf2e3c6, 0x8b5a2b], line: 0xf2e3c6,
    bank: -7, curve: 0.011, hills: 14, rampChance: 0.16,
    props: [
      { m: 'crowd', aligned: true, every: 130, off: [12, 12], chance: 0.6 },
      { m: 'crowd2', aligned: true, every: 170, off: [12.5, 12.5], chance: 0.6 },
      { m: 'palm', every: 18, off: [10, 32], scale: [0.8, 1.3] },
      { m: 'fern', every: 13, off: [9.6, 26], scale: [0.7, 1.4] },
      { m: 'dino', every: 170, off: [22, 36], scale: [0.8, 1.2] },
      { m: 'rock', every: 40, off: [11, 30], scale: [0.6, 1.5] },
      { m: 'volcano', every: 650, off: [80, 120], scale: [0.9, 1.3] },
    ],
    arch: { every: 520, tint: [0xf3ead8] },
    hazards: [{ m: 'foot', w: 2, move: 'stomp' }, { m: 'egg', w: 2 }],
    puddle: { color: 0x5b7d2e, effect: 'slow' },
    music: { bpm: 112, root: 57, scale: 'minorPent', lead: 'triangle' },
  },
  {
    id: 'snow', name: 'Snowy Peaks', icon: '⛄', card: '#6cb8ff',
    sky: 0xd8eeff, fog: 0xe8f4ff, fogNear: 50, fogFar: 280,
    ground: [0xf7fbff, 0xe9f1fa], road: [0x7f8b99, 0x798593], rumble: [0xffffff, 0x3a86ff], line: 0xffffff,
    bank: -6, curve: 0.01, hills: 12, rampChance: 0.1,
    props: [
      { m: 'crowd', aligned: true, every: 130, off: [12, 12], chance: 0.6 },
      { m: 'crowd2', aligned: true, every: 170, off: [12.5, 12.5], chance: 0.6 },
      { m: 'pine', every: 11, off: [10, 40], scale: [0.8, 1.4] },
      { m: 'snowmanProp', every: 90, off: [11, 26], scale: [0.9, 1.2] },
      { m: 'igloo', every: 210, off: [16, 32], scale: [0.9, 1.2] },
      { m: 'ice', every: 45, off: [11, 34], scale: [0.6, 1.4] },
      { m: 'mountain', every: 380, off: [100, 140], scale: [0.9, 1.4] },
    ],
    hazards: [{ m: 'snowman', w: 2 }, { m: 'penguin', w: 3, move: 'slide' }],
    puddle: { color: 0xbfe9ff, effect: 'slip' },
    music: { bpm: 100, root: 64, scale: 'lydian', lead: 'sine' },
  },
  {
    id: 'neon', name: 'Neon City', icon: '🌃', card: '#7b4dff',
    sky: 0x1d1347, fog: 0x241a55, fogNear: 50, fogFar: 300,
    ground: [0x2b2f4a, 0x262a42], road: [0x3a3a52, 0x34344c], rumble: [0xff2bd6, 0x22e4ff], line: 0xffe14d,
    bank: 0, curve: 0.012, hills: 8, rampChance: 0.22,
    hemiSky: 0xbfb6ff,
    props: [
      { m: 'crowd', aligned: true, every: 130, off: [12, 12], chance: 0.6 },
      { m: 'crowd2', aligned: true, every: 170, off: [12.5, 12.5], chance: 0.6 },
      { m: 'building', every: 11, off: [15, 30], scale: [0.8, 1.2], sy: [1, 4], tint: NEON },
      { m: 'lamp', aligned: true, every: 30, off: [8.6, 8.6], tint: [0x22e4ff, 0xff2bd6] },
    ],
    arch: { every: 220, tint: NEON },
    hazards: [{ m: 'cone', w: 3 }, { m: 'beachball', w: 2, move: 'bounce' }],
    puddle: { color: 0x9a4dff, effect: 'slip' },
    music: { bpm: 136, root: 57, scale: 'minor', lead: 'square' },
  },
  {
    id: 'river', name: 'River Hills', icon: '🏞️', card: '#3aa0e0',
    sky: 0xa9dcff, fogNear: 70, fogFar: 340,
    ground: [0x6cc25a, 0x5fb34e], road: [0x6d6d76, 0x67676f], rumble: [0xffffff, 0x2f7cf6], line: 0xffffff,
    bank: -10, curve: 0.011, hills: 18, rampChance: 0.1,
    river: { side: -1, from: 15, to: 31, color: [0x3aa0e0, 0x3596d6], sand: 0xe6d29a },
    props: [
      { m: 'crowd', aligned: true, every: 130, off: [12, 12], chance: 0.6 },
      { m: 'crowd2', aligned: true, every: 170, off: [12.5, 12.5], chance: 0.6 },
      { m: 'tree', every: 14, off: [11, 50], scale: [0.8, 1.4] },
      { m: 'pine', every: 20, off: [11, 50], scale: [0.8, 1.5] },
      { m: 'reeds', every: 14, off: [9.6, 13], scale: [0.8, 1.3] },
      { m: 'rock', every: 35, off: [10, 40], scale: [0.6, 1.6] },
      { m: 'cabin', every: 240, off: [16, 32], scale: [0.9, 1.1] },
      { m: 'boat', every: 110, onRiver: true, scale: [0.9, 1.2] },
      { m: 'mountain', every: 420, off: [100, 140], scale: [1.0, 1.5] },
    ],
    hazards: [{ m: 'log', w: 3 }, { m: 'duck', w: 2, move: 'cross' }, { m: 'boulder', w: 1 }],
    puddle: { color: 0x4aa3d8, effect: 'slow' },
    music: { bpm: 108, root: 62, scale: 'major', lead: 'triangle' },
  },
  {
    // A sunset endurance circuit, inspired by the great 24-hour races.
    id: 'circuit', name: 'Sunset Circuit', icon: '🏟️', card: '#ff8a4c',
    sky: 0xffb27a, fog: 0xffc59a, fogNear: 70, fogFar: 340,
    ground: [0x5aa84a, 0x54a045], road: [0x55555e, 0x51515a], rumble: [0xffffff, 0xe5413b], line: 0xffffff,
    bank: 0, curve: 0.014, hills: 3, rampChance: 0.05, straights: 0.45, straightLen: 2,
    hemiSky: 0xffd2b0, sunColor: 0xffc38a,
    props: [
      { m: 'crowd', aligned: true, every: 130, off: [12, 12], chance: 0.6 },
      { m: 'crowd2', aligned: true, every: 170, off: [12.5, 12.5], chance: 0.6 },
      { m: 'tyrewall', aligned: true, every: 12, off: [9.6, 9.6], chance: 0.4 },
      { m: 'billboard', aligned: true, every: 45, off: [11.5, 11.5], chance: 0.7, tint: [0xffd23f, 0x3a86ff, 0xff4f8b, 0x2ecc71] },
      { m: 'grandstand', aligned: true, every: 300, off: [15, 15], chance: 0.8 },
      { m: 'pitgarage', aligned: true, every: 700, off: [14, 14] },
      { m: 'floodlight', aligned: true, every: 110, off: [13, 13] },
      { m: 'ferris', every: 900, off: [55, 80] },
      { m: 'clockboard', aligned: true, every: 800, off: [18, 18] },
      { m: 'tree', every: 40, off: [24, 60], scale: [0.9, 1.4] },
    ],
    arch: { every: 450, tint: [0x2f7cf6, 0xffd23f] },
    hazards: [{ m: 'tyres', w: 3 }, { m: 'cone', w: 2 }],
    puddle: { color: 0x2a2a35, effect: 'slip' },
    music: { bpm: 140, root: 59, scale: 'minor', lead: 'square' },
  },
  {
    // The night stint of a 24-hour endurance race: long straights, chicanes, floodlights and headlights.
    id: 'night', name: 'Midnight Circuit', icon: '🌙', card: '#1b2250',
    sky: 0x0b1030, fog: 0x141a40, fogNear: 50, fogFar: 300, night: true, light: 0.6,
    ground: [0x2f5a2f, 0x2a522a], road: [0x3c3c46, 0x383842], rumble: [0xffffff, 0xe5413b], line: 0xffffff,
    bank: 0, curve: 0.016, hills: 4, rampChance: 0.05, straights: 0.5, straightLen: 3,
    hemiSky: 0x8899ff, sunColor: 0x9fb0ff,
    props: [
      { m: 'crowd', aligned: true, every: 130, off: [12, 12], chance: 0.6 },
      { m: 'crowd2', aligned: true, every: 170, off: [12.5, 12.5], chance: 0.6 },
      { m: 'tyrewall', aligned: true, every: 12, off: [9.6, 9.6], chance: 0.4 },
      { m: 'billboard', aligned: true, every: 45, off: [11.5, 11.5], chance: 0.7, glow: true, tint: [0xffd23f, 0x22e4ff, 0xff4f8b, 0x7dff6a] },
      { m: 'floodlight', aligned: true, every: 70, off: [13, 13], glow: true },
      { m: 'grandstand', aligned: true, every: 320, off: [15, 15], chance: 0.8 },
      { m: 'pitgarage', aligned: true, every: 700, off: [14, 14], glow: true },
      { m: 'ferris', every: 700, off: [55, 80], glow: true },
      { m: 'clockboard', aligned: true, every: 800, off: [18, 18], glow: true },
      { m: 'pine', every: 28, off: [24, 60], scale: [0.9, 1.4] },
    ],
    arch: { every: 450, tint: [0x22e4ff, 0xff4f8b] },
    hazards: [{ m: 'tyres', w: 3 }, { m: 'cone', w: 2 }],
    puddle: { color: 0x1c1c26, effect: 'slip' },
    music: { bpm: 132, root: 57, scale: 'minorPent', lead: 'square' },
  },
  {
    // A long, scenic seaside road: cliffs and beaches on one side, hills and mountains on the other,
    // with sailboats, a lighthouse, hot-air balloons and a far view across the water.
    id: 'coast', name: 'Sunny Coast', icon: '🏖️', card: '#29b6e8', alwaysOpen: true,
    sky: 0x8fd8ff, fog: 0xc4ecff, fogNear: 140, fogFar: 600,
    ground: [0x7ccf5a, 0x72c452], road: [0x6f6f78, 0x69696f], rumble: [0xffffff, 0x1fa2e0], line: 0xffffff,
    bank: 12, curve: 0.008, hills: 14, rampChance: 0.1, lengthScale: 1.4, farOut: 420,
    sea: { side: 1, shore: 16, far: 440, color: [0x2aa6e0, 0x2a9fd8], sand: 0xf1dc9e, foam: 0xf4fbff },
    groundPlane: 0x2aa6e0,
    props: [
      { m: 'crowd', aligned: true, every: 120, off: [12, 12], chance: 0.6, side: -1 },
      { m: 'crowd2', aligned: true, every: 150, off: [12.5, 12.5], chance: 0.6, side: -1 },
      { m: 'palm', every: 16, off: [9.8, 15], scale: [0.9, 1.4], shore: true },
      { m: 'umbrella', every: 18, off: [10, 15], side: 1, shore: true, tint: [0xff4f8b, 0xffd23f, 0x3a86ff, 0x2ecc71, 0xff8a3c] },
      { m: 'beachhut', every: 70, off: [11.5, 14], side: 1, shore: true, scale: [0.9, 1.1], tint: [0xffffff, 0xffe0f0, 0xfff4c2] },
      { m: 'lighthouse', every: 1500, off: [30, 30], side: 1, onSea: true, scale: [1, 1.2] },
      { m: 'sailboat', every: 45, off: [45, 260], side: 1, onSea: true, scale: [1, 2], tint: [0xffffff, 0xffd6e8, 0xd6f0ff, 0xfff3c2] },
      { m: 'cloud', every: 55, off: [60, 380], y: [55, 95], scale: [1, 2.6] },
      { m: 'balloon', every: 260, off: [50, 220], y: [25, 60], scale: [0.9, 1.4], tint: [0xff4f8b, 0x3a86ff, 0xff8a3c, 0xb47bff, 0x2ecc71] },
      { m: 'tree', every: 14, off: [10, 50], side: -1, scale: [0.8, 1.4] },
      { m: 'flowers', every: 9, off: [9.8, 30], side: -1, scale: [0.8, 1.5] },
      { m: 'cabin', every: 330, off: [18, 34], side: -1, scale: [0.9, 1.1] },
      { m: 'turbine', every: 140, off: [55, 120], side: -1, scale: [0.9, 1.2] },
      { m: 'mountain', every: 220, off: [200, 360], side: -1, scale: [1.4, 2.4] },
    ],
    arch: { every: 600, tint: [0xffffff] },
    hazards: [{ m: 'crab', w: 3, move: 'cross' }, { m: 'sandcastle', w: 2 }, { m: 'beachball', w: 2, move: 'bounce' }],
    puddle: { color: 0xeed596, effect: 'slow' },
    music: { bpm: 116, root: 62, scale: 'major', lead: 'triangle' },
  },
  {
    // Pedal Tour's home: a mountain stage past lavender, sunflowers, villages and a castle.
    id: 'tour', name: 'Tour Mountains', icon: '⛰️', card: '#a583ea', modes: ['cycle'], alwaysOpen: true,
    sky: 0x8fd0ff, fog: 0xcfeaff, fogNear: 110, fogFar: 480,
    ground: [0x8fcf5a, 0x84c452], road: [0x73737c, 0x6d6d76], rumble: [0xffffff, 0xffc61a], line: 0xffffff,
    bank: -6, curve: 0.013, hills: 30, rampChance: 0.03, farOut: 360,
    props: [
      { m: 'crowd', aligned: true, every: 60, off: [10.5, 10.5], chance: 0.55 },
      { m: 'crowd2', aligned: true, every: 85, off: [11, 11], chance: 0.55 },
      { m: 'lavender', aligned: true, every: 36, off: [20, 20], chance: 0.5 },
      { m: 'sunflowers', every: 10, off: [12.5, 34], scale: [0.9, 1.3] },
      { m: 'tree', every: 18, off: [14, 55], scale: [0.8, 1.4] },
      { m: 'house', every: 65, off: [20, 50], scale: [0.9, 1.3], tint: [0xffffff, 0xfff0d6, 0xffe0cc] },
      { m: 'church', every: 520, off: [34, 50] },
      { m: 'castle', every: 900, off: [70, 110], scale: [1.2, 1.7] },
      { m: 'cow', every: 70, off: [13, 35] },
      { m: 'hayroll', every: 60, off: [13, 38] },
      { m: 'cloud', every: 70, off: [60, 300], y: [50, 85], scale: [1, 2.4] },
      { m: 'balloon', every: 340, off: [50, 170], y: [25, 55], tint: [0xff4f8b, 0x3a86ff, 0xff8a3c] },
      { m: 'mountain', every: 130, off: [170, 300], scale: [1.4, 2.5] },
    ],
    hazards: [{ m: 'hay', w: 2 }, { m: 'sheep', w: 3, move: 'cross' }, { m: 'cone', w: 2 }],
    puddle: { color: 0x7a5230, effect: 'slow' },
    music: { bpm: 124, root: 67, scale: 'major', lead: 'triangle' },
  },
  {
    id: 'slopes', name: 'Sunny Slopes', icon: '⛷️', card: '#6cb8ff', modes: ['ski'], alwaysOpen: true,
    sky: 0x8fd0ff, fog: 0xdff1ff, fogNear: 90, fogFar: 400,
    ...PISTE, drop: 0.13, curve: 0.011, hills: 4, rampChance: 0.16,
    props: [...SKI_PROPS, { m: 'snowmanProp', every: 80, off: [11, 26], scale: [0.9, 1.3] }, { m: 'cloud', every: 80, off: [60, 260], y: [50, 85], scale: [1, 2.2] }],
    hazards: [{ m: 'snowman', w: 3 }, { m: 'penguin', w: 2, move: 'slide' }],
    music: { bpm: 126, root: 64, scale: 'lydian', lead: 'triangle' },
  },
  {
    id: 'twilight', name: 'Twilight Run', icon: '🌠', card: '#5b4bb5', modes: ['ski'], alwaysOpen: true,
    sky: 0x4a3f8f, fog: 0x8a78c4, fogNear: 60, fogFar: 340, light: 0.85,
    ...PISTE, ground: [0xb9b6ea, 0xaeaae2], road: [0xd9d6ff, 0xcfcbfa], rumble: [0xffffff, 0xff8a3c], drop: 0.15, curve: 0.014, hills: 5, rampChance: 0.18,
    hemiSky: 0xcfc4ff, sunColor: 0xffb7a0,
    props: [...SKI_PROPS, { m: 'torch', aligned: true, upright: true, every: 18, off: [8.6, 8.6], glow: true }, { m: 'igloo', every: 110, off: [16, 32] }],
    hazards: [{ m: 'snowman', w: 2 }, { m: 'penguin', w: 3, move: 'slide' }],
    music: { bpm: 112, root: 57, scale: 'minorPent', lead: 'sine' },
  },
  {
    id: 'giant', name: 'Giant Mountain', icon: '🏔️', card: '#2f7cf6', modes: ['ski'], alwaysOpen: true,
    sky: 0x5fb0f5, fog: 0xcde8ff, fogNear: 90, fogFar: 420,
    ...PISTE, rumble: [0xffffff, 0x1d1d2b], drop: 0.2, curve: 0.016, hills: 7, rampChance: 0.26,
    props: [...SKI_PROPS, { m: 'ice', every: 30, off: [11, 34], scale: [0.7, 1.8] }, { m: 'rock', every: 35, off: [12, 40], scale: [0.8, 2] }],
    hazards: [{ m: 'boulder', w: 2 }, { m: 'snowman', w: 2 }, { m: 'penguin', w: 2, move: 'slide' }],
    music: { bpm: 138, root: 62, scale: 'minor', lead: 'square' },
  },
  {
    // Kayak Race's gentle first river: meadows, cabins, reeds and lots of ducks.
    id: 'creek', name: 'Duck Creek', icon: '🦆', card: '#4cb8e8',
    sky: 0x9fdcff, fog: 0xcdeeff, fogNear: 100, fogFar: 420,
    ...RIVER, ground: [0x6cc25a, 0x62b651], bank: 4, curve: 0.011, drop: 0.02, rampChance: 0.07, farOut: 300,
    props: [
      ...BANK_FANS,
      { m: 'reeds', every: 8, off: [7.6, 11], scale: [0.8, 1.4] },
      { m: 'tree', every: 14, off: [12, 50], scale: [0.8, 1.4] },
      { m: 'flowers', every: 10, off: [8, 30], scale: [0.8, 1.4] },
      { m: 'boat', every: 160, off: [8.4, 9.4], scale: [0.9, 1.1] },
      { m: 'cabin', every: 260, off: [18, 34], scale: [0.9, 1.1] },
      { m: 'cow', every: 120, off: [14, 36] },
      { m: 'cloud', every: 80, off: [60, 260], y: [50, 85], scale: [1, 2.2] },
      { m: 'balloon', every: 420, off: [50, 170], y: [25, 55], tint: [0xff4f8b, 0x3a86ff, 0xff8a3c] },
      { m: 'mountain', every: 260, off: [180, 280], scale: [1.2, 2] },
    ],
    hazards: [{ m: 'duck', w: 3, move: 'cross' }, { m: 'log', w: 2 }, { m: 'buoy', w: 2, move: 'sway' }],
    music: { bpm: 112, root: 62, scale: 'major', lead: 'triangle' },
  },
  {
    // A warm jungle river with waterfalls, ferns and crocodiles that swim across.
    id: 'jungle', name: 'Jungle River', icon: '🐊', card: '#2fae6a',
    sky: 0xa6e6ff, fog: 0xc6f0dc, fogNear: 80, fogFar: 380,
    ...RIVER, road: [0x26a3b8, 0x239aae], ground: [0x3fa64a, 0x379a42], bank: 7, curve: 0.014, drop: 0.03, rampChance: 0.12, farOut: 260,
    props: [
      ...BANK_FANS,
      { m: 'fern', every: 7, off: [7.6, 24], scale: [0.8, 1.5] },
      { m: 'palm', every: 9, off: [8.5, 34], scale: [1, 1.6] },
      { m: 'bush', every: 12, off: [9, 30], scale: [0.8, 1.4] },
      { m: 'rock', every: 40, off: [8, 30], scale: [0.6, 1.4] },
      { m: 'waterfall', every: 330, off: [34, 48], scale: [0.9, 1.2] },
      { m: 'dino', every: 700, off: [30, 45], scale: [0.8, 1] },
      { m: 'volcano', every: 900, off: [120, 160], scale: [0.9, 1.2] },
    ],
    hazards: [{ m: 'croc', w: 3, move: 'cross' }, { m: 'log', w: 2 }, { m: 'boulder', w: 1 }],
    music: { bpm: 122, root: 60, scale: 'minorPent', lead: 'triangle' },
  },
  {
    // Fast white water between tall red rock walls, with the most rapids.
    id: 'canyon', name: 'Canyon Rapids', icon: '🏜️', card: '#e0783c',
    sky: 0x7fc4ff, fog: 0xffd9b0, fogNear: 90, fogFar: 400,
    ...RIVER, road: [0x2f8fd6, 0x2b86cc], rumble: [0xb9a58c, 0xa8937a], ground: [0xd9925a, 0xcf8850],
    bank: 14, curve: 0.016, drop: 0.05, rampChance: 0.22, farOut: 240, groundPlane: 0xc97f48,
    props: [
      ...BANK_FANS,
      { m: 'rockwall', every: 10, off: [18, 30], scale: [1, 1.6], sy: [1, 2.2], tint: [0xd9774a, 0xc96a3e, 0xe89060, 0xb85a33] },
      { m: 'rock', every: 22, off: [8, 22], scale: [0.6, 1.6] },
      { m: 'waterfall', every: 450, off: [32, 40] },
      { m: 'cloud', every: 90, off: [60, 260], y: [55, 90], scale: [1, 2.2] },
      { m: 'mountain', every: 200, off: [160, 260], scale: [1.3, 2.2] },
    ],
    hazards: [{ m: 'boulder', w: 3 }, { m: 'log', w: 2 }, { m: 'buoy', w: 1, move: 'sway' }],
    music: { bpm: 140, root: 57, scale: 'minor', lead: 'square' },
  },
];

// Worlds that Race Day unlocks one by one. Worlds with a modes list belong to those modes only.
export const CORE_WORLDS = WORLDS.filter((w) => !w.modes);

// World indexes offered in a mode, in menu order (a mode's own worlds come first).
export function worldsFor(mode) {
  const all = WORLDS.map((_, i) => i);
  const own = all.filter((i) => WORLDS[i].modes?.includes(mode));
  return mode === 'ski' || mode === 'kayak' ? own : [...own, ...all.filter((i) => !WORLDS[i].modes)];
}

export const worldOpen = (mode, i, unlocked) => mode === 'sunday' || i < unlocked || !!WORLDS[i].alwaysOpen;

export const MENU_MUSIC = { id: 'menu', music: { bpm: 104, root: 60, scale: 'major', lead: 'triangle' } };
