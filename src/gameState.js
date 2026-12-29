import { reactive, readonly } from 'vue'
import rules from './game.js'
import { describeAction } from './adventureLog.js'

const key = 'vue-rpg-save'
const backupKey = key + '-backup'
const recoveryKey = key + '-recovery'

export function createGameState(getStorage = () => window.localStorage) {
  const state = reactive({ game: rules.fresh(), saveStatus: '' })
  let lastRaw

  try {
    const storage = getStorage()
    lastRaw = storage.getItem(key)
    const decoded = rules.decode(lastRaw)
    if (decoded) {
      state.game = decoded.game
      state.saveStatus = decoded.migrated ? 'Older save loaded. Your progress will upgrade on the next save.' : 'Progress saves on this device.'
    } else if (lastRaw !== null) {
      const backup = rules.decode(storage.getItem(backupKey))
      if (backup) state.game = backup.game
      state.saveStatus = backup
        ? 'Invalid save. Recovered the last valid backup; the original will be preserved.'
        : 'Invalid or unsupported save. Starting in memory; the original will be preserved.'
    } else {
      state.saveStatus = 'Progress saves on this device.'
    }
  } catch (_) {
    state.saveStatus = 'Storage unavailable. Progress will not persist.'
  }

  function save(reset = false) {
    try {
      const storage = getStorage()
      const current = storage.getItem(key)
      if (current !== (lastRaw ?? null)) {
        state.saveStatus = 'Save changed elsewhere or could not be read. Reload to avoid overwriting it.'
        return
      }
      const corrupt = current !== null && !rules.decode(current)
      if (corrupt) {
        const recovery = storage.getItem(recoveryKey)
        if (recovery !== null && recovery !== current) {
          state.saveStatus = 'Another recovery copy exists. Original save left intact; progress is not saved.'
          return
        }
        storage.setItem(recoveryKey, current)
      } else if (current !== null && !reset) {
        storage.setItem(backupKey, current)
      }
      const next = JSON.stringify(state.game)
      storage.setItem(key, next)
      lastRaw = next
      if (reset) {
        try { storage.setItem(backupKey, next) }
        catch (_) {
          state.saveStatus = 'Reset saved, but the previous backup could not be replaced.'
          return
        }
      }
      state.saveStatus = corrupt ? 'Progress saved. Original invalid save preserved in a recovery copy.' : 'Progress saved on this device.'
    } catch (_) {
      state.saveStatus = 'Unable to save progress. Any existing save was left intact.'
    }
  }

  return {
    state: readonly(state),
    act(action) {
      if (!['explore', 'attack', 'rest'].includes(action)) return null
      const before = { ...state.game }
      const previous = JSON.stringify(state.game)
      rules[action](state.game)
      if (JSON.stringify(state.game) !== previous) save()
      return describeAction(action, before, state.game)
    },
    reset() {
      state.game = rules.fresh()
      save(true)
    }
  }
}

export const gameState = createGameState()
