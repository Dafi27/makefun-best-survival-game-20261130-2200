// Emberwick Vale — game state, loop, input, gathering, building and the gloomhounds.
// Original survival game written for the make.fun best-survival-game bounty.
import { CONFIG, itemDef } from './config.js';
import { createWorld, nearestNode, dist, clamp, addFloater, burst, inPond } from './world.js';
import { drawGame, timeLabel } from './render.js';
import { Sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const sfx = new Sfx();

const params = new URLSearchParams(location.search);
const SEED = params.get('seed') || 'emberwick-1';
const SHOT = params.get('shot') || '';

function freshState(world) {
  return {
    started: false,
    over: false,
    shotMode: SHOT !== '',
    day: 1,
    timeOfDay: 0.06,
    hp: 100,
    hunger: 100,
    score: 0,
    built: 0,
    wolvesDriven: 0,
    inv: { wood: 0, stone: 0, fiber: 0, berry: 0, mushroom: 0, meat: 0, meal: 0 },
    player: { x: 1300, y: 950, faceX: 1, faceY: 0, swingT: 0, swingMax: CONFIG.axeCooldownSec, moving: false },
    gather: null,
    nearNode: null,
    message: '',
    messageT: 0,
    objective: 'Gather wood and stone — build a campfire before nightfall',
    nightSpawnedForDay: 0,
    wolvesSpawnedTonight: 0,
  };
}

let world = createWorld(SEED);
let state = freshState(world);

function say(text) {
  state.message = text;
  state.messageT = 3.2;
}

function give(id, n, x, y) {
  state.inv[id] = (state.inv[id] || 0) + n;
  if (x !== undefined) addFloater(world, x, y, `+${n} ${itemDef(id).name}`, '#ffd76b');
}

// ---- Screenshot presets: deterministic staged moments, still real renders of the game ----
function applyShot(name) {
  state.started = true;
  if (name === 'start') {
    state.day = 1;
    state.timeOfDay = 0.06;
    state.player.x = 1300;
    state.player.y = 950;
    world.trees.push({ x: 1420, y: 880, kind: 'pine', hp: 3, maxHp: 3, sway: 0.4, size: 1.1 });
    world.bushes.push({ x: 1160, y: 1020, berries: 3, maxBerries: 3, sway: 0.2 });
    world.rocks.push({ x: 1500, y: 1030, hp: 3, maxHp: 3, size: 1.0 });
    state.objective = 'Gather wood and stone — build a campfire before nightfall';
  } else if (name === 'play') {
    state.day = 2;
    state.timeOfDay = 0.3;
    state.player.x = 1300;
    state.player.y = 950;
    state.player.faceX = 0.9;
    state.player.faceY = -0.4;
    state.player.swingT = 0.2;
    state.inv = { wood: 12, stone: 6, fiber: 4, berry: 5, mushroom: 2, meat: 0, meal: 1 };
    state.score = 18;
    state.built = 1;
    world.campfires.push({ x: 1180, y: 860, lit: true });
    const t = { x: 1420, y: 880, kind: 'oak', hp: 1, maxHp: 3, sway: 0.4, size: 1.15 };
    world.trees.push(t);
    world.bushes.push({ x: 1160, y: 1030, berries: 2, maxBerries: 3, sway: 0.2 });
    world.rocks.push({ x: 1500, y: 1030, hp: 2, maxHp: 3, size: 1.0 });
    state.objective = 'Keep gathering — a shelter (N) will let you rest and heal';
  } else if (name === 'night') {
    state.day = 2;
    state.timeOfDay = 0.78;
    state.hp = 84;
    state.hunger = 62;
    state.player.x = 1300;
    state.player.y = 950;
    state.player.faceX = -0.7;
    state.player.faceY = -0.7;
    state.inv = { wood: 9, stone: 4, fiber: 6, berry: 3, mushroom: 1, meat: 2, meal: 2 };
    state.score = 35;
    state.built = 2;
    state.wolvesDriven = 2;
    world.campfires.push({ x: 1200, y: 880, lit: true });
    world.shelters.push({ x: 1440, y: 1040 });
    world.trees.push({ x: 1420, y: 860, kind: 'pine', hp: 3, maxHp: 3, sway: 0.4, size: 1.1 });
    world.bushes.push({ x: 1140, y: 1040, berries: 1, maxBerries: 3, sway: 0.2 });
    for (const [wx, wy] of [[1010, 720], [1560, 700], [1620, 1180]]) {
      world.wolves.push({ x: wx, y: wy, hp: 3, maxHp: 3, angle: 0, attackCd: 0, state: 'hunt', flash: 0 });
    }
    state.objective = 'Nightfall — stay in the firelight, the gloomhounds are out';
    say('Nightfall — stay in the firelight!');
  }
}

// ---- Input ----
const keys = {};
let mouse = { x: 640, y: 400, down: false };

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - r.left) * (canvas.width / r.width),
    y: (e.clientY - r.top) * (canvas.height / r.height),
  };
}

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  keys[e.key.toLowerCase()] = true;
  if (!state.started && (e.key === 'Enter' || e.key === ' ')) startGame();
  if (state.over && e.key.toLowerCase() === 'r') restart();
  if (!state.started || state.over) return;
  if (e.key === '1') eat('berry');
  if (e.key === '2') eat('mushroom');
  if (e.key === '3') eat('meat');
  if (e.key === '4') eat('meal');
  if (e.key.toLowerCase() === 'b') buildCampfire();
  if (e.key.toLowerCase() === 'n') buildShelter();
  if (e.key.toLowerCase() === 'c') cook();
  if (e.key.toLowerCase() === 'm') { sfx.enabled = !sfx.enabled; say(sfx.enabled ? 'Sound on' : 'Sound off (M to re-enable)'); }
});

