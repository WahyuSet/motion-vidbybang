---
name: studio-see-what-you-say
description: Menerjemahkan audio VO hasil align-vo.py menjadi Beat Sheet 1-ke-1 (See What You Say) yang mengikat detik VO dengan entitas visual wajib tampil, gerak kamera, dan titik SFX, serta menyiapkan Checkpoint 1 sebelum produksi visual.
---

# Skill 2: See What You Say (Beat Sheet & Checkpoint 1)

Prinsip inti: **penonton harus MELIHAT apa yang baru saja mereka DENGAR pada detik yang sama.** Tidak ada kalimat nganggur di atas gambar diam, dan tidak ada nama tokoh, kota, bangunan, benda, atau angka yang disebut tanpa bukti visual di layar.

## Input Wajib
1. `vo-align.json` & `subtitles.srt` (hasil `python studio/engine/align-vo.py <vo.wav> --out-dir <dir> --script vo-script.md`).
2. `vo-script.md` (naskah resmi + daftar ejaan resmi).
3. `chapters.json` (khusus Long Form multi-bab).

## Aturan Pemetaan 1-ke-1 & Variasi Komposisi
1. **Ekstrak Daftar Entitas:** Setiap nama orang, kota, benteng/gedung, benda bersejarah, dokumen, peta, atau angka di VO dicatat sebagai entitas wajib tampil.
2. **Satu Adegan = 3-5 Elemen Bertumpuk (*Akresi*):** Tiap frasa VO menambah 1 elemen (foto subjek + kartu bukti arsip + label/tahun + anotasi/panah/stempel). Jangan membuat 1 gambar diam + 1 kalimat per adegan.
3. **Katalog 19 Layout Resmi (`studio/styles/jurnalisme-visual/layouts.css`):** Pilih field `"layout"` untuk setiap adegan sesuai fungsi naratifnya:

| ID `layout` | Kategori | Kapan Dipakai & Primitif Utama |
|---|---|---|
| `dossier-split` | Inti | Foto arsip + kartu bukti + counter + stempel tinta `.fx-stamp-ink` (`fly`, `docHighlight`, `counter`, `stampSlam`) |
| `hero-bleed` | Inti | Hook pembuka / ganti bab: foto penuh tanpa kotak + reticle bidik Pro (`reticleLock`, `SvgKit.reticleSvg`) |
| `split-vs` | Inti | Mitos vs fakta, dua kubu bertikai, sebelum vs sesudah (`fly`, `stampSlam`) |
| `doc-redact` | Inti | Pasal perjanjian, surat rahasia, kliping arsip (`redactReveal`, `docHighlight`, `stampSlam`) |
| `evidence-board` | Inti | Rantai sebab-akibat / jejaring 3 tokoh terhubung benang merah berpanah (`fly`, `drawPath`, `label`) |
| `timeline-track` | Inti | Perjalanan 3-4 era berurutan di satu rel berjalan (`barGrow`, `fly`) |
| `map-tactical` | Inti | Peta sejarah baseplate (`studio/assets/maps/`) + rute panah meluncur & radius konflik (`mapRoute({ headSel })`, `SvgKit.compassSvg`) |
| `stat-compare` | Inti | Perbandingan angka / kekuatan lewat batang data (`barGrow`) |
| `scale-grid` | Inti | Rasio skala ("dari N unit, cuma 1 tersisa") memakai ikon `SvgKit` (`gridPop`, `counter`) |
| `quote-profile` | Inti | Pengenalan tokoh kunci + kutipan catatan asli (`fly`, `say`, `docHighlight`) |
| `line-chart` | Inti | Grafik kurva tren sejarah (populasi, inflasi, korban, komoditas) + area gradasi & titik puncak (`chartReveal`, `SvgKit.chartPath`) |
| `cutout-hero` | Editorial 2.5D | Tokoh/artefak PNG cutout di depan tipografi raksasa terbelah + mini-badge (`parallax`, `splitAround`, `clusterPop`, cocok di `.ly-surface-paper`) |
| `chapter-poster` | Editorial 2.5D | Pembuka bab besar atau *plot twist* berbalut *crimson wash* + serif italic `.em-serif` (`spliceFlash`, `cam.whip`, `say`, `.fx-crimson`) |
| `collage-spread` | Editorial 2.5D | 2 foto/kliping miring organik + panel kutipan sumber primer ber-highlight (`fly`, `docHighlight`, cocok di `.ly-surface-paper`) |
| `recap-web` | Editorial 2.5D | Penutup episode: rangkuman 4 simpul fakta terhubung ke 1 jangkar/inti konflik (`clusterPop`, `drawPath`, ikon `jangkar`) |
| `clip-letterbox` | Klip B-Roll | Monitor footage 16:9 utuh + tag lokasi + timecode (`clip({ tcSel })`) |
| `clip-editorial-split` | Klip B-Roll | Footage bergerak didampingi panel dossier/angka (`clip`, `fly`, `counter`) |
| `clip-annotated` | Klip B-Roll | Footage penuh dengan reticle bidik Pro & callout di atas aksi (`clip`, `reticleLock`) |
| `clip-dual-compare` | Klip B-Roll | Foto arsip DULU disandingkan klip video SEKARANG (`clip`, `fly`, `stampSlam`) |

   **Kebebasan Layout Kustom (`custom-<nama>`):** 19 layout di atas adalah katalog cepat, bukan batas kaku. Jika sebuah adegan punya struktur visual khas topik yang tidak pas dipaksakan ke template bawaan (misalnya skema anatomi kapal/senjata, pohon silsilah dinasti, potongan koran penuh, alur perdagangan bercabang, atau perbandingan 3 lokasi sejajar), AI agent **bebas merancang layout sendiri** dengan memberi ID `"layout": "custom-<deskripsi-singkat>"` (mis. `"custom-skema-kapal"`, `"custom-silsilah"`). Wajib tuliskan deskripsi struktur visualnya di kolom *Entitas Visual & Gerak Kamera* pada Checkpoint 1 agar user dapat meninjau sebelum masuk tahap produksi. Layout kustom dihitung sebagai variasi unik dalam aturan rotasi.

