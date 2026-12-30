const RULE_BUILDER_ID = "ptaf-rule-builder";

const RB_SCALARS = {
  CLIENT_BROWSER_NAME: { type: "string", ru: "Браузер", en: "Browser" },
  CLIENT_BROWSER_VERSION: { type: "string", ru: "Версия браузера", en: "Browser version" },
  CLIENT_CITY: { type: "string", ru: "Город", en: "City" },
  CLIENT_COUNTRY: { type: "string", ru: "Страна", en: "Country" },
  CLIENT_IP: { type: "ip", ru: "IP клиента", en: "Client IP" },
  CLIENT_OS_NAME: { type: "string", ru: "ОС", en: "OS" },
  CLIENT_PROTO: { type: "string", ru: "Протокол", en: "Protocol" },
  CLIENT_REGION: { type: "string", ru: "Регион", en: "Region" },
  REQUEST_BODY: { type: "string", ru: "Тело запроса", en: "Request body" },
  REQUEST_HTTP_VERSION: { type: "string", ru: "Версия HTTP", en: "HTTP version" },
  REQUEST_METHOD: { type: "string", ru: "Метод", en: "Method" },
  REQUEST_PATH: { type: "string", ru: "Путь", en: "Path" },
  REQUEST_QUERY: { type: "string", ru: "Query", en: "Query" },
  REQUEST_SIZE: { type: "int", ru: "Размер запроса", en: "Request size" },
  REQUEST_URI: { type: "string", ru: "URI", en: "URI" },
  RESPONSE_BODY: { type: "string", ru: "Тело ответа", en: "Response body" },
  RESPONSE_SIZE: { type: "int", ru: "Размер ответа", en: "Response size" },
  RESPONSE_STATUS_CODE: { type: "int", ru: "Код ответа", en: "Status code" },
};

const RB_DICTS = {
  REQUEST_COOKIES: { ru: "Cookie", en: "Cookies" },
  REQUEST_GET: { ru: "GET-параметр", en: "GET parameter" },
  REQUEST_HEADERS: { ru: "Заголовок запроса", en: "Request header" },
  REQUEST_POST: { ru: "POST-параметр", en: "POST parameter" },
  RESPONSE_HEADERS: { ru: "Заголовок ответа", en: "Response header" },
  REQUEST_FILES: { ru: "Файл", en: "Uploaded file" },
};

const RB_MAPS = [
  "lowercase",
  "uppercase",
  "url_decode",
  "base64_decode",
  "hex_decode",
  "html_entity_decode",
  "length",
];

const RB_EXTRACTS = ["values", "keys", "filenames", "keys, values"];

const RB_OPS_STRING = ["matches", "matches_re", "==", "!=", "in", "contains", "is_empty", "is_set"];
const RB_OPS_INT = [">", "<", ">=", "<=", "==", "!=", "in", "between"];
const RB_OPS_IP = ["==", "!=", "in"];
const RB_OPS_DICT = ["matches", "matches_re", "==", "!=", "in", "contains", "exists", "is_empty", "is_set"];
const RB_OPS_UNARY = new Set(["exists", "is_empty", "is_set"]);

const RB_OP_LABELS = {
  ru: {
    matches: "подстрока",
    matches_re: "регулярное выражение",
    "==": "равно",
    "!=": "не равно",
    in: "входит в список",
    contains: "список входит",
    between: "между",
    exists: "существует",
    is_empty: "пусто",
    is_set: "задано",
    ">": "больше",
    "<": "меньше",
    ">=": "≥",
    "<=": "≤",
  },
  en: {
    matches: "substring",
    matches_re: "regex",
    "==": "equals",
    "!=": "not equals",
    in: "in list",
    contains: "list is contained",
    between: "between",
    exists: "exists",
    is_empty: "is empty",
    is_set: "is set",
    ">": ">",
    "<": "<",
    ">=": "≥",
    "<=": "≤",
  },
};

const RB_SOURCE_MAIN = [
  "REQUEST_METHOD",
  "REQUEST_URI",
  "REQUEST_PATH",
  "REQUEST_GET",
  "REQUEST_POST",
  "REQUEST_COOKIES",
  "REQUEST_HEADERS",
  "REQUEST_BODY",
  "REQUEST_FILES",
];

const RB_EXTRACT_NAMES = ["keys", "values", "filenames"];
const RB_DECODERS = ["url_decode", "html_entity_decode", "lowercase", "uppercase", "base64_decode", "hex_decode"];
const RB_CALL_RANK = {
  select: 1,
  extract: 2,
  map: 3,
  first: 4,
  any: 4,
  all: 4,
  json_path: 5,
  length: 6,
  exists: 7,
  is_empty: 7,
  is_set: 7,
};

const RB_COPY = {
  ru: {
    text: "Текст",
    graph: "Графика",
    note: "Карточка собирает тот же код, что пишут в правиле. Сохранение — кнопка Save.",
    addRule: "+ Условие",
    addGroup: "+ Группа",
    groupRows: "Сгруппировать",
    ungroup: "Разгруппировать",
    groupHint: "Нажмите соседние условия, затем «Готово»",
    groupDone: "Готово",
    groupCancel: "Отмена",
    andAll: "И — все",
    orAny: "ИЛИ — любое",
    andWord: "И",
    orWord: "ИЛИ",
    notWord: "НЕ",
    addVariable: "Добавить переменную",
    group: "Группа",
    level: "уровень",
    root: "Если",
    not: "не",
    groupNot: "не всю группу",
    empty: "Нет условий. Добавьте, где искать и с чем сравнивать.",
    raw: "Этот фрагмент конструктор не разбирает и запишет как есть",
    withTitle: "Общие шаблоны",
    withAdd: "+ Шаблон",
    withHint: "Длинное выражение пишется один раз и подставляется как @имя",
    templatesEmpty: "Нет шаблонов",
    comment: "Комментарий",
    commentPh: "Попадёт в код строками #",
    where: "Где искать",
    whereHint: "Несколько частей записываются через or с одним и тем же сравнением.",
    presetParams: "GET, POST и тело",
    presetAll: "Весь запрос",
    more: "Ещё поля",
    key: "Ключ",
    keyPh: "пусто — все ключи",
    keyRe: "ключ — регулярное выражение",
    mixed: "Ключ и список значений действуют на параметры, заголовки, cookie и файлы. URI, путь, метод и тело проверяются целиком.",
    take: "Что брать",
    values: "значения",
    keys: "ключи",
    filenames: "имена файлов",
    how: "Сколько совпадений",
    any: "любое",
    all: "все",
    first: "первое",
    maps: "Преобразования",
    addMap: "Добавить",
    op: "Сравнение",
    value: "Значение",
    regex: "регулярное выражение",
    plain: "текст",
    binding: "шаблон",
    toBinding: "Вынести в шаблон",
    bindingPh: "имя",
    patternPh: "~\"...\"",
    listPh: "по одному значению на строку",
    textPh: "текст",
    numberPh: "число",
    json: "JSONPath",
    jsonPh: "$ или $..*",
    length: "Сравнивать длину",
    extra: "Дополнительно",
    valueTo: "до",
    noneQuant: "без any/all",
  },
  en: {
    text: "Text",
    graph: "Graph",
    note: "The card writes the same rule code. Save stays the product button.",
    addRule: "+ Condition",
    addGroup: "+ Group",
    groupRows: "Group",
    ungroup: "Ungroup",
    groupHint: "Click neighboring conditions, then Done",
    groupDone: "Done",
    groupCancel: "Cancel",
    andAll: "AND — all",
    orAny: "OR — any",
    andWord: "AND",
    orWord: "OR",
    notWord: "NOT",
    addVariable: "Add variable",
    group: "Group",
    level: "level",
    root: "If",
    not: "not",
    groupNot: "negate group",
    empty: "No conditions yet.",
    raw: "This fragment is kept as written",
    withTitle: "Shared patterns",
    withAdd: "+ Pattern",
    withHint: "A long expression is written once and reused as @name",
    templatesEmpty: "No patterns",
    comment: "Comment",
    commentPh: "Stored as # lines",
    where: "Where",
    whereHint: "Several parts become one comparison joined with or.",
    presetParams: "GET, POST and body",
    presetAll: "Whole request",
    more: "More fields",
    key: "Key",
    keyPh: "empty — every key",
    keyRe: "key is a regex",
    mixed: "Key and extract apply to parameters, headers, cookies and files. URI, path, method and body are checked whole.",
    take: "Take",
    values: "values",
    keys: "keys",
    filenames: "filenames",
    how: "How many",
    any: "any",
    all: "all",
    first: "first",
    maps: "Transforms",
    addMap: "Add",
    op: "Compare",
    value: "Value",
    regex: "regex",
    plain: "text",
    binding: "pattern",
    toBinding: "Extract pattern",
    bindingPh: "name",
    patternPh: "~\"...\"",
    listPh: "one value per line",
    textPh: "text",
    numberPh: "number",
    json: "JSONPath",
    jsonPh: "$ or $..*",
    length: "Compare length",
    extra: "More",
    valueTo: "to",
    noneQuant: "no any/all",
  },
};

let ruleBuilderEnabled = false;
let ruleBuilderMode = "text";
let ruleBuilderStopped = false;
let ruleBuilderFrame = 0;
let ruleBuilderObserver = null;
let ruleBuilderTheme = null;
let ruleBuilderModel = emptyRuleModel();
let ruleBuilderSuspend = false;
let ruleBuilderPageReady = null;
let ruleBuilderCommitTimer = 0;
let ruleBuilderSynced = false;
let ruleBuilderPick = null;
let ruleBuilderMapsOpen = null;

function emptyGroup(join) {
  return { kind: "group", join: join === "or" ? "or" : "and", negate: false, items: [] };
}

function emptyRuleModel() {
  return { comments: "", with: [], root: emptyGroup("and") };
}

function defaultPredicate() {
  return {
    kind: "scalar",
    sources: ["REQUEST_URI"],
    variable: "REQUEST_URI",
    select: "",
    selectRegex: false,
    extract: ["values"],
    quantifier: "any",
    maps: [],
    jsonPaths: [],
    useFirst: false,
    useLength: false,
    op: "matches_re",
    arg: "",
    arg2: "",
    regex: true,
    negate: false,
  };
}

function rbIsDict(name) {
  return Boolean(RB_DICTS[name]);
}

function rbLabel(name) {
  const meta = RB_SCALARS[name] || RB_DICTS[name];
  const lang = ruleBuilderLang();
  return meta && meta[lang] ? meta[lang] : name;
}

function isSubjectName(name) {
  return Boolean(RB_SCALARS[name] || RB_DICTS[name] || /^@[A-Za-z_][A-Za-z0-9_]*$/.test(String(name || "")));
}

function predSources(pred) {
  if (pred && Array.isArray(pred.sources) && pred.sources.length) {
    const names = pred.sources.filter(isSubjectName);
    if (names.length) {
      return names;
    }
  }
  if (pred && pred.variable && isSubjectName(pred.variable)) {
    return [pred.variable];
  }
  return ["REQUEST_URI"];
}

function predExtract(pred) {
  const source = Array.isArray(pred && pred.extract) ? pred.extract : String((pred && pred.extract) || "values").split(",");
  const items = [];
  source.forEach((item) => {
    const name = String(item || "").toLowerCase().trim();
    if (RB_EXTRACT_NAMES.includes(name) && !items.includes(name)) {
      items.push(name);
    }
  });
  return items.length ? items : ["values"];
}

function refreshKind(pred) {
  if (!pred || pred.kind === "raw" || pred.kind === "group") {
    return;
  }
  const sources = predSources(pred);
  pred.sources = sources;
  pred.variable = sources[0];
  pred.kind = sources.some((name) => rbIsDict(name) || (pred.subjectDict && String(name).startsWith("@"))) ? "dict" : "scalar";
}

function walkPreds(node, visit) {
  if (!node) {
    return;
  }
  if (node.kind === "group") {
    (node.items || []).forEach((item) => walkPreds(item, visit));
    return;
  }
  visit(node);
}

function ruleBuilderAlive() {
  try {
    return Boolean(chrome.runtime && chrome.runtime.id);
  } catch (error) {
    return false;
  }
}

function ruleBuilderLang() {
  const lang = (document.documentElement.lang || "").toLowerCase();
  return lang.startsWith("en") ? "en" : "ru";
}

function ruleBuilderCopy() {
  return RB_COPY[ruleBuilderLang()];
}

function ruleBuilderField() {
  return document.querySelector(
    "ptaf-user-rule-base-form .field-code, ptaf-user-rule-form-card .field-code, ptaf-ddf-core-field.field-code"
  );
}

function ruleBuilderSlot() {
  const field = ruleBuilderField();
  if (!field) {
    return null;
  }
  // Stay inside field-code so Angular form structure is not broken.
  return field.querySelector(".input") || field;
}

function opLabel(name) {
  if (name === "matches_re") {
    return "matches ~";
  }
  if (RB_OPS_UNARY.has(name)) {
    return `${name}()`;
  }
  return name;
}

function formatSelectDisplay(pred) {
  if (!RB_DICTS[pred.variable]) {
    return "";
  }
  const select = String(pred.select == null ? "" : pred.select).trim();
  if (!select) {
    return "";
  }
  if (select.startsWith("@")) {
    return select;
  }
  if (pred.selectRegex) {
    return `~"${select}"`;
  }
  return `"${select}"`;
}

function applySelectInput(pred, text) {
  const raw = String(text || "").trim();
  if (!raw) {
    pred.select = "";
    pred.selectRegex = false;
    return;
  }
  if (raw.startsWith("@")) {
    pred.select = raw;
    pred.selectRegex = false;
    return;
  }
  if (raw.startsWith("~")) {
    const lit = parseDslLiteral(raw.includes("\"") ? raw : `~"${raw.slice(1)}"`);
    pred.select = lit.value;
    pred.selectRegex = true;
    return;
  }
  if (raw.startsWith("\"") && raw.endsWith("\"")) {
    pred.select = parseDslLiteral(raw).value;
    pred.selectRegex = false;
    return;
  }
  pred.select = raw;
  pred.selectRegex = false;
}

function formatArgDisplay(pred) {
  if (RB_OPS_UNARY.has(pred.op)) {
    return "";
  }
  const arg = String(pred.arg == null ? "" : pred.arg);
  if (pred.op === "between") {
    return arg;
  }
  if (pred.op === "matches_re" || pred.regex) {
    return `~"${arg}"`;
  }
  if (pred.op === "in" || pred.op === "contains") {
    if (arg.trim().startsWith("@@") || arg.trim().startsWith("[")) {
      return arg.trim();
    }
    const items = splitListArg(arg);
    if (items.length === 1 && items[0].startsWith("@@")) {
      return items[0];
    }
    const meta = RB_SCALARS[pred.variable];
    const asInt = Boolean(meta && (meta.type === "int" || meta.type === "ip")) || pred.useLength;
    return formatListArg(items, asInt);
  }
  if (arg.trim().startsWith("@") || arg.trim().startsWith("@@")) {
    return arg.trim();
  }
  const meta = RB_SCALARS[pred.variable];
  if ((meta && meta.type === "int") || pred.useLength || pred.op === ">" || pred.op === "<" || pred.op === ">=" || pred.op === "<=") {
    return arg;
  }
  if (meta && meta.type === "ip") {
    return arg;
  }
  if (!arg) {
    return "";
  }
  if ((arg.startsWith("\"") && arg.endsWith("\"")) || (arg.startsWith("~\"") && arg.endsWith("\""))) {
    return arg;
  }
  return `"${arg}"`;
}

function applyArgInput(pred, text) {
  const raw = String(text || "").trim();
  if (!raw) {
    pred.arg = "";
    pred.regex = false;
    return;
  }
  if (raw.startsWith("~")) {
    const lit = parseDslLiteral(raw.includes("\"") ? raw : `~"${raw.slice(1)}"`);
    pred.arg = lit.value;
    pred.regex = true;
    if (pred.op === "matches") {
      pred.op = "matches_re";
    }
    return;
  }
  if (raw.startsWith("[") && raw.endsWith("]")) {
    const lit = parseDslLiteral(raw);
    pred.arg = lit.value;
    pred.regex = false;
    return;
  }
  if (raw.startsWith("\"") && raw.endsWith("\"")) {
    pred.arg = parseDslLiteral(raw).value;
    pred.regex = false;
    return;
  }
  pred.arg = raw;
  pred.regex = false;
}

