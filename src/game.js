import { regionTileAt, regionDisplayPosition, atRegionGate } from './villageMap.js'

const nonNegativeInteger = value => Number.isSafeInteger(value) && value >= 0

export default {
  fresh() {
    return {
      version: 2, level: 1, hp: 20, gold: 0, xp: 0, enemy: 0, location: 'Village',
      position: { x: 0, y: 0 },
      inventory: { 'wooden-sword': 1, 'healing-potion': 1 }
    }
  },
  decode(raw) {
    try {
      const s = JSON.parse(raw)
      if (!s || ![1, 2].includes(s.version) || !nonNegativeInteger(s.hp) || s.hp > 20 ||
        !nonNegativeInteger(s.gold) || !nonNegativeInteger(s.xp) ||
        !Number.isInteger(s.enemy) || s.enemy < 0 || s.enemy > 9 ||
        !['Village', 'Forest'].includes(s.location) || (s.location === 'Village' && s.enemy !== 0)) return null
      const game = { ...this.fresh(), hp: s.hp, gold: s.gold, xp: s.xp, enemy: s.enemy, location: s.location }
      const validLevel = Number.isSafeInteger(s.level) && s.level >= 1 && s.level <= 10
      const validPosition = s.position && nonNegativeInteger(s.position.x) && nonNegativeInteger(s.position.y)
      const validInventory = Object.keys(game.inventory).every(item => nonNegativeInteger(s.inventory?.[item]))
      // Version 1 fields were optional; version 2 requires them.
      if (s.version === 2 && (!validLevel || !validPosition || !validInventory)) return null
      if (validLevel) game.level = s.level
      if (validPosition) game.position = { x: s.position.x, y: s.position.y }
      for (const item of Object.keys(game.inventory)) {
        if (nonNegativeInteger(s.inventory?.[item])) game.inventory[item] = s.inventory[item]
      }
      return { game, migrated: s.version === 1 }
    } catch (_) { return null }
  },
  load(raw) { return this.decode(raw)?.game ?? this.fresh() },
  move(s, direction) {
    if (!s.hp || s.enemy) return false
    const offsets = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }
    if (!Object.hasOwn(offsets, direction)) return false
    const [dx, dy] = offsets[direction]
    const start = regionDisplayPosition(s.location, s.position)
    const x = start.x + dx, y = start.y + dy
    if (!regionTileAt(s.location, x, y)?.walkable) return false
    s.position = { x, y }
    return true
  },
  canExplore(s) {
    return s.hp > 0 && !s.enemy && (s.location === 'Forest' || (s.location === 'Village' && atRegionGate(s.location, s.position)))
  },
  explore(s) {
    if (!this.canExplore(s)) return
    if (s.location === 'Village') s.position = { x: 0, y: 0 }
    s.location = 'Forest'
    s.enemy = 9
  },
  canLeave(s) {
    return s.location === 'Forest' && s.hp > 0 && !s.enemy && atRegionGate(s.location, s.position)
  },
  leave(s) {
    if (!this.canLeave(s)) return
    s.location = 'Village'
    s.position = { x: 0, y: 0 }
  },
  attack(s) {
    if (!s.enemy || !s.hp) return
    s.enemy = Math.max(0, s.enemy - 3)
    if (s.enemy) s.hp = Math.max(0, s.hp - 2)
    else {
      s.gold = Math.min(Number.MAX_SAFE_INTEGER, s.gold + 3)
      s.xp = Math.min(Number.MAX_SAFE_INTEGER, s.xp + 5)
    }
  },
  rest(s) {
    s.location = 'Village'
    s.position = { x: 0, y: 0 }
    s.enemy = 0
    s.hp = 20
  }
}
