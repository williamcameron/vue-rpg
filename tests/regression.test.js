import { test } from 'node:test'
import assert from 'node:assert/strict'
import rules, { combatPreview, attackDamage, defence, maxHp, xpThreshold, levelLimit, potionHealing } from '../src/game.js'
import { createGameState } from '../src/gameState.js'
import { addItem, removeItem } from '../src/items.js'
import { craft, craftIssue, craftWarnings } from '../src/crafting.js'
import { questGuidance, travelRoute } from '../src/guidance.js'
import { atRegionGate, regionTileAt, regionRows, regionNames, villageNpcs, villageInn, onwardGate } from '../src/villageMap.js'
import { regionEncounters, enemyTypes } from '../src/enemies.js'
import { startExpedition } from '../src/expeditions.js'
import { questStatus } from '../src/quests.js'

const key = 'vue-rpg-save', backup = key + '-backup', recovery = key + '-recovery'
const fixture = (game = rules.fresh()) => {
  const data = new Map([[key, JSON.stringify(game)], [backup, JSON.stringify(rules.fresh())]])
  const writes = []
  const storage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => { writes.push(k); data.set(k, v) } }
  return { data, writes, storage, session: () => createGameState(() => storage) }
}

test('save imports reject coerced location IDs without prompting or replacing live/backup state', () => {
  const { data, writes, session } = fixture()
  const player = session(), before = player.exportSave(), original = [...data]
  for (const location of [['Cave'], ['Village'], ['Forest'], {}, null, 1, 'constructor', '__proto__']) {
    const raw = JSON.stringify({ ...rules.fresh(), location, position: { x: 2, y: 1 } })
    assert.equal(rules.decode(raw), null, JSON.stringify(location))
    assert.equal(player.importSave(raw, () => assert.fail('invalid import prompted')), false)
    assert.equal(player.exportSave(), before)
    assert.deepEqual([...data], original)
    assert.deepEqual(writes, [])
  }
})

test('v2 saves reject invalid terrain and mismatched active encounters; v1 migration normalises missing coordinates', () => {
  const fresh = rules.fresh()
  for (const state of [
    { location: 'Forest', position: { x: 0, y: 0 }, enemyId: 'wild-wolf', enemy: 9 },
    { location: 'Forest', position: { x: 2, y: 0 }, enemyId: 'goblin', enemy: 9 },
    { location: 'Forest', position: { x: 999, y: 999 } },
    { location: 'Village', position: { x: 2, y: 1 } },
    { location: 'Forest', position: { x: 0, y: 0 }, enemyId: 'stone-beetle', enemy: 6 },
  ]) assert.equal(rules.decode(JSON.stringify({ ...fresh, ...state })), null, JSON.stringify(state))
  const legacy = { version: 1, hp: 16, xp: 5, gold: 2, enemy: 6, location: 'Forest' }
  const migrated = rules.decode(JSON.stringify(legacy)).game
  assert.deepEqual(migrated.position, { x: 0, y: 0 })
  assert.equal(migrated.enemyId, 'goblin')
  assert.deepEqual(rules.decode(JSON.stringify(migrated)).game, migrated)
  assert.deepEqual(rules.decode(JSON.stringify({ ...legacy, enemy: 0, position: { x: 999, y: 999 } })).game.position, { x: 0, y: 0 })
  assert.equal(atRegionGate('Forest', { x: 999, y: 999 }), false)
})

test('stale walking steps are paused after a failed save, while manual play and retry remain available', () => {
  const { data, storage, session, writes } = fixture()
  const player = session(), write = storage.setItem
  storage.setItem = () => { throw Error('quota') }
  assert.equal(player.travelStep('right'), 'unsaved')
  const before = player.exportSave(), original = [...data]
  assert.equal(player.travelStep('down'), 'paused')
  assert.equal(player.exportSave(), before)
  assert.deepEqual([...data], original)
  assert.deepEqual(writes, [])
  assert.equal(player.move('down'), true)
  storage.setItem = write
  assert.equal(player.retrySave(), true)
  assert.equal(player.travelStep('down'), 'moved')
  assert.deepEqual(session().state.game.position, { x: 1, y: 2 })
})