function injectRuleBuilderPage() {
  if (typeof isPtafUi !== "function" || !isPtafUi()) {
    return Promise.resolve(false);
  }
  if (ruleBuilderPageReady) {
    return ruleBuilderPageReady;
  }
  ruleBuilderPageReady = new Promise((resolve) => {
    try {
      if (document.documentElement.dataset.ptafRbPage === "2") {
        resolve(true);
        return;
      }
      const script = document.createElement("script");
      script.src = chrome.runtime.getURL("content/rule-builder-page.js");
      script.onload = () => {
        document.documentElement.dataset.ptafRbPage = "2";
        resolve(true);
      };
      script.onerror = () => resolve(false);
      (document.documentElement || document.head).append(script);
    } catch (error) {
      resolve(false);
    }
  });
  return ruleBuilderPageReady;
}

function pageRuleCommand(op, text) {
  const root = document.documentElement;
  if (!root) {
    return null;
  }
  root.removeAttribute("data-ptaf-rb-result");
  root.setAttribute("data-ptaf-rb-op", op);
  if (op === "write") {
    root.setAttribute("data-ptaf-rb-text", text == null ? "" : text);
  }
  root.dispatchEvent(new Event("ptaf-rule-builder-command"));
  const result = root.getAttribute("data-ptaf-rb-result");
  const value = root.getAttribute("data-ptaf-rb-text") || "";
  root.removeAttribute("data-ptaf-rb-op");
  root.removeAttribute("data-ptaf-rb-result");
  if (op !== "write") {
    root.removeAttribute("data-ptaf-rb-text");
  }
  if (result == null) {
    return null;
  }
  return { ok: result === "1", text: value };
}

async function readRuleCode() {
  await injectRuleBuilderPage();
  const page = pageRuleCommand("read");
  if (page && page.ok) {
    ruleBuilderSynced = true;
    return page.text;
  }
  return null;
}

async function writeRuleCode(text) {
  await injectRuleBuilderPage();
  const page = pageRuleCommand("write", text);
  return Boolean(page && page.ok);
}

async function setRuleEditorHidden(hidden) {
  await injectRuleBuilderPage();
  pageRuleCommand(hidden ? "hide" : "show");
}

