---
name: studio-produksi-visual
description: Membangun video HTML berbasis Style Pack (default Jurnalisme Visual Palet 3 Midnight Archival) dan motion-kit.js dengan Asset Triage wajib, Safe Zone bawah, serta Checkpoint 2 Visual Gate (--safezone) sebelum render MP4.
---

# Skill 3: Produksi Visual, Asset Triage, & Visual Gate

Skill ini mengubah `beats.json` yang sudah disetujui di Checkpoint 1 menjadi file HTML deterministik (16:9 per bab dan/atau 9:16 Short) yang siap dirender tanpa *drop-frame*.

## Tahap 4a: Pengumpulan Aset & Asset Triage Wajib
0. **Unduh lewat `studio/engine/fetch-assets.mjs`:** untuk Wikimedia Commons, alat ini otomatis mengunduh thumbnail standar 1920px (bukan file original) karena Wikimedia membalas HTTP 429 untuk unduhan original beruntun. Spec boleh berisi URL original; konversi terjadi saat unduh.
1. **Hierarki sumber jujur:**
   - Prioritas 1: Foto asli bebas lisensi (Wikimedia Commons API, NASA, DVIDS, arsip Public Domain).
   - Prioritas 2: Foto lokasi modern yang autentik (beri konteks jelas, jangan klaim sebagai foto abad lama).
   - Prioritas 3 (bila foto asli tidak ada): Ilustrasi/gambar buatan yang **wajib** diberi label `ILUSTRASI` di kredit. Jangan pernah membuat wajah tokoh sejarah nyata seolah foto asli.
2. **Catat di `assets/assets-manifest.json`:** Simpan `{ "file", "title", "author", "license", "sourceUrl" }` untuk setiap aset agar `studio-paket-metadata` bisa membuat kredit deskripsi otomatis.
3. **Asset Triage Gate & Cutout PNG Opsional:** Jalankan:
   ```powershell
   node studio/engine/snap.mjs --assets projects/<slug>/assets projects/<slug>/qa/assets-sheet.png
   ```
   Buka `assets-sheet.png` dengan `read_file` dan **periksa setiap foto dengan mata**: pastikan tidak ada foto terbalik, pantulan aneh, plakat teks yang salah sangka sebagai gedung, watermark, atau resolusi di bawah `1000px`. Ganti aset yang gagal sebelum menulis HTML.
   - **Cutout PNG (untuk `cutout-hero` / `collage-spread`):** Bila sebuah adegan menampilkan tokoh/artefak di depan tipografi (*Text-Behind-Subject*), siapkan versi PNG transparan dari foto berlisensi tersebut (mis. via alat lokal seperti `rembg` / penghapus latar) dan simpan di `assets/<nama>-cutout.png` sambil tetap mencantumkan sumber foto aslinya di `assets-manifest.json`.

