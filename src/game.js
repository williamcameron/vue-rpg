import { movementOffsets, regionTileAt, regionDisplayPosition, atRegionGate, canTalkToNpc, villageInn, regionRows, atCaveEntrance, caveEntrance, atIronpeakEntrance, ironpeakEntrance, atCitadelEntrance, citadelEntrance } from './villageMap.js'
import { enemyById, enemyAt, regionEncounters, enraged, guarded } from './enemies.js'
import { itemDefinitions, addItem, removeItem, equipmentSlots, validEquipmentChoice } from './items.js'
import { decodeQuests, recordVictory, caveUnlocked, bossDefeated, ironpeakUnlocked, questRequirementsMet, citadelUnlocked, finalBossDefeated } from './quests.js'

import { decodeExpeditions, expeditionAction, expeditionVictory, failExpedition, expeditionFailureReason, expeditionUnlocked } from './expeditions.js'
import { intentFor, decodeTactics, nextTactics, attackModifier, tacticalRetaliation, intentLabels } from './tactics.js'
import { decodeHero, heroStyles, validStyle, canChangeStyle } from './hero.js'
import { decodeStory } from './story.js'
import { ruinId, currentRuinRoom } from './ruins.js'
import { freshStatistics, decodeStatistics, increment } from './progress.js'

const nonNegativeInteger = value => Number.isSafeInteger(value) && value >= 0
export const campaignLevelCap = 10
export const levelCap = 15
export const levelLimit = game => expeditionUnlocked(game) ? levelCap : campaignLevelCap
export const masteryDefence = level => Math.max(0, Math.floor((level - campaignLevelCap) / 2))
export const innHealingCost = 3
export const maxHp = level => 20 + 2 * (level - 1)
const starterEquipment = () => ({ weapon: 'wooden-sword', armour: null, shield: null, accessory: null })
const equipmentBonus = (equipment, stat) => equipmentSlots.reduce((total, slot) => total + (itemDefinitions[equipment[slot]]?.[stat] ?? 0), 0)
export const attackDamage = (level, equipment = starterEquipment(), style) => 2 + (level - 1) + equipmentBonus(equipment, 'attack') + (heroStyles[style]?.attack ?? 0)
export const defence = (equipment, style, level = 1) => equipmentBonus(equipment, 'defence') + (heroStyles[style]?.defence ?? 0) + masteryDefence(level)
export const potionHealing = style => itemDefinitions['healing-potion'].heal + (heroStyles[style]?.heal ?? 0)
const retaliation = (s, enemy) => Math.max(1, enemy.damage + (enraged(enemy, s.enemy) ? enemy.rageDamage : 0) - defence(s.equipment, s.style, s.level))
// Resolve healing and retaliation together before capping health; never spend a
// potion on a turn that cannot leave the hero healthier.
const potionDamage = (s, enemy) => enemy ? tacticalRetaliation(s, retaliation(s, enemy), 'potion') : 0
const potionHealth = (s, enemy) => Math.max(0, Math.min(maxHp(s.level), s.hp + potionHealing(s.style) - potionDamage(s, enemy)))
export const xpThreshold = level => 10 * level * (level - 1)

