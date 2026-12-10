import {
  CATEGORIES,
  WBGT_SITE_BY_PREF,
  WBGT_SITE_LABEL,
  areasByRegion,
  areasFor,
  getCategory,
  getContent,
  resolveArea
} from "./catalog.js?v=20261202k";
import { AMEDAS_PLACES } from "./amedas-places.js";
import { JMA_MUNICIPALITIES } from "./jma-municipalities.js";
import { pointsForPrefecture } from "../contents/rain/js/data/observation-points.js";

const $ = (id) => document.getElementById(id);
const GOJUON_ORDER = ["あ", "か", "さ", "た", "な", "は", "ま", "や", "ら", "わ", "他"];

const RESOLUTION_CATEGORIES = new Set(["amedas", "rain", "snow", "disaster", "kikikuru"]);
const RESOLUTIONS = [
  { id: "1920x1080", label: "1920×1080（横16:9）" },
  { id: "728x620", label: "728×620（横7:6）" }
];

const state = {
  categoryId: "amedas",
  contentId: "amedas_temp",
  areaSlug: "japan",
  placeId: "",
  orient: "landscape",
  resolution: "1920x1080"
};

function supportsResolution(categoryId = currentCategory().id) {
  return RESOLUTION_CATEGORIES.has(categoryId);
}

function normalizeResolution(value) {
  return value === "728x620" || value === "620x728" ? "728x620" : "1920x1080";
}

function currentResolutionLabel() {
  return RESOLUTIONS.find((item) => item.id === state.resolution)?.label || RESOLUTIONS[0].label;
}

function supportsOrient() {
  return currentCategory().id === "weather";
}

function currentCategory() {
  return getCategory(state.categoryId);
}

function currentContent() {
  return getContent(currentCategory(), state.contentId);
}

function currentArea() {
  return resolveArea(currentCategory(), state.contentId, state.areaSlug);
}

function municipalitiesForPref(slug) {
  return JMA_MUNICIPALITIES.filter((item) => item.prefecture === slug);
}

function municipalitiesByGojuon(slug) {
  const list = municipalitiesForPref(slug);
  const groups = new Map(GOJUON_ORDER.map((key) => [key, []]));
  for (const item of list) {
    const key = groups.has(item.gojuon) ? item.gojuon : "他";
    groups.get(key).push(item);
  }
  return GOJUON_ORDER
    .map((key) => ({ key, items: groups.get(key) }))
    .filter((group) => group.items.length);
}

function defaultMunicipality(slug) {
  const list = municipalitiesForPref(slug);
  if (!list.length) return null;
  return list.find((item) => /市$/.test(item.name)) || list[0];
}

function representativeMunicipality(prefSlug) {
  const list = municipalitiesForPref(prefSlug);
  const stations = AMEDAS_PLACES[prefSlug] || [];
  const station = stations.find((item) => item.def) || stations[0];
  if (!station) return defaultMunicipality(prefSlug);
  const exact = list.find((item) => item.name === `${station.name}市` || item.name === `${station.name}区`);
  if (exact) return exact;
  const named = list.find((item) => item.name.startsWith(station.name));
  if (named) return named;
  if (station.name === "東京") {
    const chiyoda = list.find((item) => item.name === "千代田区");
    if (chiyoda) return chiyoda;
  }
  return list.find((item) => item.stationId === station.id) || defaultMunicipality(prefSlug);
}

function japanRepresentativePlaces() {
  return Object.keys(AMEDAS_PLACES).flatMap((pref) => {
    const muni = representativeMunicipality(pref);
    if (!muni) return [];
    return [{
      id: muni.id,
      label: muni.name,
      name: muni.name,
      cityId: muni.id,
      pointId: muni.stationId,
      pref
    }];
  });
}

function showsMunicipalities(category = currentCategory(), area = currentArea()) {
  if (!area || area.national || area.slug === "japan" || area.slug === "national") return false;
  return category.id === "amedas"
    || category.id === "rain"
    || category.id === "snow"
    || category.id === "disaster"
    || category.id === "kikikuru";
}

function municipalityPlaces(slug) {
  return municipalitiesForPref(slug).map((item) => ({
    id: item.id,
    label: item.name,
    name: item.name,
    cityId: item.id,
    pointId: item.stationId
  }));
}

function observationPointForMunicipality(prefSlug, place) {
  if (!place?.name) return null;
  const points = pointsForPrefecture(prefSlug);
  const base = place.name.replace(/[市区町村].*$/, "");
  if (!base) return null;
  return points.find((item) => item.name === base || place.name.startsWith(item.name)) || null;
}

