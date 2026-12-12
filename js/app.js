// ===== Tampilan awal & Reset peta (Tahap 1, revisi 2) =====
// File ini dimuat paling akhir, jadi panel kiri/kanan sudah siap.
(function () {
    'use strict';
    if (!window.map || !window.L) return;

    // Batas Kota Banjarmasin (sama dengan di peta.js)
    var BATAS = L.latLngBounds([[-3.4596243827055106, 114.5510606957152], [-3.3186439655088087, 114.72518824910534]]);
    var JARAK = 16;     // EDIT: jarak kota dari tepi peta / panel (px)

    // 1) Matikan sinkron posisi lewat URL (#13/-3.3/114.5), supaya posisi lama tidak menimpa tampilan awal
    try {
        if (window.hash && typeof window.hash.stopListening === 'function') window.hash.stopListening();
        if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    } catch (e) { /* abaikan */ }

    // 2) Hitung area peta yang benar-benar kosong (tidak tertutup panel yang sedang terbuka)
    function terbuka(el) { return !!el && el.classList.contains('is-open'); }
    function mobile() { return window.matchMedia('(max-width: 720px)').matches; }

    function opsi(animasi) {
        var kiri = document.getElementById('wgf-sidebar');
        var kanan = document.getElementById('wgf-kanan');
        var lebarPeta = map.getSize().x;
        var atas = 64, bawah = 70, padKiri = JARAK, padKanan = JARAK;

        if (mobile()) {
            // HP: panel jadi lembar bawah
            if (terbuka(kiri) || terbuka(kanan)) bawah = Math.min(window.innerHeight * 0.56, 480) + 20;
        } else {
            if (terbuka(kiri)) padKiri = kiri.offsetWidth + 12 + JARAK;
            if (terbuka(kanan)) padKanan = kanan.offsetWidth + 12 + JARAK;
            // Layar sempit: sisakan minimal 320px untuk kota (panel Info boleh menutupi sedikit)
            if (lebarPeta - padKiri - padKanan < 320) padKanan = Math.max(JARAK, lebarPeta - padKiri - 320);
        }
        return {
            paddingTopLeft: [padKiri, atas],
            paddingBottomRight: [padKanan, bawah],
            animate: !!animasi,
            duration: 0.6
        };
    }

    // 3) Pas-kan kota ke area kosong itu
    function fitPas(animasi) {
        var asli = map.options.zoomSnap;
        map.options.zoomSnap = 0.25;          // sementara, supaya zoom bisa pas (tidak melompat ke bilangan bulat)
        try {
            var o = opsi(animasi);
            if (animasi) map.flyToBounds(BATAS, o);
            else map.fitBounds(BATAS, o);
        } finally {
            map.options.zoomSnap = asli;
        }
    }

    // 4) Dipanggil tombol Reset Peta, klik kecamatan (zoom keluar), dan ketukan kedua pada bank
    window.resetTampilan = function () {
        fitPas(true);
        document.dispatchEvent(new CustomEvent('tampilanreset'));   // zoom.js mendengarkan kabar ini
    };

    // 5) Pas-kan saat pertama dibuka
    map.invalidateSize({ animate: false });
    fitPas(false);

    // Setelah semua file selesai dimuat, rapikan sekali lagi (kecuali pengguna sudah menggeser peta)
    var disentuh = false;
    ['mousedown', 'touchstart', 'wheel'].forEach(function (nama) {
        map.getContainer().addEventListener(nama, function () { disentuh = true; }, { passive: true });
    });
    window.addEventListener('load', function () {
        map.invalidateSize({ animate: false });
        if (!disentuh) fitPas(false);
    });

    console.log('[app.js] tampilan awal dipasang');   // tanda bahwa file ini benar-benar termuat
})();