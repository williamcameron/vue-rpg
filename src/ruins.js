// A directed six-room expedition. Layouts are chosen by the persisted 32-bit seed;
// only the current room's neighbours can be entered. Existing enemies supply combat and loot.
export const ruinId = 'ruins'
export const ruinTemplate = {
  name: 'Echoing ruins',
  reward: 90,
  noRest: true,
  description: 'Enter from Oakwood after the campaign. Choose a route, explore the old halls and defeat the guardian. Potions allowed; fleeing or resting forfeits the run.'
}

const layouts = [
  {
    name: 'Sunken Archive',
    safe: { name: 'Flooded passage', enemy: 'frost-wolf', text: 'A lone prowler patrols the shallow water.' },
    risk: { name: 'Runic vault', enemy: 'rune-knight', text: 'A formidable sentinel guards a cache of expedition treasure.' },
    lore: { name: 'Scribe’s alcove', text: 'A weathered inscription tells of the archivists who kept Oakwood’s history safe during the long winter.' },
    hall: { name: 'Silent gallery', enemy: 'citadel-hound', text: 'A hound watches the final door.' },
    guardian: { name: 'Archive guardian', enemy: 'void-mage', text: 'The guardian has awakened. Defeat it to recover the archive.' }
  },
  {
    name: 'Ember Observatory',
    safe: { name: 'Broken stair', enemy: 'iron-sentinel', text: 'An old sentinel stands among the fallen stones.' },
    risk: { name: 'Ember chamber', enemy: 'void-mage', text: 'A dangerous mage protects the observatory’s hidden treasure.' },
    lore: { name: 'Star chamber', text: 'The ceiling preserves a map of the stars once used by healers and travellers to find their way home.' },
    hall: { name: 'Ashen courtyard', enemy: 'crag-troll', text: 'A troll blocks the way to the central tower.' },
    guardian: { name: 'Observatory guardian', enemy: 'rune-knight', text: 'An armoured guardian holds the final chamber.' }
  }
]

const links = { entry: ['safe', 'risk'], safe: ['lore'], risk: ['lore'], lore: ['hall'], hall: ['guardian'], guardian: [] }
const validSeed = seed => Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff
const validRoom = id => typeof id === 'string' && Object.hasOwn(links, id)

export function ruinLayout(seed) {
  if (!validSeed(seed)) return null
  return layouts[seed % layouts.length]
}

export function ruinRoom(seed, id) {
  if (!validRoom(id)) return null
  const layout = ruinLayout(seed)
  if (!layout) return null
  const room = id === 'entry' ? { name: layout.name + ' entrance', text: 'Choose a safer passage or brave a stronger enemy for a larger reward.' } : layout[id]
  return { id, ...room, next: links[id] }
}

export function newRuinRun(seed = Math.floor(Math.random() * 0x100000000)) {
  if (!validSeed(seed)) return null
  return { id: ruinId, status: 'active', turns: 0, seed, path: ['entry'], cleared: true }
}

export const ruinComplete = run => run.path.at(-1) === 'guardian' && run.cleared
export const ruinReward = run => ruinTemplate.reward + (run.path[1] === 'risk' ? 35 : 0)

export function currentRuinRoom(game) {
  const run = game.expeditions?.run
  return game.location === 'Ruin' && run?.id === ruinId ? ruinRoom(run.seed, run.path.at(-1)) : null
}

export function nextRuinRoom(game, id) {
  const run = game.expeditions?.run
  const current = currentRuinRoom(game)
  if (!current || run.status !== 'active' || !run.cleared || !game.hp || game.enemy || !current.next.includes(id)) return false
  const room = ruinRoom(run.seed, id)
  game.expeditions = { ...game.expeditions, run: { ...run, path: [...run.path, id], cleared: !room.enemy } }
  return true
}

export function clearRuinRoom(game, enemyId) {
  const run = game.expeditions?.run
  const room = currentRuinRoom(game)
  if (!room || run.status !== 'active' || run.cleared || room.enemy !== enemyId) return
  const next = { ...run, cleared: true }
  if (ruinComplete(next)) next.status = 'complete'
  game.expeditions = { ...game.expeditions, run: next }
}

export function decodeRuinRun(game, raw) {
  if (!validSeed(raw.seed) || !Array.isArray(raw.path) || raw.path.length < 1 || raw.path.length > 5 ||
    raw.path[0] !== 'entry' || typeof raw.cleared !== 'boolean' || !raw.path.every(validRoom)) return null
  if (raw.path.some((id, index) => index > 0 && !links[raw.path[index - 1]].includes(id))) return null
  const room = ruinRoom(raw.seed, raw.path.at(-1))
  if (!room.enemy && !raw.cleared) return null
  const battles = raw.path.slice(0, -1).filter(id => !!ruinRoom(raw.seed, id).enemy).length + (room.enemy && raw.cleared ? 1 : 0)
  if (raw.turns < battles) return null
  if (['complete', 'claimed'].includes(raw.status) !== ruinComplete(raw) && !['failed', 'abandoned'].includes(raw.status)) return null
  if (raw.status === 'failed' && ruinComplete(raw)) return null
  if (raw.status === 'active') {
    if (game.location !== 'Ruin' || (game.enemy && (raw.cleared || game.enemyId !== room.enemy))) return null
  } else if (game.location === 'Ruin' && (raw.status !== 'complete' || game.enemy)) return null
  return { id: ruinId, status: raw.status, turns: raw.turns, seed: raw.seed, path: [...raw.path], cleared: raw.cleared, ...(raw.status === 'failed' ? { reason: raw.reason } : {}) }
}

export function ruinDetails(game) {
  const run = game.expeditions?.run
  if (run?.id !== ruinId) return null
  const room = ruinRoom(run.seed, run.path.at(-1))
  return {
    layout: ruinLayout(run.seed).name, room, cleared: run.cleared, visited: run.path.map(id => ruinRoom(run.seed, id).name),
    choices: run.status === 'active' && run.cleared && !game.enemy ? room.next.map(id => ruinRoom(run.seed, id)) : []
  }
}
