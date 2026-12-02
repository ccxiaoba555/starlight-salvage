// The world: one state object, one fixed-step update, and the rules that make
// it a game — move, dash, collide, score, combo, wave. It reports what happened
// as event bits so the loop can play the right sound and say the right thing.

import { COMBO, FIELD, LIVES, ORB, PLAYER, POWERUP, ROCK, WAVE } from './config.js';
import { createAsteroid, createFloater, createOrb, createParticles, createPlayer } from './entities.js';
import { createDirector, startWave, stepDirector } from './waves.js';

export const EVENT_PICKUP = 1;
export const EVENT_GOLDEN = 2;
export const EVENT_HIT = 4;
export const EVENT_OVER = 8;
export const EVENT_NEARMISS = 16;
export const EVENT_WAVE = 32;
export const EVENT_POWERUP = 64;
export const EVENT_DASH = 128;
export const EVENT_COMBO = 256;

export function createWorld(random) {
  const world = {
    random,
    player: createPlayer(),
    rocks: [],
    orbs: [],
    powerups: [],
    particles: [],
    floaters: [],
    stars: [],
    score: 0,
    lives: LIVES,
    combo: 1,
    comboTimer: 0,
    collected: 0,
    nearMisses: 0,
    orbsCollected: 0,
    time: 0,
    shake: 0,
    flash: 0,
    slowTime: 0,
    message: '',
    messageTimer: 0,
    director: createDirector(random),
    over: false,
    overReason: '',
  };
  for (let i = 0; i < 130; i++) {
    world.stars.push({
      x: random.range(0, FIELD.width),
      y: random.range(0, FIELD.height),
      size: random.range(0.6, 2.2),
      twinkle: random.range(0.5, 2.5),
      phase: random.angle(),
      depth: random.range(0.2, 1),
    });
  }
  return world;
}

export function resetWorld(world) {
  const keep = { random: world.random, stars: world.stars };
  const fresh = createWorld(keep.random);
  fresh.stars = keep.stars;
  Object.assign(world, fresh);
  startWave(world.director, 1);
  world.message = 'Collect the salvage. Dodge the rocks.';
  world.messageTimer = 2.5;
}

