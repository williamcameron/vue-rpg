import { test } from 'node:test'
import assert from 'node:assert/strict'
import rules from '../src/game.js'
import { villageRows, villageTiles, villageTileAt, villageDisplayPosition, villageNpcs, canTalkToNpc, villageDialogue, forestRows, regionTileAt, regionDisplayPosition, atRegionGate, movementDirection, onwardGate, caveEntrance, ironpeakEntrance, citadelEntrance } from '../src/villageMap.js'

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
  for (const position of [{x: 2, y: 1}, {x: 99, y: 99}, {x: -1, y: 0}, {x: '1', y: 0}, {x: 0.5, y: 0}, null]) {
    const before = JSON.stringify(position)
    assert.deepEqual(villageDisplayPosition(position), {x: 0, y: 0})
    assert.equal(JSON.stringify(position), before)
  }
})

test('tile lookup rejects invalid or out-of-bounds coordinates', () => {
  for (const [x, y] of [[-1, 0], [0, -1], [9, 2], [3, 6], [0.5, 0], ['0', 0], [NaN, 0], [Infinity, 0]]) {
    assert.equal(villageTileAt(x, y), null)
  }
  assert.equal(villageTileAt(8, 2).label, 'Path')
  assert.equal(villageTileAt(3, 3).walkable, false)
})

test('every cardinal step from every walkable village tile stays within bounds and avoids obstacles', () => {
  const offsets = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }
  const blocked = new Set()
  for (let y = 0; y < villageRows.length; y++) {
    for (let x = 0; x < villageRows[y].length; x++) {
      if (!villageTiles[villageRows[y][x]].walkable) continue
      for (const [direction, [dx, dy]] of Object.entries(offsets)) {
        const game = rules.fresh()
        game.position = { x, y }
        const target = villageRows[y + dy]?.[x + dx]
        const canWalk = villageTiles[target]?.walkable === true
        assert.equal(rules.move(game, direction), canWalk, `${x},${y} ${direction}`)
        assert.deepEqual(game.position, canWalk ? {x: x + dx, y: y + dy} : {x, y})
        if (!canWalk) blocked.add(target ?? 'boundary')
      }
    }
  }
  for (const tile of ['t', 'c', 'i', 'w', 's', 'boundary']) assert.ok(blocked.has(tile), tile)
})

test('villagers have marked, reachable sites and dialogue only from cardinally adjacent tiles', () => {
  const game = rules.fresh()
  for (const npc of villageNpcs) {
    assert.equal(villageTileAt(npc.x, npc.y).kind, 'building')
    let reachable = 0
    for (let y = 0; y < villageRows.length; y++) {
      for (let x = 0; x < villageRows[y].length; x++) {
        if (!villageTileAt(x, y).walkable) continue
        game.position = { x, y }
        const adjacent = Math.abs(npc.x - x) + Math.abs(npc.y - y) === 1
        assert.equal(canTalkToNpc(game, npc), adjacent)
        const before = JSON.stringify(game)
        assert.equal(villageDialogue(game, npc.id), adjacent ? npc.name + ': ' + npc.dialogue : null)
        assert.equal(JSON.stringify(game), before)
        if (adjacent) reachable++
      }
    }
    assert.ok(reachable > 0, npc.name)
  }
})

test('dialogue rejects unknown NPCs, combat, defeat and other regions', () => {
  const game = rules.fresh()
  game.position = { x: 1, y: 1 }
  assert.ok(villageDialogue(game, 'elder'))
  assert.equal(villageDialogue(game, 'unknown'), null)
  game.hp = 0
  assert.equal(villageDialogue(game, 'elder'), null)
  game.hp = 20
  game.enemy = 9
  assert.equal(villageDialogue(game, 'elder'), null)
  game.enemy = 0
  game.location = 'Forest'
  assert.equal(villageDialogue(game, 'elder'), null)
})

test('forest layout is rectangular and reachable from the gate; movement respects every obstacle and edge', () => {
  const offsets = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }
  const visited = new Set()
  const queue = [{x: 0, y: 0}]
  while (queue.length) {
    const {x, y} = queue.pop()
    const key = x + ',' + y
    if (visited.has(key)) continue
    visited.add(key)
    for (const [direction, [dx, dy]] of Object.entries(offsets)) {
      const game = {...rules.fresh(), location: 'Forest', position: {x, y}}
      const next = {x: x + dx, y: y + dy}
      const walkable = villageTiles[forestRows[next.y]?.[next.x]]?.walkable === true
      assert.equal(rules.move(game, direction), walkable)
      assert.deepEqual(game.position, walkable ? next : {x, y})
      if (walkable) queue.push(next)
    }
  }
  assert.ok(forestRows.every(row => row.length === forestRows[0].length))
  assert.equal(visited.size, forestRows.join('').split('').filter(tile => villageTiles[tile].walkable).length)
  assert.equal(regionTileAt('Forest', 2, 0).walkable, false)
  assert.equal(regionTileAt('unknown', 0, 0), null)
  assert.deepEqual(regionDisplayPosition('Forest', {x: 2, y: 0}), {x: 0, y: 0})
  assert.equal(atRegionGate('Forest', {x: 0, y: 0}), true)
  assert.equal(atRegionGate('Forest', {x: 1, y: 0}), false)
  assert.equal(atRegionGate('unknown', {x: 0, y: 0}), false)
})

test('movement keys support both arrow keys and WASD without capturing native activation or modified shortcuts', () => {
  for (const [key, expected] of Object.entries({ ArrowUp: 'up', W: 'up', ArrowDown: 'down', s: 'down', ArrowLeft: 'left', A: 'left', ArrowRight: 'right', d: 'right' })) {
    assert.equal(movementDirection({ key }), expected)
  }
  for (const key of ['Tab', 'Enter', ' ', 'Escape', 'q', 'constructor']) assert.equal(movementDirection({ key }), null)
  for (const modifier of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey']) assert.equal(movementDirection({ key: 'w', [modifier]: true }), null)
})


test('onward gate map metadata reflects only its own region unlock and leaves return gates unaffected', () => {
  const cases = [
    ['Forest', caveEntrance, 'Goblin Cave', 'caveUnlocked'],
    ['Cave', ironpeakEntrance, 'Ironpeak Pass', 'ironpeakUnlocked'],
    ['Ironpeak', citadelEntrance, 'Dark Citadel', 'citadelUnlocked']
  ]
  for (const [region, position, name, key] of cases) {
    const flags = { caveUnlocked: true, ironpeakUnlocked: true, citadelUnlocked: true, [key]: false }
    assert.deepEqual(onwardGate(region, flags), { ...position, name, locked: true })
    assert.equal(regionTileAt(region, position.x, position.y).walkable, true)
    assert.equal(atRegionGate(region, position), false)
    assert.equal(atRegionGate(region, { x: 0, y: 0 }), true)
    flags[key] = true
    assert.deepEqual(onwardGate(region, flags), { ...position, name, locked: false })
  }
  for (const region of ['Village', 'Citadel', 'unknown']) assert.equal(onwardGate(region), null)
})
