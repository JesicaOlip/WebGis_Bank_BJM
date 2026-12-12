// EDIT (Putaran 3): pin tidak lagi di pane alat (penyebab ikut berputar) + label radius & jarak terdekat
(function () {
    'use strict';

    if (!window.WGF) { console.warn('[coverage.js] sidebar.js belum termuat.'); return; }
    var W = window.WGF, U = W.util, h = U.h, icon = U.icon;

    var TOOL_PANE = 'wgf-tool-pane';
    if (!map.getPane(TOOL_PANE)) map.createPane(TOOL_PANE).style.zIndex = 635;

    var RADIUS = function () { return W.config.RADIUS_M || 2500; };
    var MAKS_BARIS = 8;
    var MAKS_CINCIN = 12;

    var pin = null, circle = null, ringGroup = null, nearLine = null, point = null;
    var QGIS_LAYER = (function () {                    // layer "Jangkauan Bank (2,5 km)" bawaan qgis2web, kalau ada
        var k = Object.keys(window).filter(function (n) { return /^layer_JangkauanBank/i.test(n); })[0];
        return k ? window[k] : null;
    })();

    var panel = W.ui.tab('analisis', { label: 'Analisis', icon: 'bullseye', order: 30 });
    var res = h('div', { 'class': 'wgf-cres', 'aria-live': 'polite' });
    var btnPick = h('button', { type: 'button', 'class': 'wgf-btn wgf-btn--primary', onclick: start }, [icon('bullseye'), h('span', { text: 'Pilih titik di peta' })]);
    var btnClear = h('button', { type: 'button', 'class': 'wgf-btn', hidden: true, onclick: clearAll }, [icon('times'), h('span', { text: 'Hapus' })]);
    var layerBtn = QGIS_LAYER ? h('button', {
        type: 'button', 'class': 'wgf-link wgf-layerlink', 'aria-pressed': 'false', onclick: toggleQgisLayer
    }, [icon('eye'), document.createTextNode(' Tampilkan area jangkauan semua bank')]) : null;

    var title = 'Cek jangkauan ' + U.fmtNum(RADIUS() / 1000, 1) + ' km';
    var card = h('section', { 'class': 'wgf-card', id: 'wgf-coverage', 'aria-labelledby': 'wgf-coverage-h' }, [
        h('h3', { id: 'wgf-coverage-h' }, [icon('bullseye'), title]),
        h('p', { 'class': 'wgf-help', text: 'Klik sembarang titik di peta untuk melihat apakah ada kantor bank dalam radius ' + U.fmtNum(RADIUS() / 1000, 1) + ' km, dan berapa jumlahnya.' }),
        h('div', { 'class': 'wgf-acts' }, [btnPick, btnClear]),
        res
    ]);
    if (layerBtn) card.appendChild(h('div', { 'class': 'wgf-layerrow' }, [layerBtn]));
    panel.appendChild(card);

    function toggleQgisLayer() {
        if (!QGIS_LAYER) return;
        if (map.hasLayer(QGIS_LAYER)) map.removeLayer(QGIS_LAYER); else map.addLayer(QGIS_LAYER);
        syncLayerBtn();
    }
    function syncLayerBtn() {
        if (!layerBtn) return;
        var on = map.hasLayer(QGIS_LAYER);
        layerBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
        layerBtn.lastChild.textContent = on ? ' Sembunyikan area jangkauan semua bank' : ' Tampilkan area jangkauan semua bank';
    }
    if (QGIS_LAYER) { map.on('layeradd layerremove', function (e) { if (e.layer === QGIS_LAYER) syncLayerBtn(); }); syncLayerBtn(); }

    /* ---- mode klik ------------------------------------------------------- */
    function start() {
        W.mode.set('coverage', {
            hint: 'Klik titik yang ingin dicek · klik lagi untuk memindahkan',
            onClick: function (ctx) { place(ctx.latlng, true); },
            onExit: function () { btnPick.classList.remove('is-on'); W.quick.refresh(); }
        });
        btnPick.classList.add('is-on');
        W.ui.show('analisis');
        if (U.isMobile()) W.ui.close();
    }

    /* ---- analisis -------------------------------------------------------- */
    function analyze(ll) {
        var pool = W.visible(), r = RADIUS();
        var all = W.nearest(ll, 0, pool);
        var inside = all.filter(function (n) { return n.d <= r; });
        var byJenis = {};
        inside.forEach(function (n) { byJenis[n.rec.jenis] = (byJenis[n.rec.jenis] || 0) + 1; });
        return { pool: pool, all: all, inside: inside, nearest: all[0] || null, byJenis: byJenis, kec: W.kec.at(ll) };
    }

    function pinIcon(ok) {
        return L.divIcon({
            className: 'wgf-pin ' + (ok ? 'wgf-pin--ok' : 'wgf-pin--no'),
            html: '<i class="fas fa-map-marker-alt" aria-hidden="true"></i>',
            iconSize: [36, 44], iconAnchor: [18, 42]
        });
    }

    function statusColor(ok) { return U.cssVar(ok ? '--f-good' : '--f-low', ok ? '#2e7d32' : '#c2410c'); }

    function place(ll, fly) {
        point = ll;
        var a = analyze(ll), ok = a.inside.length > 0;
        if (!pin) {
            // GANTI (Putaran 3): "pane: TOOL_PANE" dihapus dari pin, supaya memakai pane titik yang tidak ikut berputar
            pin = L.marker(ll, { draggable: true, keyboard: false, title: 'Titik yang dicek (geser untuk memindahkan)', zIndexOffset: 900, icon: pinIcon(ok) }).addTo(map);
            pin.on('dragend', function () { place(pin.getLatLng(), false); });
        } else { pin.setLatLng(ll); pin.setIcon(pinIcon(ok)); }
        var col = statusColor(ok);
        if (!circle) circle = L.circle(ll, { pane: TOOL_PANE, radius: RADIUS(), weight: 2, dashArray: '8 6', fillOpacity: 0.12, interactive: false }).addTo(map);
        circle.setLatLng(ll); circle.setStyle({ color: col, fillColor: col });

        if (!ringGroup) ringGroup = L.layerGroup().addTo(map);
        ringGroup.clearLayers(); nearLine = null;
        if (a.inside.length <= MAKS_CINCIN) {      // kalau terlalu banyak, cincin malah menutupi peta
            a.inside.forEach(function (n) {
                L.circleMarker(n.rec.ll, { pane: TOOL_PANE, radius: 12, color: col, weight: 3, fill: false, interactive: false }).addTo(ringGroup);
            });
        }
        if (a.nearest && !ok) {
            nearLine = L.polyline([ll, a.nearest.rec.ll], { pane: TOOL_PANE, color: col, weight: 2.5, dashArray: '6 7', interactive: false }).addTo(ringGroup);
            // TAMBAH (Putaran 3): label jarak di garis ke bank terdekat
            if (U.tag && U.titikPada) U.tag(U.titikPada([ll, a.nearest.rec.ll], 0.5), null, null, 'Terdekat ' + U.fmtDist(a.nearest.d)).addTo(ringGroup);
        }
        // TAMBAH (Putaran 3): label radius di tepi atas lingkaran
        if (U.tag) U.tag(L.latLng(ll.lat + RADIUS() / 111320, ll.lng), null, null, 'Radius ' + U.fmtNum(RADIUS() / 1000, 1) + ' km').addTo(ringGroup);

        render(a);
        btnClear.hidden = false;
        W.quick.refresh();
        map.closePopup();
        if (fly) {
            var b = circle.getBounds();
            var o = U.viewPadding(90); o.maxZoom = 15; o.duration = 0.6;
            // hanya geser kalau lingkaran belum terlihat utuh
            if (!map.getBounds().pad(-0.05).contains(b)) map.flyToBounds(b.pad(0.1), o);
        }
    }

    function render(a) {
        U.clear(res);
        if (!point) return;
        a = a || analyze(point);
        var ok = a.inside.length > 0, r = RADIUS();
        if (!a.pool.length) {
            res.appendChild(h('p', { 'class': 'wgf-note wgf-note--warn', text: 'Tidak ada kantor yang tampil. Hapus filter untuk mengecek jangkauan.' }));
            res.appendChild(h('button', { type: 'button', 'class': 'wgf-link', text: 'Hapus filter', onclick: W.resetFilter }));
            return;
        }
        var head = ok
            ? [icon('check-circle'), h('div', {}, [h('b', { text: 'Terjangkau' }), h('small', { text: a.inside.length + ' kantor bank dalam radius ' + U.fmtNum(r / 1000, 1) + ' km' })])]
            : [icon('times-circle'), h('div', {}, [h('b', { text: 'Belum terjangkau' }), h('small', { text: a.nearest ? 'Kantor terdekat ' + U.fmtDist(a.nearest.d) + ' (' + U.fmtDist(a.nearest.d - r) + ' di luar radius)' : '' })])];
        res.appendChild(h('div', { 'class': 'wgf-status ' + (ok ? 'wgf-status--ok' : 'wgf-status--no'), role: 'status' }, head));

        res.appendChild(h('div', { 'class': 'wgf-origin' }, [
            icon('map-pin'),
            h('div', {}, [
                h('b', { text: a.kec ? 'Kecamatan ' + a.kec.name.replace(/^Banjarmasin\s+/, 'Banjarmasin ') : 'Di luar batas Kota Banjarmasin' }),
                h('small', { text: point.lat.toFixed(5) + ', ' + point.lng.toFixed(5) })
            ])
        ]));
        if (!a.kec && W.kec.list.length) res.appendChild(h('p', { 'class': 'wgf-note wgf-note--warn', text: 'Titik ini di luar Kota Banjarmasin. Hasil hanya menghitung kantor di dalam kota.' }));

        if (ok) {
            var parts = Object.keys(W.config.JENIS).filter(function (j) { return a.byJenis[j]; }).map(function (j) {
                return h('span', { 'class': 'wgf-sleg-i' }, [h('i', { style: { background: U.jenisColor(j) }, 'aria-hidden': 'true' }), U.jenisLabel(j) + ' ', h('b', { text: String(a.byJenis[j]) })]);
            });
            res.appendChild(h('div', { 'class': 'wgf-sleg wgf-cmix' }, parts));
            var list = h('div', { 'class': 'wgf-blist', role: 'list' });
            a.inside.slice(0, MAKS_BARIS).forEach(function (n, i) {
                var row = U.bankRow(n.rec, U.fmtDist(n.d), [
                    h('button', { type: 'button', 'class': 'wgf-mini', title: 'Lihat di peta', 'aria-label': 'Lihat ' + n.rec.name + ' di peta', onclick: function () { W.focusBank(n.rec); } }, [icon('search')])
                ], i + 1);
                row.setAttribute('role', 'listitem');
                list.appendChild(row);
            });
            res.appendChild(list);
            if (a.inside.length > MAKS_BARIS) res.appendChild(h('p', { 'class': 'wgf-more', text: '+ ' + (a.inside.length - MAKS_BARIS) + ' kantor lain dalam radius' }));
        } else if (a.nearest) {
            res.appendChild(h('div', { 'class': 'wgf-blist', role: 'list' }, [
                U.bankRow(a.nearest.rec, U.fmtDist(a.nearest.d), [
                    h('button', { type: 'button', 'class': 'wgf-mini', title: 'Lihat di peta', 'aria-label': 'Lihat ' + a.nearest.rec.name + ' di peta', onclick: function () { W.focusBank(a.nearest.rec); } }, [icon('search')])
                ], 1)
            ]));
        }
        res.appendChild(h('p', { 'class': 'wgf-scope', text: (W.filterActive() ? 'Dihitung dari ' + a.pool.length + ' kantor yang tampil (filter aktif). ' : 'Dihitung dari semua ' + a.pool.length + ' kantor. ') + 'Jarak garis lurus.' }));
        if (W.filterActive()) res.lastChild.appendChild(h('button', { type: 'button', 'class': 'wgf-link', text: 'Pakai semua kantor', onclick: W.resetFilter }));
    }

    function clearAll() {
        W.mode.clear('coverage');
        [pin, circle].forEach(function (l) { if (l) map.removeLayer(l); });
        if (ringGroup) map.removeLayer(ringGroup);
        pin = circle = ringGroup = nearLine = point = null;
        btnClear.hidden = true;
        render();
        W.quick.refresh();
    }

    W.on('filter', function () { if (point) place(point, false); });
    W.on('reset', clearAll);

    W.quick.add({
        id: 'coverage', group: 'tools', order: 51, label: 'Cek ' + U.fmtNum(RADIUS() / 1000, 1) + ' km', icon: 'bullseye',
        title: 'Cek jangkauan ' + U.fmtNum(RADIUS() / 1000, 1) + ' km: klik titik di peta',
        pressed: function () { return W.mode.current() === 'coverage'; },
        onClick: function () { if (W.mode.current() === 'coverage') W.mode.clear('coverage'); else start(); }
    });

    W.coverageTool = { check: function (ll) { place(L.latLng(ll), true); }, clear: clearAll, point: function () { return point; } };
})();