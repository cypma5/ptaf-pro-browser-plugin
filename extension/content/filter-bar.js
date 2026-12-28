const FILTER_BAR_ID = "ptaf-filter-bar";

const FILTER_GROUPS = [
  { id: "event", en: "Event", ru: "Событие" },
  { id: "request", en: "Request", ru: "Запрос" },
  { id: "response", en: "Response", ru: "Ответ" },
  { id: "client", en: "Client", ru: "Клиент" },
  { id: "app", en: "Application", ru: "Приложение" },
];

const SEVERITY_LABELS = {
  high: { en: "High", ru: "Высокий" },
  medium: { en: "Medium", ru: "Средний" },
  low: { en: "Low", ru: "Низкий" },
  none: { en: "None", ru: "Нет" },
};

const PHASE_LABELS = {
  on_request: { en: "On request", ru: "На запросе" },
  on_response: { en: "On response", ru: "На ответе" },
  on_transaction_complete: { en: "Transaction complete", ru: "Конец транзакции" },
  on_transaction_start: { en: "Transaction start", ru: "Начало транзакции" },
  on_websocket_downstream: { en: "WebSocket from server", ru: "WebSocket от сервера" },
  on_websocket_upstream: { en: "WebSocket to server", ru: "WebSocket к серверу" },
};

const FILTER_FIELDS = [
  { id: "event_severity", group: "event", en: "Severity", ru: "Уровень опасности", variable: "event_severity", valueStyle: "bare", defaultOp: "==", ops: ["==", "!=", "in"], options: ["high", "medium", "low", "none"], optionLabels: SEVERITY_LABELS },
  { id: "rule_id", group: "event", en: "Rule", ru: "Правило", variable: "rule_id", valueStyle: "token", defaultOp: "==", ops: ["==", "!=", "contains", "in"] },
  { id: "rule_phase", group: "event", en: "Phase", ru: "Фаза", variable: "rule_phase", valueStyle: "bare", defaultOp: "==", ops: ["==", "!=", "in"], options: Object.keys(PHASE_LABELS), optionLabels: PHASE_LABELS },
  { id: "matched_names", group: "event", en: "Matched name", ru: "Имя совпадения", variable: "matched_names", valueStyle: "quote", defaultOp: "==", ops: ["==", "!=", "contains"] },
  { id: "matched_values", group: "event", en: "Matched value", ru: "Значение совпадения", variable: "matched_values", valueStyle: "quote", defaultOp: "~=", ops: ["==", "~="], hint: true },
  { id: "transaction_id", group: "event", en: "Transaction", ru: "Транзакция", variable: "transaction_id", valueStyle: "token", defaultOp: "==", ops: ["==", "!="] },
  { id: "request_method", group: "request", en: "Method", ru: "Метод", variable: "REQUEST_METHOD", valueStyle: "quote", defaultOp: "==", ops: ["==", "!=", "in"], options: ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"] },
  { id: "request_uri", group: "request", en: "URI", ru: "URI", variable: "REQUEST_URI", valueStyle: "quote", defaultOp: "contains", ops: ["==", "!=", "contains", "~=", "in"] },
  { id: "request_path", group: "request", en: "Path", ru: "Путь", variable: "REQUEST_PATH", valueStyle: "quote", defaultOp: "contains", ops: ["==", "!=", "contains", "~="] },
  { id: "request_size", group: "request", en: "Request size", ru: "Размер запроса", variable: "REQUEST_SIZE", valueStyle: "number", defaultOp: ">=", ops: ["==", "!=", ">", "<", ">=", "<=", "between"] },
  { id: "request_get", group: "request", en: "GET parameter", ru: "GET-параметр", variable: "REQUEST_GET", kind: "map", valueStyle: "quote", defaultOp: "==", ops: ["==", "contains"] },
  { id: "request_post", group: "request", en: "POST parameter", ru: "POST-параметр", variable: "REQUEST_POST", kind: "map", valueStyle: "quote", defaultOp: "==", ops: ["==", "contains"] },
  { id: "request_headers", group: "request", en: "Request header", ru: "Заголовок запроса", variable: "REQUEST_HEADERS", kind: "map", valueStyle: "quote", defaultOp: "contains", ops: ["==", "contains"] },
  { id: "request_cookies", group: "request", en: "Cookie", ru: "Куки", variable: "REQUEST_COOKIES", kind: "map", valueStyle: "quote", defaultOp: "==", ops: ["==", "contains"] },
  { id: "raw_request", group: "request", en: "Raw request", ru: "Сырой запрос", variable: "raw_request", kind: "raw", valueStyle: "quote", defaultOp: "contains", ops: ["contains", "~="] },
  { id: "response_status_code", group: "response", en: "Status code", ru: "Код ответа", variable: "RESPONSE_STATUS_CODE", valueStyle: "number", defaultOp: "==", ops: ["==", "!=", ">", "<", ">=", "<=", "between", "in"] },
  { id: "response_size", group: "response", en: "Response size", ru: "Размер ответа", variable: "RESPONSE_SIZE", valueStyle: "number", defaultOp: ">=", ops: ["==", "!=", ">", "<", ">=", "<=", "between"] },
  { id: "response_headers", group: "response", en: "Response header", ru: "Заголовок ответа", variable: "RESPONSE_HEADERS", kind: "map", valueStyle: "quote", defaultOp: "==", ops: ["==", "contains"] },
  { id: "raw_response", group: "response", en: "Raw response", ru: "Сырой ответ", variable: "raw_response", kind: "raw", valueStyle: "quote", defaultOp: "contains", ops: ["contains", "~="] },
  { id: "client_ip", group: "client", en: "IP address", ru: "IP-адрес", variable: "CLIENT_IP", valueStyle: "ip", defaultOp: "==", ops: ["==", "in"] },
  { id: "client_country", group: "client", en: "Country", ru: "Страна", variable: "CLIENT_COUNTRY", valueStyle: "token", defaultOp: "==", ops: ["==", "!=", "in"] },
  { id: "client_username", group: "client", en: "Username", ru: "Логин", variable: "client_username", valueStyle: "quote", defaultOp: "==", ops: ["==", "!=", "contains", "exists"] },
  { id: "client_browser_name", group: "client", en: "Browser", ru: "Браузер", variable: "CLIENT_BROWSER_NAME", valueStyle: "quote", defaultOp: "==", ops: ["==", "!=", "contains", "in"] },
  { id: "client_browser_version", group: "client", en: "Browser version", ru: "Версия браузера", variable: "CLIENT_BROWSER_VERSION", valueStyle: "quote", defaultOp: "==", ops: ["==", "!=", "contains", "~="] },
  { id: "client_os_name", group: "client", en: "Operating system", ru: "ОС", variable: "CLIENT_OS_NAME", valueStyle: "quote", defaultOp: "==", ops: ["==", "!=", "contains"] },
  { id: "app_name", group: "app", en: "Web application", ru: "Веб-приложение", variable: "app_name", valueStyle: "quote", defaultOp: "==", ops: ["==", "!=", "contains", "in"] },
  { id: "app_id", group: "app", en: "Application id", ru: "Идентификатор приложения", variable: "app_id", valueStyle: "token", defaultOp: "==", ops: ["==", "!="] },
];

const OP_LABELS = {
  "==": { en: "equals", ru: "равно" },
  "=": { en: "equals, ignore case", ru: "равно без регистра" },
  "!=": { en: "does not equal", ru: "не равно" },
  ">": { en: "greater than", ru: "больше" },
  "<": { en: "less than", ru: "меньше" },
  ">=": { en: "at least", ru: "не меньше" },
  "<=": { en: "at most", ru: "не больше" },
  contains: { en: "contains", ru: "содержит" },
  "~=": { en: "regex", ru: "регулярное выражение" },
  in: { en: "any of", ru: "одно из" },
  between: { en: "between", ru: "диапазон" },
  exists: { en: "is set", ru: "задано" },
};

const COPY = {
  en: {
    filters: "Filters",
    search: "Search URI",
    reset: "Reset",
    add: "Add filter",
    apply: "Apply",
    cancel: "Cancel",
    and: "AND",
    or: "OR",
    not: "Exclude",
    notLine: "Exclude (Not) Condition",
    operator: "Operator",
    value: "Value",
    from: "From",
    to: "To",
    key: "Key",
    mode: "Where",
    named: "This key",
    anyKey: "Key name",
    anyValue: "Value",
    hex: "Binary h\"…\"",
    raw: "Expression",
    menuSearch: "Parameter",
    empty: "Enter a value",
    hint: "With a regex, add another condition, such as matched name or URI.",
    failed: "Could not apply the filter.",
    check: "Check",
    sample: "String to test",
    previous: "Previous match",
    nextMatch: "Next match",
    match: "Match",
    of: "of",
    text: "Text filter",
    graph: "Graphical filter",
    suggest: "From microanalysis",
    percent: "Percent",
    amount: "Count",
  },
  ru: {
    filters: "Фильтры",
    search: "Поиск по URI",
    reset: "Сбросить",
    add: "Добавить фильтр",
    apply: "Применить",
    cancel: "Отмена",
    and: "И",
    or: "ИЛИ",
    not: "Кроме",
    notLine: "Кроме (Not) Условие",
    operator: "Оператор",
    value: "Значение",
    from: "От",
    to: "До",
    key: "Ключ",
    mode: "Где",
    named: "Этот ключ",
    anyKey: "Имя ключа",
    anyValue: "Значение",
    hex: "Бинарные данные h\"…\"",
    raw: "Выражение",
    menuSearch: "Параметр",
    empty: "Укажите значение",
    hint: "Для регулярного выражения добавьте ещё условие, например имя совпадения или URI.",
    failed: "Не удалось применить фильтр.",
    check: "Проверка",
    sample: "Строка для проверки",
    previous: "Предыдущее совпадение",
    nextMatch: "Следующее совпадение",
    match: "Совпадение",
    of: "из",
    text: "Текстовый фильтр",
    graph: "Графический фильтр",
    suggest: "Из микроанализа",
    percent: "Процент",
    amount: "Количество",
  },
};

const SYMBOL_OPS = ["<>", "!=", "<=", ">=", "==", "~=", ">", "<", "="];

const MICRO_GROUP = {
  event_severity: ["event_severity"],
  rule_id: ["rule_id", "rule_name"],
  rule_phase: ["rule_phase"],
  request_method: ["request_method"],
  request_uri: ["request_uri"],
  response_status_code: ["response_status_code"],
  client_ip: ["client_ip"],
  client_country: ["client_country"],
  client_username: ["client_username"],
  client_browser_name: ["client_browser_name"],
  client_os_name: ["client_os_name"],
  app_name: ["app_name"],
  transaction_id: ["transaction_id"],
};

let filterBarFrame = 0;
let filterBarObserver = null;
let filterBarPressInside = false;
let filterBarStopped = false;
let filterBarEnabled = false;
let filterBarDebugEnabled = false;
let filterBarDebugSeen = 0;
const filterBarDebugLines = [];
let filterBarMode = "text";
let filterBarMonaco = null;
let filterBarRequire = null;
let filterBarTheme = null;
let filterBarModel = { join: "and", search: "", pipes: [], raw: "" };
let filterBarCompiled = undefined;
let filterBarStale = null;
let filterBarSuspend = false;
let filterBarDraft = null;
let filterBarAnchor = null;
let filterBarPipeSeq = 1;
let filterBarSearchTimer = 0;
let filterBarRange = null;
let filterBarInstall = "";
let filterBarRangeHooked = false;
let filterBarRangeWait = null;
let filterBarBridgeReady = null;
let filterBarSuggestSeq = 0;
const filterBarSuggestCache = new Map();
const filterBarRuleNames = new Map();
const filterBarRuleMiss = new Set();
let filterBarRuleLookup = null;

function filterBarAlive() {
  try {
    return Boolean(chrome.runtime && chrome.runtime.id);
  } catch (error) {
    return false;
  }
}

function unwatchFilterBar() {
  if (filterBarFrame) {
    cancelAnimationFrame(filterBarFrame);
    filterBarFrame = 0;
  }
  if (filterBarObserver) {
    filterBarObserver.disconnect();
    filterBarObserver = null;
  }
  clearTimeout(filterBarSearchTimer);
  document.removeEventListener("click", onFilterBarDocumentClick, true);
  document.removeEventListener("keydown", onFilterBarDocumentKey, true);
  window.removeEventListener("scroll", positionFilterBarPop, true);
  window.removeEventListener("resize", positionFilterBarPop);
  closeFilterPop();
  showNativeFilter();
  const host = document.getElementById(FILTER_BAR_ID);
  if (host) {
    host.remove();
  }
  filterBarTheme = null;
  filterBarCompiled = undefined;
}

function stopFilterBar() {
  if (filterBarStopped) {
    return;
  }
  filterBarStopped = true;
  filterBarEnabled = false;
  unwatchFilterBar();
}

function applyFilterBarSetting(enabled) {
  filterBarEnabled = Boolean(enabled);
  if (filterBarStopped || !filterBarAlive()) {
    return;
  }
  if (!filterBarEnabled) {
    unwatchFilterBar();
    return;
  }
  watchFilterBar();
}

function fieldById(id) {
  return FILTER_FIELDS.find((field) => field.id === id) || null;
}

function fieldTitle(field, language) {
  const label = field[language] || field.ru;
  return field.variable ? `${label} (${field.variable})` : label;
}

function switchDraftField(draft, nextId) {
  const next = fieldById(nextId);
  if (!next || next.id === draft.param) {
    return;
  }
  const previous = fieldById(draft.param);
  const items = pipeItems(draft);
  draft.param = next.id;
  if (!next.ops.includes(draft.op)) {
    draft.op = next.defaultOp;
  }
  if (next.kind !== "map") {
    draft.mapMode = "named";
    draft.mapKey = "";
  }
  if (next.kind !== "raw") {
    draft.hex = false;
  }
  if (next.options) {
    const allowed = new Set(next.options);
    draft.value = items.filter((item) => allowed.has(item));
  } else if (previous && previous.options) {
    draft.value = draft.op === "in" ? items : (items[0] || "");
  }
  draft.suggestions = null;
  draft.suggestionsRendered = false;
}

function filterBarLang() {
  const buttons = document.querySelectorAll("ptaf-events-filter button");
  for (const button of buttons) {
    const text = button.textContent.replace(/\s+/g, " ").trim();
    if (text === "Apply") {
      return "en";
    }
    if (text === "Применить") {
      return "ru";
    }
  }
  return "ru";
}

function filterBarText() {
  return COPY[filterBarLang()] || COPY.ru;
}

function quoteFilter(value) {
  return `"${String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

function formatScalar(field, value) {
  const text = String(value).trim();
  if (field.valueStyle === "number" || field.valueStyle === "bare" || field.valueStyle === "ip") {
    return text;
  }
  if (field.valueStyle === "token" && /^[A-Za-z0-9_.:/-]+$/.test(text)) {
    return text;
  }
  return quoteFilter(text);
}

function pipeItems(pipe) {
  if (Array.isArray(pipe.value)) {
    return pipe.value.map((item) => String(item).trim()).filter(Boolean);
  }
  const text = String(pipe.value == null ? "" : pipe.value).trim();
  if (!text) {
    return [];
  }
  if (pipe.op === "in" && text.includes(",")) {
    return text.split(",").map((item) => item.trim()).filter(Boolean);
  }
  return [text];
}

function targetOf(pipe, field) {
  if (field.kind !== "map") {
    return pipe.param;
  }
  if (pipe.mapMode === "key") {
    return `${pipe.param}.key`;
  }
  if (pipe.mapMode === "value") {
    return `${pipe.param}.value`;
  }
  const key = String(pipe.mapKey || "").trim().replace(/\\/g, "\\\\").replace(/"/g, '\\"').toLowerCase();
  return `${pipe.param}["${key}"]`;
}

function compilePipe(pipe) {
  const field = fieldById(pipe.param);
  if (!field) {
    return "";
  }
  if (field.kind === "map" && pipe.mapMode !== "key" && pipe.mapMode !== "value" && !String(pipe.mapKey || "").trim()) {
    return "";
  }
  const target = targetOf(pipe, field);
  if (pipe.op === "exists") {
    return pipe.not ? `not ${target} exists` : `${target} exists`;
  }
  if (pipe.op === "between") {
    const from = String(pipe.value).trim();
    const to = String(pipe.valueTo).trim();
    if (!/^-?\d+$/.test(from) || !/^-?\d+$/.test(to)) {
      return "";
    }
    const body = `${target} between ${from} and ${to}`;
    return pipe.not ? `not ${body}` : body;
  }
  const items = pipeItems(pipe);
  if (!items.length) {
    return "";
  }
  const many = items.length > 1;
  let body = "";
  let negate = Boolean(pipe.not);
  if (pipe.hex && pipe.op === "contains") {
    body = `${target} contains h"${items[0].replace(/"/g, '\\"')}"`;
  } else if (pipe.op === "in" || (many && (pipe.op === "==" || pipe.op === "!="))) {
    if (pipe.op === "!=") {
      negate = true;
    }
    body = field.valueStyle === "ip" && items.length === 1
      ? `${target} in ${items[0]}`
      : `${target} in [${items.map((item) => formatScalar(field, item)).join(", ")}]`;
  } else {
    const op = pipe.op === "~=" ? "regex" : pipe.op;
    body = `${target} ${op} ${formatScalar(field, items[0])}`;
  }
  return negate ? `not ${body}` : body;
}

