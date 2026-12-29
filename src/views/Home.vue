<template>
  <main class="adventure">
    <header><p>LOCAL ADVENTURE · PROTOTYPE</p><h1>Oakwood Chronicles</h1><p>Explore the forest, defeat goblins and return to the village.</p></header>
    <section class="stats" aria-label="Character statistics">
      <div>Health <strong>{{ game.hp }} / 20</strong><progress :value="game.hp" max="20" aria-label="Health"></progress></div>
      <div>Gold <strong>{{ game.gold }}</strong></div><div>XP <strong>{{ game.xp }}</strong></div>
    </section>
    <section class="scene">
      <p>{{ game.location === 'Village' ? '🏡' : '🌲' }}</p><h2>{{ game.location }}</h2>
      <p role="status">{{ !game.hp ? 'You were defeated. Return to the village to recover.' : game.enemy ? 'A goblin approaches! Health: ' + game.enemy + '/9' : game.location === 'Forest' ? 'The path is clear. Explore again or return home.' : 'A safe place to recover before your next adventure.' }}</p>
      <div class="actions">
        <button :disabled="!game.hp || !!game.enemy" @click="act('explore')">Explore forest</button>
        <button :disabled="!game.hp || !game.enemy" @click="act('attack')">Attack goblin</button>
        <button @click="act('rest')">Return &amp; rest</button>
      </div>
    </section>
    <p role="status">{{ saveStatus }}</p>
    <button class="reset" @click="reset">Reset adventure</button>
  </main>
</template>
<script>
import rules from '../game'
const key = 'vue-rpg-save'
export default {
  name: 'home',
  data() { return { game: rules.fresh(), saveStatus: '' } },
  created() {
    try { this.game = rules.load(window.localStorage.getItem(key)); this.saveStatus = 'Progress saves on this device.' }
    catch (_) { this.saveStatus = 'Storage unavailable. Progress will not persist.' }
  },
  methods: {
    save() {
      try { window.localStorage.setItem(key, JSON.stringify(this.game)); this.saveStatus = 'Progress saved on this device.' }
      catch (_) { this.saveStatus = 'Unable to save progress.' }
    },
    act(action) { rules[action](this.game); this.save() },
    reset() { if (window.confirm('Reset all adventure progress?')) { this.game = rules.fresh(); this.save() } }
  }
}
</script>
<style scoped>
.adventure { max-width: 760px; margin: 0 auto; padding: 24px; color: #f1f5e9; background: #172b26; border-radius: 16px; }
header p { color: #c1d6c6; }
.stats { display: flex; flex-wrap: wrap; gap: 12px; margin: 24px 0; }
.stats div { flex: 1 1 120px; padding: 16px; background: #263e34; border-radius: 8px; }
strong, progress { display: block; margin: 8px auto; max-width: 100%; }
.scene { padding: 24px 12px; background: #20382e; border-radius: 12px; }
.scene > p:first-child { font-size: 48px; margin: 0; }
.actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; }
button { font: inherit; font-weight: bold; padding: 12px 16px; border: 0; border-radius: 6px; background: #d9e9b4; color: #172b26; cursor: pointer; }
button:disabled { opacity: .55; cursor: not-allowed; }
button:focus-visible { outline: 3px solid white; outline-offset: 3px; }
.reset { background: transparent; color: #f1f5e9; border: 1px solid #c1d6c6; }
</style>
