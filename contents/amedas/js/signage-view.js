import { renderPrecipitation } from "./contents/precipitation.js";
import { mapMarkerRows, splitMapStations } from "./contents/shared-ui.js?v=20261210a";
import { renderTemperature } from "./contents/temperature.js?v=20261210a";
import { arrowSvg, renderWind } from "./contents/wind.js";
import { getContent } from "./data/contents.js";
import { NATIONAL_CITIES, nationalCityPoint, nationalCityPoints } from "./data/national-cities.js";
import { defaultPoint, getPoint, tableStations } from "./data/observation-points.js";
import { getMunicipality, placePointForMunicipality } from "./data/places.js";
import { getPrefecture, isJapan, regionOf } from "./data/prefectures.js";
import { createMap, MAP_ATTRIBUTION } from "./map/map-engine.js?v=20261210a";
import { fetchAmedasBundle, windDirectionInfo } from "./services/amedas.js";
import { formatStamp, nextAmedasRefreshDelay } from "./services/jma-common.js";
import { settingsForSignage } from "./store.js";
import { applyDesignTokens, designSize, fitFixedScreen, measureVisibleBox, FIXED_DESIGN, isCompactResolution } from "./viewport.js";

const RENDERERS = {
  amedas_temp: renderTemperature,
  amedas_precip: renderPrecipitation,
  amedas_wind: renderWind
};

const CYCLE_MS = 7000;

function screenHtml() {
  return `
    <article class="led-screen" data-ready="0">
      <header class="led-header">
        <div class="led-title-bar">
          <h1 class="led-title"></h1>
        </div>
        <div class="led-sub-bar">
          <div class="led-stamp">データ取得中</div>
          <div class="led-point"></div>
        </div>
      </header>
      <div class="led-body">
        <div class="map-stage">
          <div class="cycle-bar" aria-hidden="true"><i></i></div>
          <div class="map-canvas"></div>
          <div class="nation-cards" hidden></div>
          <div class="okinawa-dock" hidden></div>
        </div>
        <aside class="info-panel"></aside>
      </div>
      <div class="map-attribution"></div>
    </article>
  `;
}

export function buildScreen(root) {
  root.innerHTML = screenHtml();
  const screen = root.querySelector(".led-screen");
  return {
    root,
    screen,
    title: screen.querySelector(".led-title"),
    stamp: screen.querySelector(".led-stamp"),
    point: screen.querySelector(".led-point"),
    panel: screen.querySelector(".info-panel"),
    mapCanvas: screen.querySelector(".map-canvas"),
    cycleBar: screen.querySelector(".cycle-bar > i"),
    nationCards: screen.querySelector(".nation-cards"),
    okinawaDock: screen.querySelector(".okinawa-dock"),
    attr: screen.querySelector(".map-attribution")
  };
}

function applyVisibility(els, common) {
  els.stamp.hidden = common.showStamp === false;
  els.point.hidden = common.showPoint === false;
  els.panel.hidden = common.showPanel === false;
  els.attr.hidden = common.showAttribution === false;
  els.screen.classList.toggle("is-panel-off", common.showPanel === false);
  els.screen.classList.toggle("is-clock-off", common.showClock === false);
}

function restartCycleBar(els) {
  const bar = els.cycleBar;
  if (!bar) return;
  bar.style.animation = "none";
  void bar.offsetWidth;
  bar.style.animation = "";
}

function focusBundle(data, stationId) {
  const rows = data.stations || [];
  if (!rows.length) return data;
  const match = rows.find((row) => row.station.id === stationId) || rows[0];
  for (const row of rows) row.selected = row.station.id === match.station.id;
  data.selected = {
    station: match.station,
    obs: match.obs,
    missing: false,
    wind: windDirectionInfo(match.obs?.windDirection)
  };
  return data;
}

function applyStamp(els, data) {
  if (!data.ok && !data.fromCache) {
    els.stamp.textContent = data.message || "データ取得に失敗しました";
    return;
  }
  if (data.fromCache) {
    els.stamp.textContent = data.reportAt
      ? `${formatStamp(data.reportAt)}観測（更新待ち）`
      : "更新待ち";
    return;
  }
  els.stamp.textContent = data.reportAt
    ? `${formatStamp(data.reportAt)}観測`
    : "更新時刻を確認中";
}

