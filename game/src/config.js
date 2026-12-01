// Emberwick Vale — shared tuning constants.
// A small, original top-down survival game: gather by day, build a fire, survive the gloomhounds by night.
export const CONFIG = {
  worldWidth: 2600,
  worldHeight: 1800,
  viewWidth: 1280,
  viewHeight: 800,
  dayLengthSec: 150,
  playerSpeed: 210,
  playerRadius: 18,
  axeRange: 78,
  axeArc: 1.9,
  axeCooldownSec: 0.34,
  axeDamage: 1,
  wolfSpeed: 132,
  wolfRadius: 20,
  wolfDamage: 9,
  wolfAttackCooldownSec: 0.9,
  wolfHealth: 3,
  campfireLightRadius: 230,
  playerLightRadius: 150,
  campfireCost: { wood: 5, stone: 3 },
  shelterCost: { wood: 8, fiber: 4 },
  hungerDrainPerSec: 100 / 240,
  hungerEatBerry: 14,
  hungerEatMushroom: 10,
  hungerEatMeal: 42,
  hungerEatMeat: 18,
  healthRegenNearShelter: 2.2,
  starveDamagePerSec: 3,
  wolfSpawnPerNight: 3,
};

export const ITEMS = [
  { id: 'wood', name: 'Wood', color: '#b07a3e' },
  { id: 'stone', name: 'Stone', color: '#9aa0a8' },
  { id: 'fiber', name: 'Fiber', color: '#c9d66b' },
  { id: 'berry', name: 'Berries', color: '#d94f6a' },
  { id: 'mushroom', name: 'Mushroom', color: '#e8e0c8' },
  { id: 'meat', name: 'Gloom meat', color: '#a34d5e' },
  { id: 'meal', name: 'Cooked meal', color: '#f2a541' },
];

export function itemDef(id) {
  return ITEMS.find((i) => i.id === id) || { id, name: id, color: '#ffffff' };
}