window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener('mousemove', (e) => { mouse = canvasPos(e); });
canvas.addEventListener('mousedown', (e) => {
  mouse = canvasPos(e);
  sfx.ensure();
  if (!state.started) { startGame(); return; }
  if (state.over) return;
  swingAxe();
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

function startGame() {
  if (state.started) return;
  state.started = true;
  sfx.ensure();
  sfx.chime();
  say('Day 1 — gather wood and stone before dark');
}

function restart() {
  world = createWorld(SEED);
  state = freshState(world);
  if (SHOT) applyShot(SHOT);
  state.started = true;
  say('A new dawn in the vale — good luck');
}

// ---- Actions ----
function eat(id) {
  if ((state.inv[id] || 0) <= 0) { say(`No ${itemDef(id).name} to eat`); return; }
  const gain = { berry: CONFIG.hungerEatBerry, mushroom: CONFIG.hungerEatMushroom, meat: CONFIG.hungerEatMeat, meal: CONFIG.hungerEatMeal }[id];
  state.inv[id]--;
  state.hunger = clamp(state.hunger + gain, 0, 100);
  if (id === 'meal') state.hp = clamp(state.hp + 8, 0, 100);
  sfx.eat();
  addFloater(world, state.player.x, state.player.y - 30, `+${gain} hunger`, '#9fe08a');
}

function buildCampfire() {
  const c = CONFIG.campfireCost;
  if ((state.inv.wood || 0) < c.wood || (state.inv.stone || 0) < c.stone) {
    say(`Campfire needs ${c.wood} wood and ${c.stone} stone`);
    return;
  }
  const p = state.player;
  const x = p.x + p.faceX * 60;
  const y = p.y + p.faceY * 60;
  if (inPond(x, y)) { say('Too wet here — build on dry ground'); return; }
  for (const f of world.campfires) if (dist(x, y, f.x, f.y) < 90) { say('Too close to another fire'); return; }
  state.inv.wood -= c.wood;
  state.inv.stone -= c.stone;
  world.campfires.push({ x, y, lit: true });
  state.built++;
  state.score += 5;
  sfx.fire();
  burst(world, x, y, '#f28c28', 14);
  say('Campfire lit — its light keeps the gloomhounds back');
  state.objective = 'Build a shelter (N) to rest and heal';
}

function buildShelter() {
  const c = CONFIG.shelterCost;
  if ((state.inv.wood || 0) < c.wood || (state.inv.fiber || 0) < c.fiber) {
    say(`Shelter needs ${c.wood} wood and ${c.fiber} fiber`);
    return;
  }
  const p = state.player;
  const x = p.x + p.faceX * 70;
  const y = p.y + p.faceY * 70;
  if (inPond(x, y)) { say('Too wet here — build on dry ground'); return; }
  for (const s of world.shelters) if (dist(x, y, s.x, s.y) < 110) { say('Too close to another shelter'); return; }
  state.inv.wood -= c.wood;
  state.inv.fiber -= c.fiber;
  world.shelters.push({ x, y });
  state.built++;
  state.score += 5;
  sfx.build();
  say('Shelter built — rest near it to heal');
  state.objective = 'Survive the night — cook meals at the fire (C)';
}

function cook() {
  const p = state.player;
  const fire = world.campfires.find((f) => f.lit && dist(p.x, p.y, f.x, f.y) < 130);
  if (!fire) { say('Stand by a lit campfire to cook'); return; }
  if ((state.inv.berry || 0) > 0) {
    state.inv.berry--;
    give('meal', 1, fire.x, fire.y - 30);
    sfx.eat();
    say('Cooked a berry meal (+42 hunger)');
  } else if ((state.inv.meat || 0) > 0) {
    state.inv.meat--;
    give('meal', 1, fire.x, fire.y - 30);
    sfx.eat();
    say('Cooked a hearty meal (+42 hunger)');
  } else {
    say('Nothing to cook — bring berries or gloom meat');
  }
}

function swingAxe() {
  const p = state.player;
  if (p.swingT > 0) return;
  p.swingT = CONFIG.axeCooldownSec;
  p.swingMax = CONFIG.axeCooldownSec;
  const aim = Math.atan2(p.faceY, p.faceX);
  const reach = CONFIG.axeRange;
  let hit = false;

  // Wolves first.
  for (const w of world.wolves) {
    const d = dist(p.x, p.y, w.x, w.y);
    if (d < reach + 14) {
      const a = Math.atan2(w.y - p.y, w.x - p.x);
      let diff = Math.abs(a - aim);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff < CONFIG.axeArc) {
        w.hp -= CONFIG.axeDamage;
        w.flash = 0.15;
        burst(world, w.x, w.y - 10, '#ff5a4e', 8);
        sfx.wolfHit();
        hit = true;
        if (w.hp <= 0) {
          world.wolves = world.wolves.filter((x) => x !== w);
          world.drops.push({ x: w.x, y: w.y, id: 'meat' });
          state.wolvesDriven++;
          state.score += 5;
          say('Gloomhound driven off! It dropped meat');
        }
      }
    }
  }
  if (hit) return;

  // Trees and rocks.
  const tryNode = (list, yieldId, yieldN, sound) => {
    for (const n of list) {
      const d = dist(p.x, p.y, n.x, n.y);
      if (d < reach + 16) {
        const a = Math.atan2(n.y - p.y, n.x - p.x);
        let diff = Math.abs(a - aim);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        if (diff < CONFIG.axeArc) {
          n.hp -= 1;
          burst(world, n.x, n.y - 10, yieldId === 'wood' ? '#b07a3e' : '#9aa0a8', 8);
          sound();
          give(yieldId, yieldN, n.x, n.y - 30);
          if (n.hp <= 0) {
            const idx = list.indexOf(n);
            list.splice(idx, 1);
            say(yieldId === 'wood' ? 'Tree felled — the vale provides' : 'Rock broken apart');
          }
          return true;
        }
      }
    }
    return false;
  };
  if (tryNode(world.trees, 'wood', 2, () => sfx.chop())) return;
  if (tryNode(world.rocks, 'stone', 2, () => sfx.rock())) return;
  sfx.noise(0.05, 0.05, 1200); // a swing through empty air
}

// ---- Wolves ----
function spawnNightWolves() {
  const count = Math.min(2 + state.day, 6);
  const p = state.player;
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 520 + Math.random() * 160;
    const x = clamp(p.x + Math.cos(a) * r, 60, world.width - 60);
    const y = clamp(p.y + Math.sin(a) * r, 60, world.height - 60);
    world.wolves.push({ x, y, hp: CONFIG.wolfHealth, maxHp: CONFIG.wolfHealth, angle: a, attackCd: 0, state: 'hunt', flash: 0 });
  }
  state.wolvesSpawnedTonight = count;
  sfx.growl();
  say(`Nightfall — ${count} gloomhounds prowl the vale!`);
}

