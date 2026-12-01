import { getPrefecture, PREFECTURES, prefecturesByRegion } from "./data/prefectures.js";
import { comboKey, defaultPoint, getPoint, pointsForPrefecture } from "./data/observation-points.js";
import {
  comboStatus,
  DRAFT_KEY,
  loadDraft,
  persistPublishedFile,
  publishCombo,
  publishDraft,
  saveDraft,
  signageUrl
} from "./store.js";

const $ = (id) => document.getElementById(id);
const ADMIN_PREF_KEY = "rain-radar-last-pref";
const INDEX_BASE = `${location.origin}${location.pathname.replace(/admin\.html.*$/, "index.html")}`;

function readLastPref() {
  try { return localStorage.getItem(ADMIN_PREF_KEY) || ""; } catch { return ""; }
}

function rememberSelection(slug) {
  try { localStorage.setItem(ADMIN_PREF_KEY, slug); } catch { /* ignore */ }
}

const state = {
  store: loadDraft(),
  prefecture: getPrefecture(
    new URLSearchParams(location.search).get("prefecture") || readLastPref() || "japan"
  ).slug,
  content: "rain",
  preview: null
};

function fitPreviewFrame() {
  const host = document.querySelector(".admin-preview");
  const frame = $("preview-frame");
  if (!host || !frame) return;
  const scale = Math.min(host.clientWidth / 1920, host.clientHeight / 1080);
  const ox = (host.clientWidth - 1920 * scale) / 2;
  const oy = (host.clientHeight - 1080 * scale) / 2;
  frame.style.transform = `translate(${ox}px, ${oy}px) scale(${scale})`;
}

function fillSelect(el, items, getValue, getLabel, selected) {
  el.innerHTML = items.map((item) => {
    const value = getValue(item);
    return `<option value="${value}" ${value === selected ? "selected" : ""}>${getLabel(item)}</option>`;
  }).join("");
}

function currentPointId() {
  const key = comboKey(state.prefecture, state.content);
  return state.store.points[key] || defaultPoint(state.prefecture)?.id;
}

function setPointId(id) {
  state.store.points[comboKey(state.prefecture, state.content)] = id;
}

function syncBrowserUrl() {
  const params = new URLSearchParams();
  params.set("prefecture", state.prefecture);
  const next = `${location.pathname}?${params.toString()}`;
  if (`${location.pathname}${location.search}` !== next) {
    history.replaceState(null, "", next);
  }
}

/** 本番公開URLは従来どおり prefecture + content のみ（凍結） */
function publicHref(pref = state.prefecture, content = state.content) {
  return signageUrl(pref, content, INDEX_BASE);
}

function syncCommonInputs() {
  const c = state.store.common;
  $("title-size").value = c.titleSize;
  $("title-x").value = c.titleX;
  $("title-y").value = c.titleY;
  $("map-scale").value = c.mapScale;
  $("map-x").value = c.mapX;
  $("map-y").value = c.mapY;
  $("font-size").value = c.fontSize;
  $("panel-x").value = c.panelX;
  $("panel-y").value = c.panelY;
  $("padding").value = c.padding;
  $("show-stamp").checked = c.showStamp !== false;
  $("show-point").checked = c.showPoint !== false;
  $("show-legend").checked = c.showLegend !== false;
  $("show-clock").checked = c.showClock !== false;
  $("show-panel").checked = c.showPanel !== false;
  $("show-attr").checked = c.showAttribution !== false;
}

function readCommonInputs() {
  const c = state.store.common;
  c.titleSize = Number($("title-size").value);
  c.titleX = Number($("title-x").value);
  c.titleY = Number($("title-y").value);
  c.mapScale = Number($("map-scale").value);
  c.mapX = Number($("map-x").value);
  c.mapY = Number($("map-y").value);
  c.fontSize = Number($("font-size").value);
  c.panelX = Number($("panel-x").value);
  c.panelY = Number($("panel-y").value);
  c.padding = Number($("padding").value);
  c.showStamp = $("show-stamp").checked;
  c.showPoint = $("show-point").checked;
  c.showLegend = $("show-legend").checked;
  c.showClock = $("show-clock").checked;
  c.showPanel = $("show-panel").checked;
  c.showAttribution = $("show-attr").checked;
}

function syncContentInputs() {
  const s = state.store.contents.rain;
  $("show-temps").checked = s.showTemps !== false;
  $("rain-play").value = s.playMs;
  $("future-min").value = s.futureMinutes;
}

