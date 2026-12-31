import { test } from 'node:test'
import assert from 'node:assert/strict'
import rules from '../src/game.js'
import { questDefinitions, questJournalGroups, npcConversation, questStatus, canAcceptQuest, acceptQuest, canDeliverQuest, deliverQuest, canClaimQuest, claimQuest } from '../src/quests.js'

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

test('journal groups each quest once and keeps newly unlocked or in-progress quests visible', () => {
  const game = { ...rules.fresh(), position: elder }
  const ids = entries => entries.map(([id]) => id)
  let groups = questJournalGroups(game)
  assert.deepEqual(ids(groups.active), ['forest-supplies', 'wolf-watch', 'beetle-shell'])
  assert.equal(groups.locked.length, 12)
  assert.equal(groups.claimed.length, 0)
  assert.equal(acceptQuest(game, id), true)
  assert.ok(ids(questJournalGroups(game).active).includes(id))
  game.quests[id].progress = [1, 1, 1]
  game.level = 3
  assert.ok(ids(questJournalGroups(game).active).includes(id), 'Complete quests remain actionable')
  assert.equal(claimQuest(game, id), true)
  groups = questJournalGroups(game)
  assert.deepEqual(ids(groups.claimed), [id])
  assert.ok(ids(groups.active).includes('cave-champion'))
  assert.equal(ids(groups.locked).includes('cave-champion'), false)
  assert.deepEqual([...ids(groups.active), ...ids(groups.locked), ...ids(groups.claimed)].sort(), Object.keys(questDefinitions).sort())
})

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

test('nearby conversations offer valid quest choices and track progress without changing the save', () => {
  const game = { ...rules.fresh(), position: elder }
  const initial = JSON.stringify(game)
  const elderTopics = npcConversation(game, 'elder').quests
  assert.deepEqual(elderTopics.map(topic => topic.id), ['forest-supplies', 'wolf-watch', 'cave-champion', 'highland-patrol', 'cavern-survey', 'brute-threat', 'giant-watch', 'citadel-vanguard', 'rune-watch', 'citadel-regent'])
  assert.ok(elderTopics.slice(0, 2).every(topic => topic.choices[0].action === 'accept'))
  assert.deepEqual(elderTopics[2].choices, [])
  assert.match(elderTopics[2].message, /Reach level 3/)
  assert.equal(JSON.stringify(game), initial)
  assert.equal(npcConversation(game, 'merchant'), null)
  assert.equal(npcConversation(game, 'unknown'), null)

  acceptQuest(game, id)
  let topic = npcConversation(game, 'elder').quests.find(topic => topic.id === id)
  assert.equal(topic.choices.length, 0)
  assert.match(topic.message, /Defeat a goblin/)
  game.position = merchant
  topic = npcConversation(game, 'merchant').quests.find(topic => topic.id === id)
  assert.equal(topic.choices.length, 0)
  assert.match(topic.message, /earlier objectives/)

  fight(game, { x: 0, y: 0 })
  fight(game, { x: 1, y: 2 })
  rules.rest(game)
  game.position = merchant
  topic = npcConversation(game, 'merchant').quests.find(topic => topic.id === id)
  assert.deepEqual(topic.choices.map(({ action, index }) => ({ action, index })), [{ action: 'deliver', index: 2 }])
  assert.equal(deliverQuest(game, id, topic.choices[0].index), true)
  game.position = elder
  topic = npcConversation(game, 'elder').quests.find(topic => topic.id === id)
  assert.equal(topic.choices[0].action, 'claim')
  assert.equal(claimQuest(game, id), true)
  topic = npcConversation(game, 'elder').quests.find(topic => topic.id === id)
  assert.equal(topic.choices.length, 0)
  assert.match(topic.message, /Thank you/)

  game.enemy = 9
  assert.equal(npcConversation(game, 'elder'), null)
  game.enemy = 0
  game.hp = 0
  assert.equal(npcConversation(game, 'elder'), null)
  game.hp = 20
  game.location = 'Forest'
  assert.equal(npcConversation(game, 'elder'), null)
})

test('three starter quests use existing encounters, persist independently and reward once', () => {
  const wolf = 'wolf-watch', shell = 'beetle-shell'
  assert.equal(Object.keys(questDefinitions).filter(key => questStatus(rules.fresh(), key) === 'Available').length, 3)
  let game = accepted()
  // Preserve an existing Forest supplies save with partial progress.
  fight(game, { x: 0, y: 0 })
  rules.rest(game)
  game.position = elder
  game = rules.load(JSON.stringify(game))
  assert.deepEqual(game.quests[id].progress, [1, 0, 0])
  assert.equal(questStatus(game, wolf), 'Available')
  assert.equal(acceptQuest(game, wolf), true)
  assert.equal(acceptQuest(game, shell), false)
  game.position = merchant
  assert.equal(acceptQuest(game, shell), true)
  assert.equal(rules.equip(game, 'weapon', 'iron-sword'), true)

  fight(game, { x: 5, y: 2 })
  assert.deepEqual(game.quests[wolf].progress, [1])
  assert.deepEqual(game.quests[shell].progress, [0, 0])
  rules.rest(game)
  fight(game, { x: 5, y: 2 })
  assert.equal(questStatus(game, wolf), 'Complete')
  rules.rest(game)
  fight(game, { x: 7, y: 5 })
  assert.deepEqual(game.quests[shell].progress, [1, 0])
  assert.equal(game.inventory['beetle-shell'], 1)
  rules.rest(game)

  game = rules.load(JSON.stringify(game))
  game.position = merchant
  const shellTopic = npcConversation(game, 'merchant').quests.find(topic => topic.id === shell)
  assert.equal(shellTopic.choices[0].action, 'deliver')
  assert.equal(deliverQuest(game, shell, 1), true)
  assert.equal(game.inventory['beetle-shell'], 0)
  const gold = game.gold
  assert.equal(claimQuest(game, shell), true)
  assert.equal(game.gold, gold + 8)
  assert.equal(claimQuest(game, wolf), false)
  game.position = elder
  assert.equal(claimQuest(game, wolf), true)
  game = rules.load(JSON.stringify(game))
  assert.equal(game.gold, gold + 17)
  assert.equal(claimQuest(game, wolf), false)
  assert.equal(questStatus(game, wolf), 'Claimed')
  assert.equal(questStatus(game, shell), 'Claimed')
  assert.deepEqual(game.quests[id].progress, [1, 0, 0])
})
