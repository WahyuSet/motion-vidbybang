---
name: studio-narasi
description: Menulis naskah voiceover sejarah dan fakta investigatif berbahasa lisan Indonesia yang mengalir, padat, bebas gaya AI dan terjemahan kaku, terstruktur dalam 1 Riset -> 2 Output (Long 16:9 6-10 menit, 4-8 bab, <= 90 dtk/bab dan Short 9:16 55-75 dtk, atau 80-110 dtk bila punya >= 2 twist). Gunakan di Tahap 1 setiap episode baru.
---

# Skill 1: Narasi Lisan (Long & Short)

Skill ini menghasilkan `projects/<slug>/vo-script.md` yang mengalir alami saat dibacakan narator atau TTS, memiliki retensi tinggi, bebas aroma tulisan AI maupun terjemahan kaku, dan siap dipetakan ke visual *See What You Say*.

## Struktur Long Wajib (16:9)

> Short 9:16 memakai **Struktur Short Wajib** di bawah.

Long ditonton 6-10 menit. Penonton bertahan karena ada pertanyaan yang belum terjawab, bukan karena kronologi lengkap. Bercerita urut tanggal tanpa pertanyaan (temuan Chernobyl: hook mengumumkan fakta, 4 dari 7 bab ditutup datar, penutup moral generik) membuat penonton pergi di tengah.

**Target durasi:** **6-10 menit, 4-8 bab, 780-1400 kata**; tiap bab maks **90 dtk / 170 kata**. Topik yang hanya cukup untuk < 3 menit dibuat sebagai **Short 9:16**, bukan Long.

1. **Hook episode (0-15 dtk):** gambar atau angka konkret dengan taruhan, lalu **Pertanyaan Utama Episode**. Dilarang membuka dengan *Bayangin*, *Bayangkan*, *Tahukah*, *Halo*, atau *Di video ini*.
   - Buruk (Chernobyl): *"Pada 1986, sebuah reaktor nuklir meledak."* (mengumumkan fakta, tidak ada yang ditanyakan).
   - Arah yang baik: buka dari alarm radiasi yang berbunyi di pembangkit Forsmark, Swedia, lalu tanyakan kenapa dunia tahu dari Swedia, bukan dari Moskow.
2. **Setiap bab:** dibuka dengan **pertanyaan kecil bab itu** dan ditutup dengan **kalimat penarik** ke bab berikutnya (membuka celah baru, bukan merangkum). Dilarang menutup bab dengan *"Dan itulah..."*, definisi, atau superlatif kosong.
3. **Jawaban Pertanyaan Utama di ±80% durasi** (bab kedua terakhir). Sebelum itu, setiap bab mendekatkan ke jawaban tanpa membukanya.
4. **Penutup:** fakta konkret yang menyambung ke hook (angka, tempat, atau benda yang sama). Dilarang moral generik (*"pengingat bahwa..."*, *"bukan sekadar kisah..."*).
5. **`vo-script.md` Long wajib memuat** `## Pertanyaan Utama`, dan tiap `### Bab N` memuat baris `Pertanyaan bab:` dan `Penarik:` (catatan kerja, tidak dibacakan dan tidak masuk `vo-long-clean.txt`; lint tidak menghitungnya sebagai kata bab).
6. **Lint wajib sebelum Tahap 2:** `node studio/engine/lint-vo.mjs projects/<slug>/vo-long-clean.txt projects/<slug>/vo-script.md` harus `LINT_OK`. Lint memeriksa jumlah kata Long (780-1400), jumlah bab (4-8), dan panjang tiap bab (maks 170 kata). Setelah Tahap 2, `chapters.json` juga dicek (maks 90 dtk per bab, lihat `studio-produksi-visual`).

## Struktur Short Wajib (9:16)
Short ditonton sambil menggulir. Penonton memutuskan bertahan atau pergi di 2 detik pertama, dan pergi begitu rasa penasarannya terjawab. Karena itu jawaban utama ditahan sampai menjelang akhir.

