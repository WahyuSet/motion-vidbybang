# Studio Produksi Video (Bang Motion Studio)

Aturan ini mengunci alur produksi video Long Form (16:9) dan Short Form (9:16) di workspace ini. Semua skill studio berada di `.agents/skills/`, engine & style pack di `studio/`, dan seluruh episode baru ditempatkan di `projects/<slug>/`.

## Hukum Dasar
1. **Patuhi aturan anti-PPT & determinisme** di `SKILL.md` upstream Bang Motion: satu dunia kontinu `#world`, nol `<section>` fade ala slide, nol `Date.now()` atau `Math.random()` di jalur render, keterbacaan minimal `30px`, dan tanpa em dash (`—`) di teks layar maupun naskah.
2. **Jangan ubah berkas upstream Bang Motion** (`SKILL.md`, `references/`, `assets/`, `scripts/`, `docs/`). Semua pengembangan dilakukan di `studio/` dan `.agents/skills/`.
3. **Style Pack default (Terkunci):** `studio/styles/jurnalisme-visual/` dengan palet **Opsi 3 (Tengah Malam & Amber / Midnight Archival)**: `#0D1117 -> #151D28`, teks `#F0ECE2`, aksen `#E2A83B`, bahaya/konflik `#D94632`. Watermark channel otomatis **Jejakala** di pojok kanan atas lewat `studio/brand/brand.js`.
4. **Safe Zone (Fokus Batas Bawah Saja) & Subtitle Tanpa Box:**
   - Semua subtitle **tanpa kotak/box latar** (murni tulisan bersih dengan stroke gelap tajam agar terbaca di atas visual apa pun).
   - Long 16:9 (`1920x1080`): zona bawah aman `110px` (subtitle di `bottom: 125px`).
   - Short 9:16 (`1080x1920`): zona bawah aman `400px` (subtitle Karaoke Pop kata aktif menyala emas `#F5C451` di `bottom: 430px`).

## Alur Produksi 6 Tahap & 3 Checkpoint Wajib

Setiap episode baru wajib mengikuti urutan ini tanpa melompati checkpoint:

1. **Tahap 1 · Narasi (`studio-narasi`):** Susun naskah lisan terstruktur di `projects/<slug>/vo-script.md` (Long **6-10 menit, 4-8 bab, 780-1400 kata, ≤ 90 dtk / 170 kata per bab** dengan Pertanyaan Utama di 15 dtk pertama yang dijawab di ±80%, pertanyaan kecil + kalimat penarik per bab, dan penutup fakta konkret; topik < 3 menit dibuat Short, bukan Long. Turunan Short **40-55 dtk, 95-135 kata, plafon keras 60 dtk** dengan gaya storytelling eskalasi: hook < 3 dtk maks 12 kata, pertanyaan utama, 1-2 re-hook organik, penutup tajam, dan judul anti-spoiler) sekaligus **naskah bersih siap copy-paste TTS** tanpa heading/nomor/markdown di `vo-long-clean.txt` dan `vo-short-clean.txt` (plus tampilkan blok teks bersihnya langsung di chat). Naskah bersih wajib lolos `node studio/engine/lint-vo.mjs` (`LINT_OK`) sebelum Tahap 2; untuk Long sertakan `vo-script.md` (`lint-vo.mjs vo-long-clean.txt vo-script.md`) agar jumlah dan panjang bab ikut dicek.
2. **Tahap 2 · VO & Auto-Sync (`studio/engine/align-vo.py`):** User generate audio VO dari luar (`assets/vo-long.wav` dan/atau `assets/vo-short.wav`), lalu jalankan `align-vo.py --script vo-script.md --text vo-short-clean.txt` (untuk Long: `--text projects/<slug>/vo-long-clean.txt`; kosakata Whisper hanya diambil dari `## Daftar Ejaan Resmi`, dan `--text` menyamakan ejaan subtitle ke naskah bersih dengan timing tetap) untuk menghasilkan `vo-align.json`, `vo-align.js` (bebas CORS `file://`), `subtitles.srt`, dan `chapters.json` (batas bab kelipatan frame eksak).
3. **Tahap 3 · See What You Say (`studio-see-what-you-say`):** Petakan 1-ke-1 setiap frasa VO dengan entitas visual wajib tampil, gerak kamera, dan titik SFX di `beats.json` + `audio.json`.
   - **CHECKPOINT 1 (WAJIB ACC USER):** Tunjukkan ringkasan naskah, cek ejaan `subtitles.srt`, dan tabel Beat Sheet kepada user. Dilarang download aset atau menulis kode HTML sebelum ACC.
