/**
 * 県境のシンプルな白地図 + 気象庁降水タイル。
 * 親要素の CSS transform は Leaflet タイル欠けの原因になるため使わない。
 */

const PREF_GEOJSON = new URL("../../data/japan-prefectures-signage.geojson", import.meta.url).href;
const NEIGHBOR_GEOJSON = new URL("../../data/neighbors-signage.geojson", import.meta.url).href;
const TRANSPARENT = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";
const SEA = "#6e9bb8";

function nativeZoomFor(urlTemplate = "") {
  /* 高解像度ナウキャストはズーム8に雨がある。ズーム6だけを引き伸ばすと格子が粗くなる。 */
  if (String(urlTemplate).includes("/rasrf/")) return 6;
  return 8;
}

function tileLooksPresent(img) {
  return !!(img && img.naturalWidth > 2 && img.naturalHeight > 2);
}

let leafletPromise = null;

function loadLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  if (leafletPromise) return leafletPromise;
  leafletPromise = new Promise((resolve, reject) => {
    if (!document.querySelector("link[data-leaflet]")) {
      const css = document.createElement("link");
      css.rel = "stylesheet";
      css.dataset.leaflet = "1";
      css.href = new URL("../../vendor/leaflet/leaflet.css", import.meta.url).href;
      document.head.appendChild(css);
    }
    const script = document.createElement("script");
    script.src = new URL("../../vendor/leaflet/leaflet.js", import.meta.url).href;
    script.onload = () => resolve(window.L);
    script.onerror = () => reject(new Error("Leaflet を読み込めませんでした"));
    document.head.appendChild(script);
  });
  return leafletPromise;
}

function loadGeo(url, label) {
  return fetch(url)
    .then((res) => {
      if (!res.ok) throw new Error(label);
      return res.json();
    });
}

let prefGeoPromise = null;
let neighborGeoPromise = null;

function loadPrefGeo() {
  if (!prefGeoPromise) {
    prefGeoPromise = loadGeo(PREF_GEOJSON, "県境データを読み込めませんでした").catch((err) => {
      prefGeoPromise = null;
      throw err;
    });
  }
  return prefGeoPromise;
}

function loadNeighborGeo() {
  if (!neighborGeoPromise) {
    neighborGeoPromise = loadGeo(NEIGHBOR_GEOJSON, "隣国の地形を読み込めませんでした").catch((err) => {
      neighborGeoPromise = null;
      throw err;
    });
  }
  return neighborGeoPromise;
}

function featurePrefId(feature) {
  return String(feature?.properties?.id || "").padStart(2, "0");
}

function waitSize(el) {
  return new Promise((resolve) => {
    let n = 0;
    const tick = () => {
      n += 1;
      if ((el.clientWidth >= 80 && el.clientHeight >= 80) || n > 40) {
        resolve();
        return;
      }
      setTimeout(tick, 50);
    };
    tick();
  });
}

function isRemotePoint(pref, point) {
  if (!point) return false;
  const dLat = Math.abs(point.latitude - pref.centerLatitude);
  const dLng = Math.abs(point.longitude - pref.centerLongitude);
  return dLat > 1.4 || dLng > 1.6;
}

function prefMaxZoom(pref) {
  if (pref?.national) return 6;
  return Math.min(10, Math.round(9.5 + (Number(pref?.zoomBoost) || 0)));
}

function zoomForPoint(pref, point) {
  if (isRemotePoint(pref, point)) return clampRainZoom(Math.max(7, pref.defaultZoom || 8), pref);
  return clampRainZoom(pref.defaultZoom, pref);
}

export function mapCenter(pref, point) {
  if (isRemotePoint(pref, point)) return [point.latitude, point.longitude];
  return [pref.centerLatitude, pref.centerLongitude];
}

function snapRainZoom(zoom) {
  return Math.round((Number(zoom) || 8) * 4) / 4;
}

function clampRainZoom(zoom, pref, fit = false) {
  const min = pref?.national ? 3 : 5;
  const steps = (Number(zoom) || 8) * 4;
  const snapped = (fit && pref?.national ? Math.floor(steps) : Math.round(steps)) / 4;
  return Math.min(prefMaxZoom(pref), Math.max(min, snapped));
}

function prefLatLngBounds(L, pref) {
  const b = pref?.bounds;
  if (!b) return null;
  return L.latLngBounds([b.south, b.west], [b.north, b.east]);
}

