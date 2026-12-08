// Screen dimensions
export const WIDTH = 1280;
export const HEIGHT = 800;

// Core game configuration
export const CONFIG = {
  width: 1280,
  height: 800,
  pitch: { x: 96, y: 152, w: 1088, h: 512 },
  goalHeight: 164,
  goalDepth: 30,
  ballRadius: 7,
  playerRadius: 11,
  walkSpeed: 172,
  sprintSpeed: 256,
  staminaDrain: 21,
  staminaRegen: 12,
  ballFriction: 0.62,
  ballMaxSpeed: 960,
  passSpeed: 520,
  shotSpeed: 780,
  halfSeconds: 150,
  halves: 2,
  kickoffPause: 3,
  goalPause: 4,
  teamSize: 5,
  passRange: 460,
  pressRadius: 260,
  gravity: 900
};

// Colour palette for rendering
export const COLORS = {
  pitchLight: '#2d7d32',
  pitchDark: '#256b2a',
  lineWhite: '#ffffff',
  crowdDark: '#1a1a2e',
  crowdLight: '#2d2d4a',
  adBoard1: '#ff6b35',
  adBoard2: '#f7931e',
  adBoard3: '#1b9aaa',
  adBoard4: '#e74c3c',
  ballWhite: '#ffffff',
  ballShadow: 'rgba(0,0,0,0.35)',
  bannerBg: '#0f0f1a',
  panelBg: '#1a1a2e',
  panelBorder: '#3a3a5a',
  homeKit: '#d8352a',
  homeTrim: '#f6efe2',
  homeShorts: '#20242e',
  homeKeeper: '#2fb26a',
  awayKit: '#2c50d6',
  awayTrim: '#eef2ff',
  awayShorts: '#131a2c',
  awayKeeper: '#f0c22e'
};

// Team definitions
export const TEAMS = {
  home: { name: 'Rally', short: 'RAL', kit: '#d8352a', trim: '#f6efe2', shorts: '#20242e', keeper: '#2fb26a' },
  away: { name: 'Wanderers', short: 'WAN', kit: '#2c50d6', trim: '#eef2ff', shorts: '#131a2c', keeper: '#f0c22e' }
};

// Role identifiers
export const SQUAD_ROLES = ['GK', 'LB', 'RB', 'CM', 'ST'];

// Home formation (x=0 own goal line, x=1 opponent goal line)
// Away formation mirrors home in x
export const FORMATION = {
  home: [
    { role: 'GK', x: 0.02, y: 0.50 },  // Keeper on his line, mid height
    { role: 'LB', x: 0.18, y: 0.22 },  // Left back wide and deep
    { role: 'RB', x: 0.18, y: 0.78 },  // Right back wide and deep
    { role: 'CM', x: 0.50, y: 0.50 },  // Centre midfielder in the middle
    { role: 'ST', x: 0.82, y: 0.50 }   // Striker high and central
  ],
  away: [
    { role: 'GK', x: 0.98, y: 0.50 },  // Mirrored keeper
    { role: 'LB', x: 0.82, y: 0.78 },  // Mirrored left back (was RB)
    { role: 'RB', x: 0.82, y: 0.22 },  // Mirrored right back (was LB)
    { role: 'CM', x: 0.50, y: 0.50 },  // Centre midfielder (same x)
    { role: 'ST', x: 0.18, y: 0.50 }   // Mirrored striker
  ]
};