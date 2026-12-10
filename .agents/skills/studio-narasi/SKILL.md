---
name: studio-narasi
description: Menulis naskah voiceover sejarah dan fakta investigatif berbahasa lisan Indonesia yang mengalir, padat, bebas gaya AI dan terjemahan kaku, terstruktur dalam 1 Riset -> 2 Output (Long 16:9 multi-bab <= 90 dtk/bab dan Short 9:16 80-110 dtk). Gunakan di Tahap 1 setiap episode baru.
---

# Skill 1: Narasi Lisan (Long & Short)

Skill ini menghasilkan `projects/<slug>/vo-script.md` yang mengalir alami saat dibacakan narator atau TTS, memiliki retensi tinggi, bebas aroma tulisan AI maupun terjemahan kaku, dan siap dipetakan ke visual *See What You Say*.

## Formula Cerita Wajib (5 Ketukan)
1. **Hook (0-3 detik):** Buka dengan kontradiksi tajam, angka/skala tak masuk akal, atau pertanyaan tak terduga. Hindari pembuka klise ("Halo teman-teman", "Di video kali ini kita akan membahas", "Tahukah kamu").
2. **Konteks Cepat:** Siapa, di mana, kapan, dan kenapa peristiwa itu penting.
3. **Plot Twist / Pattern Interrupt:** Patahkan asumsi populer dengan bukti arsip ("Tapi dokumen penggalian justru mencatat hal berbeda", "Padahal kenyataannya...").
4. **Kronologi Bukti & Dampak:** Fakta berurutan dengan entitas konkret (nama tempat, tahun, artefak, tokoh, angka terverifikasi) yang saling terhubung sebab-akibat.
5. **Penutup Reflektif:** 1 kalimat penutup berbasis fakta konkret yang mengikat balik ke hook dengan rasa ironis atau berkesan (hindari klise motivasi kosong).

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

## Aturan 1 Riset -> 2 Output (`vo-script.md`)

### A. Long Form (16:9 · 3-10 menit)
- Pecah naskah menjadi **bab berdurasi 45-90 detik** (±100-190 kata per bab) agar sesuai batas aman engine HTML/GSAP multi-bab.
- Struktur bab standar:
  - `Bab 1 (Hook & Premis · 30-45 dtk)`
  - `Bab 2..N (Fakta / Kronologi / Analisis · 60-85 dtk per bab)`
  - `Bab Terakhir (Dampak & Penutup · 30-45 dtk)`
- Beri tanda jeda antar bab (`[JEDA BAB 1s]`) agar `align-vo.py` bisa memotong batas bab di celah sunyi tanpa memotong suara.

### B. Short Form (9:16 · 80-110 detik)
- Total **175-240 kata** (target durasi **80-110 detik** — nyaman untuk YouTube Shorts 3 menit, TikTok, dan Reels; jika khusus ingin sangat aman di batas 90 dtk Instagram, targetkan **175-195 kata ≈ 80-90 dtk**).
- Tetap fokus pada **1 alur cerita utama yang utuh dan dalam** (Hook -> Konteks -> Twist -> 3-4 bukti konkret berurutan -> Dampak & Penutup) sehingga mengalir santai tapi padat informasi tanpa terasa terburu-buru.

## Output Wajib Tahap 1 (3 Berkas)

Agar user bisa langsung *copy-paste* ke layanan TTS / rekaman tanpa repot menghapus judul bab, nomor, atau simbol markdown, Tahap 1 wajib menghasilkan **3 berkas** (atau `vo-script.md` + `vo-short-clean.txt` pada mode Short-only):

1. **`projects/<slug>/vo-script.md`** : Dokumen kerja terstruktur (berisi daftar ejaan resmi untuk `align-vo.py --script`, pembagian per bab Long, dan naskah Short).
2. **`projects/<slug>/vo-long-clean.txt`** : **Full naskah bersih Long Form** khusus TTS/rekam. Murni kalimat lisan utuh dari awal sampai akhir, dipisahkan baris kosong antar bab/paragraf. **Dilarang keras** memasukkan judul bab (`### Bab 1`), nomor (`1.`), timestamp, tag `[JEDA]`, bold/italic markdown (`**`), atau catatan visual.
3. **`projects/<slug>/vo-short-clean.txt`** : **Full naskah bersih Short Form** khusus TTS/rekam dengan aturan bersih yang sama.

### Format `projects/<slug>/vo-script.md`
```markdown
# Naskah VO: <Judul Episode>

## Daftar Ejaan Resmi (untuk Whisper --script)
Bologna, Modena, Monteveglio, Zappolino, Secchia rapita, 1325, Guelph, Ghibelline

## Versi Long (16:9 · Estimasi X menit)
### Bab 1: <Judul Bab> (~40 dtk)
...

### Bab 2: <Judul Bab> (~75 dtk)
...

## Versi Short (9:16 · Estimasi ~95 dtk)
...
```

### Penyajian di Pesan Chat
Pada sesi manual interaktif, selain menyimpan berkas di atas, **wajib tampilkan blok kode teks bersih (`vo-long-clean.txt` dan/atau `vo-short-clean.txt`) langsung di pesan chat** agar user bisa langsung klik copy dan generate full audio VO dalam sekali proses, lalu simpan hasilnya ke `projects/<slug>/assets/vo-long.wav` dan/atau `assets/vo-short.wav`.
