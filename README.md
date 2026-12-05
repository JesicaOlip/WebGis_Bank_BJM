# WebGIS Kantor Bank Banjarmasin

Pemetaan sebaran kantor bank (KCU/KCP/Unit) di 5 kecamatan Kota Banjarmasin.
Mata kuliah Geoinformatika. Dibuat dengan QGIS + Leaflet (qgis2web).

## Struktur
- `index.html`: halaman peta
- `js/peta.js`: layer & kontrol hasil ekspor qgis2web
- `js/features/`: fitur kustom, satu file per fitur
- `js/config.js`, `js/app.js`: pengaturan & inisialisasi
- `css/variables.css`, `css/style.css`: tampilan kustom
- `data/`: data GeoJSON hasil ekspor (jangan diedit manual)

## Aturan kerja
- Jangan edit file plugin di `js/` dan `css/` (leaflet, dll).
- Kode baru ditaruh di `js/features/` dan CSS kustom di `css/`.
- Kerja di branch masing-masing, jangan langsung ke `main`.
- Pull dulu sebelum mulai kerja.

## Pembagian tugas
(diisi nanti)