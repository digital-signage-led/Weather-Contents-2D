import { CONTENTS, getContent } from "./data/contents.js";
import { comboKey, defaultPoint, getPoint, pointsForPrefecture } from "./data/observation-points.js";
import {
  defaultMunicipality,
  getMunicipality,
  municipalitiesByGojuon,
  municipalitiesForPrefecture,
  municipalityForStation,
  placePointForMunicipality
} from "./data/places.js";
import { getPrefecture, prefecturesByRegion, SIGNAGE_AREAS } from "./data/prefectures.js";
import { mountSignage } from "./signage-view.js";
import {
  comboStatus,
  hydratePublished,
  loadDraft,
  persistPublishedFile,
  publishCombo,
  publishDraft,
  saveDraft,
  signageUrl
} from "./store.js";
import { applyDesignTokens } from "./viewport.js";

const $ = (id) => document.getElementById(id);

const INDEX_BASE = `${location.origin}${location.pathname.replace(/admin\.html.*$/, "index.html")}`;

const state = {
  store: null,
  prefecture: "toyama",
  content: "amedas_temp",
  cityId: "",
  preview: null
};

function fillSelect(el, items, getValue, getLabel, selected) {
  el.innerHTML = items.map((item) => {
    const value = getValue(item);
    return `<option value="${value}" ${value === selected ? "selected" : ""}>${getLabel(item)}</option>`;
  }).join("");
}

function currentPointId() {
  const key = comboKey(state.prefecture, state.content);
  return state.store.points[key] || defaultPoint(state.prefecture, state.content)?.id;
}

function setPointId(id) {
  state.store.points[comboKey(state.prefecture, state.content)] = id;
}

function currentCity() {
  if (state.prefecture === "japan") return null;
  if (state.cityId) {
    const hit = getMunicipality(state.cityId);
    if (hit && hit.prefecture === state.prefecture) return hit;
  }
  return municipalityForStation(state.prefecture, currentPointId())
    || defaultMunicipality(state.prefecture);
}

function ensureCitySelection() {
  if (state.prefecture === "japan") {
    state.cityId = "";
    return;
  }
  const city = currentCity();
  state.cityId = city?.id || "";
  if (city?.stationId) setPointId(city.stationId);
}

function readUrlState() {
  const params = new URLSearchParams(location.search);
  const pref = getPrefecture(params.get("prefecture") || params.get("pref") || state.prefecture);
  const content = getContent(params.get("content") || state.content);
  state.prefecture = pref.slug;
  state.content = content.id;
  const point = params.get("point");
  if (point) setPointId(point);
  const city = params.get("city");
  if (city && getMunicipality(city)?.prefecture === state.prefecture) {
    state.cityId = city;
    const muni = getMunicipality(city);
    if (muni?.stationId) setPointId(muni.stationId);
  } else {
    ensureCitySelection();
  }
}

function syncBrowserUrl() {
  const params = new URLSearchParams();
  params.set("prefecture", state.prefecture);
  params.set("content", state.content);
  const pointId = currentPointId();
  if (pointId) params.set("point", pointId);
  if (state.cityId) params.set("city", state.cityId);
  const next = `${location.pathname}?${params.toString()}`;
  if (`${location.pathname}${location.search}` !== next) {
    history.replaceState(null, "", next);
  }
}

function publicHref(pref = state.prefecture, content = state.content, pointId = currentPointId()) {
  const cityId = pref === state.prefecture ? state.cityId : "";
  return signageUrl(pref, content, INDEX_BASE, pointId, cityId);
}

function syncCommonInputs() {
  const c = state.store.common;
  $("resolution").value = c.resolution || "1920x1080";
  $("background").value = c.background || "sea";
  $("refresh-min").value = c.refreshMinutes || 10;
  $("display-scale").value = c.displayScale ?? 1;
  $("title-size").value = c.titleSize;
  $("title-x").value = c.titleX;
  $("title-y").value = c.titleY;
  $("font-size").value = c.fontSize;
  $("number-size").value = c.numberSize ?? 1;
  $("panel-x").value = c.panelX;
  $("panel-y").value = c.panelY;
  $("padding").value = c.padding;
  $("show-stamp").checked = c.showStamp !== false;
  $("show-point").checked = c.showPoint !== false;
  $("show-clock").checked = c.showClock !== false;
  $("show-panel").checked = c.showPanel !== false;
  $("show-attr").checked = c.showAttribution !== false;
}

