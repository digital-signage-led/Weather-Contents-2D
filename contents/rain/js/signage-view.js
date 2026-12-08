import { renderRainCombined, staticPanelHtml } from "./contents/rain-combined.js";
import { intensityLegend } from "./contents/shared-ui.js";
import { getContent } from "./data/contents.js";
import { defaultPoint, getPoint } from "./data/observation-points.js";
import { getPrefecture } from "./data/prefectures.js";
import { createMap, MAP_ATTRIBUTION } from "./map/map-engine.js?v=20261208d";
import { formatStamp, nextForecastRefreshDelay } from "./services/jma-common.js";
import { settingsForSignage } from "./store.js";
import { applyDesignTokens, fitFixedScreen, measureVisibleBox, sharpFrame, FIXED_DESIGN } from "./viewport.js?v=20261202m";

const RENDERERS = {
  rain: renderRainCombined,
  rain_forecast: renderRainCombined,
  rain_radar: renderRainCombined,
  future_rain: renderRainCombined,
  precipitation_nowcast: renderRainCombined
};

function screenHtml() {
  return `
    <article class="led-screen" data-ready="0">
      <header class="led-header">
        <div class="led-title-bar">
          <h1 class="led-title"></h1>
        </div>
        <div class="led-sub-bar">
          <div class="led-stamp"></div>
          <div class="led-point"></div>
        </div>
      </header>
      <div class="led-body">
        <div class="map-stage">
          <div class="map-canvas"></div>
          <div class="map-legend"><div class="legend">${intensityLegend()}</div></div>
          <div class="map-timebar">
            <div class="time-bar-now">
              <strong data-frame-clock>--</strong>
              <span data-kind>（現在）</span>
            </div>
            <div class="time-bar-main">
              <div class="time-bar-track">
                <i data-timebar-fill></i>
                <b data-timebar-knob></b>
              </div>
              <div class="time-bar-axis">
                <span data-timebar-start>--</span>
                <span data-timebar-end>--</span>
              </div>
            </div>
          </div>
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
    timebar: screen.querySelector(".map-timebar"),
    attr: screen.querySelector(".map-attribution")
  };
}

export function applyVisibility(els, common) {
  const detail = els.screen.dataset.resolution !== "728x620";
  els.stamp.hidden = common.showStamp === false;
  els.point.hidden = common.showPoint === false;
  els.panel.hidden = !detail || common.showPanel === false;
  els.attr.hidden = common.showAttribution === false;
  els.screen.classList.toggle("is-panel-off", !detail || common.showPanel === false);
  els.screen.classList.toggle("is-legend-off", common.showLegend === false);
  els.screen.classList.toggle("is-clock-off", common.showClock === false);
}

export async function mountSignage(root, options = {}) {
  const prefecture = getPrefecture(options.prefecture);
  const content = getContent(options.content);
  const published = options.settings || settingsForSignage(prefecture.slug, content.id);
  const point = defaultPoint(prefecture.slug) || getPoint(options.pointId || published.pointId, prefecture.slug);
  const common = published.common || {};
  const contentSettings = published.content || published.contents?.[content.id] || {};
  const cleanups = [];
  const reuseScreen = !!root.querySelector(".led-screen");
  const quiet = !!options.quiet && reuseScreen;
  const els = reuseScreen ? {
    root,
    screen: root.querySelector(".led-screen"),
    title: root.querySelector(".led-title"),
    stamp: root.querySelector(".led-stamp"),
    point: root.querySelector(".led-point"),
    panel: root.querySelector(".info-panel"),
    mapCanvas: root.querySelector(".map-canvas"),
    timebar: root.querySelector(".map-timebar"),
    attr: root.querySelector(".map-attribution")
  } : buildScreen(root);

  const design = options.design || { width: 1920, height: 1080, compact: false };
  els.screen.dataset.prefecture = prefecture.slug;
  els.screen.dataset.content = content.id;
  els.screen.dataset.resolution = design.compact ? "728x620" : "1920x1080";
  els.screen.classList.toggle("is-compact", !!design.compact);
  els.screen.classList.toggle("is-portrait", !!design.compact);
  const applySharpLayout = () => {
    if (!design.compact) return false;
    const fitted = sharpFrame(design, window.innerWidth || design.width, window.innerHeight || design.height);
    els.screen.style.setProperty("--layout-scale", String(fitted.scale));
    els.screen.style.width = `${fitted.width}px`;
    els.screen.style.height = `${fitted.height}px`;
    return true;
  };
  if (!applySharpLayout()) {
    els.screen.style.width = `${design.width}px`;
    els.screen.style.height = `${design.height}px`;
  }
  els.title.textContent = `${prefecture.name}｜${content.name}`;
  if (!quiet) {
    els.point.textContent = prefecture.national ? "" : (point ? `県庁所在地 ${point.name}` : "");
    els.attr.textContent = MAP_ATTRIBUTION;
    if (!els.panel.querySelector(".time-one")) {
      els.panel.innerHTML = staticPanelHtml(prefecture, point);
    }
    applyDesignTokens(els.screen, { common });
    applyVisibility(els, common);
  }
  if (prefecture.national) els.point.hidden = true;
  let map = options.map || null;
  const fitTo = () => {
    if (applySharpLayout()) {
      map?.invalidate();
      return;
    }
    if (options.fit === false) return;
    const host = options.fitHost || els.root;
    const bounds = host && host !== document.body ? measureVisibleBox(host) : null;
    fitFixedScreen(els.screen, FIXED_DESIGN.width, FIXED_DESIGN.height, bounds);
    els.screen.style.maxWidth = "none";
    map?.invalidate();
  };
  fitTo();
  if (options.fitHost) {
    const ro = new ResizeObserver(fitTo);
    ro.observe(options.fitHost);
    cleanups.push(() => ro.disconnect());
  }
  window.addEventListener("resize", fitTo);
  cleanups.push(() => window.removeEventListener("resize", fitTo));

  const ctx = {
    prefecture,
    content,
    point,
    common,
    contentSettings,
    map,
    els,
    quiet,
    player: options.player || null,
    addCleanup(fn) { cleanups.push(fn); }
  };

  const render = RENDERERS[content.id] || renderRainCombined;

  let refreshNow = null;
  ctx.onPlayLoopsDone = () => {
    refreshNow?.();
  };

  const applyData = async (isQuiet, cacheOnly = false) => {
    ctx.quiet = isQuiet;
    ctx.cacheOnly = cacheOnly;
    ctx.map = map;
    const data = await render(ctx);
    const dataAt = data?.dataUpdatedAt || data?.reportAt || null;
    if (data?.ok) {
      els.stamp.textContent = dataAt
        ? `${formatStamp(dataAt)}更新`
        : els.stamp.textContent;
    }
    return data;
  };

  const mapPromise = map
    ? Promise.resolve(map)
    : createMap(els.mapCanvas, {
      prefecture,
      point,
      interactive: !!options.interactive
    });
  const cachePromise = applyData(true, true);
  map = await mapPromise;
  ctx.map = map;
  if (!quiet) fitTo();
  const cached = await cachePromise;
  ctx.player?.replay?.();
  const api = {
    prefecture,
    content,
    point,
    map,
    els,
    data: cached,
    player: ctx.player || null,
    async refresh() {
      if (ctx.player && !ctx.player.loopsFinished()) return api;
      api.data = await applyData(true);
      api.player = ctx.player || api.player;
      return api;
    },
    destroy() {
      cleanups.forEach((fn) => {
        try { fn(); } catch { /* ignore */ }
      });
    }
  };
  refreshNow = () => {
    api.refresh();
  };
  applyData(true, false).then((live) => {
    if (!live?.ok) return;
    api.data = live;
    api.player = ctx.player || api.player;
  });
  return api;
}

export function bindAutoFit(screen) {
  const onResize = () => fitFixedScreen(screen, FIXED_DESIGN.width, FIXED_DESIGN.height);
  window.addEventListener("resize", onResize);
  onResize();
  return () => window.removeEventListener("resize", onResize);
}

export function refreshDelayFor(contentId) {
  if (contentId === "rain" || contentId === "rain_forecast") {
    return Math.min(60 * 1000, nextForecastRefreshDelay());
  }
  return 60 * 1000;
}
