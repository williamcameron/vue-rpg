import { discover } from './story.js'
import { reactive, readonly } from 'vue'
import rules, { advanceLevel } from './game.js'
import { describeAction } from './adventureLog.js'
import { itemDefinitions } from './items.js'
import { trade } from './merchant.js'
import { startExpedition, abandonExpedition, claimExpedition, expeditionDetails, expeditionReward } from './expeditions.js'
import { nextRuinRoom, currentRuinRoom } from './ruins.js'
import { craft } from './crafting.js'
import { questDefinitions, acceptQuest, deliverQuest, claimQuest } from './quests.js'

const key = 'vue-rpg-save'
const backupKey = key + '-backup'
const recoveryKey = key + '-recovery'

export function createGameState(getStorage = () => window.localStorage) {
  const state = reactive({ game: rules.fresh(), saveStatus: '', saveWarning: '' })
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
    state.saveWarning = 'Storage is unavailable.'
  }

  function save(nextGame = state.game, reset = false) {
    try {
      const storage = getStorage()
      const current = storage.getItem(key)
      if (current !== (lastRaw ?? null)) {
        state.saveStatus = 'Save changed elsewhere or could not be read. Reload to avoid overwriting it.'
        state.saveWarning = 'The saved adventure changed elsewhere, or could not be read. Your current progress is separate.'
        return false
      }
      const corrupt = current !== null && !rules.decode(current)
      if (corrupt) {
        const recovery = storage.getItem(recoveryKey)
        if (recovery !== null && recovery !== current) {
          state.saveStatus = 'Another recovery copy exists. Original save left intact; progress is not saved.'
          state.saveWarning = 'An existing recovery copy prevents saving safely.'
          return false
        }
        storage.setItem(recoveryKey, current)
      } else if (current !== null && !reset) {
        storage.setItem(backupKey, current)
      }
      const next = JSON.stringify(nextGame)
      storage.setItem(key, next)
      lastRaw = next
      state.saveWarning = ''
      if (reset) {
        try { storage.setItem(backupKey, next) }
        catch (_) {
          state.saveStatus = 'Reset saved, but the previous backup could not be replaced.'
          return true
        }
      }
      state.saveStatus = corrupt ? 'Progress saved. Original invalid save preserved in a recovery copy.' : 'Progress saved on this device.'
      return true
    } catch (_) {
      state.saveStatus = 'Unable to save progress. Any existing save was left intact.'
      state.saveWarning = 'Local storage could not save your progress.'
      return false
    }
  }

  function move(direction) {
    if (!rules.move(state.game, direction)) return false
    save()
    return true
  }

  return {
    state: readonly(state),
    act(action, confirmForfeit = () => true) {
      if (!['explore', 'attack', 'defend', 'potion', 'flee', 'rest', 'leave', 'enterForest', 'enterCave', 'enterIronpeak', 'enterCitadel', 'healAtInn'].includes(action)) return null
      const warning = rules.expeditionWarning(state.game, action)
      if (warning && !confirmForfeit(warning)) return null
      const before = { ...state.game, inventory: { ...state.game.inventory } }
      const previous = JSON.stringify(state.game)
      rules[action](state.game)
      if (JSON.stringify(state.game) !== previous) save()
      const message = describeAction(action, before, state.game)
      const run = state.game.expeditions?.run
      if (before.expeditions?.run?.status === 'active' && run?.status === 'complete') return (message ? message + ' ' : '') + 'Expedition complete! Claim your reward.'
      if (before.expeditions?.run?.status === 'active' && run?.status === 'failed') return (message ? message + ' ' : '') + 'Expedition failed: ' + run.reason
      return message
    },
    questAction(action, id, index) {
      let message
      if (action === 'accept' && acceptQuest(state.game, id)) message = `Quest accepted: ${questDefinitions[id].title}.`
      if (action === 'deliver' && deliverQuest(state.game, id, index)) message = `Delivered ${itemDefinitions[questDefinitions[id].objectives[index].target].name.toLowerCase()}.`
      if (action === 'claim' && claimQuest(state.game, id)) {
        const previousLevel = state.game.level
        advanceLevel(state.game)
        message = `Quest claimed: ${questDefinitions[id].title}. +${questDefinitions[id].rewardGold} gold.`
        if (state.game.level > previousLevel) message += ` Level up! Reached level ${state.game.level}.`
      }
      if (!message) return null
      save()
      return message
    },
    trade(action, id, quantity = 1) {
      const total = trade(state.game, action, id, quantity)
      if (total === null) return null
      save()
      return `${action === 'buy' ? 'Bought' : 'Sold'} ${quantity} × ${itemDefinitions[id].name.toLowerCase()} for ${total} gold.`
    },
    expeditionAction(action, id) {
      const nextGame = { ...state.game }
      const success = action === 'start' ? startExpedition(nextGame, id) :
        action === 'abandon' ? abandonExpedition(nextGame) :
        action === 'claim' ? claimExpedition(nextGame) : false
      if (!success || !save(nextGame)) return null
      state.game = nextGame
      if (action === 'claim') return 'Expedition reward: +' + expeditionReward(nextGame.expeditions.run) + ' gold.'
      return action === 'start' ? 'Expedition started: ' + expeditionDetails(nextGame).name + '.' : 'Expedition abandoned.'
    },
    ruinMove(id) {
      const nextGame = { ...state.game }
      if (!nextRuinRoom(nextGame, id) || !save(nextGame)) return null
      state.game = nextGame
      return 'Entered ' + currentRuinRoom(nextGame).name + '.'
    },
    craft(id) {
      const nextGame = { ...state.game }
      if (!craft(nextGame, id) || !save(nextGame)) return null
      state.game = nextGame
      return 'Crafted ' + itemDefinitions[id].name + '.'
    },
    personalise(name, avatar) {
      if (!rules.personalise(state.game, name, avatar)) return false
      save()
      return true
    },
    specialise(id) {
      if (!rules.specialise(state.game, id)) return false
      save()
      return true
    },
    equip(slot, id) {
      if (!rules.equip(state.game, slot, id)) return null
      save()
      return id === null ? `Unequipped ${slot}.` : `Equipped ${itemDefinitions[id].name}.`
    },
    move,
    travelStep(direction) {
      if (state.saveWarning) return 'paused'
      if (!move(direction)) return 'blocked'
      return state.saveWarning ? 'unsaved' : 'moved'
    },
    discover(choice) {
      const message = discover(state.game, choice)
      if (message) save()
      return message
    },
    retrySave() {
      return !!state.saveWarning && save()
    },
    exportSave() {
      return JSON.stringify(state.game, null, 2)
    },
    importSave(raw, confirmReplace) {
      const decoded = rules.decode(raw)
      if (!decoded) {
        state.saveStatus = 'Import rejected. Choose a valid Oakwood Chronicles save in version 1 or 2.'
        return false
      }
      if (!confirmReplace()) {
        state.saveStatus = 'Import cancelled. Your adventure was not changed.'
        return false
      }
      if (!save(decoded.game)) return false
      state.game = decoded.game
      state.saveStatus = 'Backup imported. ' + state.saveStatus
      return true
    },
    reset() {
      const nextGame = rules.fresh()
      if (!save(nextGame, true)) return false
      state.game = nextGame
      return true
    }
  }
}

export const gameState = createGameState()