function readCommonInputs() {
  const c = state.store.common;
  c.resolution = $("resolution").value;
  c.background = $("background").value;
  c.refreshMinutes = Math.max(10, Number($("refresh-min").value) || 10);
  c.displayScale = Number($("display-scale").value);
  c.titleSize = Number($("title-size").value);
  c.titleX = Number($("title-x").value);
  c.titleY = Number($("title-y").value);
  c.fontSize = Number($("font-size").value);
  c.numberSize = Number($("number-size").value);
  c.panelX = Number($("panel-x").value);
  c.panelY = Number($("panel-y").value);
  c.padding = Number($("padding").value);
  c.showStamp = $("show-stamp").checked;
  c.showPoint = $("show-point").checked;
  c.showClock = $("show-clock").checked;
  c.showPanel = $("show-panel").checked;
  c.showAttribution = $("show-attr").checked;
}

function syncContentInputs() {
  const s = state.store.contents;
  $("temp-x").value = s.amedas_temp.valueX;
  $("temp-y").value = s.amedas_temp.valueY;
  $("temp-size").value = s.amedas_temp.valueSize;
  $("temp-unit").checked = s.amedas_temp.showUnit !== false;
  $("temp-name").checked = s.amedas_temp.showStationName !== false;
  $("rain-x").value = s.amedas_precip.valueX;
  $("rain-y").value = s.amedas_precip.valueY;
  $("rain-size").value = s.amedas_precip.valueSize;
  $("rain-unit").checked = s.amedas_precip.showUnit !== false;
  $("rain-name").checked = s.amedas_precip.showStationName !== false;
  $("dir-x").value = s.amedas_wind.dirX;
  $("dir-y").value = s.amedas_wind.dirY;
  $("speed-x").value = s.amedas_wind.speedX;
  $("speed-y").value = s.amedas_wind.speedY;
  $("arrow-size").value = s.amedas_wind.arrowSize;
  $("speed-size").value = s.amedas_wind.speedSize;
  $("wind-unit").checked = s.amedas_wind.showUnit !== false;
  $("wind-name").checked = s.amedas_wind.showStationName !== false;
  document.querySelectorAll("[data-for-content]").forEach((el) => {
    el.hidden = el.dataset.forContent !== state.content;
  });
}

function readContentInputs() {
  const s = state.store.contents;
  s.amedas_temp.valueX = Number($("temp-x").value);
  s.amedas_temp.valueY = Number($("temp-y").value);
  s.amedas_temp.valueSize = Number($("temp-size").value);
  s.amedas_temp.showUnit = $("temp-unit").checked;
  s.amedas_temp.showStationName = $("temp-name").checked;
  s.amedas_precip.valueX = Number($("rain-x").value);
  s.amedas_precip.valueY = Number($("rain-y").value);
  s.amedas_precip.valueSize = Number($("rain-size").value);
  s.amedas_precip.showUnit = $("rain-unit").checked;
  s.amedas_precip.showStationName = $("rain-name").checked;
  s.amedas_wind.dirX = Number($("dir-x").value);
  s.amedas_wind.dirY = Number($("dir-y").value);
  s.amedas_wind.speedX = Number($("speed-x").value);
  s.amedas_wind.speedY = Number($("speed-y").value);
  s.amedas_wind.arrowSize = Number($("arrow-size").value);
  s.amedas_wind.speedSize = Number($("speed-size").value);
  s.amedas_wind.showUnit = $("wind-unit").checked;
  s.amedas_wind.showStationName = $("wind-name").checked;
}

function statusLabel() {
  const status = comboStatus(state.store, state.prefecture, state.content);
  $("combo-status").textContent = status === "published" ? "公開済み" : "下書き";
  $("combo-status").dataset.status = status;
}

function applyLivePreview() {
  if (!state.preview?.els?.screen) return;
  const common = state.store.common;
  applyDesignTokens(state.preview.els.screen, {
    common,
    content: state.store.contents[state.content]
  });
  state.preview.els.stamp.hidden = common.showStamp === false;
  state.preview.els.point.hidden = common.showPoint === false;
  state.preview.els.panel.hidden = common.showPanel === false;
  state.preview.els.attr.hidden = common.showAttribution === false;
  state.preview.els.screen.classList.toggle("is-panel-off", common.showPanel === false);
  state.preview.els.screen.classList.toggle("is-clock-off", common.showClock === false);
}

