import { test } from 'node:test'
import assert from 'node:assert/strict'
import rules from '../src/game.js'
import { canVisitMerchant, merchantPrices, merchantListings, tradeTotal, trade } from '../src/merchant.js'
import { itemDefinitions } from '../src/items.js'

const nearby = () => ({ ...rules.fresh(), position: { x: 6, y: 4 }, gold: 50 })

test('merchant lists buyable stock and only owned sell-only loot', () => {
  const game = nearby()
  const ids = () => merchantListings(game).map(([id]) => id)
  assert.deepEqual(ids(), Object.keys(merchantPrices).filter(id => merchantPrices[id].buy))
  game.inventory['void-essence'] = 1
  assert.ok(ids().includes('void-essence'))
  assert.equal(trade(game, 'sell', 'void-essence'), merchantPrices['void-essence'].sell)
  assert.equal(ids().includes('void-essence'), false)
  game.inventory['healing-potion'] = 0
  assert.ok(ids().includes('healing-potion'), 'Buyable stock remains visible when inventory is empty')
})

test('merchant opens only next to Bram in the village while alive and out of combat', () => {
  const game = nearby()
  assert.equal(canVisitMerchant(game), true)
  for (const state of [{ position: { x: 6, y: 3 } }, { position: { x: 0, y: 0 } }, { location: 'Forest' }, { enemy: 9 }, { hp: 0 }]) {
    const blocked = { ...nearby(), ...state }
    const before = structuredClone(blocked)
    assert.equal(canVisitMerchant(blocked), false)
    assert.equal(trade(blocked, 'buy', 'healing-potion'), null)
    assert.equal(trade(blocked, 'sell', 'healing-potion'), null)
    assert.deepEqual(blocked, before)
  }
})

test('buy and sell update gold and stacks at catalogue prices, including multi-item transactions', () => {
  const game = nearby()
  assert.equal(tradeTotal(game, 'buy', 'healing-potion', 2), 8)
  assert.equal(trade(game, 'buy', 'healing-potion', 2), 8)
  assert.equal(game.gold, 42)
  assert.equal(game.inventory['healing-potion'], 3)
  assert.equal(trade(game, 'buy', 'leather-armour'), 10)
  assert.equal(rules.equip(game, 'armour', 'leather-armour'), true)
  assert.equal(trade(game, 'sell', 'healing-potion', 2), 4)
  assert.equal(game.gold, 36)
  assert.equal(game.inventory['healing-potion'], 1)
  game.inventory['wolf-pelt'] = 2
  assert.equal(trade(game, 'sell', 'wolf-pelt', 2), 4)
  assert.equal(game.inventory['wolf-pelt'], 0)
  assert.equal(game.gold, 40)
  assert.deepEqual(rules.load(JSON.stringify(game)), game)
  for (const [id, price] of Object.entries(merchantPrices)) {
    assert.ok(itemDefinitions[id])
    assert.ok(Number.isSafeInteger(price.sell) && price.sell > 0)
    if (price.buy !== undefined) assert.ok(Number.isSafeInteger(price.buy) && price.buy > price.sell)
  }
})

test('selling preserves the last equipped copy but allows surplus gear and unequipped items', () => {
  const game = nearby()
  const initial = structuredClone(game)
  assert.equal(trade(game, 'sell', 'wooden-sword'), null)
  assert.deepEqual(game, initial)
  assert.equal(trade(game, 'buy', 'wooden-sword'), 3)
  assert.equal(trade(game, 'sell', 'wooden-sword'), 1)
  assert.equal(game.inventory['wooden-sword'], 1)
  assert.equal(game.equipment.weapon, 'wooden-sword')
  assert.equal(rules.equip(game, 'weapon', null), true)
  assert.equal(trade(game, 'sell', 'wooden-sword'), 1)
  assert.equal(game.inventory['wooden-sword'], 0)
  assert.deepEqual(rules.load(JSON.stringify(game)), game)
})

test('invalid transactions never alter funds or inventory', () => {
  const game = nearby()
  const before = structuredClone(game)
  for (const [action, id, quantity] of [
    ['buy', 'moss-gel', 1], ['buy', 'unknown', 1], ['buy', '__proto__', 1], ['sell', 'constructor', 1],
    ['buy', 'healing-potion', 0], ['buy', 'healing-potion', -1], ['buy', 'healing-potion', 1.5],
    ['buy', 'healing-potion', '1'], ['buy', 'healing-potion', Infinity], ['buy', 'healing-potion', Number.MAX_SAFE_INTEGER],
    ['buy', 'copper-ring', 4], ['sell', 'healing-potion', 2], ['sell', 'wolf-pelt', 1], ['constructor', 'wooden-sword', 1]
  ]) {
    assert.equal(trade(game, action, id, quantity), null)
    assert.deepEqual(game, before)
  }
  game.inventory['healing-potion'] = Number.MAX_SAFE_INTEGER
  const fullStack = structuredClone(game)
  assert.equal(trade(game, 'buy', 'healing-potion'), null)
  assert.deepEqual(game, fullStack)
  game.gold = Number.MAX_SAFE_INTEGER
  const fullGold = structuredClone(game)
  assert.equal(trade(game, 'sell', 'healing-potion'), null)
  assert.deepEqual(game, fullGold)
})