function placesForCurrent() {
  const category = currentCategory();
  const area = currentArea();
  if (category.id === "amedas" && area.slug === "japan") return japanRepresentativePlaces();
  if (showsMunicipalities(category, area)) return municipalityPlaces(area.slug);
  if (category.id === "wbgt") {
    const siteId = WBGT_SITE_BY_PREF[area.slug] || "tokyo";
    return [{
      id: siteId,
      label: `${WBGT_SITE_LABEL[siteId] || siteId}（${siteId}）`,
      name: WBGT_SITE_LABEL[siteId] || siteId
    }];
  }
  return [{
    id: area.slug,
    label: area.name,
    name: area.name
  }];
}

function currentPlace() {
  const places = placesForCurrent();
  return places.find((item) => item.id === state.placeId) || places[0] || null;
}

function ensureArea() {
  const areas = areasFor(currentCategory(), currentContent().id);
  if (!areas.some((item) => item.slug === state.areaSlug)) {
    state.areaSlug = areas[0]?.slug || "tokyo";
  }
}

function preferredPlaceId() {
  const area = currentArea();
  if (!showsMunicipalities()) return "";
  return representativeMunicipality(area.slug)?.id || defaultMunicipality(area.slug)?.id || "";
}

function ensurePlace() {
  const places = placesForCurrent();
  if (!places.some((item) => item.id === state.placeId)) {
    const preferred = preferredPlaceId();
    state.placeId = places.some((item) => item.id === preferred)
      ? preferred
      : (places[0]?.id || "");
  }
}

function pageUrl() {
  return new URL(previewSrc(), location.href).href;
}

function renderCategoryNav() {
  const category = currentCategory();
  $("category-nav").innerHTML = CATEGORIES.map((item) => `
    <button type="button" class="side-link${item.id === category.id ? " is-active" : ""}" data-category="${item.id}">${item.name}</button>
  `).join("");
  $("main-title").textContent = category.name;
}

function renderContentNav() {
  const category = currentCategory();
  const content = currentContent();
  $("content-nav").innerHTML = category.contents.map((item) => `
    <button type="button" class="side-link${item.id === content.id ? " is-active" : ""}" data-content="${item.id}">${item.name}</button>
  `).join("");
}

function renderOrientNav() {
  const block = $("orient-block");
  const show = supportsOrient();
  block.hidden = !show;
  if (!show) {
    state.orient = "landscape";
    return;
  }
  $("orient-nav").innerHTML = `
    <button type="button" class="side-link${state.orient === "landscape" ? " is-active" : ""}" data-orient="landscape">横</button>
    <button type="button" class="side-link${state.orient === "portrait" ? " is-active" : ""}" data-orient="portrait">縦</button>
  `;
}

function renderResolutionNav() {
  const block = $("resolution-block");
  const show = supportsResolution();
  block.hidden = !show;
  if (!show) return;
  $("resolution-nav").innerHTML = RESOLUTIONS.map((item) => `
    <button type="button" class="side-link${item.id === state.resolution ? " is-active" : ""}" data-resolution="${item.id}">${item.label}</button>
  `).join("");
}

function renderSideArea() {
  const category = currentCategory();
  const content = currentContent();
  const area = currentArea();
  const groups = areasByRegion(areasFor(category, content.id));
  $("side-area").innerHTML = groups.map((group) => `
    <div class="area-row">
      <div class="area-region">${group.name}</div>
      <div class="area-links">
        ${group.areas.map((item) => `
          <button type="button" class="area-link${item.slug === area.slug ? " is-active" : ""}" data-area="${item.slug}">${item.name}</button>
        `).join("")}
      </div>
    </div>
  `).join("");
}