test('malformed item, recipe, movement and tracked quest IDs are rejected without mutation', () => {
  const g = { ...rules.fresh(), position: { x: 6, y: 4 }, gold: 10, inventory: { ...rules.fresh().inventory, 'moss-gel': 2, 'wolf-pelt': 1 } }
  const initial = structuredClone(g)
  for (const id of [['healing-potion'], { toString: () => 'healing-potion' }, 1, null, 'constructor', '__proto__']) {
    assert.equal(addItem(g.inventory, id), false)
    assert.equal(removeItem(g.inventory, id), false)
  }
  for (const id of [['thorn-band'], { toString: () => 'thorn-band' }, 1, null, 'constructor', '__proto__']) {
    assert.equal(craftIssue(g, id), 'Unknown recipe.')
    assert.deepEqual(craftWarnings(g, id), [])
    assert.equal(craft(g, id), false)
  }
  for (const id of [['left'], { toString: () => 'left' }, 1, null, 'constructor', '__proto__']) assert.equal(rules.move(g, id), false)
  assert.deepEqual(g, initial)
  assert.equal(regionTileAt(['Village'], 0, 0), null)
  assert.equal(atRegionGate(['Village'], { x: 0, y: 0 }), false)
  assert.deepEqual(questGuidance(g, ['wolf-watch']), questGuidance(g))
  assert.equal(craft(g, 'thorn-band'), true)
})

const completed = (level = 10) => ({
  ...rules.fresh(), level, xp: 10 * level * (level - 1), hp: 18 + 2 * level,
  quests: {
    'forest-supplies': { progress: [1, 1, 1], claimed: true },
    'cave-champion': { progress: [1], claimed: true },
    'highland-patrol': { progress: [2, 1], claimed: true },
    'ironpeak-ore': { progress: [2, 2], claimed: true },
    'citadel-regent': { progress: [1], claimed: true }
  }
})
function place(game, enemyId) {
  const [region, sites] = Object.entries(regionEncounters).find(([, list]) => list.some(s => s.enemyId === enemyId))
  const { x, y } = sites.find(s => s.enemyId === enemyId)
  game.location = region
  game.position = { x, y }
  rules.explore(game)
}
function saved(player, session) {
  const state = JSON.parse(player.exportSave())
  assert.deepEqual(rules.decode(JSON.stringify(state))?.game, state)
  assert.deepEqual(JSON.parse(session().exportSave()), state)
  return state
}

test('each campaign enemy resumes only at its real encounter site, including the two unclaimed bosses', () => {
  for (const enemy of enemyTypes) {
    const g = completed()
    if (enemy.id === 'goblin-chieftain') {
      g.quests = { 'forest-supplies': g.quests['forest-supplies'], 'cave-champion': { progress: [0], claimed: false } }
    }
    if (enemy.id === 'citadel-regent') g.quests['citadel-regent'] = { progress: [0], claimed: false }
    place(g, enemy.id)
    assert.equal(g.enemyId, enemy.id)
    const { session } = fixture(g)
    const player = session()
    assert.deepEqual(saved(player, session), g)
    assert.equal(player.act('explore'), null)
    assert.match(player.act('flee'), /fled/)
    assert.equal(player.state.game.enemyId, null)
    assert.ok(player.act('explore'))
    assert.equal(player.state.game.enemy, enemy.maxHp)
    assert.equal(player.state.game.gold, g.gold)
    saved(player, session)
  }
})

