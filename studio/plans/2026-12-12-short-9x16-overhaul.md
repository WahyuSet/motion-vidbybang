# Short 9:16 Overhaul (Narasi, Tempo, Layout Native) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Membuat Short 9:16 Jejakala lebih memikat lewat 5 perbaikan: naskah ber-hook & ber-loop, aturan tempo shot, set layout 9:16-native, primitif gerak Short, dan cek tempo otomatis di Visual Gate.

**Architecture:** Dua alat baru yang bisa diuji tanpa browser (`lib/tempo.mjs` untuk deteksi jeda statis, `lint-vo.mjs` untuk daftar hitam naskah) menjadi gerbang mesin. Motion-kit mendapat 5 primitif Short dan `OPENER.tempoEvents()`. Layout 9:16-native hidup di berkas terpisah `layouts-v.css` (prefiks `v-`), dengan katalog dan uji runtime sendiri. Skill-skill lalu ditulis ulang supaya agent memakai semua ini.

**Tech Stack:** Node 22 (`node:test`, ESM), GSAP 3.12.5, headless Chrome via `studio/engine/lib/cdp.mjs`, CSS murni.

**Lokasi plan:** `studio/plans/` (bukan `docs/`, karena `docs/` adalah folder upstream Bang Motion yang dilindungi AGENTS.md).

**Spec:** Rekomendasi 1-5 dari analisa di sesi ini (diringkas di bawah karena belum ada berkas spec):
1. Narasi Short: 3 varian hook, satu pertanyaan utama dijawab di ±80% durasi, re-hook tiap 15-20 dtk, penutup loop ke kalimat pertama, durasi menurut jumlah twist, kolom "gambar apa" per kalimat.
2. Beat sheet Short: satu framing maks 4 dtk (2,5 dtk di 10 dtk pertama), adegan = 3-5 shot (punch-in z 1.6-2.4, Ken Burns, hard cut), foto penuh layar default, headline = kata kunci 1-3 kata.
3. Set layout 9:16-native terpisah dari 16:9: `v-fullbleed`, `v-bignum`, `v-detail-punch`, `v-stack`, `v-word-slam`, `v-map-zoom`; kredit di satu pojok tetap.
4. Primitif motion-kit: `kenBurns`, `cam.punch`, `cam.cut`, `maskWipe`, `wordSlam`.
5. Cek tempo otomatis: gagal bila jeda event > 2,5 dtk di 10 dtk pertama atau > 4 dtk di bagian lain.

## Global Constraints

- Jangan ubah berkas upstream Bang Motion: `SKILL.md` root, `references/`, `assets/`, `scripts/`, `docs/`.
- Nol `Date.now()` / `Math.random()` di jalur render; nol `<section>`; nol `class="scene"`; nol em dash (`—`) di teks layar, naskah, CSS, HTML katalog.
- Teks layar minimal `30px`.
- Palet terkunci: `#0D1117 -> #151D28`, teks `#F0ECE2`, aksen `#E2A83B`, bahaya `#D94632`, karaoke aktif `#F5C451`.
- Stage Short `1080x1920`; safe zone bawah `400px`; subtitle kinetic di `bottom: 430px`; konten teks overlay harus berakhir di `y <= 1300px`; watermark JEJAKALA kanan atas tidak boleh tertimpa (konten mulai `y >= 116px`).
- Semua primitif harus deterministik saat scrub maju-mundur (uji pola `testNewMotionPrimitives` yang ada).
- Layout 16:9 dan 19 layout lama tidak boleh berubah perilakunya; `node studio/engine/verify-layouts.mjs` harus tetap mencetak `ALL_VERIFY_LAYOUTS_PASSED`.
- Bahasa teks skill & pesan CLI: Indonesia, gaya yang sama dengan berkas yang ada.

## Review Focus

1. **Tween ambient terhitung sebagai event** (float yoyo dari `fly`, `cam.breath`, `kenBurns` panjang, penanda akhir `tl.to({}, {duration:.01}, DUR)`): harus diabaikan supaya cek tempo tidak lulus palsu. Diuji di Task 1 (`ignores ambient tweens`).
2. **Klip video yang mulai tanpa tween** (`kit.clip({ at })`): harus tetap terhitung event. Diuji di Task 1 (`counts clip starts`).
3. **Episode lama dengan jeda nyata** (Great Zimbabwe 3,6 -> 8,1 dtk): CLI harus GAGAL dan menyebut rentangnya. Diuji di Task 1 Step 6 sebagai uji regresi nyata.
4. **Kata daftar hitam di dalam kata lain** (`namun` di dalam `menamuni` tidak ada, tapi `tersebut` vs `disebut`): lint harus mencocokkan batas kata, bukan substring. Diuji di Task 5 (`matches whole words only`).
5. **Gambar full-bleed menabrak safe zone audit**: media `v-*` di luar `.bleed-wrap` akan dilaporkan "masuk safezone" oleh `auditCatalogRuntime`. Semua media full-bleed wajib dibungkus `.bleed-wrap`. Diuji di Task 3 Step 5.

