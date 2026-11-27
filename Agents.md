# AGENT RULES & DEV GUIDELINES

## 1. Arsitektur Vue 3 & Tailwind
- Gunakan Vue 3 Composition API murni dengan `<script setup>`.
- DILARANG menggunakan library UI external (seperti Vuetify/Element) untuk menghindari bloat. Gunakan murni Tailwind CSS.
- Tulis CSS tambahan untuk *glow effect* hijau di dalam `<style scoped>` jika class Tailwind standar tidak cukup menangani *neon shadow*.
- Pisahkan logika *Speech Recognition* ke dalam *composable function* (misal `useSpeechRecognition.js`) agar komponen utama tetap bersih.

## 2. Logika Web Speech API
- Wajib menggunakan `window.SpeechRecognition || window.webkitSpeechRecognition`.
- *Error Handling*: Tangkap error `no-speech` atau `network` dan integrasikan dengan logika *auto-restart* agar mic tidak mati permanen saat *live streaming*.
- Implementasikan *debounce* atau pengecekan *interim transcript* vs *final transcript* agar UI per kata tidak *flickering* terlalu parah.

## 3. State & LocalStorage
- Gunakan `watch` dari Vue untuk mengamati perubahan pada *Dictionary* dan *Background mode*, lalu simpan otomatis ke `localStorage`.
- Saat komponen di-mount (`onMounted`), muat pengaturan dari `localStorage` jika ada.

## 4. Performa Render UI Subtitle
- Gunakan `v-for="(word, index) in wordsArray" :key="index"` dengan efisien.
- Terapkan fungsi pemotongan array kata (misal maksimal 20 kata terakhir) agar DOM tidak membengkak seiring berjalannya sesi *live stream* yang panjang.