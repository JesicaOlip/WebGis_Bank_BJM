(function () {
    'use strict';

    if (typeof L === 'undefined' || typeof map === 'undefined') {
        console.warn('[sidebar.js] Leaflet / map belum siap — fitur Farissa tidak dimuat.');
        return;
    }
    if (window.WGF) {
        console.warn('[sidebar.js] sudah pernah dimuat, yang kedua diabaikan.');
        return;
    }

    /* =================================================================
     * 0. PENGATURAN
     * ================================================================= */
    var CONFIG = {
        RADIUS_M: 2500,                 // radius cek jangkauan (m)
        BUKA_OTOMATIS_MIN_LEBAR: 900,   // sidebar terbuka sendiri kalau layar selebar ini
        MOBILE_MAKS_LEBAR: 720,         // di bawah ini sidebar jadi "lembar bawah"
        // Warna cadangan per jenis bank. Kalau titik di peta punya fillColor,
        // warna itu yang dipakai supaya daftar selalu sama dengan peta.
        JENIS: {
            BUMN:   { label: 'BUMN',   color: '#1D4ED8' },  
            SWASTA: { label: 'Swasta', color: '#D97706' },   
            BPD:    { label: 'BPD',    color: '#059669' }    
        },
        KANTOR: ['KCU', 'KCP', 'Unit'],
        KANTOR_NAMA: { KCU: 'Kantor Cabang Utama', KCP: 'Kantor Cabang Pembantu', UNIT: 'Unit / Kantor Kas' },
        KANTOR_UKURAN: { KCU: 14, KCP: 11, UNIT: 8 },   // diameter titik di daftar (px)
        KANTOR_WARNA: ['#2171B5', '#6BAED6', '#C6DBEF'],  // KCU, KCP, Unit di statistik & grafik (terbaca di mode terang dan gelap)
        ALIAS: {
            BRI: 'bank rakyat indonesia', BNI: 'bank negara indonesia', BTN: 'bank tabungan negara',
            BSI: 'bank syariah indonesia', BCA: 'bank central asia', BTPN: 'bank tabungan pensiunan nasional',
            Mandiri: 'bank mandiri', 'Bank Kalsel': 'bpd bank pembangunan daerah kalimantan selatan'
        }
    };

    /* =================================================================
     * 1. UTILITAS
     * ================================================================= */
    function h(tag, props, kids) {
        var e = document.createElement(tag);
        if (props) {
            Object.keys(props).forEach(function (k) {
                var v = props[k];
                if (v == null || v === false) return;
                if (k === 'class') e.className = v;
                else if (k === 'text') e.textContent = v;
                else if (k === 'style' && typeof v === 'object') Object.keys(v).forEach(function (s) { e.style[s] = v[s]; });
                else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
                else e.setAttribute(k, v === true ? '' : v);
            });
        }
        (kids || []).forEach(function (c) {
            if (c == null || c === false) return;
            e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
        });
        return e;
    }
    function icon(name) { return h('i', { 'class': 'fas fa-' + name, 'aria-hidden': 'true' }); }
    function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }
    function norm(s) {
        return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    }
    function fmtNum(n, d) {
        return Number(n).toLocaleString('id-ID', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
    }
    function fmtDist(m) {
        if (m == null || isNaN(m)) return '-';
        if (m < 1000) return Math.round(m) + ' m';
        return fmtNum(m / 1000, m < 10000 ? 2 : 1) + ' km';
    }
    function isMobile() {
        return window.matchMedia('(max-width: ' + CONFIG.MOBILE_MAKS_LEBAR + 'px)').matches;
    }
    function cssVar(name, fallback) {
        var el = document.getElementById('wgf-sidebar') || document.body;
        var v = getComputedStyle(el).getPropertyValue(name).trim();
        return v || fallback || '';
    }

    /** Ambil properti dengan nama yang toleran: "Jenis Kant" = "Jenis Kantor" = "jenis_kantor". */
    function pk(s) { return String(s).toLowerCase().replace(/[^a-z0-9]/g, ''); }
    function getp(p, names) {
        var keys = Object.keys(p || {}), idx = {}, i, j;
        for (i = 0; i < keys.length; i++) idx[pk(keys[i])] = keys[i];
        for (i = 0; i < names.length; i++) {
            var k = pk(names[i]);
            if (idx[k] !== undefined) return p[idx[k]];
        }
        for (i = 0; i < names.length; i++) {          // nama terpotong (shapefile maks. 10 huruf)
            var k2 = pk(names[i]);
            if (k2.length < 6) continue;
            for (j in idx) {
                if (j.length >= 6 && (k2.indexOf(j) === 0 || j.indexOf(k2) === 0)) return p[idx[j]];
            }
        }
        return undefined;
    }

    /* pemancar kejadian sederhana */
    var listeners = {};
    function on(evt, fn) {
        (listeners[evt] = listeners[evt] || []).push(fn);
        return function () { listeners[evt] = listeners[evt].filter(function (f) { return f !== fn; }); };
    }
    function emit(evt, data) {
        (listeners[evt] || []).slice().forEach(function (fn) {
            try { fn(data); } catch (err) { console.error('[WGF] error di pendengar "' + evt + '":', err); }
        });
    }

    /* =================================================================
     * 2. DATA KANTOR BANK  (dibaca dari layer yang sudah dibuat peta.js)
     * ================================================================= */
    var records = [], byId = {};

    function findBankGroups() {
        var out = [], seen = [];
        function add(g, name) {
            if (g && typeof g.eachLayer === 'function' && seen.indexOf(g) < 0) { seen.push(g); out.push({ group: g, name: name }); }
        }
        Object.keys(window).forEach(function (k) { if (/^layer_Bank/i.test(k)) add(window[k], k); });
        if (!out.length) {
            map.eachLayer(function (l) {
                var n = l.options && l.options.layerName;
                if (n && /^layer_Bank/i.test(n)) add(l, n);
            });
        }
        return out;
    }

    function jenisFrom(p, groupName) {
        var j = String(getp(p, ['Jenis Bank', 'Tipe Bank', 'Kategori']) || '').toUpperCase().trim();
        if (CONFIG.JENIS[j]) return j;
        var g = String(groupName || '').toUpperCase();
        if (g.indexOf('BUMN') > -1) return 'BUMN';
        if (g.indexOf('SWASTA') > -1) return 'SWASTA';
        if (g.indexOf('BPD') > -1) return 'BPD';
        return j || '-';
    }
    function kantorFrom(p) {
        var k = String(getp(p, ['Jenis Kantor', 'Jenis Kant', 'Tipe Kantor']) || '').trim();
        var u = k.toUpperCase();
        if (u === 'KCU' || u === 'KCP') return u;
        if (u === 'UNIT') return 'Unit';
        return k || '-';
    }
    /** Buang "Kec. …, Kota Banjarmasin, Kalimantan Selatan 70xxx" supaya mencari "selatan"
     *  tidak cocok ke semua kantor lewat bagian alamat yang sama. */
    function alamatRingkas(a) {
        return String(a == null ? '' : a)
            .replace(/,?\s*Kec\.\s*[^,]+/i, '')
            .replace(/,?\s*Kota\s+Banjarmasin\s*,?\s*Kalimantan\s+Selatan(\s*\d{5})?/i, '');
    }

    function makeRec(marker, g, i) {
        var f = marker.feature, p = f.properties || {};
        var ll = marker.getLatLng ? marker.getLatLng() : null;
        if (!ll && f.geometry && f.geometry.type === 'Point') ll = L.latLng(f.geometry.coordinates[1], f.geometry.coordinates[0]);
        if (!ll) return null;
        var idv = getp(p, ['ID', 'No', 'Kode']);
        var name = getp(p, ['Nama Bank', 'Nama Kantor', 'Nama']);
        var bank = getp(p, ['Bank', 'Merek']);
        var rec = {
            id: String(idv != null ? idv : g.name + '-' + i),
            name: String(name != null ? name : (bank || 'Kantor bank')),
            bank: String(bank != null ? bank : (name || '')),
            jenis: jenisFrom(p, g.name),
            kantor: kantorFrom(p),
            kec: String(getp(p, ['Kecamatan']) || ''),
            alamat: String(getp(p, ['Alamat']) || '').replace(/\s+$/, ''),
            jam: String(getp(p, ['Jam Operasional', 'Jam Operas', 'Jam Buka']) || ''),
            ll: ll,
            marker: marker,
            source: g.group,
            host: g.group,
            feature: f,
            color: null
        };
        var kn = CONFIG.KANTOR_NAMA[rec.kantor.toUpperCase()] || '';
        rec.key = norm([rec.name, rec.bank, CONFIG.ALIAS[rec.bank] || '', rec.jenis, rec.kantor, kn, rec.kec,
            alamatRingkas(rec.alamat)].join(' '));
        var fc = marker.options && marker.options.fillColor;
        if (typeof fc === 'string' && fc) rec.color = fc;
        return rec;
    }

    (function loadRecords() {
        var groups = findBankGroups();
        groups.forEach(function (g) {
            var suffix = g.name.replace(/^layer_/, '');
            var ext = window['cluster_' + suffix];            // kalau qgis2web sudah membuat cluster sendiri
            var i = 0;
            g.group.eachLayer(function (m) {
                i++;
                if (!m.feature || !m.feature.properties) return;
                var rec = makeRec(m, g, i);
                if (!rec || byId[rec.id]) return;
                if (ext && typeof ext.addLayers === 'function') { rec.host = ext; rec.externalCluster = true; }
                byId[rec.id] = rec;
                records.push(rec);
            });
        });
    })();

    if (!records.length) {
        console.warn('[sidebar.js] Tidak ada titik bank ditemukan (layer_Bank*). Cek nama layer di js/peta.js.');
        return;
    }

    // warna per jenis bank: ikut peta kalau bisa
    records.forEach(function (r) {
        var j = CONFIG.JENIS[r.jenis];
        if (j && r.color && !j._fromMap) { j.color = r.color; j._fromMap = true; }
    });
    function jenisColor(j) { return (CONFIG.JENIS[j] && CONFIG.JENIS[j].color) || '#6b7785'; }
    function jenisLabel(j) { return (CONFIG.JENIS[j] && CONFIG.JENIS[j].label) || j; }
    function dotSize(k) { return CONFIG.KANTOR_UKURAN[String(k).toUpperCase()] || 10; }

    function dot(rec) {
        var s = dotSize(rec.kantor);
        return h('span', { 'class': 'wgf-dot', 'aria-hidden': 'true', style: { width: s + 'px', height: s + 'px', background: jenisColor(rec.jenis) } });
    }

    /* =================================================================
     * 3. DATA KECAMATAN  (poligon dari data/*Kecamatan*.js)
     * ================================================================= */
    var kec = (function () {
        var list = [], byName = {};
        var keys = Object.keys(window).filter(function (k) { return /^json_.*Kecamatan/i.test(k); });
        function rank(k) { return /Batas/i.test(k) ? 0 : /Wilayah|Latar/i.test(k) ? 1 : 2; }
        keys.sort(function (a, b) { return rank(a) - rank(b); });

        function polysOf(g) {
            if (!g) return [];
            if (g.type === 'Polygon') return [g.coordinates];
            if (g.type === 'MultiPolygon') return g.coordinates;
            return [];
        }
        function inRing(lng, lat, ring) {
            var c = false, i, j = ring.length - 1;
            for (i = 0; i < ring.length; j = i++) {
                var xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
                if ((yi > lat) !== (yj > lat) && lng < (xj - xi) * (lat - yi) / (yj - yi) + xi) c = !c;
            }
            return c;
        }
        function inPoly(lng, lat, poly) {
            if (!inRing(lng, lat, poly[0])) return false;
            for (var i = 1; i < poly.length; i++) if (inRing(lng, lat, poly[i])) return false;
            return true;
        }
        function ringAreaKm2(ring) {      // luas kasar (proyeksi ekuirectangular) — cadangan kalau data tak punya Luas_KM2
            var lat0 = ring[0][1] * Math.PI / 180, R = 6371.0088, s = 0, i, j = ring.length - 1;
            for (i = 0; i < ring.length; j = i++) {
                var x1 = ring[j][0] * Math.PI / 180 * Math.cos(lat0) * R, y1 = ring[j][1] * Math.PI / 180 * R;
                var x2 = ring[i][0] * Math.PI / 180 * Math.cos(lat0) * R, y2 = ring[i][1] * Math.PI / 180 * R;
                s += x1 * y2 - x2 * y1;
            }
            return Math.abs(s) / 2;
        }

        for (var ki = 0; ki < keys.length && !list.length; ki++) {
            var fc = window[keys[ki]];
            if (!fc || !fc.features) continue;
            fc.features.forEach(function (f) {
                var polys = polysOf(f.geometry);
                if (!polys.length) return;
                var p = f.properties || {};
                var raw = getp(p, ['kecamata', 'Kecamatan', 'nama', 'name']);
                if (raw == null) return;
                var name = String(raw).replace(/^kecamatan\s+/i, '').trim();
                var minx = 180, miny = 90, maxx = -180, maxy = -90, area = 0;
                polys.forEach(function (poly) {
                    poly[0].forEach(function (c) {
                        if (c[0] < minx) minx = c[0]; if (c[0] > maxx) maxx = c[0];
                        if (c[1] < miny) miny = c[1]; if (c[1] > maxy) maxy = c[1];
                    });
                    area += ringAreaKm2(poly[0]);
                    for (var i = 1; i < poly.length; i++) area -= ringAreaKm2(poly[i]);
                });
                var la = Number(getp(p, ['Luas_KM2', 'Luas KM2', 'Luas']));
                var k = {
                    name: name, props: p, feature: f, polys: polys,
                    bbox: [minx, miny, maxx, maxy],
                    areaKm2: la > 0 ? la : area,
                    bounds: L.latLngBounds([[miny, minx], [maxy, maxx]])
                };
                list.push(k);
                byName[norm(name)] = k;
            });
        }
        list.sort(function (a, b) { return a.name.localeCompare(b.name, 'id'); });

        return {
            list: list,
            get: function (n) { return byName[norm(String(n || '').replace(/^kecamatan\s+/i, ''))] || null; },
            at: function (ll) {
                for (var i = 0; i < list.length; i++) {
                    var k = list[i], b = k.bbox;
                    if (ll.lng < b[0] || ll.lng > b[2] || ll.lat < b[1] || ll.lat > b[3]) continue;
                    for (var j = 0; j < k.polys.length; j++) if (inPoly(ll.lng, ll.lat, k.polys[j])) return k;
                }
                return null;
            },
            names: function () { return list.map(function (k) { return k.name; }); }
        };
    })();

    // nama kecamatan di data bank bisa kosong -> isi lewat poligon
    records.forEach(function (r) {
        if (!r.kec) { var k = kec.at(r.ll); if (k) r.kec = k.name; }
    });

    /* =================================================================
     * 4. STATE: filter, pilihan, mode, router klik
     * ================================================================= */
    var filter = { jenis: [], kantor: [], kec: [] };
    var state = { q: '', sort: 'nama', active: null };

    function pass(r) {
        return (!filter.jenis.length || filter.jenis.indexOf(r.jenis) > -1) &&
               (!filter.kantor.length || filter.kantor.indexOf(r.kantor) > -1) &&
               (!filter.kec.length || filter.kec.indexOf(r.kec) > -1);
    }
    function visible() { return records.filter(pass); }
    function filterActive() { return !!(filter.jenis.length || filter.kantor.length || filter.kec.length); }
    function getFilter() {
        return { jenis: filter.jenis.slice(), kantor: filter.kantor.slice(), kec: filter.kec.slice() };
    }

    /** Titik boleh tampil kalau lolos filter DAN layer asalnya (kotak centang di daftar layer) menyala. */
    function wantShown(r) { return pass(r) && (r.host === r.source || map.hasLayer(r.source)); }

    /** Pasang/lepas titik di peta sesuai filter (tetap hormat pada kotak centang layer qgis2web). */
    function applyToMap() {
        records.forEach(function (r) {
            var want = wantShown(r), host = r.host;
            try {
                var has = host.hasLayer(r.marker);
                if (want && !has) host.addLayer(r.marker);
                else if (!want && has) host.removeLayer(r.marker);
            } catch (err) { console.error('[WGF] applyToMap', err); }
        });
        if (state.active && !pass(state.active)) { map.closePopup(); select(null); }
    }
    function setFilter(part) {
        ['jenis', 'kantor', 'kec'].forEach(function (k) {
            if (part && part[k]) filter[k] = part[k].slice();
        });
        applyToMap();
        emit('filter', { visible: visible(), filter: getFilter() });
    }
    function resetFilter() { setFilter({ jenis: [], kantor: [], kec: [] }); }

    /** Pindahkan titik ke wadah lain (dipakai cluster.js). */
    function setHost(rec, host) {
        if (rec.host === host) return;
        if (rec.host.hasLayer(rec.marker)) rec.host.removeLayer(rec.marker);
        rec.host = host;
        if (wantShown(rec) && !host.hasLayer(rec.marker)) host.addLayer(rec.marker);
    }

    // kotak centang layer di daftar layer dinyalakan/dimatikan -> sinkronkan titik
    (function () {
        var seen = [];
        records.forEach(function (r) {
            if (seen.indexOf(r.source) > -1) return;
            seen.push(r.source);
            r.source.on('add remove', applyToMap);
        });
    })();

    /* ----- pilihan aktif + lingkaran penanda ----- */
    var ring = null;
    function select(rec, opts) {
        if (rec === state.active) return;
        state.active = rec || null;
        if (ring) { map.removeLayer(ring); ring = null; }
        if (rec) {
            ring = L.marker(rec.ll, {
                icon: L.divIcon({ className: 'wgf-ring', html: '<span></span>', iconSize: [46, 46] }),
                interactive: false, keyboard: false, zIndexOffset: -500
            }).addTo(map);
        }
        emit('select', { rec: rec || null, opts: opts || {} });
    }
    function recOfLayer(layer) {
        if (!layer) return null;
        if (layer.feature && layer.feature.properties) {
            var id = getp(layer.feature.properties, ['ID', 'No', 'Kode']);
            if (id != null && byId[String(id)] && byId[String(id)].marker === layer) return byId[String(id)];
        }
        for (var i = 0; i < records.length; i++) if (records[i].marker === layer) return records[i];
        return null;
    }
    map.on('popupopen', function (e) {
        var rec = recOfLayer(e.popup && e.popup._source);
        if (rec) select(rec, { fromMap: true });
    });
    map.on('popupclose', function (e) {
        var rec = recOfLayer(e.popup && e.popup._source);
        if (rec && rec === state.active) select(null);
    });

    function resolve(ref) {
        if (ref && ref.marker) return ref;
        if (ref != null && byId[String(ref)]) return byId[String(ref)];
        return recOfLayer(ref);
    }

    /** Cadangan kalau zoomKeBank (Jesica) belum ada: terbang lalu buka popup. */
    function flyAndOpen(rec) {
        map.flyTo(rec.ll, Math.max(map.getZoom(), 17), { duration: 0.6 });
        map.once('moveend', function () { try { rec.marker.openPopup(); } catch (e) { /* ignore */ } });
    }

    /** Jaring pengaman: setelah peta berhenti bergerak, pastikan popup bank benar-benar terbuka
     *  (titik yang masih tergabung dalam cluster tidak bisa membuka popup sebelum cluster pecah). */
    function ensurePopup(rec) {
        var timer = null, stop = false;
        function finish() { stop = true; clearTimeout(timer); map.off('moveend', arm); }
        function arm() { clearTimeout(timer); if (!stop) timer = setTimeout(check, 650); }
        function check() {
            if (stop) return;
            if ((rec.marker.isPopupOpen && rec.marker.isPopupOpen()) || !pass(rec)) return finish();
            if (!rec.marker._map && rec.host && typeof rec.host.zoomToShowLayer === 'function') {
                rec.host.zoomToShowLayer(rec.marker, function () { try { rec.marker.openPopup(); } catch (e) { /* ignore */ } finish(); });
            } else { try { rec.marker.openPopup(); } catch (e) { /* ignore */ } finish(); }
        }
        map.on('moveend', arm);
        timer = setTimeout(check, 1500);
        setTimeout(finish, 7000);
    }

    /** Terbang ke bank lalu buka popup — pakai zoomKeBank(marker) milik Jesica kalau ada. */
    function focusBank(ref) {
        var rec = resolve(ref);
        if (!rec) return;
        if (!pass(rec)) resetFilter();
        if (!map.hasLayer(rec.source)) map.addLayer(rec.source);     // layer bank ini dimatikan di daftar layer -> nyalakan
        if (isMobile()) ui.close();
        var done = false;
        if (typeof window.zoomKeBank === 'function') {
            try { window.zoomKeBank(rec.marker); done = true; } catch (err) { console.error('[WGF] zoomKeBank error', err); }
        }
        if (!done) flyAndOpen(rec);
        ensurePopup(rec);
        select(rec);
    }

    /* ----- mode "klik peta" (cek jangkauan, bank terdekat) ----- */
    var mapEl = map.getContainer();
    var modeCur = null, hintEl = null;
    var mode = {
        set: function (name, def) {
            if (modeCur && modeCur.name !== name) mode.clear();
            def = def || {};
            modeCur = { name: name, def: def };
            mapEl.classList.add('wgf-picking');
            showHint(def.hint || 'Klik titik di peta', name);
            map.closePopup();
            emit('mode', name);
        },
        clear: function (name) {
            if (!modeCur || (name && modeCur.name !== name)) return;
            var c = modeCur; modeCur = null;
            mapEl.classList.remove('wgf-picking');
            if (hintEl && hintEl.parentNode) hintEl.parentNode.removeChild(hintEl);
            hintEl = null;
            if (c.def.onExit) { try { c.def.onExit(); } catch (e) { console.error(e); } }
            emit('mode', null);
        },
        current: function () { return modeCur ? modeCur.name : null; }
    };
    function showHint(text, name) {
        if (hintEl && hintEl.parentNode) hintEl.parentNode.removeChild(hintEl);
        hintEl = h('div', { 'class': 'wgf wgf-hint', role: 'status' }, [
            icon('crosshairs'),
            h('span', { text: text }),
            h('button', { type: 'button', 'class': 'wgf-hint-x', 'aria-label': 'Batal', text: 'Batal', onclick: function () { mode.clear(name); } })
        ]);
        L.DomEvent.disableClickPropagation(hintEl);
        mapEl.appendChild(hintEl);
    }
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modeCur) mode.clear(); });

    /* ----- router klik peta ----- */
    var clickHandlers = [];
    var clicks = {
        add: function (fn, prio) {
            clickHandlers.push({ fn: fn, prio: prio == null ? 50 : prio });
            clickHandlers.sort(function (a, b) { return a.prio - b.prio; });
        }
    };
    function bankAt(pt) {
        var best = null, bd = 1e9;
        records.forEach(function (r) {
            if (!r.marker._map) return;
            var d = map.latLngToContainerPoint(r.ll).distanceTo(pt);
            var tol = Math.max(10, ((r.marker.options && r.marker.options.radius) || 8) + 4);
            if (d <= tol && d < bd) { bd = d; best = r; }
        });
        return best;
    }
    mapEl.addEventListener('click', function (ev) {
        var t = ev.target;
        if (t && t.closest && t.closest('.leaflet-control, .leaflet-popup, .leaflet-marker-icon, .wgf')) return;
        if (map.dragging && map.dragging.moved && map.dragging.moved()) return;
        var pt = map.mouseEventToContainerPoint(ev);
        var ctx = { latlng: map.containerPointToLatLng(pt), point: pt, originalEvent: ev, bank: bankAt(pt) };
        if (modeCur) { if (modeCur.def.onClick) modeCur.def.onClick(ctx); return; }
        for (var i = 0; i < clickHandlers.length; i++) {
            try { if (clickHandlers[i].fn(ctx) === true) break; } catch (err) { console.error('[WGF] klik', err); }
        }
    }, true);

    /* ----- jarak ----- */
    function nearest(ll, n, pool) {
        pool = pool || visible();
        var arr = pool.map(function (r) { return { rec: r, d: ll.distanceTo(r.ll) }; });
        arr.sort(function (a, b) { return a.d - b.d; });
        return n ? arr.slice(0, n) : arr;
    }

    /* =================================================================
     * 5. KERANGKA UI: sidebar, tab, bilah tombol cepat, toast
     * ================================================================= */
    var UI = { root: null, tabsEl: null, bodyEl: null, stats: null, open: false };
    var tabs = {}, tabOrder = [];
    var TAB_URUT = { peta: 10, filter: 20, daftar: 30 };

    var ui = {
        tab: function (id, opts) {
            if (tabs[id]) return tabs[id].panel;
            opts = opts || {};
            var btn = h('button', {
                type: 'button', 'class': 'wgf-tab', role: 'tab', id: 'wgf-tab-' + id,
                'aria-controls': 'wgf-panel-' + id, 'aria-selected': 'false', tabindex: '-1',
                onclick: function () { ui.show(id); }
            }, [icon(opts.icon || 'circle'), h('span', { text: opts.label || id })]);
            var panel = h('div', { 'class': 'wgf-panel', role: 'tabpanel', id: 'wgf-panel-' + id, 'aria-labelledby': 'wgf-tab-' + id, hidden: true });
            var urut = TAB_URUT[String(opts.label || id).toLowerCase()];   // urutan dari TAB_URUT, kalau tidak ada pakai opts.order
            tabs[id] = { btn: btn, panel: panel, order: urut != null ? urut : (opts.order == null ? 50 : opts.order), id: id };            tabOrder.push(tabs[id]);
            tabOrder.sort(function (a, b) { return a.order - b.order; });
            // sisipkan sesuai urutan
            var pos = tabOrder.indexOf(tabs[id]);
            UI.tabsEl.insertBefore(btn, UI.tabsEl.children[pos] || null);
            UI.bodyEl.insertBefore(panel, UI.bodyEl.children[pos] || null);
            if (!UI.chosen) ui.show(tabOrder[0].id, true);
            return panel;
        },
        show: function (id, quiet) {
            if (!tabs[id]) return;
            tabOrder.forEach(function (t) {
                var on = t.id === id;
                t.btn.classList.toggle('is-on', on);
                t.btn.setAttribute('aria-selected', on ? 'true' : 'false');
                t.btn.tabIndex = on ? 0 : -1;
                t.panel.hidden = !on;
            });
            UI.cur = id;
            if (!quiet) { UI.chosen = true; ui.openPanel(); }
            emit('tab', id);
        },
        current: function () { return UI.cur; },
        openPanel: function () { setOpen(true); },
        close: function () { setOpen(false); },
        toggle: function () { setOpen(!UI.open); },
        isOpen: function () { return UI.open; },
        toast: function (text, ms) {
            var t = h('div', { 'class': 'wgf wgf-toast', role: 'status', text: text });
            mapEl.appendChild(t);
            setTimeout(function () { t.classList.add('is-in'); }, 10);
            setTimeout(function () { t.classList.remove('is-in'); setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 300); }, ms || 3200);
        }
    };

    function setOpen(v) {
        UI.open = !!v;
        UI.root.classList.toggle('is-open', UI.open);
        document.body.classList.toggle('wgf-sb-open', UI.open);
        UI.root.setAttribute('aria-hidden', UI.open ? 'false' : 'true');
        if (UI.root.inert !== undefined) UI.root.inert = !UI.open;
        quick.refresh();
        emit('sidebar', UI.open);
    }

    /* ----- tombol cepat ----- */
    var quickDefs = [], quickEl = null;
    var quick = {
        add: function (def) {
            var old = quickDefs.filter(function (d) { return d.id === def.id; })[0];
            if (old) quickDefs.splice(quickDefs.indexOf(old), 1);
            def.order = def.order == null ? 50 : def.order;
            quickDefs.push(def);
            quickDefs.sort(function (a, b) { return a.order - b.order; });
            quick.render();
        },
        remove: function (id) { quickDefs = quickDefs.filter(function (d) { return d.id !== id; }); quick.render(); },
        render: function () {
            if (!quickEl) return;
            clear(quickEl);
            var lastGroup = null;
            quickDefs.forEach(function (d) {
                if (d.group !== 'panel') return;
                lastGroup = d.group;
                var b = h('button', {
                    type: 'button', 'class': 'wgf-q' + (d.cls ? ' ' + d.cls : ''), 'data-q': d.id, title: d.title || d.label,
                    onclick: function (e) { e.currentTarget.blur(); d.onClick && d.onClick(); }
                }, [d.dot ? h('span', { 'class': 'wgf-dot', 'aria-hidden': 'true', style: { background: d.dot } }) : null, d.icon ? icon(d.icon) : null, h('span', { text: d.label })]);
                if (d.pressed) b.setAttribute('aria-pressed', 'false');
                quickEl.appendChild(b);
            });
            quick.refresh();
        },
        refresh: function () {
            if (!quickEl) return;
            quickDefs.forEach(function (d) {
                var b = quickEl.querySelector('[data-q="' + d.id + '"]');
                if (!b) return;
                var on = d.pressed ? !!d.pressed() : false;
                if (d.pressed) b.setAttribute('aria-pressed', on ? 'true' : 'false');
                b.classList.toggle('is-on', on);
            });
        }
    };
    on('filter', quick.refresh);
    on('mode', quick.refresh);

    /* =================================================================
     * 6. DAFTAR KANTOR + PENCARIAN  (#5)
     * ================================================================= */
    var L_ = { list: null, count: null, input: null, filt: null, clearBtn: null };

    function searchRecs() {
        var words = norm(state.q).split(/\s+/).filter(Boolean);
        var base = visible();
        if (words.length) {
            base = base.filter(function (r) { return words.every(function (w) { return r.key.indexOf(w) > -1; }); });
        }
        var cmp = {
            nama: function (a, b) { return a.name.localeCompare(b.name, 'id', { numeric: true }); },
            kec: function (a, b) { return a.kec.localeCompare(b.kec, 'id') || a.name.localeCompare(b.name, 'id', { numeric: true }); },
            kantor: function (a, b) {
                return CONFIG.KANTOR.indexOf(a.kantor) - CONFIG.KANTOR.indexOf(b.kantor) || a.name.localeCompare(b.name, 'id', { numeric: true });
            }
        }[state.sort] || null;
        return cmp ? base.sort(cmp) : base;
    }

    function filterSummary() {
        var parts = [];
        filter.jenis.forEach(function (j) { parts.push(jenisLabel(j)); });
        filter.kantor.forEach(function (k) { parts.push(k); });
        filter.kec.forEach(function (k) { parts.push(k.replace(/^Banjarmasin\s+/, '')); });
        return parts;
    }

        function renderList() {
        if (!L_.list) return;
        var recs = searchRecs(), total = records.length;
        clear(L_.list);

        // EDIT (Tahap 1): urut per kecamatan / jenis kantor -> ada judul kelompok
        function kunciGrup(r) {
            if (state.sort === 'kec') return r.kec || 'Tanpa kecamatan';
            if (state.sort === 'kantor') return r.kantor || '-';
            return null;
        }
        function judulGrup(k) {
            if (state.sort === 'kantor') {
                var nama = CONFIG.KANTOR_NAMA[String(k).toUpperCase()];
                return nama ? k + ' · ' + nama : k;
            }
            return k;
        }
        var jumlahGrup = {}, grupSekarang = null;
        recs.forEach(function (r) {
            var k = kunciGrup(r);
            if (k) jumlahGrup[k] = (jumlahGrup[k] || 0) + 1;
        });

        recs.forEach(function (r) {
            var gk = kunciGrup(r);
            if (gk && gk !== grupSekarang) {
                grupSekarang = gk;
                L_.list.appendChild(h('li', { 'class': 'wgf-grup' }, [
                    h('span', { 'class': 'wgf-grup-n', text: judulGrup(gk) }),
                    h('span', { 'class': 'wgf-grup-c', text: String(jumlahGrup[gk]) })
                ]));
            }
            var li = h('li', { 'class': 'wgf-li' }, [
                h('button', {
                    type: 'button', 'class': 'wgf-item' + (state.active === r ? ' is-active' : ''), 'data-id': r.id,
                    title: r.name, onclick: function () { focusBank(r); }
                }, [
                    h('span', { 'class': 'wgf-dotw' }, [dot(r)]),
                    h('span', { 'class': 'wgf-item-main' }, [
                        h('b', { text: r.name }),
                        h('small', { text: [r.kantor, r.kec, jenisLabel(r.jenis)].filter(Boolean).join(' · ') })
                    ]),
                    icon('chevron-right')
                ])
            ]);
            L_.list.appendChild(li);
        });
        var nVis = visible().length;
        var txt = state.q.trim() ?
            fmtNum(recs.length) + ' kantor cocok dengan “' + state.q.trim() + '”' :
            (filterActive() ? 'Menampilkan ' + fmtNum(nVis) + ' dari ' + fmtNum(total) + ' kantor' : fmtNum(total) + ' kantor bank');
        L_.count.textContent = txt;

        clear(L_.filt);
        if (filterActive()) {
            L_.filt.hidden = false;
            L_.filt.appendChild(h('span', { 'class': 'wgf-fchips-l' }, [icon('filter'), ' Filter: ' + filterSummary().join(' · ')]));
            L_.filt.appendChild(h('button', { type: 'button', 'class': 'wgf-link', text: 'Hapus', onclick: resetFilter }));
        } else L_.filt.hidden = true;

        if (!recs.length) {
            var empty = h('li', { 'class': 'wgf-empty' }, [
                icon('search'),
                h('p', { text: 'Tidak ada kantor yang cocok.' }),
                h('div', { 'class': 'wgf-empty-a' }, [
                    state.q ? h('button', { type: 'button', 'class': 'wgf-btn', text: 'Hapus pencarian', onclick: function () { setQuery(''); L_.input.focus(); } }) : null,
                    filterActive() ? h('button', { type: 'button', 'class': 'wgf-btn', text: 'Hapus filter', onclick: resetFilter }) : null
                ])
            ]);
            L_.list.appendChild(empty);
        }
        L_.clearBtn.hidden = !state.q;
        var a = L_.list.querySelector('.is-active');
        if (a && a.scrollIntoView) a.scrollIntoView({ block: 'nearest' });
    }

    function setQuery(q) {
        state.q = q || '';
        if (L_.input && L_.input.value !== state.q) L_.input.value = state.q;
        renderList();
        emit('search', state.q);
    }

    function buildListTab(panel) {
        L_.input = h('input', {
            type: 'search', 'class': 'wgf-input', id: 'wgf-q', placeholder: 'Cari bank, kecamatan, atau alamat…',
            autocomplete: 'off', 'aria-label': 'Cari kantor bank',
            oninput: function (e) { setQuery(e.target.value); },
            onkeydown: function (e) {
                if (e.key === 'Enter') { var f = searchRecs()[0]; if (f) focusBank(f); }
                else if (e.key === 'Escape' && state.q) { setQuery(''); e.stopPropagation(); }
            }
        });
        L_.clearBtn = h('button', { type: 'button', 'class': 'wgf-clear', 'aria-label': 'Hapus pencarian', hidden: true, onclick: function () { setQuery(''); L_.input.focus(); } }, [icon('times')]);
        var sort = h('select', {
            'class': 'wgf-select', 'aria-label': 'Urutkan daftar',
            onchange: function (e) { state.sort = e.target.value; renderList(); }
        }, [
            h('option', { value: 'nama', text: 'Urut: Nama' }),
            h('option', { value: 'kec', text: 'Urut: Kecamatan' }),
            h('option', { value: 'kantor', text: 'Urut: Jenis kantor' })
        ]);
        L_.count = h('span', { 'class': 'wgf-count', 'aria-live': 'polite' });
        L_.filt = h('div', { 'class': 'wgf-fchips', hidden: true });
        L_.list = h('ul', { 'class': 'wgf-list' });
        panel.appendChild(h('div', { 'class': 'wgf-searchbox' }, [
            h('label', { 'class': 'wgf-search', 'for': 'wgf-q' }, [icon('search'), L_.input, L_.clearBtn])
        ]));
        panel.appendChild(h('div', { 'class': 'wgf-listbar' }, [L_.count, sort]));
        panel.appendChild(L_.filt);
        panel.appendChild(L_.list);
    }

    /* =================================================================
     * 7. STATISTIK RINGKAS  (#8) — mengikuti filter
     * ================================================================= */
    function stackBar(parts, total) {
        var bar = h('div', { 'class': 'wgf-stack', role: 'img', 'aria-label': parts.map(function (p) { return p.label + ' ' + p.n; }).join(', ') });
        parts.forEach(function (p) {
            if (!p.n) return;
            bar.appendChild(h('span', { style: { width: (p.n / total * 100) + '%', background: p.color }, title: p.label + ': ' + p.n }));
        });
        return bar;
    }
    function statRow(label, parts, total) {
        var leg = h('div', { 'class': 'wgf-sleg' });
        parts.forEach(function (p) {
            leg.appendChild(h('span', { 'class': 'wgf-sleg-i' + (p.n ? '' : ' is-zero') }, [
                h('i', { style: { background: p.color }, 'aria-hidden': 'true' }), p.label + ' ', h('b', { text: String(p.n) })
            ]));
        });
        return h('div', { 'class': 'wgf-srow' }, [h('div', { 'class': 'wgf-slabel', text: label }), total ? stackBar(parts, total) : h('div', { 'class': 'wgf-stack is-empty' }), leg]);
    }
    function renderStats() {
        if (!UI.stats) return;
        var vis = visible(), n = vis.length;
        var banks = {}, kecs = {};
        vis.forEach(function (r) { banks[norm(r.bank || r.name)] = 1; if (r.kec) kecs[r.kec] = 1; });
        var kecTotal = kec.list.length || Object.keys(records.reduce(function (a, r) { if (r.kec) a[r.kec] = 1; return a; }, {})).length;
        clear(UI.stats);
        var tile = function (big, small, label) {
            return h('div', { 'class': 'wgf-tile' }, [
                h('div', { 'class': 'wgf-tile-n' }, [String(big), small ? h('small', { text: small }) : null]),
                h('div', { 'class': 'wgf-tile-l', text: label })
            ]);
        };
        UI.stats.appendChild(h('div', { 'class': 'wgf-tiles' }, [
            tile(fmtNum(n), filterActive() ? '/ ' + fmtNum(records.length) : '', 'Kantor'),
            tile(Object.keys(kecs).length, filterActive() && kecTotal ? '/ ' + kecTotal : '', 'Kecamatan'),
            tile(Object.keys(banks).length, '', 'Merek bank')
        ]));
        var cj = Object.keys(CONFIG.JENIS).map(function (j) {
            return { label: jenisLabel(j), color: jenisColor(j), n: vis.filter(function (r) { return r.jenis === j; }).length };
        });
        var ck = CONFIG.KANTOR.map(function (k, i) {
            return { label: k, color: CONFIG.KANTOR_WARNA[i] || '#8aa', n: vis.filter(function (r) { return r.kantor === k; }).length };
        });
        UI.stats.appendChild(statRow('Jenis bank', cj, n));
        UI.stats.appendChild(statRow('Jenis kantor', ck, n));
    }

    /** Padding untuk fitBounds / flyToBounds supaya hasil tidak tertutup sidebar atau lembar bawah. */
    function viewPadding(top) {
        var m = isMobile(), sheet = Math.min(window.innerHeight * 0.56, 480);
        return {
            paddingTopLeft: [(!m && UI.open) ? 376 : 24, top || 90],
            paddingBottomRight: [24, m ? (UI.open ? sheet + 24 : 90) : 90]
        };
    }

    /** Baris kantor bank yang dipakai di hasil analisis (bank terdekat, jangkauan). */
    function bankRow(rec, distText, actions, rank) {
        return h('div', { 'class': 'wgf-brow' }, [
            rank != null ? h('span', { 'class': 'wgf-brow-rank', text: String(rank) }) : h('span', { 'class': 'wgf-dotw' }, [dot(rec)]),
            h('span', { 'class': 'wgf-brow-main' }, [
                h('b', { text: rec.name }),
                h('small', { text: [rec.kantor, rec.kec, jenisLabel(rec.jenis)].filter(Boolean).join(' · ') })
            ]),
            h('span', { 'class': 'wgf-brow-d', text: distText }),
            actions && actions.length ? h('span', { 'class': 'wgf-brow-a' }, actions) : null
        ]);
    }

    /* =================================================================
     * 8. MEMBANGUN UI
     * ================================================================= */
    function buatTombolPanel() {
        var btn = h('button', { type: 'button', 'class': 'wgf-pbtn', id: 'wgf-pbtn', title: 'Buka / tutup panel kantor bank', 'aria-label': 'Buka / tutup panel kantor bank', 'aria-pressed': 'false',
            onclick: function (e) { e.currentTarget.blur(); ui.toggle(); } }, [icon('columns'), h('span', { text: 'Kantor Bank' })]);
        var box = h('div', { 'class': 'leaflet-control wgf-pctl' }, [btn]);
        L.DomEvent.disableClickPropagation(box);
        var zoom = mapEl.querySelector('.leaflet-control-zoom');
        if (zoom && zoom.parentNode) zoom.parentNode.insertBefore(box, zoom.nextSibling);   // tepat setelah zoom
        else {                                                                              // cadangan kalau zoom tidak ketemu
            var sudut = mapEl.querySelector('.leaflet-top.leaflet-left');
            if (sudut) sudut.insertBefore(box, sudut.firstChild); else mapEl.appendChild(box);
        }
        on('sidebar', function (buka) { btn.setAttribute('aria-pressed', buka ? 'true' : 'false'); btn.classList.toggle('is-on', !!buka); });
    }
    function buildUI() {
        UI.stats = null;
        UI.tabsEl = h('nav', { 'class': 'wgf-tabs', role: 'tablist', 'aria-label': 'Bagian panel' });
        UI.bodyEl = h('div', { 'class': 'wgf-body' });
        UI.root = h('aside', { 'class': 'wgf wgf-sidebar', id: 'wgf-sidebar', 'aria-label': 'Panel kantor bank' }, [
            h('header', { 'class': 'wgf-head' }, [
                h('div', { 'class': 'wgf-title' }, [icon('university'), h('div', {}, [h('b', { text: 'Kantor Bank' }), h('small', { text: 'Kota Banjarmasin' })])]),
                h('button', { type: 'button', 'class': 'wgf-collapse', 'aria-label': 'Sembunyikan panel', title: 'Sembunyikan panel', onclick: function () { ui.close(); } }, [icon(isMobile() ? 'chevron-down' : 'chevron-left')])
            ]),
            UI.stats, UI.tabsEl, UI.bodyEl
        ]);
        L.DomEvent.disableClickPropagation(UI.root);
        L.DomEvent.disableScrollPropagation(UI.root);
        mapEl.appendChild(UI.root);

        quickEl = h('div', { 'class': 'wgf wgf-quick', role: 'toolbar', 'aria-label': 'Tombol cepat' });
        L.DomEvent.disableClickPropagation(quickEl);
        L.DomEvent.disableScrollPropagation(quickEl);

        buildListTab(ui.tab('daftar', { label: 'Daftar', icon: 'list-ul', order: 30 }));
        
        buatTombolPanel();   // EDIT (Tahap 3): menggantikan tombol cepat "Panel"

        setOpen(!isMobile() && window.innerWidth >= CONFIG.BUKA_OTOMATIS_MIN_LEBAR);
        renderList();
        renderStats();
    }

    on('filter', function () { renderList(); renderStats(); });
    on('select', function () {
        if (!L_.list) return;
        var cur = L_.list.querySelector('.is-active');
        if (cur) cur.classList.remove('is-active');
        if (state.active) {
            var it = L_.list.querySelector('[data-id="' + String(state.active.id).replace(/"/g, '') + '"]');
            if (it) { it.classList.add('is-active'); if (it.scrollIntoView) it.scrollIntoView({ block: 'nearest' }); }
        }
    });

    function resetAll(opts) {
        opts = opts || {};
        mode.clear();
        map.closePopup();
        select(null);
        if (state.q) setQuery('');
        resetFilter();
        emit('reset', opts);
        if (opts.view) {
            try {
                if (typeof window.resetTampilan === 'function') window.resetTampilan();
                else {
                    var b = L.latLngBounds([]);
                    if (kec.list.length) kec.list.forEach(function (k) { b.extend(k.bounds); });
                    else records.forEach(function (r) { b.extend(r.ll); });
                    map.flyToBounds(b, { duration: 0.6 });
                }
            } catch (e) { console.error('[WGF] reset tampilan', e); }
        }
    }

    /* =================================================================
     * 9. API PUBLIK
     * ================================================================= */
    window.WGF = {
        version: '2.0',
        config: CONFIG,
        records: records, byId: byId, kec: kec,
        visible: visible, isVisible: pass, filterActive: filterActive,
        getFilter: getFilter, setFilter: setFilter, resetFilter: resetFilter,
        setHost: setHost, applyToMap: applyToMap,
        nearest: nearest, select: select, active: function () { return state.active; },
        focusBank: focusBank, recOfLayer: recOfLayer,
        setQuery: setQuery,
        on: on, emit: emit,
        ui: ui, quick: quick, mode: mode, clicks: clicks,
        resetAll: resetAll,
        util: {
            h: h, icon: icon, clear: clear, norm: norm, fmtNum: fmtNum, fmtDist: fmtDist, getp: getp, cssVar: cssVar,
            jenisColor: jenisColor, jenisLabel: jenisLabel, dot: dot, isMobile: isMobile,
            viewPadding: viewPadding, bankRow: bankRow
        }
    };

    buildUI();
    window.addEventListener('resize', function () { quick.refresh(); });
})();