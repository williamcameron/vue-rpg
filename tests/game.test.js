import { test } from 'node:test'
import assert from 'node:assert/strict'
import rules, { campaignLevelCap, maxHp, attackDamage, xpThreshold } from '../src/game.js'
import { describeAction } from '../src/adventureLog.js'
import { enemyTypes, enemyById, forestEncounters, forestEnemyAt } from '../src/enemies.js'
import { regionTileAt } from '../src/villageMap.js'
test('combat rewards once, recovery and defeat', () => {
  const s = rules.fresh()
  rules.enterForest(s)
  rules.explore(s)
  rules.attack(s); rules.attack(s); rules.attack(s); rules.attack(s)
  assert.equal(s.hp, 16); assert.equal(s.gold, 3); assert.equal(s.xp, 5)
  s.hp = 1; rules.explore(s); rules.attack(s)
  assert.equal(s.hp, 20); assert.equal(s.location, 'Village')
  assert.deepEqual(s.position, { x: 0, y: 0 })
  assert.equal(s.enemy, 0); assert.equal(s.enemyId, null)
  rules.attack(s); assert.equal(s.gold, 3); assert.equal(s.xp, 5)
})
test('save round trip and invalid save fallback', () => {
  const s = rules.fresh(); rules.enterForest(s); rules.explore(s)
  assert.equal(rules.load(JSON.stringify(s)).enemy, 9)
  for (const raw of ['broken', 'null', '{"version":2}', JSON.stringify({...s, hp: -1})]) assert.equal(rules.load(raw).hp, 20)
})

test('adventure log describes real combat outcomes and ignores blocked actions', () => {
  const s = rules.fresh()
  const act = action => {
    const before = { ...s, inventory: { ...s.inventory } }
    rules[action](s)
    return describeAction(action, before, s)
  }
  assert.equal(act('attack'), null)
  assert.equal(act('explore'), null)
  assert.equal(act('enterForest'), 'Entered Whispering Forest.')
  assert.equal(act('explore'), 'A goblin appeared in Whispering Forest.')
  assert.equal(act('explore'), null)
  assert.equal(act('attack'), 'You dealt 3 damage and took 2 damage.')
  act('attack')
  assert.equal(act('attack'), 'Goblin defeated! +3 gold, +5 XP, +1 iron sword.')
  assert.equal(act('attack'), null)
  assert.equal(act('rest'), 'Rested in Oakwood Village. Health restored.')
  s.hp = 1
  act('enterForest')
  act('explore')
  assert.equal(act('attack'), 'You were defeated and recovered in Oakwood Village. Health restored; no encounter rewards.')
  assert.equal(act('attack'), null)
})

test('initial character fields and explicit version 1 migration', () => {
  const s = rules.fresh()
  assert.equal(s.level, 1)
  assert.deepEqual(s.position, { x: 0, y: 0 })
  assert.deepEqual(s.inventory, { 'wooden-sword': 1, 'healing-potion': 1 })
  const another = rules.fresh()
  s.inventory['healing-potion'] = 0
  s.level = 2
  s.position.x = 1
  assert.equal(another.inventory['healing-potion'], 1)
  assert.equal(another.position.x, 0)
  assert.deepEqual(rules.load(JSON.stringify(s)), s)
  const legacy = {version: 1, hp: 13, gold: 9, xp: 5, enemy: 0, location: 'Forest'}
  const loaded = rules.load(JSON.stringify(legacy))
  assert.equal(loaded.version, 2)
  assert.equal(loaded.hp, 13)
  assert.equal(loaded.gold, 9)
  assert.equal(loaded.level, 1)
  assert.deepEqual(loaded.inventory, another.inventory)
  const invalid = rules.load(JSON.stringify({...legacy, level: 11, position: {x: -1, y: 2}, inventory: {'wooden-sword': -1, 'healing-potion': 0, unknown: 99}}))
  assert.equal(invalid.version, 2)
  assert.equal(invalid.hp, 13)
  assert.equal(invalid.level, 1)
  assert.deepEqual(invalid.position, {x: 0, y: 0})
  assert.deepEqual(invalid.inventory, {'wooden-sword': 1, 'healing-potion': 0})
})

