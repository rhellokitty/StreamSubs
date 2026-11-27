<script setup>
import { ref } from 'vue'

defineProps({
  open: {
    type: Boolean,
    default: false,
  },
  dictionary: {
    type: Array,
    default: () => [],
  },
})

const emit = defineEmits(['close', 'add-word', 'remove-word'])

const fromInput = ref('')
const toInput = ref('')

function handleSubmit() {
  const from = fromInput.value.trim()
  const to = toInput.value.trim()
  if (!from || !to) return

  emit('add-word', { from, to })
  fromInput.value = ''
  toInput.value = ''
}
</script>

<template>
  <div
    v-if="open"
    data-testid="dictionary-panel"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
    @click.self="emit('close')"
  >
    <div class="w-full max-w-lg rounded-2xl bg-[#161920] border border-white/15 p-5 text-white shadow-2xl">
      <div class="flex items-center justify-between gap-2 mb-3">
        <div>
          <h2 class="text-sm font-bold text-white">Kamus Koreksi Kata</h2>
          <p class="text-[11px] text-zinc-400">
            Ganti kata yang sering salah tangkap otomatis (contoh: larapel → Laravel). Tersimpan di localStorage.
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

      <form class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 mb-3" @submit.prevent="handleSubmit">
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

      <div
        v-if="dictionary.length === 0"
        class="rounded-xl border border-dashed border-white/15 py-4 text-center text-xs text-zinc-400"
      >
        Belum ada aturan kamus. Tambahkan kata di atas.
      </div>

      <ul v-else class="max-h-56 overflow-y-auto space-y-1.5 pr-1">
        <li
          v-for="entry in dictionary"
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
