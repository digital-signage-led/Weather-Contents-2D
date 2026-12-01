const LASTGOOD_KEY = "rain-radar-lastgood-v4";

const DATE_KEYS = ["reportAt", "dataUpdatedAt", "fetchedAt", "date", "savedAt"];

function reviveValue(value) {
  if (!value || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map(reviveValue);
  const out = { ...value };
  for (const key of DATE_KEYS) {
    if (typeof out[key] === "string") {
      const date = new Date(out[key]);
      if (!Number.isNaN(date.getTime())) out[key] = date;
    }
  }
  if (Array.isArray(out.frames)) out.frames = out.frames.map(reviveValue);
  if (Array.isArray(out.weekly)) out.weekly = out.weekly.map(reviveValue);
  return out;
}

function slimForecast(payload) {
  if (!payload) return payload;
  return {
    ok: true,
    areaName: payload.areaName,
    weatherCode: payload.weatherCode,
    weatherLabel: payload.weatherLabel,
    weatherIcon: payload.weatherIcon,
    todayPop: payload.todayPop,
    tempMin: payload.tempMin,
    tempMax: payload.tempMax,
    reportAt: payload.reportAt,
    dataUpdatedAt: payload.dataUpdatedAt,
    fetchedAt: payload.fetchedAt
  };
}

function slimTiles(payload) {
  if (!payload) return payload;
  return {
    ok: true,
    frames: (payload.frames || []).map((frame) => ({
      basetime: frame.basetime,
      validtime: frame.validtime,
      member: frame.member || "none",
      kind: frame.kind,
      product: frame.product
    })),
    dataUpdatedAt: payload.dataUpdatedAt,
    fetchedAt: payload.fetchedAt
  };
}

function readAll() {
  try {
    const current = JSON.parse(localStorage.getItem(LASTGOOD_KEY) || "{}") || {};
    if (current && Object.keys(current).length) return current;
    return JSON.parse(localStorage.getItem("rain-radar-lastgood-v3") || "{}") || {};
  } catch {
    return {};
  }
}

function writeAll(value) {
  try {
    localStorage.setItem(LASTGOOD_KEY, JSON.stringify(value));
  } catch {
    try {
      localStorage.setItem(LASTGOOD_KEY, JSON.stringify({ latest: value.latest || null }));
    } catch {
      /* ignore */
    }
  }
}

export function cacheKey(prefecture, content, pointId) {
  return `${prefecture}:${content}:${pointId || "default"}`;
}

export function saveLastGood(key, payload) {
  const slim = key.includes(":future_rain:") || key.includes(":rain_radar:") || key.includes(":precipitation_nowcast:")
    ? slimTiles(payload)
    : slimForecast(payload);
  const all = readAll();
  all[key] = {
    savedAt: new Date().toISOString(),
    payload: slim
  };
  all.latest = { key, savedAt: all[key].savedAt };
  writeAll(all);
}

export function loadLastGood(key) {
  const all = readAll();
  return reviveValue(all[key]?.payload || null);
}

export function hasLastGood() {
  try {
    const raw = localStorage.getItem(LASTGOOD_KEY);
    return !!(raw && raw !== "{}");
  } catch {
    return false;
  }
}
