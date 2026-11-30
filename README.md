# StudyBuddy AI — Tutor & Planner Pelajar

> **Belajar lebih pintar, bukan lebih lama.** Satu aplikasi web gratis yang menggabungkan AI Study Planner, Quiz Generator, Pomodoro Focus Timer, dan Habit Tracker — tanpa akun, tanpa server, tanpa biaya. Semua data tersimpan lokal di perangkat pengguna.

![Static](https://img.shields.io/badge/type-static%20web%20app-blue) ![Stack](https://img.shields.io/badge/stack-HTML%20%2B%20CSS%20%2B%20JS%20vanilla-green) ![License](https://img.shields.io/badge/license-MIT-lightgrey) ![Offline](https://img.shields.io/badge/works-offline-orange)

**Live demo:** _(isi URL hosting setelah deploy — Firebase Hosting / Vercel / Netlify / GitHub Pages)_
**Dibuat oleh:** Fahmi Harun — Politeknik Caltex Riau, Prodi Teknologi Rekayasa Komputer (Pekanbaru, Riau, Indonesia)

---

## 🎯 Problem

Banyak pelajar Indonesia belajar tanpa rencana:

- **Menunda sampai H-1 ujian** karena tidak ada rencana belajar harian yang realistis.
- **Tidak tahu topik mana yang lemah** — belajar terasa sudah banyak, tapi nilai tidak naik.
- **Sulit konsisten** — semangat di awal semester, lalu hilang di tengah jalan.
- Aplikasi belajar yang ada umumnya **berbayar, wajib akun, dan menyimpan data di server** — hambatan nyata bagi pelajar dengan HP spek rendah dan kuota terbatas.

## 💡 Solusi

StudyBuddy AI menyatukan tiga alat belajar dalam satu aplikasi web ringan:

| Fitur | Cara kerja |
|---|---|
| **🗓️ AI Study Planner** | Input mata kuliah + topik + tanggal ujian + jam/hari → aplikasi membagi topik ke sesi harian, menyisipkan hari review tiap 3 hari dan try-out di hari terakhir. Progres bisa dicentang dan tersimpan. |
| **🧠 Quiz Generator** | Input topik → aplikasi membuat 5–10 soal pilihan ganda dari bank soal kurasi (Matematika, Biologi, Sejarah, Bahasa Inggris, Pemrograman, Fisika, Kimia, Geografi) atau soal adaptif untuk topik lain, lengkap dengan kunci jawaban dan skor akhir + skor terbaik per topik. |
| **⏱️ Pomodoro + Habit Tracker** | Timer fokus 25 menit / istirahat 5 & 15 menit, penghitung sesi & menit fokus, streak harian, dan habit tracker dengan streak per kebiasaan. Semua tersimpan di `localStorage`. |
| **🌙 Mode gelap/terang** | Toggle tema yang tersimpan; UI responsif, ramah HP spek rendah dan keyboard. |

## 🏗️ Arsitektur

```
studybuddy-ai/
├── index.html   # Struktur 4 tab: Planner, Quiz, Focus & Habit, Tentang
├── styles.css   # Design system (CSS variables, dark/light theme, responsif)
├── app.js       # Seluruh logika: planner, bank soal, Pomodoro, habit, tema
└── README.md    # Dokumentasi ini
```

- **100% client-side, zero backend.** Tanpa framework, tanpa build step, tanpa API key — tidak ada `.env` dan tidak ada rahasia yang perlu disembunyikan.
- **Penyimpanan:** `localStorage` (`sb_plan`, `sb_plan_done`, `sb_quiz_best`, `sb_focus`, `sb_habits`, `sb_theme`). Tidak ada data yang keluar dari perangkat pengguna.
- **Offline-ready:** setelah halaman dimuat sekali, semua fitur berjalan tanpa internet.
- **Deploy:** hosting statis apa pun — Firebase Hosting, Vercel, Netlify, atau GitHub Pages (`git push` lalu aktifkan Pages dari branch `main`).

## 🚀 Cara Pakai

### Jalankan lokal

```bash
# cara 1 — buka langsung
open index.html            # atau klik dua kali file index.html

# cara 2 — server lokal (disarankan)
python3 -m http.server 8000
# buka http://localhost:8000
```

### Deploy (contoh Firebase Hosting)

```bash
npm install -g firebase-tools
firebase login
firebase init hosting   # pilih folder ini sebagai public directory
firebase deploy
```

### Alur pengguna (2 menit)

1. **Planner:** isi mata kuliah, deadline, jam/hari, dan daftar topik → klik *Buat Rencana Belajar* → centang hari yang selesai.
2. **Quiz:** ketik topik (mis. `fotosintesis`) → pilih jumlah soal → jawab → klik *Periksa & Lihat Skor*.
3. **Focus:** tekan *Mulai* pada timer 25 menit → setelah selesai, centang habit hari ini di Habit Tracker.

## ♿ Aksesibilitas & Inklusi

- Tanpa akun dan tanpa biaya — bisa dipakai siapa pun, termasuk pelajar tanpa email.
- Ringan (< 50 KB total, tanpa dependensi eksternal) — cepat di HP murah dan koneksi lambat.
- Kontras memadai di kedua tema, label `aria` pada kontrol interaktif, dan navigasi keyboard-friendly.
- Bahasa Indonesia sebagai bahasa utama, dengan konten kuis yang relevan dengan kurikulum Indonesia (contoh: Proklamasi, ibu kota Riau, Danau Toba).

## 🔮 Pengembangan Berikutnya

- Integrasi Gemini API (opsional, dengan API key di `.env` yang tidak di-commit) untuk penjelasan soal yang salah dan rencana adaptif berdasarkan skor kuis.
- Mode spaced repetition (pengulangan berjeda) berdasarkan skor kuis per topik.
- Ekspor rencana belajar ke PDF / kalender (.ics) dan sinkronisasi antar-perangkat (Firebase Auth + Firestore, opt-in).

## 📄 Lisensi

MIT — bebas dipakai, diubah, dan dibagikan dengan mencantumkan atribusi.

---

## 🎤 Adaptasi per Hackathon

Satu kode, tiga penekanan narasi. Yang berubah hanya deskripsi/pitch di formulir submission — **kode dan fitur identik**.

### 1. SLAY HACKS — penekanan: *AI for Education*

> **Pitch:** "StudyBuddy AI memakai kecerdasan buatan di sisi klien untuk mempersonalisasi belajar: planner yang mengurai topik menjadi rencana harian adaptif berdasarkan deadline dan level kesulitan, serta quiz generator yang memilih soal dari bank soal kurasi berdasarkan topik dan mengukur penguasaan lewat skor. AI di sini bukan gimmick — ia mengubah satu input (topik + deadline) menjadi rencana dan evaluasi yang sebelumnya butuh guru privat."
>
> **Yang ditonjolkan di submission:** AI Study Planner (algoritme distribusi topik + hari review), Quiz Generator (bank soal 8 mata pelajaran + soal adaptif), dan roadmap integrasi Gemini API untuk feedback penjelasan soal.

### 2. BUILD 4 ALL — penekanan: *Aksesibilitas & Edukasi untuk Semua*

> **Pitch:** "StudyBuddy AI dibangun untuk pelajar yang paling sering tertinggal: tanpa akun, tanpa biaya, tanpa server, dan ringan di HP murah. Semua fitur berjalan offline setelah dimuat sekali, data tidak pernah keluar dari perangkat, dan kontennya berbahasa Indonesia dengan contoh dari kurikulum lokal. Teknologi yang baik adalah teknologi yang bisa dijangkau semua orang — bukan hanya yang punya kartu kredit."
>
> **Yang ditonjolkan di submission:** zero-cost & zero-account, offline-first, ukuran < 50 KB, mode gelap/terang, konten lokal Indonesia, dan privasi by design (localStorage, tanpa pelacakan).

### 3. FRONTIER//26 (FRONTIER SHIP) — penekanan: *AI Innovation*

> **Pitch:** "StudyBuddy AI adalah eksperimen 'AI tanpa server': seluruh personalisasi — perencanaan adaptif, seleksi soal, dan pelacakan kebiasaan — berjalan 100% di browser lewat algoritme client-side yang deterministik dan instan. Ini membuktikan inovasi AI tidak harus bergantung pada cloud mahal: arsitekturnya siap ditingkatkan ke LLM (Gemini) sebagai lapisan opsional, sementara inti produk tetap gratis, privat, dan berfungsi offline."
>
> **Yang ditonjolkan di submission:** arsitektur zero-backend yang inovatif, bank soal + generator adaptif sebagai fondasi RAG-lite, roadmap Gemini API (penjelasan soal & rencana adaptif berbasis skor), dan skalabilitas ke PWA + sinkronisasi Firebase (opt-in).
