// ===== Carousel foto di hero beranda =====
// Bergeser otomatis, bisa diklik (panah/titik) dan digeser (swipe) di HP
(function () {
    var wadah = document.querySelector('.hero-carousel');
    if (!wadah) return;

    var jalur = wadah.querySelector('.carousel-jalur');
    var slide = wadah.querySelectorAll('.carousel-slide');
    var wadahTitik = wadah.querySelector('.carousel-titik');
    var tombolKiri = wadah.querySelector('.carousel-panah.kiri');
    var tombolKanan = wadah.querySelector('.carousel-panah.kanan');

    var JEDA = 4500;   // EDIT: lama tiap foto tampil (milidetik). 4500 = 4,5 detik
    var urutan = 0;
    var timer = null;
    var titik = [];
    var kurangiGerak = window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Cegah foto tertarik (drag) bawaan browser saat digeser
    wadah.querySelectorAll('img').forEach(function (img) { img.draggable = false; });

    // Buat titik-titik penunjuk sesuai jumlah foto
    slide.forEach(function (_, i) {
        var t = document.createElement('button');
        t.type = 'button';
        t.className = 'carousel-titik-btn';
        t.setAttribute('aria-label', 'Lihat foto ' + (i + 1));
        t.addEventListener('click', function () { pindah(i); mulaiOtomatis(); });
        wadahTitik.appendChild(t);
        titik.push(t);
    });

    // Pindah ke foto ke-i (kalau lewat ujung, kembali ke awal/akhir)
    function pindah(i) {
        urutan = (i + slide.length) % slide.length;
        jalur.style.transform = 'translateX(' + (-urutan * 100) + '%)';
        titik.forEach(function (t, k) {
            t.classList.toggle('aktif', k === urutan);
            t.setAttribute('aria-current', k === urutan ? 'true' : 'false');
        });
    }

    // Geser otomatis
    function berhenti() {
        if (timer) { clearInterval(timer); timer = null; }
    }
    function mulaiOtomatis() {
        berhenti();
        if (kurangiGerak || slide.length < 2) return;
        timer = setInterval(function () { pindah(urutan + 1); }, JEDA);
    }

    // Panah kiri/kanan
    tombolKiri.addEventListener('click', function () { pindah(urutan - 1); mulaiOtomatis(); });
    tombolKanan.addEventListener('click', function () { pindah(urutan + 1); mulaiOtomatis(); });

    // Geser dengan jari atau mouse
    var awalX = null;
    wadah.addEventListener('pointerdown', function (e) { awalX = e.clientX; berhenti(); });
    wadah.addEventListener('pointerup', function (e) {
        if (awalX === null) return;
        var selisih = e.clientX - awalX;
        awalX = null;
        if (Math.abs(selisih) > 40) pindah(urutan + (selisih < 0 ? 1 : -1));
        mulaiOtomatis();
    });
    wadah.addEventListener('pointercancel', function () { awalX = null; mulaiOtomatis(); });

    // Berhenti sebentar saat kursor di atas carousel atau tab disembunyikan
    wadah.addEventListener('mouseenter', berhenti);
    wadah.addEventListener('mouseleave', mulaiOtomatis);
    document.addEventListener('visibilitychange', function () {
        if (document.hidden) { berhenti(); } else { mulaiOtomatis(); }
    });

    pindah(0);
    mulaiOtomatis();
})();