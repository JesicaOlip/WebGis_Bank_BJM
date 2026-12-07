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
        var geser = Math.round(map.getSize().y * 0.28);
        var pusat = map.unproject(map.project(ll, zoom).subtract([0, geser]), zoom);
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