test('region gates validate transitions, preserve combat behavior and reset position', () => {
  const s = rules.fresh()
  rules.move(s, 'right')
  assert.equal(rules.canEnterForest(s), false)
  rules.enterForest(s)
  assert.equal(rules.canExplore(s), false)
  rules.explore(s)
  assert.equal(s.location, 'Village')
  assert.equal(s.enemy, 0)
  rules.move(s, 'left')
  const initial = structuredClone(s)
  assert.equal(rules.canEnterForest(s), true)
  assert.equal(rules.canExplore(s), false)
  rules.explore(s)
  assert.deepEqual(s, initial, 'explore never crosses the village gate')
  rules.enterForest(s)
  assert.deepEqual(s, { ...initial, location: 'Forest' })
  assert.equal(rules.canEnterForest(s), false)
  assert.equal(rules.canExplore(s), true)
  assert.deepEqual(rules.decode(JSON.stringify(s)).game, s, 'safe gate arrival reloads')
  rules.explore(s)
  assert.equal(s.enemy, 9)
  rules.leave(s)
  assert.equal(s.location, 'Forest')
  assert.equal(rules.move(s, 'right'), false)
  rules.attack(s); rules.attack(s); rules.attack(s)
  assert.equal(rules.move(s, 'right'), true)
  rules.leave(s)
  assert.equal(s.location, 'Forest')
  rules.explore(s)
  assert.deepEqual(s.position, { x: 1, y: 0 })
  assert.equal(s.enemy, 0)
  rules.move(s, 'left')
  rules.explore(s)
  rules.attack(s); rules.attack(s); rules.attack(s)
  const hp = s.hp
  rules.leave(s)
  assert.equal(s.location, 'Village')
  assert.deepEqual(s.position, { x: 0, y: 0 })
  assert.equal(s.hp, hp)
  assert.equal(s.gold, 6)
  const earned = structuredClone(s)
  for (let i = 0; i < 3; i++) {
    rules.enterForest(s)
    assert.deepEqual(s, { ...earned, location: 'Forest' }, 'no forced encounter or loot on re-entry')
    rules.leave(s)
    assert.deepEqual(s, earned)
  }
  rules.enterForest(s)
  s.hp = 0
  rules.leave(s)
  assert.equal(s.location, 'Forest')
  assert.equal(rules.move(s, 'right'), false)
  rules.rest(s)
  assert.equal(s.hp, 20)
  assert.deepEqual(s.position, { x: 0, y: 0 })
})

test('version 2 rejects missing or invalid fields and unsupported versions', () => {
  const game = rules.fresh()
  for (const raw of ['broken', JSON.stringify({...game, version: 99}), JSON.stringify({...game, position: null}), JSON.stringify({...game, inventory: {}}), JSON.stringify({...game, level: 0})]) {
    assert.equal(rules.decode(raw), null)
  }
  assert.equal(rules.decode(JSON.stringify(game)).migrated, false)
})

test('combat rewards remain within the safe integer save boundary', () => {
  const game = rules.fresh()
  game.gold = Number.MAX_SAFE_INTEGER - 1
  game.xp = Number.MAX_SAFE_INTEGER
  rules.enterForest(game)
  rules.explore(game)
  rules.attack(game); rules.attack(game); rules.attack(game)
  assert.equal(game.gold, Number.MAX_SAFE_INTEGER)
  assert.equal(game.xp, Number.MAX_SAFE_INTEGER)
  assert.ok(rules.decode(JSON.stringify(game)))
})

