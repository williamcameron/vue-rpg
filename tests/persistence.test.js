import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGameState } from '../src/gameState.js'
import rules from '../src/game.js'

const key = 'vue-rpg-save'
const backupKey = key + '-backup'
const recoveryKey = key + '-recovery'
const fixture = entries => {
  const data = new Map(entries)
  const writes = []
  const storage = {
    getItem(key) { return data.get(key) ?? null },
    setItem(key, value) { writes.push(key); data.set(key, value) }
  }
  return { data, writes, storage }
}

test('only meaningful actions write and preserve the previous save', () => {
  const { data, writes, storage } = fixture([])
  const session = createGameState(() => storage)
  session.act('attack')
  session.act('rest')
  assert.equal(writes.length, 0)
  assert.equal(session.act('explore'), null)
  assert.equal(writes.length, 0)
  assert.equal(session.act('enterForest'), 'Entered Whispering Forest.')
  const arrival = data.get(key)
  assert.equal(JSON.parse(arrival).enemy, 0)
  assert.equal(createGameState(() => storage).state.game.location, 'Forest')
  assert.equal(session.act('enterForest'), null)
  assert.equal(writes.length, 1)
  session.act('explore')
  const first = data.get(key)
  assert.equal(JSON.parse(first).version, 2)
  assert.equal(data.get(backupKey), arrival)
  session.act('explore')
  assert.equal(writes.length, 3)
  session.act('attack')
  assert.equal(data.get(backupKey), first)
  assert.equal(JSON.parse(data.get(key)).hp, 18)
})

test('corrupt primary recovers a valid backup and preserves original bytes before writing', () => {
  const original = '{not json'
  const previous = JSON.stringify({...rules.fresh(), gold: 21})
  const { data, writes, storage } = fixture([[key, original], [backupKey, previous]])
  const session = createGameState(() => storage)
  assert.equal(session.state.game.gold, 21)
  assert.match(session.state.saveStatus, /Recovered/)
  assert.equal(writes.length, 0)
  session.act('enterForest')
  assert.deepEqual(writes, [recoveryKey, key])
  assert.equal(data.get(recoveryKey), original)
  assert.equal(data.get(backupKey), previous)
  assert.equal(JSON.parse(data.get(key)).gold, 21)
  assert.match(session.state.saveStatus, /preserved/)
})

test('unsupported save remains untouched if recovery storage is full or already occupied', () => {
  const original = JSON.stringify({version: 99, future: 'data'})
  const { data, storage } = fixture([[key, original], [recoveryKey, 'earlier corrupt save']])
  const session = createGameState(() => storage)
  session.act('enterForest')
  assert.equal(data.get(key), original)
  assert.equal(data.get(recoveryKey), 'earlier corrupt save')
  assert.match(session.state.saveStatus, /left intact/)
  data.delete(recoveryKey)
  storage.setItem = () => { throw Error('quota') }
  session.act('explore')
  assert.equal(data.get(key), original)
  assert.match(session.state.saveStatus, /Unable to save/)
})

test('concurrent primary changes are not overwritten; confirmed reset replaces the backup', () => {
  const old = JSON.stringify({...rules.fresh(), gold: 15})
  const { data, storage } = fixture([[key, old], [backupKey, old]])
  const session = createGameState(() => storage)
  const external = JSON.stringify({...rules.fresh(), gold: 33})
  data.set(key, external)
  session.act('enterForest')
  assert.equal(data.get(key), external)
  assert.match(session.state.saveStatus, /changed elsewhere/)
  assert.equal(session.importSave(old, () => true), false)
  assert.equal(data.get(key), external)
  assert.equal(session.state.game.gold, 15)
  const before = session.exportSave()
  assert.equal(session.reset(), false)
  assert.equal(session.exportSave(), before)
  assert.equal(data.get(key), external)
  assert.equal(data.get(backupKey), old)
  assert.match(session.state.saveStatus, /changed elsewhere/)

  const reloaded = createGameState(() => storage)
  assert.equal(reloaded.reset(), true)
  assert.deepEqual(reloaded.state.game, rules.fresh())
  assert.equal(data.get(backupKey), data.get(key))
  assert.deepEqual(createGameState(() => storage).state.game, rules.fresh())
})