// Expected arithmetic comes from the design and fixed build modifiers, not game.js or tactics.js helpers.
const patterns = {
  'wild-wolf': ['strike', 'heavy', 'recover'], 'stone-beetle': ['strike', 'guard', 'recover'],
  'goblin-guard': ['strike', 'guard', 'heavy', 'recover'], 'frost-wolf': ['heavy', 'recover', 'strike'],
  'rune-knight': ['guard', 'strike', 'recover'], 'void-mage': ['strike', 'heavy', 'guard', 'recover']
}
const styles = [
  [undefined, 0, 0, 8], ['vanguard', 2, -1, 8], ['warden', -1, 2, 8], ['wayfarer', -1, 0, 12]
]
const builds = [
  { level: 10, weapon: null, armour: null, shield: null, atk: 0, def: 0 },
  { level: 12, weapon: 'wooden-sword', armour: 'leather-armour', shield: 'iron-shield', atk: 1, def: 3 },
  { level: 15, weapon: 'eclipse-staff', armour: 'citadel-mail', shield: 'rune-shield', atk: 6, def: 9 }
]
test('independent combat matrix: all enemies, intents, styles, defence builds and HP/retaliation boundaries', () => {
  for (const enemy of enemyTypes) {
    const pattern = patterns[enemy.id] ?? [null]
    for (const [phase, intent] of pattern.entries()) for (const [style, bonusAtk, bonusDef, heal] of styles) for (const b of builds) {
      const maximum = 18 + 2 * b.level
      const base = 1 + b.level + b.atk + bonusAtk
      for (const enemyHp of new Set([enemy.maxHp, 1, Math.ceil(enemy.maxHp / 2) + 1, Math.floor(enemy.maxHp / 2), Math.max(1, Math.floor(enemy.maxHp / 2) - 1), Math.min(enemy.maxHp, base)])) {
        const counter = intent === 'recover' && pattern[(phase + pattern.length - 1) % pattern.length] === 'heavy'
        const strike = Math.max(1, base + (counter ? 2 : 0) + (intent === 'guard' ? -1 : intent === 'recover' ? 1 : 0) - (enemyHp > enemy.maxHp / 2 ? enemy.guard ?? 0 : 0))
        const hit = Math.min(enemyHp, strike), left = enemyHp - hit
        const retaliation = remaining => intent === 'recover' ? 0 : Math.max(1, enemy.damage + (remaining <= enemy.maxHp / 2 ? enemy.rageDamage ?? 0 : 0) - b.def - bonusDef) + (intent === 'heavy' ? 2 : 0)
        const damage = retaliation(enemyHp), afterAttack = left ? retaliation(left) : 0
        const defend = intent === 'heavy' ? Math.max(1, Math.floor(damage / 4)) : Math.ceil(damage / 2)
        for (const hp of new Set([1, Math.max(1, damage), Math.min(maximum, damage + 1), maximum - heal - 1, maximum - heal, maximum - heal + 1, maximum - 1, maximum])) {
          const g = { ...completed(b.level), location: 'Forest', hp, enemyId: enemy.id, enemy: enemyHp,
            equipment: { weapon: b.weapon, armour: b.armour, shield: b.shield, accessory: null } }
          if (style) g.style = style
          if (intent) g.tactics = { phase, counter }
          const potions = hp >= maximum - 1 ? 3 : hp === maximum - heal - 1 ? 0 : 1
          g.inventory['healing-potion'] = potions
          const expectedHP = Math.max(0, Math.min(maximum, hp + heal - damage))
          const label = `${enemy.id}/${style ?? 'balanced'}/L${b.level}/${intent}/HP${hp}/enemy${enemyHp}`
          const p = combatPreview(g)
          assert.deepEqual([p.attack, p.damage, p.defend, p.potion, p.potionHp], [hit, afterAttack, defend, damage, expectedHP], label)
          for (const action of ['attack', 'defend', 'potion']) {
            const next = structuredClone(g)
            const usable = hp < maximum && potions > 0 && expectedHP > hp
            rules[action](next)
            if (action === 'potion') {
              if (!usable) assert.deepEqual(next, g, label)
              else {
                assert.equal(next.hp, expectedHP, label)
                assert.equal(next.inventory['healing-potion'], potions - 1, label)
                assert.equal(next.enemy, enemyHp, label)
              }
              assert.equal(rules.canUsePotion(g), usable, label)
            } else if (action === 'attack' && !left) {
              assert.equal(next.enemy, 0, label)
              assert.equal(next.hp, hp, label)
              assert.equal(next.gold, enemy.rewards.gold, label)
              assert.equal(next.statistics.victories, 1, label)
              const once = structuredClone(next)
              rules.attack(next)
              assert.deepEqual(next, once, label)
            } else {
              const cost = action === 'attack' ? afterAttack : defend
              if (hp <= cost) {
                assert.equal(next.hp, maximum, label)
                assert.equal(next.location, 'Village', label)
                assert.equal(next.enemy, 0, label)
                assert.equal(next.statistics.defeats, 1, label)
                assert.equal(next.gold, 0, label)
                assert.equal(next.xp, g.xp, label)
              } else {
                assert.equal(next.hp, hp - cost, label)
                assert.equal(next.enemy, action === 'attack' ? left : enemyHp, label)
              }
            }
            if (intent && next.enemy && (action !== 'potion' || usable)) {
              assert.deepEqual(next.tactics, { phase: (phase + 1) % pattern.length, counter: action === 'defend' && intent === 'heavy' }, label)
            }
          }
        }
      }
    }
  }
})

