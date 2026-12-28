const DASH_HEALTH_REFRESH_MS = 30000;
const DASH_HEALTH_HOUR = 3600;
const DASH_HEALTH_TWO_HOURS = 2 * DASH_HEALTH_HOUR;
const DASH_HEALTH_DAY = 24 * DASH_HEALTH_HOUR;
const DASH_HEALTH_LOAD = 300;
const DASH_HEALTH_POOL = 4;
const DASH_HEALTH_APP_FALLBACK = "/conf-scheme/applications";
const DASH_HEALTH_PROFILE_FALLBACK = "/conf-scheme/traffic_profiles";

const DASH_HEALTH_ORDER = { red: 0, yellow: 1, gray: 2, green: 3, muted: 4 };

const DASH_HEALTH_BYTES = [
  { name: "bps", kind: "bps" },
  { name: "bandwidth", kind: "rate" },
  { name: "throughput", kind: "rate" },
  { name: "traffic", kind: "rate" },
  { name: "bytes", kind: "counter" },
  { name: "bytes_sent", kind: "counter" },
  { name: "response_bytes", kind: "counter" },
];

const DASH_HEALTH_LATENCY = [
  "response_time",
  "avg_response_time",
  "latency",
  "upstream_response_time",
  "request_time",
];

const DASH_HEALTH_GROUPED = ["response_codes", "status_codes", "responses_by_code"];

const DASH_HEALTH_FILTERS = [
  { id: "", label: "Все" },
  { id: "red", label: "Красные" },
  { id: "yellow", label: "Жёлтые" },
  { id: "gray", label: "Серые" },
  { id: "green", label: "Зелёные" },
];

let dashHealthActive = false;
let dashHealthToken = 0;
let dashHealthTimer = 0;
let dashHealthInstall = "";
let dashHealthTouched = false;
let dashHealthFilter = "";
let dashHealthCards = [];
let dashHealthNote = "";
let dashHealthTheme = null;
let dashHealthLogLines = [];
let dashHealthLogSeen = 0;
const dashHealthProbes = new Map();

function dashHealthAlive(token) {
  return dashHealthActive && token === dashHealthToken;
}

function dashHealthFollowInstall() {
  if (dashHealthTouched) {
    return;
  }
  try {
    dashHealthInstall = typeof filterBarInstall === "string" ? filterBarInstall : "";
  } catch (error) {
    dashHealthInstall = "";
  }
}

function dashHealthUrl(path, install) {
  const chosen = install == null ? dashHealthInstall : install;
  const clean = String(path || "").replace(/^\//, "");
  if (!chosen) {
    return `/${clean}`;
  }
  const cut = clean.indexOf("?");
  const route = cut === -1 ? clean : clean.slice(0, cut);
  const query = cut === -1 ? "" : clean.slice(cut);
  return `/installation/${chosen}/proxy/${encodeURIComponent(route)}${query}`;
}

function dashHealthDisarm() {
  if (dashHealthTimer) {
    clearInterval(dashHealthTimer);
    dashHealthTimer = 0;
  }
}

function dashHealthArm(theme) {
  dashHealthDisarm();
  if (!dashHealthActive) {
    return;
  }
  dashHealthTimer = setInterval(() => {
    if (dashHealthActive) {
      dashHealthLoad(theme);
    }
  }, DASH_HEALTH_REFRESH_MS);
}

function dashHealthErrorText(error) {
  if (typeof dashErrorText === "function") {
    return dashErrorText(error);
  }
  return (error && error.message) || "Не удалось прочитать данные";
}

function dashHealthItems(body) {
  if (typeof dashItems === "function") {
    return dashItems(body);
  }
  if (Array.isArray(body)) {
    return body;
  }
  return body && Array.isArray(body.items) ? body.items : [];
}

function dashHealthPoints(payload) {
  const points = typeof dashOvPoints === "function" ? dashOvPoints(payload) : [];
  return points.map((point) => ({
    time: point.time > 1e12 ? point.time / 1000 : point.time,
    value: point.value,
  }));
}

function dashHealthParse(payload) {
  if (payload && payload.value != null && !Array.isArray(payload.items) && !Array.isArray(payload)) {
    const value = Number(payload.value);
    if (Number.isFinite(value)) {
      return { kind: "scalar", value, sum: value, points: [] };
    }
  }
  const points = dashHealthPoints(payload);
  const sum = points.reduce((total, point) => total + point.value, 0);
  return { kind: "series", value: sum, sum, points };
}

function dashHealthSumSince(parsed, start) {
  if (!parsed) {
    return 0;
  }
  if (parsed.kind === "scalar") {
    return parsed.value;
  }
  return parsed.points.filter((point) => point.time >= start).reduce((total, point) => total + point.value, 0);
}

function dashHealthRecentAvg(points, now) {
  const recent = points.filter((point) => point.time >= now - DASH_HEALTH_LOAD);
  const slice = recent.length ? recent : points.filter((point) => point.time >= now - DASH_HEALTH_TWO_HOURS).slice(-1);
  if (!slice.length) {
    return 0;
  }
  return slice.reduce((total, point) => total + point.value, 0) / slice.length;
}

function dashHealthAvg(parsed, now) {
  if (!parsed) {
    return null;
  }
  if (parsed.kind === "scalar") {
    return parsed.value;
  }
  if (!parsed.points.length) {
    return 0;
  }
  return dashHealthRecentAvg(parsed.points, now);
}

async function dashHealthSeriesFor(install, name, start, end, appId) {
  const body = { name, start, end };
  if (appId) {
    body.filters = { application_id: [appId] };
  }
  try {
    const data = await api(dashHealthUrl("/metrics/timeseries", install), { method: "POST", body });
    return { ok: true, status: 200, raw: data, parsed: dashHealthParse(data) };
  } catch (error) {
    return { ok: false, status: error && error.status, error, raw: null, parsed: null };
  }
}

function dashHealthMissing(status) {
  return status === 404 || status === 400 || status === 422;
}

async function dashHealthFirst(install, names, start, end) {
  for (let index = 0; index < names.length; index += 1) {
    const name = names[index];
    const result = await dashHealthSeriesFor(install, name, start, end, "");
    if (result.ok) {
      return name;
    }
    if (!dashHealthMissing(result.status)) {
      return "";
    }
  }
  return "";
}

function dashHealthCodeObject(data) {
  const candidates = [data, data && data.value, data && data.codes];
  if (data && Array.isArray(data.items) && data.items.length === 1) {
    candidates.push(data.items[0]);
  }
  for (let index = 0; index < candidates.length; index += 1) {
    const item = candidates[index];
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      continue;
    }
    const found = {};
    Object.keys(item).forEach((key) => {
      const match = String(key).match(/([1-5])(?:xx|0x)/i);
      if (!match) {
        return;
      }
      const count = Number(item[key]);
      if (Number.isFinite(count)) {
        found[`${match[1]}xx`] = (found[`${match[1]}xx`] || 0) + count;
      }
    });
    if (Object.keys(found).length) {
      return found;
    }
  }
  return null;
}

