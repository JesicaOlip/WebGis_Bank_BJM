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
    heatmap: { radius: 25, blur: 20, max: 1 },

    // Basemap: 0 = poligon transparan penuh, 1 = buram penuh
    basemap: { transparansiPoligon: 0.55 }
};

// ----- Terapkan layer awal (hanya di halaman peta) -----
(function () {
    if (!window.map || !window.CONFIG || !CONFIG.layerAwal) return;

    Object.keys(CONFIG.layerAwal).forEach(function (nama) {
        var lyr = window[nama];
        if (!lyr) return;
        var aktif = CONFIG.layerAwal[nama];
        if (aktif && !map.hasLayer(lyr)) map.addLayer(lyr);
        if (!aktif && map.hasLayer(lyr)) map.removeLayer(lyr);
    });

    // Ukuran titik heatmap
    var heat = window.layer_PetaPanasKantorBank_3;
    if (heat && heat.setOptions && CONFIG.heatmap) heat.setOptions(CONFIG.heatmap);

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