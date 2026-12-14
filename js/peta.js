var obj2 = {};
var obj3 = {};

    // Extent dihitung dari layer BatasKecamatan_8 agar seluruh wilayah kota tercakup.
    var BATAS_BANJARMASIN = [
        [-3.382140004, 114.522281286],
        [-3.267360337, 114.659589075]
    ];
    window.BATAS_BANJARMASIN = BATAS_BANJARMASIN;

    // Inisialisasi peta; padding dan posisi akhir disesuaikan setelah panel siap di app.js.
    var map = L.map('map', {
        zoomControl: false, maxZoom: 19, minZoom: 1
    }).fitBounds(BATAS_BANJARMASIN, { padding: [16, 16] });

    // L.Hash (sinkron posisi dengan URL) dimatikan supaya peta selalu mulai dari tampilan awal yang rapi
    
        // Atribusi peta
        map.attributionControl.setPrefix('<a href="https://github.com/qgis2web/qgis2web" target="_blank">qgis2web</a> &middot; <a href="https://leafletjs.com" title="A JS library for interactive maps">Leaflet</a> &middot; <a href="https://qgis.org">QGIS</a>');
        // Ubah teks URL di popup jadi link
        var autolinker = new Autolinker({truncate: {length: 30, location: 'smart'}});
        // Popup: hapus baris kosong
        // remove popup's row if "visible-with-data"
        function removeEmptyRowsFromPopupContent(content, feature) {
         var tempDiv = document.createElement('div');
         tempDiv.innerHTML = content;
         var rows = tempDiv.querySelectorAll('tr');
         for (var i = 0; i < rows.length; i++) {
             var td = rows[i].querySelector('td.visible-with-data');
             var key = td ? td.id : '';
             if (td && td.classList.contains('visible-with-data') && feature.properties[key] == null) {
                 rows[i].parentNode.removeChild(rows[i]);
             }
         }
         return tempDiv.innerHTML;
        }
        // Popup: dukungan gambar/audio/video
        // modify popup if contains media
        function addClassToPopupIfMedia(content, popup) {
            var tempDiv = document.createElement('div');
            tempDiv.innerHTML = content;
            var imgTd = tempDiv.querySelector('td img');
            if (imgTd) {
                var src = imgTd.getAttribute('src');
                if (/\.(jpg|jpeg|png|gif|bmp|webp|avif)$/i.test(src)) {
                    popup._contentNode.classList.add('media');
                    var img = popup._contentNode.querySelector('td img');
                    if (img) {
                        // If already loaded (cache), update immediately
                        if (img.complete && img.naturalHeight > 0) {
                            popup.update();
                        } else {
                            img.addEventListener('load', function() {
                                popup.update();
                            });
                            img.addEventListener('error', function() {
                                popup.update();
                            });
                        }
                    }
                } else if (/\.(mp3|wav|ogg|aac)$/i.test(src)) {
                    var audio = document.createElement('audio');
                    audio.controls = true;
                    audio.src = src;
                    imgTd.parentNode.replaceChild(audio, imgTd);
                    popup._contentNode.classList.add('media');
                    setTimeout(function() {
                        popup.setContent(tempDiv.innerHTML);
                        popup.update();
                    }, 10);
                } else if (/\.(mp4|webm|ogg|mov)$/i.test(src)) {
                    var video = document.createElement('video');
                    video.controls = true;
                    video.src = src;
                    video.style.width = "400px";
                    video.style.height = "300px";
                    video.style.maxHeight = "60vh";
                    video.style.maxWidth = "60vw";
                    imgTd.parentNode.replaceChild(video, imgTd);
                    popup._contentNode.classList.add('media');
                    // Aggiorna il popup quando il video carica i metadati
                    video.addEventListener('loadedmetadata', function() {
                        popup.update();
                    });
                    setTimeout(function() {
                        popup.setContent(tempDiv.innerHTML);
                        popup.update();
                    }, 10);
                } else {
                    popup._contentNode.classList.remove('media');
                }
            } else {
                popup._contentNode.classList.remove('media');
            }
        }
        // Kontrol: zoom
        var zoomControl = L.control.zoom({
            position: 'topleft'
        }).addTo(map);
        // Kontrol: lokasi saya
        var bahasaUI = 'id';
        try { bahasaUI = localStorage.getItem('bahasa-webgis') || 'id'; } catch (e) {}
        var teksLokasi = bahasaUI === 'en'
            ? {
                title: 'Show me where I am',
                metersUnit: 'meters',
                feetUnit: 'feet',
                popup: 'You are within {distance} {unit} from this point',
                outsideMapBoundsMsg: 'You seem located outside the boundaries of the map'
            }
            : {
                title: 'Tampilkan lokasi saya',
                metersUnit: 'meter',
                feetUnit: 'kaki',
                popup: 'Lokasi Anda berjarak {distance} {unit} dari titik ini',
                outsideMapBoundsMsg: 'Lokasi Anda berada di luar batas peta'
            };
        L.control.locate({
            strings: teksLokasi,
            onLocationError: function (err) {
                var pesan = bahasaUI === 'en'
                    ? {
                        1: 'Location permission denied. Enable location access for this site in your browser.',
                        2: 'Your location could not be determined. Try again.',
                        3: 'The location request timed out. Try again.'
                    }
                    : {
                        1: 'Izin lokasi ditolak. Aktifkan izin lokasi untuk situs ini di browser.',
                        2: 'Lokasi tidak bisa didapat. Coba lagi.',
                        3: 'Pencarian lokasi terlalu lama. Coba lagi.'
                    };
                alert(pesan[err && err.code] || (bahasaUI === 'en' ? 'Unable to determine your location.' : 'Lokasi tidak bisa didapat.'));
            },
            locateOptions: {maxZoom: 19}
        }).addTo(map);
        // Kontrol: ukur jarak & luas
        var measureControl = new L.Control.Measure({
            position: 'topleft',
            primaryLengthUnit: 'meters',
            secondaryLengthUnit: 'kilometers',
            primaryAreaUnit: 'sqmeters',
            secondaryAreaUnit: 'hectares'
        });
        measureControl.addTo(map);
        document.getElementsByClassName('leaflet-control-measure-toggle')[0].innerHTML = '';
        document.getElementsByClassName('leaflet-control-measure-toggle')[0].className += ' fas fa-ruler';
        // Grup bounds semua layer
        var bounds_group = new L.featureGroup([]);
        function setBounds() {
        }
        // ===== LAYER 0: Wilayah Kecamatan (warna per kecamatan) =====
        // Popup
        function pop_WilayahKecamatan_0(feature, layer) {
            var popupContent = '<table>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['kode_kec'] !== null ? autolinker.link(String(feature.properties['kode_kec']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['kode_kk'] !== null ? autolinker.link(String(feature.properties['kode_kk']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['kode_pro'] !== null ? autolinker.link(String(feature.properties['kode_pro']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['kecamata'] !== null ? autolinker.link(String(feature.properties['kecamata']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['kab_kota'] !== null ? autolinker.link(String(feature.properties['kab_kota']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['provinsi'] !== null ? autolinker.link(String(feature.properties['provinsi']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['fid'] !== null ? autolinker.link(String(feature.properties['fid']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['nama'] !== null ? autolinker.link(String(feature.properties['nama']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['label'] !== null ? autolinker.link(String(feature.properties['label']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                </table>';
            var content = removeEmptyRowsFromPopupContent(popupContent, feature);
			layer.on('popupopen', function(e) {
				addClassToPopupIfMedia(content, e.popup);
			});
			layer.bindPopup(content, { maxHeight: 400 });
        }

        // Simbologi (warna/ikon)
        function style_WilayahKecamatan_0_0(feature) {
            switch(String(feature.properties['kecamata'])) {
                case 'Banjarmasin Barat':
                    return {
                pane: 'pane_WilayahKecamatan_0',
                stroke: false, 
                fill: true,
                fillOpacity: 1,
                fillColor: 'rgba(227,207,168,1.0)',
                interactive: false,
            }
                    break;
                case 'Banjarmasin Selatan':
                    return {
                pane: 'pane_WilayahKecamatan_0',
                stroke: false, 
                fill: true,
                fillOpacity: 1,
                fillColor: 'rgba(166,217,106,1.0)',
                interactive: false,
            }
                    break;
                case 'Banjarmasin Tengah':
                    return {
                pane: 'pane_WilayahKecamatan_0',
                stroke: false, 
                fill: true,
                fillOpacity: 1,
                fillColor: 'rgba(201,160,220,1.0)',
                interactive: false,
            }
                    break;
                case 'Banjarmasin Timur':
                    return {
                pane: 'pane_WilayahKecamatan_0',
                stroke: false, 
                fill: true,
                fillOpacity: 1,
                fillColor: 'rgba(242,226,122,1.0)',
                interactive: false,
            }
                    break;
                case 'Banjarmasin Utara':
                    return {
                pane: 'pane_WilayahKecamatan_0',
                stroke: false, 
                fill: true,
                fillOpacity: 1,
                fillColor: 'rgba(244,165,130,1.0)',
                interactive: false,
            }
                    break;
            }
        }
        // Pane (urutan tumpukan) & layer
        map.createPane('pane_WilayahKecamatan_0');
        map.getPane('pane_WilayahKecamatan_0').style.zIndex = 400;
        map.getPane('pane_WilayahKecamatan_0').style['mix-blend-mode'] = 'normal';
        var layer_WilayahKecamatan_0 = new L.geoJson(json_WilayahKecamatan_0, {
            attribution: '',
            interactive: false,
            dataVar: 'json_WilayahKecamatan_0',
            layerName: 'layer_WilayahKecamatan_0',
            pane: 'pane_WilayahKecamatan_0',
            onEachFeature: pop_WilayahKecamatan_0,
            style: style_WilayahKecamatan_0_0,
        });
        bounds_group.addLayer(layer_WilayahKecamatan_0);
        map.addLayer(layer_WilayahKecamatan_0);
        // ===== LAYER 1: Jumlah Kantor per Kecamatan (choropleth) =====
        // Popup
        function pop_JumlahKantorperKecamatan_1(feature, layer) {
            var popupContent = '<table>\
                    <tr>\
                        <td colspan="2"><strong>Kecamatan</strong><br />' + (feature.properties['kecamata'] !== null ? autolinker.link(String(feature.properties['kecamata']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <th scope="row">KCU</th>\
                        <td>' + (feature.properties['KCU'] !== null ? autolinker.link(String(feature.properties['KCU']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <th scope="row">KCP</th>\
                        <td>' + (feature.properties['KCP'] !== null ? autolinker.link(String(feature.properties['KCP']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <th scope="row">Unit</th>\
                        <td>' + (feature.properties['Unit'] !== null ? autolinker.link(String(feature.properties['Unit']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <th scope="row">Total Kantor</th>\
                        <td>' + (feature.properties['JM_TOTAL'] !== null ? autolinker.link(String(feature.properties['JM_TOTAL']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <th scope="row">Persentase (%)</th>\
                        <td>' + (feature.properties['Persen'] !== null ? autolinker.link(String(feature.properties['Persen']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <th scope="row">Luas (km²)</th>\
                        <td>' + (feature.properties['Luas_KM2'] !== null ? autolinker.link(String(feature.properties['Luas_KM2']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <th scope="row">Kepadatan (kantor/km²)</th>\
                        <td>' + (feature.properties['KPDT_KM2'] !== null ? autolinker.link(String(feature.properties['KPDT_KM2']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                </table>';
            var content = removeEmptyRowsFromPopupContent(popupContent, feature);
			layer.on('popupopen', function(e) {
				addClassToPopupIfMedia(content, e.popup);
			});
			layer.bindPopup(content, { maxHeight: 400 });
        }

        // Simbologi (warna/ikon)
        function style_JumlahKantorperKecamatan_1_0(feature) {
            if (feature.properties['JM_TOTAL'] >= 3.000000 && feature.properties['JM_TOTAL'] <= 3.000000 ) {
                return {
                pane: 'pane_JumlahKantorperKecamatan_1',
                opacity: 1,
                color: 'rgba(107,107,107,0.8)',
                dashArray: '',
                lineCap: 'butt',
                lineJoin: 'miter',
                weight: 2.0, 
                fill: true,
                fillOpacity: 1,
                fillColor: 'rgba(253,208,162,0.8)',
                interactive: true,
            }
            }
            if (feature.properties['JM_TOTAL'] >= 3.000000 && feature.properties['JM_TOTAL'] <= 6.000000 ) {
                return {
                pane: 'pane_JumlahKantorperKecamatan_1',
                opacity: 1,
                color: 'rgba(107,107,107,0.8)',
                dashArray: '',
                lineCap: 'butt',
                lineJoin: 'miter',
                weight: 2.0, 
                fill: true,
                fillOpacity: 1,
                fillColor: 'rgba(253,174,107,0.8)',
                interactive: true,
            }
            }
            if (feature.properties['JM_TOTAL'] >= 6.000000 && feature.properties['JM_TOTAL'] <= 11.000000 ) {
                return {
                pane: 'pane_JumlahKantorperKecamatan_1',
                opacity: 1,
                color: 'rgba(107,107,107,0.8)',
                dashArray: '',
                lineCap: 'butt',
                lineJoin: 'miter',
                weight: 2.0, 
                fill: true,
                fillOpacity: 1,
                fillColor: 'rgba(241,105,19,0.8)',
                interactive: true,
            }
            }
            if (feature.properties['JM_TOTAL'] >= 11.000000 && feature.properties['JM_TOTAL'] <= 32.000000 ) {
                return {
                pane: 'pane_JumlahKantorperKecamatan_1',
                opacity: 1,
                color: 'rgba(107,107,107,0.8)',
                dashArray: '',
                lineCap: 'butt',
                lineJoin: 'miter',
                weight: 2.0, 
                fill: true,
                fillOpacity: 1,
                fillColor: 'rgba(166,54,3,0.8)',
                interactive: true,
            }
            }
        }
        // Pane (urutan tumpukan) & layer
        map.createPane('pane_JumlahKantorperKecamatan_1');
        map.getPane('pane_JumlahKantorperKecamatan_1').style.zIndex = 401;
        map.getPane('pane_JumlahKantorperKecamatan_1').style['mix-blend-mode'] = 'normal';
        var layer_JumlahKantorperKecamatan_1 = new L.geoJson(window.json_JumlahKantorperKecamatan_1 || {type: 'FeatureCollection', features: []}, {
            attribution: '',
            interactive: true,
            dataVar: 'json_JumlahKantorperKecamatan_1',
            layerName: 'layer_JumlahKantorperKecamatan_1',
            pane: 'pane_JumlahKantorperKecamatan_1',
            onEachFeature: pop_JumlahKantorperKecamatan_1,
            style: style_JumlahKantorperKecamatan_1_0,
        });
        bounds_group.addLayer(layer_JumlahKantorperKecamatan_1);
        // ===== LAYER 2: Kepadatan Kantor per Kecamatan (choropleth) =====
        // Popup
        function pop_KepadatanKantorperKecamatan_2(feature, layer) {
            var popupContent = '<table>\
                    <tr>\
                        <td colspan="2"><strong>Kecamatan</strong><br />' + (feature.properties['kecamata'] !== null ? autolinker.link(String(feature.properties['kecamata']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <th scope="row">KCU</th>\
                        <td>' + (feature.properties['KCU'] !== null ? autolinker.link(String(feature.properties['KCU']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <th scope="row">KCP</th>\
                        <td>' + (feature.properties['KCP'] !== null ? autolinker.link(String(feature.properties['KCP']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <th scope="row">Unit</th>\
                        <td>' + (feature.properties['Unit'] !== null ? autolinker.link(String(feature.properties['Unit']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <th scope="row">Total Kantor</th>\
                        <td>' + (feature.properties['JM_TOTAL'] !== null ? autolinker.link(String(feature.properties['JM_TOTAL']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <th scope="row">Persentase (%)</th>\
                        <td>' + (feature.properties['Persen'] !== null ? autolinker.link(String(feature.properties['Persen']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <th scope="row">Luas (km²)</th>\
                        <td>' + (feature.properties['Luas_KM2'] !== null ? autolinker.link(String(feature.properties['Luas_KM2']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <th scope="row">Kepadatan (kantor/km²)</th>\
                        <td class="visible-with-data" id="KPDT_KM2">' + (feature.properties['KPDT_KM2'] !== null ? autolinker.link(String(feature.properties['KPDT_KM2']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                </table>';
            var content = removeEmptyRowsFromPopupContent(popupContent, feature);
			layer.on('popupopen', function(e) {
				addClassToPopupIfMedia(content, e.popup);
			});
			layer.bindPopup(content, { maxHeight: 400 });
        }

        // Simbologi (warna/ikon)
        function style_KepadatanKantorperKecamatan_2_0(feature) {
            if (feature.properties['KPDT_KM2'] >= 0.080000 && feature.properties['KPDT_KM2'] <= 0.080000 ) {
                return {
                pane: 'pane_KepadatanKantorperKecamatan_2',
                opacity: 1,
                color: 'rgba(107,107,107,0.8)',
                dashArray: '',
                lineCap: 'butt',
                lineJoin: 'miter',
                weight: 2.0, 
                fill: true,
                fillOpacity: 1,
                fillColor: 'rgba(203,201,226,0.8)',
                interactive: true,
            }
            }
            if (feature.properties['KPDT_KM2'] >= 0.080000 && feature.properties['KPDT_KM2'] <= 0.430000 ) {
                return {
                pane: 'pane_KepadatanKantorperKecamatan_2',
                opacity: 1,
                color: 'rgba(107,107,107,0.8)',
                dashArray: '',
                lineCap: 'butt',
                lineJoin: 'miter',
                weight: 2.0, 
                fill: true,
                fillOpacity: 1,
                fillColor: 'rgba(158,154,200,0.8)',
                interactive: true,
            }
            }
            if (feature.properties['KPDT_KM2'] >= 0.430000 && feature.properties['KPDT_KM2'] <= 0.650000 ) {
                return {
                pane: 'pane_KepadatanKantorperKecamatan_2',
                opacity: 1,
                color: 'rgba(107,107,107,0.8)',
                dashArray: '',
                lineCap: 'butt',
                lineJoin: 'miter',
                weight: 2.0, 
                fill: true,
                fillOpacity: 1,
                fillColor: 'rgba(117,107,177,0.8)',
                interactive: true,
            }
            }
            if (feature.properties['KPDT_KM2'] >= 0.650000 && feature.properties['KPDT_KM2'] <= 4.800000 ) {
                return {
                pane: 'pane_KepadatanKantorperKecamatan_2',
                opacity: 1,
                color: 'rgba(107,107,107,0.8)',
                dashArray: '',
                lineCap: 'butt',
                lineJoin: 'miter',
                weight: 2.0, 
                fill: true,
                fillOpacity: 1,
                fillColor: 'rgba(84,39,143,0.8)',
                interactive: true,
            }
            }
        }
        // Pane (urutan tumpukan) & layer
        map.createPane('pane_KepadatanKantorperKecamatan_2');
        map.getPane('pane_KepadatanKantorperKecamatan_2').style.zIndex = 402;
        map.getPane('pane_KepadatanKantorperKecamatan_2').style['mix-blend-mode'] = 'normal';
        var layer_KepadatanKantorperKecamatan_2 = new L.geoJson(window.json_KepadatanKantorperKecamatan_2 || {type: 'FeatureCollection', features: []}, {
            attribution: '',
            interactive: true,
            dataVar: 'json_KepadatanKantorperKecamatan_2',
            layerName: 'layer_KepadatanKantorperKecamatan_2',
            pane: 'pane_KepadatanKantorperKecamatan_2',
            onEachFeature: pop_KepadatanKantorperKecamatan_2,
            style: style_KepadatanKantorperKecamatan_2_0,
        });
        bounds_group.addLayer(layer_KepadatanKantorperKecamatan_2);
        // ===== LAYER 3: Peta Panas / Heatmap =====
        // Popup
        function pop_PetaPanasKantorBank_3(feature, layer) {
            var popupContent = '<table>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['ID'] !== null ? autolinker.link(String(feature.properties['ID']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['Bank'] !== null ? autolinker.link(String(feature.properties['Bank']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['Nama Bank'] !== null ? autolinker.link(String(feature.properties['Nama Bank']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['Jenis Bank'] !== null ? autolinker.link(String(feature.properties['Jenis Bank']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['Jenis Kant'] !== null ? autolinker.link(String(feature.properties['Jenis Kant']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['Alamat'] !== null ? autolinker.link(String(feature.properties['Alamat']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['Kecamatan'] !== null ? autolinker.link(String(feature.properties['Kecamatan']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['Latitude'] !== null ? autolinker.link(String(feature.properties['Latitude']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['Longitude'] !== null ? autolinker.link(String(feature.properties['Longitude']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['Sumber Dat'] !== null ? autolinker.link(String(feature.properties['Sumber Dat']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['Jam Operas'] !== null ? autolinker.link(String(feature.properties['Jam Operas']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                </table>';
            var content = removeEmptyRowsFromPopupContent(popupContent, feature);
			layer.on('popupopen', function(e) {
				addClassToPopupIfMedia(content, e.popup);
			});
			layer.bindPopup(content, { maxHeight: 400 });
        }

        // Pane (urutan tumpukan) & layer
        map.createPane('pane_PetaPanasKantorBank_3');
        map.getPane('pane_PetaPanasKantorBank_3').style.zIndex = 403;
        map.getPane('pane_PetaPanasKantorBank_3').style['mix-blend-mode'] = 'normal';
        var PetaPanasKantorBank_3_hm = geoJson2heat(window.json_PetaPanasKantorBank_3 || {type: 'FeatureCollection', features: []},
                                      '');
        var layer_PetaPanasKantorBank_3 = new L.heatLayer(PetaPanasKantorBank_3_hm, {
            attribution: '',
            interactive: false,
            radius: 2000,
            max: 1,
            minOpacity: 1,
            gradient: {0: '#ffffb2', 0.25: '#fecc5c', 0.5: '#fd8d3c', 0.75: '#f03b20', 1: '#bd0026'}});
        bounds_group.addLayer(layer_PetaPanasKantorBank_3);
        // ===== LAYER 4: Jangkauan Bank (buffer 2,5 km) =====
        // Popup
        function pop_JangkauanBank25km_4(feature, layer) {
            var popupContent = '<table>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['ID'] !== null ? autolinker.link(String(feature.properties['ID']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['Bank'] !== null ? autolinker.link(String(feature.properties['Bank']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['Nama Bank'] !== null ? autolinker.link(String(feature.properties['Nama Bank']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['Jenis Bank'] !== null ? autolinker.link(String(feature.properties['Jenis Bank']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['Jenis Kant'] !== null ? autolinker.link(String(feature.properties['Jenis Kant']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['Alamat'] !== null ? autolinker.link(String(feature.properties['Alamat']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['Kecamatan'] !== null ? autolinker.link(String(feature.properties['Kecamatan']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['Latitude'] !== null ? autolinker.link(String(feature.properties['Latitude']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['Longitude'] !== null ? autolinker.link(String(feature.properties['Longitude']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['Sumber Dat'] !== null ? autolinker.link(String(feature.properties['Sumber Dat']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['Jam Operas'] !== null ? autolinker.link(String(feature.properties['Jam Operas']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['Luas_Zona'] !== null ? autolinker.link(String(feature.properties['Luas_Zona']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                </table>';
            var content = removeEmptyRowsFromPopupContent(popupContent, feature);
			layer.on('popupopen', function(e) {
				addClassToPopupIfMedia(content, e.popup);
			});
			layer.bindPopup(content, { maxHeight: 400 });
        }

        // Simbologi (warna/ikon)
        function style_JangkauanBank25km_4_0() {
            return {
                pane: 'pane_JangkauanBank25km_4',
                opacity: 1,
                color: 'rgba(95,127,58,1.0)',
                dashArray: '',
                lineCap: 'butt',
                lineJoin: 'miter',
                weight: 2.0, 
                fill: true,
                fillOpacity: 1,
                fillColor: 'rgba(168,198,134,0.5490196078431373)',
                interactive: false,
            }
        }
        // Pane (urutan tumpukan) & layer
        map.createPane('pane_JangkauanBank25km_4');
        map.getPane('pane_JangkauanBank25km_4').style.zIndex = 404;
        map.getPane('pane_JangkauanBank25km_4').style['mix-blend-mode'] = 'normal';
        var layer_JangkauanBank25km_4 = new L.geoJson(window.json_JangkauanBank25km_4 || {type: 'FeatureCollection', features: []}, {
            attribution: '',
            interactive: false,
            dataVar: 'json_JangkauanBank25km_4',
            layerName: 'layer_JangkauanBank25km_4',
            pane: 'pane_JangkauanBank25km_4',
            onEachFeature: pop_JangkauanBank25km_4,
            style: style_JangkauanBank25km_4_0,
        });
        bounds_group.addLayer(layer_JangkauanBank25km_4);
        // ===== LAYER 5: Area di Luar Jangkauan =====
        // Popup
        function pop_AreadiLuarJangkauan_5(feature, layer) {
            var popupContent = '<table>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['kode_kec'] !== null ? autolinker.link(String(feature.properties['kode_kec']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['kode_kk'] !== null ? autolinker.link(String(feature.properties['kode_kk']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['kode_pro'] !== null ? autolinker.link(String(feature.properties['kode_pro']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['kecamata'] !== null ? autolinker.link(String(feature.properties['kecamata']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['kab_kota'] !== null ? autolinker.link(String(feature.properties['kab_kota']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['provinsi'] !== null ? autolinker.link(String(feature.properties['provinsi']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['fid'] !== null ? autolinker.link(String(feature.properties['fid']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['nama'] !== null ? autolinker.link(String(feature.properties['nama']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['label'] !== null ? autolinker.link(String(feature.properties['label']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['Luas_Zona'] !== null ? autolinker.link(String(feature.properties['Luas_Zona']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                </table>';
            var content = removeEmptyRowsFromPopupContent(popupContent, feature);
			layer.on('popupopen', function(e) {
				addClassToPopupIfMedia(content, e.popup);
			});
			layer.bindPopup(content, { maxHeight: 400 });
        }

        // Simbologi (warna/ikon)
        function style_AreadiLuarJangkauan_5_0() {
            return {
                pane: 'pane_AreadiLuarJangkauan_5',
                opacity: 1,
                color: 'rgba(166,61,47,1.0)',
                dashArray: '',
                lineCap: 'butt',
                lineJoin: 'miter',
                weight: 1.0, 
                fill: true,
                fillOpacity: 1,
                fillColor: 'rgba(214,96,77,0.6509803921568628)',
                interactive: false,
            }
        }
        // Pane (urutan tumpukan) & layer
        map.createPane('pane_AreadiLuarJangkauan_5');
        map.getPane('pane_AreadiLuarJangkauan_5').style.zIndex = 405;
        map.getPane('pane_AreadiLuarJangkauan_5').style['mix-blend-mode'] = 'normal';
        var layer_AreadiLuarJangkauan_5 = new L.geoJson(window.json_AreadiLuarJangkauan_5 || {type: 'FeatureCollection', features: []}, {
            attribution: '',
            interactive: false,
            dataVar: 'json_AreadiLuarJangkauan_5',
            layerName: 'layer_AreadiLuarJangkauan_5',
            pane: 'pane_AreadiLuarJangkauan_5',
            onEachFeature: pop_AreadiLuarJangkauan_5,
            style: style_AreadiLuarJangkauan_5_0,
        });
        bounds_group.addLayer(layer_AreadiLuarJangkauan_5);
        // ===== LAYER 6: Sungai =====
        // Popup
        function pop_Sungai_6(feature, layer) {
            var popupContent = '<table>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['full_id'] !== null ? autolinker.link(String(feature.properties['full_id']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['osm_id'] !== null ? autolinker.link(String(feature.properties['osm_id']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['osm_type'] !== null ? autolinker.link(String(feature.properties['osm_type']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['waterway'] !== null ? autolinker.link(String(feature.properties['waterway']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['alt_name_i'] !== null ? autolinker.link(String(feature.properties['alt_name_i']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['usage'] !== null ? autolinker.link(String(feature.properties['usage']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['fishing'] !== null ? autolinker.link(String(feature.properties['fishing']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['name_etymo'] !== null ? autolinker.link(String(feature.properties['name_etymo']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['name_ety_1'] !== null ? autolinker.link(String(feature.properties['name_ety_1']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['covered'] !== null ? autolinker.link(String(feature.properties['covered']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['descriptio'] !== null ? autolinker.link(String(feature.properties['descriptio']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['tunnel'] !== null ? autolinker.link(String(feature.properties['tunnel']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['layer'] !== null ? autolinker.link(String(feature.properties['layer']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['tidal'] !== null ? autolinker.link(String(feature.properties['tidal']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['width'] !== null ? autolinker.link(String(feature.properties['width']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['old_name'] !== null ? autolinker.link(String(feature.properties['old_name']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['depth'] !== null ? autolinker.link(String(feature.properties['depth']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['intermitte'] !== null ? autolinker.link(String(feature.properties['intermitte']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['start'] !== null ? autolinker.link(String(feature.properties['start']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['sailboat'] !== null ? autolinker.link(String(feature.properties['sailboat']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['name_bjn'] !== null ? autolinker.link(String(feature.properties['name_bjn']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['loc_name'] !== null ? autolinker.link(String(feature.properties['loc_name']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['alt_name'] !== null ? autolinker.link(String(feature.properties['alt_name']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['name_ms'] !== null ? autolinker.link(String(feature.properties['name_ms']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['name_id'] !== null ? autolinker.link(String(feature.properties['name_id']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['wikipedia_'] !== null ? autolinker.link(String(feature.properties['wikipedia_']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['wikipedia'] !== null ? autolinker.link(String(feature.properties['wikipedia']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['wikidata'] !== null ? autolinker.link(String(feature.properties['wikidata']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['ship'] !== null ? autolinker.link(String(feature.properties['ship']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['name_en'] !== null ? autolinker.link(String(feature.properties['name_en']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['name'] !== null ? autolinker.link(String(feature.properties['name']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['motorboat'] !== null ? autolinker.link(String(feature.properties['motorboat']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['int_name'] !== null ? autolinker.link(String(feature.properties['int_name']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['canoe'] !== null ? autolinker.link(String(feature.properties['canoe']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['boat'] !== null ? autolinker.link(String(feature.properties['boat']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                </table>';
            var content = removeEmptyRowsFromPopupContent(popupContent, feature);
			layer.on('popupopen', function(e) {
				addClassToPopupIfMedia(content, e.popup);
			});
			layer.bindPopup(content, { maxHeight: 400 });
        }

        // Simbologi (warna/ikon)
        function style_Sungai_6_0() {
            return {
                pane: 'pane_Sungai_6',
                opacity: 1,
                color: 'rgba(107,174,214,1.0)',
                dashArray: '',
                lineCap: 'round',
                lineJoin: 'round',
                weight: 2.0,
                fillOpacity: 0,
                interactive: false,
            }
        }
        // Pane (urutan tumpukan) & layer
        map.createPane('pane_Sungai_6');
        map.getPane('pane_Sungai_6').style.zIndex = 406;
        map.getPane('pane_Sungai_6').style['mix-blend-mode'] = 'normal';
        var layer_Sungai_6 = new L.geoJson(window.json_Sungai_6 || {type: 'FeatureCollection', features: []}, {
            attribution: '',
            interactive: false,
            dataVar: 'json_Sungai_6',
            layerName: 'layer_Sungai_6',
            pane: 'pane_Sungai_6',
            onEachFeature: pop_Sungai_6,
            style: style_Sungai_6_0,
        });
        bounds_group.addLayer(layer_Sungai_6);
        // ===== LAYER 7: Jalan =====
        // Popup
        function pop_Jalan_7(feature, layer) {
            var popupContent = '<table>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['full_id'] !== null ? autolinker.link(String(feature.properties['full_id']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['osm_id'] !== null ? autolinker.link(String(feature.properties['osm_id']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['osm_type'] !== null ? autolinker.link(String(feature.properties['osm_type']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['highway'] !== null ? autolinker.link(String(feature.properties['highway']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['start_date'] !== null ? autolinker.link(String(feature.properties['start_date']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['lanes_forw'] !== null ? autolinker.link(String(feature.properties['lanes_forw']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['lanes_back'] !== null ? autolinker.link(String(feature.properties['lanes_back']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['maxheight'] !== null ? autolinker.link(String(feature.properties['maxheight']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['bridge_nam'] !== null ? autolinker.link(String(feature.properties['bridge_nam']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['motorcycle'] !== null ? autolinker.link(String(feature.properties['motorcycle']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['motorcyc_1'] !== null ? autolinker.link(String(feature.properties['motorcyc_1']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['motorcar'] !== null ? autolinker.link(String(feature.properties['motorcar']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['motor_vehi'] !== null ? autolinker.link(String(feature.properties['motor_vehi']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['horse'] !== null ? autolinker.link(String(feature.properties['horse']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['foot'] !== null ? autolinker.link(String(feature.properties['foot']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['bridge_str'] !== null ? autolinker.link(String(feature.properties['bridge_str']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['bicycle'] !== null ? autolinker.link(String(feature.properties['bicycle']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['access'] !== null ? autolinker.link(String(feature.properties['access']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['source_nam'] !== null ? autolinker.link(String(feature.properties['source_nam']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['name_etymo'] !== null ? autolinker.link(String(feature.properties['name_etymo']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['sidewalk'] !== null ? autolinker.link(String(feature.properties['sidewalk']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['name_ety_1'] !== null ? autolinker.link(String(feature.properties['name_ety_1']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['surface'] !== null ? autolinker.link(String(feature.properties['surface']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['alt_name'] !== null ? autolinker.link(String(feature.properties['alt_name']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['oneway'] !== null ? autolinker.link(String(feature.properties['oneway']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['width'] !== null ? autolinker.link(String(feature.properties['width']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['narrow'] !== null ? autolinker.link(String(feature.properties['narrow']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['lane_marki'] !== null ? autolinker.link(String(feature.properties['lane_marki']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['layer'] !== null ? autolinker.link(String(feature.properties['layer']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['lanes'] !== null ? autolinker.link(String(feature.properties['lanes']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['bridge'] !== null ? autolinker.link(String(feature.properties['bridge']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['name'] !== null ? autolinker.link(String(feature.properties['name']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['oneway_mot'] !== null ? autolinker.link(String(feature.properties['oneway_mot']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['name_ms'] !== null ? autolinker.link(String(feature.properties['name_ms']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['name_id'] !== null ? autolinker.link(String(feature.properties['name_id']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['long_name'] !== null ? autolinker.link(String(feature.properties['long_name']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['short_name'] !== null ? autolinker.link(String(feature.properties['short_name']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['oneway_con'] !== null ? autolinker.link(String(feature.properties['oneway_con']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['loc_name'] !== null ? autolinker.link(String(feature.properties['loc_name']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['covered'] !== null ? autolinker.link(String(feature.properties['covered']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['maxweight_'] !== null ? autolinker.link(String(feature.properties['maxweight_']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['check_date'] !== null ? autolinker.link(String(feature.properties['check_date']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['import'] !== null ? autolinker.link(String(feature.properties['import']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['maxspeed'] !== null ? autolinker.link(String(feature.properties['maxspeed']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['incline'] !== null ? autolinker.link(String(feature.properties['incline']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['toll'] !== null ? autolinker.link(String(feature.properties['toll']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['moped'] !== null ? autolinker.link(String(feature.properties['moped']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['smoothness'] !== null ? autolinker.link(String(feature.properties['smoothness']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['destinatio'] !== null ? autolinker.link(String(feature.properties['destinatio']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['old_name'] !== null ? autolinker.link(String(feature.properties['old_name']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['maxweight'] !== null ? autolinker.link(String(feature.properties['maxweight']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['goods'] !== null ? autolinker.link(String(feature.properties['goods']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['sidewalk_l'] !== null ? autolinker.link(String(feature.properties['sidewalk_l']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['trucks'] !== null ? autolinker.link(String(feature.properties['trucks']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['official_n'] !== null ? autolinker.link(String(feature.properties['official_n']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['int_name'] !== null ? autolinker.link(String(feature.properties['int_name']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['junction'] !== null ? autolinker.link(String(feature.properties['junction']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['hgv'] !== null ? autolinker.link(String(feature.properties['hgv']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['path'] !== null ? autolinker.link(String(feature.properties['path']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                </table>';
            var content = removeEmptyRowsFromPopupContent(popupContent, feature);
			layer.on('popupopen', function(e) {
				addClassToPopupIfMedia(content, e.popup);
			});
			layer.bindPopup(content, { maxHeight: 400 });
        }

        // Simbologi (warna/ikon)
        function style_Jalan_7_0(feature) {
            switch(String(feature.properties['highway'])) {
                case 'primary':
                return {
                pane: 'pane_Jalan_7',
                opacity: 1,
                color: 'rgba(95,99,104,0.6)',
                dashArray: '',
                lineCap: 'round',
                lineJoin: 'round',
                weight: 3.0,
                fillOpacity: 0,
                interactive: false,
            }
                    break;
                case 'secondary':
                return {
                pane: 'pane_Jalan_7',
                opacity: 1,
                color: 'rgba(112,117,122,0.6)',
                dashArray: '',
                lineCap: 'round',
                lineJoin: 'round',
                weight: 3.0,
                fillOpacity: 0,
                interactive: false,
            }
                    break;
                case 'tertiary':
                return {
                pane: 'pane_Jalan_7',
                opacity: 1,
                color: 'rgba(128,134,139,0.6)',
                dashArray: '',
                lineCap: 'round',
                lineJoin: 'round',
                weight: 2.0,
                fillOpacity: 0,
                interactive: false,
            }
                    break;
                case 'trunk':
                return {
                pane: 'pane_Jalan_7',
                opacity: 1,
                color: 'rgba(95,99,104,0.6)',
                dashArray: '',
                lineCap: 'round',
                lineJoin: 'round',
                weight: 3.0,
                fillOpacity: 0,
                interactive: false,
            }
                    break;
            }
        }
        function style_Jalan_7_1(feature) {
            switch(String(feature.properties['highway'])) {
                case 'primary':
                return {
                pane: 'pane_Jalan_7',
                opacity: 1,
                color: 'rgba(154,160,166,0.6)',
                dashArray: '',
                lineCap: 'round',
                lineJoin: 'round',
                weight: 2.0,
                fillOpacity: 0,
                interactive: false,
            }
                    break;
                case 'secondary':
                return {
                pane: 'pane_Jalan_7',
                opacity: 1,
                color: 'rgba(189,193,198,0.6)',
                dashArray: '',
                lineCap: 'round',
                lineJoin: 'round',
                weight: 2.0,
                fillOpacity: 0,
                interactive: false,
            }
                    break;
                case 'tertiary':
                return {
                pane: 'pane_Jalan_7',
                opacity: 1,
                color: 'rgba(218,220,224,0.6)',
                dashArray: '',
                lineCap: 'round',
                lineJoin: 'round',
                weight: 1.0,
                fillOpacity: 0,
                interactive: false,
            }
                    break;
                case 'trunk':
                return {
                pane: 'pane_Jalan_7',
                opacity: 1,
                color: 'rgba(154,160,166,0.6)',
                dashArray: '',
                lineCap: 'round',
                lineJoin: 'round',
                weight: 2.0,
                fillOpacity: 0,
                interactive: false,
            }
                    break;
            }
        }
        // Pane (urutan tumpukan) & layer
        map.createPane('pane_Jalan_7');
        map.getPane('pane_Jalan_7').style.zIndex = 407;
        map.getPane('pane_Jalan_7').style['mix-blend-mode'] = 'normal';
        var layer_Jalan_7 = new L.geoJson.multiStyle(window.json_Jalan_7 || {type: 'FeatureCollection', features: []}, {
            attribution: '',
            interactive: false,
            dataVar: 'json_Jalan_7',
            layerName: 'layer_Jalan_7',
            pane: 'pane_Jalan_7',
            onEachFeature: pop_Jalan_7,
            styles: [style_Jalan_7_0,style_Jalan_7_1,]
        });
        bounds_group.addLayer(layer_Jalan_7);
        // ===== LAYER 8: Batas Kecamatan =====
        // Popup
        function pop_BatasKecamatan_8(feature, layer) {
            var popupContent = '<table>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['kode_kec'] !== null ? autolinker.link(String(feature.properties['kode_kec']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['kode_kk'] !== null ? autolinker.link(String(feature.properties['kode_kk']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['kode_pro'] !== null ? autolinker.link(String(feature.properties['kode_pro']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['kecamata'] !== null ? autolinker.link(String(feature.properties['kecamata']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['kab_kota'] !== null ? autolinker.link(String(feature.properties['kab_kota']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['provinsi'] !== null ? autolinker.link(String(feature.properties['provinsi']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['fid'] !== null ? autolinker.link(String(feature.properties['fid']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['nama'] !== null ? autolinker.link(String(feature.properties['nama']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <td colspan="2">' + (feature.properties['label'] !== null ? autolinker.link(String(feature.properties['label']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                </table>';
            var content = removeEmptyRowsFromPopupContent(popupContent, feature);
			layer.on('popupopen', function(e) {
				addClassToPopupIfMedia(content, e.popup);
			});
			layer.bindPopup(content, { maxHeight: 400 });
        }

        // Simbologi (warna/ikon)
        function style_BatasKecamatan_8_0() {
            return {
                pane: 'pane_BatasKecamatan_8',
                opacity: 1,
                color: 'rgba(200,30,30,0.6)',
                dashArray: '5.0,1.0,2.0,1.0,2.0,1.0',
                lineCap: 'butt',
                lineJoin: 'miter',
                weight: 1.0, 
                fillOpacity: 0,
                interactive: false,
            }
        }
        // Pane (urutan tumpukan) & layer
        map.createPane('pane_BatasKecamatan_8');
        map.getPane('pane_BatasKecamatan_8').style.zIndex = 408;
        map.getPane('pane_BatasKecamatan_8').style['mix-blend-mode'] = 'normal';
        var layer_BatasKecamatan_8 = new L.geoJson(json_BatasKecamatan_8, {
            attribution: '',
            interactive: false,
            dataVar: 'json_BatasKecamatan_8',
            layerName: 'layer_BatasKecamatan_8',
            pane: 'pane_BatasKecamatan_8',
            onEachFeature: pop_BatasKecamatan_8,
            style: style_BatasKecamatan_8_0,
        });
        bounds_group.addLayer(layer_BatasKecamatan_8);
        map.addLayer(layer_BatasKecamatan_8);
        // ===== LAYER 9: Bank BPD =====
        // Popup
        function pop_BankBPD_9(feature, layer) {
            var popupContent = '<table>\
                    <tr>\
                        <td colspan="2"><strong>Nama Bank</strong><br />' + (feature.properties['Nama Bank'] !== null ? autolinker.link(String(feature.properties['Nama Bank']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <th scope="row">Jenis Bank</th>\
                        <td>' + (feature.properties['Jenis Bank'] !== null ? autolinker.link(String(feature.properties['Jenis Bank']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <th scope="row">Jenis Kantor</th>\
                        <td>' + (feature.properties['Jenis Kant'] !== null ? autolinker.link(String(feature.properties['Jenis Kant']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <th scope="row">Alamat</th>\
                        <td>' + (feature.properties['Alamat'] !== null ? autolinker.link(String(feature.properties['Alamat']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <th scope="row">Kecamatan</th>\
                        <td>' + (feature.properties['Kecamatan'] !== null ? autolinker.link(String(feature.properties['Kecamatan']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <th scope="row">Jam Operasional</th>\
                        <td class="visible-with-data" id="Jam Operas">' + (feature.properties['Jam Operas'] !== null ? autolinker.link(String(feature.properties['Jam Operas']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                </table>';
            var content = removeEmptyRowsFromPopupContent(popupContent, feature);
			layer.on('popupopen', function(e) {
				addClassToPopupIfMedia(content, e.popup);
			});
			layer.bindPopup(content, { maxHeight: 400 });
        }

        // Simbologi (warna/ikon)
        function style_BankBPD_9_0() {
            return {
                pane: 'pane_BankBPD_9',
        rotationAngle: 0.0,
        rotationOrigin: 'center center',
        icon: L.icon({
            iconUrl: 'markers/BankBPD_9.svg',
            iconSize: [22, 22]
        }),
                interactive: true,
            }
        }
        // Pane (urutan tumpukan) & layer
        map.createPane('pane_BankBPD_9');
        map.getPane('pane_BankBPD_9').style.zIndex = 409;
        map.getPane('pane_BankBPD_9').style['mix-blend-mode'] = 'normal';
        var layer_BankBPD_9 = new L.geoJson(json_BankBPD_9, {
            attribution: '',
            interactive: true,
            dataVar: 'json_BankBPD_9',
            layerName: 'layer_BankBPD_9',
            pane: 'pane_BankBPD_9',
            onEachFeature: pop_BankBPD_9,
            pointToLayer: function (feature, latlng) {
                var context = {
                    feature: feature,
                    variables: {}
                };
                return L.marker(latlng, style_BankBPD_9_0(feature));
            },
        });
        bounds_group.addLayer(layer_BankBPD_9);
        map.addLayer(layer_BankBPD_9);
        // ===== LAYER 10: Bank Swasta =====
        // Popup
        function pop_BankSwasta_10(feature, layer) {
            var popupContent = '<table>\
                    <tr>\
                        <td colspan="2"><strong>Nama Bank</strong><br />' + (feature.properties['Nama Bank'] !== null ? autolinker.link(String(feature.properties['Nama Bank']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <th scope="row">Jenis Bank</th>\
                        <td>' + (feature.properties['Jenis Bank'] !== null ? autolinker.link(String(feature.properties['Jenis Bank']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <th scope="row">Jenis Kantor</th>\
                        <td>' + (feature.properties['Jenis Kant'] !== null ? autolinker.link(String(feature.properties['Jenis Kant']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <th scope="row">Alamat</th>\
                        <td>' + (feature.properties['Alamat'] !== null ? autolinker.link(String(feature.properties['Alamat']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <th scope="row">Kecamatan</th>\
                        <td>' + (feature.properties['Kecamatan'] !== null ? autolinker.link(String(feature.properties['Kecamatan']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <th scope="row">Jam Operasional</th>\
                        <td class="visible-with-data" id="Jam Operas">' + (feature.properties['Jam Operas'] !== null ? autolinker.link(String(feature.properties['Jam Operas']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                </table>';
            var content = removeEmptyRowsFromPopupContent(popupContent, feature);
			layer.on('popupopen', function(e) {
				addClassToPopupIfMedia(content, e.popup);
			});
			layer.bindPopup(content, { maxHeight: 400 });
        }

        // Simbologi (warna/ikon)
        function style_BankSwasta_10_0() {
            return {
                pane: 'pane_BankSwasta_10',
        rotationAngle: 0.0,
        rotationOrigin: 'center center',
        icon: L.icon({
            iconUrl: 'markers/BankSwasta_10.svg',
            iconSize: [22, 22]
        }),
                interactive: true,
            }
        }
        // Pane (urutan tumpukan) & layer
        map.createPane('pane_BankSwasta_10');
        map.getPane('pane_BankSwasta_10').style.zIndex = 410;
        map.getPane('pane_BankSwasta_10').style['mix-blend-mode'] = 'normal';
        var layer_BankSwasta_10 = new L.geoJson(json_BankSwasta_10, {
            attribution: '',
            interactive: true,
            dataVar: 'json_BankSwasta_10',
            layerName: 'layer_BankSwasta_10',
            pane: 'pane_BankSwasta_10',
            onEachFeature: pop_BankSwasta_10,
            pointToLayer: function (feature, latlng) {
                var context = {
                    feature: feature,
                    variables: {}
                };
                return L.marker(latlng, style_BankSwasta_10_0(feature));
            },
        });
        bounds_group.addLayer(layer_BankSwasta_10);
        map.addLayer(layer_BankSwasta_10);
        // ===== LAYER 11: Bank BUMN =====
        // Popup
        function pop_BankBUMN_11(feature, layer) {
            var popupContent = '<table>\
                    <tr>\
                        <td colspan="2"><strong>Nama Bank</strong><br />' + (feature.properties['Nama Bank'] !== null ? autolinker.link(String(feature.properties['Nama Bank']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <th scope="row">Jenis Bank</th>\
                        <td>' + (feature.properties['Jenis Bank'] !== null ? autolinker.link(String(feature.properties['Jenis Bank']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <th scope="row">Jenis Kantor</th>\
                        <td>' + (feature.properties['Jenis Kant'] !== null ? autolinker.link(String(feature.properties['Jenis Kant']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <th scope="row">Alamat</th>\
                        <td>' + (feature.properties['Alamat'] !== null ? autolinker.link(String(feature.properties['Alamat']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <th scope="row">Kecamatan</th>\
                        <td>' + (feature.properties['Kecamatan'] !== null ? autolinker.link(String(feature.properties['Kecamatan']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                    <tr>\
                        <th scope="row">Jam Operasional</th>\
                        <td class="visible-with-data" id="Jam Operas">' + (feature.properties['Jam Operas'] !== null ? autolinker.link(String(feature.properties['Jam Operas']).replace(/'/g, '\'').toLocaleString()) : '') + '</td>\
                    </tr>\
                </table>';
            var content = removeEmptyRowsFromPopupContent(popupContent, feature);
			layer.on('popupopen', function(e) {
				addClassToPopupIfMedia(content, e.popup);
			});
			layer.bindPopup(content, { maxHeight: 400 });
        }

        // Simbologi (warna/ikon)
        function style_BankBUMN_11_0() {
            return {
                pane: 'pane_BankBUMN_11',
        rotationAngle: 0.0,
        rotationOrigin: 'center center',
        icon: L.icon({
            iconUrl: 'markers/BankBUMN_11.svg',
            iconSize: [22, 22]
        }),
                interactive: true,
            }
        }
        // Pane (urutan tumpukan) & layer
        map.createPane('pane_BankBUMN_11');
        map.getPane('pane_BankBUMN_11').style.zIndex = 411;
        map.getPane('pane_BankBUMN_11').style['mix-blend-mode'] = 'normal';
        var layer_BankBUMN_11 = new L.geoJson(json_BankBUMN_11, {
            attribution: '',
            interactive: true,
            dataVar: 'json_BankBUMN_11',
            layerName: 'layer_BankBUMN_11',
            pane: 'pane_BankBUMN_11',
            onEachFeature: pop_BankBUMN_11,
            pointToLayer: function (feature, latlng) {
                var context = {
                    feature: feature,
                    variables: {}
                };
                return L.marker(latlng, style_BankBUMN_11_0(feature));
            },
        });
        bounds_group.addLayer(layer_BankBUMN_11);
        map.addLayer(layer_BankBUMN_11);
        // ===== PENCARIAN LOKASI =====
        // Pencarian lokasi (Photon/Nominatim)
        const url = {"Nominatim OSM": "https://nominatim.openstreetmap.org/search?format=geojson&addressdetails=1&",
        "France BAN": "https://api-adresse.data.gouv.fr/search/?"}
        var photonControl = L.control.photon({
            url: url["Nominatim OSM"],
            feedbackLabel: '',
            position: 'topleft',
            includePosition: true,
            initial: true,
            // resultsHandler: myHandler,
        }).addTo(map);
        photonControl._container.childNodes[0].style.borderRadius="10px"
        // Variabel hasil pencarian
        // Create a variable to store the geoJSON data
        var x = null;
        // Create a variable to store the marker
        var marker = null;
        // Add an event listener to the Photon control to create a marker from the returned geoJSON data
        var z = null;
        // Event: hasil pencarian dipilih -> tampilkan marker
        photonControl.on('selected', function(e) {
            console.log(photonControl.search.resultsContainer);
            if (x != null) {
                map.removeLayer(obj3.marker);
                map.removeLayer(x);
            }
            obj2.gcd = e.choice;
            x = L.geoJSON(obj2.gcd).addTo(map);
            var label = typeof obj2.gcd.properties.label === 'undefined' ? obj2.gcd.properties.display_name : obj2.gcd.properties.label;
            obj3.marker = L.marker(x.getLayers()[0].getLatLng()).bindPopup(label).addTo(map);
            map.setView(x.getLayers()[0].getLatLng(), 17);
            z = typeof e.choice.properties.label === 'undefined'? e.choice.properties.display_name : e.choice.properties.label;
            console.log(e);
            e.target.input.value = z;
        });
        // Styling & tombol kotak pencarian
        var search = document.getElementsByClassName("leaflet-photon leaflet-control")[0];
        search.classList.add("leaflet-control-search")
        search.style.display = "flex";
        search.style.backgroundColor="rgba(255,255,255,0.5)" 

        // Create the new button element
        var button = document.createElement("div");
        button.id = "gcd-button-control";
        button.className = "gcd-gl-btn fa fa-search search-button";

        // Insert the button at the beginning of the search control
        search.insertBefore(button, search.firstChild);
        last = search.lastChild;
        last.style.display = "none";
        button.addEventListener("click", function (e) {
            if (last.style.display === "none") {
                last.style.display = "block";
            } else {
                last.style.display = "none";
            }
        });

        // ===== PANEL LAYER & LEGENDA =====
        // Daftar layer + legenda (panel layer)
        var overlaysTree = [
            {label: '<img src="legend/BankBUMN_11.png" /> Bank BUMN', layer: layer_BankBUMN_11},
            {label: '<img src="legend/BankSwasta_10.png" /> Bank Swasta', layer: layer_BankSwasta_10},
            {label: '<img src="legend/BankBPD_9.png" /> Bank BPD', layer: layer_BankBPD_9},
            {label: '<img src="legend/BatasKecamatan_8.png" /> Batas Kecamatan', layer: layer_BatasKecamatan_8},
            {label: 'Jalan<br /><table><tr><td style="text-align: center;"><img src="legend/Jalan_7_primary0.png" /></td><td>primary</td></tr><tr><td style="text-align: center;"><img src="legend/Jalan_7_secondary1.png" /></td><td>secondary</td></tr><tr><td style="text-align: center;"><img src="legend/Jalan_7_tertiary2.png" /></td><td>tertiary</td></tr><tr><td style="text-align: center;"><img src="legend/Jalan_7_trunk3.png" /></td><td>trunk</td></tr></table>', layer: layer_Jalan_7},
            {label: '<img src="legend/Sungai_6.png" /> Sungai', layer: layer_Sungai_6},
            {label: '<img src="legend/AreadiLuarJangkauan_5.png" /> Area di Luar Jangkauan', layer: layer_AreadiLuarJangkauan_5},
            {label: '<img src="legend/JangkauanBank25km_4.png" /> Jangkauan Bank (2,5 km)', layer: layer_JangkauanBank25km_4},
            {label: 'Kepadatan Kantor per Kecamatan<br /><table><tr><td style="text-align: center;"><img src="legend/KepadatanKantorperKecamatan_2_Rendah0080.png" /></td><td>Rendah (0,08)</td></tr><tr><td style="text-align: center;"><img src="legend/KepadatanKantorperKecamatan_2_Sedang0080431.png" /></td><td>Sedang (> 0,08 – 0,43)</td></tr><tr><td style="text-align: center;"><img src="legend/KepadatanKantorperKecamatan_2_Tinggi0430652.png" /></td><td>Tinggi (> 0,43 – 0,65)</td></tr><tr><td style="text-align: center;"><img src="legend/KepadatanKantorperKecamatan_2_SangatTinggi0654803.png" /></td><td>Sangat Tinggi (> 0,65 – 4,80)</td></tr></table>', layer: layer_KepadatanKantorperKecamatan_2},
            {label: 'Jumlah Kantor per Kecamatan<br /><table><tr><td style="text-align: center;"><img src="legend/JumlahKantorperKecamatan_1_Rendah30.png" /></td><td>Rendah (3)</td></tr><tr><td style="text-align: center;"><img src="legend/JumlahKantorperKecamatan_1_Sedang361.png" /></td><td>Sedang (> 3 – 6)</td></tr><tr><td style="text-align: center;"><img src="legend/JumlahKantorperKecamatan_1_Tinggi6112.png" /></td><td>Tinggi (> 6 – 11)</td></tr><tr><td style="text-align: center;"><img src="legend/JumlahKantorperKecamatan_1_SangatTinggi11323.png" /></td><td>Sangat Tinggi (> 11 – 32)</td></tr></table>', layer: layer_JumlahKantorperKecamatan_1},
            {label: 'Wilayah Kecamatan<br /><table><tr><td style="text-align: center;"><img src="legend/WilayahKecamatan_0_BanjarmasinBarat0.png" /></td><td>Banjarmasin Barat</td></tr><tr><td style="text-align: center;"><img src="legend/WilayahKecamatan_0_BanjarmasinSelatan1.png" /></td><td>Banjarmasin Selatan</td></tr><tr><td style="text-align: center;"><img src="legend/WilayahKecamatan_0_BanjarmasinTengah2.png" /></td><td>Banjarmasin Tengah</td></tr><tr><td style="text-align: center;"><img src="legend/WilayahKecamatan_0_BanjarmasinTimur3.png" /></td><td>Banjarmasin Timur</td></tr><tr><td style="text-align: center;"><img src="legend/WilayahKecamatan_0_BanjarmasinUtara4.png" /></td><td>Banjarmasin Utara</td></tr></table>', layer: layer_WilayahKecamatan_0},]
        // Kontrol panel layer
        var lay = L.control.layers.tree(null, overlaysTree,{
            //namedToggle: true,
            //selectorBack: false,
            //closedSymbol: '&#8862; &#x1f5c0;',
            //openedSymbol: '&#8863; &#x1f5c1;',
            //collapseAll: 'Collapse all',
            //expandAll: 'Expand all',
            collapsed: false, 
        });
        lay.addTo(map);
		// Atur tinggi panel layer & collapse di layar kecil
		document.addEventListener("DOMContentLoaded", function() {
            // set new Layers List height which considers toggle icon
            function newLayersListHeight() {
                var layerScrollbarElement = document.querySelector('.leaflet-control-layers-scrollbar');
                if (layerScrollbarElement) {
                    var layersListElement = document.querySelector('.leaflet-control-layers-list');
                    var originalHeight = layersListElement.style.height 
                        || window.getComputedStyle(layersListElement).height;
                    var newHeight = parseFloat(originalHeight) - 50;
                    layersListElement.style.height = newHeight + 'px';
                }
            }
            var isLayersListExpanded = true;
            var controlLayersElement = document.querySelector('.leaflet-control-layers');
            var toggleLayerControl = document.querySelector('.leaflet-control-layers-toggle');
            // toggle Collapsed/Expanded and apply new Layers List height
            toggleLayerControl.addEventListener('click', function() {
                if (isLayersListExpanded) {
                    controlLayersElement.classList.remove('leaflet-control-layers-expanded');
                } else {
                    controlLayersElement.classList.add('leaflet-control-layers-expanded');
                }
                isLayersListExpanded = !isLayersListExpanded;
                newLayersListHeight()
            });	
			// apply new Layers List height if toggle layerstree
			if (controlLayersElement) {
				controlLayersElement.addEventListener('click', function(event) {
					var toggleLayerHeaderPointer = event.target.closest('.leaflet-layerstree-header-pointer span');
					if (toggleLayerHeaderPointer) {
						newLayersListHeight();
					}
				});
			}
            // Collapsed/Expanded at Start to apply new height
            setTimeout(function() {
                toggleLayerControl.click();
            }, 10);
            setTimeout(function() {
                toggleLayerControl.click();
            }, 10);
            // Collapsed touch/small screen
            var isSmallScreen = window.innerWidth < 650;
            if (isSmallScreen) {
                setTimeout(function() {
                    controlLayersElement.classList.remove('leaflet-control-layers-expanded');
                    isLayersListExpanded = !isLayersListExpanded;
                }, 500);
            }  
        });       
        setBounds();

        // ===== LABEL PERMANEN =====
        // Label: nama kecamatan
        var i = 0;
        layer_WilayahKecamatan_0.eachLayer(function(layer) {
            var context = {
                feature: layer.feature,
                variables: {}
            };
            layer.bindTooltip((layer.feature.properties['kecamata'] !== null?String('<div style="color: #111827; font-size: 9pt; font-weight: bold; font-family: \'Arial\', sans-serif;">' + layer.feature.properties['kecamata']).replace(/\\n/g, '<br>') + '</div>':''), {permanent: true, offset: [-0, -16], className: 'css_WilayahKecamatan_0'});
            labels.push(layer);
            totalMarkers += 1;
              layer.added = true;
              addLabel(layer, i);
              i++;
        });
        // Label: jumlah kantor
        var i = 0;
        layer_JumlahKantorperKecamatan_1.eachLayer(function(layer) {
            var context = {
                feature: layer.feature,
                variables: {}
            };
            layer.bindTooltip((exp_label_JumlahKantorperKecamatan_1_eval_expression(context) !== null?String('<div style="color: #323232; font-size: 8pt; font-weight: bold; font-family: \'Arial\', sans-serif;">' + exp_label_JumlahKantorperKecamatan_1_eval_expression(context)).replace(/\\n/g, '<br>') + '</div>':''), {permanent: true, offset: [-0, -16], className: 'css_JumlahKantorperKecamatan_1'});
            labels.push(layer);
            totalMarkers += 1;
              layer.added = true;
              addLabel(layer, i);
              i++;
        });
        // Label: kepadatan
        var i = 0;
        layer_KepadatanKantorperKecamatan_2.eachLayer(function(layer) {
            var context = {
                feature: layer.feature,
                variables: {}
            };
            layer.bindTooltip((exp_label_KepadatanKantorperKecamatan_2_eval_expression(context) !== null?String('<div style="color: #323232; font-size: 8pt; font-weight: bold; font-family: \'Arial\', sans-serif;">' + exp_label_KepadatanKantorperKecamatan_2_eval_expression(context)).replace(/\\n/g, '<br>') + '</div>':''), {permanent: true, offset: [-0, -16], className: 'css_KepadatanKantorperKecamatan_2'});
            labels.push(layer);
            totalMarkers += 1;
              layer.added = true;
              addLabel(layer, i);
              i++;
        });
        // Konversi titik GeoJSON -> data heatmap
        function geoJson2heat(geojson, weight) {
          return geojson.features.map(function(feature) {
            return [
              feature.geometry.coordinates[1],
              feature.geometry.coordinates[0],
              feature.properties[weight]
            ];
          });
        }
        // Reset label saat zoom/layer berubah
        resetLabels([layer_WilayahKecamatan_0,layer_JumlahKantorperKecamatan_1,layer_KepadatanKantorperKecamatan_2,layer_BatasKecamatan_8]);
        map.on("zoomend", function(){
            resetLabels([layer_WilayahKecamatan_0,layer_JumlahKantorperKecamatan_1,layer_KepadatanKantorperKecamatan_2,layer_BatasKecamatan_8]);
        });
        map.on("layeradd", function(){
            resetLabels([layer_WilayahKecamatan_0,layer_JumlahKantorperKecamatan_1,layer_KepadatanKantorperKecamatan_2,layer_BatasKecamatan_8]);
        });
        map.on("layerremove", function(){
            resetLabels([layer_WilayahKecamatan_0,layer_JumlahKantorperKecamatan_1,layer_KepadatanKantorperKecamatan_2,layer_BatasKecamatan_8]);
        });