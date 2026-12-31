import { test } from 'node:test'
import assert from 'node:assert/strict'
import rules, { maxHp, xpThreshold } from '../src/game.js'
import { caveRows, caveEntrance, regionTileAt } from '../src/villageMap.js'
import { caveEncounters, enemyById, enraged } from '../src/enemies.js'
import { acceptQuest, claimQuest, questStatus, caveUnlocked, bossDefeated, caveQuestId } from '../src/quests.js'
import { describeAction } from '../src/adventureLog.js'
import { achievements, freshStatistics } from '../src/progress.js'
import { createGameState } from '../src/gameState.js'
import { readPreferences, savePreferences } from '../src/preferences.js'

const starter = 'forest-supplies'
const ready = () => ({
  ...rules.fresh(), level: 3, hp: maxHp(3), xp: xpThreshold(3), position: { x: 2, y: 2 },
  quests: { [starter]: { progress: [1, 1, 1], claimed: true } }
})
const inCave = () => {
  const game = ready()
  assert.equal(acceptQuest(game, caveQuestId), true)
  game.location = 'Forest'
  game.position = { ...caveEntrance }
  rules.enterCave(game)
  return game
}
const chief = caveEncounters.find(site => site.enemyId === 'goblin-chieftain')

test('cave gate requires progression, quest acceptance, exact tile and no active encounter', () => {
  const game = ready()
  assert.equal(questStatus(game, caveQuestId), 'Available')
  game.level = 2
  assert.equal(questStatus(game, caveQuestId), 'Locked')
  assert.equal(acceptQuest(game, caveQuestId), false)
  game.level = 3
  game.quests[starter].claimed = false
  assert.equal(acceptQuest(game, caveQuestId), false)
  game.quests[starter].claimed = true
  assert.equal(acceptQuest(game, caveQuestId), true)
  assert.equal(caveUnlocked(game), true)
  game.location = 'Forest'
  game.position = { x: 7, y: 5 }
  assert.equal(rules.canEnterCave(game), false)
  game.position = { ...caveEntrance }
  game.enemy = 1
  assert.equal(rules.canEnterCave(game), false)
  game.enemy = 0
  game.hp = 17
  rules.enterCave(game)
  assert.equal(game.location, 'Cave')
  assert.deepEqual(game.position, { x: 0, y: 0 })
  assert.equal(game.hp, 17)
  assert.deepEqual(rules.load(JSON.stringify(game)), game)
  rules.leave(game)
  assert.equal(game.location, 'Forest')
  assert.deepEqual(game.position, caveEntrance)
  assert.equal(game.hp, 17)
})

test('cave walkable tiles, exit and all encounter sites are connected', () => {
  const game = inCave()
  const visited = new Set()
  const pending = [{ x: 0, y: 0 }]
  const offsets = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }
  while (pending.length) {
    const position = pending.pop()
    const key = position.x + ',' + position.y
    if (visited.has(key)) continue
    visited.add(key)
    for (const [direction, [dx, dy]] of Object.entries(offsets)) {
      game.position = position
      const next = { x: position.x + dx, y: position.y + dy }
      const walkable = regionTileAt('Cave', next.x, next.y)?.walkable === true
      assert.equal(rules.move(game, direction), walkable)
      if (walkable) pending.push(next)
    }
  }
  assert.ok(caveRows.every(row => row.length === 9))
  assert.equal(visited.size, caveRows.join('').split('').filter(c => c === 'p').length)
  assert.equal(regionTileAt('Forest', caveEntrance.x, caveEntrance.y).walkable, true)
  for (const site of caveEncounters) {
    assert.ok(visited.has(site.x + ',' + site.y))
    game.position = { x: site.x, y: site.y }
    rules.explore(game)
    assert.equal(game.enemyId, site.enemyId)
    assert.equal(game.location, 'Cave')
    assert.equal(rules.canLeave(game), false)
    rules.flee(game)
  }
})