function largestRingBounds(L, feature) {
  const geom = feature?.geometry;
  if (!geom) return null;
  const polys = geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates;
  let best = null;
  let bestArea = -1;
  for (const poly of polys || []) {
    const ring = poly?.[0];
    if (!ring || ring.length < 4) continue;
    let minX = 180;
    let minY = 90;
    let maxX = -180;
    let maxY = -90;
    for (const pt of ring) {
      const x = pt[0];
      const y = pt[1];
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const area = (maxX - minX) * (maxY - minY);
    if (area > bestArea) {
      bestArea = area;
      best = L.latLngBounds([minY, minX], [maxY, maxX]);
    }
  }
  return best;
}

function geoFeatureBounds(L, geo, pref) {
  if (!geo || !pref || pref.national) return null;
  const feature = geo.features.find((item) => featurePrefId(item) === pref.id);
  return feature ? largestRingBounds(L, feature) : null;
}

function fitInside(map, bounds, padY, padX, maxZoom) {
  const size = map.getSize();
  if (!size || size.x < 20 || size.y < 20) {
    map.fitBounds(bounds, { padding: [padY, padX], maxZoom, animate: false });
    return;
  }
  const nw = map.project(bounds.getNorthWest(), 0);
  const se = map.project(bounds.getSouthEast(), 0);
  const scale = Math.min(
    Math.max(1, size.x - padX * 2) / Math.abs(se.x - nw.x),
    Math.max(1, size.y - padY * 2) / Math.abs(se.y - nw.y)
  );
  const snap = map.options.zoomSnap || 0.25;
  const raw = map.getScaleZoom(scale, 0);
  const zoom = Math.max(map.getMinZoom(), Math.min(maxZoom, Math.round(raw / snap) * snap));
  map.setView(bounds.getCenter(), zoom, { animate: false });
}

function applyPrefView(map, L, pref, point, geo) {
  if (!pref?.national && isRemotePoint(pref, point)) {
    map.setView([point.latitude, point.longitude], clampRainZoom(zoomForPoint(pref, point), pref), { animate: false });
    return;
  }
  const bounds = pref.national
    ? L.latLngBounds([25.3, 127.2], [47.5, 147.2])
    : (geoFeatureBounds(L, geo, pref) || prefLatLngBounds(L, pref));
  if (bounds) {
    if (pref.national) fitInside(map, bounds, 8, 8, prefMaxZoom(pref));
    else {
      map.fitBounds(bounds, { padding: [6, 6], maxZoom: prefMaxZoom(pref), animate: false });
      map.setZoom(clampRainZoom(map.getZoom(), pref), { animate: false });
    }
    return;
  }
  map.setView(mapCenter(pref, point), clampRainZoom(pref.defaultZoom, pref), { animate: false });
}

function geometryPolys(feature) {
  const geom = feature?.geometry;
  if (!geom) return [];
  if (geom.type === "Polygon") return [geom.coordinates];
  if (geom.type === "MultiPolygon") return geom.coordinates || [];
  return [];
}

/**
 * 県境は表示が変わったときだけキャンバスに描く。雨雲タイルの更新では線を作り直さない。
 * 頂点は小数のまま描き、画面上で 0.6px より近い点は落とす。
 */
function mountCrispPrefs(map, geo, neighborGeo) {
  const features = geo.features || [];
  const neighbors = neighborGeo?.features || [];
  let style = { id: "", national: true, scale: 1 };
  let raf = 0;

  const makeCanvas = (pane) => {
    const canvas = document.createElement("canvas");
    canvas.className = "pref-crisp";
    canvas.style.position = "absolute";
    canvas.style.pointerEvents = "none";
    map.getPane(pane).appendChild(canvas);
    return canvas;
  };
  const fillCanvas = makeCanvas("prefFillPane");
  const strokeCanvas = makeCanvas("prefStrokePane");

  const neighborClipEdge = (pt) => {
    const x = pt[0];
    const y = pt[1];
    if (Math.abs(x - 100) < 0.08 || Math.abs(x - 170) < 0.08) return `x${Math.round(x)}`;
    if (Math.abs(y - 10) < 0.08 || Math.abs(y - 65) < 0.08) return `y${Math.round(y)}`;
    return "";
  };

  const addNeighborCoasts = (ctx, group, zoom, origin, pane) => {
    ctx.beginPath();
    for (const feature of group) {
      for (const poly of geometryPolys(feature)) {
        for (const ring of poly || []) {
          if (!ring || ring.length < 2) continue;
          let started = false;
          let prevPx = null;
          for (let i = 0; i < ring.length - 1; i += 1) {
            const a = ring[i];
            const b = ring[i + 1];
            const edgeA = neighborClipEdge(a);
            if (edgeA && edgeA === neighborClipEdge(b)) {
              started = false;
              prevPx = null;
              continue;
            }
            const project = (pt) => {
              const p = map.project([pt[1], pt[0]], zoom);
              return [p.x - origin.x + pane.x, p.y - origin.y + pane.y];
            };
            const pa = project(a);
            const pb = project(b);
            if (!started) {
              ctx.moveTo(pa[0], pa[1]);
              started = true;
            } else if (!prevPx || Math.hypot(pa[0] - prevPx[0], pa[1] - prevPx[1]) >= 0.6) {
              ctx.lineTo(pa[0], pa[1]);
            }
            if (!prevPx || Math.hypot(pb[0] - prevPx[0], pb[1] - prevPx[1]) >= 0.6) {
              ctx.lineTo(pb[0], pb[1]);
              prevPx = pb;
            }
          }
        }
      }
    }
  };

  const addRings = (ctx, group, zoom, origin, pane) => {
    ctx.beginPath();
    for (const feature of group) {
      for (const poly of geometryPolys(feature)) {
        for (const ring of poly || []) {
          if (!ring || ring.length < 4) continue;
          let started = false;
          let prev = null;
          for (let i = 0; i < ring.length; i += 1) {
            const p = map.project([ring[i][1], ring[i][0]], zoom);
            const x = p.x - origin.x + pane.x;
            const y = p.y - origin.y + pane.y;
            const last = i === ring.length - 1;
            if (prev && !last && Math.hypot(x - prev[0], y - prev[1]) < 0.6) continue;
            if (!started) {
              ctx.moveTo(x, y);
              started = true;
            } else {
              ctx.lineTo(x, y);
            }
            prev = [x, y];
          }
          if (started) ctx.closePath();
        }
      }
    }
  };

  const prepare = (canvas, size, pane, dpr) => {
    const width = Math.round(size.x * dpr);
    const height = Math.round(size.y * dpr);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    canvas.style.left = `${-pane.x}px`;
    canvas.style.top = `${-pane.y}px`;
    canvas.style.width = `${size.x}px`;
    canvas.style.height = `${size.y}px`;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size.x, size.y);
    return ctx;
  };

  const redraw = () => {
    if (!map._loaded || !map._mapPane) return;
    const size = map.getSize();
    if (!size || size.x < 2 || size.y < 2) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const zoom = map.getZoom();
    const origin = map.getPixelOrigin();
    const pane = map._getMapPanePos();
    const { id, national, scale } = style;
    const rest = national ? [] : features.filter((feature) => featurePrefId(feature) !== id);
    const focus = national ? features : features.filter((feature) => featurePrefId(feature) === id);
    const fillCtx = prepare(fillCanvas, size, pane, dpr);
    const strokeCtx = prepare(strokeCanvas, size, pane, dpr);
    if (neighbors.length) {
      addRings(fillCtx, neighbors, zoom, origin, pane);
      fillCtx.fillStyle = "rgba(186,192,198,0.92)";
      fillCtx.fill();
      addNeighborCoasts(strokeCtx, neighbors, zoom, origin, pane);
      strokeCtx.strokeStyle = "#7a8088";
      strokeCtx.lineWidth = 1.05 * Math.max(scale, 1);
      strokeCtx.lineJoin = "round";
      strokeCtx.lineCap = "round";
      strokeCtx.stroke();
    }
    const paintGroup = (group, focused) => {
      if (!group.length) return;
      addRings(fillCtx, group, zoom, origin, pane);
      fillCtx.fillStyle = focused ? "rgba(213,216,220,0.96)" : "rgba(180,184,190,0.7)";
      fillCtx.fill();
      addRings(strokeCtx, group, zoom, origin, pane);
      strokeCtx.strokeStyle = focused ? "#3a414a" : "#7a8088";
      strokeCtx.lineWidth = (focused && !national ? 2.2 : 1.15) * Math.max(scale, 1);
      strokeCtx.lineJoin = "round";
      strokeCtx.lineCap = "round";
      strokeCtx.stroke();
    };
    paintGroup(rest, false);
    paintGroup(focus, true);
  };

  const schedule = () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(redraw);
  };
  map.on("moveend zoomend viewreset resize", schedule);
  return {
    paint(id, national, scale) {
      style = { id: id || "", national: !!national, scale: scale || 1 };
      schedule();
    }
  };
}

