(function () {
    'use strict';

    if (!window.WGF) { console.warn('[kecamatan.js] sidebar.js belum termuat.'); return; }
    var W = window.WGF, U = W.util, h = U.h, icon = U.icon, K = W.kec;
    if (!K.list.length) { console.warn('[kecamatan.js] Data poligon kecamatan tidak ditemukan (json_*Kecamatan*).'); return; }

    var CFG = { TUTUP_POPUP_POLIGON: true, ZOOM_MAKS: 15, GELAP: 0.34, WARNA_GELAP: '#071b2e' };

    /* pane khusus supaya sorotan berada di bawah titik bank (z-index 410 di peta.js) */
    var paneName = 'wgf-kec-pane';
    if (!map.getPane(paneName)) {
        var pn = map.createPane(paneName);
        pn.style.zIndex = 409;
        pn.style.pointerEvents = 'none';
    }

    var cur = null, layerGroup = null, card = null;

    function accent() { return U.cssVar('--f-accent', '#0072b2'); }

    function worldMask(k) {
        var world = [[-85, -180], [-85, 180], [85, 180], [85, -180]];
        var holes = k.polys.map(function (poly) {
            return poly[0].map(function (c) { return [c[1], c[0]]; });
        });
        return L.polygon([world].concat(holes), {
            pane: paneName, stroke: false, fillColor: CFG.WARNA_GELAP, fillOpacity: CFG.GELAP, interactive: false, fillRule: 'evenodd'
        });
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
        layerGroup = L.layerGroup([worldMask(k), outline]).addTo(map);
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

    /* klik area kecamatan di peta (bukan klik titik bank) */
    W.clicks.add(function (ctx) {
        if (ctx.bank) return false;
        var k = K.at(ctx.latlng);
        if (!k) { return false; }
        if (k !== cur) focus(k);
        if (CFG.TUTUP_POPUP_POLIGON) setTimeout(closeKecPopup, 0);
        return false;
    }, 50);

    W.on('filter', function () { if (cur) renderCard(); });
    W.on('reset', clear);

    W.kecamatan = { focus: focus, clear: clear, current: function () { return cur ? cur.name : null; } };
})();