import { fetchFutureRain } from "../services/future-rain.js";
import { fetchRainForecast } from "../services/rain.js";
import { formatClock, formatStamp } from "../services/jma-common.js";
import { frameDate, tileUrl } from "../services/jma-tiles.js";
import { errorPanel, intensityLegend, playController, popCell, popTone } from "./shared-ui.js";

function shortWeather(text, code) {
  const t = String(text || "");
  const n = Number(code);
  if (/雷/.test(t) && /雪/.test(t)) return "雷雪";
  if (/雷/.test(t) && /雨/.test(t)) return "雷雨";
  if (/雪/.test(t) || (n >= 400 && n < 500)) return "雪";
  if (/雨/.test(t) || (n >= 300 && n < 400)) return "雨";
  if (/曇/.test(t) || (n >= 200 && n < 300)) return "くもり";
  if (/晴/.test(t) || (n >= 100 && n < 200)) return "晴れ";
  return t.split(/[　\s]/).find(Boolean) || "—";
}

function popRow(pops) {
  return [
    ["朝", pops.morning],
    ["昼", pops.noon],
    ["夕", pops.evening],
    ["夜", pops.night]
  ].map(([label, value]) => (
    `<div class="pop-cell ${popTone(value)}"><span>${label}</span><strong>${popCell(value)}</strong></div>`
  )).join("");
}

export function staticPanelHtml(prefecture, point) {
  if (prefecture.national) {
    return `
      <div class="panel-area">全国</div>
      <p class="wx-text">雨雲レーダー</p>
      <p class="section-label">日本全国の降水を表示</p>
      <div class="national-range">
        <div><span>表示</span><strong>現在〜約6時間先</strong></div>
        <div><span>データ</span><strong>気象庁</strong></div>
      </div>
      <div class="legend">${intensityLegend()}</div>
      <div class="time-one"><span>更新</span><strong>—</strong></div>
    `;
  }
  return `
    <div class="panel-area">${point?.name || prefecture.name}</div>
    <div class="wx-row">
      <img class="wx-icon" alt="" width="176" height="176" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==">
      <div>
        <p class="wx-text">—</p>
        <p class="temps"><span>気温</span><strong>--℃</strong></p>
      </div>
    </div>
    <div class="section-label">今日の降水確率</div>
    <div class="pop-row">${popRow({ morning: null, noon: null, evening: null, night: null })}</div>
    <div class="legend">${intensityLegend()}</div>
    <div class="time-one"><span>更新</span><strong>—</strong></div>
  `;
}

function applyPanel(panel, html) {
  const next = document.createElement("div");
  next.innerHTML = html;
  const missing = (sel) => next.querySelector(sel) && !panel.querySelector(sel);
  if (!panel.querySelector(".time-one") || !panel.querySelector(".legend") || missing(".national-range") || missing(".wx-row")) {
    panel.innerHTML = html;
    return;
  }
  const copy = (sel) => {
    const from = next.querySelector(sel);
    const to = panel.querySelector(sel);
    if (from && to) to.innerHTML = from.innerHTML;
  };
  copy(".panel-area");
  copy(".wx-text");
  copy(".temps");
  copy(".pop-row");
  copy(".time-one");
  const fromIcon = next.querySelector(".wx-icon");
  const toIcon = panel.querySelector(".wx-icon");
  if (fromIcon && toIcon) {
    const src = fromIcon.getAttribute("src") || "";
    if (src && toIcon.getAttribute("src") !== src) toIcon.setAttribute("src", src);
  }
}

function kindLabel(frame, nowDate) {
  const date = frameDate(frame);
  if (!date || !nowDate) return "（雨雲）";
  const min = Math.round((date.getTime() - nowDate.getTime()) / 60000);
  return min <= 0 ? "（現在）" : `（+${min}分）`;
}

function prefetchIcon(url) {
  if (!url || prefetchIcon.seen?.has(url)) return;
  prefetchIcon.seen = prefetchIcon.seen || new Set();
  prefetchIcon.seen.add(url);
  const img = new Image();
  img.referrerPolicy = "no-referrer";
  img.src = url;
}

function loadPair(ctx, cacheFirst, force) {
  return Promise.all([
    fetchRainForecast({
      prefecture: ctx.prefecture.slug,
      pointId: ctx.point?.id,
      cacheFirst
    }),
    fetchFutureRain({
      prefecture: ctx.prefecture.slug,
      pointId: ctx.point?.id,
      futureMinutes: Math.max(900, Number(ctx.contentSettings.futureMinutes) || 900),
      national: !!ctx.prefecture.national,
      force,
      cacheFirst
    })
  ]);
}

