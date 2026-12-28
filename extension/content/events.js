const EVENT_DOWNLOAD_ID = "ptaf-event-download";
const EVENT_DOWNLOAD_LABEL = "Скачать JSON";
const EVENT_IMPORT_ID = "ptaf-event-import";
const EVENT_IMPORT_LABEL = "Просмотр JSON";
const EVENT_VIEW_ID = "ptaf-event-view";
const DECODE_ID = "ptaf-decode-pop";
const DECODE_STYLE_ID = "ptaf-decode-style";
const DECODE_BODY_ID = "ptaf-decode-body";
const DECODE_BODY_LABEL = "Дополнительное декодирование тела запроса";
const EVENT_BLACKLIST_ID = "ptaf-event-blacklist";
const EVENT_BLACKLIST_DIALOG_ID = "ptaf-event-blacklist-dialog";
const EVENT_BLACKLIST_LABEL = "Добавить IP адрес в блеклист";
const EVENT_IPV4 = /^(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;
const EVENT_IPV6 = /^(?:(?:[0-9a-f]{1,4}:){7}[0-9a-f]{1,4}|(?:[0-9a-f]{1,4}:){1,7}:|(?:[0-9a-f]{1,4}:){1,6}:[0-9a-f]{1,4}|(?:[0-9a-f]{1,4}:){1,5}(?::[0-9a-f]{1,4}){1,2}|(?:[0-9a-f]{1,4}:){1,4}(?::[0-9a-f]{1,4}){1,3}|(?:[0-9a-f]{1,4}:){1,3}(?::[0-9a-f]{1,4}){1,4}|(?:[0-9a-f]{1,4}:){1,2}(?::[0-9a-f]{1,4}){1,5}|[0-9a-f]{1,4}:(?::[0-9a-f]{1,4}){1,6}|:(?::[0-9a-f]{1,4}){1,7}|::)$/i;
const EVENT_BLACKLIST_TTLS = [
  { id: "15", minutes: 15, label: "15 минут" },
  { id: "60", minutes: 60, label: "1 час" },
  { id: "360", minutes: 360, label: "6 часов" },
  { id: "1440", minutes: 1440, label: "1 сутки" },
  { id: "10080", minutes: 10080, label: "7 суток" },
  { id: "0", minutes: 0, label: "Бессрочно" },
  { id: "custom", minutes: null, label: "Своё значение" },
];
const EVENT_FORMAT = "ptaf-security-event";
const EVENT_FORMAT_VERSION = 1;
const EVENT_UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const EVENT_DETAIL = new RegExp(`/threats/events/(${EVENT_UUID})(?=[/?#]|$)`, "i");
const EVENT_FIELDS = [
  "id",
  "timestamp",
  "transaction_id",
  "app_id",
  "app_name",
  "processing_time",
  "policy_id",
  "is_ssl",
  "rule_id",
  "rule_name",
  "rule_description",
  "rule_revision",
  "event_class",
  "event_tags",
  "event_severity",
  "event_actions",
  "accuracy",
  "rule_phase",
  "classifications",
  "matched_info",
  "node_hostname",
  "node_listen_address",
  "node_listen_port",
  "request_host",
  "request_method",
  "request_protocol",
  "request_uri",
  "request_path",
  "request_query",
  "request_size",
  "request_headers",
  "request_get_args",
  "request_post_args",
  "request_cookies",
  "client_ip",
  "client_os_name",
  "client_browser_name",
  "client_browser_version",
  "client_geo",
  "client_country",
  "client_username",
  "client_auth_type",
  "response_status_code",
  "response_size",
  "response_headers",
  "raw_request_exist",
  "raw_response_exist",
];

let eventFrame = 0;
let eventObserver = null;
let eventResourceObserver = null;
let eventDownloading = false;
let eventStopped = false;
let eventExperimental = false;
let decodeJsonVisualEnabled = false;
let decodeOrigin = "";
let decodeRange = null;
let decodeChain = [];
let decodeResultText = "";
let decodeWatching = false;
let decodePointerInSource = false;
let decodeInteracting = false;
let decodeBodyClick = false;
let eventBlacklistEnabled = false;
let eventBlacklistBusy = false;
let eventBlacklistToken = 0;

function eventContextAlive() {
  try {
    return Boolean(chrome.runtime && chrome.runtime.id);
  } catch (error) {
    return false;
  }
}

function stopEvents() {
  if (eventStopped) {
    return;
  }
  eventStopped = true;
  if (eventFrame) {
    cancelAnimationFrame(eventFrame);
    eventFrame = 0;
  }
  if (eventObserver) {
    eventObserver.disconnect();
    eventObserver = null;
  }
  if (eventResourceObserver) {
    eventResourceObserver.disconnect();
    eventResourceObserver = null;
  }
  stopDecode();
  if (typeof stopFilterBar === "function") {
    stopFilterBar();
  }
  closeEventBlacklist();
  for (const id of [EVENT_DOWNLOAD_ID, EVENT_IMPORT_ID, EVENT_VIEW_ID, DECODE_BODY_ID, EVENT_BLACKLIST_ID]) {
    const node = document.getElementById(id);
    if (node) {
      node.remove();
    }
  }
}

function eventToast(message) {
  const text = String(message || "Не удалось скачать событие.");
  if (typeof showToast === "function") {
    showToast(text.length > 280 ? `${text.slice(0, 280)}…` : text);
  }
}

function eventIdFromLocation() {
  const href = `${location.pathname}${location.search}${location.hash}`;
  const path = href.match(new RegExp(`/events/(?:[^/?#]+/)?(${EVENT_UUID})`, "i"));
  if (path) {
    return path[1];
  }
  const query = href.match(new RegExp(`[?&#](?:id|eventId|event_id)=(${EVENT_UUID})`, "i"));
  return query ? query[1] : null;
}

function eventIdFromPerformance() {
  let best = null;
  let bestTime = -1;
  let entries = [];
  try {
    entries = performance.getEntriesByType("resource");
  } catch (error) {
    return null;
  }
  for (const entry of entries) {
    const match = String(entry.name || "").match(EVENT_DETAIL);
    if (!match) {
      continue;
    }
    const time = entry.responseEnd || entry.startTime || 0;
    if (time >= bestTime) {
      bestTime = time;
      best = match[1];
    }
  }
  return best;
}

function rememberEventResource(url) {
  const match = String(url || "").match(EVENT_DETAIL);
  if (!match || !document.documentElement) {
    return;
  }
  document.documentElement.dataset.ptafLastEvent = match[1];
}

function watchEventResources() {
  try {
    performance.getEntriesByType("resource").forEach((entry) => rememberEventResource(entry.name));
  } catch (error) {
    /* the page can hide the resource timeline */
  }
  if (eventResourceObserver || typeof PerformanceObserver !== "function") {
    return;
  }
  try {
    eventResourceObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        rememberEventResource(entry.name);
      }
    });
    eventResourceObserver.observe({ type: "resource", buffered: true });
  } catch (error) {
    eventResourceObserver = null;
  }
}

function currentEventId() {
  return eventIdFromLocation()
    || (document.documentElement && document.documentElement.dataset.ptafLastEvent)
    || eventIdFromPerformance();
}

function eventModal() {
  const root = document.querySelector("ptaf-events");
  if (!root) {
    return null;
  }
  const modals = root.querySelectorAll(".waf-modal-active");
  for (let index = modals.length - 1; index >= 0; index -= 1) {
    const modal = modals[index];
    if (modal.querySelector("ptaf-form-card-header, .toolbar, .panable")) {
      return modal;
    }
  }
  return null;
}

function eventCardSlot() {
  const modal = eventModal();
  if (!modal) {
    return null;
  }
  const group = modal.querySelector(".toolbar .button-group");
  if (group) {
    return { slot: group, before: group.firstChild, header: false };
  }
  const toolbar = modal.querySelector(".toolbar");
  if (toolbar) {
    return { slot: toolbar, before: toolbar.firstChild, header: false };
  }
  const header = modal.querySelector("ptaf-form-card-header");
  if (!header) {
    return null;
  }
  const pin = header.querySelector(":scope > button, :scope > ptaf-button");
  return { slot: header, before: pin || null, header: true };
}

function eventUseful(body) {
  return Boolean(body && (body.timestamp || body.rule_name || body.rule_description || body.transaction_id || body.request_uri));
}

function eventKeyCount(body) {
  return body && typeof body === "object" ? Object.keys(body).length : 0;
}

function eventValueEmpty(value) {
  if (value == null || value === "") {
    return true;
  }
  if (Array.isArray(value)) {
    return value.length === 0;
  }
  if (typeof value === "object") {
    return Object.keys(value).length === 0;
  }
  return false;
}

function mergeEvents(base, extra) {
  const merged = {};
  if (base && typeof base === "object" && !base.errors) {
    Object.assign(merged, base);
  }
  if (extra && typeof extra === "object" && !extra.errors) {
    for (const key of Object.keys(extra)) {
      if (extra[key] === undefined) {
        continue;
      }
      if (!(key in merged) || (eventValueEmpty(merged[key]) && !eventValueEmpty(extra[key]))) {
        merged[key] = extra[key];
      }
    }
  }
  return merged;
}

function eventDetails(event) {
  const source = event || {};
  return {
    rule_description: source.rule_description || null,
    rule_name: source.rule_name || null,
    rule_id: source.rule_id || null,
    rule_revision: source.rule_revision || null,
    rule_phase: source.rule_phase || null,
    event_id: source.id || null,
    transaction_id: source.transaction_id || null,
    timestamp: source.timestamp ?? null,
    processing_time: source.processing_time ?? null,
    accuracy: source.accuracy ?? null,
    event_class: source.event_class || null,
    event_severity: source.event_severity || null,
    event_tags: Array.isArray(source.event_tags) ? source.event_tags : [],
    classifications: Array.isArray(source.classifications) ? source.classifications : [],
    event_actions: Array.isArray(source.event_actions) ? source.event_actions : [],
    matched_info: source.matched_info || null,
    server: {
      app_id: source.app_id || null,
      app_name: source.app_name || null,
      address: source.node_listen_address || null,
      port: source.node_listen_port ?? null,
      hostname: source.node_hostname || null,
    },
    client: {
      ip: source.client_ip || null,
      country: source.client_country || null,
      username: source.client_username || null,
      os: source.client_os_name || null,
      browser: source.client_browser_name || null,
      browser_version: source.client_browser_version || null,
      geo: source.client_geo || null,
      auth_type: source.client_auth_type || null,
    },
    request: {
      protocol: source.request_protocol || null,
      method: source.request_method || null,
      host: source.request_host || null,
      uri: source.request_uri || null,
      path: source.request_path || null,
      query: source.request_query || null,
      size: source.request_size ?? null,
      headers: Array.isArray(source.request_headers) ? source.request_headers : [],
      get_args: Array.isArray(source.request_get_args) ? source.request_get_args : [],
      post_args: Array.isArray(source.request_post_args) ? source.request_post_args : [],
      cookies: Array.isArray(source.request_cookies) ? source.request_cookies : [],
    },
    response: {
      status_code: source.response_status_code ?? null,
      size: source.response_size ?? null,
      headers: Array.isArray(source.response_headers) ? source.response_headers : [],
    },
  };
}

async function loadListedEvent(id) {
  const encoded = encodeURIComponent(JSON.stringify(EVENT_FIELDS));
  const repeated = EVENT_FIELDS.map((field) => `fields=${encodeURIComponent(field)}`).join("&");
  const paths = [
    `/threats/events/${id}?fields=${encoded}`,
    `/threats/events/${id}?${repeated}`,
  ];
  let best = null;
  let bestCount = -1;
  let lastError = null;
  for (const path of paths) {
    try {
      const body = await api(path);
      const count = eventKeyCount(body);
      if (count > bestCount) {
        best = body;
        bestCount = count;
      }
      if (eventUseful(body) && count > 3) {
        return body;
      }
    } catch (error) {
      lastError = error;
      if (error && (error.status === 401 || error.status === 403)) {
        throw error;
      }
    }
  }
  if (best) {
    return best;
  }
  throw lastError || new Error("Не удалось прочитать поля события.");
}

async function loadSecurityEvent(id) {
  const [plainResult, listedResult] = await Promise.all([
    api(`/threats/events/${id}`).then((body) => ({ body })).catch((error) => ({ error })),
    loadListedEvent(id).then((body) => ({ body })).catch((error) => ({ error })),
  ]);
  const authError = [plainResult.error, listedResult.error].find((error) => error && (error.status === 401 || error.status === 403));
  if (authError && !eventUseful(plainResult.body) && !eventUseful(listedResult.body)) {
    throw authError;
  }
  const merged = mergeEvents(plainResult.body, listedResult.body);
  if (!eventUseful(merged)) {
    throw listedResult.error || plainResult.error || new Error("Не удалось прочитать поля события.");
  }
  return merged;
}

async function eventBytes(path) {
  if (typeof isPtafUi !== "function" || !isPtafUi()) {
    const error = new Error(errorMessage(401));
    error.status = 401;
    throw error;
  }
  const token = getAccessToken();
  if (!token) {
    const error = new Error(errorMessage(401));
    error.status = 401;
    throw error;
  }
  await ensurePluginUserAgent();
  const response = await fetch(pluginUrl(API_ROOT + path), {
    credentials: "same-origin",
    headers: {
      Accept: "*/*",
      Authorization: `Bearer ${token}`,
      "Accept-Language": typeof acceptLanguageHeader === "function" ? acceptLanguageHeader() : "ru-RU",
    },
  });
  if (!response.ok) {
    let body = null;
    const text = await response.text();
    if (text) {
      try {
        body = JSON.parse(text);
      } catch (error) {
        body = null;
      }
    }
    const error = new Error(errorMessage(response.status, body));
    error.status = response.status;
    throw error;
  }
  return new Uint8Array(await response.arrayBuffer());
}

function bytesToBase64(bytes) {
  let binary = "";
  const chunk = 0x8000;
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(index, index + chunk));
  }
  return btoa(binary);
}

function rawDocument(bytes) {
  let text = null;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch (error) {
    text = null;
  }
  if (text != null) {
    return { encoding: "utf-8", size: bytes.length, data: text };
  }
  return { encoding: "base64", size: bytes.length, data: bytesToBase64(bytes) };
}

function rawQuery(transactionId, rawType, timestamp, file) {
  const params = new URLSearchParams();
  params.set("raw_type", rawType);
  const number = Number(timestamp);
  if (Number.isFinite(number)) {
    params.set("timestamp", String(number));
  }
  const suffix = file ? "/file" : "";
  return `/threats/raw_data/${encodeURIComponent(transactionId)}${suffix}?${params}`;
}

async function loadRaw(transactionId, rawType, timestamp) {
  let lastError = null;
  for (const file of [true, false]) {
    try {
      const bytes = await eventBytes(rawQuery(transactionId, rawType, timestamp, file));
      return rawDocument(bytes);
    } catch (error) {
      lastError = error;
      if (error && (error.status === 401 || error.status === 403)) {
        throw error;
      }
    }
  }
  throw lastError || new Error("Не удалось прочитать сырой запрос.");
}

