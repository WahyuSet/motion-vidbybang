# Long Form 16:9 Overhaul Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Membuat Long Form 16:9 Jejakala memikat sepanjang 6-10 menit lewat 6 perbaikan: struktur cerita per bab, gerbang mesin Long, aturan beat Long, varian full-bleed 16:9, disiplin teks, dan target durasi yang jelas.

**Architecture:** Gerbang mesin dulu, aturan skill belakangan. `lib/tempo.mjs` dapat preset Long. `lib/lint-vo-rules.mjs` dapat cek bab dan durasi. `lib/lint-beats-rules.mjs` (baru) memeriksa rencana adegan sebelum HTML ditulis. Set layout full-bleed 16:9 (`c-*`, "cinema") hidup di berkas terpisah `layouts-c.css`, memakai primitif dan pola `#hud` yang sudah ada untuk Short. Terakhir, skill dan AGENTS.md ditulis ulang supaya agent memakai semuanya.

**Tech Stack:** Node 22 (`node:test`, ESM), GSAP 3.12.5, headless Chrome via `studio/engine/lib/cdp.mjs`, CSS murni. Tidak ada dependensi baru.

**Lokasi plan:** `studio/plans/` (bukan `docs/`, folder upstream yang dilindungi AGENTS.md).

**Spec:** Analisa Long Form di sesi sebelumnya (tidak ada berkas spec). Ringkasannya:
- Temuan: 2 dari 3 "Long" berdurasi < 2 menit. Chernobyl (7 bab, 7,4 menit) bercerita kronologis tanpa pertanyaan utama, hook mengumumkan fakta, 4 dari 7 bab ditutup datar, dan penutupnya moral generik. Adegan rata-rata 21 detik (13-28). Dengan ambang Long (hook 3,5 dtk, isi 6 dtk), bab 5 punya 38 dari 84 detik diam, dan jeda makin parah ke belakang. Tidak ada B-roll. Satu komposisi kotak foto + kartu + headline + subtitle di hampir semua frame, dan satu kalimat muncul 3 kali (headline, kartu, subtitle). Peta digambar sebagai poligon kasar padahal baseplate arsip ada. Bab 6 berdurasi 96,6 dtk (> batas 90).
- Rekomendasi:
  1. Struktur Long wajib: pertanyaan utama di 15 dtk pertama dan dijawab di ±80% (bab kedua terakhir); tiap bab punya pertanyaan kecil dan kalimat penarik ke bab berikutnya; penutup fakta konkret, bukan moral; batas 90 dtk per bab dicek.
  2. Gerbang mesin Long: preset `tempo-check --long` (hook 3,5 dtk, isi 6 dtk) di Visual Gate; lint `vo-long` + batas per bab; deteksi headline yang mengulang subtitle.
  3. Aturan beat Long: adegan maks 15 dtk, ganti framing tiap <= 6 dtk, B-roll tiap 45-90 dtk dicek di beat sheet.
  4. Varian full-bleed 16:9 (full-bleed + lower-third, peta zoom dengan baseplate, angka raksasa, word-slam) memakai `kenBurns`/`cam.punch`/`cam.cut`/`#hud`.
  5. Disiplin teks: satu kalimat hidup di satu tempat; headline <= 6 kata; kartu opsional; subtitle Long ±44px.
  6. Target durasi Long ditetapkan: 6-10 menit; konten < 3 menit bukan Long.

## Global Constraints

