export const itemDefinitions = {
  'wooden-sword': { name: 'Wooden sword', type: 'Weapon', attack: 1, description: 'Your trusty starter blade. +1 attack.' },
  'healing-potion': { name: 'Healing potion', type: 'Consumable', heal: 8, description: 'Restores up to 8 health anywhere. In combat, the enemy strikes back.' },
  'iron-sword': { name: 'Iron sword', type: 'Weapon', attack: 2, description: 'A sturdy forged blade. +2 attack.' },
  'oak-staff': { name: 'Oak staff', type: 'Weapon', attack: 1, description: 'A carved wooden staff. +1 attack.' },
  'leather-armour': { name: 'Leather armour', type: 'Armour', defence: 1, description: 'Lightweight protective clothing. +1 defence.' },
  'iron-shield': { name: 'Iron shield', type: 'Shield', defence: 1, description: 'A solid metal guard. +1 defence.' },
  'copper-ring': { name: 'Copper ring', type: 'Accessory', attack: 1, description: 'A simple polished band. +1 attack.' },
  'moss-gel': { name: 'Moss gel', type: 'Material', description: 'A sticky residue collected from moss slimes.' },
  'wolf-pelt': { name: 'Wolf pelt', type: 'Material', description: 'Thick fur collected from wild wolves.' },
  'beetle-shell': { name: 'Beetle shell', type: 'Material', description: 'A hard fragment from a stone beetle.' },
  'chieftain-medal': { name: 'Chieftain medal', type: 'Accessory', attack: 2, description: 'A trophy from Goblin Cave. +2 attack.' },
  'frostweave-armour': { name: 'Frostweave armour', type: 'Armour', defence: 3, description: 'Layered winter armour from Ironpeak. +3 defence.' },
  'ironpeak-blade': { name: 'Ironpeak blade', type: 'Weapon', attack: 4, description: 'A sharp mountain-forged sword. +4 attack.' },
  'crag-shield': { name: 'Crag shield', type: 'Shield', defence: 2, description: 'A reinforced stone-and-iron shield. +2 defence.' },
  'ironpeak-ore': { name: 'Ironpeak ore', type: 'Material', description: 'Dense metal recovered from an iron sentinel.' }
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

export const equipmentSlots = ['weapon', 'armour', 'shield', 'accessory']

export function validEquipmentChoice(inventory, slot, id) {
  return equipmentSlots.includes(slot) && (id === null || (
    typeof id === 'string' && Object.hasOwn(itemDefinitions, id) &&
    itemDefinitions[id].type.toLowerCase() === slot && Object.hasOwn(inventory, id) &&
    Number.isSafeInteger(inventory[id]) && inventory[id] > 0
  ))
}