test('chieftain rage, flee and defeat, saved victory and unique rewards', () => {
  let game = inCave()
  game.position = { x: chief.x, y: chief.y }
  game.inventory['iron-sword'] = 1
  game.inventory['iron-shield'] = 1
  assert.ok(rules.equip(game, 'weapon', 'iron-sword'))
  assert.ok(rules.equip(game, 'shield', 'iron-shield'))
  rules.explore(game)
  const boss = enemyById(game.enemyId)
  // Rage is driven by remaining health and survives a reload without an extra turn flag.
  assert.equal(enraged(boss, 16), false)
  assert.equal(enraged(boss, 15), true)
  game.enemy = 16
  const before = { ...game }
  rules.attack(game)
  assert.equal(game.hp, 19)
  assert.match(describeAction('attack', before, game), /enraged/)
  game = rules.load(JSON.stringify(game))
  rules.flee(game)
  assert.equal(bossDefeated(game), false)
  assert.equal(game.statistics.victories, 0)
  rules.explore(game)
  assert.equal(game.enemy, boss.maxHp)
  game.hp = 1
  rules.attack(game)
  assert.equal(game.location, 'Village')
  assert.equal(game.statistics.defeats, 1)
  assert.equal(bossDefeated(game), false)
  assert.equal(game.gold, 0)
  game.location = 'Forest'
  game.position = { ...caveEntrance }
  rules.enterCave(game)
  game.position = { x: chief.x, y: chief.y }
  rules.explore(game)
  while (game.enemy) rules.attack(game)
  assert.equal(game.location, 'Cave')
  assert.equal(bossDefeated(game), true)
  assert.equal(game.gold, 24)
  assert.equal(game.inventory['chieftain-medal'], 1)
  assert.equal(game.statistics.victories, 1)
  assert.equal(questStatus(game, caveQuestId), 'Complete')
  game = rules.load(JSON.stringify(game))
  assert.equal(rules.canExplore(game), false)
  rules.explore(game)
  assert.equal(game.enemy, 0)
  assert.equal(game.gold, 24)
  assert.equal(rules.decode(JSON.stringify({ ...game, enemyId: boss.id, enemy: boss.maxHp })), null)
  rules.rest(game)
  game.position = { x: 2, y: 2 }
  assert.equal(claimQuest(game, caveQuestId), true)
  assert.equal(claimQuest(game, caveQuestId), false)
  assert.equal(game.gold, 39)
  assert.equal(achievements(game).find(a => a.title === 'Cave champion').unlocked, true)
})

test('old saves default statistics safely, counts progress and rejects invalid new state', () => {
  const game = rules.fresh()
  const { statistics, ...old } = game
  assert.deepEqual(rules.load(JSON.stringify(old)).statistics, freshStatistics())
  assert.equal(rules.move(game, 'up'), false)
  assert.equal(game.statistics.steps, 0)
  assert.equal(rules.move(game, 'right'), true)
  assert.equal(game.statistics.steps, 1)
  assert.equal(rules.move(game, 'left'), true)
  rules.explore(game)
  while (game.enemy) rules.attack(game)
  assert.equal(game.statistics.victories, 1)
  const reloaded = rules.load(JSON.stringify(game))
  assert.deepEqual(reloaded.statistics, game.statistics)
  assert.deepEqual(achievements(reloaded), achievements(game))
  for (const invalid of [null, [], { ...statistics, victories: -1 }, { ...statistics, steps: 1.5 }]) {
    assert.equal(rules.decode(JSON.stringify({ ...game, statistics: invalid })), null)
  }
  assert.equal(rules.decode(JSON.stringify({ ...game, location: 'Cave' })), null)
  assert.equal(rules.decode(JSON.stringify({ ...game, enemy: 12, enemyId: 'cave-bat' })), null)
})

test('preferences default sound off, persist both toggles, and tolerate blocked storage', () => {
  const data = new Map()
  const storage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }
  const get = () => storage
  assert.deepEqual(readPreferences(get), { sound: false, motion: true })
  assert.equal(savePreferences({ sound: true, motion: false }, get), true)
  assert.deepEqual(readPreferences(get), { sound: true, motion: false })
  const blocked = () => { throw Error('blocked') }
  assert.equal(savePreferences({ sound: true, motion: false }, blocked), false)
  assert.deepEqual(readPreferences(blocked), { sound: false, motion: true })
})

test('cave actions and statistics persist atomically through the shared game state', () => {
  const game = ready()
  assert.equal(acceptQuest(game, caveQuestId), true)
  game.location = 'Forest'
  game.position = { ...caveEntrance }
  const data = new Map([['vue-rpg-save', JSON.stringify(game)]])
  const storage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }
  const session = createGameState(() => storage)
  assert.equal(session.act('enterCave'), 'Entered Goblin Cave.')
  assert.equal(session.move('right'), true)
  let loaded = createGameState(() => storage)
  assert.equal(loaded.state.game.location, 'Cave')
  assert.equal(loaded.state.game.statistics.steps, 1)
  assert.equal(loaded.move('left'), true)
  assert.equal(loaded.act('leave'), 'Returned to Whispering Forest through the gate.')
  loaded = createGameState(() => storage)
  assert.deepEqual(loaded.state.game.position, caveEntrance)
  assert.equal(loaded.state.game.statistics.steps, 2)
})

