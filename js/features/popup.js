// ===== Fitur #11-#14: Popup kartu, Google Maps, foto kantor, status buka/tutup =====
// EDIT (Putaran 3): kartu bank dapat bagian "Kantor bank terdekat · via jalan" (diisi rute-bank.js)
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

    // ----- Fungsi bantu -----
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

    // ----- Foto kantor (#13) -----
    function cfgFoto() {
        var c = (window.CONFIG && CONFIG.foto) || {};
        return {
            folder: c.folder || 'images/',
            ekstensi: c.ekstensi || ['png', 'jpg', 'jpeg', 'webp'],
            khusus: c.khusus || {}
        };
    }
    // Urutan ekstensi yang dicoba untuk satu ID (yang khusus dicoba paling dulu)
    function daftarEkstensi(id) {
        var c = cfgFoto();
        var utama = c.khusus[id];
        var daftar = utama ? [utama] : [];
        c.ekstensi.forEach(function (e) { if (daftar.indexOf(e) === -1) daftar.push(e); });
        return daftar;
    }
    function htmlFoto(p) {
        if (!ada(p['ID'])) return '';
        var c = cfgFoto();
        var id = String(p['ID']);
        return '<div class="pk-foto"><img src="' + c.folder + encodeURIComponent(id) + '.' + daftarEkstensi(id)[0] +
            '" alt="' + esc(ada(p['Nama Bank']) ? p['Nama Bank'] : 'Foto kantor') +
            '" data-id="' + esc(id) + '" data-urut="0"></div>';
    }
    // Coba ekstensi lain kalau gagal, hapus kotak foto kalau semuanya gagal
    // EDIT (Putaran 3): sekaligus mengisi bagian "Kantor bank terdekat" (jalan terus walau kartu tanpa foto)
    function pasangFoto(popup) {
        var el = (popup.getElement && popup.getElement()) || popup._container;
        if (!el) return;

        // TAMBAH (Putaran 3): isi daftar bank terdekat (rute-bank.js)
        var dekat = el.querySelector('.pk-dekat');
        if (dekat) {
            if (window.WGF && WGF.ruteBank) WGF.ruteBank.isiKartu(dekat, function () { if (popup.update) popup.update(); });
            else dekat.hidden = true;
        }

        var img = el.querySelector('.pk-foto img');
        if (!img) return;
        var c = cfgFoto();
        var id = img.getAttribute('data-id');
        var daftar = daftarEkstensi(id);
        function gagal() {
            var urut = Number(img.getAttribute('data-urut')) + 1;
            if (urut < daftar.length) {
                img.setAttribute('data-urut', urut);
                img.src = c.folder + encodeURIComponent(id) + '.' + daftar[urut];
            } else {
                var kotak = img.parentNode;
                if (kotak && kotak.parentNode) kotak.parentNode.removeChild(kotak);
                popup.update();
            }
        }
        img.addEventListener('error', gagal);
        img.addEventListener('load', function () { popup.update(); });
        if (img.complete) { if (img.naturalWidth > 0) popup.update(); else gagal(); }
    }

    // ----- Status Buka / Tutup (#14) -----
    var HARI = ['sen', 'sel', 'rab', 'kam', 'jum', 'sab', 'min'];
    var NAMA_HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
    function idxHari(t) { return HARI.indexOf(String(t).toLowerCase().slice(0, 3)); }
    function fmtJam(m) { return ('0' + Math.floor(m / 60)).slice(-2) + '.' + ('0' + (m % 60)).slice(-2); }

    // Waktu sekarang di Banjarmasin (WITA), tidak tergantung zona waktu pengunjung
    function sekarangWITA() {
        var o = {};
        new Intl.DateTimeFormat('en-GB', {
            timeZone: 'Asia/Makassar', weekday: 'short',
            hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
        }).formatToParts(new Date()).forEach(function (p) { o[p.type] = p.value; });
        var hari = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].indexOf(o.weekday.toLowerCase().slice(0, 3));
        return { hari: hari, menit: (+o.hour) * 60 + (+o.minute) };
    }

    // Ubah teks "Sen-Jum 08.00-15.00; Sab-Min tutup" jadi jadwal 7 hari
    function bacaJadwal(teks) {
        var jadwal = [null, null, null, null, null, null, null];
        var terbaca = false;
        String(teks).split(';').forEach(function (seg) {
            var m = seg.trim().match(/^([A-Za-z]{3}(?:\s*[-,]\s*[A-Za-z]{3})*)\s+(.+)$/);
            if (!m) return;
            var hari = [];
            m[1].split(',').forEach(function (bag) {
                var u = bag.split('-').map(function (x) { return idxHari(x.trim()); });
                if (u.indexOf(-1) !== -1) return;
                if (u.length === 1) { hari.push(u[0]); return; }
                for (var i = u[0]; ; i = (i + 1) % 7) { hari.push(i); if (i === u[1]) break; }
            });
            var isi = m[2].trim();
            var j = isi.match(/(\d{1,2})[.:](\d{2})\s*-\s*(\d{1,2})[.:](\d{2})/);
            var nilai;
            if (j) nilai = { b: (+j[1]) * 60 + (+j[2]), t: (+j[3]) * 60 + (+j[4]) };
            else if (/24\s*jam/i.test(isi)) nilai = { b: 0, t: 1440 };
            else if (/tutup/i.test(isi)) nilai = null;
            else return;
            hari.forEach(function (h) { jadwal[h] = nilai; });
            terbaca = true;
        });
        return terbaca ? jadwal : null;
    }

    // Hitung status saat ini; null kalau teks jam tidak terbaca
    function statusBuka(teks) {
        var jadwal = bacaJadwal(teks);
        if (!jadwal) return null;
        var s = sekarangWITA();
        var hariIni = jadwal[s.hari];
        if (hariIni && s.menit >= hariIni.b && s.menit < hariIni.t) {
            return { buka: true, info: 'tutup pukul ' + fmtJam(hariIni.t) };
        }
        if (hariIni && s.menit < hariIni.b) {
            return { buka: false, info: 'buka pukul ' + fmtJam(hariIni.b) };
        }
        for (var i = 1; i <= 7; i++) {
            var h = (s.hari + i) % 7;
            if (jadwal[h]) {
                return { buka: false, info: 'buka lagi ' + (i === 1 ? 'besok' : NAMA_HARI[h]) + ' pukul ' + fmtJam(jadwal[h].b) };
            }
        }
        return { buka: false, info: '' };
    }

    // Baris jam operasional: label status + jadwal per baris
    function htmlJam(jam) {
        if (!ada(jam)) return '';
        var st = statusBuka(jam);
        var daftar = String(jam).split(';').map(function (s) { return esc(s.trim()); })
            .filter(Boolean).join('<br>');
        var badge = st
            ? '<span class="pk-status ' + (st.buka ? 'buka' : 'tutup') + '">' + (st.buka ? 'Buka' : 'Tutup') + '</span> ' +
              (st.info ? '<small>' + esc(st.info) + '</small>' : '') + '<br>'
            : '';
        return '<div class="pk-baris"><span>Jam Operasional</span><b>' + badge + daftar + '</b></div>';
    }

    // TAMBAH (Putaran 3): wadah "Kantor bank terdekat · via jalan" (isinya diisi rute-bank.js setelah kartu tampil)
    function htmlDekat(p, ll) {
        return '<div class="pk-dekat" data-id="' + esc(ada(p['ID']) ? p['ID'] : '') + '" data-lat="' + ll.lat + '" data-lng="' + ll.lng + '">' +
            '<div class="pk-dekat-h"><span>Kantor bank terdekat · via jalan</span>' +
            '<button type="button" class="pk-dekat-lihat">Lihat di peta</button></div>' +
            '<div class="pk-dekat-isi"></div>' +
        '</div>';
    }

    // ----- Kartu popup bank (#11, #12) -----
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
                htmlJam(p['Jam Operas']) +
                htmlDekat(p, ll) +      // TAMBAH (Putaran 3)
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

    // ----- Ganti popup lama (tabel) dengan popup kartu -----
    var OPSI = { maxWidth: 300, minWidth: 230, maxHeight: 400, className: 'popup-kartu' };
    var OPSI_BANK = { maxWidth: 300, minWidth: 230, maxHeight: 400, className: 'popup-kartu popup-bank' };
    function pasang(lapisan, buat, opsi) {
        if (!lapisan) return;
        lapisan.eachLayer(function (l) {
            l.off('popupopen');   // lepas penangan popup lama dari peta.js
            l.unbindPopup();      // buang popup lama
            l.bindPopup(function (lyr) { return buat(lyr); }, opsi || OPSI);
        });
    }

    BANK.forEach(function (g) {
        pasang(window[g.layer], function (lyr) {
            return htmlBank(lyr.feature.properties, lyr.getLatLng(), g);
        }, OPSI_BANK);
    });
    KECAMATAN.forEach(function (nama) {
        pasang(window[nama], function (lyr) {
            return htmlKecamatan(lyr.feature.properties);
        }, OPSI);
    });

    // Pasang penanganan foto setiap popup terbuka
    map.on('popupopen', function (e) { pasangFoto(e.popup); });
    window.KartuBank = {
        daftar: BANK,
        html: htmlBank,
        pasangFoto: pasangFoto
    };
})();