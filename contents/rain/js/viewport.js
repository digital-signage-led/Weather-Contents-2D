/** 標準は 1920×1080。728×620 は解像度を選んだときだけ。 */
export const FIXED_DESIGN = { width: 1920, height: 1080 };

export function designSize(resolution = "") {
  if (resolution === "728x620" || resolution === "620x728") {
    return { width: 728, height: 620, compact: true };
  }
  return { width: FIXED_DESIGN.width, height: FIXED_DESIGN.height, compact: false };
}

/** デザイン寸法を、変形で引き伸ばさず実際のピクセル数に合わせる。 */
export function sharpFrame(design, viewWidth, viewHeight) {
  const scale = Math.min(viewWidth / design.width, viewHeight / design.height);
  const width = Math.max(1, Math.round(design.width * scale));
  const height = Math.max(1, Math.round(design.height * scale));
  return {
    scale,
    width,
    height,
    left: Math.round((viewWidth - width) / 2),
    top: Math.round((viewHeight - height) / 2)
  };
}

export function readWindowSize() {
  const w = window.innerWidth || document.documentElement.clientWidth || FIXED_DESIGN.width;
  const h = window.innerHeight || document.documentElement.clientHeight || FIXED_DESIGN.height;
  return { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) };
}

export function measureVisibleBox(el) {
  if (!el || el === document.body) return readWindowSize();
  const r = el.getBoundingClientRect();
  const vw = window.innerWidth || document.documentElement.clientWidth || 1;
  const vh = window.innerHeight || document.documentElement.clientHeight || 1;
  const width = Math.min(r.width, Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0)));
  const height = Math.min(r.height, Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0)));
  return {
    width: Math.max(1, Math.round(width || r.width || el.clientWidth || 1)),
    height: Math.max(1, Math.round(height || r.height || el.clientHeight || 1))
  };
}

export function fitFixedScreen(element, designW = FIXED_DESIGN.width, designH = FIXED_DESIGN.height, bounds = null) {
  if (!element) return 1;
  const win = bounds || readWindowSize();
  const scale = Math.min(win.width / designW, win.height / designH);
  const ox = (win.width - designW * scale) / 2;
  const oy = (win.height - designH * scale) / 2;
  element.style.position = "absolute";
  element.style.left = `${ox}px`;
  element.style.top = `${oy}px`;
  element.style.width = `${designW}px`;
  element.style.height = `${designH}px`;
  element.style.transformOrigin = "0 0";
  element.style.setProperty("--fit-scale", String(scale));
  element.style.removeProperty("zoom");
  element.style.transform = "none";
  return scale;
}

export function applyDesignTokens(element, settings = {}) {
  if (!element) return;
  const common = settings.common || {};
  element.style.setProperty("--title-scale", String(common.titleSize ?? 1));
  element.style.setProperty("--title-x", `${common.titleX ?? 0}px`);
  element.style.setProperty("--title-y", `${common.titleY ?? 0}px`);
  element.style.setProperty("--map-scale", String(common.mapScale ?? 1));
  element.style.setProperty("--map-x", `${common.mapX ?? 0}px`);
  element.style.setProperty("--map-y", `${common.mapY ?? 0}px`);
  element.style.setProperty("--font-scale", String(common.fontSize ?? 1));
  element.style.setProperty("--panel-x", `${common.panelX ?? 0}px`);
  element.style.setProperty("--panel-y", `${common.panelY ?? 0}px`);
  element.style.setProperty("--pad-scale", String(common.padding ?? 1));
}