test('XP threshold ±1 at every level and mastery claim/defence modifiers are exact, including retained damage', () => {
  for (let level = 2; level <= 15; level++) for (const delta of [-1, 0, 1]) {
    const threshold = 10 * level * (level - 1)
    const g = level <= 10 ? { ...rules.fresh(), hp: 19 } : { ...completed(), hp: 37 }
    g.xp = threshold + delta
    const decoded = rules.decode(JSON.stringify(g)).game
    const expected = Math.min(15, delta < 0 ? level - 1 : level)
    assert.equal(decoded.level, expected, `${level}/${delta}`)
    assert.equal(decoded.hp, 17 + 2 * expected)
    assert.deepEqual(rules.decode(JSON.stringify(decoded)).game, decoded)
  }
  for (let level = 11; level <= 15; level++) {
    const g = completed()
    g.quests['citadel-regent'].claimed = false
    g.xp = 10 * level * (level - 1)
    g.hp = 37
    g.position = { x: 2, y: 2 }
    const { session } = fixture(g), player = session()
    assert.equal(player.state.game.level, 10)
    assert.equal(levelLimit(player.state.game), 10)
    assert.match(player.questAction('claim', 'citadel-regent'), new RegExp('level ' + level))
    const state = saved(player, session)
    assert.equal(state.level, level)
    assert.equal(maxHp(level), 18 + 2 * level)
    assert.equal(state.hp, 17 + 2 * level)
    for (const [style, attack, armor, heal] of styles) {
      assert.equal(attackDamage(level, state.equipment, style), level + 2 + attack)
      assert.equal(defence(state.equipment, style, level), (level >= 12 ? 1 : 0) + (level >= 14 ? 1 : 0) + armor)
      assert.equal(potionHealing(style), heal)
    }
    assert.equal(player.questAction('claim', 'citadel-regent'), null)
  }
  for (let level = 11; level < 15; level++) {
    const g = completed(level)
    g.xp = xpThreshold(level + 1) - 5
    g.hp -= 4
    place(g, 'goblin')
    const { session } = fixture(g), player = session()
    assert.match(player.act('attack'), /Level up/)
    const state = saved(player, session)
    assert.equal(state.level, level + 1)
    assert.equal(state.hp, g.hp + 2)
  }
})

test('gauntlet final kill on turn 18 succeeds; turn 19 and no-benefit potions follow confirmation rules', () => {
  for (const turns of [17, 18]) {
    const g = completed(15)
    startExpedition(g, 'gauntlet')
    g.expeditions.run.turns = turns
    g.expeditions.run.progress = { 'citadel-hound': 0, 'rune-knight': 1, 'void-mage': 1 }
    place(g, 'citadel-hound')
    g.enemy = 1
    g.hp = 10
    const { session, writes } = fixture(g), player = session()
    // At high mastery defence (+2), hound retaliation is exactly 8: no healing.
    const before = player.exportSave()
    assert.equal(player.act('potion', () => assert.fail('no-benefit turn must not prompt')), null)
    assert.equal(player.exportSave(), before)
    assert.deepEqual(writes, [])
    if (turns === 18) {
      assert.equal(player.act('attack', () => false), null)
      assert.equal(player.exportSave(), before)
      assert.match(player.act('attack', () => true), /Expedition failed/)
      assert.equal(player.expeditionAction('claim'), null)
    } else {
      assert.match(player.act('attack', () => assert.fail('turn 18 must not prompt')), /Expedition complete/)
      assert.equal(player.state.game.expeditions.run.turns, 18)
      assert.match(player.expeditionAction('claim'), /80 gold/)
    }
    saved(player, session)
  }
})