---

## File Structure

| Berkas | Status | Tanggung jawab |
|---|---|---|
| `studio/engine/lib/tempo.mjs` | Baru | Fungsi murni `findTempoGaps()` |
| `studio/engine/lib/tempo.test.mjs` | Baru | Uji `node:test` untuk tempo |
| `studio/engine/tempo-check.mjs` | Baru | CLI: buka HTML, ambil event, cetak `TEMPO_OK`/`TEMPO_FAIL` |
| `studio/engine/motion-kit.js` | Ubah | `OPENER.tempoEvents()`, `kenBurns`, `cam.punch`, `cam.cut`, `maskWipe`, `wordSlam` |
| `studio/engine/verify-layouts.mjs` | Ubah | Uji primitif Short + audit katalog `v-*` |
| `studio/styles/jurnalisme-visual/layouts-v.css` | Baru | 6 layout 9:16-native |
| `studio/styles/jurnalisme-visual/catalog-9x16-v.html` | Baru | Katalog markup 6 layout `v-*` |
| `studio/styles/jurnalisme-visual/catalog-v-timeline.js` | Baru | Timeline katalog `v-*` (24 dtk) |
| `studio/styles/jurnalisme-visual/starter-9x16.html` | Ubah | Starter Short memakai `v-*` + primitif baru |
| `studio/styles/jurnalisme-visual/layouts.css:886-909` | Ubah | `.dual-arrow` jadi chevron SVG |
| `studio/engine/lint-vo.mjs` + `studio/engine/lib/lint-vo-rules.mjs` + `lint-vo-rules.test.mjs` | Baru | Lint naskah & headline |
| `.agents/skills/studio-narasi/SKILL.md` | Ubah | Struktur Short baru |
| `.agents/skills/studio-see-what-you-say/SKILL.md` | Ubah | Aturan shot Short + katalog `v-*` |
| `.agents/skills/studio-produksi-visual/SKILL.md` | Ubah | Cara bangun Short + `tempo-check` di Visual Gate |
| `.agents/skills/studio-auto-short/SKILL.md` | Ubah | Durasi, lint, tempo di Self-Audit |
| `AGENTS.md` | Ubah | Durasi Short dan gerbang baru |

---

### Task 1: Cek tempo otomatis (Rekomendasi 5)

**Files:**
- Create: `studio/engine/lib/tempo.mjs`, `studio/engine/lib/tempo.test.mjs`, `studio/engine/tempo-check.mjs`
- Modify: `studio/engine/motion-kit.js` (di `finalize()`, objek `global.OPENER`, ±baris 812)

**Interfaces:**
- Produces:
  - `findTempoGaps(events: {t:number, d:number}[], dur: number, opts?: { hookEnd=10, hookMax=2.5, bodyMax=4.0, ambientMin=1.5 }) -> { ok: boolean, maxGap: number, violations: { a:number, b:number, gap:number, zone:'hook'|'body'|'tail' }[] }`
    - Event dengan `d >= ambientMin` diabaikan (ambient). Event pada `t >= dur - 0.05` diabaikan (penanda akhir).
    - Waktu event di-dedupe ke presisi 0,05 dtk lalu diurutkan; titik awal `0` dan akhir `dur` selalu ikut sebagai batas.
    - Batas jeda ditentukan oleh titik awalnya `a`: `a < hookEnd` -> batas `hookMax`, selain itu `bodyMax`. Label `zone`: jeda terakhir yang berakhir di `dur` -> `tail`; lainnya `hook` bila `a < hookEnd`, selain itu `body`. Pelanggaran = `gap > batas` (sama dengan batas masih lulus).
  - `window.OPENER.tempoEvents() -> {t, d}[]`: anak langsung `tl.getChildren(false, true, true)` dengan `t = child.startTime()`, `d = child.totalDuration()`, ditambah `{t: c.at, d: 0}` untuk setiap klip di `clips`.
  - CLI: `node studio/engine/tempo-check.mjs <file.html> [--hook-max 2.5] [--body-max 4]` mencetak `TEMPO_OK maxGap=<n>` (exit 0) atau `TEMPO_FAIL` + satu baris JSON per pelanggaran (exit 1).

- [ ] **Step 1: Tulis uji yang gagal** di `studio/engine/lib/tempo.test.mjs`

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { findTempoGaps } from './tempo.mjs';