function escapeDslString(value) {
  return String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

function quoteDslInterior(value) {
  const text = String(value == null ? "" : value);
  let out = "";
  for (let index = 0; index < text.length; index += 1) {
    const ch = text[index];
    if (ch === "\\") {
      out += ch;
      if (index + 1 < text.length) {
        out += text[index + 1];
        index += 1;
      }
      continue;
    }
    if (ch === "\"") {
      out += "\\\"";
      continue;
    }
    out += ch;
  }
  return out;
}

function splitListArg(text) {
  return String(text || "")
    .split(/\r?\n|,/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function formatListArg(items, asInt) {
  if (asInt) {
    return `[${items.join(", ")}]`;
  }
  return `[${items.map((item) => (item.startsWith("@@") || item.startsWith("@") ? item : `"${quoteDslInterior(item)}"`)).join(", ")}]`;
}

function listItems(text) {
  const raw = String(text || "");
  const parts = raw.includes("\n") ? raw.split(/\r?\n/) : raw.split(/,|\r?\n/);
  return parts.map((part) => part.trim()).filter(Boolean);
}

function formatDslArg(pred) {
  const arg = String(pred.arg == null ? "" : pred.arg).trim();
  if (RB_OPS_UNARY.has(pred.op)) {
    return "";
  }
  if (pred.op === "matches_re" || pred.regex) {
    if (arg.startsWith("@")) {
      return arg;
    }
    return `~"${quoteDslInterior(pred.arg)}"`;
  }
  if (arg.startsWith("@@") || arg.startsWith("@")) {
    return arg;
  }
  if (pred.op === "between") {
    const low = String(pred.arg == null ? "" : pred.arg).trim() || "0";
    const high = String(pred.arg2 == null ? "" : pred.arg2).trim() || "0";
    return `${low} and ${high}`;
  }
  if (pred.op === "in" || pred.op === "contains") {
    const items = listItems(pred.arg);
    const primary = predSources(pred)[0];
    const meta = RB_SCALARS[primary];
    const asInt = Boolean(meta && (meta.type === "int" || meta.type === "ip")) || pred.useLength;
    if (items.length === 1 && (items[0].startsWith("@@") || items[0].startsWith("@"))) {
      return items[0];
    }
    return formatListArg(items, asInt);
  }
  const primary = predSources(pred)[0];
  const meta = RB_SCALARS[primary];
  if ((meta && meta.type === "int") || pred.useLength || pred.op === ">" || pred.op === "<" || pred.op === ">=" || pred.op === "<=") {
    return String(pred.arg).trim();
  }
  if (meta && meta.type === "ip") {
    return arg;
  }
  if (!arg) {
    return "\"\"";
  }
  return `"${quoteDslInterior(pred.arg)}"`;
}

function formatSelectArg(pred) {
  const select = String(pred.select == null ? "" : pred.select).trim();
  if (select.startsWith("@")) {
    return select;
  }
  if (pred.selectRegex) {
    return `~"${quoteDslInterior(pred.select)}"`;
  }
  return `"${quoteDslInterior(pred.select)}"`;
}

function formatExtract(list) {
  const items = [];
  (list || []).forEach((item) => {
    const name = String(item || "").toLowerCase().trim();
    if (RB_EXTRACT_NAMES.includes(name) && !items.includes(name)) {
      items.push(name);
    }
  });
  return (items.length ? items : ["values"]).join(", ");
}

function quantifierOf(pred) {
  if (!pred || pred.useLength || RB_OPS_UNARY.has(pred.op)) {
    return "";
  }
  if (pred.useFirst || pred.quantifier === "first") {
    return "first";
  }
  if (pred.quantifier === "all" || pred.quantifier === "any") {
    return pred.quantifier;
  }
  if (pred.quantifier === "none") {
    return "";
  }
  return "any";
}

function chainCallText(pred, slot) {
  if (slot === "select") {
    if (!String(pred.select || "").trim() && !pred.selectRegex) {
      return [];
    }
    return [`select(${formatSelectArg(pred)})`];
  }
  if (slot === "extract") {
    return [`extract(${formatExtract(predExtract(pred))})`];
  }
  if (slot === "map") {
    const maps = (pred.maps || []).map((item) => String(item || "").toLowerCase()).filter((item) => RB_MAPS.includes(item));
    return maps.length ? [`map(${maps.join(", ")})`] : [];
  }
  if (slot === "quant") {
    const quant = quantifierOf(pred);
    return quant ? [`${quant}()`] : [];
  }
  if (slot === "json") {
    return (pred.jsonPaths || []).map((path) => String(path || "").trim()).filter(Boolean).map((text) => `json_path("${quoteDslInterior(text)}")`);
  }
  if (slot === "length") {
    return ["length()"];
  }
  return [];
}

function formatPredicateText(subject, calls, tail) {
  let text = subject;
  (calls || []).forEach((call) => {
    text += ` . ${call}`;
  });
  return tail ? `${text} ${tail}` : text;
}

function compileOne(pred, variable) {
  if (pred.calls && pred.calls.length) {
    return compileFromCalls(pred, variable);
  }
  const dict = rbIsDict(variable) || (pred.subjectDict && String(variable).startsWith("@"));
  const steps = activeChain(pred);
  const bareUnary = dict && (pred.op === "exists" || ((pred.op === "is_empty" || pred.op === "is_set") && !pred.extractSeen));
  if (bareUnary && !steps.length) {
    return formatPredicateText(variable, [`${pred.op}()`], "");
  }
  const calls = [];
  steps.forEach((slot) => {
    chainCallText(pred, slot).forEach((call) => calls.push(call));
  });
  if (pred.op === "exists" && dict) {
    calls.push("exists()");
    return formatPredicateText(variable, calls, "");
  }
  if (RB_OPS_UNARY.has(pred.op)) {
    calls.push(`${pred.op}()`);
    return formatPredicateText(variable, calls, "");
  }
  const op = pred.op === "matches_re" ? "matches" : pred.op;
  return formatPredicateText(variable, calls, `${op} ${formatDslArg(pred)}`);
}

function compileFromCalls(pred, variable) {
  const calls = [];
  let closed = false;
  const dictLike = rbIsDict(variable) || (pred.subjectDict && String(variable).startsWith("@"));
  (pred.calls || []).forEach((call) => {
    if (!dictLike && (call.name === "extract" || call.name === "any" || call.name === "all")) {
      return;
    }
    const args = (call.args || []).join(", ");
    calls.push(`${call.name}(${args})`);
    if (call.name === "exists" || call.name === "is_empty" || call.name === "is_set") {
      closed = true;
    }
  });
  if (RB_OPS_UNARY.has(pred.op)) {
    const last = calls[calls.length - 1] || "";
    if (last !== `${pred.op}()`) {
      calls.push(`${pred.op}()`);
    }
    return formatPredicateText(variable, calls, "");
  }
  if (closed) {
    return formatPredicateText(variable, calls, "");
  }
  const op = pred.op === "matches_re" ? "matches" : pred.op;
  return formatPredicateText(variable, calls, `${op} ${formatDslArg(pred)}`);
}

function compilePredicateLines(pred) {
  if (!pred || pred.kind === "raw") {
    const raw = String((pred && pred.raw) || "").trim();
    return raw ? [raw] : [];
  }
  refreshKind(pred);
  return predSources(pred).map((name) => compileOne(pred, name)).filter(Boolean);
}

function indentBlock(text, pad) {
  return String(text || "").split("\n").map((line) => `${pad}${line}`).join("\n");
}

function wrapParen(text) {
  if (!String(text || "").includes("\n")) {
    return `(${text})`;
  }
  return `(\n${indentBlock(text, "  ")}\n)`;
}

function formatNot(text) {
  return `not\n${text}`;
}

function attachLink(link, text) {
  const source = String(text || "");
  if (source.startsWith("not\n")) {
    return `${link} not\n${source.slice(4)}`;
  }
  return `${link}\n${source}`;
}

function linkOf(item, fallback) {
  if (item && item.link === "and") {
    return "and";
  }
  if (item && item.link === "or") {
    return "or";
  }
  return fallback === "and" ? "and" : "or";
}

function formatGroup(group, parentJoin) {
  const fallback = group && group.join === "and" ? "and" : "or";
  const nested = parentJoin != null;
  const parts = [];
  ((group && group.items) || []).forEach((item, index) => {
    if (!item) {
      return;
    }
    const link = index === 0 ? fallback : linkOf(item, fallback);
    if (item.kind === "group") {
      const text = formatGroup(item, link);
      if (text) {
        parts.push({ text, link });
      }
      return;
    }
    const pieces = compilePredicateLines(item);
    if (!pieces.length) {
      return;
    }
    if (item.negate) {
      const inner = pieces.length === 1
        ? pieces[0]
        : pieces.map((part, pieceIndex) => (pieceIndex === 0 ? part : `or\n${part}`)).join("\n");
      parts.push({ text: formatNot(pieces.length === 1 ? inner : wrapParen(inner)), link });
      return;
    }
    if (pieces.length > 1 && link !== "or") {
      const inner = pieces.map((part, pieceIndex) => (pieceIndex === 0 ? part : `or\n${part}`)).join("\n");
      parts.push({ text: wrapParen(inner), link });
      return;
    }
    pieces.forEach((part) => parts.push({ text: part, link }));
  });
  if (!parts.length) {
    return "";
  }
  const joined = parts.map((part, index) => (index === 0 ? part.text : attachLink(part.link, part.text))).join("\n");
  if (group && group.negate) {
    return formatNot(wrapParen(joined));
  }
  if (nested && group.explicit) {
    return wrapParen(joined);
  }
  return joined;
}

function compileWithValue(item) {
  const value = item.value == null ? "" : String(item.value);
  if (item.regex || value.trim().startsWith("~")) {
    const body = value.trim().startsWith("~") ? readBindingEditor(value).value : value;
    return `~"${quoteDslInterior(body)}"`;
  }
  if (item.literal) {
    return String(item.value || "").trim();
  }
  return `"${quoteDslInterior(item.value == null ? "" : item.value)}"`;
}

function compileWithBlock(items) {
  const locals = (items || []).filter((item) => item && (item.rawLine || String(item.name || "").trim()));
  if (!locals.length) {
    return "";
  }
  const lines = ["with"];
  locals.forEach((item, index) => {
    const comma = index < locals.length - 1 ? "," : "";
    if (item.rawLine) {
      lines.push(`  ${String(item.value || "").trim()}${comma}`);
      return;
    }
    const name = String(item.name || "").replace(/^@/, "").trim();
    lines.push(`  @${name} = ${compileWithValue(item)}${comma}`);
  });
  return lines.join("\n");
}

function compileComments(text) {
  return String(text || "")
    .split(/\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => (line.startsWith("#") ? line : `# ${line}`))
    .join("\n");
}

function compileRuleModel(model) {
  const source = model || emptyRuleModel();
  markRegexRefs(source);
  const blocks = [];
  const comments = compileComments(source.comments);
  if (comments) {
    blocks.push(comments);
  }
  const locals = compileWithBlock(source.with);
  if (locals) {
    blocks.push(locals);
  }
  const body = formatGroup(source.root || emptyGroup("and"), null);
  if (body) {
    const lines = body.split("\n").map((line, index) => (index === 0 ? `if ${line}` : line));
    blocks.push(lines.join("\n"));
  }
  return blocks.join("\n");
}

function markRegexRefs(model) {
  walkPreds(model && model.root, (pred) => {
    if (!pred || pred.kind === "raw" || pred.kind === "group") {
      return;
    }
    if (pred.op !== "matches_re" && !pred.regex) {
      return;
    }
    const arg = String(pred.arg || "").trim();
    if (!/^@[A-Za-z_][A-Za-z0-9_]*$/.test(arg)) {
      return;
    }
    const binding = (model.with || []).find((item) => item && item.name === arg.slice(1));
    if (binding && !binding.rawLine) {
      binding.regex = true;
    }
  });
}

function flattenWs(source) {
  const text = String(source || "").replace(/\u00a0/g, " ");
  let out = "";
  let inString = false;
  let escape = false;
  let pending = false;
  for (let index = 0; index < text.length; index += 1) {
    const ch = text[index];
    if (inString) {
      out += ch;
      if (escape) {
        escape = false;
      } else if (ch === "\\") {
        escape = true;
      } else if (ch === "\"") {
        inString = false;
      }
      continue;
    }
    if (ch === "\"") {
      if (pending && out) {
        out += " ";
      }
      pending = false;
      inString = true;
      out += ch;
      continue;
    }
    if (/\s/.test(ch)) {
      pending = true;
      continue;
    }
    if (pending && out) {
      out += " ";
    }
    pending = false;
    out += ch;
  }
  return out.trim();
}

function separateComments(code) {
  const source = String(code || "").replace(/\u00a0/g, " ");
  const comments = [];
  let out = "";
  let inString = false;
  let escape = false;
  let lineStart = 0;
  for (let index = 0; index < source.length; index += 1) {
    const ch = source[index];
    if (inString) {
      out += ch;
      if (escape) {
        escape = false;
      } else if (ch === "\\") {
        escape = true;
      } else if (ch === "\"") {
        inString = false;
      }
      if (ch === "\n") {
        lineStart = out.length;
      }
      continue;
    }
    if (ch === "\"") {
      inString = true;
      out += ch;
      continue;
    }
    if (ch === "/" && source[index + 1] === "*") {
      index += 2;
      while (index < source.length && !(source[index] === "*" && source[index + 1] === "/")) {
        index += 1;
      }
      if (index < source.length) {
        index += 1;
      }
      out += " ";
      continue;
    }
    if (ch === "#") {
      const line = out.slice(lineStart);
      const commentOnly = line.trim() === "";
      let end = index + 1;
      while (end < source.length && source[end] !== "\n") {
        end += 1;
      }
      if (commentOnly) {
        const text = source.slice(index, end).trim();
        if (text) {
          comments.push(text);
        }
        out = out.slice(0, lineStart);
      }
      index = end - 1;
      continue;
    }
    out += ch;
    if (ch === "\n") {
      lineStart = out.length;
    }
  }
  return { comments: comments.join("\n"), code: out };
}

function findIfKeyword(source, from) {
  let inString = false;
  let escape = false;
  for (let index = from; index < source.length; index += 1) {
    const ch = source[index];
    if (inString) {
      if (escape) {
        escape = false;
      } else if (ch === "\\") {
        escape = true;
      } else if (ch === "\"") {
        inString = false;
      }
      continue;
    }
    if (ch === "\"") {
      inString = true;
      continue;
    }
    if ((index === 0 || /\W/.test(source[index - 1])) && /^if\b/i.test(source.slice(index))) {
      return index;
    }
  }
  return -1;
}

function splitWithAndIf(text) {
  const source = String(text || "").trim();
  if (/^if\b/i.test(source)) {
    return { withPart: "", ifPart: source.replace(/^if\b/i, "") };
  }
  const withMatch = source.match(/^with\b/i);
  if (!withMatch) {
    return null;
  }
  const ifAt = findIfKeyword(source, withMatch[0].length);
  if (ifAt < 0) {
    return { withPart: source.slice(withMatch[0].length), ifPart: "" };
  }
  return {
    withPart: source.slice(withMatch[0].length, ifAt),
    ifPart: source.slice(ifAt).replace(/^if\b/i, ""),
  };
}

function parseDslLiteral(token) {
  const text = String(token || "").trim();
  if (/^@[A-Za-z_][A-Za-z0-9_]*$/.test(text)) {
    return { regex: false, value: text, ref: true };
  }
  if (text.startsWith("~\"") && text.endsWith("\"")) {
    return { regex: true, value: text.slice(2, -1) };
  }
  if (text.startsWith("\"") && text.endsWith("\"")) {
    return { regex: false, value: text.slice(1, -1) };
  }
  if (text.startsWith("[") && text.endsWith("]")) {
    const inner = text.slice(1, -1);
    const items = [];
    const re = /"(?:\\.|[^"\\])*"|[^,\s]+/g;
    let match;
    while ((match = re.exec(inner))) {
      const part = match[0];
      if (part.startsWith("\"")) {
        items.push(part.slice(1, -1));
      } else {
        items.push(part);
      }
    }
    return { regex: false, value: items.join("\n"), list: true };
  }
  return { regex: false, value: text };
}

function normalizeRuleOp(op, argLit) {
  let next = String(op || "").toLowerCase();
  if (next === "eq") next = "==";
  if (next === "ne") next = "!=";
  if (next === "gt") next = ">";
  if (next === "lt") next = "<";
  if (next === "ge") next = ">=";
  if (next === "le") next = "<=";
  if (next === "matches" && argLit && argLit.regex) next = "matches_re";
  return next;
}

function splitTopLevel(text, joiner) {
  const source = String(text || "");
  const parts = [];
  let depth = 0;
  let inString = false;
  let escape = false;
  let start = 0;
  const needle = ` ${joiner} `;
  const lower = source.toLowerCase();
  for (let index = 0; index < source.length; index += 1) {
    const ch = source[index];
    if (inString) {
      if (escape) {
        escape = false;
      } else if (ch === "\\") {
        escape = true;
      } else if (ch === "\"") {
        inString = false;
      }
      continue;
    }
    if (ch === "\"") {
      inString = true;
      continue;
    }
    if (ch === "(") {
      depth += 1;
      continue;
    }
    if (ch === ")") {
      depth = Math.max(0, depth - 1);
      continue;
    }
    if (depth !== 0) {
      continue;
    }
    if (lower.slice(index, index + needle.length) === needle) {
      parts.push(source.slice(start, index).trim());
      index += needle.length - 1;
      start = index + 1;
    }
  }
  parts.push(source.slice(start).trim());
  return parts.filter(Boolean);
}

function splitWithBindings(bindings) {
  const source = String(bindings || "");
  const items = [];
  let depth = 0;
  let inString = false;
  let escape = false;
  let start = 0;
  for (let index = 0; index < source.length; index += 1) {
    const ch = source[index];
    if (inString) {
      if (escape) {
        escape = false;
      } else if (ch === "\\") {
        escape = true;
      } else if (ch === "\"") {
        inString = false;
      }
      continue;
    }
    if (ch === "\"") {
      inString = true;
      continue;
    }
    if (ch === "(") {
      depth += 1;
      continue;
    }
    if (ch === ")") {
      depth = Math.max(0, depth - 1);
      continue;
    }
    if (ch === "," && depth === 0) {
      items.push(source.slice(start, index).trim());
      start = index + 1;
    }
  }
  items.push(source.slice(start).trim());
  return items.filter(Boolean);
}

function unwrapParens(text) {
  let value = String(text || "").trim();
  while (value.startsWith("(") && value.endsWith(")")) {
    let depth = 0;
    let inString = false;
    let escape = false;
    let wraps = true;
    for (let index = 0; index < value.length; index += 1) {
      const ch = value[index];
      if (inString) {
        if (escape) {
          escape = false;
        } else if (ch === "\\") {
          escape = true;
        } else if (ch === "\"") {
          inString = false;
        }
        continue;
      }
      if (ch === "\"") {
        inString = true;
        continue;
      }
      if (ch === "(") {
        depth += 1;
      } else if (ch === ")") {
        depth -= 1;
        if (depth === 0 && index !== value.length - 1) {
          wraps = false;
          break;
        }
      }
    }
    if (!wraps || depth !== 0) {
      break;
    }
    value = value.slice(1, -1).trim();
  }
  return value;
}

function readWrappedParen(text) {
  if (!String(text || "").startsWith("(")) {
    return null;
  }
  let depth = 0;
  let inString = false;
  let escape = false;
  for (let index = 0; index < text.length; index += 1) {
    const ch = text[index];
    if (inString) {
      if (escape) {
        escape = false;
      } else if (ch === "\\") {
        escape = true;
      } else if (ch === "\"") {
        inString = false;
      }
      continue;
    }
    if (ch === "\"") {
      inString = true;
      continue;
    }
    if (ch === "(") {
      depth += 1;
      continue;
    }
    if (ch === ")") {
      depth -= 1;
      if (depth === 0) {
        return { inner: text.slice(1, index), end: index };
      }
    }
  }
  return null;
}

function matchLeadingNot(text) {
  const match = String(text || "").match(/^not\b\s*/i);
  if (!match) {
    return null;
  }
  const rest = text.slice(match[0].length).trim();
  if (!rest.startsWith("(")) {
    return null;
  }
  const wrapped = readWrappedParen(rest);
  if (!wrapped || rest.slice(wrapped.end + 1).trim()) {
    return null;
  }
  return wrapped.inner.trim();
}

function parseCallArgs(raw) {
  const text = String(raw || "").trim();
  if (!text) {
    return [];
  }
  const parts = [];
  let depth = 0;
  let inString = false;
  let escape = false;
  let start = 0;
  for (let index = 0; index < text.length; index += 1) {
    const ch = text[index];
    if (inString) {
      if (escape) {
        escape = false;
      } else if (ch === "\\") {
        escape = true;
      } else if (ch === "\"") {
        inString = false;
      }
      continue;
    }
    if (ch === "\"") {
      inString = true;
      continue;
    }
    if (ch === "(") {
      depth += 1;
      continue;
    }
    if (ch === ")") {
      depth = Math.max(0, depth - 1);
      continue;
    }
    if (ch === "," && depth === 0) {
      parts.push(text.slice(start, index).trim());
      start = index + 1;
    }
  }
  parts.push(text.slice(start).trim());
  return parts.filter((item) => item !== "");
}

function parseFunctionChain(text) {
  const source = String(text || "").trim();
  const calls = [];
  let index = 0;
  while (index < source.length) {
    const start = source.slice(index).match(/^\s*\.\s*([A-Za-z_][A-Za-z0-9_]*)\s*/);
    if (!start) {
      break;
    }
    index += start[0].length;
    let args = [];
    if (source[index] === "(") {
      let depth = 0;
      let inString = false;
      let escape = false;
      const argStart = index + 1;
      let end = -1;
      for (let cursor = index; cursor < source.length; cursor += 1) {
        const ch = source[cursor];
        if (inString) {
          if (escape) {
            escape = false;
          } else if (ch === "\\") {
            escape = true;
          } else if (ch === "\"") {
            inString = false;
          }
          continue;
        }
        if (ch === "\"") {
          inString = true;
          continue;
        }
        if (ch === "(") {
          depth += 1;
          continue;
        }
        if (ch === ")") {
          depth -= 1;
          if (depth === 0) {
            end = cursor;
            break;
          }
        }
      }
      if (end < 0) {
        break;
      }
      args = parseCallArgs(source.slice(argStart, end));
      index = end + 1;
    }
    calls.push({ name: start[1].toLowerCase(), args });
  }
  return { calls, rest: source.slice(index).trim() };
}

function initialShape(variable, hint) {
  if (variable === "REQUEST_FILES") {
    return { shape: "files", type: "string" };
  }
  if (RB_DICTS[variable] || (hint && hint.dict)) {
    return { shape: "dict", type: "string" };
  }
  const meta = RB_SCALARS[variable];
  if (meta && meta.type === "int") {
    return { shape: "int", type: "int" };
  }
  if (meta && meta.type === "ip") {
    return { shape: "ip", type: "ip" };
  }
  if (meta) {
    return { shape: "scalar", type: "string" };
  }
  if (hint && hint.type === "int") {
    return { shape: "int", type: "int" };
  }
  if (hint && hint.type === "ip") {
    return { shape: "ip", type: "ip" };
  }
  return { shape: "scalar", type: "string" };
}

function chainFits(calls, start) {
  let shape = start.shape;
  let type = start.type;
  let selects = 0;
  let closed = false;
  let scalarAlias = false;
  for (let index = 0; index < calls.length; index += 1) {
    const call = calls[index];
    const name = call.name;
    if (closed) {
      return null;
    }
    if (name === "select") {
      if ((shape !== "dict" && shape !== "files") || call.args.length !== 1) {
        return null;
      }
      selects += 1;
      if (selects > 1) {
        return null;
      }
      continue;
    }
    if (name === "extract") {
      const names = call.args.map((item) => String(item || "").toLowerCase());
      if (!names.length || names.some((item) => !RB_EXTRACT_NAMES.includes(item))) {
        return null;
      }
      if (shape === "scalar" && names.length === 1 && names[0] === "values") {
        scalarAlias = true;
        continue;
      }
      if (shape !== "dict" && shape !== "files") {
        return null;
      }
      shape = "list";
      type = "string";
      continue;
    }
    if (name === "map") {
      const args = call.args.map((item) => String(item || "").toLowerCase());
      if (!args.length || args.some((item) => !RB_MAPS.includes(item))) {
        return null;
      }
      if (shape === "dict" || shape === "files") {
        continue;
      }
      if (shape !== "list" && shape !== "scalar") {
        return null;
      }
      if (args[args.length - 1] === "length") {
        type = "int";
        if (shape === "scalar") {
          shape = "int";
        }
      }
      continue;
    }
    if (name === "length") {
      if (call.args.length || shape === "ip") {
        return null;
      }
      shape = "int";
      type = "int";
      continue;
    }
    if (name === "first") {
      if (shape !== "list" || call.args.length) {
        return null;
      }
      shape = type === "int" ? "int" : "scalar";
      continue;
    }
    if (name === "json_path") {
      if (shape !== "scalar" || call.args.length !== 1) {
        return null;
      }
      continue;
    }
    if (name === "any" || name === "all") {
      if (scalarAlias && shape === "scalar" && !call.args.length) {
        continue;
      }
      if (shape !== "list" || call.args.length) {
        return null;
      }
      closed = true;
      shape = type === "int" ? "int" : "scalar";
      continue;
    }
    if (name === "exists") {
      if (call.args.length || (shape !== "dict" && shape !== "files" && shape !== "list")) {
        return null;
      }
      closed = true;
      shape = "vector";
      continue;
    }
    if (name === "is_empty") {
      if (call.args.length || shape !== "scalar") {
        return null;
      }
      closed = true;
      shape = "scalar";
      continue;
    }
    if (name === "is_set") {
      if (call.args.length || (shape !== "scalar" && shape !== "int" && shape !== "ip")) {
        return null;
      }
      closed = true;
      continue;
    }
    return null;
  }
  return { shape, type };
}

function chainKey(pred) {
  return JSON.stringify({
    op: pred.op,
    arg: String(pred.arg == null ? "" : pred.arg),
    arg2: String(pred.arg2 == null ? "" : pred.arg2),
    regex: Boolean(pred.regex),
    select: String(pred.select || ""),
    selectRegex: Boolean(pred.selectRegex),
    maps: pred.maps || [],
    calls: (pred.calls || []).map((call) => `${call.name}(${(call.args || []).join(",")})`),
    jsonPaths: pred.jsonPaths || [],
    useLength: Boolean(pred.useLength),
    useFirst: Boolean(pred.useFirst),
  });
}

function canMergeSources(left, right) {
  if (!left || !right || left.kind === "raw" || right.kind === "raw" || left.negate || right.negate) {
    return false;
  }
  if (chainKey(left) !== chainKey(right)) {
    return false;
  }
  const leftDict = rbIsDict(predSources(left)[0]);
  const rightDict = rbIsDict(predSources(right)[0]);
  if (leftDict && rightDict) {
    return JSON.stringify(predExtract(left)) === JSON.stringify(predExtract(right))
      && quantifierOf(left) === quantifierOf(right);
  }
  if (!leftDict && !rightDict) {
    return true;
  }
  if (left.useLength || right.useLength || left.useFirst || right.useFirst || left.select || right.select) {
    return false;
  }
  const dict = leftDict ? left : right;
  return JSON.stringify(predExtract(dict)) === JSON.stringify(["values"]) && quantifierOf(dict) === "any";
}

function collapseOrSources(group) {
  if (!group || group.join !== "or") {
    return;
  }
  const next = [];
  (group.items || []).forEach((item) => {
    const prev = next[next.length - 1];
    if (prev && canMergeSources(prev, item)) {
      predSources(item).forEach((name) => {
        if (!prev.sources.includes(name)) {
          prev.sources.push(name);
        }
      });
      refreshKind(prev);
      return;
    }
    next.push(item);
  });
  group.items = next;
}

function parsePredicateChunk(chunk, shapes) {
  let text = flattenWs(chunk);
  if (!text) {
    return null;
  }
  const original = text;
  let negate = false;
  const notMatch = text.match(/^not\s*\((.*)\)\s*$/i) || text.match(/^not\s+(.+)$/i);
  if (notMatch) {
    negate = true;
    text = notMatch[1].trim();
  }
  const head = text.match(/^(@[A-Za-z_][A-Za-z0-9_]*|(?:CLIENT|REQUEST|RESPONSE)_[A-Z0-9_]+)\b([\s\S]*)$/i);
  if (!head) {
    return { kind: "raw", raw: original };
  }
  const variable = head[1].startsWith("@") ? head[1] : head[1].toUpperCase();
  const hint = variable.startsWith("@") && shapes ? shapes[variable.slice(1)] : null;
  if (!variable.startsWith("@") && !RB_DICTS[variable] && !RB_SCALARS[variable]) {
    return { kind: "raw", raw: original };
  }
  const pred = defaultPredicate();
  pred.sources = [variable];
  pred.variable = variable;
  pred.negate = negate;
  pred.maps = [];
  pred.jsonPaths = [];
  pred.quantifier = "none";
  pred.useFirst = false;
  pred.useLength = false;
  pred.select = "";
  pred.selectRegex = false;
  pred.extract = ["values"];
  pred.extractSeen = false;
  pred.regex = false;
  pred.op = "matches";
  pred.calls = [];
  const tail = String(head[2] || "").trim();
  let rest = tail;
  let calls = [];
  if (tail.startsWith(".")) {
    const parsed = parseFunctionChain(tail);
    calls = parsed.calls;
    rest = parsed.rest;
  }
  const subjectDict = Boolean(
    RB_DICTS[variable]
    || (hint && hint.dict)
    || (variable.startsWith("@") && calls.some((call) => call.name === "select" || call.name === "extract" || call.name === "exists"))
  );
  pred.subjectDict = subjectDict;
  const fitted = chainFits(calls, initialShape(variable, { dict: subjectDict, type: hint && hint.type }));
  if (!fitted) {
    return { kind: "raw", raw: original };
  }
  pred.calls = calls;
  pred.valueShape = fitted.shape;
  pred.valueType = fitted.type;
  calls.forEach((call) => {
    if (call.name === "select") {
      const lit = parseDslLiteral(call.args[0]);
      pred.select = lit.value;
      pred.selectRegex = Boolean(lit.regex);
      pred.selectSeen = true;
      return;
    }
    if (call.name === "extract") {
      pred.extract = call.args.map((item) => item.toLowerCase());
      pred.extractSeen = true;
      return;
    }
    if (call.name === "map") {
      call.args.forEach((item) => pred.maps.push(item.toLowerCase()));
      return;
    }
    if (call.name === "json_path") {
      pred.jsonPaths.push(parseDslLiteral(call.args[0]).value);
      return;
    }
    if (call.name === "any" || call.name === "all") {
      pred.quantifier = call.name;
      return;
    }
    if (call.name === "first") {
      pred.useFirst = true;
      pred.quantifier = "first";
      return;
    }
    if (call.name === "length") {
      pred.useLength = true;
    }
    if (call.name === "exists" || call.name === "is_empty" || call.name === "is_set") {
      pred.op = call.name;
    }
  });
  if (RB_OPS_UNARY.has(pred.op)) {
    if (String(rest || "").trim()) {
      return { kind: "raw", raw: original };
    }
    refreshKind(pred);
    return pred;
  }
  const comparison = readComparison(rest);
  if (!comparison) {
    return { kind: "raw", raw: original };
  }
  const argLit = { regex: comparison.regex, value: comparison.arg };
  pred.op = normalizeRuleOp(comparison.op, argLit);
  pred.arg = comparison.arg;
  pred.arg2 = comparison.arg2 || "";
  pred.regex = Boolean(comparison.regex);
  if (String(comparison.op).toLowerCase() === "contains") {
    pred.op = "contains";
  }
  refreshKind(pred);
  return pred;
}

function skipWs(source, index) {
  let cursor = index;
  while (cursor < source.length && /\s/.test(source[cursor])) {
    cursor += 1;
  }
  return cursor;
}

function scanQuoted(source, start) {
  let escape = false;
  for (let index = start + 1; index < source.length; index += 1) {
    const ch = source[index];
    if (escape) {
      escape = false;
      continue;
    }
    if (ch === "\\") {
      escape = true;
      continue;
    }
    if (ch === "\"") {
      return { interior: source.slice(start + 1, index), end: index };
    }
  }
  return null;
}

function scanValueAt(source, start) {
  const index = skipWs(source, start);
  if (index >= source.length) {
    return null;
  }
  if (source[index] === "~" && source[index + 1] === "\"") {
    const quoted = scanQuoted(source, index + 1);
    if (!quoted) {
      return null;
    }
    return { regex: true, value: quoted.interior, end: quoted.end };
  }
  if (source[index] === "\"") {
    const quoted = scanQuoted(source, index);
    if (!quoted) {
      return null;
    }
    return { regex: false, value: quoted.interior, end: quoted.end };
  }
  if (source[index] === "[") {
    let depth = 0;
    let inString = false;
    let escape = false;
    for (let cursor = index; cursor < source.length; cursor += 1) {
      const ch = source[cursor];
      if (inString) {
        if (escape) {
          escape = false;
        } else if (ch === "\\") {
          escape = true;
        } else if (ch === "\"") {
          inString = false;
        }
        continue;
      }
      if (ch === "\"") {
        inString = true;
        continue;
      }
      if (ch === "[") {
        depth += 1;
      } else if (ch === "]") {
        depth -= 1;
        if (depth === 0) {
          return { regex: false, value: source.slice(index, cursor + 1), list: true, end: cursor };
        }
      }
    }
    return null;
  }
  const word = source.slice(index).match(/^@@?[A-Za-z_][A-Za-z0-9_]*|^[^\s]+/);
  if (!word) {
    return null;
  }
  return { regex: false, value: word[0], end: index + word[0].length - 1 };
}

function readComparison(rest) {
  const source = String(rest || "");
  const start = skipWs(source, 0);
  const opMatch = source.slice(start).match(/^(?:(matches|contains|between|in|eq|ne|gt|lt|ge|le)\b|(==|!=|>=|<=|>|<))/i);
  if (!opMatch) {
    return null;
  }
  let cursor = start + opMatch[0].length;
  const op = opMatch[1] || opMatch[2];
  if (op.toLowerCase() === "between") {
    const low = scanValueAt(source, cursor);
    if (!low) {
      return null;
    }
    cursor = skipWs(source, low.end + 1);
    if (!/^and\b/i.test(source.slice(cursor))) {
      return null;
    }
    cursor += 3;
    const high = scanValueAt(source, cursor);
    if (!high) {
      return null;
    }
    cursor = skipWs(source, high.end + 1);
    if (cursor !== source.length) {
      return null;
    }
    return { op: "between", arg: low.value, arg2: high.value, regex: false };
  }
  const arg = scanValueAt(source, cursor);
  if (!arg) {
    return null;
  }
  cursor = skipWs(source, arg.end + 1);
  if (cursor !== source.length) {
    return null;
  }
  const value = arg.list ? parseDslLiteral(arg.value).value : arg.value;
  return { op, arg: value, arg2: "", regex: Boolean(arg.regex) };
}

function wordAt(source, index, word) {
  if (source.slice(index, index + word.length).toLowerCase() !== word) {
    return false;
  }
  const before = index === 0 || /[^A-Za-z0-9_]/.test(source[index - 1]);
  const afterAt = index + word.length;
  const after = afterAt >= source.length || /[^A-Za-z0-9_]/.test(source[afterAt]);
  return before && after;
}

function splitJoinSequence(source) {
  const atoms = [];
  const joins = [];
  let depth = 0;
  let inString = false;
  let escape = false;
  let start = 0;
  let expectBetweenAnd = false;
  for (let index = 0; index < source.length; index += 1) {
    const ch = source[index];
    if (inString) {
      if (escape) {
        escape = false;
      } else if (ch === "\\") {
        escape = true;
      } else if (ch === "\"") {
        inString = false;
      }
      continue;
    }
    if (ch === "\"") {
      inString = true;
      continue;
    }
    if (ch === "(") {
      depth += 1;
      continue;
    }
    if (ch === ")") {
      depth = Math.max(0, depth - 1);
      continue;
    }
    if (depth !== 0) {
      continue;
    }
    if (wordAt(source, index, "between")) {
      expectBetweenAnd = true;
      index += "between".length - 1;
      continue;
    }
    const join = wordAt(source, index, "and") ? "and" : (wordAt(source, index, "or") ? "or" : "");
    if (!join) {
      continue;
    }
    if (join === "and" && expectBetweenAnd) {
      expectBetweenAnd = false;
      index += join.length - 1;
      continue;
    }
    expectBetweenAnd = false;
    atoms.push(source.slice(start, index).trim());
    joins.push(join);
    index += join.length - 1;
    start = index + 1;
  }
  atoms.push(source.slice(start).trim());
  return { atoms, joins };
}

function absorbNode(group, node) {
  if (!node) {
    return;
  }
  if (node.kind === "group" && !node.negate && node.join === group.join) {
    (node.items || []).forEach((item) => absorbNode(group, item));
    return;
  }
  group.items.push(node);
}

function collapseGroups(group) {
  if (!group || group.kind !== "group") {
    return;
  }
  (group.items || []).forEach((item) => {
    if (item && item.kind === "group") {
      collapseGroups(item);
    }
  });
}

function parseAtom(text, shapes) {
  const trimmed = String(text || "").trim();
  if (!trimmed) {
    return null;
  }
  const negated = matchLeadingNot(trimmed);
  if (negated != null) {
    const inner = parseSequence(negated, shapes);
    if (inner.items.length === 1 && inner.items[0] && inner.items[0].kind !== "group" && !inner.negate) {
      inner.items[0].negate = !inner.items[0].negate;
      return inner.items[0];
    }
    inner.negate = !inner.negate;
    return inner;
  }
  const unwrapped = unwrapParens(trimmed);
  if (unwrapped !== trimmed) {
    const inner = parseSequence(unwrapped, shapes);
    inner.explicit = true;
    return inner;
  }
  return parsePredicateChunk(trimmed, shapes);
}

function parseSequence(source, shapes) {
  const split = splitJoinSequence(flattenWs(source));
  const nodes = [];
  split.atoms.forEach((atom) => {
    const node = parseAtom(atom, shapes);
    if (node) {
      nodes.push(node);
    }
  });
  if (!nodes.length) {
    return emptyGroup("and");
  }
  const group = emptyGroup(split.joins[0] || "and");
  nodes.forEach((node, index) => {
    if (index > 0) {
      node.link = split.joins[index - 1] === "and" ? "and" : "or";
    }
    group.items.push(node);
  });
  return group;
}

function parseExpression(body, shapes) {
  const source = flattenWs(body);
  if (!source) {
    return emptyGroup("and");
  }
  const parsed = parseSequence(source, shapes || {});
  collapseGroups(parsed);
  return parsed;
}
function parseBinding(item) {
  const text = String(item || "").trim().replace(/,\s*$/, "");
  const match = text.match(/^@([A-Za-z_][A-Za-z0-9_]*)\s*=\s*([\s\S]+)$/);
  if (!match) {
    return text ? { name: "", rawLine: true, value: text, regex: false } : null;
  }
  const raw = match[2].trim().replace(/,\s*$/, "");
  if (raw.startsWith("~")) {
    return { name: match[1], regex: true, value: parseDslLiteral(raw).value, rawLine: false };
  }
  if (raw.startsWith("\"") && raw.endsWith("\"")) {
    return { name: match[1], regex: false, value: parseDslLiteral(raw).value, rawLine: false };
  }
  return { name: match[1], regex: false, value: raw, rawLine: false, literal: true };
}

function bindingShapes(items) {
  const shapes = {};
  (items || []).forEach((item) => {
    if (!item || item.rawLine || !item.name) {
      return;
    }
    const value = String(item.value || "").trim();
    if (RB_DICTS[value]) {
      shapes[item.name] = { dict: true, type: "string" };
      return;
    }
    if (RB_SCALARS[value]) {
      shapes[item.name] = { dict: false, type: RB_SCALARS[value].type };
      return;
    }
    const ref = value.match(/^@([A-Za-z_][A-Za-z0-9_]*)$/);
    if (ref && shapes[ref[1]]) {
      shapes[item.name] = shapes[ref[1]];
      return;
    }
    shapes[item.name] = { dict: false, type: "string" };
  });
  return shapes;
}

function parseRuleModel(code) {
  const model = emptyRuleModel();
  const separated = separateComments(code);
  model.comments = separated.comments;
  const text = separated.code.trim();
  if (!text) {
    return model;
  }
  const parts = splitWithAndIf(text);
  if (!parts) {
    model.root.items.push({ kind: "raw", raw: text });
    return model;
  }
  splitWithBindings(parts.withPart).forEach((item) => {
    const binding = parseBinding(item);
    if (binding) {
      model.with.push(binding);
    }
  });
  model.root = parseExpression(parts.ifPart, bindingShapes(model.with));
  applyRegexBindings(model.root, model.with);
  if (!model.root.items.length && String(parts.ifPart || "").trim()) {
    model.root.items.push({ kind: "raw", raw: String(parts.ifPart).trim() });
  }
  return model;
}

function applyRegexBindings(node, bindings) {
  if (!node) {
    return;
  }
  if (node.kind === "group") {
    (node.items || []).forEach((item) => applyRegexBindings(item, bindings));
    return;
  }
  const arg = String(node.arg || "").trim();
  const ref = arg.match(/^@([A-Za-z_][A-Za-z0-9_]*)$/);
  if (!ref || node.op !== "matches") {
    return;
  }
  const binding = (bindings || []).find((item) => item && item.name === ref[1]);
  if (binding && binding.regex) {
    node.op = "matches_re";
    node.regex = true;
  }
}

function opsForPredicate(pred) {
  const shape = pred && pred.valueShape;
  if (pred && (pred.useLength || shape === "int" || (pred.valueType === "int" && shape !== "list"))) {
    const ops = RB_OPS_INT.slice();
    if (pred.op === "is_set" && !ops.includes("is_set")) {
      ops.push("is_set");
    }
    return ops;
  }
  if (shape === "ip") {
    return RB_OPS_IP.slice();
  }
  if (shape === "dict" || shape === "files" || shape === "vector") {
    return ["exists"];
  }
  if (shape === "list") {
    return ["contains"];
  }
  if (shape === "scalar") {
    return ["matches", "matches_re", "==", "!=", "in", "is_empty", "is_set"];
  }
  if (pred && (pred.maps || []).includes("length")) {
    return RB_OPS_INT.slice();
  }
  const sources = predSources(pred);
  if (sources.every((name) => rbIsDict(name))) {
    if (pred && pred.quantifier === "none" && pred.extractSeen && !pred.useLength && !pred.useFirst) {
      return ["contains"];
    }
    if (pred && (pred.quantifier === "any" || pred.quantifier === "all" || pred.quantifier === "first" || pred.useFirst)) {
      return ["matches", "matches_re", "==", "!=", "in"];
    }
    return ["exists"];
  }
  const types = sources.map((name) => (RB_SCALARS[name] ? RB_SCALARS[name].type : ""));
  if (types.every((type) => type === "int")) {
    return RB_OPS_INT.slice();
  }
  if (types.every((type) => type === "ip")) {
    return RB_OPS_IP.slice();
  }
  return ["matches", "matches_re", "==", "!=", "in", "is_empty", "is_set"];
}

function opsForVariable(variable, pred) {
  return opsForPredicate(Object.assign({}, pred, { sources: [variable], variable }));
}

function scheduleCommit() {
  ruleBuilderSynced = true;
  if (ruleBuilderCommitTimer) {
    window.clearTimeout(ruleBuilderCommitTimer);
  }
  ruleBuilderCommitTimer = window.setTimeout(() => {
    ruleBuilderCommitTimer = 0;
    commitRuleBuilder();
  }, 180);
}

function ensureRuleBuilderHost() {
  const slot = ruleBuilderSlot();
  if (!slot) {
    return null;
  }
  let host = document.getElementById(RULE_BUILDER_ID);
  if (host && !slot.contains(host) && host.parentElement !== slot) {
    host.remove();
    host = null;
  }
  if (host) {
    ruleBuilderTheme = host.shadowRoot && host.shadowRoot.querySelector(".ptaf-theme");
    if (ruleBuilderTheme) {
      ruleBuilderTheme.dataset.theme = pageTheme();
    }
    return host;
  }
  host = document.createElement("div");
  host.id = RULE_BUILDER_ID;
  host.style.cssText = "all:initial;display:block;width:100%;margin:0 0 12px;position:relative;z-index:2;";
  const theme = attachUi(host);
  if (!theme) {
    return null;
  }
  ruleBuilderTheme = theme;
  theme.innerHTML = `
    <div class="ptaf-rb">
      <div class="ptaf-rb-modes">
        <button type="button" class="ptaf-rb-mode" data-mode="text"></button>
        <button type="button" class="ptaf-rb-mode" data-mode="graph"></button>
        <span class="ptaf-compare-mark">эксперимент</span>
      </div>
      <div class="ptaf-rb-panel" hidden>
        <p class="ptaf-rb-note"></p>
        <div class="ptaf-rb-comments"></div>
        <div class="ptaf-rb-with"></div>
        <div class="ptaf-rb-tree"></div>
      </div>
    </div>
  `;
  theme.querySelectorAll(".ptaf-rb-mode").forEach((button) => {
    button.addEventListener("click", () => {
      applyRuleBuilderMode(button.dataset.mode);
      if (chrome.storage && chrome.storage.local) {
        chrome.storage.local.set({ userRuleBuilderMode: ruleBuilderMode });
      }
    });
  });
  if (slot.firstChild) {
    slot.insertBefore(host, slot.firstChild);
  } else {
    slot.append(host);
  }
  return host;
}

function removeRuleBuilderHost() {
  const host = document.getElementById(RULE_BUILDER_ID);
  if (host) {
    host.remove();
  }
  ruleBuilderTheme = null;
  setRuleEditorHidden(false);
}

function opText(name) {
  const lang = ruleBuilderLang();
  const ru = {
    matches_re: "регулярное выражение",
    matches: "подстрока",
    "==": "равно",
    "!=": "не равно",
    in: "входит в список",
    contains: "список входит",
    between: "между",
    exists: "существует",
    is_empty: "пусто",
    is_set: "задано",
    ">": "больше",
    "<": "меньше",
    ">=": "не меньше",
    "<=": "не больше",
  };
  const en = {
    matches_re: "regex",
    matches: "substring",
    "==": "equals",
    "!=": "not equals",
    in: "in list",
    contains: "list is contained",
    between: "between",
    exists: "exists",
    is_empty: "is empty",
    is_set: "is set",
    ">": "greater",
    "<": "less",
    ">=": "at least",
    "<=": "at most",
  };
  const table = lang === "en" ? en : ru;
  return table[name] || name;
}

function decoderTitle(name) {
  const lang = ruleBuilderLang();
  const ru = {
    url_decode: "URL-декодирование",
    html_entity_decode: "HTML-сущности",
    lowercase: "нижний регистр",
    uppercase: "верхний регистр",
    base64_decode: "Base64",
    hex_decode: "hex",
    length: "длина",
  };
  const en = {
    url_decode: "URL decode",
    html_entity_decode: "HTML entities",
    lowercase: "lowercase",
    uppercase: "uppercase",
    base64_decode: "Base64",
    hex_decode: "hex",
    length: "length",
  };
  return (lang === "en" ? en : ru)[name] || name;
}

function extraSourceNames() {
  return Object.keys(RB_SCALARS).concat(Object.keys(RB_DICTS)).filter((name) => !RB_SOURCE_MAIN.includes(name));
}

function dropCalls(pred) {
  if (!pred) {
    return;
  }
  pred.calls = null;
  pred.valueShape = "";
  pred.valueType = "";
}

function setSources(pred, names) {
  const unique = [];
  names.forEach((name) => {
    if ((RB_SCALARS[name] || RB_DICTS[name]) && !unique.includes(name)) {
      unique.push(name);
    }
  });
  if (!unique.length) {
    return;
  }
  dropCalls(pred);
  pred.sources = unique;
  refreshKind(pred);
  if (pred.kind === "dict" && !pred.useLength && !pred.useFirst && !pred.quantifier) {
    pred.quantifier = "any";
  }
  const available = opsForPredicate(pred);
  if (!available.includes(pred.op)) {
    pred.op = available.includes("matches_re") ? "matches_re" : available[0];
    pred.regex = pred.op === "matches_re";
  }
}

function freshBindingName() {
  const used = new Set((ruleBuilderModel.with || []).map((item) => item.name));
  if (!used.has("regex")) {
    return "regex";
  }
  let index = 2;
  while (used.has("regex_" + index)) {
    index += 1;
  }
  return "regex_" + index;
}

function bindingNamed(name) {
  return (ruleBuilderModel.with || []).find((item) => item && item.name === name) || null;
}

function retargetRef(from, to) {
  if (!from || from === to) {
    return;
  }
  const next = to ? "@" + to : "";
  walkPreds(ruleBuilderModel.root, (pred) => {
    if (!pred || pred.kind === "raw") {
      return;
    }
    if (String(pred.arg || "").trim() === "@" + from && next) {
      pred.arg = next;
    }
    if (String(pred.select || "").trim() === "@" + from && next) {
      pred.select = next;
    }
  });
}

function bindingEditorText(item) {
  const value = item && item.value == null ? "" : String(item.value);
  if (item && item.regex) {
    return `~"${value}"`;
  }
  if (item && item.literal) {
    return value;
  }
  return `"${value}"`;
}

function readBindingEditor(text) {
  const trimmed = String(text || "").trim();
  if (trimmed.startsWith("~")) {
    let body = trimmed.slice(1).trim();
    if (body.startsWith("\"")) {
      body = body.slice(1);
    }
    if (body.endsWith("\"")) {
      body = body.slice(0, -1);
    }
    return { regex: true, literal: false, value: body };
  }
  if (trimmed.startsWith("\"") && trimmed.endsWith("\"") && trimmed.length >= 2) {
    return { regex: false, literal: false, value: trimmed.slice(1, -1) };
  }
  return { regex: false, literal: true, value: String(text || "") };
}

function bindingExcerpt(value) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  return text.length > 160 ? `${text.slice(0, 160)}…` : text;
}