function finishedRuin(branch, gold) {
  const g = completed(15)
  g.gold = gold
  g.location = 'Ruin'
  g.expeditions = { records: { ruins: { completions: 1, bestTurns: 8 } }, run: { id: 'ruins', status: 'complete', turns: 9, seed: 1, path: ['entry', branch, 'lore', 'hall', 'guardian'], cleared: true } }
  return g
}
test('ruin claim capacity, better/worse records, failed claims/abandon and stale saves are atomic', () => {
  for (const [branch, reward] of [['safe', 90], ['risk', 125]]) for (const delta of [-1, 0, 1]) {
    const g = finishedRuin(branch, Number.MAX_SAFE_INTEGER - reward + delta)
    const { session, storage, data, writes } = fixture(g), player = session()
    const before = player.exportSave()
    const write = storage.setItem
    storage.setItem = (k, v) => { if (k === key) throw Error('quota'); write(k, v) }
    assert.equal(player.expeditionAction('claim'), null)
    assert.equal(player.expeditionAction('abandon'), null)
    assert.equal(player.exportSave(), before)
    assert.equal(data.get(key), JSON.stringify(g))
    storage.setItem = write
    if (delta === 1) {
      const count = writes.length
      assert.equal(player.expeditionAction('claim'), null)
      assert.equal(writes.length, count)
      assert.equal(player.expeditionAction('abandon'), 'Expedition abandoned.')
      assert.equal(player.state.game.gold, g.gold)
    } else {
      assert.match(player.expeditionAction('claim'), new RegExp(reward + ' gold'))
      assert.equal(player.state.game.gold, Number.MAX_SAFE_INTEGER + delta)
      assert.equal(player.state.game.expeditions.records.ruins.bestTurns, 8)
      assert.equal(player.state.game.expeditions.records.ruins.completions, 2)
      assert.equal(player.expeditionAction('claim'), null)
      assert.equal(session().expeditionAction('claim'), null)
    }
    saved(player, session)
  }
  const g = finishedRuin('safe', 100)
  g.expeditions.run.turns = 6
  const { session, data } = fixture(g), player = session()
  const external = JSON.stringify({ ...g, gold: 101 })
  data.set(key, external)
  assert.equal(player.expeditionAction('claim'), null)
  assert.equal(player.expeditionAction('abandon'), null)
  assert.equal(data.get(key), external)
  assert.equal(player.state.game.expeditions.run.status, 'complete')
  const other = session()
  assert.match(other.expeditionAction('claim'), /90 gold/)
  assert.equal(other.state.game.expeditions.records.ruins.bestTurns, 6)
  saved(other, session)
})

