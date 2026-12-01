// Emberwick Vale — world generation and entity helpers.
// Everything is procedural from one seed, so a screenshot query can rebuild the same vale.
import { CONFIG } from './config.js';

// Small deterministic PRNG (mulberry32) so the world is identical for a given seed.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function scatter(rand, count, w, h, margin, minGap, placed) {
  const pts = [];
  let guard = 0;
  while (pts.length < count && guard < count * 40) {
    guard++;
    const x = margin + rand() * (w - margin * 2);
    const y = margin + rand() * (h - margin * 2);
    let ok = true;
    for (const p of placed) {
      const dx = p.x - x;
      const dy = p.y - y;
      if (dx * dx + dy * dy < minGap * minGap) { ok = false; break; }
    }
    if (ok) { pts.push({ x, y }); placed.push({ x, y }); }
  }
  return pts;
}

// The pond is a fixed ellipse in the north-west quarter; resources keep clear of it.
export function inPond(x, y) {
  const cx = 560;
  const cy = 430;
  const rx = 300;
  const ry = 190;
  const dx = (x - cx) / rx;
  const dy = (y - cy) / ry;
  return dx * dx + dy * dy < 1;
}

export function createWorld(seedText) {
  const seed = hashSeed(seedText);
  const rand = mulberry32(seed);
  const { worldWidth: W, worldHeight: H } = CONFIG;
  const placed = [];
  const world = {
    seed: seedText,
    width: W,
    height: H,
    trees: [],
    rocks: [],
    bushes: [],
    mushrooms: [],
    fibers: [],
    flowers: [],
    pond: { x: 560, y: 430, rx: 300, ry: 190 },
    campfires: [],
    shelters: [],
    wolves: [],
    drops: [],
    particles: [],
    floaters: [],
  };

  for (const p of scatter(rand, 64, W, H, 70, 90, placed)) {
    if (inPond(p.x, p.y)) continue;
    world.trees.push({
      x: p.x, y: p.y, kind: rand() < 0.55 ? 'pine' : 'oak',
      hp: 3, maxHp: 3, sway: rand() * Math.PI * 2, size: 0.85 + rand() * 0.5,
    });
  }
  for (const p of scatter(rand, 26, W, H, 70, 110, placed)) {
    if (inPond(p.x, p.y)) continue;
    world.rocks.push({ x: p.x, y: p.y, hp: 3, maxHp: 3, size: 0.8 + rand() * 0.5 });
  }
  for (const p of scatter(rand, 22, W, H, 70, 120, placed)) {
    if (inPond(p.x, p.y)) continue;
    world.bushes.push({ x: p.x, y: p.y, berries: 3, maxBerries: 3, sway: rand() * Math.PI * 2 });
  }
  for (const p of scatter(rand, 18, W, H, 70, 90, placed)) {
    if (inPond(p.x, p.y)) continue;
    world.mushrooms.push({ x: p.x, y: p.y, amount: 2 });
  }
  for (const p of scatter(rand, 26, W, H, 70, 70, placed)) {
    if (inPond(p.x, p.y)) continue;
    world.fibers.push({ x: p.x, y: p.y, amount: 2 });
  }
  for (const p of scatter(rand, 90, W, H, 50, 46, placed)) {
    if (inPond(p.x, p.y)) continue;
    world.flowers.push({ x: p.x, y: p.y, color: ['#e86a92', '#f2d06b', '#ffffff', '#c98bf0'][Math.floor(rand() * 4)], phase: rand() * Math.PI * 2 });
  }

  // A pre-rendered ground layer: grass mottle, dirt patches and the pond, drawn once.
  world.ground = document.createElement('canvas');
  world.ground.width = W;
  world.ground.height = H;
  const g = world.ground.getContext('2d');
  g.fillStyle = '#5d7d43';
  g.fillRect(0, 0, W, H);
  const groundRand = mulberry32(seed ^ 0x9e3779b9);
  for (let i = 0; i < 2600; i++) {
    const x = groundRand() * W;
    const y = groundRand() * H;
    const r = 6 + groundRand() * 26;
    g.fillStyle = groundRand() < 0.5 ? 'rgba(70,100,50,0.35)' : 'rgba(140,160,90,0.28)';
    g.beginPath();
    g.ellipse(x, y, r, r * 0.6, groundRand() * 3, 0, Math.PI * 2);
    g.fill();
  }
  for (let i = 0; i < 26; i++) {
    const x = groundRand() * W;
    const y = groundRand() * H;
    const r = 14 + groundRand() * 34;
    g.fillStyle = 'rgba(120,90,55,0.30)';
    g.beginPath();
    g.ellipse(x, y, r, r * 0.55, groundRand() * 3, 0, Math.PI * 2);
    g.fill();
  }
  // Pond water with a sandy rim.
  g.fillStyle = '#cbb98a';
  g.beginPath();
  g.ellipse(world.pond.x, world.pond.y, world.pond.rx + 16, world.pond.ry + 12, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#4d7d99';
  g.beginPath();
  g.ellipse(world.pond.x, world.pond.y, world.pond.rx, world.pond.ry, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.14)';
  g.beginPath();
  g.ellipse(world.pond.x - 60, world.pond.y - 40, 150, 46, -0.3, 0, Math.PI * 2);
  g.fill();
  // World edge: a ring of dark pines marking the vale boundary.
  g.strokeStyle = 'rgba(30,50,28,0.55)';
  g.lineWidth = 26;
  g.strokeRect(13, 13, W - 26, H - 26);
  return world;
}

export function dist(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

// Nearest gatherable node of any kind within reach of (x, y).
export function nearestNode(world, x, y, range) {
  let best = null;
  let bestD = range;
  const consider = (list, kind) => {
    for (const n of list) {
      const d = dist(x, y, n.x, n.y);
      if (d < bestD) { bestD = d; best = { kind, node: n, d }; }
    }
  };
  consider(world.trees, 'tree');
  consider(world.rocks, 'rock');
  consider(world.bushes, 'bush');
  consider(world.mushrooms, 'mushroom');
  consider(world.fibers, 'fiber');
  return best;
}

export function addFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color: color || '#ffffff', life: 1.4, maxLife: 1.4 });
}

export function burst(world, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 90;
    world.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30,
      life: 0.5 + Math.random() * 0.4, maxLife: 0.9, color, size: 2 + Math.random() * 3,
    });
  }
}
