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

### Jesica
- [ ] #1 Beranda: `beranda.html`, `css/beranda.css`
- [ ] #2 Mode terang/gelap: `js/features/theme.js`, `css/dark-mode.css`
- [ ] #3 Identitas visual: `css/variables.css`, `css/style.css`
- [ ] #4 Tampilan HP: `css/style.css`
- [ ] #9 Legenda yang bisa dilipat: `js/features/legend.js`
- [ ] #11 Popup berbentuk kartu: `js/features/popup.js`, `css/popup.css`
- [ ] #12 Tombol "Buka di Google Maps": `js/features/popup.js`
- [ ] #13 Foto kantor di popup: `js/features/popup.js`, `js/config.js`, `assets/foto/`
- [ ] #14 Status Buka/Tutup: `js/features/popup.js`
- [ ] #20 Pilihan basemap: `js/features/basemap.js`
- [ ] #22 Tombol reset tampilan: `js/features/controls.js`
- [ ] #23 Layer awal lebih rapi: `js/config.js`
- [ ] #24 Zoom animasi satu kali tap: `js/features/zoom.js`

### Farissa
- [ ] #5 Sidebar daftar bank + pencarian: `js/features/sidebar.js`, `css/sidebar.css`
- [ ] #6 Filter (jenis bank, jenis kantor, kecamatan): `js/features/filter.js`, `css/sidebar.css`
- [ ] #7 Tombol cepat di bawah peta: `js/features/filter.js`, `css/sidebar.css`
- [ ] #8 Statistik ringkas: `js/features/sidebar.js`
- [ ] #10 Sorot kecamatan saat diklik: `js/features/kecamatan.js`
- [ ] #15 Bank terdekat dari lokasi saya: `js/features/nearest.js`, `css/analisis.css`
- [ ] #16 Rute ke bank (lanjutan): `js/features/nearest.js`
- [ ] #17 Cek jangkauan 2,5 km: `js/features/coverage.js`, `css/analisis.css`
- [ ] #18 Grafik per kecamatan: `js/features/chart.js`, `css/analisis.css`
- [ ] #19 Ranking kecamatan: `js/features/chart.js`
- [ ] #21 Cluster marker: `js/features/cluster.js`

### Aturan file bersama
| File | Pemilik | Aturan |
|---|---|---|
| `css/variables.css`, `css/style.css`, `js/config.js` | Jesica | Farissa tidak mengedit. CSS Farissa ada di `sidebar.css` dan `analisis.css` |
| `index.html` | Tidak ada | Daftar `<script>` dan `<link>` sudah lengkap, tidak diedit lagi |
| `js/app.js` | Tidak ada | Dikosongkan, tiap file fitur jalan sendiri saat dimuat |
| `js/peta.js`, `css/qgis2web.css`, `data/` | Tidak ada | Hasil ekspor, tidak diedit |

Elemen HTML baru (sidebar, tombol bawah, kotak grafik) dibuat lewat JavaScript di file fiturnya masing-masing, bukan ditambahkan ke `index.html`.
Warna di CSS memakai variabel dari `variables.css`, misalnya `var(--warna-latar)`, supaya mode gelap otomatis berlaku.

### Fungsi bersama (dibuat Jesica, dipanggil Farissa)
- `zoomKeBank(marker)`: terbang ke bank lalu buka popup (`js/features/zoom.js`)
- `resetTampilan()`: kembali ke tampilan awal Banjarmasin (`js/features/controls.js`)

Farissa memanggilnya dengan pengaman supaya tidak error sebelum fungsinya jadi:
```js
if (window.zoomKeBank) zoomKeBank(marker);
```

### Alur kerja
- Satu branch per kelompok fitur, misalnya `jesica/beranda` dan `farissa/filter-sidebar`.
- Pull `main` sebelum mulai dan sebelum membuka Pull Request.
- Pull Request kecil dan sering, jangan menumpuk banyak fitur dalam satu branch.