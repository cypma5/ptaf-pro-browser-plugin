const DASH_OV_SEVERITY = [
  { id: "", label: "Все" },
  { id: "none", label: "Нет" },
  { id: "low", label: "Низкая" },
  { id: "medium", label: "Средняя" },
  { id: "high", label: "Высокая" },
];

const DASH_OV_LEVELS = [
  { id: "high", label: "Высокая" },
  { id: "medium", label: "Средняя" },
  { id: "low", label: "Низкая" },
  { id: "none", label: "Нет" },
];

const DASH_OV_CLASS = {
  attack: { label: "Атака", color: "#e06b5c" },
  weakness: { label: "Уязвимость", color: "#e0a045" },
  incident: { label: "Инцидент", color: "#c46bd4" },
  info: { label: "Инфо", color: "#8d93a8" },
};

const DASH_OV_PHASE = {
  on_request: { label: "На запросе", color: "#5b8def" },
  on_response: { label: "На ответе", color: "#2f9e6b" },
  on_transaction_start: { label: "Начало транзакции", color: "#c46bd4" },
  on_transaction_complete: { label: "Конец транзакции", color: "#e0a045" },
  on_websocket_upstream: { label: "WebSocket к серверу", color: "#d46b8a" },
  on_websocket_downstream: { label: "WebSocket от сервера", color: "#3db8c9" },
};

const DASH_OV_SHARE_ROWS = 12;

const DASH_OV_SLICE = ["#e06b5c", "#5b8def", "#e0a045", "#2f9e6b", "#c46bd4", "#3db8c9", "#d46b8a", "#7d8cff", "#c4a35a", "#6fbf8a", "#f08a5d", "#9aa0b5"];

const DASH_OV_SEV_COLOR = {
  high: "#e06b5c",
  medium: "#e0a045",
  low: "#3d7ef0",
  none: "#8d93a8",
};

const dashOvView = new Map();
const dashOvMore = new Set();

let dashOvPreset = "1d";
let dashOvCustom = null;
let dashOvApps = [];
let dashOvSelected = new Set();
let dashOvSeverity = "";
let dashOvAuto = true;
let dashOvTimer = 0;
let dashOvToken = 0;
let dashOvActive = false;
let dashOvTheme = null;
let dashOvClauses = [];
let dashOvBaseFilter = "";
let dashOvWritten = "";
let dashOvInstall = "";
let dashOvTouched = false;

function dashOvZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch (error) {
    return "UTC";
  }
}

function dashOvRange() {
  return dashTimeRange(dashOvPreset, dashOvCustom);
}

function dashOvAppFilter() {
  if (!dashOvSelected.size) {
    return "";
  }
  return [...dashOvSelected].map((id) => `app_id == ${id}`).join(" or ");
}

function dashOvFieldLabel(field) {
  if (typeof FILTER_FIELDS !== "undefined") {
    const found = FILTER_FIELDS.find((item) => item.id === field);
    if (found) {
      return found.ru;
    }
  }
  return field;
}

function dashOvFormatClause(clause) {
  const field = typeof FILTER_FIELDS !== "undefined"
    ? FILTER_FIELDS.find((item) => item.id === clause.field)
    : null;
  const value = field && typeof formatScalar === "function"
    ? formatScalar(field, clause.value)
    : `"${String(clause.value).replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
  const op = clause.op === "!=" ? "!=" : "==";
  return `${clause.field} ${op} ${value}`;
}

function dashOvSharedText() {
  const extra = dashOvClauses.map(dashOvFormatClause).filter(Boolean);
  const base = String(dashOvBaseFilter || "").trim();
  if (base && extra.length) {
    return `(${base}) and ${extra.join(" and ")}`;
  }
  return extra.join(" and ") || base;
}

function dashOvEventFilter() {
  const parts = [];
  const apps = dashOvAppFilter();
  if (apps) {
    parts.push(dashOvSelected.size > 1 ? `(${apps})` : apps);
  }
  const shared = dashOvSharedText();
  if (shared) {
    parts.push(shared);
  }
  return parts.join(" and ");
}

function dashOvCountFilter() {
  const events = dashOvEventFilter();
  const severity = dashOvSeverity ? `event_severity == ${dashOvSeverity}` : "";
  if (events && severity) {
    return `(${events}) and ${severity}`;
  }
  return events || severity;
}

function dashOvVisibleFilter() {
  if (typeof filterBarEnabled !== "undefined" && filterBarEnabled && filterBarMode === "graph" && typeof compileModel === "function" && typeof filterBarModel !== "undefined" && filterBarModel) {
    return String(compileModel(filterBarModel) || "").trim();
  }
  if (typeof readEditorText !== "function") {
    return "";
  }
  return String(readEditorText() || "").trim();
}

function dashOvCaptureBase() {
  const text = dashOvVisibleFilter();
  if (!text) {
    return;
  }
  if (text === dashOvWritten || text === String(dashOvBaseFilter || "").trim()) {
    return;
  }
  dashOvBaseFilter = text;
  dashOvClauses = [];
  dashOvWritten = text;
}

function dashOvClauseOn(filter, op) {
  const wanted = op === "!=" ? "!=" : "==";
  return Boolean(filter) && dashOvClauses.some((item) => (
    item.field === filter.field
    && item.value === String(filter.value)
    && (item.op === "!=" ? "!=" : "==") === wanted
  ));
}

function dashOvPublishFilter() {
  const text = dashOvCountFilter();
  dashOvWritten = text;
  if (typeof writeFilter === "function") {
    writeFilter(text);
  }
  if (typeof syncFilterBarFromEditor === "function") {
    syncFilterBarFromEditor();
  }
}

function dashOvFilterIcon() {
  if (typeof filterBarIcon === "function") {
    return filterBarIcon("filter");
  }
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("width", "16");
  svg.setAttribute("height", "16");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("fill", "currentColor");
  path.setAttribute("d", "M2 2.5h12l-4.4 5.1V13l-3.2 1.2V7.6L2 2.5z");
  svg.append(path);
  return svg;
}

function dashOvToggleClause(filter, op) {
  if (!filter || !filter.field || filter.value === "" || filter.value == null || !dashOvTheme) {
    return;
  }
  const mode = op === "!=" || filter.op === "!=" ? "!=" : "==";
  const value = String(filter.value);
  const same = dashOvClauses.findIndex((item) => (
    item.field === filter.field
    && item.value === value
    && (item.op === "!=" ? "!=" : "==") === mode
  ));
  if (same >= 0) {
    dashOvClauses.splice(same, 1);
  } else {
    dashOvClauses = dashOvClauses.filter((item) => !(
      item.field === filter.field
      && item.value === value
      && (item.op === "!=" ? "!=" : "==") !== mode
    ));
    if (mode === "==") {
      dashOvClauses = dashOvClauses.filter((item) => !(
        item.field === filter.field && (item.op === "!=" ? "!=" : "==") === "=="
      ));
    }
    dashOvClauses.push({ field: filter.field, value, label: filter.label || "", op: mode });
  }
  dashOvPublishFilter();
  dashOverviewLoad(dashOvTheme);
}

function dashOvPieKey(row) {
  if (row && row.filter && row.filter.field) {
    return `${row.filter.field}\u0000${row.filter.value}`;
  }
  return `name\u0000${row && row.label ? row.label : ""}`;
}

function dashOvArmSlice(shape, filter, onMore) {
  if (!filter && !onMore) {
    return;
  }
  const on = filter && dashOvClauseOn(filter);
  shape.classList.add("is-pick");
  shape.classList.toggle("is-on", on);
  shape.setAttribute("pointer-events", "auto");
  const hint = shape.querySelector("title");
  const action = onMore ? "Показать значения из «Прочее»" : (on ? "Убрать из фильтра" : "Фильтровать");
  if (hint) {
    hint.textContent = `${hint.textContent}. ${action}`;
  }
  shape.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (onMore) {
      onMore();
      return;
    }
    dashOvToggleClause(filter);
  });
}

function dashOvBindPieHover(wrap) {
  const mark = (key, on) => {
    if (!key) {
      return;
    }
    wrap.querySelectorAll("[data-pie-key]").forEach((node) => {
      if (node.getAttribute("data-pie-key") === key) {
        node.classList.toggle("is-hot", on);
      }
    });
  };
  wrap.querySelectorAll("[data-pie-key]").forEach((node) => {
    const key = node.getAttribute("data-pie-key");
    node.addEventListener("pointerenter", () => mark(key, true));
    node.addEventListener("pointerleave", () => mark(key, false));
  });
}

function dashOvExcludeIcon() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("width", "16");
  svg.setAttribute("height", "16");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("fill", "currentColor");
  path.setAttribute("d", "M2 2.5h12l-4.4 5.1V13l-3.2 1.2V7.6L2 2.5z");
  const slash = document.createElementNS("http://www.w3.org/2000/svg", "path");
  slash.setAttribute("d", "M3 13.5 13.5 2");
  slash.setAttribute("fill", "none");
  slash.setAttribute("stroke", "currentColor");
  slash.setAttribute("stroke-width", "1.6");
  slash.setAttribute("stroke-linecap", "round");
  svg.append(path, slash);
  return svg;
}

function dashOvFilterButton(filter, op) {
  const button = document.createElement("button");
  button.type = "button";
  const exclude = op === "!=";
  const on = dashOvClauseOn(filter, op);
  button.className = "ptaf-ov-filter-btn";
  button.classList.toggle("is-on", on);
  button.classList.toggle("is-out", exclude && on);
  button.title = exclude
    ? (on ? "Вернуть значение в выборку" : "Исключить значение")
    : (on ? "Снять фильтр по значению" : "Фильтровать по значению");
  button.setAttribute("aria-label", button.title);
  button.setAttribute("aria-pressed", on ? "true" : "false");
  button.append(exclude ? dashOvExcludeIcon() : dashOvFilterIcon());
  button.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    dashOvToggleClause(filter, op);
  });
  return button;
}

function dashOvFilterControl(filter) {
  const slot = document.createElement("span");
  slot.className = "ptaf-ov-filter-slot";
  if (!filter) {
    return slot;
  }
  slot.append(dashOvFilterButton(filter, "=="), dashOvFilterButton(filter, "!="));
  return slot;
}

function dashOvPaintFilters(root) {
  let row = root.querySelector(".ptaf-ov-filters");
  if (!row) {
    row = document.createElement("div");
    row.className = "ptaf-ov-filters";
    const toolbar = root.querySelector(".ptaf-ov-toolbar");
    if (toolbar) {
      toolbar.after(row);
    } else {
      root.prepend(row);
    }
  }
  row.replaceChildren();
  const base = String(dashOvBaseFilter || "").trim();
  if (base) {
    const note = document.createElement("span");
    note.className = "ptaf-ov-filter-base";
    note.textContent = base;
    note.title = "Фильтр окна событий";
    row.append(note);
  }
  dashOvClauses.forEach((clause) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "ptaf-ov-filter-chip";
    const sign = clause.op === "!=" ? "≠" : ":";
    chip.textContent = `${dashOvFieldLabel(clause.field)} ${sign} ${clause.label || clause.value} ×`;
    chip.title = "Убрать условие";
    chip.addEventListener("click", () => dashOvToggleClause(clause));
    row.append(chip);
  });
  row.hidden = !base && dashOvClauses.length === 0;
}

function dashOvCompact(value) {
  const number = Number(value) || 0;
  const abs = Math.abs(number);
  if (abs < 1000) {
    return String(Math.round(number));
  }
  const digits = abs >= 10000 ? 0 : 1;
  const text = (number / 1000).toFixed(digits).replace(".", ",").replace(",0", "");
  return `${text}\u202fK`;
}

function dashOvPercent(share) {
  const pct = share * 100;
  if (pct > 0 && pct < 0.1) {
    return "<0,1%";
  }
  if (Math.abs(pct - Math.round(pct)) < 0.05) {
    return `${Math.round(pct)}%`;
  }
  return `${pct.toFixed(1).replace(".", ",")}%`;
}

function dashOvClock(timestamp) {
  const date = new Date(timestamp * 1000);
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

function dashOvNeedsDate(times) {
  if (times.length < 2) {
    return false;
  }
  const first = new Date(times[0] * 1000);
  const last = new Date(times[times.length - 1] * 1000);
  return times[times.length - 1] - times[0] > 86400
    || first.getFullYear() !== last.getFullYear()
    || first.getMonth() !== last.getMonth()
    || first.getDate() !== last.getDate();
}

function dashOvAxisText(timestamp, withDate) {
  if (!withDate) {
    return dashOvClock(timestamp);
  }
  const date = new Date(timestamp * 1000);
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${day}.${month} ${dashOvClock(timestamp)}`;
}