const RULE_ID_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// В API 4.5.0, 4.5.1 и 4.5.2 пользовательский rule_id (UUID) нельзя класть в in.
// Системные идентификаторы в один in собираются. Когда исправят, поставить сюда версию,
// начиная с которой UUID тоже можно включать в in, например [4, 5, 3].
const RULE_ID_IN_FIXED = null;

function userRuleId(value) {
  return RULE_ID_UUID.test(String(value || "").trim());
}

function splitRuleIdPipe(pipe) {
  if (RULE_ID_IN_FIXED || !pipe || pipe.param !== "rule_id") {
    return [pipe];
  }
  if (pipe.op !== "in" && pipe.op !== "==" && pipe.op !== "!=") {
    return [pipe];
  }
  const items = pipeItems(pipe);
  const users = items.filter(userRuleId);
  const systems = items.filter((item) => !userRuleId(item));
  if (!users.length) {
    return [pipe];
  }
  const singleOp = pipe.op === "!=" ? "!=" : "==";
  const pipes = [];
  if (systems.length === 1) {
    pipes.push(Object.assign({}, pipe, {
      op: pipe.op === "in" ? "==" : pipe.op,
      value: systems[0],
    }));
  } else if (systems.length > 1) {
    pipes.push(Object.assign({}, pipe, {
      op: pipe.op === "!=" ? "!=" : "in",
      value: systems.slice(),
    }));
  }
  users.forEach((id) => {
    pipes.push({
      id: pipes.length ? nextPipeId() : pipe.id,
      param: "rule_id",
      not: Boolean(pipe.not),
      op: singleOp,
      value: id,
      valueTo: "",
      mapMode: pipe.mapMode || "named",
      mapKey: pipe.mapKey || "",
      hex: false,
    });
  });
  if (pipes.length && !pipes.some((item) => item.id === pipe.id)) {
    pipes[0].id = pipe.id;
  }
  if (pipes.length > 1) {
    const group = pipe.ruleGroup || pipe.id;
    pipes.forEach((item) => {
      item.ruleGroup = group;
    });
  }
  return pipes.length ? pipes : [pipe];
}

function compileClauses(source) {
  const texts = [];
  const pending = [];
  let group = null;
  const flush = () => {
    if (!pending.length) {
      return;
    }
    texts.push(pending.length === 1 ? pending[0] : `(${pending.join(" or ")})`);
    pending.length = 0;
    group = null;
  };
  (source.pipes || []).forEach((pipe) => {
    splitRuleIdPipe(pipe).forEach((item) => {
      const text = compilePipe(item);
      if (!text) {
        return;
      }
      const alternative = source.join !== "or" && item.ruleGroup && item.param === "rule_id" && !item.not && item.op !== "!=";
      if (!alternative) {
        flush();
        texts.push(text);
        return;
      }
      if (group && group !== item.ruleGroup) {
        flush();
      }
      group = item.ruleGroup;
      pending.push(text);
    });
  });
  flush();
  return texts;
}

function compileModel(model) {
  const source = model || { join: "and", search: "", pipes: [], raw: "" };
  const pipes = compileClauses(source);
  let clause = "";
  if (pipes.length === 1) {
    clause = pipes[0];
  } else if (pipes.length > 1) {
    const joined = pipes.join(source.join === "or" ? " or " : " and ");
    clause = source.join === "or" ? `(${joined})` : joined;
  }
  const search = String(source.search || "").trim();
  const parts = [];
  if (source.raw) {
    parts.push(`(${source.raw})`);
  }
  if (search) {
    parts.push(`request_uri contains ${quoteFilter(search)}`);
  }
  if (clause) {
    parts.push(source.join === "or" && pipes.length > 1 && parts.length === 0 ? pipes.join(" or ") : clause);
  }
  return parts.join(" and ");
}

function readStringToken(source, start) {
  let value = "";
  let index = start + 1;
  while (index < source.length) {
    if (source[index] === "\\") {
      value += source[index + 1] || "";
      index += 2;
      continue;
    }
    if (source[index] === '"') {
      return { value, next: index + 1 };
    }
    value += source[index];
    index += 1;
  }
  throw new Error("unterminated string");
}

function tokenizeFilter(source) {
  const tokens = [];
  let index = 0;
  while (index < source.length) {
    const char = source[index];
    if (/\s/.test(char)) {
      index += 1;
      continue;
    }
    if ("()[],".includes(char)) {
      const type = { "(": "(", ")": ")", "[": "lbracket", "]": "rbracket", ",": "comma" }[char];
      tokens.push({ type });
      index += 1;
      continue;
    }
    if ((char === "h" || char === "H") && source[index + 1] === '"') {
      const read = readStringToken(source, index + 1);
      tokens.push({ type: "string", value: read.value, hex: true });
      index = read.next;
      continue;
    }
    if (char === '"') {
      const read = readStringToken(source, index);
      tokens.push({ type: "string", value: read.value, hex: false });
      index = read.next;
      continue;
    }
    const op = SYMBOL_OPS.find((item) => source.startsWith(item, index));
    if (op) {
      tokens.push({ type: "op", value: op });
      index += op.length;
      continue;
    }
    let end = index + 1;
    while (end < source.length && !/\s/.test(source[end]) && !"()[],\"".includes(source[end]) && !SYMBOL_OPS.some((item) => source.startsWith(item, end))) {
      end += 1;
    }
    tokens.push({ type: "word", value: source.slice(index, end) });
    index = end;
  }
  return tokens;
}

function markBetween(tokens) {
  tokens.forEach((token, index) => {
    if (token.type !== "word" || token.value !== "between") {
      return;
    }
    let depth = 0;
    for (let cursor = index + 1; cursor < tokens.length; cursor += 1) {
      const next = tokens[cursor];
      if (next.type === "(" || next.type === "lbracket") {
        depth += 1;
      } else if (next.type === ")" || next.type === "rbracket") {
        depth -= 1;
      } else if (depth === 0 && next.type === "word" && next.value === "and") {
        next.between = true;
        break;
      }
    }
  });
}

function matchParen(tokens, open, end) {
  let depth = 0;
  for (let index = open; index < end; index += 1) {
    if (tokens[index].type === "(") {
      depth += 1;
    } else if (tokens[index].type === ")") {
      depth -= 1;
      if (depth === 0) {
        return index;
      }
    }
  }
  return -1;
}

function readList(tokens, start, end) {
  if (start >= end) {
    return null;
  }
  if (tokens[start].type !== "lbracket") {
    if (tokens[start].type === "string" || tokens[start].type === "word") {
      return { values: [tokens[start].value], next: start + 1 };
    }
    return null;
  }
  const values = [];
  let index = start + 1;
  while (index < end && tokens[index].type !== "rbracket") {
    if (tokens[index].type === "comma") {
      index += 1;
      continue;
    }
    if (tokens[index].type !== "string" && tokens[index].type !== "word") {
      return null;
    }
    values.push(tokens[index].value);
    index += 1;
  }
  if (index >= end || tokens[index].type !== "rbracket") {
    return null;
  }
  return { values, next: index + 1 };
}

function nextPipeId() {
  filterBarPipeSeq += 1;
  return `p${filterBarPipeSeq}`;
}