async function renderPreview() {
  const host = $("preview-host");
  if (state.preview) {
    state.preview.destroy();
    if (state.preview.map) {
      try { state.preview.map.destroy(); } catch { /* ignore */ }
    }
  }
  host.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.className = "preview-scale";
  host.appendChild(wrap);
  const city = currentCity();
  const placePoint = placePointForMunicipality(city, state.content);
  state.preview = await mountSignage(wrap, {
    prefecture: state.prefecture,
    content: state.content,
    pointId: placePoint?.id || currentPointId(),
    cityId: city?.id || "",
    point: placePoint || undefined,
    settings: {
      common: state.store.common,
      content: state.store.contents[state.content],
      pointId: placePoint?.id || currentPointId()
    },
    fit: true,
    fitHost: host
  });
}

function fillPoints() {
  if (state.prefecture === "japan") {
    const points = pointsForPrefecture("japan", state.content);
    fillSelect($("point-select"), points, (p) => p.id, (p) => `${p.prefName || p.name}`, currentPointId());
    return;
  }
  const cities = municipalitiesForPrefecture(state.prefecture);
  ensureCitySelection();
  fillSelect(
    $("point-select"),
    cities,
    (p) => p.id,
    (p) => p.name,
    state.cityId || cities[0]?.id
  );
  if (state.cityId) $("point-select").value = state.cityId;
}

function renderPublicUrl() {
  $("public-url").textContent = publicHref();
}

function renderCrumb() {
  const pref = getPrefecture(state.prefecture);
  const content = getContent(state.content);
  const city = currentCity();
  const placeName = city?.name || (state.prefecture === "japan" ? "" : (getPoint(currentPointId(), state.prefecture, state.content)?.name || ""));
  $("area-crumb").innerHTML = `
    <span class="crumb-place">${content.name}</span>
    <span class="crumb-sep">/</span>
    <button type="button" class="crumb-chip" data-pref="japan">全国</button>
    <span class="crumb-sep">/</span>
    <button type="button" class="crumb-chip is-active" data-pref="${pref.slug}">${pref.name}</button>
    ${placeName ? `<span class="crumb-sep">/</span><span class="crumb-place">${placeName}</span>` : ""}
  `;
}

function renderAreaBoard() {
  const contentRow = `
    <div class="area-row is-content">
      <div class="area-region">コンテンツ</div>
      <div class="area-links">
        ${CONTENTS.map((item) => `
          <button type="button"
            class="area-link content-link${item.id === state.content ? " is-active" : ""}"
            data-content="${item.id}">${item.name}</button>
        `).join("")}
      </div>
    </div>
  `;
  const groups = prefecturesByRegion();
  $("area-board").innerHTML = contentRow + groups.map((group) => `
    <div class="area-row">
      <div class="area-region">${group.name}</div>
      <div class="area-links">
        ${group.areas.map((area) => `
          <button type="button"
            class="area-link${area.slug === state.prefecture ? " is-active" : ""}"
            data-pref="${area.slug}">${area.name}</button>
        `).join("")}
      </div>
    </div>
  `).join("");
}

function renderPlaceBoard() {
  if (state.prefecture === "japan") {
    const points = pointsForPrefecture("japan", state.content);
    const selected = currentPointId();
    $("place-board").innerHTML = points.map((point) => `
      <button type="button"
        class="place-link${point.id === selected ? " is-active" : ""}"
        data-point="${point.id}">${point.prefName || point.name}</button>
    `).join("");
    return;
  }
  const groups = municipalitiesByGojuon(state.prefecture);
  const selected = state.cityId || currentCity()?.id;
  if (!groups.length) {
    $("place-board").innerHTML = `<span class="place-empty">市町村がありません</span>`;
    return;
  }
  $("place-board").innerHTML = groups.map((group) => `
    <div class="place-row">
      <div class="place-gojuon">[${group.key}行]</div>
      <div class="place-links">
        ${group.items.map((city) => `
          <button type="button"
            class="place-link${city.id === selected ? " is-active" : ""}"
            data-city="${city.id}">${city.name}</button>
        `).join("")}
      </div>
    </div>
  `).join("");
}

function renderAreaUi() {
  fillSelect($("pref-select"), SIGNAGE_AREAS, (p) => p.slug, (p) => p.name, state.prefecture);
  $("content-select").value = state.content;
  fillPoints();
  renderAreaBoard();
  renderPlaceBoard();
  renderCrumb();
  renderPublicUrl();
  syncBrowserUrl();
  statusLabel();
}

