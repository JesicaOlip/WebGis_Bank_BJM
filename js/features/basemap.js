// ===== Fitur #20: Pilihan basemap =====
// Menyediakan: pilihBasemap(id)  -> 'terang' | 'gelap' | 'osm' | 'satelit' | 'polos'
(function () {
    if (!window.map) return;

    var KUNCI = 'basemap-webgis';
    var cfg = (window.CONFIG && CONFIG.basemap) || {};
    var TRANSPARAN = (cfg.transparansiPoligon !== undefined) ? cfg.transparansiPoligon : 0.55;
    // Layer poligon yang warnanya buram penuh (perlu ditipiskan agar basemap terlihat)
    var POLIGON = ['layer_WilayahKecamatan_0', 'layer_JumlahKantorperKecamatan_1', 'layer_KepadatanKantorperKecamatan_2'];

    var OSM = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
    var CARTO = ' &copy; <a href="https://carto.com/attributions">CARTO</a>';

    // Daftar basemap (layer dibuat saat pertama dipilih)
    var DAFTAR = [
        { id: 'terang', nama: 'Terang', buat: function () {
            return L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
                { subdomains: 'abcd', maxZoom: 19, attribution: OSM + CARTO });
        } },
        { id: 'gelap', nama: 'Gelap', buat: function () {
            return L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
                { subdomains: 'abcd', maxZoom: 19, attribution: OSM + CARTO });
        } },
        { id: 'osm', nama: 'Peta Jalan (OSM)', buat: function () {
            return L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                { maxZoom: 19, attribution: OSM });
        } },
        { id: 'satelit', nama: 'Satelit', buat: function () {
            return L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
                { maxNativeZoom: 18, maxZoom: 19, attribution: 'Tiles &copy; Esri &mdash; Maxar, Earthstar Geographics' });
        } },
        { id: 'polos', nama: 'Polos (tanpa peta dasar)', buat: null }
    ];

    var cache = {};
    var layerAktif = null;
    var idAktif = null;
    var manual = false;     // true kalau pengguna pernah memilih sendiri
    var wadah = null;

    // ----- Simpan / baca pilihan di browser -----
    function bacaTersimpan() {
        try { return localStorage.getItem(KUNCI); } catch (e) { return null; }
    }
    function simpan(id) {
        try { localStorage.setItem(KUNCI, id); } catch (e) {}
    }
    function ada(id) { return DAFTAR.some(function (d) { return d.id === id; }); }

    // Tema halaman sekarang ('dark' / 'light')
    function temaSekarang() {
        var t = document.documentElement.getAttribute('data-theme');
        if (t === 'dark' || t === 'light') return t;
        try {
            var s = localStorage.getItem('tema-webgis');
            if (s === 'dark' || s === 'light') return s;
        } catch (e) {}
        return (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
    }

    // Poligon ditipiskan saat ada basemap, buram penuh saat polos
    function aturPoligon() {
        var op = (idAktif === 'polos') ? 1 : TRANSPARAN;
        POLIGON.forEach(function (nama) {
            var l = window[nama];
            if (l && l.setStyle) l.setStyle({ fillOpacity: op });
        });
    }

    // Ganti basemap
    function pilih(id, dariPengguna) {
        if (!ada(id)) return;
        var item = DAFTAR.filter(function (d) { return d.id === id; })[0];

        if (layerAktif) { map.removeLayer(layerAktif); layerAktif = null; }
        if (item.buat) {
            if (!cache[id]) cache[id] = item.buat();
            layerAktif = cache[id];
            layerAktif.addTo(map);
            layerAktif.bringToBack();
        }
        idAktif = id;
        aturPoligon();
        document.dispatchEvent(new CustomEvent('basemapberubah', { detail: { id: id } }));

        if (wadah) {
            wadah.querySelectorAll('input').forEach(function (r) { r.checked = (r.value === id); });
        }
        if (dariPengguna) { manual = true; simpan(id); }
    }

    // ----- Kontrol: tombol 🗺️ + panel pilihan -----
    var BasemapControl = L.Control.extend({
        options: { position: 'topleft' },
        onAdd: function () {
            wadah = L.DomUtil.create('div', 'kontrol-basemap leaflet-control');

            var bar = L.DomUtil.create('div', 'leaflet-bar', wadah);
            var tombol = L.DomUtil.create('a', 'tombol-basemap', bar);
            tombol.href = '#';
            tombol.setAttribute('role', 'button');
            tombol.title = 'Pilih peta dasar';
            tombol.setAttribute('aria-label', 'Pilih peta dasar');
            tombol.innerHTML = '🗺️';

            var panel = L.DomUtil.create('div', 'panel-basemap', wadah);
            var html = '<h4>Peta Dasar</h4>';
            DAFTAR.forEach(function (d) {
                html += '<label><input type="radio" name="basemap-webgis" value="' + d.id + '"> ' + d.nama + '</label>';
            });
            panel.innerHTML = html;

            L.DomEvent.disableClickPropagation(wadah);
            L.DomEvent.disableScrollPropagation(wadah);

            // Buka / tutup panel
            L.DomEvent.on(tombol, 'click', function (e) {
                L.DomEvent.preventDefault(e);
                wadah.classList.toggle('terbuka');
            });
            // Pilih basemap
            panel.addEventListener('change', function (e) {
                if (e.target && e.target.name === 'basemap-webgis') {
                    pilih(e.target.value, true);
                    wadah.classList.remove('terbuka');
                }
            });
            return wadah;
        }
    });
    map.addControl(new BasemapControl());

    // Tutup panel saat peta diklik
    map.on('click', function () { if (wadah) wadah.classList.remove('terbuka'); });

    // ----- Basemap awal -----
    var tersimpan = bacaTersimpan();
    if (tersimpan && ada(tersimpan)) {
        manual = true;
        pilih(tersimpan, false);
    } else {
        pilih(temaSekarang() === 'dark' ? 'gelap' : 'terang', false);
    }

    // Kalau pengguna belum memilih sendiri, basemap ikut mode terang/gelap
    document.addEventListener('temaberubah', function (e) {
        if (manual) return;
        pilih(e.detail && e.detail.tema === 'dark' ? 'gelap' : 'terang', false);
    });

    // Boleh dipanggil fitur lain
    window.pilihBasemap = function (id) { pilih(id, true); };
    window.ambilBasemap = function () { return idAktif; };
    window.daftarBasemap = DAFTAR.map(function (d) { return { id: d.id, nama: d.nama }; });
})();