export function advanceLevel(s) {
  const previousLevel = s.level
  while (s.level < levelLimit(s) && s.xp >= xpThreshold(s.level + 1)) s.level++
  // Keep the same amount of missing health; zero-health saves still need recovery.
  if (s.hp > 0) s.hp += maxHp(s.level) - maxHp(previousLevel)
}
export function combatPreview(s) {
  const enemy = s.enemy > 0 ? enemyById(s.enemyId) : null
  if (!enemy || !s.hp) return null
  const intent = intentFor(s)
  const attack = Math.max(1, attackDamage(s.level, s.equipment, s.style) + attackModifier(s) - (guarded(enemy, s.enemy) ? enemy.guard : 0))
  const afterAttack = Math.max(0, s.enemy - attack)
  return {
    label: intent ? intentLabels[intent] : 'Normal retaliation',
    attack: Math.min(s.enemy, attack), damage: afterAttack ? tacticalRetaliation({ ...s, enemy: afterAttack }, retaliation({ ...s, enemy: afterAttack }, enemy), 'attack') : 0,
    defend: tacticalRetaliation(s, retaliation(s, enemy), 'defend'),
    potion: potionDamage(s, enemy), potionHp: potionHealth(s, enemy),
    counter: s.tactics?.counter === true
  }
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
        (typeof s.location !== 'string' || (!Object.hasOwn(regionRows, s.location) && s.location !== 'Ruin')) || (s.location === 'Village' && s.enemy !== 0)) return null
      // Older version 1 and 2 saves only recorded the goblin's remaining health.
      const enemyId = Object.hasOwn(s, 'enemyId') ? s.enemyId : s.enemy ? 'goblin' : null
      const enemy = enemyById(enemyId)
      if (s.enemy ? !enemy || s.enemy > enemy.maxHp || (s.location !== 'Ruin' && !regionEncounters[s.location]?.some(site => site.enemyId === enemyId)) : enemyId !== null) return null
      const game = { ...this.fresh(), hp: s.hp, gold: s.gold, xp: s.xp, enemy: s.enemy, enemyId, location: s.location }
      const validLevel = Number.isSafeInteger(s.level) && s.level >= 1 && s.level <= (s.version === 1 ? campaignLevelCap : levelCap)
      const validPosition = s.position && (s.location === 'Ruin'
        ? s.position.x === 0 && s.position.y === 0
        : regionTileAt(s.location, s.position.x, s.position.y)?.walkable)
      const validInventory = Object.keys(game.inventory).every(item => nonNegativeInteger(s.inventory?.[item]))
      // Version 1 fields were optional; version 2 requires them.
      if (s.version === 2 && (!validLevel || !validPosition || !validInventory)) return null
      if (validLevel) game.level = s.level
      if (game.hp > maxHp(game.level)) return null
      if (validPosition) game.position = { x: s.position.x, y: s.position.y }
      if (s.enemy && s.location !== 'Ruin' && enemyAt(s.location, game.position.x, game.position.y)?.id !== enemyId) {
        // Version 1 predates map positions; migrate an old encounter to its actual site.
        if (s.version === 2) return null
        const site = regionEncounters[s.location].find(site => site.enemyId === enemyId)
        game.position = { x: site.x, y: site.y }
      }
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
      // Mastery levels are never available before the final campaign reward.
      if (game.level > campaignLevelCap && (!expeditionUnlocked(game) || game.xp < xpThreshold(game.level))) return null
      // Earlier saves kept total XP but did not level up. Apply earned levels on load.
      advanceLevel(game)
      if (Object.hasOwn(s, 'hero')) {
        const hero = decodeHero(s.hero)
        if (!hero) return null
        game.hero = hero
      }
      if (Object.hasOwn(s, 'style')) {
        if (!validStyle(s.style) || game.level < 3) return null
        game.style = s.style
      }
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
      if (Object.hasOwn(s, 'tactics')) {
        const tactics = decodeTactics(game, s.tactics)
        if (!tactics) return null
        game.tactics = tactics
      }
      if (Object.hasOwn(s, 'expeditions')) {
        const expeditions = decodeExpeditions(game, s.expeditions)
        if (!expeditions) return null
        game.expeditions = expeditions
      }
      if (game.location === 'Ruin' && (game.expeditions?.run?.id !== ruinId || game.position.x !== 0 || game.position.y !== 0)) return null
      if (Object.hasOwn(s, 'story')) {
        const story = decodeStory(game, s.story)
        if (!story) return null
        game.story = story
      }
      // Defeated saves from earlier releases recover without changing earned rewards.
      if (!game.hp) this.rest(game)
      return { game, migrated: s.version === 1 }
    } catch (_) { return null }
  },
  load(raw) { return this.decode(raw)?.game ?? this.fresh() },
  personalise(s, name, avatar) {
    const hero = decodeHero({ name, avatar })
    if (!hero || (s.hero?.name === hero.name && s.hero.avatar === hero.avatar)) return false
    s.hero = hero
    return true
  },
  specialise(s, id) {
    if (!canChangeStyle(s) || (id !== null && !validStyle(id)) || (s.style ?? null) === id) return false
    if (id === null) delete s.style
    else s.style = id
    return true
  },
  equip(s, slot, id) {
    if (!s.hp || s.enemy || !validEquipmentChoice(s.inventory, slot, id) || s.equipment[slot] === id) return false
    s.equipment[slot] = id
    return true
  },
  move(s, direction) {
    if (!s.hp || s.enemy) return false
    if (typeof direction !== 'string' || !Object.hasOwn(movementOffsets, direction) || !regionTileAt(s.location, s.position.x, s.position.y)?.walkable) return false
    const [dx, dy] = movementOffsets[direction]
    const start = s.position
    const x = start.x + dx, y = start.y + dy
    if (!regionTileAt(s.location, x, y)?.walkable) return false
    s.position = { x, y }
    increment(s, 'steps')
    return true
  },
  encounterAt(s) {
    if (s.location === 'Ruin') {
      const run = s.expeditions?.run
      const room = currentRuinRoom(s)
      return run?.status === 'active' && !run.cleared && room?.enemy ? enemyById(room.enemy) : undefined
    }
    if (s.location === 'Village') return undefined
    if ((s.location === 'Cave' && !caveUnlocked(s)) || (s.location === 'Ironpeak' && !ironpeakUnlocked(s)) || (s.location === 'Citadel' && !citadelUnlocked(s))) return undefined
    const { x, y } = s.position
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
    s.position = regionDisplayPosition(s.location, s.position)
    s.enemyId = enemy.id
    s.enemy = enemy.maxHp
    delete s.tactics
  },
  canEnterForest(s) {
    return s.hp > 0 && !s.enemy && s.location === 'Village' && atRegionGate(s.location, s.position)
  },
  enterForest(s) {
    if (!this.canEnterForest(s)) return
    s.location = 'Forest'
    s.position = { x: 0, y: 0 }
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
    expeditionAction(s, 'attack', true)
    const intent = intentFor(s)
    const damage = Math.max(1, attackDamage(s.level, s.equipment, s.style) + attackModifier(s) - (guarded(enemy, s.enemy) ? enemy.guard : 0))
    s.enemy = Math.max(0, s.enemy - damage)
    if (s.enemy) {
      s.hp = Math.max(0, s.hp - tacticalRetaliation(s, retaliation(s, enemy), 'attack'))
      nextTactics(s, 'attack', intent)
    } else {
      delete s.tactics
      s.enemyId = null
      s.gold = Math.min(Number.MAX_SAFE_INTEGER, s.gold + enemy.rewards.gold)
      s.xp = Math.min(Number.MAX_SAFE_INTEGER, s.xp + enemy.rewards.xp)
      const gainedItems = {}
      for (const [id, quantity] of Object.entries(enemy.rewards.loot)) {
        if (addItem(s.inventory, id, quantity)) gainedItems[id] = quantity
      }
      increment(s, 'victories')
      recordVictory(s, enemy.id, gainedItems)
      expeditionVictory(s, enemy.id)
      advanceLevel(s)
    }
    if (!s.hp) { increment(s, 'defeats'); failExpedition(s, 'Defeated in combat.'); this.rest(s) }
  },
  defend(s) {
    const enemy = combatEnemy(s)
    if (!enemy) return
    expeditionAction(s, 'defend', true)
    const intent = intentFor(s)
    s.hp = Math.max(0, s.hp - tacticalRetaliation(s, retaliation(s, enemy), 'defend'))
    nextTactics(s, 'defend', intent)
    if (!s.hp) { increment(s, 'defeats'); failExpedition(s, 'Defeated in combat.'); this.rest(s) }
  },
  canUsePotion(s) {
    const quantity = s.inventory['healing-potion'], enemy = combatEnemy(s)
    return s.hp > 0 && s.hp < maxHp(s.level) && (!s.enemy || !!enemy) &&
      Number.isSafeInteger(quantity) && quantity > 0 && potionHealth(s, enemy) > s.hp
  },
  potion(s) {
    if (!this.canUsePotion(s) || !removeItem(s.inventory, 'healing-potion')) return
    const enemy = combatEnemy(s)
    expeditionAction(s, 'potion', !!enemy)
    s.hp = potionHealth(s, enemy)
    if (enemy) nextTactics(s, 'potion', intentFor(s))
  },
  flee(s) {
    if (!combatEnemy(s)) return
    expeditionAction(s, 'flee')
    s.enemy = 0
    s.enemyId = null
    delete s.tactics
    if (s.location === 'Ruin') {
      s.location = 'Village'
      s.position = { x: 0, y: 0 }
    }
  },
  canHealAtInn(s) {
    return canTalkToNpc(s, villageInn) && s.hp < maxHp(s.level) &&
      nonNegativeInteger(s.gold) && s.gold >= innHealingCost
  },
  healAtInn(s) {
    if (!this.canHealAtInn(s)) return
    expeditionAction(s, 'healAtInn')
    s.gold -= innHealingCost
    s.hp = maxHp(s.level)
  },
  expeditionWarning(s, action) {
    const inCombat = !!combatEnemy(s)
    if (['attack', 'defend', 'flee'].includes(action) && !inCombat) return null
    if (action === 'potion' && !this.canUsePotion(s)) return null
    if (action === 'healAtInn' && !this.canHealAtInn(s)) return null
    const reason = expeditionFailureReason(s, action, inCombat && ['attack', 'defend', 'potion'].includes(action))
    if (!reason) return null
    const detail = {
      'Fled an encounter.': 'Leaving this encounter',
      'Used a potion.': 'Using a healing potion',
      'Rested or used the inn.': action === 'rest' ? 'Returning to rest' : 'Healing at the inn',
      'Defeated in combat.': 'Returning to rest while defeated',
      'Exceeded the turn limit.': 'Taking another combat turn'
    }[reason]
    return detail + ' will forfeit your active expedition and its reward. Continue?'
  },
  rest(s) {
    expeditionAction(s, 'rest')
    s.location = 'Village'
    s.position = { x: 0, y: 0 }
    s.enemy = 0
    s.enemyId = null
    delete s.tactics
    s.hp = maxHp(s.level)
  }
}