function renderPlaceBoard() {
  const category = currentCategory();
  const area = currentArea();
  const selected = currentPlace();
  const placeLabel = $("place-label");

  if (showsMunicipalities(category, area)) {
    if (placeLabel) placeLabel.textContent = "地名（市町村）";
    const groups = municipalitiesByGojuon(area.slug);
    if (!groups.length) {
      $("place-board").innerHTML = `<span class="place-empty">市町村がありません</span>`;
      return;
    }
    $("place-board").innerHTML = groups.map((group) => `
      <div class="place-row">
        <div class="place-gojuon">[${group.key}行]</div>
        <div class="place-links">
          ${group.items.map((city) => `
            <button type="button" class="place-link${city.id === selected?.id ? " is-active" : ""}" data-place="${city.id}">${city.name}</button>
          `).join("")}
        </div>
      </div>
    `).join("");
    return;
  }

  if (placeLabel) {
    placeLabel.textContent = category.id === "amedas" ? "地名（代表市町村）" : "地名";
  }
  const places = placesForCurrent();
  $("place-board").innerHTML = `
    <div class="place-links">
      ${places.map((item) => `
        <button type="button" class="place-link${item.id === selected?.id ? " is-active" : ""}" data-place="${item.id}">${item.label}</button>
      `).join("")}
    </div>
  `;
}

function renderCrumb() {
  const category = currentCategory();
  const content = currentContent();
  const area = currentArea();
  const place = currentPlace();
  const orientChip = supportsOrient()
    ? `<span class="crumb-sep">/</span><span class="crumb-place">${state.orient === "portrait" ? "縦" : "横"}</span>`
    : "";
  const resolutionChip = supportsResolution()
    ? `<span class="crumb-sep">/</span><span class="crumb-place">${currentResolutionLabel()}</span>`
    : "";
  $("area-crumb").innerHTML = `
    <span class="crumb-place">${category.name}</span>
    <span class="crumb-sep">/</span>
    <span class="crumb-place">${content.name}</span>
    <span class="crumb-sep">/</span>
    <span class="crumb-place">${area.name}</span>
    ${orientChip}
    ${resolutionChip}
    <span class="crumb-sep">/</span>
    <span class="crumb-chip is-active">${place?.label || area.name}</span>
  `;
}

function renderNote() {
  const category = currentCategory();
  const content = currentContent();
  const area = currentArea();
  const place = currentPlace();
  const orientLabel = supportsOrient()
    ? `｜${state.orient === "portrait" ? "縦" : "横"}`
    : "";
  const resolutionText = supportsResolution() ? `｜${currentResolutionLabel()}` : "";
  $("place-note").textContent = `${area.name}｜${place?.label || place?.name || ""}｜${content.name}${orientLabel}${resolutionText}`;
  $("jma-label").textContent = category.jma;
}

function renderUrl() {
  const url = pageUrl();
  $("public-url").textContent = url;
  $("public-url").title = url;
}

function previewSrc() {
  const category = currentCategory();
  const content = currentContent();
  const area = currentArea();
  const place = currentPlace();
  const params = new URLSearchParams();
  const title = `${area.name}｜${content.name}`;
  const point = place?.label || place?.name || area.name;
  if (category.id === "weather") {
    params.set("region", area.slug);
    params.set("content", content.id);
    if (state.orient === "portrait") params.set("orient", "portrait");
    params.set("v", "pref590");
  } else if (category.id === "wbgt") {
    params.set("site_id", place?.id || "tokyo");
    params.set("mode", "wbgt");
    params.set("pitch", "P3.47");
    params.set("inch", "100");
    params.set("fit", "1");
    params.set("embed", "1");
    params.set("v", "132");
  } else if (category.id === "amedas") {
    params.set("prefecture", area.slug);
    params.set("content", content.id);
    if (place?.cityId) params.set("city", place.cityId);
    if (place?.pointId) params.set("point", place.pointId);
    params.set("hold", "1");
    params.set("resolution", normalizeResolution(state.resolution));
    params.set("v", "20261210a");
  } else if (category.id === "rain") {
    params.set("prefecture", area.slug);
    params.set("content", "rain");
    const point = observationPointForMunicipality(area.slug, place);
    if (point) params.set("point", point.id);
    if (place?.cityId) params.set("city", place.cityId);
    params.set("res", normalizeResolution(state.resolution));
    params.set("v", "20261210b");
  } else if (category.id === "kikikuru") {
    params.set("pref", area.slug);
    if (place?.cityId) params.set("city", place.cityId);
  } else if (category.id === "disaster") {
    params.set("prefecture", area.national ? "national" : area.slug);
    params.set("content", content.id);
    if (place?.cityId && place.name && place.name !== area.name) {
      params.set("city", place.cityId);
      params.set("place", place.name);
    }
  } else if (category.id === "snow") {
    params.set("prefecture", area.slug);
    params.set("content", "snow");
    if (supportsResolution()) params.set("res", state.resolution);
  } else {
    params.set("title", title);
    params.set("point", point);
    params.set("kicker", content.name);
    if (supportsResolution()) params.set("res", state.resolution);
  }
  return `contents/${category.id}/?${params.toString()}`;
}

