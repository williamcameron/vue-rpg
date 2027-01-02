import { test } from 'node:test'
import assert from 'node:assert/strict'
import rules, { combatPreview } from '../src/game.js'
import { createGameState } from '../src/gameState.js'
import { intentFor } from '../src/tactics.js'
import { regionEncounters } from '../src/enemies.js'

const wolf = () => ({ ...rules.fresh(), location: 'Forest', position: { x: 5, y: 2 } })
test('wolf wind-up rewards timed defence, and preview predicts both options', () => {
  const blind = wolf(), tactical = wolf()
  for (const game of [blind, tactical]) {
    rules.explore(game); assert.equal(intentFor(game), 'strike')
    rules.attack(game); assert.equal(intentFor(game), 'heavy')
    assert.equal(combatPreview(game).damage, 5)
    assert.equal(combatPreview(game).defend, 1)
  }
  rules.attack(blind); rules.attack(blind)
  rules.defend(tactical)
  assert.equal(intentFor(tactical), 'recover')
  assert.equal(combatPreview(tactical).attack, 6)
  assert.equal(combatPreview(tactical).damage, 0)
  rules.attack(tactical)
  assert.equal(tactical.enemy, 0)
  assert.equal(tactical.hp, 16)
  assert.equal(blind.hp, 12)
  assert.equal(tactical.gold, blind.gold)
  assert.equal(tactical.xp, blind.xp)
  assert.equal(Object.hasOwn(tactical, 'tactics'), false)
})
test('beetle guards then recovers; goblin guard uses four phases; early goblin remains unchanged', () => {
  const beetle = { ...rules.fresh(), location: 'Forest', position: { x: 7, y: 5 } }
  rules.explore(beetle); rules.attack(beetle)
  assert.equal(intentFor(beetle), 'guard'); assert.equal(combatPreview(beetle).attack, 2)
  rules.attack(beetle)
  assert.equal(intentFor(beetle), 'recover'); assert.equal(combatPreview(beetle).attack, 4)
  const hp = beetle.hp
  rules.defend(beetle)
  assert.equal(beetle.hp, hp); assert.equal(intentFor(beetle), 'strike')
  const guard = { ...rules.fresh(), location: 'Cave', enemy: 18, enemyId: 'goblin-guard' }
  rules.defend(guard); assert.equal(intentFor(guard), 'guard')
  rules.defend(guard); assert.equal(intentFor(guard), 'heavy')
  rules.defend(guard); assert.equal(intentFor(guard), 'recover')
  rules.defend(guard); assert.equal(intentFor(guard), 'strike')
  const original = rules.fresh()
  rules.enterForest(original); rules.explore(original); rules.attack(original)
  assert.equal(original.hp, 18)
  assert.equal(intentFor(original), null)
  assert.equal(Object.hasOwn(original, 'tactics'), false)
})
test('persisted intention and counter resume exactly and clear after potion, flee or rest', () => {
  const start = wolf()
  const key = 'vue-rpg-save', data = new Map([[key, JSON.stringify(start)]])
  const storage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }
  const session = createGameState(() => storage)
  session.act('explore'); session.act('attack'); session.act('defend')
  const reloaded = createGameState(() => storage)
  assert.deepEqual(reloaded.state.game.tactics, { phase: 2, counter: true })
  assert.deepEqual(combatPreview(reloaded.state.game), combatPreview(session.state.game))
  const save = reloaded.exportSave()
  assert.equal(reloaded.importSave(save, () => true), true)
  assert.equal(combatPreview(reloaded.state.game).attack, 6)
  assert.match(reloaded.act('potion'), /healing potion.*Prepared counter lost/)
  assert.equal(reloaded.state.game.tactics.counter, false)
  assert.equal(intentFor(reloaded.state.game), 'strike')
  reloaded.act('flee')
  assert.equal(Object.hasOwn(reloaded.state.game, 'tactics'), false)
  reloaded.act('explore'); reloaded.act('attack'); reloaded.act('rest')
  assert.equal(Object.hasOwn(reloaded.state.game, 'tactics'), false)
})
test('old active saves choose the initial intent and malformed tactics are rejected', () => {
  const game = wolf()
  rules.explore(game)
  assert.equal(intentFor(rules.decode(JSON.stringify(game)).game), 'strike')
  for (const tactics of [{ phase: 999, counter: false }, { phase: 1, counter: true }, { phase: 0, counter: 1 }, null]) {
    assert.equal(rules.decode(JSON.stringify({ ...game, tactics })), null)
  }
  assert.equal(rules.decode(JSON.stringify({ ...rules.fresh(), tactics: { phase: 0, counter: false } })), null)
})

