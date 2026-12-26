---
name: studio-paket-metadata
description: Menghasilkan paket siap upload di projects/<slug>/dist/ mencakup thumbnail 16:9 (1280x720), cover 9:16 (1080x1920), metadata.md (judul A/B, deskripsi + chapter + kredit otomatis, caption Short/Reels/TikTok, hashtag, pinned comment), dan salinan .srt.
---

# Skill 4: Paket Metadata & Thumbnail (Checkpoint 3)

Skill ini berjalan di Tahap 6 setelah MP4 16:9 dan/atau 9:16 selesai dirender dan terverifikasi `ffprobe`.

## 1. Thumbnail 16:9 & Cover 9:16 (`render-thumb.mjs`)
Buat `projects/<slug>/thumb.json` memakai foto hero/peta terbaik dari `assets/` (atau `studio/assets/maps/`). Pilih layout yang paling tajam untuk sudut cerita episode:

| `layout` | Kapan Paling Efektif | Field Utama |
|---|---|---|
| `full-hero` | **Full foto objek bersih 100% tanpa bracket/lingkaran** + scrim + judul raksasa *(sangat cocok untuk cover Short 9:16 maupun 16:9)* | `heroImage`, `heroPosition`, `tag`, `titleLines`, `highlightLine`, `stamp` *(opsional)* |
| `split-focus` *(default)* | Artefak tunggal, bangunan/lokasi ikonik, atau objek spesifik *(set `showBracket: false` bila tidak butuh kotak bidik)* | `heroImage`, `bgLeftImage`, `tag`, `titleLines`, `highlightLine`, `stamp`, `bracket16`/`bracket9`, `showBracket` |
| `versus-clash` | Debunking mitos vs fakta, dua kubu/tokoh bertikai, sebelum vs sesudah *(crop bawaan `50% 35%` sering memotong subjek; atur `leftPosition`/`rightPosition` seperti `object-position`, mis. `"30% 60%"`, lalu cek cover dengan mata)* | `leftImage`, `rightImage`, `leftPosition`, `rightPosition`, `leftTag`, `rightTag`, `vsText`, `titleLines`, `highlightLine` |
| `portrait-stat` | Biografi tokoh sejarah, skala korban/pasukan, atau angka besar mencolok *(di 9:16 otomatis full-bleed potret penuh; set `fullBleed: false` untuk bingkai kotak)* | `heroImage`, `portraitName`, `statBig`, `tag`, `titleLines`, `highlightLine`, `fullBleed` |
| `doc-evidence` | Bongkar surat rahasia, pasal perjanjian, kasus hukum, atau dokumen arsip *(di 9:16 otomatis foto latar penuh atmosferik bila `heroImage` diisi; set `fullBleed: false` untuk foto mini)* | `docHeader`, `redactedLabel`, `titleLines`, `highlightLine`, `stamp`, `heroImage`, `fullBleed` |
| `map-mystery` | Ekspedisi laut, perebutan wilayah/pulau, perbatasan, atau rute konflik | `heroImage` *(default peta Nusantara)*, `targetPoint16`/`targetPoint9`, `routeFrom16`/`routeFrom9`, `tag`, `titleLines`, `highlightLine` |
| `spotlight-red` | Foto penuh dengan 1 detail kecil yang janggal atau mengejutkan | `heroImage`, `spotPoint16`/`spotPoint9` `{ x, y, r }`, `titleLines`, `highlightLine` |
| `custom` | **Komposisi khusus topik** bila 7 preset di atas tidak cocok | `customHtml16`/`customHtml9` + `customCss` *(pakai token `{{asset:heroImage}}` / `{{url:assets/...}}`)*, atau `customFile16`/`customFile9` |

### Kebebasan Kreasi (`layout: "custom"`) Bila Template Tidak Cocok
7 preset di atas adalah **titik awal cepat, bukan aturan kaku**. Jika topik episode menuntut komposisi unik yang lebih menjual klik (misalnya halaman koran abad ke-19, pohon silsilah kerajaan, 3 artefak berjajar, skema kapal/benteng, atau kolase investigasi khusus), AI agent **bebas merancang layout thumbnail sendiri** lewat `"layout": "custom"` (`customHtml16`/`customHtml9` atau file terpisah `customFile16`/`customFile9`).

### Multi-Varian A/B Test (Opsional)
Untuk fitur *Test & Compare* YouTube Studio, satu `thumb.json` boleh berisi array `"variants": [ ... ]` untuk mencetak 2-3 opsi layout sekaligus (mis. `dist/thumbnail-A-16x9.png` dan `dist/thumbnail-B-16x9.png`). Field umum di root (`heroImage`, `tag`, dll.) otomatis diwarisi setiap varian.