function dashHealthCodeCandidates(klass) {
  const digit = klass.slice(0, 1);
  return [
    `resp_${klass}`,
    `response_${klass}`,
    `status_${klass}`,
    `http_${klass}`,
    `core_resp_${digit}0x`,
  ];
}

function dashHealthLog(message) {
  const now = new Date();
  const stamp = `${String(now.getMinutes()).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")}.${String(now.getMilliseconds()).padStart(3, "0")}`;
  dashHealthLogLines.push(`${stamp}  ${message}`);
  if (dashHealthLogLines.length > 200) {
    const dropped = dashHealthLogLines.length - 200;
    dashHealthLogLines.splice(0, dropped);
    dashHealthLogSeen = Math.max(0, dashHealthLogSeen - dropped);
  }
  try {
    dashHealthLogSync();
  } catch (error) {
    // Строка уже сохранена, сбой отрисовки лога не останавливает чтение.
  }
}

function dashHealthLogPanel() {
  if (!dashHealthTheme) {
    return null;
  }
  const root = dashHealthTheme.querySelector(".ptaf-dash-health");
  if (!root) {
    return null;
  }
  let panel = root.querySelector(".ptaf-hl-log");
  if (panel) {
    return panel;
  }
  panel = document.createElement("div");
  panel.className = "ptaf-fb-debug ptaf-hl-log is-collapsed";
  const head = document.createElement("div");
  head.className = "ptaf-fb-debug-head";
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "ptaf-fb-debug-toggle";
  toggle.textContent = "Лог";
  toggle.setAttribute("aria-expanded", "false");
  const count = document.createElement("span");
  count.className = "ptaf-fb-debug-count";
  count.hidden = true;
  count.textContent = "0";
  toggle.append(count);
  toggle.addEventListener("click", () => {
    const open = panel.classList.toggle("is-open");
    panel.classList.toggle("is-collapsed", !open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      dashHealthLogSeen = dashHealthLogLines.length;
      count.hidden = true;
      count.textContent = "0";
      const body = panel.querySelector(".ptaf-fb-debug-log");
      if (body) {
        body.scrollTop = body.scrollHeight;
      }
    }
  });
  const clear = document.createElement("button");
  clear.type = "button";
  clear.className = "ptaf-fb-debug-clear";
  clear.textContent = "Очистить";
  clear.addEventListener("click", () => {
    dashHealthLogLines.length = 0;
    dashHealthLogSeen = 0;
    dashHealthLogSync();
  });
  const hide = document.createElement("button");
  hide.type = "button";
  hide.className = "ptaf-fb-debug-hide";
  hide.textContent = "Скрыть";
  hide.addEventListener("click", () => {
    panel.classList.remove("is-open");
    panel.classList.add("is-collapsed");
    toggle.setAttribute("aria-expanded", "false");
  });
  const copy = document.createElement("button");
  copy.type = "button";
  copy.className = "ptaf-fb-debug-copy";
  copy.textContent = "Скопировать лог";
  copy.addEventListener("click", () => {
    const text = dashHealthLogLines.join("\n");
    const finish = (ok) => {
      copy.textContent = ok ? "Скопировано" : "Не удалось";
      setTimeout(() => {
        if (copy.isConnected) {
          copy.textContent = "Скопировать лог";
        }
      }, 1200);
    };
    if (!text) {
      copy.textContent = "Пусто";
      setTimeout(() => {
        if (copy.isConnected) {
          copy.textContent = "Скопировать лог";
        }
      }, 1200);
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => finish(true)).catch(() => {
        finish(typeof copyWithTextarea === "function" && copyWithTextarea(text));
      });
      return;
    }
    finish(typeof copyWithTextarea === "function" && copyWithTextarea(text));
  });
  const actions = document.createElement("div");
  actions.className = "ptaf-fb-debug-actions";
  actions.append(toggle, hide, copy, clear);
  const title = document.createElement("span");
  title.className = "ptaf-fb-debug-title";
  title.textContent = "Лог состояния";
  head.append(title, actions);
  const body = document.createElement("pre");
  body.className = "ptaf-fb-debug-log";
  panel.append(head, body);
  root.append(panel);
  return panel;
}

