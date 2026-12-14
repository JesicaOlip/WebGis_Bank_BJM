// ===== Pengaturan bersama =====
window.CONFIG = {

    // Foto kantor: images/<ID>.<ekstensi>
    foto: {
        folder: 'images/',
        ekstensi: ['png', 'jpg', 'jpeg', 'webp'],   // urutan cadangan
        // Foto yang bukan .png (ID: ekstensi)
        khusus: { 1: 'jpg', 2: 'jpg', 8: 'jpeg', 17: 'jpeg', 23: 'jpeg', 33: 'jpeg', 37: 'jpeg', 58: 'jpeg' }
    },

    // Layer yang aktif saat web dibuka (true = aktif, false = mati)
    layerAwal: {
        layer_WilayahKecamatan_0: true,              // Wilayah Kecamatan (warna)
        layer_JumlahKantorperKecamatan_1: false,     // Jumlah Kantor per Kecamatan
        layer_KepadatanKantorperKecamatan_2: false,  // Kepadatan Kantor per Kecamatan
        layer_PetaPanasKantorBank_3: false,          // Peta Panas (heatmap)
        layer_JangkauanBank25km_4: false,            // Jangkauan Bank 2,5 km
        layer_AreadiLuarJangkauan_5: false,          // Area di Luar Jangkauan
        layer_Sungai_6: false,                       // Sungai
        layer_Jalan_7: false,                        // Jalan
        layer_BatasKecamatan_8: true,                // Batas Kecamatan
        layer_BankBPD_9: true,                       // Bank BPD
        layer_BankSwasta_10: true,                   // Bank Swasta
        layer_BankBUMN_11: true                      // Bank BUMN
    },

    // Tampilan heatmap (radius & blur dalam piksel; naikkan kalau terlalu tipis)
    heatmap: { radius: 30, blur: 25, max: 4, minOpacity: 0.05, maxZoom: 12 },   // EDIT: max kecil = lebih pekat/merah, max besar = lebih pucat
        // Basemap: 0 = poligon transparan penuh, 1 = buram penuh
    basemap: { transparansiPoligon: 0.55 },     // GANTI: tambahkan koma di ujung baris ini

    // TAMBAH: Efek bayangan / volume wilayah kecamatan
    bayangan: {
        aktif: true,        // false = matikan efek bayangan
        warna: '#1e3a5f',   // warna bayangan (biru tua, cocok dengan tema)
        opacity: 0.45,      // 0 = hilang, 1 = pekat
        offsetX: 3,         // geser ke kanan (px). Negatif = ke kiri
        offsetY: 8,         // geser ke bawah (px). Negatif = ke atas
        blur: 1.5,          // kehalusan tepi bayangan (px), 0 = tajam
        tebalSisi: 4,        // tebal "sisi" poligon biar kelihatan 3D (px)
        sembunyiDenganBasemap: true
    },
    // TAMBAH (Tahap 2): warna kecamatan lebih pucat saat TANPA peta dasar
    kecamatanWarna: {
        aktif: true,
        opacityTanpaBasemap: 0.6,      // 1 = warna asli (pekat), 0.4 = sangat pucat
        latarCadangan: '#e4eaf2'       // warna latar peta kalau gagal terbaca otomatis
    },

    // TAMBAH (Tahap 3): label nama kecamatan saat kursor menyentuh
    kecamatanHover: {
        aktif: true,
        awalan: 'Kec.',                // teks di depan nama
        tampilJumlahKantor: true,      // baris kecil "xx kantor bank"
        jeda: 40                       // jeda pengecekan (ms), naikkan kalau terasa berat
    },
    
    kecamatanSorot: {
        redupOpacity: 0.7,              // seberapa redup area sekitar (0 = tidak redup, 1 = tertutup penuh)
        warnaRedup: 'auto',             // 'auto' = ikut warna latar peta. Mau gelap seperti dulu: '#071b2e'
        sinar: true,                    // false = garis tepi biasa tanpa cahaya
        denyut: true,                   // false = sinar diam, tidak berdenyut
        tebalGaris: 3.5,                // tebal garis inti kecamatan terpilih (px)
        zoomKlikMaks: 18,               // zoom paling dekat lewat klik beruntun. Setelah ini, klik = kembali ke awal
        langkahZoom: 2,                 // tiap klik zoom naik berapa level (1 = pelan, 2 = cepat)
        matikanZoomDobelKlik: true      // true = zoom dobel-klik bawaan Leaflet dimatikan (bentrok dengan klik beruntun)
    }
};                                              // ini penutup CONFIG yang sudah ada, jangan dobel

// ----- Terapkan layer awal (hanya di halaman peta) -----
(function () {
    if (!window.map || !window.CONFIG || !CONFIG.layerAwal) return;

    window.setLayerState = function (nama, aktif) {
        var lyr = window[nama];
        if (!lyr) return;
        if (aktif) {
            if (!map.hasLayer(lyr)) map.addLayer(lyr);
        } else {
            if (nama === 'layer_PetaPanasKantorBank_3') {
                if (lyr._canvas) {
                    var overlay = map.getPanes().overlayPane;
                    if (lyr._canvas.parentNode !== overlay) overlay.appendChild(lyr._canvas);
                }
                if (typeof lyr.setLatLngs === 'function') lyr.setLatLngs([]);
            }
            if (map.hasLayer(lyr)) map.removeLayer(lyr);
            if (nama === 'layer_PetaPanasKantorBank_3') {
                if (lyr._canvas) {
                    if (lyr._canvas.parentNode) lyr._canvas.parentNode.removeChild(lyr._canvas);
                    lyr._canvas = null;
                }
            }
        }
    };

    Object.keys(CONFIG.layerAwal).forEach(function (nama) {
        var aktif = CONFIG.layerAwal[nama];
        window.setLayerState(nama, aktif);
    });

    // Ukuran titik heatmap
    var heat = window.layer_PetaPanasKantorBank_3;
    if (heat && heat.setOptions && CONFIG.heatmap) heat.setOptions(CONFIG.heatmap);

        // TAMBAH (Tahap 2): heatmap membesar mengikuti zoom + dipasang di pane sendiri
    if (heat) {
        var pasangPane = function () {
            var p = map.getPane('pane_PetaPanasKantorBank_3');
            if (p && heat._canvas && heat._canvas.parentNode !== p) p.appendChild(heat._canvas);
        };
        var skalaZoom = function () {
            var r = Math.max(18, Math.min(60, 14 + (map.getZoom() - 10) * 6));   // EDIT: angka 6 = seberapa cepat membesar
            heat.setOptions({ radius: r, blur: Math.round(r * 0.8) });
        };
        heat.on('add', function () { pasangPane(); skalaZoom(); });
        map.on('zoomend', function () { if (map.hasLayer(heat)) skalaZoom(); });
        if (map.hasLayer(heat)) { pasangPane(); skalaZoom(); }
    }

    // Masukkan heatmap ke panel layer (bagian ini aman dihapus kalau panel jadi aneh)
    try {
        if (heat && window.lay && window.overlaysTree) {
            var item = { label: 'Peta Panas (Heatmap)', layer: heat };
            if (typeof lay.setOverlayTree === 'function') {
                overlaysTree.splice(overlaysTree.length - 1, 0, item);   // di atas "Wilayah Kecamatan"
                lay.setOverlayTree(overlaysTree);
            } else if (typeof lay.addOverlay === 'function') {
                lay.addOverlay(heat, 'Peta Panas (Heatmap)');
            }
        }
    } catch (e) { console.warn('Heatmap tidak masuk panel layer:', e); }
})();