---
name: studio-narasi
description: Menulis naskah voiceover sejarah dan fakta investigatif berbahasa lisan Indonesia yang mengalir, padat, bebas gaya AI dan terjemahan kaku, terstruktur dalam 1 Riset -> 2 Output (Long 16:9 6-10 menit, 4-8 bab, <= 90 dtk/bab dan Short 9:16 40-55 dtk, 95-135 kata, gaya storytelling eskalasi). Gunakan di Tahap 1 setiap episode baru.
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

## Struktur Short Wajib (9:16 · Storytelling Eskalasi)
Short ditonton sambil menggulir. Penonton memutuskan bertahan atau pergi di **2,5 detik pertama**, dan pergi begitu rasa penasarannya terjawab atau ritmenya melambat. Short bukan rangkuman Wikipedia yang dibacakan; Short adalah **cerita pendek bertekanan tinggi** dengan tokoh/adegan konkret dan eskalasi konflik.

**Target durasi terkunci:** **40-55 dtk (optimal 105-130 kata, toleransi lint 95-135 kata; plafon keras audio TTS 60 dtk)**. Topik yang butuh > 60 dtk jangan dipaksa jadi satu Short panjang (analitik: Short 95 dtk retensinya jatuh ke 46% walau hook kuat); jadikan **Long Form 16:9** atau pecah menjadi seri **Short 2 bagian**.

1. **Hook Emas (< 3 dtk, maks 12 kata) berpasangan dengan Visual Hook Konflik:**
   - Taruh **konflik, kontras, atau taruhan di 5 kata pertama** (bukan subjek ensiklopedia datar). Tulis **3 kandidat hook** di `## Hook Kandidat`, lalu tandai satu yang dipilih beserta alasan satu baris. Dilarang membuka dengan *Bayangin*, *Bayangkan*, *Tahukah*, *Halo*, atau *Di video ini*.
   - Buruk (terlalu lambat 6,1 dtk, gaya artikel): *"Kompleks makam Gunung Kawi ini berdiri sejak 1871, tapi dicap sarang pesugihan."*
   - Baik (< 3 dtk, konflik langsung di depan): *"Satu pengusaha bangkrut tahun 1935 bikin makam pejuang dicap sarang pesugihan."* atau *"Belanda rela melepas Manhattan demi satu pulau kecil di Maluku."*
2. **Pertanyaan Utama (paling lambat detik 5):** satu pertanyaan yang mengunci penonton sampai akhir. Jawabannya **baru boleh keluar di ±75-85% durasi**.
3. **Storytelling Eskalasi (Manusia + Adegan + Rantai Sebab-Akibat):**
   - **Masuk dari 1 tokoh atau 1 adegan nyata** yang punya masalah/dilema (mis. Ong Hok Liong yang pabrik rokoknya sekarat di 1935, atau Shackleton yang kapalnya remuk di es), bukan sudut pandang helikopter/tata negara yang dingin.
   - Sambungkan setiap ketukan dengan **rantai sebab-akibat (*tapi -> akibatnya -> celakanya / tak disangka*)**, bukan daftar kronologi *"Lalu... Tahun X... Tahun Y..."*.
   - **Disiplin angka:** batasi maksimal **2-3 angka/tahun kunci** dalam satu Short. Pangkas tanggal dan nama sekunder yang membuat naskah terdengar seperti daftar logistik.
   - **Re-hook tiap 12-18 dtk (1-2 re-hook):** buka celah konflik baru secara organik mengikuti adegan. **Dilarang mengulang template `"Masalahnya, ..."` atau `"Yang lebih aneh, ..."`** sebagai cetakan tetap di tiap episode, dan dilarang memakai kalimat artikel seperti `"Jawabannya ada pada..."` atau pembuka `"Faktanya,"`.
4. **Jawaban / twist di ±75-85%:** dibuka dengan fakta arsip konkret (nama, tahun, temuan) sebagai puncak eskalasi, bukan opini.
5. **Penutup Tajam (pilih 1 dari 2 pola, tanpa kalimat terpotong paksa):**
   - **Pola A (Loop Alami):** kalimat utuh yang maknanya langsung memutar balik ke kalimat pertama (dilarang memotong kalimat menggantung di tengah kata seperti *"...bermula tepat saat"*).
   - **Pola B (Pukulan Ironi + Pancingan Komentar):** 1 kalimat fakta/ironi yang membekas, boleh ditutup 1 pertanyaan singkat 5-8 kata yang memancing opini penonton.