test('passes dense timeline', () => {
  const ev = [0, 2, 4, 6, 8, 10, 13, 16, 19].map(t => ({ t, d: 0.5 }));
  assert.equal(findTempoGaps(ev, 20).ok, true);
});
test('flags hook gap over 2.5s', () => {
  const r = findTempoGaps([{ t: 0.2, d: .4 }, { t: 3.6, d: .5 }, { t: 8.1, d: .7 }, { t: 10, d: .4 }, { t: 13, d: .4 }], 14);
  assert.equal(r.ok, false);
  assert.deepEqual(r.violations.map(v => [v.a, v.b, v.zone]), [[0.2, 3.6, 'hook'], [3.6, 8.1, 'hook']]);
});
test('flags body gap over 4s', () => {
  const ev = [0, 2, 4, 6, 8, 10, 22.7, 28.9].map(t => ({ t, d: .5 }));
  const r = findTempoGaps(ev, 30);
  assert.deepEqual(r.violations.map(v => v.zone), ['body', 'body']);
  assert.equal(r.maxGap, 12.7);
});
test('ignores ambient tweens', () => {
  const r = findTempoGaps([{ t: 0, d: .5 }, { t: 1, d: 6 }, { t: 2, d: .5 }, { t: 2.5, d: 9.9 }, { t: 6, d: 0.01 }], 6);
  assert.equal(r.ok, false);
  assert.deepEqual(r.violations.map(v => [v.a, v.b, v.zone]), [[2, 6, 'tail']]);
});
test('counts clip starts (d=0)', () => {
  assert.equal(findTempoGaps([{ t: 0, d: .4 }, { t: 2.4, d: 0 }, { t: 4.8, d: .4 }], 5).ok, true);
});
test('flags tail gap', () => {
  const r = findTempoGaps([0, 2, 4].map(t => ({ t, d: .3 })), 9);
  assert.equal(r.violations.at(-1).zone, 'tail');
});
```

- [ ] **Step 2: Jalankan, pastikan gagal**
Run: `node --test studio/engine/lib/tempo.test.mjs`
Expected: FAIL `Cannot find module ... tempo.mjs`

- [ ] **Step 3: Implementasikan `findTempoGaps`** di `studio/engine/lib/tempo.mjs` sesuai Interfaces (bulatkan `a`, `b`, `gap` ke 2 desimal supaya `deepEqual` stabil).

- [ ] **Step 4: Jalankan, pastikan lulus**
Run: `node --test studio/engine/lib/tempo.test.mjs`
Expected: `# pass 6`, `# fail 0`

- [ ] **Step 5: Tambah `tempoEvents()` ke `OPENER` di motion-kit, lalu tulis `tempo-check.mjs`**
CLI meniru alur `snap.mjs`: `launchCdp`, `navigate(url + '?clean=1')`, `waitOpenerReady()`, `evalJs('JSON.stringify({dur: OPENER.DURATION, ev: OPENER.tempoEvents()})')`, lalu `findTempoGaps`. HTML lama tanpa `tempoEvents` -> cetak `TEMPO_SKIP: motion-kit lama` dan exit 2.

- [ ] **Step 6: Uji regresi pada episode nyata** (berkas proyek di-gitignore, hanya ada di mesin lokal)
Run: `node studio/engine/tempo-check.mjs projects/great-zimbabwe/short/index.html`
Expected: `TEMPO_FAIL`, ada pelanggaran `zone:"hook"` yang mencakup rentang 3,6 -> 8,1 dan `zone:"body"` di 22,7 -> 28,9, exit 1.
Run: `node studio/engine/tempo-check.mjs studio/styles/jurnalisme-visual/catalog-9x16.html`
Expected: `TEMPO_OK` (katalog berdenyut tiap ±3 dtk). Kalau gagal, catat angkanya di laporan task, jangan longgarkan ambang.

- [ ] **Step 7: Commit**
```bash
git add studio/plans/2026-12-12-short-9x16-overhaul.md studio/engine/lib/tempo.mjs studio/engine/lib/tempo.test.mjs studio/engine/tempo-check.mjs studio/engine/motion-kit.js
git commit -m "feat(engine): add tempo-check gate for static gaps in Short timelines"
```

---

### Task 2: Primitif gerak Short (Rekomendasi 4)

**Files:**
- Modify: `studio/engine/motion-kit.js` (objek `cam` ±baris 186-204, fungsi baru setelah `gridPop` ±baris 575, objek `return` ±baris 895)
- Modify: `studio/engine/verify-layouts.mjs` (fungsi baru `testShortPrimitives()`, dipanggil sebelum `ALL_VERIFY_LAYOUTS_PASSED`)

**Interfaces:**
- Consumes: `tl`, `C`, `applyCam`, `addShake(at, dur, amp)`, `blurTween` yang sudah ada.
- Produces (semua masuk objek `return` atau `cam`):
  - `cam.cut(at, x, y, z)`: `tl.set(C, {x, y, z, onUpdate: applyCam}, at)`. Pindah instan tanpa tween, untuk hard cut ala Short.
  - `cam.punch(at, x, y, z, dur = 0.22)`: `tl.to(C, {x, y, z, duration: dur, ease: 'expo.out', onUpdate: applyCam}, at)`.
  - `kenBurns(sel, a, b, { from = {scale: 1.0, x: 0, y: 0}, to = {scale: 1.12, x: 0, y: -30} } = {})`: satu `fromTo` linear (`ease: 'none'`), `duration = b - a`, `immediateRender: false`.
  - `maskWipe(sel, at, { dir = 'up', dur = 0.5 } = {})`: `tl.set(el, {clipPath: <awal>, opacity: 0}, 0)` (seperti `draw`, supaya keadaan awal benar saat scrub), lalu `opacity: 1` di `at` dan `clip-path` dari `inset(100% 0 0 0)` (up) / `inset(0 0 100% 0)` (down) / `inset(0 100% 0 0)` (right) / `inset(0 0 0 100%)` (left) ke `inset(0 0 0 0)`, `ease: 'power3.inOut'`.
  - `wordSlam(sel, at, { scaleFrom = 2.4, dur = 0.32, shakeAmp = 6 } = {})`: `tl.set(el, {opacity: 0}, 0)`, lalu `fromTo` opacity 0->1, scale `scaleFrom`->1, `ease: 'expo.out'`, lalu `addShake(at + dur * 0.6, 0.24, shakeAmp)` bila `shakeAmp > 0`.