4. **Tahap 4 · Produksi Visual (`studio-produksi-visual`):**
   - Kumpulkan aset foto berlisensi + jalankan **Asset Triage** (`node studio/engine/snap.mjs --assets <dir> <out.png>`) dan periksa lembar kontak aset dengan mata agar tidak ada foto salah/terbalik.
   - Bangun bab HTML 16:9 (`long/ch01.html`, dst.) dan/atau 9:16 (`short/index.html`) memakai `studio/styles/<gaya>/` + `studio/engine/motion-kit.js`.
   - Jalankan **Visual Gate** (`node studio/engine/snap.mjs <htmlFile> <qaDir> <detik...> --safezone --sheet`) dan periksa lembar kontak secara visual. Untuk Short 9:16, Visual Gate juga wajib lolos `node studio/engine/lint-vo.mjs short/beats.json` (`LINT_OK`) dan `node studio/engine/tempo-check.mjs short/index.html` (`TEMPO_OK`), serta memakai layout native `v-*` (`layouts-v.css`) sesuai aturan Short di `studio-see-what-you-say`. Untuk Long 16:9, Visual Gate wajib lolos `node studio/engine/lint-vo.mjs long/beats.json long/chapters.json` (`LINT_OK`: adegan ≤ 15 dtk, `shots` wajib, B-roll `clip-*` / `c-clip` tiap 45-90 dtk atau `noBroll` beralasan, headline ≤ 6 kata tanpa gema VO, bab ≤ 90 dtk) dan `node studio/engine/tempo-check.mjs long/chNN.html --long` di setiap bab (`TEMPO_OK`), serta memakai layout full-bleed `c-*` (`layouts-c.css`) minimal 50% durasi sesuai aturan Long (3c) di `studio-see-what-you-say`.
   - **CHECKPOINT 2 (WAJIB ACC USER SEBELUM RENDER):** Tunjukkan lembar kontak Visual Gate (`--safezone`) ke user. Dilarang menjalankan `render.mjs` sebelum user ACC visual & posisi subtitle.
5. **Tahap 5 · Render & Audio Mix (`render.mjs` + `mix-audio.mjs`):**
   - Render tiap bab ke MP4 `bt709 yuv420p` exact-frame via `render.mjs`.
   - Gabung multi-bab + VO + BGM (auto-loop & auto-ducking) + SFX dari `studio/sound-pack/` via `mix-audio.mjs` ke `projects/<slug>/dist/`.
6. **Tahap 6 · Paket Metadata (`studio-paket-metadata` + `render-thumb.mjs`):**
   - Hasilkan `thumbnail-16x9.png`, `cover-short-9x16.png`, `metadata.md` (3 opsi judul A/B, deskripsi + chapter otomatis + kredit lisensi otomatis, caption Shorts/Reels/TikTok, hashtag, pinned comment), dan salin `.srt` final ke `projects/<slug>/dist/`.
   - **CHECKPOINT 3 (Final Upload Package):** Serahkan seluruh daftar berkas siap upload di `projects/<slug>/dist/`.

## Mode Autonomous Harian (Khusus Short 9:16)

Alur interaktif 6 tahap + 3 Checkpoint di atas tetap merupakan **default mutlak** untuk semua sesi manual. Pengecualian hanya berlaku bila prompt secara eksplisit diawali `MODE: AUTONOMOUS SHORT` (dipicu oleh scheduled automation harian):
- Jalankan protokol penuh di `.agents/skills/studio-auto-short/SKILL.md` (khusus Short 9:16 **40-55 dtk / 95-135 kata, plafon keras 60 dtk**, 1 episode/hari, kurasi ~70% sejarah/misteri lokal Nusantara & ~30% sejarah dunia ekstrem, judul anti-spoiler, wajib **NO RASIS / NO SARA**).
- Checkpoint 1 & 2 berubah menjadi **Self-Audit Gate** (inspeksi `assets-sheet.png` & `contact-sheet.png` via `read_file`, maks 2x perbaikan otomatis; jika tetap gagal, wajib berhenti dengan status `NEEDS_REVIEW` tanpa upload ke Buffer).
- Output akhir yang lolos QA otomatis dijadwalkan tayang pukul **19:00 WIB** di **Buffer** (`BUFFER_POST_MODE=scheduled`, bisa diganti ke `draft` lewat `.env`) dan mengirim laporan monitoring + `contact-sheet.png` ke **Telegram Bot**.
