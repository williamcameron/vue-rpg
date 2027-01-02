import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import rules, { maxHp, xpThreshold, attackDamage, defence } from '../src/game.js'
import { regionTileAt, ironpeakRows, ironpeakEntrance, caveEntrance } from '../src/villageMap.js'
import { ironpeakEncounters, enemyById } from '../src/enemies.js'
import { itemDefinitions } from '../src/items.js'
import { questDefinitions, questStatus, acceptQuest, ironpeakUnlocked, npcConversation } from '../src/quests.js'
import { createGameState } from '../src/gameState.js'

const patrol = 'highland-patrol'
const ore = 'ironpeak-ore'

function ready(level = 8) {
  return {
    ...rules.fresh(), level, xp: xpThreshold(level), hp: maxHp(level), gold: 50,
    position: { x: 2, y: 2 },
    inventory: { 'wooden-sword': 1, 'healing-potion': 8, 'iron-sword': 1, 'leather-armour': 1, 'iron-shield': 1, 'chieftain-medal': 1 },
    equipment: { weapon: 'iron-sword', armour: 'leather-armour', shield: 'iron-shield', accessory: 'chieftain-medal' },
    quests: {
      'forest-supplies': { progress: [1, 1, 1], claimed: true },
      'cave-champion': { progress: [1], claimed: true }
    }
  }
}

test('Ironpeak requires level eight, the claimed cave quest, the cave gate and no encounter', () => {
  const game = ready(7)
  game.location = 'Cave'
  game.position = { ...ironpeakEntrance }
  assert.equal(ironpeakUnlocked(game), false)
  assert.equal(questStatus(game, patrol), 'Locked')
  const before = structuredClone(game)
  rules.enterIronpeak(game)
  assert.deepEqual(game, before)
  game.level = 8
  game.xp = xpThreshold(8)
  game.quests['cave-champion'].claimed = false
  assert.equal(ironpeakUnlocked(game), false)
  assert.equal(rules.canEnterIronpeak(game), false)
  game.quests['cave-champion'].claimed = true
  game.position = { x: 7, y: 5 }
  assert.equal(rules.canEnterIronpeak(game), false)
  game.position = { ...ironpeakEntrance }
  game.enemy = 1
  assert.equal(rules.canEnterIronpeak(game), false)
  game.enemy = 0
  game.hp = 0
  assert.equal(rules.canEnterIronpeak(game), false)
  game.hp = 21
  assert.equal(rules.canEnterIronpeak(game), true)
  rules.enterIronpeak(game)
  assert.equal(game.location, 'Ironpeak')
  assert.deepEqual(game.position, { x: 0, y: 0 })
  assert.equal(game.hp, 21)
  assert.deepEqual(rules.load(JSON.stringify(game)), game)
  rules.leave(game)
  assert.equal(game.location, 'Cave')
  assert.deepEqual(game.position, ironpeakEntrance)
  assert.equal(game.hp, 21)
})

test('all snow and path tiles connect to the gate and encounter references are valid', () => {
  const game = ready()
  game.location = 'Ironpeak'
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
      const walkable = regionTileAt('Ironpeak', next.x, next.y)?.walkable === true
      assert.equal(rules.move(game, direction), walkable)
      if (walkable) pending.push(next)
    }
  }
  assert.equal(ironpeakRows.length, 6)
  assert.ok(ironpeakRows.every(row => row.length === 9))
  assert.equal(visited.size, [...ironpeakRows.join('')].filter(tile => tile === 'p' || tile === 'n').length)
  assert.equal(regionTileAt('Cave', ironpeakEntrance.x, ironpeakEntrance.y).walkable, true)
  const sprites = readFileSync(new URL('../src/assets/sprites.svg', import.meta.url), 'utf8')
  assert.equal(new Set(ironpeakEncounters.map(site => site.enemyId)).size, 5)
  for (const site of ironpeakEncounters) {
    assert.ok(visited.has(site.x + ',' + site.y))
    const enemy = enemyById(site.enemyId)
    assert.ok(enemy && enemy.maxHp > 30)
    assert.ok(sprites.includes('id="' + enemy.id + '"'))
    for (const item of Object.keys(enemy.rewards.loot)) assert.ok(itemDefinitions[item])
    game.position = { x: site.x, y: site.y }
    rules.explore(game)
    assert.equal(game.enemyId, site.enemyId)
    assert.equal(game.location, 'Ironpeak')
    assert.equal(rules.canLeave(game), false)
    rules.flee(game)
  }
  for (const id of [patrol, ore]) {
    for (const objective of questDefinitions[id].objectives) {
      assert.ok(objective.type === 'kill' ? enemyById(objective.target) : itemDefinitions[objective.target])
    }
  }
})

