const { test } = require('node:test')
const assert = require('node:assert/strict')
const Vue = require('vue')
const VueRouter = require('vue-router')
const Vuex = require('vuex')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const compiler = require('vue-template-compiler')

function loadModule(file, imports) {
  const source = fs.readFileSync(path.join(__dirname, '../src', file), 'utf8')
  const transformed = require('@babel/core').transformSync(source, {
    babelrc: false,
    configFile: false,
    plugins: ['@babel/plugin-transform-modules-commonjs']
  }).code
  const module = { exports: {} }
  vm.runInNewContext(transformed, {
    module, exports: module.exports,
    require: name => {
      if (Object.hasOwn(imports, name)) return imports[name]
      throw new Error('Unexpected import: ' + name)
    }
  })
  return module.exports.default
}

test('router resolves Home and About without a browser', () => {
  const home = { render: h => h('div') }
  const router = loadModule('router.js', { vue: Vue, 'vue-router': VueRouter, './views/Home.vue': home })
  assert.equal(router.match('/').name, 'home')
  assert.equal(router.match('/').matched[0].components.default, home)
  assert.equal(router.match('/about').name, 'about')
  assert.equal(typeof router.match('/about').matched[0].components.default, 'function')
})

test('Vuex store initializes with its expected state', () => {
  const store = loadModule('store.js', { vue: Vue, vuex: Vuex })
  assert.equal(Object.keys(store.state).length, 0)
})

test('application templates compile without errors', () => {
  for (const file of ['App.vue', 'views/Home.vue', 'views/About.vue', 'components/HelloWorld.vue']) {
    const source = fs.readFileSync(path.join(__dirname, '../src', file), 'utf8')
    const template = compiler.parseComponent(source).template
    assert.ok(template, file)
    assert.deepEqual(compiler.compile(template.content).errors, [], file)
  }
})