test('reset preserves the current adventure and backup when writing the primary save fails', () => {
  const old = JSON.stringify({ ...rules.fresh(), gold: 15 })
  const { data, storage } = fixture([[key, old], [backupKey, old]])
  const session = createGameState(() => storage)
  const before = session.exportSave()
  storage.setItem = () => { throw Error('quota') }

  assert.equal(session.reset(), false)
  assert.equal(session.exportSave(), before)
  assert.equal(data.get(key), old)
  assert.equal(data.get(backupKey), old)
  assert.match(session.state.saveStatus, /Unable to save/)
})

test('reset still succeeds if the primary save succeeds but backup replacement fails', () => {
  const old = JSON.stringify({ ...rules.fresh(), gold: 15 })
  const { data, storage } = fixture([[key, old], [backupKey, old]])
  const session = createGameState(() => storage)
  const write = storage.setItem
  storage.setItem = (key, value) => {
    if (key === backupKey) throw Error('quota')
    write(key, value)
  }

  assert.equal(session.reset(), true)
  assert.deepEqual(session.state.game, rules.fresh())
  assert.deepEqual(createGameState(() => storage).state.game, rules.fresh())
  assert.equal(data.get(backupKey), old)
  assert.match(session.state.saveStatus, /Reset saved, but the previous backup/)
})

test('export and import round trip including legacy saves; import preserves previous data', () => {
  const old = JSON.stringify({...rules.fresh(), gold: 7})
  const { data, storage } = fixture([[key, old]])
  const session = createGameState(() => storage)
  const exported = session.exportSave()
  const legacy = JSON.stringify({version: 1, hp: 15, gold: 42, xp: 25, enemy: 0, location: 'Village'})
  assert.equal(session.importSave(legacy, () => true), true)
  assert.equal(session.state.game.gold, 42)
  assert.equal(JSON.parse(data.get(key)).version, 2)
  assert.equal(data.get(backupKey), old)
  assert.equal(session.importSave(exported, () => true), true)
  assert.equal(session.state.game.gold, 7)
  assert.equal(JSON.parse(session.exportSave()).gold, 7)
  assert.equal(JSON.parse(data.get(backupKey)).gold, 42)
})

test('invalid or declined imports leave live state and storage unchanged', () => {
  const original = JSON.stringify({...rules.fresh(), gold: 9})
  const { data, writes, storage } = fixture([[key, original]])
  const session = createGameState(() => storage)
  for (const invalid of ['not JSON', '{"version":99}', '{"version":2}']) {
    assert.equal(session.importSave(invalid, () => { throw Error('invalid import must not prompt') }), false)
    assert.match(session.state.saveStatus, /Import rejected/)
  }
  const replacement = JSON.stringify({...rules.fresh(), gold: 50})
  assert.equal(session.importSave(replacement, () => false), false)
  assert.match(session.state.saveStatus, /Import cancelled/)
  assert.equal(session.state.game.gold, 9)
  assert.equal(data.get(key), original)
  assert.equal(writes.length, 0)
})

test('failed import does not replace the current adventure; export works without storage', () => {
  const original = JSON.stringify({...rules.fresh(), gold: 12})
  const { data, storage } = fixture([[key, original]])
  const session = createGameState(() => storage)
  const replacement = JSON.stringify({...rules.fresh(), gold: 35})
  storage.setItem = () => { throw Error('quota') }
  assert.equal(session.importSave(replacement, () => true), false)
  assert.equal(session.state.game.gold, 12)
  assert.equal(data.get(key), original)
  assert.match(session.state.saveStatus, /Unable to save/)
  const offline = createGameState(() => { throw Error('blocked') })
  offline.act('enterForest')
  offline.act('explore')
  assert.equal(JSON.parse(offline.exportSave()).enemy, 9)
  assert.equal(offline.importSave(replacement, () => true), false)
  assert.equal(offline.state.game.enemy, 9)
})

