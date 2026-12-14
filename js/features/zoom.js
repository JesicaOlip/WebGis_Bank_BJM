// ===== Fitur #24: Zoom animasi satu kali tap =====
// Menyediakan: zoomKeBank(marker)  (dipanggil sidebar Farissa)
(function () {
    if (!window.map) return;

    var ZOOM_BANK = 17;      // zoom minimal saat menuju bank
    var DURASI = 1.0;        // lama animasi (detik)
    var BANK = ['layer_BankBUMN_11', 'layer_BankSwasta_10', 'layer_BankBPD_9'];

    var terpilih = null;     // bank yang sedang dipilih
    var waktuBuka = 0;       // kapan popup terakhir dibuka

    // Hormati pengaturan "kurangi animasi" di perangkat
    var kurangGerak = window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Terbang ke titik; titik diletakkan agak ke bawah supaya popup di atasnya muat
    function terbang(ll, zoom) {
        var ukuran = map.getSize();
        var geser;
        var titikPusat;
        if (window.matchMedia('(max-width: 720px)').matches) {
            var panel = document.getElementById('wgf-kanan');
            var tinggiPanel = panel && panel.classList.contains('is-open') ? panel.offsetHeight : 0;
            var areaTerlihat = Math.max(180, ukuran.y - tinggiPanel);
            geser = Math.round(Math.min(areaTerlihat * 0.28, ukuran.y * 0.22));
            titikPusat = map.project(ll, zoom).add([0, geser]);
        } else {
            geser = Math.round(ukuran.y * 0.28);
            titikPusat = map.project(ll, zoom).subtract([0, geser]);
        }
        var pusat = map.unproject(titikPusat, zoom);
        map.flyTo(pusat, zoom, { duration: DURASI, animate: !kurangGerak });
    }

    // Popup bank terbuka -> zoom ke bank itu
    map.on('popupopen', function (e) {
        var sumber = e.popup && e.popup._source;
        if (!(sumber instanceof L.Marker) || !sumber.feature) return;   // abaikan kecamatan & hasil pencarian
        e.popup.options.autoPan = false;   // supaya tidak bentrok dengan animasi terbang
        terpilih = sumber;
        waktuBuka = Date.now();
        terbang(sumber.getLatLng(), Math.max(map.getZoom(), ZOOM_BANK));
    });

    if (window.MutationObserver) {
        var panel = document.getElementById('wgf-kanan');
        if (panel) {
            var timerPanel;
            new MutationObserver(function () {
                if (!terpilih || !window.matchMedia('(max-width: 720px)').matches) return;
                clearTimeout(timerPanel);
                timerPanel = setTimeout(function () {
                    terbang(terpilih.getLatLng(), Math.max(map.getZoom(), ZOOM_BANK));
                }, 180);
            }).observe(panel, { attributes: true, attributeFilter: ['class', 'style'] });
        }
    }

    // Ketukan kedua pada bank yang sama -> zoom out ke tampilan awal
    function ketukBank(e) {
        var marker = e.target;
        if (terpilih === marker && Date.now() - waktuBuka > 400) {
            if (window.resetTampilan) window.resetTampilan();
        }
    }
    BANK.forEach(function (nama) {
        var lapisan = window[nama];
        if (lapisan) lapisan.eachLayer(function (m) { m.on('click', ketukBank); });
    });

    // Tampilan direset -> lupakan bank yang dipilih
    document.addEventListener('tampilanreset', function () { terpilih = null; });

    // Fungsi bersama: terbang ke bank lalu buka popupnya
    window.zoomKeBank = function (marker) {
        if (!marker) return;
        if (marker._map) {
            marker.openPopup();   // zoom dilakukan oleh penangan popupopen di atas
        } else {
            terbang(marker.getLatLng(), Math.max(map.getZoom(), ZOOM_BANK));
        }
    };
})();