function eventFileName(event) {
  const label = String((event && (event.rule_name || event.id)) || "event")
    .replace(/[<>:"/\\|?*\u0000-\u001f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
  const suffix = event && event.id ? String(event.id).slice(0, 8) : "";
  const base = [label || "event", suffix && suffix !== label ? suffix : ""].filter(Boolean).join(" ");
  return `${base}.json`;
}

function saveEventFile(name, data) {
  const blob = new Blob([`${JSON.stringify(data, null, 2)}\n`], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function downloadOpenEvent(button) {
  if (eventDownloading) {
    return;
  }
  const id = currentEventId();
  if (!id) {
    eventToast("Не удалось определить открытое событие. Закройте карточку и откройте её снова.");
    return;
  }
  eventDownloading = true;
  button.disabled = true;
  const previous = button.textContent;
  button.textContent = "…";
  try {
    const event = await loadSecurityEvent(id);
    const notes = [];
    let rawRequest = null;
    let rawResponse = null;
    if (event.raw_request_exist) {
      if (!event.transaction_id) {
        notes.push("сырой запрос");
      } else {
        try {
          rawRequest = await loadRaw(event.transaction_id, "request", event.timestamp);
        } catch (error) {
          if (error && (error.status === 401 || error.status === 403)) {
            throw error;
          }
          notes.push("сырой запрос");
        }
      }
    }
    if (event.raw_response_exist) {
      if (!event.transaction_id) {
        notes.push("сырой ответ");
      } else {
        try {
          rawResponse = await loadRaw(event.transaction_id, "response", event.timestamp);
        } catch (error) {
          if (error && (error.status === 401 || error.status === 403)) {
            throw error;
          }
          notes.push("сырой ответ");
        }
      }
    }
    saveEventFile(eventFileName(event), {
      format: EVENT_FORMAT,
      version: EVENT_FORMAT_VERSION,
      event,
      details: eventDetails(event),
      raw_request: rawRequest,
      raw_response: rawResponse,
    });
    if (notes.length) {
      eventToast(`Файл сохранён без данных: ${notes.join(", ")}.`);
    }
  } catch (error) {
    eventToast((error && error.message) || "Не удалось скачать событие.");
  } finally {
    eventDownloading = false;
    if (button.isConnected) {
      button.disabled = false;
      button.textContent = previous || EVENT_DOWNLOAD_LABEL;
    }
  }
}

function eventImportSlot() {
  return document.querySelector("ptaf-events ptaf-group-grid > .controls")
    || document.querySelector("ptaf-events .controls");
}

function parseEventDocument(text) {
  let data = null;
  try {
    data = JSON.parse(text);
  } catch (error) {
    throw new Error("Файл не является JSON.");
  }
  if (!data || data.format !== EVENT_FORMAT || Number(data.version) !== EVENT_FORMAT_VERSION || !data.event || typeof data.event !== "object") {
    throw new Error("Файл не является событием PT AF.");
  }
  return data;
}

function readEventFile(file) {
  const reader = new FileReader();
  reader.addEventListener("load", () => {
    try {
      openEventView(parseEventDocument(String(reader.result || "")));
    } catch (error) {
      eventToast((error && error.message) || "Файл не является событием PT AF.");
    }
  });
  reader.addEventListener("error", () => eventToast("Не удалось прочитать файл."));
  reader.readAsText(file);
}

function pickEventFile() {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".json,application/json";
  input.style.display = "none";
  input.addEventListener("change", () => {
    const file = input.files && input.files[0];
    if (file) {
      readEventFile(file);
    }
    input.remove();
  });
  document.body.append(input);
  input.click();
}

function eventStamp(value) {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) {
    return "";
  }
  let milliseconds = number;
  if (number < 1e11) {
    milliseconds = number * 1000;
  } else if (number > 1e14) {
    milliseconds = number / 1000;
  }
  const date = new Date(milliseconds);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }
  return date.toLocaleString("ru-RU");
}

function eventJoined(value) {
  if (Array.isArray(value)) {
    return value.map((item) => {
      if (item && typeof item === "object") {
        return item.action_name || item.action_type_key || item.name || "";
      }
      return item == null ? "" : String(item);
    }).filter(Boolean).join(", ");
  }
  if (value == null || value === "") {
    return "";
  }
  return String(value);
}

function rawViewText(raw) {
  if (!raw) {
    return { text: "", binary: false, size: 0 };
  }
  if (typeof raw === "string") {
    return { text: raw, binary: false, size: raw.length };
  }
  const size = Number(raw.size) || 0;
  const data = raw.data == null ? "" : String(raw.data);
  if (raw.encoding === "base64") {
    try {
      const binary = atob(data);
      const bytes = new Uint8Array(binary.length);
      for (let index = 0; index < binary.length; index += 1) {
        bytes[index] = binary.charCodeAt(index);
      }
      const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      return { text, binary: false, size: size || bytes.length };
    } catch (error) {
      return { text: "", binary: true, size: size || data.length };
    }
  }
  return { text: data, binary: false, size: size || data.length };
}

function closeEventView() {
  const host = document.getElementById(EVENT_VIEW_ID);
  if (host) {
    host.remove();
  }
}

function eventRow(list, label, value) {
  const text = value == null ? "" : String(value).trim();
  if (!text) {
    return;
  }
  const row = document.createElement("div");
  row.className = "ptaf-event-row";
  const name = document.createElement("div");
  name.className = "ptaf-event-label";
  name.textContent = label;
  const body = document.createElement("div");
  body.className = "ptaf-event-value";
  body.textContent = text;
  row.append(name, body);
  list.append(row);
}

function eventSize(bytes) {
  const number = Number(bytes);
  if (bytes == null || bytes === "" || !Number.isFinite(number) || number < 0) {
    return "";
  }
  const units = ["Б", "КБ", "МБ", "ГБ"];
  let value = number;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const rounded = value >= 10 || unit === 0 ? String(Math.round(value)) : value.toFixed(1).replace(/\.0$/, "");
  return `${rounded} ${units[unit]}`;
}

function eventCard(title) {
  const card = document.createElement("section");
  card.className = "ptaf-event-card";
  const heading = document.createElement("h3");
  heading.textContent = title;
  const list = document.createElement("div");
  list.className = "ptaf-event-fields";
  card.append(heading, list);
  return { card, list };
}

function placeCard(board, built) {
  if (built.list.childElementCount || built.card.querySelector(".ptaf-event-pairs, .ptaf-event-chip-row")) {
    board.append(built.card);
  }
}

function eventTone(value) {
  return ["attack", "weakness", "incident", "info", "none", "low", "medium", "high"].includes(value) ? ` is-${value}` : "";
}

function eventChipRow(parent, label, items) {
  const values = (Array.isArray(items) ? items : []).map((item) => {
    if (item && typeof item === "object") {
      return item.name || item.action_name || item.value || "";
    }
    return item == null ? "" : String(item);
  }).map((item) => String(item).trim()).filter(Boolean);
  if (!values.length) {
    return;
  }
  const row = document.createElement("div");
  row.className = "ptaf-event-chip-row";
  const name = document.createElement("div");
  name.className = "ptaf-event-label";
  name.textContent = label;
  const box = document.createElement("div");
  box.className = "ptaf-event-chips";
  values.forEach((text) => {
    const chip = document.createElement("span");
    chip.className = "ptaf-event-chip";
    chip.textContent = text;
    box.append(chip);
  });
  row.append(name, box);
  parent.append(row);
}

function eventPairs(parent, title, rows) {
  const items = (rows || []).map((row) => {
    if (!row || typeof row !== "object") {
      return null;
    }
    return {
      key: row.key || row.name || "",
      value: row.value == null ? "" : String(row.value),
    };
  }).filter((row) => row && (row.key || row.value));
  if (!items.length) {
    return;
  }
  const heading = document.createElement("h4");
  heading.className = "ptaf-event-subtitle";
  heading.textContent = title;
  const grid = document.createElement("div");
  grid.className = "ptaf-event-pairs";
  items.forEach((row) => {
    const line = document.createElement("div");
    line.className = "ptaf-event-pair";
    const key = document.createElement("div");
    key.textContent = row.key;
    const value = document.createElement("div");
    value.textContent = row.value;
    line.append(key, value);
    grid.append(line);
  });
  parent.append(heading, grid);
}

function fillEventMatch(panel, info) {
  const items = info && Array.isArray(info.matched_items) ? info.matched_items.filter(Boolean) : [];
  const note = info && info.description ? String(info.description).trim() : "";
  if (!items.length && !note) {
    return;
  }
  const block = document.createElement("section");
  block.className = "ptaf-event-match-block";
  const heading = document.createElement("h3");
  heading.textContent = items.length > 1 ? "Совпадения" : "Совпадение";
  block.append(heading);
  items.forEach((item, index) => {
    if (items.length > 1) {
      const sub = document.createElement("h4");
      sub.className = "ptaf-event-subtitle";
      sub.textContent = `Совпадение ${index + 1}`;
      block.append(sub);
    }
    const list = document.createElement("div");
    list.className = "ptaf-event-fields";
    eventRow(list, "Имя", item.matched_name);
    eventRow(list, "Ключ", item.matched_key);
    eventRow(list, "Значение", item.matched_value);
    block.append(list);
  });
  const extra = document.createElement("div");
  extra.className = "ptaf-event-fields";
  eventRow(extra, "Доп информация", note);
  if (extra.childElementCount) {
    block.append(extra);
  }
  panel.append(block);
}

function fillEventDetails(panel, source) {
  const details = source && source.server && source.request ? source : eventDetails(source);
  const severity = { none: "Нет", low: "Низкий", medium: "Средний", high: "Высокий" };
  const kind = { attack: "Атака", weakness: "Уязвимость", incident: "Инцидент", info: "Инфо" };
  const phase = {
    on_request: "На запросе",
    on_response: "На ответе",
    on_transaction_start: "При начале транзакции",
    on_transaction_complete: "При завершении транзакции",
    on_transaction_process: "Обработка транзакции",
    on_websocket_upstream: "При передаче данных серверу по WebSocket",
    on_websocket_downstream: "При передаче данных клиенту по WebSocket",
    on_icap_check: "При проверке ICAP",
  };
  if (details.rule_description) {
    const description = document.createElement("p");
    description.className = "ptaf-event-summary";
    description.textContent = details.rule_description;
    panel.append(description);
  }
  const meta = document.createElement("div");
  meta.className = "ptaf-event-meta";
  [
    [kind[details.event_class] || details.event_class, eventTone(details.event_class)],
    [severity[details.event_severity] || details.event_severity, eventTone(details.event_severity)],
    details.accuracy == null ? "" : `Точность ${details.accuracy}`,
    eventStamp(details.timestamp),
  ].filter((item) => (Array.isArray(item) ? item[0] : item)).forEach((item) => {
    const chip = document.createElement("span");
    chip.className = `ptaf-event-chip${Array.isArray(item) && item[1] ? ` ${item[1]}` : ""}`;
    chip.textContent = Array.isArray(item) ? item[0] : item;
    meta.append(chip);
  });
  if (meta.childElementCount) {
    panel.append(meta);
  }
  fillEventMatch(panel, details.matched_info);
  const board = document.createElement("div");
  board.className = "ptaf-event-board";
  const facts = document.createElement("div");
  facts.className = "ptaf-event-stack";
  const side = document.createElement("div");
  side.className = "ptaf-event-stack";
  const about = eventCard("Событие");
  const processing = Number(details.processing_time);
  eventRow(about.list, "Фаза", phase[details.rule_phase] || details.rule_phase);
  eventRow(about.list, "Время обработки", Number.isFinite(processing) ? `${processing.toFixed(3)} с` : "");
  eventRow(about.list, "Ревизия", details.rule_revision);
  eventRow(about.list, "Действия", eventJoined(details.event_actions));
  eventRow(about.list, "Транзакция", details.transaction_id);
  eventRow(about.list, "ID события", details.event_id);
  eventRow(about.list, "ID правила", details.rule_id);
  eventChipRow(about.card, "Классификация", details.classifications);
  eventChipRow(about.card, "Теги", details.event_tags);
  placeCard(facts, about);

  const serverInfo = details.server || {};
  const server = eventCard("Сервер");
  const address = [serverInfo.address, serverInfo.port].filter((part) => part != null && part !== "").join(":");
  eventRow(server.list, "Приложение", serverInfo.app_name);
  eventRow(server.list, "Адрес", address);
  eventRow(server.list, "Имя узла", serverInfo.hostname);
  placeCard(side, server);

  const clientInfo = details.client || {};
  const client = eventCard("Клиент");
  eventRow(client.list, "IP-адрес", clientInfo.ip);
  eventRow(client.list, "Страна", clientInfo.country);
  eventRow(client.list, "Пользователь", clientInfo.username);
  eventRow(client.list, "Браузер", [clientInfo.browser, clientInfo.browser_version].filter(Boolean).join(" "));
  eventRow(client.list, "ОС", clientInfo.os);
  placeCard(facts, client);

  const responseInfo = details.response || {};
  const response = eventCard("Ответ");
  eventRow(response.list, "Код", responseInfo.status_code == null ? "" : String(responseInfo.status_code));
  eventRow(response.list, "Размер", eventSize(responseInfo.size));
  eventPairs(response.card, "Заголовки", responseInfo.headers);
  placeCard(side, response);
  if (facts.childElementCount) {
    board.append(facts);
  }
  if (side.childElementCount) {
    board.append(side);
  }

  const requestInfo = details.request || {};
  const request = eventCard("Запрос");
  request.card.classList.add("ptaf-event-card-wide");
  const line = [requestInfo.method, requestInfo.uri || requestInfo.path].filter(Boolean).join(" ");
  eventRow(request.list, "Строка", line);
  eventRow(request.list, "Протокол", requestInfo.protocol);
  eventRow(request.list, "Хост", requestInfo.host);
  eventRow(request.list, "Размер", eventSize(requestInfo.size));
  eventPairs(request.card, "Параметры", (requestInfo.get_args || []).concat(requestInfo.post_args || []));
  eventPairs(request.card, "Куки", requestInfo.cookies);
  eventPairs(request.card, "Заголовки", requestInfo.headers);
  placeCard(board, request);
  panel.append(board);
}

function setPlainText(node, value) {
  const text = value == null ? "" : String(value);
  const created = document.createTextNode(text);
  if (!created || created.nodeType !== Node.TEXT_NODE) {
    return;
  }
  node.replaceChildren(created);
}

function xmlAppendText(node, text) {
  if (!text) {
    return;
  }
  const created = document.createTextNode(text);
  if (created && created.nodeType === Node.TEXT_NODE) {
    node.append(created);
  }
}

function xmlAppendSpan(node, className, text) {
  if (!text) {
    return;
  }
  const span = document.createElement("span");
  span.className = className;
  const created = document.createTextNode(text);
  if (!created || created.nodeType !== Node.TEXT_NODE) {
    return;
  }
  span.append(created);
  node.append(span);
}

function renderPrettyXmlLine(line) {
  const row = document.createElement("span");
  row.className = "ptaf-xml-line";
  const indent = line.match(/^\s*/);
  const lead = indent ? indent[0] : "";
  const body = line.slice(lead.length);
  xmlAppendText(row, lead);
  if (!body) {
    return row;
  }
  if (!body.startsWith("<") || !body.endsWith(">")) {
    xmlAppendText(row, body);
    return row;
  }
  const opener = body.startsWith("</") ? "</" : "<";
  const closer = body.endsWith("/>") ? "/>" : ">";
  const inner = body.slice(opener.length, body.length - closer.length);
  xmlAppendSpan(row, "ptaf-xml-bracket", opener);
  if (body.startsWith("<!--") || body.startsWith("<![CDATA[") || body.startsWith("<?") || body.startsWith("<!")) {
    xmlAppendSpan(row, "ptaf-xml-meta", inner);
    xmlAppendSpan(row, "ptaf-xml-bracket", closer);
    return row;
  }
  const parts = inner.match(/^([^\s/>]+)([\s\S]*)$/);
  if (!parts) {
    xmlAppendText(row, inner);
    xmlAppendSpan(row, "ptaf-xml-bracket", closer);
    return row;
  }
  xmlAppendSpan(row, "ptaf-xml-name", parts[1]);
  let rest = parts[2] || "";
  while (rest) {
    const gap = rest.match(/^\s+/);
    if (gap) {
      xmlAppendText(row, gap[0]);
      rest = rest.slice(gap[0].length);
      continue;
    }
    const attr = rest.match(/^([^\s=/>]+)(\s*=\s*)("[^"]*"|'[^']*')?/);
    if (!attr) {
      xmlAppendText(row, rest);
      break;
    }
    xmlAppendSpan(row, "ptaf-xml-attr-name", attr[1]);
    xmlAppendText(row, attr[2] || "");
    if (attr[3]) {
      xmlAppendSpan(row, "ptaf-xml-attr-value", attr[3]);
    }
    rest = rest.slice(attr[0].length);
  }
  xmlAppendSpan(row, "ptaf-xml-bracket", closer);
  return row;
}

function renderPrettyXml(node, value) {
  const lines = String(value || "").split("\n");
  const fragment = document.createDocumentFragment();
  lines.forEach((line, index) => {
    fragment.append(renderPrettyXmlLine(line));
    if (index !== lines.length - 1) {
      fragment.append(document.createTextNode("\n"));
    }
  });
  node.replaceChildren(fragment);
}

const JSON_INDENT = 4;

function updateJsonBracketStack(stack, line) {
  let inString = false;
  let escape = false;
  for (let index = 0; index < line.length; index += 1) {
    const ch = line[index];
    if (inString) {
      if (escape) {
        escape = false;
        continue;
      }
      if (ch === "\\") {
        escape = true;
        continue;
      }
      if (ch === "\"") {
        inString = false;
      }
      continue;
    }
    if (ch === "\"") {
      inString = true;
      continue;
    }
    if (ch === "{" || ch === "[") {
      stack.push(ch === "{" ? "object" : "array");
      continue;
    }
    if ((ch === "}" || ch === "]") && stack.length) {
      stack.pop();
    }
  }
}

function renderPrettyJsonLine(line, meta) {
  const row = document.createElement("span");
  row.className = "ptaf-json-line";
  const kinds = (meta && meta.kinds) || [];
  const arrayDepth = kinds.filter((kind) => kind === "array").length;
  if (arrayDepth) {
    row.classList.add("is-in-array");
    row.dataset.arrayDepth = String(arrayDepth);
  }
  let rest = String(line || "");
  const indent = rest.match(/^\s+/);
  const lead = indent ? indent[0] : "";
  if (lead) {
    const unit = (meta && meta.indentUnit) || JSON_INDENT;
    const depth = Math.floor(lead.length / unit);
    const gutter = document.createElement("span");
    gutter.className = "ptaf-json-indent";
    gutter.setAttribute("aria-hidden", "true");
    for (let level = 0; level < depth; level += 1) {
      const col = document.createElement("span");
      col.className = "ptaf-json-indent-col";
      col.dataset.depth = String(level + 1);
      if (kinds[level] === "array") {
        col.dataset.kind = "array";
      } else if (kinds[level] === "object") {
        col.dataset.kind = "object";
      }
      xmlAppendText(col, " ".repeat(unit));
      gutter.append(col);
    }
    const rem = lead.length - depth * unit;
    if (rem > 0) {
      xmlAppendText(gutter, " ".repeat(rem));
    }
    row.append(gutter);
    rest = rest.slice(lead.length);
  }
  while (rest) {
    if (rest.startsWith("\"")) {
      const match = rest.match(/^"(?:\\.|[^"\\])*"(?=\s*:)?/);
      if (match) {
        const after = rest.slice(match[0].length);
        const className = /^\s*:/.test(after) ? "ptaf-json-key" : "ptaf-json-string";
        xmlAppendSpan(row, className, match[0]);
        rest = after;
        continue;
      }
    }
    const literal = rest.match(/^(true|false|null)(?=[\s,\]}]|$)/);
    if (literal) {
      xmlAppendSpan(row, "ptaf-json-literal", literal[1]);
      rest = rest.slice(literal[1].length);
      continue;
    }
    const number = rest.match(/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?(?=[\s,\]}]|$)/);
    if (number) {
      xmlAppendSpan(row, "ptaf-json-number", number[0]);
      rest = rest.slice(number[0].length);
      continue;
    }
    const punct = rest[0];
    if (punct === "[" || punct === "]") {
      xmlAppendSpan(row, "ptaf-json-bracket is-array", punct);
      rest = rest.slice(1);
      continue;
    }
    if (punct === "{" || punct === "}") {
      xmlAppendSpan(row, "ptaf-json-bracket is-object", punct);
      rest = rest.slice(1);
      continue;
    }
    xmlAppendText(row, rest[0]);
    rest = rest.slice(1);
  }
  return row;
}

