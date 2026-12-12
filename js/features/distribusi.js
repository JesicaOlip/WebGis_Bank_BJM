// ===== Panel "Distribusi per Kecamatan" + "Kecamatan Terpadat" (Sekilas Data) =====
// Angka dibaca langsung dari data/JumlahKantorperKecamatan_1.js (tidak ada angka ketik manual)
(function () {
    var wadahDist = document.getElementById('distribusi');
    var wadahRank = document.getElementById('peringkat');
    var panel = document.querySelector('.panel-data');
    if (!wadahDist || !wadahRank || !panel) return;

    // EDIT: segmen bar = kolom di file data (kode) + tulisan legenda (label)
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

    // Panel kiri: dari kecamatan dengan kantor terbanyak
    var urutTotal = baris.slice().sort(function (a, b) { return b.total - a.total; });
    var terbesar = urutTotal[0].total || 1;
    urutTotal.forEach(function (b, i) {
        var item = buat('div', 'dist-baris');
        item.style.setProperty('--urut', i);

        var atas = buat('div', 'dist-atas');
        atas.appendChild(buat('span', 'dist-nama', 'Kec. ' + b.nama));
        var rincian = JENIS.map(function (j) { return b[j.kode]; }).join(' / ');
        var angka = buat('span', 'dist-angka');
        angka.appendChild(document.createTextNode(rincian + ' '));
        angka.appendChild(buat('b', '', '(' + b.total + ')'));
        atas.appendChild(angka);
        item.appendChild(atas);

        var bar = buat('div', 'dist-bar');
        bar.setAttribute('role', 'img');
        var ringkas = [];
        JENIS.forEach(function (j) {
            var n = b[j.kode];
            if (!n) return;
            var seg = buat('span', 'seg seg-' + j.kelas);
            seg.style.setProperty('--lebar', (n / terbesar * 100) + '%');
            seg.title = j.label + ': ' + n + ' kantor';
            bar.appendChild(seg);
            ringkas.push(n + ' ' + j.label);
        });
        bar.setAttribute('aria-label', b.nama + ': ' + ringkas.join(', '));
        item.appendChild(bar);
        wadahDist.appendChild(item);
    });

    // Panel kanan: kepadatan (kantor per km2) dari tertinggi
    baris.slice().sort(function (a, b) { return b.padat - a.padat; }).forEach(function (b, i) {
        var li = buat('li', 'rank-baris');
        li.appendChild(buat('span', 'rank-no', '0' + (i + 1)));
        var info = buat('div', 'rank-info');
        info.appendChild(buat('span', 'rank-nama', 'Kec. ' + b.nama));
        info.appendChild(buat('span', 'rank-sub', b.total + ' kantor \u00b7 ' + format(b.luas, 2) + ' km\u00b2'));
        li.appendChild(info);
        var nilai = buat('div', 'rank-nilai');
        nilai.appendChild(buat('b', '', format(b.padat, 2)));
        nilai.appendChild(buat('small', '', 'kantor/km\u00b2'));
        li.appendChild(nilai);
        wadahRank.appendChild(li);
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