function dashHealthLogSync() {
  const panel = dashHealthLogPanel();
  if (!panel) {
    return;
  }
  const log = panel.querySelector(".ptaf-fb-debug-log");
  if (log) {
    log.textContent = dashHealthLogLines.length ? `${dashHealthLogLines.join("\n")}\n` : "";
    log.scrollTop = log.scrollHeight;
  }
  const count = panel.querySelector(".ptaf-fb-debug-count");
  if (!count) {
    return;
  }
  const fresh = Math.max(0, dashHealthLogLines.length - dashHealthLogSeen);
  count.textContent = String(fresh);
  count.hidden = !panel.classList.contains("is-collapsed") || fresh === 0;
}

function dashHealthProbeText(probe) {
  if (!probe.rps) {
    return probe.failed ? `метрика rps: ${dashHealthErrorText(probe.failed)}` : "метрика rps отсутствует";
  }
  const codes = probe.grouped
    || (probe.codeNames ? Object.keys(probe.codeNames).map((klass) => `${klass}=${probe.codeNames[klass]}`).join(", ") : "нет");
  return `метрики: rps, brps ${probe.blocked || "нет"}, mbps ${probe.bytes ? probe.bytes.name : "нет"}, задержка ${probe.latency || "нет"}, коды ${codes}`;
}

function dashHealthResultText(draft) {
  const name = `«${draft.name}»`;
  if (draft.kind === "empty") {
    return `${name}: нет профиля трафика`;
  }
  if (draft.kind === "pods") {
    return `${name}: нет обработчиков, подов ${draft.pods.cores.length}, ${draft.pods.summary}`;
  }
  if (draft.kind === "silent-day") {
    return `${name}: нет трафика 24 часа`;
  }
  if (draft.kind === "silent-2h") {
    return `${name}: нет трафика 2 часа`;
  }
  if (draft.kind === "codes" && draft.codes) {
    return `${name}: 4xx ${dashHealthPercent(draft.codes.share4)}, 5xx ${dashHealthPercent(draft.codes.share5)}`;
  }
  if (draft.kind === "config" || draft.kind === "ok") {
    const load = draft.load || {};
    const mark = draft.kind === "ok" ? "ок" : `конфигурация ${draft.pods.summary}`;
    return `${name}: ${mark}, RPS ${dashHealthRate(load.rps)}, BRPS ${dashHealthRate(load.brps)}, Мбит/с ${dashHealthRate(load.mbps)}, задержка ${dashHealthLatencyText(load.latency)}`;
  }
  if (draft.kind === "no-metric") {
    return `${name}: нет метрики трафика`;
  }
  return `${name}: ${dashHealthErrorText(draft.error)}`;
}

async function dashHealthProbe(install) {
  const key = install || "";
  if (dashHealthProbes.has(key)) {
    const cached = dashHealthProbes.get(key);
    dashHealthLog(`метрики уже проверены: ${dashHealthProbeText(cached)}`);
    return cached;
  }
  const end = Math.floor(Date.now() / 1000);
  const start = end - DASH_HEALTH_LOAD;
  const probe = {
    rps: false,
    blocked: "",
    bytes: null,
    latency: "",
    grouped: "",
    codeNames: null,
    failed: null,
  };
  const rps = await dashHealthSeriesFor(install, "rps", start, end, "");
  if (!rps.ok) {
    if (rps.status === 404) {
      dashHealthProbes.set(key, probe);
      dashHealthLog(dashHealthProbeText(probe));
      return probe;
    }
    probe.failed = rps.error;
    dashHealthLog(dashHealthProbeText(probe));
    return probe;
  }
  probe.rps = true;
  const blocked = await dashHealthSeriesFor(install, "rps_blocked", start, end, "");
  probe.blocked = blocked.ok ? "rps_blocked" : "";
  for (let index = 0; index < DASH_HEALTH_BYTES.length; index += 1) {
    const candidate = DASH_HEALTH_BYTES[index];
    const result = await dashHealthSeriesFor(install, candidate.name, start, end, "");
    if (result.ok) {
      probe.bytes = candidate;
      break;
    }
    if (!dashHealthMissing(result.status)) {
      break;
    }
  }
  probe.latency = await dashHealthFirst(install, DASH_HEALTH_LATENCY, start, end);
  for (let index = 0; index < DASH_HEALTH_GROUPED.length; index += 1) {
    const name = DASH_HEALTH_GROUPED[index];
    const result = await dashHealthSeriesFor(install, name, start, end, "");
    if (result.ok && dashHealthCodeObject(result.raw)) {
      probe.grouped = name;
      break;
    }
    if (result.ok) {
      continue;
    }
    if (!dashHealthMissing(result.status)) {
      break;
    }
  }
  if (!probe.grouped) {
    const codeNames = {};
    const classes = ["1xx", "2xx", "3xx", "4xx", "5xx"];
    for (let index = 0; index < classes.length; index += 1) {
      const klass = classes[index];
      const name = await dashHealthFirst(install, dashHealthCodeCandidates(klass), start, end);
      if (name) {
        codeNames[klass] = name;
      }
    }
    probe.codeNames = Object.keys(codeNames).length ? codeNames : null;
  }
  dashHealthProbes.set(key, probe);
  dashHealthLog(dashHealthProbeText(probe));
  return probe;
}

