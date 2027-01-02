import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import rules, { levelCap, campaignLevelCap, attackDamage, defence, maxHp, xpThreshold } from '../src/game.js'
import { regionRows, regionTileAt, villageNpcs, caveEntrance, ironpeakEntrance, citadelEntrance } from '../src/villageMap.js'
import { enemyTypes, enemyById, regionEncounters, guarded, enraged } from '../src/enemies.js'
import { itemDefinitions } from '../src/items.js'
import { questDefinitions, finalQuestId, citadelUnlocked } from '../src/quests.js'
import { recipes } from '../src/crafting.js'
import { merchantPrices } from '../src/merchant.js'

test('release content targets, sprite references, obtainable items, quest targets and connected maps', () => {
  const sprites = readFileSync(new URL('../src/assets/sprites.svg', import.meta.url), 'utf8')
  assert.equal(Object.keys(regionRows).length, 5)
  assert.equal(campaignLevelCap, 10)
  assert.equal(levelCap, 15)
  assert.equal(Object.keys(questDefinitions).length, 15)
  assert.equal(enemyTypes.length, 20)
  assert.equal(Object.keys(itemDefinitions).length, 33)
  const encountered = new Set()
  for (const [region, rows] of Object.entries(regionRows)) {
    const reachable = new Set()
    const pending = [[0, 0]]
    while (pending.length) {
      const [x, y] = pending.pop()
      if (!regionTileAt(region, x, y)?.walkable || reachable.has(x + ',' + y)) continue
      reachable.add(x + ',' + y)
      pending.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1])
    }
    assert.equal(reachable.size, rows.flatMap((row, y) => [...row].filter((_, x) => regionTileAt(region, x, y)?.walkable)).length, region)
    const sites = regionEncounters[region] ?? []
    assert.equal(new Set(sites.map(site => site.x + ',' + site.y)).size, sites.length)
    for (const site of sites) {
      assert.ok(reachable.has(site.x + ',' + site.y), site.enemyId)
      assert.ok(enemyById(site.enemyId))
      assert.ok(!encountered.has(site.enemyId))
      encountered.add(site.enemyId)
    }
  }
  for (const [region, entrance] of [['Forest', caveEntrance], ['Cave', ironpeakEntrance], ['Ironpeak', citadelEntrance]]) {
    assert.ok(regionTileAt(region, entrance.x, entrance.y)?.walkable)
  }
  const loot = new Set()
  for (const enemy of enemyTypes) {
    assert.ok(encountered.has(enemy.id))
    assert.ok(sprites.includes('id="' + enemy.id + '"'))
    for (const [id, quantity] of Object.entries(enemy.rewards.loot)) {
      assert.ok(itemDefinitions[id] && Number.isSafeInteger(quantity) && quantity > 0)
      loot.add(id)
    }
  }
  for (const id of Object.keys(recipes)) assert.ok(sprites.includes('id="' + id + '"'))
  for (const id of Object.keys(itemDefinitions)) {
    assert.ok(loot.has(id) || merchantPrices[id]?.buy || rules.fresh().inventory[id] || recipes[id], id + ' is obtainable')
  }
  for (const quest of Object.values(questDefinitions)) {
    assert.ok(villageNpcs.some(npc => npc.id === quest.giver))
    for (const objective of quest.objectives) {
      assert.ok(objective.type === 'kill' ? encountered.has(objective.target) : loot.has(objective.target))
      if (objective.type === 'deliver') assert.ok(villageNpcs.some(npc => npc.id === objective.npc))
    }
  }
})

test('Citadel gate validates prerequisites and final boss phase and replay protection', () => {
  const game = {
    ...rules.fresh(), level: 10, xp: xpThreshold(10), hp: maxHp(10),
    location: 'Ironpeak', position: { ...citadelEntrance },
    quests: {
      'forest-supplies': { progress: [1, 1, 1], claimed: true },
      'cave-champion': { progress: [1], claimed: true },
      'highland-patrol': { progress: [2, 1], claimed: true },
      'ironpeak-ore': { progress: [2, 2], claimed: true },
      [finalQuestId]: { progress: [0], claimed: false }
    }
  }
  assert.ok(citadelUnlocked(game))
  assert.ok(rules.canEnterCitadel(game))
  game.xp = xpThreshold(9)
  game.level = 9
  assert.equal(rules.canEnterCitadel(game), false)
  game.level = 10
  game.xp = xpThreshold(10)
  game.quests['ironpeak-ore'].claimed = false
  assert.equal(rules.canEnterCitadel(game), false)
  assert.equal(rules.decode(JSON.stringify({ ...game, location: 'Citadel' })), null)
  game.quests['ironpeak-ore'].claimed = true
  rules.enterCitadel(game)
  assert.equal(game.location, 'Citadel')
  const regent = enemyById('citadel-regent')
  game.position = { x: 7, y: 5 }
  rules.explore(game)
  assert.equal(guarded(regent, 51), true)
  assert.equal(guarded(regent, 50), false)
  assert.equal(enraged(regent, 50), true)
  rules.attack(game)
  assert.equal(game.enemy, regent.maxHp - (attackDamage(game.level, game.equipment) - regent.guard))
  game.enemy = 50
  game.hp = maxHp(10)
  rules.attack(game)
  assert.equal(game.enemy, 50 - attackDamage(game.level, game.equipment))
  assert.equal(game.hp, maxHp(10) - (regent.damage + regent.rageDamage - defence(game.equipment)))
  game.quests[finalQuestId].progress[0] = 1
  assert.equal(rules.decode(JSON.stringify(game)), null, 'Completed boss cannot be imported as active')
})