- Jangan ubah berkas upstream Bang Motion: `SKILL.md` root, `references/`, `assets/`, `scripts/`, `docs/`.
- Nol `Date.now()` / `Math.random()` di jalur render; nol `<section>`; nol `class="scene"`; nol em dash (`—`) di teks layar, naskah, CSS, HTML katalog.
- Teks layar minimal `30px`.
- Palet terkunci: `#0D1117 -> #151D28`, teks `#F0ECE2`, aksen `#E2A83B`, bahaya `#D94632`.
- Stage Long `1920x1080`; safe zone bawah `110px`; subtitle editorial di `bottom: 125px`; konten berakhir di `y <= 812px`; konten mulai `y >= 112px` (watermark JEJAKALA kanan atas).
- Semua primitif dan layout deterministik saat scrub maju-mundur.
- Short 9:16 tidak boleh berubah perilakunya: ambang `tempo-check` default (2,5/4) dan semua uji Short tetap lulus. `lintBeats` untuk Short hanya menegakkan aturan yang sudah tertulis di `studio-see-what-you-say` 3b (field `shots`, jarak shot 2,5/4 dtk, headline 1-3 kata); jangan tambahkan aturan Short baru.
- Uji yang harus tetap hijau di akhir setiap task: `node --test "studio/engine/lib/*.test.mjs"`, `python -m unittest studio/engine/test_align_vo.py`, `node studio/engine/verify-layouts.mjs` (`ALL_VERIFY_LAYOUTS_PASSED`), `node studio/engine/verify-thumbs.mjs` (`ALL_VERIFY_THUMBS_PASSED`).
- Bahasa teks skill & pesan CLI: Indonesia, gaya sama dengan berkas yang ada.

## Review Focus

1. **Bab 2 dst. dinilai dengan ambang hook.** Bab lanjutan (`offsetSec > 0`) tidak punya hook; kalau preset Long memakai hook 3,5 dtk di awal setiap bab, semua bab lanjutan gagal palsu. Diuji di Task 1 (`long preset drops hook for later chapters`).
2. **Episode tanpa B-roll sama sekali lolos.** Aturan "klip tiap 45-90 dtk bila tersedia" mudah dihindari dengan tidak memakai klip. Episode > 180 dtk tanpa `clip-*` harus gagal kecuali `beats.json` menulis alasan di `"noBroll"`. Diuji di Task 3 (`flags episode without b-roll` dan `noBroll waiver`).
3. **Headline kata kunci dianggap mengulang.** Headline 1-3 kata memang diambil dari VO (See What You Say). Deteksi gema hanya untuk headline >= 4 kata yang muncul utuh di VO adegannya. Diuji di Task 3 (`short keyword headline is not an echo`).
4. **Subtitle 44px menabrak layout lama 16:9.** Subtitle lebih tinggi bisa menabrak kartu di `catalog-16x9.html`. Audit katalog lama harus tetap lulus di Task 4.
5. **Teks dunia ikut membesar saat punch di 16:9.** Pola `#hud` dan uji post-punch saat ini dikunci ke `1080x1920`. Uji harus berjalan dengan ukuran stage dari `OPENER`. Diuji di Task 5 (post-punch pada `catalog-16x9-c.html`).

---

## File Structure

| Berkas | Status | Tanggung jawab |
|---|---|---|
| `studio/engine/lib/tempo.mjs` + `tempo.test.mjs` | Ubah | `tempoOptions()` preset Short/Long |
| `studio/engine/tempo-check.mjs` | Ubah | Flag `--long`, hook hanya bab pertama |
| `studio/engine/lib/lint-vo-rules.mjs` + test | Ubah | `vo-long` word-count, `lintChapters()`, `lintChapterDurations()` |
| `studio/engine/lib/lint-beats-rules.mjs` + `lint-beats-rules.test.mjs` | Baru | `lintBeats()`: panjang adegan, jarak shot, B-roll, headline |
| `studio/engine/lint-vo.mjs` | Ubah | Menerima `vo-script.md`, `chapters.json`, `beats.json` |
| `studio/styles/jurnalisme-visual/tokens.css` | Ubah | `.sub-editorial` 44px |
| `studio/styles/jurnalisme-visual/layouts-c.css` | Baru | 6 layout full-bleed 16:9 `c-*` + `#hud` 16:9 |
| `studio/styles/jurnalisme-visual/catalog-16x9-c.html` + `catalog-c-timeline.js` | Baru | Katalog `c-*` (24 dtk) |
| `studio/styles/jurnalisme-visual/starter-16x9.html` | Ubah | Starter Long memakai `c-*` + `#hud` |
| `studio/engine/verify-layouts.mjs` | Ubah | Audit katalog `c-*`, post-punch generik W/H |
| `.agents/skills/studio-narasi/SKILL.md`, `studio-see-what-you-say/SKILL.md`, `studio-produksi-visual/SKILL.md`, `AGENTS.md` | Ubah | Aturan Long |

