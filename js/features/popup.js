// ===== Fitur #11 & #12: Popup kartu + tombol Google Maps =====
(function () {
    if (!window.map) return;

    // Layer bank (nama variabel dari peta.js) dan kelompoknya
    var BANK = [
        { layer: 'layer_BankBUMN_11',   kelompok: 'BUMN',   kelas: 'bumn' },
        { layer: 'layer_BankSwasta_10', kelompok: 'Swasta', kelas: 'swasta' },
        { layer: 'layer_BankBPD_9',     kelompok: 'BPD',    kelas: 'bpd' }
    ];
    // Layer kecamatan yang bisa diklik
    var KECAMATAN = ['layer_JumlahKantorperKecamatan_1', 'layer_KepadatanKantorperKecamatan_2'];

    // Pengaman teks agar aman ditampilkan sebagai HTML
    function esc(t) {
        return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
    function ada(v) { return v !== null && v !== undefined && String(v).trim() !== ''; }

    // Format angka gaya Indonesia (0,43), dengan akhiran opsional
    function fmt(v, desimal, akhiran) {
        if (!ada(v)) return '';
        var n = Number(v);
        var teks = isFinite(n)
            ? n.toLocaleString('id-ID', { maximumFractionDigits: desimal })
            : String(v);
        return teks + (akhiran || '');
    }

    // Satu baris "label : nilai" (dilewati kalau nilai kosong)
    function baris(label, nilai) {
        if (!ada(nilai)) return '';
        return '<div class="pk-baris"><span>' + label + '</span><b>' + esc(nilai) + '</b></div>';
    }

    // Tempat foto kantor (diisi di fitur #13)
    function htmlFoto(p) { return ''; }

    // Kartu popup bank
    function htmlBank(p, ll, g) {
        // Tombol Google Maps memakai koordinat titik bank
        var maps = 'https://www.google.com/maps/search/?api=1&query=' + ll.lat + ',' + ll.lng;
        return '<div class="pk">' +
            '<div class="pk-kepala">' +
                '<div class="pk-kelompok"><i class="pk-titik pk-' + g.kelas + '"></i>Bank ' + g.kelompok + '</div>' +
                '<h3>' + esc(ada(p['Nama Bank']) ? p['Nama Bank'] : 'Kantor Bank') + '</h3>' +
            '</div>' +
            htmlFoto(p) +
            '<div class="pk-isi">' +
                baris('Jenis Bank', p['Jenis Bank']) +
                baris('Jenis Kantor', p['Jenis Kant']) +
                baris('Kecamatan', p['Kecamatan']) +
                baris('Alamat', p['Alamat']) +
                baris('Jam Operasional', p['Jam Operas']) +
                '<a class="pk-tombol" href="' + maps + '" target="_blank" rel="noopener">Buka di Google Maps ↗</a>' +
            '</div>' +
        '</div>';
    }

    // Kartu popup kecamatan
    function htmlKecamatan(p) {
        return '<div class="pk">' +
            '<div class="pk-kepala">' +
                '<div class="pk-kelompok">Kecamatan</div>' +
                '<h3>' + esc(ada(p['kecamata']) ? p['kecamata'] : '-') + '</h3>' +
            '</div>' +
            '<div class="pk-isi">' +
                baris('Total Kantor', fmt(p['JM_TOTAL'], 0)) +
                baris('KCU', fmt(p['KCU'], 0)) +
                baris('KCP', fmt(p['KCP'], 0)) +
                baris('Unit', fmt(p['Unit'], 0)) +
                baris('Persentase', fmt(p['Persen'], 1, '%')) +
                baris('Luas', fmt(p['Luas_KM2'], 2, ' km²')) +
                baris('Kepadatan', fmt(p['KPDT_KM2'], 2, ' kantor/km²')) +
            '</div>' +
        '</div>';
    }

    // Ganti popup lama (tabel) dengan popup kartu
    var OPSI = { maxWidth: 300, minWidth: 230, maxHeight: 400, className: 'popup-kartu' };
    function pasang(lapisan, buat) {
        if (!lapisan) return;
        lapisan.eachLayer(function (l) {
            l.off('popupopen');   // lepas penangan popup lama dari peta.js
            l.unbindPopup();      // buang popup lama
            l.bindPopup(function (lyr) { return buat(lyr); }, OPSI);
        });
    }

    BANK.forEach(function (g) {
        pasang(window[g.layer], function (lyr) {
            return htmlBank(lyr.feature.properties, lyr.getLatLng(), g);
        });
    });
    KECAMATAN.forEach(function (nama) {
        pasang(window[nama], function (lyr) {
            return htmlKecamatan(lyr.feature.properties);
        });
    });
})();