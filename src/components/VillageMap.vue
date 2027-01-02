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
             :class="['terrain-' + tiles[tile].kind, { 'gate-tile': isGate(x, y), 'locked-gate': isLockedGate(x, y), 'route-tile': route.some(step => step.x === x && step.y === y), 'destination-tile': destination?.region === location && destination.x === x && destination.y === y, 'selectable-tile': !disabled && !walking, 'objective-tile': objective?.region === location && objective.x === x && objective.y === y }]" :title="tileTitle(tile, x, y)" @click="selectTile(x, y)">
          <PixelSprite v-if="terrainSprites[tile]" :name="terrainSprites[tile]" class="terrain-icon" />
          <span v-if="npcAt(x, y)" class="npc-marker">!</span>
          <span v-if="enemyAt(x, y)" class="encounter-marker"><PixelSprite :name="enemyAt(x, y).id" /></span>
          <span v-if="isGate(x, y)" class="gate-marker" :class="{ locked: isLockedGate(x, y) }">{{ isLockedGate(x, y) ? '🔒' : '⇄' }}</span>
          <span v-if="objective?.region === location && objective.x === x && objective.y === y" class="objective-marker">★</span>
          <span v-if="isClue(x, y)" class="clue-marker">◆</span>
          <span v-if="route.some(step => step.x === x && step.y === y)" class="route-dot"></span>
          <span v-if="displayPosition.x === x && displayPosition.y === y" class="player-marker" :class="{ stepping: animate && walking }"><PixelSprite :name="heroSprite" /></span>
        </div>
      </template>
    </div>
    <figcaption>
      <div v-if="!disabled" class="travel-controls">
        <label>Destination
          <select :disabled="walking" @change="chooseTile">
            <option value="">Choose a tile or tap the map</option>
            <option v-for="option in destinations" :key="option.key" :value="option.key">{{ option.label }}</option>
          </select>
        </label>
        <div v-if="destination" class="travel-actions">
          <button v-if="!walking" ref="walkButton" @click="$emit('walk')">Walk {{ route.length }} {{ route.length === 1 ? 'step' : 'steps' }}</button>
          <button class="cancel" @click="$emit('cancel')">{{ walking ? 'Stop walking' : 'Cancel route' }}</button>
        </div>
      </div>
      <p v-if="nextGate" class="map-caption gate-status" :class="{ locked: nextGate.locked }">
        {{ nextGate.name }} entrance: ({{ nextGate.x }}, {{ nextGate.y }}) · {{ nextGate.locked ? 'Locked' : 'Unlocked' }}
      </p>
      <details class="map-details"><summary>Map legend &amp; coordinates</summary>
      <div class="map-legend">
        <span><i class="legend-player"><PixelSprite :name="heroSprite" /></i> You</span>
        <span><i class="gate-legend">⇄</i> Open gate</span>
        <span v-if="nextGate"><i class="gate-legend locked">🔒</i> Locked gate</span>
        <span v-if="clue?.region === location"><i class="clue-legend">◆</i> Discovery</span>
        <span v-if="objective"><i class="gate-legend">★</i> Objective</span>
        <span v-if="destination"><i class="route-legend"></i> Selected route</span>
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
      <p v-if="location === 'Village'" class="map-caption">Villagers: {{ npcSites }} · Inn ({{ villageInn.x }}, {{ villageInn.y }})</p>
      <p v-if="location !== 'Village'" class="map-caption">Encounter sites: {{ encounterSites }}</p>
      <p v-if="positionAdjusted" class="map-caption">Saved position is not on a walkable tile; showing the entrance without changing your save.</p>
    </details>
    </figcaption>
  </figure>
</template>

<script>
import { regionRows, villageTiles, regionDisplayPosition, villageNpcs, villageInn, villageDestinationAt, regionNames, onwardGate } from '../villageMap.js'
import { enemyById, regionEncounters, enemyAt } from '../enemies.js'
import PixelSprite from './PixelSprite.vue'

