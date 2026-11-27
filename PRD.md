# PRD: Realtime Subtitle for Live Streaming

## 1. Overview
Aplikasi *single-page* berbasis web untuk menampilkan *realtime subtitle* (Speech-to-Text) yang dioptimalkan untuk OBS / TikTok Live Studio. Dibangun menggunakan Vue 3 dan Tailwind CSS. Aplikasi berjalan 100% di sisi klien tanpa backend.

## 2. Tech Stack
- Frontend: Vue 3 (Composition API, `<script setup>`)
- Styling: Tailwind CSS
- Engine: Web Speech API (`webkitSpeechRecognition`)

## 3. Core Features
- **Speech Recognition Engine:**
  - Menggunakan `webkitSpeechRecognition` dengan bahasa `id-ID`.
  - Mode `continuous = true` dan `interimResults = true`.
  - Auto-restart (menangani terputusnya *listener* otomatis saat hening melalui event `onend`).
- **Single Page UI (Dual State):**
  - **Control Panel State:** Muncul saat *mouse hover* / kursor bergerak di layar. Berisi tombol Start/Stop mic, pengaturan *Dictionary*, dan *Background Toggle*.
  - **Overlay State:** Tampilan bersih (hanya subtitle) saat kursor diam / keluar dari layar (cocok untuk *Window Capture*).
- **Word Replacement Dictionary:**
  - Fitur untuk mengganti kata yang sering salah tangkap (misal: "larapel" -> "Laravel").
  - Disimpan persisten di `localStorage`.
- **Dynamic Background Toggle:**
  - Menyediakan opsi ganti background antara `Transparent` (untuk browser source) atau `#00FF00` (Chroma Key hijau untuk Window Capture TikTok Live Studio). Disimpan di `localStorage`.

## 4. UI/UX & Animasi Subtitle (Sesuai Referensi Visual)
- **Word-by-word Render:** Kalimat dipecah menjadi array kata (`text.split(' ')`).
- **Base Style (Kata Sebelumnya):** 
  - Teks putih tebal, background hitam transparan/gelap, border tipis, border-radius melengkung (*pill shape*).
- **Active Style (Kata Terakhir):** 
  - Teks hitam, background hijau neon cerah, dilengkapi dengan *box-shadow glow effect* berwarna hijau.
- **Animasi:** Gunakan transisi CSS / Tailwind yang mulus (`scale-up` atau `pop-in`) setiap ada kata baru yang muncul. Batasi maksimal kata/baris yang dirender (auto-clear kata lama jika melebihi batas *viewport*) agar layar tidak penuh.