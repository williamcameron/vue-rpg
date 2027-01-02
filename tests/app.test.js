import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createMemoryHistory, createRouter } from 'vue-router'
import { compileTemplate, parse } from 'vue/compiler-sfc'
import { isReadonly, isReactive, watchEffect, nextTick } from 'vue'
import routes from '../src/router.js'
import { createGameState } from '../src/gameState.js'

test('router resolves Home and About without a browser', () => {
  const router = createRouter({ history: createMemoryHistory(), routes })
  for (const [path, name] of [['/', 'home'], ['/about', 'about']]) {
    const route = router.resolve(path)
    assert.equal(route.name, name)
    assert.equal(typeof route.matched[0].components.default, 'function')
  }
})

test('shared game state reacts to changes and preserves old saves', async () => {
  const key = 'vue-rpg-save'
  const data = new Map([[key, '{"version":1,"hp":16,"gold":3,"xp":5,"enemy":0,"location":"Forest"}']])
  const storage = {
    getItem(key) { return data.get(key) ?? null },
    setItem(key, value) { data.set(key, value) }
  }
  const session = createGameState(() => storage)
  assert.ok(isReadonly(session.state) && isReactive(session.state))
  const hp = []
  const stop = watchEffect(() => hp.push(session.state.game.hp))
  try {
    assert.equal(session.state.game.gold, 3)
    assert.equal(session.state.game.level, 1)
    assert.deepEqual(session.state.game.position, { x: 0, y: 0 })
    assert.deepEqual(session.state.game.inventory, { 'wooden-sword': 1, 'healing-potion': 1 })
    session.act('explore')
    assert.equal(session.act('attack'), 'You dealt 3 damage and took 2 damage.')
    await nextTick()
    assert.deepEqual(hp, [16, 14])
    const saved = JSON.parse(data.get(key))
    assert.equal(saved.enemy, 6)
    assert.equal(saved.version, 2)
    assert.equal(saved.inventory['wooden-sword'], 1)
    assert.equal(createGameState(() => storage).state.game.hp, 14)
    const previous = data.get(key)
    assert.equal(session.act('load'), null)
    assert.equal(data.get(key), previous)
    assert.equal(session.reset(), true)
    assert.equal(session.state.game.hp, 20)
    assert.equal(JSON.parse(data.get(key)).gold, 0)
  } finally {
    stop()
  }
})

test('game remains playable if storage is unavailable', () => {
  const session = createGameState(() => { throw new Error('blocked') })
  assert.match(session.state.saveStatus, /unavailable/)
  session.act('enterForest')
  session.act('explore')
  assert.equal(session.state.game.enemy, 9)
  assert.match(session.state.saveStatus, /Unable to save/)
  const before = session.exportSave()
  assert.equal(session.reset(), false)
  assert.equal(session.exportSave(), before)
  assert.match(session.state.saveStatus, /Unable to save/)
})

test('application templates compile without errors', () => {
  for (const file of ['App.vue', 'views/Home.vue', 'views/About.vue', 'components/HelloWorld.vue', 'components/VillageMap.vue', 'components/PixelSprite.vue']) {
    const source = readFileSync(new URL('../src/' + file, import.meta.url), 'utf8')
    const { descriptor, errors } = parse(source, { filename: file })
    assert.deepEqual(errors, [], file)
    assert.ok(descriptor.template, file)
    assert.deepEqual(compileTemplate({ source: descriptor.template.content, filename: file, id: file }).errors, [], file)
  }
})

test('successful village movement persists and blocked movement does not write', () => {
  const data = new Map()
  let writes = 0
  const storage = { getItem: key => data.get(key) ?? null, setItem(key, value) { writes++; data.set(key, value) } }
  const session = createGameState(() => storage)
  assert.equal(session.move('up'), false)
  assert.equal(writes, 0)
  assert.equal(session.move('right'), true)
  assert.deepEqual(createGameState(() => storage).state.game.position, { x: 1, y: 0 })
  const previous = writes
  assert.equal(session.move('right'), false)
  assert.equal(writes, previous)
})

test('combat turns persist potion use and ignore blocked actions', () => {
  const data = new Map()
  let writes = 0
  const storage = {
    getItem(key) { return data.get(key) ?? null },
    setItem(key, value) { writes++; data.set(key, value) }
  }
  const session = createGameState(() => storage)
  assert.equal(session.act('potion'), null)
  assert.equal(writes, 0)
  session.act('enterForest')
  session.act('explore')
  const encounterWrites = writes
  assert.equal(session.act('potion'), null)
  assert.equal(writes, encounterWrites)
  assert.equal(session.act('defend'), 'You defended and took 1 damage.')
  assert.equal(session.act('potion'), 'You used a healing potion and recovered 1 health after the enemy strike. You have 20 health.')
  const reloaded = createGameState(() => storage)
  assert.equal(reloaded.state.game.hp, 20)
  assert.equal(reloaded.state.game.enemy, 9)
  assert.equal(reloaded.state.game.inventory['healing-potion'], 0)
  const potionWrites = writes
  assert.equal(reloaded.act('potion'), null)
  assert.equal(writes, potionWrites)
  assert.equal(reloaded.act('flee'), 'You fled the encounter.')
  assert.equal(createGameState(() => storage).state.game.enemyId, null)
})
