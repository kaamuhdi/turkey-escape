// Everything the player sees, drawn in code on one canvas: the autumn
// scenery for each stage, the turkey and the farmer, the hazards and corn,
// the HUD, and the title, pause and end screens. No images are loaded.

import { GROUND_Y, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { BUTTONS } from './input.js';
import { FARMER_HEIGHT, FARMER_WIDTH, farmerBox, farmerX } from './farmer.js';
import { TURKEY_DUCK_HEIGHT, TURKEY_HEIGHT, TURKEY_WIDTH } from './turkey.js';
import { escapeProgress, formatDistance, stageFor } from './levels.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    scale = Math.min(canvas.width / VIEW_WIDTH, canvas.height / VIEW_HEIGHT);
    offsetX = (canvas.width - VIEW_WIDTH * scale) / 2;
    offsetY = (canvas.height - VIEW_HEIGHT * scale) / 2;
  }
  resize();
  window.addEventListener('resize', resize);

  function frame() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#2b1d12';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  }

  function drawSky(stage, distance) {
    const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    grad.addColorStop(0, stage.skyTop);
    grad.addColorStop(1, stage.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_WIDTH, GROUND_Y + 2);
    // Sun and slow clouds, drifting with the distance.
    const sunX = 1080 - (distance * 2) % 140;
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(sunX, 96, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 3; i += 1) {
      const cx = ((i * 430 - distance * 12) % 1500 + 1500) % 1500 - 100;
      const cy = 70 + i * 46;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 70, 22, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 44, cy + 6, 48, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawScenery(stage, distance) {
    const index = stage.index;
    if (index === 0) {
      // Farmyard: autumn trees, a fence line, pumpkins.
      for (let i = 0; i < 5; i += 1) {
        const tx = ((i * 320 - distance * 30) % 1600 + 1600) % 1600 - 80;
        drawTree(tx, GROUND_Y, 1);
      }
      ctx.fillStyle = '#d97b29';
      for (let i = 0; i < 4; i += 1) {
        const px = ((i * 410 - distance * 55) % 1500 + 1500) % 1500 - 60;
        drawPumpkin(px, GROUND_Y - 4);
      }
    } else if (index === 1) {
      // Barn: big barn silhouette and hay bales on the horizon.
      const bx = 900 - (distance * 8) % 400;
      ctx.fillStyle = '#7a2e0e';
      ctx.fillRect(bx, GROUND_Y - 260, 300, 260);
      ctx.beginPath();
      ctx.moveTo(bx - 20, GROUND_Y - 260);
      ctx.lineTo(bx + 150, GROUND_Y - 360);
      ctx.lineTo(bx + 320, GROUND_Y - 260);
      ctx.closePath();
      ctx.fillStyle = '#5d220a';
      ctx.fill();
      ctx.fillStyle = '#f6c453';
      ctx.fillRect(bx + 110, GROUND_Y - 150, 80, 150);
      for (let i = 0; i < 4; i += 1) {
        const hx = ((i * 360 - distance * 40) % 1500 + 1500) % 1500 - 80;
        drawHayBale(hx, GROUND_Y - 34, 0.6);
      }
    } else {
      // Kitchen: tiled wall, a window with evening light, hanging pans.
      ctx.fillStyle = '#e8dcc8';
      ctx.fillRect(0, 0, VIEW_WIDTH, GROUND_Y);
      ctx.strokeStyle = 'rgba(160,120,80,0.35)';
      ctx.lineWidth = 2;
      for (let y = 40; y < GROUND_Y; y += 80) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(VIEW_WIDTH, y);
        ctx.stroke();
      }
      for (let x = 0; x < VIEW_WIDTH; x += 90) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, GROUND_Y);
        ctx.stroke();
      }
      ctx.fillStyle = '#f7b733';
      roundRect(ctx, 520, 90, 240, 180, 10);
      ctx.fill();
      ctx.fillStyle = '#fff3c4';
      ctx.fillRect(540, 110, 200, 140);
      ctx.fillStyle = '#c2571b';
      ctx.beginPath();
      ctx.arc(640, 170, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3a3a3a';
      for (let i = 0; i < 3; i += 1) {
        const px = 180 + i * 130;
        ctx.beginPath();
        ctx.arc(px, 120, 30, 0, Math.PI);
        ctx.fill();
        ctx.fillRect(px - 3, 120, 6, 26);
      }
    }
  }

  function drawTree(x, baseY, s) {
    ctx.fillStyle = '#6e4a26';
    ctx.fillRect(x - 8 * s, baseY - 90 * s, 16 * s, 90 * s);
    ctx.fillStyle = '#c2571b';
    ctx.beginPath();
    ctx.arc(x, baseY - 120 * s, 52 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e2703a';
    ctx.beginPath();
    ctx.arc(x - 34 * s, baseY - 96 * s, 34 * s, 0, Math.PI * 2);
    ctx.arc(x + 36 * s, baseY - 100 * s, 36 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPumpkin(x, baseY) {
    ctx.fillStyle = '#e2703a';
    ctx.beginPath();
    ctx.ellipse(x, baseY - 16, 26, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d8a3c';
    ctx.fillRect(x - 3, baseY - 38, 6, 12);
  }

  function drawHayBale(x, baseY, s) {
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.arc(x, baseY - 26 * s, 30 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a8761f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, baseY - 26 * s, 20 * s, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawGround(stage, distance) {
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT - GROUND_Y);
    ctx.fillStyle = stage.groundTop;
    ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, 10);
    if (stage.index === 2) {
      // Kitchen checkerboard floor.
      for (let x = 0; x < VIEW_WIDTH; x += 64) {
        for (let y = GROUND_Y + 10; y < VIEW_HEIGHT; y += 64) {
          if (((x / 64 + y / 64) | 0) % 2 === 0) {
            ctx.fillStyle = 'rgba(255,255,255,0.18)';
            ctx.fillRect(x, y, 64, 64);
          }
        }
      }
    } else {
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 24; i += 1) {
        const gx = ((i * 97 - distance * 20) % 1400 + 1400) % 1400 - 60;
        ctx.beginPath();
        ctx.moveTo(gx, GROUND_Y + 26);
        ctx.lineTo(gx + 26, GROUND_Y + 26);
        ctx.stroke();
      }
    }
  }

  function drawFence(o) {
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(o.x, o.y + 8, 6, o.h - 8);
    ctx.fillRect(o.x + o.w - 6, o.y + 8, 6, o.h - 8);
    ctx.fillStyle = '#8a5f33';
    ctx.fillRect(o.x - 4, o.y, o.w + 8, 12);
    ctx.fillRect(o.x - 4, o.y + 30, o.w + 8, 12);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(o.x + 3, o.y + 2, 3, 0, Math.PI * 2);
    ctx.arc(o.x + o.w - 3, o.y + 2, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawMud(o) {
    ctx.fillStyle = '#5d4023';
    ctx.beginPath();
    ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2, o.w / 2, o.h / 2 + 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a5230';
    ctx.beginPath();
    ctx.ellipse(o.x + o.w / 2 - 18, o.y + o.h / 2, 18, 5, 0, 0, Math.PI * 2);
    ctx.ellipse(o.x + o.w / 2 + 24, o.y + o.h / 2 + 2, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawKnife(o) {
    if (o.state === 'warning') {
      // Telegraph: a glint and a dashed marker where it will land.
      const pulse = 0.5 + 0.5 * Math.sin(o.t * 30);
      ctx.fillStyle = `rgba(255,80,60,${0.35 + pulse * 0.4})`;
      ctx.beginPath();
      ctx.moveTo(o.x + o.w / 2, o.y + 30);
      ctx.lineTo(o.x + o.w / 2 - 22, 130);
      ctx.lineTo(o.x + o.w / 2 + 22, 130);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#d42a1e';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(o.x + o.w / 2, 120);
      ctx.lineTo(o.x + o.w / 2, GROUND_Y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', o.x + o.w / 2, 150);
      return;
    }
    ctx.save();
    ctx.translate(o.x + o.w / 2, o.y + o.h / 2);
    if (o.state === 'falling') ctx.rotate(0.5);
    // Blade
    ctx.fillStyle = '#dfe6ea';
    ctx.beginPath();
    ctx.moveTo(0, -o.h / 2);
    ctx.lineTo(10, -o.h / 2 + 26);
    ctx.lineTo(10, o.h / 2 - 18);
    ctx.lineTo(-10, o.h / 2 - 18);
    ctx.lineTo(-10, -o.h / 2 + 26);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8a979e';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Handle
    ctx.fillStyle = '#3a2a1a';
    roundRect(ctx, -9, o.h / 2 - 20, 18, 20, 4);
    ctx.fill();
    ctx.restore();
    if (o.state === 'stuck') {
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      ctx.beginPath();
      ctx.ellipse(o.x + o.w / 2, GROUND_Y + 4, 18, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawOven(o, time) {
    ctx.fillStyle = '#3f3a36';
    roundRect(ctx, o.x, o.y, o.w, o.h, 8);
    ctx.fill();
    ctx.fillStyle = '#57504a';
    roundRect(ctx, o.x + 8, o.y + 8, o.w - 16, 34, 6);
    ctx.fill();
    // Door window with fire inside.
    ctx.fillStyle = '#1d1a18';
    roundRect(ctx, o.x + 14, o.y + 50, o.w - 28, 44, 6);
    ctx.fill();
    const flame = 0.6 + 0.4 * Math.sin(time * 9 + o.x);
    ctx.fillStyle = `rgba(255,${Math.floor(120 + 80 * flame)},20,0.9)`;
    ctx.beginPath();
    ctx.moveTo(o.x + 26, o.y + 88);
    ctx.quadraticCurveTo(o.x + 38, o.y + 58, o.x + 52, o.y + 88);
    ctx.moveTo(o.x + 52, o.y + 88);
    ctx.quadraticCurveTo(o.x + 66, o.y + 62, o.x + 78, o.y + 88);
    ctx.fill();
    ctx.fillStyle = '#c8c2ba';
    ctx.fillRect(o.x + 18, o.y + 16, 30, 8);
    ctx.fillRect(o.x + o.w - 48, o.y + 16, 30, 8);
    // Flames licking out of the top.
    ctx.fillStyle = '#ff7b1c';
    for (let i = 0; i < 3; i += 1) {
      const fx = o.x + 24 + i * 28;
      const fh = 18 + 10 * Math.sin(time * 7 + i * 2);
      ctx.beginPath();
      ctx.moveTo(fx, o.y);
      ctx.quadraticCurveTo(fx + 6, o.y - fh, fx + 12, o.y);
      ctx.fill();
    }
  }

  function drawHaystack(o) {
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.moveTo(o.x, o.y + o.h);
    ctx.quadraticCurveTo(o.x + o.w / 2, o.y - 30, o.x + o.w, o.y + o.h);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#a8761f';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      const sx = o.x + 14 + i * 16;
      ctx.beginPath();
      ctx.moveTo(sx, o.y + o.h - 6);
      ctx.quadraticCurveTo(sx + 4, o.y + 30, sx + 8, o.y + 4);
      ctx.stroke();
    }
  }

  function drawCorn(cob, time) {
    const bobY = cob.y + Math.sin(cob.bob) * 4;
    ctx.fillStyle = '#f6c453';
    ctx.beginPath();
    ctx.ellipse(cob.x + 15, bobY + 20, 11, 18, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cob.x + 8, bobY + 10);
    ctx.lineTo(cob.x + 22, bobY + 30);
    ctx.moveTo(cob.x + 22, bobY + 10);
    ctx.lineTo(cob.x + 8, bobY + 30);
    ctx.stroke();
    ctx.fillStyle = '#5d8a3c';
    ctx.beginPath();
    ctx.moveTo(cob.x + 15, bobY + 36);
    ctx.lineTo(cob.x + 8, bobY + 46);
    ctx.lineTo(cob.x + 22, bobY + 46);
    ctx.closePath();
    ctx.fill();
  }

  function drawTurkey(turkey, time) {
    const x = turkey.x;
    const y = turkey.y;
    const ducking = turkey.ducking || turkey.hidden;
    const h = ducking ? TURKEY_DUCK_HEIGHT : TURKEY_HEIGHT;
    const flash = turkey.invuln > 0 && Math.floor(time * 14) % 2 === 0;
    if (flash) ctx.globalAlpha = 0.35;
    // Tail feathers, fanned.
    ctx.fillStyle = '#8a5a2b';
    for (let i = -2; i <= 2; i += 1) {
      ctx.save();
      ctx.translate(x + 12, y + h - 18);
      ctx.rotate(i * 0.32 - 0.5);
      ctx.beginPath();
      ctx.ellipse(0, -26, 9, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#c98a3f';
    for (let i = -1; i <= 1; i += 1) {
      ctx.save();
      ctx.translate(x + 12, y + h - 18);
      ctx.rotate(i * 0.3 - 0.5);
      ctx.beginPath();
      ctx.ellipse(0, -22, 6, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Legs, alternating while running; tucked under the body when airborne.
    const legSwing = turkey.onGround ? Math.sin(turkey.runPhase * 2) * 10 : 0;
    const legEndY = turkey.onGround ? GROUND_Y : y + h + 4;
    const legKick = turkey.onGround ? 0 : 9;
    ctx.strokeStyle = '#e2703a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 26, y + h - 8);
    ctx.lineTo(x + 26 + legSwing - legKick, legEndY);
    ctx.moveTo(x + 40, y + h - 8);
    ctx.lineTo(x + 40 - legSwing + legKick, legEndY);
    ctx.stroke();
    // Body.
    ctx.fillStyle = '#6b4423';
    ctx.beginPath();
    ctx.ellipse(x + 31, y + h - 20, 30, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing.
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(x + 28, y + h - 22, 16, 10, -0.3, 0, Math.PI * 2);
    ctx.fill();
    // Neck and head.
    ctx.fillStyle = '#6b4423';
    ctx.beginPath();
    ctx.ellipse(x + 52, y + 14, 9, 16, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.arc(x + 56, y + 2, 11, 0, Math.PI * 2);
    ctx.fill();
    // Beak and wattle.
    ctx.fillStyle = '#f6a21c';
    ctx.beginPath();
    ctx.moveTo(x + 64, y - 2);
    ctx.lineTo(x + 76, y + 3);
    ctx.lineTo(x + 64, y + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d42a1e';
    ctx.beginPath();
    ctx.ellipse(x + 62, y + 12, 4, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    // Eye.
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x + 58, y - 2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d1a18';
    ctx.beginPath();
    ctx.arc(x + 59, y - 2, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (turkey.hidden) {
      ctx.fillStyle = 'rgba(20,20,20,0.45)';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HIDDEN', x + 31, y - 16);
    }
  }

  function drawFarmer(farmer, time) {
    const box = farmerBox(farmer);
    if (box.x + box.w < -20) return;
    const legSwing = Math.sin(farmer.runPhase) * 8;
    const x = box.x;
    const y = box.y;
    // Legs.
    ctx.strokeStyle = '#2f4d7a';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x + 20, y + 62);
    ctx.lineTo(x + 20 + legSwing, GROUND_Y);
    ctx.moveTo(x + 38, y + 62);
    ctx.lineTo(x + 38 - legSwing, GROUND_Y);
    ctx.stroke();
    // Overalls and shirt.
    ctx.fillStyle = '#2f4d7a';
    ctx.fillRect(x + 10, y + 40, 38, 26);
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(x + 8, y + 18, 42, 26);
    // Arms reaching forward, pitchfork in hand.
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x + 44, y + 26);
    ctx.lineTo(x + 62, y + 40);
    ctx.stroke();
    ctx.strokeStyle = '#8a979e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 60, y + 8);
    ctx.lineTo(x + 66, y + 62);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 56, y + 8);
    ctx.lineTo(x + 56, y + 22);
    ctx.moveTo(x + 62, y + 6);
    ctx.lineTo(x + 62, y + 20);
    ctx.moveTo(x + 68, y + 8);
    ctx.lineTo(x + 68, y + 22);
    ctx.stroke();
    // Head, beard, hat.
    ctx.fillStyle = '#e8b88a';
    ctx.beginPath();
    ctx.arc(x + 29, y + 10, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8e8e8';
    ctx.beginPath();
    ctx.arc(x + 29, y + 18, 10, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#f6c453';
    ctx.beginPath();
    ctx.ellipse(x + 29, y - 2, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x + 16, y - 20, 26, 18);
    ctx.fillStyle = '#1d1a18';
    ctx.beginPath();
    ctx.arc(x + 33, y + 8, 2, 0, Math.PI * 2);
    ctx.fill();
    if (farmer.state === 'searching') {
      ctx.fillStyle = '#1d1a18';
      ctx.font = 'bold 28px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('?', x + 29, y - 30);
    }
    if (farmer.state === 'caught') {
      ctx.fillStyle = '#1d1a18';
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('GOTCHA!', x + 29, y - 30);
    }
  }

  function drawParticles(particles) {
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life * 1.2);
      ctx.fillStyle = p.kind === 'feather' ? '#c98a3f' : '#e8dcc8';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.kind === 'feather' ? 5 : 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawHearts(lives) {
    for (let i = 0; i < 3; i += 1) {
      const hx = 1150 - i * 44;
      const hy = 44;
      ctx.fillStyle = i < lives ? '#e63946' : 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.moveTo(hx, hy + 10);
      ctx.bezierCurveTo(hx - 14, hy - 4, hx - 6, hy - 14, hx, hy - 4);
      ctx.bezierCurveTo(hx + 6, hy - 14, hx + 14, hy - 4, hx, hy + 10);
      ctx.fill();
    }
  }

  function drawHud(state, screen, muted) {
    // Score and distance, top left.
    ctx.fillStyle = 'rgba(20,16,10,0.55)';
    roundRect(ctx, 16, 14, 330, 92, 12);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'left';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(`SCORE ${Math.floor(state.score)}`, 32, 50);
    ctx.font = 'bold 22px sans-serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(`${formatDistance(state.distance)}  ·  CORN ${state.cornCollected}`, 32, 84);
    // Lives, top right.
    drawHearts(state.lives);
    // Stage + progress to the forest, top centre.
    const stage = stageFor(state.distance);
    ctx.fillStyle = 'rgba(20,16,10,0.55)';
    roundRect(ctx, 460, 14, 400, 60, 12);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(stage.name, 640, 40);
    const progress = escapeProgress(state.distance, 1500);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(ctx, 480, 52, 260, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#7bc96f';
    roundRect(ctx, 480, 52, 260 * progress, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('FOREST', 752, 61);
    // Farmer meter, bottom centre.
    const heat = state.farmer.heat;
    ctx.fillStyle = 'rgba(20,16,10,0.55)';
    roundRect(ctx, 430, 736, 420, 44, 12);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('FARMER', 446, 764);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(ctx, 540, 748, 240, 18, 9);
    ctx.fill();
    ctx.fillStyle = heat > 70 ? '#e63946' : heat > 40 ? '#f6a21c' : '#7bc96f';
    roundRect(ctx, 540, 748, 240 * (heat / 100), 18, 9);
    ctx.fill();
    if (state.farmer.spotted) {
      ctx.fillStyle = '#ffdf3d';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SPOTTED!', 640, 722);
    }
    // On-screen buttons (not on the end screen — the run is over).
    if (screen !== SCREEN_OVER) {
      drawButton(BUTTONS.hide, !muted);
      drawButton(BUTTONS.jump, true);
      drawPauseButton();
    }
    if (muted) {
      ctx.fillStyle = 'rgba(20,16,10,0.55)';
      roundRect(ctx, 1130, 18, 64, 50, 10);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('MUTE', 1162, 49);
    }
  }

  function drawButton(box, enabled) {
    ctx.fillStyle = enabled ? 'rgba(20,16,10,0.55)' : 'rgba(20,16,10,0.3)';
    roundRect(ctx, box.x, box.y, box.w, box.h, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 2;
    roundRect(ctx, box.x, box.y, box.w, box.h, 12);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(box.label, box.x + box.w / 2, box.y + box.h / 2 + 7);
  }

  function drawPauseButton() {
    const box = BUTTONS.pause;
    ctx.fillStyle = 'rgba(20,16,10,0.55)';
    roundRect(ctx, box.x, box.y, box.w, box.h, 10);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillRect(box.x + 14, box.y + 12, 7, 26);
    ctx.fillRect(box.x + 29, box.y + 12, 7, 26);
  }

  function drawBanner(text, subtext) {
    ctx.fillStyle = 'rgba(20,16,10,0.6)';
    roundRect(ctx, 340, 200, 600, 130, 16);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 52px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(text, 640, 258);
    ctx.fillStyle = '#fff';
    ctx.font = '22px sans-serif';
    ctx.fillText(subtext, 640, 300);
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(43,29,18,0.45)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 96px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TURKEY TROT', 640, 210);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText('— The Great Escape —', 640, 268);
    ctx.font = '22px sans-serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText('Outrun the farmer. Dodge the oven and the carving knives.', 640, 320);
    ctx.fillText('Reach the forest gate, 1500 m away, to escape Thanksgiving dinner.', 640, 352);
    ctx.fillStyle = '#fff';
    ctx.font = '20px sans-serif';
    ctx.fillText('SPACE / ↑ / W or CLICK — jump      ↓ / S or HIDE — duck & hide in hay', 640, 420);
    ctx.fillText('← / → — slow down / sprint      P — pause      M — mute', 640, 452);
    ctx.fillStyle = '#ffdf3d';
    ctx.font = 'bold 30px sans-serif';
    const blink = Math.floor(state.time * 2) % 2 === 0;
    if (blink) ctx.fillText('PRESS SPACE OR CLICK TO START', 640, 530);
    if (best.score > 0 || best.distance > 0) {
      ctx.fillStyle = '#fff';
      ctx.font = '20px sans-serif';
      ctx.fillText(`Best: ${Math.floor(best.score)} pts · ${formatDistance(best.distance)}`, 640, 580);
    }
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '18px sans-serif';
    ctx.fillText('Corn is +50. Haystacks hide you from the farmer. Mind the knives.', 640, 630);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20,16,10,0.6)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    drawBanner('PAUSED', 'Press P or click to keep running');
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(20,16,10,0.62)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    const escaped = state.reason === 'escaped';
    ctx.fillStyle = escaped ? '#7bc96f' : '#ff6b5e';
    ctx.font = 'bold 84px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', 640, 240);
    ctx.fillStyle = '#fff';
    ctx.font = '26px sans-serif';
    ctx.fillText(
      escaped
        ? 'You reached the forest gate — no Thanksgiving dinner for you!'
        : `The farmer got you at ${formatDistance(state.distance)}.`,
      640, 300,
    );
    ctx.font = 'bold 30px sans-serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(`SCORE ${Math.floor(state.score)}`, 640, 380);
    ctx.font = '22px sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(
      `${formatDistance(state.distance)}  ·  ${state.cornCollected} corn  ·  ${Math.floor(state.time)}s`,
      640, 420,
    );
    if (Math.floor(state.score) >= best.score && state.score > 0) {
      ctx.fillStyle = '#ffdf3d';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('NEW BEST!', 640, 462);
    } else if (best.score > 0) {
      ctx.fillStyle = '#fff';
      ctx.font = '20px sans-serif';
      ctx.fillText(`Best: ${Math.floor(best.score)} pts · ${formatDistance(best.distance)}`, 640, 462);
    }
    ctx.fillStyle = '#ffdf3d';
    ctx.font = 'bold 28px sans-serif';
    const blink = Math.floor(state.time * 2) % 2 === 0;
    if (blink) ctx.fillText('PRESS SPACE OR CLICK TO RUN AGAIN', 640, 540);
  }

  function drawObstacle(o, time) {
    if (o.kind === 'fence') drawFence(o);
    else if (o.kind === 'mud') drawMud(o);
    else if (o.kind === 'haybale') drawHayBale(o.x + o.w / 2, o.y + o.h, 1.25);
    else if (o.kind === 'knife') drawKnife(o);
    else if (o.kind === 'oven') drawOven(o, time);
    else if (o.kind === 'haystack') drawHaystack(o);
  }

  return {
    draw(state, screen, best, muted) {
      frame();
      const stage = stageFor(state.distance);
      drawSky(stage, state.distancePx);
      drawScenery(stage, state.distancePx);
      drawGround(stage, state.distancePx);
      for (const cob of state.hazards.corn) {
        if (!cob.taken) drawCorn(cob, state.time);
      }
      for (const obstacle of state.hazards.obstacles) {
        if (obstacle.state !== 'gone') drawObstacle(obstacle, state.time);
      }
      drawTurkey(state.turkey, state.time);
      drawFarmer(state.farmer, state.time);
      drawParticles(state.particles);
      if (state.flashes > 0) {
        ctx.fillStyle = `rgba(230,57,70,${state.flashes * 1.2})`;
        ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
      }
      drawHud(state, screen, muted);
      if (state.stageBanner > 0 && screen === SCREEN_PLAY) {
        drawBanner(stage.name, stage.index === 0 ? 'The farmyard — mind the fences' : stage.index === 1 ? 'The barn — the farmer is angrier' : 'The kitchen — ovens and knives!');
      }
      if (screen === SCREEN_TITLE) drawTitle(state, best);
      else if (screen === SCREEN_PAUSED) drawPaused();
      else if (screen === SCREEN_OVER) drawOver(state, best);
    },
  };
}