function previewText(pred) {
  if (!pred || pred.kind === "raw") {
    return String((pred && pred.raw) || "");
  }
  const lines = compilePredicateLines(pred);
  if (!lines.length) {
    return "";
  }
  if (pred.negate) {
    if (lines.length === 1) {
      return `not (${lines[0]})`;
    }
    return `not (\n${lines.map((line, index) => `${index ? "  or " : "  "}${line}`).join("\n")}\n)`;
  }
  return lines.join("\n or ");
}

function makeField(label, control) {
  const wrap = document.createElement("div");
  wrap.className = "ptaf-rb-field";
  const caption = document.createElement("span");
  caption.textContent = label;
  wrap.append(caption, control);
  return wrap;
}

function makeChip(label, on, title) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "ptaf-rb-chip" + (on ? " is-on" : "");
  button.textContent = label;
  if (title) {
    button.title = title;
  }
  return button;
}

function makeRemove(onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "ptaf-rb-x";
  button.textContent = "×";
  button.addEventListener("click", onClick);
  return button;
}

function fitCommentArea(area) {
  const lines = String(area.value || "").split("\n").length;
  area.rows = Math.max(lines, 2);
  area.style.height = "auto";
  area.style.height = `${area.scrollHeight}px`;
}

function renderComments(box) {
  const copy = ruleBuilderCopy();
  box.replaceChildren();
  const area = document.createElement("textarea");
  area.className = "ptaf-rb-input ptaf-rb-area ptaf-rb-comment";
  area.placeholder = copy.commentPh;
  area.spellcheck = false;
  area.value = ruleBuilderModel.comments || "";
  area.addEventListener("input", () => {
    ruleBuilderModel.comments = area.value;
    fitCommentArea(area);
    scheduleCommit();
  });
  box.append(makeField(copy.comment, area));
  fitCommentArea(area);
}

