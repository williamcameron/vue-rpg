import { test } from 'node:test'
import assert from 'node:assert/strict'
import rules, { xpThreshold, maxHp } from '../src/game.js'
import { questGuidance, worldRegions, objectiveRoute, pathToTile, travelRoute } from '../src/guidance.js'

import { villageInn, canTalkToNpc } from '../src/villageMap.js'
import { acceptQuest, deliverQuest, claimQuest, questStatus } from '../src/quests.js'

test('guide follows forest supplies from acceptance through kill, collection, delivery and claim', () => {
  const game = rules.fresh()
  assert.equal(questGuidance(game).target, 'Elder Mira · Oakwood Village')
  assert.deepEqual(questGuidance(game).marker, { region: 'Village', x: 2, y: 1, name: 'Elder Mira' })
  game.quests['forest-supplies'] = { progress: [0, 0, 0], claimed: false }
  assert.match(questGuidance(game).travel, /Whispering Forest/)
  assert.deepEqual(questGuidance(game).marker, { region: 'Village', x: 0, y: 0 })
  game.location = 'Forest'
  assert.match(questGuidance(game).target, /Goblin/)
  game.quests['forest-supplies'].progress[0] = 1
  assert.match(questGuidance(game).target, /Moss slime/)
  game.quests['forest-supplies'].progress[1] = 1
  assert.match(questGuidance(game).text, /Recover the required materials/)
  game.inventory['moss-gel'] = 1
  assert.match(questGuidance(game).travel, /Oakwood Village/)
  assert.match(questGuidance(game).target, /Merchant Bram/)
  game.quests['forest-supplies'].progress[2] = 1
  assert.match(questGuidance(game).text, /Claim reward/)
  game.quests['forest-supplies'].claimed = true
  assert.match(questGuidance(game).text, /Reach level 3/)
  assert.equal(questGuidance(game).id, 'wolf-watch')
  assert.match(questGuidance(game).text, /60 XP remaining/)
  assert.deepEqual(questGuidance(game).marker, { region: 'Forest', x: 0, y: 0 })
})
test('guidance respects locked gates, invalid and claimed preferences, and tracks other eligible quests', () => {
  const game = rules.fresh()
  assert.equal(questGuidance(game, 'wolf-watch').id, 'wolf-watch')
  assert.equal(questGuidance(game, 'missing').id, 'forest-supplies')
  assert.equal(questGuidance(game, 'citadel-regent').id, 'forest-supplies')
  assert.deepEqual(worldRegions(game).map(region => region.unlocked), [true, true, false, false, false])
  game.level = 3
  game.quests['forest-supplies'] = { progress: [1, 1, 1], claimed: true }
  assert.match(questGuidance(game, 'forest-supplies').text, /Accept quest/)
  game.quests['cave-champion'] = { progress: [0], claimed: false }
  game.location = 'Forest'
  assert.deepEqual(questGuidance(game).marker, { region: 'Forest', x: 8, y: 5 })
  assert.match(questGuidance(game).travel, /Goblin Cave/)
  game.location = 'Cave'
  assert.match(questGuidance(game).target, /Goblin chieftain/)
  game.quests['cave-champion'].progress[0] = 1
  assert.match(questGuidance(game).text, /Claim reward/)
  assert.match(questGuidance(game).travel, /Whispering Forest/)
})

test('tracked quest and guide visibility persist as optional preferences', async () => {
  const { readPreferences, savePreferences } = await import('../src/preferences.js')
  const data = new Map()
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) }
  savePreferences({ sound: false, motion: true, trackedQuest: 'wolf-watch', hideGuide: true }, () => storage)
  assert.deepEqual(readPreferences(() => storage), { sound: false, motion: true, trackedQuest: 'wolf-watch', hideGuide: true })
})

