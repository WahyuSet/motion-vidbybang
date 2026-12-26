---
name: studio-auto-short
description: Orkestrator automation harian (unattended) khusus Short 9:16 (40-55 dtk, 95-135 kata, gaya storytelling eskalasi) untuk channel Jejakala. Hanya aktif saat prompt diawali "MODE: AUTONOMOUS SHORT". Tidak mengubah alur manual interaktif.
---

# Skill Autonomous: Daily Short 9:16 (Jejakala)

Skill ini **hanya** berjalan ketika prompt secara eksplisit memuat header `MODE: AUTONOMOUS SHORT` (dipicu oleh Antigravity Scheduled Automation harian pukul 15:00 WIB untuk target tayang 19:00 WIB). Pada sesi manual tanpa header ini, **tetap ikuti alur interaktif 6 tahap + 3 Checkpoint wajib di `AGENTS.md`**.

## Guardrail Mutlak
1. **Format Terkunci:** Khusus **Short 9:16 (`1080x1920`)**. Target durasi **40-55 detik (95-135 kata, plafon keras audio TTS 60 detik)** dengan gaya **Storytelling Eskalasi** (lihat Struktur Short Wajib di `studio-narasi`). Jangan membuat Short > 60 detik maupun Long Form 16:9 pada run ini.
2. **NO RASIS / NO SARA:** Dilarang keras memilih topik atau menulis kalimat yang menyinggung ras, agama, suku, antargolongan, ujaran kebencian, klaim sejarah tak terverifikasi, atau provokasi sektarian. Seluruh narasi wajib berbasis fakta arsip/sejarah yang netral dan edukatif.
3. **Anti-Duplikat:** Selalu periksa `projects/topics-log.json` dan daftar folder `projects/*` sebelum menetapkan slug/topik.
4. **Hukum Visual Bang Motion Tetap Berlaku:** Palet 3 *Midnight Archival* (`#0D1117 -> #151D28`, `#F0ECE2`, `#E2A83B`, `#D94632`), watermark `JEJAKALA`, tanpa em dash (`—`), tanpa `<section>` slide, tanpa `Date.now()` / `Math.random()`, safe zone bawah `400px`, subtitle Karaoke Pop di `bottom: 430px`.
5. **Auto-Schedule 19:00 WIB & Fail-Safe Monitoring:** Output akhir yang lolos QA otomatis dijadwalkan tayang di **Buffer pukul 19:00 WIB** (`BUFFER_POST_MODE=scheduled`, `mode: customScheduled`, `saveToDraft: false`) sehingga user cukup monitoring dari Telegram (punya jendela ~3,5 jam untuk koreksi/batal jika perlu). Jika gagal di tahap mana pun atau gagal QA > 2x, **hentikan proses tanpa upload ke Buffer** dan wajib kirim laporan via `notify-telegram.mjs`.

---

## Alur Eksekusi End-to-End (1 Short / Run)

### Langkah 0 · Kurasi Topik Harian
1. Baca `projects/topics-inbox.txt` dan `projects/topics-log.json`.
2. Jika `topics-inbox.txt` memiliki baris non-komentar (`#`) pertama, ambil baris itu sebagai topik utama (dan hapus baris tersebut dari `topics-inbox.txt` hanya setelah tahap akhir selesai).
3. Jika `topics-inbox.txt` kosong, gunakan `search_web` untuk mencari **1 topik sejarah unik & punya daya tarik tinggi di Shorts feed Indonesia** dengan bobot kurasi berbasis analitik (~70% Lokal/Nusantara, ~30% Dunia Ekstrem; cek 3-4 episode terakhir di `topics-log.json` agar tetap bervariasi dan tidak mengulang sub-tema yang sama berturut-turut):
   - **Prioritas Utama (~70% · Sejarah & Misteri Lokal Nusantara):** sejarah jalur/hutan/tempat ikonik dan asal-usul mitos berbasis arsip (pola *Alas Roban*, *Alas Purwo*, *Gunung Kawi*), kisah mengejutkan kolonial/perdagangan Nusantara (pola *Pulau Run*), peristiwa olahraga/diplomasi/tokoh Nusantara tak terduga (pola *PSSI 1938*), tragedi atau teknologi maritim/arsitektur Nusantara yang terlupakan.
   - **Prioritas Kedua (~30% · Sejarah Dunia Ekstrem & Ikonik):** kisah survival mustahil (pola *Endurance*), sosok/fenomena global yang sudah akrab di telinga audiens Indonesia (pola *Vlad/Dracula*), atau insiden/operasi perang berisiko tinggi. **Hindari** trivia lokal Eropa/asing yang terlalu jauh dari konteks audiens feed Indonesia.