- [ ] **Step 1: Tulis uji yang gagal** `testShortPrimitives()` di `verify-layouts.mjs`
Pola sama dengan `testNewMotionPrimitives` (HTML sementara di `os.tmpdir()`, stage `1080x1920`, `subMode: 'kinetic'`, `dur: 6`). Elemen `#kb`, `#mw`, `#ws` di dalam `#s1 .ly-pad`. Timeline: `kenBurns('#kb', 0, 4, {to: {scale: 1.2, x: 0, y: -40}})`, `cam.punch(1.0, 540, 700, 2.0)`, `cam.cut(2.0, 540, 960, 1.0)`, `maskWipe('#mw', 2.5, {dir: 'up'})`, `wordSlam('#ws', 3.5)`.
Fungsi `snap(t)` mengembalikan `{ kbT: style.transform #kb, worldT: #world.style.transform, mwClip: getComputedStyle(#mw).clipPath, wsOp, wsT }`. Assertion:
  - `snap(0.5).kbT` != `snap(3.0).kbT` (Ken Burns bergerak).
  - `snap(1.3).worldT` mengandung `scale(2)` atau skala > 1.9 (punch selesai ±0,22 dtk).
  - `snap(1.95).worldT` masih skala 2 dan `snap(2.05).worldT` mengandung `scale(1)` (cut instan di 2,0, tanpa interpolasi).
  - `snap(2.4).mwClip` = `inset(100% 0px 0px)`; `snap(3.2).mwClip` = `inset(0px)`.
  - `snap(3.4).wsOp === 0`; `snap(4.2).wsOp >= 0.99`.
  - Scrub mundur ke 1.3 dan 2.4 menghasilkan JSON identik dengan maju.
  - Log: `SHORT_PRIMITIVES_OK: kenBurns, cam.punch, cam.cut, maskWipe, wordSlam deterministik lulus`.

- [ ] **Step 2: Jalankan, pastikan gagal**
Run: `node studio/engine/verify-layouts.mjs`
Expected: error `kit.kenBurns is not a function` (atau `cam.punch`) dari halaman uji, proses berhenti sebelum `ALL_VERIFY_LAYOUTS_PASSED`.

- [ ] **Step 3: Implementasikan 5 primitif** di `motion-kit.js` sesuai Interfaces dan ekspos di objek `return`.

- [ ] **Step 4: Jalankan, pastikan lulus**
Run: `node studio/engine/verify-layouts.mjs`
Expected: `SHORT_PRIMITIVES_OK ...` lalu `ALL_VERIFY_LAYOUTS_PASSED`

- [ ] **Step 5: Commit**
```bash
git add studio/engine/motion-kit.js studio/engine/verify-layouts.mjs
git commit -m "feat(motion-kit): add kenBurns, cam.punch, cam.cut, maskWipe, wordSlam for Shorts"
```

---

### Task 3: Set layout 9:16-native `v-*` (Rekomendasi 3)

**Files:**
- Create: `studio/styles/jurnalisme-visual/layouts-v.css`, `catalog-9x16-v.html`, `catalog-v-timeline.js`
- Modify: `studio/engine/verify-layouts.mjs` (`EXPECTED_V_LAYOUTS`, hygiene, panggil audit katalog v)

**Interfaces:**
- Consumes: primitif Task 2; `.bleed-wrap` (dikecualikan oleh audit safezone); `SvgKit.compassSvg`; `studio/assets/maps/dunia-archival.jpg`.
- Produces: kelas `ly-v-fullbleed`, `ly-v-bignum`, `ly-v-detail-punch`, `ly-v-stack`, `ly-v-word-slam`, `ly-v-map-zoom`, plus komponen bersama:
  - `.v-media` (di dalam `.bleed-wrap`, `inset:0`, `object-fit:cover`) dan `.v-scrim` (gradasi gelap atas 0-22% dan bawah 55-100% agar teks & subtitle terbaca).
  - `.v-zone` = area teks overlay `left:64px; right:64px; top:116px; bottom:620px` (akhir di y=1300).
  - `.v-credit` = satu posisi kredit tetap untuk semua `v-*`: `right:64px; top:1240px`, IBM Plex Mono 30px, `opacity:.72`, tanpa kotak.
  - `.v-key` = headline kata kunci 1-3 kata: Barlow Condensed 800, `font-size:132px`, `line-height:.95`.
  - `.v-num` = angka raksasa: `font-size:300px`, warna `--accent`; `.v-num-label` 44px.