function renderPrettyJson(node, value) {
  const lines = String(value || "").split("\n");
  const fragment = document.createDocumentFragment();
  const stack = [];
  lines.forEach((line, index) => {
    const lead = String(line || "").match(/^\s*/)[0];
    const depth = Math.floor(lead.length / JSON_INDENT);
    fragment.append(renderPrettyJsonLine(line, {
      indentUnit: JSON_INDENT,
      kinds: stack.slice(0, depth),
    }));
    updateJsonBracketStack(stack, line);
    if (index !== lines.length - 1) {
      fragment.append(document.createTextNode("\n"));
    }
  });
  node.replaceChildren(fragment);
}

function prettyJsonInput(value) {
  let text = cleanDecodeText(value);
  if ((text.startsWith("\"") && text.endsWith("\"") && text.length > 2) || (text.startsWith("'") && text.endsWith("'") && text.length > 2)) {
    const inner = text.slice(1, -1).trim();
    if (inner.startsWith("{") || inner.startsWith("[")) {
      text = inner;
    }
  }
  return text;
}

function jsonScalarText(value) {
  if (typeof value === "string") {
    return value;
  }
  if (value === null) {
    return "null";
  }
  return String(value);
}

function jsonSoftWrapText(text) {
  return String(text || "").replace(/([.,;:=/\\|_+-])/g, "$1\u200b");
}

function jsonShortText(text, limit) {
  const value = String(text || "");
  if (value.length <= limit) {
    return value;
  }
  return `${value.slice(0, Math.max(0, limit - 1))}…`;
}

function jsonTypeShortName(typeValue) {
  if (typeof typeValue !== "string" || !typeValue.trim()) {
    return "";
  }
  const first = typeValue.split(",")[0].trim();
  const parts = first.split(".");
  return parts[parts.length - 1] || first;
}

function jsonContainerSummary(value) {
  if (Array.isArray(value)) {
    return `[${value.length} ${value.length === 1 ? "item" : "items"}]`;
  }
  if (value && typeof value === "object") {
    const count = Object.keys(value).length;
    return `(${count} ${count === 1 ? "key" : "keys"})`;
  }
  return "";
}

function jsonObjectPreview(value, limit) {
  if (Array.isArray(value)) {
    return jsonContainerSummary(value);
  }
  if (!value || typeof value !== "object") {
    return "";
  }
  const max = Number.isFinite(limit) ? limit : 3;
  const parts = [];
  for (const [key, child] of Object.entries(value)) {
    if (child && typeof child === "object") {
      continue;
    }
    parts.push(`${key}: ${jsonShortText(jsonScalarText(child), 48)}`);
    if (parts.length >= max) {
      break;
    }
  }
  if (!parts.length) {
    return jsonContainerSummary(value);
  }
  return parts.join(" · ");
}

function jsonGraphTitle(value, fallback) {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    if (typeof value.name === "string" && value.name.trim()) {
      return value.name.trim();
    }
    if (typeof value.$type === "string") {
      const short = jsonTypeShortName(value.$type);
      if (short) {
        return short;
      }
    }
    if (typeof value.type === "string") {
      const short = jsonTypeShortName(value.type);
      if (short) {
        return short;
      }
    }
  }
  return fallback;
}

function collectJsonGraph(data) {
  const nodes = [];
  const links = [];
  const maxNodes = 200;
  const truncated = () => nodes.length >= maxNodes;

  const addObjectNode = (value, title, path, depth) => {
    if (truncated()) {
      return null;
    }
    const id = `n${nodes.length}`;
    const fields = [];
    const node = {
      id,
      title,
      path,
      depth,
      tone: nodes.length % 6,
      kind: "object",
      summary: "",
      fields,
    };
    nodes.push(node);
    Object.entries(value).forEach(([key, child]) => {
      const childPath = path ? `${path}.${key}` : key;
      if (Array.isArray(child)) {
        const childIds = [];
        child.forEach((item, index) => {
          if (truncated()) {
            return;
          }
          const itemPath = `${childPath}[${index}]`;
          if (item && typeof item === "object" && !Array.isArray(item)) {
            const childId = addObjectNode(item, jsonGraphTitle(item, `${key}[${index}]`), itemPath, depth + 1);
            if (childId) {
              links.push({ from: id, to: childId, key });
              childIds.push(childId);
            }
            return;
          }
          if (Array.isArray(item)) {
            const childId = addArrayNode(item, `${key}[${index}]`, itemPath, depth + 1);
            if (childId) {
              links.push({ from: id, to: childId, key });
              childIds.push(childId);
            }
          }
        });
        const childTitle = childIds.length
          ? `${key} → ${childIds.length} ${childIds.length === 1 ? "node" : "nodes"}`
          : jsonContainerSummary(child);
        fields.push({
          key,
          kind: "array",
          text: jsonObjectPreview(child),
          linkText: childTitle,
          childId: childIds[0] || null,
          path: childPath,
        });
        return;
      }
      if (child && typeof child === "object") {
        const childTitle = jsonGraphTitle(child, key);
        const childId = addObjectNode(child, childTitle, childPath, depth + 1);
        if (childId) {
          links.push({ from: id, to: childId, key });
        }
        fields.push({
          key,
          kind: "object",
          text: jsonObjectPreview(child),
          linkText: `→ ${childTitle}`,
          childId,
          path: childPath,
        });
        return;
      }
      fields.push({
        key,
        kind: child === null ? "null" : typeof child,
        text: jsonScalarText(child),
        linkText: "",
        childId: null,
        path: childPath,
      });
    });
    return id;
  };

  const addArrayNode = (value, title, path, depth) => {
    if (truncated()) {
      return null;
    }
    const id = `n${nodes.length}`;
    const fields = [];
    const node = {
      id,
      title,
      path,
      depth,
      tone: nodes.length % 6,
      kind: "array",
      summary: jsonContainerSummary(value),
      fields,
    };
    nodes.push(node);
    value.forEach((item, index) => {
      if (truncated()) {
        return;
      }
      const key = String(index);
      const itemPath = `${path}[${index}]`;
      if (item && typeof item === "object" && !Array.isArray(item)) {
        const childTitle = jsonGraphTitle(item, `${title}[${index}]`);
        const childId = addObjectNode(item, childTitle, itemPath, depth + 1);
        if (childId) {
          links.push({ from: id, to: childId, key });
        }
        fields.push({
          key,
          kind: "object",
          text: jsonObjectPreview(item),
          linkText: `→ ${childTitle}`,
          childId,
          path: itemPath,
        });
        return;
      }
      if (Array.isArray(item)) {
        const childId = addArrayNode(item, `${title}[${index}]`, itemPath, depth + 1);
        if (childId) {
          links.push({ from: id, to: childId, key });
        }
        fields.push({
          key,
          kind: "array",
          text: jsonObjectPreview(item),
          linkText: `→ ${title}[${index}]`,
          childId,
          path: itemPath,
        });
        return;
      }
      fields.push({
        key,
        kind: item === null ? "null" : typeof item,
        text: jsonScalarText(item),
        linkText: "",
        childId: null,
        path: itemPath,
      });
    });
    return id;
  };

  if (Array.isArray(data)) {
    addArrayNode(data, "root", "root", 0);
  } else if (data && typeof data === "object") {
    const keys = Object.keys(data);
    const title = keys.length === 1 ? keys[0] : jsonGraphTitle(data, "root");
    addObjectNode(data, title, "", 0);
  } else {
    nodes.push({
      id: "n0",
      title: "value",
      path: "",
      depth: 0,
      tone: 0,
      kind: "value",
      summary: "",
      fields: [{ key: "value", kind: data === null ? "null" : typeof data, text: jsonScalarText(data), childId: null, path: "value" }],
    });
  }
  return { nodes, links, truncated: truncated() };
}

function jsonGraphPortId(nodeId, key) {
  return `${nodeId}:${key}`;
}

function renderJsonGraphNode(model) {
  const card = document.createElement("div");
  card.className = "ptaf-jsonviz-node";
  card.dataset.nodeId = model.id;
  card.dataset.tone = String(model.tone);
  card.dataset.kind = model.kind;
  card.dataset.search = `${model.title} ${model.path} ${model.fields.map((field) => `${field.key} ${field.text} ${field.linkText || ""}`).join(" ")}`.toLowerCase();
  if (model.path) {
    card.title = model.path;
  }

  const title = document.createElement("div");
  title.className = "ptaf-jsonviz-title";
  xmlAppendText(title, model.title);
  card.append(title);

  if (model.summary && model.kind === "array") {
    const summary = document.createElement("div");
    summary.className = "ptaf-jsonviz-summary";
    xmlAppendText(summary, model.summary);
    card.append(summary);
  }

  const body = document.createElement("div");
  body.className = "ptaf-jsonviz-fields";
  model.fields.forEach((field) => {
    const row = document.createElement("div");
    row.className = "ptaf-jsonviz-field";
    row.dataset.kind = field.kind;
    if (field.childId) {
      row.dataset.port = jsonGraphPortId(model.id, field.key);
      row.classList.add("is-link");
    }
    const key = document.createElement("span");
    key.className = "ptaf-jsonviz-field-key";
    xmlAppendText(key, field.key);
    row.append(key);
    if (field.childId) {
      const link = document.createElement("span");
      link.className = "ptaf-jsonviz-field-value";
      const label = field.linkText || field.text || "→";
      xmlAppendText(link, label);
      if (field.text && field.text !== field.linkText) {
        link.title = field.text;
      }
      row.append(link);
    } else {
      const value = document.createElement("span");
      value.className = "ptaf-jsonviz-field-value";
      if (field.text) {
        value.title = field.text;
      }
      xmlAppendText(value, jsonSoftWrapText(jsonShortText(field.text, 96)));
      row.append(value);
    }
    body.append(row);
  });
  if (!model.fields.length) {
    const empty = document.createElement("div");
    empty.className = "ptaf-jsonviz-empty";
    xmlAppendText(empty, model.kind === "array" ? "empty array" : "empty object");
    body.append(empty);
  }
  card.append(body);
  return card;
}

function drawJsonGraphLinks(canvas, svg, links) {
  while (svg.firstChild) {
    svg.removeChild(svg.firstChild);
  }
  const width = Math.max(canvas.scrollWidth, canvas.clientWidth, 1);
  const height = Math.max(canvas.scrollHeight, canvas.clientHeight, 1);
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("width", String(width));
  svg.setAttribute("height", String(height));
  svg.style.width = `${width}px`;
  svg.style.height = `${height}px`;
  const canvasRect = canvas.getBoundingClientRect();
  const scrollLeft = canvas.scrollLeft;
  const scrollTop = canvas.scrollTop;
  links.forEach((link) => {
    const port = jsonGraphPortId(link.from, link.key).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
    const toId = String(link.to).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
    const from = canvas.querySelector(`[data-port="${port}"]`);
    const to = canvas.querySelector(`[data-node-id="${toId}"]`);
    if (!from || !to) {
      return;
    }
    const fromRect = from.getBoundingClientRect();
    const toRect = to.getBoundingClientRect();
    if (!fromRect.width && !fromRect.height) {
      return;
    }
    const x1 = fromRect.right - canvasRect.left + scrollLeft;
    const y1 = fromRect.top + fromRect.height / 2 - canvasRect.top + scrollTop;
    const x2 = toRect.left - canvasRect.left + scrollLeft;
    const y2 = toRect.top + toRect.height / 2 - canvasRect.top + scrollTop;
    const mid = x1 + Math.max(16, (x2 - x1) / 2);
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", `M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`);
    path.setAttribute("class", "ptaf-jsonviz-edge");
    svg.append(path);
  });
}