1. **Hook (0-3 dtk) berpasangan dengan frame pertama:** kalimat pertama menyebut gambar konkret atau angka dengan taruhan yang langsung tampil di layar. Tulis **3 kandidat hook** di `## Hook Kandidat`, lalu tandai satu yang dipilih beserta alasan satu baris. Dilarang membuka dengan *Bayangin*, *Bayangkan*, *Tahukah*, *Halo*, atau *Di video ini*.
   - Buruk: *"Bayangin, ada tembok batu raksasa setinggi sebelas meter di Afrika..."* (pembuka klise, gambar belum spesifik).
   - Baik: *"Tembok setinggi sebelas meter ini berdiri lima ratus tahun, dan tidak ada setetes semen pun di antara batunya."* (frame pertama: foto tembok).
2. **Pertanyaan Utama (paling lambat detik 5):** satu pertanyaan yang membuat penonton bertahan. Jawabannya **baru boleh keluar di ±75-85% durasi**. Contoh kegagalan: Great Zimbabwe menjawab "siapa pembangunnya" di detik 22 dari 56, sisanya jadi epilog.
3. **Bukti bertahap + re-hook tiap 15-25 dtk (minimal 2 re-hook):** setiap bukti mendekatkan ke jawaban tanpa membukanya. Sisipkan kalimat yang membuka celah baru (*"Masalahnya, ..."*, *"Yang lebih aneh, ..."*, *"Dan catatan itu justru ..."*). Di Short 55-75 dtk, hook + jawaban di ±80% + penutup loop sudah memakan ruang, jadi jarak 20-25 dtk antar re-hook masih wajar; yang penting tidak ada rentang > 25 dtk tanpa celah baru.
4. **Jawaban / twist di ±80%:** dibuka dengan fakta arsip konkret (nama, tahun, temuan), bukan opini.
5. **Penutup loop:** kalimat terakhir menyambung ke kalimat pertama supaya tonton-ulang terasa mulus (mis. kalimat akhir berhenti di kata yang dibuka lagi oleh hook).

**Durasi Short ditentukan jumlah twist** (catat di `## Struktur Short`):
- **Default: 55-75 dtk (125-170 kata)** untuk 1 twist.
- **80-110 dtk (175-240 kata)** hanya bila naskah punya **>= 2 twist** yang masing-masing didahului re-hook. Lint memakai flag `--twist2` untuk mode ini.

**Peta Visual Short (wajib):** setiap kalimat harus punya gambar yang bisa ditampilkan saat kalimat itu diucapkan. Tulis tabel di `## Peta Visual Short`. Kalimat tanpa gambar (status kosong) ditulis ulang atau dibuang sebelum lanjut.

## Aturan Bahasa Lisan Mengalir (Anti-Slop & Humanizer Indonesia)
Terapkan seluruh aturan berikut saat menulis naskah VO:

1. **Variasi Ritme Kalimat (Kunci Mengalir, Tidak Kaku):**
   - Campur **kalimat pendek tegas (6-12 kata)** untuk hook/twist dengan **kalimat penjelas yang mengalir (15-22 kata)** memakai penghubung sebab-akibat alami (*karena*, *sehingga*, *meskipun*, *padahal*, *sampai akhirnya*).
   - Dilarang deretan kalimat pendek putus-putus ala telegram (*staccato drama* seperti: *"Tanpa buku. Tanpa tinta. Tanpa kertas."*).
   - Jaga keterikatan antar kalimat lewat pengulangan kata kunci atau klitik `-nya`, bukan menumpuk kata sambung kaku di setiap awal kalimat.
2. **Anti-Kalke (Bukan Terjemahan Mentah Bahasa Inggris):**
   - Tulis ulang gagasan dalam struktur bahasa Indonesia yang wajar, bukan menerjemahkan klausa bahasa Inggris kata per kata.
   - Pakai verba aktif yang hidup dan **sebut pelakunya** (hindari pasif tanpa pelaku bila pelakunya diketahui; contoh: *"Pejabat Spanyol memerintahkan pembakaran quipu"*, bukan *"quipu diperintahkan untuk dibakar"*).
   - Terapkan peluluhan KTSP yang benar (*memengaruhi*, *mengubah*, *menerjemahkan*) dan hindari `di mana` / `yang mana` sebagai kata penghubung.