function dashHealthCodeStats(map) {
  const classes = ["1xx", "2xx", "3xx", "4xx", "5xx"].map((klass) => ({
    klass,
    count: Number(map[klass]) || 0,
  }));
  const total = classes.reduce((sum, item) => sum + item.count, 0);
  return {
    total,
    rows: classes.filter((item) => item.klass !== "1xx").map((item) => ({
      klass: item.klass,
      count: item.count,
      share: total ? item.count / total : 0,
    })),
    share4: total ? (Number(map["4xx"]) || 0) / total : 0,
    share5: total ? (Number(map["5xx"]) || 0) / total : 0,
  };
}

async function dashHealthCodes(install, appId, probe, now) {
  const start = now - DASH_HEALTH_HOUR;
  if (probe.grouped) {
    const result = await dashHealthSeriesFor(install, probe.grouped, start, now, appId);
    if (!result.ok) {
      return result.status && dashHealthMissing(result.status) ? null : { error: result.error };
    }
    const map = dashHealthCodeObject(result.raw);
    return map ? dashHealthCodeStats(map) : null;
  }
  if (!probe.codeNames) {
    return null;
  }
  const map = { "1xx": 0, "2xx": 0, "3xx": 0, "4xx": 0, "5xx": 0 };
  const names = Object.keys(probe.codeNames);
  let any = false;
  for (let index = 0; index < names.length; index += 1) {
    const klass = names[index];
    const result = await dashHealthSeriesFor(install, probe.codeNames[klass], start, now, appId);
    if (!result.ok) {
      continue;
    }
    any = true;
    map[klass] = result.parsed.kind === "scalar" ? result.parsed.value : dashHealthSumSince(result.parsed, start);
  }
  return any ? dashHealthCodeStats(map) : null;
}

function dashHealthMbps(parsed, kind, now) {
  if (!parsed) {
    return null;
  }
  const seconds = DASH_HEALTH_LOAD;
  if (kind === "counter") {
    const sum = parsed.kind === "scalar" ? parsed.value : dashHealthSumSince(parsed, now - seconds);
    return (sum * 8) / seconds / 1e6;
  }
  const avg = dashHealthAvg(parsed, now);
  if (avg == null) {
    return null;
  }
  if (kind === "bps" || avg > 100000) {
    return avg / 1e6;
  }
  return avg;
}

async function dashHealthLoadMetrics(install, appId, probe, rpsParsed, now) {
  const start = now - DASH_HEALTH_LOAD;
  const load = {
    rps: rpsParsed && rpsParsed.kind === "scalar" ? rpsParsed.value : dashHealthRecentAvg(rpsParsed ? rpsParsed.points : [], now),
    brps: null,
    mbps: null,
    latency: null,
  };
  if (probe.blocked) {
    const blocked = await dashHealthSeriesFor(install, probe.blocked, start, now, appId);
    load.brps = blocked.ok ? dashHealthAvg(blocked.parsed, now) : null;
  }
  if (probe.bytes) {
    const bytes = await dashHealthSeriesFor(install, probe.bytes.name, start, now, appId);
    load.mbps = bytes.ok ? dashHealthMbps(bytes.parsed, probe.bytes.kind, now) : null;
  }
  if (probe.latency) {
    const latency = await dashHealthSeriesFor(install, probe.latency, start, now, appId);
    load.latency = latency.ok ? dashHealthAvg(latency.parsed, now) : null;
  }
  return load;
}

function dashHealthProfileIds(app) {
  const refs = Array.isArray(app.traffic_profiles) ? app.traffic_profiles : [];
  return refs.map((ref) => {
    if (typeof ref === "string") {
      return ref;
    }
    return (ref && (ref.id || ref.traffic_profile_id)) || "";
  }).filter(Boolean);
}

