---
name: studio-paket-metadata
description: Menghasilkan paket siap upload di projects/<slug>/dist/ mencakup thumbnail 16:9 (1280x720), cover 9:16 (1080x1920), metadata.md (judul A/B, deskripsi + chapter + kredit otomatis, caption Short/Reels/TikTok, hashtag, pinned comment), dan salinan .srt.
---

# Skill 4: Paket Metadata & Thumbnail (Checkpoint 3)

Skill ini berjalan di Tahap 6 setelah MP4 16:9 dan/atau 9:16 selesai dirender dan terverifikasi `ffprobe`.

## 1. Thumbnail 16:9 & Cover 9:16 (`render-thumb.mjs`)
Buat `projects/<slug>/thumb.json` memakai foto hero terbaik dari `assets/`, dengan aturan desain CTR tinggi:
- **Maksimal 3-5 kata raksasa** (terbaca jelas walau dilihat kecil di layar HP).
- **1 kata kunci disorot blok Amber (`#E2A83B`)** dengan teks gelap `#0D1117`.
- **1 stempel kontras Merah (`#D94632`)** berisi *curiosity gap* 2-3 kata (contoh: `BUKAN PEMICUNYA`, `FAKTA TERSEMBUNYI`).
- **Bracket fokus kuning/amber** menunjuk langsung ke objek utama foto.
- Untuk **Cover 9:16 (`1080x1920`)**, seluruh teks & objek kunci berada di zona tengah (`y: 380..1540`) agar tetap utuh saat dipotong ke grid profil 1:1 / 4:5 Instagram dan TikTok.

Jalankan generator:
```powershell
node studio/engine/render-thumb.mjs projects/<slug>/thumb.json
```
Wajib periksa `dist/thumbnail-16x9.png` dan `dist/cover-short-9x16.png` dengan `read_file` untuk memastikan posisi bracket tepat di objek dan nol teks terpotong.

## 2. Paket Teks Upload (`projects/<slug>/dist/metadata.md`)
Susun `metadata.md` tanpa em dash (`—`) dan tanpa buzzword AI generik:
1. **3 Opsi Judul A/B (YouTube Long 16:9):**
   - Opsi 1: Rasa penasaran + konteks tahun/lokasi (kuat untuk Search + Browse).
   - Opsi 2: Pertanyaan kontradiktif singkat.
   - Opsi 3: Sudut koreksi mitos ("Bukan X: Fakta Asli...").
2. **2 Opsi Judul Short / Reels / TikTok (9:16):** Maksimal 65 karakter agar tidak terpotong di feed.
3. **Deskripsi YouTube Long:**
   - 2 paragraf ringkas (natural, tanpa spoiler seluruh isi di baris pertama).
   - **Daftar Bab (Timestamps)** otomatis diturunkan dari `chapters.json` (format `00:00`, `01:08`, dst.).
   - **Kredit Arsip Foto & Lisensi** otomatis diturunkan dari `assets/assets-manifest.json`.
   - 5-7 hashtag relevan.
4. **Caption Short / Reels / TikTok:** Padat 3-4 kalimat + 1 pertanyaan spesifik pancingan komentar + hashtag.
5. **Pinned Comment:** 1 pertanyaan lanjutan yang memancing diskusi di kolom komentar.

## 3. CHECKPOINT 3 (Final Upload Package)
Salin `subtitles.srt` final ke `projects/<slug>/dist/` dan serahkan daftar lengkap berkas siap upload kepada user:
- `dist/<slug>-16x9.mp4` + `dist/thumbnail-16x9.png` + `dist/subtitles-long.srt`
- `dist/<slug>-9x16.mp4` + `dist/cover-short-9x16.png` + `dist/subtitles-short.srt`
- `dist/metadata.md`
