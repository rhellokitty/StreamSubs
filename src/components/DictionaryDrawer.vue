<script setup>
import { computed, ref } from 'vue'
import {
  ALL_DICTIONARY_PACKS,
  DAILY_INDO_PACK,
  ERP_AGENCY_PACK,
  normalizeDictionaryList,
  STREAM_TIKTOK_PACK,
  TECH_CODING_PACK,
} from '../utils/dictionary.js'

const props = defineProps({
  open: {
    type: Boolean,
    default: false,
  },
  dictionary: {
    type: Array,
    default: () => [],
  },
})

const emit = defineEmits(['close', 'add-word', 'remove-word', 'merge-pack', 'clear-all'])

const fromInput = ref('')
const toInput = ref('')
const searchQuery = ref('')
const importInputRef = ref(null)
const importNotice = ref('')

const filteredDictionary = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return props.dictionary
  return props.dictionary.filter(
    (entry) =>
      entry.from.toLowerCase().includes(q) || entry.to.toLowerCase().includes(q),
  )
})

function handleSubmit() {
  const from = fromInput.value.trim()
  const to = toInput.value.trim()
  if (!from || !to) return

  emit('add-word', { from, to })
  fromInput.value = ''
  toInput.value = ''
}

function handleExportJson() {
  if (typeof document === 'undefined' || props.dictionary.length === 0) return
  const json = JSON.stringify(props.dictionary, null, 2)
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `streamsubs-kamus-${Date.now()}.json`
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  URL.revokeObjectURL(url)
}

function triggerImportClick() {
  importNotice.value = ''
  importInputRef.value?.click()
}

async function handleImportFile(event) {
  const file = event.target?.files?.[0]
  if (!file) return
  try {
    const text = await file.text()
    const parsed = normalizeDictionaryList(JSON.parse(text))
    if (parsed.length === 0) {
      importNotice.value = 'File JSON kosong atau formatnya tidak sesuai.'
    } else {
      emit('merge-pack', parsed)
      importNotice.value = `${parsed.length} aturan dari JSON berhasil digabung.`
    }
  } catch {
    importNotice.value = 'Gagal membaca file JSON kamus.'
  } finally {
    if (event.target) {
      event.target.value = ''
    }
  }
}
</script>

