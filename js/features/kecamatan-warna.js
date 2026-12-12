/* ============================================================
   js/features/kecamatan-warna.js   (FILE BARU)  Tahap 2
   Warna kecamatan lebih pucat saat TANPA peta dasar.
   Dengan peta dasar: warna asli dikembalikan, transparansinya
   tetap diurus basemap.js. Pengaturan: config.js -> kecamatanWarna
   ============================================================ */
(function () {
    'use strict';

    if (!window.map || !window.layer_WilayahKecamatan_0 || typeof window.style_WilayahKecamatan_0_0 !== 'function') {
        console.warn('[kecamatan-warna.js] layer kecamatan / fungsi style belum termuat.');
        return;
    }

    var P = Object.assign({
        aktif: true,
        opacityTanpaBasemap: 0.6,
        latarCadangan: '#e4eaf2'
    }, (window.CONFIG && CONFIG.kecamatanWarna) || {});
    if (!P.aktif) return;

    var alfa = Math.max(0, Math.min(1, Number(P.opacityTanpaBasemap)));

    // Baca warna: 'rgba(227,207,168,1.0)', 'rgb(...)' atau '#rrggbb' -> [r,g,b]
    function parseWarna(c) {
        var m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i.exec(c || '');
        if (m) return [+m[1], +m[2], +m[3]];
        m = /^#([0-9a-f]{6})$/i.exec((c || '').trim());
        if (m) return [parseInt(m[1].substr(0, 2), 16), parseInt(m[1].substr(2, 2), 16), parseInt(m[1].substr(4, 2), 16)];
        return null;
    }

    // Warna latar peta saat ini (ikut berubah di mode gelap)
    function bacaLatar() {
        var c = getComputedStyle(map.getContainer()).backgroundColor || '';
        var m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s\/]+([\d.]+))?/i.exec(c);
        if (m && (m[4] === undefined || parseFloat(m[4]) > 0.5)) return [+m[1], +m[2], +m[3]];
        return parseWarna(P.latarCadangan) || [228, 234, 242];
    }

    function adaBasemap() {
        var ada = false;
        map.eachLayer(function (l) { if (l instanceof L.TileLayer) ada = true; });
        return ada;
    }

    function terapkan() {
        var tanpa = !adaBasemap();
        var latar = bacaLatar();

        layer_WilayahKecamatan_0.eachLayer(function (l) {
            if (!l.feature) return;
            var asli = style_WilayahKecamatan_0_0(l.feature);   // gaya asli dari peta.js
            if (!asli || !asli.fillColor) return;

            if (tanpa) {
                var rgb = parseWarna(asli.fillColor);
                if (!rgb) return;
                var campur = rgb.map(function (v, i) { return Math.round(v * alfa + latar[i] * (1 - alfa)); });
                l.setStyle({ fillColor: 'rgb(' + campur.join(',') + ')', fillOpacity: 1 });
            } else {
                l.setStyle({ fillColor: asli.fillColor });      // fillOpacity sengaja tidak disentuh
            }
        });
    }

    var timer = null;
    function jadwalkan(ms) { clearTimeout(timer); timer = setTimeout(terapkan, ms); }

    // Peta dasar dipasang / dilepas / diganti
    map.on('layeradd layerremove', function (e) {
        if (e.layer instanceof L.TileLayer) jadwalkan(80);
    });

    // Tema terang/gelap berubah -> warna latar ikut berubah
    var pengamat = new MutationObserver(function () { jadwalkan(450); });
    [document.documentElement, document.body].forEach(function (el) {
        pengamat.observe(el, { attributes: true, attributeFilter: ['class', 'data-theme', 'data-tema', 'data-bs-theme', 'data-mode'] });
    });

    jadwalkan(150);   // pertama kali dibuka
})();