---

### Task 1: Preset tempo Long (Rekomendasi 2, bagian tempo)

**Files:** Modify `studio/engine/lib/tempo.mjs`, `studio/engine/lib/tempo.test.mjs`, `studio/engine/tempo-check.mjs`

**Interfaces:**
- Produces: `tempoOptions({ long = false, offset = 0 } = {}) -> { hookEnd, hookMax, bodyMax, ambientMin }`
  - Short (default): `{ hookEnd: 10, hookMax: 2.5, bodyMax: 4.0, ambientMin: 1.5 }` (sama dengan default `findTempoGaps` sekarang).
  - Long: `{ hookEnd: 20, hookMax: 3.5, bodyMax: 6.0, ambientMin: 1.5 }`.
  - `offset > 0` (bab lanjutan) di mode apa pun: `hookEnd: 0`.
- CLI: `node studio/engine/tempo-check.mjs <file.html> [--long] [--hook-max n] [--body-max n]`. Ambil `offset` dari `window.OPENER.OFFSET`. `--hook-max`/`--body-max` menimpa preset; nilai yang bukan angka hingga (NaN, kosong) -> cetak error dan exit 1 (bukan lulus diam-diam, temuan reviewer sebelumnya).

- [ ] **Step 1: Uji yang gagal** di `tempo.test.mjs`:
  - `short preset matches current defaults`: `assert.deepEqual(tempoOptions(), { hookEnd: 10, hookMax: 2.5, bodyMax: 4, ambientMin: 1.5 })`.
  - `long preset`: `tempoOptions({ long: true })` -> `{ hookEnd: 20, hookMax: 3.5, bodyMax: 6, ambientMin: 1.5 }`.
  - `long preset drops hook for later chapters`: `tempoOptions({ long: true, offset: 40.4 }).hookEnd === 0`; dan `findTempoGaps([{t:0,d:.5},{t:5.5,d:.5}], 8, tempoOptions({ long: true, offset: 40.4 })).ok === true` (jeda 5,5 dtk di awal bab 2 lulus dengan batas isi 6).
- [ ] **Step 2:** `node --test "studio/engine/lib/*.test.mjs"` -> FAIL (`tempoOptions` tidak diekspor).
- [ ] **Step 3:** Implementasikan `tempoOptions` dan pakai di CLI.
- [ ] **Step 4:** `node --test "studio/engine/lib/*.test.mjs"` -> `# fail 0`.
- [ ] **Step 5: Regresi nyata** (berkas proyek di-gitignore, hanya ada lokal):
  - `node studio/engine/tempo-check.mjs projects/krakatau-1883/long/ch01.html --long` -> catat hasilnya. Dulu lulus dengan hook 10 dtk; dengan hook 20 dtk boleh gagal, dan itu temuan, bukan alasan mengubah preset.
  - `node studio/engine/tempo-check.mjs projects/chernobyl-1986/long/ch05.html --long` -> `TEMPO_FAIL`, total gap pelanggaran sekitar 30-40 dtk.
  - `node studio/engine/tempo-check.mjs projects/chernobyl-1986/long/ch02.html --long` -> `TEMPO_OK`.
  - `node studio/engine/tempo-check.mjs studio/styles/jurnalisme-visual/starter-9x16.html` -> tetap `TEMPO_OK` (Short tidak berubah).
  - `node studio/engine/tempo-check.mjs x.html --body-max` -> exit 1 dengan pesan error.
