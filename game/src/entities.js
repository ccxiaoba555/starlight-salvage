// The things that live in the field: the salvage drone, drifting salvage orbs,
// tumbling asteroids, occasional power-ups, and the sparks and floating scores
// that make a pickup or a hit feel like something. All positions are logical
// field coordinates; the renderer scales them to the window.

import { FIELD, ORB, POWERUP, ROCK } from './config.js';

/** The drone: position, velocity, dash state, shield and magnet timers. */
export function createPlayer() {
  return {
    x: FIELD.width / 2,
    y: FIELD.height * 0.62,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: 14,
    dashTime: 0,
    dashCooldown: 0,
    invulnerable: 0,
    shield: false,
    magnetTime: 0,
    thrust: 0,
  };
}

function edgeSpawn(random) {
  const side = random.int(0, 3);
  const margin = 30;
  if (side === 0) return { x: random.range(0, FIELD.width), y: -margin };
  if (side === 1) return { x: FIELD.width + margin, y: random.range(0, FIELD.height) };
  if (side === 2) return { x: random.range(0, FIELD.width), y: FIELD.height + margin };
  return { x: -margin, y: random.range(0, FIELD.height) };
}

/** An asteroid: a rocky polygon with its own spin, drifting across the field. */
export function createAsteroid(random, wave, storm = false) {
  const at = edgeSpawn(random);
  const radius = random.range(ROCK.minRadius, ROCK.maxRadius + wave * 1.5);
  const speed = Math.min(
    ROCK.baseSpeed + wave * ROCK.speedPerWave + random.range(-15, 35),
    ROCK.maxSpeed,
  ) * (storm ? 1.35 : 1);
  const targetX = FIELD.width / 2 + random.range(-220, 220);
  const targetY = FIELD.height / 2 + random.range(-160, 160);
  const angle = Math.atan2(targetY - at.y, targetX - at.x);
  const points = [];
  const count = random.int(7, 10);
  for (let i = 0; i < count; i++) {
    points.push(random.range(0.72, 1.08));
  }
  return {
    kind: 'rock',
    x: at.x,
    y: at.y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius,
    angle: random.angle(),
    spin: random.range(-1.6, 1.6),
    points,
    scored: false,
  };
}

/** A salvage orb: cyan, or rarely golden and worth five times as much. */
export function createOrb(random) {
  const golden = random.next() < ORB.goldenChance;
  return {
    kind: golden ? 'golden' : 'orb',
    x: random.range(50, FIELD.width - 50),
    y: random.range(90, FIELD.height - 50),
    vx: random.range(-ORB.drift, ORB.drift),
    vy: random.range(-ORB.drift, ORB.drift),
    radius: golden ? ORB.goldenRadius : ORB.radius,
    phase: random.angle(),
    pulse: random.range(1.4, 2.4),
    age: 0,
  };
}

/** A power-up: shield, magnet or slow-time, drifting in from an edge. */
export function createPowerup(random) {
  const at = edgeSpawn(random);
  const type = random.pick(['shield', 'magnet', 'slow']);
  return {
    kind: 'powerup',
    type,
    x: at.x,
    y: at.y,
    vx: random.range(-30, 30),
    vy: random.range(-30, 30),
    radius: POWERUP.radius,
    phase: random.angle(),
    age: 0,
  };
}

/** A burst of sparks: the short-lived debris of a pickup or a hit. */
export function createParticles(x, y, color, count, random, speed = 160) {
  const parts = [];
  for (let i = 0; i < count; i++) {
    const angle = random.angle();
    const v = random.range(speed * 0.3, speed);
    parts.push({
      x,
      y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      life: random.range(0.25, 0.6),
      maxLife: 0.6,
      size: random.range(1.5, 3.5),
      color,
    });
  }
  return parts;
}

/** Floating score text that rises and fades where something happened. */
export function createFloater(x, y, text, color) {
  return { x, y, text, color, life: 1.1, maxLife: 1.1 };
}