export function createSignageLand(map, prefGeo, neighborGeo) {
  if (!prefGeo) return null;
  return mountCrispPrefs(map, prefGeo, neighborGeo);
}

export async function loadSignageLand() {
  const [prefGeo, neighborGeo] = await Promise.all([
    loadPrefGeo().catch(() => null),
    loadNeighborGeo().catch(() => null)
  ]);
  return { prefGeo, neighborGeo };
}

export function fitSignageNational(map, L) {
  fitInside(map, L.latLngBounds([25.3, 127.2], [47.5, 147.2]), 8, 8, 6);
}

export async function createMap(container, { prefecture, point, interactive = false }) {
  const L = await loadLeaflet();
  /* translate3d だと県境がビットマップ化されてガビガビになる */
  L.Browser.any3d = false;
  const [prefGeo, neighborGeo] = await Promise.all([
    loadPrefGeo().catch(() => null),
    loadNeighborGeo().catch(() => null)
  ]);
  await waitSize(container);
  if (container._leaflet_id) {
    try {
      container._leaflet?.remove?.();
    } catch {
      /* ignore */
    }
    container._leaflet_id = null;
    container.innerHTML = "";
  }
  let currentPref = prefecture;
  let currentPoint = point;
  const map = L.map(container, {
    zoomControl: false,
    attributionControl: false,
    dragging: interactive,
    scrollWheelZoom: interactive,
    doubleClickZoom: interactive,
    boxZoom: false,
    keyboard: false,
    tap: false,
    minZoom: 3,
    maxZoom: 10,
    zoomSnap: 0.25,
    zoomDelta: 0.25,
    fadeAnimation: false,
    zoomAnimation: false,
    markerZoomAnimation: false
  });
  map._limitZoom = function (zoom) {
    const snap = this.options.zoomSnap || 0;
    const next = snap ? Math.round(Number(zoom) / snap) * snap : Number(zoom);
    return Math.max(this.getMinZoom(), Math.min(this.getMaxZoom(), next));
  };
  map.getContainer().style.background = SEA;
  map.createPane("prefFillPane");
  map.getPane("prefFillPane").style.zIndex = 350;
  map.createPane("rainPane");
  map.getPane("rainPane").style.zIndex = 450;
  map.getPane("rainPane").style.pointerEvents = "none";
  map.getPane("rainPane").style.mixBlendMode = "multiply";
  map.createPane("prefStrokePane");
  map.getPane("prefStrokePane").style.zIndex = 460;
  map.getPane("prefStrokePane").style.pointerEvents = "none";

  const crisp = prefGeo ? mountCrispPrefs(map, prefGeo, neighborGeo) : null;
  const viewScale = () => {
    const raw = Number(container.closest(".led-screen")?.style.getPropertyValue("--layout-scale"));
    return raw > 0 ? raw : 1;
  };
  const paintPrefs = () => {
    crisp?.paint(currentPref?.id, !!currentPref?.national, viewScale());
  };
  applyPrefView(map, L, prefecture, point, prefGeo);
  paintPrefs();
  container._leaflet = map;

  let overlay = null;
  let incoming = null;
  let marker = null;
  let overlayUrl = "";

  let lastLayout = { w: 0, h: 0 };
  const refresh = () => {
    const box = map.getContainer();
    const w = box.offsetWidth;
    const h = box.offsetHeight;
    if (w < 80 || h < 80) return;
    const sizeChanged = Math.abs(w - lastLayout.w) > 2 || Math.abs(h - lastLayout.h) > 2;
    lastLayout = { w, h };
    if (sizeChanged) {
      map.invalidateSize({ animate: false, pan: false });
      paintPrefs();
      if (currentPref) applyPrefView(map, L, currentPref, currentPoint, prefGeo);
    }
    if (overlay) overlay.redraw();
  };

  const api = {
    map,
    L,
    setView(nextPref, nextPoint) {
      currentPref = nextPref;
      currentPoint = nextPoint;
      paintPrefs();
      applyPrefView(map, L, nextPref, nextPoint, prefGeo);
      api.setMarker(nextPoint);
      refresh();
    },
    setMarker(nextPoint) {
      if (marker) {
        map.removeLayer(marker);
        marker = null;
      }
      if (currentPref?.national || !nextPoint) return;
      marker = L.circleMarker([nextPoint.latitude, nextPoint.longitude], {
        radius: 8 * viewScale(),
        color: "#0a2f7a",
        weight: 2 * viewScale(),
        fillColor: "#ffd166",
        fillOpacity: 0.95
      }).addTo(map);
    },
    prefetchOverlay(urlTemplate) {
      if (!urlTemplate || urlTemplate === overlayUrl) return;
      const z = nativeZoomFor(urlTemplate);
      const bounds = map.getBounds();
      const nw = map.project(bounds.getNorthWest(), z).divideBy(256).floor();
      const se = map.project(bounds.getSouthEast(), z).divideBy(256).floor();
      for (let x = nw.x; x <= se.x; x += 1) {
        for (let y = nw.y; y <= se.y; y += 1) {
          const url = L.Util.template(urlTemplate, { z, x, y, s: "" });
          const img = new Image();
          img.decoding = "async";
          img.crossOrigin = "anonymous";
          img.src = url;
          if (img.decode) img.decode().catch(() => {});
        }
      }
    },
    setOverlay(urlTemplate) {
      if (!urlTemplate) return Promise.resolve();
      if (urlTemplate === overlayUrl && overlay) return Promise.resolve();
      const nativeZoom = nativeZoomFor(urlTemplate);
      if (incoming) {
        incoming.cancel();
        incoming = null;
      }
      return new Promise((resolve) => {
        const layer = L.tileLayer(urlTemplate, {
          pane: "rainPane",
          opacity: 1,
          maxZoom: 10,
          maxNativeZoom: nativeZoom,
          minZoom: 3,
          minNativeZoom: nativeZoom,
          zoomOffset: 0,
          zoomReverse: false,
          tileSize: 256,
          detectRetina: false,
          updateWhenIdle: false,
          updateWhenZooming: false,
          keepBuffer: 6,
          className: "rain-overlay",
          errorTileUrl: TRANSPARENT
        });
        /* any3d を切っていると、ズーム6のタイルが地図より広いときに縮小されず日本から外れる。 */
        layer._setZoomTransform = function (level, center, zoom) {
          const scale = this._map.getZoomScale(zoom, level.zoom);
          const origin = level.origin.multiplyBy(scale).subtract(this._map._getNewPixelOrigin(center, zoom)).round();
          const el = level.el;
          el.style.left = "0px";
          el.style.top = "0px";
          el.style.transformOrigin = "0 0";
          el.style.transform = `translate(${origin.x}px,${origin.y}px) scale(${scale})`;
        };
        let done = false;
        let rainTiles = 0;
        const release = (useLayer) => {
          if (done) return;
          done = true;
          incoming = null;
          if (useLayer) {
            if (overlay && overlay !== layer) {
              try { map.removeLayer(overlay); } catch { /* ignore */ }
            }
            overlay = layer;
            overlayUrl = urlTemplate;
            layer._setZoomTransforms?.(map.getCenter(), map.getZoom());
          } else {
            try { map.removeLayer(layer); } catch { /* ignore */ }
          }
          resolve();
        };
        incoming = {
          cancel() {
            if (done) return;
            done = true;
            try { map.removeLayer(layer); } catch { /* ignore */ }
            resolve();
          }
        };
        const decodes = [];
        layer.on("tileload", (event) => {
          const img = event?.tile;
          if (!img) return;
          img.style.background = "transparent";
          if (img.decode) decodes.push(img.decode().catch(() => {}));
          if (tileLooksPresent(img)) rainTiles += 1;
        });
        layer.once("load", () => {
          Promise.all(decodes).finally(() => {
            if (rainTiles > 0) release(true);
            else release(false);
          });
        });
        layer.on("tileerror", (event) => {
          const img = event?.tile;
          if (!img) return;
          img.style.visibility = "hidden";
          img.style.opacity = "0";
          img.removeAttribute("alt");
        });
        layer.addTo(map);
        layer._setZoomTransforms?.(map.getCenter(), map.getZoom());
        window.setTimeout(() => {
          if (done) return;
          if (rainTiles > 0) release(true);
          else release(false);
        }, 1200);
      });
    },
    invalidate() {
      refresh();
    },
    destroy() {
      incoming?.cancel();
      map.remove();
    }
  };
  api.setMarker(point);
  requestAnimationFrame(refresh);
  setTimeout(refresh, 120);
  setTimeout(refresh, 400);
  return api;
}

{
  const q = new URLSearchParams(location.search);
  if (q.get("embed") === "1" || q.get("preview") === "1" || window.self !== window.top) {
    loadLeaflet();
    loadPrefGeo();
    loadNeighborGeo();
  }
}

export const MAP_ATTRIBUTION = "都道府県界 ／ 降水ナウキャスト・短時間予報 © 気象庁";
