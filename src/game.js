import { regionTileAt, regionDisplayPosition, atRegionGate, canTalkToNpc, villageInn, regionRows, atCaveEntrance, caveEntrance, atIronpeakEntrance, ironpeakEntrance, atCitadelEntrance, citadelEntrance } from './villageMap.js'
import { enemyById, forestEnemyAt, enemyAt, regionEncounters, enraged, guarded } from './enemies.js'
import { itemDefinitions, addItem, removeItem, equipmentSlots, validEquipmentChoice } from './items.js'
import { decodeQuests, recordVictory, caveUnlocked, bossDefeated, ironpeakUnlocked, questRequirementsMet, citadelUnlocked, finalBossDefeated } from './quests.js'

import { freshStatistics, decodeStatistics, increment } from './progress.js'

const nonNegativeInteger = value => Number.isSafeInteger(value) && value >= 0
export const levelCap = 10
export const innHealingCost = 3
export const maxHp = level => 20 + 2 * (level - 1)
const starterEquipment = () => ({ weapon: 'wooden-sword', armour: null, shield: null, accessory: null })
const equipmentBonus = (equipment, stat) => equipmentSlots.reduce((total, slot) => total + (itemDefinitions[equipment[slot]]?.[stat] ?? 0), 0)
export const attackDamage = (level, equipment = starterEquipment()) => 2 + (level - 1) + equipmentBonus(equipment, 'attack')
export const defence = equipment => equipmentBonus(equipment, 'defence')
const retaliation = (s, enemy) => Math.max(1, enemy.damage + (enraged(enemy, s.enemy) ? enemy.rageDamage : 0) - defence(s.equipment))
export const xpThreshold = level => 10 * level * (level - 1)

function advanceLevel(s) {
  const previousLevel = s.level
  while (s.level < levelCap && s.xp >= xpThreshold(s.level + 1)) s.level++
  // Keep the same amount of missing health; zero-health saves still need recovery.
  if (s.hp > 0) s.hp += maxHp(s.level) - maxHp(previousLevel)
}
const combatEnemy = s => s.hp > 0 && s.enemy > 0 ? enemyById(s.enemyId) : undefined

