import { test } from 'node:test'
import assert from 'node:assert/strict'
import rules from '../src/game.js'
import { describeAction } from '../src/adventureLog.js'
test('combat rewards once, recovery and defeat', () => {
  const s = rules.fresh()
  rules.explore(s)
  rules.attack(s); rules.attack(s); rules.attack(s); rules.attack(s)
  assert.equal(s.hp, 16); assert.equal(s.gold, 3); assert.equal(s.xp, 5)
  s.hp = 1; rules.explore(s); rules.attack(s)
  assert.equal(s.hp, 0); rules.attack(s); assert.equal(s.enemy, 6)
  rules.rest(s); assert.equal(s.hp, 20); assert.equal(s.enemy, 0)
})
test('save round trip and invalid save fallback', () => {
  const s = rules.fresh(); rules.explore(s)
  assert.equal(rules.load(JSON.stringify(s)).enemy, 9)
  for (const raw of ['broken', 'null', '{"version":2}', JSON.stringify({...s, hp: -1})]) assert.equal(rules.load(raw).hp, 20)
})

test('adventure log describes real combat outcomes and ignores blocked actions', () => {
  const s = rules.fresh()
  const act = action => {
    const before = { ...s }
    rules[action](s)
    return describeAction(action, before, s)
  }
  assert.equal(act('attack'), null)
  assert.equal(act('explore'), 'A goblin appeared in Whispering Forest.')
  assert.equal(act('explore'), null)
  assert.equal(act('attack'), 'You dealt 3 damage and took 2 damage.')
  act('attack')
  assert.equal(act('attack'), 'Goblin defeated! +3 gold, +5 XP.')
  assert.equal(act('attack'), null)
  assert.equal(act('rest'), 'Rested in Oakwood Village. Health restored.')
  s.hp = 1
  act('explore')
  assert.equal(act('attack'), 'You were defeated. Return to Oakwood Village to recover.')
  assert.equal(act('attack'), null)
})