function paintRain(ctx, forecast, tiles) {
  const panel = ctx.els.panel;
  const national = !!ctx.prefecture.national;
  const temps = !national && forecast.ok && ctx.contentSettings.showTemps !== false && (forecast.tempMin != null || forecast.tempMax != null)
    ? (forecast.tempMin != null && forecast.tempMax != null && forecast.tempMin !== forecast.tempMax
      ? `<p class="temps"><span>気温</span><strong>${forecast.tempMin}〜${forecast.tempMax}℃</strong></p>`
      : `<p class="temps"><span>気温</span><strong>${forecast.tempMax ?? forecast.tempMin}℃</strong></p>`)
    : "";

  const nowDate = tiles.frames?.length ? frameDate(tiles.frames[0]) : null;
  ctx.playNowDate = nowDate;
  prefetchIcon(forecast.weatherIcon);

  const panelHtml = `
    <div class="panel-area">${national ? "全国" : (ctx.point?.name || forecast.areaName || ctx.prefecture.name)}</div>
    ${national ? `
      <p class="wx-text">雨雲レーダー</p>
      <p class="section-label">日本全国の降水を表示</p>
      <div class="national-range">
        <div><span>表示</span><strong>現在〜約6時間先</strong></div>
        <div><span>データ</span><strong>気象庁</strong></div>
      </div>
    ` : forecast.ok ? `
      <div class="wx-row">
        <img class="wx-icon" src="${forecast.weatherIcon}" alt="" width="176" height="176" referrerpolicy="no-referrer">
        <div>
          <p class="wx-text">${shortWeather(forecast.weatherLabel, forecast.weatherCode)}</p>
          ${temps}
        </div>
      </div>
      <div class="section-label">今日の降水確率</div>
      <div class="pop-row">${popRow(forecast.todayPop)}</div>
    ` : errorPanel(forecast.message)}
    <div class="legend">${intensityLegend()}</div>
    <div class="time-one">
      <span>更新</span>
      <strong>${formatStamp(tiles.dataUpdatedAt || forecast.reportAt)}</strong>
    </div>
  `;
  applyPanel(panel, panelHtml);

  const playFrames = (tiles.frames || []).filter((frame) => {
    if (!national) return true;
    return frame.product !== "rasrf" || frame.member === "immed";
  });
  const bar = ctx.els.timebar || ctx.els.screen?.querySelector(".map-timebar");
  const playing = !!(ctx.player && !ctx.player.loopsFinished());
  if (tiles.ok && playFrames.length && !playing) {
    ctx.playFrames = playFrames;
    const clock = bar?.querySelector("[data-frame-clock]");
    const kindEl = bar?.querySelector("[data-kind]");
    const fillEl = bar?.querySelector("[data-timebar-fill]");
    const knobEl = bar?.querySelector("[data-timebar-knob]");
    const startEl = bar?.querySelector("[data-timebar-start]");
    const endEl = bar?.querySelector("[data-timebar-end]");
    const lastDate = frameDate(playFrames[playFrames.length - 1]);
    if (startEl) startEl.textContent = formatClock(nowDate || frameDate(playFrames[0]));
    if (endEl) endEl.textContent = formatClock(lastDate);
    if (ctx.player) {
      ctx.player.setFrames(playFrames);
    } else {
      ctx.player = playController({
        frames: playFrames,
        playMs: Number(ctx.contentSettings.playMs) > 0 && Number(ctx.contentSettings.playMs) < 1800
          ? Number(ctx.contentSettings.playMs)
          : 700,
        holdMs: 1000,
        loops: 3,
        onLoopsDone() {
          ctx.onPlayLoopsDone?.();
        },
        onFrame(frame, index, total) {
          const date = frameDate(frame);
          if (clock) clock.textContent = formatClock(date);
          if (kindEl) kindEl.textContent = kindLabel(frame, ctx.playNowDate || nowDate);
          const max = Math.max(1, (total || playFrames.length) - 1);
          const pct = `${Math.round(((Number(index) || 0) / max) * 1000) / 10}%`;
          if (fillEl) fillEl.style.width = pct;
          if (knobEl) knobEl.style.left = pct;
          const list = ctx.playFrames || playFrames;
          const next = list[index + 1] || list[0];
          const after = list[index + 2] || list[1];
          ctx.map?.prefetchOverlay(tileUrl(next));
          ctx.map?.prefetchOverlay(tileUrl(after));
          return ctx.map?.setOverlay(tileUrl(frame));
        }
      });
      ctx.addCleanup(() => ctx.player?.stop());
    }
  }

  return {
    ok: forecast.ok || tiles.ok,
    reportAt: forecast.reportAt,
    dataUpdatedAt: tiles.dataUpdatedAt || forecast.reportAt,
    fetchedAt: tiles.fetchedAt || forecast.fetchedAt,
    fromCache: tiles.fromCache || forecast.fromCache
  };
}

export async function renderRainCombined(ctx) {
  const panel = ctx.els.panel;
  const cached = await loadPair(ctx, true, false);
  if (cached[0].ok || cached[1].ok) {
    paintRain(ctx, cached[0], cached[1]);
  }
  const fromCache = !!(cached[0].fromCache || cached[1].fromCache);
  if (ctx.cacheOnly || (!fromCache && (cached[0].ok || cached[1].ok))) {
    return {
      ok: cached[0].ok || cached[1].ok,
      reportAt: cached[0].reportAt,
      dataUpdatedAt: cached[1].dataUpdatedAt || cached[0].reportAt,
      fetchedAt: cached[1].fetchedAt || cached[0].fetchedAt,
      fromCache
    };
  }

  const fresh = await loadPair(ctx, false, !!ctx.quiet);
  if (fresh[0].ok || fresh[1].ok) {
    return paintRain(ctx, fresh[0], fresh[1]);
  }
  if (cached[0].ok || cached[1].ok) {
    return {
      ok: true,
      reportAt: cached[0].reportAt,
      dataUpdatedAt: cached[1].dataUpdatedAt || cached[0].reportAt,
      fetchedAt: cached[1].fetchedAt || cached[0].fetchedAt,
      fromCache: true
    };
  }
  if (!ctx.quiet && !panel.querySelector(".time-one")) {
    panel.innerHTML = errorPanel(fresh[0].message || fresh[1].message);
  }
  return fresh[0];
}