<template>
  <div
    v-if="open"
    data-testid="dictionary-panel"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
    @click.self="emit('close')"
  >
    <div class="w-full max-w-xl rounded-2xl bg-[#161920] border border-white/15 p-5 text-white shadow-2xl flex flex-col gap-3">
      <div class="flex items-center justify-between gap-2">
        <div>
          <h2 class="text-sm font-bold text-white">
            Kamus Auto-Koreksi ({{ dictionary.length }} aturan)
          </h2>
          <p class="text-[11px] text-zinc-400">
            Ganti kata yang sering salah tangkap otomatis (case-insensitive). Tersimpan di localStorage.
          </p>
        </div>
        <button
          type="button"
          class="rounded-lg p-1.5 text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          aria-label="Tutup Kamus"
          @click="emit('close')"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      <!-- 1-Click Pack Loaders -->
      <div class="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          data-testid="dict-load-all-btn"
          class="rounded-lg bg-[#ff6b1a]/15 hover:bg-[#ff6b1a]/25 border border-[#ff6b1a]/40 px-2.5 py-1 text-[11px] font-bold text-[#ff9357] transition-colors cursor-pointer"
          @click="emit('merge-pack', ALL_DICTIONARY_PACKS)"
        >
          + Paket Lengkap ({{ ALL_DICTIONARY_PACKS.length }})
        </button>

        <button
          type="button"
          data-testid="dict-load-tech-btn"
          class="rounded-lg bg-white/6 hover:bg-white/12 border border-white/10 px-2.5 py-1 text-[11px] font-semibold text-zinc-200 transition-colors cursor-pointer"
          @click="emit('merge-pack', TECH_CODING_PACK)"
        >
          + Coding ({{ TECH_CODING_PACK.length }})
        </button>

        <button
          type="button"
          data-testid="dict-load-erp-btn"
          class="rounded-lg bg-white/6 hover:bg-white/12 border border-white/10 px-2.5 py-1 text-[11px] font-semibold text-zinc-200 transition-colors cursor-pointer"
          @click="emit('merge-pack', ERP_AGENCY_PACK)"
        >
          + ERP & Agency ({{ ERP_AGENCY_PACK.length }})
        </button>

        <button
          type="button"
          data-testid="dict-load-stream-btn"
          class="rounded-lg bg-white/6 hover:bg-white/12 border border-white/10 px-2.5 py-1 text-[11px] font-semibold text-zinc-200 transition-colors cursor-pointer"
          @click="emit('merge-pack', [...STREAM_TIKTOK_PACK, ...DAILY_INDO_PACK])"
        >
          + Live & Harian ({{ STREAM_TIKTOK_PACK.length + DAILY_INDO_PACK.length }})
        </button>
      </div>

      <!-- Backup / Restore & Clear Row -->
      <div class="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          data-testid="dict-export-json-btn"
          :disabled="dictionary.length === 0"
          class="rounded-lg bg-white/6 hover:bg-white/12 border border-white/10 px-2.5 py-1 text-[11px] font-semibold text-zinc-200 transition-colors cursor-pointer disabled:opacity-40"
          @click="handleExportJson"
        >
          Export JSON
        </button>

        <button
          type="button"
          data-testid="dict-import-json-btn"
          class="rounded-lg bg-white/6 hover:bg-white/12 border border-white/10 px-2.5 py-1 text-[11px] font-semibold text-zinc-200 transition-colors cursor-pointer"
          @click="triggerImportClick"
        >
          Import JSON
        </button>
        <input
          ref="importInputRef"
          type="file"
          accept=".json,application/json"
          class="hidden"
          @change="handleImportFile"
        />

        <button
          v-if="dictionary.length > 0"
          type="button"
          data-testid="dict-clear-all-btn"
          class="ml-auto rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-400/25 px-2.5 py-1 text-[11px] font-semibold text-rose-300 transition-colors cursor-pointer"
          @click="emit('clear-all')"
        >
          Kosongkan
        </button>
      </div>

      <p v-if="importNotice" class="text-[11px] text-[#C8FF00]">
        {{ importNotice }}
      </p>

      <!-- Add Rule Form -->
      <form class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2" @submit.prevent="handleSubmit">
        <input
          v-model="fromInput"
          data-testid="dict-from-input"
          type="text"
          placeholder="Salah tangkap (mis. larapel)"
          class="flex-1 min-w-0 rounded-xl bg-[#0e1015] border border-white/15 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#ff6b1a]"
        />
        <span class="hidden sm:inline text-zinc-500 text-xs font-bold">→</span>
        <input
          v-model="toInput"
          data-testid="dict-to-input"
          type="text"
          placeholder="Pengganti (mis. Laravel)"
          class="flex-1 min-w-0 rounded-xl bg-[#0e1015] border border-white/15 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#ff6b1a]"
        />
        <button
          type="submit"
          data-testid="dict-add-btn"
          :disabled="!fromInput.trim() || !toInput.trim()"
          class="rounded-xl bg-[#ff6b1a] hover:bg-[#ff7d36] text-white font-bold text-xs px-4 py-2 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
        >
          Tambah
        </button>
      </form>

      <!-- Search Filter -->
      <input
        v-if="dictionary.length > 5"
        v-model="searchQuery"
        data-testid="dict-search-input"
        type="text"
        placeholder="Cari kata di kamus..."
        class="w-full rounded-xl bg-[#0e1015] border border-white/10 px-3 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-[#ff6b1a]"
      />

      <div
        v-if="filteredDictionary.length === 0"
        class="rounded-xl border border-dashed border-white/15 py-4 text-center text-xs text-zinc-400"
      >
        {{ dictionary.length === 0 ? 'Belum ada aturan kamus. Klik Paket Lengkap atau tambah di atas.' : 'Tidak ada kata yang cocok dengan pencarian.' }}
      </div>

      <ul v-else class="max-h-60 overflow-y-auto space-y-1.5 pr-1">
        <li
          v-for="entry in filteredDictionary"
          :key="entry.id"
          class="flex items-center justify-between gap-2 rounded-xl bg-[#0e1015] border border-white/10 px-3 py-2 text-xs"
        >
          <div class="flex items-center gap-2 min-w-0">
            <span class="text-zinc-300 font-medium truncate">{{ entry.from }}</span>
            <span class="text-zinc-500">→</span>
            <span class="text-[#C8FF00] font-bold truncate">{{ entry.to }}</span>
          </div>
          <button
            type="button"
            :data-testid="`dict-remove-${entry.from}`"
            class="rounded-lg p-1 text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
            aria-label="Hapus aturan kata"
            @click="emit('remove-word', entry.id)"
          >
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            </svg>
          </button>
        </li>
      </ul>
    </div>
  </div>
</template>