function dashOvTimeMarks(times, xOf, innerW) {
  const withDate = dashOvNeedsDate(times);
  const labelW = withDate ? 78 : 42;
  const room = innerW / (labelW + 8);
  let count = Math.min(8, Math.max(2, Math.floor(room)));
  if (room >= 6) {
    count = Math.min(8, Math.max(6, count));
  }
  count = Math.min(count, Math.max(1, times.length));
  const indexes = [];
  if (times.length <= 1) {
    indexes.push(0);
  } else {
    for (let step = 0; step < count; step += 1) {
      indexes.push(Math.round(step * (times.length - 1) / (count - 1)));
    }
  }
  const unique = [...new Set(indexes)];
  const kept = [];
  let lastX = -Infinity;
  unique.forEach((index, pos) => {
    const x = xOf(index);
    const end = pos === unique.length - 1;
    if (pos === 0 || end || x - lastX >= labelW) {
      if (end && kept.length > 1 && x - lastX < labelW) {
        kept.pop();
      }
      kept.push(index);
      lastX = xOf(kept[kept.length - 1]);
    }
  });
  return { indexes: kept, withDate };
}

function dashOvDrawTimeAxis(svg, times, xOf, y, innerW) {
  if (!times.length) {
    return;
  }
  const marks = dashOvTimeMarks(times, xOf, innerW);
  const end = marks.indexes[marks.indexes.length - 1];
  marks.indexes.forEach((index) => {
    const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
    label.setAttribute("x", String(xOf(index)));
    label.setAttribute("y", String(y));
    label.setAttribute("class", "ptaf-ov-axis");
    if (index === marks.indexes[0]) {
      label.setAttribute("text-anchor", "start");
    } else if (index === end) {
      label.setAttribute("text-anchor", "end");
    } else {
      label.setAttribute("text-anchor", "middle");
    }
    label.textContent = dashOvAxisText(times[index], marks.withDate);
    svg.append(label);
  });
}

function dashOvChartSize(body) {
  const box = body.getBoundingClientRect();
  return {
    width: Math.max(320, Math.round(box.width) || 640),
    height: Math.max(168, Math.round(box.height) || 180),
  };
}

function dashOvPaintChart(body, draw) {
  let lastW = 0;
  let lastH = 0;
  const paint = () => {
    const size = dashOvChartSize(body);
    if (size.width === lastW && size.height === lastH && body.querySelector(".ptaf-ov-chart")) {
      return;
    }
    lastW = size.width;
    lastH = size.height;
    body.replaceChildren();
    draw(size.width, size.height);
  };
  paint();
  if (body.dashOvResize) {
    body.dashOvResize.disconnect();
  }
  if (typeof ResizeObserver === "function") {
    const observer = new ResizeObserver(() => paint());
    body.dashOvResize = observer;
    observer.observe(body);
  }
}

function dashOvNice(max) {
  if (max <= 0) {
    return 1;
  }
  const pow = 10 ** Math.floor(Math.log10(max));
  const step = max / pow;
  const nice = step <= 1 ? 1 : step <= 2 ? 2 : step <= 5 ? 5 : 10;
  return nice * pow;
}

function dashOvFlag(code) {
  const country = String(code || "").toUpperCase();
  if (!/^[A-Z]{2}$/.test(country)) {
    return "";
  }
  return [...country].map((char) => String.fromCodePoint(127397 + char.charCodeAt(0))).join("");
}

function dashOvTop(items, labelOf) {
  const rows = items.map((item) => ({
    label: labelOf(item),
    count: Number(item.count) || 0,
    extra: item,
  })).filter((row) => row.label);
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  if (!total) {
    return [];
  }
  const sorted = rows.sort((left, right) => right.count - left.count);
  const top = sorted.slice(0, DASH_OV_SHARE_ROWS).map((row) => ({
    label: row.label,
    count: row.count,
    share: row.count / total,
    extra: row.extra,
  }));
  const hidden = sorted.slice(DASH_OV_SHARE_ROWS).map((row) => ({
    label: row.label,
    count: row.count,
    share: row.count / total,
    extra: row.extra,
  }));
  const rest = hidden.reduce((sum, row) => sum + row.count, 0);
  if (rest > 0) {
    top.push({ label: "Прочее", count: rest, share: rest / total, remainder: true, more: hidden });
  }
  return top;
}

function dashOvRuleShares(items) {
  const byRule = new Map();
  items.forEach((item) => {
    const group = item.group || {};
    const label = group.rule_name || group.rule_id || "";
    if (!label) {
      return;
    }
    const key = group.rule_id || label;
    let row = byRule.get(key);
    if (!row) {
      row = { label, count: 0, id: key };
      byRule.set(key, row);
    }
    row.count += Number(item.count) || 0;
  });
  const list = [...byRule.values()].filter((row) => row.count > 0);
  const total = list.reduce((sum, row) => sum + row.count, 0);
  if (!total) {
    return [];
  }
  list.sort((left, right) => right.count - left.count || left.label.localeCompare(right.label, "ru"));
  const ruleRow = (row, index) => ({
    label: row.label,
    count: row.count,
    share: row.count / total,
    color: DASH_OV_SLICE[index % DASH_OV_SLICE.length],
    filter: row.id ? { field: "rule_id", value: row.id, label: row.label } : null,
  });
  const top = list.slice(0, DASH_OV_SHARE_ROWS).map(ruleRow);
  const restRows = list.slice(DASH_OV_SHARE_ROWS);
  const rest = restRows.reduce((sum, row) => sum + row.count, 0);
  if (rest > 0) {
    const more = restRows.map((row, index) => ruleRow(row, DASH_OV_SHARE_ROWS + index));
    top.push({
      label: "Прочее",
      count: rest,
      share: rest / total,
      remainder: true,
      more,
      color: "#8d93a8",
    });
  }
  return top;
}