function clampToField(entity, margin) {
  if (entity.x < margin) entity.x = margin;
  if (entity.x > FIELD.width - margin) entity.x = FIELD.width - margin;
  if (entity.y < margin) entity.y = margin;
  if (entity.y > FIELD.height - margin) entity.y = FIELD.height - margin;
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function addScore(world, base, x, y, label) {
  const gained = base * world.combo;
  world.score += gained;
  world.floaters.push(createFloater(x, y - 18, `+${gained}`, '#7ee7ff'));
  if (label) world.floaters.push(createFloater(x, y - 38, label, '#ffd166'));
  return gained;
}

function raiseCombo(world) {
  world.combo = Math.min(world.combo + 1, COMBO.max);
  world.comboTimer = COMBO.decaySeconds;
}

function breakCombo(world) {
  world.combo = 1;
  world.comboTimer = 0;
}

/** Move the drone: keys accelerate it, the mouse steers it, dash bursts it. */
function stepPlayer(world, dt, move, mouse, dash) {
  const p = world.player;
  if (p.dashCooldown > 0) p.dashCooldown -= dt;
  if (p.invulnerable > 0) p.invulnerable -= dt;
  if (p.magnetTime > 0) p.magnetTime -= dt;

  if (dash && p.dashCooldown <= 0 && p.dashTime <= 0) {
    p.dashTime = PLAYER.dashTime;
    p.dashCooldown = PLAYER.dashCooldown;
    p.invulnerable = Math.max(p.invulnerable, PLAYER.dashTime + 0.15);
  }

  let ax = 0;
  let ay = 0;
  if (move[0] !== 0 || move[1] !== 0) {
    ax = move[0] * PLAYER.accel;
    ay = move[1] * PLAYER.accel;
  } else if (mouse.seen && mouse.down) {
    const dx = mouse.fx - p.x;
    const dy = mouse.fy - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 8) {
      ax = (dx / d) * PLAYER.accel;
      ay = (dy / d) * PLAYER.accel;
    }
  }

  if (p.dashTime > 0) {
    p.dashTime -= dt;
    p.vx = Math.cos(p.angle) * PLAYER.dashSpeed;
    p.vy = Math.sin(p.angle) * PLAYER.dashSpeed;
    world.particles.push(...createParticles(p.x, p.y, '#5df2d6', 2, world.random, 90));
  } else {
    p.vx += ax * dt;
    p.vy += ay * dt;
    const drag = Math.exp(-PLAYER.drag * dt);
    p.vx *= drag;
    p.vy *= drag;
    const speed = Math.hypot(p.vx, p.vy);
    if (speed > PLAYER.maxSpeed) {
      p.vx = (p.vx / speed) * PLAYER.maxSpeed;
      p.vy = (p.vy / speed) * PLAYER.maxSpeed;
    }
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  clampToField(p, p.radius);
  if (Math.hypot(p.vx, p.vy) > 40) p.angle = Math.atan2(p.vy, p.vx);
  p.thrust = Math.min(1, Math.hypot(ax, ay) / PLAYER.accel);
}

function stepRocks(world, dt) {
  const slow = world.slowTime > 0 ? POWERUP.slowFactor : 1;
  for (const rock of world.rocks) {
    rock.x += rock.vx * dt * slow;
    rock.y += rock.vy * dt * slow;
    rock.angle += rock.spin * dt * slow;
  }
  world.rocks = world.rocks.filter(
    (rock) => rock.x > -80 && rock.x < FIELD.width + 80 && rock.y > -80 && rock.y < FIELD.height + 80,
  );
}

function stepOrbs(world, dt) {
  const p = world.player;
  for (const orb of world.orbs) {
    orb.age += dt;
    orb.x += orb.vx * dt;
    orb.y += orb.vy * dt;
    if (orb.x < 30 || orb.x > FIELD.width - 30) orb.vx *= -1;
    if (orb.y < 70 || orb.y > FIELD.height - 30) orb.vy *= -1;
    if (p.magnetTime > 0) {
      const d = dist(p.x, p.y, orb.x, orb.y);
      if (d < 220 && d > 1) {
        orb.x += ((p.x - orb.x) / d) * 320 * dt;
        orb.y += ((p.y - orb.y) / d) * 320 * dt;
      }
    }
  }
}

function stepPowerups(world, dt) {
  for (const up of world.powerups) {
    up.age += dt;
    up.x += up.vx * dt;
    up.y += up.vy * dt;
    if (up.x < 30 || up.x > FIELD.width - 30) up.vx *= -1;
    if (up.y < 70 || up.y > FIELD.height - 30) up.vy *= -1;
  }
  world.powerups = world.powerups.filter((up) => up.age < 14);
}

function stepParticles(world, dt) {
  for (const part of world.particles) {
    part.life -= dt;
    part.x += part.vx * dt;
    part.y += part.vy * dt;
  }
  world.particles = world.particles.filter((part) => part.life > 0);
  for (const floater of world.floaters) {
    floater.life -= dt;
    floater.y -= 26 * dt;
  }
  world.floaters = world.floaters.filter((floater) => floater.life > 0);
}

function applyPowerup(world, up) {
  const p = world.player;
  if (up.type === 'shield') {
    p.shield = true;
    world.message = 'SHIELD UP — one free hit.';
  } else if (up.type === 'magnet') {
    p.magnetTime = POWERUP.magnetSeconds;
    world.message = 'MAGNET — salvage flies to you.';
  } else {
    world.slowTime = POWERUP.slowSeconds;
    world.message = 'SLOW-TIME — the rocks crawl.';
  }
  world.messageTimer = 2;
  world.particles.push(...createParticles(up.x, up.y, '#ff9de2', 14, world.random, 140));
}

function hitRock(world, rock) {
  const p = world.player;
  if (p.shield) {
    p.shield = false;
    p.invulnerable = Math.max(p.invulnerable, 1);
    world.particles.push(...createParticles(p.x, p.y, '#8ecbff', 22, world.random, 220));
    world.floaters.push(createFloater(p.x, p.y - 24, 'SHIELD SAVED YOU', '#8ecbff'));
    world.message = 'Shield absorbed the hit.';
    world.messageTimer = 1.6;
    return EVENT_HIT;
  }
  world.lives -= 1;
  breakCombo(world);
  p.invulnerable = PLAYER.invulnerable;
  world.shake = 0.5;
  world.flash = 0.35;
  world.particles.push(...createParticles(p.x, p.y, '#ff5d73', 30, world.random, 260));
  world.message = world.lives > 0 ? 'HULL BREACH — asteroid impact!' : '';
  world.messageTimer = 1.8;
  if (world.lives <= 0) {
    world.over = true;
    world.overReason = `Wave ${world.director.wave} — the rocks got you.`;
    return EVENT_HIT | EVENT_OVER;
  }
  return EVENT_HIT;
}

function checkCollisions(world) {
  const p = world.player;
  let events = 0;
  const px = p.x;
  const py = p.y;

  for (let i = world.orbs.length - 1; i >= 0; i--) {
    const orb = world.orbs[i];
    if (dist(px, py, orb.x, orb.y) < p.radius + orb.radius + 4) {
      world.orbs.splice(i, 1);
      world.orbsCollected += 1;
      world.director.collected += 1;
      const golden = orb.kind === 'golden';
      addScore(world, golden ? ORB.goldenPoints : ORB.points, orb.x, orb.y, golden ? 'GOLDEN SALVAGE' : '');
      world.particles.push(...createParticles(orb.x, orb.y, golden ? '#ffd166' : '#7ee7ff', golden ? 18 : 10, world.random, 150));
      const comboBefore = world.combo;
      raiseCombo(world);
      if (world.combo === COMBO.max && comboBefore < COMBO.max) {
        world.floaters.push(createFloater(px, py - 44, `MAX COMBO x${COMBO.max}`, '#ffd166'));
        events |= EVENT_COMBO;
      }
      events |= golden ? EVENT_GOLDEN : EVENT_PICKUP;
    }
  }

  for (let i = world.powerups.length - 1; i >= 0; i--) {
    const up = world.powerups[i];
    if (dist(px, py, up.x, up.y) < p.radius + up.radius + 4) {
      world.powerups.splice(i, 1);
      applyPowerup(world, up);
      events |= EVENT_POWERUP;
    }
  }

  if (p.invulnerable <= 0) {
    for (const rock of world.rocks) {
      if (dist(px, py, rock.x, rock.y) < p.radius + rock.radius - 6) {
        events |= hitRock(world, rock);
        break;
      }
    }
  }

  if (!world.over && p.invulnerable <= 0) {
    for (const rock of world.rocks) {
      if (rock.scored) continue;
      const d = dist(px, py, rock.x, rock.y);
      if (d < p.radius + rock.radius + ROCK.nearMissRadius && d > p.radius + rock.radius - 6) {
        rock.scored = true;
        world.nearMisses += 1;
        addScore(world, ROCK.nearMissPoints, rock.x, rock.y - rock.radius, 'NEAR MISS');
        events |= EVENT_NEARMISS;
      }
    }
  }
  return events;
}

/**
 * One fixed step of play. `move` is the held direction, `mouse` the cursor in
 * field coordinates, `dash` whether a dash was pressed this frame. Returns
 * event bits; EVENT_OVER means the run is done.
 */
export function stepWorld(world, dt, move, mouse, dash) {
  if (world.over) return 0;
  world.time += dt;
  if (world.shake > 0) world.shake -= dt;
  if (world.flash > 0) world.flash -= dt;
  if (world.slowTime > 0) world.slowTime -= dt;
  if (world.messageTimer > 0) world.messageTimer -= dt;
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 1;
  }

  let events = 0;
  if (dash && world.player.dashCooldown <= 0) events |= EVENT_DASH;
  stepPlayer(world, dt, move, mouse, dash);
  stepRocks(world, dt);
  stepOrbs(world, dt);
  stepPowerups(world, dt);
  stepParticles(world, dt);
  events |= checkCollisions(world);

  if (!world.over) {
    const directorResult = stepDirector(world.director, dt, world, world.random);
    if (directorResult === 'cleared') {
      const wave = world.director.wave;
      const bonus = WAVE.clearBonusPerWave * wave;
      world.score += bonus;
      world.floaters.push(createFloater(FIELD.width / 2, FIELD.height / 2 - 40, `WAVE BONUS +${bonus}`, '#ffd166'));
      world.particles.push(...createParticles(world.player.x, world.player.y, '#ffd166', 26, world.random, 240));
      world.particles.push(...createParticles(world.player.x, world.player.y, '#7ee7ff', 18, world.random, 180));
      startWave(world.director, wave + 1);
      events |= EVENT_WAVE;
    }
  }
  return events;
}

/** The title screen's idle drift: rocks and orbs float by behind the menu. */
export function stepTitle(world, dt) {
  world.time += dt;
  stepRocks(world, dt);
  stepOrbs(world, dt);
  stepParticles(world, dt);
  if (world.rocks.length < 5 && world.random.next() < dt * 0.8) {
    world.rocks.push(createAsteroid(world.random, 1));
  }
  if (world.orbs.length < 4 && world.random.next() < dt * 0.6) {
    world.orbs.push(createOrb(world.random));
  }
}
