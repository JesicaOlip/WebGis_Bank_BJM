// ===== Navbar beranda: buka/tutup menu di HP =====
// Dipakai di beranda.html saja
(function () {
    var tombol = document.querySelector('.nav-toggle');
    var menu = document.querySelector('.nav-menu');
    if (!tombol || !menu) return;

    // Buka atau tutup menu + perbarui label tombol
    function aturBuka(buka) {
        menu.classList.toggle('terbuka', buka);
        tombol.classList.toggle('terbuka', buka);
        tombol.setAttribute('aria-expanded', buka ? 'true' : 'false');
        tombol.setAttribute('aria-label', buka ? 'Tutup menu' : 'Buka menu');
    }

    // Klik tombol garis tiga
    tombol.addEventListener('click', function () {
        aturBuka(!menu.classList.contains('terbuka'));
    });

    // Menu menutup sendiri setelah salah satu link diklik
    menu.addEventListener('click', function (e) {
        if (e.target.closest('a')) aturBuka(false);
    });

    // Menu menutup kalau klik di luar navbar
    document.addEventListener('click', function (e) {
        if (!e.target.closest('.nav')) aturBuka(false);
    });

    // Kalau layar dilebarkan (misal HP diputar), menu dikembalikan normal
    window.addEventListener('resize', function () {
        if (window.innerWidth > 860) aturBuka(false);
    });
})();