<script setup>
import { ref } from 'vue'
import { COLOR_THEMES } from '../utils/studioConfig.js'

const props = defineProps({
  settings: {
    type: Object,
    required: true,
  },
  roomId: {
    type: String,
    default: '',
  },
  syncStatus: {
    type: String,
    default: 'connecting',
  },
  remoteOverlayConnected: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update-settings', 'copy-output-url', 'regenerate-room'])

const copiedTarget = ref('')

function updateField(key, value) {
  emit('update-settings', { [key]: value })
}

function handleThemeChange(themeId) {
  const theme = COLOR_THEMES.find((item) => item.id === themeId)
  if (!theme) return
  emit('update-settings', {
    colorTheme: theme.id,
    textColor: theme.textColor,
    highlightColor: theme.highlightColor,
    highlightTextColor: theme.highlightTextColor,
    boxColor: theme.boxColor,
  })
}

function handleCopy(target) {
  emit('copy-output-url', target)
  copiedTarget.value = target
  setTimeout(() => {
    if (copiedTarget.value === target) {
      copiedTarget.value = ''
    }
  }, 1800)
}
</script>

<template>
  <section class="rounded-2xl bg-[#161920] border border-white/10 p-4 flex flex-col gap-3 shadow-xl">
    <div class="flex items-center justify-between gap-2">
      <h2 class="text-xs font-extrabold tracking-wider uppercase text-zinc-100">
        WARNA, TRANSPARAN & OUTPUT
      </h2>

      <select
        data-testid="position-select"
        :value="settings.position"
        class="rounded-lg bg-[#0e1015] border border-white/12 px-2 py-1 text-[11px] font-semibold text-zinc-200 focus:outline-none focus:border-[#ff6b1a]"
        @change="updateField('position', $event.target.value)"
      >
        <option value="bottom">Posisi: Bawah</option>
        <option value="center">Posisi: Tengah</option>
        <option value="top">Posisi: Atas</option>
      </select>
    </div>

    <!-- Theme + 3 Swatches -->
    <div class="grid grid-cols-[1fr_auto] gap-2 items-center">
      <select
        data-testid="color-theme-select"
        :value="settings.colorTheme"
        class="w-full rounded-xl bg-[#0e1015] border border-white/12 px-3 py-2 text-xs font-medium text-zinc-100 focus:outline-none focus:border-[#ff6b1a]"
        @change="handleThemeChange($event.target.value)"
      >
        <option v-for="theme in COLOR_THEMES" :key="theme.id" :value="theme.id">
          {{ theme.label }}
        </option>
      </select>

      <div class="flex items-center gap-1.5">
        <input
          type="color"
          :value="settings.textColor"
          title="Warna Teks"
          class="w-7 h-7 rounded-lg border border-white/20 bg-transparent cursor-pointer"
          @input="updateField('textColor', $event.target.value)"
        />
        <input
          type="color"
          :value="settings.highlightColor"
          title="Warna Highlight Aktif"
          class="w-7 h-7 rounded-lg border border-white/20 bg-transparent cursor-pointer"
          @input="updateField('highlightColor', $event.target.value)"
        />
        <input
          type="color"
          :value="settings.boxColor"
          title="Warna Box"
          class="w-7 h-7 rounded-lg border border-white/20 bg-transparent cursor-pointer"
          @input="updateField('boxColor', $event.target.value)"
        />
      </div>
    </div>

    <!-- Hollow Outline Toggle -->
    <div class="rounded-xl bg-[#0e1015] border border-white/10 px-3 py-2 flex items-center justify-between gap-2">
      <span class="text-xs font-semibold text-zinc-200">Teks Transparan (Hollow Outline)</span>
      <button
        type="button"
        role="switch"
        :aria-checked="settings.hollowText"
        data-testid="hollow-text-toggle"
        class="w-10 h-5 rounded-full p-0.5 transition-colors cursor-pointer"
        :class="settings.hollowText ? 'bg-[#ff6b1a]' : 'bg-zinc-700'"
        @click="updateField('hollowText', !settings.hollowText)"
      >
        <span
          class="block w-4 h-4 rounded-full bg-white transition-transform"
          :class="settings.hollowText ? 'translate-x-5' : 'translate-x-0'"
        ></span>
      </button>
    </div>

    <!-- Opacity Sliders -->
    <div class="grid grid-cols-2 gap-3">
      <div class="flex flex-col gap-1">
        <div class="flex items-center justify-between text-[11px]">
          <span class="text-zinc-400">Opasitas Teks</span>
          <span class="font-bold text-zinc-200 tabular-nums">{{ settings.textOpacity }}%</span>
        </div>
        <input
          data-testid="text-opacity-slider"
          type="range"
          min="10"
          max="100"
          step="5"
          :value="settings.textOpacity"
          class="w-full accent-[#ff6b1a] cursor-pointer"
          @input="updateField('textOpacity', Number($event.target.value))"
        />
      </div>

      <div class="flex flex-col gap-1">
        <div class="flex items-center justify-between text-[11px]">
          <span class="text-zinc-400">Opasitas Box</span>
          <span class="font-bold text-zinc-200 tabular-nums">{{ settings.boxOpacity }}%</span>
        </div>
        <input
          data-testid="box-opacity-slider"
          type="range"
          min="0"
          max="100"
          step="5"
          :value="settings.boxOpacity"
          class="w-full accent-[#ff6b1a] cursor-pointer"
          @input="updateField('boxOpacity', Number($event.target.value))"
        />
      </div>
    </div>

    <!-- Live Room Sync Bar -->
    <div
      class="rounded-xl bg-[#0e1015] border border-white/10 px-3 py-2 flex items-center justify-between gap-2 text-[11px]"
    >
      <div class="flex items-center gap-2 min-w-0">
        <span
          class="w-2 h-2 rounded-full shrink-0"
          :class="
            syncStatus === 'connected'
              ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
              : syncStatus === 'offline'
                ? 'bg-rose-500'
                : 'bg-amber-400 animate-pulse'
          "
        ></span>
        <span class="text-zinc-400 shrink-0">Room:</span>
        <code
          data-testid="room-id-label"
          class="font-bold text-zinc-100 truncate"
        >
          {{ roomId }}
        </code>
        <span
          v-if="remoteOverlayConnected"
          class="rounded-full bg-emerald-500/15 border border-emerald-400/35 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300 shrink-0"
        >
          Tautan Aktif
        </span>
      </div>

      <button
        type="button"
        data-testid="regenerate-room-btn"
        class="rounded-lg bg-white/8 hover:bg-white/15 px-2 py-0.5 text-[10px] font-bold text-zinc-300 transition-colors cursor-pointer shrink-0"
        title="Buat kode room baru"
        @click="emit('regenerate-room')"
      >
        Acak
      </button>
    </div>

    <!-- 2x2 Output URL Buttons -->
    <div class="grid grid-cols-2 gap-2 pt-0.5">
      <button
        type="button"
        data-testid="copy-obs-btn"
        class="rounded-xl py-2 px-3 text-xs font-bold bg-[#0e1015] border border-white/12 text-zinc-200 hover:bg-white/8 transition-colors cursor-pointer"
        @click="handleCopy('obs')"
      >
        {{ copiedTarget === 'obs' ? 'OBS URL Tersalin!' : 'OBS URL' }}
      </button>

      <button
        type="button"
        data-testid="copy-streamlabs-btn"
        class="rounded-xl py-2 px-3 text-xs font-bold bg-[#0e1015] border border-emerald-400/25 text-emerald-300 hover:bg-emerald-500/10 transition-colors cursor-pointer"
        @click="handleCopy('streamlabs')"
      >
        {{ copiedTarget === 'streamlabs' ? 'URL Tersalin!' : 'Streamlabs' }}
      </button>

      <button
        type="button"
        data-testid="copy-tiktok-chroma-btn"
        class="rounded-xl py-2 px-3 text-xs font-bold bg-[#ff6b1a] hover:bg-[#ff7d36] text-white shadow-[0_4px_14px_rgba(255,107,26,0.35)] transition-colors cursor-pointer"
        @click="handleCopy('tiktok-chroma')"
      >
        {{ copiedTarget === 'tiktok-chroma' ? 'Chroma Tersalin!' : 'TikTok Chroma' }}
      </button>

      <button
        type="button"
        data-testid="copy-tiktok-https-btn"
        class="rounded-xl py-2 px-3 text-xs font-bold bg-[#0e1015] border border-white/12 text-zinc-200 hover:bg-white/8 transition-colors cursor-pointer"
        @click="handleCopy('tiktok-https')"
      >
        {{ copiedTarget === 'tiktok-https' ? 'HTTPS Tersalin!' : 'TikTok HTTPS' }}
      </button>
    </div>
  </section>
</template>
