// Every tuning number and colour in one place. The playfield is a fixed 960x600
// logical area; the renderer scales it to the window, so no rule below depends
// on the screen size. Starlight Salvage: pilot a salvage drone, scoop glowing
// salvage, dodge the rocks. One rule to learn, a hundred waves to master.

export const FIELD = { width: 960, height: 600 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 14,
  accel: 2600,
  maxSpeed: 340,
  drag: 3.2,
  dashSpeed: 780,
  dashTime: 0.16,
  dashCooldown: 1.6,
  invulnerable: 1.5,
};

export const LIVES = 3;

/** Salvage orbs: the points, the drift, the combo they feed. */
export const ORB = {
  radius: 10,
  goldenRadius: 13,
  points: 10,
  goldenPoints: 50,
  goldenChance: 0.08,
  drift: 26,
  maxOnField: 7,
  spawnInterval: 1.1,
};

/** Asteroids: the threat. Speed and size grow with the wave. */
export const ROCK = {
  minRadius: 16,
  maxRadius: 42,
  baseSpeed: 55,
  speedPerWave: 9,
  maxSpeed: 210,
  spawnInterval: 1.5,
  intervalScale: 0.93,
  minInterval: 0.45,
  nearMissRadius: 34,
  nearMissPoints: 25,
};

/** Combo: each pickup raises it, a hit resets it, silence decays it. */
export const COMBO = {
  max: 5,
  decaySeconds: 4,
};

/** Waves: collect the quota of salvage to clear the wave. */
export const WAVE = {
  quotaBase: 5,
  quotaPerWave: 2,
  clearBonusPerWave: 50,
  stormEvery: 5,
  stormRocks: 14,
};

/** Power-ups that drift in occasionally: shield, magnet, slow-time. */
export const POWERUP = {
  radius: 13,
  spawnEverySeconds: 22,
  magnetSeconds: 6,
  slowSeconds: 4,
  slowFactor: 0.45,
};

export const PALETTE = {
  backdrop: '#070b1a',
  nebulaA: '#131c3f',
  nebulaB: '#1d1440',
  star: '#dfe6ff',
  player: '#5df2d6',
  playerGlow: '#2dd4bf',
  orb: '#7ee7ff',
  golden: '#ffd166',
  rock: '#b08968',
  rockDark: '#7a5a40',
  shield: '#8ecbff',
  magnet: '#ff9de2',
  slow: '#b7a6ff',
  text: '#eef2ff',
  muted: '#9aa5c7',
  danger: '#ff5d73',
  panel: 'rgba(10, 16, 38, 0.72)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'starlight-salvage.best';