test('a new player can follow only the suggested moves to accept, fight, deliver and claim', () => {
  let game = rules.fresh()
  const follow = () => {
    for (let i = 0; i < 54; i++) {
      const guide = questGuidance(game)
      const before = JSON.stringify(game)
      const route = objectiveRoute(game, guide)
      assert.equal(JSON.stringify(game), before, 'guidance is read-only')
      assert.ok(route, 'there must be a walkable route')
      if (!route.direction) return route.text
      assert.equal(rules.move(game, route.direction), true, 'suggested move obeys collision')
    }
    assert.fail('route did not terminate')
  }
  const fight = () => {
    rules.explore(game)
    assert.ok(game.enemy)
    assert.equal(objectiveRoute(game, questGuidance(game)), null)
    for (let i = 0; game.enemy && i < 20; i++) rules.attack(game)
    assert.equal(game.enemy, 0)
    assert.equal(game.location, 'Forest')
  }
  assert.equal(follow(), 'Talk to Elder Mira')
  assert.ok(acceptQuest(game, 'forest-supplies'))
  assert.match(follow(), /Enter Whispering Forest/)
  rules.enterForest(game)
  assert.equal(game.enemy, 0)
  assert.match(follow(), /At the objective/)
  fight()
  assert.match(follow(), /At the objective/)
  fight()
  game = rules.load(JSON.stringify(game))
  assert.match(follow(), /At the objective/)
  rules.leave(game)
  assert.equal(follow(), 'Talk to Merchant Bram')
  assert.ok(deliverQuest(game, 'forest-supplies', 2))
  assert.equal(follow(), 'Talk to Elder Mira')
  assert.ok(claimQuest(game, 'forest-supplies'))
  assert.equal(questStatus(game, 'forest-supplies'), 'Claimed')
  assert.equal(questGuidance(game).id, 'wolf-watch')
  assert.ok(objectiveRoute(game, questGuidance(game)))
})

test('route suggestions follow real terrain and refuse unrelated, unavailable or locked destinations', () => {
  const game = rules.fresh()
  game.location = 'Cave'
  const marker = { region: 'Cave', x: 7, y: 5 }
  assert.equal(objectiveRoute(game, { marker }).direction, 'right')
  assert.equal(objectiveRoute(game, { marker: { ...marker, region: 'Forest' } }), null)
  assert.equal(objectiveRoute(game, { marker: { ...marker, x: 8, y: 0 } }), null)
  game.position = { x: 6, y: 5 }
  assert.equal(objectiveRoute(game, { marker: { region: 'Cave', ...game.position }, gateLocked: true }).text, 'Gate locked — meet the requirements first.')
  game.hp = 0
  assert.equal(objectiveRoute(game, { marker }), null)
  game.hp = 20
  game.enemy = 4
  assert.equal(objectiveRoute(game, { marker }), null)
})

test('selected route previews are read-only, then obey actual movement and NPC adjacency', () => {
  const game = rules.fresh()
  const marker = { region: 'Village', x: 2, y: 1 }
  const before = JSON.stringify(game)
  const path = travelRoute(game, marker)
  assert.equal(JSON.stringify(game), before)
  assert.equal(path.length, 2)
  for (const step of path) {
    assert.equal(rules.move(game, step.direction), true)
    assert.deepEqual(game.position, { x: step.x, y: step.y })
  }
  assert.deepEqual(travelRoute(game, marker), [])
  assert.equal(game.enemy, 0)
  assert.deepEqual(game.quests, rules.fresh().quests)
})

test('destination travel rejects locked gates, blocked tiles and unavailable movement', () => {
  const game = rules.fresh()
  assert.equal(travelRoute(game, { region: 'Village', x: 2, y: 0 }), null)
  assert.equal(travelRoute(game, { region: 'Village', x: -1, y: 0 }), null)
  assert.equal(travelRoute(game, { region: 'Forest', x: 0, y: 0 }), null)
  game.location = 'Forest'
  const gate = { region: 'Forest', x: 8, y: 5 }
  assert.ok(pathToTile(game, gate).length)
  assert.equal(travelRoute(game, gate), null)
  game.level = 3
  game.quests['forest-supplies'] = { progress: [1, 1, 1], claimed: true }
  game.quests['cave-champion'] = { progress: [0], claimed: false }
  const path = travelRoute(game, gate)
  assert.ok(path.length)
  for (const step of path) assert.equal(rules.move(game, step.direction), true)
  assert.deepEqual(game.position, { x: 8, y: 5 })
  assert.equal(game.location, 'Forest', 'walking does not enter a gate automatically')
  game.enemy = 4
  assert.equal(travelRoute(game, gate), null)
  game.enemy = 0
  game.hp = 0
  assert.equal(travelRoute(game, gate), null)
})


