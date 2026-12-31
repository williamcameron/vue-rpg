import { enemyById } from './enemies.js'
import { itemDefinitions } from './items.js'

export function describeAction(action, before, after) {
  if (action === 'explore' && after.enemy > before.enemy) {
    return 'A ' + enemyById(after.enemyId).name.toLowerCase() + ' appeared in Whispering Forest.'
  }
  if (['attack', 'defend', 'potion'].includes(action) && before.enemy && before.location === 'Forest' && after.location === 'Village') {
    return 'You were defeated and recovered in Oakwood Village. Health restored; no encounter rewards.'
  }
  if (action === 'attack' && after.enemy < before.enemy) {
    if (!after.enemy) {
      let loot = ''
      for (const id of Object.keys(enemyById(before.enemyId).rewards.loot)) {
        const gained = (after.inventory[id] ?? 0) - (before.inventory[id] ?? 0)
        if (gained > 0) loot += `, +${gained} ${itemDefinitions[id].name.toLowerCase()}`
      }
      const levelUp = after.level > before.level ? ` Level up! Reached level ${after.level}.` : ''
      return `${enemyById(before.enemyId).name} defeated! +${after.gold - before.gold} gold, +${after.xp - before.xp} XP${loot}.${levelUp}`
    }
    return `You dealt ${before.enemy - after.enemy} damage and took ${before.hp - after.hp} damage.`
  }
  if (action === 'defend' && after.hp < before.hp) {
    return `You defended and took ${before.hp - after.hp} damage.`
  }
  if (action === 'potion' && after.inventory['healing-potion'] < before.inventory['healing-potion']) {
    return before.enemy
      ? `You used a healing potion. After the enemy strike, you have ${after.hp} health.`
      : `You used a healing potion and recovered ${after.hp - before.hp} health.`
  }
  if (action === 'flee' && before.enemy && !after.enemy) return 'You fled the encounter.'
  if (action === 'leave' && before.location === 'Forest' && after.location === 'Village') return 'Returned to Oakwood Village through the gate.'
  if (action === 'healAtInn' && after.hp > before.hp) return `Restored ${after.hp - before.hp} health at the inn for ${before.gold - after.gold} gold.`
  if (action === 'rest') return 'Rested in Oakwood Village. Health restored.'
  return null
}