- Isi tiap layout (markup di katalog jadi blueprint):

| Layout | Komposisi | Primitif utama |
|---|---|---|
| `v-fullbleed` | Foto penuh 1080x1920 + `.v-key` di atas zona tengah-bawah (y 980-1300) | `kenBurns`, `say`/`wordSlam` |
| `v-bignum` | Latar gelap atau foto redup 35% + `.v-num` di tengah (y ±560) + label | `counter`, `wordSlam` |
| `v-detail-punch` | Foto penuh + reticle; kamera punch ke detail lalu kembali | `cam.punch`, `reticleLock`, `cam.cut` |
| `v-stack` | 2 foto penuh-lebar ditumpuk (y 116-700 dan 720-1300), label tipis tiap foto | `maskWipe` up/down, `stampSlam` |
| `v-word-slam` | Satu kata/frasa 1-3 kata sangat besar (180-240px) di latar `.ly-surface-paper` atau crimson | `wordSlam`, `spliceFlash` |
| `v-map-zoom` | Peta dunia penuh tinggi; kamera mulai lebar lalu punch ke lokasi + pin | `mapRoute`, `cam.punch`, `SvgKit.compassSvg` |

- Timeline katalog: 6 slot `s1..s6`, masing-masing 4 dtk (`dur: 24.0`), slot disusun di `#world` pada `left: i*1800px`; setiap slot punya event baru tiap ≤2 dtk.
- Foto contoh di katalog: hanya gambar lokal berlisensi yang sudah ada, yaitu 3 baseplate di `studio/assets/maps/` (jangan unduh foto baru untuk katalog).
- VO demo katalog: 6 segmen `a = i*4 + 0.3`, `b = i*4 + 3.7`, supaya subtitle tampil penuh di setiap `V_SNAP_TIMES` (audit mensyaratkan opacity subtitle ≥ 0,95).

- [ ] **Step 1: Tulis uji yang gagal** di `verify-layouts.mjs`
  - Konstanta `EXPECTED_V_LAYOUTS` (6 id di atas) dan `V_SNAP_TIMES = [1.8, 5.8, 9.8, 13.8, 17.8, 21.8]`.
  - `checkStaticHygiene()`: tambah `layouts-v.css`, `catalog-9x16-v.html`, `catalog-v-timeline.js` ke daftar berkas & `strictEmDashFiles`; assert `catalog-9x16-v.html` memuat `ly-<id>` untuk keenamnya.
  - Ubah tanda tangan `auditCatalogRuntime(htmlFile, expectW, expectH, snapTimes = SNAP_TIMES)`; panggil `auditCatalogRuntime(path.join(STYLE_DIR, 'catalog-9x16-v.html'), 1080, 1920, V_SNAP_TIMES)`.
  - Tambah `spawnSync('node', ['studio/engine/tempo-check.mjs', <catalog-9x16-v.html>])` dan assert exit 0.

- [ ] **Step 2: Jalankan, pastikan gagal**
Run: `node studio/engine/verify-layouts.mjs`
Expected: `VERIFY_FAIL: ... layouts-v.css` (ENOENT) atau `kehilangan layout ly-v-fullbleed`

- [ ] **Step 3: Tulis `layouts-v.css`** (diskop `#stage.ratio-9x16`), lalu `catalog-9x16-v.html` (memuat `tokens.css`, `layouts.css`, `layouts-v.css`, font sama dengan `starter-9x16.html`) dan `catalog-v-timeline.js` (pola `catalog-timeline.js`, VO demo 6 segmen).

- [ ] **Step 4: Jalankan, pastikan lulus**
Run: `node studio/engine/verify-layouts.mjs`
Expected: `STATIC_HYGIENE_OK`, audit 3 katalog tanpa `issues`, `TEMPO_OK`, `ALL_VERIFY_LAYOUTS_PASSED`

- [ ] **Step 5: Periksa dengan mata**
Run: `node studio/engine/snap.mjs studio/styles/jurnalisme-visual/catalog-9x16-v.html qa-v 1.8 5.8 9.8 13.8 17.8 21.8 --safezone --sheet`
Expected: `ERRORS: []`; di `qa-v/contact-sheet.png` tiap frame: media mengisi layar, nol area kosong > 300px di antara konten dan subtitle, teks di atas garis merah, watermark tidak tertimpa. Hapus folder `qa-v/` setelah dicek (jangan di-commit).

- [ ] **Step 6: Commit**
```bash
git add studio/styles/jurnalisme-visual/layouts-v.css studio/styles/jurnalisme-visual/catalog-9x16-v.html studio/styles/jurnalisme-visual/catalog-v-timeline.js studio/engine/verify-layouts.mjs
git commit -m "feat(style): add 6 native 9:16 v-* layouts with catalog and runtime audit"
```

