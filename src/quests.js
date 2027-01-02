import { removeItem } from './items.js'
import { villageNpcs, canTalkToNpc, villageDialogue } from './villageMap.js'

export const caveQuestId = 'cave-champion'
export const caveUnlockHint = 'Reach level 3 and claim Forest supplies, then accept The cave champion from Elder Mira.'

export const ironpeakUnlockHint = 'Reach level 8 and claim The cave champion from Elder Mira to unlock Ironpeak Pass.'
export const regionEntryLevels = { Cave: 3, Ironpeak: 8, Citadel: 10 }
export const caveReady = game => game.level >= regionEntryLevels.Cave && game.quests['forest-supplies']?.claimed === true
export const caveUnlocked = game => caveReady(game) && !!game.quests[caveQuestId]
export const bossDefeated = game => game.quests[caveQuestId]?.progress[0] === 1
export const ironpeakUnlocked = game => game.level >= regionEntryLevels.Ironpeak && caveReady(game) && game.quests[caveQuestId]?.claimed === true

export const finalQuestId = 'citadel-regent'
const cavernHint = 'Reach level 4 and claim The cave champion to explore deeper cave quests.'
const cavernReady = game => game.level >= 4 && game.quests[caveQuestId]?.claimed === true
export const citadelUnlockHint = 'Reach level 10, claim Highland patrol and Forged in the peaks, then accept The citadel regent from Elder Mira.'
const citadelReady = game => game.level >= regionEntryLevels.Citadel && ironpeakUnlocked(game) &&
  game.quests['highland-patrol']?.claimed === true && game.quests['ironpeak-ore']?.claimed === true
export const citadelUnlocked = game => citadelReady(game) && !!game.quests[finalQuestId]
export const finalBossDefeated = game => game.quests[finalQuestId]?.progress[0] === 1

