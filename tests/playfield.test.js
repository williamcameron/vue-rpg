import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import rules from '../src/game.js'
import { startExpedition } from '../src/expeditions.js'
import { travelRoute } from '../src/guidance.js'

test('rendered combat outcomes, objective walking, quest tracking and focus use real Home decisions', async () => {
  const data = new Map()
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) }
  const oldWindow = globalThis.window, oldDocument = globalThis.document
  globalThis.window = { localStorage: storage, confirm: () => true }
  globalThis.document = { activeElement: null }
  let context, navigation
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
    const html = async () => (await renderToString(createSSRApp(Home))).replace(/<!--[^]*?-->/g, '')
    const potionButton = rendered => {
      const match = rendered.match(/<button\b[^>]*>\s*<span\b[^>]*>Use healing potion \(\d+\)<\/span>[\s\S]*?<\/button>/)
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

    load({ ...hero, enemy: 1 })
    rendered = await html()
    assert.match(rendered, /1 damage · Finishing blow, no retaliation/)
    const wolf = { ...rules.fresh(), hp: 3, location: 'Forest', position: { x: 5, y: 2 }, enemy: 9, enemyId: 'wild-wolf', tactics: { phase: 1, counter: false } }
    load(wolf)
    rendered = await html()
    assert.match(rendered, /Take 5 damage · Lethal/)
    assert.match(rendered, /Take 1 damage · Prepare counter/)
    load({ ...wolf, hp: 1 })
    assert.match(await html(), /Take 1 damage · Lethal/)
    load({ ...wolf, tactics: { phase: 2, counter: false } })
    assert.match(await html(), /Take 0 damage/)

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

    load(rules.fresh())
    navigation = { ...Home.data(), $nextTick: cb => cb(), $refs: {
      movement: { focus: () => focused.push('movement'), contains: () => false },
      map: { focusWalk: () => focused.push('walk confirmation') },
      guideVisibility: { focus: () => focused.push('guide') }
    } }
    for (const [name, computed] of Object.entries(Home.computed)) Object.defineProperty(navigation, name, { get: () => computed.call(navigation) })
    for (const [name, method] of Object.entries(Home.methods)) navigation[name] = method.bind(navigation)
    rendered = await html()
    assert.match(rendered, /Enter Whispering Forest/)
    assert.doesNotMatch(rendered, /Encounter Goblin/)
    assert.match(rendered, /<option value="5,1"[^>]*>Oakwood Inn \(5, 1\)<\/option>/)
    for (const [direction, arrow] of Object.entries({ up: '↑', down: '↓', left: '←', right: '→' })) {
      assert.match(rendered, new RegExp('aria-label="Move ' + direction + '"[^>]*><span[^>]*aria-hidden="true"[^>]*>' + arrow))
    }
    assert.match(rendered, /Walk to objective · 2 steps/)
    const initial = gameState.exportSave()
    navigation.previewObjective()
    assert.equal(focused.at(-1), 'walk confirmation')
    assert.equal(navigation.destination.name, 'Elder Mira')
    assert.equal(gameState.exportSave(), initial, 'shortcut previews only')
    navigation.cancelWalk()
    assert.equal(navigation.destination, null)
    assert.equal(gameState.exportSave(), initial)
    navigation.previewObjective()
    const step = navigation.travelPath[0]
    navigation.startWalk()
    assert.equal(navigation.walking, true)
    const opposite = { up: 'down', down: 'up', left: 'right', right: 'left' }[step.direction]
    navigation.move(opposite)
    assert.equal(navigation.walking, false, 'manual pad input cancels automatic walking')
    assert.equal(navigation.walkTimer, null)
    assert.deepEqual(gameState.state.game.position, { x: 0, y: 0 })
    const stopped = gameState.exportSave()
    navigation.walkStep()
    assert.equal(gameState.exportSave(), stopped, 'stale step cannot move after manual input')
    navigation.previewObjective()
    navigation.startWalk()
    clearTimeout(navigation.walkTimer)
    navigation.walkStep()
    assert.equal(navigation.walking, false)
    assert.equal(gameState.state.game.enemy, 0)
    assert.deepEqual(gameState.state.game.quests, {})
    assert.equal(navigation.talkingTo, null)
    assert.doesNotMatch(await html(), /Walk to objective ·/)
    assert.equal(navigation.objectiveWalk.length, 0)

    navigation.toggleTrackedQuest('wolf-watch')
    assert.equal(navigation.trackedQuest, 'wolf-watch')
    assert.match(await html(), /aria-pressed="true" aria-label="Stop tracking Wolf watch"/)
    navigation.toggleTrackedQuest('beetle-shell')
    assert.equal(navigation.trackedQuest, 'beetle-shell')
    navigation.trackQuest('citadel-regent')
    assert.equal(navigation.trackedQuest, 'beetle-shell', 'locked quest cannot be tracked')
    navigation.toggleGuide()
    assert.equal(navigation.guidance, null)
    assert.match(await html(), /Journey guide is hidden/)
    navigation.showTrackedGuide()
    assert.equal(focused.at(-1), 'guide')
    assert.ok(navigation.guidance)
    navigation.toggleTrackedQuest('beetle-shell')
    assert.equal(navigation.trackedQuest, '')

    load({ ...rules.fresh(), position: { x: 2, y: 2 }, quests: { 'wolf-watch': { progress: [2], claimed: false } } })
    navigation.toggleTrackedQuest('wolf-watch')
    navigation.questAction('claim', 'wolf-watch')
    assert.equal(navigation.trackedQuest, '')
    assert.equal(navigation.preferences.trackedQuest, '')
    assert.doesNotMatch(await html(), /aria-label="Track Wolf watch"/)

    load(rules.fresh())
    storage.setItem = () => { throw Error('quota') }
    gameState.equip('weapon', null)
    assert.ok(gameState.state.saveWarning)
    const unsaved = gameState.exportSave()
    navigation.previewObjective()
    assert.equal(navigation.destination, null)
    assert.equal(gameState.exportSave(), unsaved)
    assert.match(await html(), /<button[^>]*disabled[^>]*>Walk to objective · 2 steps/)
    storage.setItem = write
    assert.equal(gameState.retrySave(), true)
    navigation.act('enterForest')
    assert.equal(gameState.state.game.location, 'Forest')
    assert.equal(gameState.state.game.enemy, 0)
    assert.equal(focused.at(-1), 'movement')
    rendered = await html()
    assert.match(rendered, /Encounter Goblin/)
    assert.doesNotMatch(rendered, />Enter Whispering Forest<\/button>/)
  } finally {
    clearTimeout(context?.walkTimer)
    clearTimeout(navigation?.walkTimer)
    await server.close()
    if (oldWindow === undefined) delete globalThis.window
    else globalThis.window = oldWindow
    if (oldDocument === undefined) delete globalThis.document
    else globalThis.document = oldDocument
  }
})
