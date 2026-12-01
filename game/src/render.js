// Emberwick Vale — all drawing: the vale, its creatures, the night, and the HUD.
// Canvas 2D only, system fonts only, nothing loaded over the network.
import { CONFIG, itemDef } from './config.js';
import { clamp, dist } from './world.js';

function daylight(timeOfDay) {
  // 0 = dawn, 0.25 = noon, 0.5 = dusk, 0.75 = deep night. Returns 0..1 light.
  const t = timeOfDay;
  if (t < 0.42) return 1;
  if (t < 0.55) return 1 - (t - 0.42) / 0.13;
  if (t < 0.92) return 0;
  return (t - 0.92) / 0.08;
}

export function timeLabel(timeOfDay) {
  const t = timeOfDay;
  if (t < 0.08) return 'Dawn';
  if (t < 0.38) return 'Day';
  if (t < 0.5) return 'Dusk';
  if (t < 0.62) return 'Nightfall';
  if (t < 0.92) return 'Night';
  return 'Pre-dawn';
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 5);
  ctx.fill();
  ctx.fillStyle = '#2b2b26';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
}

export function drawGame(ctx, state, world, viewW, viewH, nowSec) {
  const p = state.player;
  const camX = clamp(p.x - viewW / 2, 0, world.width - viewW);
  const camY = clamp(p.y - viewH / 2, 0, world.height - viewH);
  ctx.clearRect(0, 0, viewW, viewH);
  ctx.save();
  ctx.translate(-camX, -camY);

  // Ground (pre-rendered) and world edge vignette.
  ctx.drawImage(world.ground, 0, 0);
  ctx.strokeStyle = 'rgba(20,34,18,0.5)';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, world.width - 10, world.height - 10);

  const light = daylight(state.timeOfDay);
  const night = 1 - light;

  // Flowers and fiber tufts (flat, under everything).
  for (const f of world.flowers) {
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const f of world.fibers) {
    ctx.strokeStyle = '#b9c25e';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(f.x + i * 4, f.y);
      ctx.lineTo(f.x + i * 5, f.y - 12 - Math.abs(i));
      ctx.stroke();
    }
  }

  // Mushrooms.
  for (const m of world.mushrooms) {
    ctx.fillStyle = '#e8e0c8';
    ctx.fillRect(m.x - 2, m.y - 8, 4, 8);
    ctx.fillStyle = '#c65a4e';
    ctx.beginPath();
    ctx.arc(m.x, m.y - 8, 7, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(m.x - 3, m.y - 12, 2, 2);
    ctx.fillRect(m.x + 2, m.y - 11, 2, 2);
  }

  // Berry bushes.
  for (const b of world.bushes) {
    const sway = Math.sin(nowSec * 1.2 + b.sway) * 2;
    ctx.fillStyle = '#3f6b2f';
    ctx.beginPath();
    ctx.arc(b.x + sway, b.y - 8, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4d8038';
    ctx.beginPath();
    ctx.arc(b.x - 8 + sway, b.y - 14, 12, 0, Math.PI * 2);
    ctx.arc(b.x + 9 + sway, b.y - 13, 11, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < b.berries; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.6;
      ctx.fillStyle = '#d94f6a';
      ctx.beginPath();
      ctx.arc(b.x + Math.cos(a) * 12 + sway, b.y - 10 + Math.sin(a) * 8, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Rocks.
  for (const r of world.rocks) {
    ctx.fillStyle = '#7e858e';
    ctx.beginPath();
    ctx.ellipse(r.x, r.y - 6, 20 * r.size, 14 * r.size, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9aa0a8';
    ctx.beginPath();
    ctx.ellipse(r.x - 4, r.y - 10, 12 * r.size, 8 * r.size, 0.2, 0, Math.PI * 2);
    ctx.fill();
    if (r.hp < r.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(r.x - 16, r.y - 30, 32, 4);
      ctx.fillStyle = '#e8b13c';
      ctx.fillRect(r.x - 16, r.y - 30, 32 * (r.hp / r.maxHp), 4);
    }
  }

  // Shelters (lean-tos).
  for (const s of world.shelters) {
    ctx.fillStyle = '#6b4a2a';
    ctx.fillRect(s.x - 26, s.y - 26, 5, 26);
    ctx.fillRect(s.x + 21, s.y - 26, 5, 26);
    ctx.fillStyle = '#8a6a3f';
    ctx.beginPath();
    ctx.moveTo(s.x - 34, s.y - 22);
    ctx.lineTo(s.x + 34, s.y - 22);
    ctx.lineTo(s.x + 28, s.y - 46);
    ctx.lineTo(s.x - 28, s.y - 46);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5d4023';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(s.x + i * 12 - 4, s.y - 24);
      ctx.lineTo(s.x + i * 12 - 2, s.y - 44);
      ctx.stroke();
    }
    ctx.fillStyle = '#4d8038';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y + 2, 30, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Campfires.
  for (const f of world.campfires) {
    ctx.fillStyle = '#7e858e';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(f.x + Math.cos(a) * 20, f.y + Math.sin(a) * 12, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#6b4a2a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(f.x - 12, f.y + 4);
    ctx.lineTo(f.x + 12, f.y - 4);
    ctx.moveTo(f.x - 12, f.y - 4);
    ctx.lineTo(f.x + 12, f.y + 4);
    ctx.stroke();
    if (f.lit) {
      const fl = 1 + Math.sin(nowSec * 9 + f.x) * 0.18 + Math.sin(nowSec * 23) * 0.08;
      ctx.fillStyle = 'rgba(242,140,40,0.85)';
      ctx.beginPath();
      ctx.ellipse(f.x, f.y - 12 * fl, 10 * fl, 16 * fl, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd76b';
      ctx.beginPath();
      ctx.ellipse(f.x, f.y - 9 * fl, 5.5 * fl, 9 * fl, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Trees (sorted with the player and wolves below by y for a little depth).
  const actors = [];
  for (const t of world.trees) actors.push({ y: t.y, draw: () => drawTree(ctx, t, nowSec) });
  for (const w of world.wolves) actors.push({ y: w.y, draw: () => drawWolf(ctx, w, nowSec, night) });
  actors.push({ y: p.y, draw: () => drawPlayer(ctx, state, nowSec) });
  actors.sort((a, b) => a.y - b.y);
  for (const a of actors) a.draw();

  // Drops (meat / items on the ground).
  for (const d of world.drops) {
    ctx.fillStyle = itemDef(d.id).color;
    ctx.beginPath();
    ctx.arc(d.x, d.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Particles and floating text.
  for (const pt of world.particles) {
    ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const fl of world.floaters) {
    ctx.globalAlpha = clamp(fl.life / fl.maxLife, 0, 1);
    ctx.fillStyle = fl.color;
    ctx.fillText(fl.text, fl.x, fl.y);
  }
  ctx.globalAlpha = 1;

  // Axe swing arc.
  if (p.swingT > 0) {
    const prog = 1 - p.swingT / p.swingMax;
    const base = Math.atan2(p.faceY, p.faceX);
    const ang = base - 1.1 + prog * 2.2;
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 8, 52, ang - 0.5, ang + 0.5);
    ctx.stroke();
  }

  // Gather progress ring on the nearest node.
  if (state.gather) {
    const g = state.gather;
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(g.x, g.y - 30, 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * g.progress);
    ctx.stroke();
    ctx.strokeStyle = '#ffd76b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(g.x, g.y - 30, 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * g.progress);
    ctx.stroke();
  }

  // Interaction hint: nearest node in reach.
  if (state.nearNode && state.started && !state.over) {
    const n = state.nearNode;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    const label = n.kind === 'tree' ? 'Click to chop — wood' : n.kind === 'rock' ? 'Click to mine — stone' : 'Hold E to gather';
    const w = ctx.measureText(label).width + 18;
    roundRect(ctx, n.node.x - w / 2, n.node.y - 62, w, 22, 6);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, n.node.x, n.node.y - 47);
  }

  ctx.restore();

  // ---- Night darkness with pools of light around the player and campfires ----
  if (night > 0.02) {
    const lightCanvas = drawGame._light || (drawGame._light = document.createElement('canvas'));
    if (lightCanvas.width !== viewW || lightCanvas.height !== viewH) {
      lightCanvas.width = viewW;
      lightCanvas.height = viewH;
    }
    const lc = lightCanvas.getContext('2d');
    lc.clearRect(0, 0, viewW, viewH);
    lc.globalCompositeOperation = 'source-over';
    lc.fillStyle = `rgba(6,10,34,${0.62 * night})`;
    lc.fillRect(0, 0, viewW, viewH);
    lc.globalCompositeOperation = 'destination-out';
    const holes = [{ x: p.x - camX, y: p.y - 8 - camY, r: CONFIG.playerLightRadius }];
    for (const f of world.campfires) {
      if (f.lit) holes.push({ x: f.x - camX, y: f.y - 10 - camY, r: CONFIG.campfireLightRadius });
    }
    for (const h of holes) {
      const grad = lc.createRadialGradient(h.x, h.y, 10, h.x, h.y, h.r);
      grad.addColorStop(0, 'rgba(0,0,0,1)');
      grad.addColorStop(0.75, 'rgba(0,0,0,0.85)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      lc.fillStyle = grad;
      lc.beginPath();
      lc.arc(h.x, h.y, h.r, 0, Math.PI * 2);
      lc.fill();
    }
    ctx.drawImage(lightCanvas, 0, 0);
    // Stars at night.
    if (night > 0.4) {
      ctx.fillStyle = `rgba(255,255,255,${0.5 * night})`;
      for (let i = 0; i < 40; i++) {
        const sx = ((i * 173 + 41) % viewW);
        const sy = ((i * 311 + 97) % (viewH * 0.5));
        ctx.fillRect(sx, sy, 2, 2);
      }
    }
  }

  drawHud(ctx, state, viewW, viewH, nowSec, light);
}

function drawTree(ctx, t, nowSec) {
  const sway = Math.sin(nowSec * 0.9 + t.sway) * 1.5;
  ctx.fillStyle = '#5d4023';
  ctx.fillRect(t.x - 4 * t.size, t.y - 18 * t.size, 8 * t.size, 18 * t.size);
  if (t.kind === 'pine') {
    ctx.fillStyle = '#2f5d33';
    for (let i = 0; i < 3; i++) {
      const w = (34 - i * 9) * t.size;
      const y = t.y - (16 + i * 20) * t.size;
      ctx.beginPath();
      ctx.moveTo(t.x + sway - w / 2, y);
      ctx.lineTo(t.x + sway, y - 26 * t.size);
      ctx.lineTo(t.x + sway + w / 2, y);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.fillStyle = '#4d7d33';
    ctx.beginPath();
    ctx.arc(t.x + sway, t.y - 34 * t.size, 22 * t.size, 0, Math.PI * 2);
    ctx.arc(t.x - 14 * t.size + sway, t.y - 22 * t.size, 14 * t.size, 0, Math.PI * 2);
    ctx.arc(t.x + 14 * t.size + sway, t.y - 22 * t.size, 14 * t.size, 0, Math.PI * 2);
    ctx.fill();
  }
  if (t.hp < t.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(t.x - 16, t.y - 62 * t.size, 32, 4);
    ctx.fillStyle = '#e8b13c';
    ctx.fillRect(t.x - 16, t.y - 62 * t.size, 32 * (t.hp / t.maxHp), 4);
  }
}

function drawWolf(ctx, w, nowSec, night) {
  const bob = Math.sin(nowSec * 8 + w.x) * 2;
  ctx.fillStyle = '#3a3340';
  ctx.beginPath();
  ctx.ellipse(w.x, w.y - 10 + bob, 26, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head toward the player.
  const hx = w.x + Math.cos(w.angle) * 24;
  const hy = w.y - 12 + bob + Math.sin(w.angle) * 10;
  ctx.beginPath();
  ctx.arc(hx, hy, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(hx - 6, hy - 9);
  ctx.lineTo(hx - 9, hy - 17);
  ctx.lineTo(hx - 1, hy - 11);
  ctx.moveTo(hx + 6, hy - 9);
  ctx.lineTo(hx + 9, hy - 17);
  ctx.lineTo(hx + 1, hy - 11);
  ctx.fill();
  // Tail.
  ctx.strokeStyle = '#3a3340';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(w.x - Math.cos(w.angle) * 24, w.y - 12 + bob);
  ctx.lineTo(w.x - Math.cos(w.angle) * 36, w.y - 20 + bob + Math.sin(nowSec * 3) * 4);
  ctx.stroke();
  // Glowing eyes.
  ctx.fillStyle = night > 0.3 ? '#ff5a4e' : '#ffb13c';
  ctx.beginPath();
  ctx.arc(hx + Math.cos(w.angle) * 4 - 3, hy - 2, 2.2, 0, Math.PI * 2);
  ctx.arc(hx + Math.cos(w.angle) * 4 + 3, hy - 2, 2.2, 0, Math.PI * 2);
  ctx.fill();
  if (w.hp < w.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(w.x - 16, w.y - 34, 32, 4);
    ctx.fillStyle = '#ff5a4e';
    ctx.fillRect(w.x - 16, w.y - 34, 32 * (w.hp / w.maxHp), 4);
  }
}

function drawPlayer(ctx, state, nowSec) {
  const p = state.player;
  const bob = p.moving ? Math.sin(nowSec * 10) * 2 : 0;
  const aim = Math.atan2(p.faceY, p.faceX);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 4, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak.
  ctx.fillStyle = '#7a5a34';
  ctx.beginPath();
  ctx.moveTo(p.x - 13, p.y + 6);
  ctx.lineTo(p.x, p.y - 22 + bob);
  ctx.lineTo(p.x + 13, p.y + 6);
  ctx.closePath();
  ctx.fill();
  // Hood and face.
  ctx.fillStyle = '#8a6a3f';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 22 + bob, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b1d12';
  ctx.beginPath();
  ctx.arc(p.x + Math.cos(aim) * 3, p.y - 21 + bob + Math.sin(aim) * 2, 6.5, 0, Math.PI * 2);
  ctx.fill();
  // Axe in the aiming hand.
  const hx = p.x + Math.cos(aim) * 20;
  const hy = p.y - 10 + bob + Math.sin(aim) * 14;
  const swing = p.swingT > 0 ? (1 - p.swingT / p.swingMax) * 1.6 - 0.8 : 0;
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(aim + Math.PI / 2 + swing);
  ctx.strokeStyle = '#6b4a2a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -18);
  ctx.stroke();
  ctx.fillStyle = '#c8ccd2';
  ctx.beginPath();
  ctx.moveTo(-2, -18);
  ctx.lineTo(10, -14);
  ctx.lineTo(10, -22);
  ctx.lineTo(-2, -24);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, state, viewW, viewH, nowSec, light) {
  const pad = 16;
  ctx.textBaseline = 'alphabetic';

  // Top-left status panel.
  ctx.fillStyle = 'rgba(12,18,12,0.72)';
  roundRect(ctx, pad, pad, 300, 96, 10);
  ctx.fill();
  ctx.fillStyle = '#ffd76b';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`EMBERWICK VALE — Day ${state.day}`, pad + 12, pad + 22);
  bar(ctx, pad + 12, pad + 32, 276, 16, state.hp / 100, '#d94f4f', `Health ${Math.ceil(state.hp)}`);
  bar(ctx, pad + 12, pad + 54, 276, 16, state.hunger / 100, '#e8a13c', `Hunger ${Math.ceil(state.hunger)}`);
  if (state.wolvesDriven > 0) {
    ctx.fillStyle = '#cfe3b0';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(`Gloomhounds driven off: ${state.wolvesDriven}`, pad + 12, pad + 88);
  }

  // Top-right day/night dial.
  const cx = viewW - 62;
  const cy = 58;
  ctx.fillStyle = 'rgba(12,18,12,0.72)';
  ctx.beginPath();
  ctx.arc(cx, cy, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd76b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 34, 0, Math.PI * 2);
  ctx.stroke();
  const ang = -Math.PI / 2 + state.timeOfDay * Math.PI * 2;
  const sx = cx + Math.cos(ang) * 34;
  const sy = cy + Math.sin(ang) * 34;
  ctx.fillStyle = light > 0.5 ? '#ffd76b' : '#dfe6ff';
  ctx.beginPath();
  ctx.arc(sx, sy, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(timeLabel(state.timeOfDay), cx, cy + 62);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3b0';
  ctx.fillText(state.timeOfDay < 0.5 ? 'gather & build' : 'stay by the fire', cx, cy + 78);

  // Objective line, top centre.
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(12,18,12,0.72)';
  const objW = ctx.measureText(state.objective).width + 24;
  roundRect(ctx, viewW / 2 - objW / 2, pad, objW, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillText(state.objective, viewW / 2, pad + 18);

  // Toast message.
  if (state.message && state.messageT > 0) {
    ctx.globalAlpha = clamp(state.messageT, 0, 1);
    ctx.font = 'bold 15px system-ui, sans-serif';
    const mw = ctx.measureText(state.message).width + 28;
    ctx.fillStyle = 'rgba(12,18,12,0.8)';
    roundRect(ctx, viewW / 2 - mw / 2, 52, mw, 28, 8);
    ctx.fill();
    ctx.fillStyle = '#ffd76b';
    ctx.fillText(state.message, viewW / 2, 71);
    ctx.globalAlpha = 1;
  }

  // Inventory bar, bottom centre.
  const slots = ['wood', 'stone', 'fiber', 'berry', 'mushroom', 'meat', 'meal'];
  const slotW = 64;
  const totalW = slots.length * slotW + 8;
  const bx = viewW / 2 - totalW / 2;
  const by = viewH - 78;
  ctx.fillStyle = 'rgba(12,18,12,0.72)';
  roundRect(ctx, bx, by, totalW, 54, 10);
  ctx.fill();
  slots.forEach((id, i) => {
    const x = bx + 8 + i * slotW;
    const def = itemDef(id);
    const count = state.inv[id] || 0;
    ctx.fillStyle = count > 0 ? def.color : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(x + 20, by + 20, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(String(count), x + 36, by + 25);
    ctx.fillStyle = '#cfe3b0';
    ctx.font = '10px system-ui, sans-serif';
    ctx.fillText(def.name, x + 2, by + 46);
  });
  ctx.fillStyle = '#cfe3b0';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('1–4 eat food · B campfire (5 wood + 3 stone) · N shelter (8 wood + 4 fiber) · C cook by a fire', viewW / 2, viewH - 8);

  // Controls hint, bottom-left.
  ctx.fillStyle = 'rgba(12,18,12,0.6)';
  roundRect(ctx, pad, viewH - 40, 250, 28, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WASD / arrows move · mouse aim · click chop & fight · E gather', pad + 10, viewH - 22);

  // Score, bottom-right.
  ctx.fillStyle = 'rgba(12,18,12,0.6)';
  roundRect(ctx, viewW - 190, viewH - 40, 174, 28, 8);
  ctx.fill();
  ctx.fillStyle = '#ffd76b';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`Score ${state.score} · Built ${state.built}`, viewW - 26, viewH - 22);

  // Title screen.
  if (!state.started) {
    ctx.fillStyle = 'rgba(8,12,20,0.78)';
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd76b';
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.fillText('EMBERWICK VALE', viewW / 2, viewH / 2 - 110);
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('A small survival game — gather by day, build a fire, survive the gloomhounds by night.', viewW / 2, viewH / 2 - 66);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = '#cfe3b0';
    ctx.fillText('Chop trees for wood · mine rocks for stone · pick berries and mushrooms to eat', viewW / 2, viewH / 2 - 28);
    ctx.fillText('Build a campfire (B) to keep the gloomhounds away · build a shelter (N) to rest and heal', viewW / 2, viewH / 2 - 2);
    ctx.fillText('Cook berries by the fire (C) for a filling meal · survive as many days as you can', viewW / 2, viewH / 2 + 24);
    ctx.fillStyle = '#ffd76b';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('Click or press Enter to begin', viewW / 2, viewH / 2 + 80);
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillStyle = '#9fb3c8';
    ctx.fillText('WASD move · mouse aim · click chop / fight · E gather · 1–4 eat · B fire · N shelter · C cook', viewW / 2, viewH / 2 + 112);
  }

  // Game over.
  if (state.over) {
    ctx.fillStyle = 'rgba(10,6,8,0.8)';
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff6b5e';
    ctx.font = 'bold 48px system-ui, sans-serif';
    ctx.fillText('THE VALE CLAIMS YOU', viewW / 2, viewH / 2 - 60);
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(`You survived ${state.day - 1} day${state.day - 1 === 1 ? '' : 's'} · score ${state.score} · drove off ${state.wolvesDriven} gloomhounds`, viewW / 2, viewH / 2 - 16);
    ctx.fillStyle = '#ffd76b';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('Press R to try again', viewW / 2, viewH / 2 + 32);
  }
}
