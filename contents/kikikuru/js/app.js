/**
 * 公開サイネージ画面。管理コードは読み込まない。
 * 初回だけページを読み、以後は常駐。切替は内部表示のみ。通信は裏で行う。
 */
(function (global) {
  "use strict";

  var CYCLE_TYPES = ["land", "inundation", "flood"];

  var state = {
    settings: null,
    snapshot: null,
    snapshots: {},
    timer: null,
    cycleTimer: null,
    fetching: false,
    fetchPromise: null
  };

  function $(id) {
    return document.getElementById(id);
  }

  function flag(params, key, fallback) {
    if (!params.has(key)) return fallback;
    var value = params.get(key);
    return value !== "0" && value !== "false" && value !== "off";
  }

  function readSettings() {
    var params = new URLSearchParams(global.location.search);
    if (params.get("studio") === "1") {
      var adminUrl = new URL("admin/", global.location.href);
      params.delete("studio");
      adminUrl.search = params.toString();
      global.location.replace(adminUrl.toString());
      return null;
    }

    var cfg = global.DangerConfig.CONFIG;
    var defaults = cfg.displayDefaults;
    var pref = global.DangerPrefectures.getPrefecture(params.get("pref") || params.get("prefecture") || cfg.defaultPref);
    var type = global.DangerConfig.getContentType(params.get("type") || cfg.defaultType);

    return {
      pref: pref,
      type: type,
      showTitle: flag(params, "title", defaults.showTitle),
      showPrefName: flag(params, "prefName", defaults.showPrefName),
      showLegend: flag(params, "legend", defaults.showLegend),
      showUpdated: flag(params, "updated", defaults.showUpdated),
      showHeader: flag(params, "header", defaults.showHeader),
      showPanel: flag(params, "panel", true),
      cycleTypes: flag(params, "cycle", defaults.cycleTypes)
    };
  }

  function fitStage() {
    var stage = $("stage");
    if (!stage) return;
    var cfg = global.DangerConfig.CONFIG;
    var scale = Math.min(global.innerWidth / cfg.stageWidth, global.innerHeight / cfg.stageHeight);
    var x = (global.innerWidth - cfg.stageWidth * scale) / 2;
    var y = (global.innerHeight - cfg.stageHeight * scale) / 2;
    stage.style.position = "absolute";
    stage.style.left = "0";
    stage.style.top = "0";
    stage.style.transformOrigin = "0 0";
    if (Math.abs(scale - 1) < 0.002 && Math.abs(x) < 1 && Math.abs(y) < 1) {
      stage.style.transform = "none";
    } else {
      stage.style.transform = "translate(" + x + "px," + y + "px) scale(" + scale + ")";
    }
  }

  function renderLegend() {
    var box = $("legend");
    if (!box || box.children.length) return;
    var html = "";
    var levels = global.DangerConfig.RISK_LEVELS;
    var i;
    for (i = 0; i < levels.length; i += 1) {
      html += '<div class="legend-step" style="animation-delay:' + (i * 0.08) + 's"><i style="background:' +
        levels[i].color + '"></i>' + levels[i].label + "</div>";
    }
    box.innerHTML = html;
  }

  function renderTypeRail(settings) {
    var rail = $("type-rail");
    if (!rail) return;
    rail.style.setProperty("--cycle-ms", (global.DangerConfig.CONFIG.cycleMs / 1000) + "s");
    var chips = rail.querySelectorAll(".type-chip");
    var i;
    if (chips.length === CYCLE_TYPES.length) {
      for (i = 0; i < chips.length; i += 1) {
        var on = chips[i].getAttribute("data-type") === settings.type.id;
        chips[i].classList.toggle("is-on", on);
        if (on) {
          chips[i].classList.remove("is-on");
          void chips[i].offsetWidth;
          chips[i].classList.add("is-on");
        }
      }
      return;
    }
    var html = "";
    for (i = 0; i < CYCLE_TYPES.length; i += 1) {
      var type = global.DangerConfig.getContentType(CYCLE_TYPES[i]);
      html += '<div class="type-chip' + (type.id === settings.type.id ? " is-on" : "") +
        '" data-type="' + type.id + '">' + type.shortName + "</div>";
    }
    rail.innerHTML = html;
  }

  function flashSwap(ids) {
    ids.forEach(function (id) {
      var el = $(id);
      if (!el) return;
      el.classList.remove("is-swap");
      void el.offsetWidth;
      el.classList.add("is-swap");
    });
  }

  function applyChrome(settings, withSwap) {
    var screen = $("stage");
    screen.classList.toggle("is-header-off", !settings.showHeader);
    screen.classList.toggle("is-title-off", !settings.showTitle);
    screen.classList.toggle("is-pref-off", !settings.showPrefName);
    screen.classList.toggle("is-legend-off", !settings.showLegend);
    screen.classList.toggle("is-updated-off", !settings.showUpdated);
    screen.classList.toggle("is-panel-off", !settings.showPanel);
    $("info-panel").hidden = !settings.showPanel;
    screen.classList.toggle("is-cycling", !!settings.cycleTypes);
    $("content-title").textContent = settings.pref.name + "｜" + settings.type.name;
    $("pref-name").textContent = settings.pref.name;
    $("panel-area").textContent = settings.pref.name;
    $("panel-hint").textContent = settings.cycleTypes
      ? settings.type.name + "　5秒ごとに自動切替"
      : settings.type.name;
    $("panel-pref").textContent = settings.pref.name;
    document.title = settings.type.name + "｜" + settings.pref.name;
    renderTypeRail(settings);
    if (withSwap !== false) flashSwap(["content-title", "panel-area", "panel-hint"]);
  }

  function setStatus(kind, text) {
    var el = $("status");
    if (!el) return;
    el.className = "status is-" + kind;
    el.textContent = text;
  }

  function heldSnapshot(typeId) {
    return state.snapshots[typeId] || global.KikikuruApi.getLastGood(typeId) || null;
  }

  function applySnapshot(snapshot) {
    if (!snapshot) return;
    state.snapshots[snapshot.type] = snapshot;
    if (snapshot.type !== state.settings.type.id) return;
    state.snapshot = snapshot;
    var label = snapshot.updatedLabel || "—";
    if ($("updated-time")) $("updated-time").textContent = label === "—" ? "—" : label + "更新";
    if ($("panel-updated")) $("panel-updated").textContent = label;
    global.DangerMap.setRiskTiles(snapshot.tileUrl);
  }

  function showType(typeId) {
    state.settings.type = global.DangerConfig.getContentType(typeId);
    applyChrome(state.settings);
    applySnapshot(heldSnapshot(typeId));
  }

  function nextCycleType() {
    var current = state.settings.type.id;
    var index = CYCLE_TYPES.indexOf(current);
    showType(CYCLE_TYPES[(index + 1) % CYCLE_TYPES.length]);
  }

  function startCycle() {
    if (state.cycleTimer) {
      clearInterval(state.cycleTimer);
      state.cycleTimer = null;
    }
    if (!state.settings.cycleTypes) return;
    state.cycleTimer = setInterval(nextCycleType, global.DangerConfig.CONFIG.cycleMs);
  }

  function prefetchHeldRisks() {
    var jobs = [];
    var i;
    for (i = 0; i < CYCLE_TYPES.length; i += 1) {
      var snap = heldSnapshot(CYCLE_TYPES[i]);
      if (snap && global.DangerMap.prefetchRisk) {
        jobs.push(Promise.resolve(global.DangerMap.prefetchRisk(snap.tileUrl)).catch(function () {
          return null;
        }));
      }
    }
    return Promise.all(jobs);
  }

  function seedHeld() {
    var i;
    for (i = 0; i < CYCLE_TYPES.length; i += 1) {
      var cached = global.KikikuruApi.getLastGood(CYCLE_TYPES[i]);
      if (cached && !state.snapshots[CYCLE_TYPES[i]]) state.snapshots[CYCLE_TYPES[i]] = cached;
    }
  }

  function refreshAll() {
    if (state.fetching) return state.fetchPromise || Promise.resolve();
    state.fetching = true;
    state.fetchPromise = global.KikikuruApi.fetchAll().then(function (bundle) {
      var id;
      for (id in bundle) {
        if (Object.prototype.hasOwnProperty.call(bundle, id)) state.snapshots[id] = bundle[id];
      }
      setStatus("ok", "最新");
      applySnapshot(heldSnapshot(state.settings.type.id));
      return prefetchHeldRisks().catch(function () { return null; });
    }).then(function () {
      applySnapshot(heldSnapshot(state.settings.type.id));
      state.fetching = false;
    }, function () {
      seedHeld();
      applySnapshot(heldSnapshot(state.settings.type.id));
      if (heldSnapshot(state.settings.type.id)) setStatus("ok", "最新");
      else setStatus("error", "最新データ取得に失敗しました");
      state.fetching = false;
    });
    return state.fetchPromise;
  }

  function applyAdminMessage(data) {
    if (data.pref) {
      var next = global.DangerPrefectures.getPrefecture(data.pref);
      if (next.id !== state.settings.pref.id) {
        state.settings.pref = next;
        applyChrome(state.settings, false);
        global.DangerMap.setPrefecture(next).then(function () {
          prefetchHeldRisks();
          applySnapshot(heldSnapshot(state.settings.type.id));
        });
      }
    }

    var flags = ["showTitle", "showPrefName", "showLegend", "showUpdated", "showHeader", "showPanel"];
    var changed = false;
    var i;
    for (i = 0; i < flags.length; i += 1) {
      if (typeof data[flags[i]] === "boolean" && state.settings[flags[i]] !== data[flags[i]]) {
        state.settings[flags[i]] = data[flags[i]];
        changed = true;
      }
    }
    if (typeof data.cycle === "boolean" && state.settings.cycleTypes !== data.cycle) {
      state.settings.cycleTypes = data.cycle;
      changed = true;
      startCycle();
    }
    if (data.type) showType(data.type);
    else if (changed) applyChrome(state.settings, false);
  }

  function boot() {
    var settings = readSettings();
    if (!settings) return;
    state.settings = settings;

    fitStage();
    renderLegend();
    applyChrome(settings, false);
    seedHeld();
    applySnapshot(heldSnapshot(settings.type.id));
    document.documentElement.classList.remove("is-boot");

    global.DangerMap.create("map", settings.pref).then(function () {
      applySnapshot(heldSnapshot(settings.type.id));
      global.DangerMap.invalidate();
      return refreshAll();
    }).then(function () {
      startCycle();
    });

    global.addEventListener("message", function (event) {
      if (event.origin !== global.location.origin) return;
      if (!event.data || event.data.source !== "kikikuru-admin") return;
      applyAdminMessage(event.data);
    });

    state.timer = setInterval(refreshAll, global.DangerConfig.CONFIG.refreshMs);

    global.addEventListener("resize", function () {
      fitStage();
      global.DangerMap.invalidate();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})(window);
