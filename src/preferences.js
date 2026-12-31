const key = 'vue-rpg-preferences'

export function readPreferences(getStorage = () => window.localStorage) {
  try {
    const saved = JSON.parse(getStorage().getItem(key))
    return { sound: saved?.sound === true, motion: saved?.motion !== false, ...(typeof saved?.trackedQuest === 'string' ? { trackedQuest: saved.trackedQuest } : {}), ...(saved?.hideGuide === true ? { hideGuide: true } : {}) }
  } catch (_) {
    return { sound: false, motion: true }
  }
}

export function savePreferences(preferences, getStorage = () => window.localStorage) {
  try {
    getStorage().setItem(key, JSON.stringify({ sound: preferences.sound === true, motion: preferences.motion !== false, ...(typeof preferences.trackedQuest === 'string' ? { trackedQuest: preferences.trackedQuest } : {}), ...(preferences.hideGuide === true ? { hideGuide: true } : {}) }))
    return true
  } catch (_) {
    return false
  }
}

let context
// A short original noise burst, never music. Only call from an enabled user action.
export async function playCombatSound(victory = false) {
  try {
    if (!window.AudioContext) return
    context ??= new window.AudioContext()
    if (context.state !== 'running') await context.resume()
    const duration = victory ? .18 : .09
    const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate)
    const samples = buffer.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length)
    const source = context.createBufferSource()
    const filter = context.createBiquadFilter()
    const gain = context.createGain()
    source.buffer = buffer
    filter.type = 'lowpass'
    filter.frequency.value = victory ? 2100 : 480
    gain.gain.value = .08
    source.connect(filter).connect(gain).connect(context.destination)
    source.start()
  } catch (_) {
    // Audio may be unavailable or blocked. Gameplay must still work.
  }
}