async function selectPrefecture(slug) {
  state.prefecture = getPrefecture(slug).slug;
  state.cityId = "";
  ensureCitySelection();
  fillPoints();
  renderAreaUi();
  await renderPreview();
}

async function selectPoint(id) {
  setPointId(id);
  state.cityId = municipalityForStation(state.prefecture, id)?.id || state.cityId;
  $("point-select").value = state.cityId || id;
  renderPlaceBoard();
  renderCrumb();
  renderPublicUrl();
  syncBrowserUrl();
  await renderPreview();
}

async function selectCity(id) {
  const city = getMunicipality(id);
  if (!city) return;
  state.cityId = city.id;
  if (city.stationId) setPointId(city.stationId);
  $("point-select").value = city.id;
  renderPlaceBoard();
  renderCrumb();
  renderPublicUrl();
  syncBrowserUrl();
  await renderPreview();
}

async function selectContent(id) {
  state.content = getContent(id).id;
  fillPoints();
  syncContentInputs();
  renderAreaUi();
  await renderPreview();
}

function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.hidden = false;
  window.clearTimeout(toast._t);
  toast._t = window.setTimeout(() => { el.hidden = true; }, 2400);
}

function bind() {
  fillSelect($("content-select"), CONTENTS, (c) => c.id, (c) => c.name, state.content);
  renderAreaUi();
  syncCommonInputs();
  syncContentInputs();

  $("pref-select").addEventListener("change", () => {
    selectPrefecture($("pref-select").value);
  });
  $("content-select").addEventListener("change", () => {
    selectContent($("content-select").value);
  });
  $("point-select").addEventListener("change", () => {
    const value = $("point-select").value;
    if (state.prefecture === "japan") selectPoint(value);
    else selectCity(value);
  });

  $("area-board").addEventListener("click", (event) => {
    const contentBtn = event.target.closest("[data-content]");
    if (contentBtn) {
      selectContent(contentBtn.dataset.content);
      return;
    }
    const btn = event.target.closest("[data-pref]");
    if (!btn) return;
    selectPrefecture(btn.dataset.pref);
  });
  $("area-crumb").addEventListener("click", (event) => {
    const btn = event.target.closest("[data-pref]");
    if (!btn) return;
    selectPrefecture(btn.dataset.pref);
  });
  $("place-board").addEventListener("click", (event) => {
    const cityBtn = event.target.closest("[data-city]");
    if (cityBtn) {
      selectCity(cityBtn.dataset.city);
      return;
    }
    const btn = event.target.closest("[data-point]");
    if (!btn) return;
    selectPoint(btn.dataset.point);
  });
  $("btn-copy-url").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(publicHref());
      toast("公開URLをコピーしました");
    } catch {
      toast("コピーできませんでした");
    }
  });

  document.querySelectorAll("[data-live]").forEach((el) => {
    el.addEventListener("input", () => {
      readCommonInputs();
      readContentInputs();
      applyLivePreview();
    });
    el.addEventListener("change", () => {
      readCommonInputs();
      readContentInputs();
      if (el.id === "resolution" || el.id === "background" || el.id === "temp-unit" || el.id === "rain-unit" || el.id === "wind-unit") {
        renderPreview();
      } else {
        applyLivePreview();
      }
    });
  });

  $("btn-save").addEventListener("click", () => {
    readCommonInputs();
    readContentInputs();
    state.store = saveDraft(state.store);
    statusLabel();
    toast("下書きを保存しました");
  });
  $("btn-publish").addEventListener("click", async () => {
    readCommonInputs();
    readContentInputs();
    const result = publishCombo(state.store, state.prefecture, state.content);
    state.store = result.draft;
    statusLabel();
    renderPublicUrl();
    const persist = await persistPublishedFile(result.published);
    toast(persist.mode === "server" ? "この組み合わせを公開しました" : "公開しました（設定ファイルを保存してください）");
  });
  $("btn-publish-all").addEventListener("click", async () => {
    readCommonInputs();
    readContentInputs();
    state.store = publishDraft(state.store);
    statusLabel();
    await persistPublishedFile(state.store);
    toast("144件を公開設定に反映しました");
  });
  $("btn-open").addEventListener("click", () => {
    window.open(publicHref(), "_blank");
  });
}

await hydratePublished();
state.store = loadDraft();
readUrlState();
bind();
renderPreview();