function parseCondition(tokens, start, end) {
  if (start >= end) {
    return null;
  }
  if (tokens[start].type === "(") {
    const close = matchParen(tokens, start, end);
    if (close !== end - 1) {
      return null;
    }
    const inner = parseJoin(tokens, start + 1, close);
    if (!inner) {
      return null;
    }
    if (inner.conditions.length === 1 && inner.conditions[0].pipe) {
      return inner.conditions[0];
    }
    const pipes = [];
    for (const condition of inner.conditions) {
      if (!condition.pipe) {
        return null;
      }
      pipes.push(condition.pipe);
    }
    return { group: { join: inner.join, pipes } };
  }
  let index = start;
  let not = false;
  if (tokens[index].type === "word" && tokens[index].value === "not") {
    not = true;
    index += 1;
  }
  if (index >= end || tokens[index].type !== "word") {
    return null;
  }
  let param = tokens[index].value;
  let mapMode = "";
  let mapKey = "";
  if (param.endsWith(".key")) {
    mapMode = "key";
    param = param.slice(0, -4);
  } else if (param.endsWith(".value")) {
    mapMode = "value";
    param = param.slice(0, -6);
  }
  index += 1;
  if (index < end && tokens[index].type === "lbracket") {
    if (mapMode || index + 2 >= end || tokens[index + 1].type !== "string" || tokens[index + 2].type !== "rbracket") {
      return null;
    }
    mapMode = "named";
    mapKey = tokens[index + 1].value;
    index += 3;
  }
  const field = fieldById(param);
  if (!field || (mapMode && field.kind !== "map") || (!mapMode && field.kind === "map")) {
    return null;
  }
  if (index >= end) {
    return null;
  }
  const mark = tokens[index];
  let op = "";
  let value = "";
  let valueTo = "";
  let hex = false;
  if (mark.type === "word" && mark.value === "exists") {
    op = "exists";
    index += 1;
  } else if (mark.type === "word" && mark.value === "between") {
    op = "between";
    if (index + 3 >= end || tokens[index + 2].type !== "word" || tokens[index + 2].value !== "and") {
      return null;
    }
    if (!["string", "word"].includes(tokens[index + 1].type) || !["string", "word"].includes(tokens[index + 3].type)) {
      return null;
    }
    value = tokens[index + 1].value;
    valueTo = tokens[index + 3].value;
    index += 4;
  } else if (mark.type === "word" && mark.value === "in") {
    op = "in";
    const list = readList(tokens, index + 1, end);
    if (!list) {
      return null;
    }
    value = list.values;
    index = list.next;
  } else if (mark.type === "word" && (mark.value === "contains" || mark.value === "regex")) {
    op = mark.value === "regex" ? "~=" : "contains";
    if (index + 1 >= end || !["string", "word"].includes(tokens[index + 1].type)) {
      return null;
    }
    value = tokens[index + 1].value;
    hex = Boolean(tokens[index + 1].hex);
    index += 2;
  } else if (mark.type === "op") {
    op = mark.value === "<>" ? "!=" : mark.value;
    if (index + 1 >= end || !["string", "word"].includes(tokens[index + 1].type)) {
      return null;
    }
    value = tokens[index + 1].value;
    index += 2;
  } else {
    return null;
  }
  if (index !== end || (hex && op !== "contains")) {
    return null;
  }
  if (field.options && !Array.isArray(value)) {
    value = [value];
  }
  return {
    pipe: {
      id: nextPipeId(),
      param,
      not,
      op,
      value,
      valueTo,
      mapMode: mapMode || (field.kind === "map" ? "named" : ""),
      mapKey,
      hex,
    },
  };
}

function parseJoin(tokens, start, end) {
  const parts = [];
  let join = "";
  let depth = 0;
  let from = start;
  for (let index = start; index < end; index += 1) {
    const token = tokens[index];
    if (token.type === "(" || token.type === "lbracket") {
      depth += 1;
    } else if (token.type === ")" || token.type === "rbracket") {
      depth -= 1;
      if (depth < 0) {
        return null;
      }
    } else if (depth === 0 && token.type === "word" && (token.value === "and" || token.value === "or") && !token.between) {
      if (join && join !== token.value) {
        return null;
      }
      join = token.value;
      parts.push([from, index]);
      from = index + 1;
    }
  }
  if (depth !== 0) {
    return null;
  }
  parts.push([from, end]);
  const conditions = parts.map(([partStart, partEnd]) => parseCondition(tokens, partStart, partEnd));
  if (conditions.some((condition) => !condition)) {
    return null;
  }
  return { join: join || "and", conditions };
}

function modelFromParsed(source, parsed) {
  const empty = { join: "and", search: "", pipes: [], raw: source };
  if (!parsed) {
    return empty;
  }
  if (parsed.join === "or") {
    if (parsed.conditions.every((condition) => condition.pipe)) {
      return { join: "or", search: "", pipes: parsed.conditions.map((condition) => condition.pipe), raw: "" };
    }
    return empty;
  }
  let search = "";
  const pipes = [];
  let join = "and";
  let grouped = false;
  for (const condition of parsed.conditions) {
    const pipe = condition.pipe;
    if (pipe && pipe.param === "request_uri" && pipe.op === "contains" && !pipe.not && !pipe.hex && !search) {
      search = Array.isArray(pipe.value) ? pipe.value[0] : pipe.value;
      continue;
    }
    if (condition.group) {
      if (pipes.length || grouped) {
        return empty;
      }
      grouped = true;
      join = condition.group.join;
      pipes.push(...condition.group.pipes);
      continue;
    }
    if (pipe) {
      pipes.push(pipe);
      continue;
    }
    return empty;
  }
  return { join, search, pipes, raw: "" };
}

function parseModel(text) {
  const source = String(text || "").replace(/\u00a0/g, " ").trim();
  if (!source) {
    return { join: "and", search: "", pipes: [], raw: "" };
  }
  try {
    const tokens = tokenizeFilter(source);
    markBetween(tokens);
    return modelFromParsed(source, parseJoin(tokens, 0, tokens.length));
  } catch (error) {
    return { join: "and", search: "", pipes: [], raw: source };
  }
}

function filterBarClip(value) {
  const text = value == null ? "" : String(value);
  return text.length > 180 ? text.slice(0, 180) + "…" : text;
}

function filterBarVersion() {
  try {
    const version = chrome.runtime.getManifest().version;
    if (document.documentElement && version) {
      document.documentElement.dataset.ptafFilterBuild = version;
    }
    return version || "";
  } catch (error) {
    return "";
  }
}

function ensureFilterDebugPanel() {
  if (!filterBarTheme) {
    return null;
  }
  let panel = filterBarTheme.querySelector(".ptaf-fb-debug");
  if (panel) {
    return panel;
  }
  panel = filterBarNode("div", "ptaf-fb-debug is-collapsed");
  const head = filterBarNode("div", "ptaf-fb-debug-head");
  const toggle = filterBarNode("button", "ptaf-fb-debug-toggle");
  toggle.type = "button";
  toggle.textContent = "Лог";
  toggle.setAttribute("aria-expanded", "false");
  const count = filterBarNode("span", "ptaf-fb-debug-count", "0");
  count.hidden = true;
  toggle.append(count);
  toggle.addEventListener("click", () => {
    const open = panel.classList.toggle("is-open");
    panel.classList.toggle("is-collapsed", !open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      filterBarDebugSeen = filterBarDebugLines.length;
      count.hidden = true;
      count.textContent = "0";
      const body = panel.querySelector(".ptaf-fb-debug-log");
      if (body) {
        body.scrollTop = body.scrollHeight;
      }
    }
  });
  const clear = filterBarNode("button", "ptaf-fb-debug-clear");
  clear.type = "button";
  clear.textContent = "Очистить";
  clear.addEventListener("click", () => {
    filterBarDebugLines.length = 0;
    filterBarDebugSeen = 0;
    syncFilterDebugPanel();
  });
  const hide = filterBarNode("button", "ptaf-fb-debug-hide");
  hide.type = "button";
  hide.textContent = "Скрыть";
  hide.addEventListener("click", () => {
    panel.classList.remove("is-open");
    panel.classList.add("is-collapsed");
    toggle.setAttribute("aria-expanded", "false");
  });
  const actions = filterBarNode("div", "ptaf-fb-debug-actions");
  actions.append(toggle, hide, clear);
  const version = filterBarVersion();
  head.append(filterBarNode("span", "ptaf-fb-debug-title", version ? `Отладка фильтра ${version}` : "Отладка фильтра"), actions);
  panel.append(head, filterBarNode("pre", "ptaf-fb-debug-log"));
  filterBarTheme.append(panel);
  return panel;
}

function syncFilterDebugPanel() {
  if (!filterBarTheme) {
    return;
  }
  if (!filterBarDebugEnabled) {
    const current = filterBarTheme.querySelector(".ptaf-fb-debug");
    if (current) {
      current.remove();
    }
    return;
  }
  const panel = ensureFilterDebugPanel();
  const log = panel.querySelector(".ptaf-fb-debug-log");
  log.textContent = filterBarDebugLines.length ? filterBarDebugLines.join("\n") + "\n" : "";
  log.scrollTop = log.scrollHeight;
  const count = panel.querySelector(".ptaf-fb-debug-count");
  const fresh = Math.max(0, filterBarDebugLines.length - filterBarDebugSeen);
  count.textContent = String(fresh);
  count.hidden = !panel.classList.contains("is-collapsed") || fresh === 0;
}

function filterBarDebug(message) {
  const now = new Date();
  const stamp = String(now.getMinutes()).padStart(2, "0") + ":"
    + String(now.getSeconds()).padStart(2, "0") + "."
    + String(now.getMilliseconds()).padStart(3, "0");
  filterBarDebugLines.push(stamp + "  " + message);
  if (filterBarDebugLines.length > 200) {
    const dropped = filterBarDebugLines.length - 200;
    filterBarDebugLines.splice(0, dropped);
    filterBarDebugSeen = Math.max(0, filterBarDebugSeen - dropped);
  }
  syncFilterDebugPanel();
}

function applyFilterBarDebug(enabled) {
  filterBarDebugEnabled = Boolean(enabled);
  syncFilterDebugPanel();
}

function filterBarNode(tag, className, text) {
  const node = document.createElement(tag);
  if (className) {
    node.className = className;
  }
  if (text != null) {
    node.textContent = text;
  }
  return node;
}

function filterBarIcon(kind) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("width", "16");
  svg.setAttribute("height", "16");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", "ptaf-fb-icon");
  const path = document.createElementNS(ns, "path");
  if (kind === "filter") {
    path.setAttribute("fill", "currentColor");
    path.setAttribute("d", "M2 2.5h12l-4.4 5.1V13l-3.2 1.2V7.6L2 2.5z");
  } else {
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "1.5");
    path.setAttribute("stroke-linecap", "round");
    const lines = {
      chevron: "M4 6.2 8 10l4-3.8",
      plus: "M8 3.2v9.6M3.2 8h9.6",
      x: "M4.2 4.2 11.8 11.8M11.8 4.2 4.2 11.8",
    };
    path.setAttribute("d", lines[kind] || lines.plus);
  }
  svg.append(path);
  return svg;
}

function filterBarInputHost() {
  if (typeof ptafFilterInputHost === "function") {
    return ptafFilterInputHost();
  }
  return document.querySelector("ptaf-filter-input")
    || document.querySelector("ptaf-events-filter ptaf-monaco-editor")
    || document.querySelector("ptaf-events-filter");
}

function filterBarMonacoNode() {
  if (typeof ptafFilterMonacoNode === "function") {
    return ptafFilterMonacoNode();
  }
  return document.querySelector("ptaf-filter-input .monaco-editor")
    || document.querySelector("ptaf-events-filter .monaco-editor");
}

function filterBarViewLines() {
  if (typeof ptafFilterViewLines === "function") {
    return ptafFilterViewLines();
  }
  return document.querySelector("ptaf-filter-input .view-lines")
    || document.querySelector("ptaf-events-filter .view-lines");
}

function clickNativeFilterApply() {
  const host = document.querySelector("ptaf-events-filter");
  if (!host) {
    return false;
  }
  const named = host.querySelector("ptaf-button.filter-apply button, button.filter-apply");
  const button = named || [...host.querySelectorAll("button")].find((item) => /^(Apply|Применить)$/i.test((item.textContent || "").trim()));
  if (!button) {
    return false;
  }
  button.disabled = false;
  button.click();
  return true;
}

function editorHandler(eventName) {
  const input = filterBarInputHost();
  const tasks = input && input[`__zone_symbol__${eventName}false`];
  const task = tasks && tasks[0];
  if (!task || typeof task.callback !== "function") {
    return null;
  }
  const unwrapped = task.callback("__ngUnwrap__");
  if (typeof unwrapped !== "function") {
    return null;
  }
  const handler = unwrapped(Function);
  return typeof handler === "function" ? handler : null;
}

