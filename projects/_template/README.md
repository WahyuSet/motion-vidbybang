# Template Struktur Episode (`projects/<slug>/`)

Salin struktur folder ini setiap kali memulai episode baru:

```text
projects/<slug>/
├── assets/          Foto arsip berlisensi + assets-manifest.json + vo-long.wav / vo-short.wav
├── long/            Bab 16:9 (ch01.html, ch02.html, chapters.json, beats.json, audio.json, vo-align.js)
├── short/           Turunan 9:16 (index.html, beats.json, audio.json, vo-align.js)
├── qa/              Lembar kontak Asset Triage & Visual Gate --safezone (gitignored)
├── dist/            Hasil akhir siap upload: MP4 16:9 & 9:16, thumbnail, cover, .srt, metadata.md (gitignored)
├── vo-script.md       Naskah VO terstruktur + daftar ejaan asing (untuk align-vo.py --script)
├── vo-long-clean.txt  Full naskah bersih Long Form siap copy-paste ke TTS (nol heading/nomor/markdown)
├── vo-short-clean.txt Full naskah bersih Short Form siap copy-paste ke TTS (nol heading/nomor/markdown)
├── thumb.json       Konfigurasi thumbnail 16:9 & cover 9:16
└── README.md        Catatan kredit & lisensi episode
```
