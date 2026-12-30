(function () {

  function monacoApi() {
    if (window.__ptafFilterMonaco) {
      return window.__ptafFilterMonaco;
    }
    const chunk = window.webpackChunkwaf_ui_ng;
    if (!chunk || typeof chunk.push !== "function") {
      return null;
    }
    let req = window.__ptafFilterRequire;
    if (!req) {
      try {
        chunk.push([["ptaf-fb-monaco"], {}, function (next) {
          req = next;
        }]);
        window.__ptafFilterRequire = req;
      } catch (error) {
        return null;
      }
    }
    const cache = (req && req.c) || {};
    for (const id in cache) {
      const exp = cache[id] && cache[id].exports;
      if (exp && exp.editor && typeof exp.editor.getEditors === "function") {
        window.__ptafFilterMonaco = exp.editor;
        return exp.editor;
      }
    }
    return null;
  }

  function filterInputHost() {
    return document.querySelector("ptaf-filter-input")
      || document.querySelector("ptaf-events-filter ptaf-monaco-editor")
      || document.querySelector("ptaf-events-filter");
  }

  function filterMonacoNode() {
    return document.querySelector("ptaf-filter-input .monaco-editor")
      || document.querySelector("ptaf-events-filter .monaco-editor");
  }

  function filterViewLines() {
    return document.querySelector("ptaf-filter-input .view-lines")
      || document.querySelector("ptaf-events-filter .view-lines");
  }

  function clickNativeApply() {
    const host = document.querySelector("ptaf-events-filter");
    if (!host) {
      return false;
    }
    const named = host.querySelector("ptaf-button.filter-apply button, button.filter-apply");
    const button = named || Array.prototype.find.call(host.querySelectorAll("button"), function (item) {
      return /^(Apply|Применить)$/i.test((item.textContent || "").replace(/\s+/g, " ").trim());
    });
    if (!button) {
      return false;
    }
    button.disabled = false;
    button.click();
    return true;
  }

  function editor() {
    const api = monacoApi();
    const node = filterMonacoNode();
    if (!api || !node || typeof api.getEditors !== "function") {
      return null;
    }
    const list = api.getEditors();
    for (let index = 0; index < list.length; index += 1) {
      if (list[index].getDomNode && list[index].getDomNode() === node) {
        return list[index];
      }
    }
    return null;
  }

  function zoneTasks(node, name) {
    if (!node) {
      return [];
    }
    const keys = [
      "__zone_symbol__" + name + "false",
      "__zone_symbol__" + name + "true",
      "__zone_symbol__" + name,
    ];
    const found = [];
    for (let keyIndex = 0; keyIndex < keys.length; keyIndex += 1) {
      const raw = node[keys[keyIndex]];
      if (!raw) {
        continue;
      }
      const list = Array.isArray(raw) ? raw : (raw.callback || raw.invoke ? [raw] : []);
      for (let index = 0; index < list.length; index += 1) {
        found.push(list[index]);
      }
    }
    return found;
  }

  function listenerFn(task) {
    const callback = task && (task.callback || task.invoke);
    if (typeof callback !== "function") {
      return null;
    }
    let source = "";
    try {
      source = Function.prototype.toString.call(callback);
    } catch (error) {
      source = "";
    }
    if (source.indexOf("__ngUnwrap__") !== -1) {
      try {
        const step = callback.call(task, "__ngUnwrap__");
        if (typeof step === "function") {
          let nested = "";
          try {
            nested = Function.prototype.toString.call(step);
          } catch (error) {
            nested = "";
          }
          if (nested.indexOf("__ngUnwrap__") !== -1) {
            const inner = step.call(task, Function);
            if (typeof inner === "function") {
              return inner;
            }
          }
          return step;
        }
      } catch (error) {
        /* the zone wrapper itself can still deliver the event */
      }
    }
    return function () {
      return callback.apply(task, arguments);
    };
  }

  function listeners(name) {
    const hosts = [
      document.querySelector("ptaf-filter-input"),
      document.querySelector("ptaf-events-filter ptaf-monaco-editor"),
      document.querySelector("ptaf-events-filter"),
    ];
    const found = [];
    const seen = [];
    hosts.forEach((input) => {
      if (!input || seen.indexOf(input) !== -1) {
        return;
      }
      seen.push(input);
      zoneTasks(input, name).forEach((task) => {
        const fn = listenerFn(task);
        if (fn) {
          found.push(fn);
        }
      });
    });
    return found;
  }

  function zoneShape(node, name) {
    const raw = node && node["__zone_symbol__" + name + "false"];
    if (raw == null) {
      return name + "=missing";
    }
    if (Array.isArray(raw)) {
      const task = raw[0];
      const callback = task && (task.callback || task.invoke);
      return name + "=array:" + raw.length + " cb=" + typeof callback;
    }
    return name + "=" + typeof raw;
  }

  let lviewGetter = null;
  let lviewReport = "";

  function looksLikeLView(value) {
    return Array.isArray(value) && value.length > 20;
  }

  function describeValue(value) {
    if (value == null) {
      return "null";
    }
    if (Array.isArray(value)) {
      return "array:" + value.length;
    }
    return typeof value;
  }

  function webpackRuntimes() {
    const found = [];
    const names = Object.keys(window);
    for (let index = 0; index < names.length; index += 1) {
      if (names[index].indexOf("webpackChunk") !== 0) {
        continue;
      }
      const chunk = window[names[index]];
      if (!chunk || typeof chunk.push !== "function") {
        found.push({ name: names[index], modules: -1, req: null });
        continue;
      }
      let req = null;
      try {
        chunk.push([["ptaf-fb-lview-" + index], {}, function (next) {
          req = next;
        }]);
      } catch (error) {
        req = null;
      }
      found.push({
        name: names[index],
        modules: req && req.c ? Object.keys(req.c).length : 0,
        req,
      });
    }
    return found;
  }

  function rememberLView(id) {
    if (lviewReport) {
      try {
        return lviewGetter ? lviewGetter(id) : null;
      } catch (error) {
        return null;
      }
    }
    if (lviewGetter) {
      try {
        const cached = lviewGetter(id);
        if (looksLikeLView(cached)) {
          return cached;
        }
      } catch (error) {
        lviewGetter = null;
      }
    }
    const runtimes = webpackRuntimes();
    const seen = new Set();
    let tested = 0;
    let maps = 0;
    const hits = [];
    const consider = (fn) => {
      if (lviewGetter || typeof fn !== "function" || fn.length > 1 || seen.has(fn) || tested > 800) {
        return;
      }
      seen.add(fn);
      let source = "";
      try {
        source = Function.prototype.toString.call(fn);
      } catch (error) {
        return;
      }
      if (source.length > 400 || source.indexOf(".get(") === -1 || source.indexOf(".set(") !== -1 || source.indexOf(".delete(") !== -1) {
        return;
      }
      tested += 1;
      try {
        const value = fn(id);
        const kind = describeValue(value);
        if (kind !== "null" && kind !== "undefined") {
          if (hits.length < 8) {
            hits.push(kind);
          }
        }
        if (looksLikeLView(value)) {
          lviewGetter = fn;
        }
      } catch (error) {
        if (hits.length < 8) {
          hits.push("throw");
        }
      }
    };
    const visit = (exp, depth) => {
      if (!exp || depth > 4 || lviewGetter || tested > 800) {
        return;
      }
      if (typeof exp === "function") {
        consider(exp);
        return;
      }
      if (typeof exp !== "object" || seen.has(exp)) {
        return;
      }
      seen.add(exp);
      if (typeof exp.get === "function" && typeof exp.size === "number") {
        maps += 1;
        try {
          const value = exp.get(id);
          const kind = describeValue(value);
          if (kind !== "null" && kind !== "undefined" && hits.length < 8) {
            hits.push("map:" + kind);
          }
          if (looksLikeLView(value)) {
            const reading = exp;
            lviewGetter = function (next) {
              return reading.get(next);
            };
          }
        } catch (error) {
          /* not the view registry */
        }
      }
      const keys = Object.keys(exp);
      for (let index = 0; index < keys.length && index < 80 && !lviewGetter && tested <= 800; index += 1) {
        try {
          visit(exp[keys[index]], depth + 1);
        } catch (error) {
          /* a getter on the export can throw */
        }
      }
    };
    for (let index = 0; index < runtimes.length; index += 1) {
      const cache = runtimes[index].req && runtimes[index].req.c;
      if (!cache) {
        continue;
      }
      const moduleIds = Object.keys(cache);
      for (let moduleIndex = 0; moduleIndex < moduleIds.length && !lviewGetter && tested <= 800; moduleIndex += 1) {
        const module = cache[moduleIds[moduleIndex]];
        visit(module && module.exports, 0);
      }
    }
    lviewReport = [
      "chunks=" + (runtimes.map((item) => item.name + ":" + item.modules).join(",") || "none"),
      "tested=" + tested,
      "maps=" + maps,
      "hits=" + (hits.join(",") || "none"),
      "ng=" + typeof window.ng,
    ].join(" ");
    if (!lviewGetter) {
      return null;
    }
    try {
      const view = lviewGetter(id);
      return looksLikeLView(view) ? view : null;
    } catch (error) {
      return null;
    }
  }

  function lviewById(id) {
    if (typeof id !== "number") {
      return null;
    }
    return rememberLView(id);
  }

  function domProbe() {
    const input = filterInputHost();
    const host = document.querySelector("ptaf-events-filter");
    const keys = input ? Object.keys(input).filter((key) => key.indexOf("__") === 0).slice(0, 10) : [];
    let numbers = 0;
    let arrays = 0;
    let objects = 0;
    const ids = [];
    const nodes = host ? [host].concat(Array.prototype.slice.call(host.querySelectorAll("*"), 0, 250)) : [];
    for (let index = 0; index < nodes.length; index += 1) {
      const context = nodes[index].__ngContext__;
      if (typeof context === "number") {
        numbers += 1;
        if (ids.length < 8 && ids.indexOf(context) < 0) {
          ids.push(context);
        }
      } else if (Array.isArray(context)) {
        arrays += 1;
      } else if (context && typeof context === "object") {
        objects += 1;
      }
    }
    const lines = filterViewLines();
    return [
      "monacoNode=" + Boolean(filterMonacoNode()),
      "lines=" + (lines ? normalize(lines.innerText).length : 0),
      "ctx n=" + numbers + " a=" + arrays + " o=" + objects,
      "ids=" + (ids.join(",") || "none"),
      "keys=" + (keys.join(",") || "none"),
      zoneShape(input, "filterChange"),
      zoneShape(input, "apply"),
    ].join(" ");
  }

  function viewsOf(node) {
    const views = [];
    const context = node && node.__ngContext__;
    if (Array.isArray(context)) {
      views.push(context);
    } else if (context && Array.isArray(context.lView)) {
      views.push(context.lView);
    } else if (typeof context === "number") {
      const view = lviewById(context);
      if (view) {
        views.push(view);
      }
    }
    return views;
  }

  function componentOn(node, method) {
    const views = viewsOf(node);
    for (let viewIndex = 0; viewIndex < views.length; viewIndex += 1) {
      const list = views[viewIndex];
      for (let index = 0; index < list.length; index += 1) {
        const item = list[index];
        if (item && typeof item[method] === "function") {
          return item;
        }
        if (!looksLikeLView(item)) {
          continue;
        }
        for (let nested = 0; nested < item.length; nested += 1) {
          const child = item[nested];
          if (child && typeof child[method] === "function") {
            return child;
          }
        }
      }
    }
    return null;
  }

  function normalize(text) {
    return String(text || "").replace(/\u00a0/g, " ").replace(/\s*\n\s*/g, " ").trim();
  }

  function readText() {
    const current = editor();
    if (current && typeof current.getValue === "function") {
      return normalize(current.getValue());
    }
    const lines = filterViewLines();
    return lines ? normalize(lines.innerText) : "";
  }

  function findComponent(method) {
    const nodes = [];
    const input = filterInputHost();
    for (let node = input; node; node = node.parentElement) {
      nodes.push(node);
    }
    const host = document.querySelector("ptaf-events-filter");
    if (host) {
      nodes.push(host);
      const nested = host.querySelectorAll("*");
      for (let index = 0; index < nested.length; index += 1) {
        nodes.push(nested[index]);
      }
    }
    for (let index = 0; index < nodes.length; index += 1) {
      const found = componentOn(nodes[index], method);
      if (found) {
        return found;
      }
    }
    return null;
  }

  function writeEditor(field, text) {
    const monaco = (field && field._editor) || editor();
    if (!monaco || typeof monaco.setValue !== "function") {
      return;
    }
    if (field) {
      field._suppressEditorChangeModelContentHook = true;
    }
    try {
      if (monaco.getValue() !== text) {
        monaco.setValue(text);
      }
      if (field) {
        field._currentFilter = text;
        if (field._isFilterEmpty$ && typeof field._isFilterEmpty$.next === "function") {
          field._isFilterEmpty$.next(text === "");
        }
      }
    } catch (error) {
      /* the page state is already the new expression */
    }
    if (field) {
      field._suppressEditorChangeModelContentHook = false;
    }
  }

  function guardApply(parent) {
    if (parent.__ptafApplyGuard || typeof parent._applyValidFilter !== "function") {
      return;
    }
    const original = parent._applyValidFilter;
    parent._applyValidFilter = function (value) {
      const wanted = this.__ptafWantedFilter;
      const shown = value == null ? "" : String(value);
      const short = shown.length > 180 ? shown.slice(0, 180) + "…" : shown;
      if (wanted != null && value !== wanted) {
        window.postMessage({
          source: "ptaf-filter-bar",
          debug: "применение отброшено «" + short + "»",
        }, window.location.origin);
        return;
      }
      window.postMessage({
        source: "ptaf-filter-bar",
        debug: "применение принято «" + short + "»",
      }, window.location.origin);
      return original.call(this, value);
    };
    parent.__ptafApplyGuard = true;
  }

  function applyText(parent, text) {
    let wanted = text;
    if (typeof parent._normalizeFilter === "function") {
      try {
        wanted = parent._normalizeFilter(text);
      } catch (error) {
        wanted = text;
      }
    }
    parent.__ptafWantedFilter = wanted;
    const token = {};
    parent.__ptafWantedToken = token;
    setTimeout(() => {
      if (parent.__ptafWantedToken === token) {
        parent.__ptafWantedFilter = null;
      }
    }, 3000);
    parent._updateFilterState(text);
    if (parent._status$ && parent._status$.value === "loading") {
      parent._status$.next("ready");
    }
    parent._triggerApply();
  }

  function clip(value) {
    const text = value == null ? "" : String(value);
    return text.length > 180 ? text.slice(0, 180) + "…" : text;
  }

  function contextKind(node) {
    const context = node && node.__ngContext__;
    if (context == null) {
      return "none";
    }
    if (typeof context === "number") {
      return lviewById(context) ? "number:" + context + ":lview" : "number:" + context + ":missing";
    }
    if (Array.isArray(context)) {
      return "array:" + context.length;
    }
    if (context.lView && typeof context.lView.length === "number") {
      return "lview:" + context.lView.length;
    }
    return typeof context;
  }

  function snapshot(parent, field) {
    const monaco = (field && field._editor) || editor();
    let value = "";
    try {
      value = monaco && typeof monaco.getValue === "function" ? normalize(monaco.getValue()) : "";
    } catch (error) {
      value = "read-error:" + (error && error.message ? error.message : "");
    }
    return {
      status: parent && parent._status$ ? parent._status$.value : null,
      state: parent && parent._filterState$ ? clip(parent._filterState$.value) : null,
      applied: parent && parent._currentAppliedFilter$ ? clip(parent._currentAppliedFilter$.value) : null,
      wanted: parent ? clip(parent.__ptafWantedFilter) : "",
      editor: clip(value),
      syntax: parent && parent.syntaxErrors ? parent.syntaxErrors.length : null,
      backend: parent ? clip(parent.backendErrorMessage) : "",
    };
  }

  function summarize(info) {
    const before = info.before || {};
    const after = info.after || {};
    return [
      "build=" + (info.build || "?"),
      "path=" + (info.path || "?"),
      "ok=" + info.ok,
      "status " + before.status + " → " + (after.status == null ? before.status : after.status),
      "state «" + (before.state || "") + "» → «" + (after.state == null ? "" : after.state) + "»",
      "applied «" + (before.applied || "") + "» → «" + (after.applied == null ? "" : after.applied) + "»",
      "editor «" + (after.editor || before.editor || "") + "»",
      "syntax=" + (after.syntax == null ? before.syntax : after.syntax),
      "backend «" + (after.backend || before.backend || "") + "»",
      "input=" + info.input,
      "host=" + info.host,
      "context=" + (info.context || ""),
      "listeners=" + (info.change == null ? "" : info.change + "/" + info.apply),
      "error «" + (info.error || "") + "»",
      "probe «" + (info.probe || "") + "»",
    ].join(" | ");
  }

  function postDebug(line) {
    window.postMessage({ source: "ptaf-filter-bar", debug: line }, window.location.origin);
  }

  function pageBuild() {
    const root = document.documentElement;
    return (root && root.dataset.ptafFilterBuild) || "";
  }

  function writeText(text) {
    const info = {
      build: pageBuild(),
      path: "",
      ok: false,
      input: Boolean(filterInputHost()),
      host: Boolean(document.querySelector("ptaf-events-filter")),
      context: contextKind(filterInputHost()),
    };
    info.probe = [lviewReport, domProbe()].filter(Boolean).join(" ");
    try {
      const parent = findComponent("_triggerApply");
      const field = findComponent("handleClearButtonClick");
      info.before = snapshot(parent, field);
      if (parent && typeof parent._updateFilterState === "function") {
        info.path = "state";
        writeEditor(field, text);
        guardApply(parent);
        applyText(parent, text);
        info.after = snapshot(parent, field);
        info.ok = true;
      } else {
        const change = listeners("filterChange");
        const apply = listeners("apply");
        info.change = change.length;
        info.apply = apply.length;
        if (!change.length || !apply.length) {
          info.path = "native-apply";
          writeEditor(field, text);
          info.ok = clickNativeApply();
          info.after = snapshot(parent, field);
        } else {
          info.path = "zone";
          change.forEach((fn) => fn(text));
          apply.forEach((fn) => fn());
          info.after = snapshot(parent, field);
          info.ok = true;
        }
      }
    } catch (error) {
      info.path = info.path || "throw";
      info.error = error && error.message ? error.message : String(error);
      info.ok = false;
    }
    const line = summarize(info);
    window.__ptafFilterDebug = line;
    try {
      document.documentElement.setAttribute("data-ptaf-filter-debug", line);
    } catch (error) {
      /* the content script still receives the message below */
    }
    postDebug("запись " + line);
    setTimeout(() => {
      try {
        const parent = findComponent("_triggerApply");
        const field = findComponent("handleClearButtonClick");
        postDebug("позже " + summarize({
          build: pageBuild(),
          path: "peek",
          ok: true,
          before: snapshot(parent, field),
          after: {},
          input: info.input,
          host: info.host,
          context: info.context,
        }));
      } catch (error) {
        postDebug("позже error " + (error && error.message ? error.message : error));
      }
    }, 1200);
    return info.ok;
  }

  window.__ptafFilterRead = readText;
  window.__ptafFilterWrite = writeText;
  if (window.__ptafFilterBarPage) {
    return;
  }
  window.__ptafFilterBarPage = true;
  if (document.documentElement) {
    document.documentElement.dataset.ptafFilterPage = "1";
  }

  document.documentElement.addEventListener("ptaf-filter-command", function () {
    const root = document.documentElement;
    const op = root.getAttribute("data-ptaf-filter-op");
    try {
      if (op === "install") {
        if (window.__ptafFilterSeen) {
          window.postMessage({
            source: "ptaf-filter-bar",
            installation: window.__ptafFilterInstall || "",
          }, window.location.origin);
        }
        return;
      }
      if (op === "read") {
        root.setAttribute("data-ptaf-filter-text", window.__ptafFilterRead());
        root.setAttribute("data-ptaf-filter-result", "1");
        return;
      }
      if (op === "write") {
        const ok = window.__ptafFilterWrite(root.getAttribute("data-ptaf-filter-text") || "");
        root.setAttribute("data-ptaf-filter-result", ok ? "1" : "0");
      }
    } catch (error) {
      root.setAttribute("data-ptaf-filter-result", "0");
      root.setAttribute("data-ptaf-filter-debug", "throw «" + (error && error.message ? error.message : error) + "»");
    }
  });

  const open = XMLHttpRequest.prototype.open;
  const send = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function (method, url) {
    try {
      this.__ptafFilterUrl = url;
    } catch (error) {
      /* some request objects reject extra fields */
    }
    return open.apply(this, arguments);
  };

  function decodeRequestUrl(url) {
    const text = String(url || "");
    try {
      return decodeURIComponent(text);
    } catch (error) {
      return text;
    }
  }

  function noteFilterInstall(url) {
    const text = String(url || "");
    if (text.indexOf("/threats/events/") === -1) {
      return;
    }
    const match = text.match(/\/installation\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/proxy\/threats\/events\//i);
    const next = match ? match[1] : "";
    const changed = window.__ptafFilterInstall !== next || !window.__ptafFilterSeen;
    window.__ptafFilterSeen = true;
    window.__ptafFilterInstall = next;
    if (!changed) {
      return;
    }
    window.postMessage({ source: "ptaf-filter-bar", installation: next }, window.location.origin);
  }

  try {
    const chosen = new URLSearchParams(window.location.search).get("installationId");
    if (chosen) {
      noteFilterInstall(`/installation/${chosen}/proxy/threats/events/`);
    }
  } catch (error) {
    /* the page address has no installation */
  }

  XMLHttpRequest.prototype.send = function (body) {
    try {
      const url = decodeRequestUrl(this.__ptafFilterUrl || "");
      noteFilterInstall(url);
      if ((url.indexOf("validate_filter") !== -1 || url.indexOf("events_query") !== -1) && typeof body === "string") {
        let filter = "";
        try {
          const parsed = JSON.parse(body);
          filter = parsed && parsed.filter != null ? String(parsed.filter) : "";
        } catch (error) {
          filter = "";
        }
        const kind = url.indexOf("validate_filter") !== -1 ? "validate_filter" : "events_query";
        const shown = filter.length > 180 ? filter.slice(0, 180) + "…" : filter;
        this.addEventListener("loadend", function () {
          const line = kind + " HTTP " + this.status + " «" + shown + "»";
          if (window.__ptafFilterLastXhr === line) {
            return;
          }
          window.__ptafFilterLastXhr = line;
          window.postMessage({ source: "ptaf-filter-bar", debug: line }, window.location.origin);
        });
      }
      if (url.indexOf("/threats/events/") !== -1 && typeof body === "string" && body.indexOf("timerange") !== -1) {
        const parsed = JSON.parse(body);
        const range = parsed && parsed.timerange;
        if (range && range.start != null) {
          window.postMessage({
            source: "ptaf-filter-bar",
            timerange: {
              start: range.start,
              end: range.end == null ? null : range.end,
            },
          }, window.location.origin);
        }
      }
    } catch (error) {
      /* not an events query */
    }
    return send.apply(this, arguments);
  };

  try {
    window.postMessage({ source: "ptaf-filter-bar", debug: "скрипт фильтра загружен" }, window.location.origin);
  } catch (error) {
    /* the page marker is already set */
  }
}());