- [ ] **Step 6: Commit** `feat(tempo): --long preset (3.5/6s), hook only on first chapter, reject non-numeric limits`

---

### Task 2: Lint Long: durasi total, panjang bab, durasi bab (Rekomendasi 2, 6)

**Files:** Modify `studio/engine/lib/lint-vo-rules.mjs`, `studio/engine/lib/lint-vo-rules.test.mjs`, `studio/engine/lint-vo.mjs`

**Interfaces:**
- `lintText(text, { kind: 'vo-long' })` sekarang juga memberi `word-count` bila di luar **780-1400 kata** (±6-10 menit pada 2,2 kata/dtk).
- `lintChapters(scriptMd: string) -> { ok, issues }`: baca bagian `## Versi Long` sampai `## Versi Short` (atau akhir), pecah per heading `### `, buang tag `[JEDA ...]`. Aturan:
  - `chapter-count`: jumlah bab di luar 4-8.
  - `chapter-length`: bab > **170 kata** (±85 dtk pada tempo TTS nyata ±2 kata/dtk; Chernobyl bab 6 = 187 kata = 96,6 dtk). `match` = judul bab + jumlah kata.
- `lintChapterDurations(chapters: object) -> { ok, issues }` untuk `chapters.json`: `chapter-duration` bila `durationSec > 90`.
- CLI `lint-vo.mjs`: berkas bernama `vo-script.md` -> `lintChapters`; `chapters.json` -> `lintChapterDurations`; aturan lain tidak berubah.

- [ ] **Step 1: Uji yang gagal**:
  - `vo-long word range`: 700 kata `vo-long` -> `word-count`; 1000 kata -> tidak ada `word-count`.
  - `chapter-length flags long chapter`: naskah dengan `## Versi Long`, 4 bab, salah satunya 187 kata -> tepat 1 issue `chapter-length` yang `match`-nya memuat judul bab itu.
  - `chapter-count`: naskah 2 bab -> `chapter-count`.
  - `jeda tags are not words`: bab berisi `[JEDA BAB 1s]` dihitung tanpa tag itu.
  - `chapter durations`: `{ chapters: [{ id: 'ch06', durationSec: 96.6 }, { id: 'ch01', durationSec: 40.4 }] }` -> satu issue `chapter-duration` dengan `match` memuat `ch06`.
- [ ] **Step 2:** `node --test "studio/engine/lib/*.test.mjs"` -> FAIL.
- [ ] **Step 3:** Implementasi.
- [ ] **Step 4:** `node --test ...` -> `# fail 0`.
- [ ] **Step 5: Regresi nyata**:
  - `node studio/engine/lint-vo.mjs projects/chernobyl-1986/vo-script.md projects/chernobyl-1986/long/chapters.json` -> `LINT_FAIL`: `chapter-length` untuk Bab 6 dan `chapter-duration` untuk `ch06`.
  - `node studio/engine/lint-vo.mjs projects/krakatau-1883/vo-long-clean.txt` -> memuat `word-count` (140 kata) di samping temuan lama.
  - `node studio/engine/lint-vo.mjs projects/pulau-run-1667/vo-short-clean.txt` -> tetap `LINT_OK`.
- [ ] **Step 6: Commit** `feat(lint-vo): Long word range, chapter count/length from vo-script, chapter duration from chapters.json`

---

### Task 3: Lint beat sheet (Rekomendasi 3, 5)

**Files:** Create `studio/engine/lib/lint-beats-rules.mjs`, `studio/engine/lib/lint-beats-rules.test.mjs`; Modify `studio/engine/lint-vo.mjs` (cabang `.json` selain `chapters.json` memanggil `lintBeats`, plus lint headline yang sudah ada)