4. **Aturan Rotasi Komposisi, Tempo Sub-Beat, & Polarity Shift Wajib:**
   - **Dilarang memakai `layout` yang sama di 2 adegan berurutan.**
   - Satu bab Long Form (6-8 adegan) minimal memakai **4 `layout` berbeda**; satu Short 9:16 minimal **4 `layout` berbeda** (lihat 3b; di Short utamakan visual layar penuh lewat layout native `v-*` atau varian full-bleed `.is-full` di `catalog-9x16.html`, sambil menyelipkan layout klasik seperti `collage-spread` atau `recap-web` untuk variasi ritme).
   - Maksimal **2 adegan berbasis foto/video beruntun** sebelum menyelipkan instrumen non-foto (`doc-redact`, `timeline-track`, `map-tactical`, `stat-compare`, `scale-grid`, `line-chart`, `recap-web`; di Short juga `v-bignum`, `v-word-slam`, dan `v-map-zoom`, walau ada foto/peta redup di belakangnya, karena fokusnya angka, kata, atau rute).
   - **Tempo Sub-Beat Anti-Diam:** Di 20-30 detik pembuka (*Hook*), rencanakan 1 aksi visual/geser fokus kamera setiap **2,5-3,5 detik**. Di isi bab, rencanakan minimal 1 sub-beat akresi atau pergeseran fokus tiap **4-6 detik** (dilarang membiarkan visual statis > 6 detik tanpa elemen/gerak baru).
   - **Polarity Shift Terkendali (Long Form 5-10 menit; Short lihat 3b poin 7):** Pertahankan latar *Midnight Archival* gelap sebagai basis **70-75%** durasi. Sisipkan 1-2 adegan **Kertas Arsip Hangat (`.ly-surface-paper`, 15-20% durasi)** saat memakai `cutout-hero` atau `collage-spread` agar mata penonton tetap segar, serta gunakan `chapter-poster` (`.ly-surface-crimson`) di awal bab besar atau momen *plot twist*.
   - **Smart Subtitle Suppression (16:9 Long Form):** Catat rentang detik `"subSuppress": true` pada adegan tipografi penuh seperti `chapter-poster` agar subtitle bawah tidak ganda/bertabrakan dengan teks raksasa di layar.
   - Pada Long Form, sisipkan **1 adegan `clip-*` tiap 45-90 detik** bila tersedia B-roll.
### 3b. Aturan Khusus Short 9:16
Short ditonton di ponsel sambil menggulir, jadi bahasanya berbeda dari Long Form: gambar penuh layar, pergantian framing cepat, dan satu kata kunci besar per framing.

