// ===== Fitur #22: Tombol reset tampilan =====
// Tombol reset di navbar menggunakan resetTampilan() yang disediakan app.js.
(function () {
    if (!window.map) return;

    // Tombol di kolom kontrol kiri
    var ResetControl = L.Control.extend({
        options: { position: 'topleft' },
        onAdd: function () {
            var wadah = L.DomUtil.create('div', 'leaflet-bar leaflet-control');
            var tombol = L.DomUtil.create('a', 'tombol-reset', wadah);
            tombol.href = '#';
            tombol.setAttribute('role', 'button');
            tombol.title = 'Kembali ke tampilan awal';
            tombol.setAttribute('aria-label', 'Kembali ke tampilan awal');
            tombol.innerHTML = '🏠';
            L.DomEvent.disableClickPropagation(wadah);
            L.DomEvent.on(tombol, 'click', function (e) {
                L.DomEvent.preventDefault(e);
                window.resetTampilan();
            });
            return wadah;
        }
    });
    // DIMATIKAN: tombol reset sekarang ada di navbar (nav-reset)
    // map.addControl(new ResetControl());
})();