**Interfaces:**
- `lintBeats(beats: object) -> { ok, issues: { rule, scene, match }[] }`. Format dari `beats.format` (`'9x16'` = Short, lainnya = Long). Aturan:
  - `scene-length`: Long, `end - start > 15`.
  - `shots-missing`: adegan tanpa array `shots` (Long dan Short).
  - `shot-gap`: jarak antar titik `[start, ...shots[].at, end]` > batas. Long: 3,5 dtk bila titik awal < 20 dan adegan di bab pertama (`chapter` kosong atau `'ch01'`), selain itu 6. Short: 2,5 bila < 10, selain itu 4. Shot `type: 'kenburns'` tidak dihitung sebagai titik (ambient).
  - `broll-gap`: Long dengan total durasi (`max(end)`) > 180 dtk: setiap jendela 90 dtk harus memuat adegan `layout` berawalan `clip-`; satu issue per jendela kosong. Dilewati bila `beats.noBroll` berupa string tidak kosong.
  - `headline-length`: kata headline > 6 (Long) atau > 3 (Short).
  - `headline-echo`: headline >= 4 kata yang (setelah lowercase dan tanda baca dibuang) muncul utuh sebagai substring `vo` adegannya.

- [ ] **Step 1: Uji yang gagal** (fixture objek kecil di dalam test):
  - `flags scene longer than 15s in Long`.
  - `flags missing shots`.
  - `flags shot gap over 6s in Long body` dan `hook gap limit 3.5s in first chapter`.
  - `kenburns shots do not count`.
  - `flags episode without b-roll` (durasi 300 dtk, tanpa `clip-*` -> >= 3 issue `broll-gap`) dan `noBroll waiver` (`noBroll: "tidak ada footage berlisensi"` -> 0 `broll-gap`).
  - `flags long headline` (7 kata Long; 4 kata Short).
  - `flags headline echo`: headline `"Dunia tahu ledakan ini dari negara lain"`, vo `"Tapi dunia tahu ledakan ini dari negara lain, bukan dari Soviet."` -> `headline-echo`.
  - `short keyword headline is not an echo`: headline `"Tanpa semen"` dengan vo yang memuat "tanpa semen" -> tidak ada `headline-echo`.
- [ ] **Step 2:** `node --test ...` -> FAIL (modul belum ada).
- [ ] **Step 3:** Implementasi + sambungkan ke CLI.
- [ ] **Step 4:** `node --test ...` -> `# fail 0`.
- [ ] **Step 5: Regresi nyata**:
  - `node studio/engine/lint-vo.mjs projects/chernobyl-1986/long/beats.json` -> `LINT_FAIL` dengan `scene-length`, `shots-missing`, `broll-gap`, `headline-echo` atau `headline-length`.
  - `node studio/engine/lint-vo.mjs projects/pulau-run-1667/short/beats.json` -> catat hasilnya di laporan task. Kalau gagal hanya karena aturan baru, itu temuan, bukan alasan melonggarkan ambang.
- [ ] **Step 6: Commit** `feat(lint): beat sheet rules for scene length, shot gaps, b-roll spacing, headline length and echo`

---

### Task 4: Subtitle editorial 44px (Rekomendasi 5)

**Files:** Modify `studio/styles/jurnalisme-visual/tokens.css` (`.sub-editorial` `font-size:36px` -> `44px`, `-webkit-text-stroke` 3.5px -> 4px)

- [ ] **Step 1:** Ubah token.
- [ ] **Step 2:** `node studio/engine/verify-layouts.mjs` -> `ALL_VERIFY_LAYOUTS_PASSED`. Bila audit `catalog-16x9.html` gagal karena subtitle lebih tinggi menabrak elemen, perbaiki posisi elemen itu di katalog (jangan kecilkan subtitle) dan catat sebagai ruling.
- [ ] **Step 3:** `node studio/engine/snap.mjs studio/styles/jurnalisme-visual/catalog-16x9.html <scratch> 2.2 26.2 50.2 --safezone --sheet` lalu periksa dengan mata: subtitle 2 baris tidak menabrak konten.
- [ ] **Step 4: Commit** `feat(style): editorial subtitle 44px for Long`

