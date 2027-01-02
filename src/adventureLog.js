import { enemyById, enraged } from './enemies.js'
import { itemDefinitions } from './items.js'
import { intentFor } from './tactics.js'
import { regionNames } from './villageMap.js'

export function describeAction(action, before, after) {
  if (action === 'explore' && after.enemy > before.enemy) {
    return 'A ' + enemyById(after.enemyId).name.toLowerCase() + ' appeared in ' + (regionNames[after.location] ?? 'the ruins') + '.'
  }
  if (['attack', 'defend', 'potion'].includes(action) && before.enemy && before.location !== 'Village' && after.location === 'Village') {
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
    const enemy = enemyById(before.enemyId)
    const rage = !enraged(enemy, before.enemy) && enraged(enemy, after.enemy) ? ' ' + enemy.name + ' is enraged!' : ''
    const intent = intentFor(before)
    const detail = intent === 'recover' ? ' The enemy was recovering.' : intent === 'guard' ? ' The enemy guarded.' : intent === 'heavy' ? ' The enemy landed its heavy attack.' : ''
    return `You dealt ${before.enemy - after.enemy} damage and took ${before.hp - after.hp} damage.${rage}${detail}`
  }
  if (action === 'defend' && before.enemy && (after.hp < before.hp || intentFor(before) === 'recover')) {
    return `You defended and took ${before.hp - after.hp} damage.${after.tactics?.counter ? ' Counter ready: +2 damage if your next combat action is Attack.' : before.tactics?.counter ? ' Prepared counter lost.' : ''}`
  }
  if (action === 'potion' && after.inventory['healing-potion'] < before.inventory['healing-potion']) {
    if (!before.enemy) return `You used a healing potion and recovered ${after.hp - before.hp} health.`
    const timing = intentFor(before) === 'recover' ? 'while the enemy recovered' : 'after the enemy strike'
    return `You used a healing potion and recovered ${after.hp - before.hp} health ${timing}. You have ${after.hp} health.${before.tactics?.counter ? ' Prepared counter lost.' : ''}`
  }
  if (action === 'flee' && before.enemy && !after.enemy) return 'You fled the encounter.'
  if (action === 'enterForest' && before.location === 'Village' && after.location === 'Forest') return 'Entered Whispering Forest.'
  if (action === 'enterCave' && after.location === 'Cave' && before.location !== 'Cave') return 'Entered Goblin Cave.'
  if (action === 'enterIronpeak' && after.location === 'Ironpeak' && before.location !== 'Ironpeak') return 'Entered Ironpeak Pass.'
  if (action === 'enterCitadel' && after.location === 'Citadel' && before.location !== 'Citadel') return 'Entered Dark Citadel.'
  if (action === 'leave' && before.location !== after.location) return 'Returned to ' + regionNames[after.location] + ' through the gate.'
  if (action === 'healAtInn' && after.hp > before.hp) return `Restored ${after.hp - before.hp} health at the inn for ${before.gold - after.gold} gold.`
  if (action === 'rest') return 'Rested in Oakwood Village. Health restored.'
  return null
}
