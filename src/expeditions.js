import { finalQuestId, questStatus } from './quests.js'
import { enemyById } from './enemies.js'
import { ruinId, ruinTemplate, newRuinRun, ruinComplete, ruinReward, clearRuinRoom, decodeRuinRun, ruinDetails } from './ruins.js'

export const expeditionTemplates = {
  hunt: { name: 'Highland hunt', targets: { 'frost-wolf': 2, 'crag-troll': 1 }, reward: 45, description: 'Defeat two frost wolves and a crag troll. Rest and potions allowed.' },
  purity: { name: 'Citadel purity', targets: { 'citadel-hound': 1, 'rune-knight': 1, 'void-mage': 1 }, reward: 60, noPotion: true, description: 'Defeat one hound, rune knight and void mage without using a potion, even outside combat. Rest allowed.' },
  gauntlet: { name: 'Citadel gauntlet', targets: { 'citadel-hound': 1, 'rune-knight': 1, 'void-mage': 1 }, reward: 80, noRest: true, turnLimit: 18, description: 'Defeat one hound, rune knight and void mage in at most 18 combat turns. No resting or inn healing; potions allowed.' }
}
const validCount = n => Number.isSafeInteger(n) && n >= 0
const active = game => game.expeditions?.run?.status === 'active'
export const expeditionUnlocked = game => questStatus(game, finalQuestId) === 'Claimed'
const templateFor = id => id === ruinId ? ruinTemplate : typeof id === 'string' && Object.hasOwn(expeditionTemplates, id) ? expeditionTemplates[id] : null
const complete = (run, template) => run.id === ruinId ? ruinComplete(run) : Object.entries(template.targets).every(([id, count]) => run.progress[id] === count)

export function canStartExpedition(game) {
  return expeditionUnlocked(game) && game.hp > 0 && !game.enemy && !['active', 'complete'].includes(game.expeditions?.run?.status)
}

export function canStartRuin(game) {
  return canStartExpedition(game) && game.location === 'Village'
}

export function startExpedition(game, id, seed) {
  const template = templateFor(id)
  if (!template || !canStartExpedition(game) || (id === ruinId && !canStartRuin(game))) return false
  const run = id === ruinId ? newRuinRun(seed) : { id, status: 'active', turns: 0, progress: Object.fromEntries(Object.keys(template.targets).map(id => [id, 0])) }
  if (!run) return false
  if (id === ruinId) {
    game.location = 'Ruin'
    game.position = { x: 0, y: 0 }
  }
  game.expeditions = {
    records: game.expeditions?.records ?? {},
    run
  }
  return true
}

function exitRuin(game) {
  if (game.location === 'Ruin') {
    game.location = 'Village'
    game.position = { x: 0, y: 0 }
  }
}

export function expeditionReward(run) {
  return run.id === ruinId ? ruinReward(run) : expeditionTemplates[run.id].reward
}

export function abandonExpedition(game) {
  if (!['active', 'complete'].includes(game.expeditions?.run?.status) || game.enemy) return false
  game.expeditions = { ...game.expeditions, run: { ...game.expeditions.run, status: 'abandoned' } }
  exitRuin(game)
  return true
}

export function claimExpedition(game) {
  const run = game.expeditions?.run, template = templateFor(run?.id)
  if (!expeditionUnlocked(game) || !template || run.status !== 'complete' || !complete(run, template) || game.enemy || !validCount(game.gold) ||
    expeditionReward(run) > Number.MAX_SAFE_INTEGER - game.gold) return false
  const previous = game.expeditions.records[run.id]
  game.gold += expeditionReward(run)
  game.expeditions = {
    run: { ...run, status: 'claimed' },
    records: { ...game.expeditions.records, [run.id]: { completions: Math.min(Number.MAX_SAFE_INTEGER, (previous?.completions ?? 0) + 1), bestTurns: Math.min(previous?.bestTurns ?? run.turns, run.turns) } }
  }
  exitRuin(game)
  return true
}

export function failExpedition(game, reason) {
  if (active(game)) game.expeditions = { ...game.expeditions, run: { ...game.expeditions.run, status: 'failed', reason } }
}

// Called only for valid actions. Share the immediate forfeiture rules with the confirmation preview.
export function expeditionFailureReason(game, action, inCombat = false) {
  if (!active(game)) return null
  const template = templateFor(game.expeditions.run.id)
  if (action === 'rest' && !game.hp) return 'Defeated in combat.'
  if (action === 'flee' || (action === 'rest' && game.enemy)) return 'Fled an encounter.'
  if (action === 'potion' && template.noPotion) return 'Used a potion.'
  if (['rest', 'healAtInn'].includes(action) && template.noRest) return 'Rested or used the inn.'
  if (inCombat && template.turnLimit && game.expeditions.run.turns >= template.turnLimit) return 'Exceeded the turn limit.'
  return null
}

