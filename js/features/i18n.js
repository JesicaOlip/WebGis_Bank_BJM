// ===== Tombol bahasa EN | ID (dipakai di index.html dan beranda.html, muat PALING AKHIR) =====
(function () {
    var KUNCI = 'bahasa-webgis';
    var bahasa = 'id';
    try { bahasa = localStorage.getItem(KUNCI) || 'id'; } catch (e) {}
    if (bahasa !== 'en') bahasa = 'id';
    document.documentElement.lang = bahasa;

    // ----- Tombol -----
    var gaya = document.createElement('style');
    gaya.textContent = '.pilih-bahasa{display:inline-flex;align-items:center}'
        + '.pilih-bahasa button{background:none;border:0;padding:6px;cursor:pointer;font:600 13px var(--font-isi);color:var(--warna-teks-redup)}'
        + '.pilih-bahasa button[aria-pressed="true"]{color:var(--warna-utama);font-weight:700;text-decoration:underline;text-underline-offset:5px}'
        + 'html[lang="id"] .leaflet-control-layers-expanded .leaflet-control-layers-list::before{content:"Lapisan Peta"}'
        + 'html[lang="en"] .leaflet-control-layers-expanded .leaflet-control-layers-list::before{content:"Map Layers"}';
    document.head.appendChild(gaya);

    var pilih = document.createElement('div');
    pilih.className = 'pilih-bahasa';
    ['en', 'id'].forEach(function (kode) {
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = kode.toUpperCase();
        b.title = bahasa === 'en'
            ? (kode === 'en' ? 'English' : 'Indonesian')
            : (kode === 'en' ? 'Bahasa Inggris' : 'Bahasa Indonesia');
        b.setAttribute('aria-label', b.title);
        b.setAttribute('aria-pressed', String(kode === bahasa));
        b.addEventListener('click', function () {
            try { localStorage.setItem(KUNCI, kode); } catch (e) {}
            location.reload();
        });
        pilih.appendChild(b);
    });
    var tempat = document.querySelector('.nav-peta-alat') || document.querySelector('.nav-menu');
    if (tempat) tempat.appendChild(pilih);

    // ----- Kamus: 'teks Indonesia persis': 'English' -----
    var KAMUS = {
        // Navbar dan panel kiri
        'Lokasi Saya': 'My Location', 'Beranda': 'Home', 'Tampilkan lokasi saya': 'Show my location', 'Kembali ke tampilan awal': 'Back to the default view',
        'Ganti ke mode gelap': 'Switch to dark mode', 'Ganti ke mode terang': 'Switch to light mode', 'PARAKBANK, ke beranda': 'PARAKBANK, go to home',
        'Kantor Bank': 'Bank Offices', 'Kota Banjarmasin': 'Banjarmasin City', 'Kantor': 'Offices', 'Kecamatan': 'District', 'Merek bank': 'Bank brands',
        'Jenis bank': 'Bank type', 'Jenis Bank': 'Bank Type', 'Jenis kantor': 'Office type', 'Jenis Kantor': 'Office Type', 'Swasta': 'Private',
        'BUMN': 'State-owned', 'BPD': 'Regional', 'Daftar': 'List', 'Peta': 'Map', 'Urut: Nama': 'Sort: Name', 'Urut: Kecamatan': 'Sort: District',
        'Urut: Jenis kantor': 'Sort: Office type', 'Urutkan daftar': 'Sort the list', 'Cari bank, kecamatan, atau alamat…': 'Search bank, district, or address…',
        'Cari kantor bank': 'Search bank offices', 'Hapus pencarian': 'Clear search', 'Tidak ada kantor yang cocok.': 'No matching offices.',
        'Panel kantor bank': 'Bank office panel', 'Sembunyikan panel': 'Hide panel', 'Statistik ringkas': 'Quick statistics', 'Bagian panel': 'Panel sections',
        // Lapisan peta, legenda, peta dasar
        'Lapisan peta': 'Map layers', 'Atur ulang': 'Reset', 'Nyalakan atau matikan lapisan di peta.': 'Turn map layers on or off.',
        'Kantor bank': 'Bank offices', 'Wilayah kecamatan': 'District areas', 'Wilayah Kecamatan': 'District Areas', 'Wilayah kecamatan (warna)': 'District areas (colored)',
        'Batas kecamatan': 'District boundaries', 'Batas Kecamatan': 'District Boundaries', 'Jumlah kantor per kecamatan': 'Offices per district',
        'Jumlah Kantor per Kecamatan': 'Offices per District', 'Kepadatan kantor per kecamatan': 'Office density per district',
        'Kepadatan Kantor per Kecamatan': 'Office Density per District', 'Jangkauan layanan': 'Service coverage', 'Jangkauan bank (2,5 km)': 'Bank coverage (2.5 km)',
        'Jangkauan Bank (2,5 km)': 'Bank Coverage (2.5 km)', 'Area di luar jangkauan': 'Areas outside coverage', 'Area di Luar Jangkauan': 'Areas outside Coverage',
        'Peta panas (heatmap)': 'Heatmap', 'Peta Panas (Heatmap)': 'Heatmap', 'Jalan dan sungai': 'Roads and rivers', 'Jalan': 'Roads', 'Sungai': 'Rivers',
        'Peta dasar': 'Basemap', 'Peta Dasar': 'Basemap', 'Pilih peta dasar': 'Choose a basemap', 'Terang': 'Light', 'Gelap': 'Dark',
        'Peta Jalan (OSM)': 'Street Map (OSM)', 'Satelit': 'Satellite', 'Polos (tanpa peta dasar)': 'Plain (no basemap)', 'Bank BUMN': 'State-owned Banks',
        'Bank Swasta': 'Private Banks', 'Bank BPD': 'Regional Banks', 'Legenda': 'Legend', 'Legenda peta': 'Map legend', 'Tidak ada layer aktif': 'No active layers',
        'Kantor Cabang Utama': 'Main Branch Office', 'Kantor Cabang Pembantu': 'Sub-Branch Office', 'Unit / Kantor Kas': 'Unit / Cash Office',
        'Putar ke kiri': 'Rotate left', 'Putar ke kanan': 'Rotate right', 'Arahkan ke utara': 'Face north',
        // Filter dan tombol cepat
        'Saring kantor': 'Filter offices', 'Reset filter': 'Reset filters', 'Hapus filter': 'Clear filters',
        'Pilihan memengaruhi peta, daftar, statistik, dan grafik sekaligus.': 'Choices apply to the map, list, statistics, and charts together.',
        'Menampilkan': 'Showing', 'Lihat daftar kantor': 'View office list', 'Semua': 'All', 'Terdekat': 'Nearest', 'Cek 2,5 km': 'Check 2.5 km',
        'Reset Peta': 'Reset Map', 'Tombol cepat': 'Quick buttons', 'Buka / tutup panel daftar bank': 'Open / close the bank list',
        'Buka / tutup panel informasi': 'Open / close the information panel', 'Tampilkan semua jenis bank': 'Show all bank types',
        'Hanya bank BUMN': 'State-owned banks only', 'Hanya bank Swasta': 'Private banks only', 'Hanya bank BPD': 'Regional banks only',
        'Cari bank terdekat dari lokasi saya': 'Find the nearest bank from my location', 'Bank terdekat dari lokasi saya': 'Banks nearest to my location', 'Cek jangkauan 2,5 km: klik titik di peta': 'Check 2.5 km coverage: click a point on the map',
        'Gabungkan titik yang berdekatan (cluster)': 'Group nearby points (cluster)', 'Cluster marker aktif': 'Marker clustering on', 'Cluster marker dimatikan': 'Marker clustering off',
        'Kembali ke tampilan awal Banjarmasin dan hapus filter / pencarian': 'Return to the default view and clear filters / search',
        'Kembali ke tampilan awal dan hapus filter': 'Return to the default view and clear filters',
        'Buka / tutup panel kantor bank': 'Open / close the bank office panel',
        'Tidak ada kantor yang cocok dengan filter ini.': 'No offices match this filter.',
        // Panel informasi
        'Informasi': 'Information', 'Info, analisis, dan grafik': 'Info, analysis, and charts', 'Analisis': 'Analysis', 'Grafik': 'Charts',
        'Panel informasi': 'Information panel', 'Sembunyikan panel informasi': 'Hide information panel', 'Bagian panel informasi': 'Information panel sections',
        'Info titik bank': 'Bank point info', 'Klik titik bank di peta atau pilih dari daftar untuk melihat detailnya.': 'Click a bank on the map or pick one from the list to see its details.',
        'Info kecamatan': 'District info', 'Pilih titik bank, atau klik area kecamatan di peta.': 'Pick a bank, or click a district on the map.',
        'Alamat': 'Address', 'Jam Operasional': 'Opening Hours', 'Buka': 'Open', 'Tutup': 'Closed', 'Buka di Google Maps ↗': 'Open in Google Maps ↗',
        'Tutup info titik bank': 'Close bank info', 'Tutup sorotan kecamatan': 'Clear district highlight', 'Total kantor': 'Total offices', 'Total Kantor': 'Total Offices',
        'Jenis bank di kecamatan ini': 'Bank types in this district', 'Sorot di peta': 'Highlight on map', 'Hapus sorotan': 'Clear highlight',
        'Lihat kantor di sini': 'View offices here', 'Persentase': 'Percentage', 'Luas': 'Area', 'Kepadatan': 'Density',
        // Analisis: bank terdekat dan cek jangkauan
        'Cari 5 kantor bank terdekat dari posisimu. Kalau GPS tidak tersedia, tandai lokasimu langsung di peta.': 'Find the 5 bank offices nearest to you. If GPS is unavailable, mark your location on the map.',
        'Gunakan lokasi saya': 'Use my location', 'Pilih di peta': 'Pick on map', 'Hapus': 'Clear', 'Batal': 'Cancel', 'Cek jangkauan 2,5 km': 'Check 2.5 km coverage',
        'Klik sembarang titik di peta untuk melihat apakah ada kantor bank dalam radius 2,5 km, dan berapa jumlahnya.': 'Click any point on the map to see whether there are bank offices within 2.5 km, and how many.',
        'Pilih titik di peta': 'Pick a point on the map', 'Tampilkan area jangkauan semua bank': 'Show all bank coverage areas', 'Sembunyikan area jangkauan semua bank': 'Hide all bank coverage areas',
        'Terjangkau': 'Covered', 'Belum terjangkau': 'Not covered',
        'Titik ini di luar Kota Banjarmasin. Hasil hanya menghitung kantor di dalam kota.': 'This point is outside Banjarmasin. Only offices inside the city are counted.',
        'Klik titik yang ingin dicek · klik lagi untuk memindahkan': 'Click the point to check · click again to move it',
        'Titik yang dicek (geser untuk memindahkan)': 'Checked point (drag to move)', 'Lokasimu (geser untuk memindahkan)': 'Your location (drag to move)',
        'Klik lokasimu di peta': 'Click your location on the map', 'Klik titik di peta': 'Click a point on the map', 'Lihat di peta': 'Show on map', 'Pakai semua kantor': 'Use all offices',
        'Titik yang kamu pilih': 'Your selected point', 'Di luar batas Kota Banjarmasin': 'Outside Banjarmasin City limits',
        'Rute ke sini': 'Route here',
        'Tidak ada kantor yang tampil. Hapus filter untuk mengecek jangkauan.': 'No offices are currently shown. Clear the filters to check coverage.',
        'Browser ini tidak mendukung GPS. Pakai “Pilih di peta”.': 'This browser does not support GPS. Use “Pick on map”.',
        'Izin lokasi ditolak. Aktifkan izin lokasi untuk situs ini di browser, atau pakai “Pilih di peta”.': 'Location permission denied. Allow it in your browser, or use “Pick on map”.',
        'Lokasi tidak bisa didapat. Pakai “Pilih di peta”.': 'Could not get your location. Use “Pick on map”.',
        'Mencari lokasi terlalu lama. Coba lagi, atau pakai “Pilih di peta”.': 'Locating took too long. Try again, or use “Pick on map”.',
        'Lokasi ini di luar Kota Banjarmasin; jarak tetap dihitung ke kantor di kota.': 'This location is outside Banjarmasin; distances are still measured to offices in the city.',
        'Kantor bank terdekat · via jalan': 'Nearest bank office · via road',
        'Mencari kantor terdekat…': 'Finding the nearest office…',
        'Mencari lokasi…': 'Locating…',
        'jarak lurus': 'straight-line distance', 'garis lurus': 'straight line', 'via jalan': 'via road',
        'SWASTA': 'Private',
        'Rute jalan belum bisa dimuat': 'Road route could not be loaded', 'Coba lagi': 'Try again', 'jarak lewat jalan': 'road distance', 'naik kendaraan': 'by vehicle', 'Hapus rute': 'Remove route',
        // Grafik
        'Kantor per kecamatan': 'Offices per district', 'Per jenis bank': 'By bank type', 'Per jenis kantor': 'By office type', 'Klik batang untuk menyorot kecamatan di peta.': 'Click a bar to highlight the district on the map.',
        'Ranking kecamatan': 'District ranking', 'Jumlah kantor': 'Office count', 'kantor': 'offices', 'kantor/km²': 'offices/km²', 'Tertinggi:': 'Highest:', '· Terendah:': '· Lowest:',
        'Kepadatan = jumlah kantor per km² luas kecamatan.': 'Density = number of offices per km² of district area.',
        'Grafik tidak bisa dimuat karena Chart.js belum termuat (perlu internet). Ranking di bawah tetap berfungsi.': 'The chart could not load because Chart.js needs internet. The ranking below still works.',
        // Beranda
        'Sekilas Data': 'Data at a Glance', 'Kenali Kami': 'About Us', 'Masuk ke Peta': 'Open the Map', 'Masuk ke Peta →': 'Open the Map →', 'Buka menu': 'Open menu',
        'WebGIS Interaktif · Kota Banjarmasin': 'Interactive WebGIS · Banjarmasin City', 'Peta Sebaran': 'Distribution Map of', 'di Banjarmasin': 'in Banjarmasin',
        'Jelajahi kota, temukan kantor bank di sekitarmu': 'Explore the city, find the bank offices around you', 'Jelajahi kota, temukan kantor bank di sekitarmu.': 'Explore the city, find the bank offices around you.',
        'Mulai Menjelajah →': 'Start Exploring →', 'Intip Sekilas Data': 'Peek at the Data', 'Cakupan Data': 'Data Coverage', 'Akses perbankan Banjarmasin dalam angka': 'Banking access in Banjarmasin, in numbers',
        'Titik kantor bank, batas kecamatan, hingga zona jangkauan 2,5 km diolah dari data geospasial Kota Banjarmasin.': 'Bank office points, district boundaries, and 2.5 km coverage zones, processed from Banjarmasin geospatial data.',
        'Total Kantor Bank': 'Total Bank Offices', 'KCU, KCP, dan Unit': 'KCU, KCP, and Unit', 'Utara, Timur, Selatan, Barat, Tengah': 'Banjarmasin Utara, Banjarmasin Timur, Banjarmasin Selatan, Banjarmasin Barat, and Banjarmasin Tengah',
        'Kelompok Bank': 'Bank Groups', 'BUMN, Swasta, dan BPD': 'State-owned, Private, and Regional', 'Radius Jangkauan': 'Coverage Radius', 'Dihitung dari tiap kantor bank': 'Measured from each bank office',
        'Distribusi per Kecamatan': 'Distribution by District', 'Jumlah kantor bank menurut jenis kantor': 'Bank offices by office type', 'Kecamatan Terpadat': 'Densest Districts',
        'Kecamatan dengan kantor bank per km² tertinggi': 'Districts with the most bank offices per km²', 'Yang Bisa Kamu Jelajahi': 'What You Can Explore', 'Sebaran Kantor Bank': 'Bank Office Distribution',
        'Titik kantor bank dibedakan menurut kelompok: BUMN, Swasta, dan BPD.': 'Bank office points are grouped as State-owned, Private, and Regional.', 'Kepadatan per Kecamatan': 'Density by District',
        'Bandingkan jumlah dan kepadatan kantor bank di tiap kecamatan.': 'Compare the number and density of bank offices in each district.', 'Jangkauan 2,5 km': '2.5 km Coverage',
        'Lihat area yang terlayani oleh kantor bank dalam radius 2,5 km.': 'See the areas served by a bank office within a 2.5 km radius.', 'Di balik PARAKBANK': 'Behind PARAKBANK',
        'Proyek WebGIS yang memotret sebaran kantor bank di Kota Banjarmasin.': 'A WebGIS project that maps the distribution of bank offices in Banjarmasin.', 'Tentang Proyek': 'About the Project',
        'WebGIS ini memetakan kantor bank umum (KCU, KCP, dan Unit) di lima kecamatan Kota Banjarmasin: Utara, Timur, Selatan, Barat, dan Tengah. Inklusi keuangan belum tentu berarti akses perbankan yang merata, sehingga peta ini menunjukkan sebaran, kepadatan, dan jangkauan layanan kantor bank per kecamatan.': 'This WebGIS maps commercial bank offices (KCU, KCP, and Unit) in Banjarmasin’s five districts: Banjarmasin Utara, Banjarmasin Timur, Banjarmasin Selatan, Banjarmasin Barat, and Banjarmasin Tengah. Financial inclusion does not necessarily mean equal access to banking, so this map shows the distribution, density, and service coverage of bank offices by district.',
        'Proyek ini dibuat sebagai tugas mata kuliah Geoinformatika.': 'This project was made as a Geoinformatics course assignment.', 'Geoinformatika · Kelompok 4': 'Geoinformatics · Group 4',
        'Tim': 'Team', 'Mata Kuliah': 'Course', 'Geoinformatika': 'Geoinformatics', 'Dosen Pengampu': 'Lecturer', 'Sumber Data & Kredit': 'Data Sources & Credits', 'Lokasi kantor bank': 'Bank office locations',
        'Google Maps, diverifikasi dengan situs resmi bank dan OJK.': 'Google Maps, verified against official bank and OJK websites.', 'Batas wilayah kecamatan': 'District boundaries',
        'Badan Pusat Statistik (BPS).': 'Statistics Indonesia (BPS).', 'Jalan, sungai, dan peta dasar': 'Roads, rivers, and basemap', 'Perangkat': 'Tools', 'Dibuat dengan QGIS dan Leaflet.': 'Built with QGIS and Leaflet.',
        'Siap menjelajahi peta?': 'Ready to explore the map?', 'Temukan kantor bank terdekat, bandingkan kepadatannya per kecamatan, dan lihat jangkauan layanannya langsung di peta interaktif.': 'Find the nearest bank office, compare density by district, and see service coverage right on the interactive map.',
        'Navigasi': 'Navigation', 'Proyek': 'Project', 'Navigasi footer': 'Footer navigation', 'Kembali ke atas': 'Back to top', '© 2026 PARAKBANK · WebGIS Kantor Bank Kota Banjarmasin': '© 2026 PARAKBANK · Banjarmasin Bank Office WebGIS',
        'Peta dasar © OpenStreetMap contributors': 'Basemap © OpenStreetMap contributors', 'Foto kantor bank': 'Bank office photo', 'Foto sebelumnya': 'Previous photo', 'Foto berikutnya': 'Next photo',
        'Peta Jalan': 'Street map', 'Citra Satelit': 'Satellite imagery', 'Polos': 'Plain background',
        'Layer Peta': 'Map Layers',
        'Info, sekitar, dan grafik': 'Info, nearby, and charts', 'Sekitarku': 'Nearby',
        'Reset peta': 'Reset map', 'Cari alamat': 'Search an address',
        'Data belum dapat dimuat.': 'Data could not be loaded.',
        'Peta dasar belum tersambung. Cek basemap.js.': 'The basemap is unavailable. Check the basemap configuration.',
        'Tidak ada kantor yang tampil. Hapus filter untuk mencari lagi.': 'No offices are currently shown. Clear the filters to search again.',
        'Tampilan titik': 'Point display',
        'Matriks titik distribusi kantor bank menurut kecamatan dan jenis kantor': 'Bank office distribution by district and office type',
        'Perbandingan kepadatan kantor bank per kecamatan': 'Bank office density by district',
        'PARAKBANK: peta sebaran kantor bank di Kota Banjarmasin. Jelajahi kota, temukan kantor bank di sekitarmu.': 'PARAKBANK: a map of bank offices across Banjarmasin City. Explore the city and find nearby bank offices.',
        'Pas de résultats': 'No results', 'Feedback': 'Feedback'
    };

    // Teks bawaan sejumlah kontrol pihak ketiga saat bahasa Indonesia dipilih.
    var KAMUS_ID = {
        'Search an address': 'Cari alamat',
        'Layers': 'Lapisan',
        'A JS library for interactive maps': 'Pustaka JavaScript untuk peta interaktif',
        'Close popup': 'Tutup pop-up',
        'Pas de résultats': 'Tidak ada hasil',
        'Feedback': 'Kirim masukan',
        'Zoom in': 'Perbesar',
        'Zoom out': 'Perkecil',
        'Show me where I am': 'Tampilkan lokasi saya',
        'Measure': 'Ukur',
        'Measure distances and areas': 'Ukur jarak dan luas',
        'Create a new measurement': 'Mulai pengukuran baru',
        'Start creating a measurement by adding points to the map': 'Tambahkan titik pada peta untuk mulai mengukur',
        'Finish measurement': 'Selesaikan pengukuran',
        'Last point': 'Titik terakhir',
        'Area': 'Luas',
        'Perimeter': 'Keliling',
        'Point location': 'Lokasi titik',
        'Area measurement': 'Pengukuran luas',
        'Linear measurement': 'Pengukuran garis',
        'Path distance': 'Jarak lintasan',
        'Center on this area': 'Pusatkan pada area ini',
        'Center on this line': 'Pusatkan pada garis ini',
        'Center on this location': 'Pusatkan pada lokasi ini',
        'Cancel': 'Batal',
        'Delete': 'Hapus',
        'Acres': 'Acre',
        'Feet': 'Kaki',
        'Kilometers': 'Kilometer',
        'Hectares': 'Hektare',
        'Meters': 'Meter',
        'Miles': 'Mil',
        'Sq Feet': 'Kaki persegi',
        'Sq Meters': 'Meter persegi',
        'Sq Miles': 'Mil persegi',
        'Base layers': 'Peta dasar',
        'Overlays': 'Lapisan tambahan',
        'Close': 'Tutup',
        'Marker': 'Penanda',
        'Tidak ada layer aktif': 'Tidak ada lapisan aktif',
        'carousel': 'galeri foto'
    };

    // ----- Pola untuk kalimat yang berisi angka atau nama -----
    var HARI = { Senin: 'Monday', Selasa: 'Tuesday', Rabu: 'Wednesday', Kamis: 'Thursday', Jumat: 'Friday', Sabtu: 'Saturday', Minggu: 'Sunday', besok: 'tomorrow' };
    var SINGKAT = { Sen: 'Mon', Sel: 'Tue', Rab: 'Wed', Kam: 'Thu', Jum: 'Fri', Sab: 'Sat', Min: 'Sun', tutup: 'closed' };
    var POLA = [
        [/^-?\d+,\d+( ?(%|m|km|km²))?$/, '$&'],
        [/^(\d+) kantor bank dalam radius 2,5 km$/, '$1 bank offices within 2.5 km'],
        [/^(\d+) kantor bank dalam radius (.+)$/, '$1 bank offices within a radius of $2'],
        [/^(\d+) kantor bank$/, '$1 bank offices'],
        [/^(\d+) kantor$/, '$1 offices'],
        [/^(Banjarmasin \S+) (\d+) kantor$/, '$1: $2 offices'],
        [/^dari (\d+) kantor$/, 'of $1 offices'],
        [/^Menampilkan (\d+) dari (\d+) kantor$/, 'Showing $1 of $2 offices'],
        [/^(\d+) kantor cocok dengan (.+)$/, '$1 offices match $2'],
        [/^dari total (\d+)$/, 'of $1 in total'],
        [/^Luas (.+)$/, 'Area $1'],
        [/^luas (.+)$/, 'area $1'],
        [/^(.+) kantor\/km²$/, '$1 offices/km²'],
        [/^peringkat (\d+) dari (\d+)$/, 'rank $1 of $2'],
        [/^Sorot Kecamatan (.+) di peta$/, 'Highlight $1 District on the map'],
        [/^Kec(?:amatan|\.) (.+)$/, '$1 District'],
        [/^Rendah (\(.+\))$/, 'Low $1'], [/^Sedang (\(.+\))$/, 'Medium $1'],
        [/^Tinggi (\(.+\))$/, 'High $1'], [/^Sangat Tinggi (\(.+\))$/, 'Very high $1'],
        [/^(.+) \((\d+) kantor\)$/, '$1 ($2 offices)'],
        [/^(.+): (\d+) kantor$/, '$1: $2 offices'],
        [/^Filter: (.+)$/, function (_, isi) { return 'Filter: ' + isi.split(', ').map(satu).join(', '); }],
        [/^Kantor terdekat (.+) \((.+) di luar radius\)$/, 'Nearest office $1 ($2 beyond the radius)'],
        [/^Dihitung dari semua (\d+) kantor\. Jarak garis lurus\.$/, 'Based on all $1 offices. Straight-line distance.'],
        [/^Dihitung dari (\d+) kantor yang tampil \(filter aktif\)\. Jarak garis lurus\.$/, 'Based on the $1 visible offices (filter on). Straight-line distance.'],
        [/^Layanan rute .+ garis lurus (.+?) ke (.+)\.$/, 'The routing service can’t be reached (check your internet). Showing a straight line of $1 to $2.'],
        [/^(tutup|buka) pukul (.+)$/, function (_, k, jam) { return (k === 'tutup' ? 'closes at ' : 'opens at ') + jam; }],
        [/^buka lagi (\S+) pukul (.+)$/, function (_, h, jam) { return 'opens again ' + (HARI[h] || h) + ' at ' + jam; }],
        [/^(?:Sen|Sel|Rab|Kam|Jum|Sab|Min)\b.*(?:\d|tutup).*$/, function (t) { return t.replace(/\b(Sen|Sel|Rab|Kam|Jum|Sab|Min|tutup)\b/g, function (x) { return SINGKAT[x]; }); }],
        [/^Rute ke (.+)$/, 'Route to $1'],
        [/^Mencari rute ke (.+)…$/, 'Finding a route to $1…'],
        [/^(.+) \(lurus\)$/, '$1 (straight-line)'],
        [/^Kepadatan (.+) kantor per km persegi di (.+)$/, 'Density of $1 offices per km² in $2'],
        [/^(.+): (\d+) KCU, (\d+) KCP, (\d+) Unit, total (\d+) kantor\.$/, '$1: $2 KCU, $3 KCP, $4 Units, $5 offices total.'],
        [/^BUMN: (\d+)$/, 'State-owned: $1'],
        [/^Swasta: (\d+)$/, 'Private: $1'],
        [/^BPD: (\d+)$/, 'Regional: $1'],
        [/^NIM\. (.+)$/, 'Student ID: $1'],
        [/^Lokasi GPS, akurasi ±(.+)$/, 'GPS location, accuracy ±$1'],
        [/^Hanya dari (\d+) kantor yang tampil \(filter aktif\)\. Jarak diukur lurus\.$/, 'Using only the $1 offices currently shown (filters active). Distances are straight-line.'],
        [/^Hanya dari (\d+) kantor yang tampil \(filter aktif\)\. Jarak diukur lurus\. Tekan ikon jalan untuk melihat rutenya\.\s*$/, 'Using only the $1 offices currently shown (filters active). Distances are straight-line. Select the road icon for a route.'],
        [/^Jarak diukur lurus\. Tekan ikon jalan untuk melihat rutenya\.\s*$/, 'Distances are straight-line. Select the road icon for a route.'],
        [/^Lihat (\d+) kantor bank terdekat dari lokasimu\.$/, 'See the $1 nearest bank offices to your location.'],
        [/^Klik titik di peta untuk melihat kantor bank dalam radius (.+)\.$/, 'Click a point on the map to see bank offices within a radius of $1.'],
        [/^(.+) offices · area (.+)$/, '$1 offices · area $2'],
        [/^\+ (\d+) kantor lain dalam radius$/, '+ $1 more offices within the radius'],
        [/^Terdekat (.+)$/, 'Nearest: $1'],
        [/^Lihat foto (\d+)$/, 'View photo $1'],
        [/^Lihat (.+) di peta$/, 'Show $1 on the map'],
        [/^Foto kantor bank (\d+)$/, 'Bank office photo $1'],
        [/^±(\d+) mnt$/, '±$1 min'],
        [/^Dosen: (.+)$/, 'Lecturer: $1'],
        [/^Total (\d+) kantor$/, 'Total $1 offices'],
        [/^Grafik batang jumlah kantor bank per kecamatan: (.+)$/, 'Bar chart of bank offices per district: $1']
    ];

    // ----- Mesin penerjemah -----
    function satu(t) {
        var kamus = bahasa === 'en' ? KAMUS : KAMUS_ID;
        if (Object.prototype.hasOwnProperty.call(kamus, t)) return kamus[t];
        var pola = bahasa === 'en' ? POLA : [];
        for (var i = 0; i < pola.length; i++) {
            if (pola[i][0].test(t)) return t.replace(pola[i][0], pola[i][1]).replace(/(\d),(\d)/g, '$1.$2');
        }
        return t;
    }
    function terjemah(s) {
        var t = s.replace(/\s+/g, ' ').trim();
        var hasil = satu(t);
        if (hasil === t) hasil = t.split(' · ').map(satu).join(' · ');
        return hasil === t ? s : s.match(/^\s*/)[0] + hasil + s.match(/\s*$/)[0];
    }
    var ATRIBUT = ['title', 'placeholder', 'aria-label', 'aria-roledescription', 'aria-description', 'alt'];
    function proses(node) {
        if (node.nodeType === 3) {
            var induk = node.parentElement;
            if (!induk || /^(SCRIPT|STYLE)$/.test(induk.tagName)) return;
            var baru = terjemah(node.nodeValue);
            if (baru.trim() === 'District' && induk.closest('.wgf-stats')) baru = 'Districts';
            if (baru !== node.nodeValue) node.nodeValue = baru;
        } else if (node.nodeType === 1) {
            ATRIBUT.forEach(function (a) {
                var lama = node.getAttribute(a);
                if (!lama) return;
                var ganti = bahasa === 'en' && lama === 'Tutup' ? 'Close' : terjemah(lama);
                if (ganti !== lama) node.setAttribute(a, ganti);
            });
            node.childNodes.forEach(proses);
        }
    }

    // Grafik digambar di canvas (bukan teks halaman), jadi diterjemahkan lewat plugin Chart.js
    if (window.Chart) Chart.register({
        id: 'bahasa',
        beforeUpdate: function (grafik) {
            grafik.data.datasets.forEach(function (d) { if (d.label) d.label = terjemah(d.label); });
            var sumbu = grafik.config.options.scales;
            if (sumbu && sumbu.y && sumbu.y.title && sumbu.y.title.text) sumbu.y.title.text = terjemah(sumbu.y.title.text);
        }
    });

    if (bahasa === 'en') {
        document.title = /(?:^|\/)beranda\.html$/i.test(location.pathname)
            ? 'PARAKBANK | Bank Office Distribution in Banjarmasin'
            : 'PARAKBANK | Bank Office Map of Banjarmasin';
        var deskripsi = document.querySelector('meta[name="description"]');
        if (deskripsi) deskripsi.content = terjemah(deskripsi.content);
    }
    proses(document.body);
    // Teks yang muncul belakangan (popup, daftar, hasil analisis) ikut diterjemahkan
    new MutationObserver(function (daftar) {
        daftar.forEach(function (m) {
            if (m.type === 'childList') m.addedNodes.forEach(proses);
            else proses(m.target);
        });
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATRIBUT });
})();