export const questDefinitions = {
  'forest-supplies': {
    title: 'Forest supplies', giver: 'elder', rewardGold: 6,
    description: 'Help Elder Mira make the forest safer and bring supplies to Merchant Bram.',
    offer: 'The forest is growing dangerous. Defeat a goblin and bring moss gel to Bram for the village supplies.',
    objectives: [
      { type: 'kill', target: 'goblin', quantity: 1, label: 'Defeat a goblin' },
      { type: 'collect', target: 'moss-gel', quantity: 1, label: 'Collect moss gel from a slime' },
      { type: 'deliver', target: 'moss-gel', quantity: 1, npc: 'merchant', label: 'Deliver moss gel to Merchant Bram' }
    ]
  },
  'wolf-watch': {
    title: 'Wolf watch', giver: 'elder', rewardGold: 9,
    description: 'Protect the village paths by defeating two wild wolves in the forest.',
    offer: 'Travellers have reported wolves on the woodland paths. Can you drive two of them away?',
    objectives: [
      { type: 'kill', target: 'wild-wolf', quantity: 2, label: 'Defeat wild wolves' }
    ]
  },
  'beetle-shell': {
    title: 'A sturdy shell', giver: 'merchant', rewardGold: 8,
    description: 'Collect a stone beetle shell and deliver it to Merchant Bram.',
    offer: 'I am experimenting with sturdier gear. Bring me a fresh stone beetle shell from the forest.',
    objectives: [
      { type: 'collect', target: 'beetle-shell', quantity: 1, label: 'Collect a beetle shell from a stone beetle' },
      { type: 'deliver', target: 'beetle-shell', quantity: 1, npc: 'merchant', label: 'Deliver the shell to Merchant Bram' }
    ]
  },
  [caveQuestId]: {
    title: 'The cave champion', giver: 'elder', rewardGold: 15, requires: caveReady, unlockHint: caveUnlockHint,
    description: 'Enter Goblin Cave and defeat its chieftain.',
    offer: 'You have proved yourself. Head to the cave at the far end of the forest and defeat the chieftain.',
    objectives: [
      { type: 'kill', target: 'goblin-chieftain', quantity: 1, label: 'Defeat the goblin chieftain' }
    ]
  },
  'highland-patrol': {
    title: 'Highland patrol', giver: 'elder', rewardGold: 45, requires: ironpeakUnlocked, unlockHint: ironpeakUnlockHint,
    description: 'Clear the mountain route by defeating two frost wolves and a crag troll.',
    offer: 'Ironpeak Pass is open, but frost wolves and a troll still threaten travellers. Make the mountain safe.',
    objectives: [
      { type: 'kill', target: 'frost-wolf', quantity: 2, label: 'Defeat frost wolves' },
      { type: 'kill', target: 'crag-troll', quantity: 1, label: 'Defeat a crag troll' }
    ]
  },
  'ironpeak-ore': {
    title: 'Forged in the peaks', giver: 'merchant', rewardGold: 35, requires: ironpeakUnlocked, unlockHint: ironpeakUnlockHint,
    description: 'Collect two pieces of Ironpeak ore from sentinels and deliver them to Merchant Bram.',
    offer: 'The iron sentinels hold rare mountain ore. Bring me two pieces and I will pay you well.',
    objectives: [
      { type: 'collect', target: 'ironpeak-ore', quantity: 2, label: 'Collect Ironpeak ore from sentinels' },
      { type: 'deliver', target: 'ironpeak-ore', quantity: 2, npc: 'merchant', label: 'Deliver Ironpeak ore to Merchant Bram' }
    ]
  },
  'cavern-survey': {
    title: 'Cavern survey', giver: 'elder', rewardGold: 20, requires: cavernReady, unlockHint: cavernHint,
    description: 'Clear the deeper paths of two stone crawlers.',
    offer: 'Clear the deeper paths of two stone crawlers.',
    objectives: [
      { type: 'kill', target: 'stone-crawler', quantity: 2, label: 'Defeat stone crawlers' }
    ]
  },
  'echo-crystals': {
    title: 'Echo crystals', giver: 'merchant', rewardGold: 25, requires: cavernReady, unlockHint: cavernHint,
    description: 'Bring Bram two crystals dropped by shadow acolytes.',
    offer: 'Bring Bram two crystals dropped by shadow acolytes.',
    objectives: [
      { type: 'collect', target: 'echo-crystal', quantity: 2, label: 'Collect echo crystals' },
      { type: 'deliver', target: 'echo-crystal', quantity: 2, npc: 'merchant', label: 'Deliver echo crystals to Bram' }
    ]
  },
  'brute-threat': {
    title: 'Brute threat', giver: 'elder', rewardGold: 30, requires: cavernReady, unlockHint: cavernHint,
    description: 'Defeat two cavern brutes in the cave depths.',
    offer: 'Defeat two cavern brutes in the cave depths.',
    objectives: [
      { type: 'kill', target: 'cavern-brute', quantity: 2, label: 'Defeat cavern brutes' }
    ]
  },
  'rime-research': {
    title: 'Rime research', giver: 'merchant', rewardGold: 40, requires: ironpeakUnlocked, unlockHint: ironpeakUnlockHint,
    description: 'Collect two rime crystals from snow wraiths for Bram.',
    offer: 'Collect two rime crystals from snow wraiths for Bram.',
    objectives: [
      { type: 'collect', target: 'rime-crystal', quantity: 2, label: 'Collect rime crystals' },
      { type: 'deliver', target: 'rime-crystal', quantity: 2, npc: 'merchant', label: 'Deliver rime crystals to Bram' }
    ]
  },
  'giant-watch': {
    title: 'Giant watch', giver: 'elder', rewardGold: 50, requires: ironpeakUnlocked, unlockHint: ironpeakUnlockHint,
    description: 'Defeat two ridge giants to secure the mountain trail.',
    offer: 'Defeat two ridge giants to secure the mountain trail.',
    objectives: [
      { type: 'kill', target: 'ridge-giant', quantity: 2, label: 'Defeat ridge giants' }
    ]
  },
  'citadel-vanguard': {
    title: 'Citadel vanguard', giver: 'elder', rewardGold: 60, requires: citadelReady, unlockHint: citadelUnlockHint,
    description: 'Defeat two citadel hounds and one rune knight.',
    offer: 'Defeat two citadel hounds and one rune knight.',
    objectives: [
      { type: 'kill', target: 'citadel-hound', quantity: 2, label: 'Defeat citadel hounds' },
      { type: 'kill', target: 'rune-knight', quantity: 1, label: 'Defeat a rune knight' }
    ]
  },
  'void-essence': {
    title: 'Void research', giver: 'merchant', rewardGold: 55, requires: citadelReady, unlockHint: citadelUnlockHint,
    description: 'Bring Bram two void essences recovered from void mages.',
    offer: 'Bring Bram two void essences recovered from void mages.',
    objectives: [
      { type: 'collect', target: 'void-essence', quantity: 2, label: 'Collect void essences' },
      { type: 'deliver', target: 'void-essence', quantity: 2, npc: 'merchant', label: 'Deliver void essences to Bram' }
    ]
  },
  'rune-watch': {
    title: 'Rune watch', giver: 'elder', rewardGold: 65, requires: citadelReady, unlockHint: citadelUnlockHint,
    description: 'Break the citadel guard by defeating two rune knights.',
    offer: 'Break the citadel guard by defeating two rune knights.',
    objectives: [
      { type: 'kill', target: 'rune-knight', quantity: 2, label: 'Defeat rune knights' }
    ]
  },
  [finalQuestId]: {
    title: 'The citadel regent', giver: 'elder', rewardGold: 100, requires: citadelReady, unlockHint: citadelUnlockHint,
    description: 'Defeat the regent at the heart of the Dark Citadel and return to Mira.',
    offer: 'Defeat the regent at the heart of the Dark Citadel and return to Mira.',
    objectives: [
      { type: 'kill', target: 'citadel-regent', quantity: 1, label: 'Defeat the citadel regent' }
    ]
  }
}

