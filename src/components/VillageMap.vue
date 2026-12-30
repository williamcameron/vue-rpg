<template>
  <figure class="village-map" :class="{ 'forest-map': location === 'Forest' }">
    <div class="map-top">
      <strong>{{ location === 'Village' ? 'Oakwood Village' : 'Whispering Forest' }} map</strong>
      <span class="map-mode"><span v-if="enemy" aria-hidden="true">{{ enemy.icon }} </span>{{ enemy ? enemy.name : 'Exploration' }}</span>
    </div>
    <div class="tile-grid" aria-hidden="true"
         :style="{ gridTemplateColumns: 'repeat(' + rows[0].length + ', minmax(0, 1fr))' }">
      <template v-for="(row, y) in rows" :key="y">
        <div v-for="(tile, x) in row" :key="x" class="tile"
             :class="['terrain-' + tiles[tile].kind, { 'gate-tile': x === 0 && y === 0 }]" :title="tileTitle(tile, x, y)">
          <span v-if="tiles[tile].icon" class="terrain-icon">{{ tiles[tile].icon }}</span>
          <span v-if="npcAt(x, y)" class="npc-marker">!</span>
          <span v-if="enemyAt(x, y)" class="encounter-marker">{{ enemyAt(x, y).icon }}</span>
          <span v-if="x === 0 && y === 0" class="gate-marker">⇄</span>
          <span v-if="displayPosition.x === x && displayPosition.y === y" class="player-marker">◆</span>
        </div>
      </template>
    </div>
    <figcaption>
      <div class="map-legend">
        <span><i class="legend-player">◆</i> You</span>
        <span><i class="gate-legend">⇄</i> Gate</span>
        <span v-if="location === 'Village'"><i class="npc-legend">!</i> Villager</span>
        <span v-else><i class="encounter-legend">⚔</i> Enemy sites</span>
        <span><i class="legend-path"></i> Path</span>
        <span><i class="legend-grass"></i> Grass</span>
        <span v-if="location === 'Village'"><i class="legend-structure">🏠</i> Buildings</span>
        <span><i class="legend-structure">🌳</i> Trees</span>
        <span v-if="location === 'Village'"><i class="legend-structure">⛲</i> Well</span>
      </div>
      <p class="map-caption">Your location: tile ({{ displayPosition.x }}, {{ displayPosition.y }}). The region gate is at tile (0, 0).</p>
      <p v-if="location === 'Forest'" class="map-caption">Encounter sites: {{ encounterSites }}</p>
      <p v-if="positionAdjusted" class="map-caption">Saved position is not on a walkable tile; showing the entrance without changing your save.</p>
    </figcaption>
  </figure>
</template>

<script>
import { regionRows, villageTiles, regionDisplayPosition, villageNpcs } from '../villageMap.js'
import { enemyById, forestEncounters, forestEnemyAt } from '../enemies.js'

export default {
  name: 'VillageMap',
  props: { position: { type: Object, required: true }, location: { type: String, required: true }, enemy: { type: Object, default: null } },
  data() { return { tiles: villageTiles } },
  methods: {
    npcAt(x, y) { return this.location === 'Village' ? villageNpcs.find(npc => npc.x === x && npc.y === y) : undefined },
    enemyAt(x, y) { return this.location === 'Forest' ? forestEnemyAt(x, y) : undefined },
    tileTitle(tile, x, y) {
      const enemy = this.enemyAt(x, y)
      if (x === 0 && y === 0) return enemy ? 'Region gate · ' + enemy.name : 'Region gate'
      return enemy?.name ?? this.npcAt(x, y)?.name ?? this.tiles[tile].label
    }
  },
  computed: {
    rows() { return regionRows[this.location] },
    encounterSites() { return forestEncounters.map(site => enemyById(site.enemyId).name + ' (' + site.x + ', ' + site.y + ')').join(' · ') },
    displayPosition() { return regionDisplayPosition(this.location, this.position) },
    positionAdjusted() { return this.displayPosition !== this.position }
  }
}
</script>