test('village movement respects terrain, boundaries and encounter state', () => {
  const s = rules.fresh()
  assert.equal(rules.move(s, 'up'), false)
  assert.equal(rules.move(s, 'right'), true)
  assert.deepEqual(s.position, { x: 1, y: 0 })
  assert.equal(rules.move(s, 'right'), false)
  assert.equal(rules.move(s, 'constructor'), false)
  assert.equal(rules.move(s, 'down'), true)
  assert.deepEqual(s.position, { x: 1, y: 1 })
  rules.rest(s)
  rules.enterForest(s)
  rules.explore(s)
  assert.equal(rules.move(s, 'right'), false)
  rules.rest(s)
  s.hp = 0
  assert.equal(rules.move(s, 'right'), false)
  s.hp = 20
  s.position = { x: 999, y: 999 }
  assert.equal(rules.move(s, 'right'), false)
  assert.deepEqual(s.position, { x: 999, y: 999 })
  rules.rest(s)
  assert.equal(rules.move(s, 'right'), true)
})

test('five forest encounter sites are unique and walkable, and only start a battle at that site', () => {
  assert.equal(forestEncounters.length, 5)
  assert.equal(new Set(enemyTypes.map(enemy => enemy.id)).size, enemyTypes.length)
  assert.equal(new Set(forestEncounters.map(site => site.x + ',' + site.y)).size, 5)
  for (const site of forestEncounters) {
    const enemy = enemyById(site.enemyId)
    assert.ok(enemy)
    assert.equal(regionTileAt('Forest', site.x, site.y).walkable, true)
    assert.equal(forestEnemyAt(site.x, site.y), enemy)
    const game = {...rules.fresh(), location: 'Forest', position: {x: site.x, y: site.y}}
    const before = {...game}
    rules.explore(game)
    assert.equal(game.enemyId, enemy.id)
    assert.equal(game.enemy, enemy.maxHp)
    assert.equal(describeAction('explore', before, game), 'A ' + enemy.name.toLowerCase() + ' appeared in Whispering Forest.')
    rules.attack(game)
    assert.equal(game.enemy, enemy.maxHp - 3)
    assert.equal(game.hp, 20 - enemy.damage)
    const active = JSON.stringify(game)
    rules.explore(game)
    assert.equal(JSON.stringify(game), active)
    assert.deepEqual(rules.decode(active).game, game)
    while (game.enemy && game.hp) rules.attack(game)
    assert.equal(game.enemyId, null)
    assert.equal(game.gold, enemy.rewards.gold)
    assert.equal(game.xp, enemy.rewards.xp)
    for (const [id, quantity] of Object.entries(enemy.rewards.loot)) {
      assert.equal(game.inventory[id], (id === 'healing-potion' ? 1 : 0) + quantity)
    }
    assert.equal(game.inventory['healing-potion'], 1 + (enemy.rewards.loot['healing-potion'] ?? 0))
  }
  const game = {...rules.fresh(), location: 'Forest', position: {x: 1, y: 0}}
  assert.equal(rules.canExplore(game), false)
  rules.explore(game)
  assert.equal(game.enemy, 0)
})

test('old enemy health migrates to goblin identity; invalid enemy IDs and health are rejected', () => {
  const game = rules.fresh()
  rules.enterForest(game)
  rules.explore(game)
  rules.attack(game)
  const {enemyId, ...legacy} = game
  assert.equal(enemyId, 'goblin')
  assert.equal(rules.decode(JSON.stringify(legacy)).game.enemyId, 'goblin')
  assert.equal(rules.decode(JSON.stringify({...legacy, version: 1})).game.enemyId, 'goblin')
  for (const invalid of [
    {...game, enemyId: 'unknown'}, {...game, enemyId: 'constructor'},
    {...game, enemyId: null}, {...game, enemyId: 'goblin', enemy: 10},
    {...game, enemy: 0}, {...game, location: 'Village'}
  ]) assert.equal(rules.decode(JSON.stringify(invalid)), null)
  const beetle = {...game, position: { x: 7, y: 5 }, enemyId: 'stone-beetle', enemy: 12}
  assert.deepEqual(rules.decode(JSON.stringify(beetle)).game, beetle)
  rules.rest(beetle)
  assert.equal(beetle.enemyId, null)
})

