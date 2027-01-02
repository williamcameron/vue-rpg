import { regionTileAt, regionDisplayPosition, movementOffsets, regionNames, villageNpcs, villageDestinationAt, villageInn, caveEntrance, ironpeakEntrance, citadelEntrance, onwardGate } from './villageMap.js'
import { regionEncounters, enemyById } from './enemies.js'
import { questDefinitions, questStatus, caveUnlocked, ironpeakUnlocked, citadelUnlocked, caveUnlockHint, ironpeakUnlockHint, citadelUnlockHint, bossDefeated, finalBossDefeated, regionEntryLevels } from './quests.js'

import { xpThreshold } from './game.js'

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
  if (status === 'Locked') {
    const requiredLevel = { 'cave-champion': regionEntryLevels.Cave, 'highland-patrol': regionEntryLevels.Ironpeak,
      'ironpeak-ore': regionEntryLevels.Ironpeak, 'citadel-regent': regionEntryLevels.Citadel }[id]
    if (requiredLevel && game.level < requiredLevel) return trainingGuidance(game, id, requiredLevel)
    return { id, title: quest.title, text: quest.unlockHint, progress, marker: null }
  }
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
  return guideToTarget(game, { id, title: quest.title, text, progress }, target)
}

function guideToTarget(game, guide, target) {
  if (!target) return { ...guide, text: guide.text + ' — no available target; check your journal.', marker: null }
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
  return { ...guide, target: target.name + ' · ' + regionNames[target.region], travel, marker, gateLocked }
}

// When a main quest is level-gated, offer regional side quests before repeatable battles.
function trainingGuidance(game, mainId, requiredLevel) {
  const missingXp = Math.max(0, xpThreshold(requiredLevel) - game.xp)
  const prefix = 'Reach level ' + requiredLevel + ' · ' + missingXp + ' XP remaining. '
  const unlocked = worldRegions(game).filter(region => region.unlocked && region.id !== 'Village').map(region => region.id)
  const frontier = unlocked.at(-1)
  const local = game.location === 'Village' ? frontier : game.location
  const eligible = Object.keys(questDefinitions).filter(id => !mainQuests.includes(id) && !['Locked', 'Claimed'].includes(questStatus(game, id)))
  const inRegion = (id, region) => regionEncounters[region]?.some(site => {
    const enemy = enemyById(site.enemyId)
    return questDefinitions[id].objectives.some(objective => objective.type === 'kill' ? objective.target === enemy.id : !!enemy.rewards.loot[objective.target])
  })
  const sideId = eligible.find(id => inRegion(id, local)) ?? eligible.find(id => inRegion(id, frontier)) ?? eligible[0]
  if (sideId) {
    const side = questGuidance(game, sideId)
    return { ...side, text: prefix + side.text }
  }
  const site = (regionEncounters[frontier] ?? []).filter(site => {
    const enemy = enemyById(site.enemyId)
    return !enemy.rageDamage && (enemy.recommendedLevel ?? 1) <= game.level
  }).sort((a, b) => enemyById(b.enemyId).rewards.xp - enemyById(a.enemyId).rewards.xp)[0]
  const name = enemyById(site?.enemyId)?.name
  return guideToTarget(game, { id: mainId, title: 'Prepare for ' + questDefinitions[mainId].title, text: prefix + (name ? 'Train against ' + name : 'Explore an unlocked region'), progress: '' },
    site && { region: frontier, x: site.x, y: site.y, name })
}

// Read-only shortest legal walk. NPCs and the inn are approached from an adjacent tile.
export function pathToTile(game, marker) {
  if (!marker || marker.region !== game.location || !game.hp || game.enemy) return null
  const site = game.location === 'Village' && villageDestinationAt(marker.x, marker.y)
  if (!site && !regionTileAt(game.location, marker.x, marker.y)?.walkable) return null
  const reached = ({ x, y }) => Math.abs(x - marker.x) + Math.abs(y - marker.y) === (site ? 1 : 0)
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
  if (game.location === 'Village' && marker.x === 0 && marker.y === 0) return { direction: null, text: 'Enter Whispering Forest through the gate.' }
  const site = game.location === 'Village' && villageDestinationAt(marker.x, marker.y)
  return { direction: null, text: site === villageInn ? 'At the inn — heal if needed.' : site ? 'Talk to ' + site.name : guidance.gateLocked ? 'Gate locked — meet the requirements first.' : 'At the objective — use an available action.' }
}