function dashHealthReadPods(body) {
  const groups = [
    body && body.default_resource_group,
    body && body.dynamic_resource_group,
    body && body.static_resource_group,
  ].filter(Boolean);
  const cores = [];
  groups.forEach((group) => {
    const list = Array.isArray(group.cores) ? group.cores : [];
    list.forEach((core) => cores.push(core));
  });
  return {
    summary: (body && body.summary) || (groups[0] && groups[0].summary) || "NO_CONFIGURATION",
    cores,
  };
}

function dashHealthPodTone(cores) {
  if (!cores.length) {
    return "gray";
  }
  if (cores.some((core) => core && core.status === "FAILED")) {
    return "red";
  }
  if (cores.some((core) => core && (core.status === "APPLYING" || core.status === "OBSOLETE_CONFIG" || core.status === "NO_CONFIG"))) {
    return "yellow";
  }
  if (cores.every((core) => core && core.status === "APPLIED")) {
    return "green";
  }
  return "yellow";
}

function dashHealthDraft(app, profiles, pods) {
  const ids = dashHealthProfileIds(app);
  const draft = {
    id: app.id,
    name: app.name || "Веб-приложение",
    profileIds: ids,
    profiles: ids.map((id) => ({ id, name: profiles.get(id) || id })),
    pods,
    tone: "",
    kind: "",
    load: null,
    codes: null,
    error: null,
  };
  if (!ids.length) {
    draft.tone = "gray";
    draft.kind = "empty";
    return draft;
  }
  if (!pods.cores.length || pods.summary === "NO_CONFIGURATION") {
    draft.tone = "gray";
    draft.kind = "pods";
    return draft;
  }
  return draft;
}

async function dashHealthMeasure(install, draft, probe, now, token) {
  if (draft.tone || !dashHealthAlive(token)) {
    return draft;
  }
  if (!probe.rps) {
    draft.tone = "muted";
    draft.kind = probe.failed ? "error" : "no-metric";
    draft.error = probe.failed;
    return draft;
  }
  const rps = await dashHealthSeriesFor(install, "rps", now - DASH_HEALTH_DAY, now, draft.id);
  if (!dashHealthAlive(token)) {
    return draft;
  }
  if (!rps.ok) {
    draft.tone = "muted";
    draft.kind = rps.status === 404 ? "no-metric" : "error";
    draft.error = rps.error;
    return draft;
  }
  const sum24 = rps.parsed.kind === "scalar" ? rps.parsed.value : dashHealthSumSince(rps.parsed, now - DASH_HEALTH_DAY);
  const sum2h = rps.parsed.kind === "scalar" ? rps.parsed.value : dashHealthSumSince(rps.parsed, now - DASH_HEALTH_TWO_HOURS);
  if (sum24 === 0) {
    draft.tone = "red";
    draft.kind = "silent-day";
    return draft;
  }
  const codes = await dashHealthCodes(install, draft.id, probe, now);
  if (!dashHealthAlive(token)) {
    return draft;
  }
  if (codes && codes.error) {
    draft.tone = "muted";
    draft.kind = "error";
    draft.error = codes.error;
    return draft;
  }
  if (codes && codes.total > 0 && (codes.share4 > 0.3 || codes.share5 > 0.1)) {
    draft.tone = "red";
    draft.kind = "codes";
    draft.codes = codes;
    return draft;
  }
  if (sum2h === 0) {
    draft.tone = "yellow";
    draft.kind = "silent-2h";
    return draft;
  }
  draft.load = await dashHealthLoadMetrics(install, draft.id, probe, rps.parsed, now);
  if (!dashHealthAlive(token)) {
    return draft;
  }
  if (draft.pods.summary !== "OK") {
    draft.tone = "yellow";
    draft.kind = "config";
    return draft;
  }
  draft.tone = "green";
  draft.kind = "ok";
  return draft;
}

async function dashHealthPool(items, token, worker) {
  let cursor = 0;
  const width = Math.min(DASH_HEALTH_POOL, items.length);
  async function run() {
    while (cursor < items.length) {
      if (!dashHealthAlive(token)) {
        return;
      }
      const index = cursor;
      cursor += 1;
      await worker(items[index]);
    }
  }
  if (!width) {
    return;
  }
  await Promise.all(Array.from({ length: width }, () => run()));
}

async function dashHealthInstallList() {
  try {
    const listed = dashHealthItems(await api("/config/ptaf_installations"));
    if (listed.length) {
      return listed;
    }
  } catch (error) {
    /* statuses below cover a unified console without the catalog */
  }
  try {
    return dashHealthItems(await api("/config/ptaf_installations/actions/statuses"));
  } catch (error) {
    return [];
  }
}

function dashHealthFillInstalls(root, items) {
  const select = root.querySelector(".ptaf-hl-install");
  if (!select) {
    return;
  }
  const current = dashHealthInstall;
  select.replaceChildren();
  const local = document.createElement("option");
  local.value = "";
  local.textContent = "Текущее пространство";
  select.append(local);
  items.forEach((item) => {
    if (!item || !item.id) {
      return;
    }
    const option = document.createElement("option");
    option.value = item.id;
    option.textContent = item.short_name || item.name || item.id;
    select.append(option);
  });
  if (current && ![...select.options].some((option) => option.value === current)) {
    const extra = document.createElement("option");
    extra.value = current;
    extra.textContent = "Установка со страницы событий";
    select.append(extra);
  }
  if ([...select.options].some((option) => option.value === current)) {
    select.value = current;
  }
  dashHealthInstall = select.value;
}

