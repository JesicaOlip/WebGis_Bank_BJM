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
        WARNA: ['#1e3a5f', '#2f5d94', '#4a8fd8'],  // EDIT: warna rute 1, 2, 3 (biru tua ke biru muda, senada tema)
        POSISI_LABEL: [0.5, 0.35, 0.65]            // letak label di sepanjang garis (supaya tidak bertumpuk)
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
    function tag(ll, nomor, warna, teks, z) {
        var html = '<div class="wgf-rtag-i">' +
            (nomor ? '<b style="background:' + warna + '">' + nomor + '</b>' : '') +
            '<span>' + esc(teks) + '</span></div>';
        return L.marker(ll, {
            icon: L.divIcon({ className: 'wgf-rtag', html: html, iconSize: [0, 0] }),
            interactive: false, keyboard: false, zIndexOffset: z || 600
        });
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
                g.addLayer(L.polyline(r.titik, { pane: PANE, color: '#ffffff', weight: 7.5, opacity: 0.9, lineCap: 'round', lineJoin: 'round', interactive: false }));
                g.addLayer(L.polyline(r.titik, { pane: PANE, color: warna, weight: 4, opacity: 1, dashArray: r.jalan ? null : '7 8', lineCap: 'round', lineJoin: 'round', interactive: false }));
                // lencana nomor di atas bank tujuan
                g.addLayer(L.marker(r.rec.ll, {
                    icon: L.divIcon({ className: 'wgf-rno', html: '<span style="background:' + warna + '">' + (i + 1) + '</span>', iconSize: [26, 26], iconAnchor: [13, 36] }),
                    interactive: false, keyboard: false, zIndexOffset: 700
                }));
                // label di sepanjang garis
                var frac = CFG.POSISI_LABEL[i % CFG.POSISI_LABEL.length];
                g.addLayer(tag(titikPada(r.titik, frac), i + 1, warna, pendek(r.rec.name, 24) + ' · ' + teksJarak(r) + (r.jalan ? '' : ' (lurus)')));
            });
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