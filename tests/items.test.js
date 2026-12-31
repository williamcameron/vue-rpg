import test from 'node:test'
import assert from 'node:assert/strict'
import { itemDefinitions, addItem, removeItem } from '../src/items.js'

test('catalogue defines at least ten named and described items', () => {
  assert.ok(Object.keys(itemDefinitions).length >= 10)
  for (const item of Object.values(itemDefinitions)) {
    assert.ok(item.name && item.type && item.description)
  }
})

test('stacks add and remove without negative quantities or partial changes', () => {
  const inventory = {}
  assert.equal(addItem(inventory, 'moss-gel'), true)
  assert.equal(addItem(inventory, 'moss-gel', 4), true)
  assert.equal(removeItem(inventory, 'moss-gel', 6), false)
  assert.equal(inventory['moss-gel'], 5)
  assert.equal(removeItem(inventory, 'moss-gel', 5), true)
  assert.equal(inventory['moss-gel'], 0)
  assert.equal(removeItem(inventory, 'moss-gel'), false)
})

test('stack operations reject unknown items, unsafe quantities and overflow', () => {
  const inventory = { 'healing-potion': Number.MAX_SAFE_INTEGER }
  const before = { ...inventory }
  for (const id of ['unknown', '__proto__', 'constructor']) {
    assert.equal(addItem(inventory, id), false)
    assert.equal(removeItem(inventory, id), false)
  }
  for (const quantity of [0, -1, 1.5, '1', NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(addItem(inventory, 'healing-potion', quantity), false)
    assert.equal(removeItem(inventory, 'healing-potion', quantity), false)
  }
  assert.equal(addItem(inventory, 'healing-potion'), false)
  assert.equal(removeItem(inventory, 'wolf-pelt'), false)
  assert.deepEqual(inventory, before)
})