function filterBarMonacoApi() {
  if (filterBarMonaco) {
    return filterBarMonaco;
  }
  const chunk = window.webpackChunkwaf_ui_ng;
  if (!filterBarRequire && chunk && typeof chunk.push === "function") {
    try {
      chunk.push([["ptaf-fb-monaco"], {}, (req) => {
        filterBarRequire = req;
      }]);
    } catch (error) {
      filterBarRequire = null;
    }
  }
  const req = filterBarRequire;
  if (!req) {
    return null;
  }
  const seen = new Set();
  const consider = (exp) => {
    if (exp && exp.editor && typeof exp.editor.getEditors === "function") {
      filterBarMonaco = exp.editor;
      return true;
    }
    return false;
  };
  const cache = req.c || {};
  for (const id of Object.keys(cache)) {
    seen.add(id);
    if (consider(cache[id] && cache[id].exports)) {
      return filterBarMonaco;
    }
  }
  const factories = req.m || {};
  for (const id of Object.keys(factories)) {
    if (seen.has(id) || typeof factories[id] !== "function") {
      continue;
    }
    let source = "";
    try {
      source = Function.prototype.toString.call(factories[id]);
    } catch (error) {
      continue;
    }
    if (source.length > 80000 || !source.includes("getEditors")) {
      continue;
    }
    try {
      if (consider(req(id))) {
        return filterBarMonaco;
      }
    } catch (error) {
      /* the module is not the editor API */
    }
  }
  return null;
}

function filterEditor() {
  const api = filterBarMonacoApi();
  const node = filterBarMonacoNode();
  if (!api || !node || typeof api.getEditors !== "function") {
    return null;
  }
  return api.getEditors().find((editor) => editor.getDomNode && editor.getDomNode() === node) || null;
}

function pageFilterCommand(op, text) {
  const root = document.documentElement;
  if (!root) {
    return null;
  }
  root.removeAttribute("data-ptaf-filter-result");
  root.setAttribute("data-ptaf-filter-op", op);
  if (op === "write") {
    root.setAttribute("data-ptaf-filter-text", text);
  }
  root.dispatchEvent(new Event("ptaf-filter-command"));
  const result = root.getAttribute("data-ptaf-filter-result");
  const value = root.getAttribute("data-ptaf-filter-text") || "";
  const debug = root.getAttribute("data-ptaf-filter-debug") || "";
  root.removeAttribute("data-ptaf-filter-op");
  root.removeAttribute("data-ptaf-filter-result");
  root.removeAttribute("data-ptaf-filter-debug");
  if (op !== "write") {
    root.removeAttribute("data-ptaf-filter-text");
  }
  if (result == null) {
    return debug ? { ok: false, text: value, debug } : null;
  }
  return { ok: result === "1", text: value, debug };
}

function readEditorText() {
  const page = pageFilterCommand("read");
  if (page && page.ok) {
    return page.text;
  }
  const editor = filterEditor();
  if (editor && typeof editor.getValue === "function") {
    return editor.getValue().replace(/\u00a0/g, " ").replace(/\s*\n\s*/g, " ").trim();
  }
  const lines = filterBarViewLines();
  if (!lines) {
    return "";
  }
  return lines.innerText.replace(/\u00a0/g, " ").replace(/\s*\n\s*/g, " ").trim();
}

function writeFilter(text) {
  const page = pageFilterCommand("write", text);
  if (page && page.debug) {
    filterBarDebug("страница: " + page.debug);
  } else if (!page) {
    filterBarDebug("страница не ответила: скрипт фильтра не загружен");
  }
  if (page && page.ok) {
    return true;
  }
  const apply = editorHandler("apply");
  const clear = editorHandler("clear");
  const change = editorHandler("filterChange");
  const editor = filterEditor();
  let wrote = false;
  if (change) {
    try {
      change(text);
      wrote = true;
    } catch (error) {
      /* the editor value below still carries the text */
    }
  }
  if (editor && typeof editor.setValue === "function") {
    try {
      if (editor.getValue() !== text) {
        editor.setValue(text);
      }
      wrote = true;
    } catch (error) {
      /* a hidden editor can reject a direct edit */
    }
  }
  if (text === "" && clear) {
    try {
      clear();
    } catch (error) {
      /* clearing focuses the editor, which is hidden in graphical mode */
    }
  }
  if (apply) {
    try {
      apply();
      wrote = true;
    } catch (error) {
      return wrote;
    }
  }
  if (!apply && clickNativeFilterApply()) {
    wrote = true;
  }
  return wrote;
}

function showNativeFilter() {
  const filter = document.querySelector("ptaf-events-filter");
  if (!filter || filter.dataset.ptafFilterHidden !== "1") {
    return;
  }
  filter.style.removeProperty("display");
  delete filter.dataset.ptafFilterHidden;
  const editor = filterEditor();
  if (editor && typeof editor.layout === "function") {
    editor.layout();
  }
}

function hideNativeFilter() {
  const filter = document.querySelector("ptaf-events-filter");
  if (!filter) {
    return;
  }
  filter.dataset.ptafFilterHidden = "1";
  filter.style.setProperty("display", "none", "important");
}

function syncNativeFilter() {
  if (filterBarEnabled && filterBarMode === "graph") {
    hideNativeFilter();
    return;
  }
  showNativeFilter();
}

function applyFilterBarMode(mode) {
  filterBarMode = mode === "graph" ? "graph" : "text";
  if (filterBarTheme) {
    const bar = filterBarTheme.querySelector(".ptaf-fb");
    if (bar) {
      bar.hidden = filterBarMode !== "graph";
    }
    if (filterBarMode !== "graph") {
      closeFilterPop();
    }
  }
  syncNativeFilter();
  filterBarStale = null;
  if (filterBarMode === "graph") {
    syncFilterBarFromEditor();
  }
  renderFilterBar();
}

function optionLabel(field, value, language) {
  const labels = field.optionLabels && field.optionLabels[value];
  if (labels) {
    return labels[language] || labels.ru || value;
  }
  return value;
}

function chipParts(pipe, language) {
  const copy = COPY[language];
  const field = fieldById(pipe.param);
  const name = field ? fieldTitle(field, language) : pipe.param;
  if (pipe.op === "exists") {
    return { name, op: pipe.not ? copy.not : "", value: OP_LABELS.exists[language] };
  }
  if (pipe.op === "between") {
    return { name, op: pipe.not ? copy.not : "–", value: `${pipe.value} – ${pipe.valueTo}` };
  }
  const items = pipeItems(pipe);
  const shown = items.map((item) => {
    if (field && field.id === "rule_id") {
      return ruleLabel(item);
    }
    return field && field.options ? optionLabel(field, item, language) : item;
  }).join(", ");
  let prefix = "";
  if (field && field.kind === "map") {
    if (pipe.mapMode === "key") {
      prefix = `${copy.anyKey} `;
    } else if (pipe.mapMode === "value") {
      prefix = `${copy.anyValue} `;
    } else if (pipe.mapKey) {
      prefix = `${pipe.mapKey} `;
    }
  }
  const mark = pipe.op === "!=" || (pipe.not && pipe.op === "in") ? "≠" : (pipe.op === "~=" ? "regex" : (OP_LABELS[pipe.op] ? pipe.op : ""));
  const op = pipe.not && pipe.op !== "!=" && pipe.op !== "in" ? copy.not : mark;
  return { name, op, value: `${prefix}${shown}`.trim(), title: field && field.id === "rule_id" ? items.join(", ") : "" };
}

function stopFilterRegex(pop) {
  if (pop && typeof pop.ptafReStop === "function") {
    pop.ptafReStop();
    pop.ptafReStop = null;
  }
}

function closeFilterPop() {
  filterBarDraft = null;
  filterBarAnchor = null;
  if (!filterBarTheme) {
    return;
  }
  const pop = filterBarTheme.querySelector(".ptaf-fb-pop");
  if (pop) {
    pop.hidden = true;
    stopFilterRegex(pop);
    pop.classList.remove("has-regex");
    pop.replaceChildren();
  }
  const menu = filterBarTheme.querySelector(".ptaf-fb-menu");
  const add = filterBarTheme.querySelector(".ptaf-fb-add");
  if (menu) {
    menu.setAttribute("aria-expanded", "false");
  }
  if (add) {
    add.setAttribute("aria-expanded", "false");
  }
}

function positionFilterBarPop() {
  if (!filterBarTheme || !filterBarAnchor || !filterBarAnchor.isConnected) {
    return;
  }
  const pop = filterBarTheme.querySelector(".ptaf-fb-pop");
  if (!pop || pop.hidden) {
    return;
  }
  const rect = filterBarAnchor.getBoundingClientRect();
  pop.classList.remove("is-fit");
  pop.style.height = "auto";
  pop.style.maxHeight = `${Math.max(240, window.innerHeight - 16)}px`;
  const spaceBelow = window.innerHeight - rect.bottom - 12;
  const spaceAbove = rect.top - 12;
  const available = Math.max(spaceBelow, spaceAbove, 280);
  if (pop.scrollHeight > available) {
    pop.classList.add("is-fit");
    pop.style.height = `${Math.max(280, Math.min(available, window.innerHeight - 16))}px`;
  }
  const width = pop.offsetWidth;
  const height = pop.offsetHeight;
  const top = spaceBelow >= height + 8 || spaceBelow >= spaceAbove ? Math.min(rect.bottom + 4, window.innerHeight - height - 8) : Math.max(8, rect.top - height - 4);
  const left = Math.min(Math.max(8, rect.left), Math.max(8, window.innerWidth - width - 8));
  pop.style.top = `${Math.max(8, top)}px`;
  pop.style.left = `${left}px`;
}

function openFilterPop(anchor) {
  const pop = filterBarTheme.querySelector(".ptaf-fb-pop");
  pop.hidden = false;
  filterBarAnchor = anchor;
  positionFilterBarPop();
}

function draftError(draft, field) {
  if (field.kind === "map" && draft.mapMode !== "key" && draft.mapMode !== "value" && !String(draft.mapKey || "").trim()) {
    return true;
  }
  if (draft.op === "exists") {
    return false;
  }
  if (draft.op === "between") {
    return !/^-?\d+$/.test(String(draft.value).trim()) || !/^-?\d+$/.test(String(draft.valueTo).trim());
  }
  if (field.valueStyle === "number" && draft.op !== "in") {
    return !/^-?\d+$/.test(String(Array.isArray(draft.value) ? draft.value[0] : draft.value).trim());
  }
  return pipeItems(draft).length === 0;
}

