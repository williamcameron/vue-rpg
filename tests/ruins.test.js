import { test } from 'node:test'
import assert from 'node:assert/strict'
import rules, { attackDamage, defence, masteryDefence, maxHp, xpThreshold, levelLimit, levelCap, combatPreview } from '../src/game.js'
import { createGameState } from '../src/gameState.js'
import { startExpedition, canStartRuin, claimExpedition, expeditionDetails } from '../src/expeditions.js'
import { ruinId, ruinLayout, ruinRoom, nextRuinRoom } from '../src/ruins.js'
import { questGuidance } from '../src/guidance.js'

const key = 'vue-rpg-save'
function champion() {
  const game = { ...rules.fresh(), level: 10, xp: xpThreshold(10), hp: maxHp(10), gold: 120, quests: {
    'forest-supplies': { progress: [1, 1, 1], claimed: true }, 'cave-champion': { progress: [1], claimed: true },
    'highland-patrol': { progress: [2, 1], claimed: true }, 'ironpeak-ore': { progress: [2, 2], claimed: true },
    'citadel-regent': { progress: [1], claimed: true }
  } }
  for (const [slot, id] of Object.entries({ weapon: 'eclipse-staff', armour: 'citadel-mail', shield: 'rune-shield', accessory: 'regent-seal' })) {
    game.inventory[id] = 1
    game.equipment[slot] = id
  }
  game.inventory['healing-potion'] = 5
  return game
}

function fixture(game) {
  const data = new Map([[key, JSON.stringify(game)]])
  const storage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }
  return { data, storage, create: () => createGameState(() => storage) }
}

test('two seeded layouts contain six reachable rooms, explicit branch options and a final guardian', () => {
  assert.notEqual(ruinLayout(0).name, ruinLayout(1).name)
  for (const seed of [0, 1, 0xffffffff]) {
    assert.deepEqual(ruinLayout(seed), ruinLayout(seed))
    const pending = ['entry'], visited = new Set()
    for (const id of pending) {
      if (visited.has(id)) continue
      visited.add(id)
      const room = ruinRoom(seed, id)
      pending.push(...room.next)
    }
    assert.equal(visited.size, 6)
    assert.deepEqual(ruinRoom(seed, 'entry').next, ['safe', 'risk'])
    assert.ok(ruinRoom(seed, 'guardian').enemy)
    assert.deepEqual(ruinRoom(seed, 'guardian').next, [])
    assert.equal(ruinRoom(seed, 'lore').enemy, undefined)
  }
  for (const seed of [-1, 1.5, 0x100000000, '1', null]) {
    assert.equal(ruinLayout(seed), null)
    assert.equal(startExpedition(champion(), ruinId, seed), false)
  }
})

test('ruins unlock in Oakwood only, mutually exclusive with other expeditions; entry and movement are atomic', () => {
  const locked = rules.fresh()
  assert.equal(canStartRuin(locked), false)
  assert.equal(startExpedition(locked, ruinId, 0), false)
  const game = champion()
  game.location = 'Forest'
  assert.equal(startExpedition(game, ruinId, 0), false)
  game.location = 'Village'
  assert.equal(startExpedition(game, 'hunt'), true)
  assert.equal(startExpedition(game, ruinId, 0), false)
  const { create, storage, data } = fixture(champion())
  const session = create()
  const before = session.exportSave(), write = storage.setItem
  storage.setItem = () => { throw Error('quota') }
  assert.equal(session.expeditionAction('start', ruinId), null)
  assert.equal(session.exportSave(), before)
  storage.setItem = write
  assert.match(session.expeditionAction('start', ruinId), /Echoing ruins/)
  assert.equal(session.state.game.location, 'Ruin')
  assert.equal(questGuidance(session.state.game, 'wolf-watch'), null)
  assert.equal(session.move('right'), false)
  assert.equal(session.act('explore'), null)
  assert.equal(session.ruinMove('guardian'), null)
  const inRuin = session.exportSave(), persisted = data.get(key)
  storage.setItem = () => { throw Error('quota') }
  assert.equal(session.ruinMove('safe'), null)
  assert.equal(session.exportSave(), inRuin)
  assert.equal(data.get(key), persisted)
  storage.setItem = write
  assert.match(session.ruinMove('safe'), /Entered/)
  assert.equal(create().state.game.expeditions.run.path.at(-1), 'safe')
  assert.equal(session.ruinMove('lore'), null)
  assert.equal(session.expeditionAction('start', 'purity'), null)
})