function walkTo(player, session, point) {
  const path = travelRoute(player.state.game, { region: player.state.game.location, ...point })
  assert.ok(path, JSON.stringify(point))
  for (const step of path) {
    assert.equal(player.travelStep(step.direction), 'moved')
    assert.deepEqual(player.state.game.position, { x: step.x, y: step.y })
    assert.equal(player.state.game.enemy, 0)
    saved(player, session)
  }
}
function fightToVictory(player, session) {
  assert.match(player.act('explore'), /appeared/)
  saved(player, session)
  for (let i = 0; player.state.game.enemy && i < 30; i++) {
    assert.ok(player.act('attack'))
    saved(player, session)
  }
  assert.equal(player.state.game.enemy, 0)
}
test('selling or crafting needed materials redirects the guide; reacquisition, delivery and claim persist once', () => {
  for (const action of ['sell', 'craft']) {
    const game = { ...rules.fresh(), level: 3, xp: 60, hp: 24, gold: 20, position: { x: 6, y: 4 },
      inventory: { ...rules.fresh().inventory, 'moss-gel': 2, 'wolf-pelt': 1, 'iron-sword': 1 },
      quests: { 'forest-supplies': { progress: [1, 1, 0], claimed: false } } }
    const { session, writes } = fixture(game), player = session()
    assert.match(player.equip('weapon', 'iron-sword'), /Equipped/)
    if (action === 'craft') {
      assert.deepEqual(craftWarnings(player.state.game, 'thorn-band'), ['Moss gel'])
      assert.match(player.craft('thorn-band'), /Crafted/)
      assert.equal(player.craft('thorn-band'), null)
    } else {
      assert.match(player.trade('sell', 'moss-gel', 2), /Sold/)
      assert.equal(player.trade('sell', 'moss-gel'), null)
    }
    assert.equal(saved(player, session).inventory['moss-gel'], 0)
    const count = writes.length
    assert.equal(player.questAction('deliver', 'forest-supplies', 2), null)
    assert.equal(writes.length, count)
    assert.match(questGuidance(player.state.game).text, /Recover the required materials/)
    assert.ok(player.act('rest'))
    assert.equal(player.act('enterForest'), 'Entered Whispering Forest.')
    fightToVictory(player, session) // explicit encounter at entrance
    const guide = questGuidance(player.state.game)
    assert.equal(guide.marker.region, 'Forest')
    assert.match(guide.target, /Moss slime/)
    walkTo(player, session, guide.marker)
    fightToVictory(player, session)
    assert.equal(saved(player, session).inventory['moss-gel'], 1)
    player.act('rest')
    walkTo(player, session, villageNpcs.find(npc => npc.id === 'elder'))
    assert.equal(player.questAction('deliver', 'forest-supplies', 2), null, 'wrong NPC')
    walkTo(player, session, villageNpcs.find(npc => npc.id === 'merchant'))
    assert.match(player.questAction('deliver', 'forest-supplies', 2), /Delivered/)
    assert.equal(player.state.game.inventory['moss-gel'], 0)
    assert.equal(player.questAction('deliver', 'forest-supplies', 2), null)
    walkTo(player, session, villageNpcs.find(npc => npc.id === 'elder'))
    const gold = player.state.game.gold
    assert.match(player.questAction('claim', 'forest-supplies'), /claimed/)
    assert.equal(saved(player, session).gold, gold + 6)
    assert.equal(session().questAction('claim', 'forest-supplies'), null)
    assert.equal(questStatus(player.state.game, 'forest-supplies'), 'Claimed')
    assert.equal(player.reset(), true)
    assert.deepEqual(saved(player, session), rules.fresh())
  }
})

test('quest reward cap and exact/insufficient craft cost preserve unrelated inventory, gold and save bytes', () => {
  for (const delta of [-1, 0, 1]) {
    const g = { ...rules.fresh(), position: { x: 2, y: 2 }, gold: Number.MAX_SAFE_INTEGER - 6 + delta,
      quests: { 'forest-supplies': { progress: [1, 1, 1], claimed: false } } }
    const { session, writes } = fixture(g), player = session()
    if (delta > 0) {
      const before = player.exportSave()
      assert.equal(player.questAction('claim', 'forest-supplies'), null)
      assert.equal(player.exportSave(), before)
      assert.deepEqual(writes, [])
    } else {
      assert.ok(player.questAction('claim', 'forest-supplies'))
      assert.equal(saved(player, session).gold, Number.MAX_SAFE_INTEGER + delta)
    }
  }
  for (const [gold, moss, wolf, valid] of [[7, 2, 1, false], [8, 1, 1, false], [8, 2, 0, false], [8, 2, 1, true]]) {
    const g = { ...rules.fresh(), position: { x: 6, y: 4 }, gold,
      inventory: { ...rules.fresh().inventory, 'moss-gel': moss, 'wolf-pelt': wolf } }
    const { session, writes } = fixture(g), player = session()
    const before = player.exportSave()
    if (valid) {
      assert.ok(player.craft('thorn-band'))
      const next = saved(player, session)
      assert.equal(next.gold, 0)
      assert.equal(next.inventory['moss-gel'], 0)
      assert.equal(next.inventory['wolf-pelt'], 0)
    } else {
      assert.equal(player.craft('thorn-band'), null)
      assert.equal(player.exportSave(), before)
      assert.deepEqual(writes, [])
    }
  }
})