function eventsApiPath(path) {
  const clean = String(path || "").replace(/^\//, "");
  if (!filterBarInstall || clean.indexOf("threats/events/") !== 0) {
    return `/${clean}`;
  }
  return `/installation/${filterBarInstall}/proxy/${encodeURIComponent(clean)}`;
}

function rememberFilterInstall(id) {
  const next = String(id || "").trim();
  if (next === filterBarInstall) {
    return;
  }
  filterBarInstall = next;
  filterBarSuggestCache.clear();
  filterBarRuleMiss.clear();
  filterBarDebug(next ? `инсталляция ${next}` : "инсталляция: текущее пространство");
  refreshOpenSuggestions();
}

function askFilterInstall() {
  const root = document.documentElement;
  if (!root || root.dataset.ptafFilterPage !== "1") {
    return;
  }
  root.setAttribute("data-ptaf-filter-op", "install");
  root.dispatchEvent(new Event("ptaf-filter-command"));
}

function onFilterRangeMessage(event) {
  const data = event.data;
  if (!data || data.source !== "ptaf-filter-bar") {
    return;
  }
  if (data.debug) {
    filterBarDebug(String(data.debug));
  }
  if (Object.prototype.hasOwnProperty.call(data, "installation")) {
    rememberFilterInstall(data.installation);
  }
  if (!data.timerange || data.timerange.start == null) {
    return;
  }
  const start = Number(data.timerange.start);
  if (!Number.isFinite(start)) {
    return;
  }
  const next = { start };
  if (data.timerange.end != null && Number.isFinite(Number(data.timerange.end))) {
    next.end = Number(data.timerange.end);
  }
  const prev = filterBarRange;
  if (prev && prev.start === next.start && prev.end === next.end) {
    return;
  }
  filterBarRange = next;
  filterBarSuggestCache.clear();
  refreshOpenSuggestions();
}

function refreshOpenSuggestions() {
  if (!filterBarDraft || !filterBarAnchor || !filterBarTheme) {
    return;
  }
  const slot = filterBarTheme.querySelector(".ptaf-fb-suggest");
  const field = fieldById(filterBarDraft.param);
  if (!slot || !slot.isConnected || !field) {
    return;
  }
  const seq = ++filterBarSuggestSeq;
  loadSuggestions(field).then((items) => {
    if (seq !== filterBarSuggestSeq || !slot.isConnected || !filterBarDraft) {
      return;
    }
    filterBarDraft.suggestions = items;
    renderSuggestions(filterBarAnchor, field, filterBarDraft, items);
  }).catch(() => {
    /* the typed value still applies */
  });
}

function installFilterRangeBridge() {
  if (typeof isPtafUi !== "function" || !isPtafUi()) {
    return Promise.resolve();
  }
  if (filterBarBridgeReady) {
    return filterBarBridgeReady;
  }
  filterBarRangeHooked = true;
  window.addEventListener("message", onFilterRangeMessage);
  askFilterInstall();
  filterBarVersion();
  if (document.documentElement && document.documentElement.dataset.ptafFilterPage === "1") {
    filterBarBridgeReady = Promise.resolve();
    return filterBarBridgeReady;
  }
  filterBarBridgeReady = new Promise((resolve) => {
    try {
      const script = document.createElement("script");
      script.src = chrome.runtime.getURL("content/filter-bar-page.js");
      script.onload = () => {
        script.remove();
        askFilterInstall();
        resolve();
      };
      script.onerror = () => {
        filterBarDebug("тег скрипта фильтра заблокирован, нужна перезагрузка вкладки");
        resolve();
      };
      (document.documentElement || document.head).append(script);
    } catch (error) {
      filterBarDebug("скрипт фильтра не встроился");
      resolve();
    }
  });
  return filterBarBridgeReady;
}

function productRefreshButton() {
  const root = document.querySelector("ptaf-events");
  if (!root) {
    return null;
  }
  return [...root.querySelectorAll("button")].find((button) => {
    const text = button.textContent.replace(/\s+/g, " ").trim();
    return text === "Refresh" || text === "Обновить";
  }) || null;
}

function requestProductRefresh() {
  const button = productRefreshButton();
  const tasks = button && button.__zone_symbol__clickfalse;
  const task = tasks && tasks[0];
  if (!task || typeof task.callback !== "function") {
    return false;
  }
  const unwrapped = task.callback("__ngUnwrap__");
  if (typeof unwrapped !== "function") {
    return false;
  }
  const handler = unwrapped(Function);
  if (typeof handler !== "function") {
    return false;
  }
  handler();
  return true;
}

const RANGE_PRESETS = {
  last_5_minutes: 5 * 60,
  last_10_minutes: 10 * 60,
  last_15_minutes: 15 * 60,
  last_30_minutes: 30 * 60,
  last_hour: 60 * 60,
  last_6_hours: 6 * 60 * 60,
  last_12_hours: 12 * 60 * 60,
  last_day: 24 * 60 * 60,
  last_week: 7 * 24 * 60 * 60,
};

function presetRange() {
  let preset = "";
  try {
    const stored = JSON.parse(sessionStorage.getItem("PTAF__ATTACKS") || "{}");
    const data = stored && stored.data ? stored.data : {};
    const model = data.filterByTimeModel;
    const index = Number(data.currentFilterIndex);
    if (Array.isArray(model) && Number.isFinite(index)) {
      preset = model[index] || "";
    }
  } catch (error) {
    preset = "";
  }
  if (!preset || preset === "range") {
    return null;
  }
  if (preset === "all_time") {
    return { start: 0 };
  }
  if (preset === "last_month") {
    const date = new Date();
    date.setMonth(date.getMonth() - 1);
    return { start: date.getTime() / 1000 };
  }
  const seconds = RANGE_PRESETS[preset];
  if (!seconds) {
    return null;
  }
  return { start: Date.now() / 1000 - seconds };
}

function watchFilterRange() {
  if (filterBarRange) {
    return Promise.resolve(filterBarRange);
  }
  if (filterBarRangeWait) {
    return filterBarRangeWait;
  }
  filterBarRangeWait = (async () => {
    await installFilterRangeBridge();
    if (!filterBarRange) {
      requestProductRefresh();
    }
    const started = Date.now();
    while (!filterBarRange && Date.now() - started < 3000) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    filterBarRangeWait = null;
    return filterBarRange || null;
  })();
  return filterBarRangeWait;
}

function ensureFilterRange() {
  if (filterBarRange) {
    return Promise.resolve(filterBarRange);
  }
  const preset = presetRange();
  const watched = watchFilterRange();
  if (preset) {
    return Promise.resolve(preset);
  }
  return watched.then((range) => range || { start: Date.now() / 1000 - 15 * 60 });
}

function rememberRuleName(id, name) {
  const key = String(id || "").trim();
  const label = String(name || "").trim();
  if (!key || !label || label === key) {
    return false;
  }
  filterBarRuleMiss.delete(key);
  if (filterBarRuleNames.get(key) === label) {
    return false;
  }
  filterBarRuleNames.set(key, label);
  return true;
}

function ruleLabel(id) {
  const key = String(id || "").trim();
  return filterBarRuleNames.get(key) || key;
}

function ruleTokens(value) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  return String(value || "").split(",").map((item) => item.trim()).filter(Boolean);
}

function displayRuleItems(value) {
  return ruleTokens(value).map(ruleLabel).join(", ");
}

function ruleIdForLabel(text) {
  const trimmed = String(text || "").trim();
  if (!trimmed || filterBarRuleNames.has(trimmed)) {
    return trimmed;
  }
  for (const [id, name] of filterBarRuleNames) {
    if (name === trimmed) {
      return id;
    }
  }
  return trimmed;
}

function ruleValueFromInput(text) {
  return String(text || "").split(",").map(ruleIdForLabel).filter(Boolean).join(", ");
}

function ruleIdsInUse() {
  const ids = [];
  const take = (pipe) => {
    if (pipe && pipe.param === "rule_id") {
      pipeItems(pipe).forEach((id) => ids.push(id));
    }
  };
  (filterBarModel.pipes || []).forEach(take);
  take(filterBarDraft);
  return ids;
}

function paintOpenRuleValue() {
  const draft = filterBarDraft;
  if (!draft || draft.param !== "rule_id" || !filterBarTheme) {
    return;
  }
  const input = filterBarTheme.querySelector(".ptaf-fb-pop .ptaf-fb-value .ptaf-fb-input");
  if (!input) {
    return;
  }
  const shown = displayRuleItems(draft.value);
  const raw = ruleTokens(draft.value).join(", ");
  const focused = filterBarTheme.getRootNode().activeElement === input;
  if (focused && input.value !== raw && input.value !== shown) {
    return;
  }
  if (input.value !== shown) {
    input.value = shown;
    fitFilterValue(input);
  }
}

function fitFilterValue(node) {
  if (!node || node.tagName !== "TEXTAREA") {
    return;
  }
  node.style.height = "auto";
  node.style.height = `${Math.min(node.scrollHeight, 96)}px`;
}

function ensureRuleNames() {
  const missing = [...new Set(ruleIdsInUse())].filter((id) => id && !filterBarRuleNames.has(id) && !filterBarRuleMiss.has(id));
  if (!missing.length || filterBarRuleLookup || typeof api !== "function") {
    return;
  }
  const field = fieldById("rule_id");
  const wanted = missing.slice(0, 20);
  filterBarRuleLookup = (async () => {
    const seen = new Set();
    try {
      const timerange = await ensureFilterRange();
      const body = await api(eventsApiPath("/threats/events/count_query"), {
        method: "POST",
        body: {
          filter: wanted.map((id) => `rule_id == ${formatScalar(field, id)}`).join(" or "),
          timerange,
          groupby: ["rule_id", "rule_name"],
          page: { offset: 0, length: wanted.length },
        },
      });
      ((body && body.items) || []).forEach((item) => {
        const group = item.group || {};
        if (group.rule_id && group.rule_name && rememberRuleName(group.rule_id, group.rule_name)) {
          seen.add(String(group.rule_id));
        } else if (group.rule_id) {
          seen.add(String(group.rule_id));
        }
      });
    } catch (error) {
      wanted.forEach((id) => filterBarRuleMiss.add(id));
    }
    wanted.forEach((id) => {
      if (!filterBarRuleNames.has(id)) {
        filterBarRuleMiss.add(id);
      }
    });
    filterBarRuleLookup = null;
    if (seen.size && filterBarTheme) {
      renderFilterBar();
      paintOpenRuleValue();
    }
  })();
}

function formatCount(count) {
  const language = filterBarLang() === "en" ? "en" : "ru";
  try {
    return new Intl.NumberFormat(language).format(count);
  } catch (error) {
    return String(count);
  }
}

const SUGGEST_LIMIT = 20;

function suggestKey(fieldId, filter, timerange) {
  return JSON.stringify([filterBarInstall, fieldId, filter, timerange.start, timerange.end || "", SUGGEST_LIMIT]);
}

function suggestionFilter() {
  const draft = filterBarDraft;
  const model = filterBarModel;
  if (!draft || !draft.id || !model || !Array.isArray(model.pipes)) {
    return readEditorText();
  }
  const pipes = model.pipes.filter((pipe) => pipe.id !== draft.id);
  if (pipes.length === model.pipes.length) {
    return readEditorText();
  }
  return compileModel({
    join: model.join,
    search: model.search,
    pipes,
    raw: model.raw,
  });
}

async function loadSuggestions(field) {
  const groupby = MICRO_GROUP[field.id];
  if (!groupby || typeof api !== "function") {
    return [];
  }
  const filter = suggestionFilter();
  const timerange = await ensureFilterRange();
  const key = suggestKey(field.id, filter, timerange);
  if (filterBarSuggestCache.has(key)) {
    return filterBarSuggestCache.get(key);
  }
  const body = await api(eventsApiPath("/threats/events/count_query"), {
    method: "POST",
    body: {
      filter,
      timerange,
      groupby,
      page: { offset: 0, length: SUGGEST_LIMIT },
    },
  });
  const items = ((body && body.items) || []).map((item) => {
    const group = item.group || {};
    const raw = group[groupby[0]];
    if (raw == null || String(raw).trim() === "") {
      return null;
    }
    const value = String(raw);
    let label = value;
    if (field.id === "rule_id" && group.rule_name) {
      label = String(group.rule_name);
      rememberRuleName(value, label);
    } else if (field.optionLabels) {
      label = optionLabel(field, value, filterBarLang());
    }
    return { value, label, count: Number(item.count) || 0 };
  }).filter(Boolean);
  if (items.length) {
    filterBarSuggestCache.set(key, items);
  }
  if (filterBarSuggestCache.size > 40) {
    const oldest = filterBarSuggestCache.keys().next().value;
    filterBarSuggestCache.delete(oldest);
  }
  return items;
}

function selectSuggestion(draft, field, value) {
  const comparable = draft.op === "==" || draft.op === "!=" || draft.op === "contains" || draft.op === "in";
  if (!field.ops.includes("in") || !comparable) {
    draft.value = String(draft.value) === value ? "" : value;
    return;
  }
  const next = new Set(pipeItems(draft));
  if (next.has(value)) {
    next.delete(value);
  } else {
    next.add(value);
  }
  const ordered = [];
  if (field.options) {
    field.options.forEach((item) => {
      if (next.has(item)) {
        ordered.push(item);
        next.delete(item);
      }
    });
  }
  next.forEach((item) => ordered.push(item));
  if (ordered.length > 1) {
    draft.op = draft.op === "!=" ? "!=" : "in";
  } else if (draft.op === "in") {
    draft.op = "==";
  }
  if (ordered.length > 1 || draft.op === "in") {
    draft.value = ordered;
  } else {
    draft.value = ordered[0] || "";
  }
}

function suggestTrace(pattern) {
  const text = String(pattern || "").trim();
  if (!text || typeof dashMxCompile !== "function") {
    return null;
  }
  return dashMxCompile(text);
}