---

### Task 5: Set full-bleed 16:9 `c-*` (Rekomendasi 4)

**Files:** Create `studio/styles/jurnalisme-visual/layouts-c.css`, `catalog-16x9-c.html`, `catalog-c-timeline.js`; Modify `studio/engine/verify-layouts.mjs`

**Interfaces:**
- Consumes: `kenBurns`, `cam.punch`, `cam.cut`, `maskWipe`, `wordSlam`, `counter`, `mapRoute`, `reticleLock`, `label`/`unlabel` (array), `say`/`unsay`; `.bleed-wrap` (dikecualikan audit); baseplate `studio/assets/maps/*.jpg`.
- Produces (semua diskop `#stage.ratio-16x9`):
  - Komponen: `.c-media` (`inset:0`, cover), `.c-scrim` (gradasi gelap kiri 0-45% dan bawah 60-100%), `.c-zone` (`left:96px; right:96px; top:112px; bottom:330px`, berakhir di y=750), `.c-credit` (`right:96px; top:770px`, Plex Mono 30px, tanpa kotak), `.c-key` (Barlow Condensed 800, `font-size:104px`), `.c-tag`, `.c-num` (`font-size:260px`), `.c-num-label` (44px), `.c-slam` (`font-size:200px`).
  - `#stage.ratio-16x9 #hud` dan `#hud .in-flow` dengan aturan sama seperti 9:16 di `layouts-v.css`.
  - Layout: `c-fullbleed` (foto penuh + lower-third kata kunci di kiri bawah zona), `c-bignum` (angka raksasa kiri, foto redup), `c-detail-punch` (reticle, label di atas kotak, teks di `#hud`), `c-split` (dua foto setinggi layar kiri/kanan dengan garis aksen, untuk dulu-kini/mitos-fakta), `c-word-slam` (frasa raksasa, boleh `.ly-surface-paper` + scrim otomatis di belakang subtitle), `c-map-zoom` (baseplate penuh + rute/pin SVG, teks di `#hud`).
  - Katalog: 6 slot ber-ID `s1`..`s6` (audit memakai `s${i+1}`) x 4 dtk (`dur: 24.0`), slot di `left: i*2400px`, VO demo 6 segmen <= 4 kata pada `a = i*4 + 0.3`, `b = i*4 + 3.7`. Probe determinisme: `worldTx`, transform media slot 1, teks `.c-num` slot 2, opacity `.c-slam` slot 5, `strokeDashoffset` rute slot 6.
- `testPostPunchOverlays(htmlFile, times, opts)` dijadikan generik: ukuran viewport dan batas layar dari `window.OPENER.W/H` (bukan 1080x1920 tetap), dan pemilih elemen ditambah `.c-credit, .c-key, .c-tag, .c-num, .c-num-label, .c-slam` untuk HUD dan dunia.

- [ ] **Step 1: Uji yang gagal** di `verify-layouts.mjs`:
  - `EXPECTED_C_LAYOUTS` (6 id) di hygiene statis (+ 3 berkas baru di daftar em dash/Date.now).
  - `auditCatalogRuntime(catalog-16x9-c.html, 1920, 1080, { snapTimes: [1.8, 5.8, 9.8, 13.8, 17.8, 21.8], probeExpr: C_CATALOG_PROBE, probeTimes: [21.8, 9.8, 1.8, 13.8, 17.8], label: '6/6 layout c-* 16:9 full-bleed' })`; daftar `isLeafBox` ditambah kelas `c-*`.
  - `tempo-check.mjs catalog-16x9-c.html --long` harus exit 0.
  - `testPostPunchOverlays(catalog-16x9-c.html, [2.8, 7.0, 10.6, 15.0, 18.6, 22.6], { mustShow: { 10.6: ['s3-key'], 22.6: ['s6-key'] }, subscrimAt: '#s5' })`.
