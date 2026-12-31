import { test } from 'node:test'
import assert from 'node:assert/strict'
import rules, { attackDamage, defence } from '../src/game.js'
import { createGameState } from '../src/gameState.js'
import { recipes, craft, craftIssue, craftWarnings } from '../src/crafting.js'

const prepared = () => ({ ...rules.fresh(), gold: 30, position: { x: 6, y: 4 }, inventory: { ...rules.fresh().inventory, 'moss-gel': 5, 'wolf-pelt': 3, 'beetle-shell': 2 } })
test('three recipes trade materials and gold for distinct equippable builds', () => {
  const g = prepared()
  for (const id of Object.keys(recipes)) {
    const before = g.gold
    assert.equal(craftIssue(g, id), '')
    assert.equal(craft(g, id), true)
    assert.equal(g.inventory[id], 1)
    assert.equal(g.gold, before - recipes[id].gold)
    assert.ok(rules.equip(g, 'accessory', id))
    assert.ok(rules.decode(JSON.stringify(g)))
  }
  const stats = Object.keys(recipes).map(id => {
    rules.equip(g, 'accessory', id)
    return [attackDamage(g.level, g.equipment), defence(g.equipment)]
  })
  assert.deepEqual(stats, [[5, 0], [3, 2], [4, 1]])
})
test('craft rejects invalid, insufficient, overflow, remote or combat actions atomically', () => {
  for (const [id, modify] of [
    ['missing', () => {}], ['thorn-band', g => { g.gold = 0 }],
    ['thorn-band', g => { g.inventory['moss-gel'] = 0 }],
    ['thorn-band', g => { g.inventory['thorn-band'] = Number.MAX_SAFE_INTEGER }],
    ['thorn-band', g => { g.position = { x: 0, y: 0 } }],
    ['thorn-band', g => { g.enemy = 1 }]
  ]) {
    const g = prepared(); modify(g)
    const before = JSON.stringify(g)
    assert.equal(craft(g, id), false)
    assert.equal(JSON.stringify(g), before)
  }
})
test('active delivery materials warn and successful craft saves and reloads once', () => {
  const g = prepared()
  g.inventory['moss-gel'] = 2
  g.quests['forest-supplies'] = { progress: [1, 1, 0], claimed: false }
  assert.deepEqual(craftWarnings(g, 'thorn-band'), ['Moss gel'])
  const data = new Map([['vue-rpg-save', JSON.stringify(g)]])
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) }
  const state = createGameState(() => storage)
  assert.match(state.craft('thorn-band'), /Crafted/)
  assert.equal(state.craft('thorn-band'), null)
  const restored = createGameState(() => storage)
  assert.equal(restored.state.game.inventory['thorn-band'], 1)
  assert.equal(restored.state.game.inventory['moss-gel'], 0)
  assert.equal(restored.state.game.gold, 22)
})

test('a failed craft save leaves live materials and gold unchanged', () => {
  const g = prepared()
  const storage = { getItem: key => key === 'vue-rpg-save' ? JSON.stringify(g) : null, setItem: () => { throw Error('quota') } }
  const state = createGameState(() => storage)
  const before = state.exportSave()
  assert.equal(state.craft('thorn-band'), null)
  assert.equal(state.exportSave(), before)
  assert.match(state.state.saveStatus, /Unable to save/)
})