function paintSuggestLabel(label, value, trace) {
  label.replaceChildren();
  if (!trace || !trace.re || typeof dashMxTraceText !== "function") {
    label.textContent = value;
    return false;
  }
  const parsed = dashMxTraceText(value, trace);
  if (!parsed || parsed.error || !parsed.hit) {
    label.textContent = value;
    return false;
  }
  parsed.parts.forEach((part) => {
    if (!part.hit) {
      label.append(document.createTextNode(part.text));
      return;
    }
    const mark = document.createElement("mark");
    if (part.spans && part.spans.length && typeof dashMxTraceSegments === "function") {
      dashMxTraceSegments(value, part.start, part.start + part.text.length, part.spans).forEach((segment) => {
        const atom = document.createElement("span");
        atom.className = "ptaf-mx-atom";
        atom.dataset.nodes = segment.ids.join(" ");
        atom.textContent = value.slice(segment.textStart, segment.textEnd);
        mark.append(atom);
      });
    }
    if (!mark.childNodes.length) {
      mark.textContent = part.text;
    }
    label.append(mark);
  });
  return true;
}

function paintSuggestMatches(draft) {
  const pop = filterBarTheme && filterBarTheme.querySelector(".ptaf-fb-pop");
  const slot = pop && pop.querySelector(".ptaf-fb-suggest");
  if (!slot || !draft || draft.op !== "~=") {
    return;
  }
  const trace = suggestTrace(draft.value);
  slot.querySelectorAll(".ptaf-fb-suggest-item").forEach((button) => {
    const label = button.querySelector(".ptaf-fb-suggest-label");
    if (!label) {
      return;
    }
    const hit = paintSuggestLabel(label, button.dataset.label || button.dataset.value || label.textContent, trace);
    button.classList.toggle("is-hit", hit);
  });
}

function renderSuggestions(anchor, field, draft, items) {
  const pop = filterBarTheme && filterBarTheme.querySelector(".ptaf-fb-pop");
  const slot = pop && pop.querySelector(".ptaf-fb-suggest");
  if (!slot) {
    return;
  }
  slot.replaceChildren();
  if (!items.length) {
    slot.hidden = true;
    return;
  }
  slot.hidden = false;
  const copy = filterBarText();
  slot.append(filterBarNode("div", "ptaf-fb-label", copy.suggest));
  const head = filterBarNode("div", "ptaf-fb-suggest-head");
  head.append(
    filterBarNode("span"),
    filterBarNode("span"),
    filterBarNode("span", "ptaf-fb-suggest-metrics", copy.amount),
  );
  slot.append(head);
  const selected = new Set(pipeItems(draft));
  const trace = draft.op === "~=" ? suggestTrace(draft.value) : null;
  const ranked = items.slice().sort((left, right) => (Number(right.count) || 0) - (Number(left.count) || 0));
  const total = ranked.reduce((sum, item) => sum + (Number(item.count) || 0), 0);
  const palette = typeof DASH_OV_SLICE !== "undefined"
    ? DASH_OV_SLICE
    : ["#e06b5c", "#5b8def", "#e0a045", "#2f9e6b", "#c46bd4", "#3db8c9"];
  ranked.forEach((item, index) => {
    const button = filterBarNode("button", "ptaf-fb-suggest-item");
    button.type = "button";
    button.title = item.label === item.value ? item.label : `${item.label} (${item.value})`;
    button.dataset.value = item.value;
    button.dataset.label = item.label;
    button.classList.toggle("is-on", selected.has(item.value));
    const label = filterBarNode("span", "ptaf-fb-suggest-label", item.label);
    if (trace) {
      try {
        button.classList.toggle("is-hit", paintSuggestLabel(label, item.label, trace));
      } catch (error) {
        label.textContent = item.value;
      }
    }
    const share = total ? (Number(item.count) || 0) / total : 0;
    const track = filterBarNode("span", "ptaf-fb-suggest-track");
    const bar = document.createElement("i");
    bar.style.width = `${share * 100}%`;
    if (item.count > 0 && share < 0.01) {
      bar.style.minWidth = "2px";
    }
    const severityColor = field.id === "event_severity" && typeof DASH_OV_SEV_COLOR !== "undefined"
      ? (DASH_OV_SEV_COLOR[item.value] || (item.value === "info" ? DASH_OV_SEV_COLOR.none : ""))
      : "";
    bar.style.background = severityColor || palette[index % palette.length];
    const pctText = typeof dashOvPercent === "function" ? dashOvPercent(share) : `${Math.round(share * 100)}%`;
    const countText = typeof dashOvCompact === "function" ? dashOvCompact(item.count) : formatCount(item.count);
    track.append(bar);
    const metrics = filterBarNode("span", "ptaf-fb-suggest-metrics");
    metrics.append(
      filterBarNode("span", "ptaf-fb-suggest-pct", pctText),
      filterBarNode("span", "ptaf-fb-suggest-count", countText),
    );
    button.append(label, track, metrics);
    button.addEventListener("click", () => {
      if (field.id === "rule_id") {
        rememberRuleName(item.value, item.label);
      }
      selectSuggestion(draft, field, item.value);
      draft.suggestions = items;
      fillPipePop(anchor);
    });
    slot.append(button);
  });
  positionFilterBarPop();
}

function choiceRows(field, items) {
  const language = filterBarLang();
  const counts = new Map();
  (items || []).forEach((item) => {
    counts.set(String(item.value), item);
  });
  const known = new Set(field.options.map((value) => String(value)));
  const rows = field.options.map((value) => {
    const found = counts.get(String(value));
    return {
      value: String(value),
      label: optionLabel(field, value, language),
      count: found ? Number(found.count) || 0 : 0,
    };
  });
  (items || []).filter((item) => !known.has(String(item.value)))
    .map((item) => ({
      value: String(item.value),
      label: item.label || String(item.value),
      count: Number(item.count) || 0,
    }))
    .sort((left, right) => right.count - left.count)
    .forEach((row) => rows.push(row));
  const listed = new Set(rows.map((row) => row.value));
  pipeItems(filterBarDraft || { value: "" }).forEach((value) => {
    const token = String(value);
    if (!listed.has(token)) {
      rows.push({ value: token, label: optionLabel(field, token, language), count: 0 });
    }
  });
  return rows;
}

function toggleChoice(draft, field, value, checked, catalog) {
  const next = new Set(pipeItems(draft));
  if (checked) {
    next.add(value);
  } else {
    next.delete(value);
  }
  draft.value = catalog.filter((item) => next.has(item));
  if (draft.value.length > 1 && (draft.op === "==" || draft.op === "!=")) {
    draft.op = draft.op === "!=" ? "!=" : "in";
  } else if (draft.value.length <= 1 && draft.op === "in") {
    draft.op = "==";
  }
  const opSelect = filterBarTheme && filterBarTheme.querySelector(".ptaf-fb-op-row select");
  if (opSelect && field.ops.includes(draft.op)) {
    opSelect.value = draft.op;
  }
}

function renderChoiceStats(anchor, field, draft, items) {
  const pop = filterBarTheme && filterBarTheme.querySelector(".ptaf-fb-pop");
  const slot = pop && pop.querySelector(".ptaf-fb-suggest.is-choices");
  if (!slot) {
    return;
  }
  const copy = filterBarText();
  const rows = choiceRows(field, items);
  const catalog = rows.map((row) => row.value);
  const selected = new Set(pipeItems(draft));
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  const palette = typeof DASH_OV_SLICE !== "undefined"
    ? DASH_OV_SLICE
    : ["#e06b5c", "#5b8def", "#e0a045", "#2f9e6b", "#c46bd4", "#3db8c9"];
  slot.replaceChildren();
  slot.hidden = false;
  const head = filterBarNode("div", "ptaf-fb-suggest-head");
  head.append(
    filterBarNode("span"),
    filterBarNode("span"),
    filterBarNode("span"),
    filterBarNode("span", "ptaf-fb-suggest-metrics", copy.amount),
  );
  slot.append(head);
  rows.forEach((row, index) => {
    const line = filterBarNode("label", "ptaf-fb-suggest-item");
    line.title = row.label;
    line.classList.toggle("is-on", selected.has(row.value));
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = selected.has(row.value);
    input.addEventListener("change", () => {
      toggleChoice(draft, field, row.value, input.checked, catalog);
      line.classList.toggle("is-on", input.checked);
    });
    const label = filterBarNode("span", "ptaf-fb-suggest-label", row.label);
    const share = total ? row.count / total : 0;
    const track = filterBarNode("span", "ptaf-fb-suggest-track");
    const bar = document.createElement("i");
    bar.style.width = `${share * 100}%`;
    if (row.count > 0 && share < 0.01) {
      bar.style.minWidth = "2px";
    }
    const severityColor = field.id === "event_severity" && typeof DASH_OV_SEV_COLOR !== "undefined"
      ? (DASH_OV_SEV_COLOR[row.value] || (row.value === "info" ? DASH_OV_SEV_COLOR.none : ""))
      : "";
    bar.style.background = severityColor || palette[index % palette.length];
    const pctText = typeof dashOvPercent === "function" ? dashOvPercent(share) : `${Math.round(share * 100)}%`;
    const countText = typeof dashOvCompact === "function" ? dashOvCompact(row.count) : formatCount(row.count);
    track.append(bar);
    const metrics = filterBarNode("span", "ptaf-fb-suggest-metrics");
    metrics.append(
      filterBarNode("span", "ptaf-fb-suggest-pct", pctText),
      filterBarNode("span", "ptaf-fb-suggest-count", countText),
    );
    line.append(input, label, track, metrics);
    slot.append(line);
  });
  positionFilterBarPop();
}

function attachSuggestions(anchor, field, draft) {
  if (field.options && draft.op !== "exists" && draft.op !== "between" && MICRO_GROUP[field.id]) {
    const pop = filterBarTheme.querySelector(".ptaf-fb-pop");
    const slot = filterBarNode("div", "ptaf-fb-suggest is-choices");
    const valueSlot = pop.querySelector(".ptaf-fb-value");
    if (valueSlot) {
      valueSlot.after(slot);
    } else {
      pop.append(slot);
    }
    renderChoiceStats(anchor, field, draft, draft.suggestions || []);
    const seq = ++filterBarSuggestSeq;
    loadSuggestions(field).then((items) => {
      if (seq !== filterBarSuggestSeq || !slot.isConnected) {
        return;
      }
      draft.suggestions = items;
      renderChoiceStats(anchor, field, draft, items);
    }).catch(() => {
      /* known values stay in the list without counts */
    });
    return;
  }
  if (!MICRO_GROUP[field.id] || draft.op === "exists" || draft.op === "between") {
    return;
  }
  const pop = filterBarTheme.querySelector(".ptaf-fb-pop");
  const slot = filterBarNode("div", "ptaf-fb-suggest");
  slot.hidden = false;
  slot.append(filterBarNode("div", "ptaf-fb-label", filterBarText().suggest));
  const valueSlot = pop.querySelector(".ptaf-fb-value");
  if (valueSlot) {
    valueSlot.after(slot);
  } else {
    pop.append(slot);
  }
  if (draft.suggestions) {
    renderSuggestions(anchor, field, draft, draft.suggestions);
  }
  const seq = ++filterBarSuggestSeq;
  loadSuggestions(field).then((items) => {
    if (seq !== filterBarSuggestSeq || !slot.isConnected) {
      return;
    }
    draft.suggestions = items;
    paintOpenRuleValue();
    const choices = field.options || [];
    const extra = items.some((item) => !choices.includes(item.value));
    if (extra && field.options && !(draft.suggestionsRendered)) {
      draft.suggestionsRendered = true;
      fillPipePop(anchor);
      return;
    }
    renderSuggestions(anchor, field, draft, items);
  }).catch(() => {
    /* the value can still be typed by hand */
  });
}