function bindJsonGraphSearch(root, canvas) {
  const input = root.querySelector(".ptaf-jsonviz-search-input");
  const count = root.querySelector(".ptaf-jsonviz-search-count");
  if (!input || !count) {
    return;
  }
  const apply = () => {
    const query = String(input.value || "").trim().toLowerCase();
    const cards = [...canvas.querySelectorAll(".ptaf-jsonviz-node")];
    let matches = 0;
    let first = null;
    cards.forEach((card) => {
      const hay = card.dataset.search || "";
      const ok = !query || hay.includes(query);
      card.classList.toggle("is-dimmed", Boolean(query) && !ok);
      card.classList.toggle("is-match", Boolean(query) && ok);
      if (ok && query) {
        matches += 1;
        if (!first) {
          first = card;
        }
      }
    });
    count.textContent = query ? `${matches} / ${cards.length}` : `${cards.length}`;
    if (first) {
      first.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  };
  input.addEventListener("input", apply);
  apply();
}

function renderJsonVisual(node, value) {
  let data = null;
  try {
    data = JSON.parse(prettyJsonInput(value));
  } catch (error) {
    throw new Error("Выделенный текст не является JSON.");
  }
  const graph = collectJsonGraph(data);
  const wrap = document.createElement("div");
  wrap.className = "ptaf-jsonviz";

  const canvas = document.createElement("div");
  canvas.className = "ptaf-jsonviz-canvas";
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.classList.add("ptaf-jsonviz-edges");
  svg.setAttribute("aria-hidden", "true");
  canvas.append(svg);

  const columns = document.createElement("div");
  columns.className = "ptaf-jsonviz-columns";
  const byDepth = new Map();
  graph.nodes.forEach((model) => {
    if (!byDepth.has(model.depth)) {
      byDepth.set(model.depth, []);
    }
    byDepth.get(model.depth).push(model);
  });
  [...byDepth.keys()].sort((a, b) => a - b).forEach((depth) => {
    const column = document.createElement("div");
    column.className = "ptaf-jsonviz-column";
    byDepth.get(depth).forEach((model) => {
      column.append(renderJsonGraphNode(model));
    });
    columns.append(column);
  });
  canvas.append(columns);
  wrap.append(canvas);

  const search = document.createElement("div");
  search.className = "ptaf-jsonviz-search";
  const label = document.createElement("label");
  label.className = "ptaf-jsonviz-search-label";
  xmlAppendText(label, "Search Node");
  const input = document.createElement("input");
  input.type = "search";
  input.className = "ptaf-jsonviz-search-input";
  input.placeholder = "имя, путь или значение";
  input.autocomplete = "off";
  input.spellcheck = false;
  const count = document.createElement("span");
  count.className = "ptaf-jsonviz-search-count";
  search.append(label, input, count);
  wrap.append(search);

  if (graph.truncated) {
    const note = document.createElement("div");
    note.className = "ptaf-jsonviz-note";
    xmlAppendText(note, "Показаны первые 200 узлов.");
    wrap.append(note);
  }

  node.replaceChildren(wrap);
  bindJsonGraphSearch(wrap, canvas);
  const redraw = () => drawJsonGraphLinks(canvas, svg, graph.links);
  window.requestAnimationFrame(() => {
    redraw();
    window.requestAnimationFrame(redraw);
  });
  canvas.addEventListener("scroll", redraw);
  if (typeof ResizeObserver === "function") {
    const observer = new ResizeObserver(() => redraw());
    observer.observe(canvas);
    observer.observe(columns);
  }
}

function renderDecodeOutput(node, value, kind) {
  if (kind === "json") {
    renderPrettyJson(node, value);
    return;
  }
  if (kind === "xml") {
    renderPrettyXml(node, value);
    return;
  }
  setPlainText(node, value);
}

function decodeViews(host) {
  const root = host && host.shadowRoot;
  if (!root) {
    return null;
  }
  return {
    views: root.querySelector(".ptaf-decode-views"),
    out: root.querySelector(".ptaf-decode-out"),
    viz: root.querySelector(".ptaf-decode-viz"),
  };
}

function clearDecodeViz(host) {
  const parts = decodeViews(host);
  if (!parts || !parts.viz) {
    return;
  }
  parts.viz.hidden = true;
  parts.viz.replaceChildren();
  if (parts.views) {
    parts.views.classList.remove("is-split");
  }
}

function showDecodeJsonViz(host, jsonText) {
  const parts = decodeViews(host);
  if (!parts || !parts.out || !parts.viz || !parts.views) {
    return;
  }
  renderPrettyJson(parts.out, jsonText);
  parts.out.hidden = false;
  renderJsonVisual(parts.viz, jsonText);
  parts.viz.hidden = false;
  parts.views.classList.add("is-split");
}

function protectPlainNode(node) {
  node.setAttribute("contenteditable", "false");
  node.spellcheck = false;
  node.draggable = false;
  node.setAttribute("translate", "no");
  if (node.dataset.ptafPlainBound) {
    return;
  }
  node.dataset.ptafPlainBound = "1";
  for (const type of ["dragstart", "dragover", "drop", "paste", "cut", "beforeinput"]) {
    node.addEventListener(type, (event) => {
      event.preventDefault();
      event.stopPropagation();
    });
  }
}

function plainTextHost(node) {
  const el = node && node.nodeType === 1 ? node : node && node.parentElement;
  if (!el || typeof el.closest !== "function") {
    return false;
  }
  return Boolean(el.closest(".ptaf-decode-out, .ptaf-event-raw"));
}

function attackSelectionText() {
  const found = [];
  if (typeof window.getSelection === "function") {
    found.push(window.getSelection());
  }
  for (const id of [DECODE_ID, EVENT_VIEW_ID]) {
    const host = document.getElementById(id);
    const root = host && host.shadowRoot;
    if (root && typeof root.getSelection === "function") {
      try {
        found.push(root.getSelection());
      } catch (error) {
        /* selection is unavailable in this shadow root */
      }
    }
  }
  for (const selection of found) {
    if (!selection || selection.isCollapsed) {
      continue;
    }
    if (!plainTextHost(selection.anchorNode)) {
      continue;
    }
    return selection.toString();
  }
  return null;
}

function copyEventInPlainText(event) {
  const path = typeof event.composedPath === "function" ? event.composedPath() : [];
  if (path.some((node) => plainTextHost(node))) {
    return true;
  }
  return event.target && (event.target.id === DECODE_ID || event.target.id === EVENT_VIEW_ID) && attackSelectionText() != null;
}

function onAttackCopy(event) {
  if (!copyEventInPlainText(event) || !event.clipboardData) {
    return;
  }
  const text = attackSelectionText();
  if (text == null) {
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  event.clipboardData.clearData();
  event.clipboardData.setData("text/plain", text);
}

function fillRawPanel(panel, raw, emptyLabel) {
  const view = rawViewText(raw);
  const pre = document.createElement("pre");
  pre.className = "ptaf-event-raw";
  protectPlainNode(pre);
  if (view.binary) {
    setPlainText(pre, `${emptyLabel} в двоичном виде, ${view.size} байт.`);
  } else if (!view.text) {
    setPlainText(pre, `${emptyLabel} не сохранён.`);
  } else {
    setPlainText(pre, view.text);
  }
  panel.append(pre);
}

function openEventView(data) {
  closeEventView();
  const event = data.event || {};
  const host = document.createElement("div");
  host.id = EVENT_VIEW_ID;
  host.style.cssText = "all:initial;display:block;position:fixed;inset:0;z-index:2147483646;";
  const shadow = typeof attachUi === "function" ? attachUi(host) : null;
  if (!shadow) {
    host.remove();
    eventToast("Не удалось открыть просмотр события.");
    return;
  }
  const backdrop = document.createElement("div");
  backdrop.className = "ptaf-bulk-backdrop";
  const dialog = document.createElement("div");
  dialog.className = "ptaf-event-view";
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
  dialog.tabIndex = -1;

  const heading = document.createElement("div");
  heading.className = "ptaf-event-heading";
  const title = document.createElement("h2");
  title.textContent = event.rule_name || "Событие безопасности";
  const close = document.createElement("button");
  close.type = "button";
  close.className = "ptaf-event-close";
  close.textContent = "Закрыть";
  close.addEventListener("click", closeEventView);
  heading.append(title, close);

  const note = document.createElement("p");
  note.className = "ptaf-event-note";
  note.textContent = "Событие из файла, только просмотр: в систему оно не записывается. Это дополнительный модуль (addon). Компания Positive Technologies его не поддерживает.";

  const tabs = document.createElement("div");
  tabs.className = "ptaf-event-tabs";
  const panels = document.createElement("div");
  panels.className = "ptaf-event-panels";
  const pages = [
    { id: "event", label: "Событие" },
    { id: "request", label: "Сырой запрос" },
  ];
  if (data.raw_response) {
    pages.push({ id: "response", label: "Сырой ответ" });
  }
  pages.forEach((page, index) => {
    const tab = document.createElement("button");
    tab.type = "button";
    tab.className = "ptaf-event-tab";
    tab.textContent = page.label;
    tab.setAttribute("aria-selected", index === 0 ? "true" : "false");
    const panel = document.createElement("div");
    panel.className = "ptaf-event-panel";
    panel.hidden = index !== 0;
    if (page.id === "event") {
      fillEventDetails(panel, data.details || event);
    } else if (page.id === "request") {
      fillRawPanel(panel, data.raw_request, "Сырой запрос");
    } else {
      fillRawPanel(panel, data.raw_response, "Сырой ответ");
    }
    tab.addEventListener("click", () => {
      tabs.querySelectorAll(".ptaf-event-tab").forEach((item) => item.setAttribute("aria-selected", item === tab ? "true" : "false"));
      [...panels.children].forEach((item) => {
        item.hidden = item !== panel;
      });
    });
    tabs.append(tab);
    panels.append(panel);
  });

  dialog.append(heading, note, tabs, panels);
  backdrop.append(dialog);
  backdrop.addEventListener("click", (click) => {
    if (click.target === backdrop) {
      closeEventView();
    }
  });
  shadow.append(backdrop);
  document.body.append(host);
  dialog.focus();
}

function bindEventImport(button) {
  button.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    pickEventFile();
  });
  button.addEventListener("dragover", (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = "copy";
    }
    button.dataset.drag = "1";
    button.style.outline = "2px solid #4c8dff";
    button.style.outlineOffset = "2px";
  });
  button.addEventListener("dragleave", (event) => {
    event.preventDefault();
    event.stopPropagation();
    delete button.dataset.drag;
    button.style.outline = "";
    button.style.outlineOffset = "";
  });
  button.addEventListener("drop", (event) => {
    event.preventDefault();
    event.stopPropagation();
    delete button.dataset.drag;
    button.style.outline = "";
    button.style.outlineOffset = "";
    const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
    if (!file) {
      eventToast("Перетащите файл JSON.");
      return;
    }
    readEventFile(file);
  });
}

function placeEventImport() {
  const existing = document.getElementById(EVENT_IMPORT_ID);
  if (!eventExperimental) {
    if (existing) {
      existing.remove();
    }
    closeEventView();
    return;
  }
  const slot = eventImportSlot();
  if (!slot) {
    if (existing) {
      existing.remove();
    }
    return;
  }
  if (existing && existing.ptafEventBound && existing.parentElement === slot) {
    return;
  }
  if (existing) {
    existing.remove();
  }
  const button = document.createElement("button");
  button.id = EVENT_IMPORT_ID;
  button.type = "button";
  button.ptafEventBound = true;
  button.textContent = EVENT_IMPORT_LABEL;
  button.title = "Эксперимент. Открыть JSON события для просмотра. В систему событие не записывается";
  button.style.cssText = "box-sizing:border-box;flex:0 0 auto;align-self:center;height:32px;margin:0 0 0 8px;padding:0 12px;border:1px solid rgba(180,186,204,.45);border-radius:8px;background:transparent;color:inherit;font:13px/16px Inter,Segoe UI,sans-serif;white-space:nowrap;cursor:pointer;";
  bindEventImport(button);
  slot.append(button);
}

let eventDownloadEnabled = false;

function placeEventDownload() {
  const existing = document.getElementById(EVENT_DOWNLOAD_ID);
  if (!eventDownloadEnabled) {
    if (existing) {
      existing.remove();
    }
    return;
  }
  const place = eventCardSlot();
  if (!place) {
    if (existing) {
      existing.remove();
    }
    return;
  }
  const samePlace = existing && existing.ptafEventBound && existing.parentElement === place.slot && existing.dataset.header === (place.header ? "1" : "0");
  if (samePlace) {
    existing.disabled = eventDownloading;
    return;
  }
  if (existing) {
    existing.remove();
  }
  const button = document.createElement("button");
  button.id = EVENT_DOWNLOAD_ID;
  button.type = "button";
  button.ptafEventBound = true;
  button.dataset.header = place.header ? "1" : "0";
  button.textContent = eventDownloading ? "…" : EVENT_DOWNLOAD_LABEL;
  button.disabled = eventDownloading;
  button.title = "Эксперимент. Скачать событие целиком: все поля и сырой запрос";
  button.style.cssText = place.header
    ? "box-sizing:border-box;flex:0 0 auto;align-self:center;height:24px;margin:0 8px 0 auto;padding:0 10px;border:1px solid rgba(180,186,204,.45);border-radius:8px;background:transparent;color:inherit;font:13px/16px Inter,Segoe UI,sans-serif;white-space:nowrap;cursor:pointer;"
    : "box-sizing:border-box;flex:0 0 auto;align-self:center;height:32px;margin:0 8px 0 0;padding:0 12px;border:1px solid rgba(180,186,204,.45);border-radius:8px;background:transparent;color:inherit;font:13px/16px Inter,Segoe UI,sans-serif;white-space:nowrap;cursor:pointer;";
  button.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    downloadOpenEvent(button);
  });
  if (place.before && place.before.parentElement === place.slot) {
    place.slot.insertBefore(button, place.before);
  } else {
    place.slot.append(button);
  }
}

function elementPlainDecodeText(el) {
  if (!el || typeof document.createRange !== "function") {
    return cleanDecodeText(el && el.textContent);
  }
  const range = document.createRange();
  try {
    range.selectNodeContents(el);
  } catch (error) {
    return cleanDecodeText(el.textContent);
  }
  return cleanDecodeText(decodeRangeText(range));
}

function linePlainDecodeText(line) {
  if (!line || typeof document.createRange !== "function") {
    return String((line && line.textContent) || "").replace(/\u00a0/g, " ").replace(/[\u200b\u200c\u200d\ufeff]/g, "").replace(/\s+$/g, "");
  }
  const range = document.createRange();
  try {
    range.selectNodeContents(line);
  } catch (error) {
    return String(line.textContent || "").replace(/\u00a0/g, " ").replace(/[\u200b\u200c\u200d\ufeff]/g, "").replace(/\s+$/g, "");
  }
  return String(decodeRangeText(range) || "").replace(/\u00a0/g, " ").replace(/[\u200b\u200c\u200d\ufeff]/g, "").replace(/\s+$/g, "");
}

function rawRequestHost() {
  const view = document.getElementById(EVENT_VIEW_ID);
  if (view && view.shadowRoot) {
    const tabs = [...view.shadowRoot.querySelectorAll(".ptaf-event-tab")];
    const panels = [...view.shadowRoot.querySelectorAll(".ptaf-event-panel")];
    const index = tabs.findIndex((tab) => tab.getAttribute("aria-selected") === "true");
    const label = index >= 0 ? String(tabs[index].textContent || "") : "";
    if (/запрос/i.test(label) && panels[index]) {
      const raw = panels[index].querySelector(".ptaf-event-raw");
      if (raw) {
        return { kind: "raw", el: raw };
      }
    }
  }
  const modal = document.querySelector("ptaf-events .waf-modal-active, .waf-modal-active");
  const prism = (modal && modal.querySelector("ptaf-prism"))
    || (typeof ptafRawRequestHost === "function" ? ptafRawRequestHost() : document.querySelector("ptaf-events ptaf-prism, ptaf-prism"));
  if (!prism) {
    return null;
  }
  return { kind: "prism", el: prism };
}

function rawRequestCodeElement() {
  const host = rawRequestHost();
  if (!host) {
    return null;
  }
  if (host.kind === "raw") {
    return host.el;
  }
  const root = host.el.shadowRoot || host.el;
  return root.querySelector("code.wrap, code") || root.querySelector(".line") || host.el;
}

function rawRequestPlainText() {
  const host = rawRequestHost();
  if (!host) {
    return "";
  }
  if (host.kind === "raw") {
    return String(host.el.textContent || "").replace(/\u00a0/g, " ").replace(/[\u200b\u200c\u200d\ufeff]/g, "");
  }
  const root = host.el.shadowRoot || host.el;
  const lines = [...root.querySelectorAll(".line")];
  if (lines.length) {
    return lines.map((line) => linePlainDecodeText(line)).join("\n");
  }
  const code = root.querySelector("code.wrap, code");
  return code ? elementPlainDecodeText(code) : elementPlainDecodeText(host.el);
}

function httpMessageBody(text) {
  const source = String(text || "").replace(/^\uFEFF/, "");
  const blank = source.match(/\r?\n\r?\n([\s\S]*)$/);
  if (blank) {
    const body = blank[1].replace(/\s+$/, "");
    if (body) {
      return body;
    }
  }
  const lines = source.split(/\r?\n/);
  if (lines.length < 2) {
    throw new Error("В сыром запросе нет тела.");
  }
  let index = 1;
  while (index < lines.length) {
    const line = lines[index];
    if (line === "") {
      index += 1;
      break;
    }
    if (/^[!#$%&'*+.0-9A-Z^_`a-z|~-]+:\s*/.test(line)) {
      index += 1;
      continue;
    }
    break;
  }
  const body = lines.slice(index).join("\n").replace(/\s+$/, "");
  if (!body) {
    throw new Error("Тело запроса пустое.");
  }
  return body;
}

function readRequestBodyText() {
  const raw = rawRequestPlainText();
  if (!cleanDecodeText(raw)) {
    throw new Error("Откройте сырой запрос.");
  }
  return httpMessageBody(raw);
}

function openDecodeRequestBody() {
  if (!decodeWatching || eventStopped) {
    eventToast("Включите декодирование выделенного текста в параметрах расширения.");
    return;
  }
  let body = "";
  try {
    body = readRequestBodyText();
  } catch (error) {
    eventToast((error && error.message) || "Не удалось прочитать тело запроса.");
    return;
  }
  if (body.length > 500000) {
    eventToast("Выделение слишком длинное.");
    return;
  }
  decodeBodyClick = true;
  window.setTimeout(() => {
    decodeBodyClick = false;
  }, 50);
  showDecodePop({ text: body, range: null });
  const host = document.getElementById(DECODE_ID);
  if (!host || !host.shadowRoot) {
    return;
  }
  decodeChain = [];
  decodeResultText = body;
  clearDecodeViz(host);
  const caption = host.shadowRoot.querySelector(".ptaf-decode-caption");
  const out = host.shadowRoot.querySelector(".ptaf-decode-out");
  const copy = host.shadowRoot.querySelector("[data-decode='copy']");
  caption.hidden = false;
  caption.textContent = DECODE_BODY_LABEL;
  setPlainText(out, body);
  out.hidden = false;
  copy.hidden = false;
  placeDecodePop(host);
}

function placeDecodeBodyButton() {
  const existing = document.getElementById(DECODE_BODY_ID);
  if (!decodeWatching || eventStopped) {
    if (existing) {
      existing.remove();
    }
    return;
  }
  const place = eventCardSlot();
  if (!place || !rawRequestHost()) {
    if (existing) {
      existing.remove();
    }
    return;
  }
  const samePlace = existing && existing.ptafEventBound && existing.parentElement === place.slot && existing.dataset.header === (place.header ? "1" : "0");
  if (samePlace) {
    existing.textContent = DECODE_BODY_LABEL;
    existing.title = "Открыть тело сырого запроса в панели декодирования без выделения";
    return;
  }
  if (existing) {
    existing.remove();
  }
  const button = document.createElement("button");
  button.id = DECODE_BODY_ID;
  button.type = "button";
  button.ptafEventBound = true;
  button.dataset.header = place.header ? "1" : "0";
  button.textContent = DECODE_BODY_LABEL;
  button.title = "Открыть тело сырого запроса в панели декодирования без выделения";
  button.style.cssText = place.header
    ? "box-sizing:border-box;flex:0 1 auto;align-self:center;max-width:280px;height:auto;min-height:24px;margin:0 8px 0 0;padding:2px 10px;border:1px solid rgba(180,186,204,.45);border-radius:8px;background:transparent;color:inherit;font:12px/15px Inter,Segoe UI,sans-serif;white-space:normal;text-align:left;cursor:pointer;"
    : "box-sizing:border-box;flex:0 1 auto;align-self:center;max-width:320px;height:auto;min-height:32px;margin:0 8px 0 0;padding:4px 12px;border:1px solid rgba(180,186,204,.45);border-radius:8px;background:transparent;color:inherit;font:12px/15px Inter,Segoe UI,sans-serif;white-space:normal;text-align:left;cursor:pointer;";
  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    event.stopPropagation();
  });
  button.addEventListener("mousedown", (event) => {
    event.preventDefault();
    event.stopPropagation();
  });
  button.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    openDecodeRequestBody();
  });
  const download = document.getElementById(EVENT_DOWNLOAD_ID);
  const before = (download && download.parentElement === place.slot && download)
    || (place.before && place.before.parentElement === place.slot && place.before)
    || null;
  if (before) {
    place.slot.insertBefore(button, before);
  } else {
    place.slot.append(button);
  }
}