## Tahap 4b: Bangun HTML dari Style Pack & `motion-kit.js`
1. Salin kerangka dari `studio/styles/jurnalisme-visual/`:
   - Long 16:9: `starter-16x9.html` -> `projects/<slug>/long/ch01.html` (dan `ch02.html`, dst. bila multi-bab). Starter ini memakai layout full-bleed `c-*` (`layouts-c.css`) dan lapisan `#hud`; buka `catalog-16x9-c.html` untuk blueprint ke-10 layout dan contoh timeline-nya (`catalog-c-timeline.js`). Layout `c-detail-punch` sudah dihapus; gunakan `c-fullbleed`. Aturan adegan Long ada di `studio-see-what-you-say` bagian 3c.
   - Short 9:16: `starter-9x16.html` -> `projects/<slug>/short/index.html`. Starter ini memakai layout native `v-*` (`layouts-v.css`); buka `catalog-9x16-v.html` untuk blueprint ke-10 layout (`v-detail-punch` sudah dihapus; gunakan `v-fullbleed` / montase multi-shot cepat).
   - **Standar V2 Anti-PPT untuk Short 9:16 (Wajib):**
     - **Grid `#world` rapat (flush edge-to-edge):** susun slot bersebelahan rapat (`1080px` horizontal / `1920px` vertikal tanpa celah kosong) agar transisi `cam.whip` dengan directional motion blur mengalir mulus tanpa celah hitam.
     - **Multi-shot cepat & bebas header slide:** satu slot boleh menumpuk 3-5 `.shot-layer` foto/video yang berganti tiap `1,5-3 dtk` sinkron kata kunci VO. Jangan mengulang pola `[v-tag + v-key + v-credit]` di semua adegan; biarkan `>= 50-60%` shot tampil bersih (grading sinematik `.cine-grade` + scrim halus + subtitle Karaoke Pop).
     - **Video B-roll bergerak (`<video class="v-media">`) + animasi kustom (`custom-*`):** sisipkan 2-3 klip video berlisensi/domain publik (di-encode `h264 yuv420p -g 5 -an` agar seek frame-exact super cepat via `kit.clip()`) dan minimal 1 diagram/animasi kustom SVG (`drawPath`, masking video, odometer, penggaris kedalaman) untuk memvisualisasikan aksi/mekanisme cerita.
   - Pastikan selalu memuat `tokens.css`, `layouts.css` (Short: ditambah `layouts-v.css`; Long: ditambah `layouts-c.css`), `studio/engine/svg-kit.js`, dan `studio/engine/motion-kit.js`, serta Google Fonts termasuk `Newsreader` italic untuk aksen `.em-serif`.
