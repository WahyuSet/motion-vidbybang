# Sound Pack Studio (BGM & SFX)

Letakkan koleksi audio bebas copyright (YouTube Audio Library / Pixabay / Freesound CC0) di folder ini **sekali saja**. Engine `studio/engine/mix-audio.mjs` akan memakainya ulang di semua episode, termasuk **auto-loop BGM** dan **auto-ducking** saat VO berbicara.

## BGM (3 Track Instrumental Tanpa Vokal · `.mp3` atau `.wav`)
- [ ] `bgm-investigasi.mp3` : ambient gelap/dokumenter tenang berdenyut pelan (pembuka & konteks).
- [ ] `bgm-tensi.mp3` : ritme tegang halus / perkusi tipis (konflik, perang, plot twist).
- [ ] `bgm-penutup.mp3` : atmosfer tenang / piano minimal (refleksi penutup).

## SFX Inti (8 Efek Pendek · `.wav` atau `.mp3`)
- [ ] `whoosh-soft.wav` : transisi kamera *push-through* antar adegan (halus/sinematik).
- [ ] `paper-slide.wav` : foto arsip atau dokumen masuk layar.
- [ ] `marker-sweep.wav` : goresan stabilo saat sorotan kata kunci menyapu.
- [ ] `stamp-slam.wav` : hantaman stempel / bass thud pendek untuk momen bantahan/twist.
- [ ] `camera-shutter.wav` : klik kamera/proyektor halus saat foto arsip muncul.
- [ ] `map-ping.wav` : bunyi blip/pin halus saat titik lokasi menyala di peta taktis.
- [ ] `type-tick.wav` : ketikan mesin tik / telegraf pendek (1-2 detik) untuk angka tahun/dokumen.
- [ ] `riser-short.wav` : *tension riser* singkat (1-1,5 detik) sebelum fakta kunci/bab baru.

> Catatan: Semua file `.mp3` dan `.wav` di folder ini otomatis diabaikan oleh `.gitignore`. Jika salah satu file belum diisi, `mix-audio.mjs` akan melewatinya dengan peringatan tanpa menghentikan proses render.
