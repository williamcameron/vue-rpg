import { test } from 'node:test'
import assert from 'node:assert/strict'
import rules from '../src/game.js'
import { villageRows, villageTiles, villageDisplayPosition } from '../src/villageMap.js'

test('village layout is rectangular, has known terrain and a walkable spawn', () => {
  assert.equal(villageRows.length, 6)
  assert.ok(villageRows.every(row => row.length === 9))
  assert.ok(villageRows.every(row => [...row].every(tile => Object.hasOwn(villageTiles, tile))))
  assert.equal(villageTiles[villageRows[0][0]].walkable, true)
  assert.ok(Object.values(villageTiles).some(tile => tile.kind === 'building' && !tile.walkable))
  const start = rules.fresh().position
  assert.equal(villageDisplayPosition(start), start)
})

test('map follows valid saved coordinates and safely displays the entrance for blocked or out-of-range positions', () => {
  const path = { x: 8, y: 2 }
  assert.equal(villageDisplayPosition(path), path)
  for (const position of [{x: 2, y: 1}, {x: 99, y: 99}, {x: -1, y: 0}, null]) {
    const before = JSON.stringify(position)
    assert.deepEqual(villageDisplayPosition(position), {x: 0, y: 0})
    assert.equal(JSON.stringify(position), before)
  }
})