2. Rakit tiap adegan di `beats.json` memakai slot kontinu `<div class="ly ly-<layout-id>" id="sN" style="left:...;top:...">` di dalam `#world` (ikuti blueprint markup 19 layout di `studio/styles/jurnalisme-visual/catalog-16x9.html` dan `catalog-9x16.html`).
   - **Mode Full-Bleed Short 9:16:** Pilihan pertama adalah layout native `v-*` (`layouts-v.css`, starter & `catalog-9x16-v.html`). Untuk adegan yang butuh struktur layout lama (data, dokumen, peta taktis), pakai varian `.is-full` berikut. Di Short 9:16, gunakan class `.is-full` + `.bleed-wrap` + `kit.bleed()` sebagai default pada 12 layout (`dossier-split`, `split-vs`, `map-tactical`, `quote-profile`, `cutout-hero`, `clip-editorial-split`, `clip-dual-compare`, serta 5 layout data atmosferik: `doc-redact`, `timeline-track`, `stat-compare`, `scale-grid`, `line-chart`) bersama 3 layout full-bleed bawaan (`hero-bleed`, `chapter-poster` pure tanpa `.cp-card` bila ingin fokus poster penuh, `clip-annotated`). Sisakan 4 layout klasik (`evidence-board`, `collage-spread`, `recap-web`, `clip-letterbox`) untuk variasi ritme visual. Lepas `.is-full` hanya jika sebuah adegan tidak punya foto beresolusi cukup untuk full-bleed.
   - **Merakit Adegan Kustom (`custom-*`) Bila Template Tidak Cocok:** Jika `beats.json` memakai `layout: "custom-*"` atau kebutuhan topik menuntut komposisi/diagram yang belum ada di `layouts.css` maupun `SvgKit`, AI agent **bebas membuat layout, CSS lokal di `<style>` bab, dan ilustrasi/diagram SVG kustom sendiri** di dalam `<div class="ly ly-custom" id="sN"><div class="ly-pad">...</div></div>`. Bungkus konten utama tetap di dalam `.ly-pad` agar safe zone bawah dan watermark kanan atas otomatis terjaga, lalu gerakkan secara deterministik lewat `kit` (`fly`, `drawPath`, `barGrow`, `say`, dll.).
   - Pakai `kit.slotOf('#sN')` untuk titik pusat kamera `(x, y)` tiap slot di `#world`.
   - Pakai primitif SVG Pro & 2.5D Editorial deterministik: `bleed()` (masuk media full-bleed deterministik), `drawPath()` (kurva sejati + `headSel` panah tangen), `mapRoute(..., { headSel })`, `chartReveal()`, `barGrow()`, `redactReveal()`, `reticleLock()`, `gridPop()`, **`parallax()`**, **`cam.whip()`**, **`splitAround()`**, **`clusterPop()`**, **`spliceFlash()`**, kelas filter `.fx-stamp-ink` / `.fx-rough-ink` / `.fx-duotone` / `.fx-crimson` / `.fx-noir` / `.fx-wire-shadow`, kelas tipografi `.em-serif`, serta pustaka `SvgKit` (`mountIcons`, `reticleSvg`, `compassSvg`, `chartPath`, `cutoutPlaceholderSvg`).
   - **Primitif full-bleed (Short 9:16 dan Long `c-*`):** `kenBurns(sel, a, b, { from, to })` (gerak lambat foto), `cam.punch(at, x, y, z, dur)` (zoom cepat ke detail), `cam.cut(at, x, y, z)` (hard cut tanpa tween), `maskWipe(sel, at, { dir })` (buka foto bergaya tirai), `wordSlam(sel, at, { scaleFrom })` (kata raksasa menghantam). Terapkan aturan tempo dan aturan punch-in di `studio-see-what-you-say` bagian 3b (Short) dan 3c (Long): teks overlay adegan punch-in ditaruh di lapisan `#hud` (di luar `#world`) supaya tidak ikut membesar. Arahkan punch ke titik yang menjaga teks dunia tetap di dalam frame: Visual Gate menolak teks overlay yang terpotong tepi layar setelah punch.
   - **Polarity Shift & Smart Subtitle Suppression:** Tambahkan modifier `.ly-surface-paper` (kertas arsip hangat `#EAE3D2`, maks 15-20% durasi) pada `cutout-hero` atau `collage-spread`, dan `.ly-surface-crimson` pada `chapter-poster`. Pada adegan tipografi penuh di 16:9 Long Form (seperti `chapter-poster`), gunakan `kit.muteSub(a, b)` atau opsi `subSuppress: [[a, b]]` di `createStage()` agar subtitle bawah tidak ganda dengan teks besar layar.
   - Untuk `map-tactical`, gunakan baseplate peta sejarah siap pakai di `studio/assets/maps/` (`nusantara-archival.jpg`, `eropa-mediterania-archival.jpg`, `dunia-archival.jpg`) atau foto peta arsip Wikimedia Public Domain dengan `.map-plate.is-duotone`, lalu cantumkan kredit `ILUSTRASI KARTOGRAFI` (atau sumber arsip aslinya).
3. Muat `vo-align.js` (hasil `align-vo.py`; untuk Long jalankan dengan `--script projects/<slug>/vo-script.md --text projects/<slug>/vo-long-clean.txt`) via `<script src="vo-align.js"></script>` (bebas CORS di `file://`) dan inisialisasi `StudioKit.createStage({ W, H, dur, offsetSec, voSrc, safeBottom })`.
   - Untuk multi-bab Long Form, ambil `offsetSec` dan `dur = exactFrames / fps` persis dari `chapters.json` agar **0 ms audio-visual drift**.
4. **Kunci Identitas Visual (Palet 3: Midnight Archival):**
   - Latar `#0D1117 -> #151D28` berlapis (non-flat) + grain deterministik 12 fps.
   - Teks `#F0ECE2`, sorotan fakta `#E2A83B` (amber), konflik/bantahan `#D94632`.
   - Tidak ada teks di bawah `30px`; tanpa `<section>` atau `class="scene"`; tanpa `Date.now()` / `Math.random()`; tanpa em dash (`—`).
