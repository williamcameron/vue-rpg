const nonNegativeInteger = value => Number.isSafeInteger(value) && value >= 0

export default {
  fresh() {
    return {
      version: 1, level: 1, hp: 20, gold: 0, xp: 0, enemy: 0, location: 'Village',
      position: { x: 0, y: 0 },
      inventory: { 'wooden-sword': 1, 'healing-potion': 1 }
    }
  },
  load(raw) {
    try {
      const s = JSON.parse(raw)
      if (s && s.version === 1 && nonNegativeInteger(s.hp) && s.hp <= 20 &&
        nonNegativeInteger(s.gold) && nonNegativeInteger(s.xp) &&
        Number.isInteger(s.enemy) && s.enemy >= 0 && s.enemy <= 9 &&
        ['Village', 'Forest'].includes(s.location) && (s.location !== 'Village' || s.enemy === 0)) {
        // The new fields are additive: older version 1 saves retain their existing progress.
        const game = { ...this.fresh(), hp: s.hp, gold: s.gold, xp: s.xp, enemy: s.enemy, location: s.location }
        if (Number.isSafeInteger(s.level) && s.level >= 1 && s.level <= 10) game.level = s.level
        if (s.position && nonNegativeInteger(s.position.x) && nonNegativeInteger(s.position.y)) {
          game.position = { x: s.position.x, y: s.position.y }
        }
        for (const item of Object.keys(game.inventory)) {
          if (nonNegativeInteger(s.inventory?.[item])) game.inventory[item] = s.inventory[item]
        }
        return game
      }
    } catch (_) { /* invalid save */ }
    return this.fresh()
  },
  explore(s) {
    if (s.hp > 0 && !s.enemy) {
      if (s.location !== 'Forest') s.position = { x: 0, y: 0 }
      s.location = 'Forest'
      s.enemy = 9
    }
  },
  attack(s) {
    if (!s.enemy || !s.hp) return
    s.enemy = Math.max(0, s.enemy - 3)
    if (s.enemy) s.hp = Math.max(0, s.hp - 2)
    else { s.gold += 3; s.xp += 5 }
  },
  rest(s) {
    s.location = 'Village'
    s.position = { x: 0, y: 0 }
    s.enemy = 0
    s.hp = 20
  }
}
