// ===== Panel kanan (Tahap 3B): tab Info, Analisis, Grafik =====

(function () {
    'use strict';

    if (!window.WGF || !window.map) {
        console.warn('[panel-kanan.js] sidebar.js belum termuat, panel kanan tidak dibuat.');
        return;
    }
    var W = window.WGF, U = W.util, h = U.h, icon = U.icon, clear = U.clear;
    var mapEl = map.getContainer();

    // EDIT: pengaturan
    var CFG = {
        BUKA_MIN_LEBAR: 1200,   // layar selebar ini atau lebih: panel kanan terbuka sendiri saat web dibuka
        LEBAR_TOTAL: 356,       // = lebar panel + 12, harus sama dengan (--pk-w + 12) di panel-kanan.css
        // EDIT: tab yang dipindah dari panel kiri ke panel kanan.
        // Isinya id tab, sama dengan W.ui.tab('...') di nearest.js, coverage.js, chart.js
        TAB_PINDAH: ['analisis', 'grafik']
    };

    var terbuka = false;
    var kecNama = null;         // nama kecamatan yang sedang ditampilkan di bagian "Info kecamatan"

    /* =================================================================
     * BAGIAN ISI TAB "INFO": titik bank, kecamatan, legenda
     * ================================================================= */
    var secBank = h('section', { 'class': 'pkn-sec', 'aria-live': 'polite' });
    var secKec = h('section', { 'class': 'pkn-sec', 'aria-live': 'polite' });
    var secLeg = h('section', { 'class': 'pkn-sec pkn-sec--leg' });

    function kepala(judul, ikon, aksi) {
        return h('div', { 'class': 'pkn-h' }, [
            h('span', { 'class': 'pkn-h-t' }, [icon(ikon), judul]),
            aksi || null
        ]);
    }
    function kosong(ikon, teks) {
        return h('div', { 'class': 'pkn-kosong' }, [icon(ikon), h('p', { text: teks })]);
    }

    // ----- Bagian 1: info titik bank -----
    function renderBank() {
        var rec = W.active();
        clear(secBank);
        if (!rec) {
            secBank.appendChild(kepala('Info titik bank', 'map-marker-alt'));
            secBank.appendChild(kosong('hand-pointer', 'Klik titik bank di peta atau pilih dari daftar untuk melihat detailnya.'));
            return;
        }
        var tutup = h('button', {
            type: 'button', 'class': 'wgf-mini', 'aria-label': 'Tutup info titik bank', title: 'Tutup',
            onclick: function () { map.closePopup(); if (W.active()) W.select(null); }
        }, [icon('times')]);
        secBank.appendChild(kepala('Info titik bank', 'map-marker-alt', tutup));

        var kotak = h('div', { 'class': 'pkn-kartu' });
        var K = window.KartuBank, g = null;
        if (K) {
            K.daftar.forEach(function (x) { if (String(x.kelompok).toUpperCase() === rec.jenis) g = x; });
        }
        if (K && g) {
            // kartu yang sama dengan popup lama (foto, jam buka, tombol Google Maps)
            kotak.innerHTML = K.html(rec.feature.properties, rec.ll, g);
            K.pasangFoto({ getElement: function () { return kotak; }, update: function () {} });
        } else {
            // cadangan sederhana kalau popup.js belum dipasang
            kotak.appendChild(h('div', { 'class': 'pk-isi' }, [
                h('b', { text: rec.name }),
                h('div', { text: [rec.kantor, rec.kec].filter(Boolean).join(' · ') }),
                h('div', { text: rec.alamat })
            ]));
        }
        secBank.appendChild(kotak);
    }

    // ----- Bagian 2: info kecamatan -----
    function infoKec(nama) {
        var k = W.kec.get(nama);
        if (!k) return null;
        var semua = W.records;
        function dalam(n) { return semua.filter(function (r) { return r.kec === n; }); }
        var rs = dalam(k.name), n = rs.length;
        function per(t) { return rs.filter(function (r) { return r.kantor === t; }).length; }
        var peringkat = 1 + W.kec.list.filter(function (x) { return dalam(x.name).length > n; }).length;
        return {
            k: k, rs: rs, n: n,
            kcu: per('KCU'), kcp: per('KCP'), unit: per('Unit'),
            persen: semua.length ? n / semua.length * 100 : 0,
            kepadatan: k.areaKm2 ? n / k.areaKm2 : 0,
            peringkat: peringkat, dari: W.kec.list.length
        };
    }

    function renderKec() {
        clear(secKec);
        var info = kecNama ? infoKec(kecNama) : null;
        secKec.appendChild(kepala('Info kecamatan', 'map'));
        if (!info) {
            secKec.appendChild(kosong('map-marked-alt', 'Pilih titik bank, atau klik area kecamatan di peta.'));
            return;
        }
        var sorot = !!(W.kecamatan && W.kecamatan.current() === info.k.name);

        secKec.appendChild(h('h3', { 'class': 'pkn-kec-nama', text: info.k.name }));
        secKec.appendChild(h('p', {
            'class': 'pkn-kec-sub',
            text: 'Luas ' + U.fmtNum(info.k.areaKm2, 1) + ' km² · ' + U.fmtNum(info.kepadatan, 2) +
                  ' kantor/km² · peringkat ' + info.peringkat + ' dari ' + info.dari
        }));

        function sel(v, l) { return h('div', {}, [h('b', { text: String(v) }), h('span', { text: l })]); }
        secKec.appendChild(h('div', { 'class': 'pkn-g' }, [sel(info.kcu, 'KCU'), sel(info.kcp, 'KCP'), sel(info.unit, 'Unit')]));

        secKec.appendChild(h('div', { 'class': 'pkn-total' }, [
            h('div', { 'class': 'pkn-total-r' }, [
                h('div', {}, [h('small', { text: 'Total kantor' }), h('b', { 'class': 'pkn-total-n', text: String(info.n) })]),
                h('div', { 'class': 'pkn-persen' }, [U.fmtNum(info.persen, 1) + '%', h('small', { text: 'dari total ' + W.records.length })])
            ]),
            h('div', { 'class': 'pkn-bar' }, [h('i', { style: { width: Math.min(100, info.persen) + '%' } })])
        ]));

        if (info.n) {
            var bagian = Object.keys(W.config.JENIS).map(function (j) {
                return { label: U.jenisLabel(j), color: U.jenisColor(j), n: info.rs.filter(function (r) { return r.jenis === j; }).length };
            });
            var batang = h('div', { 'class': 'wgf-stack', role: 'img' });
            var legenda = h('div', { 'class': 'wgf-sleg' });
            bagian.forEach(function (p) {
                if (p.n) batang.appendChild(h('span', { style: { width: (p.n / info.n * 100) + '%', background: p.color }, title: p.label + ': ' + p.n }));
                legenda.appendChild(h('span', { 'class': 'wgf-sleg-i' + (p.n ? '' : ' is-zero') }, [
                    h('i', { style: { background: p.color }, 'aria-hidden': 'true' }), p.label + ' ', h('b', { text: String(p.n) })
                ]));
            });
            secKec.appendChild(h('div', { 'class': 'pkn-mix' }, [h('div', { 'class': 'wgf-slabel', text: 'Jenis bank di kecamatan ini' }), batang, legenda]));
        }

        var aksi = h('div', { 'class': 'pkn-acts' });
        if (W.kecamatan) {
            aksi.appendChild(h('button', {
                type: 'button', 'class': 'wgf-btn',
                onclick: function () { if (sorot) W.kecamatan.clear(); else W.kecamatan.focus(info.k.name); }
            }, [icon(sorot ? 'times' : 'bullseye'), sorot ? 'Hapus sorotan' : 'Sorot di peta']));
        }
        aksi.appendChild(h('button', {
            type: 'button', 'class': 'wgf-btn',
            onclick: function () { W.setFilter({ kec: [info.k.name] }); W.ui.show('daftar'); }
        }, [icon('list-ul'), 'Lihat kantor di sini']));
        secKec.appendChild(aksi);
    }

    /* =================================================================
     * RANGKA PANEL + SISTEM TAB SENDIRI
     * ================================================================= */
    var tabsEl = h('nav', { 'class': 'wgf-tabs', role: 'tablist', 'aria-label': 'Bagian panel informasi' });
    var bodyEl = h('div', { 'class': 'wgf-body' });

    var root = h('aside', { 'class': 'wgf wgf-kanan', id: 'wgf-kanan', 'aria-label': 'Panel informasi' }, [
        h('header', { 'class': 'wgf-head' }, [
            h('div', { 'class': 'wgf-title' }, [
                icon('info-circle'),
                h('div', {}, [h('b', { text: 'Informasi' }), h('small', { text: 'Info, analisis, dan grafik' })])   // EDIT: judul panel kanan
            ]),
            h('button', {
                type: 'button', 'class': 'wgf-collapse', 'aria-label': 'Sembunyikan panel informasi', title: 'Sembunyikan panel',
                onclick: function () { setBuka(false); }
            }, [icon(U.isMobile() ? 'chevron-down' : 'chevron-right')])
        ]),
        tabsEl,
        bodyEl
    ]);
    L.DomEvent.disableClickPropagation(root);
    L.DomEvent.disableScrollPropagation(root);
    mapEl.appendChild(root);

    var kTabs = {}, kOrder = [], kCur = null;

    // Buat satu tab di panel kanan; mengembalikan elemen isinya
    function buatTab(id, opts) {
        if (kTabs[id]) return kTabs[id].panel;
        opts = opts || {};
        var btn = h('button', {
            type: 'button', 'class': 'wgf-tab', role: 'tab', id: 'pkn-tab-' + id,
            'aria-controls': 'pkn-panel-' + id, 'aria-selected': 'false', tabindex: '-1',
            onclick: function () { tampilTab(id); }
        }, [icon(opts.icon || 'circle'), h('span', { text: opts.label || id })]);
        var isi = h('div', { 'class': 'wgf-panel', role: 'tabpanel', id: 'pkn-panel-' + id, 'aria-labelledby': 'pkn-tab-' + id, hidden: true });
        kTabs[id] = { id: id, btn: btn, panel: isi, order: opts.order == null ? 50 : opts.order };
        kOrder.push(kTabs[id]);
        kOrder.sort(function (a, b) { return a.order - b.order; });
        var pos = kOrder.indexOf(kTabs[id]);
        tabsEl.insertBefore(btn, tabsEl.children[pos] || null);
        bodyEl.insertBefore(isi, bodyEl.children[pos] || null);
        if (!kCur) tampilTab(id, true);     // tab pertama (Info) langsung aktif
        return isi;
    }

    // Tampilkan satu tab; diam = true -> tidak membuka panel
    function tampilTab(id, diam) {
        if (!kTabs[id]) return;
        kOrder.forEach(function (t) {
            var on = t.id === id;
            t.btn.classList.toggle('is-on', on);
            t.btn.setAttribute('aria-selected', on ? 'true' : 'false');
            t.btn.tabIndex = on ? 0 : -1;
            t.panel.hidden = !on;
        });
        kCur = id;
        if (!diam && !terbuka) setBuka(true);
        W.emit('tab', id);                  // chart.js menunggu kabar ini untuk menggambar grafik
    }

    // ----- Tab "Info" (tiga bagian) -----
    var panelInfo = buatTab('info', { label: 'Info', icon: 'info-circle', order: 10 });
    panelInfo.appendChild(secBank);
    panelInfo.appendChild(secKec);
    panelInfo.appendChild(secLeg);

    // ----- Cegat pembuatan tab: analisis & grafik dibuat di panel kanan, bukan di panel kiri -----
    var asliTab = W.ui.tab, asliShow = W.ui.show;
    function dipindah(id) { return CFG.TAB_PINDAH.indexOf(id) > -1; }
    W.ui.tab = function (id, opts) {
        return dipindah(id) ? buatTab(id, opts) : asliTab.apply(this, arguments);
    };
    W.ui.show = function (id, diam) {
        if (dipindah(id)) tampilTab(id, diam);
        else asliShow.apply(this, arguments);
    };

    // ----- Buka / tutup -----
    function setBuka(v) {
        terbuka = !!v;
        root.classList.toggle('is-open', terbuka);
        document.body.classList.toggle('wgf-kanan-open', terbuka);
        root.setAttribute('aria-hidden', terbuka ? 'false' : 'true');
        if (root.inert !== undefined) root.inert = !terbuka;
        if (terbuka && U.isMobile() && W.ui.isOpen()) W.ui.close();   // di HP, satu lembar bawah saja
        W.quick.refresh();
    }

    // ----- Legenda: jendela sendiri di bawah panel Informasi -----
    var jendelaLeg = h('aside', { 'class': 'wgf-legenda', 'aria-label': 'Legenda peta' });
    L.DomEvent.disableClickPropagation(jendelaLeg);
    L.DomEvent.disableScrollPropagation(jendelaLeg);
    mapEl.appendChild(h('div', { 'class': 'wgf wgf-kolom' }, [root, jendelaLeg]));
    secLeg.remove();

    var kotakLegenda = document.querySelector('.legenda');
    if (kotakLegenda) {
        var kepalaLeg = kotakLegenda.querySelector('.legenda-kepala');
        kepalaLeg.insertBefore(icon('list'), kepalaLeg.firstChild);
        jendelaLeg.appendChild(kotakLegenda);
    } else {
        jendelaLeg.remove();
    }

    /* ----- EDIT (Tahap 3): tombol "Info" bernama di kanan atas peta (menggantikan tombol cepat di bawah) ----- */
    var tombolInfo = h('button', {
        type: 'button', 'class': 'wgf-pbtn', title: 'Buka / tutup panel informasi', 'aria-label': 'Buka / tutup panel informasi',
        onclick: function (e) { e.currentTarget.blur(); setBuka(!terbuka); }
    }, [icon('info-circle'), h('span', { text: 'Info' })]);
    var kotakInfo = h('div', { 'class': 'leaflet-control wgf-pctl wgf-pctl--kanan' }, [tombolInfo]);
    L.DomEvent.disableClickPropagation(kotakInfo);
    var sudutKanan = mapEl.querySelector('.leaflet-top.leaflet-right');
    if (sudutKanan) sudutKanan.insertBefore(kotakInfo, sudutKanan.firstChild); else mapEl.appendChild(kotakInfo);

    // ----- Sambungan ke fitur lain -----
    W.on('select', function (e) {
        var rec = e && e.rec;
        if (rec) {
            kecNama = rec.kec || null;
            tampilTab('info');              // pilih titik bank -> panel terbuka dan pindah ke tab Info
        } else {
            kecNama = (W.kecamatan && W.kecamatan.current()) || null;
        }
        renderBank();
        renderKec();
    });
    W.on('kecamatan', function (nama) {
        var a = W.active();
        kecNama = nama || (a ? a.kec : null);
        renderKec();
        if (nama && !terbuka) setBuka(true);
    });
    W.on('sidebar', function (buka) {
        if (buka && U.isMobile() && terbuka) setBuka(false);
    });
    // Di HP, saat mode "klik peta" (cek jangkauan / bank terdekat) dimulai, panel ditutup supaya peta kelihatan
    W.on('mode', function (nama) {
        if (nama && U.isMobile() && terbuka) setBuka(false);
    });

    // Supaya hasil zoom ke kecamatan tidak tertutup panel kanan (laptop)
    var paddingAsli = U.viewPadding;
    if (typeof paddingAsli === 'function') {
        U.viewPadding = function (top) {
            var o = paddingAsli(top);
            if (terbuka && !U.isMobile()) {
                o.paddingBottomRight = [o.paddingBottomRight[0] + CFG.LEBAR_TOTAL, o.paddingBottomRight[1]];
            }
            return o;
        };
    }

    // Keadaan awal
    setBuka(!U.isMobile() && window.innerWidth >= CFG.BUKA_MIN_LEBAR);
    renderBank();
    renderKec();

    // Boleh dipanggil fitur lain
    W.kanan = { buka: setBuka, apakahBuka: function () { return terbuka; }, tab: tampilTab };
})();