function collectEls(root) {
  if (root.querySelector(".led-screen")) {
    return {
      root,
      screen: root.querySelector(".led-screen"),
      title: root.querySelector(".led-title"),
      stamp: root.querySelector(".led-stamp"),
      point: root.querySelector(".led-point"),
      panel: root.querySelector(".info-panel"),
      mapCanvas: root.querySelector(".map-canvas"),
      cycleBar: root.querySelector(".cycle-bar > i"),
      nationCards: root.querySelector(".nation-cards"),
      okinawaDock: root.querySelector(".okinawa-dock"),
      attr: root.querySelector(".map-attribution")
    };
  }
  return buildScreen(root);
}

function mapStationsFor(contentId, data, national) {
  const rows = mapMarkerRows(contentId, data, { national });
  if (national || contentId !== "amedas_temp") return rows;
  const ids = new Set(splitMapStations(data.stations, 6).map.map((row) => row.station.id));
  return rows.filter((row) => ids.has(row.station.id));
}

function pointCaption(national, station) {
  if (!station) return "";
  if (national) {
    const city = station.prefName || "";
    if (!city || city === station.name) return station.name;
    return `${city} ${station.name}`;
  }
  const label = station.placeName || station.name;
  return station.placeName ? label : `観測地点 ${label}`;
}

function withPlaceLabel(station, selectedPoint) {
  if (!station || !selectedPoint?.placeName) return station;
  if (String(station.id) !== String(selectedPoint.id)) return station;
  return { ...station, placeName: selectedPoint.placeName, municipalityId: selectedPoint.municipalityId };
}

function cardLines(contentId, row) {
  if (!row) return ["観測データなし"];
  const obs = row.obs || {};
  if (contentId === "amedas_temp") {
    return [obs.temp == null ? "観測データなし" : Number(obs.temp).toFixed(1)];
  }
  if (contentId === "amedas_precip") {
    const hour = obs.precipitation1h;
    const day = obs.precipitation24h;
    return [
      hour == null ? "—" : Number(hour).toFixed(1),
      day == null ? "—" : Number(day).toFixed(1)
    ];
  }
  const wind = windDirectionInfo(obs.windDirection);
  return [
    wind.calm ? "静穏" : (wind.label || "—"),
    obs.wind == null ? "—" : Number(obs.wind).toFixed(1)
  ];
}

function nationLegend(contentId) {
  if (contentId === "amedas_precip") {
    return `<aside class="nation-legend"><em>降水量</em><span>1時間</span><span>24時間</span></aside>`;
  }
  if (contentId === "amedas_wind") {
    return `<aside class="nation-legend"><em>風</em><span>風向</span><span>風速</span></aside>`;
  }
  return "";
}

function applyNationCards(els, data, contentId, selectedId) {
  if (!els.nationCards) return;
  els.nationCards.hidden = false;
  const rows = data.stations || [];
  const cards = NATIONAL_CITIES.map((city) => {
    const point = nationalCityPoint(city, contentId);
    const row = rows.find((item) => item.station.id === point?.id)
      || rows.find((item) => item.station.prefecture === city.prefecture);
    const selected = row?.station.id === selectedId;
    const wind = row ? windDirectionInfo(row.obs?.windDirection) : null;
    const lines = cardLines(contentId, row)
      .map((line) => `<strong class="nation-card-value">${line}</strong>`)
      .join("");
    const arrow = contentId === "amedas_wind" && wind && !wind.calm && wind.toDeg != null
      ? `<span class="nation-card-arrow">${arrowSvg(wind.toDeg)}</span>`
      : "";
    const body = contentId === "amedas_wind"
      ? `<div class="nation-card-wind">${arrow}<div class="nation-card-wind-vals">${lines}</div></div>`
      : lines;
    return `<div class="nation-card ${selected ? "is-selected" : ""} ${contentId === "amedas_wind" ? "is-wind" : ""}" style="left:${city.x}%;top:${city.y}%;">
      <span class="nation-card-name">${city.name}</span>
      ${body}
    </div>`;
  }).join("");
  els.nationCards.innerHTML = `${cards}<div class="okinawa-inset" aria-hidden="true"><i></i></div>${nationLegend(contentId)}`;
}