4. Verifikasi fakta inti (tahun, lokasi, tokoh, angka) lewat minimal 2 sumber kredibel via `search_web`, pastikan punya minimal 3 foto arsip berlisensi (Visual-First), pastikan lulus filter **NO RASIS / NO SARA**, dan pastikan slug (`kebab-case`) belum pernah ada di `projects/topics-log.json` maupun folder `projects/`.

### Langkah 1 · Naskah Short Storytelling Eskalasi (`studio-narasi`)
Terapkan seluruh aturan storytelling & bahasa lisan mengalir anti-AI di `.agents/skills/studio-narasi/SKILL.md` (masuk dari tokoh/adegan, rantai sebab-akibat *tapi/akibatnya/celakanya*, maks 2-3 angka kunci, tanpa template berulang `"Masalahnya..."`, ramah lidah TTS, nol em dash, dan jalankan loop **Draft -> Audit -> Final**):
- Buat folder `projects/<slug>/` (`assets/`, `short/`, `qa/short/`, `dist/`).
- Ikuti **Struktur Short Wajib** di `studio-narasi`: 3 kandidat hook (< 3 dtk, maks 12 kata, konflik di 5 kata pertama), Pertanyaan Utama yang baru terjawab di ±75-85% durasi, 1-2 re-hook organik tiap 12-18 dtk, penutup tajam (Loop Alami kalimat utuh atau Ironi + Pancingan Komentar).
- Tulis `projects/<slug>/vo-script.md` (berisi `## Daftar Ejaan Resmi` untuk Whisper `--script`, `## Hook Kandidat`, `## Struktur Short`, `## Peta Visual Short` dengan Visual Hook Konflik di frame awal, + naskah Short **95-135 kata**, optimal **105-130 kata**).
- Tulis `projects/<slug>/vo-short-clean.txt` (murni teks lisan bersih hasil revisi Final tanpa heading, nomor, atau markdown; pisahkan antar ketukan dengan baris kosong `\n\n` agar `tts.mjs` menjaga jeda dramatis).
- Jalankan `node studio/engine/lint-vo.mjs projects/<slug>/vo-short-clean.txt`. Jika `LINT_FAIL` (`word-count`, `hook-length`, kata terlarang, dll.), perbaiki naskah lalu ulangi lint sebelum TTS (maks 2x; jika tetap gagal, ikuti Fail-Safe `NEEDS_REVIEW`).

### Langkah 2 · TTS Otomatis & Auto-Sync Whisper
```bash
node studio/engine/tts.mjs projects/<slug>/vo-short-clean.txt projects/<slug>/assets/vo-short.wav
# Pakai python3 di Linux cloud (Remote Agents) atau python di Windows
python3 studio/engine/align-vo.py projects/<slug>/assets/vo-short.wav --out-dir projects/<slug>/short --script projects/<slug>/vo-script.md --text projects/<slug>/vo-short-clean.txt --fps 30
```
- `tts.mjs` otomatis memakai profil `short` (jeda paragraf terjaga + tempo sigap) saat membaca berkas `vo-short-clean.txt`. Catat `provider` dan `durationSec` dari output `TTS_OK`. Batas wajar `durationSec`: **38-60 detik** (ideal 40-55 dtk). Bila > 60 detik atau < 38 detik, padatkan/sesuaikan `vo-short-clean.txt` sekali lalu ulangi Langkah 2.
- Dengan `--text`, kata subtitle otomatis sama dengan naskah bersih. Tetap baca sekilas `short/subtitles.srt`; bila masih ada yang janggal (mis. timing satu kata), perbaiki di `subtitles.srt`, `vo-align.json`, dan `vo-align.js`.

