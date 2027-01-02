import { test } from 'node:test'
import assert from 'node:assert/strict'
import rules, { maxHp, xpThreshold } from '../src/game.js'
import { caveRows, caveEntrance, regionTileAt, ironpeakEntrance, citadelEntrance } from '../src/villageMap.js'
import { caveEncounters, enemyById, enraged, guarded, regionEncounters } from '../src/enemies.js'
import { acceptQuest, claimQuest, questStatus, caveUnlocked, bossDefeated, caveQuestId, questDefinitions, citadelUnlocked, finalBossDefeated, finalQuestId } from '../src/quests.js'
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
  rules.enterForest(game)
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

for (const style of [null, 'vanguard', 'warden', 'wayfarer']) test('full adventure is playable with ' + (style ?? 'balanced') + ' through all fifteen quests, ten levels and both bosses', () => {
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
    assert.equal(session.act('enterForest'), 'Entered Whispering Forest.')
    assert.equal(game().enemy, 0)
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
  if (rules.canUsePotion(game())) assert.ok(session.act('potion'))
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
  if (style) assert.equal(session.specialise(style), true)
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

  // Reuse the same real character; don't seed XP, gear, gold or quest flags.
  const accept = ids => {
    for (const id of ids) {
      if (questDefinitions[id].giver === 'elder') visitElder()
      else visitMerchant()
      assert.ok(session.questAction('accept', id), id)
    }
  }
  const claim = ids => {
    for (const id of ids) {
      const quest = questDefinitions[id]
      quest.objectives.forEach((objective, index) => {
        if (objective.type === 'deliver') {
          visitMerchant()
          assert.ok(session.questAction('deliver', id, index), id)
        }
      })
      if (quest.giver === 'elder') visitElder()
      else visitMerchant()
      assert.ok(session.questAction('claim', id), id)
    }
  }
  const heal = () => {
    while (maxHp(game().level) - game().hp >= 8 && rules.canUsePotion(game())) assert.ok(session.act('potion'))
  }
  const fight = id => {
    const site = regionEncounters[game().location].find(site => site.enemyId === id)
    assert.ok(site, id)
    moveTo(site.x, site.y)
    heal()
    battle(id)
  }
  const enterDepths = () => {
    enterForest()
    moveTo(caveEntrance.x, caveEntrance.y)
    assert.ok(session.act('enterCave'))
  }
  const enterPeaks = () => {
    enterDepths()
    moveTo(ironpeakEntrance.x, ironpeakEntrance.y)
    assert.ok(session.act('enterIronpeak'))
  }
  const stockPotions = () => {
    visitMerchant()
    const count = Math.min(24, Math.floor(game().gold / 4))
    if (count) assert.ok(session.trade('buy', 'healing-potion', count))
  }
  const caveQuests = ['cavern-survey', 'echo-crystals', 'brute-threat']
  const mountainQuests = ['highland-patrol', 'ironpeak-ore', 'rime-research', 'giant-watch']
  const finalQuests = ['citadel-vanguard', 'void-essence', 'rune-watch', finalQuestId]
  session.act('rest')
  accept(caveQuests)
  stockPotions()
  enterDepths()
  fight('stone-crawler')
  assert.ok(session.equip('armour', 'stone-mail'))
  fight('stone-crawler')
  fight('shadow-acolyte')
  fight('shadow-acolyte')
  fight('cavern-brute')
  assert.ok(session.equip('weapon', 'steel-sabre'))
  fight('cavern-brute')
  for (let i = 0; game().level < 8 && i < 20; i++) fight('cavern-brute')
  assert.equal(game().level, 8)
  session.act('rest')
  claim(caveQuests)
  accept(mountainQuests)
  stockPotions()
  enterPeaks()
  moveTo(citadelEntrance.x, citadelEntrance.y)
  assert.equal(rules.canEnterCitadel(game()), false)
  assert.equal(session.act('enterCitadel'), null)
  fight('frost-wolf')
  assert.ok(session.equip('armour', 'frostweave-armour'))
  fight('frost-wolf')
  fight('iron-sentinel')
  assert.ok(session.equip('weapon', 'ironpeak-blade'))
  fight('iron-sentinel')
  fight('crag-troll')
  assert.ok(session.equip('shield', 'crag-shield'))
  fight('snow-wraith')
  assert.ok(session.equip('accessory', 'rime-ring'))
  fight('snow-wraith')
  fight('ridge-giant')
  assert.ok(session.equip('weapon', 'peak-hammer'))
  fight('ridge-giant')
  assert.equal(game().level, 10)
  assert.equal(citadelUnlocked(game()), false)
  session.act('rest')
  claim(mountainQuests)
  assert.equal(citadelUnlocked(game()), false, 'Final quest acceptance is required')
  accept(finalQuests)
  assert.equal(citadelUnlocked(game()), true)
  stockPotions()
  enterPeaks()
  moveTo(citadelEntrance.x, citadelEntrance.y)
  assert.ok(session.act('enterCitadel'))
  assert.equal(game().location, 'Citadel')
  assert.ok(session.act('leave'))
  assert.deepEqual(game().position, citadelEntrance)
  assert.ok(session.act('enterCitadel'))
  fight('citadel-hound')
  fight('citadel-hound')
  fight('rune-knight')
  assert.ok(session.equip('armour', 'citadel-mail'))
  assert.ok(session.equip('shield', 'rune-shield'))
  fight('rune-knight')
  fight('void-mage')
  assert.ok(session.equip('weapon', 'eclipse-staff'))
  fight('void-mage')
  moveTo(7, 5)
  heal()
  assert.ok(session.act('explore'))
  const regent = enemyById('citadel-regent')
  assert.equal(game().enemy, regent.maxHp)
  assert.equal(guarded(regent, game().enemy), true)
  assert.ok(session.act('attack'))
  const remaining = game().enemy
  session = createGameState(() => storage)
  assert.equal(game().enemy, remaining)
  assert.equal(game().enemyId, regent.id)
  assert.equal(rules.canLeave(game()), false)
  let sawRage = false
  for (let turn = 0; game().enemy && turn < 20; turn++) {
    if (game().hp <= 12 && rules.canUsePotion(game())) assert.ok(session.act('potion'))
    else assert.ok(session.act('attack'))
    if (enraged(regent, game().enemy)) sawRage = true
  }
  assert.equal(sawRage, true)
  assert.equal(finalBossDefeated(game()), true)
  assert.equal(game().inventory['regent-seal'], 1)
  const victory = session.exportSave()
  assert.equal(session.act('explore'), null)
  assert.equal(session.act('attack'), null)
  assert.equal(session.exportSave(), victory, 'Defeated regent must not pay twice')
  session = createGameState(() => storage)
  assert.equal(finalBossDefeated(game()), true)
  assert.equal(game().location, 'Citadel')
  assert.equal(rules.canExplore(game()), false)
  session.act('rest')
  claim(finalQuests)
  assert.equal(game().statistics.defeats, 0)
  assert.equal(Object.keys(game().quests).length, 15)
  assert.ok(Object.keys(questDefinitions).every(id => questStatus(game(), id) === 'Claimed'))
  session = createGameState(() => storage)
  assert.equal(finalBossDefeated(game()), true)
  assert.equal(game().quests[finalQuestId].claimed, true)
  assert.equal(session.questAction('claim', finalQuestId), null)
  assert.equal(game().style ?? null, style)
})