3. **Daftar Hitam Pola AI & Bahasa Buku Teks:**
   - **Tanpa em dash (`—`)** maupun tanda pisah ganda (`--`): gunakan koma, titik, atau titik dua.
   - **Tanpa buzzword AI & inflasi makna:** larang *sangat menarik*, *revolusioner*, *luar biasa*, *tak terbantahkan*, *menandai babak baru*, *di era modern ini*.
   - **Tanpa pola penyangkalan & pembuka klise AI:** larang *"bukan sekadar X, melainkan Y"*, *"Ini bukan berarti..."*, *"Konsekuensinya..."*, *"Sedangkan..."* di awal kalimat, kalimat pengumuman kosong (*"Kemudian ada masalah lain."*), dan *theatrical takeaway* (*"Bayangkan itu."*, *"Pikirkan baik-baik."*).
   - **Ganti kata buku teks dengan bahasa tutur jernih:** hindari *melainkan*, *ataupun*, *namun*, *tersebut* yang terasa kaku di telinga; pakai *tapi*, *atau*, *malah*, *padahal*, *itu* secara alami.
   - **Nol paksaan Rule of Three:** sebutkan daftar sesuai jumlah fakta aslinya, jangan dipaksa selalu tiga butir.
4. **Ramah Lidah Narator & TTS:**
   - Tulis angka dan tahun dengan cara yang alami dibaca TTS (contoh: *dua belas juta*, *empat ribu kilometer*, *tahun 1583*), lalu catat ejaan resminya di `Daftar Ejaan Resmi` untuk `align-vo.py --script`.
   - **Batasi istilah asing:** maksimal 1 istilah asing kunci per kalimat. Jangan memaksa TTS melafalkan istilah kuno panjang yang tidak penting bagi pemahaman penonton (sebut perannya dalam bahasa Indonesia saja, mis. *"petugas khusus kerajaan"*).
   - **Tempo baca Indonesia:** Hitung **±130-140 kata per menit** (≈ 2,2 kata/detik).
5. **Loop Wajib `Draft -> Audit -> Final` (Sebelum Menyimpan Berkas):**
   Sebelum menulis `vo-long-clean.txt` / `vo-short-clean.txt`, lakukan 1 putaran pemeriksaan mandiri atas draf:
   - *Cek suara:* Bacalah dalam hati dengan ritme bicara — bagian mana yang masih terdengar seperti tulisan AI, buku teks, atau terjemahan? Haluskan langsung.
   - *Cek fakta:* Pastikan nol angka, tanggal, atau nama yang dikarang tanpa sumber nyata.
   - *Cek bersih:* Pastikan nol em dash, nol kata klise AI, dan istilah asing aman dilafalkan TTS.
   - *Cek mesin (wajib):* jalankan `node studio/engine/lint-vo.mjs projects/<slug>/vo-short-clean.txt` (dan untuk Long: `node studio/engine/lint-vo.mjs projects/<slug>/vo-long-clean.txt projects/<slug>/vo-script.md`). Hasil harus `LINT_OK` sebelum masuk Tahap 2. Lint menangkap pembuka klise, *namun/tetapi/melainkan/tersebut*, *bukan sekadar*, klausa pendek beruntun (*"Tanpa X, tanpa Y"*), em dash, jumlah kata Short di luar **120-175** (atau **175-240** dengan `--twist2` untuk naskah >= 2 twist), jumlah kata Long di luar **780-1400**, serta jumlah bab Long di luar **4-8** dan bab di atas **170 kata** (dari `vo-script.md`).

## Aturan 1 Riset -> 2 Output (`vo-script.md`)

### A. Long Form (16:9 · 6-10 menit)
- Ikuti **Struktur Long Wajib** di atas. Total **780-1400 kata**, **4-8 bab**, tiap bab **45-90 detik (maks 170 kata)** agar sesuai batas aman engine HTML/GSAP multi-bab.
- Struktur bab standar:
  - `Bab 1 (Hook episode + Pertanyaan Utama · 40-75 dtk)`
  - `Bab 2..N-2 (Bukti bertahap, tiap bab dengan pertanyaan kecil dan penarik · 60-85 dtk per bab)`
  - `Bab N-1 (Jawaban Pertanyaan Utama di ±80% · 60-85 dtk)`
  - `Bab Terakhir (Penutup fakta konkret yang menyambung ke hook · 30-45 dtk)`
