import { bossDefeated } from './quests.js'

export const freshStatistics = () => ({ steps: 0, victories: 0, defeats: 0 })

export function decodeStatistics(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const statistics = freshStatistics()
  for (const key of Object.keys(statistics)) {
    if (!Number.isSafeInteger(raw[key]) || raw[key] < 0) return null
    statistics[key] = raw[key]
  }
  return statistics
}

export function increment(game, key) {
  game.statistics[key] = Math.min(Number.MAX_SAFE_INTEGER, game.statistics[key] + 1)
}

// Derived from monotonic, persisted facts. No separate reward or duplicate unlock records.
export function achievements(game) {
  return [
    { title: 'First victory', detail: 'Win a battle', unlocked: game.statistics.victories >= 1 },
    { title: 'Forest veteran', detail: 'Win 10 battles', unlocked: game.statistics.victories >= 10 },
    { title: 'Trailblazer', detail: 'Walk 50 tiles', unlocked: game.statistics.steps >= 50 },
    { title: 'Seasoned adventurer', detail: 'Reach level 3', unlocked: game.level >= 3 },
    { title: 'Village hero', detail: 'Claim three quest rewards', unlocked: Object.values(game.quests).filter(q => q.claimed).length >= 3 },
    { title: 'Cave champion', detail: 'Defeat the goblin chieftain', unlocked: bossDefeated(game) }
  ]
}