function renderBindings(box) {
  const copy = ruleBuilderCopy();
  box.replaceChildren();
  const head = document.createElement("div");
  head.className = "ptaf-rb-with-head";
  const title = document.createElement("div");
  title.className = "ptaf-rb-with-title";
  title.textContent = copy.withTitle;
  const hint = document.createElement("div");
  hint.className = "ptaf-rb-hint";
  hint.textContent = copy.withHint;
  head.append(title, hint);
  box.append(head);
  (ruleBuilderModel.with || []).forEach((item, index) => {
    if (item.rawLine) {
      const raw = document.createElement("textarea");
      raw.className = "ptaf-rb-input ptaf-rb-area";
      raw.value = item.value || "";
      raw.spellcheck = false;
      raw.addEventListener("input", () => {
        item.value = raw.value;
        scheduleCommit();
      });
      box.append(raw);
      return;
    }
    const row = document.createElement("div");
    row.className = "ptaf-rb-bind";
    const name = document.createElement("input");
    name.className = "ptaf-rb-input ptaf-rb-bind-name";
    name.value = item.name || "";
    name.spellcheck = false;
    name.placeholder = copy.bindingPh;
    name.addEventListener("input", () => {
      const next = name.value.replace(/[^A-Za-z0-9_]/g, "").replace(/^[0-9]+/, "");
      if (next !== name.value) {
        name.value = next;
      }
      if (!next || next === item.name) {
        return;
      }
      if ((ruleBuilderModel.with || []).some((entry) => entry !== item && entry.name === next)) {
        return;
      }
      const previous = item.name;
      item.name = next;
      retargetRef(previous, next);
      pattern.dataset.binding = next;
      const theme = ruleBuilderTheme;
      if (theme) {
        theme.querySelectorAll(`[data-binding-preview="${previous}"]`).forEach((node) => {
          node.dataset.bindingPreview = next;
        });
      }
      scheduleCommit();
    });
    const at = document.createElement("span");
    at.className = "ptaf-rb-at";
    at.textContent = "@";
    const nameWrap = document.createElement("div");
    nameWrap.className = "ptaf-rb-bind-namebox";
    nameWrap.append(at, name);
    const pattern = document.createElement("textarea");
    pattern.className = "ptaf-rb-input ptaf-rb-area";
    pattern.rows = 2;
    pattern.spellcheck = false;
    pattern.placeholder = copy.patternPh;
    pattern.dataset.binding = item.name || "";
    pattern.value = bindingEditorText(item);
    pattern.addEventListener("input", () => {
      const next = readBindingEditor(pattern.value);
      item.regex = next.regex;
      item.literal = next.literal;
      item.value = next.value;
      const theme = ruleBuilderTheme;
      if (theme) {
        const excerpt = bindingExcerpt(item.value);
        theme.querySelectorAll(`[data-binding-preview="${item.name}"]`).forEach((node) => {
          node.textContent = excerpt;
        });
      }
      scheduleCommit();
    });
    const remove = makeRemove(() => {
      const ref = "@" + item.name;
      walkPreds(ruleBuilderModel.root, (pred) => {
        if (!pred || pred.kind === "raw" || String(pred.arg || "").trim() !== ref) {
          return;
        }
        pred.arg = item.value || "";
        pred.regex = true;
        pred.op = "matches_re";
      });
      ruleBuilderModel.with.splice(index, 1);
      scheduleCommit();
      renderRuleBuilder();
    });
    row.append(nameWrap, pattern, remove);
    box.append(row);
  });
  const add = document.createElement("button");
  add.type = "button";
  add.className = "ptaf-rb-secondary";
  add.textContent = copy.withAdd;
  add.addEventListener("click", () => {
    ruleBuilderModel.with.push({ name: freshBindingName(), regex: true, value: "", rawLine: false });
    scheduleCommit();
    renderRuleBuilder();
  });
  box.append(add);
}

function renderValue(pred, syncDsl) {
  const copy = ruleBuilderCopy();
  const wrap = document.createElement("div");
  wrap.className = "ptaf-rb-value";
  const arg = String(pred.arg || "");
  const ref = arg.trim().match(/^@([A-Za-z_][A-Za-z0-9_]*)$/);
  const comparable = pred.op === "matches" || pred.op === "matches_re";
  if (RB_OPS_UNARY.has(pred.op)) {
    const note = document.createElement("div");
    note.className = "ptaf-rb-unary";
    note.textContent = `${pred.op}()`;
    wrap.append(note);
    return wrap;
  }
  if (pred.op === "between") {
    const range = document.createElement("div");
    range.className = "ptaf-rb-between";
    const from = document.createElement("input");
    from.className = "ptaf-rb-input";
    from.value = pred.arg || "";
    from.spellcheck = false;
    from.addEventListener("input", () => {
      pred.arg = from.value;
      syncDsl();
      scheduleCommit();
    });
    const to = document.createElement("input");
    to.className = "ptaf-rb-input";
    to.placeholder = copy.valueTo;
    to.value = pred.arg2 || "";
    to.spellcheck = false;
    to.addEventListener("input", () => {
      pred.arg2 = to.value;
      syncDsl();
      scheduleCommit();
    });
    range.append(from, to);
    wrap.append(range);
    return wrap;
  }
  if (comparable) {
    const kinds = document.createElement("div");
    kinds.className = "ptaf-rb-chips";
    const mode = ref ? "ref" : (pred.op === "matches_re" || pred.regex ? "regex" : "text");
    [
      ["regex", copy.regex],
      ["text", copy.plain],
      ["ref", copy.binding],
    ].forEach(([id, label]) => {
      const chip = makeChip(label, mode === id);
      chip.addEventListener("click", () => {
        if (id === "regex") {
          if (ref) {
            const binding = bindingNamed(ref[1]);
            pred.arg = binding ? binding.value : "";
          }
          pred.op = "matches_re";
          pred.regex = true;
        } else if (id === "text") {
          if (ref) {
            const binding = bindingNamed(ref[1]);
            pred.arg = binding ? binding.value : "";
          }
          pred.op = "matches";
          pred.regex = false;
        } else if (!ref) {
          const name = freshBindingName();
          ruleBuilderModel.with.push({ name, regex: true, value: pred.arg || "", rawLine: false });
          pred.arg = "@" + name;
          pred.op = "matches";
          pred.regex = false;
        }
        scheduleCommit();
        renderRuleBuilder();
      });
      kinds.append(chip);
    });
    wrap.append(kinds);
  }
  if (ref && comparable) {
    const binding = bindingNamed(ref[1]);
    const picker = document.createElement("select");
    picker.className = "ptaf-rb-select";
    (ruleBuilderModel.with || []).filter((item) => item && item.name && !item.rawLine).forEach((item) => {
      const option = document.createElement("option");
      option.value = item.name;
      option.textContent = "@" + item.name;
      picker.append(option);
    });
    picker.value = ref[1];
    picker.addEventListener("change", () => {
      pred.arg = "@" + picker.value;
      pred.regex = false;
      pred.op = "matches";
      syncDsl();
      scheduleCommit();
      renderRuleBuilder();
    });
    const hint = document.createElement("div");
    hint.className = "ptaf-rb-hint";
    hint.dataset.bindingPreview = ref[1];
    hint.textContent = bindingExcerpt(binding ? binding.value : "");
    wrap.append(picker, hint);
    return wrap;
  }
  if (pred.op === "in" || pred.op === "contains") {
    const area = document.createElement("textarea");
    area.className = "ptaf-rb-input ptaf-rb-area";
    area.rows = 3;
    area.spellcheck = false;
    area.placeholder = copy.listPh;
    area.value = String(pred.arg || "");
    area.addEventListener("input", () => {
      pred.arg = area.value;
      pred.regex = false;
      syncDsl();
      scheduleCommit();
    });
    wrap.append(area);
    return wrap;
  }
  if (pred.op === "matches_re" || pred.regex) {
    const area = document.createElement("input");
    area.className = "ptaf-rb-input";
    area.spellcheck = false;
    area.placeholder = copy.patternPh;
    area.value = pred.arg || "";
    area.addEventListener("input", () => {
      pred.arg = area.value;
      pred.op = "matches_re";
      pred.regex = true;
      syncDsl();
      scheduleCommit();
    });
    const lift = document.createElement("button");
    lift.type = "button";
    lift.className = "ptaf-rb-q-mini";
    lift.textContent = copy.toBinding;
    lift.addEventListener("click", () => {
      const name = freshBindingName();
      ruleBuilderModel.with.push({ name, regex: true, value: pred.arg || "", rawLine: false });
      pred.arg = "@" + name;
      pred.op = "matches";
      pred.regex = false;
      scheduleCommit();
      renderRuleBuilder();
    });
    wrap.append(area, lift);
    return wrap;
  }
  const input = document.createElement("input");
  input.className = "ptaf-rb-input";
  input.spellcheck = false;
  const numeric = pred.useLength || [">", "<", ">=", "<="].includes(pred.op) || (RB_SCALARS[predSources(pred)[0]] && RB_SCALARS[predSources(pred)[0]].type === "int");
  input.placeholder = numeric ? copy.numberPh : copy.textPh;
  input.value = pred.arg || "";
  input.addEventListener("input", () => {
    pred.arg = input.value;
    pred.regex = false;
    syncDsl();
    scheduleCommit();
  });
  wrap.append(input);
  return wrap;
}

function makeQuerySelect(pairs, value, onChange) {
  const select = document.createElement("select");
  select.className = "ptaf-rb-select ptaf-rb-q-select";
  pairs.forEach((pair) => {
    const option = document.createElement("option");
    option.value = pair[0];
    option.textContent = pair[1];
    select.append(option);
  });
  if (pairs.some((pair) => pair[0] === value)) {
    select.value = value;
  }
  select.addEventListener("change", () => onChange(select.value));
  return select;
}

function oppositeJoin(join) {
  return join === "or" ? "and" : "or";
}

function pickBounds() {
  if (!ruleBuilderPick) {
    return null;
  }
  return {
    group: ruleBuilderPick.group,
    lo: Math.min(ruleBuilderPick.lo, ruleBuilderPick.hi),
    hi: Math.max(ruleBuilderPick.lo, ruleBuilderPick.hi),
  };
}

function pickState(group, index) {
  const bounds = pickBounds();
  if (!bounds || bounds.group !== group) {
    return "";
  }
  if (index >= bounds.lo && index <= bounds.hi) {
    return "range";
  }
  if (index === bounds.lo - 1 || index === bounds.hi + 1) {
    return "extend";
  }
  return "idle";
}

function adjustPick(group, index) {
  const bounds = pickBounds();
  if (!bounds || bounds.group !== group) {
    return;
  }
  if (index === bounds.lo - 1) {
    ruleBuilderPick.lo = index;
  } else if (index === bounds.hi + 1) {
    ruleBuilderPick.hi = index;
  } else if (bounds.lo === bounds.hi && index === bounds.lo) {
    ruleBuilderPick = null;
  } else if (index === bounds.lo && bounds.hi > bounds.lo) {
    ruleBuilderPick.lo = index + 1;
  } else if (index === bounds.hi && bounds.hi > bounds.lo) {
    ruleBuilderPick.hi = index - 1;
  }
  renderRuleBuilder();
}

function commitPick() {
  const bounds = pickBounds();
  ruleBuilderPick = null;
  if (!bounds || !bounds.group || !Array.isArray(bounds.group.items)) {
    renderRuleBuilder();
    return;
  }
  const items = bounds.group.items;
  if (bounds.hi <= bounds.lo || bounds.lo < 0 || bounds.hi >= items.length) {
    renderRuleBuilder();
    return;
  }
  const taken = items.splice(bounds.lo, bounds.hi - bounds.lo + 1);
  const nested = emptyGroup(linkOf(taken[1], bounds.group.join));
  nested.explicit = true;
  nested.link = linkOf(taken[0], bounds.group.join);
  nested.items = taken;
  items.splice(bounds.lo, 0, nested);
  scheduleCommit();
  renderRuleBuilder();
}

function cancelPick() {
  if (!ruleBuilderPick) {
    return;
  }
  ruleBuilderPick = null;
  renderRuleBuilder();
}

