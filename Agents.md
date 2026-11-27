# AGENT RULES & DEV GUIDELINES

## 1. Arsitektur Vue 3 & Tailwind (Kinetic Subtitle Studio)
- Gunakan Vue 3 Composition API murni dengan `<script setup>`.
- DILARANG menggunakan library UI eksternal (Vuetify/Element/dll). Gunakan murni Tailwind CSS + `<style scoped>`.
- Pisahkan logika ke dalam composables:
  - `useSpeechRecognition.js` (Web Speech API, auto-restart, anti-flicker, reset kata setelah jeda)
  - `useRoomSync.js` + `mqttWsClient.js` (Live Room Sync lintas tab/aplikasi via `BroadcastChannel` + WSS MQTT)
  - `useWakeLock.js` (Anti-Sleep), `useSessionRecorder.js` (`.srt`/`.txt`), `useTranslator.js` (Auto-Translate)
- Konfigurasi preset, tema warna/gradien, 12 font, 12 animasi, dan 10 gaya dipusatkan di `src/utils/studioConfig.js`.

## 2. Logika Web Speech API & Alur Kata
- Wajib menggunakan `window.SpeechRecognition || window.webkitSpeechRecognition`.
- Tangkap error `no-speech`, `network`, `audio-capture`, `not-allowed` dengan auto-restart + exponential backoff.
- Stabilkan *interim* vs *final transcript* (update langsung saat ekstensi kata, *debounce* saat revisi kata).
- Reset kalimat otomatis mulai dari nol (`1/maxWords`) setelah jeda hening (`consumedWordCountByIndex`) maupun saat halaman kata penuh (`chunkWordsFromZero`).

## 3. State, LocalStorage & Live Room Sync
- Gunakan `onMounted` dan `watch` untuk menyimpan otomatis `dictionary`, `backgroundMode`, `studioSettings`, dan `roomId` ke `localStorage`.
- Sinkronkan state dari Studio ke `/overlay` (`?overlay=1&room=...&cfg=...`) secara real-time untuk OBS & Tautan TikTok LIVE Studio.

## 4. Performa & Render UI Subtitle
- Gunakan `v-for="(word, index) in wordsArray" :key="index"` di `SubtitleDisplay.vue` dengan `overflow-visible` agar *3D shadow* dan *neon glow* tidak terpotong.
- Gunakan CSS variables (`--target-scale`, `--target-rotate`, `--target-y`) di dalam `@keyframes` agar animasi masuk (*spring*) dan keluar (`wordExitOut`) berjalan mulus tanpa *snap*.