test('forest map and position persist; rejected gate transitions do not write', () => {
  const { data, writes, storage } = fixture([])
  const session = createGameState(() => storage)
  session.move('right')
  const before = writes.length
  assert.equal(session.act('enterForest'), null)
  assert.equal(session.act('explore'), null)
  assert.equal(writes.length, before)
  session.move('left')
  assert.equal(session.act('enterForest'), 'Entered Whispering Forest.')
  assert.equal(session.state.game.enemy, 0)
  assert.ok(session.act('explore'))
  session.act('attack'); session.act('attack'); session.act('attack')
  assert.equal(session.move('right'), true)
  const reloaded = createGameState(() => storage)
  assert.equal(reloaded.state.game.location, 'Forest')
  assert.deepEqual(reloaded.state.game.position, {x: 1, y: 0})
  const atPosition = data.get(key)
  const steps = writes.length
  assert.equal(reloaded.act('leave'), null)
  assert.equal(writes.length, steps)
  assert.equal(data.get(key), atPosition)
  reloaded.move('left')
  assert.equal(reloaded.act('leave'), 'Returned to Oakwood Village through the gate.')
  const returned = createGameState(() => storage).state.game
  assert.equal(returned.location, 'Village')
  assert.deepEqual(returned.position, {x: 0, y: 0})
  assert.equal(returned.hp, 16)
})

test('non-goblin encounters persist without duplicating or restoring enemy health', () => {
  const { data, writes, storage } = fixture([])
  const start = {...rules.fresh(), location: 'Forest', position: {x: 7, y: 5}}
  data.set(key, JSON.stringify(start))
  const session = createGameState(() => storage)
  assert.equal(session.act('explore'), 'A stone beetle appeared in Whispering Forest.')
  assert.equal(session.state.game.enemy, 12)
  session.act('attack')
  const restored = createGameState(() => storage)
  assert.equal(restored.state.game.enemyId, 'stone-beetle')
  assert.equal(restored.state.game.enemy, 9)
  const previous = writes.length
  assert.equal(restored.act('explore'), null)
  assert.equal(writes.length, previous)
  restored.act('attack')
  assert.equal(restored.state.game.enemy, 7) // beetle guard reduces the second attack
})

test('victory persists rewards and cleared encounter together and never pays again on reload', () => {
  const { writes, storage } = fixture([])
  const session = createGameState(() => storage)
  session.act('enterForest')
  session.act('explore')
  session.act('attack'); session.act('attack')
  const finishing = createGameState(() => storage)
  assert.equal(finishing.act('attack'), 'Goblin defeated! +3 gold, +5 XP, +1 iron sword.')
  const restored = createGameState(() => storage)
  assert.equal(restored.state.game.enemy, 0)
  assert.equal(restored.state.game.enemyId, null)
  assert.equal(restored.state.game.gold, 3)
  assert.equal(restored.state.game.xp, 5)
  const previous = writes.length
  assert.equal(restored.act('attack'), null)
  assert.equal(restored.act('defend'), null)
  assert.equal(writes.length, previous)
  assert.equal(restored.state.game.gold, 3)
  assert.equal(restored.state.game.xp, 5)
  restored.act('explore')
  restored.act('attack'); restored.act('attack'); restored.act('attack')
  assert.equal(restored.state.game.gold, 6)
  assert.equal(restored.state.game.xp, 10)
})

test('defeat persists village recovery without rewarding the encounter', () => {
  const start = { ...rules.fresh(), level: 2, hp: 1, gold: 12, xp: 20,
    position: { x: 5, y: 2 }, location: 'Forest', enemy: 9, enemyId: 'wild-wolf' }
  start.inventory['healing-potion'] = 0
  for (const action of ['attack', 'defend']) {
    const { data, writes, storage } = fixture([[key, JSON.stringify(start)]])
    const session = createGameState(() => storage)
    assert.match(session.act(action), /defeated and recovered in Oakwood Village/)
    assert.deepEqual(writes, [backupKey, key])
    const expected = { ...start, level: 2, hp: 22, position: { x: 0, y: 0 }, location: 'Village', enemy: 0, enemyId: null, statistics: { ...start.statistics, defeats: 1 } }
    assert.deepEqual(JSON.parse(data.get(key)), expected)
    assert.deepEqual(createGameState(() => storage).state.game, expected)
  }
})

