// ===== Navbar halaman peta (Tahap 1, revisi 2) =====
// File: js/features/navbar-peta.js. GANTI SELURUH ISI file dengan kode ini
// Dipakai di index.html saja (navbar.js itu milik beranda)
// Tugasnya: menyambungkan tombol navbar ke kontrol peta yang sudah ada
(function () {
    if (!window.map) return;

    function el(id) { return document.getElementById(id); }

    // Tombol di navbar (id-nya ada di index.html)
    var tombolLokasi = el('nav-lokasi');
    var tombolReset = el('nav-reset');

    // Kontrol lokasi asli (dibuat peta.js, disembunyikan lewat CSS)
    var kontrolLokasi = document.querySelector('.leaflet-control-locate a');

    // ----- Lokasi saya -----
    if (tombolLokasi) {
        tombolLokasi.addEventListener('click', function () {
            if (kontrolLokasi) kontrolLokasi.click();
        });
    }

    // ----- Kembali ke tampilan awal + bersihkan filter & pencarian -----
    if (tombolReset) {
        tombolReset.addEventListener('click', function () {
            if (window.WGF && WGF.resetAll) WGF.resetAll({ view: true });   // BARU: sama dengan tombol "Reset Peta"
            else if (window.resetTampilan) window.resetTampilan();           // cadangan
        });
    }
})();