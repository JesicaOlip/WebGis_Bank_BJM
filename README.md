# 🏦 PARAK BANK

**Peta dan Analisis Spasial Sebaran Kantor Bank di Kota Banjarmasin**

WebGIS untuk mengenali pola persebaran, kepadatan, dan jangkauan potensial layanan perbankan.

🌐 **Akses website:** [parakbank.github.io](https://parakbank.github.io/)

---

## 📍 Latar Belakang

Keberadaan kantor bank di suatu kota belum tentu mencerminkan pemerataan akses layanan perbankan. Konsentrasi kantor bank pada wilayah tertentu berpotensi menimbulkan perbedaan akses antarkecamatan.

PARAK BANK dikembangkan sebagai proyek akhir mata kuliah Geoinformatika untuk menyajikan informasi spasial mengenai lokasi, distribusi, kepadatan, dan jangkauan potensial kantor bank di Kota Banjarmasin. Sistem ini juga membantu pengguna mencari kantor bank terdekat melalui peta interaktif.

## 📊 Cakupan Data

| Indikator | Cakupan |
| --- | ---: |
| Kantor bank | 62 |
| Kecamatan | 5 |
| Kelompok bank | 3 (BUMN, Swasta, BPD) |
| Jenis kantor | KCU, KCP, Unit |
| Radius analisis buffer | 2,5 km |

### Distribusi kantor bank

| Kecamatan | KCU | KCP | Unit | Total | Kantor/km² |
| --- | ---: | ---: | ---: | ---: | ---: |
| Banjarmasin Tengah | 20 | 9 | 3 | 32 | 4,80 |
| Banjarmasin Timur | 3 | 6 | 2 | 11 | 0,65 |
| Banjarmasin Utara | 0 | 7 | 3 | 10 | 0,43 |
| Banjarmasin Barat | 1 | 0 | 5 | 6 | 0,46 |
| Banjarmasin Selatan | 0 | 0 | 3 | 3 | 0,08 |
| **Total** | **24** | **22** | **16** | **62** | — |

### Sumber data

- Google Maps: lokasi kantor bank, dengan verifikasi melalui situs resmi bank dan OJK.
- Badan Pusat Statistik (BPS): data batas wilayah kecamatan.
- OpenStreetMap: jaringan jalan, sungai, dan peta dasar.

## 🧭 Eksplorasi WebGIS

| Fitur | Fungsi |
| --- | --- |
| Beranda | Ringkasan data, grafik distribusi, peringkat kepadatan, dan profil tim. |
| Peta interaktif | Peta dasar jalan atau satelit, rotasi, kompas, serta mode terang dan gelap. |
| Layer control | Mengatur visibilitas layer tematik dan titik kantor bank. |
| Filter dan pencarian | Menelusuri bank berdasarkan nama, alamat, kecamatan, kelompok bank, dan jenis kantor. |
| Marker dan klaster | Membedakan kelompok bank serta mengelompokkan titik pada skala peta tertentu. |
| Informasi kantor | Menampilkan detail lokasi, foto, jam operasional, dan tautan Google Maps. |
| Bank terdekat | Menampilkan lima kantor bank terdekat berdasarkan GPS atau titik pilihan, beserta rute jalan. |
| Cek jangkauan | Memeriksa keberadaan dan jumlah kantor bank dalam radius 2,5 km dari titik pilihan. |
| Panel analisis dan grafik | Menampilkan informasi kecamatan, legenda, hasil analisis, dan grafik. |

## 🗺️ Analisis Spasial

- **Distribusi:** mengidentifikasi jumlah dan pola persebaran kantor bank per kecamatan.
- **Kepadatan:** menghitung jumlah kantor bank per kilometer persegi.
- **Buffer:** memetakan jangkauan potensial radius 2,5 km dan wilayah di luar jangkauan tersebut.
- **Heatmap:** memvisualisasikan konsentrasi titik kantor bank.

Layer pendukung meliputi batas dan wilayah kecamatan, titik bank menurut kelompok, jumlah dan kepadatan kantor, jaringan jalan, serta sungai.

## 💡 Temuan Utama

Sebanyak **51,61% (32 dari 62 kantor bank)** terkonsentrasi di Kecamatan Banjarmasin Tengah, dengan kepadatan 4,80 kantor/km². Sebaliknya, Banjarmasin Selatan memiliki tiga kantor bank dengan kepadatan 0,08 kantor/km².

Temuan tersebut menunjukkan adanya perbedaan distribusi spasial kantor bank antarkecamatan. Analisis buffer dan heatmap melengkapi informasi tersebut dengan gambaran cakupan potensial dan konsentrasi layanan.

## ⚙️ Proses Pengembangan

1. **Inventarisasi data** — Mengumpulkan koordinat, nama, alamat, kelompok bank, jenis kantor, dan kecamatan.
2. **Pengolahan QGIS** — Membentuk layer spasial, menghitung distribusi dan kepadatan, serta melakukan analisis buffer dan heatmap.
3. **Kartografi** — Mengatur simbologi, klasifikasi, dan visualisasi peta tematik.
4. **Ekspor peta** — Menggunakan plugin qgis2web untuk menghasilkan peta berbasis Leaflet.
5. **Pengembangan antarmuka** — Menambahkan beranda, panel, filter, grafik, pencarian, analisis interaktif, serta animasi transisi halaman.
6. **Publikasi** — Menyediakan akses WebGIS melalui GitHub Pages.

## 🛠️ Teknologi

| Teknologi | Penggunaan |
| --- | --- |
| QGIS & qgis2web | Pengolahan data spasial dan ekspor peta |
| Leaflet.js | Visualisasi peta interaktif |
| HTML, CSS, JavaScript | Pengembangan antarmuka dan fitur web |
| GeoJSON | Representasi data spasial |
| OpenStreetMap | Peta dasar dan konteks wilayah |
| Visual Studio Code | Pengembangan kode |
| GitHub Pages | Publikasi website |

## 📁 Struktur Repository

```text
parakbank/
├── index.html       # Halaman beranda
├── peta.html        # Halaman peta interaktif
├── css/             # Gaya dan tampilan antarmuka
├── js/
│   ├── peta.js      # Logika peta hasil ekspor qgis2web
│   ├── config.js    # Konfigurasi peta
│   ├── app.js      # Logika aplikasi
│   └── features/   # Modul fitur interaktif
├── data/            # Data layer spasial
├── images/          # Aset gambar website
├── markers/         # Ikon titik kantor bank
├── legend/          # Aset legenda
└── webfonts/        # Font ikon
```

## ▶️ Cara Menggunakan

Buka [website PARAK BANK](https://parakbank.github.io/), masuk ke halaman peta, kemudian pilih layer, filter, atau fitur analisis sesuai kebutuhan.

Untuk menjalankan proyek secara lokal, unduh repository, buka folder proyek di Visual Studio Code, lalu jalankan `index.html` menggunakan server lokal seperti Live Server.


## 🎓 Tim Pengembang

**Kelompok 4 — Geoinformatika (2026)**

- Farissa
- Jesica Olivia Putri

**Dosen pengampu:** Erika Maulidya, S.Kom., M.Kom.

Program Studi Teknologi Informasi · Fakultas Teknik · Universitas Lambung Mangkurat

---

*PARAK BANK 