<style scoped>
.village-map { margin: 0; padding: 14px; border-bottom: 1px solid #34483e; background: #15251e; }
.map-top { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
.map-top strong { color: #e9d39d; font-size: .95rem; }
.map-mode { font-size: .75rem; color: #b0c1b5; }
.tile-grid { display: grid; gap: 2px; padding: 5px; border: 2px solid #51634c; border-radius: 9px; background: #26372b; }
.tile { min-width: 0; aspect-ratio: 1; display: grid; place-items: center; position: relative; border-radius: 3px; overflow: hidden; }
.terrain-grass { background: radial-gradient(circle at 28% 28%, #83a361 0 7%, transparent 8%), linear-gradient(145deg, #577c48, #3f643b); }
.terrain-path { background: repeating-linear-gradient(35deg, #bc9d6e 0 9px, #b59766 9px 12px); }
.terrain-tree { background: radial-gradient(ellipse at bottom, #223e2c 0 50%, #376044 80%); }
.terrain-building { background: linear-gradient(150deg, #817458, #514d3e); box-shadow: inset 0 0 0 1px #b5a27a; }
.terrain-well { background: radial-gradient(circle, #7c9aa0 0 35%, #465b52 36% 54%, #597b45 55%); }
.terrain-icon { font-size: clamp(.9rem, 3vw, 1.85rem); line-height: 1; filter: drop-shadow(0 2px 1px #16211980); }
.player-marker { display: grid; place-items: center; width: 68%; height: 68%; border-radius: 50%; border: 2px solid #fff0b0; background: #233228; color: #ffe09a; font-size: clamp(.7rem, 2.5vw, 1.35rem); box-shadow: 0 0 0 2px #253328, 0 2px 4px #162119; }
.npc-marker, .npc-legend { background: #f5d784; color: #2a2314; border-radius: 50%; font-weight: 800; }
.npc-marker { position: absolute; top: 2px; right: 2px; display: grid; place-items: center; width: 15px; height: 15px; font-size: 11px; line-height: 1; box-shadow: 0 1px 3px #162119; }
.forest-map { background: #102219; }
.forest-map .terrain-grass { background: radial-gradient(circle at 65% 65%, #63884d 0 9%, transparent 10%), linear-gradient(145deg, #435f38, #2e4c32); }
.gate-tile { box-shadow: inset 0 0 0 2px #f5d784; }
.gate-marker, .gate-legend { background: #243d41; color: #f5d784; border: 1px solid #f5d784; }
.gate-marker { position: absolute; z-index: 1; top: 1px; right: 1px; display: grid; place-items: center; width: 16px; height: 16px; border-radius: 3px; font-size: 11px; line-height: 1; }
.encounter-marker, .encounter-legend { background: #533b32; color: #ffe1b0; border: 1px solid #ffc77d; }
.encounter-marker { position: absolute; bottom: 1px; left: 1px; z-index: 1; display: grid; place-items: center; width: clamp(15px, 3vw, 25px); aspect-ratio: 1; border-radius: 4px; font-size: clamp(11px, 2vw, 18px); line-height: 1; }
.map-legend { display: flex; flex-wrap: wrap; gap: 8px 14px; margin-top: 12px; font-size: .78rem; color: #e4eee4; }
.map-legend span { display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; }
.map-legend i { display: inline-grid; width: 16px; height: 16px; place-items: center; font-style: normal; border-radius: 3px; }
.legend-player { background: #233228; color: #ffe09a; border: 1px solid #fff0b0; }
.legend-path { background: #bc9d6e; }
.legend-grass { background: #577c48; }
.legend-structure { font-size: .9rem; }
.map-caption { margin: 9px 0 0; color: #b0c1b5; font-size: .8rem; }
@media (max-width: 480px) {
  .village-map { padding: 9px; }
  .tile-grid { gap: 1px; padding: 3px; }
  .map-legend { gap: 7px 10px; }
}
</style>