for (const seed of [0, 1]) for (const branch of ['safe', 'risk']) for (const style of [null, 'vanguard', 'warden', 'wayfarer']) {
  test(`seed ${seed}, ${branch} route, ${style ?? 'balanced'}: real battles, reload, reward once, no campaign gate changes`, () => {
    const start = champion()
    if (style) assert.equal(rules.specialise(start, style), true)
    assert.ok(startExpedition(start, ruinId, seed))
    const { create } = fixture(start)
    let session = create()
    const g = () => session.state.game
    const fight = () => {
      assert.match(session.act('explore'), /appeared in the ruins/)
      assert.ok(g().enemy)
      let turns = 0
      while (g().enemy && turns++ < 30) {
        const preview = combatPreview(g())
        const action = g().hp <= 12 && rules.canUsePotion(g()) ? 'potion' : 'attack'
        const beforeEnemy = g().enemy
        assert.ok(session.act(action))
        if (action === 'attack') assert.equal(beforeEnemy - g().enemy, preview.attack)
        session = create()
        assert.equal(g().location, 'Ruin')
      }
      assert.equal(g().enemy, 0)
      assert.equal(session.act('explore'), null, 'cleared room cannot pay loot twice')
      assert.equal(g().statistics.defeats, 0)
    }
    assert.match(session.ruinMove(branch), /Entered/)
    assert.equal(session.ruinMove('guardian'), null)
    fight()
    assert.match(session.ruinMove('lore'), /Entered/)
    const lore = g().expeditions.run.path
    assert.equal(session.ruinMove(branch), null)
    session = create()
    assert.deepEqual(g().expeditions.run.path, lore)
    assert.match(session.ruinMove('hall'), /Entered/)
    fight()
    assert.match(session.ruinMove('guardian'), /Entered/)
    fight()
    assert.equal(g().expeditions.run.status, 'complete')
    const reward = branch === 'risk' ? 125 : 90
    assert.equal(expeditionDetails(g()).reward, reward)
    const gold = g().gold, xp = g().xp
    assert.match(session.expeditionAction('claim'), new RegExp(reward + ' gold'))
    assert.equal(g().gold, gold + reward)
    assert.equal(g().xp, xp)
    assert.equal(g().location, 'Village')
    assert.equal(g().expeditions.records.ruins.completions, 1)
    assert.equal(g().statistics.victories, 3)
    assert.deepEqual(g().quests, start.quests)
    session = create()
    assert.equal(session.expeditionAction('claim'), null)
    assert.equal(g().gold, gold + reward)
    assert.match(session.expeditionAction('start', ruinId), /started/)
    assert.equal(g().expeditions.records.ruins.completions, 1)
    assert.equal(g().expeditions.run.path.length, 1)
  })
}