function fillPipePop(anchor) {
  const language = filterBarLang();
  const copy = COPY[language];
  const draft = filterBarDraft;
  const field = fieldById(draft.param);
  const pop = filterBarTheme.querySelector(".ptaf-fb-pop");
  stopFilterRegex(pop);
  pop.replaceChildren();
  const parameter = filterBarNode("label", "ptaf-fb-field");
  parameter.append(filterBarNode("span", "ptaf-fb-label", copy.menuSearch));
  const paramSelect = filterBarNode("select", "ptaf-fb-select");
  FILTER_GROUPS.forEach((group) => {
    const optgroup = document.createElement("optgroup");
    optgroup.label = group[language];
    FILTER_FIELDS.filter((item) => item.group === group.id).forEach((item) => {
      const option = filterBarNode("option", "", fieldTitle(item, language));
      option.value = item.id;
      optgroup.append(option);
    });
    paramSelect.append(optgroup);
  });
  paramSelect.value = field.id;
  paramSelect.addEventListener("change", () => {
    switchDraftField(draft, paramSelect.value);
    fillPipePop(anchor);
  });
  parameter.append(paramSelect);
  pop.append(parameter);

  if (field.kind === "map") {
    const mode = filterBarNode("label", "ptaf-fb-field");
    mode.append(filterBarNode("span", "ptaf-fb-label", copy.mode));
    const select = filterBarNode("select", "ptaf-fb-select");
    [["named", copy.named], ["key", copy.anyKey], ["value", copy.anyValue]].forEach(([value, label]) => {
      const option = filterBarNode("option", "", label);
      option.value = value;
      select.append(option);
    });
    select.value = draft.mapMode || "named";
    select.addEventListener("change", () => {
      draft.mapMode = select.value;
      fillPipePop(anchor);
    });
    mode.append(select);
    pop.append(mode);
    if ((draft.mapMode || "named") === "named") {
      const key = filterBarNode("label", "ptaf-fb-field");
      key.append(filterBarNode("span", "ptaf-fb-label", copy.key));
      const input = filterBarNode("input", "ptaf-fb-input");
      input.value = draft.mapKey || "";
      input.addEventListener("input", () => {
        draft.mapKey = input.value;
      });
      key.append(input);
      pop.append(key);
    }
  }

  const operator = filterBarNode("div", "ptaf-fb-field");
  operator.append(filterBarNode("span", "ptaf-fb-label", copy.notLine));
  const opRow = filterBarNode("div", "ptaf-fb-op-row");
  const exclude = filterBarNode("label", "ptaf-fb-check ptaf-fb-exclude");
  const notBox = document.createElement("input");
  notBox.type = "checkbox";
  notBox.checked = Boolean(draft.not);
  notBox.setAttribute("aria-label", copy.not);
  notBox.addEventListener("change", () => {
    draft.not = notBox.checked;
  });
  exclude.append(notBox);
  const opSelect = filterBarNode("select", "ptaf-fb-select");
  field.ops.forEach((op) => {
    const token = op === "~=" ? "regex" : op;
    const option = filterBarNode("option", "", `${token}  ${OP_LABELS[op][language]}`);
    option.value = op;
    opSelect.append(option);
  });
  if (!field.ops.includes(draft.op)) {
    draft.op = field.defaultOp;
  }
  opSelect.value = draft.op;
  opSelect.addEventListener("change", () => {
    draft.op = opSelect.value;
    fillPipePop(anchor);
  });
  opRow.append(exclude, opSelect);
  operator.append(opRow);
  pop.append(operator);

  const valueSlot = filterBarNode("div", "ptaf-fb-value");
  let patternInput = null;
  if (field.options && draft.op !== "between" && draft.op !== "exists" && !MICRO_GROUP[field.id]) {
    const checks = filterBarNode("div", "ptaf-fb-checks");
    const selected = new Set(pipeItems(draft));
    const choiceValues = field.options.slice();
    pipeItems(draft).concat((draft.suggestions || []).map((item) => item.value)).forEach((value) => {
      if (value && !choiceValues.includes(value)) {
        choiceValues.push(value);
      }
    });
    choiceValues.forEach((value) => {
      const label = filterBarNode("label", "ptaf-fb-check");
      const input = document.createElement("input");
      input.type = "checkbox";
      input.checked = selected.has(value);
      input.addEventListener("change", () => {
        const next = new Set(pipeItems(draft));
        if (input.checked) {
          next.add(value);
        } else {
          next.delete(value);
        }
        draft.value = choiceValues.filter((item) => next.has(item));
        if (draft.value.length > 1 && (draft.op === "==" || draft.op === "!=")) {
          draft.op = draft.op === "!=" ? "!=" : "in";
          if (draft.op === "in" && field.ops.includes("in")) {
            opSelect.value = "in";
          }
        } else if (draft.value.length <= 1 && draft.op === "in") {
          draft.op = "==";
          opSelect.value = "==";
        }
      });
      label.append(input, filterBarNode("span", "", optionLabel(field, value, language)));
      checks.append(label);
    });
    valueSlot.append(checks);
  } else if (draft.op === "between") {
    const row = filterBarNode("div", "ptaf-fb-between");
    [ ["value", copy.from], ["valueTo", copy.to] ].forEach(([key, label]) => {
      const fieldWrap = filterBarNode("label", "ptaf-fb-field");
      fieldWrap.append(filterBarNode("span", "ptaf-fb-label", label));
      const input = filterBarNode("input", "ptaf-fb-input");
      input.inputMode = "numeric";
      input.value = draft[key] || "";
      input.addEventListener("input", () => {
        draft[key] = input.value;
      });
      fieldWrap.append(input);
      row.append(fieldWrap);
    });
    valueSlot.append(row);
  } else if (!(field.options && MICRO_GROUP[field.id]) && draft.op !== "exists") {
    const fieldWrap = filterBarNode("label", "ptaf-fb-field");
    fieldWrap.append(filterBarNode("span", "ptaf-fb-label", copy.value));
    const input = filterBarNode("textarea", "ptaf-fb-input");
    input.rows = 1;
    const rawValue = Array.isArray(draft.value) ? draft.value.join(", ") : (draft.value || "");
    input.value = field.id === "rule_id" ? displayRuleItems(rawValue) : rawValue;
    fitFilterValue(input);
    if (draft.op === "in") {
      input.placeholder = "a, b";
    }
    input.addEventListener("input", () => {
      fitFilterValue(input);
      positionFilterBarPop();
      draft.value = field.id === "rule_id" ? ruleValueFromInput(input.value) : input.value;
      if (draft.op === "~=") {
        paintSuggestMatches(draft);
      }
    });
    fieldWrap.append(input);
    valueSlot.append(fieldWrap);
    if (draft.op === "~=") {
      patternInput = input;
    }
    if (field.kind === "raw" && draft.op === "contains") {
      const hex = filterBarNode("label", "ptaf-fb-check");
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = Boolean(draft.hex);
      checkbox.addEventListener("change", () => {
        draft.hex = checkbox.checked;
      });
      hex.append(checkbox, filterBarNode("span", "", copy.hex));
      valueSlot.append(hex);
    }
  }
  if (valueSlot.childNodes.length) {
    pop.append(valueSlot);
  }
  attachSuggestions(anchor, field, draft);
  pop.classList.toggle("has-regex", Boolean(patternInput));
  if (patternInput && typeof ptafReBind === "function") {
    const box = filterBarNode("div", "ptaf-fb-regex");
    const suggest = pop.querySelector(".ptaf-fb-suggest");
    if (suggest) {
      suggest.after(box);
    } else {
      valueSlot.after(box);
    }
    pop.ptafReStop = ptafReBind(box, patternInput, {
      sample: copy.check,
      placeholder: copy.sample,
      previous: copy.previous,
      next: copy.nextMatch,
      match: copy.match,
      of: copy.of,
    });
  }

  if (field.hint && draft.op === "~=") {
    pop.append(filterBarNode("p", "ptaf-fb-hint", copy.hint));
  }
  const error = filterBarNode("p", "ptaf-fb-error");
  error.hidden = true;
  pop.append(error);
  const actions = filterBarNode("div", "ptaf-fb-actions");
  const cancel = filterBarNode("button", "ptaf-bulk-cancel", copy.cancel);
  cancel.type = "button";
  cancel.addEventListener("click", () => closeFilterPop());
  const apply = filterBarNode("button", "ptaf-bulk-submit", copy.apply);
  apply.type = "button";
  apply.addEventListener("click", () => {
    if (draftError(draft, field)) {
      error.hidden = false;
      error.textContent = copy.empty;
      return;
    }
    const pipe = {
      id: draft.id || nextPipeId(),
      param: draft.param,
      not: Boolean(draft.not),
      op: draft.op,
      value: Array.isArray(draft.value) ? draft.value.slice() : draft.value,
      valueTo: draft.valueTo || "",
      mapMode: draft.mapMode || "named",
      mapKey: draft.mapKey || "",
      hex: Boolean(draft.hex),
    };
    if (pipe.op === "in" && !Array.isArray(pipe.value)) {
      pipe.value = String(pipe.value).split(",").map((item) => item.trim()).filter(Boolean);
    }
    const produced = splitRuleIdPipe(pipe);
    const index = filterBarModel.pipes.findIndex((item) => item.id === pipe.id);
    if (index >= 0) {
      filterBarModel.pipes.splice(index, 1, ...produced);
    } else {
      filterBarModel.pipes.push(...produced);
    }
    closeFilterPop();
    commitFilterBar();
  });
  actions.append(cancel, apply);
  pop.append(actions);
  openFilterPop(anchor);
  const focusTarget = pop.querySelector(".ptaf-fb-value textarea, .ptaf-fb-value input, .ptaf-fb-checks input")
    || pop.querySelector("textarea, input:not([type=checkbox]), select");
  if (focusTarget) {
    focusTarget.focus();
  }
}

function openPipeEditor(pipe, anchor) {
  filterBarDraft = {
    id: pipe ? pipe.id : null,
    param: pipe ? pipe.param : "",
    not: pipe ? pipe.not : false,
    op: pipe ? pipe.op : "==",
    value: pipe && Array.isArray(pipe.value) ? pipe.value.slice() : (pipe ? pipe.value : ""),
    valueTo: pipe ? pipe.valueTo || "" : "",
    mapMode: pipe && pipe.mapMode ? pipe.mapMode : "named",
    mapKey: pipe ? pipe.mapKey || "" : "",
    hex: pipe ? Boolean(pipe.hex) : false,
  };
  fillPipePop(anchor);
}

function fillFilterMenu(anchor) {
  const language = filterBarLang();
  const copy = COPY[language];
  const pop = filterBarTheme.querySelector(".ptaf-fb-pop");
  stopFilterRegex(pop);
  pop.classList.remove("has-regex");
  pop.replaceChildren();
  const search = filterBarNode("input", "ptaf-fb-input ptaf-fb-menu-search");
  search.placeholder = copy.menuSearch;
  search.addEventListener("input", () => paintMenu(search.value));
  search.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") {
      return;
    }
    const first = pop.querySelector(".ptaf-fb-option");
    if (first) {
      event.preventDefault();
      first.click();
    }
  });
  pop.append(search);
  const list = filterBarNode("div", "ptaf-fb-menu-list");
  pop.append(list);
  const paintMenu = (query) => {
    const needle = String(query || "").trim().toLowerCase();
    list.replaceChildren();
    FILTER_GROUPS.forEach((group) => {
      const fields = FILTER_FIELDS.filter((field) => field.group === group.id && (!needle || field[language].toLowerCase().includes(needle) || field.id.includes(needle) || (field.variable && field.variable.toLowerCase().includes(needle))));
      if (!fields.length) {
        return;
      }
      list.append(filterBarNode("div", "ptaf-fb-group", group[language]));
      fields.forEach((field) => {
        const button = filterBarNode("button", "ptaf-fb-option", fieldTitle(field, language));
        button.type = "button";
        button.addEventListener("click", () => {
          filterBarDraft = {
            id: null,
            param: field.id,
            not: false,
            op: field.defaultOp,
            value: field.options ? [] : "",
            valueTo: "",
            mapMode: "named",
            mapKey: "",
            hex: false,
          };
          fillPipePop(anchor);
        });
        list.append(button);
      });
    });
  };
  paintMenu("");
  anchor.setAttribute("aria-expanded", "true");
  openFilterPop(anchor);
  search.focus();
}

