(function () {
  var STEP = 15; // derajat per klik

  L.Control.Rotasi = L.Control.extend({
    options: { position: 'topleft' },

    onAdd: function (map) {
      var box = L.DomUtil.create('div', 'rotasi-control leaflet-bar');        // (tetap)
      // EDIT (Tahap 3): kompas di paling atas (tepat di bawah zoom), diberi huruf U = Utara
      this._btnReset = this._tombol(box, 'rotasi-kompas', 'Arahkan ke utara', '<span class="kompas-u">U</span><span class="kompas-jarum"></span>');
      this._btnKiri  = this._tombol(box, 'rotasi-kiri',   'Putar ke kiri',    '<i class="fas fa-undo"></i>');
      this._btnKanan = this._tombol(box, 'rotasi-kanan',  'Putar ke kanan',   '<i class="fas fa-redo"></i>');
      this._jarum = this._btnReset.querySelector('.kompas-jarum');            // (tetap)

      L.DomEvent.disableClickPropagation(box);
      L.DomEvent.on(this._btnKiri,  'click', function () { this._ke(map.getBearing() - STEP); }, this);
      L.DomEvent.on(this._btnKanan, 'click', function () { this._ke(map.getBearing() + STEP); }, this);
      L.DomEvent.on(this._btnReset, 'click', function () { this._ke(0); }, this);

      map.on('rotate', this._update, this);
      this._update();
      return box;
    },

    onRemove: function (map) { map.off('rotate', this._update, this); },

    _tombol: function (parent, cls, title, html) {
      var a = L.DomUtil.create('a', cls, parent);
      a.href = '#'; a.title = title; a.innerHTML = html;
      a.setAttribute('role', 'button');
      a.setAttribute('aria-label', title);
      L.DomEvent.on(a, 'click', L.DomEvent.preventDefault);
      return a;
    },

    // jarum kompas selalu menunjuk utara
    _update: function () {
      var b = this._map.getBearing();
      this._jarum.style.transform = 'rotate(' + (-b) + 'deg)';
      this._btnReset.classList.toggle('aktif', Math.abs(b % 360) > 0.5);
    },

    // animasi halus menuju sudut tujuan
    _ke: function (target) {
      var map = this._map;
      if (this._anim) cancelAnimationFrame(this._anim);

      var dari = map.getBearing();
      if (target === 0) { // ambil jalur putar terpendek ke utara
        dari = ((dari + 180) % 360 + 360) % 360 - 180;
      }

      var self = this, mulai = null, durasi = 350;
      function frame(t) {
        if (!mulai) mulai = t;
        var p = Math.min((t - mulai) / durasi, 1);
        var e = 1 - Math.pow(1 - p, 3); // ease-out
        map.setBearing(dari + (target - dari) * e);
        if (p < 1) self._anim = requestAnimationFrame(frame);
      }
      this._anim = requestAnimationFrame(frame);
    }
  });

  L.control.rotasi = function (opts) { return new L.Control.Rotasi(opts); };

  // pasang langsung (rotasi.js dimuat setelah peta.js, jadi map sudah ada)
  if (window.map && typeof map.setBearing === 'function') {
    L.control.rotasi().addTo(map);

    // Teks label/tooltip tetap tegak: kirim sudut putar ke CSS (lihat rotasi.css)
    var kontainer = map.getContainer();
    function sinkronSudut() {
      kontainer.style.setProperty('--bearing', map.getBearing() + 'deg');
    }
    map.on('rotate', sinkronSudut);
    sinkronSudut();

    // Hitung ulang posisi label setelah putaran selesai
    if (typeof jadwalkanResetLabel === 'function') {
      map.on('rotate', jadwalkanResetLabel);
    }
  } else {
    console.warn('rotasi.js: plugin leaflet-rotate belum aktif (cek urutan script & opsi rotate:true di peta.js)');
  }
})();