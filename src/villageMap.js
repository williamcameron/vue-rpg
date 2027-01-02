// Terrain symbols are the single source for region layouts.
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

export const caveRows = [
  'pprrrrrrr',
  'rpppprrrr',
  'rprrppppr',
  'rppprrprr',
  'rrrpppppr',
  'rrrrrrppr'
]

export const ironpeakRows = [
  'pprrrrrrr',
  'rnpppnrrr',
  'rnrrnppnr',
  'rpppnrrnr',
  'rrrnppppr',
  'rrrrrnnpr'
]

export const citadelRows = [
  'ppbbbbbbb',
  'bdpppdbbb',
  'bdbbpppdb',
  'bdpppbbdb',
  'bbbdpppdb',
  'bbbbbddpb'
]

export const regionRows = { Village: villageRows, Forest: forestRows, Cave: caveRows, Ironpeak: ironpeakRows, Citadel: citadelRows }
export const regionNames = { Village: 'Oakwood Village', Forest: 'Whispering Forest', Cave: 'Goblin Cave', Ironpeak: 'Ironpeak Pass', Citadel: 'Dark Citadel' }
export const caveEntrance = { x: 8, y: 5 }
export function atCaveEntrance(game) {
  const { x, y } = game.position
  return game.location === 'Forest' && x === caveEntrance.x && y === caveEntrance.y
}

export const ironpeakEntrance = { x: 6, y: 5 }
export function atIronpeakEntrance(game) {
  const { x, y } = game.position
  return game.location === 'Cave' && x === ironpeakEntrance.x && y === ironpeakEntrance.y
}

export const citadelEntrance = { x: 6, y: 5 }

export function atCitadelEntrance(game) {
  const { x, y } = game.position
  return game.location === 'Ironpeak' && x === citadelEntrance.x && y === citadelEntrance.y
}

// UI metadata for the next region; the actual gate rules remain in game.js.
export function onwardGate(location, { caveUnlocked, ironpeakUnlocked, citadelUnlocked } = {}) {
  if (location === 'Forest') return { ...caveEntrance, name: regionNames.Cave, locked: !caveUnlocked }
  if (location === 'Cave') return { ...ironpeakEntrance, name: regionNames.Ironpeak, locked: !ironpeakUnlocked }
  if (location === 'Ironpeak') return { ...citadelEntrance, name: regionNames.Citadel, locked: !citadelUnlocked }
  return null
}

export const villageTiles = {
  p: { kind: 'path', label: 'Path', icon: '', walkable: true },
  g: { kind: 'grass', label: 'Grass', icon: '', walkable: true },
  t: { kind: 'tree', label: 'Tree', icon: '🌳', walkable: false },
  c: { kind: 'building', label: 'Cottage', icon: '🏠', walkable: false },
  i: { kind: 'building', label: 'Inn', icon: '🏡', walkable: false },
  w: { kind: 'well', label: 'Village well', icon: '⛲', walkable: false },
  s: { kind: 'building', label: 'Workshop', icon: '🛖', walkable: false },
  r: { kind: 'rock', label: 'Rock wall', icon: '', walkable: false },
  n: { kind: 'snow', label: 'Snow', icon: '', walkable: true },
  b: { kind: 'battlement', label: 'Battlement', icon: '', walkable: false },
  d: { kind: 'flagstone', label: 'Flagstone', icon: '', walkable: true }
}

export function regionTileAt(location, x, y) {
  if (typeof location !== 'string' || !Object.hasOwn(regionRows, location) || !Number.isSafeInteger(x) || !Number.isSafeInteger(y) || x < 0 || y < 0) return null
  return villageTiles[regionRows[location][y]?.[x]] ?? null
}

export function regionDisplayPosition(location, position) {
  return regionTileAt(location, position?.x, position?.y)?.walkable ? position : { x: 0, y: 0 }
}

export function atRegionGate(location, position) {
  return typeof location === 'string' && Object.hasOwn(regionRows, location) && position?.x === 0 && position?.y === 0
}

export function villageTileAt(x, y) {
  return regionTileAt('Village', x, y)
}

export function villageDisplayPosition(position) {
  return regionDisplayPosition('Village', position)
}

// The inn is the 'i' building on the village map.
export const villageInn = { x: 5, y: 1, name: 'Oakwood Inn' }

export const villageNpcs = [
  { id: 'elder', name: 'Elder Mira', x: 2, y: 1, dialogue: 'Welcome to Oakwood! The forest beyond our village is restless. Prepare carefully, and return here if you need to recover.' },
  { id: 'merchant', name: 'Merchant Bram', x: 7, y: 4, dialogue: 'Adventurers always need supplies. Buy gear and potions here, or sell unwanted loot for gold.' }
]

export function villageDestinationAt(x, y) {
  return [...villageNpcs, villageInn].find(site => site.x === x && site.y === y)
}

export function canTalkToNpc(game, npc) {
  if (!npc || game.location !== 'Village' || !game.hp || game.enemy) return false
  const { x, y } = villageDisplayPosition(game.position)
  return Math.abs(npc.x - x) + Math.abs(npc.y - y) === 1
}

export function villageDialogue(game, id) {
  const npc = villageNpcs.find(npc => npc.id === id)
  return canTalkToNpc(game, npc) ? npc.name + ': ' + npc.dialogue : null
}

// Shared by actual movement and read-only route guidance.
export const movementOffsets = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }

// Scoped to the focused movement area; modified shortcuts and native activation keys are untouched.
export function movementDirection(event) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return null
  const keys = { arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right' }
  const key = event.key.toLowerCase()
  return Object.hasOwn(keys, key) ? keys[key] : null
}
