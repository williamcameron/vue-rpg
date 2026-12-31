// Terrain symbols are the single source for both region layouts.
export const villageRows = [
  'pgttggttg',
  'pgcggiggg',
  'ppppppppp',
  'gggwpgggg',
  'gcggpggsg',
  'ttggppptt'
]

export const forestRows = [
  'pptttgttg',
  'gptggggtg',
  'gpppppgpg',
  'tttggpggg',
  'gggggptgg',
  'ttgggpppg'
]

export const regionRows = { Village: villageRows, Forest: forestRows }

export const villageTiles = {
  p: { kind: 'path', label: 'Path', icon: '', walkable: true },
  g: { kind: 'grass', label: 'Grass', icon: '', walkable: true },
  t: { kind: 'tree', label: 'Tree', icon: '🌳', walkable: false },
  c: { kind: 'building', label: 'Cottage', icon: '🏠', walkable: false },
  i: { kind: 'building', label: 'Inn', icon: '🏡', walkable: false },
  w: { kind: 'well', label: 'Village well', icon: '⛲', walkable: false },
  s: { kind: 'building', label: 'Workshop', icon: '🛖', walkable: false }
}

export function regionTileAt(location, x, y) {
  if (!Object.hasOwn(regionRows, location) || !Number.isSafeInteger(x) || !Number.isSafeInteger(y) || x < 0 || y < 0) return null
  return villageTiles[regionRows[location][y]?.[x]] ?? null
}

export function regionDisplayPosition(location, position) {
  return regionTileAt(location, position?.x, position?.y)?.walkable ? position : { x: 0, y: 0 }
}

export function atRegionGate(location, position) {
  if (!Object.hasOwn(regionRows, location)) return false
  const { x, y } = regionDisplayPosition(location, position)
  return x === 0 && y === 0
}

export function villageTileAt(x, y) {
  return regionTileAt('Village', x, y)
}

export function villageDisplayPosition(position) {
  return regionDisplayPosition('Village', position)
}

// The inn is the 'i' building on the village map.
export const villageInn = { x: 5, y: 1 }

export const villageNpcs = [
  { id: 'elder', name: 'Elder Mira', x: 2, y: 1, dialogue: 'Welcome to Oakwood! The forest beyond our village is restless. Prepare carefully, and return here if you need to recover.' },
  { id: 'merchant', name: 'Merchant Bram', x: 7, y: 4, dialogue: 'Adventurers always need supplies. Buy gear and potions here, or sell unwanted loot for gold.' }
]

export function canTalkToNpc(game, npc) {
  if (!npc || game.location !== 'Village' || !game.hp || game.enemy) return false
  const { x, y } = villageDisplayPosition(game.position)
  return Math.abs(npc.x - x) + Math.abs(npc.y - y) === 1
}

export function villageDialogue(game, id) {
  const npc = villageNpcs.find(npc => npc.id === id)
  return canTalkToNpc(game, npc) ? npc.name + ': ' + npc.dialogue : null
}