test('the inn is a named adjacent destination; walking never purchases healing', () => {
  const marker = { region: 'Village', ...villageInn }
  for (const gold of [0, 2, 3]) {
    const game = { ...rules.fresh(), hp: 5, gold }
    const route = travelRoute(game, marker)
    assert.ok(route.length)
    const initial = structuredClone(game)
    for (const { direction, x, y } of route) {
      assert.equal(rules.move(game, direction), true)
      assert.deepEqual(game.position, { x, y })
      assert.notDeepEqual(game.position, { x: villageInn.x, y: villageInn.y })
    }
    assert.equal(canTalkToNpc(game, villageInn), true)
    assert.deepEqual(travelRoute(game, marker), [])
    assert.match(objectiveRoute(game, { marker }).text, /At the inn/)
    assert.equal(game.hp, initial.hp)
    assert.equal(game.gold, gold)
    assert.equal(rules.canHealAtInn(game), gold >= 3)
    rules.healAtInn(game)
    assert.equal(game.hp, gold >= 3 ? 20 : 5)
    assert.equal(game.gold, gold >= 3 ? gold - 3 : gold)
  }
  const defeated = { ...rules.fresh(), hp: 0 }
  assert.equal(travelRoute(defeated, marker), null)
  assert.equal(travelRoute({ ...rules.fresh(), location: 'Forest' }, marker), null)
})

test('level-gated guide prioritises regional side quests, then reachable repeatable enemies; explicit tracking wins', () => {
  const game = { ...rules.fresh(), level: 3, xp: xpThreshold(3), hp: maxHp(3), location: 'Cave',
    quests: {
      'forest-supplies': { progress: [1, 1, 1], claimed: true },
      'cave-champion': { progress: [1], claimed: true },
      'wolf-watch': { progress: [2], claimed: true },
      'beetle-shell': { progress: [1, 1], claimed: true }
    } }
  let guide = questGuidance(game)
  assert.match(guide.text, /500 XP remaining/)
  assert.match(guide.target, /Goblin guard/)
  assert.equal(guide.marker.region, 'Cave')
  assert.ok(travelRoute(game, guide.marker).length)
  const initial = structuredClone(game)
  questGuidance(game)
  assert.deepEqual(game, initial)
  Object.assign(game, { level: 4, xp: xpThreshold(4), hp: maxHp(4) })
  guide = questGuidance(game)
  assert.equal(guide.id, 'cavern-survey')
  assert.match(guide.text, /440 XP remaining/)
  assert.match(guide.target, /Elder Mira/)
  assert.equal(guide.gateLocked, false)
  const explicitlyTracked = questGuidance(game, 'echo-crystals')
  assert.equal(explicitlyTracked.id, 'echo-crystals')
  assert.doesNotMatch(explicitlyTracked.text, /XP remaining/)
  for (const [id, progress] of [['cavern-survey', [2]], ['echo-crystals', [2, 2]], ['brute-threat', [2]]]) game.quests[id] = { progress, claimed: true }
  guide = questGuidance(game)
  assert.match(guide.target, /Shadow acolyte/)
  assert.equal(guide.marker.region, 'Cave')
  assert.ok(travelRoute(game, guide.marker).length)
  Object.assign(game, { level: 8, xp: xpThreshold(8), hp: maxHp(8) })
  assert.equal(questGuidance(game).id, 'highland-patrol')
  assert.doesNotMatch(questGuidance(game).text, /XP remaining/)

  Object.assign(game, { level: 9, xp: xpThreshold(9), hp: maxHp(9), location: 'Ironpeak' })
  game.quests['highland-patrol'] = { progress: [2, 1], claimed: true }
  game.quests['ironpeak-ore'] = { progress: [2, 2], claimed: true }
  guide = questGuidance(game)
  assert.equal(guide.id, 'rime-research')
  assert.match(guide.text, /180 XP remaining/)
  assert.equal(guide.gateLocked, false)
  game.quests['rime-research'] = { progress: [2, 2], claimed: true }
  game.quests['giant-watch'] = { progress: [2], claimed: true }
  guide = questGuidance(game)
  assert.match(guide.target, /Ridge giant/)
  assert.equal(guide.marker.region, 'Ironpeak')
  assert.ok(travelRoute(game, guide.marker).length)
  Object.assign(game, { level: 10, xp: xpThreshold(10), hp: maxHp(10) })
  assert.equal(questGuidance(game).id, 'citadel-regent')
  assert.doesNotMatch(questGuidance(game).text, /XP remaining/)
})