function renderFilterBar() {
  if (!filterBarTheme) {
    return;
  }
  const language = filterBarLang();
  const copy = COPY[language];
  filterBarTheme.querySelectorAll(".ptaf-fb-switch button").forEach((button) => {
    const on = button.dataset.mode === filterBarMode;
    button.textContent = button.dataset.mode === "graph" ? copy.graph : copy.text;
    button.classList.toggle("is-on", on);
    button.setAttribute("aria-pressed", on ? "true" : "false");
  });
  const menu = filterBarTheme.querySelector(".ptaf-fb-menu-label");
  const search = filterBarTheme.querySelector(".ptaf-fb-search");
  const pipes = filterBarTheme.querySelector(".ptaf-fb-pipes");
  const reset = filterBarTheme.querySelector(".ptaf-fb-reset");
  const join = filterBarTheme.querySelector(".ptaf-fb-join");
  const add = filterBarTheme.querySelector(".ptaf-fb-add");
  if (menu) {
    menu.textContent = copy.filters;
  }
  if (search) {
    search.placeholder = copy.search;
    if (filterBarTheme.getRootNode().activeElement !== search) {
      search.value = filterBarModel.search;
    }
  }
  if (add) {
    add.title = copy.add;
    add.setAttribute("aria-label", copy.add);
  }
  if (reset) {
    reset.textContent = copy.reset;
    reset.hidden = !filterBarModel.search && !filterBarModel.raw && filterBarModel.pipes.length === 0;
  }
  if (join) {
    join.hidden = filterBarModel.pipes.length < 2;
    join.querySelectorAll("button").forEach((button) => {
      button.textContent = button.dataset.join === "or" ? copy.or : copy.and;
      button.classList.toggle("is-on", button.dataset.join === filterBarModel.join);
    });
  }
  if (!pipes) {
    return;
  }
  pipes.replaceChildren();
  if (filterBarModel.raw) {
    pipes.append(renderRawChip(copy));
  }
  filterBarModel.pipes.forEach((pipe) => pipes.append(renderPipeChip(pipe, language)));
  ensureRuleNames();
}

function renderRawChip(copy) {
  const chip = filterBarNode("span", "ptaf-fb-chip");
  chip.append(filterBarNode("span", "ptaf-fb-chip-name", copy.raw));
  const value = filterBarNode("span", "ptaf-fb-chip-value", filterBarModel.raw);
  value.title = filterBarModel.raw;
  chip.append(value);
  chip.append(removeChipButton(() => {
    filterBarModel.raw = "";
    commitFilterBar();
  }));
  return chip;
}

function renderPipeChip(pipe, language) {
  const parts = chipParts(pipe, language);
  const chip = filterBarNode("div", "ptaf-fb-chip");
  chip.tabIndex = 0;
  chip.setAttribute("role", "button");
  chip.append(filterBarNode("span", "ptaf-fb-chip-name", parts.name));
  if (parts.op) {
    chip.append(filterBarNode("span", "ptaf-fb-chip-op", parts.op));
  }
  if (parts.value) {
    const value = filterBarNode("span", "ptaf-fb-chip-value", parts.value);
    value.title = parts.title || parts.value;
    chip.append(value);
  }
  const open = () => openPipeEditor(pipe, chip);
  chip.addEventListener("click", (event) => {
    if (event.target.closest && event.target.closest(".ptaf-fb-chip-x")) {
      return;
    }
    open();
  });
  chip.addEventListener("keydown", (event) => {
    if (event.target !== chip || (event.key !== "Enter" && event.key !== " ")) {
      return;
    }
    event.preventDefault();
    open();
  });
  chip.append(removeChipButton(() => {
    filterBarModel.pipes = filterBarModel.pipes.filter((item) => item.id !== pipe.id);
    commitFilterBar();
  }));
  return chip;
}

function removeChipButton(onClick) {
  const button = filterBarNode("button", "ptaf-fb-chip-x");
  button.type = "button";
  button.append(filterBarIcon("x"));
  button.addEventListener("pointerdown", (event) => {
    filterBarDebug("крестик нажат");
    event.stopPropagation();
  });
  button.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    onClick();
  });
  return button;
}

function commitFilterBar() {
  const text = compileModel(filterBarModel);
  const previous = readEditorText();
  filterBarDebug("условия " + filterBarModel.pipes.length + " было «" + filterBarClip(previous) + "» станет «" + filterBarClip(text) + "»");
  filterBarSuspend = true;
  const wrote = previous === text || writeFilter(text);
  if (wrote) {
    filterBarCompiled = text;
    filterBarStale = previous === text ? null : previous;
    filterBarDebug(previous === text ? "строка не изменилась" : "запись принята");
  } else {
    filterBarStale = null;
    filterBarModel = parseModel(previous);
    filterBarCompiled = previous;
    filterBarDebug("запись не прошла, условие возвращено");
  }
  renderFilterBar();
  setTimeout(() => {
    filterBarSuspend = false;
  }, 800);
  if (!wrote && typeof showToast === "function") {
    showToast(filterBarText().failed);
  }
}

function syncFilterBarFromEditor() {
  if (!filterBarTheme || filterBarSuspend) {
    return;
  }
  const text = readEditorText();
  if (text === filterBarCompiled || (filterBarMode === "graph" && text === filterBarStale)) {
    return;
  }
  filterBarDebug("редактор вернул условие «" + filterBarClip(text) + "»");
  filterBarStale = null;
  filterBarModel = parseModel(text);
  filterBarCompiled = text;
  closeFilterPop();
  renderFilterBar();
}

function buildFilterBar() {
  const switcher = filterBarNode("div", "ptaf-fb-switch");
  switcher.setAttribute("role", "group");
  ["text", "graph"].forEach((mode) => {
    const button = filterBarNode("button", "");
    button.type = "button";
    button.dataset.mode = mode;
    button.addEventListener("click", () => {
      if (button.dataset.mode === filterBarMode) {
        return;
      }
      const next = button.dataset.mode === "graph" ? "graph" : "text";
      applyFilterBarMode(next);
      if (chrome.storage && chrome.storage.local) {
        chrome.storage.local.set({ filterBarMode: next });
      }
    });
    switcher.append(button);
  });
  const bar = filterBarNode("div", "ptaf-fb");
  bar.hidden = filterBarMode !== "graph";
  const menu = filterBarNode("button", "ptaf-fb-menu");
  menu.type = "button";
  menu.setAttribute("aria-expanded", "false");
  menu.append(filterBarIcon("filter"), filterBarNode("span", "ptaf-fb-menu-label", ""), filterBarIcon("chevron"));
  menu.addEventListener("click", () => fillFilterMenu(menu));
  const search = filterBarNode("input", "ptaf-fb-search");
  search.type = "search";
  search.autocomplete = "off";
  search.spellcheck = false;
  const queueSearch = (immediate) => {
    clearTimeout(filterBarSearchTimer);
    const run = () => {
      const next = search.value;
      const trimmed = next.trim();
      if (!immediate && trimmed.length > 0 && trimmed.length < 3) {
        return;
      }
      if (next === filterBarModel.search) {
        return;
      }
      filterBarModel.search = next;
      commitFilterBar();
    };
    if (immediate) {
      run();
    } else {
      filterBarSearchTimer = setTimeout(run, 200);
    }
  };
  search.addEventListener("input", () => queueSearch(false));
  search.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      queueSearch(true);
    }
  });
  search.addEventListener("blur", () => queueSearch(true));
  const join = filterBarNode("div", "ptaf-fb-join");
  join.hidden = true;
  ["and", "or"].forEach((value) => {
    const button = filterBarNode("button", "");
    button.type = "button";
    button.dataset.join = value;
    button.addEventListener("click", () => {
      filterBarModel.join = value;
      commitFilterBar();
    });
    join.append(button);
  });
  const pipes = filterBarNode("div", "ptaf-fb-pipes");
  const add = filterBarNode("button", "ptaf-fb-add");
  add.type = "button";
  add.setAttribute("aria-expanded", "false");
  add.append(filterBarIcon("plus"));
  add.addEventListener("click", () => fillFilterMenu(add));
  const reset = filterBarNode("button", "ptaf-fb-reset");
  reset.type = "button";
  reset.hidden = true;
  reset.addEventListener("click", () => {
    filterBarModel = { join: "and", search: "", pipes: [], raw: "" };
    closeFilterPop();
    commitFilterBar();
  });
  bar.append(menu, filterBarNode("span", "ptaf-fb-divider"), search, join, pipes, add, reset);
  const pop = filterBarNode("div", "ptaf-fb-pop");
  pop.hidden = true;
  const stack = filterBarNode("div", "ptaf-fb-stack");
  stack.append(switcher, bar);
  filterBarTheme.append(stack, pop);
  const version = filterBarVersion();
  filterBarDebug(version
    ? `окно отладки ${version}. Нажмите крестик у условия.`
    : "окно отладки. Нажмите крестик у условия.");
  filterBarDebug(document.documentElement && document.documentElement.dataset.ptafFilterPage === "1"
    ? "скрипт фильтра на странице"
    : "скрипт фильтра на странице не найден");
  renderFilterBar();
  syncNativeFilter();
}

function ensureFilterBar(filter) {
  const filters = filter.parentElement;
  const events = filters && filters.parentElement;
  if (!events) {
    return;
  }
  let host = document.getElementById(FILTER_BAR_ID);
  if (host && !host.isConnected) {
    host = null;
  }
  if (!host) {
    host = document.createElement("div");
    host.id = FILTER_BAR_ID;
    host.style.cssText = "display:block;box-sizing:border-box;margin:8px 16px 0;";
    const theme = attachUi(host);
    if (!theme) {
      return;
    }
    theme.style.height = "auto";
    filterBarTheme = theme;
    filterBarCompiled = undefined;
    buildFilterBar();
  }
  if (host.previousElementSibling !== filters) {
    filters.insertAdjacentElement("afterend", host);
  }
}

function tickFilterBar() {
  filterBarFrame = 0;
  if (filterBarStopped || !filterBarEnabled) {
    return;
  }
  if (!filterBarAlive()) {
    stopFilterBar();
    return;
  }
  const filter = document.querySelector("ptaf-events-filter");
  if (!filter) {
    if (document.getElementById(FILTER_BAR_ID)) {
      document.getElementById(FILTER_BAR_ID).remove();
      filterBarTheme = null;
      filterBarCompiled = undefined;
    }
    return;
  }
  ensureFilterBar(filter);
  syncNativeFilter();
  syncFilterBarFromEditor();
}

function scheduleFilterBar() {
  if (filterBarStopped || !filterBarEnabled || filterBarFrame) {
    return;
  }
  filterBarFrame = requestAnimationFrame(tickFilterBar);
}

function watchFilterBar() {
  if (filterBarStopped || !filterBarEnabled || !document.body || !filterBarAlive()) {
    return;
  }
  installFilterRangeBridge();
  if (!filterBarObserver) {
    document.addEventListener("pointerdown", onFilterBarPointerDown, true);
    document.addEventListener("click", onFilterBarDocumentClick, true);
    document.addEventListener("keydown", onFilterBarDocumentKey, true);
    window.addEventListener("scroll", positionFilterBarPop, true);
    window.addEventListener("resize", positionFilterBarPop);
    filterBarObserver = new MutationObserver(() => scheduleFilterBar());
    filterBarObserver.observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  scheduleFilterBar();
}

function filterBarEventInside(event) {
  const path = event.composedPath ? event.composedPath() : [];
  const host = document.getElementById(FILTER_BAR_ID);
  return Boolean(host && path.includes(host));
}

function onFilterBarPointerDown(event) {
  filterBarPressInside = filterBarEventInside(event);
}

function onFilterBarDocumentClick(event) {
  const pressedInside = filterBarPressInside;
  filterBarPressInside = false;
  if (!filterBarTheme) {
    return;
  }
  const pop = filterBarTheme.querySelector(".ptaf-fb-pop");
  if (!pop || pop.hidden) {
    return;
  }
  if (pressedInside || filterBarEventInside(event)) {
    return;
  }
  closeFilterPop();
}

function onFilterBarDocumentKey(event) {
  if (event.key !== "Escape" || !filterBarTheme) {
    return;
  }
  const pop = filterBarTheme.querySelector(".ptaf-fb-pop");
  if (!pop || pop.hidden) {
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  closeFilterPop();
}

function bootFilterBar() {
  if (!document.body || !filterBarAlive() || !chrome.storage || !chrome.storage.local) {
    return;
  }
  chrome.storage.local.get({ filterBar: false, filterBarMode: "text", filterBarDebug: false }, (items) => {
    filterBarMode = items && items.filterBarMode === "graph" ? "graph" : "text";
    filterBarDebugEnabled = Boolean(items && items.filterBarDebug);
    applyFilterBarSetting(items && items.filterBar);
  });
  if (chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") {
        return;
      }
      if (changes.filterBarMode) {
        applyFilterBarMode(changes.filterBarMode.newValue);
      }
      if (changes.filterBar) {
        applyFilterBarSetting(changes.filterBar.newValue);
      }
      if (changes.filterBarDebug) {
        applyFilterBarDebug(changes.filterBarDebug.newValue);
      }
    });
  }
}

if (typeof document !== "undefined") {
  bootFilterBar();
} else if (typeof module !== "undefined" && module.exports) {
  module.exports = { compileModel, parseModel, quoteFilter };
}
