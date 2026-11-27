<script setup>
import { computed } from 'vue'
import SubtitleDisplay from './SubtitleDisplay.vue'
import { BACKGROUND_MODES } from '../utils/dictionary.js'

const props = defineProps({
  wordsArray: {
    type: Array,
    required: true,
  },
  settings: {
    type: Object,
    required: true,
  },
  backgroundMode: {
    type: String,
    required: true,
  },
  alphaGrid: {
    type: Boolean,
    default: true,
  },
  isExiting: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['toggle-alpha-grid', 'set-background'])

const positionAlignClass = computed(() => {
  if (props.settings.position === 'top') return 'items-start pt-4'
  if (props.settings.position === 'center') return 'items-center'
  return 'items-end pb-4'
})

const alignLabel = computed(() => props.settings.align.toUpperCase())
const clearLabel = computed(() =>
  props.settings.autoClearSeconds > 0 ? `${props.settings.autoClearSeconds.toFixed(1)}s` : 'Off',
)
const lineModeLabel = computed(() =>
  props.settings.lineMode === 'single' ? '1 Baris' : 'Multi-Baris',
)
</script>

<template>
  <section
    class="rounded-2xl bg-[#161920] border border-white/10 p-3.5 sm:p-4 flex flex-col gap-3 shadow-xl"
  >
    <!-- Top Preview Header -->
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-2">
        <span
          class="inline-flex items-center gap-1.5 rounded-full bg-white/6 border border-white/10 px-2.5 py-1 text-xs font-semibold text-zinc-200"
        >
          <span class="w-2 h-2 rounded-full bg-[#ff6b1a]"></span>
          Preview
        </span>

        <span
          class="rounded-full bg-white/5 border border-white/10 px-2.5 py-1 text-[11px] font-medium text-zinc-300"
        >
          {{ settings.customFont?.trim() || settings.fontFamily }} • {{ settings.animationId }} • {{ settings.align }}
        </span>

        <span
          data-testid="preview-word-counter"
          class="rounded-full bg-[#ff6b1a]/20 border border-[#ff6b1a]/40 px-2 py-0.5 text-[11px] font-bold text-[#ff8d4d] tabular-nums"
        >
          {{ wordsArray.length }}/{{ settings.maxWords }}
        </span>
      </div>

      <div class="flex items-center gap-1.5">
        <button
          type="button"
          data-testid="alpha-grid-btn"
          class="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold border transition-colors cursor-pointer"
          :class="
            alphaGrid && backgroundMode !== BACKGROUND_MODES.CHROMA
              ? 'bg-[#ff6b1a]/20 border-[#ff6b1a]/50 text-[#ff9357]'
              : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
          "
          @click="emit('toggle-alpha-grid')"
        >
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <path d="M3 9h18M3 15h18M9 3v18M15 3v18" />
          </svg>
          <span>Alpha Grid</span>
        </button>

        <button
          type="button"
          data-testid="preview-chroma-btn"
          class="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold border transition-colors cursor-pointer"
          :class="
            backgroundMode === BACKGROUND_MODES.CHROMA
              ? 'bg-[#00FF00] border-[#00FF00] text-zinc-950'
              : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
          "
          @click="
            emit(
              'set-background',
              backgroundMode === BACKGROUND_MODES.CHROMA
                ? BACKGROUND_MODES.TRANSPARENT
                : BACKGROUND_MODES.CHROMA,
            )
          "
        >
          <span class="w-2.5 h-2.5 rounded-full bg-[#00FF00] border border-black/30"></span>
          <span>Chroma</span>
        </button>
      </div>
    </div>

    <!-- Preview Stage -->
    <div
      data-testid="studio-preview-stage"
      class="relative min-h-[240px] sm:min-h-[270px] rounded-xl border border-white/10 flex overflow-hidden transition-colors"
      :class="[
        positionAlignClass,
        backgroundMode === BACKGROUND_MODES.CHROMA
          ? 'bg-[#00FF00]'
          : alphaGrid
            ? 'alpha-grid-bg'
            : 'bg-[#0b0d11]',
      ]"
    >
      <SubtitleDisplay
        v-if="wordsArray.length > 0"
        :words-array="wordsArray"
        :settings="settings"
        :scale-factor="0.78"
        :is-exiting="isExiting"
      />
      <div
        v-else
        class="m-auto px-4 text-center text-xs sm:text-sm font-medium"
        :class="backgroundMode === BACKGROUND_MODES.CHROMA ? 'text-zinc-900/70' : 'text-zinc-400'"
      >
        Klik <strong class="text-[#ff8d4d]">Test Animasi</strong>, ketik teks tes, atau klik
        <strong class="text-[#ff8d4d]">Mulai Mic</strong> untuk melihat preview subtitle.
      </div>
    </div>

    <!-- Bottom Preview Metadata -->
    <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400">
      <span>
        Align: <strong class="text-zinc-200">{{ alignLabel }}</strong> • Clear:
        <strong class="text-zinc-200">{{ clearLabel }}</strong> • Opacity:
        <strong class="text-zinc-200">{{ settings.textOpacity }}%</strong>
      </span>
      <span>
        Mode: <strong class="text-zinc-200">{{ settings.maxWords }} kata ({{ lineModeLabel }})</strong>
      </span>
    </div>
  </section>
</template>
