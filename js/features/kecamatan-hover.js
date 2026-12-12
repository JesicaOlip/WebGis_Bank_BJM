/* ============================================================
   js/features/kecamatan-hover.js   Tahap 3 + Putaran 2
   1. Label kecil mengikuti kursor: nama kecamatan yang disentuh.
   2. TAMBAH (Putaran 2): kecamatan yang disentuh kursor "terangkat"
      (garis tepi tebal, sedikit lebih terang, ada bayangan).
   Pengaturan: config.js -> kecamatanHover. Gaya: css/peta-efek.css
   ============================================================ */
(function () {
    'use strict';

    if (!window.map || !window.json_WilayahKecamatan_0) {
        console.warn('[kecamatan-hover.js] map / data kecamatan belum termuat.');
        return;
    }

    var H = Object.assign({
        aktif: true,
        awalan: 'Kec.',
        tampilJumlahKantor: true,
        jeda: 40,
        // TAMBAH (Putaran 2): pengaturan efek "terangkat"
        sorot: true,          // false = efek terangkat dimatikan
        tebalGaris: 3.4,      // EDIT: tebal garis tepi saat disentuh
        isiOpacity: 0.22      // EDIT: seberapa terang isi kecamatan saat disentuh (0 - 1)
    }, (window.CONFIG && CONFIG.kecamatanHover) || {});
    if (!H.aktif) return;

    // ---------- 1. Siapkan data poligon (kotak pembatas + cincin) ----------
    var daftar = [];
    var bentuk = {};     // TAMBAH: nama kecamatan -> koordinat Leaflet (untuk efek terangkat)
    window.json_WilayahKecamatan_0.features.forEach(function (f) {
        var nama = f.properties && f.properties['kecamata'];
        if (!nama || !f.geometry) return;
        var kumpulan = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
        kumpulan.forEach(function (poly) {
            var b = [Infinity, Infinity, -Infinity, -Infinity];   // minLng, minLat, maxLng, maxLat
            poly[0].forEach(function (p) {
                if (p[0] < b[0]) b[0] = p[0];
                if (p[1] < b[1]) b[1] = p[1];
                if (p[0] > b[2]) b[2] = p[0];
                if (p[1] > b[3]) b[3] = p[1];
            });
            daftar.push({ nama: nama, poly: poly, bbox: b });
            // TAMBAH: simpan juga dalam bentuk yang dipahami L.polygon
            (bentuk[nama] = bentuk[nama] || []).push(L.GeoJSON.coordsToLatLngs(poly, 1));
        });
    });

    // ---------- 2. Titik ada di dalam kecamatan mana? ----------
    function didalamCincin(x, y, ring) {
        var dalam = false;
        for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
            var xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
            if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) dalam = !dalam;
        }
        return dalam;
    }

    function cariKecamatan(ll) {
        var x = ll.lng, y = ll.lat;
        for (var i = 0; i < daftar.length; i++) {
            var d = daftar[i];
            if (x < d.bbox[0] || x > d.bbox[2] || y < d.bbox[1] || y > d.bbox[3]) continue;
            if (!didalamCincin(x, y, d.poly[0])) continue;
            var lubang = false;
            for (var k = 1; k < d.poly.length; k++) {
                if (didalamCincin(x, y, d.poly[k])) { lubang = true; break; }
            }
            if (!lubang) return d.nama;
        }
        return null;
    }

    // Jumlah kantor yang sedang tampil di kecamatan itu (ikut filter). null = tidak tersedia
    function hitungKantor(nama) {
        if (!H.tampilJumlahKantor) return null;
        try {
            if (window.WGF && typeof WGF.visible === 'function') {
                return WGF.visible().filter(function (r) { return r.kec === nama; }).length;
            }
        } catch (err) { /* abaikan */ }
        return null;
    }

    // ---------- 3. Elemen label ----------
    var el = document.createElement('div');
    el.className = 'hover-kec';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div><b></b><small></small></div>';
    map.getContainer().appendChild(el);
    var elNama = el.querySelector('b');
    var elInfo = el.querySelector('small');

    function isi(nama) {
        elNama.textContent = H.awalan + ' ' + nama;
        var n = hitungKantor(nama);
        var teks = '';
        if (n !== null) {
            var kep = window.layer_KepadatanKantorperKecamatan_2;
            var k = window.WGF && WGF.kec && WGF.kec.get(nama);
            if (kep && map.hasLayer(kep) && k && k.areaKm2) {
                // layer Kepadatan menyala -> tampilkan kepadatan (ikut filter yang aktif)
                teks = (n / k.areaKm2).toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' kantor/km²';
            } else {
                teks = n + ' kantor bank';
            }
        }
        elInfo.textContent = teks;
        elInfo.style.display = teks ? '' : 'none';
    }

    function posisi(p) {
        var ukuran = map.getSize();
        var w = el.offsetWidth, h = el.offsetHeight;
        var x = p.x + 16, y = p.y + 18;
        if (x + w > ukuran.x - 8) x = p.x - w - 12;     // mepet kanan -> pindah ke kiri kursor
        if (y + h > ukuran.y - 8) y = p.y - h - 12;     // mepet bawah -> pindah ke atas kursor
        el.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
    }

    /* ---------- TAMBAH (Putaran 2): efek kecamatan "terangkat" ----------
       Satu poligon dipasang SEKALI saja ke peta, lalu hanya diganti bentuknya.
       (Tidak memasang/melepas layer tiap kali kursor pindah, supaya label dan legenda tidak ikut dihitung ulang.) */
    var paneHover = 'wgf-kec-hover';
    var layerHover = null, namaHover = null;

    (function siapkanHover() {
        if (!H.sorot) return;
        var pertama = Object.keys(bentuk)[0];
        if (!pertama) return;
        if (!map.getPane(paneHover)) {
            var ph = map.createPane(paneHover);
            ph.style.zIndex = 408;                  // di atas warna kecamatan & jalan, di bawah titik bank (409+)
            ph.style.pointerEvents = 'none';
            ph.classList.add('wgf-kec-hover-pane'); // bayangan & efek muncul diatur di peta-efek.css
        }
        layerHover = L.polygon(bentuk[pertama], {
            pane: paneHover, interactive: false,
            stroke: true, color: '#1e3a5f', weight: H.tebalGaris, opacity: 1, lineJoin: 'round',
            fill: true, fillColor: '#ffffff', fillOpacity: H.isiOpacity
        }).addTo(map);
    })();

    // Warna garis ikut tema (biru tua di mode terang, biru muda di mode gelap)
    function warnaGaris() {
        var c = getComputedStyle(document.body).getPropertyValue('--warna-utama').trim();
        return c || '#1e3a5f';
    }

    function sorotHover(nama) {
        if (!layerHover) return;
        // kecamatan yang sudah dipilih lewat klik sudah punya sinar sendiri -> tidak perlu efek terangkat
        if (nama && window.WGF && WGF.kecamatan && WGF.kecamatan.current() === nama) nama = null;
        if (nama === namaHover) return;
        namaHover = nama;
        var pane = map.getPane(paneHover);
        if (!nama || !bentuk[nama]) { pane.classList.remove('tampil'); return; }
        layerHover.setLatLngs(bentuk[nama]);
        layerHover.setStyle({ color: warnaGaris() });
        pane.classList.add('tampil');
    }

    // Kecamatan dipilih / sorotan dihapus lewat klik -> sembunyikan efek terangkat dulu
    // (akan muncul lagi sendiri begitu kursor digerakkan)
    if (window.WGF && typeof WGF.on === 'function') {
        WGF.on('kecamatan', function () { sorotHover(null); });
    }

    var kecTerakhir = null, terakhirCek = 0, sedangGeser = false;

    function sembunyi() {
        el.classList.remove('tampil');
        kecTerakhir = null;
        sorotHover(null);                 // TAMBAH: efek terangkat ikut hilang
    }

    function layerKecamatanAktif() {
        return ['layer_WilayahKecamatan_0', 'layer_JumlahKantorperKecamatan_1', 'layer_KepadatanKantorperKecamatan_2']
            .some(function (n) { return window[n] && map.hasLayer(window[n]); });
    }

    function diAtasKontrol(e) {
        var t = e.originalEvent && e.originalEvent.target;
        return !!(t && t.closest && t.closest('.leaflet-control, .leaflet-popup, .leaflet-marker-icon, .wgf'));
    }

    // ---------- 4. Pasang ke peta ----------
    map.on('mousemove', function (e) {
        if (sedangGeser) return;
        if (diAtasKontrol(e) || !layerKecamatanAktif()) { sembunyi(); return; }

        var now = Date.now();
        if (now - terakhirCek >= H.jeda) {
            terakhirCek = now;
            kecTerakhir = cariKecamatan(e.latlng);
            if (kecTerakhir) isi(kecTerakhir);
            sorotHover(kecTerakhir);      // TAMBAH: kecamatan di bawah kursor "terangkat"
        }
        if (!kecTerakhir) { sembunyi(); return; }

        el.classList.add('tampil');
        posisi(e.containerPoint);
    });

    map.on('mouseout', sembunyi);
    map.on('dragstart', function () { sedangGeser = true; sembunyi(); });
    map.on('dragend', function () { sedangGeser = false; });
    map.on('zoomstart', sembunyi);
})();