function dashOvFollowInstall() {
  if (dashOvTouched) {
    return;
  }
  try {
    dashOvInstall = typeof filterBarInstall === "string" ? filterBarInstall : "";
  } catch (error) {
    dashOvInstall = "";
  }
}

function dashOvUrl(path) {
  const clean = String(path || "").replace(/^\//, "");
  if (!dashOvInstall) {
    return `/${clean}`;
  }
  const cut = clean.indexOf("?");
  const route = cut === -1 ? clean : clean.slice(0, cut);
  const query = cut === -1 ? "" : clean.slice(cut);
  return `/installation/${dashOvInstall}/proxy/${encodeURIComponent(route)}${query}`;
}

function dashOvPost(path, body) {
  return api(dashOvUrl(path), { method: "POST", body });
}

async function dashOvInstallList() {
  try {
    const listed = typeof dashItems === "function" ? dashItems(await api("/config/ptaf_installations")) : [];
    if (listed.length) {
      return listed;
    }
  } catch (error) {
    /* the unified console exposes statuses when the catalog is absent */
  }
  try {
    return typeof dashItems === "function" ? dashItems(await api("/config/ptaf_installations/actions/statuses")) : [];
  } catch (error) {
    return [];
  }
}

function dashOvFillInstalls(theme, items) {
  const select = theme.querySelector(".ptaf-ov-install");
  if (!select) {
    return;
  }
  const current = dashOvInstall;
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
  dashOvInstall = select.value;
}

function dashOvCard(title, note) {
  const card = document.createElement("section");
  card.className = "ptaf-ov-card";
  const heading = document.createElement("h3");
  heading.textContent = title;
  card.append(heading);
  if (note) {
    const text = document.createElement("p");
    text.className = "ptaf-ov-note";
    text.textContent = note;
    card.append(text);
  }
  const body = document.createElement("div");
  body.className = "ptaf-ov-body";
  card.append(body);
  return { card, body };
}

function dashOvMessage(body, text) {
  body.replaceChildren();
  const note = document.createElement("p");
  note.className = "ptaf-ov-empty";
  note.textContent = text;
  body.append(note);
}

function dashOvStat(title, value, note) {
  const card = document.createElement("article");
  card.className = "ptaf-ov-stat";
  const heading = document.createElement("h3");
  heading.textContent = title;
  const number = document.createElement("p");
  number.className = "ptaf-ov-stat-value";
  number.textContent = value;
  const caption = document.createElement("p");
  caption.textContent = note;
  card.append(heading, number, caption);
  return card;
}

function dashOvLegend(items) {
  const row = document.createElement("div");
  row.className = "ptaf-ov-legend";
  items.forEach((item) => {
    const chip = document.createElement("span");
    const swatch = document.createElement("i");
    swatch.style.background = item.color;
    const text = item.value === "" || item.value == null ? item.label : `${item.label} ${dashOvCompact(item.value)}`;
    chip.append(swatch, document.createTextNode(text));
    row.append(chip);
  });
  return row;
}

function dashOvStacked(body, buckets, series, colors) {
  if (body.dashOvResize) {
    body.dashOvResize.disconnect();
    body.dashOvResize = null;
  }
  if (!buckets.length) {
    body.replaceChildren();
    dashOvMessage(body, "Нет данных за выбранный период");
    return;
  }
  dashOvPaintChart(body, (width, height) => {
    const totals = buckets.map((_, index) => series.reduce((sum, list) => sum + (list.values[index] || 0), 0));
    const max = dashOvNice(Math.max(...totals, 0));
    const padLeft = 36;
    const padBottom = 22;
    const innerW = width - padLeft - 8;
    const innerH = height - padBottom - 8;
    const slot = innerW / buckets.length;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    svg.setAttribute("preserveAspectRatio", "none");
    svg.classList.add("ptaf-ov-chart");
    [0, 0.5, 1].forEach((part) => {
      const value = max * (1 - part);
      const y = 8 + innerH * part;
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", String(padLeft));
      line.setAttribute("x2", String(width - 8));
      line.setAttribute("y1", String(y));
      line.setAttribute("y2", String(y));
      line.setAttribute("class", "ptaf-ov-grid");
      const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
      label.setAttribute("x", "0");
      label.setAttribute("y", String(y + 4));
      label.setAttribute("class", "ptaf-ov-axis");
      label.textContent = dashOvCompact(value);
      svg.append(line, label);
    });
    buckets.forEach((bucket, index) => {
      let y = 8 + innerH;
      const x = padLeft + index * slot + slot * 0.14;
      const barW = Math.max(1, slot * 0.72);
      series.forEach((list) => {
        const value = list.values[index] || 0;
        if (!value) {
          return;
        }
        const barH = (value / max) * innerH;
        y -= barH;
        const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        rect.setAttribute("x", String(x));
        rect.setAttribute("y", String(y));
        rect.setAttribute("width", String(barW));
        rect.setAttribute("height", String(Math.max(barH, 0.5)));
        rect.setAttribute("fill", colors[list.key]);
        const bits = series.map((item) => `${item.label}: ${dashOvCompact(item.values[index] || 0)}`).join(", ");
        const hint = document.createElementNS("http://www.w3.org/2000/svg", "title");
        hint.appendChild(document.createTextNode(`${dashOvAxisText(bucket, dashOvNeedsDate(buckets))} — ${bits}`));
        rect.appendChild(hint);
        svg.appendChild(rect);
      });
    });
    dashOvDrawTimeAxis(
      svg,
      buckets,
      (index) => padLeft + index * slot + (index === 0 ? 0 : index === buckets.length - 1 ? slot : slot * 0.5),
      height - 4,
      innerW,
    );
    body.append(svg);
  });
}

function dashOvLines(body, total, blocked) {
  if (body.dashOvResize) {
    body.dashOvResize.disconnect();
    body.dashOvResize = null;
  }
  const points = total.length ? total : blocked;
  if (!points.length) {
    body.replaceChildren();
    dashOvMessage(body, "Нет данных за выбранный период");
    return;
  }
  dashOvPaintChart(body, (width, height) => {
    const max = dashOvNice(Math.max(...total.map((point) => point.value), ...blocked.map((point) => point.value), 0));
    const padLeft = 36;
    const padBottom = 22;
    const innerW = width - padLeft - 8;
    const innerH = height - padBottom - 8;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    svg.setAttribute("preserveAspectRatio", "none");
    svg.classList.add("ptaf-ov-chart");
    const start = points[0].time;
    const span = Math.max(1, points[points.length - 1].time - start);
    function pathOf(series, color) {
      if (!series.length) {
        return;
      }
      const d = series.map((point, index) => {
        const x = padLeft + ((point.time - start) / span) * innerW;
        const y = 8 + innerH - (point.value / max) * innerH;
        return `${index ? "L" : "M"} ${x} ${y}`;
      }).join(" ");
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", d);
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", color);
      path.setAttribute("stroke-width", "1.6");
      svg.append(path);
    }
    [0, 0.5, 1].forEach((part) => {
      const y = 8 + innerH * part;
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", String(padLeft));
      line.setAttribute("x2", String(width - 8));
      line.setAttribute("y1", String(y));
      line.setAttribute("y2", String(y));
      line.setAttribute("class", "ptaf-ov-grid");
      svg.append(line);
    });
    pathOf(total, "#5b8def");
    pathOf(blocked, "#e06b5c");
    const times = points.map((point) => point.time);
    dashOvDrawTimeAxis(
      svg,
      times,
      (index) => padLeft + ((times[index] - start) / span) * innerW,
      height - 4,
      innerW,
    );
    body.append(svg);
  });
}

function dashOvColorRows(rows) {
  let palette = 0;
  const paint = (row) => {
    if (row.color) {
      return row;
    }
    if (row.remainder) {
      return Object.assign({}, row, { color: "#8d93a8" });
    }
    const color = DASH_OV_SLICE[palette % DASH_OV_SLICE.length];
    palette += 1;
    return Object.assign({}, row, { color });
  };
  return rows.map((row) => {
    const colored = paint(row);
    if (row.more && row.more.length) {
      colored.more = row.more.map((item) => paint(item));
    }
    return colored;
  });
}

function dashOvVisibleRows(title, rows) {
  if (!dashOvMore.has(title)) {
    return rows;
  }
  const visible = [];
  rows.forEach((row) => {
    if (row.remainder && row.more && row.more.length) {
      visible.push(...row.more);
      visible.push(Object.assign({}, row, { label: "Свернуть", open: true, share: 0, count: 0, parts: null }));
      return;
    }
    visible.push(row);
  });
  return visible;
}

function dashOvMoreName(row, onMore) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "ptaf-ov-more";
  button.textContent = row.label;
  button.title = row.open ? "Свернуть дополнительные значения" : "Показать значения из «Прочее»";
  button.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    onMore();
  });
  return button;
}

