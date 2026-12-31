<template>
  <figure class="village-map" :class="{ 'forest-map': location === 'Forest', 'cave-map': location === 'Cave', 'ironpeak-map': location === 'Ironpeak', 'citadel-map': location === 'Citadel' }">
    <div class="map-top">
      <strong>{{ regionNames[location] }} map</strong>
      <span class="map-mode">{{ enemy ? enemy.name : 'Exploration' }}</span>
    </div>
    <div class="tile-grid" aria-hidden="true"
         :style="{ gridTemplateColumns: 'repeat(' + rows[0].length + ', minmax(0, 1fr))' }">
      <template v-for="(row, y) in rows" :key="y">
        <div v-for="(tile, x) in row" :key="x" class="tile"
             :class="['terrain-' + tiles[tile].kind, { 'gate-tile': isGate(x, y), 'objective-tile': objective?.region === location && objective.x === x && objective.y === y }]" :title="tileTitle(tile, x, y)">
          <PixelSprite v-if="terrainSprites[tile]" :name="terrainSprites[tile]" class="terrain-icon" />
          <span v-if="npcAt(x, y)" class="npc-marker">!</span>
          <span v-if="enemyAt(x, y)" class="encounter-marker"><PixelSprite :name="enemyAt(x, y).id" /></span>
          <span v-if="isGate(x, y)" class="gate-marker">⇄</span>
          <span v-if="objective?.region === location && objective.x === x && objective.y === y" class="objective-marker">★</span>
          <span v-if="displayPosition.x === x && displayPosition.y === y" class="player-marker"><PixelSprite name="player" /></span>
        </div>
      </template>
    </div>
    <figcaption>
      <details class="map-details"><summary>Map legend &amp; coordinates</summary>
      <div class="map-legend">
        <span><i class="legend-player"><PixelSprite name="player" /></i> You</span>
        <span><i class="gate-legend">⇄</i> Gate</span>
        <span v-if="objective"><i class="gate-legend">★</i> Objective</span>
        <span v-if="location === 'Village'"><i class="npc-legend">!</i> Villager</span>
        <span v-else><i class="encounter-legend">⚔</i> Enemy sites</span>
        <span><i class="legend-path"></i> Path</span>
        <span v-if="location === 'Village' || location === 'Forest'"><i class="legend-grass"></i> Grass</span>
        <span v-if="location === 'Ironpeak'"><i class="legend-snow"></i> Snow</span>
        <span v-if="location === 'Citadel'"><i class="legend-flagstone"></i> Flagstone</span>
        <span v-if="location === 'Village'"><i class="legend-structure"><PixelSprite name="cottage" /></i> Buildings</span>
        <span v-if="location === 'Village' || location === 'Forest'"><i class="legend-structure"><PixelSprite name="tree" /></i> Trees</span>
        <span v-else-if="location === 'Citadel'"><i class="legend-battlement"></i> Battlement</span>
        <span v-else><i class="legend-structure"><PixelSprite name="rock" /></i> Rock walls</span>
        <span v-if="location === 'Village'"><i class="legend-structure"><PixelSprite name="well" /></i> Well</span>
      </div>
      <p class="map-caption">Your location: tile ({{ displayPosition.x }}, {{ displayPosition.y }}). The region gate is at tile (0, 0).</p>
      <p v-if="location === 'Forest'" class="map-caption">Goblin Cave entrance: ({{ caveEntrance.x }}, {{ caveEntrance.y }}) · {{ caveUnlocked ? 'Unlocked' : 'Locked' }}.</p>
      <p v-if="location === 'Cave'" class="map-caption">Ironpeak Pass entrance: ({{ ironpeakEntrance.x }}, {{ ironpeakEntrance.y }}) · {{ ironpeakUnlocked ? 'Unlocked' : 'Locked' }}.</p>
      <p v-if="location === 'Ironpeak'" class="map-caption">Dark Citadel entrance: ({{ citadelEntrance.x }}, {{ citadelEntrance.y }}) · {{ citadelUnlocked ? 'Unlocked' : 'Locked' }}.</p>
      <p v-if="location === 'Village'" class="map-caption">Villagers: {{ npcSites }} · Inn ({{ villageInn.x }}, {{ villageInn.y }})</p>
      <p v-if="location !== 'Village'" class="map-caption">Encounter sites: {{ encounterSites }}</p>
      <p v-if="positionAdjusted" class="map-caption">Saved position is not on a walkable tile; showing the entrance without changing your save.</p>
    </details>
    </figcaption>
  </figure>
</template>

<script>
import { regionRows, villageTiles, regionDisplayPosition, villageNpcs, villageInn, regionNames, caveEntrance, ironpeakEntrance, citadelEntrance } from '../villageMap.js'
import { enemyById, regionEncounters, enemyAt } from '../enemies.js'
import PixelSprite from './PixelSprite.vue'

