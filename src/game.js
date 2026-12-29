export default {
  fresh() { return { version: 1, hp: 20, gold: 0, xp: 0, enemy: 0, location: 'Village' } },
  load(raw) {
    try {
      const s = JSON.parse(raw)
      if (s && s.version === 1 && Number.isSafeInteger(s.hp) && s.hp >= 0 && s.hp <= 20 &&
        Number.isSafeInteger(s.gold) && s.gold >= 0 && Number.isSafeInteger(s.xp) && s.xp >= 0 &&
        Number.isInteger(s.enemy) && s.enemy >= 0 && s.enemy <= 9 &&
        ['Village', 'Forest'].includes(s.location) && (s.location !== 'Village' || s.enemy === 0)) return s
    } catch (_) { /* invalid save */ }
    return this.fresh()
  },
  explore(s) { if (s.hp > 0 && !s.enemy) { s.location = 'Forest'; s.enemy = 9 } },
  attack(s) {
    if (!s.enemy || !s.hp) return
    s.enemy = Math.max(0, s.enemy - 3)
    if (s.enemy) s.hp = Math.max(0, s.hp - 2)
    else { s.gold += 3; s.xp += 5 }
  },
  rest(s) { s.location = 'Village'; s.enemy = 0; s.hp = 20 }
}