export function expeditionAction(game, action, inCombat = false) {
  if (!active(game)) return
  const reason = expeditionFailureReason(game, action)
  if (reason) return failExpedition(game, reason)
  const run = game.expeditions.run
  if (inCombat) {
    const turnFailure = expeditionFailureReason(game, action, true)
    const turns = Math.min(Number.MAX_SAFE_INTEGER, run.turns + 1)
    game.expeditions = { ...game.expeditions, run: { ...run, turns } }
    if (turnFailure) failExpedition(game, turnFailure)
  }
}

export function expeditionVictory(game, enemyId) {
  if (!active(game)) return
  const run = game.expeditions.run, template = templateFor(run.id)
  if (run.id === ruinId) return clearRuinRoom(game, enemyId)
  if (!Object.hasOwn(template.targets, enemyId)) return
  const progress = { ...run.progress, [enemyId]: Math.min(template.targets[enemyId], run.progress[enemyId] + 1) }
  const next = { ...run, progress }
  if (complete(next, template)) next.status = 'complete'
  game.expeditions = { ...game.expeditions, run: next }
}

export function expeditionDetails(game) {
  const run = game.expeditions?.run
  if (!run) return null
  const template = templateFor(run.id)
  return { ...run, name: template.name, reward: expeditionReward(run), turnLimit: template.turnLimit,
    objectives: run.id === ruinId ? [] : Object.entries(template.targets).map(([id, count]) => ({ name: enemyById(id).name, count, progress: run.progress[id] })),
    ruin: run.id === ruinId ? ruinDetails(game) : null }
}

const failedReasons = ['Fled an encounter.', 'Used a potion.', 'Rested or used the inn.', 'Exceeded the turn limit.', 'Defeated in combat.']
export function decodeExpeditions(game, raw) {
  if (!expeditionUnlocked(game) || !raw || typeof raw !== 'object' || Array.isArray(raw) ||
    !raw.records || typeof raw.records !== 'object' || Array.isArray(raw.records)) return null
  const records = {}
  for (const [id, record] of Object.entries(raw.records)) {
    const template = templateFor(id)
    if (!template || !record || !validCount(record.completions) || !record.completions || !validCount(record.bestTurns) ||
      record.bestTurns < (id === ruinId ? 3 : Object.values(template.targets).reduce((a, b) => a + b, 0)) ||
      (template.turnLimit && record.bestTurns > template.turnLimit)) return null
    records[id] = { completions: record.completions, bestTurns: record.bestTurns }
  }
  const run = raw.run, template = templateFor(run?.id)
  if (!template || !['active', 'complete', 'claimed', 'failed', 'abandoned'].includes(run.status) || !validCount(run.turns)) return null
  if (run.status === 'claimed' && (!records[run.id] || records[run.id].bestTurns > run.turns)) return null
  if (template.turnLimit && run.turns > template.turnLimit && !(run.status === 'failed' && run.reason === 'Exceeded the turn limit.')) return null
  if (run.status === 'failed' && (!failedReasons.includes(run.reason) ||
    (run.reason === 'Used a potion.' && !template.noPotion) ||
    (run.reason === 'Rested or used the inn.' && !template.noRest) ||
    (run.reason === 'Exceeded the turn limit.' && (!template.turnLimit || run.turns <= template.turnLimit)))) return null
  if (run.status !== 'failed' && Object.hasOwn(run, 'reason')) return null
  if (run.id === ruinId) {
    const decoded = decodeRuinRun(game, run)
    return decoded ? { records, run: decoded } : null
  }
  if (game.location === 'Ruin') return null
  if (!run.progress || typeof run.progress !== 'object' || Array.isArray(run.progress) ||
    Object.keys(run.progress).length !== Object.keys(template.targets).length) return null
  const progress = {}
  for (const [id, count] of Object.entries(template.targets)) {
    if (!Object.hasOwn(run.progress, id) || !validCount(run.progress[id]) || run.progress[id] > count) return null
    progress[id] = run.progress[id]
  }
  if (Object.values(progress).reduce((a, b) => a + b, 0) > run.turns) return null
  const finished = complete({ progress }, template)
  if (['complete', 'claimed'].includes(run.status) !== finished && !['failed', 'abandoned'].includes(run.status)) return null
  return { records, run: { id: run.id, status: run.status, turns: run.turns, progress, ...(run.status === 'failed' ? { reason: run.reason } : {}) } }
}