- [ ] **Step 2:** `node studio/engine/verify-layouts.mjs` -> FAIL (`layouts-c.css` ENOENT).
- [ ] **Step 3:** Tulis CSS, katalog, timeline; generalisasi `testPostPunchOverlays`.
- [ ] **Step 4:** `node studio/engine/verify-layouts.mjs` -> `CATALOG_OK (catalog-16x9-c.html ...)`, `POST_PUNCH_OK` untuk ketiga katalog/starter, `ALL_VERIFY_LAYOUTS_PASSED`.
- [ ] **Step 5: Periksa dengan mata**: `snap.mjs catalog-16x9-c.html <scratch> 1.8 5.8 9.8 10.6 13.8 17.8 21.8 22.6 --safezone --sheet`. Kriteria: foto mengisi frame, nol area kosong besar, teks HUD tidak membesar saat punch, subtitle terbaca di kertas, tidak ada teks dunia yang menabrak teks HUD.
- [ ] **Step 6: Commit** `feat(style): native 16:9 full-bleed c-* layouts with catalog, #hud and runtime audit`

---

### Task 6: Starter Long baru

**Files:** Modify `studio/styles/jurnalisme-visual/starter-16x9.html` (tulis ulang)

**Interfaces:** Consumes kelas Task 5. Produces starter 1 bab 16 dtk: `c-fullbleed` (hook, 0-5 dtk, teks di `#hud`, punch ke detail), `c-bignum` (5-10 dtk), `c-split` (10-16 dtk, `maskWipe` dua sisi + `stampSlam`); `subMode: 'editorial'`; komentar `GANTI:` di setiap placeholder; tanpa sisa demo lama ("1325" dsb.).

- [ ] **Step 1:** Tulis ulang starter.
- [ ] **Step 2:** `node studio/engine/tempo-check.mjs studio/styles/jurnalisme-visual/starter-16x9.html --long` -> `TEMPO_OK`.
- [ ] **Step 3:** Tambah `testPostPunchOverlays(starter-16x9.html, [<detik setelah tiap punch/cut>], { mustShow: { <detik punch>: ['<id key HUD>'] } })` dan hygiene `starter-16x9.html` memuat `layouts-c.css` dan `ly-c-`. `node studio/engine/verify-layouts.mjs` -> `ALL_VERIFY_LAYOUTS_PASSED`.
- [ ] **Step 4:** Snap 1,2 / 3,0 / 7,5 / 13,0 dtk dengan `--safezone --sheet`, periksa dengan mata (frame 1,2 dtk layak jadi thumbnail cadangan).
- [ ] **Step 5: Commit** `feat(style): rebuild Long starter on c-* layouts with #hud`

---

### Task 7: Skill & AGENTS.md untuk Long (Rekomendasi 1, 3, 5, 6)

**Files:** Modify `.agents/skills/studio-narasi/SKILL.md`, `.agents/skills/studio-see-what-you-say/SKILL.md`, `.agents/skills/studio-produksi-visual/SKILL.md`, `AGENTS.md`. Jangan ubah `studio-auto-short`.