function ensurePickListener() {
  if (ensurePickListener.bound) {
    return;
  }
  ensurePickListener.bound = true;
  document.addEventListener("mousedown", (event) => {
    if (!ruleBuilderPick) {
      return;
    }
    const host = document.getElementById(RULE_BUILDER_ID);
    const root = host && host.shadowRoot;
    const picking = root && root.querySelector("[data-rb-picking]");
    const path = typeof event.composedPath === "function" ? event.composedPath() : [];
    if (picking && path.includes(picking)) {
      return;
    }
    const bounds = pickBounds();
    if (bounds && bounds.hi > bounds.lo) {
      commitPick();
    } else {
      cancelPick();
    }
  }, true);
}

function startPick(group, index, event) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }
  const items = (group && group.items) || [];
  if (items.length === 2) {
    ruleBuilderPick = { group, lo: 0, hi: 1 };
    commitPick();
    return;
  }
  ruleBuilderPick = { group, lo: index, hi: index };
  ensurePickListener();
  renderRuleBuilder();
}

function bindPickTarget(node, group, index) {
  const state = pickState(group, index);
  if (state === "range") {
    node.classList.add("is-range");
  }
  if (state === "extend") {
    node.classList.add("can-extend");
  }
  if (ruleBuilderPick && ruleBuilderPick.group === group) {
    node.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      adjustPick(group, index);
    });
  }
}

function toolStrip() {
  const strip = document.createElement("div");
  strip.className = "ptaf-rb-q-tools";
  return strip;
}

function groupButton(group, index, title) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "ptaf-rb-q-mini";
  button.textContent = "⊞";
  button.title = title;
  button.addEventListener("click", (event) => startPick(group, index, event));
  return button;
}

function ensureMapsListener() {
  if (ensureMapsListener.bound) {
    return;
  }
  ensureMapsListener.bound = true;
  document.addEventListener("mousedown", (event) => {
    if (!ruleBuilderMapsOpen) {
      return;
    }
    const host = document.getElementById(RULE_BUILDER_ID);
    const open = host && host.shadowRoot && host.shadowRoot.querySelector(".ptaf-rb-maps.is-open");
    if (open && event.target instanceof Node && open.contains(event.target)) {
      return;
    }
    ruleBuilderMapsOpen = null;
    renderRuleBuilder();
  }, true);
}

function toggleMap(pred, name) {
  dropCalls(pred);
  const list = (pred.maps || []).map((item) => String(item || "").toLowerCase()).filter((item) => RB_MAPS.includes(item));
  if (list.includes(name)) {
    pred.maps = list.filter((item) => item !== name);
  } else {
    pred.maps = list.concat(name);
  }
  const nextOps = opsForPredicate(pred);
  if (nextOps.length && !nextOps.includes(pred.op)) {
    pred.op = nextOps[0];
    pred.regex = pred.op === "matches_re";
  }
  ruleBuilderMapsOpen = pred;
  scheduleCommit();
  renderRuleBuilder();
}

function renderMapPicker(pred) {
  const copy = ruleBuilderCopy();
  const selected = (pred.maps || []).map((item) => String(item || "").toLowerCase()).filter((item) => RB_MAPS.includes(item));
  const wrap = document.createElement("div");
  wrap.className = "ptaf-rb-maps" + (ruleBuilderMapsOpen === pred ? " is-open" : "");
  const button = document.createElement("button");
  button.type = "button";
  button.className = "ptaf-rb-maps-btn";
  button.textContent = selected.length ? selected.join(" → ") : copy.maps;
  button.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    ruleBuilderMapsOpen = ruleBuilderMapsOpen === pred ? null : pred;
    if (ruleBuilderMapsOpen) {
      ensureMapsListener();
    }
    renderRuleBuilder();
  });
  const menu = document.createElement("div");
  menu.className = "ptaf-rb-maps-menu";
  RB_MAPS.forEach((name) => {
    const order = selected.indexOf(name);
    const row = document.createElement("button");
    row.type = "button";
    row.className = "ptaf-rb-maps-item" + (order >= 0 ? " is-on" : "");
    const mark = document.createElement("span");
    mark.className = "ptaf-rb-maps-order";
    mark.textContent = order >= 0 ? String(order + 1) : "";
    const label = document.createElement("span");
    label.textContent = name;
    row.append(mark, label);
    row.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      toggleMap(pred, name);
    });
    menu.append(row);
  });
  wrap.append(button, menu);
  return wrap;
}

function connectorLine(item, parentGroup, index) {
  const hasJoin = Boolean(parentGroup && index > 0);
  if (!hasJoin) {
    return null;
  }
  const row = document.createElement("div");
  row.className = "ptaf-rb-link";
  row.append(joinPrefix(item, parentGroup.join));
  return row;
}

function joinPrefix(item, fallback) {
  const link = linkOf(item, fallback);
  const button = document.createElement("button");
  button.type = "button";
  button.className = "ptaf-rb-join-word is-" + link;
  button.textContent = link === "and" ? "AND" : "OR";
  button.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    item.link = link === "and" ? "or" : "and";
    scheduleCommit();
    renderRuleBuilder();
  });
  return button;
}

function queryNotButton(on, label, onToggle) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "ptaf-rb-q-mini ptaf-rb-q-not" + (on ? " is-on" : "");
  button.textContent = label;
  button.title = label;
  button.addEventListener("click", onToggle);
  return button;
}

function notAction(item) {
  return queryNotButton(Boolean(item && item.negate), "NOT", (event) => {
    event.preventDefault();
    event.stopPropagation();
    item.negate = !item.negate;
    scheduleCommit();
    renderRuleBuilder();
  });
}

let ruleBuilderTokenOpen = null;
let ruleBuilderTokenFocus = false;
let ruleBuilderDrag = null;

function presentChain(pred) {
  const steps = [];
  if (pred.selectSeen || String(pred.select || "").trim() || pred.selectRegex || tokenIsOpen(pred, "select")) {
    steps.push("select");
  }
  if (predHasDict(pred) && (pred.extractSeen || quantifierOf(pred))) {
    steps.push("extract");
  }
  if ((pred.maps || []).some((item) => RB_MAPS.includes(String(item || "").toLowerCase()))) {
    steps.push("map");
  }
  if (predHasDict(pred) && quantifierOf(pred)) {
    steps.push("quant");
  }
  if ((pred.jsonPaths || []).length) {
    steps.push("json");
  }
  if (pred.useLength) {
    steps.push("length");
  }
  return steps;
}

function activeChain(pred) {
  const present = presentChain(pred);
  if (!Array.isArray(pred.chain) || !pred.chain.length) {
    return present;
  }
  const saved = pred.chain.filter((slot) => present.includes(slot));
  present.forEach((slot) => {
    if (!saved.includes(slot)) {
      if (slot === "select") {
        saved.unshift(slot);
      } else {
        saved.push(slot);
      }
    }
  });
  return saved;
}

function appendChainSlot(left, pred, slot) {
  if (slot === "select") {
    if (!String(pred.select || "").trim() && !pred.selectRegex) {
      return left;
    }
    return `${left} . select(${formatSelectArg(pred)})`;
  }
  if (slot === "extract") {
    return `${left} . extract(${formatExtract(predExtract(pred))})`;
  }
  if (slot === "map") {
    const maps = (pred.maps || []).map((item) => String(item || "").toLowerCase()).filter((item) => RB_MAPS.includes(item));
    return maps.length ? `${left} . map(${maps.join(", ")})` : left;
  }
  if (slot === "quant") {
    const quant = quantifierOf(pred);
    return quant ? `${left} . ${quant}()` : left;
  }
  if (slot === "json") {
    (pred.jsonPaths || []).forEach((path) => {
      const text = String(path || "").trim();
      if (text) {
        left += ` . json_path("${quoteDslInterior(text)}")`;
      }
    });
    return left;
  }
  if (slot === "length") {
    return `${left} . length()`;
  }
  return left;
}

function groupContains(group, item) {
  if (!group || group.kind !== "group" || !item) {
    return false;
  }
  if (group === item) {
    return true;
  }
  return (group.items || []).some((child) => child === item || (child && child.kind === "group" && groupContains(child, item)));
}

function moveRuleItem(item, fromGroup, toGroup, toIndex) {
  if (!item || !fromGroup || !toGroup || !Array.isArray(fromGroup.items) || !Array.isArray(toGroup.items)) {
    return;
  }
  if (item.kind === "group" && groupContains(item, toGroup)) {
    return;
  }
  const fromIndex = fromGroup.items.indexOf(item);
  if (fromIndex < 0) {
    return;
  }
  if (fromGroup === toGroup && (toIndex === fromIndex || toIndex === fromIndex + 1)) {
    ruleBuilderDrag = null;
    return;
  }
  fromGroup.items.splice(fromIndex, 1);
  let index = toIndex;
  if (fromGroup === toGroup && fromIndex < index) {
    index -= 1;
  }
  index = Math.max(0, Math.min(index, toGroup.items.length));
  if (index > 0 && item.link !== "and" && item.link !== "or") {
    item.link = linkOf(toGroup.items[index - 1], toGroup.join);
  }
  toGroup.items.splice(index, 0, item);
  ruleBuilderDrag = null;
  ruleBuilderPick = null;
  scheduleCommit();
  renderRuleBuilder();
}

function rowDropIndex(line, event, index) {
  const rect = line.getBoundingClientRect();
  const after = event.clientY > rect.top + rect.height / 2;
  return index + (after ? 1 : 0);
}

function enableRowDrag(wrap, item, parentGroup) {
  wrap.draggable = true;
  const button = wrap.querySelector(".ptaf-rb-tok");
  if (button) {
    button.draggable = true;
  }
  let dragged = false;
  wrap.addEventListener("dragstart", (event) => {
    dragged = true;
    ruleBuilderDrag = { kind: "row", item, group: parentGroup };
    event.stopPropagation();
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", "row");
    }
  });
  wrap.addEventListener("dragend", () => {
    ruleBuilderDrag = null;
  });
  wrap.addEventListener("click", (event) => {
    if (!dragged) {
      return;
    }
    dragged = false;
    event.preventDefault();
    event.stopPropagation();
  }, true);
}

function bindRowDrop(line, parentGroup, index) {
  line.addEventListener("dragover", (event) => {
    if (!ruleBuilderDrag || ruleBuilderDrag.kind !== "row" || !parentGroup) {
      return;
    }
    if (ruleBuilderDrag.item === parentGroup.items[index]) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    const after = rowDropIndex(line, event, index) > index;
    line.classList.toggle("is-drop-before", !after);
    line.classList.toggle("is-drop-after", after);
  });
  line.addEventListener("dragleave", () => {
    line.classList.remove("is-drop-before", "is-drop-after");
  });
  line.addEventListener("drop", (event) => {
    if (!ruleBuilderDrag || ruleBuilderDrag.kind !== "row" || !parentGroup) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    line.classList.remove("is-drop-before", "is-drop-after");
    const drag = ruleBuilderDrag;
    moveRuleItem(drag.item, drag.group, parentGroup, rowDropIndex(line, event, index));
  });
}

function bindGroupDrop(box, group) {
  box.addEventListener("dragover", (event) => {
    if (!ruleBuilderDrag || ruleBuilderDrag.kind !== "row" || ruleBuilderDrag.item === group) {
      return;
    }
    if (ruleBuilderDrag.item && ruleBuilderDrag.item.kind === "group" && groupContains(ruleBuilderDrag.item, group)) {
      return;
    }
    const line = event.target instanceof Element ? event.target.closest(".ptaf-rb-q-line") : null;
    if (line && box.contains(line)) {
      return;
    }
    event.preventDefault();
    box.classList.add("is-drop");
  });
  box.addEventListener("dragleave", (event) => {
    if (event.target === box) {
      box.classList.remove("is-drop");
    }
  });
  box.addEventListener("drop", (event) => {
    if (!ruleBuilderDrag || ruleBuilderDrag.kind !== "row") {
      return;
    }
    const line = event.target instanceof Element ? event.target.closest(".ptaf-rb-q-line") : null;
    if (line && box.contains(line)) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    box.classList.remove("is-drop");
    const drag = ruleBuilderDrag;
    moveRuleItem(drag.item, drag.group, group, group.items.length);
  });
}

function moveChainStep(pred, from, to) {
  const order = activeChain(pred).slice();
  const fromIndex = order.indexOf(from);
  const toIndex = order.indexOf(to);
  if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) {
    return;
  }
  order.splice(fromIndex, 1);
  order.splice(toIndex, 0, from);
  pred.chain = order;
  dropCalls(pred);
  ruleBuilderDrag = null;
  scheduleCommit();
  renderRuleBuilder();
}

function enableChainDrag(node, pred, slot) {
  node.draggable = true;
  node.addEventListener("dragstart", (event) => {
    if (event.target instanceof Element && event.target.closest(".ptaf-rb-drag")) {
      return;
    }
    ruleBuilderDrag = { pred, kind: "step", slot };
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", slot);
  });
  node.addEventListener("dragover", (event) => {
    if (!ruleBuilderDrag || ruleBuilderDrag.kind !== "step" || ruleBuilderDrag.pred !== pred || ruleBuilderDrag.slot === slot) {
      return;
    }
    event.preventDefault();
    node.classList.add("is-drop");
  });
  node.addEventListener("dragleave", () => node.classList.remove("is-drop"));
  node.addEventListener("drop", (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!ruleBuilderDrag || ruleBuilderDrag.kind !== "step" || ruleBuilderDrag.pred !== pred) {
      return;
    }
    moveChainStep(pred, ruleBuilderDrag.slot, slot);
  });
}

function tokenIsOpen(pred, slot) {
  return Boolean(ruleBuilderTokenOpen && ruleBuilderTokenOpen.pred === pred && ruleBuilderTokenOpen.slot === slot);
}

function ensureTokenListener() {
  if (ensureTokenListener.bound) {
    return;
  }
  ensureTokenListener.bound = true;
  document.addEventListener("mousedown", (event) => {
    if (!ruleBuilderTokenOpen) {
      return;
    }
    const host = document.getElementById(RULE_BUILDER_ID);
    const root = host && host.shadowRoot;
    const target = event.target;
    if (!(target instanceof Node) || !root) {
      return;
    }
    const path = typeof event.composedPath === "function" ? event.composedPath() : [];
    if (path.some((node) => node instanceof Element && (node.classList.contains("ptaf-rb-tok-pop") || node.classList.contains("ptaf-rb-tok")))) {
      return;
    }
    ruleBuilderTokenOpen = null;
    renderRuleBuilder();
  }, true);
}

function toggleToken(pred, slot) {
  if (tokenIsOpen(pred, slot)) {
    ruleBuilderTokenOpen = null;
  } else {
    ruleBuilderTokenOpen = { pred, slot };
    ruleBuilderTokenFocus = true;
    ensureTokenListener();
  }
  renderRuleBuilder();
}

function tokenDot() {
  const dot = document.createElement("span");
  dot.className = "ptaf-rb-tok-dot";
  dot.textContent = ".";
  return dot;
}

function paintFnLabel(button, label) {
  const text = String(label || "");
  const open = text.indexOf("(");
  const close = text.lastIndexOf(")");
  button.textContent = "";
  if (open < 0 || close <= open) {
    button.textContent = text;
    return;
  }
  button.append(text.slice(0, open + 1));
  const arg = document.createElement("span");
  arg.className = "ptaf-rb-tok-arg";
  arg.textContent = text.slice(open + 1, close);
  button.append(arg, text.slice(close));
}

function tokenWrap(pred, slot, label, className, fill) {
  const wrap = document.createElement("span");
  wrap.className = "ptaf-rb-tok-wrap";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "ptaf-rb-tok" + (className ? " " + className : "");
  paintFnLabel(button, label);
  button.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    toggleToken(pred, slot);
  });
  wrap.dataset.slot = slot;
  wrap.append(button);
  if (tokenIsOpen(pred, slot) && fill) {
    wrap.classList.add("is-open");
    const pop = document.createElement("div");
    pop.className = "ptaf-rb-tok-pop";
    pop.dataset.slot = slot;
    fill(pop);
    const host = document.getElementById(RULE_BUILDER_ID);
    const theme = host && host.shadowRoot && host.shadowRoot.querySelector(".ptaf-theme");
    if (theme) {
      theme.append(pop);
    }
    if (ruleBuilderTokenFocus) {
      ruleBuilderTokenFocus = false;
      queueMicrotask(() => {
        const field = pop.querySelector("input, textarea");
        if (field) {
          field.focus();
        }
      });
    }
  }
  if (slot === "select" || slot === "extract" || slot === "map" || slot === "quant" || slot === "json" || slot === "length") {
    enableChainDrag(wrap, pred, slot);
  }
  return wrap;
}