export default {
  fresh() {
    return {
      version: 2, level: 1, hp: maxHp(1), gold: 0, xp: 0, enemy: 0, enemyId: null, location: 'Village',
      position: { x: 0, y: 0 },
      inventory: { 'wooden-sword': 1, 'healing-potion': 1 },
      equipment: starterEquipment(), quests: {}, statistics: freshStatistics()
    }
  },
  decode(raw) {
    try {
      const s = JSON.parse(raw)
      if (!s || ![1, 2].includes(s.version) || !nonNegativeInteger(s.hp) ||
        !nonNegativeInteger(s.gold) || !nonNegativeInteger(s.xp) ||
        !Number.isInteger(s.enemy) || s.enemy < 0 ||
        !Object.hasOwn(regionRows, s.location) || (s.location === 'Village' && s.enemy !== 0)) return null
      // Older version 1 and 2 saves only recorded the goblin's remaining health.
      const enemyId = Object.hasOwn(s, 'enemyId') ? s.enemyId : s.enemy ? 'goblin' : null
      const enemy = enemyById(enemyId)
      if (s.enemy ? !enemy || s.enemy > enemy.maxHp || !regionEncounters[s.location]?.some(site => site.enemyId === enemyId) : enemyId !== null) return null
      const game = { ...this.fresh(), hp: s.hp, gold: s.gold, xp: s.xp, enemy: s.enemy, enemyId, location: s.location }
      const validLevel = Number.isSafeInteger(s.level) && s.level >= 1 && s.level <= levelCap
      const validPosition = s.position && nonNegativeInteger(s.position.x) && nonNegativeInteger(s.position.y)
      const validInventory = Object.keys(game.inventory).every(item => nonNegativeInteger(s.inventory?.[item]))
      // Version 1 fields were optional; version 2 requires them.
      if (s.version === 2 && (!validLevel || !validPosition || !validInventory)) return null
      if (validLevel) game.level = s.level
      if (game.hp > maxHp(game.level)) return null
      if (validPosition) game.position = { x: s.position.x, y: s.position.y }
      for (const item of Object.keys(itemDefinitions)) {
        if (nonNegativeInteger(s.inventory?.[item])) game.inventory[item] = s.inventory[item]
        else if (s.version === 2 && Object.hasOwn(s.inventory, item)) return null
      }
      // Equipment references owned inventory, never a second copy of an item.
      if (Object.hasOwn(s, 'equipment')) {
        if (!s.equipment || typeof s.equipment !== 'object' || Array.isArray(s.equipment) ||
          Object.keys(s.equipment).length !== equipmentSlots.length ||
          !equipmentSlots.every(slot => Object.hasOwn(s.equipment, slot) && validEquipmentChoice(game.inventory, slot, s.equipment[slot]))) return null
        for (const slot of equipmentSlots) game.equipment[slot] = s.equipment[slot]
      } else if (!game.inventory['wooden-sword']) game.equipment.weapon = null
      if (Object.hasOwn(s, 'quests')) {
        const quests = decodeQuests(s.quests)
        if (quests === null) return null
        game.quests = quests
      }
      // Earlier saves kept total XP but did not level up. Apply earned levels on load.
      advanceLevel(game)
      if (Object.hasOwn(s, 'statistics')) {
        const statistics = decodeStatistics(s.statistics)
        if (!statistics) return null
        game.statistics = statistics
      }
      if (Object.keys(game.quests).some(id => !questRequirementsMet(game, id))) return null
      if (game.location === 'Cave' && !caveUnlocked(game)) return null
      if (game.location === 'Ironpeak' && !ironpeakUnlocked(game)) return null
      if (game.location === 'Citadel' && !citadelUnlocked(game)) return null
      if (game.enemyId === 'goblin-chieftain' && bossDefeated(game)) return null
      if (game.enemyId === 'citadel-regent' && finalBossDefeated(game)) return null
      // Defeated saves from earlier releases recover without changing earned rewards.
      if (!game.hp) this.rest(game)
      return { game, migrated: s.version === 1 }
    } catch (_) { return null }
  },
  load(raw) { return this.decode(raw)?.game ?? this.fresh() },
  equip(s, slot, id) {
    if (!s.hp || s.enemy || !validEquipmentChoice(s.inventory, slot, id) || s.equipment[slot] === id) return false
    s.equipment[slot] = id
    return true
  },
  move(s, direction) {
    if (!s.hp || s.enemy) return false
    const offsets = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }
    if (!Object.hasOwn(offsets, direction)) return false
    const [dx, dy] = offsets[direction]
    const start = regionDisplayPosition(s.location, s.position)
    const x = start.x + dx, y = start.y + dy
    if (!regionTileAt(s.location, x, y)?.walkable) return false
    s.position = { x, y }
    increment(s, 'steps')
    return true
  },
  encounterAt(s) {
    if (s.location === 'Village') return atRegionGate(s.location, s.position) ? forestEnemyAt(0, 0) : undefined
    if ((s.location === 'Cave' && !caveUnlocked(s)) || (s.location === 'Ironpeak' && !ironpeakUnlocked(s)) || (s.location === 'Citadel' && !citadelUnlocked(s))) return undefined
    const { x, y } = regionDisplayPosition(s.location, s.position)
    const enemy = enemyAt(s.location, x, y)
    if (enemy?.id === 'goblin-chieftain' && bossDefeated(s) || enemy?.id === 'citadel-regent' && finalBossDefeated(s)) return undefined
    return enemy
  },
  canExplore(s) {
    return s.hp > 0 && !s.enemy && !!this.encounterAt(s)
  },
  explore(s) {
    if (!this.canExplore(s)) return
    const enemy = this.encounterAt(s)
    s.position = s.location === 'Village' ? { x: 0, y: 0 } : regionDisplayPosition(s.location, s.position)
    if (s.location === 'Village') s.location = 'Forest'
    s.enemyId = enemy.id
    s.enemy = enemy.maxHp
  },
  canEnterCave(s) {
    return s.hp > 0 && !s.enemy && atCaveEntrance(s) && caveUnlocked(s)
  },
  enterCave(s) {
    if (!this.canEnterCave(s)) return
    s.location = 'Cave'
    s.position = { x: 0, y: 0 }
  },
  canEnterIronpeak(s) {
    return s.hp > 0 && !s.enemy && atIronpeakEntrance(s) && ironpeakUnlocked(s)
  },
  enterIronpeak(s) {
    if (!this.canEnterIronpeak(s)) return
    s.location = 'Ironpeak'
    s.position = { x: 0, y: 0 }
  },
  canEnterCitadel(s) {
    return s.hp > 0 && !s.enemy && atCitadelEntrance(s) && citadelUnlocked(s)
  },
  enterCitadel(s) {
    if (!this.canEnterCitadel(s)) return
    s.location = 'Citadel'
    s.position = { x: 0, y: 0 }
  },
  canLeave(s) {
    return ['Forest', 'Cave', 'Ironpeak', 'Citadel'].includes(s.location) && s.hp > 0 && !s.enemy && atRegionGate(s.location, s.position)
  },
  leave(s) {
    if (!this.canLeave(s)) return
    if (s.location === 'Citadel') {
      s.location = 'Ironpeak'
      s.position = { ...citadelEntrance }
    } else if (s.location === 'Ironpeak') {
      s.location = 'Cave'
      s.position = { ...ironpeakEntrance }
    } else if (s.location === 'Cave') {
      s.location = 'Forest'
      s.position = { ...caveEntrance }
    } else {
      s.location = 'Village'
      s.position = { x: 0, y: 0 }
    }
  },
  attack(s) {
    const enemy = combatEnemy(s)
    if (!enemy) return
    const damage = Math.max(1, attackDamage(s.level, s.equipment) - (guarded(enemy, s.enemy) ? enemy.guard : 0))
    s.enemy = Math.max(0, s.enemy - damage)
    if (s.enemy) s.hp = Math.max(0, s.hp - retaliation(s, enemy))
    else {
      s.enemyId = null
      s.gold = Math.min(Number.MAX_SAFE_INTEGER, s.gold + enemy.rewards.gold)
      s.xp = Math.min(Number.MAX_SAFE_INTEGER, s.xp + enemy.rewards.xp)
      const gainedItems = {}
      for (const [id, quantity] of Object.entries(enemy.rewards.loot)) {
        if (addItem(s.inventory, id, quantity)) gainedItems[id] = quantity
      }
      increment(s, 'victories')
      recordVictory(s, enemy.id, gainedItems)
      advanceLevel(s)
    }
    if (!s.hp) { increment(s, 'defeats'); this.rest(s) }
  },
  defend(s) {
    const enemy = combatEnemy(s)
    if (!enemy) return
    s.hp = Math.max(0, s.hp - Math.ceil(retaliation(s, enemy) / 2))
    if (!s.hp) { increment(s, 'defeats'); this.rest(s) }
  },
  canUsePotion(s) {
    const quantity = s.inventory['healing-potion']
    return s.hp > 0 && s.hp < maxHp(s.level) && (!s.enemy || !!combatEnemy(s)) &&
      Number.isSafeInteger(quantity) && quantity > 0
  },
  potion(s) {
    if (!this.canUsePotion(s) || !removeItem(s.inventory, 'healing-potion')) return
    const enemy = combatEnemy(s)
    s.hp = Math.min(maxHp(s.level), s.hp + itemDefinitions['healing-potion'].heal)
    if (enemy) s.hp = Math.max(0, s.hp - retaliation(s, enemy))
    if (!s.hp) { increment(s, 'defeats'); this.rest(s) }
  },
  flee(s) {
    if (!combatEnemy(s)) return
    s.enemy = 0
    s.enemyId = null
  },
  canHealAtInn(s) {
    return canTalkToNpc(s, villageInn) && s.hp < maxHp(s.level) &&
      nonNegativeInteger(s.gold) && s.gold >= innHealingCost
  },
  healAtInn(s) {
    if (!this.canHealAtInn(s)) return
    s.gold -= innHealingCost
    s.hp = maxHp(s.level)
  },
  rest(s) {
    s.location = 'Village'
    s.position = { x: 0, y: 0 }
    s.enemy = 0
    s.enemyId = null
    s.hp = maxHp(s.level)
  }
}
