// ===== Tombol "kembali ke atas" (beranda) =====
// Muncul setelah halaman digulir ke bawah, klik untuk naik ke paling atas
(function () {
    var tombol = document.getElementById('ke-atas');
    if (!tombol) return;

    var BATAS = 400;   // EDIT: tombol muncul setelah digulir sejauh ini (piksel)
    var kurangiGerak = window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function periksa() {
        var turun = (window.pageYOffset || document.documentElement.scrollTop) > BATAS;
        tombol.classList.toggle('tampil', turun);
    }

    tombol.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: kurangiGerak ? 'auto' : 'smooth' });
    });

    window.addEventListener('scroll', periksa, { passive: true });
    periksa();
})();