// Everything the eye sees: the starfield, the drone, the rocks, the salvage,
// the HUD (score top centre, lives top left, wave top right) and the three
// screens. The canvas fills the window; the 960x600 field is letterboxed in.

import { COMBO, FIELD, PALETTE, FONT } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    offsetX = (canvas.width - FIELD.width * scale) / 2;
    offsetY = (canvas.height - FIELD.height * scale) / 2;
  }

  window.addEventListener('resize', resize);
  resize();

  /** Canvas pixel coordinates of a logical field point (for mouse steering). */
  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const px = (clientX - rect.left) * dpr;
    const py = (clientY - rect.top) * dpr;
    return { x: (px - offsetX) / scale, y: (py - offsetY) / scale };
  }

  function drawBackground(world) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);
    const neb = ctx.createRadialGradient(200, 140, 20, 200, 140, 320);
    neb.addColorStop(0, PALETTE.nebulaA);
    neb.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = neb;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const neb2 = ctx.createRadialGradient(760, 480, 20, 760, 480, 300);
    neb2.addColorStop(0, PALETTE.nebulaB);
    neb2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = neb2;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const star of world.stars) {
      const tw = 0.55 + 0.45 * Math.sin(world.time * star.twinkle + star.phase);
      ctx.globalAlpha = tw * star.depth;
      ctx.fillStyle = PALETTE.star;
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawShip(p, time) {
    ctx.save();
    ctx.translate(p.x, p.y);
    const blink = p.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.35;
    ctx.rotate(p.angle);
    if (p.thrust > 0.1) {
      const flame = 10 + Math.random() * 8 * p.thrust;
      ctx.fillStyle = '#ffb454';
      ctx.beginPath();
      ctx.moveTo(-12, -5);
      ctx.lineTo(-12 - flame, 0);
      ctx.lineTo(-12, 5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.shadowColor = PALETTE.playerGlow;
    ctx.shadowBlur = 14;
    ctx.fillStyle = PALETTE.player;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-12, -11);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-12, 11);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = PALETTE.player;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#0b1526';
    ctx.beginPath();
    ctx.arc(4, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (p.shield) {
      ctx.save();
      ctx.globalAlpha = 0.55 + 0.2 * Math.sin(time * 5);
      ctx.strokeStyle = PALETTE.shield;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawRock(rock) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.angle);
    ctx.beginPath();
    const n = rock.points.length;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = rock.radius * rock.points[i];
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = PALETTE.rockDark;
    ctx.fill();
    ctx.strokeStyle = PALETTE.rock;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.arc(-rock.radius * 0.25, -rock.radius * 0.3, rock.radius * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawOrb(orb, time) {
    const pulse = 1 + 0.15 * Math.sin(time * orb.pulse + orb.phase);
    const golden = orb.kind === 'golden';
    ctx.save();
    ctx.translate(orb.x, orb.y);
    ctx.shadowColor = golden ? PALETTE.golden : PALETTE.orb;
    ctx.shadowBlur = 16;
    ctx.fillStyle = golden ? PALETTE.golden : PALETTE.orb;
    ctx.beginPath();
    ctx.arc(0, 0, orb.radius * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(0, 0, orb.radius * 0.4 * pulse, 0, Math.PI * 2);
    ctx.fill();
    if (golden) {
      ctx.strokeStyle = PALETTE.golden;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, (orb.radius + 6) * pulse, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPowerup(up, time) {
    const colors = { shield: PALETTE.shield, magnet: PALETTE.magnet, slow: PALETTE.slow };
    const labels = { shield: 'S', magnet: 'M', slow: 'T' };
    const color = colors[up.type];
    ctx.save();
    ctx.translate(up.x, up.y);
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.fillStyle = 'rgba(10,16,38,0.9)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, up.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = color;
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labels[up.type], 0, 1);
    ctx.restore();
  }

  function drawParticles(world) {
    for (const part of world.particles) {
      ctx.globalAlpha = Math.max(0, part.life / part.maxLife);
      ctx.fillStyle = part.color;
      ctx.fillRect(part.x - part.size / 2, part.y - part.size / 2, part.size, part.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawFloaters(world) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const floater of world.floaters) {
      ctx.globalAlpha = Math.min(1, floater.life / (floater.maxLife * 0.6));
      ctx.font = `bold 16px ${FONT}`;
      ctx.fillStyle = floater.color;
      ctx.fillText(floater.text, floater.x, floater.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawLives(world) {
    for (let i = 0; i < world.lives; i++) {
      const x = 34 + i * 30;
      const y = 34;
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = PALETTE.player;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-7, -6);
      ctx.lineTo(-3, 0);
      ctx.lineTo(-7, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    if (world.player.shield) {
      ctx.fillStyle = PALETTE.shield;
      ctx.font = `bold 13px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('SHIELD', 34 + world.lives * 30 + 8, 34);
    }
  }

  function drawHud(world) {
    ctx.save();
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 0, FIELD.width, 56);
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText(String(world.score).padStart(6, '0'), FIELD.width / 2, 24);
    ctx.font = `11px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('SCORE', FIELD.width / 2, 46);
    ctx.textAlign = 'right';
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`WAVE ${world.director.wave}`, FIELD.width - 24, 22);
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    const quota = world.director.quota;
    const got = Math.min(world.director.collected, quota);
    ctx.fillText(`SALVAGE ${got}/${quota}`, FIELD.width - 24, 44);
    drawLives(world);
    ctx.restore();

    // Combo meter, bottom left; dash cooldown, bottom right.
    if (world.combo > 1) {
      const w = 130;
      const frac = world.comboTimer / COMBO.decaySeconds;
      ctx.save();
      ctx.fillStyle = 'rgba(10,16,38,0.7)';
      ctx.fillRect(20, FIELD.height - 34, w, 16);
      ctx.fillStyle = PALETTE.golden;
      ctx.fillRect(20, FIELD.height - 34, w * Math.max(0, frac), 16);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 12px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`COMBO x${world.combo}`, 20, FIELD.height - 44);
      ctx.restore();
    }
    const cd = world.player.dashCooldown;
    ctx.save();
    ctx.fillStyle = 'rgba(10,16,38,0.7)';
    ctx.fillRect(FIELD.width - 150, FIELD.height - 34, 130, 16);
    ctx.fillStyle = cd <= 0 ? PALETTE.player : PALETTE.muted;
    ctx.fillRect(FIELD.width - 150, FIELD.height - 34, 130 * (cd <= 0 ? 1 : 1 - cd / 1.6), 16);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(cd <= 0 ? 'DASH READY' : 'DASH…', FIELD.width - 150, FIELD.height - 44);
    ctx.restore();

    if (world.slowTime > 0) {
      ctx.save();
      ctx.fillStyle = PALETTE.slow;
      ctx.font = `bold 13px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`SLOW-TIME ${world.slowTime.toFixed(1)}s`, FIELD.width / 2, FIELD.height - 26);
      ctx.restore();
    }
    if (world.player.magnetTime > 0) {
      ctx.save();
      ctx.fillStyle = PALETTE.magnet;
      ctx.font = `bold 13px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`MAGNET ${world.player.magnetTime.toFixed(1)}s`, FIELD.width / 2, FIELD.height - 44);
      ctx.restore();
    }
  }

  function drawBanner(world) {
    const d = world.director;
    if (d.banner <= 0) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, d.banner);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 44px ${FONT}`;
    ctx.shadowColor = PALETTE.playerGlow;
    ctx.shadowBlur = 24;
    ctx.fillText(d.bannerText, FIELD.width / 2, FIELD.height / 2 - 60);
    ctx.shadowBlur = 0;
    ctx.font = `16px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`Collect ${d.quota} salvage to clear the wave`, FIELD.width / 2, FIELD.height / 2 - 18);
    ctx.restore();
  }

  function drawMessage(world) {
    if (world.messageTimer <= 0 || !world.message) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, world.messageTimer);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillText(world.message, FIELD.width / 2, 84);
    ctx.restore();
  }

  function dim() {
    ctx.fillStyle = 'rgba(4, 7, 18, 0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function drawTitle(world, best) {
    dim();
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 58px ${FONT}`;
    ctx.shadowColor = PALETTE.playerGlow;
    ctx.shadowBlur = 28;
    ctx.fillText('STARLIGHT', FIELD.width / 2, 168);
    ctx.fillText('SALVAGE', FIELD.width / 2, 232);
    ctx.shadowBlur = 0;
    ctx.font = `17px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Scoop the salvage. Dodge the rocks. Chain the combo.', FIELD.width / 2, 288);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `16px ${FONT}`;
    ctx.fillText('WASD / arrows or hold mouse to fly  •  SPACE / right-click to dash', FIELD.width / 2, 336);
    ctx.fillText('Near misses pay +25  •  Golden salvage pays x5  •  P pause  •  M mute', FIELD.width / 2, 362);
    ctx.font = `14px ${FONT}`;
    ctx.fillText('On touch screens: drag to fly, tap to launch', FIELD.width / 2, 388);
    ctx.fillStyle = PALETTE.golden;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText('Press SPACE or click to launch', FIELD.width / 2, 420);
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `15px ${FONT}`;
      ctx.fillText(`BEST ${best}`, FIELD.width / 2, 458);
    }
    ctx.restore();
  }

  function drawPaused() {
    dim();
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 44px ${FONT}`;
    ctx.fillText('PAUSED', FIELD.width / 2, 280);
    ctx.font = `16px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Press P or click to keep flying', FIELD.width / 2, 330);
    ctx.restore();
  }

  function drawOver(world, best) {
    dim();
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = `bold 52px ${FONT}`;
    ctx.shadowColor = PALETTE.danger;
    ctx.shadowBlur = 24;
    ctx.fillText('GAME OVER', FIELD.width / 2, 168);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 34px ${FONT}`;
    ctx.fillText(`FINAL SCORE  ${world.score}`, FIELD.width / 2, 238);
    ctx.font = `18px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`Wave ${world.director.wave}  •  ${world.orbsCollected} salvage  •  ${world.nearMisses} near misses`, FIELD.width / 2, 282);
    ctx.fillText(world.overReason, FIELD.width / 2, 310);
    ctx.fillStyle = PALETTE.golden;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText(`BEST  ${Math.max(best, world.score)}`, FIELD.width / 2, 352);
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('Press R or click to fly again — instant restart', FIELD.width / 2, 408);
    ctx.restore();
  }

  return {
    toField,
    draw(world, screen, best) {
      resize();
      drawBackground(world);
      ctx.save();
      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);
      if (world.shake > 0) {
        const s = world.shake * 14;
        ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
      }
      for (const orb of world.orbs) drawOrb(orb, world.time);
      for (const up of world.powerups) drawPowerup(up, world.time);
      for (const rock of world.rocks) drawRock(rock);
      drawParticles(world);
      if (screen !== SCREEN_TITLE) drawShip(world.player, world.time);
      drawFloaters(world);
      if (world.flash > 0) {
        ctx.fillStyle = `rgba(255, 60, 80, ${world.flash * 0.5})`;
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      }
      if ((screen === SCREEN_PLAY || screen === SCREEN_PAUSED) && world.lives === 1) {
        // One life left: a slow red pulse at the field's edge keeps the danger
        // in peripheral vision without covering the play.
        ctx.save();
        ctx.globalAlpha = 0.22 + 0.16 * Math.sin(world.time * 6);
        ctx.strokeStyle = PALETTE.danger;
        ctx.lineWidth = 6;
        ctx.strokeRect(3, 3, FIELD.width - 6, FIELD.height - 6);
        ctx.restore();
      }
      if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
        drawHud(world);
        drawBanner(world);
        drawMessage(world);
      }
      if (screen === SCREEN_TITLE) drawTitle(world, best);
      else if (screen === SCREEN_PAUSED) drawPaused();
      else if (screen === SCREEN_OVER) drawOver(world, best);
      ctx.restore();
    },
  };
}
