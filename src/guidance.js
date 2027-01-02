import { regionTileAt, regionDisplayPosition, movementOffsets, regionNames, villageNpcs, caveEntrance, ironpeakEntrance, citadelEntrance, onwardGate } from './villageMap.js'
import { regionEncounters, enemyById } from './enemies.js'
import { questDefinitions, questStatus, caveUnlocked, ironpeakUnlocked, citadelUnlocked, caveUnlockHint, ironpeakUnlockHint, citadelUnlockHint, bossDefeated, finalBossDefeated } from './quests.js'

const regions = Object.keys(regionNames)
const exits = [{ x: 0, y: 0 }, caveEntrance, ironpeakEntrance, citadelEntrance]
const mainQuests = ['forest-supplies', 'cave-champion', 'highland-patrol', 'ironpeak-ore', 'citadel-regent']
export function worldRegions(game) {
  return regions.map((id, index) => ({
    id, name: regionNames[id], unlocked: [true, true, caveUnlocked(game), ironpeakUnlocked(game), citadelUnlocked(game)][index],
    hint: ['', '', caveUnlockHint, ironpeakUnlockHint, citadelUnlockHint][index]
  }))
}

function npcTarget(id) {
  const npc = villageNpcs.find(npc => npc.id === id)
  return npc && { region: 'Village', x: npc.x, y: npc.y, name: npc.name }
}

function enemyTarget(game, predicate) {
  const sites = Object.entries(regionEncounters).flatMap(([region, encounters]) =>
    encounters.filter(site => {
      if (site.enemyId === 'goblin-chieftain' && bossDefeated(game) || site.enemyId === 'citadel-regent' && finalBossDefeated(game)) return false
      return predicate(enemyById(site.enemyId))
    }).map(site => ({ region, x: site.x, y: site.y, name: enemyById(site.enemyId).name })))
  const available = sites.filter(site => worldRegions(game).find(region => region.id === site.region)?.unlocked)
  return available.find(site => site.region === game.location) ?? available[0] ?? sites[0]
}

export function questGuidance(game, tracked = '') {
  if (!regions.includes(game.location)) return null
  const id = typeof tracked === 'string' && Object.hasOwn(questDefinitions, tracked) && !['Locked', 'Claimed'].includes(questStatus(game, tracked))
    ? tracked : mainQuests.find(id => questStatus(game, id) !== 'Claimed')
  if (!id) return null
  const quest = questDefinitions[id]
  const status = questStatus(game, id)
  let text, target, progress = ''
  if (status === 'Locked') return { id, title: quest.title, text: quest.unlockHint, progress, marker: null }
  if (status === 'Available' || status === 'Complete') {
    target = npcTarget(quest.giver)
    text = (status === 'Available' ? 'Accept quest near ' : 'Claim reward near ') + target.name
  } else {
    const index = quest.objectives.findIndex((objective, i) => game.quests[id].progress[i] < objective.quantity)
    const objective = quest.objectives[index]
    if (!objective) return null
    progress = game.quests[id].progress[index] + '/' + objective.quantity
    text = objective.label
    if (objective.type === 'deliver') {
      if ((game.inventory[objective.target] ?? 0) < objective.quantity) {
        target = enemyTarget(game, enemy => !!enemy.rewards.loot[objective.target])
        text = 'Recover the required materials, then ' + text.toLowerCase()
      } else target = npcTarget(objective.npc)
    } else if (objective.type === 'kill') target = enemyTarget(game, enemy => enemy.id === objective.target)
    else target = enemyTarget(game, enemy => !!enemy.rewards.loot[objective.target])
  }
  if (!target) return { id, title: quest.title, text: text + ' — no available target; check your journal.', progress, marker: null }
  const from = regions.indexOf(game.location), to = regions.indexOf(target.region)
  const access = worldRegions(game)
  let marker = target, travel = '', gateLocked = false
  if (from !== to) {
    const next = from < to ? from + 1 : from - 1
    marker = { region: game.location, ...(from < to ? exits[from] : { x: 0, y: 0 }) }
    travel = 'Head to the gate for ' + regionNames[regions[next]]
    gateLocked = !access[next].unlocked
    if (gateLocked) travel += ' (locked: ' + access[next].hint + ')'
  }
  return { id, title: quest.title, text, progress, target: target.name + ' · ' + regionNames[target.region], travel, marker, gateLocked }
}

// Read-only shortest legal walk. NPC buildings are approached from an adjacent tile.
export function pathToTile(game, marker) {
  if (!marker || marker.region !== game.location || !game.hp || game.enemy) return null
  const npc = game.location === 'Village' && villageNpcs.find(npc => npc.x === marker.x && npc.y === marker.y)
  if (!npc && !regionTileAt(game.location, marker.x, marker.y)?.walkable) return null
  const reached = ({ x, y }) => Math.abs(x - marker.x) + Math.abs(y - marker.y) === (npc ? 1 : 0)
  const start = regionDisplayPosition(game.location, game.position)
  const queue = [{ ...start, path: [] }]
  const visited = new Set([start.x + ',' + start.y])
  for (const point of queue) {
    if (reached(point)) return point.path
    for (const [direction, [dx, dy]] of Object.entries(movementOffsets)) {
      const x = point.x + dx, y = point.y + dy, key = x + ',' + y
      if (visited.has(key) || !regionTileAt(game.location, x, y)?.walkable) continue
      visited.add(key)
      queue.push({ x, y, path: [...point.path, { x, y, direction }] })
    }
  }
  return null
}

export function travelRoute(game, marker) {
  const gate = onwardGate(game.location, { caveUnlocked: caveUnlocked(game), ironpeakUnlocked: ironpeakUnlocked(game), citadelUnlocked: citadelUnlocked(game) })
  if (gate?.locked && marker?.x === gate.x && marker?.y === gate.y) return null
  return pathToTile(game, marker)
}

export function objectiveRoute(game, guidance) {
  const marker = guidance?.marker
  const path = pathToTile(game, marker)
  if (!path) return null
  if (path.length) return { direction: path[0].direction, text: 'Move ' + path[0].direction + ' · ' + path.length + (path.length === 1 ? ' step' : ' steps') + ' to objective' }
  const npc = game.location === 'Village' && villageNpcs.find(npc => npc.x === marker.x && npc.y === marker.y)
  return { direction: null, text: npc ? 'Talk to ' + npc.name : guidance.gateLocked ? 'Gate locked — meet the requirements first.' : 'At the objective — use an available action.' }
}