1. **Tempo shot:** satu framing maks **2,5 dtk di 10 dtk pertama** dan maks **4 dtk** setelahnya. Satu adegan `beats.json` (6-12 dtk) dipecah menjadi 3-5 shot di field `shots` (lihat kontrak data). Jenis shot: `cut` (`cam.cut`, pindah instan), `punch` (`cam.punch`, zoom cepat z 1.6-2.4 ke detail), `kenburns` (`kenBurns`, gerak lambat foto, ambient), `wipe` (`maskWipe`), `slam` (`wordSlam`), `fly` (elemen masuk). `kenburns` tidak dihitung sebagai shot baru karena gerakannya lambat.
2. **Layout:** minimal **60% durasi memakai layout full-bleed**, yaitu layout native `v-*` (tabel di bawah, pilihan pertama) atau layout lama dengan varian `.is-full` (`catalog-9x16.html`). Layout lama `.is-full` cocok untuk instrumen data dan dokumen (`stat-compare`, `map-tactical`, `doc-redact`, `timeline-track`, `dossier-split`). Minimal **4 layout berbeda**, tetap dilarang layout sama berurutan.
3. **Gambar penuh layar sebagai default:** foto mengisi 1080x1920 (`v-*`: `.bleed-wrap` + `.v-media` + `.v-scrim`; layout lama: `.is-full` + `.bleed-wrap` + `kit.bleed()`). Kartu/kotak berbingkai kecil hanya untuk dokumen dan data.
4. **Headline = kata kunci 1-3 kata** (`.v-key`, 132px), tidak mengulang kalimat subtitle. Angka kunci tampil raksasa (`.v-num`, 300px).
5. **Frame cover 1,2 dtk:** wajib `v-fullbleed` atau `v-word-slam` dengan foto kontras tinggi (hindari klip abu-abu pudar) dan kata kunci sudah terbaca.
6. **Punch-in dengan teks overlay: pakai lapisan `#hud`.** Teks di dalam `#world` ikut membesar saat `cam.punch` dan bisa jatuh ke safe zone. Taruh teks overlay adegan punch-in (tag, kata kunci, kredit) di `<div id="hud">` di luar `#world` (lihat starter dan `catalog-9x16-v.html` adegan 3 & 6), lalu tampilkan/sembunyikan per adegan dengan `say`/`unsay`/`label`/`unlabel`. Wajib untuk `v-detail-punch`, `v-map-zoom`, dan punch z >= 1.3 di layout mana pun. Label yang tetap di dunia (mis. label reticle) letakkan di atas titik zoom, bukan di bawahnya.
7. **Permukaan kertas** (`.ly-surface-paper`) boleh 1-2 adegan di Short, terutama untuk `v-word-slam` saat twist. Subtitle tanpa box sulit terbaca di permukaan terang: `v-word-slam` kertas sudah punya gradasi gelap otomatis di belakang zona subtitle; untuk permukaan terang lain tambahkan `<div class="v-subscrim"></div>` di dalam slot.
8. **Kredit foto:** satu posisi tetap `.v-credit` (kanan, y 1252). Kredit lengkap tetap ditulis di `metadata.md`.
9. **Jebakan yang perlu diingat:**
   - Media `.bleed-media` pada layout lama `.is-full` mulai **tidak terlihat** dan baru muncul lewat `kit.bleed(sel, at)`. Lupa memanggil `bleed()` = latar hitam.
   - `label`/`unlabel` menerima array atau NodeList (`label(['#a', '#b'], t)`) dan mengenai semua elemennya. String selector tetap hanya elemen pertama yang cocok.
   - Kamera `cam.punch`/`cam.cut` dengan y negatif (melihat ke atas) menggeser konten dunia ke bawah, ke arah subtitle. Cek frame setelah reframe di Visual Gate.

**Katalog 6 Layout Native Short (`studio/styles/jurnalisme-visual/layouts-v.css`, blueprint di `catalog-9x16-v.html`):**

| ID `layout` | Kategori | Kapan Dipakai & Primitif Utama |
|---|---|---|
| `v-fullbleed` | Native 9:16 | Hook, cover, atau foto kuat: foto penuh + kata kunci di zona bawah (`kenBurns`, `say`, `cam.punch`) |
| `v-bignum` | Native 9:16 | Satu angka kunci raksasa di atas foto redup (`counter`, `fly`, `wordSlam`) |
| `v-detail-punch` | Native 9:16 | Menunjuk detail di foto: reticle lalu kamera menukik dan cut balik (`reticleLock`, `cam.punch`, `cam.cut`) |
| `v-stack` | Native 9:16 | Dulu vs kini, mitos vs fakta: 2 foto selebar layar ditumpuk (`maskWipe`, `stampSlam`) |
| `v-word-slam` | Native 9:16 | Twist atau bantahan: 1-3 kata raksasa, cocok di `.ly-surface-paper` (`wordSlam`, `spliceFlash`) |
| `v-map-zoom` | Native 9:16 | Lokasi atau rute: peta setinggi layar lalu kamera menukik ke pin (`mapRoute`, `cam.punch`, `cam.cut`) |