**Keputusan yang dikunci:**
- **Durasi Long:** **6-10 menit, 4-8 bab, 780-1400 kata**; bab maks **90 dtk / 170 kata**. Topik yang hanya cukup untuk < 3 menit dibuat sebagai Short 9:16, bukan Long.
- **Struktur Long Wajib** (bagian baru di `studio-narasi`, menggantikan "5 ketukan" untuk Long):
  1. **Hook episode (0-15 dtk):** gambar atau angka konkret dengan taruhan + **Pertanyaan Utama Episode**. Contoh buruk (dari Chernobyl): "Pada 1986, sebuah reaktor nuklir meledak." Contoh arah yang baik: membuka dari alarm radiasi di Swedia, lalu bertanya kenapa dunia tahu dari Swedia, bukan dari Moskow.
  2. **Setiap bab:** dibuka dengan pertanyaan kecil bab itu, ditutup dengan **kalimat penarik** ke bab berikutnya (bukan rangkuman). Dilarang menutup bab dengan "Dan itulah...", definisi, atau superlatif kosong.
  3. **Jawaban Pertanyaan Utama** di ±80% durasi (bab kedua terakhir).
  4. **Penutup:** fakta konkret yang menyambung ke hook. Dilarang moral generik ("pengingat bahwa...", "bukan sekadar kisah...").
  5. `vo-script.md` Long wajib memuat `## Pertanyaan Utama`, dan tiap `### Bab N` memuat baris `Pertanyaan bab:` dan `Penarik:` (yang tidak dibacakan).
  6. Lint wajib sebelum Tahap 2: `node studio/engine/lint-vo.mjs projects/<slug>/vo-long-clean.txt projects/<slug>/vo-script.md` -> `LINT_OK`.
- **Aturan Khusus Long 16:9** (bagian `3c` baru di `studio-see-what-you-say`): adegan maks 15 dtk; setiap adegan punya `shots`; satu framing maks 3,5 dtk di 20 dtk pertama bab 1 dan maks 6 dtk setelahnya; B-roll `clip-*` tiap 45-90 dtk (atau `noBroll` + alasan); >= 50% durasi full-bleed (`c-*`, `hero-bleed`, `chapter-poster`, `clip-annotated`); peta wajib memakai baseplate `studio/assets/maps/` atau peta arsip, bukan poligon gambar tangan; tabel katalog 6 layout `c-*`.
- **Disiplin teks** (3c): satu kalimat hidup di satu tempat. Headline <= 6 kata dan tidak menggemakan VO; isi kartu opsional dan tidak boleh mengulang subtitle; subtitle editorial 44px.
- **Visual Gate Long** (`studio-produksi-visual` Tahap 4c dan `AGENTS.md` Tahap 4): lint `beats.json` + `chapters.json`, `tempo-check --long` di setiap `chNN.html`, lalu `snap.mjs ... --safezone --sheet`. `align-vo.py` untuk Long memakai `--text projects/<slug>/vo-long-clean.txt`.

- [ ] **Step 1:** Edit keempat berkas sesuai keputusan di atas.
- [ ] **Step 2: Konsistensi**:
  - `grep -rn "3-10 menit" AGENTS.md .agents/skills` -> 0 hasil.
  - `grep -rn "tempo-check" AGENTS.md .agents/skills/studio-produksi-visual/SKILL.md` -> memuat `--long`.
  - `grep -rn "lint-vo" AGENTS.md .agents/skills/studio-narasi/SKILL.md` -> memuat `vo-script.md`.
  - Tidak ada em dash baru: `git diff | grep "^+" | grep -c $'—'` -> `0`.
- [ ] **Step 3: Commit** `docs(skills): Long structure (episode question, chapter pulls), Long beat and text rules, c-* catalog, Long Visual Gate`

---

### Task 8: Verifikasi akhir

- [ ] `node --test "studio/engine/lib/*.test.mjs"` -> `# fail 0`.
- [ ] `python -m unittest studio/engine/test_align_vo.py` -> `OK`.
- [ ] `node studio/engine/verify-layouts.mjs` -> `ALL_VERIFY_LAYOUTS_PASSED`.
- [ ] `node studio/engine/verify-thumbs.mjs` -> `ALL_VERIFY_THUMBS_PASSED`.
- [ ] Regresi episode lama: Chernobyl gagal di `--long` tempo (bab 5) dan di lint bab/durasi/beats; Krakatau gagal `word-count` Long; episode Short Pulau Run tetap `TEMPO_OK` dan `LINT_OK` untuk naskahnya.
- [ ] `git status` bersih; tidak ada berkas `projects/*` atau folder scratch ikut ter-commit.
- [ ] Laporkan yang belum teruji: belum ada episode Long baru yang diproduksi dengan aturan ini.
