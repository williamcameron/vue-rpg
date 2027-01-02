import { test } from 'node:test'
import assert from 'node:assert/strict'
import rules, { attackDamage, defence } from '../src/game.js'

test('equipment requires ownership and compatible slots and never changes inventory', () => {
  const game = rules.fresh()
  Object.assign(game.inventory, { 'iron-sword': 2, 'leather-armour': 1, 'iron-shield': 1, 'copper-ring': 1, 'oak-staff': 0 })
  const inventory = { ...game.inventory }
  for (const [slot, item] of [['weapon', 'healing-potion'], ['armour', 'iron-sword'], ['weapon', 'oak-staff'], ['weapon', '__proto__'], ['constructor', null], ['weapon', ['iron-sword']]]) {
    assert.equal(rules.equip(game, slot, item), false)
  }
  for (const [slot, item] of [['weapon', 'iron-sword'], ['armour', 'leather-armour'], ['shield', 'iron-shield'], ['accessory', 'copper-ring']]) {
    assert.equal(rules.equip(game, slot, item), true)
    assert.equal(rules.equip(game, slot, item), false)
  }
  assert.deepEqual(game.inventory, inventory)
  assert.equal(attackDamage(1, game.equipment), 5)
  assert.equal(defence(game.equipment), 2)
  assert.equal(rules.equip(game, 'weapon', null), true)
  assert.equal(attackDamage(1, game.equipment), 3)
  assert.deepEqual(game.inventory, inventory)
  assert.deepEqual(rules.load(JSON.stringify(game)), game)
})

test('equipment affects attacks, defending and potion retaliation; changes are blocked during combat', () => {
  const game = rules.fresh()
  Object.assign(game.inventory, { 'iron-sword': 1, 'leather-armour': 1, 'iron-shield': 1 })
  rules.equip(game, 'weapon', 'iron-sword')
  rules.equip(game, 'armour', 'leather-armour')
  rules.equip(game, 'shield', 'iron-shield')
  rules.enterForest(game)
  rules.explore(game)
  assert.equal(rules.equip(game, 'weapon', null), false)
  rules.attack(game)
  assert.equal(game.enemy, 5)
  assert.equal(game.hp, 19)
  rules.defend(game)
  assert.equal(game.hp, 18)
  game.hp = 8
  rules.potion(game)
  assert.equal(game.hp, 15)
  assert.equal(game.inventory['healing-potion'], 0)
  rules.flee(game)
  assert.equal(rules.equip(game, 'weapon', null), true)
  assert.equal(attackDamage(1, game.equipment), 2)
})

test('older saves retain their starter damage without creating items; invalid equipment is rejected', () => {
  const { equipment, ...old } = rules.fresh()
  for (const version of [1, 2]) {
    const loaded = rules.decode(JSON.stringify({ ...old, version })).game
    assert.deepEqual(loaded.equipment, equipment)
    assert.deepEqual(loaded.inventory, old.inventory)
    assert.equal(attackDamage(loaded.level, loaded.equipment), 3)
  }
  const empty = { ...old, inventory: { ...old.inventory, 'wooden-sword': 0 } }
  assert.equal(rules.decode(JSON.stringify(empty)).game.equipment.weapon, null)
  for (const invalid of [null, [], {}, { ...equipment, weapon: 'iron-sword' },
    { ...equipment, armour: 'wooden-sword' }, { ...equipment, extra: 'wooden-sword' }, { ...equipment, weapon: ['wooden-sword'] }]) {
    assert.equal(rules.decode(JSON.stringify({ ...old, equipment: invalid })), null)
  }
  assert.equal(rules.decode(JSON.stringify({ ...empty, equipment })), null)
})