const definition = id => typeof id === 'string' && Object.hasOwn(questDefinitions, id) ? questDefinitions[id] : null
const nearNpc = (game, id) => canTalkToNpc(game, villageNpcs.find(npc => npc.id === id))
const isComplete = (quest, state) => quest.objectives.every((objective, index) => state.progress[index] === objective.quantity)

export function questRequirementsMet(game, id) {
  const quest = definition(id)
  return !!quest && (!quest.requires || quest.requires(game))
}

export function questStatus(game, id) {
  const quest = definition(id)
  if (!quest) return null
  const state = game.quests[id]
  if (!state) return questRequirementsMet(game, id) ? 'Available' : 'Locked'
  if (state.claimed) return 'Claimed'
  return isComplete(quest, state) ? 'Complete' : 'In progress'
}

// Keep actionable quests visible while retaining every locked and claimed quest.
export function questJournalGroups(game) {
  const groups = { active: [], locked: [], claimed: [] }
  for (const entry of Object.entries(questDefinitions)) {
    const status = questStatus(game, entry[0])
    groups[status === 'Locked' ? 'locked' : status === 'Claimed' ? 'claimed' : 'active'].push(entry)
  }
  return groups
}

export function canAcceptQuest(game, id) {
  const quest = definition(id)
  return !!quest && questStatus(game, id) === 'Available' && nearNpc(game, quest.giver)
}

export function acceptQuest(game, id) {
  if (!canAcceptQuest(game, id)) return false
  game.quests[id] = { progress: definition(id).objectives.map(() => 0), claimed: false }
  return true
}

// Only actual victories and successfully added loot count; accepting later is not retroactive.
export function recordVictory(game, enemyId, gainedItems) {
  for (const id of Object.keys(game.quests)) {
    if (questStatus(game, id) !== 'In progress') continue
    const quest = definition(id)
    const state = game.quests[id]
    quest.objectives.forEach((objective, index) => {
      const gained = objective.type === 'kill' && objective.target === enemyId ? 1
        : objective.type === 'collect' ? gainedItems[objective.target] ?? 0 : 0
      state.progress[index] = Math.min(objective.quantity, state.progress[index] + gained)
    })
  }
}

