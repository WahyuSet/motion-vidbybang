---
name: studio-narasi
description: Menulis naskah voiceover sejarah dan fakta investigatif berbahasa lisan Indonesia yang natural, bebas gaya AI kaku, terstruktur dalam 1 Riset -> 2 Output (Long 16:9 multi-bab <= 90 dtk/bab dan Short 9:16 padat 35-60 dtk). Gunakan di Tahap 1 setiap episode baru.
---

# Skill 1: Narasi Lisan (Long & Short)

Skill ini menghasilkan `projects/<slug>/vo-script.md` yang enak diucapkan oleh narator atau TTS, memiliki retensi tinggi, dan siap dipetakan ke visual *See What You Say*.

## Formula Cerita Wajib (5 Ketukan)
1. **Hook (0-3 detik):** Buka dengan kontradiksi tajam, pertanyaan tak terduga, atau skala aneh. Hindari pembuka klise ("Halo teman-teman", "Di video kali ini kita akan membahas", "Tahukah kamu").
2. **Konteks Cepat:** Siapa, di mana, kapan, dan kenapa konflik itu penting (1-2 kalimat padat).
3. **Plot Twist / Pattern Interrupt:** Patahkan asumsi populer ("Tapi, itu bukan penyebab sebenarnya", "Masalahnya, dokumen arsip justru mencatat hal berbeda").
4. **Kronologi Bukti:** Fakta berurutan dengan entitas konkret (nama tempat, tahun, benteng, tokoh, angka terverifikasi).
5. **Punchline Penutup:** 1 kalimat pendek yang mengikat balik ke hook dengan rasa ironis atau reflektif.

## Aturan Bahasa Lisan (Anti-AI Slop)
- **Kalimat pendek & berirama:** 8-15 kata per kalimat. Campur kalimat pernyataan dengan jeda tajam.
- **Tanpa bahasa buku teks:** Pakai kata tutur wajar ("Bayangin", "Faktanya", "Puncaknya", "Bukan cuma soal..."), hindari kata klise AI ("sangat menarik", "revolusioner", "tak terbantahkan", "di era modern ini").
- **Tanpa em dash (`—`):** Gunakan koma, titik, atau titik dua.
- **Format angka untuk VO:** Tulis angka dan tahun dengan cara yang alami dibaca narator/TTS (contoh: `1325` atau `tahun seribu tiga ratus dua puluh lima` sesuai gaya TTS user; sertakan versi ejaan standar di daftar entitas untuk `align-vo.py --script`).
- **Tempo baca Indonesia:** Hitung **±130-140 kata per menit** (≈ 2,2 kata/detik).

## Aturan 1 Riset -> 2 Output (`vo-script.md`)

### A. Long Form (16:9 · 3-10 menit)
- Pecah naskah menjadi **bab berdurasi 45-90 detik** (±100-190 kata per bab) agar sesuai batas aman engine HTML/GSAP multi-bab.
- Struktur bab standar:
  - `Bab 1 (Hook & Premis · 30-45 dtk)`
  - `Bab 2..N (Fakta / Kronologi / Analisis · 60-85 dtk per bab)`
  - `Bab Terakhir (Dampak & Penutup · 30-45 dtk)`
- Beri tanda jeda antar bab (`[JEDA BAB 1s]`) agar `align-vo.py` bisa memotong batas bab di celah sunyi tanpa memotong suara.

### B. Short Form (9:16 · 35-60 detik)
- Total **75-130 kata** (5-8 kalimat pendek).
- Pilih **1 sudut cerita paling tajam** dari riset Long Form, bukan merangkum semua detail secara terburu-buru.

## Output Wajib Tahap 1 (3 Berkas)

Agar user bisa langsung *copy-paste* ke layanan TTS / rekaman tanpa repot menghapus judul bab, nomor, atau simbol markdown, Tahap 1 wajib menghasilkan **3 berkas**:

1. **`projects/<slug>/vo-script.md`** : Dokumen kerja terstruktur (berisi daftar ejaan resmi untuk `align-vo.py --script`, pembagian per bab Long, dan catatan struktur).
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

## Versi Short (9:16 · Estimasi ~45 dtk)
...
```

### Penyajian di Pesan Chat
Selain menyimpan ketiga berkas di atas, **wajib tampilkan blok kode teks bersih (`vo-long-clean.txt` dan/atau `vo-short-clean.txt`) langsung di pesan chat** agar user bisa langsung klik copy dan generate full audio VO dalam sekali proses, lalu simpan hasilnya ke `projects/<slug>/assets/vo-long.wav` dan/atau `assets/vo-short.wav`.
