---
name: studio-produksi-visual
description: Membangun video HTML berbasis Style Pack (default Jurnalisme Visual Palet 3 Midnight Archival) dan motion-kit.js dengan Asset Triage wajib, Safe Zone bawah, serta Checkpoint 2 Visual Gate (--safezone) sebelum render MP4.
---

# Skill 3: Produksi Visual, Asset Triage, & Visual Gate

Skill ini mengubah `beats.json` yang sudah disetujui di Checkpoint 1 menjadi file HTML deterministik (16:9 per bab dan/atau 9:16 Short) yang siap dirender tanpa *drop-frame*.

## Tahap 4a: Pengumpulan Aset & Asset Triage Wajib
1. **Hierarki sumber jujur:**
   - Prioritas 1: Foto asli bebas lisensi (Wikimedia Commons API, NASA, DVIDS, arsip Public Domain).
   - Prioritas 2: Foto lokasi modern yang autentik (beri konteks jelas, jangan klaim sebagai foto abad lama).
   - Prioritas 3 (bila foto asli tidak ada): Ilustrasi/gambar buatan yang **wajib** diberi label `ILUSTRASI` di kredit. Jangan pernah membuat wajah tokoh sejarah nyata seolah foto asli.
2. **Catat di `assets/assets-manifest.json`:** Simpan `{ "file", "title", "author", "license", "sourceUrl" }` untuk setiap aset agar `studio-paket-metadata` bisa membuat kredit deskripsi otomatis.
3. **Asset Triage Gate:** Jalankan:
   ```powershell
   node studio/engine/snap.mjs --assets projects/<slug>/assets projects/<slug>/qa/assets-sheet.png
   ```
   Buka `assets-sheet.png` dengan `read_file` dan **periksa setiap foto dengan mata**: pastikan tidak ada foto terbalik, pantulan aneh, plakat teks yang salah sangka sebagai gedung, watermark, atau resolusi di bawah `1000px`. Ganti aset yang gagal sebelum menulis HTML.

## Tahap 4b: Bangun HTML dari Style Pack & `motion-kit.js`
1. Salin kerangka dari `studio/styles/jurnalisme-visual/`:
   - Long 16:9: `starter-16x9.html` -> `projects/<slug>/long/ch01.html` (dan `ch02.html`, dst. bila multi-bab).
   - Short 9:16: `starter-9x16.html` -> `projects/<slug>/short/index.html`.
2. Muat `vo-align.js` via `<script src="vo-align.js"></script>` (bebas CORS di `file://`) dan inisialisasi `StudioKit.createStage({ W, H, dur, offsetSec, voSrc, safeBottom })`.
   - Untuk multi-bab Long Form, ambil `offsetSec` dan `dur = exactFrames / fps` persis dari `chapters.json` agar **0 ms audio-visual drift**.
3. **Kunci Identitas Visual (Palet 3: Midnight Archival):**
   - Latar `#0D1117 -> #151D28` berlapis (non-flat) + grain deterministik 12 fps.
   - Teks `#F0ECE2`, sorotan fakta `#E2A83B` (amber), konflik/bantahan `#D94632`.
   - Tidak ada teks di bawah `30px`; tanpa `<section>` fade; tanpa `Date.now()` / `Math.random()`.
4. **Kunci Safe Zone (Fokus Batas Bawah Saja):**
   - **16:9 Long:** Batas bawah `110px`. Subtitle `Editorial Bar` duduk di `bottom: 125px`. Headline dan elemen visual utama wajib selesai di atas `y = 890px`.
   - **9:16 Short:** Batas bawah `400px`. Subtitle `Kinetic Word-Highlight` duduk di `bottom: 430px`. Susun judul pendek di atas, media di tengah, dan pastikan nol tabrakan dengan subtitle.
5. **Klip Video B-Roll (Opsional untuk Long Form):**
   - Untuk memecah kejenuhan visual di Long Form (5-10 menit), selipkan klip MP4 H.264 pendek (`3-7 dtk`, `muted`) tiap 45-90 detik di dalam bingkai `.cut` (tetap ikut kamera `#world`, bukan full-screen polos yang mematikan animasi).
   - Daftarkan dengan `kit.clip('#vid1', { at: 4.0, in: 0.5, out: 5.5, rate: 0.85, hold: true })` agar sinkron presisi saat scrub, Visual Gate (`snap.mjs`), dan render MP4 (`render.mjs`). Beri label kredit sumber (atau `ILUSTRASI / REKONSTRUKSI` bila klip hasil AI).

## Tahap 4c: CHECKPOINT 2 (Visual Gate / Lembar Kerja — WAJIB SEBELUM RENDER)
Sebelum menjalankan `render.mjs`, jalankan `snap.mjs` dengan `--safezone --sheet` pada setiap bab / versi Short:

```powershell
node studio/engine/snap.mjs projects/<slug>/long/ch01.html projects/<slug>/qa/ch01 0.5 3.5 9.0 15.0 --safezone --sheet
node studio/engine/snap.mjs projects/<slug>/short/index.html projects/<slug>/qa/short 0.5 3.5 9.0 15.0 --safezone --sheet
```

1. Pastikan output CLI melaporkan `ERRORS: []` dan semua `<img>` berstatus `ok: true`.
2. Periksa `contact-sheet.png` dengan mata:
   - Apakah ada teks/kredit keluar bingkai atau terpotong?
   - Apakah ada elemen masuk ke bawah garis merah `--safezone`?
   - Apakah subtitle bertabrakan dengan headline atau foto?
   - Perbaiki dulu bila ada temuan, lalu potret ulang sampai bersih.
3. **Tampilkan lembar kontak Visual Gate ke user dan tunggu ACC.** Dilarang menjalankan `render.mjs` atau `mix-audio.mjs` sebelum user menyetujui Visual Gate.

## Tahap 5: Eksekusi Render & Audio Mix (Setelah ACC Visual Gate)
```powershell
# Render bab (exact-frame bt709 yuv420p)
node studio/engine/render.mjs --chapters projects/<slug>/long/chapters.json --fps 30
# Gabung multi-bab + VO + BGM (auto-loop & auto-ducking) + SFX
node studio/engine/mix-audio.mjs projects/<slug>/long/audio.json projects/<slug>/dist/<slug>-16x9.mp4
```
Verifikasi MP4 final dengan `ffprobe` (`pix_fmt=yuv420p`, `color_space=bt709`, durasi tepat, audio `aac`).
