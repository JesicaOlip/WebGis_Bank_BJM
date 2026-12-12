// ===== Fitur #9: Legenda yang bisa dilipat =====
// Menampilkan legenda hanya untuk layer yang sedang aktif di peta
// EDIT (Putaran 2): legenda tetap di kiri bawah peta (tidak lagi dipindah ke kolom kanan).
//                   Ikon di kepala legenda dibuat di sini, bukan lagi oleh panel-kanan.js
(function () {
    if (!window.map) return;

    // TAMBAH: layar selebar ini atau lebih -> legenda terbuka saat web dibuka; kalau lebih sempit, terlipat
    var BUKA_AWAL_MIN_LEBAR = 1000;

    // Daftar legenda: nama layer (variabel dari peta.js) + isi legenda (gambar di folder legend/)
    var FOLDER = 'legend/';
    var DAFTAR = [
        { nama: 'Bank BUMN',   layer: 'layer_BankBUMN_11',   item: [{ img: 'BankBUMN_11.png',   teks: 'Bank BUMN' }] },
        { nama: 'Bank Swasta', layer: 'layer_BankSwasta_10', item: [{ img: 'BankSwasta_10.png', teks: 'Bank Swasta' }] },
        { nama: 'Bank BPD',    layer: 'layer_BankBPD_9',     item: [{ img: 'BankBPD_9.png',     teks: 'Bank BPD' }] },
        { nama: 'Batas Kecamatan', layer: 'layer_BatasKecamatan_8', item: [{ img: 'BatasKecamatan_8.png', teks: 'Batas Kecamatan' }] },
        { nama: 'Jalan', layer: 'layer_Jalan_7', item: [
            { img: 'Jalan_7_primary0.png',   teks: 'Primary' },
            { img: 'Jalan_7_secondary1.png', teks: 'Secondary' },
            { img: 'Jalan_7_tertiary2.png',  teks: 'Tertiary' },
            { img: 'Jalan_7_trunk3.png',     teks: 'Trunk' }
        ] },
        { nama: 'Sungai', layer: 'layer_Sungai_6', item: [{ img: 'Sungai_6.png', teks: 'Sungai' }] },
        { nama: 'Area di Luar Jangkauan', layer: 'layer_AreadiLuarJangkauan_5', item: [{ img: 'AreadiLuarJangkauan_5.png', teks: 'Area di Luar Jangkauan' }] },
        { nama: 'Jangkauan Bank (2,5 km)', layer: 'layer_JangkauanBank25km_4', item: [{ img: 'JangkauanBank25km_4.png', teks: 'Jangkauan Bank (2,5 km)' }] },
        { nama: 'Kepadatan Kantor per Kecamatan', layer: 'layer_KepadatanKantorperKecamatan_2', item: [
            { img: 'KepadatanKantorperKecamatan_2_Rendah0080.png',       teks: 'Rendah (0,08)' },
            { img: 'KepadatanKantorperKecamatan_2_Sedang0080431.png',    teks: 'Sedang (&gt; 0,08 – 0,43)' },
            { img: 'KepadatanKantorperKecamatan_2_Tinggi0430652.png',    teks: 'Tinggi (&gt; 0,43 – 0,65)' },
            { img: 'KepadatanKantorperKecamatan_2_SangatTinggi0654803.png', teks: 'Sangat Tinggi (&gt; 0,65 – 4,80)' }
        ] },
        { nama: 'Jumlah Kantor per Kecamatan', layer: 'layer_JumlahKantorperKecamatan_1', item: [
            { img: 'JumlahKantorperKecamatan_1_Rendah30.png',       teks: 'Rendah (3)' },
            { img: 'JumlahKantorperKecamatan_1_Sedang361.png',      teks: 'Sedang (&gt; 3 – 6)' },
            { img: 'JumlahKantorperKecamatan_1_Tinggi6112.png',     teks: 'Tinggi (&gt; 6 – 11)' },
            { img: 'JumlahKantorperKecamatan_1_SangatTinggi11323.png', teks: 'Sangat Tinggi (&gt; 11 – 32)' }
        ] },
        { nama: 'Wilayah Kecamatan', layer: 'layer_WilayahKecamatan_0', item: [
            { img: 'WilayahKecamatan_0_BanjarmasinBarat0.png',   teks: 'Banjarmasin Barat' },
            { img: 'WilayahKecamatan_0_BanjarmasinSelatan1.png', teks: 'Banjarmasin Selatan' },
            { img: 'WilayahKecamatan_0_BanjarmasinTengah2.png',  teks: 'Banjarmasin Tengah' },
            { img: 'WilayahKecamatan_0_BanjarmasinTimur3.png',   teks: 'Banjarmasin Timur' },
            { img: 'WilayahKecamatan_0_BanjarmasinUtara4.png',   teks: 'Banjarmasin Utara' }
        ] }
    ];

    var wadah, isi;

    // Susun isi legenda dari layer yang aktif
    function render() {
        var html = '';
        DAFTAR.forEach(function (e) {
            var lyr = window[e.layer];
            if (!lyr || !map.hasLayer(lyr)) return;

            var tunggal = e.item.length === 1 && e.item[0].teks === e.nama;
            html += '<div class="legenda-bagian">';
            if (!tunggal) html += '<div class="legenda-judul">' + e.nama + '</div>';
            e.item.forEach(function (i) {
                html += '<div class="legenda-baris"><img src="' + FOLDER + i.img + '" alt=""><span>' + i.teks + '</span></div>';
            });
            html += '</div>';
        });
        isi.innerHTML = html || '<div class="legenda-kosong">Tidak ada layer aktif</div>';
    }

    // Kontrol legenda di kiri bawah peta
    var LegendaControl = L.Control.extend({
        options: { position: 'bottomleft' },
        onAdd: function () {
            wadah = L.DomUtil.create('div', 'legenda leaflet-control');
            // EDIT: ditambah ikon daftar di kepala legenda
            wadah.innerHTML =
                '<button type="button" class="legenda-kepala" aria-expanded="true">' +
                '<i class="fas fa-list legenda-ikon" aria-hidden="true"></i>' +
                '<span>Legenda</span><span class="legenda-panah">▾</span></button>' +
                '<div class="legenda-isi"></div>';
            isi = wadah.querySelector('.legenda-isi');
            L.DomEvent.disableClickPropagation(wadah);
            L.DomEvent.disableScrollPropagation(wadah);

            // Lipat / buka
            var kepala = wadah.querySelector('.legenda-kepala');
            kepala.addEventListener('click', function () {
                var tutup = wadah.classList.toggle('tertutup');
                kepala.setAttribute('aria-expanded', tutup ? 'false' : 'true');
            });

            // EDIT: di layar yang lebih sempit dari BUKA_AWAL_MIN_LEBAR, awalnya terlipat
            if (window.innerWidth < BUKA_AWAL_MIN_LEBAR) {
                wadah.classList.add('tertutup');
                kepala.setAttribute('aria-expanded', 'false');
            }
            return wadah;
        }
    });
    map.addControl(new LegendaControl());

    // Perbarui legenda saat layer dinyalakan / dimatikan (ditunda agar ringan)
    var timer = null;
    function jadwalkan() {
        clearTimeout(timer);
        timer = setTimeout(render, 80);
    }
    map.on('layeradd layerremove', jadwalkan);

    render();

    // Boleh dipanggil fitur lain
    window.perbaruiLegenda = render;
})();