function updateWolves(dt) {
  const p = state.player;
  for (const w of world.wolves) {
    w.attackCd -= dt;
    if (w.flash > 0) w.flash -= dt;
    // Firelight repels them.
    let fleeX = 0;
    let fleeY = 0;
    for (const f of world.campfires) {
      if (!f.lit) continue;
      const d = dist(w.x, w.y, f.x, f.y);
      if (d < CONFIG.campfireLightRadius) {
        fleeX += (w.x - f.x) / d;
        fleeY += (w.y - f.y) / d;
      }
    }
    let mx;
    let my;
    if (fleeX !== 0 || fleeY !== 0) {
      const len = Math.hypot(fleeX, fleeY);
      mx = fleeX / len;
      my = fleeY / len;
      w.state = 'flee';
    } else {
      const d = dist(w.x, w.y, p.x, p.y);
      mx = (p.x - w.x) / (d || 1);
      my = (p.y - w.y) / (d || 1);
      w.state = 'hunt';
      if (d < 30 && w.attackCd <= 0) {
        w.attackCd = CONFIG.wolfAttackCooldownSec;
        state.hp -= CONFIG.wolfDamage;
        sfx.hurt();
        burst(world, p.x, p.y - 10, '#ff5a4e', 10);
        say('A gloomhound bites you!');
        if (state.hp <= 0) { state.hp = 0; gameOver(); }
      }
    }
    const speed = w.state === 'flee' ? CONFIG.wolfSpeed * 1.15 : CONFIG.wolfSpeed;
    w.x = clamp(w.x + mx * speed * dt, 30, world.width - 30);
    w.y = clamp(w.y + my * speed * dt, 30, world.height - 30);
    w.angle = Math.atan2(my, mx);
  }
}