function cleanDecodeText(value) {
  return String(value || "").replace(/\u00a0/g, " ").replace(/[\u200b\u200c\u200d\ufeff]/g, "").trim();
}

function textIsMostlyBinary(text) {
  const sample = Math.min(text.length, 240);
  if (!sample) {
    return true;
  }
  let bad = 0;
  for (let index = 0; index < sample; index += 1) {
    const code = text.charCodeAt(index);
    if (code === 9 || code === 10 || code === 13) {
      continue;
    }
    if (code < 32) {
      bad += 1;
    }
  }
  return bad / sample > 0.15;
}

function urlDecodeText(value) {
  const prepared = cleanDecodeText(value).replace(/%u([0-9a-fA-F]{4})/g, (match, hex) => {
    const code = parseInt(hex, 16);
    return Number.isFinite(code) ? String.fromCharCode(code) : match;
  });
  try {
    return decodeURIComponent(prepared);
  } catch (error) {
    const bytes = [];
    for (let index = 0; index < prepared.length; index += 1) {
      const hex = prepared.slice(index + 1, index + 3);
      if (prepared[index] === "%" && /^[0-9a-fA-F]{2}$/.test(hex)) {
        bytes.push(parseInt(hex, 16));
        index += 2;
        continue;
      }
      const code = prepared.charCodeAt(index);
      if (code < 128) {
        bytes.push(code);
        continue;
      }
      const encoded = new TextEncoder().encode(prepared.charAt(index));
      for (const byte of encoded) {
        bytes.push(byte);
      }
    }
    return new TextDecoder("utf-8", { fatal: false }).decode(new Uint8Array(bytes));
  }
}

function base64DecodeText(value) {
  let text = cleanDecodeText(value).replace(/\s+/g, "");
  if ((text.startsWith('"') && text.endsWith('"') && text.length > 2) || (text.startsWith("'") && text.endsWith("'") && text.length > 2)) {
    text = text.slice(1, -1).replace(/\s+/g, "");
  }
  const dataUrl = text.match(/^data:[^,]*,([\s\S]*)$/i);
  if (dataUrl) {
    text = dataUrl[1].replace(/\s+/g, "");
  }
  if (text.length < 4 || !/^[A-Za-z0-9+/_-]+={0,2}$/.test(text)) {
    throw new Error("Выделенный текст не похож на Base64.");
  }
  text = text.replace(/-/g, "+").replace(/_/g, "/");
  const pad = text.length % 4;
  if (pad === 1) {
    throw new Error("Выделенный текст не похож на Base64.");
  }
  if (pad) {
    text += "=".repeat(4 - pad);
  }
  let binary = "";
  try {
    binary = atob(text);
  } catch (error) {
    throw new Error("Не удалось декодировать Base64.");
  }
  if (!binary) {
    throw new Error("Base64 декодировался в пустую строку.");
  }
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  let decoded = binary;
  try {
    decoded = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch (error) {
    decoded = binary;
  }
  if (textIsMostlyBinary(decoded)) {
    throw new Error("Base64 не является текстом.");
  }
  return decoded;
}

function jwtPartJson(segment) {
  let text = String(segment || "").replace(/-/g, "+").replace(/_/g, "/");
  if (!text || !/^[A-Za-z0-9+/]+={0,2}$/.test(text)) {
    throw new Error("Выделенный текст не похож на JWT.");
  }
  const pad = text.length % 4;
  if (pad === 1) {
    throw new Error("Выделенный текст не похож на JWT.");
  }
  if (pad) {
    text += "=".repeat(4 - pad);
  }
  let binary = "";
  try {
    binary = atob(text);
  } catch (error) {
    throw new Error("Выделенный текст не похож на JWT.");
  }
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  let decoded = "";
  try {
    decoded = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch (error) {
    throw new Error("Выделенный текст не похож на JWT.");
  }
  let data = null;
  try {
    data = JSON.parse(decoded);
  } catch (error) {
    throw new Error("Выделенный текст не похож на JWT.");
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Выделенный текст не похож на JWT.");
  }
  return data;
}

function jwtDecodeText(value) {
  let text = cleanDecodeText(value);
  if ((text.startsWith('"') && text.endsWith('"') && text.length > 2) || (text.startsWith("'") && text.endsWith("'") && text.length > 2)) {
    text = text.slice(1, -1).trim();
  }
  text = text.replace(/^bearer\s+/i, "");
  text = text.replace(/\s+/g, "");
  const parts = text.split(".");
  if (parts.length !== 2 && parts.length !== 3) {
    throw new Error("Выделенный текст не похож на JWT.");
  }
  const header = jwtPartJson(parts[0]);
  const payload = jwtPartJson(parts[1]);
  const lines = ["header", JSON.stringify(header, null, 2), "", "payload", JSON.stringify(payload, null, 2)];
  const times = ["exp", "nbf", "iat"].map((key) => {
    const stamp = eventStamp(payload[key]);
    return stamp ? `${key} ${stamp}` : "";
  }).filter(Boolean);
  if (times.length) {
    lines.push("", times.join("\n"));
  }
  lines.push("", "signature");
  if (parts.length === 3 && parts[2]) {
    lines.push(parts[2], "подпись не проверялась");
  } else {
    lines.push("подпись отсутствует");
  }
  return lines.join("\n");
}

function prettyJsonText(value) {
  let text = cleanDecodeText(value);
  if ((text.startsWith('"') && text.endsWith('"') && text.length > 2) || (text.startsWith("'") && text.endsWith("'") && text.length > 2)) {
    const inner = text.slice(1, -1).trim();
    if (inner.startsWith("{") || inner.startsWith("[")) {
      text = inner;
    }
  }
  let data = null;
  try {
    data = JSON.parse(text);
  } catch (error) {
    throw new Error("Выделенный текст не является JSON.");
  }
  return JSON.stringify(data, null, JSON_INDENT);
}

function htmlEntityMap() {
  if (htmlEntityMap.table) {
    return htmlEntityMap.table;
  }
  const names = "nbsp iexcl cent pound curren yen brvbar sect uml copy ordf laquo not shy reg macr deg plusmn sup2 sup3 acute micro para middot cedil sup1 ordm raquo frac14 frac12 frac34 iquest Agrave Aacute Acirc Atilde Auml Aring AElig Ccedil Egrave Eacute Ecirc Euml Igrave Iacute Icirc Iuml ETH Ntilde Ograve Oacute Ocirc Otilde Ouml times Oslash Ugrave Uacute Ucirc Uuml Yacute THORN szlig agrave aacute acirc atilde auml aring aelig ccedil egrave eacute ecirc euml igrave iacute icirc iuml eth ntilde ograve oacute ocirc otilde ouml divide oslash ugrave uacute ucirc uuml yacute thorn yuml".split(" ");
  const map = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: "\"",
    apos: "'",
  };
  for (let index = 0; index < names.length; index += 1) {
    map[names[index]] = String.fromCharCode(160 + index);
  }
  const extra = {
    OElig: 338,
    oelig: 339,
    Scaron: 352,
    scaron: 353,
    Yuml: 376,
    fnof: 402,
    circ: 710,
    tilde: 732,
    ensp: 8194,
    emsp: 8195,
    thinsp: 8201,
    zwnj: 8204,
    zwj: 8205,
    lrm: 8206,
    rlm: 8207,
    ndash: 8211,
    mdash: 8212,
    lsquo: 8216,
    rsquo: 8217,
    sbquo: 8218,
    ldquo: 8220,
    rdquo: 8221,
    bdquo: 8222,
    dagger: 8224,
    Dagger: 8225,
    bull: 8226,
    hellip: 8230,
    permil: 8240,
    prime: 8242,
    Prime: 8243,
    lsaquo: 8249,
    rsaquo: 8250,
    euro: 8364,
    trade: 8482,
  };
  for (const name of Object.keys(extra)) {
    map[name] = String.fromCharCode(extra[name]);
  }
  htmlEntityMap.table = map;
  return map;
}

function isHtmlCodePoint(code) {
  return Number.isInteger(code) && code >= 0 && code <= 0x10FFFF && (code < 0xD800 || code > 0xDFFF);
}

function isAsciiDigit(char) {
  const code = char.charCodeAt(0);
  return code >= 48 && code <= 57;
}

function isAsciiHex(char) {
  const code = char.charCodeAt(0);
  return isAsciiDigit(char) || (code >= 65 && code <= 70) || (code >= 97 && code <= 102);
}

function isAsciiLetter(char) {
  const code = char.charCodeAt(0);
  return (code >= 65 && code <= 90) || (code >= 97 && code <= 122);
}

function readHtmlEntity(text, start) {
  let index = start + 1;
  if (index >= text.length) {
    return null;
  }
  if (text.charAt(index) === "#") {
    index += 1;
    const hex = text.charAt(index) === "x" || text.charAt(index) === "X";
    if (hex) {
      index += 1;
    }
    const digitStart = index;
    const digit = hex ? isAsciiHex : isAsciiDigit;
    while (index < text.length && index - digitStart < 7 && digit(text.charAt(index))) {
      index += 1;
    }
    if (index === digitStart || digit(text.charAt(index))) {
      return null;
    }
    const code = parseInt(text.slice(digitStart, index), hex ? 16 : 10);
    if (!isHtmlCodePoint(code)) {
      return null;
    }
    if (text.charAt(index) === ";") {
      index += 1;
    }
    return { char: String.fromCodePoint(code), next: index };
  }
  if (!isAsciiLetter(text.charAt(index))) {
    return null;
  }
  const nameStart = index;
  index += 1;
  while (index < text.length && index - nameStart < 32 && (isAsciiLetter(text.charAt(index)) || isAsciiDigit(text.charAt(index)))) {
    index += 1;
  }
  if (index - nameStart >= 32 && (isAsciiLetter(text.charAt(index)) || isAsciiDigit(text.charAt(index)))) {
    return null;
  }
  const name = text.slice(nameStart, index);
  const map = htmlEntityMap();
  if (!Object.prototype.hasOwnProperty.call(map, name)) {
    return null;
  }
  if (text.charAt(index) === ";") {
    return { char: map[name], next: index + 1 };
  }
  if (name !== "amp" && name !== "lt" && name !== "gt" && name !== "quot" && name !== "apos") {
    return null;
  }
  return { char: map[name], next: index };
}

function htmlEntitiesText(value) {
  const text = cleanDecodeText(value);
  const parts = [];
  for (let index = 0; index < text.length; index += 1) {
    if (text.charAt(index) !== "&") {
      parts.push(text.charAt(index));
      continue;
    }
    const entity = readHtmlEntity(text, index);
    if (!entity) {
      parts.push("&");
      continue;
    }
    parts.push(entity.char);
    index = entity.next - 1;
  }
  return parts.join("");
}

function fourHexDigits(value) {
  if (value.length !== 4) {
    return false;
  }
  for (let index = 0; index < 4; index += 1) {
    if (!isAsciiHex(value.charAt(index))) {
      return false;
    }
  }
  return true;
}

function unescapeJsText(value) {
  const text = cleanDecodeText(value);
  const parts = [];
  for (let index = 0; index < text.length; index += 1) {
    if (text.charAt(index) !== "\\") {
      parts.push(text.charAt(index));
      continue;
    }
    const next = text.charAt(index + 1);
    if (!next) {
      parts.push("\\");
      break;
    }
    if (next === "\\" || next === "\"" || next === "'" || next === "/") {
      parts.push(next);
      index += 1;
      continue;
    }
    if (next === "b") {
      parts.push("\b");
      index += 1;
      continue;
    }
    if (next === "f") {
      parts.push("\f");
      index += 1;
      continue;
    }
    if (next === "n") {
      parts.push("\n");
      index += 1;
      continue;
    }
    if (next === "r") {
      parts.push("\r");
      index += 1;
      continue;
    }
    if (next === "t") {
      parts.push("\t");
      index += 1;
      continue;
    }
    if (next === "v") {
      parts.push("\v");
      index += 1;
      continue;
    }
    if (next === "\n") {
      index += 1;
      continue;
    }
    if (next === "\r") {
      index += text.charAt(index + 2) === "\n" ? 2 : 1;
      continue;
    }
    if (next === "u" && text.charAt(index + 2) === "{") {
      const end = text.indexOf("}", index + 3);
      const body = end < 0 ? "" : text.slice(index + 3, end);
      let code = NaN;
      if (end >= 0 && body.length >= 1 && body.length <= 6) {
        let hex = true;
        for (let cursor = 0; cursor < body.length; cursor += 1) {
          if (!isAsciiHex(body.charAt(cursor))) {
            hex = false;
            break;
          }
        }
        if (hex) {
          code = parseInt(body, 16);
        }
      }
      if (isHtmlCodePoint(code)) {
        parts.push(String.fromCodePoint(code));
        index = end;
        continue;
      }
      parts.push("\\");
      continue;
    }
    if (next === "u") {
      const hex = text.slice(index + 2, index + 6);
      if (!fourHexDigits(hex)) {
        parts.push("\\");
        continue;
      }
      const code = parseInt(hex, 16);
      const tail = text.slice(index + 6, index + 12);
      if (code >= 0xD800 && code <= 0xDBFF && tail.charAt(0) === "\\" && tail.charAt(1) === "u" && fourHexDigits(tail.slice(2))) {
        const low = parseInt(tail.slice(2), 16);
        if (low >= 0xDC00 && low <= 0xDFFF) {
          parts.push(String.fromCodePoint(0x10000 + ((code - 0xD800) << 10) + (low - 0xDC00)));
          index += 11;
          continue;
        }
      }
      parts.push(String.fromCharCode(code));
      index += 5;
      continue;
    }
    if (next === "x") {
      const hex = text.slice(index + 2, index + 4);
      if (hex.length === 2 && isAsciiHex(hex.charAt(0)) && isAsciiHex(hex.charAt(1))) {
        parts.push(String.fromCharCode(parseInt(hex, 16)));
        index += 3;
        continue;
      }
      parts.push("\\");
      continue;
    }
    parts.push("\\");
  }
  return parts.join("");
}

function xmlNameStart(char) {
  const code = char.charCodeAt(0);
  return (code >= 65 && code <= 90) || (code >= 97 && code <= 122) || char === "_" || char === ":" || code > 127;
}

function xmlNameChar(char) {
  const code = char.charCodeAt(0);
  return xmlNameStart(char) || (code >= 48 && code <= 57) || char === "-" || char === ".";
}

function readXmlBang(text, start) {
  let quote = "";
  let brackets = 0;
  for (let index = start + 2; index < text.length; index += 1) {
    const char = text.charAt(index);
    if (quote) {
      if (char === quote) {
        quote = "";
      }
      continue;
    }
    if (char === "\"" || char === "'") {
      quote = char;
      continue;
    }
    if (char === "[") {
      brackets += 1;
      continue;
    }
    if (char === "]") {
      if (brackets > 0) {
        brackets -= 1;
      }
      continue;
    }
    if (char === ">" && brackets === 0) {
      return { kind: "meta", raw: text.slice(start, index + 1), next: index + 1 };
    }
  }
  return null;
}

function readXmlTag(text, start) {
  let index = start + 1;
  let closing = false;
  if (text.charAt(index) === "/") {
    closing = true;
    index += 1;
  }
  if (!xmlNameStart(text.charAt(index))) {
    return null;
  }
  index += 1;
  while (xmlNameChar(text.charAt(index))) {
    index += 1;
  }
  let quote = "";
  for (; index < text.length; index += 1) {
    const char = text.charAt(index);
    if (quote) {
      if (char === quote) {
        quote = "";
      }
      continue;
    }
    if (char === "\"" || char === "'") {
      quote = char;
      continue;
    }
    if (char !== ">") {
      continue;
    }
    const raw = text.slice(start, index + 1);
    let kind = "open";
    if (closing) {
      kind = "close";
    } else if (/\/\s*>$/.test(raw)) {
      kind = "self";
    }
    return { kind, raw, next: index + 1 };
  }
  return null;
}

function readXmlMarkup(text, start) {
  if (text.charAt(start) !== "<" || start + 1 >= text.length) {
    return null;
  }
  if (text.startsWith("<!--", start)) {
    const end = text.indexOf("-->", start + 4);
    if (end < 0) {
      return null;
    }
    return { kind: "meta", raw: text.slice(start, end + 3), next: end + 3 };
  }
  if (text.startsWith("<![CDATA[", start)) {
    const end = text.indexOf("]]>", start + 9);
    if (end < 0) {
      return null;
    }
    return { kind: "meta", raw: text.slice(start, end + 3), next: end + 3 };
  }
  if (text.charAt(start + 1) === "?") {
    const end = text.indexOf("?>", start + 2);
    if (end < 0) {
      return null;
    }
    return { kind: "meta", raw: text.slice(start, end + 2), next: end + 2 };
  }
  if (text.charAt(start + 1) === "!") {
    return readXmlBang(text, start);
  }
  return readXmlTag(text, start);
}

function xmlTokens(text) {
  const tokens = [];
  let textStart = 0;
  for (let index = 0; index < text.length; index += 1) {
    if (text.charAt(index) !== "<") {
      continue;
    }
    const token = readXmlMarkup(text, index);
    if (!token || token.next <= index) {
      continue;
    }
    if (index > textStart) {
      tokens.push({ kind: "text", raw: text.slice(textStart, index) });
    }
    tokens.push({ kind: token.kind, raw: token.raw });
    index = token.next - 1;
    textStart = token.next;
  }
  if (textStart < text.length) {
    tokens.push({ kind: "text", raw: text.slice(textStart) });
  }
  return tokens;
}

function prettyXmlText(value) {
  let text = cleanDecodeText(value);
  if ((text.startsWith("\"") && text.endsWith("\"") && text.length > 2) || (text.startsWith("'") && text.endsWith("'") && text.length > 2)) {
    const inner = text.slice(1, -1).trim();
    if (inner.startsWith("<")) {
      text = inner;
    }
  }
  const tokens = xmlTokens(text);
  let tags = 0;
  for (const token of tokens) {
    if (token.kind === "open" || token.kind === "close" || token.kind === "self") {
      tags += 1;
    }
  }
  if (!tags) {
    throw new Error("Выделенный текст не является XML.");
  }
  const lines = [];
  let depth = 0;
  for (const token of tokens) {
    if (token.kind === "text") {
      const body = token.raw.trim();
      if (body) {
        lines.push(`${"  ".repeat(depth)}${body}`);
      }
      continue;
    }
    if (token.kind === "close") {
      depth = Math.max(0, depth - 1);
    }
    lines.push(`${"  ".repeat(depth)}${token.raw}`);
    if (token.kind === "open") {
      depth += 1;
    }
  }
  return lines.join("\n");
}

function nodeInDecodeSource(node) {
  const el = node && node.nodeType === 1 ? node : node && node.parentElement;
  if (!el || typeof el.closest !== "function") {
    return false;
  }
  if (el.closest(".ptaf-decode")) {
    return false;
  }
  if (el.closest("ptaf-prism code, ptaf-prism .line, .ptaf-event-raw")) {
    return true;
  }
  const root = typeof el.getRootNode === "function" ? el.getRootNode() : null;
  const host = root && root.host;
  if (!host || host.id === DECODE_ID || typeof host.matches !== "function") {
    return false;
  }
  if (host.matches("ptaf-prism") && el.closest("code, .line")) {
    return true;
  }
  return host.id === EVENT_VIEW_ID && Boolean(el.closest(".ptaf-event-raw"));
}

function selectionRect(range) {
  const rects = typeof range.getClientRects === "function" ? range.getClientRects() : [];
  for (let index = rects.length - 1; index >= 0; index -= 1) {
    const rect = rects[index];
    if (rect.width === 0 && rect.height === 0) {
      continue;
    }
    if (rect.bottom > 0 && rect.top < window.innerHeight) {
      return rect;
    }
  }
  if (rects.length) {
    return rects[rects.length - 1];
  }
  return range.getBoundingClientRect();
}

function selectionRecord(selection) {
  if (!selection || selection.isCollapsed || !selection.rangeCount) {
    return null;
  }
  if (!nodeInDecodeSource(selection.anchorNode) || !nodeInDecodeSource(selection.focusNode)) {
    return null;
  }
  const text = cleanDecodeText(decodeRangeText(selection.getRangeAt(0)));
  if (!text) {
    return null;
  }
  return { text, range: selection.getRangeAt(0).cloneRange() };
}

function elementClassName(el) {
  if (!el || el.nodeType !== 1) {
    return "";
  }
  return typeof el.className === "string" ? el.className : "";
}

function hasLineNumberClass(el) {
  const className = elementClassName(el);
  return /(?:^|\s)(?:line-numbers(?:-rows)?|line-number|gutter|hljs-ln-numbers)(?:\s|$)/i.test(className)
    || /line[-_]?number/i.test(className);
}

function isLineNumberElement(el) {
  if (!el || el.nodeType !== 1 || !el.classList) {
    return false;
  }
  if (el.classList.contains("token") || (typeof el.closest === "function" && el.closest(".token"))) {
    return false;
  }
  if (hasLineNumberClass(el)) {
    return !(el.querySelector && el.querySelector(".token, .line"));
  }
  const text = String(el.textContent || "").replace(/\u00a0/g, " ").trim();
  if (el.getAttribute && el.getAttribute("aria-hidden") === "true" && /^\d{1,6}$/.test(text)) {
    return true;
  }
  if (!/^\d{1,6}$/.test(text) || typeof el.closest !== "function") {
    return false;
  }
  const line = el.closest(".line");
  if (!line || el === line || !line.contains(el)) {
    return false;
  }
  if (el.querySelector && el.querySelector(".token, .line")) {
    return false;
  }
  const lineText = String(line.textContent || "").replace(/\u00a0/g, " ").trim();
  return lineText !== text;
}

function textNodeIsLineNumber(node) {
  let el = node && node.parentElement;
  while (el) {
    if (isLineNumberElement(el)) {
      return true;
    }
    if (el.classList && el.classList.contains("line")) {
      break;
    }
    const tag = el.tagName;
    if (tag === "CODE" || tag === "PRE" || tag === "PTAF-PRISM" || tag === "PTAF-PRISM-HIGHLIGHT") {
      break;
    }
    el = el.parentElement;
  }
  return false;
}

function textNodeIsLeadingLineNumber(node) {
  const parent = node && node.parentElement;
  if (!parent || parent.classList.contains("token") || (typeof parent.closest === "function" && parent.closest(".token"))) {
    return false;
  }
  const value = String(node.nodeValue || "").replace(/\u00a0/g, " ");
  if (!/^\s*\d{1,6}\s*$/.test(value)) {
    return false;
  }
  const line = typeof parent.closest === "function" ? parent.closest(".line") : null;
  if (!line) {
    return false;
  }
  const own = value.trim();
  const lineText = String(line.textContent || "").replace(/\u00a0/g, " ").trim();
  if (!own || lineText === own) {
    return false;
  }
  let owner = node.parentElement;
  while (owner && owner !== line) {
    let sibling = owner.previousSibling;
    while (sibling) {
      if (String(sibling.textContent || "").trim()) {
        return false;
      }
      sibling = sibling.previousSibling;
    }
    owner = owner.parentElement;
  }
  let sibling = node.previousSibling;
  while (sibling) {
    if (String(sibling.textContent || "").trim()) {
      return false;
    }
    sibling = sibling.previousSibling;
  }
  return true;
}

function closestDecodeLine(node) {
  const el = node && (node.nodeType === 1 ? node : node.parentElement);
  if (!el || typeof el.closest !== "function") {
    return null;
  }
  return el.closest(".line");
}

function textNodeRangeValue(node, range) {
  const value = node.nodeValue || "";
  let start = 0;
  let end = value.length;
  if (node === range.startContainer) {
    start = range.startOffset;
  }
  if (node === range.endContainer) {
    end = range.endOffset;
  }
  if (end < start) {
    return "";
  }
  return value.slice(start, end);
}

function decodeRangeText(range) {
  if (!range) {
    return "";
  }
  const root = range.commonAncestorContainer;
  const scope = root && root.nodeType === 1 ? root : root && root.parentElement;
  if (!scope || typeof document.createTreeWalker !== "function" || typeof range.intersectsNode !== "function") {
    return range.toString();
  }
  const doc = scope.ownerDocument || document;
  let text = "";
  let line = null;
  let lineHasContent = false;
  const walker = doc.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!range.intersectsNode(node) || textNodeIsLineNumber(node) || textNodeIsLeadingLineNumber(node)) {
      continue;
    }
    const value = textNodeRangeValue(node, range);
    if (!value) {
      continue;
    }
    const nextLine = closestDecodeLine(node);
    if (line && nextLine && nextLine !== line) {
      if (!text.endsWith("\n")) {
        text += "\n";
      }
      lineHasContent = false;
    }
    if (nextLine) {
      line = nextLine;
    }
    if (!lineHasContent && !value.trim()) {
      continue;
    }
    text += value;
    if (value.trim()) {
      lineHasContent = true;
    }
  }
  return text;
}

