import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createMemoryHistory, createRouter } from 'vue-router'
import { compileTemplate, parse } from 'vue/compiler-sfc'
import { reactive } from 'vue'
import routes from '../src/router.js'
import rules from '../src/game.js'

test('router resolves Home and About without a browser', () => {
  const router = createRouter({ history: createMemoryHistory(), routes })
  for (const [path, name] of [['/', 'home'], ['/about', 'about']]) {
    const route = router.resolve(path)
    assert.equal(route.name, name)
    assert.equal(typeof route.matched[0].components.default, 'function')
  }
})

test('Vue reactive game state retains the version 1 save format', () => {
  const original = '{"version":1,"hp":16,"gold":3,"xp":5,"enemy":0,"location":"Forest"}'
  const game = reactive(rules.load(original))
  assert.deepEqual(JSON.parse(JSON.stringify(game)), JSON.parse(original))
  rules.explore(game)
  rules.attack(game)
  assert.equal(game.hp, 14)
  assert.equal(game.enemy, 6)
  assert.equal(rules.load(JSON.stringify(game)).enemy, 6)
})

test('application templates compile without errors', () => {
  for (const file of ['App.vue', 'views/Home.vue', 'views/About.vue', 'components/HelloWorld.vue']) {
    const source = readFileSync(new URL('../src/' + file, import.meta.url), 'utf8')
    const { descriptor, errors } = parse(source, { filename: file })
    assert.deepEqual(errors, [], file)
    assert.ok(descriptor.template, file)
    assert.deepEqual(compileTemplate({ source: descriptor.template.content, filename: file, id: file }).errors, [], file)
  }
})
