# PARAKBANK: Peta Kantor Bank Banjarmasin

Sistem Informasi Pemetaan Perbankan: **Sebaran Kantor Bank di Kota Banjarmasin**.

Project mata kuliah **Geoinformatika**, Program Studi Teknologi Informasi, Fakultas Teknik, Universitas Lambung Mangkurat (2026).

- **Dosen pengampu:** Erika Maulidya, S.Kom., M.Kom
- **Disusun oleh (Kelompok 4):** Farissa (NIM 2510817120016) dan Jesica Olivia Putri (NIM 2510817120018)

## Deskripsi

WebGIS ini memetakan **62 kantor bank umum** (KCU, KCP, dan Unit) di lima kecamatan Kota Banjarmasin (Utara, Tengah, Timur, Selatan, Barat). Inklusi keuangan belum tentu berarti akses perbankan yang merata, sehingga peta ini menunjukkan sebaran, kepadatan, dan jangkauan layanan kantor bank per kecamatan. Tujuannya membantu masyarakat menemukan kantor bank terdekat dan membantu melihat wilayah yang belum terlayani. Data diolah di QGIS (termasuk analisis jangkauan layanan 2,5 km), lalu dipublikasikan sebagai peta web interaktif.

## Fitur

- **Halaman Beranda** berisi ringkasan data, grafik distribusi kantor per kecamatan, peringkat kepadatan, dan profil tim.
- **Peta interaktif** dengan peta dasar OpenStreetMap atau citra satelit, mode terang dan gelap, serta rotasi peta dengan kompas penunjuk utara.
- Titik kantor bank dibedakan menurut kelompok **BUMN, Swasta, dan BPD**, dengan klaster titik saat peta di-zoom out.
- **Panel kiri** dengan tab **Peta** (nyalakan atau matikan layer), **Filter** (jenis bank, jenis kantor, kecamatan), dan **Daftar** (pencarian bank, kecamatan, atau alamat, dengan pengurutan).
- **Panel kanan** dengan tab **Info** (detail titik bank, info kecamatan, legenda), **Analisis**, dan **Grafik**.
- **Bank terdekat**: cari 5 kantor bank terdekat dari lokasi pengguna (GPS atau dipilih di peta), lengkap dengan rute jalan.
- **Cek jangkauan 2,5 km**: klik titik di peta untuk melihat apakah ada kantor bank dalam radius 2,5 km dan berapa jumlahnya.
- Layer tematik: kepadatan kantor per kecamatan, peta panas (heatmap), area jangkauan layanan, dan area di luar jangkauan.
- Popup informasi kantor bank dengan foto, jam operasional, dan tautan ke Google Maps.
- Animasi perpindahan halaman antara Beranda dan Peta.

## Struktur Repository

```
parakbank/
├── index.html          # Halaman Beranda (halaman pertama yang dibuka)
├── peta.html           # Halaman Peta (WebGIS, Leaflet)
├── css/                # Gaya halaman (variabel warna, beranda, panel, popup, mode gelap, dll.)
├── js/
│   ├── peta.js         # Logika peta hasil ekspor qgis2web
│   ├── config.js       # Pengaturan peta
│   ├── app.js
│   └── features/       # Fitur kustom (sidebar, filter, analisis, grafik, cluster, rotasi, transisi, dll.)
├── data/               # Data layer GeoJSON hasil ekspor qgis2web (bank, kecamatan, jangkauan, jalan, sungai)
├── images/             # Foto dan gambar halaman Beranda
├── markers/            # Ikon titik bank (BUMN, Swasta, BPD)
├── legend/             # Gambar legenda layer
└── webfonts/           # Font ikon (Font Awesome)
```

## Data

Layer yang digunakan dalam peta:

| Layer | Keterangan |
|---|---|
| Bank BUMN, Bank Swasta, Bank BPD | Titik 62 kantor bank menurut kelompok bank |
| Wilayah Kecamatan, Batas Kecamatan | Poligon dan garis batas lima kecamatan |
| Jumlah Kantor per Kecamatan | Jumlah KCU, KCP, dan Unit per kecamatan |
| Kepadatan Kantor per Kecamatan | Jumlah kantor per km² |
| Peta Panas Kantor Bank | Heatmap kepadatan titik kantor bank |
| Jangkauan Bank 2,5 km | Area layanan radius 2,5 km di sekitar tiap kantor |
| Area di Luar Jangkauan | Wilayah yang tidak masuk radius 2,5 km |
| Jalan, Sungai | Pendukung konteks wilayah |

Jumlah kantor bank per kecamatan:

| Kecamatan | KCU | KCP | Unit | Total | Kantor per km² |
|---|---|---|---|---|---|
| Banjarmasin Tengah | 20 | 9 | 3 | 32 | 4,80 |
| Banjarmasin Timur | 3 | 6 | 2 | 11 | 0,65 |
| Banjarmasin Utara | 0 | 7 | 3 | 10 | 0,43 |
| Banjarmasin Barat | 1 | 0 | 5 | 6 | 0,46 |
| Banjarmasin Selatan | 0 | 0 | 3 | 3 | 0,08 |
| **Total** | **24** | **22** | **16** | **62** | |

**Sumber data:** Google Maps (lokasi kantor bank), diverifikasi dengan situs resmi bank dan OJK; Badan Pusat Statistik (batas wilayah kecamatan); OpenStreetMap (jalan, sungai, dan peta dasar).

**Catatan:** data bersifat statis. Alamat, jam operasional, dan lokasi kantor bisa berubah sewaktu-waktu, jadi sebaiknya hubungi bank terlebih dahulu sebelum berkunjung.

## Pengolahan Data

Seluruh pengolahan spasial dilakukan di QGIS, lalu peta dikembangkan lebih lanjut dengan kode kustom. Alurnya:

1. **Pengumpulan data:** titik kantor bank beserta nama, jenis bank (BUMN, Swasta, BPD), jenis kantor (KCU, KCP, Unit), alamat, kecamatan, dan koordinat.
2. **Pengolahan spasial (QGIS):** membuat layer titik, menghitung jumlah dan kepadatan kantor per kecamatan, membuat area jangkauan radius 2,5 km di sekitar tiap kantor, menentukan area di luar jangkauan, dan membuat peta panas.
3. **Simbologi:** mengatur warna dan ikon titik menurut kelompok bank, serta warna poligon kecamatan berdasarkan jumlah dan kepadatan kantor.
4. **Ekspor:** mengekspor peta dengan plugin **qgis2web** menjadi proyek Leaflet.
5. **Pengembangan web:** menambahkan halaman Beranda, panel kiri dan kanan, filter, pencarian, analisis bank terdekat dan jangkauan, grafik, rotasi peta, serta mode terang dan gelap dengan HTML, CSS, dan JavaScript di Visual Studio Code.
6. **Publikasi:** mengunggah proyek dan menayangkannya sebagai situs statis di Vercel.
