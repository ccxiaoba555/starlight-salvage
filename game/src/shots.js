// Staged scenes for the screenshots: ?shot=start|play|end&seed=N paints one
// fixed moment of the game instead of running the loop. Each scene is built
// from the same world and renderer the live game uses, so the screenshots are
// real renders of the game's own code.

import { createAsteroid, createFloater, createOrb, createParticles, createPowerup } from './entities.js';
import { createWorld, resetWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { FIELD } from './config.js';

/** Build a world staged for one screenshot. Returns { world, screen, best }. */
export function stageShot(name, seed) {
  const world = createWorld(seed);
  if (name === 'start') {
    for (let i = 0; i < 5; i++) world.rocks.push(createAsteroid(seed, 1));
    for (let i = 0; i < 4; i++) world.orbs.push(createOrb(seed));
    world.player.x = FIELD.width / 2;
    world.player.y = FIELD.height * 0.62;
    return { world, screen: SCREEN_TITLE, best: 3120 };
  }

  if (name === 'play') {
    resetWorld(world);
    world.director.wave = 3;
    world.director.quota = 11;
    world.director.collected = 7;
    world.director.banner = 0;
    world.score = 1250;
    world.combo = 3;
    world.comboTimer = 3.1;
    world.lives = 2;
    world.player.x = 470;
    world.player.y = 330;
    world.player.vx = 120;
    world.player.vy = -40;
    world.player.angle = -0.4;
    world.player.thrust = 1;
    world.player.shield = true;
    world.player.dashCooldown = 0;
    const golden = createOrb(seed);
    golden.kind = 'golden';
    golden.x = 620;
    golden.y = 240;
    world.orbs.push(golden);
    const orb1 = createOrb(seed);
    orb1.x = 300;
    orb1.y = 420;
    const orb2 = createOrb(seed);
    orb2.x = 700;
    orb2.y = 430;
    world.orbs.push(orb1, orb2);
    const up = createPowerup(seed);
    up.type = 'magnet';
    up.x = 180;
    up.y = 200;
    world.powerups.push(up);
    for (let i = 0; i < 6; i++) world.rocks.push(createAsteroid(seed, 3));
    world.rocks[0].x = 560;
    world.rocks[0].y = 300;
    world.rocks[1].x = 240;
    world.rocks[1].y = 180;
    world.rocks[2].x = 780;
    world.rocks[2].y = 180;
    world.rocks[3].x = 120;
    world.rocks[3].y = 480;
    world.rocks[4].x = 850;
    world.rocks[4].y = 480;
    world.rocks[5].x = 640;
    world.rocks[5].y = 90;
    world.particles.push(...createParticles(560, 300, '#7ee7ff', 8, seed, 120));
    world.floaters.push(createFloater(560, 270, '+75', '#7ee7ff'));
    world.floaters.push(createFloater(560, 250, 'NEAR MISS', '#ffd166'));
    world.message = 'MAGNET — salvage flies to you.';
    world.messageTimer = 2;
    world.player.magnetTime = 4.2;
    return { world, screen: SCREEN_PLAY, best: 3120 };
  }

  if (name === 'end') {
    resetWorld(world);
    world.director.wave = 6;
    world.score = 2840;
    world.orbsCollected = 41;
    world.nearMisses = 9;
    world.lives = 0;
    world.over = true;
    world.overReason = 'Wave 6 — the rocks got you.';
    world.player.x = 480;
    world.player.y = 320;
    world.particles.push(...createParticles(480, 320, '#ff5d73', 26, seed, 240));
    for (let i = 0; i < 3; i++) world.rocks.push(createAsteroid(seed, 6));
    world.rocks[0].x = 150;
    world.rocks[0].y = 130;
    world.rocks[1].x = 820;
    world.rocks[1].y = 130;
    world.rocks[2].x = 830;
    world.rocks[2].y = 480;
    return { world, screen: SCREEN_OVER, best: 3120 };
  }

  throw new Error(`unknown shot: ${name}`);
}
