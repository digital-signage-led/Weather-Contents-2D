/**
 * 県境のシンプルな白地図。道路・淡色タイルは使わない。
 * 親要素の CSS transform で地図を拡大しない。
 */

import { PREFECTURES } from "../data/prefectures.js";

const PREF_GEOJSON = new URL("../../data/japan-prefectures.geojson", import.meta.url).href;
const SEA = "#6e9bb8";
const NATIONAL_SEA = "#cfe8f8";

const REGION_FILL = {
  hokkaido: "#6ec4ea",
  tohoku: "#f3d266",
  kanto: "#8fd07c",
  hokuriku: "#f3b15c",
  koshin: "#f3b15c",
  tokai: "#f3b15c",
  kinki: "#f3b15c",
  chugoku: "#f3b15c",
  shikoku: "#f3d266",
  kyushu: "#e7a8d0",
  okinawa: "#c5d4e0"
};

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

let prefGeoPromise = null;

function loadPrefGeo() {
  if (!prefGeoPromise) {
    prefGeoPromise = fetch(PREF_GEOJSON)
      .then((res) => {
        if (!res.ok) throw new Error("県境データを読み込めませんでした");
        return res.json();
      })
      .catch((err) => {
        prefGeoPromise = null;
        throw err;
      });
  }
  return prefGeoPromise;
}

function featurePrefId(feature) {
  return String(feature?.properties?.id || "").padStart(2, "0");
}

function fillStyle(feature, currentId, national = false) {
  const id = featurePrefId(feature);
  const focus = id === currentId;
  if (national) {
    const pref = PREFECTURES.find((item) => item.id === id);
    return {
      stroke: false,
      fillColor: REGION_FILL[pref?.region] || "#d7dde3",
      fillOpacity: focus ? 1 : 0.9
    };
  }
  return {
    stroke: false,
    fillColor: focus ? "#eceeef" : "#c4c8cd",
    fillOpacity: focus ? 0.92 : 0.62
  };
}

function strokeStyle(feature, currentId, national = false) {
  const focus = featurePrefId(feature) === currentId;
  if (national) {
    return {
      fill: false,
      color: focus ? "#1f4f7a" : "#ffffff",
      weight: focus ? 2.6 : 1.1,
      opacity: 1,
      lineJoin: "round",
      lineCap: "round"
    };
  }
  return {
    fill: false,
    color: focus ? "#3d424a" : "#7a8088",
    weight: focus ? 3.4 : 1.5,
    opacity: 1,
    lineJoin: "round",
    lineCap: "round"
  };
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
  return Math.min(11.4, (Number(pref?.defaultZoom) || 8.5) + 1.6 + (Number(pref?.zoomBoost) || 0));
}

function zoomForPoint(pref, point) {
  if (isRemotePoint(pref, point)) return Math.min(prefMaxZoom(pref), Math.max(7, pref.defaultZoom || 8));
  return pref.defaultZoom;
}

export function mapCenter(pref, point) {
  if (isRemotePoint(pref, point)) return [point.latitude, point.longitude];
  return [pref.centerLatitude, pref.centerLongitude];
}

function clampZoom(zoom, pref) {
  return Math.min(prefMaxZoom(pref), Math.max(5.5, Number(zoom) || 7.5));
}

function prefLatLngBounds(L, pref) {
  const b = pref?.bounds;
  if (!b) return null;
  return L.latLngBounds([b.south, b.west], [b.north, b.east]);
}