test('enemy loot, gold, XP and resolved encounter persist in one snapshot without duplicate payout on reload', () => {
  const start = { ...rules.fresh(), location: 'Forest', position: { x: 7, y: 5 } }
  start.inventory['healing-potion'] = 2
  start.inventory['beetle-shell'] = 2
  const { data, writes, storage } = fixture([[key, JSON.stringify(start)]])
  const session = createGameState(() => storage)
  session.act('explore')
  session.act('attack'); session.act('attack'); session.act('attack')
  const finishing = createGameState(() => storage)
  const previous = writes.length
  assert.equal(finishing.act('attack'), 'Stone beetle defeated! +6 gold, +10 XP, +1 healing potion, +1 beetle shell.')
  assert.deepEqual(writes.slice(previous), [backupKey, key])
  const saved = JSON.parse(data.get(key))
  assert.deepEqual([saved.gold, saved.xp, saved.inventory['healing-potion'], saved.enemy, saved.enemyId], [6, 10, 3, 0, null])
  assert.equal(saved.inventory['beetle-shell'], 3)
  const reloaded = createGameState(() => storage)
  assert.deepEqual(reloaded.state.game, saved)
  assert.equal(reloaded.act('attack'), null)
  assert.equal(writes.length, previous + 2)
  assert.deepEqual(reloaded.state.game, saved)
})

test('level-up, rewards and health persist together; reload does not add levels or health again', () => {
  const start = { ...rules.fresh(), xp: 18, hp: 14 }
  const { data, writes, storage } = fixture([[key, JSON.stringify(start)]])
  const session = createGameState(() => storage)
  session.act('enterForest')
  session.act('explore')
  session.act('attack'); session.act('attack')
  const previous = writes.length
  assert.match(session.act('attack'), /Level up! Reached level 2/)
  assert.deepEqual(writes.slice(previous), [backupKey, key])
  const saved = JSON.parse(data.get(key))
  assert.deepEqual([saved.level, saved.hp, saved.xp, saved.gold, saved.enemy], [2, 12, 23, 3, 0])
  const restored = createGameState(() => storage)
  assert.deepEqual(restored.state.game, saved)
  assert.equal(restored.act('attack'), null)
  assert.equal(writes.length, previous + 2)
})

test('loading an older high-XP save preserves original bytes until a meaningful action', () => {
  const start = { ...rules.fresh(), xp: 127, hp: 15 }
  const original = JSON.stringify(start)
  const { data, writes, storage } = fixture([[key, original]])
  const session = createGameState(() => storage)
  assert.deepEqual([session.state.game.level, session.state.game.xp, session.state.game.hp], [4, 127, 21])
  assert.equal(data.get(key), original)
  assert.equal(writes.length, 0)
  session.act('rest')
  assert.equal(data.get(backupKey), original)
  assert.equal(createGameState(() => storage).state.game.hp, 26)
})

test('equipment changes save once, preserve inventory and reject blocked changes', () => {
  const { data, writes, storage } = fixture([])
  const session = createGameState(() => storage)
  assert.equal(session.equip('weapon', 'iron-sword'), null)
  assert.equal(session.equip('weapon', 'wooden-sword'), null)
  assert.equal(writes.length, 0)
  session.act('enterForest')
  session.act('explore')
  const before = writes.length
  assert.equal(session.equip('weapon', null), null)
  assert.equal(writes.length, before)
  session.act('attack'); session.act('attack'); session.act('attack')
  const inventory = { ...session.state.game.inventory }
  const previous = writes.length
  assert.equal(session.equip('weapon', 'iron-sword'), 'Equipped Iron sword.')
  assert.deepEqual(writes.slice(previous), [backupKey, key])
  assert.deepEqual(JSON.parse(data.get(key)).inventory, inventory)
  const reloaded = createGameState(() => storage)
  assert.equal(reloaded.state.game.equipment.weapon, 'iron-sword')
  assert.equal(reloaded.equip('weapon', null), 'Unequipped weapon.')
  assert.equal(createGameState(() => storage).state.game.equipment.weapon, null)
})

