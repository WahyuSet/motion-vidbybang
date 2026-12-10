# Baseplate Peta Sejarah Jejakala (`studio/assets/maps/`)

Koleksi peta kartografi gelap bertekstur relief topografi & garis *rhumb* (bebas teks, rasio 16:9, palet Midnight Archival) yang siap dipakai ulang sebagai latar `.map-box.is-archival` di layout `07 · map-tactical`:

| Berkas | Cakupan Wilayah | Label Kredit Wajib |
|---|---|---|
| `nusantara-archival.jpg` | Nusantara, Selat Malaka, Sumatra, Jawa, Kalimantan, Sulawesi, Maluku, Papua | `ILUSTRASI KARTOGRAFI` |
| `eropa-mediterania-archival.jpg` | Eropa Barat/Tengah/Timur, Italia, Balkan, Laut Mediterania, Anatolia, Afrika Utara | `ILUSTRASI KARTOGRAFI` |
| `dunia-archival.jpg` | Peta Dunia penuh (lintas benua, ekspedisi global, rute pelayaran/geopolitik) | `ILUSTRASI KARTOGRAFI` |

## Cara Pakai di Episode (`projects/<slug>/long/` atau `short/`)
1. Pasang di dalam `.map-box.is-archival` memakai jalur relatif `../../../studio/assets/maps/<nama-peta>.jpg` pada `<img class="map-plate">`.
2. Bila memakai foto peta sejarah asli Public Domain (Wikimedia Commons / David Rumsey), tambahkan kelas `.is-duotone` pada `<img class="map-plate is-duotone">` agar warna kertas kunonya otomatis menyatu dengan palet Midnight Archival, lalu cantumkan kredit sumber aslinya.
3. Tumpuk `<svg class="map-overlay">` untuk jalur rute (`kit.mapRoute(..., { headSel })`), zona konflik berdenyut, dan pin lokasi, plus `<div class="map-compass">` dari `SvgKit.compassSvg()`.
