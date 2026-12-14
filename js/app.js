// ===== Tampilan awal & Reset peta (Tahap 1, revisi 2) =====
// File ini dimuat paling akhir, jadi panel kiri/kanan sudah siap.
(function () {
    'use strict';
    if (!window.map || !window.L) return;

    var BATAS = L.latLngBounds(window.BATAS_BANJARMASIN);
    var JARAK = 16;     // EDIT: jarak kota dari tepi peta / panel (px)
    var kurangGerak = window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var disentuh = false;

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
            if (animasi && !kurangGerak) map.flyToBounds(BATAS, o);
            else map.fitBounds(BATAS, o);
        } finally {
            map.options.zoomSnap = asli;
        }
    }

    // 4) Dipanggil tombol Reset Peta, klik kecamatan (zoom keluar), dan ketukan kedua pada bank
    window.resetTampilan = function () {
        map.closePopup();
        if (window.CONFIG && window.CONFIG.layerAwal) {
            Object.keys(window.CONFIG.layerAwal).forEach(function (nama) {
                if (window.setLayerState) window.setLayerState(nama, window.CONFIG.layerAwal[nama]);
            });
        }
        disentuh = false;
        fitPas(true);
        document.dispatchEvent(new CustomEvent('tampilanreset'));   // zoom.js mendengarkan kabar ini
    };

    // 5) Pas-kan setelah semua fitur dan panel selesai dibuat
    map.invalidateSize({ animate: false });
    fitPas(false);

    // Interaksi di panel bukan interaksi peta dan tidak boleh membatalkan koreksi setelah load.
    function tandaiInteraksi(e) {
        if (e.target.closest && e.target.closest('.wgf, .wgf-pctl')) return;
        disentuh = true;
    }
    ['mousedown', 'touchstart', 'wheel'].forEach(function (nama) {
        map.getContainer().addEventListener(nama, tandaiInteraksi, { passive: true });
    });

    // Jika panel berubah sebelum pengguna mengatur peta, sesuaikan area kota yang terlihat.
    function jadwalkanFit() {
        if (disentuh) return;
        window.requestAnimationFrame(function () {
            if (!disentuh) {
                map.invalidateSize({ animate: false });
                fitPas(false);
            }
        });
    }
    if (window.MutationObserver) {
        var pengamatPanel = new MutationObserver(jadwalkanFit);
        ['wgf-sidebar', 'wgf-kanan'].forEach(function (id) {
            var panel = document.getElementById(id);
            if (panel) pengamatPanel.observe(panel, { attributes: true, attributeFilter: ['class'] });
        });
    }

    // Tunggu perubahan ukuran bawaan Leaflet selesai sebelum menghitung ulang tampilan.
    var timerResize;
    window.addEventListener('resize', function () {
        window.clearTimeout(timerResize);
        timerResize = window.setTimeout(function () {
            map.invalidateSize({ animate: false });
            if (!disentuh) fitPas(false);
        }, 250);
    });

    // Aset eksternal dapat menunda load; pastikan ukuran aktual dipakai sebelum tampilan final.
    window.addEventListener('load', function () {
        map.invalidateSize({ animate: false });
        if (!disentuh) fitPas(false);
    });

    console.log('[app.js] tampilan awal dipasang');   // tanda bahwa file ini benar-benar termuat
})();