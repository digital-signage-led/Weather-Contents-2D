import { formatTemp } from "../services/amedas.js";
import { extrema, rangeBlock, splitMapStations, stationCaption, timesBlock } from "./shared-ui.js?v=20261210a";

export function renderTemperature(ctx, data) {
  const settings = ctx.contentSettings || {};
  const selected = data.selected;
  const value = formatTemp(selected.obs.temp);
  const unit = settings.showUnit === false ? "" : "℃";
  const ext = extrema(data.stations, (row) => row.obs.temp);
  const side = ctx.prefecture?.national ? [] : splitMapStations(data.stations, 6).rest;
  ctx.els.panel.classList.toggle("has-side-stations", side.length > 0);

  ctx.els.panel.innerHTML = `
    <div class="panel-kicker">アメダス気温</div>
    ${stationCaption(selected.station, settings.showStationName)}
    <div class="obs-main" style="transform:translate(var(--value-x), var(--value-y))">
      ${value == null ? `<div class="obs-missing"><span>気温</span><strong>観測データなし</strong></div>` : `<div class="obs-value is-temp">${value}${unit ? `<small>${unit}</small>` : ""}</div>`}
    </div>
    ${rangeBlock(ext, (v) => Number(v).toFixed(1), unit, ctx.prefecture?.national
      ? { high: "全国最高", low: "全国最低" }
      : { high: "県内最高", low: "県内最低" })}
    ${sideStationList(side)}
    ${timesBlock({
      dataUpdatedAt: data.reportAt,
      displayUpdatedAt: data.fetchedAt,
      fromCache: data.fromCache,
      message: data.message
    })}
  `;
  return data;
}

function sideStationList(rows) {
  if (!rows.length) return "";
  return `
    <div class="side-stations">
      <div class="section-label">その他の地点</div>
      <ul>
        ${rows.map((row) => {
          const temp = row.obs?.temp;
          const value = temp == null || !Number.isFinite(Number(temp)) ? "—" : Number(temp).toFixed(1);
          return `<li><span>${escapeHtml(row.station.name)}</span><strong>${value}</strong></li>`;
        }).join("")}
      </ul>
    </div>
  `;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