---

### Task 4: Starter Short baru + chevron dual-compare

**Files:**
- Modify: `studio/styles/jurnalisme-visual/starter-9x16.html` (tulis ulang seluruhnya)
- Modify: `studio/styles/jurnalisme-visual/layouts.css:886-909` (`.dual-arrow`)
- Modify: `studio/styles/jurnalisme-visual/catalog-9x16.html`, `catalog-16x9.html` (isi `.dual-arrow`)

**Interfaces:**
- Consumes: `layouts-v.css` dan kelas Task 3, primitif Task 2.
- Produces: starter 12 dtk berisi 3 slot (`v-fullbleed` hook 0-4 dtk, `v-bignum` 4-8 dtk, `v-word-slam` 8-12 dtk) yang memakai `kenBurns`, `cam.punch`, `cam.cut`, `wordSlam`, `counter`; komentar `GANTI:` di setiap placeholder; tanpa sisa demo "1325" / "perang ember" / "KOTA A".

- [ ] **Step 1: Tulis ulang `starter-9x16.html`**, lalu ganti isi teks `v` di setiap `.dual-arrow` dengan `<svg viewBox="0 0 24 24" width="40" height="40"><path d="M5 9l7 7 7-7" fill="none" stroke="currentColor" stroke-width="3"/></svg>`.
- [ ] **Step 2: Verifikasi**
Run: `node studio/engine/tempo-check.mjs studio/styles/jurnalisme-visual/starter-9x16.html`
Expected: `TEMPO_OK`
Run: `node studio/engine/snap.mjs studio/styles/jurnalisme-visual/starter-9x16.html qa-starter 1.2 5.0 9.5 --safezone --sheet`
Expected: `ERRORS: []`; frame 1,2 dtk layak jadi cover (foto + kata kunci ≥120px terbaca). Hapus `qa-starter/`.
Run: `node studio/engine/verify-layouts.mjs`
Expected: `ALL_VERIFY_LAYOUTS_PASSED`
- [ ] **Step 3: Commit**
```bash
git add studio/styles/jurnalisme-visual/starter-9x16.html studio/styles/jurnalisme-visual/layouts.css studio/styles/jurnalisme-visual/catalog-9x16.html studio/styles/jurnalisme-visual/catalog-16x9.html
git commit -m "feat(style): rebuild Short starter on v-* layouts; svg chevron for dual-compare"
```

---

### Task 5: Lint naskah & headline (gerbang mesin untuk Rekomendasi 1)

**Files:**
- Create: `studio/engine/lib/lint-vo-rules.mjs`, `studio/engine/lib/lint-vo-rules.test.mjs`, `studio/engine/lint-vo.mjs`

**Interfaces:**
- Produces:
  - `lintText(text: string, { kind: 'vo-short'|'vo-long'|'headline' }) -> { ok: boolean, issues: { rule: string, match: string, line: number }[] }`
  - Aturan (id `rule` persis):
    - `em-dash`: `—` atau ` -- `.
    - `banned-opener`: kalimat pertama diawali `Bayangin`, `Bayangkan`, `Tahukah`, `Halo`, `Di video`.
    - `banned-word`: kata utuh (case-insensitive, batas kata Unicode) `namun`, `tetapi`, `melainkan`, `ataupun`, `tersebut`, `revolusioner`, `luar biasa`, `sangat menarik`, `tak terbantahkan`, `di era modern`.
    - `banned-pattern`: `bukan sekadar`, `ini bukan berarti`, `bayangkan itu`, `pikirkan baik-baik`.
    - `staccato`: ≥2 kalimat/klausa berurutan (dipisah `.` atau `,`) yang masing-masing ≤4 kata dan diawali kata yang sama (menangkap "Tanpa semen, tanpa alat modern" dan "Tanpa buku. Tanpa tinta.").
    - `word-count` (hanya `vo-short`): jumlah kata di luar 120-240.
  - CLI `node studio/engine/lint-vo.mjs <file...>`: `.txt` -> `kind` dari nama berkas (`vo-short-clean.txt` -> `vo-short`, `vo-long-clean.txt` -> `vo-long`); `.json` -> lint `headline` setiap `scenes[]` dengan `kind: 'headline'`. Cetak `LINT_OK <file>` atau `LINT_FAIL <file>` + satu baris JSON per issue; exit 1 bila ada issue.

- [ ] **Step 1: Tulis uji yang gagal** di `lint-vo-rules.test.mjs`:
  - `flags banned opener`: `'Bayangin, ada tembok...'` -> issue `banned-opener`.
  - `flags namun and tetapi`: teks Kamikaze `'Namun di Okinawa 1945 ... tetapi Angin Dewa'` -> 2 issue `banned-word`.
  - `matches whole words only`: `'Nama yang disebut itu'` -> tidak ada issue `tersebut`.
  - `flags bukan sekadar in headline`: `lintText('Bukan sekadar fanatisme', {kind: 'headline'})` -> `banned-pattern`.
  - `flags staccato`: `'Tanpa semen, tanpa alat modern, jejaknya berdiri.'` -> `staccato`.
  - `allows flowing sentence`: kalimat 18 kata dengan `karena` dan `sehingga` -> `ok: true`.
  - `word-count for short`: 100 kata `vo-short` -> `word-count`; 180 kata -> lulus.
