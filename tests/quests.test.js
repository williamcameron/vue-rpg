import { test } from 'node:test'
import assert from 'node:assert/strict'
import rules from '../src/game.js'
import { questStatus, canAcceptQuest, acceptQuest, canDeliverQuest, deliverQuest, canClaimQuest, claimQuest } from '../src/quests.js'

const id = 'forest-supplies'
const elder = { x: 2, y: 2 }
const merchant = { x: 6, y: 4 }
function fight(game, position) {
  game.location = 'Forest'
  game.position = position
  rules.explore(game)
  while (game.enemy) rules.attack(game)
}
function accepted() {
  const game = { ...rules.fresh(), position: elder }
  assert.equal(acceptQuest(game, id), true)
  return game
}

test('quest acceptance requires the giver and cannot be repeated or backdated', () => {
  const game = rules.fresh()
  fight(game, { x: 0, y: 0 })
  assert.deepEqual(game.quests, {})
  assert.equal(canAcceptQuest(game, id), false)
  rules.rest(game)
  game.position = elder
  assert.equal(acceptQuest(game, 'unknown'), false)
  assert.equal(acceptQuest(game, '__proto__'), false)
  assert.equal(questStatus(game, id), 'Available')
  assert.equal(acceptQuest(game, id), true)
  assert.equal(acceptQuest(game, id), false)
  assert.deepEqual(game.quests[id], { progress: [0, 0, 0], claimed: false })
  assert.equal(questStatus(game, id), 'In progress')
})

test('victories and actual loot advance capped progress, but flee and defeat do not', () => {
  const game = accepted()
  game.location = 'Forest'
  game.position = { x: 0, y: 0 }
  rules.explore(game)
  rules.flee(game)
  assert.deepEqual(game.quests[id].progress, [0, 0, 0])
  rules.explore(game)
  game.hp = 1
  rules.attack(game)
  assert.deepEqual(game.quests[id].progress, [0, 0, 0])
  fight(game, { x: 0, y: 0 })
  assert.deepEqual(game.quests[id].progress, [1, 0, 0])
  fight(game, { x: 0, y: 0 })
  assert.deepEqual(game.quests[id].progress, [1, 0, 0])
  game.inventory['moss-gel'] = Number.MAX_SAFE_INTEGER
  fight(game, { x: 1, y: 2 })
  assert.deepEqual(game.quests[id].progress, [1, 0, 0])
  game.inventory['moss-gel'] = 0
  fight(game, { x: 1, y: 2 })
  assert.deepEqual(game.quests[id].progress, [1, 1, 0])
  assert.equal(game.inventory['moss-gel'], 1)
})

test('delivery requires prior objectives, the recipient and owned loot; claims happen once at the giver', () => {
  const game = accepted()
  game.position = merchant
  game.inventory['moss-gel'] = 1
  assert.equal(deliverQuest(game, id, 2), false)
  fight(game, { x: 0, y: 0 })
  fight(game, { x: 1, y: 2 })
  assert.equal(canDeliverQuest(game, id, 2), false)
  rules.rest(game)
  game.position = merchant
  game.inventory['moss-gel'] = 0
  assert.equal(deliverQuest(game, id, 2), false)
  game.inventory['moss-gel'] = 1
  assert.equal(deliverQuest(game, id, 0), false)
  assert.equal(deliverQuest(game, id, '2'), false)
  assert.equal(deliverQuest(game, id, 2), true)
  assert.equal(game.inventory['moss-gel'], 0)
  assert.equal(deliverQuest(game, id, 2), false)
  assert.equal(questStatus(game, id), 'Complete')
  assert.equal(canClaimQuest(game, id), false)
  game.position = elder
  game.gold = Number.MAX_SAFE_INTEGER
  assert.equal(claimQuest(game, id), false)
  game.gold = 5
  const reloaded = rules.load(JSON.stringify(game))
  assert.equal(claimQuest(reloaded, id), true)
  assert.equal(reloaded.gold, 11)
  assert.equal(questStatus(reloaded, id), 'Claimed')
  const after = rules.load(JSON.stringify(reloaded))
  assert.equal(claimQuest(after, id), false)
  assert.equal(acceptQuest(after, id), false)
  assert.equal(after.gold, 11)
})

test('older saves have an empty quest journal and invalid explicit quest states are rejected', () => {
  const { quests, ...old } = rules.fresh()
  assert.deepEqual(rules.load(JSON.stringify(old)).quests, {})
  for (const invalid of [null, [], { unknown: { progress: [], claimed: false } },
    { [id]: { progress: [2, 0, 0], claimed: false } }, { [id]: { progress: [0, 0, 1], claimed: false } },
    { [id]: { progress: [1, 0, 0], claimed: true } }, { [id]: { progress: [1, 1, 0], claimed: 'false' } }]) {
    assert.equal(rules.decode(JSON.stringify({ ...old, quests: invalid })), null)
  }
})
