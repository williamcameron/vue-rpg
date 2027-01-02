// Small deterministic patterns; all other enemies retain their original retaliation.
const patterns = {
  'wild-wolf': ['strike', 'heavy', 'recover'],
  'stone-beetle': ['strike', 'guard', 'recover'],
  'goblin-guard': ['strike', 'guard', 'heavy', 'recover'],
  'frost-wolf': ['heavy', 'recover', 'strike'],
  'rune-knight': ['guard', 'strike', 'recover'],
  'void-mage': ['strike', 'heavy', 'guard', 'recover']
}

const patternFor = id => Object.hasOwn(patterns, id) ? patterns[id] : null

export function intentFor(game) {
  const pattern = patternFor(game.enemyId)
  return game.enemy > 0 && pattern ? pattern[game.tactics?.phase ?? 0] : null
}

export function decodeTactics(game, raw) {
  const pattern = patternFor(game.enemyId)
  if (!game.enemy || !pattern || !raw || typeof raw !== 'object' ||
    !Number.isSafeInteger(raw.phase) || raw.phase < 0 || raw.phase >= pattern.length ||
    typeof raw.counter !== 'boolean' ||
    (raw.counter && pattern[(raw.phase + pattern.length - 1) % pattern.length] !== 'heavy')) return null
  return { phase: raw.phase, counter: raw.counter }
}

export function nextTactics(game, action, intent) {
  const pattern = patternFor(game.enemyId)
  if (!pattern) return
  game.tactics = {
    phase: ((game.tactics?.phase ?? 0) + 1) % pattern.length,
    counter: action === 'defend' && intent === 'heavy'
  }
}

export const attackModifier = game =>
  (game.tactics?.counter ? 2 : 0) + (intentFor(game) === 'recover' ? 1 : intentFor(game) === 'guard' ? -1 : 0)

export function tacticalRetaliation(game, baseDamage, action) {
  const intent = intentFor(game)
  if (intent === 'recover') return 0
  const damage = baseDamage + (intent === 'heavy' ? 2 : 0)
  if (action === 'defend') {
    return intent === 'heavy' ? Math.max(1, Math.floor(damage / 4)) : Math.ceil(damage / 2)
  }
  return damage
}

export const intentLabels = {
  strike: 'Normal strike',
  heavy: 'Heavy attack — defend to earn a counter',
  guard: 'Guard — your attack is reduced by 1',
  recover: 'Recovery — no retaliation; attack gains +1 damage'
}
