<script setup>
import { computed } from 'vue'
import {
  ANIMATION_OPTIONS,
  QUICK_PRESETS,
  STYLE_OPTIONS,
  WORD_FLOW_OPTIONS,
} from '../utils/studioConfig.js'

const props = defineProps({
  settings: {
    type: Object,
    required: true,
  },
})

const emit = defineEmits(['update-settings', 'apply-preset', 'reset-settings'])

const alignHint = computed(() => {
  if (props.settings.align === 'left') return 'Teks rata dari sisi kiri'
  if (props.settings.align === 'right') return 'Teks rata dari sisi kanan'
  return 'Teks melebar simetris dari tengah'
})

function updateField(key, value) {
  emit('update-settings', { [key]: value })
}
</script>

<template>
  <section class="rounded-2xl bg-[#161920] border border-white/10 p-4 flex flex-col gap-3.5 shadow-xl">
    <div class="flex items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <svg class="w-4 h-4 text-[#ff6b1a]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="4" y1="21" x2="4" y2="14" />
          <line x1="4" y1="10" x2="4" y2="3" />
          <line x1="12" y1="21" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12" y2="3" />
          <line x1="20" y1="21" x2="20" y2="16" />
          <line x1="20" y1="12" x2="20" y2="3" />
          <line x1="1" y1="14" x2="7" y2="14" />
          <line x1="9" y1="8" x2="15" y2="8" />
          <line x1="17" y1="16" x2="23" y2="16" />
        </svg>
        <h2 class="text-xs font-extrabold tracking-wider uppercase text-zinc-100">
          STYLE, ALIGN & ANIMASI
        </h2>
      </div>

      <button
        type="button"
        data-testid="reset-studio-btn"
        class="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-zinc-400 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
        @click="emit('reset-settings')"
      >
        <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
          <path d="M3 3v5h5" />
        </svg>
        <span>Reset</span>
      </button>
    </div>

    <!-- Quick Preset -->
    <div class="flex flex-col gap-1">
      <label class="text-[11px] font-medium text-zinc-400">Quick Preset (1-Klik Combo)</label>
      <select
        data-testid="quick-preset-select"
        :value="settings.quickPreset"
        class="w-full rounded-xl bg-[#0e1015] border border-white/12 px-3 py-2 text-xs font-medium text-zinc-100 focus:outline-none focus:border-[#ff6b1a]"
        @change="emit('apply-preset', $event.target.value)"
      >
        <option v-for="preset in QUICK_PRESETS" :key="preset.id" :value="preset.id">
          {{ preset.label }}
        </option>
      </select>
    </div>

    <!-- Animation & Style -->
    <div class="grid grid-cols-2 gap-2.5">
      <div class="flex flex-col gap-1">
        <label class="text-[11px] font-medium text-zinc-400">Animasi (12)</label>
        <select
          data-testid="animation-select"
          :value="settings.animationId"
          class="w-full rounded-xl bg-[#0e1015] border border-white/12 px-2.5 py-2 text-xs font-medium text-zinc-100 focus:outline-none focus:border-[#ff6b1a]"
          @change="updateField('animationId', $event.target.value)"
        >
          <option v-for="anim in ANIMATION_OPTIONS" :key="anim.id" :value="anim.id">
            {{ anim.label }}
          </option>
        </select>
      </div>

      <div class="flex flex-col gap-1">
        <label class="text-[11px] font-medium text-zinc-400">Gaya (10)</label>
        <select
          data-testid="style-select"
          :value="settings.styleId"
          class="w-full rounded-xl bg-[#0e1015] border border-white/12 px-2.5 py-2 text-xs font-medium text-zinc-100 focus:outline-none focus:border-[#ff6b1a]"
          @change="updateField('styleId', $event.target.value)"
        >
          <option v-for="styleItem in STYLE_OPTIONS" :key="styleItem.id" :value="styleItem.id">
            {{ styleItem.label }}
          </option>
        </select>
      </div>
    </div>

    <!-- Text Align -->
    <div class="flex flex-col gap-1.5">
      <div class="flex items-center justify-between gap-2">
        <label class="text-[11px] font-medium text-zinc-400">Arah & Align Teks</label>
        <span class="text-[10px] text-zinc-500">{{ alignHint }}</span>
      </div>

      <div class="grid grid-cols-3 gap-2">
        <button
          v-for="opt in [
            { id: 'left', label: 'Kiri' },
            { id: 'center', label: 'Tengah' },
            { id: 'right', label: 'Kanan' },
          ]"
          :key="opt.id"
          type="button"
          :data-testid="`align-${opt.id}-btn`"
          class="rounded-xl py-2 text-xs font-bold border transition-all cursor-pointer"
          :class="
            settings.align === opt.id
              ? 'bg-[#ff6b1a] border-[#ff8d4d] text-white shadow-[0_0_16px_rgba(255,107,26,0.4)]'
              : 'bg-[#0e1015] border-white/10 text-zinc-300 hover:bg-white/8'
          "
          @click="updateField('align', opt.id)"
        >
          {{ opt.label }}
        </button>
      </div>
    </div>

    <!-- Word Flow & Lines -->
    <div class="grid grid-cols-[1fr_auto_auto] gap-2 items-end">
      <div class="flex flex-col gap-1">
        <label class="text-[11px] font-medium text-zinc-400">Alur Kata (Anti-Paragraf)</label>
        <select
          data-testid="max-words-select"
          :value="settings.maxWords"
          class="w-full rounded-xl bg-[#0e1015] border border-white/12 px-2.5 py-2 text-xs font-medium text-zinc-100 focus:outline-none focus:border-[#ff6b1a]"
          @change="updateField('maxWords', Number($event.target.value))"
        >
          <option v-for="flow in WORD_FLOW_OPTIONS" :key="flow.value" :value="flow.value">
            {{ flow.label }}
          </option>
        </select>
      </div>

      <div class="flex flex-col gap-1">
        <label class="text-[11px] font-medium text-zinc-400">Maks</label>
        <select
          data-testid="max-lines-select"
          :value="settings.maxLines"
          class="rounded-xl bg-[#0e1015] border border-white/12 px-2.5 py-2 text-xs font-semibold text-zinc-100 focus:outline-none focus:border-[#ff6b1a]"
          @change="updateField('maxLines', Number($event.target.value))"
        >
          <option :value="1">1</option>
          <option :value="2">2</option>
          <option :value="3">3</option>
        </select>
      </div>

      <button
        type="button"
        data-testid="line-mode-btn"
        class="rounded-xl px-3 py-2 text-xs font-semibold border transition-colors cursor-pointer"
        :class="
          settings.lineMode === 'single'
            ? 'bg-[#ff6b1a]/20 border-[#ff6b1a]/50 text-[#ff9357]'
            : 'bg-[#0e1015] border-white/12 text-zinc-200 hover:bg-white/8'
        "
        @click="updateField('lineMode', settings.lineMode === 'single' ? 'multi' : 'single')"
      >
        {{ settings.lineMode === 'single' ? '1 Baris' : 'Multi-Baris' }}
      </button>
    </div>
  </section>
</template>