function gameOver() {
  state.over = true;
  sfx.gameOver();
}

// ---- Update ----
function update(dt, nowSec) {
  const p = state.player;
  if (p.swingT > 0) p.swingT -= dt;
  if (state.messageT > 0) state.messageT -= dt;

  // Day/night clock.
  const prev = state.timeOfDay;
  state.timeOfDay += dt / CONFIG.dayLengthSec;
  if (state.timeOfDay >= 1) {
    state.timeOfDay -= 1;
    state.day++;
    state.score += 10;
    state.nightSpawnedForDay = 0;
    // Dawn drives the gloomhounds off.
    if (world.wolves.length > 0) {
      state.wolvesDriven += world.wolves.length;
      state.score += world.wolves.length * 2;
      say(`Dawn of day ${state.day} — the gloomhounds melt away (+10)`);
    } else {
      say(`Dawn of day ${state.day} — a new day in the vale (+10)`);
    }
    world.wolves = [];
    sfx.chime();
    state.objective = state.built === 0
      ? 'Gather wood and stone — build a campfire before nightfall'
      : 'Survive another day — gather, build, and stay fed';
  }
  if (prev < 0.5 && state.timeOfDay >= 0.5 && state.nightSpawnedForDay !== state.day) {
    state.nightSpawnedForDay = state.day;
    spawnNightWolves();
  }

  // Movement.
  let mx = 0;
  let my = 0;
  if (keys['w'] || keys['arrowup']) my -= 1;
  if (keys['s'] || keys['arrowdown']) my += 1;
  if (keys['a'] || keys['arrowleft']) mx -= 1;
  if (keys['d'] || keys['arrowright']) mx += 1;
  p.moving = mx !== 0 || my !== 0;
  if (p.moving) {
    const len = Math.hypot(mx, my);
    let speed = CONFIG.playerSpeed;
    if (inPond(p.x, p.y)) speed *= 0.55; // wading through the pond
    p.x = clamp(p.x + (mx / len) * speed * dt, 40, world.width - 40);
    p.y = clamp(p.y + (my / len) * speed * dt, 40, world.height - 40);
  }

  // Face the mouse.
  const wx = mouse.x + clamp(p.x - canvas.width / 2, 0, world.width - canvas.width);
  const wy = mouse.y + clamp(p.y - canvas.height / 2, 0, world.height - canvas.height);
  const fa = Math.atan2(wy - p.y, wx - p.x);
  p.faceX = Math.cos(fa);
  p.faceY = Math.sin(fa);

  // Nearest node for hints and gathering.
  state.nearNode = nearestNode(world, p.x, p.y, CONFIG.axeRange + 26);

  // Hold E to gather berries, mushrooms and fiber.
  const n = state.nearNode;
  if (keys['e'] && n && (n.kind === 'bush' || n.kind === 'mushroom' || n.kind === 'fiber')) {
    if (!state.gather || state.gather.node !== n.node) {
      state.gather = { node: n.node, kind: n.kind, x: n.node.x, y: n.node.y, progress: 0 };
    }
    state.gather.progress += dt / 0.9;
    if (state.gather.progress >= 1) {
      const node = n.node;
      if (n.kind === 'bush' && node.berries > 0) {
        node.berries--;
        give('berry', 2, node.x, node.y - 30);
        sfx.pickup();
        if (node.berries === 0) world.bushes = world.bushes.filter((b) => b !== node);
      } else if (n.kind === 'mushroom') {
        give('mushroom', 2, node.x, node.y - 20);
        sfx.pickup();
        world.mushrooms = world.mushrooms.filter((m) => m !== node);
      } else if (n.kind === 'fiber') {
        give('fiber', 2, node.x, node.y - 20);
        sfx.pickup();
        world.fibers = world.fibers.filter((f) => f !== node);
      }
      state.gather = null;
    }
  } else {
    state.gather = null;
  }

  // Pick up drops by walking over them.
  for (const d of [...world.drops]) {
    if (dist(p.x, p.y, d.x, d.y) < 30) {
      give(d.id, 1, d.x, d.y - 20);
      sfx.pickup();
      world.drops = world.drops.filter((x) => x !== d);
    }
  }

  // Hunger and health.
  state.hunger = clamp(state.hunger - CONFIG.hungerDrainPerSec * dt, 0, 100);
  if (state.hunger <= 0) {
    state.hp -= CONFIG.starveDamagePerSec * dt;
    if (state.hp <= 0) { state.hp = 0; gameOver(); }
  }
  const nearShelter = world.shelters.some((s) => dist(p.x, p.y, s.x, s.y) < 130);
  if (nearShelter && state.hp < 100 && state.hunger > 20) {
    state.hp = clamp(state.hp + CONFIG.healthRegenNearShelter * dt, 0, 100);
  }

  updateWolves(dt);

  // Particles and floaters.
  for (const pt of [...world.particles]) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 60 * dt;
    pt.life -= dt;
    if (pt.life <= 0) world.particles.splice(world.particles.indexOf(pt), 1);
  }
  for (const fl of [...world.floaters]) {
    fl.y -= 26 * dt;
    fl.life -= dt;
    if (fl.life <= 0) world.floaters.splice(world.floaters.indexOf(fl), 1);
  }

  // Campfire smoke wisps.
  if (Math.random() < dt * 6) {
    const f = world.campfires[Math.floor(Math.random() * world.campfires.length)];
    if (f && f.lit) {
      world.particles.push({ x: f.x + (Math.random() - 0.5) * 8, y: f.y - 18, vx: (Math.random() - 0.5) * 8, vy: -34, life: 0.9, maxLife: 0.9, color: 'rgba(200,200,200,0.6)', size: 3 });
    }
  }
}

// ---- Main loop ----
let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  const nowSec = now / 1000;
  if (state.started && !state.over && !state.shotMode) update(dt, nowSec);
  if (state.shotMode) {
    // Frozen staged moment: only the flame flicker and floaters move.
    if (state.messageT > 0) state.messageT -= dt;
    for (const fl of [...world.floaters]) {
      fl.y -= 26 * dt;
      fl.life -= dt;
      if (fl.life <= 0) world.floaters.splice(world.floaters.indexOf(fl), 1);
    }
  }
  drawGame(ctx, state, world, canvas.width, canvas.height, nowSec);
  requestAnimationFrame(frame);
}

function resize() {
  canvas.width = CONFIG.viewWidth;
  canvas.height = CONFIG.viewHeight;
}
resize();

if (SHOT) applyShot(SHOT);
window.__emberwick = { get state() { return state; }, get world() { return world; } };
requestAnimationFrame(frame);