test('counter feedback explains expiry and valid actions consume it', () => {
  for (const action of ['attack', 'defend', 'potion']) {
    const game = wolf()
    const session = createGameState(() => ({ getItem: () => JSON.stringify(game), setItem: () => {} }))
    session.act('explore'); session.act('attack')
    assert.match(session.act('defend'), /if your next combat action is Attack/)
    const message = session.act(action)
    if (action === 'attack') {
      assert.match(message, /defeated/)
      assert.equal(session.state.game.enemy, 0)
    } else {
      assert.match(message, /Prepared counter lost/)
      assert.equal(session.state.game.tactics.counter, false)
    }
  }
})

test('late enemy patterns forecast actual damage, defensive counters, recovery and lethal non-retaliation', () => {
  const patterns = {
    'frost-wolf': ['heavy', 'recover', 'strike'],
    'rune-knight': ['guard', 'strike', 'recover'],
    'void-mage': ['strike', 'heavy', 'guard', 'recover']
  }
  for (const [enemyId, pattern] of Object.entries(patterns)) {
    for (let phase = 0; phase < pattern.length; phase++) {
      const game = { ...rules.fresh(), level: 10, xp: 900, hp: 20, enemyId, enemy: 25, location: enemyId === 'frost-wolf' ? 'Ironpeak' : 'Citadel',
        quests: {
          'forest-supplies': { progress: [1, 1, 1], claimed: true }, 'cave-champion': { progress: [1], claimed: true },
          'highland-patrol': { progress: [2, 1], claimed: true }, 'ironpeak-ore': { progress: [2, 2], claimed: true },
          'citadel-regent': { progress: [0], claimed: false }
        }, tactics: { phase, counter: false } }
      const { x, y } = regionEncounters[game.location].find(site => site.enemyId === enemyId)
      game.position = { x, y }
      assert.equal(intentFor(game), pattern[phase])
      assert.deepEqual(rules.decode(JSON.stringify(game)).game.tactics, game.tactics)
      const preview = combatPreview(game)
      for (const action of ['attack', 'defend', 'potion']) {
        const next = structuredClone(game)
        rules[action](next)
        if (action === 'potion' && preview.potionHp <= game.hp) {
          assert.deepEqual(next, game)
          continue
        }
        if (action === 'potion') assert.equal(next.hp, preview.potionHp)
        if (action === 'attack') assert.equal(game.enemy - next.enemy, preview.attack)
        const startingHp = action === 'potion' ? 28 : game.hp
        assert.equal(startingHp - next.hp, action === 'attack' ? preview.damage : preview[action])
        assert.equal(intentFor(next), pattern[(phase + 1) % pattern.length])
        if (pattern[phase] === 'heavy' && action === 'defend') assert.equal(next.tactics.counter, true)
        if (pattern[phase] === 'recover') assert.equal(startingHp, next.hp)
      }
      const lethal = { ...game, enemy: 1 }
      assert.equal(combatPreview(lethal).attack, 1)
      assert.equal(combatPreview(lethal).damage, 0)
      rules.attack(lethal)
      assert.equal(lethal.enemy, 0)
      assert.equal(lethal.hp, game.hp)
    }
  }
})