function dashHealthMenuPath(test, fallback) {
  const items = [...document.querySelectorAll("ptaf-panel-menu .item")];
  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];
    if (item.id === "ptaf-dash-tab") {
      continue;
    }
    const text = typeof dashMenuText === "function" ? dashMenuText(item) : "";
    if (!test.test(text)) {
      continue;
    }
    const raw = item.getAttribute("href")
      || item.getAttribute("routerlink")
      || item.getAttribute("ng-reflect-router-link")
      || "";
    if (!raw || raw === "null") {
      continue;
    }
    if (/^https?:/i.test(raw)) {
      try {
        return new URL(raw).pathname;
      } catch (error) {
        continue;
      }
    }
    return raw.startsWith("/") ? raw : `/${raw}`;
  }
  return fallback;
}

function dashHealthJoin(base, id) {
  const clean = String(base || "").replace(/\/$/, "");
  if (!id) {
    return clean;
  }
  if (clean.endsWith(`/${id}`)) {
    return clean;
  }
  return `${clean}/${id}`;
}

function dashHealthGo(path) {
  if (!path) {
    return;
  }
  const next = path.startsWith("/") ? path : `/${path}`;
  if (typeof dashCloseView === "function") {
    dashCloseView(false);
  }
  if (location.pathname !== next) {
    location.assign(next);
  }
}

function dashHealthRate(value) {
  if (value == null || !Number.isFinite(value)) {
    return "—";
  }
  const digits = Math.abs(value) >= 100 ? 0 : Math.abs(value) >= 10 ? 1 : 2;
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits: digits }).format(value);
}

function dashHealthCount(value) {
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(value || 0);
}

function dashHealthPercent(share) {
  if (!Number.isFinite(share) || share <= 0) {
    return "0%";
  }
  const pct = share * 100;
  if (pct < 0.1) {
    return "<0,1%";
  }
  return `${new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1 }).format(pct)}%`;
}

function dashHealthLatencyText(value) {
  if (value == null || !Number.isFinite(value)) {
    return "—";
  }
  const ms = value >= 20 ? value : value * 1000;
  return `${dashHealthRate(ms)} мс`;
}

function dashHealthLinkButton(text, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "ptaf-hl-link";
  button.textContent = text;
  button.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    onClick();
  });
  return button;
}

function dashHealthPathLink(text, path) {
  return dashHealthLinkButton(text, () => dashHealthGo(path));
}

function dashHealthLine(parts) {
  const line = document.createElement("span");
  parts.forEach((part) => {
    if (typeof part === "string") {
      line.append(document.createTextNode(part));
    } else if (part) {
      line.append(part);
    }
  });
  return line;
}

function dashHealthAdvice(card, lines) {
  const block = document.createElement("div");
  block.className = "ptaf-hl-advice";
  const title = document.createElement("p");
  title.textContent = "Рекомендации:";
  const list = document.createElement("ul");
  lines.forEach((line) => {
    const item = document.createElement("li");
    item.append(line);
    list.append(item);
  });
  block.append(title, list);
  card.append(block);
}

function dashHealthPods(card, pods) {
  const row = document.createElement("p");
  row.className = "ptaf-hl-pods";
  const label = document.createElement("span");
  label.textContent = "Поды";
  const light = document.createElement("span");
  light.className = "ptaf-hl-light";
  light.dataset.tone = dashHealthPodTone(pods.cores);
  light.textContent = dashHealthCount(pods.cores.length);
  row.append(label, light);
  card.append(row);
}

function dashHealthMetrics(card, load) {
  const list = document.createElement("dl");
  list.className = "ptaf-hl-metrics";
  [
    ["RPS", dashHealthRate(load && load.rps)],
    ["BRPS", dashHealthRate(load && load.brps)],
    ["Мбит/с", dashHealthRate(load && load.mbps)],
    ["Задержка", dashHealthLatencyText(load && load.latency)],
  ].forEach(([name, value]) => {
    const term = document.createElement("dt");
    term.textContent = name;
    const desc = document.createElement("dd");
    desc.textContent = value;
    list.append(term, desc);
  });
  card.append(list);
}

function dashHealthCodeTable(card, codes) {
  const table = document.createElement("div");
  table.className = "ptaf-hl-codes";
  codes.rows.forEach((row) => {
    const line = document.createElement("p");
    const hot = (row.klass === "4xx" && row.share > 0.3) || (row.klass === "5xx" && row.share > 0.1);
    if (hot) {
      line.className = "is-hot";
    }
    line.textContent = `${row.klass}  ${dashHealthCount(row.count)}  ${dashHealthPercent(row.share)}`;
    table.append(line);
  });
  card.append(table);
}