test('value-bearing manual actions survive backup/primary/recovery write faults in memory and retry once', () => {
  const potion = { ...rules.fresh(), hp: 19 }
  const victory = rules.fresh()
  rules.enterForest(victory); rules.explore(victory); victory.enemy = 1
  const claim = { ...rules.fresh(), position: { x: 2, y: 2 }, quests: { 'forest-supplies': { progress: [1, 1, 1], claimed: false } } }
  const merchant = { ...rules.fresh(), gold: 4, position: { x: 6, y: 4 } }
  const cases = [
    [potion, p => p.act('potion')], [victory, p => p.act('attack')], [claim, p => p.questAction('claim', 'forest-supplies')],
    [merchant, p => p.trade('buy', 'healing-potion')]
  ]
  for (const [g, play] of cases) for (const failedKey of [key, backup, recovery]) {
    const { session, data, storage, writes } = fixture(g)
    if (failedKey === recovery) {
      data.set(key, 'corrupted original')
      data.set(backup, JSON.stringify(g))
    }
    const original = data.get(key), player = session()
    const write = storage.setItem
    storage.setItem = (k, v) => { if (k === failedKey) throw Error('quota'); write(k, v) }
    assert.ok(play(player))
    assert.match(player.state.saveWarning, /storage/)
    assert.equal(data.get(key), original)
    const inMemory = player.exportSave()
    assert.notDeepEqual(JSON.parse(inMemory), g)
    const count = writes.length
    assert.equal(player.travelStep('right'), 'paused')
    assert.equal(player.exportSave(), inMemory)
    assert.equal(writes.length, count)
    storage.setItem = write
    assert.equal(player.retrySave(), true)
    assert.equal(player.exportSave(), inMemory)
    saved(player, session)
    if (failedKey === recovery) assert.equal(data.get(recovery), original)
    assert.equal(player.retrySave(), false, 'retry must not replay action')
  }
  for (const [g, play] of cases) {
    const { session, data, writes } = fixture(g), player = session()
    const external = JSON.stringify({ ...g, gold: g.gold + 1 })
    data.set(key, external)
    assert.ok(play(player))
    const inMemory = player.exportSave()
    assert.match(player.state.saveWarning, /changed elsewhere/)
    assert.equal(player.travelStep('right'), 'paused')
    assert.equal(player.retrySave(), false)
    assert.equal(player.exportSave(), inMemory)
    assert.equal(data.get(key), external)
    assert.deepEqual(writes, [])
  }
})

test('routes across all five regions follow real legal steps without implicit encounters, NPC interactions or gate entry', () => {
  for (const [region, rows] of Object.entries(regionRows)) {
    const points = rows.flatMap((row, y) => [...row].flatMap((_, x) => regionTileAt(region, x, y)?.walkable ? [{ x, y }] : []))
    const starts = [points[0], points.at(-1)]
    const targets = region === 'Village' ? [...points, ...villageNpcs, villageInn] : points
    for (const position of starts) for (const target of targets) {
      const g = { ...completed(), location: region, position: { ...position } }
      const before = structuredClone(g)
      const path = travelRoute(g, { ...target, region })
      assert.ok(path, `${region}: ${JSON.stringify(target)}`)
      assert.deepEqual(g, before, 'preview must be read only')
      for (const step of path) {
        assert.equal(rules.move(g, step.direction), true)
        assert.deepEqual(g.position, { x: step.x, y: step.y })
        assert.ok(regionTileAt(region, step.x, step.y).walkable)
        assert.equal(g.enemy, 0)
        assert.equal(g.location, region)
      }
      const distance = Math.abs(g.position.x - target.x) + Math.abs(g.position.y - target.y)
      assert.equal(distance, target.id || target === villageInn ? 1 : 0)
    }
    assert.equal(travelRoute({ ...completed(), location: region }, { region, x: -1, y: 0 }), null)
  }
  for (const region of ['Forest', 'Cave', 'Ironpeak']) {
    const gate = onwardGate(region)
    const g = { ...rules.fresh(), location: region, position: { x: 0, y: 0 } }
    assert.equal(travelRoute(g, { ...gate, region }), null)
    const unlocked = { ...completed(), location: region, position: { x: 0, y: 0 } }
    const path = travelRoute(unlocked, { ...gate, region })
    assert.ok(path.length)
    for (const step of path) assert.ok(rules.move(unlocked, step.direction))
    assert.equal(unlocked.location, region)
    const action = { Forest: 'enterCave', Cave: 'enterIronpeak', Ironpeak: 'enterCitadel' }[region]
    rules[action](unlocked)
    assert.equal(regionNames[unlocked.location], gate.name)
  }
})