test('noncombat potion saves health and quantity together, never uses a missing potion on reload', () => {
  const start = { ...rules.fresh(), location: 'Forest', position: { x: 1, y: 0 }, hp: 15 }
  const { data, writes, storage } = fixture([[key, JSON.stringify(start)]])
  const session = createGameState(() => storage)
  assert.equal(session.act('potion'), 'You used a healing potion and recovered 5 health.')
  assert.deepEqual(writes, [backupKey, key])
  const expected = { ...start, hp: 20, inventory: { ...start.inventory, 'healing-potion': 0 } }
  assert.deepEqual(JSON.parse(data.get(key)), expected)
  const reloaded = createGameState(() => storage)
  assert.deepEqual(reloaded.state.game, expected)
  assert.equal(reloaded.act('potion'), null)
  reloaded.act('explore') // not an encounter tile
  assert.equal(writes.length, 2)
})

test('merchant transactions persist inventory and gold together; invalid trades never write', () => {
  const start = { ...rules.fresh(), position: { x: 6, y: 4 }, gold: 10 }
  const { data, writes, storage } = fixture([[key, JSON.stringify(start)]])
  const session = createGameState(() => storage)
  assert.equal(session.trade('sell', 'wooden-sword'), null)
  assert.equal(writes.length, 0)
  assert.equal(session.trade('buy', 'healing-potion', 2), 'Bought 2 × healing potion for 8 gold.')
  assert.deepEqual(writes, [backupKey, key])
  const saved = JSON.parse(data.get(key))
  assert.equal(saved.gold, 2)
  assert.equal(saved.inventory['healing-potion'], 3)
  const reloaded = createGameState(() => storage)
  assert.deepEqual(reloaded.state.game, saved)
  assert.equal(reloaded.trade('buy', 'healing-potion'), null)
  assert.equal(writes.length, 2)
  assert.equal(reloaded.trade('sell', 'healing-potion'), 'Sold 1 × healing potion for 2 gold.')
  const after = createGameState(() => storage).state.game
  assert.equal(after.gold, 4)
  assert.equal(after.inventory['healing-potion'], 2)
  assert.deepEqual(writes, [backupKey, key, backupKey, key])
})

test('inn saves payment and restored health together and does not charge twice on reload', () => {
  const start = { ...rules.fresh(), hp: 5, gold: 6, position: { x: 5, y: 2 } }
  const { data, writes, storage } = fixture([[key, JSON.stringify(start)]])
  const session = createGameState(() => storage)
  assert.equal(session.act('healAtInn'), 'Restored 15 health at the inn for 3 gold.')
  assert.deepEqual(writes, [backupKey, key])
  const saved = JSON.parse(data.get(key))
  assert.deepEqual(saved, { ...start, hp: 20, gold: 3 })
  const restored = createGameState(() => storage)
  assert.deepEqual(restored.state.game, saved)
  assert.equal(restored.act('healAtInn'), null)
  assert.equal(writes.length, 2)
})

test('quest progress, delivery and claim persist with their corresponding gold and inventory changes', () => {
  const id = 'forest-supplies'
  const start = { ...rules.fresh(), position: { x: 2, y: 2 } }
  const { data, writes, storage } = fixture([[key, JSON.stringify(start)]])
  const session = createGameState(() => storage)
  assert.equal(session.questAction('accept', id), 'Quest accepted: Forest supplies.')
  assert.deepEqual(writes, [backupKey, key])
  session.act('rest')
  session.act('enterForest')
  session.act('explore')
  session.act('attack'); session.act('attack'); session.act('attack')
  const saved = JSON.parse(data.get(key))
  assert.deepEqual(saved.quests[id].progress, [1, 0, 0])
  const restored = createGameState(() => storage)
  assert.equal(restored.questAction('accept', id), null)
  assert.deepEqual(restored.state.game.quests[id].progress, [1, 0, 0])
  const ready = { ...saved, location: 'Village', position: { x: 6, y: 4 },
    inventory: { ...saved.inventory, 'moss-gel': 1 }, quests: { [id]: { progress: [1, 1, 0], claimed: false } } }
  const deliveryFixture = fixture([[key, JSON.stringify(ready)]])
  const delivery = createGameState(() => deliveryFixture.storage)
  assert.equal(delivery.questAction('deliver', id, 2), 'Delivered moss gel.')
  const delivered = JSON.parse(deliveryFixture.data.get(key))
  assert.deepEqual(delivered.quests[id].progress, [1, 1, 1])
  assert.equal(delivered.inventory['moss-gel'], 0)
  assert.equal(delivery.questAction('deliver', id, 2), null)
  assert.deepEqual(deliveryFixture.writes, [backupKey, key])
  const claimFixture = fixture([[key, JSON.stringify({ ...delivered, position: { x: 2, y: 2 } })]])
  const claim = createGameState(() => claimFixture.storage)
  assert.equal(claim.questAction('claim', id), 'Quest claimed: Forest supplies. +6 gold.')
  const after = createGameState(() => claimFixture.storage)
  assert.equal(after.state.game.gold, delivered.gold + 6)
  assert.equal(after.state.game.quests[id].claimed, true)
  assert.equal(after.questAction('claim', id), null)
  assert.deepEqual(claimFixture.writes, [backupKey, key])
})

