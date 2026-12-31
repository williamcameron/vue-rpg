<template>
  <svg class="pixel-sprite" viewBox="0 0 16 16" aria-hidden="true" focusable="false" shape-rendering="crispEdges">
    <use :href="spriteSheet + '#' + name" />
  </svg>
</template>

<script>
import spriteSheet from '../assets/sprites.svg?no-inline'

export default {
  props: { name: { type: String, required: true } },
  data() { return { spriteSheet } }
}
</script>

<style scoped>
.pixel-sprite { display: inline-block; width: 100%; height: 100%; max-width: 100%; vertical-align: middle; }
</style>