function dashOvShareFacts(row) {
  const pct = document.createElement("span");
  pct.className = "ptaf-ov-share-pct";
  pct.textContent = dashOvPercent(row.share);
  const count = document.createElement("span");
  count.className = "ptaf-ov-share-count";
  count.textContent = dashOvCompact(row.count);
  return [pct, count];
}

function dashOvShares(body, rows, onMore) {
  body.replaceChildren();
  if (!rows.length) {
    dashOvMessage(body, "Нет событий за выбранный период");
    return;
  }
  rows.forEach((row) => {
    const item = document.createElement("div");
    item.className = "ptaf-ov-share";
    const name = (row.remainder || row.open) && onMore
      ? dashOvMoreName(row, onMore)
      : document.createElement("span");
    if (!row.remainder && !row.open) {
      name.className = "ptaf-ov-share-name";
      name.textContent = row.label;
      name.title = row.label;
    }
    if (row.open) {
      item.append(name);
      body.append(item);
      return;
    }
    const track = document.createElement("span");
    track.className = "ptaf-ov-share-track";
    const parts = row.parts && row.parts.length ? row.parts : null;
    if (parts) {
      const stack = document.createElement("i");
      stack.className = "ptaf-ov-share-stack";
      stack.style.width = `${row.share * 100}%`;
      if (row.count > 0 && row.share < 0.01) {
        stack.style.minWidth = "2px";
      }
      parts.forEach((part) => {
        const segment = document.createElement("b");
        segment.style.width = `${(part.count / row.count) * 100}%`;
        segment.style.background = part.color;
        segment.title = `${part.label}: ${dashOvCompact(part.count)}`;
        stack.append(segment);
      });
      track.append(stack);
    } else {
      const bar = document.createElement("i");
      bar.style.width = `${row.share * 100}%`;
      if (row.count > 0 && row.share < 0.01) {
        bar.style.minWidth = "2px";
      }
      if (row.color) {
        bar.style.background = row.color;
      }
      track.append(bar);
    }
    item.classList.toggle("is-filter", dashOvClauseOn(row.filter));
    item.classList.toggle("is-exclude", dashOvClauseOn(row.filter, "!="));
    item.append(name, track, ...dashOvShareFacts(row), dashOvFilterControl(row.remainder ? null : row.filter));
    body.append(item);
  });
}

