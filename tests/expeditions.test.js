import { test } from 'node:test'
import assert from 'node:assert/strict'
import rules, { maxHp, xpThreshold, combatPreview } from '../src/game.js'
import { createGameState } from '../src/gameState.js'
import { expeditionTemplates, canStartExpedition, startExpedition, claimExpedition, abandonExpedition, expeditionUnlocked } from '../src/expeditions.js'
import { regionEncounters } from '../src/enemies.js'

const champion = () => {
  const game = { ...rules.fresh(), level: 10, xp: xpThreshold(10), hp: maxHp(10), gold: 150, quests: {
    'forest-supplies': { progress: [1, 1, 1], claimed: true }, 'cave-champion': { progress: [1], claimed: true },
    'highland-patrol': { progress: [2, 1], claimed: true }, 'ironpeak-ore': { progress: [2, 2], claimed: true },
    'citadel-regent': { progress: [1], claimed: true }
  } }
  for (const [slot, id] of Object.entries({ weapon: 'eclipse-staff', armour: 'citadel-mail', shield: 'rune-shield', accessory: 'regent-seal' })) {
    game.inventory[id] = 1; game.equipment[slot] = id
  }
  return game
}
const fixture = game => {
  const key = 'vue-rpg-save', data = new Map([[key, JSON.stringify(game)]])
  const storage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }
  return { storage, data, create: () => createGameState(() => storage) }
}
const place = (game, id) => {
  const [region, sites] = Object.entries(regionEncounters).find(([, sites]) => sites.some(site => site.enemyId === id))
  const { x, y } = sites.find(site => site.enemyId === id)
  game.location = region; game.position = { x, y }
}
const fight = (game, id) => {
  place(game, id)
  rules.explore(game)
  assert.equal(game.enemyId, id)
  let turns = 0
  while (game.enemy && turns++ < 30) rules.attack(game)
  assert.equal(game.enemy, 0)
  assert.notEqual(game.location, 'Village')
}
for (const style of [null, 'vanguard', 'warden', 'wayfarer']) test('all expeditions are achievable with ' + (style ?? 'balanced') + ' and retain claim-once rewards', () => {
  const locked = rules.fresh()
  assert.equal(expeditionUnlocked(locked), false)
  assert.equal(startExpedition(locked, 'hunt'), false)
  const unclaimed = champion(); unclaimed.quests['citadel-regent'].claimed = false
  assert.equal(startExpedition(unclaimed, 'hunt'), false)
  for (const [id, template] of Object.entries(expeditionTemplates)) {
    const game = champion()
    if (style) assert.equal(rules.specialise(game, style), true)
    assert.equal(startExpedition(game, id), true)
    assert.equal(startExpedition(game, id), false)
    assert.equal(claimExpedition(game), false)
    for (const [enemy, count] of Object.entries(template.targets)) {
      for (let n = 0; n < count; n++) fight(game, enemy)
    }
    assert.equal(game.expeditions.run.status, 'complete')
    const before = game.gold
    assert.equal(claimExpedition(game), true)
    assert.equal(game.gold, before + template.reward)
    assert.equal(claimExpedition(game), false)
    assert.equal(game.expeditions.records[id].completions, 1)
    assert.equal(game.expeditions.records[id].bestTurns, game.expeditions.run.turns)
    const decoded = rules.decode(JSON.stringify(game))
    assert.ok(decoded)
    assert.equal(claimExpedition(decoded.game), false)
    assert.equal(startExpedition(decoded.game, id), true)
    assert.equal(decoded.game.expeditions.run.turns, 0)
    assert.ok(Object.values(decoded.game.expeditions.run.progress).every(n => n === 0))
    const originalBest = decoded.game.expeditions.records[id].bestTurns
    // A second legal run increments the record but cannot worsen the best result.
    rules.rest(decoded.game)
    if (id === 'gauntlet') {
      // Rest is forbidden; restart after this deliberate failure.
      assert.equal(startExpedition(decoded.game, id), true)
    }
    for (const [enemy, count] of Object.entries(template.targets)) for (let n = 0; n < count; n++) fight(decoded.game, enemy)
    assert.equal(claimExpedition(decoded.game), true)
    assert.equal(decoded.game.expeditions.records[id].completions, 2)
    assert.ok(decoded.game.expeditions.records[id].bestTurns <= originalBest)
  }
})
test('actual actions enforce potion, flee, defeat, rest and turn limits without changing campaign flags', () => {
  const game = champion()
  const quests = structuredClone(game.quests)
  startExpedition(game, 'purity')
  // Invalid full-health potion attempt is not a violation.
  rules.potion(game); assert.equal(game.expeditions.run.status, 'active')
  game.hp -= 4; rules.potion(game)
  assert.equal(game.expeditions.run.reason, 'Used a potion.')
  startExpedition(game, 'hunt'); place(game, 'frost-wolf'); rules.explore(game); rules.flee(game)
  assert.equal(game.expeditions.run.reason, 'Fled an encounter.')
  startExpedition(game, 'hunt'); place(game, 'frost-wolf'); rules.explore(game); rules.rest(game)
  assert.equal(game.expeditions.run.reason, 'Fled an encounter.')
  startExpedition(game, 'hunt'); place(game, 'crag-troll'); rules.explore(game); game.hp = 1; rules.attack(game)
  assert.equal(game.expeditions.run.reason, 'Defeated in combat.')
  assert.equal(game.location, 'Village')
  startExpedition(game, 'gauntlet'); rules.rest(game)
  assert.equal(game.expeditions.run.reason, 'Rested or used the inn.')
  startExpedition(game, 'gauntlet'); game.position = { x: 5, y: 2 }; game.hp -= 1; rules.healAtInn(game)
  assert.equal(game.expeditions.run.reason, 'Rested or used the inn.')
  startExpedition(game, 'gauntlet')
  place(game, 'citadel-hound'); rules.explore(game)
  // Give the player survival resources to exercise the turn limit instead of defeat.
  game.expeditions.run.turns = 18
  rules.defend(game)
  assert.equal(game.expeditions.run.reason, 'Exceeded the turn limit.')
  assert.deepEqual(game.quests, quests)
  assert.ok(rules.decode(JSON.stringify(game)))
  rules.flee(game)
  startExpedition(game, 'hunt')
  assert.equal(abandonExpedition(game), true)
  assert.equal(claimExpedition(game), false)
  assert.equal(startExpedition(game, 'hunt'), true)
})
test('expedition progress and records persist; a completed import cannot claim twice', () => {
  const game = champion(); startExpedition(game, 'hunt')
  fight(game, 'frost-wolf')
  const { create } = fixture(game)
  const session = create()
  assert.equal(session.state.game.expeditions.run.progress['frost-wolf'], 1)
  const before = session.exportSave()
  assert.equal(session.expeditionAction('start', 'purity'), null)
  assert.equal(session.exportSave(), before)
  const next = rules.decode(before).game
  fight(next, 'frost-wolf'); fight(next, 'crag-troll')
  assert.equal(session.importSave(JSON.stringify(next), () => true), true)
  const gold = session.state.game.gold
  assert.match(session.expeditionAction('claim'), /45 gold/)
  assert.equal(session.state.game.gold, gold + 45)
  const claimed = session.exportSave()
  assert.equal(create().expeditionAction('claim'), null)
  assert.equal(session.importSave(claimed, () => true), true)
  assert.equal(session.expeditionAction('claim'), null)
  assert.equal(session.state.game.gold, gold + 45)
  assert.match(session.expeditionAction('start', 'hunt'), /started/)
  assert.equal(session.state.game.expeditions.records.hunt.completions, 1)
})
test('malformed expedition saves and overflowing claims are rejected; save failure is atomic', () => {
  const game = champion(); startExpedition(game, 'hunt')
  const bad = structuredClone(game); bad.expeditions.run.progress['frost-wolf'] = 3
  assert.equal(rules.decode(JSON.stringify(bad)), null)
  const invalid = structuredClone(game); invalid.expeditions.run.status = 'complete'
  assert.equal(rules.decode(JSON.stringify(invalid)), null)
  const premature = structuredClone(game); premature.quests['citadel-regent'].claimed = false
  assert.equal(rules.decode(JSON.stringify(premature)), null)
  fight(game, 'frost-wolf'); fight(game, 'frost-wolf'); fight(game, 'crag-troll')
  game.gold = Number.MAX_SAFE_INTEGER
  assert.equal(claimExpedition(game), false)
  game.gold = 30
  const storage = { getItem: key => key === 'vue-rpg-save' ? JSON.stringify(game) : null, setItem: () => { throw Error('quota') } }
  const session = createGameState(() => storage)
  const before = session.exportSave()
  assert.equal(session.expeditionAction('claim'), null)
  assert.equal(session.exportSave(), before)
})


