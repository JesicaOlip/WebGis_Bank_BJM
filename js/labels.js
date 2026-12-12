var hideLabel = function(label) {
    label.labelObject.style.opacity = 0;
    label.labelObject.style.transition = 'opacity 0s';
};
var showLabel = function(label) {
    label.labelObject.style.opacity = 1;
    label.labelObject.style.transition = 'opacity 1s';
};
labelEngine = new labelgun.default(hideLabel, showLabel);

var id = 0;
var labels = [];
var totalMarkers = 0;
var _lastLabelMarkers = null; // daftar layer terakhir, dipakai untuk hitung ulang saat peta berputar

function resetLabels(markers) {
    _lastLabelMarkers = markers;
    labelEngine.reset();
    var i = 0;
    for (var j = 0; j < markers.length; j++) {
        markers[j].eachLayer(function(label){
            addLabel(label, ++i);
        });
    }
  labelEngine.update();
}

function addLabel(layer, id) {

  var label = null;

  // Try tooltip first
  if (layer.getTooltip && layer.getTooltip()) {
      label = layer.getTooltip()._source._tooltip._container;
  }
  // Fall back to divIcon
  else if (layer._icon) {
      label = layer._icon;
  }

  if (label) {

        // Kotak label di layar (koordinat viewport)
        var rect = label.getBoundingClientRect();
        // PERBAIKAN: ubah ke koordinat relatif terhadap kontainer peta.
        // Tanpa ini, posisi salah ketika peta tidak berada di pojok kiri-atas
        // halaman (misalnya ada navbar / panel kiri).
        var mapRect = map.getContainer().getBoundingClientRect();
        var left   = rect.left   - mapRect.left;
        var right  = rect.right  - mapRect.left;
        var top    = rect.top    - mapRect.top;
        var bottom = rect.bottom - mapRect.top;

        // containerPointToLatLng dari leaflet-rotate sudah memperhitungkan rotasi
        var bottomLeft = map.containerPointToLatLng([left, bottom]);
        var topRight = map.containerPointToLatLng([right, top]);
        var boundingBox = {
          bottomLeft : [bottomLeft.lng, bottomLeft.lat],
          topRight   : [topRight.lng, topRight.lat]
        };

        // Ingest the label into labelgun itself
        labelEngine.ingestLabel(
          boundingBox,
          id,
          parseInt(Math.random() * (5 - 1) + 1), // Weight
          label,
          "Test " + id,
          false
        );

        // If the label hasn't been added to the map already
        // add it and set the added flag to true
        if (!layer.added) {
          layer.addTo(map);
          layer.added = true;
        }
  }
}

// Hitung ulang label setelah peta selesai berputar / digeser (ditunda supaya tidak berat)
var _labelTimer = null;
function jadwalkanResetLabel() {
    clearTimeout(_labelTimer);
    _labelTimer = setTimeout(function () {
        if (_lastLabelMarkers) resetLabels(_lastLabelMarkers);
    }, 200);
}