import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGameState } from '../src/gameState.js'
import rules from '../src/game.js'

const key = 'vue-rpg-save'
const backupKey = key + '-backup'
const recoveryKey = key + '-recovery'
const fixture = entries => {
  const data = new Map(entries)
  const writes = []
  const storage = {
    getItem(key) { return data.get(key) ?? null },
    setItem(key, value) { writes.push(key); data.set(key, value) }
  }
  return { data, writes, storage }
}

test('only meaningful actions write and preserve the previous save', () => {
  const { data, writes, storage } = fixture([])
  const session = createGameState(() => storage)
  session.act('attack')
  session.act('rest')
  assert.equal(writes.length, 0)
  session.act('explore')
  const first = data.get(key)
  assert.equal(JSON.parse(first).version, 2)
  session.act('explore')
  assert.equal(writes.length, 1)
  session.act('attack')
  assert.equal(data.get(backupKey), first)
  assert.equal(JSON.parse(data.get(key)).hp, 18)
})

test('corrupt primary recovers a valid backup and preserves original bytes before writing', () => {
  const original = '{not json'
  const previous = JSON.stringify({...rules.fresh(), gold: 21})
  const { data, writes, storage } = fixture([[key, original], [backupKey, previous]])
  const session = createGameState(() => storage)
  assert.equal(session.state.game.gold, 21)
  assert.match(session.state.saveStatus, /Recovered/)
  assert.equal(writes.length, 0)
  session.act('explore')
  assert.deepEqual(writes, [recoveryKey, key])
  assert.equal(data.get(recoveryKey), original)
  assert.equal(data.get(backupKey), previous)
  assert.equal(JSON.parse(data.get(key)).gold, 21)
  assert.match(session.state.saveStatus, /preserved/)
})

test('unsupported save remains untouched if recovery storage is full or already occupied', () => {
  const original = JSON.stringify({version: 99, future: 'data'})
  const { data, storage } = fixture([[key, original], [recoveryKey, 'earlier corrupt save']])
  const session = createGameState(() => storage)
  session.act('explore')
  assert.equal(data.get(key), original)
  assert.equal(data.get(recoveryKey), 'earlier corrupt save')
  assert.match(session.state.saveStatus, /left intact/)
  data.delete(recoveryKey)
  storage.setItem = () => { throw Error('quota') }
  session.act('attack')
  assert.equal(data.get(key), original)
  assert.match(session.state.saveStatus, /Unable to save/)
})

test('concurrent primary changes are not overwritten; confirmed reset replaces the backup', () => {
  const old = JSON.stringify({...rules.fresh(), gold: 15})
  const { data, storage } = fixture([[key, old], [backupKey, old]])
  const session = createGameState(() => storage)
  const external = JSON.stringify({...rules.fresh(), gold: 33})
  data.set(key, external)
  session.act('explore')
  assert.equal(data.get(key), external)
  assert.match(session.state.saveStatus, /changed elsewhere/)
  const reloaded = createGameState(() => storage)
  reloaded.reset()
  assert.equal(JSON.parse(data.get(key)).gold, 0)
  assert.equal(data.get(backupKey), data.get(key))
})
