import { test } from 'node:test'
import assert from 'node:assert/strict'
import rules from '../src/game.js'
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
