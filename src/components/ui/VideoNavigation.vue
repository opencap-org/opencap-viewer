<template>
  <div class="d-flex justify-space-around" role="group" aria-label="Video playback controls">
    <v-btn
      v-if="showLoopToggle"
      icon
      :aria-label="loop ? 'Loop on' : 'Loop off'"
      :disabled="disabled"
      :title="loop ? 'Loop on' : 'Loop off'"
      @click="$emit('toggle-loop')">
      <v-icon>{{ loop ? 'mdi-repeat' : 'mdi-repeat-off' }}</v-icon>
    </v-btn>

    <v-btn
      v-if="showSkipButtons"
      icon
      aria-label="Skip to first frame"
      title="Skip to first frame"
      :disabled="frame === 0 || disabled || playing"
      @click="frame = 0">
      <v-icon>mdi-skip-backward</v-icon>
    </v-btn>

    <v-btn
      icon
      aria-label="Previous frame"
      title="Previous frame"
      :disabled="frame === 0 || disabled || playing"
      @click="frame--">
      <v-icon>mdi-step-backward</v-icon>
    </v-btn>      

    <v-btn
      icon
      :aria-label="playing ? 'Pause' : 'Play'"
      :title="playing ? 'Pause' : 'Play'"
      :disabled="disabled"
      @click="$emit(playing ? 'pause' : 'play')">
      <v-icon>{{ playing ? 'mdi-pause' : 'mdi-play' }}</v-icon>
    </v-btn>

    <v-btn
      icon
      aria-label="Next frame"
      title="Next frame"
      :disabled="frame === maxFrame || disabled || playing"
      @click="frame++">
      <v-icon>mdi-step-forward</v-icon>
    </v-btn>      

    <v-btn
      v-if="showSkipButtons"
      icon
      aria-label="Skip to last frame"
      title="Skip to last frame"
      :disabled="frame === maxFrame || disabled || playing"
      @click="frame = maxFrame">
      <v-icon>mdi-skip-forward</v-icon>
    </v-btn>      
  </div>
</template>

<script>
export default {
  name: 'VideoNavigation',
  props: {
    // Current frame
    value: Number,
    maxFrame: Number,
    loop: {
      type: Boolean,
      default: false
    },
    showLoopToggle: {
      type: Boolean,
      default: false
    },
    showSkipButtons: {
      type: Boolean,
      default: true
    },
    disabled: {
      type: Boolean,
      default: false
    },
    playing: Boolean
  },
  computed: {
    frame: {
      get () {
        return this.value
      },
      set (value) {
        this.$emit('input', value)
      }
    }
  }
}
</script>