- [ ] **Step 2: Jalankan, pastikan gagal**
Run: `node --test studio/engine/lib/lint-vo-rules.test.mjs`
Expected: FAIL `Cannot find module`
- [ ] **Step 3: Implementasikan** `lintText` dan CLI sesuai Interfaces.
- [ ] **Step 4: Jalankan, pastikan lulus**
Run: `node --test studio/engine/lib/lint-vo-rules.test.mjs`
Expected: `# fail 0`
Run: `node studio/engine/lint-vo.mjs projects/great-zimbabwe/vo-short-clean.txt projects/kamikaze-1944/vo-short-clean.txt`
Expected: `LINT_FAIL` untuk keduanya, minimal memuat `banned-opener` + `staccato` (Great Zimbabwe) dan 2x `banned-word` (Kamikaze); `word-count` boleh ikut muncul karena keduanya di bawah 120 kata. Exit 1.
Catatan: headline "Bukan sekadar fanatisme" di Kamikaze hanya ada di `index.html`, tidak di `beats.json`. Karena itu Task 7 mewajibkan teks `.line` di HTML sama dengan field `headline` di `beats.json`.
- [ ] **Step 5: Commit**
```bash
git add studio/engine/lib/lint-vo-rules.mjs studio/engine/lib/lint-vo-rules.test.mjs studio/engine/lint-vo.mjs
git commit -m "feat(engine): add lint-vo for script and headline blacklist"
```

---

### Task 6: Skill narasi Short (Rekomendasi 1)

**Files:**
- Modify: `.agents/skills/studio-narasi/SKILL.md` (bagian "Formula Cerita Wajib", "B. Short Form", format `vo-script.md`, loop Audit)
- Modify: `AGENTS.md` (Tahap 1 durasi Short; Mode Autonomous durasi)
- Modify: `.agents/skills/studio-auto-short/SKILL.md` (Guardrail 1, Langkah 1, Langkah 2 batas `durationSec`)

**Keputusan yang dikunci:**
- **Durasi Short:** default **55-75 dtk (125-170 kata)**; **80-110 dtk (175-240 kata) hanya bila naskah punya ≥2 twist** yang dicatat di `## Struktur Short`. Batas cek TTS auto-short: `durationSec` 50-80 (default) atau 75-115 (mode 2 twist). Lint `word-count` (120-240) mencakup keduanya.
- **Struktur Short baru (menggantikan 5 ketukan untuk Short; Long tetap):**
  1. Hook 0-3 dtk: gambar konkret atau angka dengan taruhan, berpasangan dengan frame pertama. Tulis 3 kandidat di `## Hook Kandidat` lalu tandai yang dipilih beserta alasan satu baris.
  2. Pertanyaan Utama (≤5 dtk): satu pertanyaan yang baru terjawab di ±75-85% durasi. Dilarang menjawabnya sebelum itu.
  3. Bukti bertahap dengan **re-hook tiap 15-20 dtk** (kalimat yang membuka celah baru, mis. "Masalahnya, ...", "Yang lebih aneh, ...").
  4. Jawaban / twist di ±80%.
  5. Penutup loop: kalimat terakhir menyambung ke kalimat pertama supaya tonton-ulang terasa mulus.
- **`## Peta Visual Short`** wajib di `vo-script.md`: tabel `Kalimat | Gambar yang tampil | Status aset (ADA / CARI / ILUSTRASI)`. Kalimat tanpa gambar yang bisa ditampilkan harus ditulis ulang atau dibuang.
- **Loop Draft -> Audit -> Final** ditambah langkah mesin: `node studio/engine/lint-vo.mjs projects/<slug>/vo-short-clean.txt` wajib `LINT_OK` sebelum lanjut Tahap 2.

- [ ] **Step 1: Edit tiga berkas** dengan keputusan di atas; pertahankan aturan Long apa adanya. Contoh hook buruk/baik memakai kasus nyata: buruk `"Bayangin, ada tembok batu raksasa..."`; baik dimulai dari gambar/angka konkret.
- [ ] **Step 2: Verifikasi konsistensi**
Run: `rtk proxy grep -rn "80-110\|175-240" AGENTS.md .agents/skills`
Expected: setiap kemunculan sudah bersyarat "≥2 twist"; tidak ada sisa yang menyatakan 80-110 dtk sebagai default.
Run: `rtk proxy grep -rn "lint-vo" AGENTS.md .agents/skills`
Expected: muncul di `studio-narasi` dan `studio-auto-short` Langkah 1.
- [ ] **Step 3: Commit**
```bash
git add .agents/skills/studio-narasi/SKILL.md .agents/skills/studio-auto-short/SKILL.md AGENTS.md
git commit -m "feat(narasi): hook candidates, question spine, re-hooks and loop ending for Shorts"
```

