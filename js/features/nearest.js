// EDIT (Putaran 3): marker lokasi tidak lagi di pane alat (penyebab ikut berputar) + label jarak di garis/rute
(function () {
    'use strict';

    if (!window.WGF) { console.warn('[nearest.js] sidebar.js belum termuat.'); return; }
    var W = window.WGF, U = W.util, h = U.h, icon = U.icon;

    var CFG = {
        JUMLAH: 5,
        ROUTE_URL: 'https://router.project-osrm.org/route/v1/driving/',   // {lng,lat;lng,lat}
        ROUTE_TIMEOUT_MS: 12000,
        GPS_TIMEOUT_MS: 12000
    };

    var TOOL_PANE = 'wgf-tool-pane';
    if (!map.getPane(TOOL_PANE)) map.createPane(TOOL_PANE).style.zIndex = 635;
    var MARKER_PANE = U.routeMarkerPane || 'wgf-near-marker-pane';
    if (!map.getPane(MARKER_PANE)) map.createPane(MARKER_PANE).style.zIndex = 640;

    var origin = null;          // { ll, src: 'gps' | 'peta', acc }
    var layers = null, meMarker = null, lineToNearest = null, routeLayer = null;
    var routeToken = 0, routeState = null;
    var busyGPS = false;

    function accent() { return U.cssVar('--f-accent', '#0072b2'); }
    function coord(ll) { return ll.lat.toFixed(5) + ', ' + ll.lng.toFixed(5); }
    function pendek(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; }   // TAMBAH

    /* ---- kartu di tab Analisis ----------------------------------------- */
    var panel = W.ui.tab('analisis', { label: 'Sekitarku', icon: 'location-arrow', order: 30 });
    var res = h('div', { 'class': 'wgf-nres', 'aria-live': 'polite' });
    var routeBox = h('div', { 'class': 'wgf-routebox', hidden: true, 'aria-live': 'polite' });
    var btnGPS = h('button', { type: 'button', 'class': 'wgf-btn wgf-btn--primary', onclick: useGPS }, [icon('location-arrow'), h('span', { text: 'Gunakan lokasi saya' })]);
    var btnPick = h('button', { type: 'button', 'class': 'wgf-btn', onclick: pickOnMap }, [icon('crosshairs'), h('span', { text: 'Pilih di peta' })]);
    var btnClear = h('button', { type: 'button', 'class': 'wgf-btn', hidden: true, onclick: reset }, [icon('times'), h('span', { text: 'Hapus' })]);

    var card = h('section', { 'class': 'wgf-card', id: 'wgf-nearest', 'aria-labelledby': 'wgf-nearest-h' }, [
        h('h3', { id: 'wgf-nearest-h' }, [icon('location-arrow'), 'Bank terdekat']),
        h('p', { 'class': 'wgf-help', text: 'Lihat 5 kantor bank terdekat dari lokasimu.' }),
        h('div', { 'class': 'wgf-acts' }, [btnGPS, btnPick, btnClear]),
        res, routeBox
    ]);
    panel.appendChild(card);

    /* ---- lokasi ---------------------------------------------------------- */
    function useGPS() {
        if (busyGPS) return;
        if (!navigator.geolocation) { U.clear(res).appendChild(note('Browser ini tidak mendukung GPS. Pakai “Pilih di peta”.', 'warn')); return; }
        W.mode.clear();
        busyGPS = true; setBusy(true);
        navigator.geolocation.getCurrentPosition(function (pos) {
            busyGPS = false; setBusy(false);
            setOrigin(L.latLng(pos.coords.latitude, pos.coords.longitude), 'gps', pos.coords.accuracy);
        }, function (err) {
            busyGPS = false; setBusy(false);
            var msg = err && err.code === 1 ? 'Izin lokasi ditolak. Aktifkan izin lokasi untuk situs ini di browser, atau pakai “Pilih di peta”.'
                : err && err.code === 3 ? 'Mencari lokasi terlalu lama. Coba lagi, atau pakai “Pilih di peta”.'
                : 'Lokasi tidak bisa didapat. Pakai “Pilih di peta”.';
            U.clear(res).appendChild(note(msg, 'warn'));
        }, { enableHighAccuracy: true, timeout: CFG.GPS_TIMEOUT_MS, maximumAge: 30000 });
    }
    function setBusy(b) {
        btnGPS.disabled = b;
        btnGPS.lastChild.textContent = b ? 'Mencari lokasi…' : 'Gunakan lokasi saya';
    }

    function pickOnMap() {
        W.mode.set('nearest', {
            hint: 'Klik lokasimu di peta',
            onClick: function (ctx) { setOrigin(ctx.latlng, 'peta'); W.mode.clear('nearest'); },
            onExit: function () { btnPick.classList.remove('is-on'); }
        });
        btnPick.classList.add('is-on');
        if (U.isMobile()) W.ui.close();
    }

    function setOrigin(ll, src, acc) {
        origin = { ll: ll, src: src, acc: acc || null };
        clearRoute();
        drawOrigin();
        render();
        W.ui.show('analisis');
        var pool = W.nearest(ll, CFG.JUMLAH);
        if (pool.length) {
            var b = L.latLngBounds([ll]);
            pool.slice(0, 3).forEach(function (n) { b.extend(n.rec.ll); });
            var o = U.viewPadding(90); o.maxZoom = 16; o.duration = 0.7;
            map.flyToBounds(b.pad(0.1), o);
        } else {
            map.flyTo(ll, Math.max(map.getZoom(), 14), { duration: 0.7 });
        }
    }

    function ensureLayers() {
        if (!layers) layers = L.layerGroup().addTo(map);
        return layers;
    }

    function drawOrigin() {
        var g = ensureLayers();
        g.clearLayers();
        meMarker = null; lineToNearest = null;
        if (!origin) return;
        if (origin.src === 'gps' && origin.acc && origin.acc < 3000) {
            L.circle(origin.ll, { pane: TOOL_PANE, radius: origin.acc, color: accent(), weight: 1, fillColor: accent(), fillOpacity: 0.1, interactive: false }).addTo(g);
        }
        // GANTI (Putaran 3): "pane: TOOL_PANE" dihapus dari marker ini, supaya memakai pane titik yang tidak ikut berputar
        meMarker = L.marker(origin.ll, {
            draggable: true, keyboard: false, title: 'Lokasimu (geser untuk memindahkan)', zIndexOffset: 800,
            pane: MARKER_PANE,
            icon: L.divIcon({ className: 'wgf-me wgf-me--' + origin.src, html: '<span></span>', iconSize: [28, 28] })
        }).addTo(g);
        meMarker.on('dragend', function () { setOriginQuiet(meMarker.getLatLng()); });
        drawLine();
    }

    // GANTI (Putaran 3): garis putus-putus ke bank terdekat sekarang punya label jarak
    function drawLine() {
        if (lineToNearest) { ensureLayers().removeLayer(lineToNearest); lineToNearest = null; }
        if (!origin || routeLayer) return;
        var n = W.nearest(origin.ll, 1)[0];
        if (!n) return;
        var isi = [
            L.polyline([origin.ll, n.rec.ll], {
                pane: TOOL_PANE, color: '#28365d', weight: 18, opacity: 0.2,
                lineCap: 'round', lineJoin: 'round', interactive: false,
                className: 'wgf-route-ground'
            }),
            L.polyline([origin.ll, n.rec.ll], {
                pane: TOOL_PANE, color: '#ffffff', weight: 8, opacity: 0.78,
                lineCap: 'round', lineJoin: 'round', interactive: false,
                className: 'wgf-route-casing'
            }),
            L.polyline([origin.ll, n.rec.ll], {
                pane: TOOL_PANE, color: accent(), weight: 3.5, dashArray: '7 8',
                opacity: 0.96, lineCap: 'round', lineJoin: 'round',
                interactive: false, className: 'wgf-route-line wgf-route-line--preview'
            })
        ];
        isi.push(L.marker(n.rec.ll, {
            pane: MARKER_PANE,
            icon: L.divIcon({
                className: 'wgf-rno',
                html: '<span>1</span>',
                iconSize: [30, 30],
                iconAnchor: [15, 34]
            }),
            interactive: false, keyboard: false, zIndexOffset: 700
        }));
        if (U.tag && U.titikPada) {
            isi.push(U.tag(
                U.titikPada([origin.ll, n.rec.ll], 0.5),
                1, accent(), pendek(n.rec.name, 26), 650,
                U.fmtDist(n.d) + ' · jarak lurus', 'nearest'
            ));
        }
        lineToNearest = L.layerGroup(isi).addTo(ensureLayers());
    }

    function setOriginQuiet(ll) {      // setelah pin digeser: hitung ulang tanpa terbang
        origin = { ll: ll, src: 'peta', acc: null };
        clearRoute();
        drawLine();
        render();
    }

    /* ---- hasil ----------------------------------------------------------- */
    function note(text, cls) { return h('p', { 'class': 'wgf-note' + (cls ? ' wgf-note--' + cls : ''), text: text }); }

    function render() {
        U.clear(res);
        btnClear.hidden = !origin;
        btnPick.classList.toggle('is-on', W.mode.current() === 'nearest');
        if (!origin) return;
        var pool = W.visible();
        var srcLabel = origin.src === 'gps' ? 'Lokasi GPS' + (origin.acc ? ', akurasi ±' + U.fmtNum(origin.acc) + ' m' : '') : 'Titik yang kamu pilih';
        var kec = W.kec.at(origin.ll);
        res.appendChild(h('div', { 'class': 'wgf-origin', 'data-source': origin.src }, [
            icon(origin.src === 'gps' ? 'location-arrow' : 'crosshairs'),
            h('div', {}, [
                h('b', { text: kec ? 'Kecamatan ' + kec.name.replace(/^Banjarmasin\s+/, 'Banjarmasin ') : 'Di luar batas Kota Banjarmasin' }),
                h('small', { text: srcLabel })
            ])
        ]));
        if (!kec && W.kec.list.length) res.appendChild(note('Lokasi ini di luar Kota Banjarmasin; jarak tetap dihitung ke kantor di kota.', 'warn'));
        if (!pool.length) {
            res.appendChild(note('Tidak ada kantor yang tampil. Hapus filter untuk mencari lagi.', 'warn'));
            res.appendChild(h('button', { type: 'button', 'class': 'wgf-link', text: 'Hapus filter', onclick: W.resetFilter }));
            return;
        }
        var list = W.nearest(origin.ll, CFG.JUMLAH, pool);
        var scope = W.filterActive() ? 'Hanya dari ' + pool.length + ' kantor yang tampil (filter aktif). ' : '';
        res.appendChild(h('p', { 'class': 'wgf-scope' }, [
            scope + 'Jarak diukur lurus. Tekan ikon jalan untuk melihat rutenya. ',
            W.filterActive() ? h('button', { type: 'button', 'class': 'wgf-link', text: 'Pakai semua kantor', onclick: W.resetFilter }) : null
        ]));
        var ol = h('div', { 'class': 'wgf-blist', role: 'list' });
        list.forEach(function (n, i) {
            var row = U.bankRow(n.rec, U.fmtDist(n.d), [
                h('button', { type: 'button', 'class': 'wgf-mini', title: 'Lihat di peta', 'aria-label': 'Lihat ' + n.rec.name + ' di peta', onclick: function () { W.focusBank(n.rec); } }, [icon('search')]),
                h('button', { type: 'button', 'class': 'wgf-mini wgf-mini--route', title: 'Rute ke sini', 'aria-label': 'Rute ke ' + n.rec.name, onclick: function () { route(n.rec, n.d); } }, [icon('road')])
            ], i + 1);
            row.setAttribute('role', 'listitem');
            if (routeState && routeState.rec === n.rec) row.classList.add('is-route');
            ol.appendChild(row);
        });
        res.appendChild(ol);
    }

    /* ---- rute (#16) ------------------------------------------------------ */
    function clearRoute() {
        routeToken++;
        routeState = null;
        if (routeLayer) { ensureLayers().removeLayer(routeLayer); routeLayer = null; }
        routeBox.hidden = true;
        routeBox.removeAttribute('data-source');
        U.clear(routeBox);
    }

    function showRouteBox(kids) {
        U.clear(routeBox); routeBox.hidden = false;
        kids.forEach(function (k) { if (k) routeBox.appendChild(k); });
        if (routeBox.scrollIntoView) routeBox.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }

    function drawRoute(latlngs, dashed, rec, detail) {
        if (routeLayer) ensureLayers().removeLayer(routeLayer);
        if (lineToNearest) { ensureLayers().removeLayer(lineToNearest); lineToNearest = null; }
        var casing = L.polyline(latlngs, {
            pane: TOOL_PANE, color: '#ffffff', weight: dashed ? 8 : 12,
            opacity: 0.82, lineCap: 'round', lineJoin: 'round',
            interactive: false, className: 'wgf-route-casing'
        });
        var main = L.polyline(latlngs, {
            pane: TOOL_PANE, color: accent(), weight: dashed ? 3.5 : 6,
            opacity: 0.98, dashArray: dashed ? '8 9' : null,
            lineCap: 'round', lineJoin: 'round', interactive: false,
            className: 'wgf-route-line' + (dashed ? ' wgf-route-line--preview' : '')
        });
        var isi = [
            L.polyline(latlngs, {
                pane: TOOL_PANE, color: '#28365d', weight: dashed ? 14 : 20,
                opacity: 0.2, dashArray: dashed ? '8 9' : null,
                lineCap: 'round', lineJoin: 'round', interactive: false,
                className: 'wgf-route-ground'
            }),
            casing, main
        ];
        if (!dashed) {
            isi.push(L.polyline(latlngs, {
                pane: TOOL_PANE, color: '#ffffff', weight: 2, opacity: 0.7,
                dashArray: '1 13', lineCap: 'round', lineJoin: 'round',
                interactive: false, className: 'wgf-route-flow'
            }));
        }
        if (rec) {
            isi.push(L.marker(rec.ll, {
                pane: MARKER_PANE,
                icon: L.divIcon({
                    className: 'wgf-rno',
                    html: '<span>1</span>',
                    iconSize: [30, 30],
                    iconAnchor: [15, 34]
                }),
                interactive: false, keyboard: false, zIndexOffset: 700
            }));
        }
        if (rec && U.tag && U.titikPada) {
            isi.push(U.tag(
                U.titikPada(latlngs, 0.5),
                1, accent(), pendek(rec.name, 26), 650, detail, 'nearest'
            ));
        }
        routeLayer = L.layerGroup(isi).addTo(ensureLayers());
        var o = U.viewPadding(90); o.maxZoom = 17;
        map.flyToBounds(L.latLngBounds(latlngs).pad(0.08), Object.assign(o, { duration: 0.7 }));
    }

    function route(rec, straight) {
        if (!origin) return;
        var token = ++routeToken;
        routeState = { rec: rec };
        routeBox.setAttribute('data-source', origin.src);
        render();
        showRouteBox([h('p', { 'class': 'wgf-note' }, [icon('spinner'), ' Mencari rute ke ' + rec.name + '…'])]);
        var url = CFG.ROUTE_URL + origin.ll.lng + ',' + origin.ll.lat + ';' + rec.ll.lng + ',' + rec.ll.lat + '?overview=full&geometries=geojson';
        var ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
        var timer = setTimeout(function () { if (ctl) ctl.abort(); }, CFG.ROUTE_TIMEOUT_MS);
        fetch(url, ctl ? { signal: ctl.signal } : undefined).then(function (r) {
            if (!r.ok) throw new Error('HTTP ' + r.status);
            return r.json();
        }).then(function (j) {
            clearTimeout(timer);
            if (token !== routeToken) return;
            var rt = j && j.routes && j.routes[0];
            if (!rt || !rt.geometry) throw new Error('rute kosong');
            var pts = rt.geometry.coordinates.map(function (c) { return [c[1], c[0]]; });
            var min = Math.max(1, Math.round(rt.duration / 60));
            drawRoute(pts, false, rec, U.fmtDist(rt.distance) + ' · ±' + min + ' mnt · via jalan');
            showRouteBox([
                h('div', { 'class': 'wgf-route-h' }, [icon('road'), h('b', { text: 'Rute ke ' + rec.name })]),
                h('div', { 'class': 'wgf-route-n' }, [
                    h('div', {}, [h('b', { text: U.fmtDist(rt.distance) }), h('span', { text: 'jarak lewat jalan' })]),
                    h('div', {}, [h('b', { text: '±' + min + ' mnt' }), h('span', { text: 'naik kendaraan' })])
                ]),
                h('button', { type: 'button', 'class': 'wgf-link', text: 'Hapus rute', onclick: function () { clearRoute(); drawLine(); render(); } })
            ]);
        }).catch(function (err) {
            clearTimeout(timer);
            if (token !== routeToken) return;
            console.warn('[nearest.js] rute jalan gagal:', err && err.message);
            var jarakLurus = straight != null ? straight : origin.ll.distanceTo(rec.ll);
            drawRoute([origin.ll, rec.ll], true, rec, U.fmtDist(jarakLurus) + ' · garis lurus');
            showRouteBox([
                h('div', { 'class': 'wgf-route-h' }, [icon('exclamation-triangle'), h('b', { text: 'Rute jalan belum bisa dimuat' })]),
                h('p', { 'class': 'wgf-note wgf-note--warn', text: 'Layanan rute tidak bisa dihubungi (cek koneksi internet). Ditampilkan garis lurus ' + U.fmtDist(jarakLurus) + ' ke ' + rec.name + '.' }),
                h('button', { type: 'button', 'class': 'wgf-link', text: 'Coba lagi', onclick: function () { route(rec, straight); } })
            ]);
        });
    }

    /* ---- hapus semua ------------------------------------------------------ */
    function reset() {
        clearRoute();
        origin = null;
        if (layers) { map.removeLayer(layers); layers = null; }
        meMarker = null; lineToNearest = null;
        W.mode.clear('nearest');
        render();
        W.quick.refresh();
    }

    W.on('filter', function () { if (origin) { clearRoute(); drawLine(); render(); } });
    W.on('mode', render);
    W.on('reset', reset);

    W.quick.add({
        id: 'nearest', group: 'tools', order: 50, label: 'Terdekat', icon: 'location-arrow',
        title: 'Cari bank terdekat dari lokasi saya',
        pressed: function () { return !!origin; },
        onClick: function () { W.ui.show('analisis'); card.scrollIntoView && card.scrollIntoView({ block: 'nearest' }); useGPS(); }
    });

    render();
    W.nearestTool = { setOrigin: function (ll) { setOrigin(L.latLng(ll), 'peta'); }, route: route, clear: reset, origin: function () { return origin; } };
})();