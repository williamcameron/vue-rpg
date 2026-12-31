export const enemyTypes = [
  { id: 'goblin', name: 'Goblin', icon: '👺', maxHp: 9, damage: 2, rewards: { gold: 3, xp: 5, loot: { 'iron-sword': 1 } } },
  { id: 'moss-slime', name: 'Moss slime', icon: '💧', maxHp: 6, damage: 1, rewards: { gold: 2, xp: 3, loot: { 'moss-gel': 1 } } },
  { id: 'wild-wolf', name: 'Wild wolf', icon: '🐺', maxHp: 9, damage: 3, rewards: { gold: 5, xp: 8, loot: { 'wolf-pelt': 1 } } },
  { id: 'thorn-wisp', name: 'Thorn wisp', icon: '✨', maxHp: 6, damage: 2, rewards: { gold: 4, xp: 6, loot: { 'healing-potion': 1 } } },
  { id: 'stone-beetle', name: 'Stone beetle', icon: '🪲', maxHp: 12, damage: 2, rewards: { gold: 6, xp: 10, loot: { 'healing-potion': 1, 'beetle-shell': 1 } } },
  { id: 'cave-bat', name: 'Cave bat', icon: '🦇', maxHp: 12, damage: 3, rewards: { gold: 5, xp: 10, loot: { 'healing-potion': 1 } } },
  { id: 'goblin-guard', name: 'Goblin guard', icon: '⚔', maxHp: 18, damage: 4, rewards: { gold: 8, xp: 15, loot: { 'iron-shield': 1 } } },
  { id: 'goblin-chieftain', name: 'Goblin chieftain', icon: '👑', maxHp: 30, damage: 4, rageDamage: 2, rewards: { gold: 24, xp: 30, loot: { 'chieftain-medal': 1 } } },
  { id: 'frost-wolf', name: 'Frost wolf', maxHp: 32, damage: 7, rewards: { gold: 14, xp: 30, loot: { 'frostweave-armour': 1, 'healing-potion': 1 } } },
  { id: 'iron-sentinel', name: 'Iron sentinel', maxHp: 42, damage: 8, rewards: { gold: 18, xp: 40, loot: { 'ironpeak-blade': 1, 'ironpeak-ore': 1 } } },
  { id: 'crag-troll', name: 'Crag troll', maxHp: 52, damage: 9, rewards: { gold: 24, xp: 55, loot: { 'crag-shield': 1, 'healing-potion': 1 } } }
]

export const forestEncounters = [
  { x: 0, y: 0, enemyId: 'goblin' },
  { x: 1, y: 2, enemyId: 'moss-slime' },
  { x: 5, y: 2, enemyId: 'wild-wolf' },
  { x: 5, y: 4, enemyId: 'thorn-wisp' },
  { x: 7, y: 5, enemyId: 'stone-beetle' }
]

export const caveEncounters = [
  { x: 2, y: 1, enemyId: 'cave-bat' },
  { x: 6, y: 2, enemyId: 'goblin-guard' },
  { x: 7, y: 5, enemyId: 'goblin-chieftain' }
]
export const ironpeakEncounters = [
  { x: 3, y: 1, enemyId: 'frost-wolf' },
  { x: 7, y: 2, enemyId: 'iron-sentinel' },
  { x: 7, y: 5, enemyId: 'crag-troll' }
]
export const regionEncounters = { Forest: forestEncounters, Cave: caveEncounters, Ironpeak: ironpeakEncounters }
export function enemyAt(location, x, y) {
  if (!Object.hasOwn(regionEncounters, location)) return undefined
  const site = regionEncounters[location].find(site => site.x === x && site.y === y)
  return enemyById(site?.enemyId)
}
export function enraged(enemy, hp) {
  return !!enemy?.rageDamage && hp > 0 && hp <= enemy.maxHp / 2
}

export function enemyById(id) {
  return enemyTypes.find(enemy => enemy.id === id)
}

export function forestEnemyAt(x, y) {
  return enemyAt('Forest', x, y)
}
