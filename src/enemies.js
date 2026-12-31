export const enemyTypes = [
  { id: 'goblin', name: 'Goblin', icon: '👺', maxHp: 9, damage: 2, rewards: { gold: 3, xp: 5, loot: { 'iron-sword': 1 } } },
  { id: 'moss-slime', name: 'Moss slime', icon: '💧', maxHp: 6, damage: 1, rewards: { gold: 2, xp: 3, loot: { 'moss-gel': 1 } } },
  { id: 'wild-wolf', name: 'Wild wolf', icon: '🐺', maxHp: 9, damage: 3, rewards: { gold: 5, xp: 8, loot: { 'wolf-pelt': 1 } } },
  { id: 'thorn-wisp', name: 'Thorn wisp', icon: '✨', maxHp: 6, damage: 2, rewards: { gold: 4, xp: 6, loot: { 'healing-potion': 1 } } },
  { id: 'stone-beetle', name: 'Stone beetle', icon: '🪲', maxHp: 12, damage: 2, rewards: { gold: 6, xp: 10, loot: { 'healing-potion': 1, 'beetle-shell': 1 } } }
]

export const forestEncounters = [
  { x: 0, y: 0, enemyId: 'goblin' },
  { x: 1, y: 2, enemyId: 'moss-slime' },
  { x: 5, y: 2, enemyId: 'wild-wolf' },
  { x: 5, y: 4, enemyId: 'thorn-wisp' },
  { x: 7, y: 5, enemyId: 'stone-beetle' }
]

export function enemyById(id) {
  return enemyTypes.find(enemy => enemy.id === id)
}

export function forestEnemyAt(x, y) {
  const site = forestEncounters.find(site => site.x === x && site.y === y)
  return enemyById(site?.enemyId)
}