**Peta Visual Short (wajib):** setiap kalimat harus punya gambar yang bisa ditampilkan saat kalimat itu diucapkan, dan frame `0.0-1.5 dtk` wajib mencantumkan **Visual Hook Konflik** (1-3 kata pemancing penasaran, bukan sekadar tahun). Tulis tabel di `## Peta Visual Short`. Kalimat tanpa gambar ditulis ulang atau dibuang sebelum lanjut.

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
   - **Tanpa pola penyangkalan & pembuka klise AI/artikel:** larang *"bukan sekadar X, melainkan Y"*, *"Ini bukan berarti..."*, *"Jawabannya ada pada..."*, *"Konsekuensinya..."*, *"Sedangkan..."* di awal kalimat, kalimat pengumuman kosong (*"Kemudian ada masalah lain."*), dan *theatrical takeaway* (*"Bayangkan itu."*, *"Pikirkan baik-baik."*).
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
   - *Cek mesin (wajib):* jalankan `node studio/engine/lint-vo.mjs projects/<slug>/vo-short-clean.txt` (dan untuk Long: `node studio/engine/lint-vo.mjs projects/<slug>/vo-long-clean.txt projects/<slug>/vo-script.md`). Hasil harus `LINT_OK` sebelum masuk Tahap 2. Lint menangkap pembuka klise, *namun/tetapi/melainkan/tersebut*, *bukan sekadar*, *jawabannya ada pada*, klausa pendek beruntun (*"Tanpa X, tanpa Y"*), em dash, jumlah kata Short di luar **95-135** serta kalimat pembuka Short > **12 kata** (`hook-length`), jumlah kata Long di luar **780-1400**, serta jumlah bab Long di luar **4-8** dan bab di atas **170 kata** (dari `vo-script.md`).

## Aturan 1 Riset -> 2 Output (`vo-script.md`)

### A. Long Form (16:9 · 6-10 menit)
- Ikuti **Struktur Long Wajib** di atas. Total **780-1400 kata**, **4-8 bab**, tiap bab **45-90 detik (maks 170 kata)** agar sesuai batas aman engine HTML/GSAP multi-bab.
- Struktur bab standar:
  - `Bab 1 (Hook episode + Pertanyaan Utama · 40-75 dtk)`
  - `Bab 2..N-2 (Bukti bertahap, tiap bab dengan pertanyaan kecil dan penarik · 60-85 dtk per bab)`
  - `Bab N-1 (Jawaban Pertanyaan Utama di ±80% · 60-85 dtk)`
  - `Bab Terakhir (Penutup fakta konkret yang menyambung ke hook · 30-45 dtk)`
- Beri tanda jeda antar bab (`[JEDA BAB 1s]`) agar `align-vo.py` bisa memotong batas bab di celah sunyi tanpa memotong suara.

### B. Short Form (9:16 · 40-55 detik · 95-135 kata)
- Ikuti **Struktur Short Wajib** di atas: Hook Emas < 3 dtk (maks 12 kata) -> Pertanyaan Utama -> Storytelling Eskalasi (tokoh/adegan, rantai sebab-akibat, re-hook tiap 12-18 dtk) -> jawaban/twist di ±75-85% -> penutup tajam (Loop Alami atau Ironi + Pancingan Komentar).
- **Optimal 105-130 kata (40-55 dtk pada tempo ~140-150 WPM).** Plafon keras TTS 60 detik; topik yang butuh lebih panjang jadikan Long Form 16:9 atau seri 2 part.
- Satu alur cerita utama dengan maksimal 2-3 angka kunci. Pisahkan tiap ketukan dengan baris kosong (`\n\n`) di `vo-short-clean.txt` karena `tts.mjs` menjaga jeda paragraf sebagai napas dramatis.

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
- Tokoh / Adegan Masuk: <tokoh atau adegan konkret di 0-15 dtk>
- Pertanyaan Utama: <pertanyaan> (<= 5 dtk)
- Re-hook: ~<dtk> "<kalimat organik>", ~<dtk> "<kalimat organik>"
- Target durasi: 40-55 dtk (95-135 kata, plafon keras 60 dtk)
- Jawaban di: ~<dtk> (±75-85%)
- Penutup (Loop Alami / Ironi + Pancingan Komentar): "<kalimat akhir>"

## Peta Visual Short
| Kalimat | Gambar yang tampil | Status aset |
|---|---|---|
| <kalimat 1 (<= 12 kata)> | <foto + Visual Hook Konflik 1-3 kata> | ADA / CARI / ILUSTRASI |

## Versi Short (9:16 · Estimasi ~48 dtk · ~115 kata)
...
```

### Penyajian di Pesan Chat
Pada sesi manual interaktif, selain menyimpan berkas di atas, **wajib tampilkan blok kode teks bersih (`vo-long-clean.txt` dan/atau `vo-short-clean.txt`) langsung di pesan chat** agar user bisa langsung klik copy dan generate full audio VO dalam sekali proses, lalu simpan hasilnya ke `projects/<slug>/assets/vo-long.wav` dan/atau `assets/vo-short.wav`.