test('first adventure is playable from a fresh save through level five, all quests and the one-time boss', () => {
  const data = new Map()
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) }
  let session = createGameState(() => storage)
  const game = () => session.state.game
  const moveTo = (x, y) => {
    // Navigate by actual legal movement; never teleport or modify the save.
    const pending = [{ ...game().position, path: [] }]
    const visited = new Set()
    const offsets = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }
    while (pending.length) {
      const current = pending.shift()
      const key = current.x + ',' + current.y
      if (visited.has(key)) continue
      visited.add(key)
      if (current.x === x && current.y === y) {
        for (const step of current.path) assert.equal(session.move(step), true)
        return
      }
      for (const [step, [dx, dy]] of Object.entries(offsets)) {
        const next = { x: current.x + dx, y: current.y + dy }
        if (regionTileAt(game().location, next.x, next.y)?.walkable) pending.push({ ...next, path: [...current.path, step] })
      }
    }
    assert.fail('No walkable route to ' + x + ',' + y)
  }
  const battle = (enemyId) => {
    assert.ok(session.act('explore'))
    assert.equal(game().enemyId, enemyId)
    let turns = 0
    while (game().enemy && turns++ < 20) {
      if (game().hp <= 8 && rules.canUsePotion(game())) assert.ok(session.act('potion'))
      else assert.ok(session.act('attack'))
    }
    assert.equal(game().enemy, 0)
    assert.notEqual(game().location, 'Village', 'Player should survive a prepared encounter')
  }
  const visitElder = () => moveTo(2, 2)
  const visitMerchant = () => moveTo(6, 4)
  const enterForest = () => {
    moveTo(0, 0)
    battle('goblin')
  }
  const forestFight = (x, y, id) => {
    moveTo(x, y)
    battle(id)
  }
  visitElder()
  assert.ok(session.questAction('accept', starter))
  assert.ok(session.questAction('accept', 'wolf-watch'))
  visitMerchant()
  assert.ok(session.questAction('accept', 'beetle-shell'))
  enterForest()
  assert.ok(session.equip('weapon', 'iron-sword'))
  forestFight(1, 2, 'moss-slime')
  forestFight(5, 2, 'wild-wolf')
  assert.ok(session.act('potion'))
  forestFight(5, 2, 'wild-wolf')
  forestFight(7, 5, 'stone-beetle')
  session.act('rest')
  visitMerchant()
  assert.ok(session.questAction('deliver', starter, 2))
  assert.ok(session.questAction('deliver', 'beetle-shell', 1))
  assert.ok(session.questAction('claim', 'beetle-shell'))
  visitElder()
  assert.ok(session.questAction('claim', starter))
  assert.ok(session.questAction('claim', 'wolf-watch'))
  assert.equal(game().level, 2)
  visitMerchant()
  for (const [slot, item] of [['armour', 'leather-armour'], ['shield', 'iron-shield'], ['accessory', 'copper-ring']]) {
    assert.ok(session.trade('buy', item), 'Starter quest and combat gold funds ' + item)
    assert.ok(session.equip(slot, item))
  }

  enterForest()
  forestFight(5, 4, 'thorn-wisp')
  forestFight(7, 5, 'stone-beetle')
  forestFight(5, 2, 'wild-wolf')
  assert.equal(game().level, 3)
  session.act('rest')
  visitElder()
  assert.ok(session.questAction('accept', caveQuestId))
  enterForest()
  moveTo(caveEntrance.x, caveEntrance.y)
  assert.ok(session.act('enterCave'))
  moveTo(2, 1)
  battle('cave-bat')
  moveTo(6, 2)
  battle('goblin-guard')
  moveTo(chief.x, chief.y)
  battle('goblin-chieftain')
  assert.equal(bossDefeated(game()), true)
  assert.equal(game().inventory['chieftain-medal'], 1)
  assert.ok(session.equip('accessory', 'chieftain-medal'))
  session = createGameState(() => storage)
  assert.equal(game().location, 'Cave')
  assert.equal(rules.canExplore(game()), false)
  assert.equal(game().level, 4)
  moveTo(0, 0)
  assert.ok(session.act('leave'))
  assert.equal(game().location, 'Forest')
  session.act('rest')
  visitElder()
  assert.ok(session.questAction('claim', caveQuestId))
  assert.equal(session.questAction('claim', caveQuestId), null)
  enterForest()
  for (let count = 0; game().level < 5 && count < 12; count++) forestFight(7, 5, 'stone-beetle')
  assert.equal(game().level, 5)
  assert.equal(game().statistics.defeats, 0)
  assert.ok(game().gold >= 0)
  assert.ok(achievements(game()).every(a => a.unlocked))
  session = createGameState(() => storage)
  assert.equal(game().level, 5)
  assert.equal(questStatus(game(), caveQuestId), 'Claimed')
  assert.equal(game().inventory['chieftain-medal'], 1)
})