export default {
  name: 'VillageMap',
  components: { PixelSprite },
  props: { objective: { type: Object, default: null }, caveUnlocked: Boolean, ironpeakUnlocked: Boolean, citadelUnlocked: Boolean, bossDefeated: Boolean, finalBossDefeated: Boolean, position: { type: Object, required: true }, location: { type: String, required: true }, enemy: { type: Object, default: null } },
  data() { return { tiles: villageTiles, regionNames, villageInn, caveEntrance, ironpeakEntrance, citadelEntrance, terrainSprites: { t: 'tree', c: 'cottage', i: 'inn', w: 'well', s: 'workshop', r: 'rock' } } },
  methods: {
    npcAt(x, y) { return this.location === 'Village' ? villageNpcs.find(npc => npc.x === x && npc.y === y) : undefined },
    enemyAt(x, y) {
      const enemy = enemyAt(this.location, x, y)
      return this.defeatedBoss(enemy?.id) ? undefined : enemy
    },
    defeatedBoss(id) { return (this.bossDefeated && id === 'goblin-chieftain') || (this.finalBossDefeated && id === 'citadel-regent') },
    isGate(x, y) { return (x === 0 && y === 0) || (this.location === 'Forest' && x === caveEntrance.x && y === caveEntrance.y) || (this.location === 'Cave' && x === ironpeakEntrance.x && y === ironpeakEntrance.y) || (this.location === 'Ironpeak' && x === citadelEntrance.x && y === citadelEntrance.y) },
    tileTitle(tile, x, y) {
      const enemy = this.enemyAt(x, y)
      if (this.location === 'Forest' && x === caveEntrance.x && y === caveEntrance.y) return 'Goblin Cave entrance'
      if (this.location === 'Cave' && x === ironpeakEntrance.x && y === ironpeakEntrance.y) return 'Ironpeak Pass entrance'
      if (this.location === 'Ironpeak' && x === citadelEntrance.x && y === citadelEntrance.y) return 'Dark Citadel entrance'
      if (x === 0 && y === 0) return enemy ? 'Region gate · ' + enemy.name : 'Region gate'
      return enemy?.name ?? this.npcAt(x, y)?.name ?? this.tiles[tile].label
    }
  },
  computed: {
    rows() { return regionRows[this.location] },
    npcSites() { return villageNpcs.map(npc => npc.name + ' (' + npc.x + ', ' + npc.y + ')').join(' · ') },
    encounterSites() { return (regionEncounters[this.location] ?? []).filter(site => !this.defeatedBoss(site.enemyId)).map(site => enemyById(site.enemyId).name + ' (' + site.x + ', ' + site.y + ')').join(' · ') },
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
.terrain-icon { width: 85%; height: 85%; filter: drop-shadow(0 2px 1px #16211980); }
.cave-map { background: #26222e; }
.cave-map .tile-grid { background: #342e3a; border-color: #7c7085; }
.cave-map .terrain-path { background: repeating-linear-gradient(90deg, #69616a 0 8px, #777078 8px 12px); }
.terrain-rock { background: #433d49; }
.ironpeak-map { background: #1c2e3b; }
.ironpeak-map .tile-grid { background: #405767; border-color: #91a8b6; }
.ironpeak-map .terrain-path { background: repeating-linear-gradient(45deg, #a6b6bf 0 8px, #b5c4cb 8px 11px); }
.ironpeak-map .terrain-rock { background: #607384; }
.terrain-snow { background: radial-gradient(circle at 65% 28%, #fafdfd 0 9%, transparent 10%), #d8e8ee; }
.ironpeak-map .legend-path { background: #a6b6bf; }
.legend-snow { background: #d8e8ee; }
.citadel-map { background: #211a32; }
.citadel-map .tile-grid { background: #3d304c; border-color: #9279a5; }
.citadel-map .terrain-path, .citadel-map .legend-path { background: repeating-linear-gradient(90deg, #8b789e 0 8px, #a393ae 8px 10px); }
.terrain-flagstone, .legend-flagstone { background: repeating-linear-gradient(0deg, #59506f 0 8px, #766787 8px 10px); }
.terrain-battlement, .legend-battlement { background: repeating-linear-gradient(0deg, #30263e 0 8px, #493954 8px 10px); }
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
.village-map { padding: 10px 12px; }
.tile-grid { max-width: 540px; margin-inline: auto; gap: 1px; border-radius: 5px; }
.tile { border-radius: 1px; }
.terrain-path { box-shadow: inset 0 0 0 2px #a180503d; }
.terrain-tree, .terrain-rock, .terrain-battlement { box-shadow: inset 0 -4px 0 #17251f38; }
.player-marker { position: relative; z-index: 2; }
.objective-tile { outline: 2px solid #fff0a4; outline-offset: -3px; }
.objective-marker { position: absolute; top: 1px; left: 1px; z-index: 3; background: #f2d17e; color: #2a2314; font-size: 14px; line-height: 1; padding: 2px; border-radius: 3px; }
.map-details summary { padding: 8px 0; color: #e9d39d; font-size: .8rem; cursor: pointer; min-height: 44px; }
</style>