function uniquePoints(list) {
  const seen = new Set();
  return list.filter((item) => {
    if (!item?.id || seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

export async function mountSignage(root, options = {}) {
  const prefecture = getPrefecture(options.prefecture);
  const content = getContent(options.content);
  const published = options.settings || settingsForSignage(prefecture.slug, content.id);
  let point = options.point || null;
  if (!point && options.cityId && !isJapan(prefecture.slug)) {
    const muni = getMunicipality(options.cityId);
    if (muni?.prefecture === prefecture.slug) {
      point = placePointForMunicipality(muni, content.id);
    }
  }
  point = point
    || getPoint(options.pointId || published.pointId, prefecture.slug, content.id)
    || defaultPoint(prefecture.slug, content.id);
  if (point && options.cityId && !point.placeName && !isJapan(prefecture.slug)) {
    const muni = getMunicipality(options.cityId);
    if (muni?.prefecture === prefecture.slug) {
      point = { ...point, placeName: muni.name, municipalityId: muni.id };
    }
  }
  const common = published.common || {};
  const contentSettings = published.content || published.contents?.[content.id] || {};
  const design = designSize(common.resolution);
  const els = collectEls(root);
  const national = isJapan(prefecture.slug);

  els.screen.dataset.prefecture = prefecture.slug;
  els.screen.dataset.content = content.id;
  els.screen.classList.toggle("is-national", national);
  const compact = isCompactResolution(common.resolution);
  els.screen.classList.toggle("is-compact", compact);
  els.screen.classList.toggle("is-portrait", compact);
  els.screen.style.width = `${design.width}px`;
  els.screen.style.height = `${design.height}px`;
  els.title.textContent = `${prefecture.name}｜${content.name}`;
  els.stamp.textContent = "データ取得中";
  els.point.textContent = pointCaption(national, point);
  els.attr.textContent = MAP_ATTRIBUTION;
  const placeLabel = point?.placeName || point?.prefName || point?.name || "";
  els.panel.innerHTML = `
    <div class="panel-kicker">${content.name}</div>
    <div class="panel-area">${prefecture.name}${placeLabel ? `／${placeLabel}` : ""}</div>
    <p class="wx-hint">${content.description}</p>
    <div class="time-grid"><div><span class="k">対象地域</span><strong>${regionOf(prefecture.slug).name} ${prefecture.name}</strong></div></div>
  `;
  applyDesignTokens(els.screen, { common, content: contentSettings });
  applyVisibility(els, common);
  const cleanups = [];
  const fitTo = () => {
    if (options.fit === false) return;
    const host = options.fitHost || els.root;
    const bounds = host && host !== document.body ? measureVisibleBox(host) : null;
    fitFixedScreen(els.screen, design.width || FIXED_DESIGN.width, design.height || FIXED_DESIGN.height, bounds);
  };
  fitTo();
  if (options.fitHost) {
    const ro = new ResizeObserver(fitTo);
    ro.observe(options.fitHost);
    cleanups.push(() => ro.disconnect());
  }

  const cityPoints = national ? nationalCityPoints(content.id) : [];
  const tableSet = tableStations(prefecture.slug, point, content.id, national ? 47 : 28);
  const nearby = national ? uniquePoints([...tableSet.points, ...cityPoints]) : tableSet.points;
  const cycleList = national ? cityPoints : nearby;
  let latest = null;
  let mapApi = null;
  let focusIndex = Math.max(0, cycleList.findIndex((item) => item.id === point.id));
  const render = RENDERERS[content.id] || renderTemperature;

  async function ensureMap() {
    if (mapApi || !els.mapCanvas) return mapApi;
    mapApi = await createMap(els.mapCanvas, {
      prefecture,
      point,
      interactive: false,
      mapMode: common.mapMode || "prefecture"
    });
    return mapApi;
  }

  function paint(animate) {
    if (!latest) return;
    const focusPoint = cycleList[focusIndex] || cycleList[0];
    const row = (latest.stations || []).find((item) => item.station.id === focusPoint?.id) || latest.stations?.[0];
    if (!row) return;
    focusBundle(latest, row.station.id);
    const labeled = withPlaceLabel(
      { ...row.station, prefName: focusPoint?.prefName || row.station.prefName },
      point
    );
    if (latest.selected) latest.selected.station = labeled;
    els.point.textContent = pointCaption(national, labeled);
    if (animate) {
      els.panel.classList.remove("is-swap");
      void els.panel.offsetWidth;
      els.panel.classList.add("is-swap");
    }
    render({ prefecture, content, point: labeled, common, contentSettings, els }, latest);
    if (mapApi) {
      if (national) {
        const focus = getPrefecture(row.station.prefecture || row.station.prefSlug);
        mapApi.setFocusPref(focus.id);
        const cityIds = new Set(cityPoints.map((item) => item.id));
        mapApi.setStations(
          mapMarkerRows(content.id, latest, { national })
            .filter((item) => cityIds.has(item.station.id))
            .map((item) => ({ ...item, label: "", showName: false }))
        );
        applyNationCards(els, latest, content.id, row.station.id);
        if (els.okinawaDock) els.okinawaDock.hidden = true;
      } else {
        if (els.nationCards) els.nationCards.hidden = true;
        mapApi.setStations(mapStationsFor(content.id, latest, national), {
          showLabels: common.showMapLabels !== false
        });
      }
    }
    restartCycleBar(els);
  }

  async function refresh() {
    let data;
    try {
      data = await fetchAmedasBundle({
        prefecture: prefecture.slug,
        contentId: content.id,
        point,
        nearby
      });
    } catch {
      data = {
        ok: false,
        fromCache: false,
        reportAt: null,
        fetchedAt: new Date(),
        selected: { station: point, obs: {}, missing: true, wind: windDirectionInfo(null) },
        stations: nearby.map((station) => ({ station, obs: {}, selected: station.id === point.id })),
        message: "データ取得に失敗しました"
      };
    }
    latest = data;
    if (cycleList.length) {
      focusIndex = Math.min(Math.max(0, focusIndex), cycleList.length - 1);
    }
    try {
      await ensureMap();
      mapApi?.invalidate?.();
      paint(false);
    } catch {
      els.panel.insertAdjacentHTML("beforeend", `<div class="data-error">表示処理で問題が起きました</div>`);
    }
    applyStamp(els, latest);
    els.screen.dataset.ready = latest.ok || latest.fromCache ? "1" : "0";
    return latest;
  }

  const data = await refresh();

  if (!options.hold) {
    const cycleTimer = window.setInterval(() => {
      if (document.hidden || !cycleList.length) return;
      focusIndex = (focusIndex + 1) % cycleList.length;
      paint(true);
    }, CYCLE_MS);
    cleanups.push(() => window.clearInterval(cycleTimer));
  }

  const onVisible = () => {
    if (!document.hidden) restartCycleBar(els);
  };
  document.addEventListener("visibilitychange", onVisible);
  cleanups.push(() => document.removeEventListener("visibilitychange", onVisible));

  return {
    prefecture,
    content,
    point,
    map: mapApi,
    els,
    data,
    refresh,
    destroy() {
      try { mapApi?.destroy?.(); } catch { /* ignore */ }
      cleanups.forEach((fn) => {
        try { fn(); } catch { /* ignore */ }
      });
    }
  };
}

export function bindAutoFit(screen, resolution = "1920x1080") {
  const size = designSize(resolution);
  const onResize = () => fitFixedScreen(screen, size.width, size.height);
  window.addEventListener("resize", onResize);
  onResize();
  return () => window.removeEventListener("resize", onResize);
}

export function refreshDelayFor(common = {}) {
  return nextAmedasRefreshDelay(common.refreshMinutes);
}