export function canDeliverQuest(game, id, index) {
  const quest = definition(id)
  if (!quest || !Number.isSafeInteger(index) || questStatus(game, id) !== 'In progress') return false
  const objective = quest.objectives[index]
  const progress = game.quests[id].progress
  if (objective?.type !== 'deliver' || progress[index] !== 0 || !nearNpc(game, objective.npc) ||
    !quest.objectives.slice(0, index).every((prior, i) => progress[i] === prior.quantity)) return false
  const owned = game.inventory[objective.target]
  const reserved = Object.values(game.equipment).includes(objective.target) ? 1 : 0
  return Number.isSafeInteger(owned) && owned - reserved >= objective.quantity
}

export function deliverQuest(game, id, index) {
  if (!canDeliverQuest(game, id, index)) return false
  const objective = definition(id).objectives[index]
  if (!removeItem(game.inventory, objective.target, objective.quantity)) return false
  game.quests[id].progress[index] = objective.quantity
  return true
}

export function canClaimQuest(game, id) {
  const quest = definition(id)
  return !!quest && questStatus(game, id) === 'Complete' && nearNpc(game, quest.giver) &&
    Number.isSafeInteger(game.gold) && game.gold >= 0 && quest.rewardGold <= Number.MAX_SAFE_INTEGER - game.gold
}

export function claimQuest(game, id) {
  if (!canClaimQuest(game, id)) return false
  game.gold += definition(id).rewardGold
  game.quests[id].claimed = true
  return true
}

// Conversations are derived from the same quest rules as the journal, not stored scripts.
export function npcConversation(game, npcId) {
  const greeting = villageDialogue(game, npcId)
  if (!greeting) return null

  const quests = []
  for (const [id, quest] of Object.entries(questDefinitions)) {
    const status = questStatus(game, id)
    const choices = []
    const isGiver = quest.giver === npcId
    const deliveries = status === 'In progress'
      ? quest.objectives.flatMap((objective, index) =>
        objective.type === 'deliver' && objective.npc === npcId && game.quests[id].progress[index] < objective.quantity
          ? [{ objective, index }] : [])
      : []
    if (!isGiver && !deliveries.length) continue

    let message
    if (isGiver) {
      if (status === 'Locked') {
        message = quest.unlockHint
      } else if (status === 'Available') {
        message = quest.offer + ' Reward: ' + quest.rewardGold + ' gold.'
        if (canAcceptQuest(game, id)) choices.push({ action: 'accept', label: 'Accept quest' })
      } else if (status === 'Complete') {
        message = 'You have completed every objective. Your reward is ' + quest.rewardGold + ' gold.'
        if (canClaimQuest(game, id)) choices.push({ action: 'claim', label: 'Claim reward' })
        else message += ' You cannot carry any more gold right now.'
      } else if (status === 'Claimed') {
        message = 'Thank you again for your help.'
      } else {
        const remaining = quest.objectives.filter((objective, index) => game.quests[id].progress[index] < objective.quantity)
        message = 'Still to do: ' + remaining.map(objective => objective.label).join(' · ') + '.'
      }
    } else {
      message = 'I am waiting for your delivery.'
    }

    for (const { objective, index } of deliveries) {
      if (canDeliverQuest(game, id, index)) choices.push({ action: 'deliver', index, label: objective.label })
      else message += ' Complete the earlier objectives and bring the required item before delivering.'
    }
    quests.push({ id, title: quest.title, status, message, choices })
  }
  return { greeting, name: villageNpcs.find(npc => npc.id === npcId).name, quests }
}

// Absent quest state is handled by the caller for older saves. Explicit state must be valid.
export function decodeQuests(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const quests = {}
  for (const [id, state] of Object.entries(raw)) {
    const quest = definition(id)
    if (!quest || !state || typeof state.claimed !== 'boolean' || !Array.isArray(state.progress) ||
      state.progress.length !== quest.objectives.length) return null
    for (const [index, objective] of quest.objectives.entries()) {
      const count = state.progress[index]
      if (!Number.isSafeInteger(count) || count < 0 || count > objective.quantity) return null
      if (objective.type === 'deliver' && count !== 0 &&
        (count !== objective.quantity || !quest.objectives.slice(0, index).every((prior, i) => state.progress[i] === prior.quantity))) return null
    }
    if (state.claimed && !isComplete(quest, state)) return null
    quests[id] = { progress: [...state.progress], claimed: state.claimed }
  }
  return quests
}
