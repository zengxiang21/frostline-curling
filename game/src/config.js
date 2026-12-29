// Frostline Curling — tuning constants and team identity.
// Gameplay lengths are real curling-sheet metres; the camera maps the
// house end of the sheet onto a 1280 x 480 stage.

export const VIEW = { width: 1280, height: 480 };

export const SHEET = {
  halfWidth: 2.4,       // side boards, metres either side of the centre line
  hogToTee: 6.4,        // far hog line to the tee
  teeToBack: 1.83,      // tee to back line
  releaseDist: 11.5,    // delivery point before the tee
  stoneRadius: 0.145,   // a curling stone is 29 cm across
  pxPerM: 64,           // camera scale
  teeX: 812,            // pixel x of the house centre
  centreY: 262,         // pixel y of the centre line
  iceRightX: 1016,      // where the drawn ice slab ends
};

export const HOUSE = {
  radii: [1.829, 1.219, 0.61, 0.152], // 12-foot, 8-foot, 4-foot, button
};

export const PHYSICS = {
  dt: 1 / 120,
  timeScale: 1.9,        // simulated seconds per real second
  decel: 0.30,           // ice friction deceleration, m/s^2
  curlAccel: 0.050,      // lateral acceleration at full bite, m/s^2
  curlBiteMin: 0.55,     // curl is weakest at release ...
  curlBiteSpan: 0.45,    // ... and strongest as the stone dies
  sweepDecelFactor: 0.75,// sweeping carries the stone further
  sweepCurlFactor: 1.40, // and makes it bite the line harder
  restitution: 0.90,     // equal-mass stone collision
  minSpeed: 0.022,       // below this the stone is at rest
  speedMin: 1.55,        // delivery speed at power 0
  speedMax: 3.95,        // delivery speed at power 1
  maxAim: 0.26,          // radians either side of the centre line
  chargeSeconds: 1.5,    // hold-to-load weight time
  simDt: 1 / 60,         // AI candidate simulation step
  simMaxSeconds: 22,
};

export const MATCH = {
  ends: 8,
  stonesPerTeam: 4,
  aiLevels: {
    rookie: { label: 'Rookie', angleNoise: 0.016, powerNoise: 0.055, topK: 4 },
    club: { label: 'Club', angleNoise: 0.007, powerNoise: 0.028, topK: 3 },
    champion: { label: 'Champion', angleNoise: 0.002, powerNoise: 0.009, topK: 1 },
  },
};

export const TEAMS = [
  { id: 0, key: 'ember', name: 'Ember Foxes', short: 'FOXES', color: '#ff7a4d', dark: '#a83a22', light: '#ffd9c8' },
  { id: 1, key: 'tide', name: 'Tide Owls', short: 'OWLS', color: '#3ec8c0', dark: '#155f60', light: '#c9f6f1' },
];

export const PALETTE = {
  night: '#070d18',
  night2: '#0c1a2e',
  ink: '#eaf4ff',
  inkDim: 'rgba(214,232,248,0.66)',
  gold: '#f2c56b',
  coral: '#e8603c',
};
