import { itemDefinitions, addItem, removeItem } from './items.js'
import { canVisitMerchant } from './merchant.js'
import { questDefinitions, questStatus } from './quests.js'

export const recipes = {
  'thorn-band': { gold: 8, materials: { 'moss-gel': 2, 'wolf-pelt': 1 } },
  'shell-ward': { gold: 8, materials: { 'beetle-shell': 2 } },
  'trail-charm': { gold: 6, materials: { 'wolf-pelt': 1, 'moss-gel': 1 } }
}

export function craftIssue(game, id) {
  if (typeof id !== 'string' || !Object.hasOwn(recipes, id)) return 'Unknown recipe.'
  if (!canVisitMerchant(game)) return 'Visit Bram outside combat.'
  const recipe = recipes[id]
  if (!Number.isSafeInteger(game.gold) || game.gold < recipe.gold) return 'Not enough gold.'
  const owned = game.inventory[id] ?? 0
  if (!Number.isSafeInteger(owned) || owned < 0 || owned >= Number.MAX_SAFE_INTEGER) return 'Inventory is full.'
  for (const [item, quantity] of Object.entries(recipe.materials)) {
    const count = game.inventory[item]
    const reserved = Object.values(game.equipment).includes(item) ? 1 : 0
    if (!Number.isSafeInteger(count) || count - reserved < quantity) return 'Not enough ' + itemDefinitions[item].name.toLowerCase() + '.'
  }
  return ''
}

export function craftWarnings(game, id) {
  if (typeof id !== 'string' || !Object.hasOwn(recipes, id)) return []
  const recipe = recipes[id]
  const reserved = {}
  for (const [questId, quest] of Object.entries(questDefinitions)) {
    if (questStatus(game, questId) !== 'In progress') continue
    quest.objectives.forEach((objective, index) => {
      if (objective.type === 'deliver' && game.quests[questId].progress[index] < objective.quantity) {
        reserved[objective.target] = (reserved[objective.target] ?? 0) + objective.quantity
      }
    })
  }
  return Object.entries(recipe.materials).filter(([item, quantity]) =>
    reserved[item] && (game.inventory[item] ?? 0) - quantity < reserved[item]).map(([item]) => itemDefinitions[item].name)
}

export function craft(game, id) {
  if (craftIssue(game, id)) return false
  const recipe = recipes[id]
  // Stage quantities so every validation succeeds before touching live inventory.
  const inventory = { ...game.inventory }
  for (const [item, quantity] of Object.entries(recipe.materials)) if (!removeItem(inventory, item, quantity)) return false
  if (!addItem(inventory, id)) return false
  game.inventory = inventory
  game.gold -= recipe.gold
  return true
}
