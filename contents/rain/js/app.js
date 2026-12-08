import { getContent } from "./data/contents.js";
import { getPrefecture } from "./data/prefectures.js";
import { applyVisibility, mountSignage, refreshDelayFor } from "./signage-view.js?v=20261208b";
import { settingsForPreview } from "./store.js";
import { applyDesignTokens, designSize, sharpFrame } from "./viewport.js?v=20261202m";

const LAST_PREF_KEY = "rain-radar-last-pref";
function readLastPref() {
  try { return localStorage.getItem(LAST_PREF_KEY) || ""; } catch { return ""; }
}
function rememberPref(slug) {
  try { localStorage.setItem(LAST_PREF_KEY, slug); } catch { /* ignore */ }
}

const params = new URLSearchParams(location.search);
const design = designSize(params.get("res") || params.get("resolution") || "");
const prefecture = getPrefecture(params.get("prefecture") || params.get("pref") || readLastPref() || "tokyo");
rememberPref(prefecture.slug);
const content = getContent(params.get("content") || "rain");
const pointId = params.get("point") || params.get("location") || "";
const isPreview = params.get("preview") === "1";
const isStage = params.get("embed") === "1" || isPreview;

document.title = `${prefecture.name}｜${content.name}`;
document.documentElement.classList.remove("is-boot");

if ("serviceWorker" in navigator && !isPreview) {
  navigator.serviceWorker.register(new URL("../sw.js?v=20261208b", import.meta.url)).catch(() => {});
}

function installStageFrame() {
  const url = new URL(location.href);
  url.searchParams.set("embed", "1");
  const frame = document.createElement("iframe");
  frame.id = "stage-frame";
  frame.title = document.title;
  frame.src = url.href;
  frame.setAttribute("scrolling", "no");
  document.body.replaceChildren(frame);
  const fit = () => {
    const view = window.visualViewport;
    const width = view?.width || window.innerWidth;
    const height = view?.height || window.innerHeight;
    const scale = Math.min(width / design.width, height / design.height);
    if (design.compact) {
      const fitted = sharpFrame(design, width, height);
      frame.style.cssText = [
        "position:absolute",
        `left:${fitted.left}px`,
        `top:${fitted.top}px`,
        `width:${fitted.width}px`,
        `height:${fitted.height}px`,
        "border:0",
        "transform:none"
      ].join(";");
      return;
    }
    const ox = (width - design.width * scale) / 2;
    const oy = (height - design.height * scale) / 2;
    frame.style.cssText = [
      "position:absolute",
      "left:0",
      "top:0",
      `width:${design.width}px`,
      `height:${design.height}px`,
      "border:0",
      "transform-origin:0 0",
      `transform:translate(${ox}px,${oy}px) scale(${scale})`
    ].join(";");
  };
  fit();
  window.addEventListener("resize", fit);
  window.visualViewport?.addEventListener("resize", fit);
}

if (!isStage) {
  installStageFrame();
} else {
  const root = document.getElementById("app");
  let session = null;

  async function render(quiet = false) {
    if (quiet && session?.refresh) {
      await session.refresh();
      return;
    }
    if (session) session.destroy();
    session = await mountSignage(root, {
      prefecture: prefecture.slug,
      content: content.id,
      pointId,
      design,
      settings: isPreview ? settingsForPreview(prefecture.slug, content.id) : undefined,
      fit: false
    });
    session.map?.invalidate();
    window.setTimeout(() => session.map?.invalidate(), 240);
  }

  window.addEventListener("message", (event) => {
    if (event.data?.type !== "rain-preview-design" || !session?.els) return;
    const common = event.data.common || {};
    applyDesignTokens(session.els.screen, { common });
    applyVisibility(session.els, common);
  });

  await render();

  function schedule() {
    if (isPreview) return;
    const delay = refreshDelayFor(content.id);
    window.setTimeout(async () => {
      await render(true);
      schedule();
    }, delay);
  }
  schedule();
}
