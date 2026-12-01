// The wave director: what spawns, how fast, and when a wave is cleared.
// Each wave asks for more salvage than the last and throws faster rocks;
// every fifth wave is a debris storm, a dense burst with no new orbs until it ends.

import { ORB, ROCK, WAVE } from './config.js';
import { createAsteroid, createOrb, createPowerup } from './entities.js';

export function createDirector(random) {
  return {
    wave: 1,
    collected: 0,
    quota: WAVE.quotaBase + WAVE.quotaPerWave,
    rockTimer: 0.8,
    orbTimer: 0.4,
    powerupTimer: 14,
    banner: 0,
    bannerText: '',
    storm: false,
    stormLeft: 0,
    stormTimer: 0,
  };
}

/** How many salvage orbs this wave asks for. */
export function waveQuota(wave) {
  return WAVE.quotaBase + wave * WAVE.quotaPerWave;
}

export function startWave(director, wave) {
  director.wave = wave;
  director.collected = 0;
  director.quota = waveQuota(wave);
  director.storm = wave % WAVE.stormEvery === 0;
  director.stormLeft = director.storm ? WAVE.stormRocks : 0;
  director.stormTimer = 0;
  director.banner = 2.2;
  director.bannerText = director.storm ? `WAVE ${wave} — DEBRIS STORM` : `WAVE ${wave}`;
}

/**
 * Advance the director one step. It spawns rocks, orbs and power-ups into the
 * world lists it is given, and reports 'cleared' the moment the quota is met.
 */
export function stepDirector(director, dt, world, random) {
  if (director.banner > 0) director.banner -= dt;
  const rockInterval = Math.max(
    ROCK.spawnInterval * Math.pow(ROCK.intervalScale, director.wave - 1),
    ROCK.minInterval,
  );

  if (director.storm) {
    director.stormTimer -= dt;
    if (director.stormLeft > 0 && director.stormTimer <= 0) {
      world.rocks.push(createAsteroid(random, director.wave, true));
      director.stormLeft -= 1;
      director.stormTimer = 0.22;
    }
    if (director.stormLeft === 0 && world.rocks.length === 0) {
      director.storm = false;
    }
  } else {
    director.rockTimer -= dt;
    if (director.rockTimer <= 0) {
      world.rocks.push(createAsteroid(random, director.wave));
      director.rockTimer = rockInterval * random.range(0.7, 1.3);
    }
  }

  if (!director.storm) {
    director.orbTimer -= dt;
    if (director.orbTimer <= 0 && world.orbs.length < ORB.maxOnField) {
      world.orbs.push(createOrb(random));
      director.orbTimer = ORB.spawnInterval * random.range(0.7, 1.3);
    }
  }

  director.powerupTimer -= dt;
  if (director.powerupTimer <= 0) {
    world.powerups.push(createPowerup(random));
    director.powerupTimer = 22 + random.range(0, 8);
  }

  if (director.collected >= director.quota && !director.storm) return 'cleared';
  return 'playing';
}
