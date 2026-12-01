/**
 * グレー県境＋青い海。道路地図は使わない。
 * 注目県は市区町村界で区切り、キキクルが出た市・町・村だけ公式色で塗る。
 */
(function (global) {
  "use strict";

  var map = null;
  var fillLayer = null;
  var strokeLayer = null;
  var muniLayer = null;
  var containerId = "map";
  var currentPref = null;
  var lastTileUrl = "";
  var geojson = null;
  var class20Cache = {};
  var muniIndex = [];
  var riskByCode = {};
  var riskCache = {};
  var building = null;
  var paintJob = 0;
  var RISK_COLORS = ["#F2E6FF", "#F2E652", "#FF2800", "#AA00AA", "#0C000C"];

  function cfg() {
    return global.DangerConfig.CONFIG;
  }

  function featurePrefId(feature) {
    return String((feature && feature.properties && feature.properties.id) || "").padStart(2, "0");
  }

  function muniCode(feature) {
    return String((feature && feature.properties && feature.properties.code) || "");
  }

  function class20Region(prefCode) {
    var n = Number(prefCode);
    if (n === 1) return 0;
    if (n === 2 || n === 3 || n === 5) return 1;
    if (n === 4 || n === 6 || n === 7 || n === 15) return 2;
    if (n >= 8 && n <= 14) return 3;
    if (n === 16 || n === 17 || (n >= 19 && n <= 23)) return 4;
    if (n === 18 || (n >= 24 && n <= 30)) return 5;
    if ((n >= 31 && n <= 34) || (n >= 36 && n <= 39)) return 6;
    if (n === 35 || n === 40 || n === 41 || n === 42 || n === 44) return 7;
    if (n === 43 || n === 45 || n === 46) return 8;
    if (n === 47) return 9;
    return 5;
  }

  function fillStyle(feature, code) {
    var focus = featurePrefId(feature) === code;
    return {
      stroke: false,
      fillColor: focus ? "#F2E6FF" : "#c4c8cd",
      fillOpacity: focus ? 0.96 : 0.62
    };
  }

  function strokeStyle(feature, code) {
    var focus = featurePrefId(feature) === code;
    return {
      fill: false,
      color: focus ? "#2a2e34" : "#7a8088",
      weight: focus ? 3.6 : 1.5,
      opacity: 1,
      lineJoin: "round",
      lineCap: "round"
    };
  }

  function muniStyle(feature) {
    var level = riskByCode[muniCode(feature)] || 0;
    return {
      color: "#2f3338",
      weight: 1.35,
      opacity: 1,
      fillColor: RISK_COLORS[level] || RISK_COLORS[0],
      fillOpacity: level > 0 ? 0.94 : 0.88,
      lineJoin: "round",
      lineCap: "round"
    };
  }

  function largestRingBounds(feature) {
    var geom = feature && feature.geometry;
    if (!geom) return null;
    var polys = geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates;
    var best = null;
    var bestArea = -1;
    var i;
    for (i = 0; i < (polys || []).length; i += 1) {
      var ring = polys[i] && polys[i][0];
      if (!ring || ring.length < 4) continue;
      var minX = 180;
      var minY = 90;
      var maxX = -180;
      var maxY = -90;
      var j;
      for (j = 0; j < ring.length; j += 1) {
        var x = ring[j][0];
        var y = ring[j][1];
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
      var area = (maxX - minX) * (maxY - minY);
      if (area > bestArea) {
        bestArea = area;
        best = global.L.latLngBounds([minY, minX], [maxY, maxX]);
      }
    }
    return best;
  }

  function featureBoundsForPref(pref) {
    if (!fillLayer || !pref) return null;
    var found = null;
    fillLayer.eachLayer(function (layer) {
      if (found || featurePrefId(layer.feature) !== pref.code) return;
      found = largestRingBounds(layer.feature);
    });
    return found;
  }

  function applyPrefView(pref) {
    if (!map || !pref) return;
    var zoom = Math.min(global.DangerPrefectures.prefMaxZoom(pref), Number(pref.zoom) || 8);
    map.setView([pref.lat, pref.lon], zoom, { animate: false });
    var bounds = featureBoundsForPref(pref);
    var b = pref.bounds;
    if (!bounds && b && b.south != null) {
      bounds = global.L.latLngBounds([b.south, b.west], [b.north, b.east]);
    }
    if (bounds) {
      map.fitBounds(bounds, {
        padding: [8, 8],
        maxZoom: global.DangerPrefectures.prefMaxZoom(pref),
        animate: false
      });
    }
  }

  function destroyMap() {
    paintJob += 1;
    if (map) {
      try { map.remove(); } catch (err) { /* ignore */ }
    }
    map = null;
    fillLayer = null;
    strokeLayer = null;
    muniLayer = null;
    muniIndex = [];
    riskByCode = {};
    var el = document.getElementById(containerId);
    if (el) {
      el._leaflet_id = null;
      el.innerHTML = "";
    }
  }

  function waitSize(el) {
    return new Promise(function (resolve) {
      var n = 0;
      var tick = function () {
        n += 1;
        if ((el && el.clientWidth >= 80 && el.clientHeight >= 80) || n > 40) {
          resolve();
          return;
        }
        setTimeout(tick, 50);
      };
      tick();
    });
  }

  function disableInteraction() {
    if (!map) return;
    if (map.dragging) map.dragging.disable();
    if (map.touchZoom) map.touchZoom.disable();
    if (map.doubleClickZoom) map.doubleClickZoom.disable();
    if (map.scrollWheelZoom) map.scrollWheelZoom.disable();
    if (map.boxZoom) map.boxZoom.disable();
    if (map.keyboard) map.keyboard.disable();
  }

  function loadGeo() {
    if (geojson) return Promise.resolve(geojson);
    return fetch(cfg().prefGeoUrl).then(function (res) {
      if (!res.ok) throw new Error("県境データを読み込めませんでした");
      return res.json();
    }).then(function (data) {
      geojson = data;
      return data;
    });
  }

  function loadClass20(pref) {
    var region = class20Region(pref.code);
    if (class20Cache[region]) {
      return Promise.resolve(filterClass20(class20Cache[region], pref.code));
    }
    var url = cfg().class20Url.replace("{n}", String(region));
    return fetch(url).then(function (res) {
      if (!res.ok) throw new Error("市区町村界を読み込めませんでした");
      return res.json();
    }).then(function (data) {
      class20Cache[region] = data;
      return filterClass20(data, pref.code);
    });
  }

  function filterClass20(data, prefCode) {
    var features = (data && data.features) || [];
    var kept = [];
    var i;
    for (i = 0; i < features.length; i += 1) {
      var code = muniCode(features[i]);
      if (code.length >= 2 && code.slice(0, 2) === prefCode) kept.push(features[i]);
    }
    return { type: "FeatureCollection", features: kept };
  }

  function featureBBox(feature) {
    var geom = feature && feature.geometry;
    if (!geom) return null;
    var polys = geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates;
    var minX = 180;
    var minY = 90;
    var maxX = -180;
    var maxY = -90;
    var p;
    var i;
    for (p = 0; p < (polys || []).length; p += 1) {
      var ring = polys[p] && polys[p][0];
      if (!ring) continue;
      for (i = 0; i < ring.length; i += 1) {
        var x = ring[i][0];
        var y = ring[i][1];
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
    return { minX: minX, minY: minY, maxX: maxX, maxY: maxY };
  }

  function ringContains(ring, lon, lat) {
    var inside = false;
    var i;
    var j = ring.length - 1;
    for (i = 0; i < ring.length; j = i, i += 1) {
      var xi = ring[i][0];
      var yi = ring[i][1];
      var xj = ring[j][0];
      var yj = ring[j][1];
      if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / ((yj - yi) || 1e-12) + xi) {
        inside = !inside;
      }
    }
    return inside;
  }

  function geomContains(geom, lon, lat) {
    if (!geom) return false;
    var polys = geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates;
    var p;
    var h;
    for (p = 0; p < (polys || []).length; p += 1) {
      var rings = polys[p];
      if (!rings || !rings[0] || !ringContains(rings[0], lon, lat)) continue;
      var hole = false;
      for (h = 1; h < rings.length; h += 1) {
        if (ringContains(rings[h], lon, lat)) {
          hole = true;
          break;
        }
      }
      if (!hole) return true;
    }
    return false;
  }

  function lonLatToTile(lon, lat, z) {
    var n = Math.pow(2, z);
    var xf = (lon + 180) / 360 * n;
    var rad = lat * Math.PI / 180;
    var yf = (1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2 * n;
    return {
      z: z,
      x: Math.floor(xf),
      y: Math.floor(yf),
      px: Math.min(255, Math.max(0, Math.floor((xf - Math.floor(xf)) * 256))),
      py: Math.min(255, Math.max(0, Math.floor((yf - Math.floor(yf)) * 256)))
    };
  }

  function pixelLevel(r, g, b, a) {
    if (a < 28) return 0;
    if (r <= 40 && g <= 40 && b <= 40) return 4;
    if (r > 100 && b > 100 && g < 90) return 3;
    if (r > 180 && g < 100 && b < 100) return 2;
    if (r > 180 && g > 150 && b < 150) return 1;
    return 0;
  }

  function loadTileImage(url) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = function () {
        try {
          var canvas = document.createElement("canvas");
          canvas.width = img.width;
          canvas.height = img.height;
          var ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0);
          resolve(ctx.getImageData(0, 0, img.width, img.height));
        } catch (err) {
          resolve(null);
        }
      };
      img.onerror = function () { resolve(null); };
      img.src = url;
    });
  }

  function raiseRisk(levels, code, level) {
    if (!code || !level) return;
    if (!levels[code] || level > levels[code]) levels[code] = level;
  }

  function sampleMunicipalRisk(tileUrl, zoom) {
    var levels = {};
    var cache = {};

    function tileData(z, x, y) {
      var key = z + "/" + x + "/" + y;
      if (!cache[key]) {
        var url = tileUrl.replace("{z}", String(z)).replace("{x}", String(x)).replace("{y}", String(y));
        cache[key] = loadTileImage(url);
      }
      return cache[key];
    }

    function samplePoint(item, lon, lat) {
      var tile = lonLatToTile(lon, lat, zoom);
      return tileData(tile.z, tile.x, tile.y).then(function (image) {
        if (!image) return;
        var p = (tile.py * image.width + tile.px) * 4;
        raiseRisk(levels, item.code, pixelLevel(image.data[p], image.data[p + 1], image.data[p + 2], image.data[p + 3]));
      });
    }

    function sampleItem(item) {
      var points = item.points.slice();
      var cols = 7;
      var rows = 7;
      var r;
      var c;
      for (r = 0; r < rows; r += 1) {
        for (c = 0; c < cols; c += 1) {
          var lon = item.minX + (item.maxX - item.minX) * (c + 0.5) / cols;
          var lat = item.minY + (item.maxY - item.minY) * (r + 0.5) / rows;
          if (geomContains(item.geom, lon, lat)) points.push([lon, lat]);
        }
      }
      var q = 0;
      function nextPoint() {
        if (q >= points.length) return Promise.resolve();
        var pt = points[q];
        q += 1;
        return samplePoint(item, pt[0], pt[1]).then(nextPoint);
      }
      return nextPoint();
    }

    return Promise.all(muniIndex.map(sampleItem)).then(function () {
      return levels;
    }).catch(function () {
      return levels;
    });
  }

  function riskCacheKey(tileUrl) {
    return (currentPref && currentPref.id ? currentPref.id : "") + "|" + tileUrl;
  }

  function applyLevels(levels) {
    riskByCode = levels || {};
    if (muniLayer) muniLayer.setStyle(muniStyle);
  }

  function paintMunicipalRisk() {
    if (!lastTileUrl || !muniLayer || !currentPref) return Promise.resolve();
    var key = riskCacheKey(lastTileUrl);
    if (riskCache[key]) {
      applyLevels(riskCache[key]);
      return Promise.resolve(riskCache[key]);
    }
    var job = paintJob + 1;
    paintJob = job;
    var url = lastTileUrl;
    return sampleMunicipalRisk(url, 6).then(function (levels) {
      if (!levels) return null;
      riskCache[riskCacheKey(url)] = levels;
      if (job !== paintJob || !muniLayer) return levels;
      if (lastTileUrl === url) applyLevels(levels);
      return levels;
    });
  }

  function prefetchRisk(tileUrl) {
    if (!tileUrl || !currentPref || !muniLayer) return Promise.resolve(null);
    var key = riskCacheKey(tileUrl);
    if (riskCache[key]) return Promise.resolve(riskCache[key]);
    return sampleMunicipalRisk(tileUrl, 6).then(function (levels) {
      if (levels) riskCache[key] = levels;
      return levels || null;
    }).catch(function () {
      return null;
    });
  }

  function buildMuniIndex(collection) {
    muniIndex = [];
    var features = (collection && collection.features) || [];
    var i;
    for (i = 0; i < features.length; i += 1) {
      var feature = features[i];
      var box = featureBBox(feature);
      if (!box) continue;
      var points = [];
      var labels = feature.properties && feature.properties.labelPoints;
      var k;
      if (labels && labels.length) {
        for (k = 0; k < labels.length; k += 1) points.push(labels[k]);
      }
      points.push([(box.minX + box.maxX) / 2, (box.minY + box.maxY) / 2]);
      muniIndex.push({
        code: muniCode(feature),
        geom: feature.geometry,
        minX: box.minX,
        minY: box.minY,
        maxX: box.maxX,
        maxY: box.maxY,
        points: points
      });
    }
  }

  function addMuniLayer(collection) {
    if (!map || !collection || !collection.features.length) return;
    buildMuniIndex(collection);
    riskByCode = {};
    muniLayer = global.L.geoJSON(collection, {
      pane: "muniPane",
      interactive: false,
      style: muniStyle
    }).addTo(map);
  }

  function buildMap(pref) {
    var el = document.getElementById(containerId);
    var job = waitSize(el).then(function () {
      return Promise.all([
        loadGeo().catch(function () { return null; }),
        loadClass20(pref).catch(function () { return null; })
      ]);
    }).then(function (pair) {
      if (building !== job) return map;
      var data = pair[0];
      var munis = pair[1];
      destroyMap();
      var host = document.getElementById(containerId);
      map = global.L.map(host, {
        zoomControl: false,
        attributionControl: false,
        fadeAnimation: false,
        zoomAnimation: false,
        markerZoomAnimation: false,
        inertia: false,
        minZoom: cfg().tileMinZoom,
        maxZoom: cfg().tileMaxZoom,
        zoomSnap: 0.25,
        zoomDelta: 0.25
      });
      map.getContainer().style.background = cfg().seaColor;
      map.createPane("prefFillPane");
      map.getPane("prefFillPane").style.zIndex = 350;
      map.createPane("muniPane");
      map.getPane("muniPane").style.zIndex = 430;
      map.getPane("muniPane").style.pointerEvents = "none";
      map.createPane("prefStrokePane");
      map.getPane("prefStrokePane").style.zIndex = 460;
      map.getPane("prefStrokePane").style.pointerEvents = "none";

      if (data) {
        fillLayer = global.L.geoJSON(data, {
          pane: "prefFillPane",
          interactive: false,
          style: function (feature) { return fillStyle(feature, pref.code); }
        }).addTo(map);
        strokeLayer = global.L.geoJSON(data, {
          pane: "prefStrokePane",
          interactive: false,
          style: function (feature) { return strokeStyle(feature, pref.code); }
        }).addTo(map);
      }

      addMuniLayer(munis);
      applyPrefView(pref);
      disableInteraction();
      if (lastTileUrl) paintMunicipalRisk();

      map.whenReady(function () {
        if (!map || currentPref !== pref) return;
        map.invalidateSize(false);
        applyPrefView(pref);
      });
      requestAnimationFrame(function () {
        if (!map || currentPref !== pref) return;
        map.invalidateSize(false);
        applyPrefView(pref);
      });
      return map;
    });
    building = job;
    return job;
  }

  function create(id, pref) {
    containerId = id || "map";
    currentPref = pref;
    return buildMap(pref);
  }

  function setPrefecture(pref) {
    currentPref = pref;
    riskCache = {};
    return buildMap(pref);
  }

  function setRiskTiles(tileUrl) {
    if (!tileUrl) return;
    lastTileUrl = tileUrl;
    paintMunicipalRisk();
  }

  function invalidate() {
    if (!map || !currentPref) return;
    map.invalidateSize({ animate: false });
    applyPrefView(currentPref);
  }

  global.DangerMap = {
    create: create,
    setPrefecture: setPrefecture,
    applyPrefView: applyPrefView,
    setRiskTiles: setRiskTiles,
    prefetchRisk: prefetchRisk,
    invalidate: invalidate,
    getView: function () {
      if (!map || !currentPref) return null;
      var c = map.getCenter();
      return { pref: currentPref.id, lat: c.lat, lon: c.lng, zoom: map.getZoom() };
    }
  };
})(window);