5. **Satu Momen Istimewa per Bab / Short:** Tentukan tepat di detik mana *plot twist* terjadi (mis. stempel `stampSlam` + micro-shake + `stamp-slam.wav`, atau `spliceFlash` + `cam.whip` masuk ke `chapter-poster`).
6. **Pemetaan SFX (`studio/sound-pack/`):**
   - Pindah adegan (`into` push-through / `cam.whip`) -> `whoosh-soft.wav`
   - Foto arsip / kartu masuk -> `paper-slide.wav` atau `camera-shutter.wav`
   - Sorotan kata kunci / buka sensor dokumen -> `marker-sweep.wav`
   - Stempel / bantahan / twist -> `stamp-slam.wav` (opsional didahului `riser-short.wav` 1,2 dtk sebelumnya)
   - Titik lokasi menyala / bidik fokus -> `map-ping.wav`
   - Angka tahun / batang data / linimasa / kisi skala -> `type-tick.wav`
   - Mini-badge / simpul `clusterPop` bermunculan -> `pop-soft.wav`
   - Kilatan transisi bab `spliceFlash` -> `film-splice.wav`

## Kontrak Data yang Dihasilkan

### 1. `beats.json` (di `long/` dan/atau `short/`)
```json
{
  "slug": "perang-ember",
  "format": "16x9",
  "style": "jurnalisme-visual",
  "duration": 37.0,
  "scenes": [
    {
      "id": "s1",
      "chapter": "ch01",
      "layout": "hero-bleed",
      "start": 0.0,
      "end": 5.12,
      "vo": "Bayangin, dua kota di Italia pernah terkenal karena perang ember.",
      "headline": "Perang gara-gara ember kayu?",
      "highlight": ["ember kayu?"],
      "entities": ["Ember kayu asli Secchia rapita (Modena)", "Reticle bidik detail"],
      "camera": "close-up reticle -> pull-back full-bleed -> push-through kanan",
      "sfx": [
        { "file": "camera-shutter.wav", "at": 0.10, "volume": 0.20 },
        { "file": "marker-sweep.wav", "at": 3.45, "volume": 0.22 },
        { "file": "whoosh-soft.wav", "at": 4.75, "volume": 0.24 }
      ]
    }
  ]
}
```

Untuk **Short 9:16**, setiap adegan juga memuat `shots` (urut waktu, jarak antar shot sesuai aturan tempo 3b), dan field `headline` wajib lolos `node studio/engine/lint-vo.mjs <beats.json>`. Teks headline di `index.html` wajib sama persis dengan field `headline` adegannya (tulis ke `beats.json` dulu, baru ke HTML):
```json
{
  "id": "s1",
  "layout": "v-fullbleed",
  "start": 0.0,
  "end": 6.2,
  "headline": "Tanpa semen",
  "shots": [
    { "at": 0.0, "type": "kenburns", "target": "#s1-media" },
    { "at": 0.25, "type": "fly", "target": "#s1-key" },
    { "at": 2.3, "type": "punch", "target": "detail sambungan batu" },
    { "at": 4.4, "type": "cut", "target": "reframe atas tembok" }
  ]
}
```

### 2. `audio.json` (siap untuk `studio/engine/mix-audio.mjs`)
Memetakan daftar `chapters` MP4, jalur `vo`, segmen `bgm` (dari `studio/sound-pack/`), dan seluruh array `sfx` yang digabungkan dari `beats.json` beserta parameter `ducking`.
- **Standar volume aman (agar VO selalu paling jelas):** BGM pakai `0.10 - 0.14` (plafon engine `0.18`), SFX halus (`camera-shutter`, `paper-slide`, `marker-sweep`, `map-ping`, `type-tick`, `whoosh-soft`) pakai `0.18 - 0.25`, dan SFX aksen (`stamp-slam`, `riser-short`) pakai `0.24 - 0.30` (plafon engine `0.32`).

## CHECKPOINT 1 (WAJIB SEBELUM ASET & KODE)
Tampilkan kepada user dalam satu pesan ringkas:
1. **Cek ejaan `subtitles.srt`** (sorot nama asing/angka jika ada yang perlu dikoreksi sebelum di-burn).
2. **Tabel Beat Sheet** (`Detik | Bab/Adegan | Layout | Kalimat VO | Entitas Visual & Gerak Kamera | SFX`). Untuk Short, kolom *Entitas Visual & Gerak Kamera* menyebut tiap shot (`punch`, `cut`, `slam`, dst.) beserta detiknya.
3. **Daftar Aset Foto & Klip B-Roll yang akan dicari** (serta catatan apakah ada adegan yang butuh ilustrasi berlabel `ILUSTRASI`).

**Tunggu ACC user** sebelum mengunduh aset atau masuk ke `studio-produksi-visual`.