### Langkah 3 · Beat Sheet & Audio Plan (`studio-see-what-you-say`)
- Susun `projects/<slug>/short/beats.json` berisi **6-8 adegan** (untuk durasi 40-55 dtk) mengikuti **Standar V2 Anti-PPT Short 9:16** (`studio-see-what-you-say` bagian 3b): 100% full-bleed edge-to-edge (`v-*` dan `custom-*`, **tanpa `v-detail-punch`**), minimal 4 layout berbeda, dilarang layout sama berurutan, ganti visual nyata (foto/video/animasi) tiap 1,5-3 dtk dengan `shots` (maks 2,5 dtk di 10 dtk pertama dan maks 4 dtk setelahnya), campur 2-3 klip video B-roll bergerak + minimal 1 animasi kustom (`custom-*`), minim teks di layar (tanpa tumpukan eyebrow `v-tag` dan `v-credit`, cukup 1 teks kunci 1-3 kata di momen penting saja), dan **frame `0.0-1.5s` (termasuk cover `1.2s`)** memakai `v-fullbleed` atau `v-word-slam` kontras tinggi/dramatis dengan **Visual Hook Konflik** (bukan sekadar tahun/nama lokasi). Bila memakai Penutup Loop Alami, adegan terakhir memakai `v-loop-close` kembali mulus ke frame 0 (3b poin 10).
- Jalankan `node studio/engine/lint-vo.mjs projects/<slug>/short/beats.json` dan perbaiki headline sampai `LINT_OK`.
- Susun `projects/<slug>/short/audio.json` memakai BGM & SFX yang benar-benar ada di `studio/sound-pack/` (BGM volume `0.10-0.14`, SFX `0.18-0.28`, `chapters: ["../dist/<slug>-9x16-video.mp4"]`, `vo: "../assets/vo-short.wav"`).

### Langkah 4 · Aset Berlisensi & Self-Audit Gate 1 (Asset Triage)
1. Cari kandidat foto berlisensi:
   ```powershell
   node studio/engine/fetch-assets.mjs search "<kata kunci arsip bahasa Inggris/lokal>" --limit 8
   ```
2. Pilih 5-7 foto terbaik (hindari watermark, plakat teks, foto terlalu gelap/kecil), simpan spesifikasi ke `projects/<slug>/assets/fetch-spec.json`, lalu unduh:
   ```powershell
   node studio/engine/fetch-assets.mjs download projects/<slug>/assets/fetch-spec.json projects/<slug>/assets
   ```
3. Jalankan **Self-Audit Gate 1**:
   ```powershell
   node studio/engine/snap.mjs --assets projects/<slug>/assets projects/<slug>/qa/assets-sheet.png
   ```
   Buka `projects/<slug>/qa/assets-sheet.png` dengan `read_file`. Jika ada foto salah/terbalik/watermark/pecah, ganti aset tersebut sebelum menulis HTML.

### Langkah 5 · Bangun Short HTML & Self-Audit Gate 2 (Visual Gate)
1. Bangun `projects/<slug>/short/index.html` mengikuti **Standar V2 Anti-PPT** berbasis `layouts-v.css` (`1080x1920`, `safeBottom: 400`, `subMode: 'kinetic'`, `maxWords: 4`, muat `vo-align.js`, grid `#world` rapat tepi-ke-tepi untuk `cam.whip`, multi-shot `.shot-layer` berganti tiap 1,5-3 dtk, color grading sinematik, bebas header slide berulang, tanpa `v-detail-punch`, serta `dur` tepat mengikuti `durationSec` VO + `0.4s` nafas akhir).
2. Jalankan **Self-Audit Gate 2**. Pertama cek tempo, lalu potret 6-8 titik waktu mewakili setiap adegan termasuk `1.2s` untuk cover:
   ```powershell
   node studio/engine/tempo-check.mjs projects/<slug>/short/index.html
   node studio/engine/snap.mjs projects/<slug>/short/index.html projects/<slug>/qa/short 1.2 <t2> <t3> <t4> <t5> <t6> --safezone --sheet
   ```
3. Pastikan `tempo-check` mencetak `TEMPO_OK`. Bila `TEMPO_FAIL`, tambahkan shot (`cam.punch`, `cam.cut`, `wordSlam`, `fly`) di rentang detik yang dilaporkan; ini dihitung sebagai satu siklus perbaikan.
4. Periksa output CLI snap (`ERRORS: []`, semua `imgs` berstatus `ok: true`) **dan** baca `projects/<slug>/qa/short/contact-sheet.png` dengan `read_file`:
   - Nol teks terpotong / keluar bingkai.
   - Nol elemen konten masuk ke bawah garis merah safe zone `400px`.
   - Subtitle Karaoke Pop (`bottom: 430px`) tidak menimpa headline atau kartu bukti.
   - Frame `1.2s` layak sebagai cover Short.
5. Jika ada temuan, perbaiki `short/index.html` lalu jalankan `tempo-check.mjs` dan `snap.mjs` ulang (**maksimal 2x siklus perbaikan**, gabungan tempo dan visual).
6. **Fail-Safe:** Jika setelah 2x perbaikan masih ada error/pelanggaran visual:
   - Catat episode ke `projects/topics-log.json` dengan `"status": "NEEDS_REVIEW"`.
   - Kirim laporan Telegram:
     ```powershell
     node studio/engine/notify-telegram.mjs --status NEEDS_REVIEW --slug "<slug>" --title "<Judul>" --photo "projects/<slug>/qa/short/contact-sheet.png" --note "<ringkasan temuan QA>"
     ```
   - **STOP segera. Dilarang render atau upload ke Buffer.**