### Guardrail Mutu Wajib (Preset Maupun `custom`)
- **Identitas Palet Midnight Archival:** `#0D1117 -> #151D28`, teks `#F0ECE2`, sorotan `#E2A83B` (amber) / `#D94632` (merah kontras).
- **Keterbacaan Feed HP:** Maksimal **3-5 kata raksasa**, tanpa em dash (`—`), kontras tajam agar langsung terbaca walau thumbnail diperkecil.
- **Zona Aman:**
  - **16:9 (`1280x720`):** Kosongkan pojok kanan bawah agar tidak tertimpa badge durasi YouTube.
  - **9:16 (`1080x1920`):** Seluruh teks & objek kunci wajib berada di zona tengah (`y: 380..1540`) agar tetap utuh saat dipotong ke grid profil 1:1 / 4:5 Instagram dan TikTok.
- **Kejujuran Aset:** Jangan memalsukan wajah tokoh sejarah nyata seolah foto asli.

Jalankan generator (tambahkan `--safezone` saat ingin mengecek garis zona aman terlebih dulu, lalu render ulang tanpa `--safezone` untuk file final):
```powershell
node studio/engine/render-thumb.mjs projects/<slug>/thumb.json
```
Wajib periksa hasil PNG (`dist/thumbnail-16x9.png`, varian A/B bila ada, dan `dist/cover-short-9x16.png`) dengan `read_file` untuk memastikan fokus titik/bracket tepat dan nol teks terpotong.

## 2. Paket Teks Upload (`projects/<slug>/dist/metadata.md`)
Susun `metadata.md` tanpa em dash (`—`) dan tanpa buzzword AI generik:
1. **3 Opsi Judul A/B (YouTube Long 16:9):**
   - Opsi 1: Rasa penasaran + konteks tahun/lokasi (kuat untuk Search + Browse).
   - Opsi 2: Pertanyaan kontradiktif singkat.
   - Opsi 3: Sudut koreksi mitos ("Bukan X: Fakta Asli...").
2. **2 Opsi Judul Short / Reels / TikTok (9:16 · Maks 65 Karakter · Wajib Anti-Spoiler):**
   - Judul Short tampil di bagian bawah layar sejak detik 0 di Shorts feed. Karena itu, judul wajib menjual **kontras, taruhan, atau misteri awal**, dan **dilarang keras membocorkan jawaban twist** yang baru dibuka di akhir video.
   - *Buruk (Spoiler -> retensi jatuh):* `"Gunung di Sumbawa Ini Menghapus Musim Panas Dunia!"` (membocorkan pelaku Tambora sebelum penonton sempat penasaran; APV anjlok ke 39,6%).
   - *Baik (Anti-Spoiler -> retensi tinggi):* `"Salju Turun di Bulan Juni 1816: Siapa Pelakunya?"`, `"Belanda Melepas Manhattan Demi Pulau 3 KM di Maluku"` (112,99% APV), `"Kapal Remuk di Es Antartika 1915, 28 Awak Selamat Semua"` (99,69% APV).
3. **Deskripsi YouTube Long:**
   - 2 paragraf ringkas (natural, tanpa spoiler seluruh isi di baris pertama).
   - **Daftar Bab (Timestamps)** otomatis diturunkan dari `chapters.json` (format `00:00`, `01:08`, dst.).
   - **Kredit Arsip Foto & Lisensi** otomatis diturunkan dari `assets/assets-manifest.json`.
   - 5-7 hashtag relevan.
4. **Caption Short / Reels / TikTok:** Padat 3-4 kalimat + 1 pertanyaan spesifik pancingan komentar + hashtag.
5. **Pinned Comment:** 1 pertanyaan spesifik atau kontras ringan yang mudah dijawab penonton dalam 1 kalimat singkat (bukan paragraf panjang) untuk memicu diskusi cepat di kolom komentar.

## 3. CHECKPOINT 3 (Final Upload Package)
Salin `subtitles.srt` final ke `projects/<slug>/dist/` dan serahkan daftar lengkap berkas siap upload kepada user:
- `dist/<slug>-16x9.mp4` + `dist/thumbnail-16x9.png` + `dist/subtitles-long.srt`
- `dist/<slug>-9x16.mp4` + `dist/cover-short-9x16.png` + `dist/subtitles-short.srt`
- `dist/metadata.md`