test('challenge start availability follows the same eligibility as the start rule, including defeat and recovery', () => {
  const game = champion()
  assert.equal(canStartExpedition(rules.fresh()), false)
  assert.equal(canStartExpedition(game), true)
  game.hp = 0
  assert.equal(canStartExpedition(game), false)
  assert.equal(startExpedition(game, 'hunt'), false)
  rules.rest(game)
  assert.equal(canStartExpedition(game), true)
  place(game, 'frost-wolf')
  rules.explore(game)
  assert.equal(canStartExpedition(game), false)
  rules.flee(game)
  assert.equal(startExpedition(game, 'hunt'), true)
  assert.equal(canStartExpedition(game), false)
  for (const [id, count] of Object.entries(expeditionTemplates.hunt.targets)) {
    for (let i = 0; i < count; i++) fight(game, id)
  }
  assert.equal(canStartExpedition(game), false)
  assert.equal(claimExpedition(game), true)
  assert.equal(canStartExpedition(game), true)
})

test('expedition forfeiture confirmation precedes mutation, log feedback and storage writes', () => {
  const cases = [
    ['purity', 'potion', false, /Using a healing potion/, 'Used a potion.'],
    ['purity', 'potion', true, /Using a healing potion/, 'Used a potion.'],
    ['gauntlet', 'rest', false, /Returning to rest/, 'Rested or used the inn.'],
    ['gauntlet', 'healAtInn', false, /Healing at the inn/, 'Rested or used the inn.'],
    ['hunt', 'flee', true, /Leaving this encounter/, 'Fled an encounter.'],
    ['hunt', 'rest', true, /Leaving this encounter/, 'Fled an encounter.']
  ]
  for (const [id, action, combat, wording, reason] of cases) {
    const game = champion()
    assert.equal(startExpedition(game, id), true)
    game.hp -= 4
    if (combat) {
      place(game, 'frost-wolf')
      rules.explore(game)
    } else if (action === 'healAtInn') game.position = { x: 5, y: 2 }
    const { data, create } = fixture(game)
    const session = create()
    const before = session.exportSave(), storageBefore = [...data]
    const warnings = []
    assert.equal(session.act(action, warning => { warnings.push(warning); return false }), null)
    assert.equal(warnings.length, 1)
    assert.match(warnings[0], wording)
    assert.match(warnings[0], /forfeit your active expedition and its reward/)
    assert.equal(session.exportSave(), before)
    assert.deepEqual([...data], storageBefore)
    assert.match(session.act(action, warning => { assert.equal(warning, warnings[0]); return true }), /Expedition failed/)
    assert.equal(session.state.game.expeditions.run.reason, reason)
    assert.equal(create().state.game.expeditions.run.reason, reason)
  }
})