---

### Task 7: Skill beat sheet & produksi Short (Rekomendasi 2 + pemakaian 3-5)

**Files:**
- Modify: `.agents/skills/studio-see-what-you-say/SKILL.md` (bagian baru "Aturan Khusus Short 9:16" setelah aturan rotasi; tabel katalog `v-*`)
- Modify: `.agents/skills/studio-produksi-visual/SKILL.md` (Tahap 4b poin Short, Tahap 4c Visual Gate)
- Modify: `.agents/skills/studio-auto-short/SKILL.md` (Langkah 3, Langkah 5)
- Modify: `AGENTS.md` (Tahap 4 Visual Gate)

**Keputusan yang dikunci:**
- **Aturan shot Short:** satu framing maks **2,5 dtk di 10 dtk pertama**, maks **4 dtk** setelahnya; tiap adegan `beats.json` 6-12 dtk dipecah ke `shots: [{ "at": <dtk>, "type": "cut"|"punch"|"kenburns"|"wipe"|"slam"|"fly", "target": "<id elemen>" }]`.
- **Layout Short:** minimal 60% durasi memakai `v-*`; layout lama 9:16 boleh untuk instrumen data (`stat-compare`, `map-tactical`, `doc-redact`, `timeline-track`). Minimal 4 layout berbeda; tetap dilarang layout sama berurutan.
- **Headline Short:** kata kunci 1-3 kata (`.v-key`), tidak mengulang kalimat subtitle. Field `headline` di `beats.json` juga harus lolos `lint-vo.mjs`, dan teks headline di `index.html` wajib sama persis dengan field `headline` adegannya (headline baru ditulis ke `beats.json` dulu, baru ke HTML).
- **Frame cover:** frame 1,2 dtk wajib `v-fullbleed` atau `v-word-slam` dengan foto berwarna/kontras tinggi.
- **Permukaan kertas** (`.ly-surface-paper`) boleh di Short (1-2 adegan), tidak lagi khusus Long.
- **Kredit:** satu posisi `.v-credit`; kredit lengkap tetap di `metadata.md`.
- **Visual Gate Short** = tiga perintah, semua wajib lulus sebelum Checkpoint 2 / Self-Audit Gate 2:
  1. `node studio/engine/lint-vo.mjs projects/<slug>/short/beats.json` -> `LINT_OK`
  2. `node studio/engine/tempo-check.mjs projects/<slug>/short/index.html` -> `TEMPO_OK`
  3. `snap.mjs ... --safezone --sheet` seperti sekarang.
  Kegagalan tempo dihitung sebagai satu siklus perbaikan dalam batas 2x di mode autonomous.

- [ ] **Step 1: Edit empat berkas** sesuai keputusan di atas; tabel katalog `v-*` memakai kolom yang sama dengan tabel 19 layout (`ID | Kategori | Kapan Dipakai & Primitif Utama`), isi dari tabel Task 3.
- [ ] **Step 2: Verifikasi konsistensi**
Run: `rtk proxy grep -rn "tempo-check" AGENTS.md .agents/skills`
Expected: muncul di `AGENTS.md` Tahap 4, `studio-produksi-visual` Tahap 4c, `studio-auto-short` Langkah 5.
Run: `rtk proxy grep -rn "minimal \*\*3 \`layout\` berbeda\*\*\|min 3 layout" .agents/skills`
Expected: tidak ada sisa aturan lama "Short minimal 3 layout".
- [ ] **Step 3: Commit**
```bash
git add .agents/skills/studio-see-what-you-say/SKILL.md .agents/skills/studio-produksi-visual/SKILL.md .agents/skills/studio-auto-short/SKILL.md AGENTS.md
git commit -m "feat(skills): Short shot rules, v-* catalog, lint+tempo in Visual Gate"
```

---

### Task 8: Verifikasi akhir

- [ ] **Step 1:** Run: `node --test studio/engine/lib/` -> `# fail 0`
- [ ] **Step 2:** Run: `node studio/engine/verify-layouts.mjs` -> `ALL_VERIFY_LAYOUTS_PASSED`
- [ ] **Step 3:** Run: `node studio/engine/tempo-check.mjs projects/great-zimbabwe/short/index.html` -> masih `TEMPO_FAIL` (bukti gerbang menangkap masalah lama).
- [ ] **Step 4:** Run: `git status` -> bersih (plan ini di-commit bersama Task 1), tidak ada folder `qa-*` sisa atau berkas `projects/*` ikut ter-commit.
- [ ] **Step 5:** Laporkan ke user yang belum diuji: belum ada episode Short baru yang diproduksi end-to-end dengan aturan ini; itu uji sesungguhnya (disarankan satu episode manual dengan Checkpoint 1 & 2 sebelum mode autonomous memakainya).
