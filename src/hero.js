export const avatars = { male: 'player', female: 'player-female' }

export function decodeHero(raw) {
  if (!raw || typeof raw.name !== 'string' || typeof raw.avatar !== 'string' || !Object.hasOwn(avatars, raw.avatar)) return null
  const name = raw.name.trim()
  if (!name || name.length > 24 || /[\p{Cc}\p{Cf}]/u.test(name)) return null
  return { name, avatar: raw.avatar }
}

export const heroStyles = {
  vanguard: { name: 'Vanguard', attack: 2, defence: -1, heal: 0, description: '+2 attack, −1 defence. Win quickly at greater risk.' },
  warden: { name: 'Warden', attack: -1, defence: 2, heal: 0, description: '−1 attack, +2 defence. Survive longer fights.' },
  wayfarer: { name: 'Wayfarer', attack: -1, defence: 0, heal: 4, description: '−1 attack, +4 health per potion. Make supplies stretch further.' }
}

export function canChangeStyle(game) {
  return game.level >= 3 && game.location === 'Village' && game.hp > 0 && !game.enemy &&
    !['active', 'complete'].includes(game.expeditions?.run?.status)
}

export function validStyle(id) {
  return typeof id === 'string' && Object.hasOwn(heroStyles, id)
}
