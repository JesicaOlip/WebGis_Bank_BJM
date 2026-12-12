(function () {
    'use strict';

    if (!window.WGF) { console.warn('[cluster.js] sidebar.js belum termuat.'); return; }
    var W = window.WGF, U = W.util, h = U.h;   // EDIT: tambah h
    if (typeof L.markerClusterGroup !== 'function') { console.warn('[cluster.js] leaflet.markercluster.js belum termuat.'); return; }
    if (W.records.some(function (r) { return r.externalCluster; })) {
        console.info('[cluster.js] peta.js sudah membuat cluster sendiri (cluster_*), cluster.js tidak ikut campur.');
        return;
    }

    var CFG = { RADIUS_PX: 44, ZOOM_PECAH: 15, AKTIF_AWAL: true };
    var group = null;
    var cek = null;     // EDIT: kotak centang cluster di panel kiri (tab Filter)

    function makeGroup() {
        return L.markerClusterGroup({
            showCoverageOnHover: false,
            maxClusterRadius: CFG.RADIUS_PX,
            disableClusteringAtZoom: CFG.ZOOM_PECAH,
            spiderfyOnMaxZoom: true,
            zoomToBoundsOnClick: true,
            animate: true,
            iconCreateFunction: function (c) {
                var n = c.getChildCount();
                var size = n < 5 ? 36 : n < 12 ? 42 : 50;
                var cls = n < 5 ? 's' : n < 12 ? 'm' : 'l';
                return L.divIcon({
                    html: '<div><span>' + n + '</span></div>',
                    className: 'wgf-cluster wgf-cluster--' + cls,
                    iconSize: L.point(size, size)
                });
            }
        });
    }

    // EDIT: samakan kotak centang dengan keadaan cluster
    function sync() { if (cek) cek.checked = !!group; }

    function enable() {
        if (group) return;
        group = makeGroup();
        map.addLayer(group);
        W.records.forEach(function (r) { W.setHost(r, group); });
        W.quick.refresh();
        sync();
    }

    function disable() {
        if (!group) return;
        var g = group;
        group = null;
        W.records.forEach(function (r) { W.setHost(r, r.source); });
        map.removeLayer(g);
        W.quick.refresh();
        sync();
    }

    function toggle() {
        if (group) disable(); else enable();
        W.ui.toast(group ? 'Cluster marker aktif' : 'Cluster marker dimatikan');
    }

    // EDIT: tombol cepat "Cluster" di bawah peta dihapus -> diganti kotak centang di tab Filter.
    // Dipasang setelah semua script termuat supaya posisinya di paling bawah tab Filter.
    function pasangSaklar() {
        var panel = W.ui.tab('filter', { label: 'Filter', icon: 'sliders-h' });
        cek = h('input', {
            type: 'checkbox', 'class': 'lp-cek', id: 'wgf-cluster-cek',
            onchange: function (e) { if (e.target.checked !== !!group) toggle(); }
        });
        panel.appendChild(h('section', { 'class': 'wgf-card', 'aria-label': 'Tampilan titik' }, [
            h('h3', {}, [U.icon('cubes'), 'Tampilan titik']),
            h('label', { 'class': 'lp-row', 'for': 'wgf-cluster-cek' }, [
                cek,
                h('span', { 'class': 'lp-label', text: 'Gabungkan titik berdekatan (cluster)' })
            ]),
            h('p', { 'class': 'wgf-help', text: 'Titik yang berdekatan digabung jadi satu lingkaran berangka. Zoom lebih dekat untuk memisahkannya.' })
        ]));
        sync();
    }
    if (document.readyState === 'complete') pasangSaklar();
    else window.addEventListener('load', pasangSaklar);

    if (CFG.AKTIF_AWAL) enable();

    W.cluster = { enable: enable, disable: disable, toggle: toggle, isOn: function () { return !!group; }, group: function () { return group; } };
})();