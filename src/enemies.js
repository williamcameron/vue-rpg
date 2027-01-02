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
  { id: 'crag-troll', name: 'Crag troll', maxHp: 52, damage: 9, rewards: { gold: 24, xp: 55, loot: { 'crag-shield': 1, 'healing-potion': 1 } } },
  { id: 'stone-crawler', name: 'Stone crawler', maxHp: 20, damage: 4, recommendedLevel: 4, rewards: { gold: 9, xp: 18, loot: { 'stone-mail': 1, 'cave-shard': 1 } } },
  { id: 'shadow-acolyte', name: 'Shadow acolyte', maxHp: 24, damage: 5, recommendedLevel: 4, rewards: { gold: 12, xp: 24, loot: { 'echo-crystal': 1, 'shadow-charm': 1, 'healing-potion': 1 } } },
  { id: 'cavern-brute', name: 'Cavern brute', maxHp: 30, damage: 6, recommendedLevel: 5, rewards: { gold: 15, xp: 32, loot: { 'steel-sabre': 1, 'healing-potion': 1 } } },
  { id: 'snow-wraith', name: 'Snow wraith', maxHp: 46, damage: 8, recommendedLevel: 8, rewards: { gold: 21, xp: 45, loot: { 'rime-crystal': 1, 'rime-ring': 1 } } },
  { id: 'ridge-giant', name: 'Ridge giant', maxHp: 58, damage: 10, recommendedLevel: 9, rewards: { gold: 28, xp: 60, loot: { 'peak-hammer': 1, 'giant-core': 1, 'healing-potion': 1 } } },
  { id: 'citadel-hound', name: 'Citadel hound', maxHp: 62, damage: 10, rewards: { gold: 28, xp: 60, loot: { 'obsidian-fang': 1, 'healing-potion': 1 } } },
  { id: 'rune-knight', name: 'Rune knight', maxHp: 72, damage: 11, rewards: { gold: 35, xp: 75, loot: { 'citadel-mail': 1, 'rune-shield': 1 } } },
  { id: 'void-mage', name: 'Void mage', maxHp: 66, damage: 12, rewards: { gold: 32, xp: 70, loot: { 'void-essence': 1, 'eclipse-staff': 1, 'healing-potion': 1 } } },
  { id: 'citadel-regent', name: 'Citadel regent', maxHp: 100, damage: 10, guard: 3, rageDamage: 4, rewards: { gold: 100, xp: 120, loot: { 'regent-seal': 1 } } }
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
  { x: 7, y: 5, enemyId: 'goblin-chieftain' },
  { x: 4, y: 1, enemyId: 'stone-crawler' },
  { x: 4, y: 2, enemyId: 'shadow-acolyte' },
  { x: 4, y: 4, enemyId: 'cavern-brute' }
]
export const ironpeakEncounters = [
  { x: 3, y: 1, enemyId: 'frost-wolf' },
  { x: 7, y: 2, enemyId: 'iron-sentinel' },
  { x: 7, y: 5, enemyId: 'crag-troll' },
  { x: 4, y: 3, enemyId: 'snow-wraith' },
  { x: 4, y: 4, enemyId: 'ridge-giant' }
]
export const citadelEncounters = [
  { x: 3, y: 1, enemyId: 'citadel-hound' },
  { x: 6, y: 2, enemyId: 'rune-knight' },
  { x: 5, y: 4, enemyId: 'void-mage' },
  { x: 7, y: 5, enemyId: 'citadel-regent' }
]
export const regionEncounters = { Forest: forestEncounters, Cave: caveEncounters, Ironpeak: ironpeakEncounters, Citadel: citadelEncounters }

export function guarded(enemy, hp) {
  return !!enemy?.guard && hp > enemy.maxHp / 2
}
export function enemyAt(location, x, y) {
  if (typeof location !== 'string' || !Object.hasOwn(regionEncounters, location)) return undefined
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