test('defending spends a turn, rounds damage up and can end in defeat', () => {
  const s = { ...rules.fresh(), location: 'Forest', position: { x: 5, y: 2 }, hp: 3 }
  rules.explore(s)
  rules.defend(s)
  assert.equal(s.hp, 1)
  assert.equal(s.enemy, 9)
  rules.defend(s)
  assert.equal(s.hp, 20)
  assert.equal(s.location, 'Village')
  assert.equal(s.enemy, 0)
  assert.equal(s.enemyId, null)
  assert.equal(s.gold, 0)
  assert.equal(s.xp, 0)
  for (const action of ['attack', 'defend', 'potion', 'flee']) {
    const before = structuredClone(s)
    rules[action](s)
    assert.deepEqual(s, before)
  }
})

test('fleeing clears the enemy and leaves the player at the encounter tile', () => {
  const s = { ...rules.fresh(), location: 'Forest', position: { x: 5, y: 2 }, hp: 7 }
  rules.explore(s)
  rules.attack(s)
  const before = structuredClone(s)
  delete before.tactics
  rules.flee(s)
  assert.deepEqual(s, { ...before, enemy: 0, enemyId: null })
  assert.equal(rules.canExplore(s), true)
  assert.equal(rules.move(s, 'left'), true)
})

test('a potion restores eight health before the enemy counterattacks', () => {
  const s = { ...rules.fresh(), hp: 4 }
  rules.enterForest(s)
  rules.explore(s)
  rules.potion(s)
  assert.equal(s.hp, 10)
  assert.equal(s.enemy, 9)
  assert.equal(s.inventory['healing-potion'], 0)
})

test('previously defeated version 1 and 2 saves recover with earned progress intact', () => {
  const s = { ...rules.fresh(), hp: 0, gold: 12, xp: 20, location: 'Forest',
    position: { x: 5, y: 2 }, enemy: 6, enemyId: 'wild-wolf' }
  s.inventory['healing-potion'] = 0
  for (const version of [1, 2]) {
    const decoded = rules.decode(JSON.stringify({ ...s, version })).game
    assert.deepEqual(decoded, {
      ...s, version: 2, level: 2, hp: 22, location: 'Village', enemy: 0, enemyId: null, position: { x: 0, y: 0 }
    })
  }
})

test('enemy rewards match the initial balance and only award on victory', () => {
  assert.deepEqual(forestEncounters.map(site => enemyById(site.enemyId)).map(({ id, rewards }) => [id, rewards]), [
    ['goblin', { gold: 3, xp: 5, loot: { 'iron-sword': 1 } }],
    ['moss-slime', { gold: 2, xp: 3, loot: { 'moss-gel': 1 } }],
    ['wild-wolf', { gold: 5, xp: 8, loot: { 'wolf-pelt': 1 } }],
    ['thorn-wisp', { gold: 4, xp: 6, loot: { 'healing-potion': 1 } }],
    ['stone-beetle', { gold: 6, xp: 10, loot: { 'healing-potion': 1, 'beetle-shell': 1 } }]
  ])
  const s = { ...rules.fresh(), location: 'Forest', position: { x: 5, y: 4 } }
  rules.explore(s)
  rules.attack(s)
  assert.deepEqual([s.gold, s.xp, s.inventory['healing-potion']], [0, 0, 1])
  rules.flee(s)
  assert.deepEqual([s.gold, s.xp, s.inventory['healing-potion']], [0, 0, 1])
  rules.explore(s)
  rules.attack(s)
  const before = structuredClone(s)
  rules.attack(s)
  assert.equal(describeAction('attack', before, s), 'Thorn wisp defeated! +4 gold, +6 XP, +1 healing potion.')
  assert.deepEqual([s.gold, s.xp, s.inventory['healing-potion']], [4, 6, 2])
  rules.attack(s)
  assert.deepEqual([s.gold, s.xp, s.inventory['healing-potion']], [4, 6, 2])
})