function readContentInputs() {
  const s = state.store.contents.rain;
  s.showTemps = $("show-temps").checked;
  s.playMs = Number($("rain-play").value);
  s.futureMinutes = Number($("future-min").value);
}

function statusLabel() {
  const status = comboStatus(state.store, state.prefecture, state.content);
  $("combo-status").textContent = status === "published" ? "公開済み" : "下書き";
  $("combo-status").dataset.status = status;
}

function renderPreview() {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(state.store));
  } catch {
    /* ignore */
  }
  const frame = $("preview-frame");
  const url = new URL("index.html", location.href);
  url.searchParams.set("prefecture", state.prefecture);
  url.searchParams.set("content", state.content);
  url.searchParams.set("point", currentPointId() || "");
  url.searchParams.set("preview", "1");
  const href = url.href;
  if (frame.dataset.href === href && frame.contentWindow) {
    pushPreviewDesign();
    return;
  }
  frame.dataset.href = href;
  frame.src = href;
  requestAnimationFrame(fitPreviewFrame);
}

function pushPreviewDesign() {
  const frame = $("preview-frame");
  try {
    frame.contentWindow?.postMessage({
      type: "rain-preview-design",
      common: state.store.common
    }, location.origin);
  } catch {
    /* ignore */
  }
}

function fillPoints() {
  const points = pointsForPrefecture(state.prefecture);
  fillSelect($("point-select"), points, (p) => p.id, (p) => p.name, currentPointId());
  if (!points.some((p) => p.id === currentPointId()) && points[0]) {
    setPointId(points[0].id);
    $("point-select").value = points[0].id;
  }
}

function renderPublicUrl() {
  $("public-url").textContent = publicHref();
}

function renderCrumb() {
  const pref = getPrefecture(state.prefecture);
  const point = getPoint(currentPointId(), state.prefecture);
  const placeName = point?.name || "";
  $("area-crumb").innerHTML = `
    <button type="button" class="crumb-chip" data-pref="japan">全国</button>
    <span class="crumb-sep">/</span>
    <button type="button" class="crumb-chip is-active" data-pref="${pref.slug}">${pref.name}</button>
    ${placeName ? `<span class="crumb-sep">/</span><span class="crumb-place">${placeName}</span>` : ""}
  `;
}

function renderAreaBoard() {
  const groups = prefecturesByRegion();
  $("area-board").innerHTML = groups.map((group) => `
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
  const points = pointsForPrefecture(state.prefecture);
  const selected = currentPointId();
  if (!points.length) {
    $("place-board").innerHTML = `<span class="place-empty">観測地点がありません</span>`;
    return;
  }
  $("place-board").innerHTML = points.map((point) => `
    <button type="button"
      class="place-link${point.id === selected ? " is-active" : ""}"
      data-point="${point.id}">${point.name}</button>
  `).join("");
}

function renderAreaUi() {
  fillSelect($("pref-select"), PREFECTURES, (p) => p.slug, (p) => p.name, state.prefecture);
  fillPoints();
  renderAreaBoard();
  renderPlaceBoard();
  renderCrumb();
  renderPublicUrl();
  rememberSelection(state.prefecture);
  syncBrowserUrl();
  statusLabel();
}

function selectPrefecture(slug) {
  state.prefecture = getPrefecture(slug).slug;
  fillPoints();
  renderAreaUi();
  renderPreview();
}

function selectPoint(id) {
  setPointId(id);
  $("point-select").value = id;
  renderPlaceBoard();
  renderCrumb();
  renderPublicUrl();
  renderPreview();
}

function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.hidden = false;
  window.clearTimeout(toast._t);
  toast._t = window.setTimeout(() => { el.hidden = true; }, 2400);
}

function bind() {
  renderAreaUi();
  syncCommonInputs();
  syncContentInputs();

  $("pref-select").addEventListener("change", () => {
    selectPrefecture($("pref-select").value);
  });
  $("point-select").addEventListener("change", () => {
    selectPoint($("point-select").value);
  });

  $("area-board").addEventListener("click", (event) => {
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
      pushPreviewDesign();
    });
    if (el.tagName === "INPUT" && el.type === "number") {
      el.addEventListener("change", () => {
        readContentInputs();
        renderPreview();
      });
    }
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
    toast("全件を公開設定に反映しました");
  });
  $("btn-open").addEventListener("click", () => {
    window.open(publicHref(), "_blank");
  });
}

bind();
renderPreview();
window.addEventListener("resize", fitPreviewFrame);
$("preview-frame").addEventListener("load", () => {
  fitPreviewFrame();
  pushPreviewDesign();
});