test('forfeit confirmation, abandon, defeat, backup import and reset preserve the existing rules', () => {
  const start = champion()
  assert.ok(startExpedition(start, ruinId, 0))
  const { create } = fixture(start)
  let session = create()
  assert.match(session.ruinMove('risk'), /Entered/)
  assert.ok(session.act('explore'))
  const before = session.exportSave()
  for (const action of ['flee', 'rest']) {
    assert.equal(session.act(action, warning => { assert.match(warning, /forfeit/); return false }), null)
    assert.equal(session.exportSave(), before)
  }
  assert.match(session.act('flee', () => true), /Expedition failed/)
  assert.equal(session.state.game.location, 'Village')
  assert.equal(session.state.game.expeditions.run.status, 'failed')
  assert.equal(create().state.game.expeditions.run.status, 'failed')
  assert.ok(session.expeditionAction('start', ruinId))
  assert.ok(session.expeditionAction('abandon'))
  assert.equal(session.state.game.location, 'Village')
  assert.equal(session.state.game.expeditions.run.status, 'abandoned')
  assert.equal(session.importSave(before, () => true), true)
  assert.equal(session.state.game.location, 'Ruin')
  assert.equal(session.state.game.enemyId, 'rune-knight')
  assert.equal(session.reset(), true)
  assert.equal(session.state.game.expeditions, undefined)

  const doomed = rules.decode(before).game
  doomed.hp = 1
  session = fixture(doomed).create()
  assert.match(session.act('defend'), /defeated.*Expedition failed/i)
  assert.equal(session.state.game.location, 'Village')
  assert.equal(session.state.game.expeditions.run.reason, 'Defeated in combat.')
  assert.equal(session.state.game.hp, maxHp(session.state.game.level))
})

test('malformed ruin seeds, paths, battle and reward status cannot be imported', () => {
  const game = champion()
  startExpedition(game, ruinId, 0)
  for (const mutate of [
    g => { g.expeditions.run.seed = -1 },
    g => { g.expeditions.run.path = ['entry', 'guardian'] },
    g => { g.expeditions.run.path = ['entry', 'safe', 'risk'] },
    g => { g.expeditions.run.cleared = false },
    g => { g.expeditions.run.status = 'complete' },
    g => { g.expeditions.run.status = 'claimed' },
    g => { g.location = 'Village' },
    g => { g.enemy = 3; g.enemyId = 'goblin' },
    g => { delete g.expeditions },
    g => { g.position.x = 1 }
  ]) {
    const bad = structuredClone(game)
    mutate(bad)
    assert.equal(rules.decode(JSON.stringify(bad)), null)
  }
  assert.ok(nextRuinRoom(game, 'safe'))
  rules.explore(game)
  const wrongEnemy = structuredClone(game)
  wrongEnemy.enemyId = 'rune-knight'
  assert.equal(rules.decode(JSON.stringify(wrongEnemy)), null)
  const clearedWithEnemy = structuredClone(game)
  clearedWithEnemy.expeditions.run.cleared = true
  clearedWithEnemy.expeditions.run.turns = 1
  assert.equal(rules.decode(JSON.stringify(clearedWithEnemy)), null)
  assert.equal(claimExpedition(game), false)
})

test('mastery is post-campaign, applies earned XP at claim without healing missing health or stacking bonuses', () => {
  const game = champion()
  game.quests['citadel-regent'].claimed = false
  game.position = { x: 2, y: 2 }
  game.xp = xpThreshold(12)
  game.hp = 30
  const { create } = fixture(game)
  const session = create()
  assert.equal(session.state.game.level, 10)
  assert.equal(levelLimit(session.state.game), 10)
  const atk = attackDamage(10, game.equipment)
  const def = defence(game.equipment, undefined, 10)
  assert.match(session.questAction('claim', 'citadel-regent'), /Reached level 12/)
  const mastered = session.state.game
  assert.equal(mastered.hp, 34)
  assert.equal(mastered.level, 12)
  assert.equal(levelLimit(mastered), 15)
  assert.equal(attackDamage(mastered.level, mastered.equipment), atk + 2)
  assert.equal(defence(mastered.equipment, undefined, mastered.level), def + 1)
  assert.deepEqual(create().state.game, mastered)
  assert.equal(session.questAction('claim', 'citadel-regent'), null)
  assert.equal(masteryDefence(14), 2)
  const capped = rules.decode(JSON.stringify({ ...champion(), xp: Number.MAX_SAFE_INTEGER })).game
  assert.equal(capped.level, levelCap)
  assert.equal(capped.hp, maxHp(levelCap))
  assert.equal(rules.decode(JSON.stringify({ ...game, level: 12 })), null)
  assert.equal(rules.decode(JSON.stringify({ ...champion(), level: 12, xp: 900 })), null)
})