test('loot stacks respect the safe integer inventory limit and log actual gains', () => {
  const s = { ...rules.fresh(), location: 'Forest', position: { x: 5, y: 4 } }
  s.inventory['healing-potion'] = Number.MAX_SAFE_INTEGER
  rules.explore(s)
  rules.attack(s)
  const before = structuredClone(s)
  rules.attack(s)
  assert.equal(s.inventory['healing-potion'], Number.MAX_SAFE_INTEGER)
  assert.equal(describeAction('attack', before, s), 'Thorn wisp defeated! +4 gold, +6 XP.')
  assert.deepEqual(rules.load(JSON.stringify(s)), s)
})

test('level thresholds, stats and carryover are consistent at boundaries', () => {
  assert.deepEqual([1, 2, 3, 4, campaignLevelCap].map(xpThreshold), [0, 20, 60, 120, 900])
  assert.deepEqual([19, 20, 59, 60, 899, 900].map(xp =>
    rules.load(JSON.stringify({ ...rules.fresh(), xp })).level), [1, 2, 2, 3, 9, 10])
  assert.equal(maxHp(1), 20)
  assert.equal(maxHp(3), 24)
  assert.equal(attackDamage(3), 5)
  const s = { ...rules.fresh(), hp: 12, xp: 18 }
  rules.enterForest(s)
  rules.explore(s)
  rules.attack(s); rules.attack(s)
  const before = structuredClone(s)
  rules.attack(s)
  assert.deepEqual([s.level, s.xp, s.hp], [2, 23, 10])
  assert.equal(describeAction('attack', before, s), 'Goblin defeated! +3 gold, +5 XP, +1 iron sword. Level up! Reached level 2.')
  assert.equal(s.xp - xpThreshold(s.level), 3)
  rules.explore(s)
  rules.attack(s)
  assert.equal(s.enemy, 5)
  rules.potion(s)
  assert.equal(s.hp, 14)
  rules.rest(s)
  assert.equal(s.hp, 22)
  assert.deepEqual(rules.load(JSON.stringify(s)), s)
})

test('old saves can gain multiple earned levels without losing XP or repeatedly granting health', () => {
  const old = { ...rules.fresh(), xp: 127, hp: 15, gold: 63 }
  for (const version of [1, 2]) {
    const loaded = rules.load(JSON.stringify({ ...old, version }))
    assert.deepEqual([loaded.level, loaded.xp, loaded.hp, loaded.gold], [4, 127, 21, 63])
    assert.deepEqual(rules.load(JSON.stringify(loaded)), loaded)
  }
  assert.equal(rules.decode(JSON.stringify({ ...old, hp: 21 })), null)
  const existing = { ...rules.fresh(), level: 2, hp: 22, xp: 23 }
  assert.deepEqual(rules.load(JSON.stringify(existing)), existing)
  const capped = rules.load(JSON.stringify({ ...old, xp: Number.MAX_SAFE_INTEGER }))
  assert.deepEqual([capped.level, capped.hp, capped.xp], [campaignLevelCap, 33, Number.MAX_SAFE_INTEGER])
  rules.rest(capped)
  rules.enterForest(capped)
  rules.explore(capped)
  rules.attack(capped)
  assert.equal(capped.level, campaignLevelCap)
  assert.equal(capped.xp, Number.MAX_SAFE_INTEGER)
  assert.equal(capped.hp, maxHp(campaignLevelCap))
  assert.ok(rules.decode(JSON.stringify(capped)))
})

