import { addItem } from './items.js'
import { caveUnlocked } from './quests.js'

export const clues = [
  { id: 'well-inscription', region: 'Village', x: 4, y: 3, name: 'Well inscription', text: 'Beneath the well rim, a lantern is carved beside the words: Follow the roots to remember the lost.' },
  { id: 'root-letter', region: 'Forest', x: 4, y: 2, name: 'Letter among roots', text: 'A waxed letter tells of a lantern keeper named Rowan who sheltered travellers in the cave. A silver keepsake was left at the shrine.' },
  { id: 'lantern-shrine', region: 'Cave', x: 3, y: 1, name: 'Lantern shrine', text: 'A silver keepsake lies beside an extinguished lantern. Rowan’s last note asks that the valley remember those who never returned.' }
]

export const storyEndings = {
  return: { label: 'Return the keepsake · 3 gold', text: 'Rowan’s keepsake will return to Oakwood. A traveller’s purse beside the shrine holds 3 gold for the journey.' },
  honour: { label: 'Honour the shrine · 1 healing potion', text: 'You leave the keepsake beside the lantern in remembrance. A medicinal vial in the shrine’s niche is yours to use.' }
}

export function nextClue(game) {
  return clues[game.story?.clues.length ?? 0] ?? null
}

export function atClue(game) {
  const clue = nextClue(game)
  return clue && game.hp > 0 && !game.enemy && game.location === clue.region &&
    game.position.x === clue.x && game.position.y === clue.y &&
    (clue.region !== 'Cave' || caveUnlocked(game)) ? clue : null
}

export function discover(game, choice = null) {
  const clue = atClue(game)
  if (!clue) return null
  const final = clue === clues.at(-1)
  if (final ? (typeof choice !== 'string' || !Object.hasOwn(storyEndings, choice)) : choice !== null) return null
  if (choice === 'return') {
    if (!Number.isSafeInteger(game.gold) || game.gold > Number.MAX_SAFE_INTEGER - 3) return null
    game.gold += 3
  }
  if (choice === 'honour' && !addItem(game.inventory, 'healing-potion')) return null
  game.story = { clues: [...(game.story?.clues ?? []), clue.id], choice }
  return final ? storyEndings[choice].text : clue.text
}

export function decodeStory(game, raw) {
  if (!raw || !Array.isArray(raw.clues) || raw.clues.length < 1 || raw.clues.length > clues.length ||
    !raw.clues.every((id, index) => id === clues[index].id)) return null
  const complete = raw.clues.length === clues.length
  if (complete ? typeof raw.choice !== 'string' || !Object.hasOwn(storyEndings, raw.choice) || !caveUnlocked(game) : raw.choice !== null) return null
  return { clues: [...raw.clues], choice: raw.choice }
}
