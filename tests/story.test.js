import { test } from 'node:test'
import assert from 'node:assert/strict'
import rules from '../src/game.js'
import { createGameState } from '../src/gameState.js'
import { pathToTile } from '../src/guidance.js'
import { clues, discover, nextClue } from '../src/story.js'

const key = 'vue-rpg-save'
const unlocked = () => ({
  ...rules.fresh(), level: 3, xp: 60, location: 'Cave',
  quests: { 'forest-supplies': { progress: [1, 1, 1], claimed: true }, 'cave-champion': { progress: [0], claimed: false } }
})

test('all three story clues are reachable, ordered, optional, and require an explicit safe interaction', () => {
  const game = rules.fresh()
  assert.equal(discover(game), null)
  for (const [index, clue] of clues.entries()) {
    if (index === 2) Object.assign(game, unlocked(), { story: game.story })
    game.location = clue.region
    game.position = { x: 0, y: 0 }
    const path = pathToTile(game, clue)
    assert.ok(path.length)
    for (const step of path) assert.equal(rules.move(game, step.direction), true)
    assert.equal(nextClue(game), clue)
    game.enemy = 1
    assert.equal(discover(game), null)
    game.enemy = 0
    assert.ok(discover(game, index === 2 ? 'return' : null))
    assert.equal(discover(game), null)
  }
  assert.equal(game.gold, 3)
  assert.equal(game.story.choice, 'return')
  assert.equal(nextClue(game), null)
  assert.deepEqual(rules.load(JSON.stringify(game)).story, game.story)
})

test('story branches persist exactly once and preserve old saves, including failed reward capacity', () => {
  const base = { ...unlocked(), position: { x: 3, y: 1 }, story: { clues: clues.slice(0, 2).map(clue => clue.id), choice: null } }
  for (const choice of ['return', 'honour']) {
    const data = new Map([[key, JSON.stringify(base)]])
    const storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) }
    const session = createGameState(() => storage)
    assert.equal(session.discover('wrong'), null)
    assert.equal(session.discover(), null)
    assert.ok(session.discover(choice))
    const restored = createGameState(() => storage)
    assert.equal(restored.state.game.story.choice, choice)
    assert.equal(restored.discover(choice), null)
    assert.equal(restored.state.game.gold, choice === 'return' ? 3 : 0)
    assert.equal(restored.state.game.inventory['healing-potion'], choice === 'honour' ? 2 : 1)
  }
  const full = { ...base, gold: Number.MAX_SAFE_INTEGER }
  assert.equal(discover(full, 'return'), null)
  assert.equal(full.story.clues.length, 2)
  assert.equal(rules.decode(JSON.stringify(rules.fresh())).game.story, undefined)
  for (const story of [
    { clues: ['unknown'], choice: null },
    { clues: [clues[1].id], choice: null },
    { clues: [clues[0].id, clues[0].id], choice: null },
    { clues: [clues[0].id], choice: 'return' },
    { clues: clues.map(clue => clue.id), choice: ['return'] },
    { clues: clues.map(clue => clue.id), choice: null }
  ]) assert.equal(rules.decode(JSON.stringify({ ...base, story })), null)
  assert.equal(rules.decode(JSON.stringify({ ...rules.fresh(), story: { clues: clues.map(clue => clue.id), choice: 'return' } })), null)
})
