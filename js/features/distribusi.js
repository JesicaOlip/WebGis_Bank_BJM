// ===== Panel "Distribusi per Kecamatan" + "Kecamatan Terpadat" (Sekilas Data) =====
// Angka dibaca langsung dari data/JumlahKantorperKecamatan_1.js (tidak ada angka ketik manual)
(function () {
    var wadahDist = document.getElementById('distribusi');
    var wadahRank = document.getElementById('peringkat');
    var panel = document.querySelector('.panel-data');
    if (!wadahDist || !wadahRank || !panel) return;

    // Jenis kantor dibaca dari kolom pada file data dan dipakai untuk warna matriks.
    var JENIS = [
        { kode: 'KCU',  label: 'KCU',  kelas: 'kcu' },
        { kode: 'KCP',  label: 'KCP',  kelas: 'kcp' },
        { kode: 'Unit', label: 'Unit', kelas: 'unit' }
    ];

    var data = window.json_JumlahKantorperKecamatan_1;
    if (!data || !data.features || !data.features.length) {
        console.warn('[distribusi] json_JumlahKantorperKecamatan_1 tidak ditemukan. Cek urutan tag <script> di beranda.html');
        wadahDist.textContent = 'Data belum dapat dimuat.';
        wadahRank.textContent = 'Data belum dapat dimuat.';
        return;
    }

    function buat(tag, kelas, teks) {
        var e = document.createElement(tag);
        if (kelas) e.className = kelas;
        if (teks !== undefined) e.textContent = teks;
        return e;
    }
    function format(angka, desimal) {
        return Number(angka).toLocaleString('id-ID', {
            minimumFractionDigits: desimal, maximumFractionDigits: desimal
        });
    }

    // Ubah tiap fitur jadi satu baris data (nilai di file berupa teks, jadi diubah ke angka)
    var baris = data.features.map(function (f) {
        var p = f.properties || {};
        var b = {
            nama: p.kecamata || p.nama || '-',
            total: Number(p.JM_TOTAL) || 0,
            luas: Number(p.Luas_KM2) || 0,
            padat: Number(p.KPDT_KM2) || 0
        };
        JENIS.forEach(function (j) { b[j.kode] = Number(p[j.kode]) || 0; });
        return b;
    });

    // Legenda (di judul panel kiri)
    var legenda = document.getElementById('legenda-dist');
    if (legenda) {
        JENIS.forEach(function (j) {
            var l = buat('span', 'leg-item');
            l.appendChild(buat('i', 'dot seg-' + j.kelas));
            l.appendChild(document.createTextNode(j.label));
            legenda.appendChild(l);
        });
    }

    // Panel kiri: satu titik mewakili satu kantor; warna menunjukkan jenis kantor.
    var urutTotal = baris.slice().sort(function (a, b) { return b.total - a.total; });
    urutTotal.forEach(function (b, i) {
        var item = buat('div', 'dist-baris');
        item.style.setProperty('--urut', i);

        var atas = buat('div', 'dist-atas');
        atas.appendChild(buat('span', 'dist-nama', 'Kec. ' + b.nama));
        atas.appendChild(buat('span', 'dist-angka', format(b.total, 0) + ' kantor'));
        item.appendChild(atas);

        var matriks = buat('div', 'dist-baris-matriks');
        matriks.setAttribute('role', 'img');
        var ringkas = [];
        JENIS.forEach(function (j) {
            var n = b[j.kode];
            var grup = buat('div', 'dist-grup dist-grup--' + j.kelas);
            var kepala = buat('div', 'dist-grup-kepala');
            kepala.appendChild(buat('span', 'dist-grup-nama', j.label));
            kepala.appendChild(buat('b', 'dist-grup-jumlah', format(n, 0)));
            grup.appendChild(kepala);

            var titik = buat('span', 'dist-grup-titik');
            titik.setAttribute('aria-hidden', 'true');
            for (var k = 0; k < n; k++) {
                var lingkaran = buat('i', 'dist-titik dist-titik--' + j.kelas);
                lingkaran.style.setProperty('--titik-urut', k);
                titik.appendChild(lingkaran);
            }
            grup.appendChild(titik);
            matriks.appendChild(grup);
            ringkas.push(n + ' ' + j.label);
        });
        matriks.setAttribute('aria-label', b.nama + ': ' + ringkas.join(', ') + ', total ' + format(b.total, 0) + ' kantor.');
        item.appendChild(matriks);
        wadahDist.appendChild(item);
    });

    // Panel kanan: kepadatan tetap diurutkan tertinggi; skala hanya mengatur panjang visual.
    var urutPadat = baris.slice().sort(function (a, b) { return b.padat - a.padat; });
    var skalaMaks = urutPadat.reduce(function (maks, b) { return Math.max(maks, b.padat); }, 0) || 1;
    var skala = buat('div', 'rank-skala');
    skala.appendChild(buat('span', '', '0'));
    skala.appendChild(buat('span', '', format(skalaMaks, 2) + ' kantor/km\u00b2'));
    wadahRank.appendChild(skala);

    urutPadat.forEach(function (b, i) {
        var lajur = buat('div', 'rank-baris' + (i === 0 ? ' rank-baris--maks' : ''));
        lajur.style.setProperty('--urut', i);

        var atas = buat('div', 'rank-atas');
        atas.appendChild(buat('span', 'rank-nama', 'Kec. ' + b.nama));
        var nilai = buat('span', 'rank-nilai');
        nilai.appendChild(buat('b', '', format(b.padat, 2)));
        nilai.appendChild(buat('small', '', 'kantor/km\u00b2'));
        atas.appendChild(nilai);
        lajur.appendChild(atas);

        var track = buat('div', 'rank-track');
        track.setAttribute('role', 'img');
        track.setAttribute('aria-label', 'Kepadatan ' + format(b.padat, 2) + ' kantor per km persegi di ' + b.nama);
        var garis = buat('span', 'rank-garis');
        garis.style.setProperty('--rank-porsi', (b.padat / skalaMaks * 100) + '%');
        track.appendChild(garis);
        lajur.appendChild(track);
        lajur.appendChild(buat('span', 'rank-sub', format(b.total, 0) + ' kantor \u00b7 luas ' + format(b.luas, 2) + ' km\u00b2'));
        wadahRank.appendChild(lajur);
    });

    // Animasi bar mulai saat panel terlihat
    if ('IntersectionObserver' in window) {
        var pengamat = new IntersectionObserver(function (daftar) {
            daftar.forEach(function (d) {
                if (d.isIntersecting) { panel.classList.add('tampil'); pengamat.disconnect(); }
            });
        }, { threshold: 0.15 });
        pengamat.observe(panel);
    } else {
        panel.classList.add('tampil');
    }
})();