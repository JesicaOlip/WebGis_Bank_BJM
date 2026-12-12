/* ============================================================
   js/features/bayangan.js   (FILE BARU)
   Efek bayangan / volume pada poligon Wilayah Kecamatan.
   Pengaturan ada di config.js bagian "bayangan".
   ============================================================ */
(function () {
    'use strict';

    // Pastikan peta & layer kecamatan sudah termuat
    if (!window.map || !window.layer_WilayahKecamatan_0 || !window.json_WilayahKecamatan_0) {
        console.warn('[bayangan.js] map / layer kecamatan belum termuat.');
        return;
    }

    // Ambil pengaturan dari config.js (ada nilai cadangan kalau belum diisi)
    var B = Object.assign({
        aktif: true,
        warna: '#1e3a5f',
        opacity: 0.45,
        offsetX: 3,
        offsetY: 8,
        blur: 1.5,
        tebalSisi: 4,
        sembunyiDenganBasemap: true
    }, (window.CONFIG && CONFIG.bayangan) || {});

    if (!B.aktif) return;

    // Pane khusus bayangan: tepat di bawah pane Wilayah Kecamatan (z-index 400)
    var paneName = 'pane_BayanganKecamatan';
    var pane = map.getPane(paneName) || map.createPane(paneName);
    pane.style.zIndex = 399;
    pane.style.pointerEvents = 'none';
    pane.style.opacity = B.opacity;                                       // transparansi bayangan
    pane.style.transform = 'translate(' + B.offsetX + 'px,' + B.offsetY + 'px)'; // geser bayangan
    pane.style.filter = B.blur > 0 ? 'blur(' + B.blur + 'px)' : 'none';  // haluskan tepi

    // Salinan poligon kecamatan sebagai bayangan
    var layerBayangan = L.geoJSON(window.json_WilayahKecamatan_0, {
        pane: paneName,
        interactive: false,
        style: function () {
            return {
                stroke: B.tebalSisi > 0,
                color: B.warna,
                weight: B.tebalSisi,   // tebal sisi = kesan ketebalan 3D
                opacity: 1,
                lineJoin: 'round',
                fill: true,
                fillColor: B.warna,
                fillOpacity: 1
            };
        }
    });

    // GANTI: cek apakah sedang memakai peta dasar (ada tile layer di peta)
    function adaBasemap() {
        var ada = false;
        map.eachLayer(function (l) { if (l instanceof L.TileLayer) ada = true; });
        return ada;
    }

        // GANTI (Tahap 2): bayangan tampil kalau SALAH SATU layer kecamatan aktif
    var LAYER_KEC = ['layer_WilayahKecamatan_0', 'layer_JumlahKantorperKecamatan_1', 'layer_KepadatanKantorperKecamatan_2'];
    function adaLayerKecamatan() {
        return LAYER_KEC.some(function (n) { return window[n] && map.hasLayer(window[n]); });
    }

    // Bayangan tampil kalau ada layer kecamatan aktif (dan tidak sedang pakai peta dasar, kalau diatur begitu)
    function sinkron() {
        var perlu = adaLayerKecamatan();
        if (perlu && B.sembunyiDenganBasemap && adaBasemap()) perlu = false;
        if (perlu && !map.hasLayer(layerBayangan)) map.addLayer(layerBayangan);
        if (!perlu && map.hasLayer(layerBayangan)) map.removeLayer(layerBayangan);
    }
    LAYER_KEC.forEach(function (n) { if (window[n]) window[n].on('add remove', sinkron); });
    map.on('layeradd layerremove', function (e) {
        if (e.layer instanceof L.TileLayer) setTimeout(sinkron, 80);   // peta dasar diganti
    });
    setTimeout(sinkron, 150);   // cek ulang setelah peta dasar awal selesai dimuat
    sinkron();
})();