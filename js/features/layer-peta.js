// ===== Tab "Peta" di panel kiri (Tahap 5) =====
// File: js/features/layer-peta.js. GANTI SELURUH ISI file dengan kode ini
// Isi: Lapisan Peta (saklar + logo bank) dan Peta Dasar (kartu pratinjau)
(function () {
    'use strict';

    if (!window.WGF || !window.map) {
        console.warn('[layer-peta.js] sidebar.js belum termuat, tab Peta tidak dibuat.');
        return;
    }
    var W = window.WGF, U = W.util, h = U.h, icon = U.icon;

    // EDIT: daftar lapisan per kelompok.
    // "layer" = nama variabel layer di peta.js, "label" = tulisan di panel,
    // "logo" = gambar logo bank (folder markers), "ikon" = nama ikon Font Awesome
    var KELOMPOK = [
        { judul: 'Kantor bank', ikon: 'university', item: [
            { layer: 'layer_BankBUMN_11',   label: 'Bank BUMN',   logo: 'markers/BankBUMN_11.svg' },
            { layer: 'layer_BankSwasta_10', label: 'Bank Swasta', logo: 'markers/BankSwasta_10.svg' },
            { layer: 'layer_BankBPD_9',     label: 'Bank BPD',    logo: 'markers/BankBPD_9.svg' }
        ] },
        { judul: 'Wilayah kecamatan', ikon: 'map', item: [
            { layer: 'layer_WilayahKecamatan_0',            label: 'Wilayah kecamatan (warna)',      ikon: 'palette' },
            { layer: 'layer_BatasKecamatan_8',              label: 'Batas kecamatan',                ikon: 'draw-polygon' },
            { layer: 'layer_JumlahKantorperKecamatan_1',    label: 'Jumlah kantor per kecamatan',    ikon: 'hashtag' },
            { layer: 'layer_KepadatanKantorperKecamatan_2', label: 'Kepadatan kantor per kecamatan', ikon: 'chart-area' }
        ] },
        { judul: 'Jangkauan layanan', ikon: 'bullseye', item: [
            { layer: 'layer_JangkauanBank25km_4',   label: 'Jangkauan bank (2,5 km)', ikon: 'bullseye' },
            { layer: 'layer_AreadiLuarJangkauan_5', label: 'Area di luar jangkauan',  ikon: 'ban' },
            { layer: 'layer_PetaPanasKantorBank_3', label: 'Peta panas (heatmap)',    ikon: 'fire' }
        ] },
        { judul: 'Jalan dan sungai', ikon: 'road', item: [
            { layer: 'layer_Jalan_7',  label: 'Jalan',  ikon: 'road' },
            { layer: 'layer_Sungai_6', label: 'Sungai', ikon: 'water' }
        ] }
    ];

    // Kelas gambar pratinjau peta dasar (gambarnya ada di panel-kiri.css, Langkah 3)
    var PRATINJAU = { osm: 'pt-bm-img--osm', satelit: 'pt-bm-img--satelit', polos: 'pt-bm-img--polos' };

    // Urutan tab diatur TAB_URUT di sidebar.js (peta = 10)
    var panel = W.ui.tab('peta', { label: 'Peta', icon: 'layer-group', order: 10 });
    var saklar = [];    // saklar lapisan
    var radios = [];    // pilihan peta dasar

    // ----- Satu baris lapisan: ikon/logo + nama + saklar -----
    function barisLapisan(it) {
        var lyr = window[it.layer];
        if (!lyr) return null;      // layer tidak ada di peta.js -> dilewati
        var sw = h('input', { type: 'checkbox', 'class': 'pt-sw', role: 'switch', 'aria-label': it.label });
        sw.checked = map.hasLayer(lyr);
        sw.addEventListener('change', function () {
            if (sw.checked) { if (!map.hasLayer(lyr)) map.addLayer(lyr); }
            else if (map.hasLayer(lyr)) map.removeLayer(lyr);
        });
        saklar.push({ lyr: lyr, sw: sw });
        var kotakIkon = it.logo
            ? h('span', { 'class': 'pt-ikon pt-ikon--logo' }, [h('img', { 'class': 'pt-logo', src: it.logo, alt: '' })])
            : h('span', { 'class': 'pt-ikon' }, [icon(it.ikon || 'circle')]);
        return h('label', { 'class': 'pt-row' }, [kotakIkon, h('span', { 'class': 'pt-label', text: it.label }), sw]);
    }

    function buat() {
        var wrap = h('div', { 'class': 'pt-wrap' });

        wrap.appendChild(h('div', { 'class': 'wgf-fhead' }, [
            h('b', { text: 'Lapisan peta' }),
            h('button', { type: 'button', 'class': 'wgf-link', text: 'Atur ulang', onclick: aturUlang })
        ]));
        wrap.appendChild(h('p', { 'class': 'wgf-fhelp', text: 'Nyalakan atau matikan lapisan di peta.' }));

        KELOMPOK.forEach(function (g) {
            var baris = g.item.map(barisLapisan).filter(Boolean);
            if (!baris.length) return;
            wrap.appendChild(h('div', { 'class': 'pt-grup' }, [
                h('div', { 'class': 'pt-grup-h' }, [icon(g.ikon), g.judul])
            ].concat(baris)));
        });

        // ----- Peta dasar (kartu pratinjau) -----
        var daftar = window.daftarBasemap || [];
        var grid = h('div', { 'class': 'pt-bms' });
        if (!daftar.length) {
            grid.appendChild(h('p', { 'class': 'wgf-fhelp', text: 'Peta dasar belum tersambung. Cek basemap.js.' }));
        }
        daftar.forEach(function (d) {
            var r = h('input', { type: 'radio', name: 'pt-basemap', value: d.id, 'class': 'pt-bm-in' });
            r.addEventListener('change', function () {
                if (r.checked && window.pilihBasemap) window.pilihBasemap(d.id);
            });
            radios.push(r);
            grid.appendChild(h('label', { 'class': 'pt-bm', title: d.nama }, [
                r,
                h('span', { 'class': 'pt-bm-img ' + (PRATINJAU[d.id] || '') }),
                h('span', { 'class': 'pt-bm-nama', text: d.nama })
            ]));
        });
        wrap.appendChild(h('div', { 'class': 'pt-grup' }, [
            h('div', { 'class': 'pt-grup-h' }, [icon('layer-group'), 'Peta dasar']),
            grid
        ]));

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

    // Samakan saklar & pilihan dengan keadaan peta sekarang
    function sinkron() {
        saklar.forEach(function (c) { c.sw.checked = map.hasLayer(c.lyr); });
        var aktif = window.ambilBasemap ? window.ambilBasemap() : null;
        radios.forEach(function (r) { r.checked = (r.value === aktif); });
    }
    var timer = null;
    function jadwalkan() { clearTimeout(timer); timer = setTimeout(sinkron, 80); }

    buat();
    sinkron();
    map.on('layeradd layerremove', jadwalkan);
    document.addEventListener('basemapberubah', sinkron);
})();