function pushSelection(list, selection) {
  if (selection) {
    list.push(selection);
  }
}

function readPageDecodeSelection() {
  const selections = [];
  pushSelection(selections, typeof window.getSelection === "function" ? window.getSelection() : null);
  document.querySelectorAll("ptaf-prism").forEach((node) => {
    if (node.shadowRoot && typeof node.shadowRoot.getSelection === "function") {
      try {
        pushSelection(selections, node.shadowRoot.getSelection());
      } catch (error) {
        /* selection is unavailable in this shadow root */
      }
    }
  });
  const view = document.getElementById(EVENT_VIEW_ID);
  if (view && view.shadowRoot && typeof view.shadowRoot.getSelection === "function") {
    try {
      pushSelection(selections, view.shadowRoot.getSelection());
    } catch (error) {
      /* selection is unavailable in the imported event view */
    }
  }
  for (const selection of selections) {
    const picked = selectionRecord(selection);
    if (picked) {
      return picked;
    }
  }
  return null;
}

function outputSelectionText() {
  const host = document.getElementById(DECODE_ID);
  const root = host && host.shadowRoot;
  if (!root) {
    return "";
  }
  let selection = null;
  if (typeof root.getSelection === "function") {
    try {
      selection = root.getSelection();
    } catch (error) {
      selection = null;
    }
  }
  if (!selection || selection.isCollapsed) {
    const page = typeof window.getSelection === "function" ? window.getSelection() : null;
    if (page && !page.isCollapsed && page.anchorNode && typeof root.contains === "function" && root.contains(page.anchorNode)) {
      selection = page;
    }
  }
  if (!selection || selection.isCollapsed) {
    return "";
  }
  const node = selection.anchorNode;
  const el = node && (node.nodeType === 1 ? node : node.parentElement);
  if (!el || !el.closest || !el.closest(".ptaf-decode-out")) {
    return "";
  }
  return cleanDecodeText(selection.toString());
}

function currentDecodeInput() {
  const fragment = outputSelectionText();
  if (fragment) {
    return fragment;
  }
  if (decodeResultText) {
    return decodeResultText;
  }
  const host = document.getElementById(DECODE_ID);
  const out = host && host.shadowRoot && host.shadowRoot.querySelector(".ptaf-decode-out");
  if (out && !out.hidden && out.textContent) {
    return out.textContent;
  }
  return decodeOrigin;
}

function hideDecodePop() {
  decodeOrigin = "";
  decodeRange = null;
  decodeChain = [];
  decodeResultText = "";
  const host = document.getElementById(DECODE_ID);
  if (host) {
    host.remove();
  }
}

function placeDecodePop(host) {
  const margin = 16;
  const anchor = decodeAnchorRect();
  const parts = decodeViews(host);
  const split = Boolean(parts && parts.views && parts.views.classList.contains("is-split"));
  let top = margin;
  let height = window.innerHeight - margin * 2;
  let width = Math.min(split ? 1100 : 720, Math.max(split ? 720 : 420, window.innerWidth * (split ? 0.62 : 0.42)));
  let left = margin;
  if (anchor && anchor.left > width + margin * 2) {
    top = Math.max(margin, anchor.top);
    const bottom = Math.min(window.innerHeight - margin, anchor.bottom);
    height = Math.max(320, bottom - top);
    width = Math.max(split ? 720 : 420, Math.min(split ? 1200 : 760, anchor.left - margin * 2));
    left = Math.max(margin, anchor.left - width - margin);
  } else if (anchor) {
    top = Math.max(margin, anchor.top);
    const bottom = Math.min(window.innerHeight - margin, anchor.bottom);
    height = Math.max(320, bottom - top);
    width = Math.max(split ? 720 : 420, Math.min(split ? 1200 : 760, Math.floor(window.innerWidth * (split ? 0.62 : 0.4))));
    left = margin;
  }
  host.style.left = `${Math.round(left)}px`;
  host.style.top = `${Math.round(top)}px`;
  host.style.width = `${Math.round(width)}px`;
  host.style.height = `${Math.round(height)}px`;
}

function decodeAnchorRect() {
  const prism = document.querySelector("ptaf-events ptaf-prism, ptaf-prism");
  const modal = (prism && prism.closest && prism.closest(".waf-modal-active, .modal-layer"))
    || document.querySelector("ptaf-events .waf-modal-active")
    || document.querySelector(".waf-modal-active");
  if (!modal || !modal.getBoundingClientRect) {
    return null;
  }
  const rect = modal.getBoundingClientRect();
  if (rect.width < 40 || rect.height < 40) {
    return null;
  }
  return rect;
}

function decodeAction(kind, label) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.decode = kind;
  button.textContent = label;
  if (kind === "url") {
    button.title = "Раскрыть percent-encoding, %XX";
  } else if (kind === "base64") {
    button.title = "Декодировать Base64";
  } else if (kind === "jwt") {
    button.title = "Показать заголовок и payload JWT. Подпись не проверяется";
  } else if (kind === "json") {
    button.title = "Показать JSON с отступами";
  } else if (kind === "html") {
    button.title = "Раскрыть HTML-сущности";
  } else if (kind === "unescape") {
    button.title = "Раскрыть \\u, \\x и экранирование строк JavaScript и JSON";
  } else if (kind === "xml") {
    button.title = "Показать XML с отступами";
  } else if (kind === "jsonviz") {
    button.title = "Эксперимент. Показать JSON как схему узлов и связей";
  } else if (kind === "body") {
    button.title = DECODE_BODY_LABEL;
  }
  return button;
}

function syncExperimentalDecodeActions(host) {
  const root = host && host.shadowRoot;
  const button = root && root.querySelector("[data-decode='jsonviz']");
  if (button) {
    button.hidden = !decodeJsonVisualEnabled;
  }
}

function ensureDecodeHost() {
  const existing = document.getElementById(DECODE_ID);
  if (existing && existing.shadowRoot) {
    syncExperimentalDecodeActions(existing);
    return existing;
  }
  if (existing) {
    existing.remove();
  }
  const host = document.createElement("div");
  host.id = DECODE_ID;
  host.style.cssText = "all:initial;display:flex;position:fixed;z-index:2147483647;box-sizing:border-box;";
  const theme = typeof attachUi === "function" ? attachUi(host) : null;
  if (!theme) {
    host.remove();
    eventToast("Не удалось открыть декодирование.");
    return null;
  }
  theme.style.height = "100%";
  theme.style.display = "flex";
  theme.style.flexDirection = "column";
  theme.style.minHeight = "0";
  const pop = document.createElement("div");
  pop.className = "ptaf-decode";
  pop.style.flex = "1 1 auto";
  pop.style.minHeight = "0";
  pop.setAttribute("role", "dialog");
  pop.setAttribute("aria-label", "Декодирование выделенного текста");
  const actions = document.createElement("div");
  actions.className = "ptaf-decode-actions";
  actions.append(
    decodeAction("body", DECODE_BODY_LABEL),
    decodeAction("url", "URL Decode"),
    decodeAction("base64", "Base64 decode"),
    decodeAction("jwt", "JWT decode"),
    decodeAction("json", "Pretty JSON"),
    decodeAction("jsonviz", "Visualize JSON"),
    decodeAction("html", "HTML entities"),
    decodeAction("unescape", "JS unescape"),
    decodeAction("xml", "Pretty XML"),
    decodeAction("copy", "Копировать"),
    decodeAction("close", "Закрыть")
  );
  syncExperimentalDecodeActions(host);
  const copy = actions.querySelector("[data-decode='copy']");
  copy.hidden = true;
  const caption = document.createElement("div");
  caption.className = "ptaf-decode-caption";
  caption.hidden = true;
  const views = document.createElement("div");
  views.className = "ptaf-decode-views";
  const out = document.createElement("pre");
  out.className = "ptaf-decode-out";
  out.hidden = true;
  protectPlainNode(out);
  const viz = document.createElement("div");
  viz.className = "ptaf-decode-viz";
  viz.hidden = true;
  protectPlainNode(viz);
  views.append(out, viz);
  pop.append(actions, caption, views);
  pop.addEventListener("mousedown", (event) => {
    if (event.button !== 0) {
      return;
    }
    const button = event.target && event.target.closest ? event.target.closest("button") : null;
    if (!button) {
      return;
    }
    event.preventDefault();
    runDecodeButton(button);
  });
  for (const type of ["mouseup", "pointerdown", "pointerup", "click", "auxclick", "contextmenu", "wheel"]) {
    pop.addEventListener(type, (event) => event.stopPropagation());
  }
  theme.append(pop);
  return host;
}

