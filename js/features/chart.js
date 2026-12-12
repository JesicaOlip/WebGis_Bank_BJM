(function () {
    'use strict';

    if (!window.WGF) { console.warn('[chart.js] sidebar.js belum termuat.'); return; }
    var W = window.WGF, U = W.util, h = U.h, icon = U.icon, K = W.kec;

    var panel = W.ui.tab('grafik', { label: 'Grafik', icon: 'chart-bar', order: 40 });
    var st = { stack: 'jenis', rank: 'jumlah' };
    var chart = null, canvas = null, chartHost = null, rankHost = null, insightEl = null, built = false;

    /* ---- data ---------------------------------------------------------- */
    function kecNames() {
        return K.list.length ? K.list.map(function (k) { return k.name; }) :
            Object.keys(W.records.reduce(function (a, r) { if (r.kec) a[r.kec] = 1; return a; }, {})).sort();
    }
    function rows() {
        var vis = W.visible();
        return kecNames().map(function (n) {
            var inK = vis.filter(function (r) { return r.kec === n; });
            var k = K.get(n);
            var by = {};
            inK.forEach(function (r) {
                by.jenis = by.jenis || {}; by.kantor = by.kantor || {};
                by.jenis[r.jenis] = (by.jenis[r.jenis] || 0) + 1;
                by.kantor[r.kantor] = (by.kantor[r.kantor] || 0) + 1;
            });
            return { name: n, short: n.replace(/^Banjarmasin\s+/, ''), n: inK.length, by: by, area: k ? k.areaKm2 : 0, dens: k && k.areaKm2 ? inK.length / k.areaKm2 : 0 };
        });
    }
    function series() {
        if (st.stack === 'jenis') {
            return Object.keys(W.config.JENIS).map(function (j) {
                return { key: j, label: U.jenisLabel(j), color: U.jenisColor(j), get: function (r) { return (r.by.jenis && r.by.jenis[j]) || 0; } };
            });
        }
        return W.config.KANTOR.map(function (k, i) {
            return { key: k, label: k, color: W.config.KANTOR_WARNA[i] || '#8aa', get: function (r) { return (r.by.kantor && r.by.kantor[k]) || 0; } };
        });
    }

    /* ---- gaya (dibaca dari CSS supaya ikut mode gelap) ---------------------- */
    function theme() {
        return {
            text: U.cssVar('--f-text', '#1f2933'), text2: U.cssVar('--f-text2', '#5b6770'),
            line: U.cssVar('--f-line', '#d5dde5'), surface: U.cssVar('--f-surface', '#ffffff'),
            font: U.cssVar('--f-font', 'system-ui, sans-serif')
        };
    }

    /* ---- grafik batang (#18) ---------------------------------------------- */
    function drawChart() {
        if (!chartHost) return;
        if (typeof Chart === 'undefined') {
            U.clear(chartHost).appendChild(h('p', { 'class': 'wgf-note wgf-note--warn', text: 'Grafik tidak bisa dimuat karena Chart.js belum termuat (perlu internet). Ranking di bawah tetap berfungsi.' }));
            return;
        }
        var data = rows().sort(function (a, b) { return b.n - a.n || a.name.localeCompare(b.name, 'id'); });
        var S = series(), T = theme();
        var cfgData = {
            labels: data.map(function (r) { return r.short; }),
            datasets: S.map(function (s) {
                return { label: s.label, data: data.map(s.get), backgroundColor: s.color, borderColor: T.surface, borderWidth: 1, borderRadius: 3, maxBarThickness: 38 };
            })
        };
        if (!canvas) {
            U.clear(chartHost);
            canvas = h('canvas', { role: 'img' });
            chartHost.appendChild(h('div', { 'class': 'wgf-chartbox' }, [canvas]));
        }
        canvas.setAttribute('aria-label', 'Grafik batang jumlah kantor bank per kecamatan: ' + data.map(function (r) { return r.short + ' ' + r.n; }).join(', '));
        var opts = {
            responsive: true, maintainAspectRatio: false, animation: { duration: 350 },
            onClick: function (ev, els) { if (els && els.length && W.kecamatan) W.kecamatan.focus(data[els[0].index].name); },
            onHover: function (ev, els) { ev.native && ev.native.target && (ev.native.target.style.cursor = els.length ? 'pointer' : 'default'); },
            scales: {
                x: { stacked: true, grid: { display: false }, ticks: { color: T.text2, font: { family: T.font, size: 11 } }, border: { color: T.line } },
                y: { stacked: true, beginAtZero: true, grid: { color: T.line }, border: { display: false }, ticks: { color: T.text2, precision: 0, font: { family: T.font, size: 11 } }, title: { display: true, text: 'Jumlah kantor', color: T.text2, font: { family: T.font, size: 11 } } }
            },
            plugins: {
                legend: { position: 'bottom', labels: { color: T.text, boxWidth: 10, boxHeight: 10, usePointStyle: true, pointStyle: 'rectRounded', font: { family: T.font, size: 11.5 } } },
                tooltip: {
                    backgroundColor: T.text, titleColor: T.surface, bodyColor: T.surface, padding: 10, titleFont: { family: T.font }, bodyFont: { family: T.font },
                    callbacks: {
                        title: function (it) { return 'Kecamatan ' + it[0].label; },
                        footer: function (it) { var tot = it.reduce(function (a, x) { return a + x.parsed.y; }, 0); return 'Total ' + tot + ' kantor'; }
                    },
                    footerColor: T.surface, footerFont: { family: T.font, weight: '600' }
                }
            }
        };
        if (chart) {
            chart.data = cfgData; chart.options = opts; chart.update();
        } else {
            chart = new Chart(canvas.getContext('2d'), { type: 'bar', data: cfgData, options: opts });
        }
    }

    function destroyChart() {
        if (chart) { chart.destroy(); chart = null; }
        canvas = null;
    }

    /* ---- ranking (#19) ------------------------------------------------------ */
    function drawRank() {
        if (!rankHost) return;
        var data = rows();
        var key = st.rank === 'jumlah' ? 'n' : 'dens';
        data.sort(function (a, b) { return b[key] - a[key] || b.n - a.n || a.name.localeCompare(b.name, 'id'); });
        var max = Math.max.apply(null, data.map(function (r) { return r[key]; }).concat([0.0001]));
        U.clear(rankHost);
        var ol = h('ol', { 'class': 'wgf-rank' });
        var cur = W.kecamatan && W.kecamatan.current();
        var prevVal = null, prevRank = 0;
        data.forEach(function (r, i) {
            var v = r[key];
            var rank = (prevVal !== null && v === prevVal) ? prevRank : i + 1;      // nilai sama = peringkat sama
            prevVal = v; prevRank = rank;
            var label = st.rank === 'jumlah' ? U.fmtNum(r.n) : U.fmtNum(r.dens, 2);
            var unit = st.rank === 'jumlah' ? 'kantor' : 'kantor/km²';
            var li = h('li', {}, [
                h('button', {
                    type: 'button', 'class': 'wgf-rk' + (cur === r.name ? ' is-cur' : ''), title: 'Sorot Kecamatan ' + r.short + ' di peta',
                    onclick: function () { if (W.kecamatan) W.kecamatan.focus(r.name); }
                }, [
                    h('span', { 'class': 'wgf-rk-n wgf-rk-n--' + (rank <= 3 ? rank : 'x'), text: String(rank) }),
                    h('span', { 'class': 'wgf-rk-main' }, [
                        h('span', { 'class': 'wgf-rk-name' }, [h('b', { text: r.short }), h('small', { text: U.fmtNum(r.area, 1) + ' km²' })]),
                        h('span', { 'class': 'wgf-rk-bar', 'aria-hidden': 'true' }, [h('i', { style: { width: Math.max(2, v / max * 100) + '%' } })])
                    ]),
                    h('span', { 'class': 'wgf-rk-v' }, [h('b', { text: label }), h('small', { text: unit })])
                ])
            ]);
            ol.appendChild(li);
        });
        rankHost.appendChild(ol);

        // kalimat ringkas
        var top = data[0], bot = data[data.length - 1];
        U.clear(insightEl);
        if (top && bot && top[key] !== bot[key] && W.visible().length) {
            var t = st.rank === 'jumlah' ? top.n + ' kantor' : U.fmtNum(top.dens, 2) + ' kantor/km²';
            var b = st.rank === 'jumlah' ? bot.n + ' kantor' : U.fmtNum(bot.dens, 2) + ' kantor/km²';
            insightEl.appendChild(document.createTextNode('Tertinggi: '));
            insightEl.appendChild(h('b', { text: top.short + ' (' + t + ')' }));
            insightEl.appendChild(document.createTextNode(' · Terendah: '));
            insightEl.appendChild(h('b', { text: bot.short + ' (' + b + ')' }));
        }
    }

    function seg(options, get, set) {
        var wrap = h('div', { 'class': 'wgf-seg', role: 'group' });
        options.forEach(function (o) {
            var b = h('button', { type: 'button', 'class': 'wgf-seg-b', 'aria-pressed': get() === o[0] ? 'true' : 'false', onclick: function () {
                set(o[0]);
                Array.prototype.forEach.call(wrap.children, function (c, i) { c.setAttribute('aria-pressed', options[i][0] === get() ? 'true' : 'false'); });
            } }, [h('span', { text: o[1] })]);
            wrap.appendChild(b);
        });
        return wrap;
    }

    /* ---- bangun tab ----------------------------------------------------------- */
    function build() {
        if (built) return;
        built = true;
        chartHost = h('div', { 'class': 'wgf-charthost' });
        rankHost = h('div', { 'class': 'wgf-rankhost' });
        insightEl = h('p', { 'class': 'wgf-insight' });
        panel.appendChild(h('section', { 'class': 'wgf-card', 'aria-labelledby': 'wgf-chart-h' }, [
            h('h3', { id: 'wgf-chart-h' }, [icon('chart-bar'), 'Kantor per kecamatan']),
            seg([['jenis', 'Per jenis bank'], ['kantor', 'Per jenis kantor']], function () { return st.stack; }, function (v) { st.stack = v; drawChart(); }),
            chartHost,
            h('p', { 'class': 'wgf-help', text: 'Klik batang untuk menyorot kecamatan di peta.' })
        ]));
        panel.appendChild(h('section', { 'class': 'wgf-card', 'aria-labelledby': 'wgf-rank-h' }, [
            h('h3', { id: 'wgf-rank-h' }, [icon('trophy'), 'Ranking kecamatan']),
            seg([['jumlah', 'Jumlah kantor'], ['kepadatan', 'Kepadatan']], function () { return st.rank; }, function (v) { st.rank = v; drawRank(); }),
            rankHost, insightEl,
            h('p', { 'class': 'wgf-help', text: 'Kepadatan = jumlah kantor per km² luas kecamatan.' })
        ]));
        drawChart();
        drawRank();
    }

    /* Grafik baru digambar saat tab terlihat (canvas di tab tersembunyi berukuran 0). */
    function onShow() {
        if (!built) build();
        else { drawRank(); if (chart) { chart.resize(); chart.update('none'); } else drawChart(); }
    }
    W.on('tab', function (id) { if (id === 'grafik') onShow(); });
    W.on('filter', function () { if (built) { drawChart(); drawRank(); } });
    W.on('kecamatan', function () { if (built) drawRank(); });
    W.on('reset', function () { if (built) drawRank(); });
    if (W.ui.current() === 'grafik') onShow();

    /* mode terang/gelap berganti (class/atribut pada <html> atau <body>) -> gambar ulang */
    var timer = null, sig = (function () { var t = theme(); return t.text + t.surface; })();
    function themeChanged() {
        clearTimeout(timer);
        timer = setTimeout(function () {
            var t = theme(), now = t.text + t.surface;
            if (now === sig) return;          // class lain (mis. sidebar terbuka) bukan pergantian tema
            sig = now;
            if (built) { destroyChart(); drawChart(); }
        }, 120);
    }
    if (window.MutationObserver) {
        var mo = new MutationObserver(themeChanged);
        [document.documentElement, document.body].forEach(function (el) { mo.observe(el, { attributes: true, attributeFilter: ['class', 'data-theme', 'data-bs-theme', 'style'] }); });
    }
})();