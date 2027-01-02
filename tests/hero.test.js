import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import rules, { attackDamage, defence, maxHp, xpThreshold, combatPreview, potionHealing } from '../src/game.js'
import { avatars, heroStyles, canChangeStyle } from '../src/hero.js'
import { createGameState } from '../src/gameState.js'
import { enemyById } from '../src/enemies.js'

const key = 'vue-rpg-save'
function fixture(game = rules.fresh()) {
  const data = new Map([[key, JSON.stringify(game)]])
  const storage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }
  return { data, storage, create: () => createGameState(() => storage) }
}

test('hero names and both original avatars survive reload, backup import and reset without affecting stats', () => {
  const { create } = fixture()
  const session = create()
  const base = session.exportSave()
  for (const [avatar, sprite] of Object.entries(avatars)) {
    assert.ok(readFileSync(new URL('../src/assets/sprites.svg', import.meta.url), 'utf8').includes('id="' + sprite + '"'))
    assert.equal(session.personalise('  Éowyn  ', avatar), true)
    assert.deepEqual(create().state.game.hero, { name: 'Éowyn', avatar })
    const { hero, ...rest } = JSON.parse(session.exportSave())
    assert.deepEqual(rest, JSON.parse(base))
    assert.equal(session.personalise(hero.name, avatar), false)
  }
  const backup = session.exportSave()
  assert.equal(session.reset(), true)
  assert.equal(session.state.game.hero, undefined)
  assert.equal(session.importSave(backup, () => true), true)
  assert.deepEqual(session.state.game.hero, { name: 'Éowyn', avatar: 'female' })
  assert.equal(rules.decode(base).game.hero, undefined)
})

test('malformed hero inputs and imports are rejected; failed storage preserves the in-memory hero', () => {
  const { create, storage, data } = fixture()
  const session = create()
  const before = session.exportSave()
  for (const hero of [
    null, { name: ' ', avatar: 'male' }, { name: 'x'.repeat(25), avatar: 'male' },
    { name: 'bad\u0000name', avatar: 'male' }, { name: 'valid', avatar: ['female'] },
    { name: 'valid', avatar: 'constructor' }, { name: 42, avatar: 'female' }
  ]) {
    assert.equal(rules.decode(JSON.stringify({ ...rules.fresh(), hero })), null)
    assert.equal(session.personalise(hero?.name, hero?.avatar), false)
  }
  assert.equal(session.exportSave(), before)
  const old = data.get(key)
  storage.setItem = () => { throw Error('quota') }
  assert.equal(session.personalise('Ada', 'female'), true)
  assert.match(session.state.saveWarning, /storage/)
  assert.equal(JSON.parse(session.exportSave()).hero.name, 'Ada')
  assert.equal(data.get(key), old)
})

const trained = () => ({ ...rules.fresh(), level: 3, xp: xpThreshold(3), hp: maxHp(3) })
test('style changes are optional, village-only after level 3, persisted and cannot change expedition or encounter state', () => {
  assert.equal(rules.specialise(rules.fresh(), 'vanguard'), false)
  const { create, data } = fixture(trained())
  const session = create()
  assert.equal(session.specialise('vanguard'), true)
  assert.equal(create().state.game.style, 'vanguard')
  const before = data.get(key)
  assert.equal(session.specialise('vanguard'), false)
  assert.equal(session.specialise('constructor'), false)
  assert.equal(data.get(key), before)
  assert.equal(session.specialise('warden'), true)
  assert.equal(session.specialise(null), true)
  assert.equal(create().state.game.style, undefined)
  assert.equal(session.specialise('wayfarer'), true)
  session.act('enterForest')
  session.act('explore')
  const active = session.exportSave()
  assert.equal(session.specialise('warden'), false)
  session.act('flee')
  assert.equal(session.specialise(null), false, 'wilderness restrictions')
  assert.equal(JSON.parse(active).style, 'wayfarer')
  for (const status of ['active', 'complete']) {
    assert.equal(canChangeStyle({ ...trained(), expeditions: { run: { status } } }), false)
  }
  for (const style of [null, [], 'invalid', 'constructor', 'toString']) {
    assert.equal(rules.decode(JSON.stringify({ ...trained(), style })), null)
  }
  assert.equal(rules.decode(JSON.stringify({ ...rules.fresh(), style: 'vanguard' })), null)
})

test('styles have distinct trade-offs, and previews predict damage and healing without stacking', () => {
  const neutral = trained()
  const baseline = attackDamage(neutral.level, neutral.equipment)
  for (const [id, style] of Object.entries(heroStyles)) {
    const game = trained()
    assert.equal(rules.specialise(game, id), true)
    assert.equal(attackDamage(game.level, game.equipment, game.style), baseline + style.attack)
    assert.equal(defence(game.equipment, game.style), style.defence)
    game.hp = 10
    rules.potion(game)
    assert.equal(game.hp, Math.min(maxHp(game.level), 10 + potionHealing(id)))
    assert.equal(game.inventory['healing-potion'], 0)
    assert.equal(game.style, id)
    const enemy = enemyById('wild-wolf')
    Object.assign(game, { enemy: enemy.maxHp, enemyId: enemy.id, location: 'Forest', hp: maxHp(game.level) })
    const preview = combatPreview(game), old = game.hp
    rules.attack(game)
    assert.equal(game.enemy, enemy.maxHp - preview.attack)
    assert.equal(game.hp, old - preview.damage)
  }
})