test('locked new quests use the correct dialogue and old saves retain their progression', () => {
  const game = ready(7)
  const old = JSON.stringify(game)
  assert.deepEqual(rules.load(old), game)
  assert.equal(questStatus(game, patrol), 'Locked')
  assert.equal(acceptQuest(game, patrol), false)
  const topic = npcConversation(game, 'elder').quests.find(topic => topic.id === patrol)
  assert.match(topic.message, /Reach level 8/)
  assert.deepEqual(topic.choices, [])
  game.position = { x: 6, y: 4 }
  assert.equal(questStatus(game, ore), 'Locked')
  assert.equal(acceptQuest(game, ore), false)
  assert.match(npcConversation(game, 'merchant').quests.find(topic => topic.id === ore).message, /Reach level 8/)
  assert.equal(rules.decode(JSON.stringify({ ...game, location: 'Ironpeak' })), null)
  game.quests[ore] = { progress: [0, 0], claimed: false }
  assert.equal(rules.decode(JSON.stringify(game)), null)
  const unlocked = ready()
  assert.equal(rules.decode(JSON.stringify({ ...unlocked, location: 'Forest', enemy: 32, enemyId: 'frost-wolf' })), null)
  assert.equal(questStatus(unlocked, patrol), 'Available')
  assert.equal(questStatus(unlocked, ore), 'Available')
})

test('prepared level-eight character can walk the region, acquire equipment, complete both quests and reach level ten', () => {
  const data = new Map([['vue-rpg-save', JSON.stringify(ready())]])
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) }
  let session = createGameState(() => storage)
  const game = () => session.state.game
  const moveTo = (x, y) => {
    const pending = [{ ...game().position, path: [] }]
    const visited = new Set()
    const offsets = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }
    while (pending.length) {
      const current = pending.shift()
      const key = current.x + ',' + current.y
      if (visited.has(key)) continue
      visited.add(key)
      if (current.x === x && current.y === y) {
        for (const direction of current.path) assert.equal(session.move(direction), true)
        return
      }
      for (const [direction, [dx, dy]] of Object.entries(offsets)) {
        const next = { x: current.x + dx, y: current.y + dy }
        if (regionTileAt(game().location, next.x, next.y)?.walkable) pending.push({ ...next, path: [...current.path, direction] })
      }
    }
    assert.fail('Unreachable tile ' + x + ',' + y)
  }
  const fight = (site, reload = false) => {
    moveTo(site.x, site.y)
    while (game().hp <= maxHp(game().level) - 8 && rules.canUsePotion(game())) {
      assert.ok(session.act('potion'))
    }
    assert.ok(session.act('explore'))
    assert.equal(game().enemyId, site.enemyId)
    if (reload) {
      assert.ok(session.act('attack'))
      const remaining = game().enemy
      session = createGameState(() => storage)
      assert.equal(game().enemyId, site.enemyId)
      assert.equal(game().enemy, remaining)
    }
    let turns = 0
    while (game().enemy && turns++ < 30) {
      if (game().hp <= 12 && rules.canUsePotion(game())) assert.ok(session.act('potion'))
      else assert.ok(session.act('attack'))
    }
    assert.equal(game().enemy, 0)
    assert.equal(game().statistics.defeats, 0)
  }
  assert.ok(session.questAction('accept', patrol))
  moveTo(6, 4)
  assert.ok(session.questAction('accept', ore))
  moveTo(0, 0)
  assert.equal(session.act('enterForest'), 'Entered Whispering Forest.')
  assert.equal(game().enemy, 0)
  fight({ x: 0, y: 0, enemyId: 'goblin' })
  moveTo(caveEntrance.x, caveEntrance.y)
  assert.equal(session.act('enterCave'), 'Entered Goblin Cave.')
  moveTo(ironpeakEntrance.x, ironpeakEntrance.y)
  assert.equal(session.act('enterIronpeak'), 'Entered Ironpeak Pass.')
  const [wolf, sentinel, troll] = ironpeakEncounters
  fight(wolf)
  assert.ok(session.equip('armour', 'frostweave-armour'))
  assert.equal(defence(game().equipment), 4)
  fight(wolf)
  fight(sentinel, true)
  assert.ok(session.equip('weapon', 'ironpeak-blade'))
  assert.equal(attackDamage(game().level, game().equipment), game().level + 7)
  fight(sentinel)
  fight(troll)
  assert.ok(session.equip('shield', 'crag-shield'))
  assert.equal(defence(game().equipment), 5)
  assert.equal(questStatus(game(), patrol), 'Complete')
  assert.deepEqual(game().quests[ore].progress, [2, 0])
  assert.equal(game().level, 9)
  for (let count = 0; game().level < 10 && count < 5; count++) fight(troll)
  assert.equal(game().level, 10)
  const gold = game().gold
  moveTo(0, 0)
  assert.equal(session.act('leave'), 'Returned to Goblin Cave through the gate.')
  assert.deepEqual(game().position, ironpeakEntrance)
  moveTo(0, 0)
  assert.ok(session.act('leave'))
  moveTo(0, 0)
  assert.ok(session.act('leave'))
  assert.equal(game().location, 'Village')
  moveTo(2, 2)
  assert.ok(session.questAction('claim', patrol))
  assert.equal(session.questAction('claim', patrol), null)
  moveTo(6, 4)
  assert.ok(session.questAction('deliver', ore, 1))
  assert.equal(game().inventory['ironpeak-ore'], 0)
  assert.ok(session.questAction('claim', ore))
  assert.equal(session.questAction('claim', ore), null)
  assert.equal(game().gold, gold + 80)
  assert.ok(session.trade('sell', 'ironpeak-blade'))
  assert.equal(session.trade('sell', 'ironpeak-blade'), null)
  session = createGameState(() => storage)
  assert.equal(game().level, 10)
  assert.equal(questStatus(game(), patrol), 'Claimed')
  assert.equal(questStatus(game(), ore), 'Claimed')
  assert.equal(game().equipment.weapon, 'ironpeak-blade')
})