test('allowed, invalid and non-active expedition actions do not request forfeiture confirmation', () => {
  const game = champion()
  startExpedition(game, 'purity')
  const { create } = fixture(game)
  const session = create()
  const unexpected = () => assert.fail('unexpected confirmation')
  assert.equal(session.act('potion', unexpected), null) // full health
  assert.equal(session.act('flee', unexpected), null) // no encounter
  assert.equal(session.act('healAtInn', unexpected), null) // not at inn
  assert.match(session.act('rest', unexpected), /Rested/)
  assert.equal(session.state.game.expeditions.run.status, 'active')
  session.expeditionAction('abandon')
  session.act('rest', unexpected)
  session.expeditionAction('start', 'hunt')
  session.act('enterForest', unexpected)
  session.act('explore', unexpected)
  session.act('defend', unexpected)
  assert.match(session.act('potion', unexpected), /used a healing potion/)
  assert.equal(session.state.game.expeditions.run.status, 'active')
  session.act('flee', () => true)
  session.act('rest', unexpected)
})


test('the next valid combat turn beyond the gauntlet limit also warns and cancellation preserves the turn', () => {
  const game = champion()
  startExpedition(game, 'gauntlet')
  place(game, 'citadel-hound')
  rules.explore(game)
  game.expeditions.run.turns = 18
  const session = fixture(game).create()
  const before = session.exportSave()
  assert.equal(session.act('attack', warning => { assert.match(warning, /Taking another combat turn/); return false }), null)
  assert.equal(session.exportSave(), before)
  assert.match(session.act('defend', () => true), /Exceeded the turn limit/)
  assert.equal(session.state.game.expeditions.run.turns, 19)
})


