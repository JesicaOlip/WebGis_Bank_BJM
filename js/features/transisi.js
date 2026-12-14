// ===== Animasi perpindahan halaman beranda <-> peta =====
// File BARU: js/features/transisi.js  (dipasang di index.html DAN peta.html, tepat di bawah <body>)
(function () {
    'use strict';

    var DURASI = 320;     // EDIT: lama layar bergeser (ms), samakan dengan --transisi-durasi di transisi.css
    var TAHAN = 80;       // EDIT: lama layar bertahan menutup setelah halaman tujuan siap (ms)
    var KUNCI = 'transisi-arah';
    var html = document.documentElement;
    var kurangGerak = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    // Halaman ini peta atau beranda? (peta punya #map). Dicek saat diklik, karena script ini dipasang di atas <body>
    function halamanIni() { return document.getElementById('map') ? 'peta' : 'beranda'; }

    var LOGO = '<svg class="transisi-logo" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<rect width="32" height="32" rx="9" fill="rgba(255,255,255,.14)" stroke="rgba(255,255,255,.35)"/>' +
        '<path d="M16 5 L27 12 H5 Z" fill="#fff"/><circle cx="16" cy="9.6" r="1.5" fill="#e9c46a"/>' +
        '<rect x="8" y="14" width="2.6" height="8" rx="1" fill="#fff"/><rect x="12.7" y="14" width="2.6" height="8" rx="1" fill="#fff"/>' +
        '<rect x="17.4" y="14" width="2.6" height="8" rx="1" fill="#fff"/><rect x="22" y="14" width="2.6" height="8" rx="1" fill="#fff"/>' +
        '<rect x="6" y="23.5" width="20" height="2.5" rx="1.2" fill="#fff"/></svg>';

    function buatLayar(dariAtas) {
        var el = document.createElement('div');
        el.className = 'transisi' + (dariAtas ? ' transisi--atas' : '');
        el.setAttribute('aria-hidden', 'true');
        el.innerHTML = LOGO + '<div class="transisi-nama">PARAK<span>BANK</span></div>' +
            '<div class="transisi-status" role="status" aria-live="polite">Menyiapkan peta…</div>' +
            '<div class="transisi-garis" aria-hidden="true"><i></i></div>';
        document.body.appendChild(el);
        return el;
    }

    // Link ini menuju halaman apa? 'beranda' / 'peta' / null (bukan salah satunya)
    function tujuanDari(path) {
        var file = String(path || '').split('/').pop().toLowerCase();
        if (file === 'peta.html') return 'peta';
        if (file === 'index.html' || file === 'beranda.html' || file === '') return 'beranda';
        return null;
    }

    /* ---------- HALAMAN TUJUAN: layar terangkat ---------- */
    var layarMasuk = null, arahMasuk = null;
    try {
        var v = String(sessionStorage.getItem(KUNCI) || '').split('|');
        sessionStorage.removeItem(KUNCI);
        if (v[0] && Date.now() - Number(v[1]) < 8000) arahMasuk = v[0];
    } catch (e) { /* abaikan */ }

    function bersihkanPenutup() { html.classList.remove('transisi-masuk'); }

    if (arahMasuk && !kurangGerak && document.body) {
        // layar yang sama dengan penutup sementara, langsung menutup tanpa animasi
        layarMasuk = buatLayar(arahMasuk === 'beranda');
        layarMasuk.style.transition = 'none';
        layarMasuk.classList.add('is-tutup');
        bersihkanPenutup();

        var selesai = false;
        var keluar = function () {
            if (selesai) return;
            selesai = true;
            layarMasuk.style.transition = '';
            layarMasuk.classList.remove('is-tutup');
            layarMasuk.classList.add(arahMasuk === 'peta' ? 'is-keluar-atas' : 'is-keluar-bawah');
            setTimeout(function () { if (layarMasuk && layarMasuk.parentNode) layarMasuk.parentNode.removeChild(layarMasuk); }, DURASI + 150);
        };
        // Tunggu komponen peta siap; tetap ada batas waktu untuk koneksi lambat.
        var status = layarMasuk.querySelector('.transisi-status');
        var siapPeta = function () {
            if (status) status.textContent = 'Peta siap digunakan';
            setTimeout(keluar, TAHAN);
        };
        requestAnimationFrame(function () { requestAnimationFrame(function () {
            if (arahMasuk === 'peta') {
                if (window.map && typeof window.map.whenReady === 'function') window.map.whenReady(siapPeta);
                else if (document.readyState !== 'loading') setTimeout(siapPeta, TAHAN);
                else document.addEventListener('DOMContentLoaded', function () { setTimeout(siapPeta, TAHAN); });
            } else if (document.readyState !== 'loading') {
                setTimeout(keluar, TAHAN);
            } else {
                document.addEventListener('DOMContentLoaded', function () { setTimeout(keluar, TAHAN); });
            }
            setTimeout(keluar, 8000);
        }); });
    } else {
        bersihkanPenutup();
    }

    /* ---------- HALAMAN ASAL: layar menutup lalu pindah ---------- */
    var sedangPindah = false;
    document.addEventListener('click', function (e) {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
        if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
        var url;
        try { url = new URL(a.href, location.href); } catch (err) { return; }
        if (url.origin !== location.origin) return;
        var tujuan = tujuanDari(url.pathname);
        if (!tujuan || tujuan === halamanIni()) return;          // bukan perpindahan beranda <-> peta
        e.preventDefault();
        if (sedangPindah) return;
        sedangPindah = true;
        if (kurangGerak) { location.href = url.href; return; }
        try { sessionStorage.setItem(KUNCI, tujuan + '|' + Date.now()); } catch (err) { /* abaikan */ }
        var layar = buatLayar(tujuan === 'beranda');
        void layar.offsetWidth;                                 // paksa browser menghitung posisi awal dulu
        layar.classList.add('is-tutup');
        setTimeout(function () { location.href = url.href; }, DURASI + 80);
    });

    // Tombol "kembali" browser: halaman bisa dipulihkan dari cache dalam keadaan tertutup layar -> buang
    window.addEventListener('pageshow', function (e) {
        if (!e.persisted) return;
        sedangPindah = false;
        bersihkanPenutup();
        var sisa = document.querySelectorAll('.transisi');
        for (var i = 0; i < sisa.length; i++) sisa[i].parentNode.removeChild(sisa[i]);
    });
})();