(function () {
    'use strict';

    if (!window.WGF) { console.warn('[filter.js] sidebar.js belum termuat — filter tidak dibuat.'); return; }
    var W = window.WGF, U = W.util, h = U.h, icon = U.icon;

    /* ---- definisi kelompok filter ------------------------------------ */
    var GROUPS = [
        {
            key: 'jenis', legend: 'Jenis bank',
            values: function () { return Object.keys(W.config.JENIS); },
            label: function (v) { return U.jenisLabel(v); },
            of: function (r) { return r.jenis; },
            dot: function (v) { return U.jenisColor(v); }
        },
        {
            key: 'kantor', legend: 'Jenis kantor',
            values: function () { return W.config.KANTOR.slice(); },
            label: function (v) { return v; },
            title: function (v) { return W.config.KANTOR_NAMA[v.toUpperCase()] || v; },
            of: function (r) { return r.kantor; }
        },
        {
            key: 'kec', legend: 'Kecamatan',
            values: function () {
                var seen = {};
                W.records.forEach(function (r) { if (r.kec) seen[r.kec] = 1; });
                return Object.keys(seen).sort(function (a, b) { return a.localeCompare(b, 'id'); });
            },
            label: function (v) { return v.replace(/^Banjarmasin\s+/, ''); },
            of: function (r) { return r.kec; }
        }
    ];
    var BY_KEY = {};
    GROUPS.forEach(function (g) { BY_KEY[g.key] = g; });

    /** Jumlah kantor untuk satu pilihan, dengan memperhitungkan kelompok LAIN yang sedang aktif. */
    function facetCount(key, value) {
        var f = W.getFilter();
        return W.records.filter(function (r) {
            if (BY_KEY[key].of(r) !== value) return false;
            return GROUPS.every(function (g) { return g.key === key || !f[g.key].length || f[g.key].indexOf(g.of(r)) > -1; });
        }).length;
    }

    function toggle(key, value) {
        var f = W.getFilter(), arr = f[key], i = arr.indexOf(value);
        if (i > -1) arr.splice(i, 1); else arr.push(value);
        var part = {}; part[key] = arr;
        W.setFilter(part);
    }

    /* ---- tab Filter ---------------------------------------------------- */
    var panel = W.ui.tab('filter', { label: 'Filter', icon: 'sliders-h', order: 20 });
    var chipRefs = [];     // {g, v, btn, n}
    var note, resetBtn;

    function build() {
        var wrap = h('div', { 'class': 'wgf-fpane' });
        resetBtn = h('button', { type: 'button', 'class': 'wgf-link', text: 'Reset filter', onclick: W.resetFilter });
        wrap.appendChild(h('div', { 'class': 'wgf-fhead' }, [h('b', { text: 'Saring kantor' }), resetBtn]));
        wrap.appendChild(h('p', { 'class': 'wgf-fhelp', text: 'Pilihan memengaruhi peta, daftar, statistik, dan grafik sekaligus.' }));

        GROUPS.forEach(function (g) {
            var chips = h('div', { 'class': 'wgf-chips' });
            g.values().forEach(function (v) {
                var n = h('span', { 'class': 'wgf-chip-n' });
                var btn = h('button', {
                    type: 'button', 'class': 'wgf-chip', 'aria-pressed': 'false', 'data-k': g.key, 'data-v': v,
                    title: g.title ? g.title(v) : null,
                    onclick: function () { toggle(g.key, v); }
                }, [
                    g.dot ? h('span', { 'class': 'wgf-dot', 'aria-hidden': 'true', style: { width: '10px', height: '10px', background: g.dot(v) } }) : null,
                    h('span', { text: g.label(v) }), n
                ]);
                chips.appendChild(btn);
                chipRefs.push({ g: g, v: v, btn: btn, n: n });
            });
            wrap.appendChild(h('fieldset', { 'class': 'wgf-fgroup' }, [h('legend', { text: g.legend }), chips]));
        });

        note = h('p', { 'class': 'wgf-fnote', 'aria-live': 'polite' });
        wrap.appendChild(note);
        wrap.appendChild(h('button', {
            type: 'button', 'class': 'wgf-btn wgf-btn--primary wgf-fgo',
            onclick: function () { W.ui.show('daftar'); }
        }, [icon('list-ul'), 'Lihat daftar kantor']));
        panel.appendChild(wrap);
    }

    function refresh() {
        var f = W.getFilter();
        chipRefs.forEach(function (c) {
            var on = f[c.g.key].indexOf(c.v) > -1, n = facetCount(c.g.key, c.v);
            c.btn.setAttribute('aria-pressed', on ? 'true' : 'false');
            c.btn.classList.toggle('is-zero', n === 0);
            c.n.textContent = String(n);
        });
        var vis = W.visible().length, total = W.records.length;
        clearNode(note);
        note.appendChild(document.createTextNode('Menampilkan '));
        note.appendChild(h('b', { text: String(vis) }));
        note.appendChild(document.createTextNode(' dari ' + total + ' kantor'));
        resetBtn.hidden = !W.filterActive();
    }
    function clearNode(n) { while (n.firstChild) n.removeChild(n.firstChild); }

    build();
    refresh();
    W.on('filter', function (e) {
        refresh();
        if (!e.visible.length) W.ui.toast('Tidak ada kantor yang cocok dengan filter ini.');
    });

    /* ---- tombol cepat di bawah peta (#7) -------------------------------- */
    function quickJenis(j) {
        var f = W.getFilter().jenis;
        return f.length === 1 && f[0] === j;
    }
    W.quick.add({
        id: 'jenis-semua', group: 'filter', order: 10, label: 'Semua', icon: 'th-list', title: 'Tampilkan semua jenis bank',
        pressed: function () { return W.getFilter().jenis.length === 0; },
        onClick: function () { W.setFilter({ jenis: [] }); }
    });
    Object.keys(W.config.JENIS).forEach(function (j, i) {
        W.quick.add({
            id: 'jenis-' + j, group: 'filter', order: 11 + i, label: U.jenisLabel(j), dot: U.jenisColor(j),
            title: 'Hanya bank ' + U.jenisLabel(j),
            pressed: function () { return quickJenis(j); },
            onClick: function () { W.setFilter({ jenis: quickJenis(j) ? [] : [j] }); }
        });
    });
    W.quick.add({
        id: 'reset', group: 'view', order: 90, label: 'Reset Peta', icon: 'undo',
        title: 'Kembali ke tampilan awal Banjarmasin dan hapus filter / pencarian',
        onClick: function () { W.resetAll({ view: true }); }
    });
})();