function showDecodePop(picked) {
  if (picked.text.length > 500000) {
    eventToast("Выделение слишком длинное.");
    return;
  }
  const same = document.getElementById(DECODE_ID);
  if (same && picked.text === decodeOrigin) {
    decodeRange = picked.range;
    same.style.visibility = "visible";
    placeDecodePop(same);
    return;
  }
  const host = ensureDecodeHost();
  if (!host) {
    return;
  }
  decodeOrigin = picked.text;
  decodeRange = picked.range;
  decodeChain = [];
  decodeResultText = "";
  const caption = host.shadowRoot.querySelector(".ptaf-decode-caption");
  const out = host.shadowRoot.querySelector(".ptaf-decode-out");
  const copy = host.shadowRoot.querySelector("[data-decode='copy']");
  caption.hidden = true;
  caption.textContent = "";
  out.hidden = true;
  setPlainText(out, "");
  clearDecodeViz(host);
  copy.hidden = true;
  host.style.visibility = "hidden";
  if (!host.isConnected) {
    document.body.append(host);
  }
  placeDecodePop(host);
  host.style.visibility = "visible";
  const link = host.shadowRoot.querySelector("link");
  if (link && !link.sheet) {
    link.addEventListener("load", () => {
      if (host.isConnected) {
        placeDecodePop(host);
      }
    }, { once: true });
  }
}

function runDecodeButton(button) {
  if (!button) {
    return;
  }
  const now = Date.now();
  if (now - runDecodeButton.at < 30) {
    return;
  }
  runDecodeButton.at = now;
  const kind = button.dataset.decode;
  if (kind === "body") {
    openDecodeRequestBody();
  } else if (kind === "url" || kind === "base64" || kind === "jwt" || kind === "json" || kind === "html" || kind === "unescape" || kind === "xml" || kind === "jsonviz") {
    runDecode(kind);
  } else if (kind === "copy") {
    copyDecodeResult();
  } else if (kind === "close") {
    hideDecodePop();
  }
}
runDecodeButton.at = 0;

function runDecode(kind) {
  if (kind === "jsonviz" && !decodeJsonVisualEnabled) {
    eventToast("Визуализация JSON выключена в параметрах расширения.");
    return;
  }
  const input = currentDecodeInput();
  if (!input) {
    return;
  }
  let output = "";
  try {
    if (kind === "base64") {
      output = base64DecodeText(input);
    } else if (kind === "jwt") {
      output = jwtDecodeText(input);
    } else if (kind === "jsonviz") {
      output = prettyJsonText(input);
    } else if (kind === "json") {
      output = prettyJsonText(input);
    } else if (kind === "html") {
      output = htmlEntitiesText(input);
    } else if (kind === "unescape") {
      output = unescapeJsText(input);
    } else if (kind === "xml") {
      output = prettyXmlText(input);
    } else {
      output = urlDecodeText(input);
    }
  } catch (error) {
    eventToast((error && error.message) || "Не удалось декодировать.");
    return;
  }
  if (kind !== "jsonviz" && output === input) {
    const unchanged = {
      base64: "Декодирование Base64 не изменило текст.",
      jwt: "Выделенный текст не похож на JWT.",
      json: "JSON уже показан с отступами.",
      html: "В выделенном тексте нет HTML-сущностей.",
      unescape: "В выделенном тексте нет экранирования JavaScript или JSON.",
      xml: "XML уже показан с отступами.",
    };
    eventToast(unchanged[kind] || "В выделенном тексте нет URL-кодирования.");
    return;
  }
  const host = document.getElementById(DECODE_ID);
  if (!host || !host.shadowRoot) {
    return;
  }
  const caption = host.shadowRoot.querySelector(".ptaf-decode-caption");
  const out = host.shadowRoot.querySelector(".ptaf-decode-out");
  const copy = host.shadowRoot.querySelector("[data-decode='copy']");
  caption.hidden = false;
  decodeChain = nextDecodeChain(kind, input);
  if (kind === "jsonviz" && (decodeChain.length === 1 || decodeChain[decodeChain.length - 1] !== "Pretty JSON")) {
    const withoutViz = decodeChain.filter((step) => step !== "Visualize JSON");
    if (!withoutViz.includes("Pretty JSON")) {
      withoutViz.push("Pretty JSON");
    }
    decodeChain = withoutViz.concat("Visualize JSON");
  }
  caption.textContent = decodeChain.join(" → ");
  decodeResultText = output;
  if (kind === "jsonviz") {
    showDecodeJsonViz(host, output);
  } else {
    clearDecodeViz(host);
    renderDecodeOutput(out, output, kind);
    out.hidden = false;
  }
  copy.hidden = false;
  placeDecodePop(host);
}

function decodeStepLabel(kind) {
  const captions = {
    base64: "Base64 decode",
    jwt: "JWT decode",
    json: "Pretty JSON",
    jsonviz: "Visualize JSON",
    html: "HTML entities",
    unescape: "JS unescape",
    xml: "Pretty XML",
  };
  return captions[kind] || "URL Decode";
}

function nextDecodeChain(kind, input) {
  const label = decodeStepLabel(kind);
  const fragment = outputSelectionText();
  const host = document.getElementById(DECODE_ID);
  const out = host && host.shadowRoot && host.shadowRoot.querySelector(".ptaf-decode-out");
  const shown = decodeResultText || (out && !out.hidden ? out.textContent : "");
  if (!decodeChain.length || (fragment && shown && fragment !== shown) || (shown && input !== shown)) {
    return [label];
  }
  return decodeChain.concat(label);
}

function copyWithTextarea(text) {
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.cssText = "position:fixed;left:-9999px;top:0;";
  document.body.append(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch (error) {
    ok = false;
  }
  area.remove();
  return ok;
}

function copyDecodeResult() {
  const host = document.getElementById(DECODE_ID);
  const out = host && host.shadowRoot && host.shadowRoot.querySelector(".ptaf-decode-out");
  const text = decodeResultText || (out && !out.hidden ? out.textContent : "");
  if (!text) {
    return;
  }
  const done = (ok) => eventToast(ok ? "Скопировано." : "Не удалось скопировать.");
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => done(true)).catch(() => done(copyWithTextarea(text)));
    return;
  }
  done(copyWithTextarea(text));
}

function selectionInsideDecodePop() {
  const host = document.getElementById(DECODE_ID);
  const root = host && host.shadowRoot;
  if (!root) {
    return false;
  }
  const selections = [];
  if (typeof root.getSelection === "function") {
    try {
      pushSelection(selections, root.getSelection());
    } catch (error) {
      /* selection is unavailable in the decode popup */
    }
  }
  pushSelection(selections, typeof window.getSelection === "function" ? window.getSelection() : null);
  return selections.some((selection) => {
    if (!selection || selection.isCollapsed || !selection.anchorNode) {
      return false;
    }
    return typeof root.contains === "function" && root.contains(selection.anchorNode);
  });
}

function syncDecodeFromSelection() {
  if (eventStopped || !decodeWatching) {
    return;
  }
  ensureDecodeSelectStyle();
  const picked = readPageDecodeSelection();
  if (picked) {
    showDecodePop(picked);
    return;
  }
  if (selectionInsideDecodePop()) {
    return;
  }
  if (document.getElementById(DECODE_ID)) {
    hideDecodePop();
  }
}

function eventInDecodePop(event) {
  const path = typeof event.composedPath === "function" ? event.composedPath() : [];
  if (path.some((node) => node && (node.id === DECODE_ID || (node.classList && node.classList.contains("ptaf-decode"))))) {
    return true;
  }
  const target = path[0] || event.target;
  if (target && target.id === DECODE_ID) {
    return true;
  }
  const root = target && typeof target.getRootNode === "function" ? target.getRootNode() : null;
  return Boolean(root && root.host && root.host.id === DECODE_ID);
}

function decodeButtonFromEvent(event) {
  const path = typeof event.composedPath === "function" ? event.composedPath() : [];
  for (const node of path) {
    if (node && node.dataset && node.dataset.decode) {
      return node;
    }
  }
  const target = event.target;
  return target && target.closest ? target.closest("button[data-decode]") : null;
}

function onDecodeMouseDown(event) {
  if (eventInDecodePop(event)) {
    decodeInteracting = true;
    decodePointerInSource = false;
    event.stopPropagation();
    const button = decodeButtonFromEvent(event);
    if (button && event.button === 0) {
      event.preventDefault();
      runDecodeButton(button);
    }
    return;
  }
  decodeInteracting = false;
  const path = typeof event.composedPath === "function" ? event.composedPath() : [];
  if (path.some((node) => node && node.id === DECODE_BODY_ID)) {
    decodePointerInSource = false;
    return;
  }
  decodePointerInSource = nodeInDecodeSource(path[0] || event.target);
  if (!decodePointerInSource && document.getElementById(DECODE_ID)) {
    hideDecodePop();
  }
}

function onDecodePopEvent(event) {
  if (!eventInDecodePop(event)) {
    return;
  }
  decodeInteracting = true;
  event.stopPropagation();
}

function onDecodePointerUp(event) {
  if (eventStopped || !decodeWatching) {
    return;
  }
  if (eventInDecodePop(event) || decodeInteracting || decodeBodyClick) {
    decodeInteracting = false;
    return;
  }
  const path = typeof event.composedPath === "function" ? event.composedPath() : [];
  if (path.some((node) => node && node.id === DECODE_BODY_ID)) {
    decodePointerInSource = false;
    return;
  }
  const startedInside = decodePointerInSource;
  decodePointerInSource = false;
  window.setTimeout(() => {
    if (!decodeWatching || eventStopped || decodeInteracting || decodeBodyClick) {
      return;
    }
    if (startedInside) {
      syncDecodeFromSelection();
      return;
    }
    if (document.getElementById(DECODE_ID)) {
      hideDecodePop();
    }
  }, 0);
}

function onDecodeKeyUp(event) {
  if (eventStopped || !decodeWatching || event.key === "Escape" || event.key === "Control" || event.key === "Alt" || event.key === "Meta") {
    return;
  }
  const active = document.activeElement;
  if (active && (active.tagName === "INPUT" || active.tagName === "TEXTAREA" || active.isContentEditable)) {
    return;
  }
  window.setTimeout(syncDecodeFromSelection, 0);
}

function onDecodeKeyDown(event) {
  if (event.key !== "Escape" || !document.getElementById(DECODE_ID)) {
    return;
  }
  hideDecodePop();
  event.preventDefault();
  event.stopPropagation();
}

function onDecodeScroll(event) {
  const host = document.getElementById(DECODE_ID);
  if (!host) {
    return;
  }
  if (event && eventInDecodePop(event)) {
    return;
  }
  host.style.visibility = "visible";
  placeDecodePop(host);
}

function decodeSelectRoots() {
  const roots = [document.head || document.documentElement];
  document.querySelectorAll("ptaf-prism, ptaf-prism-highlight").forEach((node) => {
    if (node.shadowRoot) {
      roots.push(node.shadowRoot);
    }
  });
  return roots;
}

function ensureDecodeSelectStyle() {
  const css = [
    "ptaf-prism code,ptaf-prism code *,ptaf-prism .line,ptaf-prism .line *,code,code *,.line,.line *{",
    "-webkit-user-select:text !important;user-select:text !important;}",
    "ptaf-prism .line .line-number,ptaf-prism .line .line-numbers,ptaf-prism .line .gutter,",
    "ptaf-prism code .line-number,ptaf-prism code .gutter,ptaf-prism .line [class*='line-number'],",
    "ptaf-prism .line [class*='lineNumber'],.line .line-number,.line .line-numbers,.line .gutter,",
    "code .line-number,code .gutter,.line [class*='line-number'],.line [class*='lineNumber']{",
    "-webkit-user-select:none !important;user-select:none !important;}",
  ].join("");
  decodeSelectRoots().forEach((root) => {
    if (!root || root.querySelector(`#${DECODE_STYLE_ID}`)) {
      return;
    }
    const style = document.createElement("style");
    style.id = DECODE_STYLE_ID;
    style.textContent = css;
    root.append(style);
  });
}

function watchDecode() {
  if (decodeWatching || eventStopped) {
    return;
  }
  decodeWatching = true;
  ensureDecodeSelectStyle();
  document.addEventListener("copy", onAttackCopy, true);
  window.addEventListener("mousedown", onDecodeMouseDown, true);
  window.addEventListener("pointerdown", onDecodePopEvent, true);
  window.addEventListener("pointerup", onDecodePopEvent, true);
  window.addEventListener("click", onDecodePopEvent, true);
  window.addEventListener("auxclick", onDecodePopEvent, true);
  document.addEventListener("pointerup", onDecodePointerUp);
  document.addEventListener("keyup", onDecodeKeyUp);
  window.addEventListener("keydown", onDecodeKeyDown, true);
  window.addEventListener("scroll", onDecodeScroll, true);
  window.addEventListener("resize", onDecodeScroll);
}

function stopDecode() {
  decodeWatching = false;
  document.removeEventListener("copy", onAttackCopy, true);
  window.removeEventListener("mousedown", onDecodeMouseDown, true);
  window.removeEventListener("pointerdown", onDecodePopEvent, true);
  window.removeEventListener("pointerup", onDecodePopEvent, true);
  window.removeEventListener("click", onDecodePopEvent, true);
  window.removeEventListener("auxclick", onDecodePopEvent, true);
  document.removeEventListener("pointerup", onDecodePointerUp);
  document.removeEventListener("keyup", onDecodeKeyUp);
  window.removeEventListener("keydown", onDecodeKeyDown, true);
  window.removeEventListener("scroll", onDecodeScroll, true);
  window.removeEventListener("resize", onDecodeScroll);
  hideDecodePop();
  const bodyButton = document.getElementById(DECODE_BODY_ID);
  if (bodyButton) {
    bodyButton.remove();
  }
  decodeSelectRoots().forEach((root) => {
    const style = root && root.querySelector && root.querySelector(`#${DECODE_STYLE_ID}`);
    if (style) {
      style.remove();
    }
  });
}

function isEventIp(value) {
  const text = String(value || "").trim();
  return EVENT_IPV4.test(text) || EVENT_IPV6.test(text);
}

function eventBlacklistRoot() {
  const modal = eventModal();
  if (modal && modal.querySelector("ptaf-info-field")) {
    return modal;
  }
  const events = document.querySelector("ptaf-events");
  if (!events) {
    return null;
  }
  const card = events.querySelector(".card-area");
  if (card && card.querySelector("ptaf-info-field")) {
    return card;
  }
  return events.querySelector("ptaf-info-field") ? events : null;
}

function eventFieldLabel(field) {
  const clone = field.cloneNode(true);
  clone.querySelectorAll(".value, #" + EVENT_BLACKLIST_ID).forEach((node) => node.remove());
  return String(clone.textContent || "").replace(/\s+/g, " ").trim();
}

function eventSectionTitle(field) {
  const item = field.closest("kbq-accordion-item");
  if (!item) {
    return "";
  }
  const header = item.querySelector(":scope > kbq-accordion-item-header, :scope > [kbq-accordion-item-header], :scope > kbq-accordion-header, :scope > .kbq-expansion-panel-header, :scope > button");
  if (header) {
    return String(header.textContent || "").replace(/\s+/g, " ").trim();
  }
  const labelled = item.getAttribute("aria-label") || "";
  if (labelled.trim()) {
    return labelled.trim();
  }
  const first = item.firstElementChild;
  if (first && !first.matches("kbq-accordion-content") && String(first.textContent || "").trim().length < 80) {
    return String(first.textContent || "").replace(/\s+/g, " ").trim();
  }
  return "";
}

function eventServerContext(label, section) {
  if (/клиент|client/i.test(section) && !/сервер|server/i.test(section)) {
    return false;
  }
  if (/прослуш|listen/i.test(label)) {
    return true;
  }
  return /сервер|server|узел|node/i.test(section);
}

function eventClientIpLabel(label) {
  if (/прослуш|listen/i.test(label)) {
    return false;
  }
  return /ip[-\s]?адрес|ip address|client(?:\s|_|-)?ip|адрес клиента/i.test(label);
}

function eventClientSection(section) {
  return /клиент|client/i.test(section) && !/сервер|server/i.test(section);
}