function renderPreview() {
  const src = previewSrc();
  const frame = $("preview-frame");
  frame.parentElement.classList.toggle("is-portrait", supportsOrient() && state.orient === "portrait");
  if (frame.dataset.src !== src) {
    frame.dataset.src = src;
    frame.src = src;
  }
}

function syncBrowserUrl() {
  const params = new URLSearchParams();
  params.set("category", state.categoryId);
  params.set("content", state.contentId);
  params.set("area", state.areaSlug);
  if (state.placeId) params.set("place", state.placeId);
  if (supportsOrient() && state.orient === "portrait") params.set("orient", "portrait");
  if (supportsResolution()) params.set("res", state.resolution);
  const next = `${location.pathname}?${params.toString()}`;
  if (`${location.pathname}${location.search}` !== next) {
    history.replaceState(null, "", next);
  }
}

function renderAll() {
  ensureArea();
  ensurePlace();
  if (!supportsOrient()) state.orient = "landscape";
  renderCategoryNav();
  renderContentNav();
  renderOrientNav();
  renderResolutionNav();
  renderSideArea();
  renderPlaceBoard();
  renderCrumb();
  renderNote();
  renderUrl();
  renderPreview();
  syncBrowserUrl();
}

function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.hidden = false;
  window.clearTimeout(toast.timer);
  toast.timer = window.setTimeout(() => {
    el.hidden = true;
  }, 1600);
}

function readUrlState() {
  const params = new URLSearchParams(location.search);
  const category = getCategory(params.get("category") || state.categoryId);
  state.categoryId = category.id;
  state.contentId = getContent(category, params.get("content") || category.contents[0].id).id;
  state.areaSlug = resolveArea(category, state.contentId, params.get("area") || state.areaSlug).slug;
  state.placeId = params.get("place") || params.get("city") || params.get("point") || "";
  const orient = params.get("orient") || "";
  state.orient = orient === "portrait" || orient === "vertical" || orient === "tate" ? "portrait" : "landscape";
  const res = params.get("res") || params.get("resolution") || "";
  state.resolution = res ? normalizeResolution(res) : "1920x1080";
}

function selectCategory(id) {
  const previous = state.categoryId;
  const category = getCategory(id);
  state.categoryId = category.id;
  state.contentId = category.contents[0].id;
  state.areaSlug = areasFor(category, state.contentId)[0]?.slug || "tokyo";
  state.placeId = "";
  if (category.id !== "weather") state.orient = "landscape";
  if (supportsResolution(category.id) && !supportsResolution(previous)) state.resolution = "1920x1080";
  renderAll();
}

function selectResolution(id) {
  state.resolution = normalizeResolution(id);
  renderAll();
}

function selectOrient(orient) {
  state.orient = orient === "portrait" ? "portrait" : "landscape";
  renderAll();
}

function selectContent(id) {
  state.contentId = getContent(currentCategory(), id).id;
  state.placeId = "";
  renderAll();
}

function selectArea(slug) {
  state.areaSlug = resolveArea(currentCategory(), state.contentId, slug).slug;
  state.placeId = "";
  renderAll();
}

function selectPlace(id) {
  state.placeId = id;
  renderAll();
}

$("category-nav").addEventListener("click", (event) => {
  const btn = event.target.closest("[data-category]");
  if (btn) selectCategory(btn.dataset.category);
});

$("content-nav").addEventListener("click", (event) => {
  const btn = event.target.closest("[data-content]");
  if (btn) selectContent(btn.dataset.content);
});

$("orient-nav").addEventListener("click", (event) => {
  const btn = event.target.closest("[data-orient]");
  if (btn) selectOrient(btn.dataset.orient);
});

$("resolution-nav").addEventListener("click", (event) => {
  const btn = event.target.closest("[data-resolution]");
  if (btn) selectResolution(btn.dataset.resolution);
});

$("side-area").addEventListener("click", (event) => {
  const btn = event.target.closest("[data-area]");
  if (btn) selectArea(btn.dataset.area);
});

$("place-board").addEventListener("click", (event) => {
  const btn = event.target.closest("[data-place]");
  if (btn) selectPlace(btn.dataset.place);
});

$("btn-copy-url").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(pageUrl());
    toast("URLをコピーしました");
  } catch {
    toast("コピーに失敗しました");
  }
});

readUrlState();
renderAll();
