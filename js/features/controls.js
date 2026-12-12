// ===== Fitur #22: Tombol reset tampilan =====
// Menyediakan: resetTampilan()  (dipanggil tombol "Reset Peta" Farissa)
(function () {
    if (!window.map) return;

    // Batas tampilan awal (sama dengan fitBounds di peta.js)
    var AWAL = [[-3.4596243827055106, 114.5510606957152], [-3.3186439655088087, 114.72518824910534]];

    var kurangGerak = window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Tutup popup, zoom out ke Banjarmasin, lalu kabari fitur lain
    window.resetTampilan = function () {
        map.closePopup();
        map.flyToBounds(AWAL, { duration: 1.0, animate: !kurangGerak });
        document.dispatchEvent(new CustomEvent('tampilanreset'));
    };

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