5. **Kunci Safe Zone (Fokus Batas Bawah & Watermark):**
   - **16:9 Long:** Batas bawah `110px`. Subtitle `Editorial Bar` (44px, tanpa box) duduk di `bottom: 125px`. Konten `.ly-pad` wajib selesai di atas `y = 812px` (`top >= 112px` agar bebas watermark `JEJAKALA`).
   - **9:16 Short:** Batas bawah `400px`. Subtitle `Kinetic Word-Highlight` duduk di `bottom: 430px`. Konten `.ly-pad` berada di `y: 116..1280px` agar bebas watermark dan subtitle 2 baris.
6. **Klip Video B-Roll (`c-clip` di `layouts-c.css` & 4 Layout Klip di `layouts.css`):**
   - Untuk memecah kejenuhan visual di Long Form (6-10 menit), **wajib** selipkan klip MP4 H.264 pendek (`3-7 dtk`, `muted`) tiap 45-90 detik (dicek lint `broll-gap`; tanpa footage berlisensi isi `"noBroll"` di `beats.json`) memakai `c-clip` (full-bleed bersih tanpa reticle) atau salah satu dari 4 layout klip (`clip-letterbox`, `clip-editorial-split`, `clip-annotated`, `clip-dual-compare`). Di Short 9:16, pakai `v-clip` (full-bleed 1080x1920 `object-fit: cover` + chip `ARSIP` & timecode) atau `<video class="v-media">` langsung di `v-fullbleed`.
   - Daftarkan dengan `kit.clip('#vid1', { at: 4.0, in: 0.5, out: 5.5, rate: 0.85, hold: true, tcSel: '#tc1' })` agar sinkron presisi beserta timecode deterministik saat scrub, Visual Gate (`snap.mjs`), dan render MP4 (`render.mjs`). Beri label kredit sumber (atau `ILUSTRASI / REKONSTRUKSI` bila klip hasil AI).

## Tahap 4c: CHECKPOINT 2 (Visual Gate / Lembar Kerja — WAJIB SEBELUM RENDER)
Untuk **Short 9:16**, Visual Gate terdiri dari tiga perintah yang semuanya wajib lulus:

```powershell
node studio/engine/lint-vo.mjs projects/<slug>/short/beats.json         # harus LINT_OK
node studio/engine/tempo-check.mjs projects/<slug>/short/index.html     # harus TEMPO_OK
node studio/engine/snap.mjs projects/<slug>/short/index.html projects/<slug>/qa/short 1.2 <t2> <t3> <t4> <t5> <t6> --safezone --sheet
```

`tempo-check` gagal (`TEMPO_FAIL`) bila ada jeda tanpa event visual baru > 2,5 dtk di 10 dtk pertama atau > 4 dtk setelahnya. Setiap baris JSON yang dicetaknya menunjuk rentang detik yang perlu diberi shot baru.

Untuk **Long 16:9**, Visual Gate juga wajib lulus semua perintah berikut:

```powershell
node studio/engine/lint-vo.mjs projects/<slug>/long/beats.json projects/<slug>/long/chapters.json   # harus LINT_OK
node studio/engine/tempo-check.mjs projects/<slug>/long/ch01.html --long                           # ulangi untuk setiap chNN.html, harus TEMPO_OK
node studio/engine/snap.mjs projects/<slug>/long/ch01.html projects/<slug>/qa/ch01 1.2 <t2> <t3> <t4> <t5> <t6> --safezone --sheet
```

`lint-vo` menolak adegan > 15 dtk, adegan tanpa `shots`, jarak shot > 3,5 dtk (20 dtk pertama bab 1) atau > 6 dtk, jendela 90 dtk tanpa `clip-*` / `c-clip`, headline > 6 kata atau headline yang menggemakan VO, dan bab > 90 dtk di `chapters.json`. `tempo-check --long` memakai batas 3,5 dtk di 20 dtk pertama bab 1 dan 6 dtk sesudahnya; bab lanjutan (`offsetSec > 0`) seluruhnya dinilai dengan batas 6 dtk.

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
