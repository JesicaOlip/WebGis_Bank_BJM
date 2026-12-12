// ===== Animasi hitung naik pada kartu angka (Sekilas Data) =====
// Angka berjalan dari 0 ke tujuan saat kartu terlihat di layar
(function () {
    var daftar = document.querySelectorAll('[data-hitung]');
    if (!daftar.length) return;

    var kurangiGerak = window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var DURASI = 1200;   // EDIT: lama animasi (milidetik)

    // Tulis angka ke elemen dengan format Indonesia (koma desimal) + satuan
    function tulis(el, nilai) {
        var desimal = parseInt(el.getAttribute('data-desimal') || '0', 10);
        var akhiran = el.getAttribute('data-akhiran') || '';
        el.textContent = nilai.toLocaleString('id-ID', {
            minimumFractionDigits: desimal,
            maximumFractionDigits: desimal
        }) + akhiran;
    }

    function hitung(el) {
        var tujuan = parseFloat(el.getAttribute('data-hitung'));
        if (kurangiGerak) { tulis(el, tujuan); return; }
        var mulai = null;
        function langkah(waktu) {
            if (mulai === null) mulai = waktu;
            var p = Math.min((waktu - mulai) / DURASI, 1);
            tulis(el, tujuan * (1 - Math.pow(1 - p, 3)));   // melambat di akhir
            if (p < 1) requestAnimationFrame(langkah);
        }
        requestAnimationFrame(langkah);
    }

    // Browser lama tanpa IntersectionObserver: langsung tampilkan angka akhir
    if (!('IntersectionObserver' in window)) {
        daftar.forEach(function (el) { tulis(el, parseFloat(el.getAttribute('data-hitung'))); });
        return;
    }

    var pengamat = new IntersectionObserver(function (hasil) {
        hasil.forEach(function (h) {
            if (h.isIntersecting) { hitung(h.target); pengamat.unobserve(h.target); }
        });
    }, { threshold: 0.4 });
    daftar.forEach(function (el) { pengamat.observe(el); });
})();