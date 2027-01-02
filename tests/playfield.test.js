import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import rules from '../src/game.js'
import { startExpedition } from '../src/expeditions.js'
import { travelRoute } from '../src/guidance.js'

test('rendered combat eligibility, focus recovery, cancelled forfeiture and interrupted walking use real Home decisions', async () => {
  const data = new Map()
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) }
  const oldWindow = globalThis.window, oldDocument = globalThis.document
  globalThis.window = { localStorage: storage, confirm: () => true }
  globalThis.document = { activeElement: null }
  let context
  const server = await createServer({ server: { middlewareMode: true, watch: null, hmr: false }, appType: 'custom', logLevel: 'error' })
  try {
    const { default: Home } = await server.ssrLoadModule('/src/views/Home.vue')
    const { gameState } = await server.ssrLoadModule('/src/gameState.js')
    const hero = { ...rules.fresh(), level: 15, xp: 2100, hp: 47,
      quests: { 'forest-supplies': { progress: [1, 1, 1], claimed: true }, 'cave-champion': { progress: [1], claimed: true },
        'highland-patrol': { progress: [2, 1], claimed: true }, 'ironpeak-ore': { progress: [2, 2], claimed: true },
        'citadel-regent': { progress: [1], claimed: true } },
      location: 'Ironpeak', position: { x: 7, y: 5 }, enemyId: 'crag-troll', enemy: 52,
      inventory: { ...rules.fresh().inventory, 'citadel-mail': 1, 'rune-shield': 1, 'healing-potion': 2 },
      equipment: { ...rules.fresh().equipment, armour: 'citadel-mail', shield: 'rune-shield' }
    }
    const load = game => assert.equal(gameState.importSave(JSON.stringify(game), () => true), true)
    const html = () => renderToString(createSSRApp(Home))
    const potionButton = rendered => {
      const match = rendered.match(/<button\b[^>]*>Use healing potion \(\d+\)<\/button>/)
      assert.ok(match, 'combat potion button is present')
      return match[0]
    }
    load(hero)
    let rendered = await html()
    assert.match(rendered, /\+1 HP net \(1 damage\)/)
    assert.doesNotMatch(potionButton(rendered), /disabled/)
    const focused = [], messages = []
    context = {
      get session() { return gameState.state }, get game() { return this.session.game },
      get activeEnemy() { return !!this.game.enemy }, get canUsePotion() { return rules.canUsePotion(this.game) },
      get inRuin() { return this.game.location === 'Ruin' }, get finalBossDefeated() { return true },
      get travelPath() { return travelRoute(this.game, this.destination) },
      destination: null, walking: false, walkTimer: null, combatAnimationKey: 0, preferences: { sound: false },
      $refs: { attackButton: { focus: () => focused.push('attack') }, ruinHeading: { focus: () => focused.push('ruin') },
        movement: { focus: () => focused.push('movement'), contains: () => false } },
      $nextTick: cb => cb(), record: message => messages.push(message)
    }
    for (const name of ['focusPlayfield', 'stopWalk', 'cancelWalk', 'startWalk', 'walkStep']) context[name] = Home.methods[name].bind(context)
    Home.methods.act.call(context, 'potion')
    assert.equal(gameState.state.game.hp, 48)
    assert.deepEqual(focused, ['attack'], 'disabled potion restores keyboard focus to attack')
    rendered = await html()
    assert.match(potionButton(rendered), /disabled/)
    assert.match(rendered, /already at full health/)
    assert.match(messages.at(-1), /recovered 1 health/)

    load({ ...hero, style: 'vanguard', equipment: rules.fresh().equipment })
    rendered = await html()
    assert.match(rendered, /no net healing this turn/)
    assert.match(potionButton(rendered), /disabled/)
    load({ ...hero, inventory: { ...hero.inventory, 'healing-potion': 0 } })
    rendered = await html()
    assert.match(potionButton(rendered), /disabled/)
    assert.match(rendered, /none available/)

    const purity = { ...hero, location: 'Village', position: { x: 0, y: 0 }, enemy: 0, enemyId: null }
    assert.equal(startExpedition(purity, 'purity'), true)
    Object.assign(purity, { location: hero.location, position: hero.position, enemyId: hero.enemyId, enemy: hero.enemy })
    load(purity)
    let confirmations = 0
    globalThis.window.confirm = () => { confirmations++; return false }
    const before = gameState.exportSave()
    Home.methods.act.call(context, 'potion')
    assert.equal(confirmations, 1)
    assert.equal(gameState.exportSave(), before)
    assert.match(potionButton(await html()), /Use healing potion \(2\)/)

    load(rules.fresh())
    context.destination = { region: 'Village', x: 1, y: 2, name: 'Path' }
    const first = context.travelPath[0]
    context.startWalk()
    assert.equal(context.walking, true)
    assert.deepEqual(gameState.state.game.position, { x: first.x, y: first.y })
    context.cancelWalk()
    assert.equal(context.walkTimer, null)
    const cancelled = gameState.exportSave()
    context.walkStep() // stale callback after cancellation
    assert.equal(gameState.exportSave(), cancelled)

    context.destination = { region: 'Village', x: 1, y: 2, name: 'Path' }
    const second = context.travelPath[0]
    context.startWalk()
    assert.equal(context.walking, true)
    assert.deepEqual(gameState.state.game.position, { x: second.x, y: second.y })
    const write = storage.setItem
    storage.setItem = () => { throw Error('quota') }
    assert.match(gameState.equip('weapon', null), /Unequipped/)
    assert.ok(gameState.state.saveWarning)
    const warningState = gameState.exportSave()
    context.walkStep()
    assert.equal(context.walking, false)
    assert.equal(context.walkTimer, null)
    assert.match(context.movementStatus, /Retry saving/)
    assert.equal(gameState.exportSave(), warningState)
    storage.setItem = write
    assert.equal(gameState.retrySave(), true)
    context.destination = { region: 'Village', x: 1, y: 2, name: 'Path' }
    context.startWalk()
    assert.equal(context.walking, false)
    assert.match(context.movementStatus, /Arrived/)
    assert.deepEqual(gameState.state.game.position, { x: 1, y: 2 })

    context.focusPlayfield()
    assert.equal(focused.at(-1), 'movement')
    const ruin = { ...hero, location: 'Village', position: { x: 0, y: 0 }, enemyId: null, enemy: 0 }
    startExpedition(ruin, 'ruins', 0)
    load(ruin)
    context.focusPlayfield()
    assert.equal(focused.at(-1), 'ruin')
  } finally {
    clearTimeout(context?.walkTimer)
    await server.close()
    if (oldWindow === undefined) delete globalThis.window
    else globalThis.window = oldWindow
    if (oldDocument === undefined) delete globalThis.document
    else globalThis.document = oldDocument
  }
})