test('victory reconciles multiple earned thresholds and preserves excess XP', () => {
  const s = { ...rules.fresh(), xp: 119, location: 'Forest', position: { x: 7, y: 5 } }
  rules.explore(s)
  while (s.enemy) rules.attack(s)
  assert.deepEqual([s.level, s.xp, s.hp], [4, 129, 22])
  assert.equal(s.xp - xpThreshold(s.level), 9)
})

test('material loot stacks across victories and survives save reloads', () => {
  const s = { ...rules.fresh(), location: 'Forest', position: { x: 1, y: 2 } }
  rules.explore(s)
  rules.flee(s)
  assert.equal(s.inventory['moss-gel'], undefined)
  rules.explore(s)
  rules.attack(s)
  const before = structuredClone(s)
  rules.attack(s)
  assert.equal(describeAction('attack', before, s), 'Moss slime defeated! +2 gold, +3 XP, +1 moss gel.')
  rules.explore(s)
  while (s.enemy) rules.attack(s)
  assert.equal(s.inventory['moss-gel'], 2)
  assert.deepEqual(rules.load(JSON.stringify(s)), s)
  s.inventory['moss-gel'] = -1
  assert.equal(rules.decode(JSON.stringify(s)), null)
})

test('potions heal outside combat without moving the player or creating rewards', () => {
  for (const location of ['Village', 'Forest']) {
    const s = { ...rules.fresh(), location, position: { x: 1, y: 0 }, hp: 10, gold: 7, xp: 20, level: 2 }
    s.inventory['healing-potion'] = 2
    const before = structuredClone(s)
    assert.equal(rules.canUsePotion(s), true)
    rules.potion(s)
    assert.deepEqual(s, { ...before, hp: 18, inventory: { ...before.inventory, 'healing-potion': 1 } })
    assert.equal(describeAction('potion', before, s), 'You used a healing potion and recovered 8 health.')
    const injured = structuredClone(s)
    rules.potion(s)
    assert.deepEqual(s, { ...injured, hp: 22, inventory: { ...injured.inventory, 'healing-potion': 0 } })
    assert.equal(describeAction('potion', injured, s), 'You used a healing potion and recovered 4 health.')
  }
})

test('blocked potion attempts leave health, quantities and other state unchanged', () => {
  for (const [hp, quantity] of [[20, 1], [0, 1], [10, 0], [10, -1], [10, 1.5], [10, '1'], [10, Number.MAX_SAFE_INTEGER + 1]]) {
    const s = { ...rules.fresh(), hp }
    s.inventory['healing-potion'] = quantity
    const prev = structuredClone(s)
    assert.equal(rules.canUsePotion(s), false)
    rules.potion(s)
    assert.deepEqual(s, prev)
    assert.equal(describeAction('potion', prev, s), null)
  }
})

test('inn healing restores level-specific health without moving or altering loot', () => {
  const s = { ...rules.fresh(), level: 2, xp: 20, hp: 7, gold: 3, position: { x: 5, y: 2 } }
  const before = structuredClone(s)
  assert.equal(rules.canHealAtInn(s), true)
  rules.healAtInn(s)
  assert.deepEqual(s, { ...before, gold: 0, hp: 22 })
  assert.equal(describeAction('healAtInn', before, s), 'Restored 15 health at the inn for 3 gold.')
  assert.equal(rules.canHealAtInn(s), false)
})

test('inn rejects distant, defeated, full-health, combat and unaffordable visits', () => {
  for (const blocked of [{ position: { x: 0, y: 0 } }, { location: 'Forest' }, { enemy: 9 },
    { hp: 20 }, { hp: 0 }, { gold: 2 }, { gold: 3.5 }]) {
    const s = { ...rules.fresh(), hp: 5, gold: 3, position: { x: 5, y: 2 }, ...blocked }
    const before = structuredClone(s)
    assert.equal(rules.canHealAtInn(s), false)
    rules.healAtInn(s)
    assert.deepEqual(s, before)
  }
})