function dashOvPie(body, rows, onMore) {
  body.replaceChildren();
  if (!rows.length) {
    dashOvMessage(body, "Нет событий за выбранный период");
    return;
  }
  const wrap = document.createElement("div");
  wrap.className = "ptaf-ov-pie";
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 120 120");
  svg.setAttribute("class", "ptaf-ov-pie-chart");
  const cx = 60;
  const cy = 60;
  const radius = 54;
  let angle = -Math.PI / 2;
  const slices = [];
  rows.forEach((row) => {
    if (row.parts && row.parts.length > 1 && row.count) {
      row.parts.forEach((part) => {
        slices.push({
          label: `${row.label} · ${part.label}`,
          share: row.share * (part.count / row.count),
          count: part.count,
          color: part.color,
          filter: row.remainder ? null : row.filter,
          pieKey: dashOvPieKey(row),
        });
      });
      return;
    }
    slices.push(row);
  });
  if (slices.length === 1) {
    const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    circle.setAttribute("cx", String(cx));
    circle.setAttribute("cy", String(cy));
    circle.setAttribute("r", String(radius));
    circle.setAttribute("fill", slices[0].color || "#8d93a8");
    const hint = document.createElementNS("http://www.w3.org/2000/svg", "title");
    hint.textContent = `${slices[0].label}: ${dashOvPercent(slices[0].share)} (${dashOvCompact(slices[0].count)})`;
    circle.append(hint);
    circle.setAttribute("data-pie-key", slices[0].pieKey || dashOvPieKey(slices[0]));
    dashOvArmSlice(circle, slices[0].remainder ? null : slices[0].filter, slices[0].remainder ? onMore : null);
    svg.append(circle);
  } else {
    slices.forEach((row) => {
      const sweep = Math.max(row.share, 0) * Math.PI * 2;
      if (sweep <= 0) {
        return;
      }
      const end = angle + sweep;
      const large = sweep > Math.PI ? 1 : 0;
      const x1 = cx + radius * Math.cos(angle);
      const y1 = cy + radius * Math.sin(angle);
      const x2 = cx + radius * Math.cos(end);
      const y2 = cy + radius * Math.sin(end);
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${large} 1 ${x2} ${y2} Z`);
      path.setAttribute("fill", row.color || "#8d93a8");
      const hint = document.createElementNS("http://www.w3.org/2000/svg", "title");
      hint.textContent = `${row.label}: ${dashOvPercent(row.share)} (${dashOvCompact(row.count)})`;
      path.append(hint);
      path.setAttribute("data-pie-key", row.pieKey || dashOvPieKey(row));
      dashOvArmSlice(path, row.remainder ? null : row.filter, row.remainder ? onMore : null);
      svg.append(path);
      angle = end;
    });
  }
  const legend = document.createElement("div");
  legend.className = "ptaf-ov-pie-legend";
  rows.forEach((row) => {
    const item = document.createElement("div");
    item.className = "ptaf-ov-pie-row";
    item.setAttribute("data-pie-key", dashOvPieKey(row));
    const swatch = document.createElement("i");
    swatch.className = "ptaf-ov-pie-swatch";
    swatch.style.background = row.color || "#8d93a8";
    const name = (row.remainder || row.open) && onMore
      ? dashOvMoreName(row, onMore)
      : document.createElement("span");
    if (!row.remainder && !row.open) {
      name.className = "ptaf-ov-pie-name";
      name.textContent = row.label;
      name.title = row.label;
    }
    if (row.open) {
      item.append(name);
      legend.append(item);
      return;
    }
    item.classList.toggle("is-filter", dashOvClauseOn(row.filter));
    item.classList.toggle("is-exclude", dashOvClauseOn(row.filter, "!="));
    item.append(swatch, name, ...dashOvShareFacts(row), dashOvFilterControl(row.remainder ? null : row.filter));
    legend.append(item);
  });
  wrap.append(svg, legend);
  dashOvBindPieHover(wrap);
  body.append(wrap);
}

function dashOvViewOf(title) {
  return dashOvView.get(title) === "pie" ? "pie" : "bar";
}

function dashOvPaintShares(card, rows) {
  const title = card.querySelector("h3").textContent;
  const mode = dashOvViewOf(title);
  const body = card.querySelector(".ptaf-ov-body");
  card.querySelectorAll(".ptaf-ov-views button").forEach((button) => {
    const on = button.dataset.view === mode;
    button.classList.toggle("is-on", on);
    button.setAttribute("aria-pressed", on ? "true" : "false");
  });
  const shown = dashOvVisibleRows(title, rows);
  const onMore = () => {
    if (dashOvMore.has(title)) {
      dashOvMore.delete(title);
    } else {
      dashOvMore.add(title);
    }
    dashOvPaintShares(card, rows);
  };
  if (mode === "pie") {
    dashOvPie(body, shown, onMore);
  } else {
    dashOvShares(body, shown, onMore);
  }
}

function dashOvMountShares(card, rows) {
  const colored = dashOvColorRows(rows);
  const title = card.querySelector("h3").textContent;
  const head = document.createElement("div");
  head.className = "ptaf-ov-head";
  const tools = document.createElement("div");
  tools.className = "ptaf-ov-views";
  tools.setAttribute("role", "group");
  tools.setAttribute("aria-label", "Вид диаграммы");
  [
    { id: "bar", label: "Полосы" },
    { id: "pie", label: "Круг" },
  ].forEach((entry) => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.view = entry.id;
    button.textContent = entry.label;
    button.addEventListener("click", () => {
      if (dashOvViewOf(title) === entry.id) {
        return;
      }
      dashOvView.set(title, entry.id);
      dashOvPaintShares(card, colored);
    });
    tools.append(button);
  });
  head.append(card.querySelector("h3"), tools);
  card.insertBefore(head, card.firstChild);
  dashOvPaintShares(card, colored);
}

function dashOvSourceRows(items) {
  const byIp = new Map();
  items.forEach((item) => {
    const group = item.group || {};
    const ip = group.client_ip || "—";
    let row = byIp.get(ip);
    if (!row) {
      row = { ip, country: group.client_country || "", total: 0, counts: {} };
      byIp.set(ip, row);
    }
    if (!row.country && group.client_country) {
      row.country = group.client_country;
    }
    const level = group.event_severity || "none";
    const count = Number(item.count) || 0;
    row.counts[level] = (row.counts[level] || 0) + count;
    row.total += count;
  });
  return [...byIp.values()]
    .sort((left, right) => right.total - left.total || left.ip.localeCompare(right.ip, "ru"))
    .slice(0, DASH_OV_SHARE_ROWS);
}

function dashOvSources(body, items) {
  body.replaceChildren();
  const rows = dashOvSourceRows(items);
  if (!rows.length) {
    dashOvMessage(body, "Нет событий за выбранный период");
    return;
  }
  rows.forEach((entry) => {
    const row = document.createElement("div");
    row.className = "ptaf-ov-source";
    const flag = document.createElement("span");
    flag.className = "ptaf-ov-flag";
    flag.textContent = dashOvFlag(entry.country) || "•";
    const ip = document.createElement("span");
    ip.className = "ptaf-ov-source-ip";
    ip.textContent = entry.ip;
    const levels = document.createElement("span");
    levels.className = "ptaf-ov-levels";
    const known = new Set(DASH_OV_LEVELS.map((level) => level.id));
    const order = DASH_OV_LEVELS.concat(
      Object.keys(entry.counts)
        .filter((id) => !known.has(id))
        .sort()
        .map((id) => ({ id, label: id })),
    );
    order.forEach((level) => {
      const count = entry.counts[level.id] || 0;
      if (!count) {
        return;
      }
      const chip = document.createElement("span");
      chip.className = `ptaf-ov-level ptaf-ov-level-${level.id}`;
      chip.textContent = dashOvCompact(count);
      chip.title = `${level.label}: ${count}`;
      levels.append(chip);
    });
    const sourceFilter = entry.ip && entry.ip !== "—"
      ? { field: "client_ip", value: entry.ip, label: entry.ip }
      : null;
    row.classList.toggle("is-filter", dashOvClauseOn(sourceFilter));
    row.classList.toggle("is-exclude", dashOvClauseOn(sourceFilter, "!="));
    row.append(flag, ip, levels, dashOvFilterControl(sourceFilter));
    body.append(row);
  });
}

function dashOvTable(body, items) {
  body.replaceChildren();
  if (!items.length) {
    dashOvMessage(body, "Нет событий за выбранный период");
    return;
  }
  const table = document.createElement("table");
  table.className = "ptaf-ov-table";
  const head = document.createElement("tr");
  ["Событие безопасности", "Приложение", "Сраб.", ""].forEach((label) => {
    const cell = document.createElement("th");
    cell.textContent = label;
    head.append(cell);
  });
  table.append(head);
  items.forEach((item) => {
    const group = item.group || {};
    const row = document.createElement("tr");
    const name = document.createElement("td");
    const title = document.createElement("div");
    title.textContent = group.rule_name || group.rule_id || "—";
    const badge = document.createElement("span");
    badge.className = `ptaf-ov-badge ptaf-ov-badge-${group.event_severity || "none"}`;
    const known = DASH_OV_SEVERITY.find((entry) => entry.id === group.event_severity);
    badge.textContent = known ? known.label : "Нет";
    name.append(title, badge);
    const app = document.createElement("td");
    app.textContent = group.app_name || "—";
    const count = document.createElement("td");
    count.textContent = dashOvCompact(item.count);
    const ruleFilter = group.rule_id
      ? { field: "rule_id", value: group.rule_id, label: group.rule_name || group.rule_id }
      : null;
    const action = document.createElement("td");
    action.className = "ptaf-ov-filter-cell";
    action.append(dashOvFilterControl(ruleFilter));
    row.classList.toggle("is-filter", dashOvClauseOn(ruleFilter));
    row.classList.toggle("is-exclude", dashOvClauseOn(ruleFilter, "!="));
    row.append(name, app, count, action);
    table.append(row);
  });
  body.append(table);
}

function dashOvSeries(items, key, field) {
  const sorted = [...items].sort((left, right) => left.timestamp - right.timestamp);
  const values = sorted.map((bucket) => {
    const found = (bucket.items || []).find((item) => item[field] === key || item.label === key || item.severity === key);
    return found ? Number(found.count) || 0 : 0;
  });
  return { timestamps: sorted.map((bucket) => bucket.timestamp), values };
}

function dashOvPoints(payload) {
  const list = Array.isArray(payload) ? payload : (payload && payload.items) || [];
  return list.map((point) => ({
    time: Number(Array.isArray(point) ? point[0] : point.timestamp),
    value: Number(Array.isArray(point) ? point[1] : (point.value != null ? point.value : point.count)) || 0,
  })).filter((point) => Number.isFinite(point.time)).sort((left, right) => left.time - right.time);
}

function dashOvResult(settled) {
  if (settled.status === "fulfilled") {
    if (settled.value == null || typeof settled.value !== "object") {
      return { ok: false, error: "Метрика в этой версии отсутствует" };
    }
    return { ok: true, data: settled.value };
  }
  return { ok: false, error: settled.reason && settled.reason.message ? settled.reason.message : "Не удалось прочитать данные" };
}

function dashOverviewEnsure(theme) {
  const root = theme.querySelector(".ptaf-dash-overview");
  if (!root || root.dataset.ready === "1") {
    return root;
  }
  root.dataset.ready = "1";
  root.innerHTML = [
    '<div class="ptaf-ov-toolbar">',
    '  <label>Установка <select class="ptaf-ov-install"></select></label>',
    '  <div class="ptaf-ov-time"></div>',
    '  <div class="ptaf-ov-apps">',
    '    <button type="button" class="ptaf-ov-apps-button">Приложения</button>',
    '    <div class="ptaf-ov-apps-menu" hidden></div>',
    "  </div>",
    '  <label class="ptaf-ov-auto"><input type="checkbox" checked> Автообновление</label>',
    "</div>",
    '<p class="ptaf-ov-status" hidden></p>',
    '<div class="ptaf-ov-top">',
    '  <div class="ptaf-ov-stats"></div>',
    '  <div class="ptaf-ov-charts"></div>',
    "</div>",
    '<div class="ptaf-ov-mid"></div>',
    '<div class="ptaf-ov-attack"></div>',
    '<div class="ptaf-ov-bottom"></div>',
  ].join("");
  const timeRange = dashMountTimeChoice(root.querySelector(".ptaf-ov-time"), root, {
    get preset() {
      return dashOvPreset;
    },
    set preset(value) {
      dashOvPreset = value;
    },
    get custom() {
      return dashOvCustom;
    },
    set custom(value) {
      dashOvCustom = value;
    },
  }, () => {
    dashOverviewLoad(theme);
  });
  root.append(timeRange);
  root.querySelector(".ptaf-ov-install").addEventListener("change", (event) => {
    dashOvTouched = true;
    dashOvInstall = event.target.value;
    dashOvSelected.clear();
    dashOverviewLoad(theme);
  });
  const appsButton = root.querySelector(".ptaf-ov-apps-button");
  const appsMenu = root.querySelector(".ptaf-ov-apps-menu");
  appsButton.addEventListener("click", () => {
    appsMenu.hidden = !appsMenu.hidden;
  });
  root.addEventListener("click", (event) => {
    if (!event.target.closest(".ptaf-ov-apps")) {
      appsMenu.hidden = true;
    }
  });
  root.querySelector(".ptaf-ov-auto input").checked = dashOvAuto;
  root.querySelector(".ptaf-ov-auto input").addEventListener("change", (event) => {
    dashOvAuto = event.target.checked;
    if (dashOvAuto) {
      dashOverviewArm(theme);
    } else {
      dashOverviewDisarm();
    }
  });
  return root;
}

function dashOvFillApps(theme) {
  const menu = theme.querySelector(".ptaf-ov-apps-menu");
  const button = theme.querySelector(".ptaf-ov-apps-button");
  if (!menu || !button) {
    return;
  }
  menu.replaceChildren();
  if (!dashOvApps.length) {
    const empty = document.createElement("p");
    empty.className = "ptaf-ov-empty";
    empty.textContent = "Нет веб-приложений";
    menu.append(empty);
  }
  dashOvApps.forEach((app) => {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = dashOvSelected.has(app.id);
    input.addEventListener("change", () => {
      if (input.checked) {
        dashOvSelected.add(app.id);
      } else {
        dashOvSelected.delete(app.id);
      }
      button.textContent = dashOvSelected.size ? `Приложения: ${dashOvSelected.size}` : "Приложения";
      dashOvPublishFilter();
      dashOverviewLoad(theme);
    });
    label.append(input, document.createTextNode(app.name));
    menu.append(label);
  });
  button.textContent = dashOvSelected.size ? `Приложения: ${dashOvSelected.size}` : "Приложения";
}

function dashOvGone(settled) {
  if (!settled) {
    return false;
  }
  if (settled.status === "fulfilled") {
    return settled.value == null || typeof settled.value !== "object";
  }
  const status = settled.reason && settled.reason.status;
  return status === 404 || status === 405 || status === 501;
}

function dashOvChartTotal(settled) {
  if (!settled || settled.status !== "fulfilled") {
    return null;
  }
  const items = (settled.value && settled.value.items) || [];
  return items.reduce((sum, bucket) => {
    return sum + (bucket.items || []).reduce((inner, item) => inner + (Number(item.count) || 0), 0);
  }, 0);
}

function dashOvGroupText(group, key) {
  const value = group && group[key];
  if (Array.isArray(value)) {
    return value.map((item) => String(item || "").trim()).filter(Boolean).join(", ");
  }
  if (value == null) {
    return "";
  }
  return String(value).trim();
}

function dashOvBulletin(value) {
  const text = String(value || "").trim();
  if (!text) {
    return "";
  }
  const id = text.match(/PT-\d{4}-\d+/i);
  return id ? id[0].toUpperCase() : text;
}

function dashOvActionColor(name) {
  const text = String(name || "").toLowerCase();
  if (/block|блокир|close|закры/.test(text)) {
    return "#e06b5c";
  }
  if (/log|журнал/.test(text)) {
    return "#e0a045";
  }
  return "#5b8def";
}

function dashOvClassColor(name) {
  const known = DASH_OV_CLASS[String(name || "").toLowerCase()];
  return known ? known.color : "#8d93a8";
}

function dashOvClassLabel(name) {
  const known = DASH_OV_CLASS[String(name || "").toLowerCase()];
  return known ? known.label : String(name || "");
}

function dashOvPhaseLabel(name) {
  const known = DASH_OV_PHASE[String(name || "")];
  return known ? known.label : String(name || "");
}

function dashOvMethodColor(name) {
  const key = String(name || "").trim().toUpperCase();
  const known = {
    GET: "#2f9e6b",
    POST: "#5b8def",
    PUT: "#e0a045",
    PATCH: "#c46bd4",
    DELETE: "#e06b5c",
    HEAD: "#8d93a8",
    OPTIONS: "#3db8c9",
    TRACE: "#d46b8a",
    CONNECT: "#7d8cff",
  };
  if (known[key]) {
    return known[key];
  }
  let hash = 0;
  for (let index = 0; index < key.length; index += 1) {
    hash = (hash + key.charCodeAt(index)) % DASH_OV_SLICE.length;
  }
  return DASH_OV_SLICE[hash];
}

function dashOvPhaseColor(label) {
  const found = Object.values(DASH_OV_PHASE).find((entry) => entry.label === label);
  return found ? found.color : "#8d93a8";
}

function dashOvCountryLabel(code) {
  const country = String(code || "").trim();
  if (!country) {
    return "";
  }
  const flag = dashOvFlag(country);
  return flag ? `${flag} ${country}` : country;
}

function dashOvCodeColor(code) {
  const number = Number(code);
  if (number >= 500) {
    return "#e06b5c";
  }
  if (number >= 400) {
    return "#e0a045";
  }
  if (number >= 300) {
    return "#5b8def";
  }
  if (number >= 200) {
    return "#2f9e6b";
  }
  return "#8d93a8";
}

function dashOvShareCard(host, title, note, settled, labelOf, colorOf, field) {
  const result = dashOvResult(settled);
  if (!result.ok) {
    return;
  }
  const card = dashOvCard(title, note);
  const rows = dashOvTop((result.data && result.data.items) || [], labelOf);
  rows.forEach((row) => {
    if (!row.remainder && colorOf) {
      row.color = colorOf(row.label);
    }
    if (row.more && colorOf) {
      row.more.forEach((entry) => {
        if (!entry.color) {
          entry.color = colorOf(entry.label);
        }
      });
    }
    const attach = (entry) => {
      if (entry.remainder || entry.filter || !field || !entry.extra || !entry.extra.group) {
        return;
      }
      const value = dashOvGroupText(entry.extra.group, field);
      if (value) {
        entry.filter = { field, value, label: entry.label };
      }
    };
    attach(row);
    if (row.more) {
      row.more.forEach(attach);
    }
  });
  if (!rows.length) {
    dashOvMessage(card.body, "Нет событий за выбранный период");
  } else {
    dashOvMountShares(card.card, rows);
  }
  host.append(card.card);
}

function dashOvTargetSettled(pack) {
  const path = dashOvResult(pack.paths);
  const host = dashOvResult(pack.hosts);
  const uri = dashOvResult(pack.uris);
  if (path.ok && dashOvTop(path.data.items || [], (item) => dashOvGroupText(item.group, "request_path")).length) {
    return { settled: pack.paths, key: "request_path" };
  }
  if (host.ok && dashOvTop(host.data.items || [], (item) => dashOvGroupText(item.group, "request_host")).length) {
    return { settled: pack.hosts, key: "request_host" };
  }
  if (uri.ok) {
    return { settled: pack.uris, key: "request_uri" };
  }
  if (path.ok) {
    return { settled: pack.paths, key: "request_path" };
  }
  if (host.ok) {
    return { settled: pack.hosts, key: "request_host" };
  }
  return null;
}

function dashOvStatusCard(host, settled) {
  const result = dashOvResult(settled);
  if (!result.ok) {
    return;
  }
  const items = (result.data && result.data.items) || [];
  const byCode = new Map();
  let passed = 0;
  let numeric = false;
  items.forEach((item) => {
    const group = item.group || {};
    const code = dashOvGroupText(group, "response_status_code");
    const count = Number(item.count) || 0;
    if (!/^\d{3}$/.test(code)) {
      return;
    }
    numeric = true;
    byCode.set(code, (byCode.get(code) || 0) + count);
    if (group.event_severity === "high" && code.startsWith("2")) {
      passed += count;
    }
  });
  const card = dashOvCard("Коды ответа", "Код ответа приложения на запрос, по которому сработало правило");
  if (!numeric) {
    dashOvMessage(card.body, "Коды ответа в событиях не заполнены");
    host.append(card.card);
    return;
  }
  const line = document.createElement("p");
  line.className = "ptaf-ov-note";
  line.textContent = passed
    ? `${dashOvCompact(passed)} событий высокой критичности получили ответ 2xx`
    : "Событий высокой критичности с ответом 2xx нет";
  card.card.insertBefore(line, card.body);
  const rows = [...byCode.entries()]
    .map(([code, count]) => ({ label: code, count, color: dashOvCodeColor(code) }))
    .sort((left, right) => right.count - left.count);
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  const top = rows.slice(0, DASH_OV_SHARE_ROWS).map((row) => ({
    label: row.label,
    count: row.count,
    share: row.count / total,
    color: row.color,
    filter: { field: "response_status_code", value: row.label, label: row.label },
  }));
  const hidden = rows.slice(DASH_OV_SHARE_ROWS).map((row) => ({
    label: row.label,
    count: row.count,
    share: row.count / total,
    color: row.color,
    filter: { field: "response_status_code", value: row.label, label: row.label },
  }));
  const rest = hidden.reduce((sum, row) => sum + row.count, 0);
  if (rest > 0) {
    top.push({ label: "Прочее", count: rest, share: rest / total, remainder: true, more: hidden });
  }
  dashOvMountShares(card.card, top);
  host.append(card.card);
}

function dashOvAttack(root, pack) {
  let host = root.querySelector(".ptaf-ov-attack");
  if (!host) {
    host = document.createElement("div");
    host.className = "ptaf-ov-attack";
    root.append(host);
  }
  host.replaceChildren();
  dashOvShareCard(
    host,
    "Действия",
    "Block и Log по событиям. На стенде без метрики блокировок это единственный такой разрез.",
    pack.actions,
    (item) => dashOvGroupText(item.group, "event_actions"),
    dashOvActionColor,
  );
  dashOvShareCard(
    host,
    "Класс события",
    "Атака, уязвимость, инцидент и инфо считаются отдельно от топа правил.",
    pack.classes,
    (item) => dashOvClassLabel(dashOvGroupText(item.group, "event_class")),
    (label) => {
      const found = Object.values(DASH_OV_CLASS).find((entry) => entry.label === label);
      return found ? found.color : dashOvClassColor(label);
    },
  );
  const target = dashOvTargetSettled(pack);
  if (target) {
    dashOvShareCard(
      host,
      "Цели атак",
      "Адреса, по которым приходили события.",
      target.settled,
      (item) => dashOvGroupText(item.group, target.key),
      null,
      target.key,
    );
  }
  dashOvShareCard(
    host,
    "Бюллетени",
    "Номера бюллетеней PT из классификации события.",
    pack.bulletins,
    (item) => dashOvBulletin(dashOvGroupText(item.group, "classifications")),
    () => "#e06b5c",
  );
  dashOvStatusCard(host, pack.statuses);
  dashOvShareCard(
    host,
    "Фаза",
    "Фаза обработки, на которой сработало правило.",
    pack.phases,
    (item) => dashOvPhaseLabel(dashOvGroupText(item.group, "rule_phase")),
    dashOvPhaseColor,
    "rule_phase",
  );
  dashOvShareCard(
    host,
    "Метод",
    "HTTP-метод запроса, по которому пришло событие.",
    pack.methods,
    (item) => dashOvGroupText(item.group, "request_method"),
    dashOvMethodColor,
    "request_method",
  );
  dashOvShareCard(
    host,
    "Страны",
    "Страна клиента по тем же событиям, что и топ источников.",
    pack.countries,
    (item) => dashOvCountryLabel(dashOvGroupText(item.group, "client_country")),
    null,
    "client_country",
  );
  dashOvShareCard(
    host,
    "Логины",
    "Имя пользователя, если клиент аутентифицировался.",
    pack.usernames,
    (item) => dashOvGroupText(item.group, "client_username"),
    null,
    "client_username",
  );
  dashOvShareCard(
    host,
    "Браузеры",
    "Браузер клиента из события.",
    pack.browsers,
    (item) => dashOvGroupText(item.group, "client_browser_name"),
    null,
    "client_browser_name",
  );
  dashOvShareCard(
    host,
    "Операционные системы",
    "ОС клиента из события.",
    pack.systems,
    (item) => dashOvGroupText(item.group, "client_os_name"),
    null,
    "client_os_name",
  );
  dashOvShareCard(
    host,
    "Транзакции",
    "Самые частые идентификаторы транзакций. Обычно их много и доли маленькие.",
    pack.transactions,
    (item) => dashOvGroupText(item.group, "transaction_id"),
    null,
    "transaction_id",
  );
  host.hidden = host.childElementCount === 0;
}

function dashOverviewRender(theme, pack) {
  const root = dashOverviewEnsure(theme);
  const stats = root.querySelector(".ptaf-ov-stats");
  const charts = root.querySelector(".ptaf-ov-charts");
  const mid = root.querySelector(".ptaf-ov-mid");
  const bottom = root.querySelector(".ptaf-ov-bottom");
  dashOvTheme = theme;
  dashOvPaintFilters(root);
  stats.replaceChildren();
  charts.replaceChildren();
  mid.replaceChildren();
  bottom.replaceChildren();

  const requests = dashOvResult(pack.requests);
  const blocked = dashOvResult(pack.blocked);
  const apps = dashOvResult(pack.apps);
  const requestsGone = dashOvGone(pack.requests);
  const blockedGone = dashOvGone(pack.blocked);
  const corePoints = pack.coreRps && pack.coreRps.status === "fulfilled" ? dashOvPoints(pack.coreRps.value) : null;
  if (requests.ok) {
    stats.append(dashOvStat(
      "Всего запросов",
      dashOvCompact(requests.data && requests.data.value),
      "Запросов обработано за выбранный интервал",
    ));
  } else if (requestsGone && corePoints) {
    const estimated = corePoints.reduce((sum, point) => sum + point.value * pack.granularity, 0);
    const note = dashOvSelected.size
      ? "Оценка по RPS ядра всего стенда. Фильтр приложений на неё не действует."
      : "Оценка по RPS ядра. Метрика total_requests в этой версии отсутствует.";
    stats.append(dashOvStat("Всего запросов", dashOvCompact(estimated), note));
  } else if (requestsGone) {
    stats.append(dashOvStat("Всего запросов", "—", "Метрика запросов в этой версии отсутствует"));
  } else {
    stats.append(dashOvStat("Всего запросов", "—", requests.error));
  }
  if (blocked.ok) {
    stats.append(dashOvStat(
      "Угроз заблокировано",
      dashOvCompact(blocked.data && blocked.data.value),
      "Всего угроз заблокировано за выбранный интервал",
    ));
  } else if (blockedGone && dashOvChartTotal(pack.chart) != null) {
    stats.append(dashOvStat(
      "События безопасности",
      dashOvCompact(dashOvChartTotal(pack.chart)),
      "Метрика заблокированных угроз в этой версии отсутствует",
    ));
  } else if (blockedGone) {
    stats.append(dashOvStat("Угроз заблокировано", "—", "Метрика заблокированных угроз в этой версии отсутствует"));
  } else {
    stats.append(dashOvStat("Угроз заблокировано", "—", blocked.error));
  }
  stats.append(dashOvStat(
    "Всего приложений",
    apps.ok ? dashOvCompact(apps.data && apps.data.total) : "—",
    apps.ok ? "Приложения, в которых были зарегистрированы события безопасности" : apps.error,
  ));

  const histogram = dashOvResult(pack.histogram);
  const attacks = dashOvCard("Таймлайн атак");
  if (!histogram.ok) {
    dashOvMessage(
      attacks.body,
      dashOvGone(pack.histogram)
        ? "Таймлайн блокировок и регистраций в этой версии отсутствует"
        : histogram.error,
    );
  } else {
    const items = (histogram.data && histogram.data.items) || [];
    const blockedSeries = dashOvSeries(items, "blocked", "label");
    const loggedSeries = dashOvSeries(items, "logged", "label");
    const blockedSum = blockedSeries.values.reduce((sum, value) => sum + value, 0);
    const loggedSum = loggedSeries.values.reduce((sum, value) => sum + value, 0);
    attacks.card.insertBefore(dashOvLegend([
      { label: "Заблокировано", value: blockedSum, color: "#e06b5c" },
      { label: "Зарегистрировано", value: loggedSum, color: "#e0a045" },
    ]), attacks.body);
    dashOvStacked(attacks.body, blockedSeries.timestamps, [
      { key: "blocked", label: "Заблокировано", values: blockedSeries.values },
      { key: "logged", label: "Зарегистрировано", values: loggedSeries.values },
    ], { blocked: "#e06b5c", logged: "#e0a045" });
  }
  charts.append(attacks.card);

  const chart = dashOvResult(pack.chart);
  const severity = dashOvCard("События по уровню опасности");
  if (!chart.ok) {
    dashOvMessage(severity.body, chart.error);
  } else {
    const items = (chart.data && chart.data.items) || [];
    const levels = [
      { key: "low", label: "Низкая", color: "#3d7ef0" },
      { key: "medium", label: "Средняя", color: "#e0a045" },
      { key: "high", label: "Высокая", color: "#e06b5c" },
      { key: "none", label: "Нет опасности", color: "#8d93a8" },
    ];
    const series = levels.map((level) => Object.assign(dashOvSeries(items, level.key, "severity"), level));
    severity.card.insertBefore(dashOvLegend(series.map((level) => ({
      label: level.label,
      value: level.values.reduce((sum, value) => sum + value, 0),
      color: level.color,
    }))), severity.body);
    dashOvStacked(
      severity.body,
      series[0].timestamps,
      series.map((level) => ({ key: level.key, label: level.label, values: level.values })),
      { low: "#3d7ef0", medium: "#e0a045", high: "#e06b5c", none: "#8d93a8" },
    );
  }
  charts.append(severity.card);

  const rules = dashOvResult(pack.rules);
  const types = dashOvCard("Топ типов атак", "Доля событий безопасности по сработавшим правилам");
  if (!rules.ok) {
    dashOvMessage(types.body, rules.error);
  } else {
    dashOvMountShares(types.card, dashOvRuleShares(rules.data.items || []));
  }
  mid.append(types.card);

  const appShare = dashOvCard("Топ приложений под атакой", "Доля событий безопасности по приложениям");
  if (!apps.ok) {
    dashOvMessage(appShare.body, apps.error);
  } else {
    const appRows = dashOvTop(apps.data.items || [], (item) => (item.group && item.group.app_name) || "—");
    const appFilter = (row) => {
      if (!row.remainder && row.extra && row.extra.group && row.extra.group.app_name) {
        row.filter = { field: "app_name", value: row.extra.group.app_name, label: row.label };
      }
      if (row.more) {
        row.more.forEach(appFilter);
      }
    };
    appRows.forEach(appFilter);
    dashOvMountShares(appShare.card, appRows);
  }
  mid.append(appShare.card);

  const traffic = dashOvCard("Общий поток трафика");
  const rps = dashOvResult(pack.rps);
  const rpsBlocked = dashOvResult(pack.rpsBlocked);
  if (rps.ok || rpsBlocked.ok) {
    traffic.card.insertBefore(dashOvLegend([
      { label: "Всего", value: "", color: "#5b8def" },
      { label: "Заблокировано", value: "", color: "#e06b5c" },
    ]), traffic.body);
    dashOvLines(traffic.body, rps.ok ? dashOvPoints(rps.data) : [], rpsBlocked.ok ? dashOvPoints(rpsBlocked.data) : []);
  } else if (corePoints) {
    const note = dashOvSelected.size
      ? "RPS ядра всего стенда. Фильтр приложений на него не действует."
      : "RPS ядра. Раздельные линии всего и заблокированного трафика в этой версии отсутствуют.";
    traffic.card.insertBefore(dashOvLegend([{ label: "RPS ядра", value: "", color: "#5b8def" }]), traffic.body);
    const caption = document.createElement("p");
    caption.className = "ptaf-ov-note";
    caption.textContent = note;
    traffic.card.insertBefore(caption, traffic.body);
    dashOvLines(traffic.body, corePoints, []);
  } else if (dashOvGone(pack.rps)) {
    const reason = pack.coreRps && pack.coreRps.status === "rejected" ? dashOvResult(pack.coreRps).error : "";
    dashOvMessage(traffic.body, reason || "Поток трафика в этой версии недоступен");
  } else {
    dashOvMessage(traffic.body, rps.error || rpsBlocked.error);
  }
  mid.append(traffic.card);

  const sources = dashOvResult(pack.sources);
  const sourceCard = dashOvCard("Топ источников атак", "IP-адреса с наибольшим числом событий атак");
  if (!sources.ok) {
    dashOvMessage(sourceCard.body, sources.error);
  } else {
    dashOvSources(sourceCard.body, sources.data.items || []);
  }
  bottom.append(sourceCard.card);

  const table = dashOvResult(pack.table);
  const rulesCard = dashOvCard("Топ типов атак по критичности", "Наиболее часто сработавшие правила");
  const filters = document.createElement("div");
  filters.className = "ptaf-ov-severity";
  DASH_OV_SEVERITY.forEach((entry) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = entry.label;
    button.classList.toggle("is-on", entry.id === dashOvSeverity);
    button.addEventListener("click", () => {
      dashOvSeverity = entry.id;
      dashOvPublishFilter();
      dashOverviewLoad(theme);
    });
    filters.append(button);
  });
  rulesCard.card.insertBefore(filters, rulesCard.body);
  if (!table.ok) {
    dashOvMessage(rulesCard.body, table.error);
  } else {
    dashOvTable(rulesCard.body, table.data.items || []);
  }
  bottom.append(rulesCard.card);
  dashOvAttack(root, pack);
}

async function dashOverviewLoad(theme) {
  const root = dashOverviewEnsure(theme);
  const token = dashOvToken + 1;
  dashOvToken = token;
  const status = root.querySelector(".ptaf-ov-status");
  status.hidden = false;
  status.textContent = "Читаем обзор…";
  dashOvFollowInstall();
  const installList = dashOvInstallList();
  const range = dashOvRange();
  const zone = dashOvZone();
  const granularity = Math.max(1, Math.round((range.end - range.start) / 48));
  const appIds = [...dashOvSelected];
  const filters = appIds.length ? { application_id: appIds } : null;
  const eventFilter = dashOvEventFilter();
  const tableFilter = dashOvCountFilter();
  function metric(extra) {
    const body = Object.assign({ start: range.start, end: range.end }, extra);
    if (filters) {
      body.filters = filters;
    }
    return body;
  }
  function events(groupby, extra) {
    const body = Object.assign({
      timerange: { start: range.start, end: range.end },
      groupby,
    }, extra || {});
    if (eventFilter && !body.filter) {
      body.filter = eventFilter;
    }
    return body;
  }
  const jobs = await Promise.allSettled([
    dashOvPost("/metrics/scalar", metric({ scalar: "total_requests", timezone: zone })),
    dashOvPost("/metrics/scalar", metric({ scalar: "interval_sum_blocked_events", timezone: zone })),
    dashOvPost("/metrics/histogram", metric({ histogram: "log_block", timezone: zone, granularity })),
    dashOvPost("/threats/events/chart_query", {
      filter: eventFilter,
      timerange: { start: range.start, end: range.end },
      granularity,
      timezone: zone,
    }),
    dashOvPost("/threats/events/count_query", events(["rule_id", "rule_name", "event_severity"], {
      sort: { key: "count", order: "desc" },
      page: { offset: 0, length: 40 },
    })),
    dashOvPost("/threats/events/count_query", events(["app_name"], {
      sort: { key: "count", order: "desc" },
      page: { offset: 0, length: 40 },
    })),
    dashOvPost("/threats/events/count_query", events(["client_ip", "client_country", "event_severity"], {
      sort: { key: "count", order: "desc" },
      page: { offset: 0, length: 100 },
    })),
    dashOvPost("/threats/events/count_query", {
      timerange: { start: range.start, end: range.end },
      groupby: ["rule_id", "rule_name", "event_severity", "app_name"],
      sort: { key: "count", order: "desc" },
      page: { offset: 0, length: 16 },
      ...(tableFilter ? { filter: tableFilter } : {}),
    }),
    dashOvPost("/metrics/timeseries", metric({ name: "rps" })),
    dashOvPost("/metrics/timeseries", metric({ name: "rps_blocked" })),
    api(dashOvUrl("/config/applications")),
    dashOvPost("/threats/events/count_query", events(["event_actions"], {
      sort: { key: "count", order: "desc" },
      page: { offset: 0, length: 20 },
    })),
    dashOvPost("/threats/events/count_query", events(["event_class"], {
      sort: { key: "count", order: "desc" },
      page: { offset: 0, length: 20 },
    })),
    dashOvPost("/threats/events/count_query", events(["request_path"], {
      sort: { key: "count", order: "desc" },
      page: { offset: 0, length: 20 },
    })),
    dashOvPost("/threats/events/count_query", events(["request_host"], {
      sort: { key: "count", order: "desc" },
      page: { offset: 0, length: 20 },
    })),
    dashOvPost("/threats/events/count_query", events(["request_uri"], {
      sort: { key: "count", order: "desc" },
      page: { offset: 0, length: 20 },
    })),
    dashOvPost("/threats/events/count_query", events(["classifications"], {
      sort: { key: "count", order: "desc" },
      page: { offset: 0, length: 20 },
    })),
    dashOvPost("/threats/events/count_query", events(["response_status_code", "event_severity"], {
      sort: { key: "count", order: "desc" },
      page: { offset: 0, length: 40 },
    })),
    dashOvPost("/threats/events/count_query", events(["rule_phase"], {
      sort: { key: "count", order: "desc" },
      page: { offset: 0, length: 40 },
    })),
    dashOvPost("/threats/events/count_query", events(["request_method"], {
      sort: { key: "count", order: "desc" },
      page: { offset: 0, length: 40 },
    })),
    dashOvPost("/threats/events/count_query", events(["client_country"], {
      sort: { key: "count", order: "desc" },
      page: { offset: 0, length: 40 },
    })),
    dashOvPost("/threats/events/count_query", events(["client_username"], {
      sort: { key: "count", order: "desc" },
      page: { offset: 0, length: 40 },
    })),
    dashOvPost("/threats/events/count_query", events(["client_browser_name"], {
      sort: { key: "count", order: "desc" },
      page: { offset: 0, length: 40 },
    })),
    dashOvPost("/threats/events/count_query", events(["client_os_name"], {
      sort: { key: "count", order: "desc" },
      page: { offset: 0, length: 40 },
    })),
    dashOvPost("/threats/events/count_query", events(["transaction_id"], {
      sort: { key: "count", order: "desc" },
      page: { offset: 0, length: 40 },
    })),
  ]);
  if (token !== dashOvToken || !dashOvActive) {
    return;
  }
  dashOvFillInstalls(theme, await installList);
  if (token !== dashOvToken || !dashOvActive) {
    return;
  }
  const [requests, blocked, histogram, chart, rules, appCounts, sources, table, rps, rpsBlocked, applications, actions, classes, paths, hosts, uris, bulletins, statuses, phases, methods, countries, usernames, browsers, systems, transactions] = jobs;
  let coreRps = null;
  if (dashOvGone(rps)) {
    const period = encodeURIComponent(JSON.stringify({ start: range.start, end: range.end }));
    const query = `granularity=${granularity}&timezone=${encodeURIComponent(zone)}&period=${period}`;
    try {
      coreRps = { status: "fulfilled", value: await api(dashOvUrl(`/monitoring/core_rps?${query}`)) };
    } catch (error) {
      coreRps = { status: "rejected", reason: error };
    }
    if (token !== dashOvToken || !dashOvActive) {
      return;
    }
  }
  if (applications.status === "fulfilled") {
    const items = (typeof dashItems === "function" ? dashItems(applications.value) : [])
      .filter((item) => item && item.id)
      .map((item) => ({ id: item.id, name: item.name || item.id }))
      .sort((left, right) => left.name.localeCompare(right.name, "ru"));
    dashOvApps = items;
    dashOvSelected.forEach((id) => {
      if (!dashOvApps.some((app) => app.id === id)) {
        dashOvSelected.delete(id);
      }
    });
    dashOvFillApps(theme);
  }
  const rejected = jobs.filter((job) => job.status === "rejected");
  status.hidden = rejected.length !== jobs.length;
  if (!status.hidden) {
    status.textContent = dashOvResult(rejected[0]).error;
    return;
  }
  try {
    dashOverviewRender(theme, {
      requests,
      blocked,
      histogram,
      chart,
      rules,
      apps: appCounts,
      sources,
      table,
      rps,
      rpsBlocked,
      coreRps,
      granularity,
      actions,
      classes,
      paths,
      hosts,
      uris,
      bulletins,
      statuses,
      phases,
      methods,
      countries,
      usernames,
      browsers,
      systems,
      transactions,
    });
  } catch (error) {
    status.hidden = false;
    status.textContent = "Не удалось нарисовать обзор";
  }
}

function dashOverviewDisarm() {
  if (dashOvTimer) {
    clearInterval(dashOvTimer);
    dashOvTimer = 0;
  }
}

function dashOverviewArm(theme) {
  dashOverviewDisarm();
  if (!dashOvAuto || !dashOvActive) {
    return;
  }
  dashOvTimer = setInterval(() => {
    if (dashOvActive) {
      dashOverviewLoad(theme);
    }
  }, 15000);
}

function dashOverviewFocusApp(id, install) {
  dashOvSelected = new Set(id ? [id] : []);
  if (typeof install === "string") {
    dashOvInstall = install;
    dashOvTouched = true;
  }
}

globalThis.dashOverviewFocusApp = dashOverviewFocusApp;

function dashOverviewOpen(theme) {
  dashOvActive = true;
  dashOvTheme = theme;
  dashOvCaptureBase();
  dashOverviewEnsure(theme);
  dashOverviewLoad(theme);
  dashOverviewArm(theme);
}

function dashOverviewPause() {
  dashOvActive = false;
  dashOvToken += 1;
  dashOverviewDisarm();
}

globalThis.dashOverviewPause = dashOverviewPause;

function dashOverviewReload(theme) {
  if (!dashOvActive) {
    dashOverviewOpen(theme);
    return;
  }
  dashOverviewLoad(theme);
  dashOverviewArm(theme);
}
