import { enemyById } from './enemies.js'

export function describeAction(action, before, after) {
  if (action === 'explore' && after.enemy > before.enemy) {
    return 'A ' + enemyById(after.enemyId).name.toLowerCase() + ' appeared in Whispering Forest.'
  }
  if (action === 'attack' && after.enemy < before.enemy) {
    if (!after.enemy) return `${enemyById(before.enemyId).name} defeated! +${after.gold - before.gold} gold, +${after.xp - before.xp} XP.`
    if (!after.hp) return 'You were defeated. Return to Oakwood Village to recover.'
    return `You dealt ${before.enemy - after.enemy} damage and took ${before.hp - after.hp} damage.`
  }
  if (action === 'defend' && after.hp < before.hp) {
    if (!after.hp) return 'You were defeated. Return to Oakwood Village to recover.'
    return `You defended and took ${before.hp - after.hp} damage.`
  }
  if (action === 'potion' && after.inventory['healing-potion'] < before.inventory['healing-potion']) {
    return `You used a healing potion. After the enemy strike, you have ${after.hp} health.`
  }
  if (action === 'flee' && before.enemy && !after.enemy) return 'You fled the encounter.'
  if (action === 'leave' && before.location === 'Forest' && after.location === 'Village') return 'Returned to Oakwood Village through the gate.'
  if (action === 'rest') return 'Rested in Oakwood Village. Health restored.'
  return null
}
