// ===== Rute ke kantor bank terdekat (Tahap 3, revisi) =====
// Tugas:
//  1. Saat satu bank dipilih: cari SEMUA kantor bank lain dalam radius 2,5 km,
//     ambil jarak lewat jalan (OSRM), gambar rute 3 terdekat di peta.
//  2. Mengisi bagian "Kantor bank terdekat" di kartu info (lihat popup.js).
//  3. Menyediakan U.tag (label di peta) dan U.titikPada (titik di sepanjang garis),
//     dipakai juga oleh nearest.js dan coverage.js.
(function () {
    'use strict';

    if (!window.WGF || !window.map) {
        console.warn('[rute-bank.js] sidebar.js belum termuat.');
        return;
    }
    var W = window.WGF, U = W.util, h = U.h, icon = U.icon;

    // EDIT: pengaturan
    var CFG = {
        GAMBAR: 3,                                 // berapa kantor terdekat yang rutenya digambar di peta (sisanya hanya di daftar kartu)
        KANDIDAT_MAKS: 40,                         // batas jumlah kantor yang dihitung jaraknya lewat jalan
        GAMBAR_DI_PETA: true,                      // false = hanya daftar di kartu, rute tidak digambar di peta
        URL: 'https://router.project-osrm.org/route/v1/driving/',
        URL_TABEL: 'https://router.project-osrm.org/table/v1/driving/',
        TIMEOUT_MS: 10000,
        WARNA: ['#1e5b9a', '#c46a12', '#138477'],
        POSISI_LABEL: [0.32, 0.55, 0.78],
        OFFSET_LABEL: [[0, -68], [104, 24], [-104, 78]]
    };
    function radius() { return W.config.RADIUS_M || 2500; }

    /* ---------- alat bantu ---------- */
    function esc(t) {
        return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
    function pendek(s, n) {
        s = String(s || '');
        return s.length > n ? s.slice(0, n - 1) + '…' : s;
    }

    // Label di peta (gaya ada di css/rute-bank.css)
    function tag(ll, nomor, warna, teks, z, detail, varian, offset) {
        var kelas = 'wgf-rtag-i' + (varian ? ' wgf-rtag-i--' + esc(varian) : '');
        var warnaStyle = warna ? ' style="--route-color:' + esc(warna) + '"' : '';
        var html = '<div class="' + kelas + '">' +
            (nomor ? '<b class="wgf-rtag-no"' + warnaStyle + '>' + esc(nomor) + '</b>' : '') +
            '<span class="wgf-rtag-copy"><strong>' + esc(teks) + '</strong>' +
            (detail ? '<small>' + esc(detail) + '</small>' : '') + '</span></div>';
        var marker = L.marker(ll, {
            pane: LABEL_PANE,
            icon: L.divIcon({
                className: 'wgf-rtag',
                html: html,
                iconSize: [0, 0],
                iconAnchor: [0, 0]
            }),
            interactive: false, keyboard: false, zIndexOffset: z || 600
        });
        function posisiLabel() {
            if (!marker._icon) return;
            var label = marker._icon.querySelector('.wgf-rtag-i');
            if (!label) return;
            var ukuran = map.getSize(), titik = map.latLngToContainerPoint(ll);
            var kotak = label.getBoundingClientRect(), margin = 8;
            var minX = Math.min(kotak.width / 2 + margin, ukuran.x / 2);
            var maxX = Math.max(ukuran.x - kotak.width / 2 - margin, ukuran.x / 2);
            var minY = Math.min(kotak.height / 2 + margin, ukuran.y / 2);
            var maxY = Math.max(ukuran.y - kotak.height / 2 - margin, ukuran.y / 2);
            var tujuanX = Math.max(minX, Math.min(maxX, titik.x + (offset ? offset[0] : 0)));
            var tujuanY = Math.max(minY, Math.min(maxY, titik.y + (offset ? offset[1] : 0)));
            label.style.setProperty('--wgf-tag-offset-x', (tujuanX - titik.x) + 'px');
            label.style.setProperty('--wgf-tag-offset-y', (tujuanY - titik.y) + 'px');
        }
        marker.on('add', function () {
            map.on('moveend zoomend resize', posisiLabel);
            requestAnimationFrame(posisiLabel);
        });
        marker.on('remove', function () {
            map.off('moveend zoomend resize', posisiLabel);
        });
        return marker;
    }

    // Titik di sepanjang garis. pts = daftar [lat,lng] atau LatLng; frac 0 - 1
    function titikPada(pts, frac) {
        var ll = pts.map(function (p) { return L.latLng(p); });
        if (ll.length < 2) return ll[0];
        var seg = [], tot = 0, i;
        for (i = 1; i < ll.length; i++) { var d = ll[i - 1].distanceTo(ll[i]); seg.push(d); tot += d; }
        var target = tot * frac, acc = 0;
        for (i = 0; i < seg.length; i++) {
            if (acc + seg[i] >= target) {
                var t = seg[i] ? (target - acc) / seg[i] : 0;
                return L.latLng(ll[i].lat + (ll[i + 1].lat - ll[i].lat) * t, ll[i].lng + (ll[i + 1].lng - ll[i].lng) * t);
            }
            acc += seg[i];
        }
        return ll[ll.length - 1];
    }
    U.tag = tag;
    U.titikPada = titikPada;

    /* ---------- rute jalan (OSRM) + simpanan sementara ---------- */
    var cacheRute = {}, cacheDaftar = {};

    // Garis rute satu pasang kantor
    function ambilRute(a, b) {
        var key = a.id + '>' + b.id;
        if (cacheRute[key]) return cacheRute[key];
        var lurus = { jarak: a.ll.distanceTo(b.ll), menit: null, jalan: false, titik: [[a.ll.lat, a.ll.lng], [b.ll.lat, b.ll.lng]] };
        var url = CFG.URL + a.ll.lng + ',' + a.ll.lat + ';' + b.ll.lng + ',' + b.ll.lat + '?overview=full&geometries=geojson';
        var ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
        var timer = setTimeout(function () { if (ctl) ctl.abort(); }, CFG.TIMEOUT_MS);
        var p = fetch(url, ctl ? { signal: ctl.signal } : undefined)
            .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
            .then(function (j) {
                clearTimeout(timer);
                var rt = j && j.routes && j.routes[0];
                if (!rt || !rt.geometry) throw new Error('rute kosong');
                return {
                    jarak: rt.distance, menit: Math.max(1, Math.round(rt.duration / 60)), jalan: true,
                    titik: rt.geometry.coordinates.map(function (c) { return [c[1], c[0]]; })
                };
            })
            .catch(function (err) {
                clearTimeout(timer);
                console.warn('[rute-bank.js] rute jalan gagal, dipakai garis lurus:', err && err.message);
                delete cacheRute[key];          // gagal -> boleh dicoba lagi nanti
                return lurus;
            });
        cacheRute[key] = p;
        return p;
    }

    // Jarak + waktu lewat jalan dari satu kantor ke banyak kantor sekaligus (satu permintaan)
    function ambilTabel(rec, cand) {
        var koord = [rec].concat(cand.map(function (n) { return n.rec; }))
            .map(function (r) { return r.ll.lng + ',' + r.ll.lat; }).join(';');
        var url = CFG.URL_TABEL + koord + '?sources=0&annotations=distance,duration';
        var ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
        var timer = setTimeout(function () { if (ctl) ctl.abort(); }, CFG.TIMEOUT_MS);
        return fetch(url, ctl ? { signal: ctl.signal } : undefined)
            .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
            .then(function (j) {
                clearTimeout(timer);
                var d = j && j.distances && j.distances[0];
                var t = j && j.durations && j.durations[0];
                if (!d && !t) throw new Error('tabel kosong');
                return cand.map(function (n, i) {
                    var jd = (d && d[i + 1] != null) ? d[i + 1] : null;
                    var wt = (t && t[i + 1] != null) ? t[i + 1] : null;
                    return {
                        rec: n.rec,
                        jarak: jd != null ? jd : n.d,
                        menit: wt != null ? Math.max(1, Math.round(wt / 60)) : null,
                        jalan: jd != null,
                        titik: null
                    };
                });
            })
            .catch(function (err) {
                clearTimeout(timer);
                console.warn('[rute-bank.js] tabel jarak gagal, dipakai garis lurus:', err && err.message);
                return cand.map(function (n) { return { rec: n.rec, jarak: n.d, menit: null, jalan: false, titik: null }; });
            });
    }

    // Semua kantor lain dalam radius 2,5 km dari satu bank (hanya yang sedang tampil di peta)
    function ambil(rec) {
        var pool = W.visible().filter(function (r) { return r !== rec; });
        var cand = W.nearest(rec.ll, 0, pool)
            .filter(function (n) { return n.d <= radius(); })
            .slice(0, CFG.KANDIDAT_MAKS);
        if (!cand.length) return Promise.resolve([]);
        var key = rec.id + ':' + cand.map(function (n) { return n.rec.id; }).join(',');
        if (cacheDaftar[key]) return cacheDaftar[key];

        function urut(a, b) { return a.jarak - b.jarak; }
        var p = ambilTabel(rec, cand).then(function (daftar) {
            // batas 2,5 km juga berlaku untuk jarak lewat jalan
            daftar = daftar.filter(function (r) { return !r.jalan || r.jarak <= radius(); }).sort(urut);
            // garis rute hanya untuk beberapa yang terdekat
            return Promise.all(daftar.map(function (r, i) {
                if (i >= CFG.GAMBAR) return r;
                return ambilRute(rec, r.rec).then(function (rt) {
                    r.titik = rt.titik;
                    if (rt.jalan) { r.jarak = rt.jarak; r.menit = rt.menit; r.jalan = true; }
                    return r;
                });
            }));
        }).then(function (daftar) {
            daftar.sort(urut);
            if (daftar.length && daftar.every(function (r) { return !r.jalan; })) delete cacheDaftar[key];
            return daftar;
        });
        cacheDaftar[key] = p;
        return p;
    }

    function teksJarak(r) {
        return U.fmtDist(r.jarak) + (r.menit ? ' · ' + r.menit + ' mnt' : '');
    }

    /* ---------- gambar di peta ---------- */
    var PANE = 'wgf-rute-pane';
    if (!map.getPane(PANE)) map.createPane(PANE).style.zIndex = 634;   // di bawah pane alat (635)
    var LABEL_PANE = 'wgf-route-label-pane';
    if (!map.getPane(LABEL_PANE)) map.createPane(LABEL_PANE).style.zIndex = 640;
    U.routeMarkerPane = LABEL_PANE;

    var grup = null, token = 0;

    function bersih() {
        token++;
        if (grup) { map.removeLayer(grup); grup = null; }
    }

    function gambar(rec) {
        bersih();
        if (!CFG.GAMBAR_DI_PETA || !rec) return;
        var saya = token;
        ambil(rec).then(function (daftar) {
            if (saya !== token || W.active() !== rec) return;      // pilihan sudah berganti
            var g = L.layerGroup();
            daftar.forEach(function (r, i) {
                if (!r.titik) return;                              // hanya yang terdekat yang digambar
                var warna = CFG.WARNA[i % CFG.WARNA.length];
                g.addLayer(L.polyline(r.titik, {
                    pane: PANE, color: '#28365d', weight: 20, opacity: 0.2,
                    lineCap: 'round', lineJoin: 'round', interactive: false,
                    className: 'wgf-route-ground'
                }));
                g.addLayer(L.polyline(r.titik, {
                    pane: PANE, color: '#ffffff', weight: 12, opacity: 0.82,
                    lineCap: 'round', lineJoin: 'round', interactive: false,
                    className: 'wgf-route-casing'
                }));
                g.addLayer(L.polyline(r.titik, {
                    pane: PANE, color: warna, weight: 6, opacity: 0.98,
                    dashArray: r.jalan ? null : '8 9', lineCap: 'round', lineJoin: 'round',
                    interactive: false, className: 'wgf-route-line'
                }));
                if (r.jalan) {
                    g.addLayer(L.polyline(r.titik, {
                        pane: PANE, color: '#ffffff', weight: 2, opacity: 0.7,
                        dashArray: '1 13', lineCap: 'round', lineJoin: 'round',
                        interactive: false, className: 'wgf-route-flow'
                    }));
                }
                // lencana nomor di atas bank tujuan
                g.addLayer(L.marker(r.rec.ll, {
                    pane: LABEL_PANE,
                    icon: L.divIcon({ className: 'wgf-rno', html: '<span style="--route-color:' + warna + '">' + (i + 1) + '</span>', iconSize: [30, 30], iconAnchor: [15, 34] }),
                    interactive: false, keyboard: false, zIndexOffset: 700
                }));
                // label di sepanjang garis
                var frac = CFG.POSISI_LABEL[i % CFG.POSISI_LABEL.length];
                var detail = teksJarak(r) + (r.jalan ? ' · via jalan' : ' · garis lurus');
                g.addLayer(tag(
                    titikPada(r.titik, frac), i + 1, warna,
                    pendek(r.rec.name, 24), 650, detail, 'direct',
                    CFG.OFFSET_LABEL[i % CFG.OFFSET_LABEL.length]
                ));
            });
            if (daftar.some(function (r) { return !!r.titik; })) {
                g.addLayer(L.marker(rec.ll, {
                    icon: L.divIcon({
                        className: 'wgf-rstart',
                        html: '<span><i class="fas fa-crosshairs" aria-hidden="true"></i></span>',
                        iconSize: [34, 34],
                        iconAnchor: [17, 17]
                    }),
                    pane: LABEL_PANE,
                    interactive: false, keyboard: false, zIndexOffset: 720
                }));
            }
            g.addTo(map);
            grup = g;
        });
    }

    // Zoom supaya bank terpilih dan semua kantor terdekatnya kelihatan
    function lihat(rec) {
        rec = rec || W.active();
        if (!rec) return;
        ambil(rec).then(function (daftar) {
            var b = L.latLngBounds([rec.ll]);
            daftar.forEach(function (r) {
                b.extend(r.rec.ll);
                if (r.titik) r.titik.forEach(function (p) { b.extend(p); });
            });
            var o = U.viewPadding(100); o.maxZoom = 16; o.duration = 0.8;
            map.flyToBounds(b.pad(0.08), o);
        });
    }

    /* ---------- isi bagian "terdekat" di kartu ---------- */
    function cariRec(node) {
        var id = node.getAttribute('data-id');
        if (id && W.byId[id]) return W.byId[id];
        var la = Number(node.getAttribute('data-lat')), ln = Number(node.getAttribute('data-lng'));
        for (var i = 0; i < W.records.length; i++) {
            var r = W.records[i];
            if (Math.abs(r.ll.lat - la) < 1e-7 && Math.abs(r.ll.lng - ln) < 1e-7) return r;
        }
        return null;
    }

    function isiKartu(node, selesai) {
        var rec = cariRec(node);
        if (!rec) { node.hidden = true; return; }
        var isi = node.querySelector('.pk-dekat-isi');
        var judul = node.querySelector('.pk-dekat-h span');
        var tombol = node.querySelector('.pk-dekat-lihat');
        var km = U.fmtNum(radius() / 1000, 1);
        if (tombol && !tombol._terpasang) {
            tombol._terpasang = true;
            tombol.addEventListener('click', function () { lihat(rec); });
        }
        U.clear(isi).appendChild(h('p', { 'class': 'pk-dekat-muat' }, [icon('spinner fa-spin'), ' Mencari kantor terdekat…']));
        ambil(rec).then(function (daftar) {
            U.clear(isi);
            if (judul) judul.textContent = daftar.length ? 'Terdekat · ' + daftar.length + ' kantor dalam ' + km + ' km' : 'Kantor bank terdekat';
            if (!daftar.length) {
                isi.appendChild(h('p', { 'class': 'pk-dekat-muat', text: 'Tidak ada kantor bank lain dalam radius ' + km + ' km.' }));
                if (selesai) selesai();
                return;
            }
            daftar.forEach(function (r, i) {
                isi.appendChild(h('button', {
                    type: 'button', 'class': 'pk-dekat-baris', title: 'Lihat ' + r.rec.name,
                    onclick: function () { W.focusBank(r.rec); }
                }, [
                    h('span', { 'class': 'pk-dekat-no', style: { background: CFG.WARNA[i % CFG.WARNA.length] }, text: String(i + 1) }),
                    h('span', { 'class': 'pk-dekat-nama', text: r.rec.name }),
                    h('span', { 'class': 'pk-dekat-jarak', text: teksJarak(r) + (r.jalan ? '' : ' (lurus)') })
                ]));
            });
            if (selesai) selesai();
        });
    }

    /* ---------- sambungan ke fitur lain ---------- */
    W.on('select', function (e) { gambar(e && e.rec); });
    W.on('filter', function () { if (W.active()) gambar(W.active()); });
    W.on('reset', bersih);

    W.ruteBank = { isiKartu: isiKartu, ambil: ambil, gambar: gambar, bersih: bersih, lihat: lihat };
})();