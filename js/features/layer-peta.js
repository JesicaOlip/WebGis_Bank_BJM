// ===== Tab "Peta" di panel kiri (Tahap 2) =====
// File BARU: js/features/layer-peta.js
// Isi: Lapisan Peta (kotak centang) + Peta Dasar (pilihan)
// Menggantikan panel "Layer Peta" di kanan atas
(function () {
    'use strict';

    if (!window.WGF || !window.map) {
        console.warn('[layer-peta.js] sidebar.js belum termuat, tab Peta tidak dibuat.');
        return;
    }
    var W = window.WGF, U = W.util, h = U.h;

    // EDIT: daftar lapisan per kelompok.
    // "layer" = nama variabel layer di peta.js, "label" = tulisan di panel,
    // "jenis" (BUMN / SWASTA / BPD) = titik warna di depan tulisan
    var KELOMPOK = [
        { judul: 'Kantor bank', item: [
            { layer: 'layer_BankBUMN_11',   label: 'Bank BUMN',   jenis: 'BUMN' },
            { layer: 'layer_BankSwasta_10', label: 'Bank Swasta', jenis: 'SWASTA' },
            { layer: 'layer_BankBPD_9',     label: 'Bank BPD',    jenis: 'BPD' }
        ] },
        { judul: 'Wilayah kecamatan', item: [
            { layer: 'layer_WilayahKecamatan_0',           label: 'Wilayah kecamatan (warna)' },
            { layer: 'layer_BatasKecamatan_8',             label: 'Batas kecamatan' },
            { layer: 'layer_JumlahKantorperKecamatan_1',   label: 'Jumlah kantor per kecamatan' },
            { layer: 'layer_KepadatanKantorperKecamatan_2', label: 'Kepadatan kantor per kecamatan' }
        ] },
        { judul: 'Jangkauan layanan', item: [
            { layer: 'layer_JangkauanBank25km_4',   label: 'Jangkauan bank (2,5 km)' },
            { layer: 'layer_AreadiLuarJangkauan_5', label: 'Area di luar jangkauan' },
            { layer: 'layer_PetaPanasKantorBank_3', label: 'Peta panas (heatmap)' }
        ] },
        { judul: 'Jalan dan sungai', item: [
            { layer: 'layer_Jalan_7',  label: 'Jalan' },
            { layer: 'layer_Sungai_6', label: 'Sungai' }
        ] }
    ];

    var panel = W.ui.tab('peta', { label: 'Peta', icon: 'layer-group', order: 15 });   // EDIT: order = urutan tab (Daftar=10, Filter=20)
    var cekRefs = [];      // kotak centang lapisan
    var radioRefs = [];    // pilihan peta dasar

    function buat() {
        var wrap = h('div', { 'class': 'wgf-fpane' });

        // ----- Lapisan peta -----
        wrap.appendChild(h('div', { 'class': 'wgf-fhead' }, [
            h('b', { text: 'Lapisan peta' }),
            h('button', { type: 'button', 'class': 'wgf-link', text: 'Atur ulang', onclick: aturUlang })
        ]));
        wrap.appendChild(h('p', { 'class': 'wgf-fhelp', text: 'Nyalakan atau matikan lapisan di peta.' }));

        KELOMPOK.forEach(function (g) {
            var baris = [];
            g.item.forEach(function (it) {
                var lyr = window[it.layer];
                if (!lyr) return;     // layer tidak ada di peta.js -> dilewati
                var cek = h('input', { type: 'checkbox', 'class': 'lp-cek' });
                cek.checked = map.hasLayer(lyr);
                cek.addEventListener('change', function () {
                    if (cek.checked) { if (!map.hasLayer(lyr)) map.addLayer(lyr); }
                    else if (map.hasLayer(lyr)) map.removeLayer(lyr);
                });
                baris.push(h('label', { 'class': 'lp-row' }, [
                    cek,
                    it.jenis ? h('span', { 'class': 'wgf-dot', 'aria-hidden': 'true', style: { width: '10px', height: '10px', background: U.jenisColor(it.jenis) } }) : null,
                    h('span', { 'class': 'lp-label', text: it.label })
                ]));
                cekRefs.push({ lyr: lyr, cek: cek });
            });
            if (baris.length) {
                wrap.appendChild(h('fieldset', { 'class': 'wgf-fgroup' }, [h('legend', { text: g.judul })].concat(baris)));
            }
        });

        // ----- Peta dasar -----
        var daftar = window.daftarBasemap || [];
        var grup = h('fieldset', { 'class': 'wgf-fgroup' }, [h('legend', { text: 'Peta dasar' })]);
        if (!daftar.length) {
            grup.appendChild(h('p', { 'class': 'lp-note', text: 'Peta dasar belum tersambung. Cek edit basemap.js (Langkah 4).' }));
        }
        daftar.forEach(function (d) {
            var r = h('input', { type: 'radio', name: 'lp-basemap', 'class': 'lp-cek', value: d.id });
            r.addEventListener('change', function () {
                if (r.checked && window.pilihBasemap) window.pilihBasemap(d.id);
            });
            grup.appendChild(h('label', { 'class': 'lp-row' }, [r, h('span', { 'class': 'lp-label', text: d.nama })]));
            radioRefs.push(r);
        });
        wrap.appendChild(grup);

        panel.appendChild(wrap);
    }

    // Kembalikan lapisan ke keadaan awal (diambil dari config.js > layerAwal)
    function aturUlang() {
        var awal = (window.CONFIG && window.CONFIG.layerAwal) || {};
        Object.keys(awal).forEach(function (nama) {
            var lyr = window[nama];
            if (!lyr) return;
            if (awal[nama] && !map.hasLayer(lyr)) map.addLayer(lyr);
            if (!awal[nama] && map.hasLayer(lyr)) map.removeLayer(lyr);
        });
        sinkron();
    }

    // Samakan kotak centang & pilihan dengan keadaan peta sekarang
    function sinkron() {
        cekRefs.forEach(function (c) { c.cek.checked = map.hasLayer(c.lyr); });
        var aktif = window.ambilBasemap ? window.ambilBasemap() : null;
        radioRefs.forEach(function (r) { r.checked = (r.value === aktif); });
    }
    var timer = null;
    function jadwalkan() { clearTimeout(timer); timer = setTimeout(sinkron, 80); }

    buat();
    sinkron();
    map.on('layeradd layerremove', jadwalkan);
    document.addEventListener('basemapberubah', sinkron);
})();