export default {
  name: 'VillageMap',
  components: { PixelSprite },
  emits: ['select-tile', 'walk', 'cancel'],
  props: { heroSprite: { type: String, default: 'player' }, clue: { type: Object, default: null }, disabled: Boolean, walking: Boolean, animate: Boolean, route: { type: Array, default: () => [] }, destination: { type: Object, default: null }, objective: { type: Object, default: null }, caveUnlocked: Boolean, ironpeakUnlocked: Boolean, citadelUnlocked: Boolean, bossDefeated: Boolean, finalBossDefeated: Boolean, position: { type: Object, required: true }, location: { type: String, required: true }, enemy: { type: Object, default: null } },
  data() { return { tiles: villageTiles, regionNames, villageInn, terrainSprites: { t: 'tree', c: 'cottage', i: 'inn', w: 'well', s: 'workshop', r: 'rock' } } },
  methods: {
    focusWalk() { this.$refs.walkButton?.focus() },
    selectTile(x, y) {
      if (!this.disabled && !this.walking) this.$emit('select-tile', { region: this.location, x, y, name: this.tileTitle(this.rows[y][x], x, y) })
    },
    chooseTile(event) {
      const value = event.target.value
      event.target.value = ''
      if (!value) return
      const [x, y] = value.split(',').map(Number)
      this.selectTile(x, y)
    },
    npcAt(x, y) { return this.location === 'Village' ? villageNpcs.find(npc => npc.x === x && npc.y === y) : undefined },
    enemyAt(x, y) {
      const enemy = enemyAt(this.location, x, y)
      return this.defeatedBoss(enemy?.id) ? undefined : enemy
    },
    defeatedBoss(id) { return (this.bossDefeated && id === 'goblin-chieftain') || (this.finalBossDefeated && id === 'citadel-regent') },
    isOnwardGate(x, y) { return this.nextGate?.x === x && this.nextGate?.y === y },
    isGate(x, y) { return (x === 0 && y === 0) || this.isOnwardGate(x, y) },
    isLockedGate(x, y) { return this.isOnwardGate(x, y) && this.nextGate.locked },
    isClue(x, y) { return this.clue?.region === this.location && this.clue.x === x && this.clue.y === y },
    tileTitle(tile, x, y) {
      if (this.isClue(x, y)) return this.clue.name
      const enemy = this.enemyAt(x, y)
      if (this.isOnwardGate(x, y)) return this.nextGate.name + ' entrance · ' + (this.nextGate.locked ? 'Locked' : 'Unlocked')
      if (x === 0 && y === 0) return enemy ? 'Region gate · ' + enemy.name : 'Region gate'
      return enemy?.name ?? (this.location === 'Village' ? villageDestinationAt(x, y)?.name : undefined) ?? this.tiles[tile].label
    }
  },
  computed: {
    rows() { return regionRows[this.location] },
    destinations() {
      return this.rows.flatMap((row, y) => [...row].flatMap((tile, x) =>
        this.tiles[tile].walkable || (this.location === 'Village' && villageDestinationAt(x, y))
          ? [{ key: x + ',' + y, label: this.tileTitle(tile, x, y) + ' (' + x + ', ' + y + ')' }]
          : []))
    },
    nextGate() { return onwardGate(this.location, this) },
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
.locked-gate { box-shadow: inset 0 0 0 2px #f5ae96; }
.gate-marker, .gate-legend { background: #243d41; color: #f5d784; border: 1px solid #f5d784; }
.gate-marker { position: absolute; z-index: 1; top: 1px; right: 1px; display: grid; place-items: center; width: 16px; height: 16px; border-radius: 3px; font-size: 11px; line-height: 1; }
.gate-marker.locked, .gate-legend.locked { background: #592f30; border-color: #ffc6ae; color: #fff0e4; }
.gate-marker.locked { z-index: 3; }
.objective-tile .gate-marker.locked { top: auto; bottom: 1px; }
.gate-status { text-align: center; }
.gate-status.locked { color: #ffc6ae; }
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
.tile-grid { padding: 5px; border: 4px solid #101b1a; outline: 1px solid #82906c; box-shadow: 0 4px 0 #0b1716; background-clip: padding-box; }
.tile { image-rendering: pixelated; }
.selectable-tile { cursor: pointer; }
.selectable-tile:hover { outline: 2px solid #fff; outline-offset: -2px; }
.terrain-grass { background-image: radial-gradient(ellipse at 25% 69%, #a5bf6d80 0 5%, transparent 6%), radial-gradient(ellipse at 72% 23%, #92b36c90 0 6%, transparent 7%), linear-gradient(145deg, #577c48, #3f643b); }
.terrain-tree, .terrain-rock, .terrain-battlement { border-bottom: 3px solid #18251f66; }
.route-legend { background: #fff6c1; border: 2px solid #29382f; }
.route-dot { position: absolute; width: 24%; aspect-ratio: 1; border-radius: 50%; background: #fff6c1; border: 2px solid #29382f; z-index: 1; }
.destination-tile { outline: 3px dashed #fff; outline-offset: -4px; }
.stepping { animation: footstep 150ms ease-out; }
@keyframes footstep { from { transform: translateY(3px); } to { transform: translateY(0); } }
@media (prefers-reduced-motion: reduce) { .stepping { animation: none; } }
.travel-controls { display: flex; align-items: end; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.travel-controls label { display: grid; flex: 1 1 180px; min-width: 0; gap: 3px; font-size: .8rem; color: #e9d39d; }
.travel-controls select, .travel-actions button { min-height: 44px; border: 1px solid #70856b; border-radius: 5px; font: inherit; padding: 6px 9px; }
.travel-controls select { min-width: 0; width: 100%; background: #24382e; color: #f1f4e8; }
.travel-actions { display: flex; flex-wrap: wrap; gap: 5px; }
.travel-actions button { background: #dce9b6; color: #14221a; font-weight: 700; cursor: pointer; }
.travel-actions .cancel { background: #24382e; color: #f1f4e8; }
.clue-marker, .clue-legend { background: #173f43; color: #b7f9ef; border: 1px solid #b7f9ef; }
.clue-marker { position: absolute; bottom: 1px; right: 1px; z-index: 3; font-size: 11px; line-height: 1; padding: 2px; border-radius: 2px; }
</style>
