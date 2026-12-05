// ===== Fitur #2: Mode terang/gelap =====
// Dipakai di index.html (peta) dan beranda.html
(function () {
    var KUNCI = 'tema-webgis';

    // Baca & simpan pilihan tema di browser
    function bacaTersimpan() {
        try { return localStorage.getItem(KUNCI); } catch (e) { return null; }
    }
    function simpan(tema) {
        try { localStorage.setItem(KUNCI, tema); } catch (e) {}
    }

    // Tema awal: pilihan tersimpan, kalau belum ada ikut pengaturan perangkat
    function temaAwal() {
        var tersimpan = bacaTersimpan();
        if (tersimpan === 'dark' || tersimpan === 'light') return tersimpan;
        var gelap = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        return gelap ? 'dark' : 'light';
    }

    function temaSekarang() {
        return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    }

    // Terapkan tema ke halaman + perbarui ikon tombol
    function terapkan(tema) {
        document.documentElement.setAttribute('data-theme', tema);
        var gelap = tema === 'dark';
        var judul = gelap ? 'Ganti ke mode terang' : 'Ganti ke mode gelap';
        document.querySelectorAll('.tombol-tema').forEach(function (b) {
            b.textContent = gelap ? '☀️' : '🌙';
            b.title = judul;
            b.setAttribute('aria-label', judul);
        });
        // Kabar untuk fitur lain (mis. basemap) bahwa tema berubah
        document.dispatchEvent(new CustomEvent('temaberubah', { detail: { tema: tema } }));
    }

    // Klik tombol: balik tema + simpan
    function ganti() {
        var baru = temaSekarang() === 'dark' ? 'light' : 'dark';
        simpan(baru);
        terapkan(baru);
    }

    // Tombol di halaman peta (kontrol Leaflet, kiri atas)
    function buatTombolPeta() {
        var TemaControl = L.Control.extend({
            options: { position: 'topleft' },
            onAdd: function () {
                var wadah = L.DomUtil.create('div', 'leaflet-bar leaflet-control');
                var tombol = L.DomUtil.create('a', 'tombol-tema', wadah);
                tombol.href = '#';
                tombol.setAttribute('role', 'button');
                L.DomEvent.disableClickPropagation(wadah);
                L.DomEvent.on(tombol, 'click', function (e) {
                    L.DomEvent.preventDefault(e);
                    ganti();
                });
                return wadah;
            }
        });
        window.map.addControl(new TemaControl());
    }

    // Tombol di beranda (menu atas, atau melayang kalau tidak ada menu)
    function buatTombolHalaman() {
        var tombol = document.createElement('button');
        tombol.type = 'button';
        tombol.className = 'tombol-tema tombol-tema-halaman';
        tombol.addEventListener('click', ganti);
        var menu = document.querySelector('.nav-menu');
        if (menu) {
            menu.insertBefore(tombol, menu.lastElementChild);
        } else {
            tombol.classList.add('melayang');
            document.body.appendChild(tombol);
        }
    }

    function mulai() {
        terapkan(temaAwal());
        if (window.L && window.map) { buatTombolPeta(); } else { buatTombolHalaman(); }
        terapkan(temaSekarang());
    }

    // Fungsi bersama (boleh dipanggil fitur lain)
    window.ambilTema = temaSekarang;
    window.setTema = function (tema) { simpan(tema); terapkan(tema); };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mulai);
    } else {
        mulai();
    }
})();