function applyPrefView(map, L, pref, point, mapMode) {
  if (pref?.national || pref?.slug === "japan") {
    const bounds = prefLatLngBounds(L, pref);
    if (bounds) {
      map.fitBounds(bounds, {
        paddingTopLeft: [150, 56],
        paddingBottomRight: [86, 72],
        maxZoom: 5.85,
        animate: false
      });
      return;
    }
    map.setView([pref.centerLatitude, pref.centerLongitude], pref.defaultZoom || 5.25, { animate: false });
    return;
  }
  if (mapMode === "station" && point) {
    map.setView([point.latitude, point.longitude], Math.min(prefMaxZoom(pref), Math.max(9.2, (pref.defaultZoom || 8) + 1.2)), { animate: false });
    return;
  }
  if (isRemotePoint(pref, point)) {
    map.setView([point.latitude, point.longitude], clampZoom(zoomForPoint(pref, point), pref), { animate: false });
    return;
  }
  const bounds = prefLatLngBounds(L, pref);
  if (bounds) {
    map.fitBounds(bounds, {
      paddingTopLeft: [56, 88],
      paddingBottomRight: [56, 56],
      maxZoom: prefMaxZoom(pref),
      animate: false
    });
    return;
  }
  map.setView(mapCenter(pref, point), clampZoom(pref.defaultZoom, pref), { animate: false });
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function pinArrowSvg(deg) {
  return `<svg class="amedas-pin-arrow" viewBox="0 0 120 120" aria-hidden="true" style="transform:rotate(${deg}deg)">
    <path d="M60 6 L90 92 L60 74 L30 92 Z" fill="currentColor"/>
  </svg>`;
}

function estimateLabelSize(row, showLabels) {
  const label = showLabels ? String(row.label || "") : "";
  const showName = Object.hasOwn(row, "showName") ? !!row.showName : !!row.selected;
  const name = showName ? String(row.name || row.station?.name || "") : "";
  const hasArrow = row.arrowDeg != null && !!label;
  if (!label && !name) return null;
  const selected = !!row.selected;
  const temp = /^t/.test(String(row.kind || ""));
  let width;
  let height;
  if (temp && !hasArrow) {
    const numSize = selected ? 48 : 36;
    const nameSize = selected ? 32 : 28;
    const padX = 24;
    const padY = 14;
    const nameW = name ? Math.ceil(name.length * nameSize) + padX : 0;
    const nameH = name ? Math.ceil(nameSize * 1.15) + padY : 0;
    width = Math.max(Math.ceil(label.length * numSize * 0.72) + padX, 64);
    height = Math.ceil(numSize * 1.15) + padY;
    return { width, height, label, name, showName, hasArrow, nameW, nameH, split: !!(name && label) };
  } else if (hasArrow) {
    width = Math.max(172, label.length * (selected ? 22 : 18) + 70);
    height = selected ? 58 : 50;
  } else if (label && !label.includes(" ")) {
    width = selected ? 136 : 114;
    height = selected ? 66 : 54;
  } else {
    width = Math.max(108, label.length * 16 + 24);
    height = selected ? 50 : 42;
  }
  if (name) height += 28;
  return { width, height, label, name, showName, hasArrow };
}

function rectsOverlap(a, b, pad = 8) {
  return a.x < b.x + b.w + pad
    && a.x + a.w + pad > b.x
    && a.y < b.y + b.h + pad
    && a.y + a.h + pad > b.y;
}

function labelSlots(pt, width, height) {
  const gap = 16;
  const dirs = [
    [0, -1], [1, 0], [-1, 0], [0, 1],
    [0.75, -0.9], [-0.75, -0.9], [0.95, -0.35], [-0.95, -0.35],
    [0.75, 0.9], [-0.75, 0.9], [0.45, -1], [-0.45, -1],
    [1, 0.45], [-1, 0.45], [0.45, 1], [-0.45, 1]
  ];
  const slots = [];
  for (const ring of [1, 1.5, 2.1, 2.8, 3.6]) {
    for (const [dx, dy] of dirs) {
      const cx = pt.x + dx * (width * 0.5 + gap) * ring;
      const cy = pt.y + dy * (height * 0.5 + gap) * ring;
      slots.push({ x: cx - width / 2, y: cy - height / 2, w: width, h: height });
    }
  }
  return slots;
}

function placeNameNear(pt, width, height, fits) {
  for (let radius = 0; radius <= 160; radius += 20) {
    const steps = radius === 0 ? 1 : 8;
    for (let step = 0; step < steps; step += 1) {
      const angle = (step / steps) * Math.PI * 2 - Math.PI / 2;
      const cx = pt.x + Math.cos(angle) * radius;
      const cy = pt.y + Math.sin(angle) * radius;
      const next = {
        x: cx - width / 2,
        y: cy - height / 2,
        w: width,
        h: height
      };
      if (fits(next)) return next;
    }
  }
  return {
    x: pt.x - width / 2,
    y: pt.y - height / 2,
    w: width,
    h: height
  };
}

function placeValueNear(pt, width, height, fits) {
  for (let radius = 48; radius <= 520; radius += 16) {
    const steps = radius < 80 ? 12 : 18;
    for (let step = 0; step < steps; step += 1) {
      const angle = (step / steps) * Math.PI * 2 - Math.PI / 2;
      const next = {
        x: pt.x + Math.cos(angle) * radius - width / 2,
        y: pt.y + Math.sin(angle) * radius - height / 2,
        w: width,
        h: height
      };
      if (fits(next)) return next;
    }
  }
  return {
    x: pt.x + 28,
    y: pt.y - height / 2,
    w: width,
    h: height
  };
}

function placeLabels(map, rows, showLabels) {
  const size = map.getSize();
  const margin = 8;
  const items = [];
  for (const row of rows) {
    if (!row?.station) continue;
    const box = estimateLabelSize(row, showLabels);
    const pt = map.latLngToContainerPoint([row.station.latitude, row.station.longitude]);
    items.push({ row, pt, box });
  }
  const placed = [];
  const occupied = [];
  const fits = (rect) => (
    rect.x >= margin
    && rect.y >= margin
    && rect.x + rect.w <= size.x - margin
    && rect.y + rect.h <= size.y - margin
    && !occupied.some((other) => rectsOverlap(rect, other, 4))
  );
  const ordered = items.slice().sort((a, b) => {
    if (!!a.row.selected !== !!b.row.selected) return a.row.selected ? -1 : 1;
    return a.pt.y - b.pt.y;
  });
  const callouts = [];
  for (const item of ordered) {
    if (!item.box?.split) continue;
    const nameRect = placeNameNear(item.pt, item.box.nameW, item.box.nameH, fits);
    occupied.push(nameRect);
    callouts.push({ ...item, nameRect });
  }
  for (const item of callouts) {
    const rect = placeValueNear(item.pt, item.box.width, item.box.height, fits);
    occupied.push(rect);
    placed.push({ ...item, rect });
  }
  for (const item of ordered) {
    if (!item.box || item.box.split) {
      if (!item.box) placed.push({ ...item, rect: null });
      continue;
    }
    const { width, height } = item.box;
    let rect = labelSlots(item.pt, width, height).find(fits) || null;
    if (!rect) rect = placeValueNear(item.pt, width, height, fits);
    occupied.push(rect);
    placed.push({ ...item, rect });
  }
  return placed;
}

export async function createMap(container, { prefecture, point, interactive = false, mapMode = "prefecture" }) {
  const L = await loadLeaflet();
  const prefGeo = await loadPrefGeo().catch(() => null);
  await waitSize(container);
  if (container._amedasMap) {
    container._amedasMap.setView(prefecture, point, mapMode);
    return container._amedasMap;
  }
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
  let currentMode = mapMode;
  let focusPrefId = prefecture?.national ? "" : prefecture?.id;
  const map = L.map(container, {
    zoomControl: false,
    attributionControl: false,
    dragging: interactive,
    scrollWheelZoom: interactive,
    doubleClickZoom: interactive,
    boxZoom: false,
    keyboard: false,
    tap: false,
    minZoom: 4.5,
    maxZoom: 11.5,
    zoomSnap: 0.25,
    zoomDelta: 0.25,
    fadeAnimation: false,
    zoomAnimation: false,
    markerZoomAnimation: false
  });
  map.getContainer().style.background = prefecture?.national ? NATIONAL_SEA : SEA;
  map.createPane("prefFillPane");
  map.getPane("prefFillPane").style.zIndex = 350;
  map.createPane("prefStrokePane");
  map.getPane("prefStrokePane").style.zIndex = 460;
  map.getPane("prefStrokePane").style.pointerEvents = "none";

  let fillLayer = null;
  let strokeLayer = null;
  const paintPrefs = () => {
    const national = !!(currentPref?.national || currentPref?.slug === "japan");
    const currentId = focusPrefId || (national ? "" : currentPref?.id);
    if (fillLayer) fillLayer.setStyle((feature) => fillStyle(feature, currentId, national));
    if (strokeLayer) {
      strokeLayer.setStyle((feature) => strokeStyle(feature, currentId, national));
      strokeLayer.eachLayer((layer) => {
        if (featurePrefId(layer.feature) === currentId) layer.bringToFront();
      });
    }
  };
  if (prefGeo) {
    fillLayer = L.geoJSON(prefGeo, {
      pane: "prefFillPane",
      interactive: false,
      style: (feature) => fillStyle(feature, prefecture.id, !!prefecture?.national)
    }).addTo(map);
    strokeLayer = L.geoJSON(prefGeo, {
      pane: "prefStrokePane",
      interactive: false,
      style: (feature) => strokeStyle(feature, prefecture.id)
    }).addTo(map);
  }
  applyPrefView(map, L, prefecture, point, mapMode);
  container._leaflet = map;

  const stationLayer = L.layerGroup().addTo(map);
  let lastStations = { rows: [], showLabels: true };

  const refresh = () => {
    map.invalidateSize(false);
    if (currentPref) applyPrefView(map, L, currentPref, currentPoint, currentMode);
    if (lastStations.rows.length) api.setStations(lastStations.rows, { showLabels: lastStations.showLabels });
  };

  const api = {
    map,
    L,
    setView(nextPref, nextPoint, nextMode = currentMode) {
      currentPref = nextPref;
      currentPoint = nextPoint;
      currentMode = nextMode;
      if (!nextPref?.national) focusPrefId = nextPref?.id || "";
      paintPrefs();
      applyPrefView(map, L, nextPref, nextPoint, nextMode);
      refresh();
    },
    setFocusPref(prefId) {
      focusPrefId = prefId || "";
      paintPrefs();
    },
    setStations(rows = [], { showLabels = true } = {}) {
      lastStations = { rows, showLabels };
      stationLayer.clearLayers();
      const laid = placeLabels(map, rows, showLabels);
      for (const item of laid) {
        const { row, pt, box, rect } = item;
        const station = row.station;
        if (!station) continue;
        const selected = !!row.selected;
        const label = box ? escapeHtml(box.label) : "";
        const name = box ? escapeHtml(box.name) : "";
        const showName = !!box?.showName;
        const arrow = box?.hasArrow ? pinArrowSvg(row.arrowDeg) : "";
        let labelHtml = "";
        if (box?.split && item.nameRect && rect) {
          const from = {
            x: item.nameRect.x + item.nameRect.w / 2,
            y: item.nameRect.y + item.nameRect.h / 2
          };
          const to = { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
          const dx = to.x - from.x;
          const dy = to.y - from.y;
          const span = Math.hypot(dx, dy) || 1;
          const ux = dx / span;
          const uy = dy / span;
          const namePad = Math.hypot(item.nameRect.w, item.nameRect.h) / 2;
          const valuePad = Math.hypot(rect.w, rect.h) / 2;
          const startX = from.x + ux * Math.min(namePad, span * 0.35);
          const startY = from.y + uy * Math.min(namePad * 0.65, span * 0.25);
          const lead = Math.max(8, span - Math.min(namePad, span * 0.35) - valuePad);
          const deg = Math.atan2(dy, dx) * (180 / Math.PI);
          labelHtml = `
            <em class="amedas-place" style="left:${item.nameRect.x - pt.x}px;top:${item.nameRect.y - pt.y}px;width:${item.nameRect.w}px">${name}</em>
            <span class="amedas-lead" style="left:${startX - pt.x}px;top:${startY - pt.y - 1}px;width:${lead}px;transform:rotate(${deg}deg)"></span>
            <strong class="amedas-box" style="left:${rect.x - pt.x}px;top:${rect.y - pt.y}px;width:${rect.w}px"><span>${label}</span></strong>
          `;
        } else if (rect && box) {
          const leadX = rect.x + rect.w / 2 - pt.x;
          const leadY = rect.y + rect.h / 2 - pt.y;
          const leadLen = Math.hypot(leadX, leadY);
          const leadDeg = Math.atan2(leadY, leadX) * (180 / Math.PI);
          labelHtml = `
            ${leadLen > 24 ? `<span class="amedas-lead" style="width:${Math.max(0, leadLen - 12)}px;transform:rotate(${leadDeg}deg)"></span>` : ""}
            <div class="amedas-label" style="left:${rect.x - pt.x}px;top:${rect.y - pt.y}px;width:${rect.w}px">
              ${label ? `<strong class="amedas-box">${arrow}<span>${label}</span></strong>` : ""}
              ${showName && name ? `<em>${name}</em>` : ""}
            </div>
          `;
        }
        const html = `
          <div class="amedas-pin ${selected ? "is-selected" : ""} ${box?.split ? "is-temp-callout" : ""} ${row.kind || ""}">
            ${box?.split ? "" : `<i class="amedas-dot"></i>`}
            ${labelHtml}
          </div>
        `;
        const icon = L.divIcon({
          className: "amedas-marker",
          html,
          iconSize: [1, 1],
          iconAnchor: [0, 0]
        });
        L.marker([station.latitude, station.longitude], {
          icon,
          interactive: false,
          keyboard: false,
          zIndexOffset: selected ? 400 : 0
        }).addTo(stationLayer);
      }
    },
    invalidate() {
      refresh();
    },
    destroy() {
      map.remove();
      delete container._amedasMap;
      delete container._leaflet;
    }
  };

  container._amedasMap = api;
  requestAnimationFrame(refresh);
  setTimeout(refresh, 120);
  setTimeout(refresh, 400);
  return api;
}

export const MAP_ATTRIBUTION = "都道府県界 ／ アメダス観測 © 気象庁";
