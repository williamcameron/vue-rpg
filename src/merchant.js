import { addItem, removeItem } from './items.js'
import { villageNpcs, canTalkToNpc } from './villageMap.js'

export const merchantPrices = {
  'healing-potion': { buy: 4, sell: 2 },
  'wooden-sword': { buy: 3, sell: 1 },
  'iron-sword': { buy: 8, sell: 4 },
  'oak-staff': { buy: 4, sell: 2 },
  'leather-armour': { buy: 10, sell: 5 },
  'iron-shield': { buy: 12, sell: 6 },
  'copper-ring': { buy: 14, sell: 7 },
  'moss-gel': { sell: 1 },
  'wolf-pelt': { sell: 2 },
  'beetle-shell': { sell: 3 },
  'frostweave-armour': { sell: 14 },
  'ironpeak-blade': { sell: 18 },
  'crag-shield': { sell: 12 },
  'ironpeak-ore': { sell: 5 },
  'stone-mail': { sell: 8 },
  'cave-shard': { sell: 3 },
  'echo-crystal': { sell: 4 },
  'shadow-charm': { sell: 8 },
  'steel-sabre': { sell: 10 },
  'rime-crystal': { sell: 6 },
  'rime-ring': { sell: 15 },
  'peak-hammer': { sell: 20 },
  'giant-core': { sell: 8 },
  'obsidian-fang': { sell: 8 },
  'citadel-mail': { sell: 24 },
  'rune-shield': { sell: 18 },
  'void-essence': { sell: 10 },
  'eclipse-staff': { sell: 28 },
  'thorn-band': { sell: 4 },
  'shell-ward': { sell: 4 },
  'trail-charm': { sell: 3 }
}

// Buyable stock and owned sell-only loot are the only relevant shop rows.
export function merchantListings(game) {
  return Object.entries(merchantPrices).filter(([id, prices]) => prices.buy || game.inventory[id] > 0)
}

const merchant = villageNpcs.find(npc => npc.id === 'merchant')
export const canVisitMerchant = game => canTalkToNpc(game, merchant)

export function tradeTotal(game, action, id, quantity = 1) {
  if (!canVisitMerchant(game) || !['buy', 'sell'].includes(action) ||
    typeof id !== 'string' || !Object.hasOwn(merchantPrices, id) ||
    !Number.isSafeInteger(quantity) || quantity <= 0 ||
    !Number.isSafeInteger(game.gold) || game.gold < 0) return null
  const price = merchantPrices[id][action]
  if (!Number.isSafeInteger(price) || price <= 0) return null
  const total = quantity * price
  if (!Number.isSafeInteger(total)) return null
  const owned = Object.hasOwn(game.inventory, id) ? game.inventory[id] : 0
  if (!Number.isSafeInteger(owned) || owned < 0) return null
  if (action === 'buy') {
    if (total > game.gold || quantity > Number.MAX_SAFE_INTEGER - owned) return null
  } else {
    const reserved = Object.values(game.equipment).includes(id) ? 1 : 0
    if (quantity > owned - reserved || total > Number.MAX_SAFE_INTEGER - game.gold) return null
  }
  return total
}

export function trade(game, action, id, quantity = 1) {
  const total = tradeTotal(game, action, id, quantity)
  if (total === null) return null
  if (action === 'buy') {
    if (!addItem(game.inventory, id, quantity)) return null
    game.gold -= total
  } else {
    if (!removeItem(game.inventory, id, quantity)) return null
    game.gold += total
  }
  return total
}