### Langkah 6 · Render, Audio Mix, Verifikasi FFprobe
```powershell
node studio/engine/render.mjs projects/<slug>/short/index.html projects/<slug>/dist/<slug>-9x16-video.mp4 --fps 30
node studio/engine/mix-audio.mjs projects/<slug>/short/audio.json projects/<slug>/dist/<slug>-9x16.mp4
ffprobe -v error -show_entries format=duration:stream=codec_name,width,height,pix_fmt,color_space -of json projects/<slug>/dist/<slug>-9x16.mp4
```
Pastikan `width=1080`, `height=1920`, `pix_fmt=yuv420p`, `color_space=bt709`, ada stream audio `aac`, dan durasi sesuai VO.

### Langkah 7 · Metadata, Auto-Schedule Buffer (19:00 WIB), Log, & Monitoring Telegram
1. Tulis `projects/<slug>/dist/metadata.md` (judul Short <= 65 karakter **wajib Anti-Spoiler** sesuai `studio-paket-metadata`: jual kontras/misteri dan dilarang membocorkan jawaban twist akhir; caption 3-4 kalimat + pertanyaan diskusi singkat + kredit lisensi dari `assets-manifest.json` + hashtag `#Shorts #Sejarah #Jejakala`, tanpa em dash), salin `short/subtitles.srt` ke `dist/subtitles-short.srt`, dan tulis teks siap kirim ke `projects/<slug>/dist/buffer-caption.txt` (judul anti-spoiler + caption singkat + `#Shorts` + 5 hashtag).
2. Buat `projects/<slug>/thumb.json` (pakai foto hero terbaik & judul 3-5 kata besar sesuai `.agents/skills/studio-paket-metadata/SKILL.md`, utamakan preset full-bleed seperti `full-hero`, `portrait-stat`, `versus-clash`, `map-mystery`, `doc-evidence`, atau `spotlight-red`), lalu render cover 9:16 untuk lampiran Telegram:
   ```bash
   node studio/engine/render-thumb.mjs projects/<slug>/thumb.json
   ```
3. Upload & jadwalkan otomatis tayang pukul **19:00 WIB** ke **Buffer**:
   ```powershell
   node studio/engine/upload-buffer.mjs --video projects/<slug>/dist/<slug>-9x16.mp4 --title "<Judul Short>" --caption-file projects/<slug>/dist/buffer-caption.txt --thumb-ms 1200
   ```
4. Tambahkan entri baru ke `projects/topics-log.json` (`{ date, slug, title, format: "9x16", ttsProvider, durationSec, status: "SUCCESS_SCHEDULED", scheduledAt, bufferPosts }`) dan hapus baris dari `topics-inbox.txt` bila topik berasal dari inbox.
   - **Khusus lingkungan Cloud (Antigravity Remote Agents):** Sinkronkan log topik ringan ke remote git agar run esok hari tidak mengulang topik yang sama (jangan pernah commit `.env` atau file `.mp4`/`.wav`):
     ```bash
     git add projects/topics-log.json projects/topics-inbox.txt && git commit -m "chore(short): log <slug>" && git push || true
     ```
5. Kirim notifikasi sukses beserta `contact-sheet.png` dan lampiran cover `dist/cover-short-9x16.png` ke Telegram:
   ```powershell
   node studio/engine/notify-telegram.mjs --status SUCCESS_SCHEDULED --slug "<slug>" --title "<Judul>" --duration "<dur>s" --provider "<ttsProvider>" --post-id "<id1,id2>" --scheduled-at "<scheduledLabel>" --photo "projects/<slug>/qa/short/contact-sheet.png" --cover "projects/<slug>/dist/cover-short-9x16.png" --note "Otomatis dijadwalkan tayang 19:00 WIB via Buffer. Jika sempat, cover 9:16 terlampir bisa dipasang manual."
   ```

### Penanganan Kegagalan Fatal
Jika terjadi kegagalan teknis tak terpulihkan di langkah mana pun (mis. seluruh TTS error, Buffer API gagal, render crash), wajib jalankan:
```powershell
node studio/engine/notify-telegram.mjs --status FAILED --slug "<slug-atau-daily>" --title "<Judul-atau-Pending>" --note "Gagal di <tahap>: <ringkasan error>"
```
sebelum mengakhiri sesi.
