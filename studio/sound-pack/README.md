# Sound Pack Studio (BGM & SFX)

Letakkan koleksi audio bebas copyright (YouTube Audio Library / Pixabay / Freesound CC0) di folder ini **sekali saja**. Engine `studio/engine/mix-audio.mjs` akan memakainya ulang di semua episode, termasuk **auto-loop BGM** dan **auto-ducking** saat VO berbicara.

## BGM (3 Track Instrumental Tanpa Vokal · `.mp3` atau `.wav`)
- [x] `bgm-investigasi.mp3` : ambient gelap/dokumenter tenang berdenyut pelan (pembuka & konteks).
- [x] `bgm-tensi.mp3` : ritme tegang halus / perkusi tipis (konflik, perang, plot twist).
- [x] `bgm-penutup.mp3` : atmosfer tenang / piano minimal (refleksi penutup).

## SFX Inti (10 Efek Pendek · `.wav` atau `.mp3`)
- [x] `whoosh-soft.wav` : transisi kamera *push-through* atau `cam.whip` antar adegan (halus/sinematik).
- [x] `paper-slide.wav` : foto arsip atau dokumen masuk layar.
- [x] `marker-sweep.wav` : goresan stabilo saat sorotan kata kunci menyapu.
- [x] `stamp-slam.wav` : hantaman stempel / bass thud pendek untuk momen bantahan/twist.
- [x] `camera-shutter.wav` : klik kamera/proyektor halus saat foto arsip muncul.
- [x] `map-ping.wav` : bunyi blip/pin halus saat titik lokasi menyala di peta taktis.
- [x] `type-tick.wav` : ketikan mesin tik / telegraf pendek (1-2 detik) untuk angka tahun/dokumen.
- [x] `riser-short.wav` : *tension riser* singkat (1-1,5 detik) sebelum fakta kunci/bab baru.
- [ ] `pop-soft.wav` : bunyi pop organik halus untuk mini-badge `clusterPop` / simpul `recap-web`.
- [ ] `film-splice.wav` : bunyi sambungan pita proyektor / glitch halus singkat (0,3 detik) untuk `spliceFlash` pembuka bab.

> Catatan: Semua file `.mp3` dan `.wav` di folder ini otomatis diabaikan oleh `.gitignore`. Jika salah satu file belum diisi, `mix-audio.mjs` akan melewatinya dengan peringatan tanpa menghentikan proses render.
