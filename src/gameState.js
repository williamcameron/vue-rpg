import { reactive, readonly } from 'vue'
import rules from './game.js'
import { describeAction } from './adventureLog.js'

const key = 'vue-rpg-save'

export function createGameState(getStorage = () => window.localStorage) {
  const state = reactive({ game: rules.fresh(), saveStatus: '' })

  try {
    state.game = rules.load(getStorage().getItem(key))
    state.saveStatus = 'Progress saves on this device.'
  } catch (_) {
    state.saveStatus = 'Storage unavailable. Progress will not persist.'
  }

  function save() {
    try {
      getStorage().setItem(key, JSON.stringify(state.game))
      state.saveStatus = 'Progress saved on this device.'
    } catch (_) {
      state.saveStatus = 'Unable to save progress.'
    }
  }

  return {
    state: readonly(state),
    act(action) {
      if (!['explore', 'attack', 'rest'].includes(action)) return null
      const before = { ...state.game }
      rules[action](state.game)
      save()
      return describeAction(action, before, state.game)
    },
    reset() {
      state.game = rules.fresh()
      save()
    }
  }
}

export const gameState = createGameState()