test('level 15 against Crag troll at 47/48 HP: heal the final point, persist once, and block repeat use', () => {
  const game = champion()
  game.level = 15
  game.xp = xpThreshold(15)
  game.hp = 47
  game.inventory['healing-potion'] = 3
  startExpedition(game, 'hunt')
  place(game, 'crag-troll')
  rules.explore(game)
  const { create, data } = fixture(game)
  const session = create()
  assert.equal(combatPreview(session.state.game).potion, 1)
  assert.equal(combatPreview(session.state.game).potionHp, 48)
  assert.equal(session.act('potion'), 'You used a healing potion and recovered 1 health after the enemy strike. You have 48 health.')
  const reloaded = create()
  assert.equal(reloaded.state.game.hp, 48)
  assert.equal(reloaded.state.game.inventory['healing-potion'], 2)
  assert.equal(reloaded.state.game.enemy, 52)
  assert.equal(reloaded.state.game.expeditions.run.turns, 1)
  const before = [...data]
  for (let i = 0; i < 3; i++) assert.equal(reloaded.act('potion'), null)
  assert.deepEqual([...data], before)
  assert.equal(reloaded.state.game.expeditions.run.turns, 1)
})

test('non-beneficial potions do not consume inventory, turns, saves or forfeit a purity run', () => {
  for (const shield of [null, 'iron-shield']) {
    const game = champion()
    game.hp = 20
    game.inventory['healing-potion'] = 3
    game.inventory['iron-shield'] = 1
    game.equipment.armour = null
    game.equipment.shield = shield
    startExpedition(game, 'purity')
    place(game, 'crag-troll')
    rules.explore(game)
    const { data, create } = fixture(game)
    const session = create()
    const preview = combatPreview(session.state.game)
    assert.equal(preview.potion, shield ? 8 : 9)
    assert.ok(preview.potionHp <= game.hp)
    const before = session.exportSave(), storageBefore = [...data]
    assert.equal(rules.canUsePotion(session.state.game), false)
    assert.equal(session.act('potion', () => assert.fail('invalid action must not require confirmation')), null)
    assert.equal(session.exportSave(), before)
    assert.deepEqual([...data], storageBefore)
    assert.equal(session.state.game.expeditions.run.status, 'active')
    assert.equal(session.state.game.expeditions.run.turns, 0)

    // Wayfarer's existing bonus can still make the same turn worthwhile.
    const wayfarer = { ...game, style: 'wayfarer' }
    const changed = fixture(wayfarer).create()
    const gain = 12 - preview.potion
    assert.equal(combatPreview(changed.state.game).potionHp, 20 + gain)
    assert.equal(rules.canUsePotion(changed.state.game), true)
    assert.match(changed.act('potion', () => true), /Expedition failed: Used a potion/)
    assert.equal(changed.state.game.hp, 20 + gain)
    assert.equal(changed.state.game.inventory['healing-potion'], 2)
  }
})