function placeOpenTokenPops() {
  const host = document.getElementById(RULE_BUILDER_ID);
  const root = host && host.shadowRoot;
  if (!root) {
    return;
  }
  root.querySelectorAll(".ptaf-rb-tok-pop").forEach((pop) => {
    const slot = pop.dataset.slot || "";
    const anchor = root.querySelector(`.ptaf-rb-tok-wrap.is-open[data-slot="${slot}"] .ptaf-rb-tok`);
    if (!anchor) {
      return;
    }
    const box = anchor.getBoundingClientRect();
    const width = Math.max(168, pop.offsetWidth);
    let left = box.left;
    if (left + width > window.innerWidth - 8) {
      left = Math.max(8, window.innerWidth - 8 - width);
    }
    const below = window.innerHeight - box.bottom - 8;
    const maxHeight = Math.min(280, Math.max(160, below));
    let top = box.bottom + 4;
    if (below < 140 && box.top > below) {
      top = Math.max(8, box.top - 4 - maxHeight);
    }
    pop.style.left = `${Math.round(left)}px`;
    pop.style.top = `${Math.round(top)}px`;
    pop.style.maxHeight = `${Math.round(maxHeight)}px`;
  });
}

function menuButton(label, on, pick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "ptaf-rb-tok-item" + (on ? " is-on" : "");
  button.textContent = label;
  button.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    pick();
  });
  return button;
}

function predHasDict(pred) {
  return predSources(pred).some((name) => rbIsDict(name) || (pred.subjectDict && String(name).startsWith("@")));
}

function variableNames(pred) {
  const names = Object.keys(RB_SCALARS).concat(Object.keys(RB_DICTS));
  predSources(pred).forEach((name) => {
    if (!names.includes(name)) {
      names.unshift(name);
    }
  });
  return names;
}

function opTokenLabel(op) {
  return op === "matches_re" ? "Regex" : op;
}

function closeToken(pred) {
  ruleBuilderTokenOpen = null;
  scheduleCommit();
  renderRuleBuilder();
}

function addChainFunction(pred, name) {
  dropCalls(pred);
  if (name === "select") {
    pred.selectSeen = true;
    pred.selectRegex = Boolean(pred.selectRegex);
    ruleBuilderTokenOpen = { pred, slot: "select" };
  } else if (name === "extract") {
    pred.extractSeen = true;
    if (!predExtract(pred).length) {
      pred.extract = ["values"];
    }
    ruleBuilderTokenOpen = { pred, slot: "extract" };
  } else if (name === "any" || name === "all" || name === "first") {
    pred.quantifier = name;
    pred.useFirst = name === "first";
    pred.extractSeen = true;
    ruleBuilderTokenOpen = null;
  } else if (name === "length") {
    pred.useLength = true;
    pred.quantifier = "none";
    pred.useFirst = false;
    const nextOps = opsForPredicate(pred);
    if (nextOps.length && !nextOps.includes(pred.op)) {
      pred.op = nextOps[0];
      pred.regex = pred.op === "matches_re";
    }
    ruleBuilderTokenOpen = null;
  } else if (name === "json_path") {
    if (!(pred.jsonPaths || []).length) {
      pred.jsonPaths = ["$"];
    }
    ruleBuilderTokenOpen = { pred, slot: "json" };
  } else if (RB_MAPS.includes(name)) {
    const list = (pred.maps || []).map((item) => String(item || "").toLowerCase()).filter((item) => RB_MAPS.includes(item));
    pred.maps = list.includes(name) ? list : list.concat(name);
    ruleBuilderTokenOpen = { pred, slot: "map" };
  }
  scheduleCommit();
  renderRuleBuilder();
}

function renderChain(pred, varCell, chainCell) {
  const sources = predSources(pred);
  sources.forEach((name, sourceIndex) => {
    varCell.append(tokenWrap(pred, "var-" + sourceIndex, name, "ptaf-rb-tok-var", (pop) => {
      variableNames(pred).forEach((next) => {
        pop.append(menuButton(next, next === name, () => {
          const list = predSources(pred).slice();
          list[sourceIndex] = next;
          setSources(pred, list);
          dropCalls(pred);
          closeToken(pred);
        }));
      });
    }));
  });

  const steps = activeChain(pred);
  steps.push("f");
  steps.forEach((slot) => {
    chainCell.append(tokenDot());
    chainCell.append(chainToken(pred, slot));
  });
}

function chainToken(pred, slot) {
  if (slot === "select") {
    const selectLabel = String(pred.select || "").trim() || pred.selectRegex
      ? "select(" + formatSelectArg(pred) + ")"
      : "select()";
    return tokenWrap(pred, "select", selectLabel, "ptaf-rb-tok-fn", (pop) => {
      const input = document.createElement("input");
      input.className = "ptaf-rb-tok-input";
      input.spellcheck = false;
      input.placeholder = "key";
      input.value = pred.select || "";
      input.addEventListener("input", () => {
        dropCalls(pred);
        pred.selectSeen = true;
        pred.select = input.value.trim();
        scheduleCommit();
      });
      pop.append(input);
      pop.append(menuButton("regex", pred.selectRegex, () => {
        dropCalls(pred);
        pred.selectRegex = !pred.selectRegex;
        ruleBuilderTokenOpen = { pred, slot: "select" };
        scheduleCommit();
        renderRuleBuilder();
      }));
      pop.append(menuButton("remove", false, () => {
        dropCalls(pred);
        pred.select = "";
        pred.selectRegex = false;
        pred.selectSeen = false;
        closeToken(pred);
      }));
    });
  }
  if (slot === "extract") {
    const current = formatExtract(predExtract(pred));
    return tokenWrap(pred, "extract", "extract(" + current + ")", "ptaf-rb-tok-fn", (pop) => {
      ["values", "keys", "filenames", "keys, values"].forEach((label) => {
        const stored = label.replace(/\s/g, "");
        pop.append(menuButton(label, current.replace(/\s/g, "") === stored, () => {
          dropCalls(pred);
          pred.extract = stored.split(",");
          pred.extractSeen = true;
          closeToken(pred);
        }));
      });
      pop.append(menuButton("remove", false, () => {
        dropCalls(pred);
        pred.extractSeen = false;
        pred.quantifier = "none";
        pred.useFirst = false;
        closeToken(pred);
      }));
    });
  }
  if (slot === "map") {
    const maps = (pred.maps || []).map((item) => String(item || "").toLowerCase()).filter((item) => RB_MAPS.includes(item));
    const node = tokenWrap(pred, "map", "map()", "ptaf-rb-tok-fn", (pop) => {
      RB_MAPS.forEach((name) => {
        const order = maps.indexOf(name);
        pop.append(menuButton((order >= 0 ? (order + 1) + " " : "") + "map(" + name + ")", order >= 0, () => {
          dropCalls(pred);
          const list = (pred.maps || []).map((item) => String(item || "").toLowerCase()).filter((item) => RB_MAPS.includes(item));
          pred.maps = list.includes(name) ? list.filter((item) => item !== name) : list.concat(name);
          const nextOps = opsForPredicate(pred);
          if (nextOps.length && !nextOps.includes(pred.op)) {
            pred.op = nextOps[0];
            pred.regex = pred.op === "matches_re";
          }
          ruleBuilderTokenOpen = pred.maps.length ? { pred, slot: "map" } : null;
          scheduleCommit();
          renderRuleBuilder();
        }));
      });
    });
    const button = node.querySelector(".ptaf-rb-tok");
    button.textContent = "map(";
    maps.forEach((name, index) => {
      if (index) {
        const comma = document.createElement("span");
        comma.className = "ptaf-rb-tok-dot";
        comma.textContent = ",";
        node.append(comma);
      }
      const chip = document.createElement("span");
      chip.className = "ptaf-rb-drag";
      chip.textContent = name;
      chip.draggable = true;
      chip.addEventListener("dragstart", (event) => {
        event.stopPropagation();
        ruleBuilderDrag = { pred, kind: "map", index };
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", name);
      });
      chip.addEventListener("dragover", (event) => {
        if (!ruleBuilderDrag || ruleBuilderDrag.kind !== "map" || ruleBuilderDrag.pred !== pred || ruleBuilderDrag.index === index) {
          return;
        }
        event.preventDefault();
        event.stopPropagation();
        chip.classList.add("is-drop");
      });
      chip.addEventListener("dragleave", () => chip.classList.remove("is-drop"));
      chip.addEventListener("drop", (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (!ruleBuilderDrag || ruleBuilderDrag.kind !== "map" || ruleBuilderDrag.pred !== pred) {
          return;
        }
        const next = maps.slice();
        const [item] = next.splice(ruleBuilderDrag.index, 1);
        next.splice(index, 0, item);
        pred.maps = next;
        dropCalls(pred);
        ruleBuilderDrag = null;
        scheduleCommit();
        renderRuleBuilder();
      });
      chip.addEventListener("click", (event) => event.stopPropagation());
      node.append(chip);
    });
    const close = document.createElement("span");
    close.className = "ptaf-rb-tok ptaf-rb-tok-fn";
    close.textContent = ")";
    node.append(close);
    return node;
  }
  if (slot === "quant") {
    const quant = quantifierOf(pred);
    return tokenWrap(pred, "quant", quant + "()", "ptaf-rb-tok-fn", (pop) => {
      ["any", "all", "first"].forEach((name) => {
        pop.append(menuButton(name + "()", quant === name, () => {
          dropCalls(pred);
          pred.quantifier = name;
          pred.useFirst = name === "first";
          pred.extractSeen = true;
          closeToken(pred);
        }));
      });
      pop.append(menuButton("remove", false, () => {
        dropCalls(pred);
        pred.quantifier = "none";
        pred.useFirst = false;
        closeToken(pred);
      }));
    });
  }
  if (slot === "json") {
    const paths = (pred.jsonPaths || []).filter(Boolean);
    const shown = paths.length > 1 ? paths[0] + "…" : (paths[0] || "$");
    return tokenWrap(pred, "json", "json_path(\"" + shown + "\")", "ptaf-rb-tok-fn", (pop) => {
      const input = document.createElement("input");
      input.className = "ptaf-rb-tok-input";
      input.spellcheck = false;
      input.placeholder = "$";
      input.value = paths.join(" | ");
      input.addEventListener("input", () => {
        dropCalls(pred);
        pred.jsonPaths = input.value.split("|").map((part) => part.trim()).filter(Boolean);
        scheduleCommit();
      });
      pop.append(input);
      pop.append(menuButton("remove", false, () => {
        dropCalls(pred);
        pred.jsonPaths = [];
        closeToken(pred);
      }));
    });
  }
  if (slot === "length") {
    return tokenWrap(pred, "length", "length()", "ptaf-rb-tok-fn", (pop) => {
      pop.append(menuButton("remove", false, () => {
        dropCalls(pred);
        pred.useLength = false;
        closeToken(pred);
      }));
    });
  }
  return tokenWrap(pred, "f", "f", "ptaf-rb-tok-slot", (pop) => {
    ["select", "extract", "any", "all", "first", "length", "json_path"].forEach((name) => {
      pop.append(menuButton(name, false, () => addChainFunction(pred, name)));
    });
    RB_MAPS.forEach((name) => {
      pop.append(menuButton("map(" + name + ")", false, () => addChainFunction(pred, name)));
    });
  });
}

function valueToken(pred) {
  if (RB_OPS_UNARY.has(pred.op)) {
    return document.createElement("span");
  }
  const rawArg = String(pred.arg || "");
  const shown = pred.op === "between"
    ? "(" + (pred.arg || "") + " .. " + (pred.arg2 || "") + ")"
    : "(" + (rawArg.length > 48 ? rawArg.slice(0, 48) + "…" : rawArg) + ")";
  if (pred.op !== "between" && rawArg.trim().startsWith("@")) {
    const node = tokenWrap(pred, "value", shown, "ptaf-rb-tok-val is-ref", (pop) => {
      const names = [];
      (ruleBuilderModel.with || []).forEach((item) => {
        const name = String((item && item.name) || "").replace(/^@/, "").trim();
        if (name && !item.rawLine && !names.includes(name)) {
          names.push(name);
        }
      });
      if (!names.length) {
        const empty = document.createElement("div");
        empty.className = "ptaf-rb-hint";
        empty.textContent = ruleBuilderCopy().templatesEmpty;
        pop.append(empty);
        return;
      }
      const current = rawArg.trim();
      names.forEach((name) => {
        const label = "@" + name;
        pop.append(menuButton(label, current === label, () => {
          pred.arg = label;
          closeToken(pred);
        }));
      });
    });
    const button = node.querySelector(".ptaf-rb-tok");
    if (button) {
      button.textContent = shown;
    }
    return node;
  }
  if (tokenIsOpen(pred, "value")) {
    const wrap = document.createElement("span");
    wrap.className = "ptaf-rb-tok-wrap";
    if (pred.op === "between") {
      ["arg", "arg2"].forEach((field) => {
        const input = document.createElement("input");
        input.className = "ptaf-rb-tok-input";
        input.spellcheck = false;
        input.placeholder = field === "arg2" ? "to" : "from";
        input.value = pred[field] || "";
        input.addEventListener("input", () => {
          pred[field] = input.value;
          scheduleCommit();
        });
        wrap.append(input);
      });
    } else {
      const input = document.createElement("input");
      input.className = "ptaf-rb-tok-input";
      input.spellcheck = false;
      input.placeholder = pred.op === "matches_re" ? "pattern" : "value";
      input.value = pred.arg || "";
      input.addEventListener("input", () => {
        pred.arg = input.value;
        pred.regex = pred.op === "matches_re";
        scheduleCommit();
      });
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === "Escape") {
          ruleBuilderTokenOpen = null;
          renderRuleBuilder();
        }
      });
      wrap.append(input);
    }
    if (ruleBuilderTokenFocus) {
      ruleBuilderTokenFocus = false;
      queueMicrotask(() => {
        const field = wrap.querySelector("input");
        if (field) {
          field.focus();
        }
      });
    }
    return wrap;
  }
  let text = "";
  if (pred.op === "between") {
    text = "(" + (pred.arg || "") + " .. " + (pred.arg2 || "") + ")";
  } else {
    const raw = String(pred.arg || "");
    text = "(" + (raw.length > 48 ? raw.slice(0, 48) + "…" : raw) + ")";
  }
  const button = document.createElement("button");
  button.type = "button";
  button.className = "ptaf-rb-tok ptaf-rb-tok-val";
  if (String(pred.arg || "").trim().startsWith("@")) {
    button.classList.add("is-ref");
  } else if (pred.op === "matches_re" || pred.regex) {
    button.classList.add("is-re");
  }
  button.textContent = text;
  button.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    toggleToken(pred, "value");
  });
  return button;
}