function clientIpField() {
  const root = eventBlacklistRoot();
  if (!root) {
    return null;
  }
  let best = null;
  let bestScore = 0;
  for (const field of root.querySelectorAll("ptaf-info-field")) {
    const value = field.querySelector(".value.filterable") || field.querySelector(".value");
    const ip = value ? String(value.textContent || "").trim() : "";
    if (!isEventIp(ip)) {
      continue;
    }
    const label = eventFieldLabel(field);
    const section = eventSectionTitle(field);
    if (eventServerContext(label, section)) {
      continue;
    }
    let score = 0;
    if (eventClientIpLabel(label)) {
      score += 4;
    }
    if (eventClientSection(section)) {
      score += 3;
    }
    if (/ip/i.test(label)) {
      score += 2;
    }
    if (score > bestScore) {
      best = field;
      bestScore = score;
    }
  }
  return best;
}

function blacklistMinuteWord(minutes) {
  const mod10 = minutes % 10;
  const mod100 = minutes % 100;
  if (mod10 === 1 && mod100 !== 11) {
    return "минуту";
  }
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return "минуты";
  }
  return "минут";
}

function blacklistSpan(minutes) {
  if (minutes === 0) {
    return "бессрочно";
  }
  const preset = {
    15: "15 минут",
    60: "1 час",
    360: "6 часов",
    1440: "1 сутки",
    10080: "7 суток",
  }[minutes];
  if (preset) {
    return `на ${preset}`;
  }
  return `на ${minutes} ${blacklistMinuteWord(minutes)}`;
}

function blacklistMinutes(select, custom) {
  if (!select) {
    return null;
  }
  if (select.value === "custom") {
    const raw = String(custom && custom.value || "").trim();
    if (!/^\d+$/.test(raw)) {
      return null;
    }
    const minutes = Number(raw);
    if (!Number.isSafeInteger(minutes) || minutes < 0) {
      return null;
    }
    return minutes;
  }
  const preset = EVENT_BLACKLIST_TTLS.find((item) => item.id === select.value);
  return preset ? preset.minutes : null;
}

function closeEventBlacklist() {
  eventBlacklistToken += 1;
  eventBlacklistBusy = false;
  window.removeEventListener("keydown", onEventBlacklistKey, true);
  const host = document.getElementById(EVENT_BLACKLIST_DIALOG_ID);
  if (host) {
    host.remove();
  }
}

function onEventBlacklistKey(event) {
  if (event.key !== "Escape" || eventBlacklistBusy || !document.getElementById(EVENT_BLACKLIST_DIALOG_ID)) {
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  closeEventBlacklist();
}

function blacklistStatus(root, message, tone) {
  const status = root && root.querySelector("[data-role='status']");
  if (!status) {
    return;
  }
  status.hidden = !message;
  status.dataset.tone = tone || "error";
  status.textContent = message || "";
}

function blacklistControls(root, busy) {
  root.querySelectorAll("select, input, button").forEach((node) => {
    node.disabled = busy;
  });
}

function syncBlacklistCustom(root) {
  const select = root.querySelector("[data-role='ttl']");
  const custom = root.querySelector("[data-role='custom-field']");
  if (custom) {
    custom.hidden = !select || select.value !== "custom";
  }
}

function fillBlacklistLists(root, lists) {
  const select = root.querySelector("[data-role='list']");
  const previous = select.value;
  select.replaceChildren();
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "Выберите список";
  select.append(placeholder);
  const sorted = lists.slice().sort((left, right) => String(left.name).localeCompare(String(right.name), "ru"));
  for (const list of sorted) {
    const option = document.createElement("option");
    option.value = list.id;
    option.textContent = list.name;
    select.append(option);
  }
  if (sorted.length === 1) {
    select.value = sorted[0].id;
  } else if (previous && [...select.options].some((option) => option.value === previous)) {
    select.value = previous;
  } else {
    select.value = "";
  }
  const submit = root.querySelector("[data-role='submit']");
  if (submit) {
    submit.disabled = !select.value;
  }
  select.onchange = () => {
    const button = root.querySelector("[data-role='submit']");
    if (button && !eventBlacklistBusy) {
      button.disabled = !select.value;
    }
  };
  if (!sorted.length) {
    blacklistStatus(root, "Нет динамических списков.", "info");
  }
}

async function loadBlacklistLists(root, token) {
  blacklistStatus(root, "Списки читаются…", "info");
  const submit = root.querySelector("[data-role='submit']");
  if (submit) {
    submit.disabled = true;
  }
  let lists = [];
  try {
    if (typeof api !== "function" || typeof itemsOf !== "function") {
      throw new Error("Не удалось прочитать списки.");
    }
    const body = await api("/config/global_lists");
    if (token !== eventBlacklistToken) {
      return;
    }
    lists = itemsOf(body).filter((item) => item && item.type === "DYNAMIC" && !item.is_marked_to_delete && item.id && item.name);
  } catch (error) {
    if (token !== eventBlacklistToken) {
      return;
    }
    const message = (error && error.message) || "Не удалось прочитать списки.";
    blacklistStatus(root, message, "error");
    eventToast(message);
    const select = root.querySelector("[data-role='list']");
    if (submit && select && select.value) {
      submit.disabled = false;
    }
    return;
  }
  blacklistStatus(root, "", "info");
  fillBlacklistLists(root, lists);
}

function ensureEventBlacklistDialog() {
  const existing = document.getElementById(EVENT_BLACKLIST_DIALOG_ID);
  if (existing && existing.shadowRoot) {
    return existing;
  }
  if (existing) {
    existing.remove();
  }
  const host = document.createElement("div");
  host.id = EVENT_BLACKLIST_DIALOG_ID;
  host.style.cssText = "all:initial;position:fixed;inset:0;z-index:2147483647;";
  const theme = typeof attachUi === "function" ? attachUi(host) : null;
  if (!theme) {
    host.remove();
    return null;
  }
  theme.style.height = "100%";
  const backdrop = document.createElement("div");
  backdrop.className = "ptaf-bulk-backdrop";
  const dialog = document.createElement("div");
  dialog.className = "ptaf-bulk-dialog";
  dialog.style.width = "min(440px, 100%)";
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
  dialog.setAttribute("aria-label", EVENT_BLACKLIST_LABEL);
  const title = document.createElement("h2");
  title.textContent = EVENT_BLACKLIST_LABEL;
  const ipField = document.createElement("div");
  ipField.className = "ptaf-bulk-field";
  const ipLabel = document.createElement("label");
  ipLabel.textContent = "IP-адрес";
  const ipValue = document.createElement("div");
  ipValue.className = "ptaf-bulk-entity";
  ipValue.dataset.role = "ip";
  ipValue.style.margin = "0";
  ipField.append(ipLabel, ipValue);
  const listField = document.createElement("div");
  listField.className = "ptaf-bulk-field";
  const listLabel = document.createElement("label");
  listLabel.textContent = "Динамический список";
  listLabel.htmlFor = "ptaf-event-blacklist-list";
  const listSelect = document.createElement("select");
  listSelect.id = "ptaf-event-blacklist-list";
  listSelect.className = "ptaf-transfer-select";
  listSelect.dataset.role = "list";
  listField.append(listLabel, listSelect);
  const ttlField = document.createElement("div");
  ttlField.className = "ptaf-bulk-field";
  const ttlLabel = document.createElement("label");
  ttlLabel.textContent = "Время блокировки";
  ttlLabel.htmlFor = "ptaf-event-blacklist-ttl";
  const ttlSelect = document.createElement("select");
  ttlSelect.id = "ptaf-event-blacklist-ttl";
  ttlSelect.className = "ptaf-transfer-select";
  ttlSelect.dataset.role = "ttl";
  for (const item of EVENT_BLACKLIST_TTLS) {
    const option = document.createElement("option");
    option.value = item.id;
    option.textContent = item.label;
    ttlSelect.append(option);
  }
  ttlSelect.value = "1440";
  ttlField.append(ttlLabel, ttlSelect);
  const customField = document.createElement("div");
  customField.className = "ptaf-bulk-field";
  customField.dataset.role = "custom-field";
  customField.hidden = true;
  const customLabel = document.createElement("label");
  customLabel.textContent = "Минуты";
  customLabel.htmlFor = "ptaf-event-blacklist-minutes";
  const custom = document.createElement("input");
  custom.id = "ptaf-event-blacklist-minutes";
  custom.className = "ptaf-transfer-select";
  custom.dataset.role = "custom";
  custom.type = "number";
  custom.min = "0";
  custom.step = "1";
  custom.inputMode = "numeric";
  customField.append(customLabel, custom);
  const status = document.createElement("p");
  status.className = "ptaf-bulk-status";
  status.dataset.role = "status";
  status.hidden = true;
  const actions = document.createElement("div");
  actions.className = "ptaf-bulk-actions";
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.className = "ptaf-bulk-cancel";
  cancel.dataset.role = "cancel";
  cancel.textContent = "Отмена";
  const submit = document.createElement("button");
  submit.type = "button";
  submit.className = "ptaf-bulk-submit";
  submit.dataset.role = "submit";
  submit.textContent = "Добавить";
  actions.append(cancel, submit);
  dialog.append(title, ipField, listField, ttlField, customField, status, actions);
  backdrop.append(dialog);
  theme.append(backdrop);
  ttlSelect.addEventListener("change", () => syncBlacklistCustom(dialog));
  cancel.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!eventBlacklistBusy) {
      closeEventBlacklist();
    }
  });
  submit.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    submitEventBlacklist(dialog);
  });
  backdrop.addEventListener("mousedown", (event) => {
    event.stopPropagation();
    if (event.target === backdrop && !eventBlacklistBusy) {
      closeEventBlacklist();
    }
  });
  for (const type of ["pointerdown", "pointerup", "click", "auxclick"]) {
    dialog.addEventListener(type, (event) => event.stopPropagation());
  }
  return host;
}

function openEventBlacklist(ip) {
  if (!isEventIp(ip) || eventStopped || !eventBlacklistEnabled) {
    return;
  }
  const host = ensureEventBlacklistDialog();
  if (!host || !host.shadowRoot) {
    eventToast("Не удалось открыть блокировку IP.");
    return;
  }
  const dialog = host.shadowRoot.querySelector(".ptaf-bulk-dialog");
  const ipValue = dialog.querySelector("[data-role='ip']");
  const ttl = dialog.querySelector("[data-role='ttl']");
  const custom = dialog.querySelector("[data-role='custom']");
  ipValue.textContent = ip;
  ttl.value = "1440";
  custom.value = "";
  syncBlacklistCustom(dialog);
  blacklistStatus(dialog, "", "info");
  if (!host.isConnected) {
    document.body.append(host);
  }
  window.removeEventListener("keydown", onEventBlacklistKey, true);
  window.addEventListener("keydown", onEventBlacklistKey, true);
  eventBlacklistToken += 1;
  const token = eventBlacklistToken;
  loadBlacklistLists(dialog, token);
}

async function submitEventBlacklist(dialog) {
  if (eventBlacklistBusy || !dialog) {
    return;
  }
  const ip = String(dialog.querySelector("[data-role='ip']").textContent || "").trim();
  const list = dialog.querySelector("[data-role='list']");
  const ttl = dialog.querySelector("[data-role='ttl']");
  const custom = dialog.querySelector("[data-role='custom']");
  const minutes = blacklistMinutes(ttl, custom);
  if (!isEventIp(ip)) {
    blacklistStatus(dialog, "В поле нет IP-адреса.", "error");
    return;
  }
  if (!list || !list.value) {
    blacklistStatus(dialog, "Выберите динамический список.", "error");
    return;
  }
  if (minutes == null) {
    blacklistStatus(dialog, "Укажите время блокировки в минутах.", "error");
    return;
  }
  const name = list.selectedOptions && list.selectedOptions[0] ? list.selectedOptions[0].textContent : list.value;
  eventBlacklistBusy = true;
  blacklistControls(dialog, true);
  blacklistStatus(dialog, "", "info");
  try {
    await api("/config/global_lists/add_items", {
      method: "POST",
      body: {
        global_lists: [list.value],
        items: [ip],
        ttl: minutes,
      },
    });
    closeEventBlacklist();
    eventToast(`${ip} добавлен в «${name}» ${blacklistSpan(minutes)}.`);
  } catch (error) {
    eventBlacklistBusy = false;
    if (!dialog.isConnected) {
      return;
    }
    blacklistControls(dialog, false);
    const submit = dialog.querySelector("[data-role='submit']");
    if (submit) {
      submit.disabled = !list.options.length;
    }
    const message = (error && error.message) || "Не удалось добавить адрес.";
    blacklistStatus(dialog, message, "error");
    eventToast(message);
  }
}

function placeEventBlacklist() {
  const existing = document.getElementById(EVENT_BLACKLIST_ID);
  if (!eventBlacklistEnabled || eventStopped) {
    if (existing) {
      existing.remove();
    }
    if (!eventBlacklistEnabled && document.getElementById(EVENT_BLACKLIST_DIALOG_ID)) {
      closeEventBlacklist();
    }
    return;
  }
  const field = clientIpField();
  const value = field && (field.querySelector(".value.filterable") || field.querySelector(".value"));
  const ip = value ? String(value.textContent || "").trim() : "";
  if (!value || !isEventIp(ip)) {
    if (existing) {
      existing.remove();
    }
    return;
  }
  if (existing && existing.ptafEventBound && existing.previousElementSibling === value && existing.dataset.ip === ip) {
    return;
  }
  if (existing) {
    existing.remove();
  }
  const button = document.createElement("button");
  button.id = EVENT_BLACKLIST_ID;
  button.type = "button";
  button.ptafEventBound = true;
  button.dataset.ip = ip;
  button.textContent = EVENT_BLACKLIST_LABEL;
  button.title = "Добавить этот адрес в динамический список на выбранный срок";
  button.style.cssText = "box-sizing:border-box;display:inline-flex;align-items:center;max-width:100%;height:auto;min-height:24px;margin:4px 0 0 8px;padding:2px 8px;border:1px solid rgba(180,186,204,.45);border-radius:8px;background:transparent;color:inherit;font:12px/15px Inter,Segoe UI,sans-serif;white-space:normal;text-align:left;cursor:pointer;";
  const stop = (event) => {
    event.preventDefault();
    event.stopPropagation();
  };
  button.addEventListener("pointerdown", stop);
  button.addEventListener("mousedown", stop);
  button.addEventListener("click", (event) => {
    stop(event);
    openEventBlacklist(button.dataset.ip || ip);
  });
  value.insertAdjacentElement("afterend", button);
}

function scheduleEvents() {
  if (eventStopped || eventFrame) {
    return;
  }
  eventFrame = requestAnimationFrame(() => {
    eventFrame = 0;
    if (!eventContextAlive()) {
      stopEvents();
      return;
    }
    placeEventDownload();
    placeEventImport();
    placeDecodeBodyButton();
    placeEventBlacklist();
  });
}

function watchEvents() {
  eventObserver = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      const target = mutation.target.nodeType === 1 ? mutation.target : mutation.target.parentElement;
      if (target && (target.id === DECODE_ID || target.id === DECODE_STYLE_ID || target.id === DECODE_BODY_ID || target.id === EVENT_DOWNLOAD_ID || target.id === EVENT_IMPORT_ID || target.id === EVENT_VIEW_ID || target.id === EVENT_BLACKLIST_ID || target.id === EVENT_BLACKLIST_DIALOG_ID || (target.closest && target.closest(`#${EVENT_VIEW_ID}, #${DECODE_ID}, #${EVENT_BLACKLIST_DIALOG_ID}`)))) {
        continue;
      }
      scheduleEvents();
      return;
    }
  });
  eventObserver.observe(document.body, { childList: true, subtree: true });
}

if (document.body) {
  watchEventResources();
  watchEvents();
  scheduleEvents();
}
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && document.getElementById(EVENT_VIEW_ID)) {
    closeEventView();
  }
});
function applyEventExperimental(enabled) {
  eventExperimental = Boolean(enabled);
  if (!eventExperimental) {
    const button = document.getElementById(EVENT_IMPORT_ID);
    if (button) {
      button.remove();
    }
    closeEventView();
    return;
  }
  scheduleEvents();
}
function applyDecodeSetting(enabled) {
  if (eventStopped || !enabled) {
    stopDecode();
    return;
  }
  watchDecode();
  scheduleEvents();
}
function applyDecodeJsonVisual(enabled) {
  decodeJsonVisualEnabled = Boolean(enabled);
  const host = document.getElementById(DECODE_ID);
  if (host) {
    syncExperimentalDecodeActions(host);
  }
}
if (typeof pluginSetting === "function") {
  pluginSetting("eventImport", false, applyEventExperimental);
  pluginSetting("eventDownload", false, (enabled) => {
    eventDownloadEnabled = enabled;
    scheduleEvents();
  });
  pluginSetting("selectionDecode", false, applyDecodeSetting);
  pluginSetting("decodeJsonVisual", false, applyDecodeJsonVisual);
  pluginSetting("eventBlacklist", true, (enabled) => {
    eventBlacklistEnabled = enabled;
    if (!enabled) {
      closeEventBlacklist();
    }
    scheduleEvents();
  });
}