function dashHealthProfileLinks(draft) {
  const listBase = dashHealthMenuPath(/профил[а-я]* трафика|traffic profile/i, DASH_HEALTH_PROFILE_FALLBACK);
  if (!draft.profiles.length) {
    return [dashHealthPathLink("список профилей трафика", listBase)];
  }
  const links = [];
  draft.profiles.forEach((profile, index) => {
    if (index) {
      links.push(", ");
    }
    links.push(dashHealthPathLink(profile.name, dashHealthJoin(listBase, profile.id)));
  });
  return links;
}

function dashHealthAppLinks() {
  const base = dashHealthMenuPath(/веб-приложен|web application/i, DASH_HEALTH_APP_FALLBACK);
  return base;
}

function dashHealthOverviewButton(draft) {
  return dashHealthLinkButton("обзорный дашборд", () => {
    if (typeof dashOverviewFocusApp === "function") {
      dashOverviewFocusApp(draft.id, dashHealthInstall);
    }
    if (typeof dashOpenScreen === "function") {
      dashOpenScreen("overview");
    }
  });
}

function dashHealthSilentAdvice(draft) {
  return [
    dashHealthLine(["проверить настройки сети, правила firewall перед PTAF 4"]),
    dashHealthLine(["проверить настройки TP ", ...dashHealthProfileLinks(draft)]),
  ];
}

function dashHealthCard(draft) {
  const card = document.createElement("article");
  card.className = "ptaf-hl-card";
  card.dataset.tone = draft.tone;
  const head = document.createElement("header");
  const title = document.createElement("h3");
  title.textContent = draft.name;
  head.append(title);
  card.append(head);

  const lead = document.createElement("p");
  lead.className = "ptaf-hl-lead";
  if (draft.kind === "empty") {
    lead.textContent = "Приложение не настроено";
    card.append(lead);
    const appBase = dashHealthAppLinks();
    dashHealthAdvice(card, [
      dashHealthLine([
        "необходимо подключить Traffic profile ",
        dashHealthPathLink("карточка приложения", dashHealthJoin(appBase, draft.id)),
        ", ",
        dashHealthPathLink("список профилей трафика", dashHealthMenuPath(/профил[а-я]* трафика|traffic profile/i, DASH_HEALTH_PROFILE_FALLBACK)),
      ]),
    ]);
    return card;
  }
  if (draft.kind === "pods") {
    lead.textContent = "Нет обработчиков трафика";
    card.append(lead);
    dashHealthAdvice(card, [
      dashHealthLine(["необходимо подключить агента или добавить к кластеру WAF-ноду, способную процессить трафик"]),
    ]);
    return card;
  }
  if (draft.kind === "silent-day" || draft.kind === "silent-2h") {
    lead.textContent = "На приложение нет трафика";
    card.append(lead);
    if (draft.kind === "silent-2h") {
      dashHealthPods(card, draft.pods);
    }
    dashHealthAdvice(card, dashHealthSilentAdvice(draft));
    return card;
  }
  if (draft.kind === "codes") {
    lead.textContent = "В ответах приложения много ошибок";
    card.append(lead);
    dashHealthCodeTable(card, draft.codes);
    dashHealthAdvice(card, [
      dashHealthLine(["скорее всего проблема на стороне защищаемого приложения, стоит изучить логи приложения"]),
      dashHealthLine([
        "при большом количестве 4xx ошибок возможно приложение под атакой или сканируется автоматическими инструментами ",
        dashHealthOverviewButton(draft),
      ]),
    ]);
    return card;
  }
  if (draft.kind === "config") {
    lead.textContent = "Конфигурация не актуальна";
    card.append(lead);
    dashHealthPods(card, draft.pods);
    dashHealthMetrics(card, draft.load);
    return card;
  }
  if (draft.kind === "ok") {
    lead.textContent = "Приложение может обрабатывать трафик. Конфигурация (политика) актуальна.";
    card.append(lead);
    dashHealthPods(card, draft.pods);
    dashHealthMetrics(card, draft.load);
    return card;
  }
  lead.textContent = draft.kind === "no-metric"
    ? "Нет данных о трафике"
    : dashHealthErrorText(draft.error);
  card.append(lead);
  if (draft.pods && draft.pods.cores.length) {
    dashHealthPods(card, draft.pods);
  }
  return card;
}

function dashHealthPaint(root) {
  const filters = root.querySelector(".ptaf-hl-filters");
  const host = root.querySelector(".ptaf-hl-cards");
  const counts = { red: 0, yellow: 0, gray: 0, green: 0 };
  dashHealthCards.forEach((card) => {
    if (counts[card.tone] != null) {
      counts[card.tone] += 1;
    }
  });
  filters.replaceChildren();
  DASH_HEALTH_FILTERS.forEach((item) => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.tone = item.id;
    button.classList.toggle("is-on", item.id === dashHealthFilter);
    const count = item.id ? counts[item.id] : dashHealthCards.length;
    button.textContent = item.id ? `${item.label} ${count}` : `${item.label} ${dashHealthCards.length}`;
    filters.append(button);
  });
  const visible = dashHealthCards.filter((card) => !dashHealthFilter || card.tone === dashHealthFilter);
  host.replaceChildren();
  if (!dashHealthCards.length) {
    const empty = document.createElement("p");
    empty.className = "ptaf-hl-empty";
    empty.textContent = "Нет веб-приложений";
    host.append(empty);
    return;
  }
  if (!visible.length) {
    const empty = document.createElement("p");
    empty.className = "ptaf-hl-empty";
    empty.textContent = "Нет приложений в этом статусе";
    host.append(empty);
    return;
  }
  visible.forEach((draft) => host.append(dashHealthCard(draft)));
}