function renderPredicateRow(pred, parentGroup, index) {
  const copy = ruleBuilderCopy();
  const line = document.createElement("div");
  line.className = "ptaf-rb-q-line" + (pred.kind === "raw" ? " is-raw" : "");
  if (pred.kind === "raw") {
    const area = document.createElement("textarea");
    area.className = "ptaf-rb-input ptaf-rb-area";
    area.spellcheck = false;
    area.rows = 2;
    area.value = pred.raw || "";
    area.addEventListener("input", () => {
      pred.raw = area.value;
      scheduleCommit();
    });
    const warn = document.createElement("span");
    warn.className = "ptaf-rb-hint";
    warn.textContent = copy.raw;
    line.append(area, warn, makeRemove(() => {
      parentGroup.items.splice(index, 1);
      scheduleCommit();
      renderRuleBuilder();
    }));
    return line;
  }

  refreshKind(pred);
  if (!Array.isArray(pred.maps)) {
    pred.maps = [];
  }
  if (!Array.isArray(pred.jsonPaths)) {
    pred.jsonPaths = [];
  }
  const varCell = document.createElement("div");
  varCell.className = "ptaf-rb-col-var";
  const chainCell = document.createElement("div");
  chainCell.className = "ptaf-rb-col-chain";
  const opCell = document.createElement("div");
  opCell.className = "ptaf-rb-col-op";
  const rest = document.createElement("div");
  rest.className = "ptaf-rb-col-rest";
  renderChain(pred, varCell, chainCell);

  const available = opsForPredicate(pred);
  if (available.length && !available.includes(pred.op)) {
    pred.op = available[0];
    pred.regex = pred.op === "matches_re";
  }
  opCell.append(tokenWrap(pred, "op", opTokenLabel(pred.op), "ptaf-rb-tok-op" + (pred.op === "matches_re" ? " is-regex" : ""), (pop) => {
    opsForPredicate(pred).forEach((name) => {
      pop.append(menuButton(opTokenLabel(name), name === pred.op, () => {
        dropCalls(pred);
        pred.op = name;
        pred.regex = name === "matches_re";
        const arg = String(pred.arg || "").trim();
        if (name === "matches_re" && arg.startsWith("@")) {
          pred.arg = "";
        }
        if (name !== "matches" && name !== "matches_re" && arg.startsWith("@")) {
          const refName = pred.arg.trim().slice(1);
          const binding = bindingNamed(refName);
          pred.arg = binding ? binding.value : "";
        }
        closeToken(pred);
      }));
    });
  }));
  opCell.append(valueToken(pred));
  const valueArg = String(pred.arg || "").trim();
  if ((pred.op === "matches" || pred.op === "matches_re") && !valueArg.startsWith("@")) {
    const lift = document.createElement("button");
    lift.type = "button";
    lift.className = "ptaf-rb-tok ptaf-rb-tok-mini";
    lift.textContent = "@";
    lift.title = "Extract pattern";
    lift.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const name = freshBindingName();
      ruleBuilderModel.with.push({ name, regex: pred.op === "matches_re", value: pred.arg || "", rawLine: false });
      pred.arg = "@" + name;
      scheduleCommit();
      renderRuleBuilder();
    });
    opCell.append(lift);
  }
  if (pred.negate) {
    varCell.insertBefore(notAction(pred), varCell.firstChild);
  }
  const opGap = document.createElement("span");
  opGap.className = "ptaf-rb-tok-dot ptaf-rb-op-gap";
  opGap.textContent = ".";
  rest.append(chainCell, opGap, opCell);
  line.append(varCell, rest);
  bindPickTarget(line, parentGroup, index);
  line.querySelectorAll(".ptaf-rb-tok-wrap").forEach((wrap) => {
    if (String(wrap.dataset.slot || "").startsWith("var-")) {
      enableRowDrag(wrap, pred, parentGroup);
    }
  });
  bindRowDrop(line, parentGroup, index);

  const tools = toolStrip();
  const clone = document.createElement("button");
  clone.type = "button";
  clone.className = "ptaf-rb-q-mini";
  clone.textContent = "⧉";
  clone.title = copy.addRule;
  clone.addEventListener("click", () => {
    const copyPred = JSON.parse(JSON.stringify(pred));
    parentGroup.items.splice(index + 1, 0, copyPred);
    scheduleCommit();
    renderRuleBuilder();
  });
  tools.append(clone);
  if (!pred.negate) {
    tools.append(notAction(pred));
  }
  if ((parentGroup.items || []).length >= 2 && !(ruleBuilderPick && ruleBuilderPick.group === parentGroup)) {
    tools.append(groupButton(parentGroup, index, copy.groupRows));
  }
  tools.append(makeRemove(() => {
    parentGroup.items.splice(index, 1);
    scheduleCommit();
    renderRuleBuilder();
  }));
  rest.append(tools);
  return line;
}

function parenLine(mark) {
  const row = document.createElement("div");
  row.className = "ptaf-rb-paren";
  const sign = document.createElement("span");
  sign.className = "ptaf-rb-paren-mark";
  sign.textContent = mark;
  row.append(sign);
  return row;
}

function renderGroup(group, depth, parentGroup, indexInParent, linkRow) {
  const copy = ruleBuilderCopy();
  const join = group.join === "or" ? "or" : "and";
  const picking = ruleBuilderPick && ruleBuilderPick.group === group;
  const box = document.createElement("div");
  box.className = `ptaf-rb-q ptaf-rb-join-${join}` + (depth ? " ptaf-rb-q-nested" : "") + (picking ? " is-picking" : "");
  if (picking) {
    box.dataset.rbPicking = "1";
  }
  if (parentGroup) {
    bindPickTarget(box, parentGroup, indexInParent);
  }
  bindGroupDrop(box, group);
  const showParen = Boolean(group.negate) || (depth > 0 && Boolean(group.explicit));
  const open = showParen ? parenLine("(") : null;
  const bar = document.createElement("div");
  bar.className = "ptaf-rb-q-bar";
  if (picking) {
    const hint = document.createElement("span");
    hint.className = "ptaf-rb-hint";
    hint.textContent = copy.groupHint;
    const done = document.createElement("button");
    done.type = "button";
    done.className = "ptaf-rb-q-add";
    done.textContent = copy.groupDone;
    done.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      commitPick();
    });
    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.className = "ptaf-rb-q-add";
    cancel.textContent = copy.groupCancel;
    cancel.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      cancelPick();
    });
    bar.append(hint, done, cancel);
  }
  const tools = toolStrip();
  if (!group.negate && (!parentGroup || !picking)) {
    tools.append(notAction(group));
  }
  if (parentGroup && !picking) {
    if ((parentGroup.items || []).length >= 2 && !(ruleBuilderPick && ruleBuilderPick.group === parentGroup)) {
      tools.append(groupButton(parentGroup, indexInParent, copy.groupRows));
    }
    if (!group.negate) {
      const ungroup = document.createElement("button");
      ungroup.type = "button";
      ungroup.className = "ptaf-rb-q-mini";
      ungroup.textContent = "⊟";
      ungroup.title = copy.ungroup;
      ungroup.addEventListener("click", () => {
        const children = group.items || [];
        if (children[0] && indexInParent > 0) {
          children[0].link = linkOf(group, parentGroup.join);
        }
        parentGroup.items.splice(indexInParent, 1, ...children);
        ruleBuilderPick = null;
        scheduleCommit();
        renderRuleBuilder();
      });
      tools.append(ungroup);
    }
    tools.append(makeRemove(() => {
      parentGroup.items.splice(indexInParent, 1);
      scheduleCommit();
      renderRuleBuilder();
    }));
  }
  if (tools.childNodes.length) {
    if (linkRow) {
      linkRow.append(tools);
    } else if (open) {
      open.append(tools);
    } else {
      bar.append(tools);
    }
  }
  if (bar.childNodes.length) {
    box.append(bar);
  }
  if (group.negate) {
    const notRow = document.createElement("div");
    notRow.className = "ptaf-rb-not-line";
    notRow.append(notAction(group));
    box.append(notRow);
  }
  if (open) {
    box.append(open);
  }

  const body = document.createElement("div");
  body.className = "ptaf-rb-q-body" + (showParen ? " ptaf-rb-q-indent" : "");
  (group.items || []).forEach((item, itemIndex) => {
    const node = item || defaultPredicate();
    const link = connectorLine(node, group, itemIndex);
    if (link) {
      body.append(link);
    }
    if (node.kind === "group") {
      body.append(renderGroup(node, depth + 1, group, itemIndex, link));
    } else {
      body.append(renderPredicateRow(node, group, itemIndex));
    }
  });
  box.append(body);

  const actions = document.createElement("div");
  actions.className = "ptaf-rb-q-actions";
  const addRule = document.createElement("button");
  addRule.type = "button";
  addRule.className = "ptaf-rb-q-add";
  addRule.textContent = "Add variable";
  addRule.addEventListener("click", () => {
    const pred = defaultPredicate();
    const prev = group.items[group.items.length - 1];
    if (prev) {
      pred.link = linkOf(prev, group.join);
    }
    group.items.push(pred);
    scheduleCommit();
    renderRuleBuilder();
  });
  const addGroup = document.createElement("button");
  addGroup.type = "button";
  addGroup.className = "ptaf-rb-q-add";
  addGroup.textContent = "( )";
  addGroup.title = copy.addGroup;
  addGroup.addEventListener("click", () => {
    const nested = emptyGroup(group.join === "or" ? "and" : "or");
    nested.explicit = true;
    nested.items.push(defaultPredicate());
    group.items.push(nested);
    scheduleCommit();
    renderRuleBuilder();
  });
  if (depth === 0 && !picking) {
    actions.append(addRule, addGroup);
    box.append(actions);
  }
  if (showParen) {
    box.append(parenLine(")"));
  }
  if (depth === 0) {
    const preview = document.createElement("pre");
    preview.className = "ptaf-rb-dsl";
    preview.textContent = compileRuleModel(ruleBuilderModel);
    box.append(preview);
  }
  return box;
}

if (!window.__ptafRuleBuilderResize) {
  window.__ptafRuleBuilderResize = true;
  window.addEventListener("resize", () => {
    placeRuleBuilder(document.getElementById(RULE_BUILDER_ID));
  });
}

function setRuleBuilderClip(host, open) {
  let node = host && host.parentElement;
  while (node && node !== document.documentElement) {
    if (open) {
      if (node.dataset.ptafRbOverflow == null) {
        node.dataset.ptafRbOverflow = node.style.overflow || "";
      }
      node.style.overflow = "visible";
    } else if (node.dataset.ptafRbOverflow != null) {
      node.style.overflow = node.dataset.ptafRbOverflow;
      delete node.dataset.ptafRbOverflow;
    }
    node = node.parentElement;
  }
}

function placeRuleBuilder(host) {
  if (!host) {
    return;
  }
  if (ruleBuilderMode !== "graph") {
    host.style.marginLeft = "0";
    host.style.width = "100%";
    host.style.maxWidth = "";
    setRuleBuilderClip(host, false);
    return;
  }
  const field = ruleBuilderField();
  const card = field && field.closest("ptaf-user-rule-form-card, ptaf-card, ptaf-user-rule-base-form");
  const content = (card && (card.querySelector(":scope > .content") || card.querySelector(".content"))) || card || field;
  setRuleBuilderClip(host, true);
  host.style.marginLeft = "0";
  host.style.width = "100%";
  host.style.maxWidth = "none";
  if (!content) {
    return;
  }
  const hostLeft = host.getBoundingClientRect().left;
  const left = Math.min(hostLeft, content.getBoundingClientRect().left);
  const right = window.innerWidth - 16;
  const width = Math.round(right - left);
  if (width > 0) {
    host.style.marginLeft = `${Math.round(left - hostLeft)}px`;
    host.style.width = `${width}px`;
  }
}

function renderRuleBuilder() {
  const theme = ruleBuilderTheme;
  if (!theme) {
    return;
  }
  try {
    const copy = ruleBuilderCopy();
    theme.dataset.theme = typeof pageTheme === "function" ? pageTheme() : "dark";
    theme.querySelectorAll(".ptaf-rb-mode").forEach((button) => {
      button.textContent = button.dataset.mode === "graph" ? copy.graph : copy.text;
      button.classList.toggle("is-on", button.dataset.mode === ruleBuilderMode);
    });
    const panel = theme.querySelector(".ptaf-rb-panel");
    panel.hidden = ruleBuilderMode !== "graph";
    const note = theme.querySelector(".ptaf-rb-note");
    if (note) {
      note.textContent = copy.note;
    }
    if (!Array.isArray(ruleBuilderModel.with)) {
      ruleBuilderModel.with = [];
    }
    renderComments(theme.querySelector(".ptaf-rb-comments"));
    renderBindings(theme.querySelector(".ptaf-rb-with"));
    if (!ruleBuilderModel.root || ruleBuilderModel.root.kind !== "group") {
      ruleBuilderModel.root = emptyGroup("and");
    }
    theme.querySelectorAll(":scope > .ptaf-rb-tok-pop").forEach((node) => node.remove());
    theme.querySelector(".ptaf-rb-tree").replaceChildren(renderGroup(ruleBuilderModel.root, 0, null, 0));
    placeOpenTokenPops();
    const host = document.getElementById(RULE_BUILDER_ID);
    placeRuleBuilder(host);
  } catch (error) {
    console.error("ptaf-rule-builder render failed", error);
  }
}

async function commitRuleBuilder() {
  if (!ruleBuilderSynced) {
    return;
  }
  ruleBuilderSuspend = true;
  const text = compileRuleModel(ruleBuilderModel);
  await writeRuleCode(text);
  window.setTimeout(() => {
    ruleBuilderSuspend = false;
  }, 200);
}

async function syncRuleBuilderFromEditor() {
  if (ruleBuilderSuspend) {
    return;
  }
  const text = await readRuleCode();
  if (text == null || !String(text).trim()) {
    return;
  }
  if (String(text).trim() === String(compileRuleModel(ruleBuilderModel)).trim()) {
    return;
  }
  ruleBuilderPick = null;
  ruleBuilderMapsOpen = null;
  ruleBuilderTokenOpen = null;
  ruleBuilderModel = parseRuleModel(text);
  renderRuleBuilder();
}

async function applyRuleBuilderMode(mode) {
  const next = mode === "graph" ? "graph" : "text";
  if (next === "text" && ruleBuilderMode === "graph") {
    await commitRuleBuilder();
  }
  if (next === "graph") {
    await syncRuleBuilderFromEditor();
  }
  ruleBuilderMode = next;
  await setRuleEditorHidden(next === "graph");
  renderRuleBuilder();
}

async function syncRuleBuilder() {
  if (ruleBuilderStopped || !ruleBuilderAlive()) {
    stopRuleBuilder();
    return;
  }
  if (!ruleBuilderEnabled) {
    removeRuleBuilderHost();
    return;
  }
  const field = ruleBuilderField();
  if (!field) {
    removeRuleBuilderHost();
    return;
  }
  const firstMount = !document.getElementById(RULE_BUILDER_ID);
  if (!ensureRuleBuilderHost()) {
    return;
  }
  await injectRuleBuilderPage();
  if (firstMount) {
    if (ruleBuilderMode === "graph") {
      await syncRuleBuilderFromEditor();
    }
    await setRuleEditorHidden(ruleBuilderMode === "graph");
    renderRuleBuilder();
    return;
  }
  await setRuleEditorHidden(ruleBuilderMode === "graph");
  placeRuleBuilder(document.getElementById(RULE_BUILDER_ID));
}

function scheduleRuleBuilder() {
  if (ruleBuilderStopped || ruleBuilderFrame) {
    return;
  }
  ruleBuilderFrame = requestAnimationFrame(() => {
    ruleBuilderFrame = 0;
    syncRuleBuilder();
  });
}

function stopRuleBuilder() {
  if (ruleBuilderStopped) {
    return;
  }
  ruleBuilderStopped = true;
  if (ruleBuilderFrame) {
    cancelAnimationFrame(ruleBuilderFrame);
    ruleBuilderFrame = 0;
  }
  if (ruleBuilderCommitTimer) {
    window.clearTimeout(ruleBuilderCommitTimer);
    ruleBuilderCommitTimer = 0;
  }
  if (ruleBuilderObserver) {
    ruleBuilderObserver.disconnect();
    ruleBuilderObserver = null;
  }
  removeRuleBuilderHost();
}

function watchRuleBuilder() {
  if (ruleBuilderObserver || ruleBuilderStopped || !document.body) {
    return;
  }
  const isOwn = (node) => {
    if (!node || node.nodeType !== 1) {
      return false;
    }
    return node.id === RULE_BUILDER_ID || Boolean(node.closest && node.closest("#" + RULE_BUILDER_ID));
  };
  ruleBuilderObserver = new MutationObserver((records) => {
    for (let index = 0; index < records.length; index += 1) {
      const record = records[index];
      if (isOwn(record.target)) {
        continue;
      }
      let skip = true;
      record.addedNodes.forEach((node) => {
        if (!isOwn(node)) {
          skip = false;
        }
      });
      record.removedNodes.forEach((node) => {
        if (!isOwn(node)) {
          skip = false;
        }
      });
      if (!skip) {
        scheduleRuleBuilder();
        return;
      }
    }
  });
  ruleBuilderObserver.observe(document.body, { childList: true, subtree: true });
  scheduleRuleBuilder();
}

function applyRuleBuilderSetting(enabled) {
  ruleBuilderEnabled = Boolean(enabled);
  ruleBuilderStopped = false;
  if (!ruleBuilderEnabled) {
    removeRuleBuilderHost();
    return;
  }
  watchRuleBuilder();
  scheduleRuleBuilder();
}

function bootRuleBuilder() {
  if (!document.body || !ruleBuilderAlive()) {
    return;
  }
  if (!chrome.storage || !chrome.storage.local) {
    applyRuleBuilderSetting(false);
    return;
  }
  chrome.storage.local.get({ userRuleBuilder: false, userRuleBuilderMode: "text" }, (items) => {
    ruleBuilderMode = items && items.userRuleBuilderMode === "graph" ? "graph" : "text";
    applyRuleBuilderSetting(items && items.userRuleBuilder);
  });
  if (chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") {
        return;
      }
      if (changes.userRuleBuilderMode) {
        applyRuleBuilderMode(changes.userRuleBuilderMode.newValue);
      }
      if (changes.userRuleBuilder) {
        applyRuleBuilderSetting(changes.userRuleBuilder.newValue);
      }
    });
  }
}

if (typeof document !== "undefined") {
  bootRuleBuilder();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { compileRuleModel, parseRuleModel, escapeDslString };
}
