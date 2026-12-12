(function () {
    'use strict';

    if (!window.WGF) { console.warn('[kecamatan.js] sidebar.js belum termuat.'); return; }
    var W = window.WGF, U = W.util, h = U.h, icon = U.icon, K = W.kec;
    if (!K.list.length) { console.warn('[kecamatan.js] Data poligon kecamatan tidak ditemukan (json_*Kecamatan*).'); return; }

    var CFG = Object.assign({
        TUTUP_POPUP_POLIGON: true,
        ZOOM_MAKS: 15,              // zoom terdekat saat PERTAMA kali memilih kecamatan (muat satu kecamatan)
        redupOpacity: 0.7,
        warnaRedup: 'auto',
        sinar: true,
        denyut: true,
        tebalGaris: 3.5,
        zoomKlikMaks: 18,
        langkahZoom: 2,
        matikanZoomDobelKlik: true,
        // tampilan awal = sama dengan fitBounds di peta.js
        tampilanAwal: [[-3.4596243827055106, 114.5510606957152], [-3.3186439655088087, 114.72518824910534]]
    }, (window.CONFIG && CONFIG.kecamatanSorot) || {});

    /* pane khusus supaya sorotan berada di bawah titik bank (pane bank z-index 409-411 di peta.js) */
    var paneName = 'wgf-kec-pane';        // lapisan peredup
    var paneGlow = 'wgf-kec-glow';        // TAMBAH: lapisan sinar (di atas peredup)
    if (!map.getPane(paneName)) {
        var pn = map.createPane(paneName);
        pn.style.zIndex = 408;            // GANTI: dari 409 jadi 408 supaya titik bank BPD tidak ikut meredup
        pn.style.pointerEvents = 'none';
    }
    if (!map.getPane(paneGlow)) {         // TAMBAH
        var pg = map.createPane(paneGlow);
        pg.style.zIndex = 408;
        pg.style.pointerEvents = 'none';
        pg.classList.add('wgf-kec-glow-pane');
        if (CFG.denyut) pg.classList.add('denyut');
    }

    var cur = null, layerGroup = null, card = null;

    function accent() { return U.cssVar('--f-accent', '#0072b2'); }

       /* TAMBAH: warna peredup. 'auto' = ikut warna latar peta (terang -> memudar, gelap -> menggelap) */
    function warnaRedup() {
        if (CFG.warnaRedup && CFG.warnaRedup !== 'auto') return CFG.warnaRedup;
        var c = getComputedStyle(map.getContainer()).backgroundColor || '';
        var m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s\/]+([\d.]+))?/i.exec(c);
        if (m && (m[4] === undefined || parseFloat(m[4]) > 0.5)) return 'rgb(' + m[1] + ',' + m[2] + ',' + m[3] + ')';
        return '#e4eaf2';
    }

    /* GANTI: peredup seluruh peta kecuali kecamatan terpilih (lubang) */
    function worldMask(k) {
        var world = [[-85, -180], [-85, 180], [85, 180], [85, -180]];
        var holes = k.polys.map(function (poly) {
            return poly[0].map(function (c) { return [c[1], c[0]]; });
        });
        return L.polygon([world].concat(holes), {
            pane: paneName, stroke: false, fillColor: warnaRedup(), fillOpacity: CFG.redupOpacity, interactive: false, fillRule: 'evenodd'
        });
    }

    /* TAMBAH: garis tepi bersinar = beberapa garis bertumpuk (lebar+tipis di bawah, tipis+pekat di atas) */
    function sinar(k) {
        var warna = accent();
        var garis = function (warnaGaris, tebal, opacity) {
            return L.geoJSON(k.feature, {
                pane: paneGlow, interactive: false,
                style: { color: warnaGaris, weight: tebal, opacity: opacity, fill: false, lineJoin: 'round', lineCap: 'round' }
            });
        };
        if (!CFG.sinar) return [garis(warna, CFG.tebalGaris, 1)];      // tanpa sinar: garis biasa
        return [
            garis(warna, 18, 0.10),                 // cahaya luar paling lebar & tipis
            garis(warna, 11, 0.18),
            garis(warna, 6, 0.32),
            garis(warna, CFG.tebalGaris, 1),        // garis inti
            garis('#ffffff', 1.2, 0.85)             // kilau putih tipis di tengah garis
        ];
    }
    function stats(k) {
        var vis = W.visible().filter(function (r) { return r.kec === k.name; });
        var all = W.records.filter(function (r) { return r.kec === k.name; });
        var by = function (t) { return vis.filter(function (r) { return r.kantor === t; }).length; };
        // peringkat jumlah kantor (dari data yang tampil)
        var counts = K.list.map(function (x) {
            return { name: x.name, n: W.visible().filter(function (r) { return r.kec === x.name; }).length };
        }).sort(function (a, b) { return b.n - a.n; });
        var rank = 1 + counts.filter(function (c) { return c.n > vis.length; }).length;
        return {
            n: vis.length, total: all.length, kcu: by('KCU'), kcp: by('KCP'), unit: by('Unit'),
            density: k.areaKm2 ? vis.length / k.areaKm2 : 0, rank: rank, of: K.list.length
        };
    }

    function renderCard() {
        if (card && card.parentNode) card.parentNode.removeChild(card);
        card = null;
        if (!cur) return;
        var s = stats(cur);
        var cell = function (v, l) { return h('div', {}, [h('b', { text: v }), h('span', { text: l })]); };
        card = h('div', { 'class': 'wgf wgf-kecbox', role: 'dialog', 'aria-label': 'Kecamatan ' + cur.name }, [
            h('div', { 'class': 'wgf-kecbox-h' }, [
                h('div', {}, [
                    h('b', { text: 'Kecamatan ' + cur.name.replace(/^Banjarmasin\s+/, 'Banjarmasin ') }),
                    h('small', { text: 'Luas ' + U.fmtNum(cur.areaKm2, 1) + ' km² · ' + U.fmtNum(s.density, 2) + ' kantor/km² · peringkat ' + s.rank + ' dari ' + s.of })
                ]),
                h('button', { type: 'button', 'class': 'wgf-kecbox-x', 'aria-label': 'Tutup sorotan kecamatan', title: 'Tutup', onclick: clear }, [icon('times')])
            ]),
            h('div', { 'class': 'wgf-kecbox-g' }, [
                cell(String(s.n) + (W.filterActive() ? ' / ' + s.total : ''), 'Kantor'),
                cell(String(s.kcu), 'KCU'), cell(String(s.kcp), 'KCP'), cell(String(s.unit), 'Unit')
            ]),
            h('div', { 'class': 'wgf-kecbox-a' }, [
                h('button', { type: 'button', 'class': 'wgf-btn wgf-btn--primary', onclick: function () { W.setFilter({ kec: [cur.name] }); W.ui.show('daftar'); } }, [icon('list-ul'), 'Lihat kantor di sini'])
            ])
        ]);
        L.DomEvent.disableClickPropagation(card);
        L.DomEvent.disableScrollPropagation(card);
        map.getContainer().appendChild(card);
    }

    function focus(name, opts) {
        var k = typeof name === 'string' ? K.get(name) : name;
        if (!k) return false;
        opts = opts || {};
        if (cur === k && !opts.force) return true;
        if (layerGroup) { map.removeLayer(layerGroup); layerGroup = null; }
        cur = k;
        var outline = L.geoJSON(k.feature, {
            pane: paneName, interactive: false,
            style: { color: accent(), weight: 3.5, fill: false, opacity: 1 }
        });
        var sinarLayers = sinar(k);
        layerGroup = L.layerGroup([worldMask(k)].concat(sinar(k))).addTo(map);
        renderCard();
        if (opts.zoom !== false) {
            var o = U.viewPadding(150);
            o.maxZoom = CFG.ZOOM_MAKS; o.duration = 0.7;
            map.flyToBounds(k.bounds, o);
        }
        W.emit('kecamatan', k.name);
        return true;
    }

    function clear() {
        if (!cur) return;
        cur = null;
        if (layerGroup) { map.removeLayer(layerGroup); layerGroup = null; }
        renderCard();
        W.emit('kecamatan', null);
    }

    /* Popup tabel bawaan qgis2web untuk poligon kecamatan isinya sama dengan kartu di atas
     * dan menumpuk dengannya, jadi ditutup. Popup titik bank tidak disentuh. */
    function closeKecPopup() {
        var pop = map._popup, src = pop && pop._source;
        if (pop && src && !W.recOfLayer(src)) map.closePopup(pop);
    }

        /* TAMBAH (Tahap 5): zoom bertahap tiap klik */
    var kunci = false;                       // cegah klik beruntun selagi peta masih bergerak
    function kunciSebentar(ms) {
        kunci = true;
        setTimeout(function () { kunci = false; }, ms || 850);
    }

    function kembaliKeAwal() {
        clear();                              // lepas sorotan kecamatan
        kunciSebentar(1000);
        var o = U.viewPadding(40);
        o.duration = 0.9;
        map.flyToBounds(L.latLngBounds(CFG.tampilanAwal), o);
    }

    function zoomBertahap(latlng) {
        var maks = Math.min(CFG.zoomKlikMaks, map.getMaxZoom());
        var z = map.getZoom();
        if (z >= maks - 0.01) { kembaliKeAwal(); return; }      // sudah mentok -> kembali ke awal
        kunciSebentar();
        map.flyTo(latlng, Math.min(z + CFG.langkahZoom, maks), { duration: 0.7 });
    }

    /* GANTI: klik area kecamatan di peta (bukan klik titik bank) */
    W.clicks.add(function (ctx) {
        if (ctx.bank) return false;
        var k = K.at(ctx.latlng);
        if (!k) { return false; }
        if (CFG.TUTUP_POPUP_POLIGON) setTimeout(closeKecPopup, 0);
        if (kunci) return false;
        if (k !== cur) { kunciSebentar(); focus(k); return false; }   // klik pertama: pilih + zoom ke kecamatan
        zoomBertahap(ctx.latlng);                                     // klik berikutnya: makin dekat / kembali
        return false;
    }, 50);

    if (CFG.matikanZoomDobelKlik) map.doubleClickZoom.disable();       // TAMBAH

    W.on('filter', function () { if (cur) renderCard(); });
    W.on('reset', clear);

    W.kecamatan = { focus: focus, clear: clear, current: function () { return cur ? cur.name : null; } };
})();