test('automatic travel reports a failed save after exactly one in-memory step and manual play can recover', () => {
  const { data, storage } = fixture([])
  const session = createGameState(() => storage)
  assert.equal(session.travelStep('right'), 'moved')
  assert.equal(session.state.saveWarning, '')
  const write = storage.setItem
  storage.setItem = () => { throw Error('quota') }
  const directions = ['down', 'down', 'right']
  let result
  for (const direction of directions) {
    result = session.travelStep(direction)
    if (result !== 'moved') break
  }
  assert.equal(result, 'unsaved')
  assert.deepEqual(session.state.game.position, { x: 1, y: 1 })
  assert.deepEqual(JSON.parse(data.get(key)).position, { x: 1, y: 0 })
  assert.match(session.state.saveWarning, /storage/i)
  assert.equal(session.importSave('invalid', () => true), false)
  assert.match(session.state.saveWarning, /storage/i)
  assert.deepEqual(JSON.parse(session.exportSave()).position, { x: 1, y: 1 })
  storage.setItem = write
  assert.equal(session.move('down'), true)
  assert.equal(session.state.saveWarning, '')
  assert.deepEqual(JSON.parse(data.get(key)).position, { x: 1, y: 2 })
})

test('automatic travel stops on another tab’s save without overwriting it or dismissing the warning', () => {
  const original = JSON.stringify(rules.fresh())
  const { data, storage, writes } = fixture([[key, original]])
  const session = createGameState(() => storage)
  const external = JSON.stringify({ ...rules.fresh(), gold: 12 })
  data.set(key, external)
  assert.equal(session.travelStep('right'), 'unsaved')
  assert.match(session.state.saveWarning, /changed elsewhere/)
  assert.equal(session.move('down'), true)
  assert.equal(data.get(key), external)
  assert.equal(writes.length, 0)
  assert.equal(session.importSave(original, () => false), false)
  assert.match(session.state.saveWarning, /changed elsewhere/)
  assert.equal(createGameState(() => storage).state.saveWarning, '')
})

test('retry saves in-memory progress when storage recovers but never overwrites a conflicting save', () => {
  const { data, storage, writes } = fixture([])
  const session = createGameState(() => storage)
  const write = storage.setItem
  storage.setItem = () => { throw Error('quota') }
  assert.equal(session.travelStep('right'), 'unsaved')
  assert.match(session.state.saveWarning, /storage/)
  assert.equal(session.retrySave(), false)
  assert.equal(data.has(key), false)
  storage.setItem = write
  assert.equal(session.retrySave(), true)
  assert.equal(session.state.saveWarning, '')
  assert.deepEqual(createGameState(() => storage).state.game.position, { x: 1, y: 0 })
  const count = writes.length
  assert.equal(session.retrySave(), false)
  assert.equal(writes.length, count)

  const external = JSON.stringify({ ...rules.fresh(), gold: 20 })
  data.set(key, external)
  assert.equal(session.travelStep('left'), 'unsaved')
  assert.equal(session.retrySave(), false)
  assert.match(session.state.saveWarning, /changed elsewhere/)
  assert.equal(data.get(key), external)
})
