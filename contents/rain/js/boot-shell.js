/* モジュール読込前に固定UIを同期表示する。名称は既存マスターと同一。 */
(function () {
  const PREFECTURE_MASTER = {"japan":{"name":"全国","defaultObservation":"全国","defaultPointId":"japan","national":true},"hokkaido":{"name":"北海道","defaultObservation":"札幌","defaultPointId":"sapporo","national":false},"aomori":{"name":"青森県","defaultObservation":"青森","defaultPointId":"aomori","national":false},"iwate":{"name":"岩手県","defaultObservation":"盛岡","defaultPointId":"morioka","national":false},"miyagi":{"name":"宮城県","defaultObservation":"仙台","defaultPointId":"sendai","national":false},"akita":{"name":"秋田県","defaultObservation":"秋田","defaultPointId":"akita","national":false},"yamagata":{"name":"山形県","defaultObservation":"山形","defaultPointId":"yamagata","national":false},"fukushima":{"name":"福島県","defaultObservation":"福島","defaultPointId":"fukushima","national":false},"ibaraki":{"name":"茨城県","defaultObservation":"水戸","defaultPointId":"mito","national":false},"tochigi":{"name":"栃木県","defaultObservation":"宇都宮","defaultPointId":"utsunomiya","national":false},"gunma":{"name":"群馬県","defaultObservation":"前橋","defaultPointId":"maebashi","national":false},"saitama":{"name":"埼玉県","defaultObservation":"さいたま","defaultPointId":"saitama","national":false},"chiba":{"name":"千葉県","defaultObservation":"千葉","defaultPointId":"chiba","national":false},"tokyo":{"name":"東京都","defaultObservation":"東京","defaultPointId":"tokyo","national":false},"kanagawa":{"name":"神奈川県","defaultObservation":"横浜","defaultPointId":"yokohama","national":false},"niigata":{"name":"新潟県","defaultObservation":"新潟","defaultPointId":"niigata","national":false},"toyama":{"name":"富山県","defaultObservation":"富山","defaultPointId":"toyama","national":false},"ishikawa":{"name":"石川県","defaultObservation":"金沢","defaultPointId":"kanazawa","national":false},"fukui":{"name":"福井県","defaultObservation":"福井","defaultPointId":"fukui","national":false},"yamanashi":{"name":"山梨県","defaultObservation":"甲府","defaultPointId":"kofu","national":false},"nagano":{"name":"長野県","defaultObservation":"長野","defaultPointId":"nagano","national":false},"gifu":{"name":"岐阜県","defaultObservation":"岐阜","defaultPointId":"gifu","national":false},"shizuoka":{"name":"静岡県","defaultObservation":"静岡","defaultPointId":"shizuoka","national":false},"aichi":{"name":"愛知県","defaultObservation":"名古屋","defaultPointId":"nagoya","national":false},"mie":{"name":"三重県","defaultObservation":"津","defaultPointId":"tsu","national":false},"shiga":{"name":"滋賀県","defaultObservation":"大津","defaultPointId":"otsu","national":false},"kyoto":{"name":"京都府","defaultObservation":"京都","defaultPointId":"kyoto","national":false},"osaka":{"name":"大阪府","defaultObservation":"大阪","defaultPointId":"osaka","national":false},"hyogo":{"name":"兵庫県","defaultObservation":"神戸","defaultPointId":"kobe","national":false},"nara":{"name":"奈良県","defaultObservation":"奈良","defaultPointId":"nara","national":false},"wakayama":{"name":"和歌山県","defaultObservation":"和歌山","defaultPointId":"wakayama","national":false},"tottori":{"name":"鳥取県","defaultObservation":"鳥取","defaultPointId":"tottori","national":false},"shimane":{"name":"島根県","defaultObservation":"松江","defaultPointId":"matsue","national":false},"okayama":{"name":"岡山県","defaultObservation":"岡山","defaultPointId":"okayama","national":false},"hiroshima":{"name":"広島県","defaultObservation":"広島","defaultPointId":"hiroshima","national":false},"yamaguchi":{"name":"山口県","defaultObservation":"山口","defaultPointId":"yamaguchi","national":false},"tokushima":{"name":"徳島県","defaultObservation":"徳島","defaultPointId":"tokushima","national":false},"kagawa":{"name":"香川県","defaultObservation":"高松","defaultPointId":"takamatsu","national":false},"ehime":{"name":"愛媛県","defaultObservation":"松山","defaultPointId":"matsuyama","national":false},"kochi":{"name":"高知県","defaultObservation":"高知","defaultPointId":"kochi","national":false},"fukuoka":{"name":"福岡県","defaultObservation":"福岡","defaultPointId":"fukuoka","national":false},"saga":{"name":"佐賀県","defaultObservation":"佐賀","defaultPointId":"saga","national":false},"nagasaki":{"name":"長崎県","defaultObservation":"長崎","defaultPointId":"nagasaki","national":false},"kumamoto":{"name":"熊本県","defaultObservation":"熊本","defaultPointId":"kumamoto","national":false},"oita":{"name":"大分県","defaultObservation":"大分","defaultPointId":"oita","national":false},"miyazaki":{"name":"宮崎県","defaultObservation":"宮崎","defaultPointId":"miyazaki","national":false},"kagoshima":{"name":"鹿児島県","defaultObservation":"鹿児島","defaultPointId":"kagoshima","national":false},"okinawa":{"name":"沖縄県","defaultObservation":"那覇","defaultPointId":"naha","national":false}};
  const POINT_MASTER = {"japan":{"name":"全国","prefecture":"japan"},"wakkanai":{"name":"稚内","prefecture":"hokkaido"},"asahikawa":{"name":"旭川","prefecture":"hokkaido"},"abashiri":{"name":"網走","prefecture":"hokkaido"},"kitami":{"name":"北見","prefecture":"hokkaido"},"nemuro":{"name":"根室","prefecture":"hokkaido"},"kushiro":{"name":"釧路","prefecture":"hokkaido"},"obihiro":{"name":"帯広","prefecture":"hokkaido"},"sapporo":{"name":"札幌","prefecture":"hokkaido"},"otaru":{"name":"小樽","prefecture":"hokkaido"},"muroran":{"name":"室蘭","prefecture":"hokkaido"},"hakodate":{"name":"函館","prefecture":"hokkaido"},"aomori":{"name":"青森","prefecture":"aomori"},"hirosaki":{"name":"弘前","prefecture":"aomori"},"hachinohe":{"name":"八戸","prefecture":"aomori"},"morioka":{"name":"盛岡","prefecture":"iwate"},"miyako-iwate":{"name":"宮古","prefecture":"iwate"},"ichinoseki":{"name":"一関","prefecture":"iwate"},"sendai":{"name":"仙台","prefecture":"miyagi"},"ishinomaki":{"name":"石巻","prefecture":"miyagi"},"akita":{"name":"秋田","prefecture":"akita"},"yokote":{"name":"横手","prefecture":"akita"},"yamagata":{"name":"山形","prefecture":"yamagata"},"sakata":{"name":"酒田","prefecture":"yamagata"},"fukushima":{"name":"福島","prefecture":"fukushima"},"aizuwakamatsu":{"name":"会津若松","prefecture":"fukushima"},"iwaki":{"name":"いわき","prefecture":"fukushima"},"mito":{"name":"水戸","prefecture":"ibaraki"},"tsukuba":{"name":"つくば","prefecture":"ibaraki"},"utsunomiya":{"name":"宇都宮","prefecture":"tochigi"},"nikko":{"name":"日光","prefecture":"tochigi"},"maebashi":{"name":"前橋","prefecture":"gunma"},"takasaki":{"name":"高崎","prefecture":"gunma"},"saitama":{"name":"さいたま","prefecture":"saitama"},"kumagaya":{"name":"熊谷","prefecture":"saitama"},"chiba":{"name":"千葉","prefecture":"chiba"},"choshi":{"name":"銚子","prefecture":"chiba"},"tateyama":{"name":"館山","prefecture":"chiba"},"tokyo":{"name":"東京","prefecture":"tokyo"},"hachioji":{"name":"八王子","prefecture":"tokyo"},"ome":{"name":"青梅","prefecture":"tokyo"},"yokohama":{"name":"横浜","prefecture":"kanagawa"},"odawara":{"name":"小田原","prefecture":"kanagawa"},"niigata":{"name":"新潟","prefecture":"niigata"},"nagaoka":{"name":"長岡","prefecture":"niigata"},"sado":{"name":"佐渡","prefecture":"niigata"},"toyama":{"name":"富山","prefecture":"toyama"},"kanazawa":{"name":"金沢","prefecture":"ishikawa"},"wajima":{"name":"輪島","prefecture":"ishikawa"},"fukui":{"name":"福井","prefecture":"fukui"},"kofu":{"name":"甲府","prefecture":"yamanashi"},"kawaguchiko":{"name":"河口湖","prefecture":"yamanashi"},"nagano":{"name":"長野","prefecture":"nagano"},"matsumoto":{"name":"松本","prefecture":"nagano"},"iida":{"name":"飯田","prefecture":"nagano"},"gifu":{"name":"岐阜","prefecture":"gifu"},"takayama":{"name":"高山","prefecture":"gifu"},"shizuoka":{"name":"静岡","prefecture":"shizuoka"},"hamamatsu":{"name":"浜松","prefecture":"shizuoka"},"mishima":{"name":"三島","prefecture":"shizuoka"},"nagoya":{"name":"名古屋","prefecture":"aichi"},"toyohashi":{"name":"豊橋","prefecture":"aichi"},"tsu":{"name":"津","prefecture":"mie"},"yokkaichi":{"name":"四日市","prefecture":"mie"},"otsu":{"name":"大津","prefecture":"shiga"},"hikone":{"name":"彦根","prefecture":"shiga"},"kyoto":{"name":"京都","prefecture":"kyoto"},"maizuru":{"name":"舞鶴","prefecture":"kyoto"},"osaka":{"name":"大阪","prefecture":"osaka"},"kansai-airport":{"name":"関空島","prefecture":"osaka"},"kobe":{"name":"神戸","prefecture":"hyogo"},"himeji":{"name":"姫路","prefecture":"hyogo"},"toyooka":{"name":"豊岡","prefecture":"hyogo"},"nara":{"name":"奈良","prefecture":"nara"},"wakayama":{"name":"和歌山","prefecture":"wakayama"},"shingu":{"name":"新宮","prefecture":"wakayama"},"tottori":{"name":"鳥取","prefecture":"tottori"},"yonago":{"name":"米子","prefecture":"tottori"},"matsue":{"name":"松江","prefecture":"shimane"},"hamada":{"name":"浜田","prefecture":"shimane"},"okayama":{"name":"岡山","prefecture":"okayama"},"kurashiki":{"name":"倉敷","prefecture":"okayama"},"hiroshima":{"name":"広島","prefecture":"hiroshima"},"fukuyama":{"name":"福山","prefecture":"hiroshima"},"yamaguchi":{"name":"山口","prefecture":"yamaguchi"},"shimonoseki":{"name":"下関","prefecture":"yamaguchi"},"tokushima":{"name":"徳島","prefecture":"tokushima"},"takamatsu":{"name":"高松","prefecture":"kagawa"},"matsuyama":{"name":"松山","prefecture":"ehime"},"uwajima":{"name":"宇和島","prefecture":"ehime"},"kochi":{"name":"高知","prefecture":"kochi"},"sukumo":{"name":"宿毛","prefecture":"kochi"},"fukuoka":{"name":"福岡","prefecture":"fukuoka"},"kitakyushu":{"name":"北九州","prefecture":"fukuoka"},"kurume":{"name":"久留米","prefecture":"fukuoka"},"saga":{"name":"佐賀","prefecture":"saga"},"nagasaki":{"name":"長崎","prefecture":"nagasaki"},"sasebo":{"name":"佐世保","prefecture":"nagasaki"},"kumamoto":{"name":"熊本","prefecture":"kumamoto"},"yatsushiro":{"name":"八代","prefecture":"kumamoto"},"oita":{"name":"大分","prefecture":"oita"},"beppu":{"name":"別府","prefecture":"oita"},"miyazaki":{"name":"宮崎","prefecture":"miyazaki"},"nobeoka":{"name":"延岡","prefecture":"miyazaki"},"kagoshima":{"name":"鹿児島","prefecture":"kagoshima"},"naze":{"name":"名瀬","prefecture":"kagoshima"},"nago":{"name":"名護","prefecture":"okinawa"},"naha":{"name":"那覇","prefecture":"okinawa"},"miyako":{"name":"宮古","prefecture":"okinawa"},"ishigaki":{"name":"石垣","prefecture":"okinawa"}};
  const LEGEND = '<div class="legend-title">雨の強さ <small>mm/h</small></div><div class="legend-scale"><span class="legend-step"><i style="background:#f2f2ff"></i><em>1</em></span><span class="legend-step"><i style="background:#a0d2ff"></i><em>5</em></span><span class="legend-step"><i style="background:#4196ff"></i><em>10</em></span><span class="legend-step"><i style="background:#3ddb4a"></i><em>20</em></span><span class="legend-step"><i style="background:#f8f200"></i><em>30</em></span><span class="legend-step"><i style="background:#ff9600"></i><em>50</em></span><span class="legend-step"><i style="background:#ff2800"></i><em>80</em></span><span class="legend-step"><i style="background:#c800c8"></i><em>80+</em></span></div><div class="legend-hint"><span>弱い</span><span>猛烈</span></div>';

  function readJson(key) {
    try { return JSON.parse(localStorage.getItem(key) || "null"); } catch { return null; }
  }
  function params() { return new URLSearchParams(location.search); }
  function prefOf(slug) { return PREFECTURE_MASTER[slug] || PREFECTURE_MASTER.tokyo; }
  function pointName(id, pref) { return (id && POINT_MASTER[id] && POINT_MASTER[id].name) || pref.defaultObservation; }
  function storeOf(preview) {
    return readJson(preview ? "rain-radar-draft-v1" : "rain-radar-published-v1") || {};
  }
  function lastGood() {
    return readJson("rain-radar-lastgood-v4") || readJson("rain-radar-lastgood-v3") || {};
  }
  function fmtStamp(value) {
    const date = value ? new Date(value) : null;
    if (!date || Number.isNaN(date.getTime())) return "—";
    const week = "日月火水木金土"[date.getDay()];
    return date.getDate() + "日(" + week + ") " + String(date.getHours()).padStart(2, "0") + ":" + String(date.getMinutes()).padStart(2, "0");
  }
  function applyTokens(el, common) {
    if (!el || !common) return;
    el.style.setProperty("--title-scale", String(common.titleSize ?? 1));
    el.style.setProperty("--title-x", (common.titleX ?? 0) + "px");
    el.style.setProperty("--title-y", (common.titleY ?? 0) + "px");
    el.style.setProperty("--map-scale", String(common.mapScale ?? 1));
    el.style.setProperty("--map-x", (common.mapX ?? 0) + "px");
    el.style.setProperty("--map-y", (common.mapY ?? 0) + "px");
    el.style.setProperty("--font-scale", String(common.fontSize ?? 1));
    el.style.setProperty("--panel-x", (common.panelX ?? 0) + "px");
    el.style.setProperty("--panel-y", (common.panelY ?? 0) + "px");
    el.style.setProperty("--pad-scale", String(common.padding ?? 1));
  }
  function popRow(pops) {
    const cells = [["朝", pops && pops.morning], ["昼", pops && pops.noon], ["夕", pops && pops.evening], ["夜", pops && pops.night]];
    return cells.map(([label, value]) => {
      const text = value == null ? "—" : value + "<small>%</small>";
      return '<div class="pop-cell' + (value == null ? " is-empty" : "") + '"><span>' + label + "</span><strong>" + text + "</strong></div>";
    }).join("");
  }
  function panelHtml(pref, forecast) {
    if (pref.national) {
      return '<div class="panel-area">全国</div><p class="wx-text">雨雲レーダー</p><p class="section-label">日本全国の降水を表示</p><div class="national-range"><div><span>表示</span><strong>現在〜約6時間先</strong></div><div><span>データ</span><strong>気象庁</strong></div></div><div class="legend">' + LEGEND + '</div><div class="time-one"><span>更新</span><strong>' + fmtStamp(forecast && (forecast.dataUpdatedAt || forecast.reportAt)) + "</strong></div>";
    }
    const area = pref.defaultObservation || pref.name;
    const wx = (forecast && forecast.weatherLabel) || "—";
    const temps = (forecast && (forecast.tempMin != null || forecast.tempMax != null))
      ? (forecast.tempMin != null && forecast.tempMax != null && forecast.tempMin !== forecast.tempMax
        ? forecast.tempMin + "〜" + forecast.tempMax + "℃"
        : (forecast.tempMax ?? forecast.tempMin) + "℃")
      : "--℃";
    const icon = forecast && forecast.weatherIcon
      ? '<img class="wx-icon" src="' + forecast.weatherIcon + '" alt="" width="176" height="176" referrerpolicy="no-referrer">'
      : '<img class="wx-icon" alt="" width="176" height="176" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==">';
    return '<div class="panel-area">' + area + '</div><div class="wx-row">' + icon + '<div><p class="wx-text">' + wx + '</p><p class="temps"><span>気温</span><strong>' + temps + '</strong></p></div></div><div class="section-label">今日の降水確率</div><div class="pop-row">' + popRow(forecast && forecast.todayPop) + '</div><div class="legend">' + LEGEND + '</div><div class="time-one"><span>更新</span><strong>' + fmtStamp(forecast && (forecast.dataUpdatedAt || forecast.reportAt)) + "</strong></div>";
  }

  function paintSignage() {
    const q = params();
    const isEmbed = q.get("embed") === "1" || q.get("preview") === "1";
    if (!isEmbed) return;
    const root = document.getElementById("app");
    if (!root || root.querySelector(".led-screen")) return;
    const slug = q.get("prefecture") || q.get("pref") || (function () {
      try { return localStorage.getItem("rain-radar-last-pref") || ""; } catch (error) { return ""; }
    }()) || "tokyo";
    const pref = prefOf(slug);
    const preview = q.get("preview") === "1";
    const store = storeOf(preview);
    const pointId = pref.defaultPointId || q.get("point") || q.get("location") || (store.points && store.points[slug + ":rain"]);
    const common = store.common || {};
    const cached = lastGood();
    const forecastKey = slug + ":rain_forecast:" + (pointId || pref.defaultPointId);
    const forecast = cached[forecastKey] && cached[forecastKey].payload;
    root.innerHTML = '<article class="led-screen" data-ready="1" data-content="rain"><header class="led-header"><div class="led-title-bar"><h1 class="led-title"></h1></div><div class="led-sub-bar"><div class="led-stamp"></div><div class="led-point"></div></div></header><div class="led-body"><div class="map-stage"><div class="map-canvas"></div><div class="map-legend"><div class="legend">' + LEGEND + '</div></div><div class="map-timebar"><div class="time-bar-now"><strong data-frame-clock>--</strong><span data-kind>（現在）</span></div><div class="time-bar-main"><div class="time-bar-track"><i data-timebar-fill></i><b data-timebar-knob></b></div><div class="time-bar-axis"><span data-timebar-start>--</span><span data-timebar-end>--</span></div></div></div></div><aside class="info-panel"></aside></div><div class="map-attribution">都道府県界 ／ 降水ナウキャスト・短時間予報 © 気象庁</div></article>';
    const screen = root.querySelector(".led-screen");
    const compact = q.get("res") === "728x620" || q.get("res") === "620x728" || q.get("resolution") === "728x620";
    screen.classList.toggle("is-compact", compact);
    screen.classList.toggle("is-portrait", compact);
    screen.dataset.resolution = compact ? "728x620" : "1920x1080";
    if (compact) {
      const scale = Math.min((window.innerWidth || 728) / 728, (window.innerHeight || 620) / 620);
      screen.style.setProperty("--layout-scale", String(scale));
      screen.style.width = Math.max(1, Math.round(728 * scale)) + "px";
      screen.style.height = Math.max(1, Math.round(620 * scale)) + "px";
    }
    screen.querySelector(".led-title").textContent = pref.name + "｜雨雲レーダー";
    screen.querySelector(".led-point").textContent = pref.national ? "" : ("県庁所在地 " + pointName(pointId, pref));
    if (pref.national) screen.querySelector(".led-point").hidden = true;
    const stamp = (forecast && (forecast.dataUpdatedAt || forecast.reportAt));
    if (stamp) screen.querySelector(".led-stamp").textContent = fmtStamp(stamp) + "更新";
    screen.querySelector(".info-panel").innerHTML = panelHtml(pref, forecast);
    applyTokens(screen, common);
    screen.classList.toggle("is-panel-off", compact || common.showPanel === false);
    screen.classList.toggle("is-legend-off", common.showLegend === false);
    screen.classList.toggle("is-clock-off", common.showClock === false);
    if (common.showStamp === false) screen.querySelector(".led-stamp").hidden = true;
    if (common.showPoint === false) screen.querySelector(".led-point").hidden = true;
    if (compact || common.showPanel === false) screen.querySelector(".info-panel").hidden = true;
    if (common.showAttribution === false) screen.querySelector(".map-attribution").hidden = true;
    document.title = pref.name + "｜雨雲レーダー";
    document.documentElement.classList.remove("is-boot");
    fetch("data/japan-prefectures-signage.geojson").catch(function () {});
    fetch("data/neighbors-signage.geojson").catch(function () {});
  }

  function paintAdmin() {
    const prefSel = document.getElementById("pref-select");
    const pointSel = document.getElementById("point-select");
    const table = document.getElementById("url-table");
    if (!prefSel) return;
    const q = params();
    const slug = q.get("prefecture") || (function () {
      try { return localStorage.getItem("rain-radar-last-pref") || ""; } catch (error) { return ""; }
    }()) || "japan";
    const store = storeOf(true);
    const published = storeOf(false);
    if (!prefSel.options.length) {
      prefSel.innerHTML = Object.keys(PREFECTURE_MASTER).map((key) => {
        const item = PREFECTURE_MASTER[key];
        return '<option value="' + key + '"' + (key === slug ? " selected" : "") + ">" + item.name + "</option>";
      }).join("");
    }
    const current = prefSel.value || slug;
    if (pointSel && !pointSel.options.length) {
      const saved = (store.points && store.points[current + ":rain"]) || (PREFECTURE_MASTER[current] && PREFECTURE_MASTER[current].defaultPointId);
      pointSel.innerHTML = Object.keys(POINT_MASTER).filter((id) => POINT_MASTER[id].prefecture === current).map((id) => {
        return '<option value="' + id + '"' + (id === saved ? " selected" : "") + ">" + POINT_MASTER[id].name + "</option>";
      }).join("");
    }
    if (table && !table.children.length) {
      const base = location.href.replace(/admin\.html.*$/, "index.html");
      table.innerHTML = Object.keys(PREFECTURE_MASTER).map((key) => {
        const item = PREFECTURE_MASTER[key];
        const status = (published.status && published.status[key + ":rain"]) || (store.status && store.status[key + ":rain"]) || "published";
        const url = base + "?prefecture=" + encodeURIComponent(key) + "&content=rain";
        const label = status === "published" ? "公開済み" : "下書き";
        return "<tr><td>" + item.name + "</td><td>雨雲レーダー</td><td><span class=\"pill\" data-status=\"" + status + "\">" + label + "</span></td><td class=\"url-cell\"><code>" + url + "</code></td><td><button type=\"button\" data-copy=\"" + url + "\">URLをコピー</button></td></tr>";
      }).join("");
      const count = document.getElementById("url-count");
      if (count) count.textContent = Object.keys(PREFECTURE_MASTER).length + " / " + Object.keys(PREFECTURE_MASTER).length;
    }
  }

  paintSignage();
  paintAdmin();
})();
