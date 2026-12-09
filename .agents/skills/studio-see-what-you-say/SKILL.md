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

## Aturan Pemetaan 1-ke-1
1. **Ekstrak Daftar Entitas:** Setiap nama orang, kota, benteng/gedung, benda bersejarah, dokumen, peta, atau angka di VO dicatat sebagai entitas wajib tampil.
2. **Satu Adegan = 3-5 Elemen Bertumpuk (*Akresi*):** Tiap frasa VO menambah 1 elemen (foto subjek + kartu bukti arsip + label/tahun + anotasi/panah/stempel). Jangan membuat 1 gambar diam + 1 kalimat per adegan.
3. **Variasi Sudut Pandang:** Tidak boleh ada 3 adegan berturut-turut dengan komposisi kolase foto yang sama. Selipkan instrumen berbeda sesuai fakta: **Peta Taktis (`mapRoute`)**, **Counter Angka (`counter`)**, **Kliping Dokumen Highlight (`docHighlight`)**, atau **Stempel Bantahan (`stampSlam`)**.
4. **Satu Momen Istimewa per Bab / Short:** Tentukan tepat di detik mana *plot twist* terjadi (mis. stempel `stampSlam` + micro-shake + `stamp-slam.wav`).
5. **Pemetaan SFX (`studio/sound-pack/`):**
   - Pindah adegan (`into` push-through) -> `whoosh-soft.wav`
   - Foto arsip / kartu masuk -> `paper-slide.wav` atau `camera-shutter.wav`
   - Sorotan kata kunci -> `marker-sweep.wav`
   - Stempel / bantahan / twist -> `stamp-slam.wav` (opsional didahului `riser-short.wav` 1,2 dtk sebelumnya)
   - Titik lokasi menyala di peta -> `map-ping.wav`
   - Angka tahun / koordinat dokumen -> `type-tick.wav`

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
      "start": 0.0,
      "end": 5.12,
      "vo": "Bayangin, dua kota di Italia pernah terkenal karena perang ember.",
      "headline": "Perang gara-gara ember kayu?",
      "highlight": ["ember kayu?"],
      "entities": ["Ember kayu asli Secchia rapita (Modena)"],
      "camera": "close-up ember -> geser kartu arsip -> home wide -> push-through kanan",
      "sfx": [
        { "file": "camera-shutter.wav", "at": 0.10, "volume": 0.45 },
        { "file": "marker-sweep.wav", "at": 3.45, "volume": 0.50 },
        { "file": "whoosh-soft.wav", "at": 4.75, "volume": 0.55 }
      ]
    }
  ]
}
```

### 2. `audio.json` (siap untuk `studio/engine/mix-audio.mjs`)
Memetakan daftar `chapters` MP4, jalur `vo`, segmen `bgm` (dari `studio/sound-pack/`), dan seluruh array `sfx` yang digabungkan dari `beats.json` beserta parameter `ducking`.

## CHECKPOINT 1 (WAJIB SEBELUM ASET & KODE)
Tampilkan kepada user dalam satu pesan ringkas:
1. **Cek ejaan `subtitles.srt`** (sorot nama asing/angka jika ada yang perlu dikoreksi sebelum di-burn).
2. **Tabel Beat Sheet** (`Detik | Bab/Adegan | Kalimat VO | Entitas Visual & Gerak Kamera | SFX`).
3. **Daftar Aset Foto yang akan dicari** (serta catatan apakah ada adegan yang butuh ilustrasi berlabel `ILUSTRASI`).

**Tunggu ACC user** sebelum mengunduh aset atau masuk ke `studio-produksi-visual`.
