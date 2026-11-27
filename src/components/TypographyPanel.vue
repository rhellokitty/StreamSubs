<script setup>
import { ref } from 'vue'
import { FONT_OPTIONS } from '../utils/studioConfig.js'

const props = defineProps({
  settings: {
    type: Object,
    required: true,
  },
})

const emit = defineEmits(['update-settings'])

const localFonts = ref([])
const syncStatus = ref('')

function updateField(key, value) {
  emit('update-settings', { [key]: value })
}

async function handleSyncLocalFonts() {
  if (typeof window === 'undefined' || typeof window.queryLocalFonts !== 'function') {
    syncStatus.value = 'Browser ini tidak mendukung Sync Font; ketik nama font manual di bawah.'
    return
  }

  try {
    const fonts = await window.queryLocalFonts()
    const uniqueFamilies = Array.from(new Set(fonts.map((f) => f.family))).sort()
    localFonts.value = uniqueFamilies
    syncStatus.value = `${uniqueFamilies.length} font lokal berhasil disinkronkan.`
  } catch {
    syncStatus.value = 'Izin font lokal ditolak atau tidak tersedia.'
  }
}
</script>

<template>
  <section class="rounded-2xl bg-[#161920] border border-white/10 p-4 flex flex-col gap-3.5 shadow-xl">
    <div class="flex items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <span class="text-[#ff6b1a] font-black text-sm leading-none">T</span>
        <h2 class="text-xs font-extrabold tracking-wider uppercase text-zinc-100">
          FONT & TIPOGRAFI
        </h2>
      </div>

      <button
        type="button"
        data-testid="sync-local-fonts-btn"
        class="inline-flex items-center gap-1.5 rounded-lg bg-[#ff6b1a]/15 border border-[#ff6b1a]/45 px-2.5 py-1 text-[11px] font-bold text-[#ff8d4d] hover:bg-[#ff6b1a]/25 transition-colors cursor-pointer"
        @click="handleSyncLocalFonts"
      >
        <span>Sync Font Lokal</span>
      </button>
    </div>

    <p v-if="syncStatus" class="text-[11px] text-zinc-400 -mt-1.5">
      {{ syncStatus }}
    </p>

    <!-- 12 Built-in Fonts -->
    <div class="flex flex-col gap-1">
      <label class="text-[11px] font-medium text-zinc-400">Font Family (12 Bawaan)</label>
      <select
        data-testid="font-family-select"
        :value="settings.fontFamily"
        class="w-full rounded-xl bg-[#0e1015] border border-white/12 px-3 py-2 text-xs font-medium text-zinc-100 focus:outline-none focus:border-[#ff6b1a]"
        @change="updateField('fontFamily', $event.target.value)"
      >
        <option v-for="font in FONT_OPTIONS" :key="font.id" :value="font.id">
          {{ font.label }}
        </option>
      </select>
    </div>

    <!-- Custom Local Font Input -->
    <div class="flex flex-col gap-1">
      <label class="text-[11px] font-medium text-zinc-400">
        Atau Ketik Nama Font Lokal (Terinstall di Mac/PC)
      </label>
      <input
        data-testid="custom-font-input"
        type="text"
        list="synced-local-fonts"
        :value="settings.customFont"
        placeholder="Contoh: Komika Axis, SF Pro, Impact..."
        class="w-full rounded-xl bg-[#0e1015] border border-white/12 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-[#ff6b1a]"
        @input="updateField('customFont', $event.target.value)"
      />
      <datalist id="synced-local-fonts">
        <option v-for="family in localFonts" :key="family" :value="family" />
      </datalist>
    </div>

    <!-- Size Slider & Weight -->
    <div class="grid grid-cols-[1fr_auto] gap-3 items-end">
      <div class="flex flex-col gap-1.5">
        <div class="flex items-center justify-between text-[11px]">
          <span class="text-zinc-400 font-medium">Ukuran</span>
          <span class="text-[#ff8d4d] font-bold tabular-nums">{{ settings.fontSize }}px</span>
        </div>
        <input
          data-testid="font-size-slider"
          type="range"
          min="20"
          max="72"
          step="1"
          :value="settings.fontSize"
          class="w-full accent-[#ff6b1a] cursor-pointer"
          @input="updateField('fontSize', Number($event.target.value))"
        />
      </div>

      <div class="flex flex-col gap-1">
        <label class="text-[11px] font-medium text-zinc-400">Tebal</label>
        <select
          data-testid="font-weight-select"
          :value="settings.fontWeight"
          class="rounded-xl bg-[#0e1015] border border-white/12 px-2.5 py-2 text-xs font-semibold text-zinc-100 focus:outline-none focus:border-[#ff6b1a]"
          @change="updateField('fontWeight', Number($event.target.value))"
        >
          <option :value="500">500 Medium</option>
          <option :value="600">600 Semi</option>
          <option :value="700">700 Bold</option>
          <option :value="800">800 Extra</option>
          <option :value="900">900 Black</option>
        </select>
      </div>
    </div>

    <!-- Highlight / CAPS / Stroke -->
    <div class="grid grid-cols-3 gap-2">
      <button
        type="button"
        data-testid="toggle-highlight-btn"
        class="rounded-xl py-2 text-xs font-bold border transition-all cursor-pointer"
        :class="
          settings.highlightEnabled
            ? 'bg-[#ff6b1a]/15 border-[#ff6b1a] text-[#ff8d4d]'
            : 'bg-[#0e1015] border-white/10 text-zinc-400 hover:text-zinc-200'
        "
        @click="updateField('highlightEnabled', !settings.highlightEnabled)"
      >
        Highlight
      </button>

      <button
        type="button"
        data-testid="toggle-caps-btn"
        class="rounded-xl py-2 text-xs font-bold border transition-all cursor-pointer"
        :class="
          settings.uppercase
            ? 'bg-[#ff6b1a]/15 border-[#ff6b1a] text-[#ff8d4d]'
            : 'bg-[#0e1015] border-white/10 text-zinc-400 hover:text-zinc-200'
        "
        @click="updateField('uppercase', !settings.uppercase)"
      >
        CAPS
      </button>

      <button
        type="button"
        data-testid="toggle-stroke-btn"
        class="rounded-xl py-2 text-xs font-bold border transition-all cursor-pointer"
        :class="
          settings.strokeEnabled
            ? 'bg-[#ff6b1a]/15 border-[#ff6b1a] text-[#ff8d4d]'
            : 'bg-[#0e1015] border-white/10 text-zinc-400 hover:text-zinc-200'
        "
        @click="updateField('strokeEnabled', !settings.strokeEnabled)"
      >
        Stroke
      </button>
    </div>
  </section>
</template>