- Beri tanda jeda antar bab (`[JEDA BAB 1s]`) agar `align-vo.py` bisa memotong batas bab di celah sunyi tanpa memotong suara.

### B. Short Form (9:16 · 55-75 detik, atau 80-110 detik bila >= 2 twist)
- Ikuti **Struktur Short Wajib** di atas: Hook berpasangan dengan frame pertama -> Pertanyaan Utama -> bukti bertahap dengan re-hook tiap 15-25 dtk (minimal 2) -> jawaban/twist di ±80% -> penutup loop.
- **Default 125-170 kata (55-75 dtk).** Naik ke **175-240 kata (80-110 dtk)** hanya bila ada >= 2 twist.
- Satu alur cerita utama. Konteks (siapa, di mana, kapan) diselipkan di dalam bukti, bukan jadi blok pembuka sendiri.

## Output Wajib Tahap 1 (3 Berkas)

Agar user bisa langsung *copy-paste* ke layanan TTS / rekaman tanpa repot menghapus judul bab, nomor, atau simbol markdown, Tahap 1 wajib menghasilkan **3 berkas** (atau `vo-script.md` + `vo-short-clean.txt` pada mode Short-only):

1. **`projects/<slug>/vo-script.md`** : Dokumen kerja terstruktur (berisi daftar ejaan resmi untuk `align-vo.py --script`, pembagian per bab Long, dan naskah Short).
2. **`projects/<slug>/vo-long-clean.txt`** : **Full naskah bersih Long Form** khusus TTS/rekam. Murni kalimat lisan utuh dari awal sampai akhir, dipisahkan baris kosong antar bab/paragraf. **Dilarang keras** memasukkan judul bab (`### Bab 1`), nomor (`1.`), timestamp, tag `[JEDA]`, bold/italic markdown (`**`), atau catatan visual.
3. **`projects/<slug>/vo-short-clean.txt`** : **Full naskah bersih Short Form** khusus TTS/rekam dengan aturan bersih yang sama.

### Format `projects/<slug>/vo-script.md`
```markdown
# Naskah VO: <Judul Episode>

## Daftar Ejaan Resmi (untuk Whisper --script)
<!-- HANYA bagian ini yang dibaca align-vo.py sebagai kosakata. Pisahkan dengan koma; frasa multi-kata boleh. Jangan taruh tabel atau catatan di sini. -->
Bologna, Modena, Monteveglio, Zappolino, Secchia rapita, 1325, Guelph, Ghibelline

## Pertanyaan Utama
<satu pertanyaan episode> (dijawab di Bab N-1, ±80% durasi)

## Versi Long (16:9 · Estimasi X menit · N Bab)
### Bab 1: <Judul Bab> (~60 dtk)
Pertanyaan bab: <pertanyaan kecil bab ini>
Penarik: <kalimat terakhir bab yang membuka celah ke bab berikutnya>
...

### Bab 2: <Judul Bab> (~75 dtk)
Pertanyaan bab: <...>
Penarik: <...>
...

## Hook Kandidat (Short)
1. <kandidat 1>
2. <kandidat 2>
3. <kandidat 3>
Dipilih: 2, karena <alasan satu baris>

## Struktur Short
- Pertanyaan Utama: <pertanyaan>
- Re-hook: ~<dtk> "<kalimat>", ~<dtk> "<kalimat>"
- Twist: 1 (atau 2) -> target durasi 55-75 dtk (atau 80-110 dtk)
- Jawaban di: ~<dtk> (±80%)
- Penutup loop menyambung ke: "<kata/frasa di hook>"

## Peta Visual Short
| Kalimat | Gambar yang tampil | Status aset |
|---|---|---|
| <kalimat 1> | <foto/peta/angka> | ADA / CARI / ILUSTRASI |

## Versi Short (9:16 · Estimasi ~65 dtk)
...
```

### Penyajian di Pesan Chat
Pada sesi manual interaktif, selain menyimpan berkas di atas, **wajib tampilkan blok kode teks bersih (`vo-long-clean.txt` dan/atau `vo-short-clean.txt`) langsung di pesan chat** agar user bisa langsung klik copy dan generate full audio VO dalam sekali proses, lalu simpan hasilnya ke `projects/<slug>/assets/vo-long.wav` dan/atau `assets/vo-short.wav`.
