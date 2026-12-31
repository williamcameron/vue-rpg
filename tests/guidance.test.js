import { test } from 'node:test'
import assert from 'node:assert/strict'
import rules from '../src/game.js'
import { questGuidance, worldRegions } from '../src/guidance.js'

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
  assert.equal(questGuidance(game).marker, null)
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
