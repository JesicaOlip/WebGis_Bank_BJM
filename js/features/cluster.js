(function () {
    'use strict';

    if (!window.WGF) { console.warn('[cluster.js] sidebar.js belum termuat.'); return; }
    var W = window.WGF, U = W.util;
    if (typeof L.markerClusterGroup !== 'function') { console.warn('[cluster.js] leaflet.markercluster.js belum termuat.'); return; }
    if (W.records.some(function (r) { return r.externalCluster; })) {
        console.info('[cluster.js] peta.js sudah membuat cluster sendiri (cluster_*), cluster.js tidak ikut campur.');
        return;
    }

    var CFG = { RADIUS_PX: 44, ZOOM_PECAH: 15, AKTIF_AWAL: true };
    var group = null;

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

    function enable() {
        if (group) return;
        group = makeGroup();
        map.addLayer(group);
        W.records.forEach(function (r) { W.setHost(r, group); });
        W.quick.refresh();
    }

    function disable() {
        if (!group) return;
        var g = group;
        group = null;
        W.records.forEach(function (r) { W.setHost(r, r.source); });
        map.removeLayer(g);
        W.quick.refresh();
    }

    function toggle() {
        if (group) disable(); else enable();
        W.ui.toast(group ? 'Cluster marker aktif' : 'Cluster marker dimatikan');
    }

    W.quick.add({
        id: 'cluster', group: 'view', order: 80, label: 'Cluster', icon: 'cubes',
        title: 'Gabungkan titik yang berdekatan (cluster)',
        pressed: function () { return !!group; },
        onClick: toggle
    });

    if (CFG.AKTIF_AWAL) enable();

    W.cluster = { enable: enable, disable: disable, toggle: toggle, isOn: function () { return !!group; }, group: function () { return group; } };
})();