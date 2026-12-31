export const itemDefinitions = {
  'wooden-sword': { name: 'Wooden sword', type: 'Weapon', description: 'Your trusty starter blade.' },
  'healing-potion': { name: 'Healing potion', type: 'Consumable', description: 'Restores up to 8 health during combat before retaliation.' },
  'iron-sword': { name: 'Iron sword', type: 'Weapon', description: 'A sturdy forged blade.' },
  'oak-staff': { name: 'Oak staff', type: 'Weapon', description: 'A carved wooden staff.' },
  'leather-armour': { name: 'Leather armour', type: 'Armour', description: 'Lightweight protective clothing.' },
  'iron-shield': { name: 'Iron shield', type: 'Shield', description: 'A solid metal guard.' },
  'copper-ring': { name: 'Copper ring', type: 'Accessory', description: 'A simple polished band.' },
  'moss-gel': { name: 'Moss gel', type: 'Material', description: 'A sticky residue collected from moss slimes.' },
  'wolf-pelt': { name: 'Wolf pelt', type: 'Material', description: 'Thick fur collected from wild wolves.' },
  'beetle-shell': { name: 'Beetle shell', type: 'Material', description: 'A hard fragment from a stone beetle.' }
}

const validQuantity = quantity => Number.isSafeInteger(quantity) && quantity > 0

export function addItem(inventory, id, quantity = 1) {
  if (!Object.hasOwn(itemDefinitions, id) || !validQuantity(quantity)) return false
  const current = Object.hasOwn(inventory, id) ? inventory[id] : 0
  if (!Number.isSafeInteger(current) || current < 0 || quantity > Number.MAX_SAFE_INTEGER - current) return false
  inventory[id] = current + quantity
  return true
}

export function removeItem(inventory, id, quantity = 1) {
  if (!Object.hasOwn(itemDefinitions, id) || !validQuantity(quantity) || !Object.hasOwn(inventory, id)) return false
  const current = inventory[id]
  if (!Number.isSafeInteger(current) || current < quantity) return false
  inventory[id] = current - quantity
  return true
}