function dashHealthEnsure(theme) {
  dashHealthTheme = theme;
  const root = theme.querySelector(".ptaf-dash-health");
  if (!root || root.dataset.ready === "1") {
    return root;
  }
  root.dataset.ready = "1";
  root.innerHTML = [
    '<div class="ptaf-hl-toolbar">',
    '  <label>Установка <select class="ptaf-hl-install"></select></label>',
    '  <div class="ptaf-hl-filters"></div>',
    "</div>",
    '<p class="ptaf-hl-status" hidden></p>',
    '<div class="ptaf-hl-cards"></div>',
  ].join("");
  root.querySelector(".ptaf-hl-install").addEventListener("change", (event) => {
    dashHealthInstall = event.target.value;
    dashHealthTouched = true;
    dashHealthLoad(theme);
    dashHealthArm(theme);
  });
  root.querySelector(".ptaf-hl-filters").addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) {
      return;
    }
    dashHealthFilter = button.dataset.tone || "";
    dashHealthPaint(root);
  });
  dashHealthLogPanel();
  return root;
}

async function dashHealthLoad(theme) {
  const token = dashHealthToken + 1;
  dashHealthToken = token;
  const root = dashHealthEnsure(theme);
  if (!root) {
    return;
  }
  const status = root.querySelector(".ptaf-hl-status");
  status.hidden = false;
  status.textContent = "Читаем состояние приложений…";
  dashHealthLog("читаем состояние приложений");
  dashHealthFollowInstall();
  const installs = await dashHealthInstallList();
  if (!dashHealthAlive(token)) {
    return;
  }
  dashHealthFillInstalls(root, installs);
  const install = dashHealthInstall;
  let applications;
  let profilesBody;
  let podsBody;
  try {
    [applications, profilesBody, podsBody] = await Promise.all([
      api(dashHealthUrl("/config/applications", install)),
      api(dashHealthUrl("/config/traffic_profiles", install)),
      api(dashHealthUrl("/config/configuration_statuses/last", install)),
    ]);
  } catch (error) {
    if (!dashHealthAlive(token)) {
      return;
    }
    status.hidden = false;
    status.textContent = dashHealthErrorText(error);
    dashHealthLog(`ошибка чтения: ${dashHealthErrorText(error)}`);
    return;
  }
  if (!dashHealthAlive(token)) {
    return;
  }
  const profiles = new Map();
  dashHealthItems(profilesBody).forEach((profile) => {
    if (profile && profile.id) {
      profiles.set(profile.id, profile.name || profile.id);
    }
  });
  const pods = dashHealthReadPods(podsBody);
  const drafts = dashHealthItems(applications)
    .filter((app) => app && app.id)
    .map((app) => dashHealthDraft(app, profiles, pods));
  const pending = drafts.filter((draft) => !draft.tone);
  dashHealthLog(`приложений ${drafts.length}, профилей ${profiles.size}, поды ${pods.summary}, ядер ${pods.cores.length}`);
  drafts.filter((draft) => draft.tone).forEach((draft) => dashHealthLog(dashHealthResultText(draft)));
  let note = "";
  if (pending.length) {
    const probe = await dashHealthProbe(install);
    if (!dashHealthAlive(token)) {
      return;
    }
    if (!probe.rps) {
      note = probe.failed
        ? dashHealthErrorText(probe.failed)
        : "Метрика трафика на этом стенде отсутствует. Красный и жёлтый статусы по трафику не выставляются.";
    }
    const now = Math.floor(Date.now() / 1000);
    await dashHealthPool(pending, token, async (draft) => {
      try {
        await dashHealthMeasure(install, draft, probe, now, token);
      } catch (error) {
        draft.tone = "muted";
        draft.kind = "error";
        draft.error = error;
      }
      dashHealthLog(dashHealthResultText(draft));
    });
  }
  if (!dashHealthAlive(token)) {
    return;
  }
  drafts.sort((left, right) => (
    (DASH_HEALTH_ORDER[left.tone] - DASH_HEALTH_ORDER[right.tone])
    || left.name.localeCompare(right.name, "ru")
  ));
  dashHealthCards = drafts;
  dashHealthNote = note;
  status.hidden = !note;
  status.textContent = note;
  dashHealthPaint(root);
}

function dashHealthOpen(theme) {
  dashHealthActive = true;
  dashHealthEnsure(theme);
  dashHealthLoad(theme);
  dashHealthArm(theme);
}

function dashHealthPause() {
  dashHealthActive = false;
  dashHealthToken += 1;
  dashHealthDisarm();
}

globalThis.dashHealthPause = dashHealthPause;

function dashHealthReload(theme) {
  if (!dashHealthActive) {
    dashHealthOpen(theme);
    return;
  }
  dashHealthLoad(theme);
  dashHealthArm(theme);
}
