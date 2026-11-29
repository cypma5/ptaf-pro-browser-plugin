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

  function editor() {
    const api = monacoApi();
    const node = document.querySelector("ptaf-filter-input .monaco-editor");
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

  function listeners(name) {
    const input = document.querySelector("ptaf-filter-input");
    const tasks = input && input["__zone_symbol__" + name + "false"];
    const found = [];
    if (!tasks) {
      return found;
    }
    for (let index = 0; index < tasks.length; index += 1) {
      try {
        const task = tasks[index];
        const unwrapped = task && task.callback && task.callback("__ngUnwrap__");
        const fn = typeof unwrapped === "function" ? unwrapped(Function) : null;
        if (typeof fn === "function") {
          found.push(fn);
        }
      } catch (error) {
        /* another listener on the same output can still apply */
      }
    }
    return found;
  }

  function componentOn(node, method) {
    const context = node && node.__ngContext__;
    const list = context && context.lView ? context.lView : context;
    if (!list || typeof list.length !== "number") {
      return null;
    }
    for (let index = 0; index < list.length; index += 1) {
      const item = list[index];
      if (item && typeof item[method] === "function") {
        return item;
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
    const lines = document.querySelector("ptaf-filter-input .view-lines");
    return lines ? normalize(lines.innerText) : "";
  }

  function findComponent(method) {
    const nodes = [];
    const input = document.querySelector("ptaf-filter-input");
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
    if (!context) {
      return "none";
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
    ].join(" | ");
  }

  function postDebug(line) {
    window.postMessage({ source: "ptaf-filter-bar", debug: line }, window.location.origin);
  }

  function writeText(text) {
    const info = {
      build: "1.0.190",
      path: "",
      ok: false,
      input: Boolean(document.querySelector("ptaf-filter-input")),
      host: Boolean(document.querySelector("ptaf-events-filter")),
      context: contextKind(document.querySelector("ptaf-filter-input")),
    };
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
          info.path = "no-listeners";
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
          build: "1.0.190",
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

  document.documentElement.addEventListener("ptaf-filter-command", function () {
    const root = document.documentElement;
    const op = root.getAttribute("data-ptaf-filter-op");
    try {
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

  XMLHttpRequest.prototype.send = function (body) {
    try {
      const url = String(this.__ptafFilterUrl || "");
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
}());
