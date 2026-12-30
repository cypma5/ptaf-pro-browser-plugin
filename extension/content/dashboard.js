const DASH_ITEM_ID = "ptaf-dash-tab";
const DASH_HOST_ID = "ptaf-dash-view";
const DASH_STYLE_ID = "ptaf-dash-page-style";
const DASH_COLORS = ["#5b8def", "#e06ca8", "#3dbe8c", "#e0a045", "#8b7cf7", "#4ec4d4", "#e06b5c", "#a3c44a"];
const DASH_SCHEME_ITEM = /схема конфигурации|configuration scheme/i;

let dashHost = null;
let dashOpen = false;
let dashFrame = 0;
let dashObserver = null;
let dashThemeObserver = null;
let dashResize = null;
let dashStopped = false;
let dashToken = 0;
let dashModel = null;
let dashView = null;
let dashFilterId = "";
let dashSavedLabel = "";
let dashLayoutLock = false;
let dashScreen = "chain";
let dashShowEvents = false;
let dashEventPreset = "1d";
let dashEventCustom = null;
let dashEventCounts = new Map();
let dashEventToken = 0;
let dashInstallIds = [""];

const DASH_EVENT_PRESETS = [
  { id: "5m", label: "За последние 5 минут", seconds: 300 },
  { id: "10m", label: "За последние 10 минут", seconds: 600 },
  { id: "15m", label: "За последние 15 минут", seconds: 900 },
  { id: "30m", label: "За последние 30 минут", seconds: 1800 },
  { id: "1h", label: "За последний час", seconds: 3600 },
  { id: "6h", label: "За последние 6 часов", seconds: 21600 },
  { id: "12h", label: "За последние 12 часов", seconds: 43200 },
  { id: "1d", label: "За последний день", seconds: 86400 },
  { id: "1w", label: "За последнюю неделю", seconds: 604800 },
  { id: "1mo", label: "За последний месяц", seconds: 2592000 },
  { id: "all", label: "За все время", seconds: 0 },
  { id: "custom", label: "За период" },
];

const DASH_EVENT_LEVELS = [
  { id: "high", label: "Высокая" },
  { id: "medium", label: "Средняя" },
  { id: "low", label: "Низкая" },
  { id: "none", label: "Нет" },
];

const DASH_SUBMENU_ID = "ptaf-dash-submenu";

function dashAlive() {
  try {
    return Boolean(chrome.runtime && chrome.runtime.id && typeof api === "function" && typeof attachUi === "function");
  } catch (error) {
    return false;
  }
}

function dashItems(body) {
  if (Array.isArray(body)) {
    return body;
  }
  if (body && Array.isArray(body.items)) {
    return body.items;
  }
  return [];
}

function dashText(value) {
  if (typeof value === "string") {
    return value.trim();
  }
  if (value && typeof value === "object") {
    const nested = value.value || value.name || value.host || value.location || value.path || "";
    return String(nested).trim();
  }
  return "";
}

function dashTextList(value) {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.map(dashText).filter(Boolean);
}

function dashProtocol(balancer) {
  const options = balancer && balancer.protocol_options;
  return options && options.type ? String(options.type) : "";
}

function dashVipAddress(vip) {
  const options = vip && vip.options;
  if (options && options.address) {
    return String(options.address);
  }
  return "";
}

function dashVipTone(vip) {
  const value = vip && vip.status && vip.status.value;
  if (!value || value === "SUCCESS") {
    return "ok";
  }
  return "bad";
}

function dashWorst(left, right) {
  const rank = { ok: 0, warn: 1, bad: 2 };
  return (rank[right] || 0) > (rank[left] || 0) ? right : left;
}

function dashAppMode(mode) {
  if (mode === "PASSIVE") {
    return "passive";
  }
  if (mode === "ACTIVE_DETECTION") {
    return "detect";
  }
  return "active";
}

function dashWorstMode(left, right) {
  const rank = { active: 0, detect: 1, passive: 2 };
  return (rank[right] || 0) > (rank[left] || 0) ? right : left;
}

function dashWeight(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 1;
}

function dashProfileBackends(profile) {
  const list = profile && Array.isArray(profile.backends) ? profile.backends : [];
  return list.map((item) => {
    if (typeof item === "string") {
      return { id: item, enabled: true, status: "", weight: 1 };
    }
    if (!item || typeof item !== "object") {
      return null;
    }
    const id = item.id || item.backend_id || "";
    if (!id) {
      return null;
    }
    return {
      id: String(id),
      enabled: item.enabled !== false,
      status: item.status ? String(item.status) : "",
      weight: dashWeight(item.weight),
      health: item.health_status || item.health || "",
    };
  }).filter(Boolean);
}

function dashRememberRole(node, status) {
  if (status === "STANDBY") {
    node.roles.add("active");
  } else if (status === "BACKUP") {
    node.roles.add("backup");
  }
}

function dashRememberWeight(node, method, weight) {
  if (method !== "ROUND_ROBIN" || !Number.isFinite(weight)) {
    return;
  }
  if (node.weights.indexOf(weight) === -1) {
    node.weights.push(weight);
    node.weights.sort((left, right) => left - right);
  }
}

function dashHealthProtocol(profile) {
  const check = profile && (profile.health_check || profile.active_health_check || profile.healthcheck);
  if (check && typeof check === "object") {
    return String(check.protocol || check.type || check.check_protocol || "");
  }
  return profile && profile.check_protocol ? String(profile.check_protocol) : "";
}

function dashHealthState(value) {
  if (typeof value === "boolean") {
    return value;
  }
  if (value && typeof value === "object") {
    if (typeof value.healthy === "boolean") {
      return value.healthy;
    }
    const nested = value.status || value.state || value.health || value.health_status || value.result;
    if (nested && nested !== value) {
      return dashHealthState(nested);
    }
    return null;
  }
  const status = String(value || "").trim().toUpperCase();
  if (status === "HEALTHY" || status === "UP" || status === "OK" || status === "SUCCESS" || status === "TRUE" || status === "AVAILABLE" || status === "REACHABLE") {
    return true;
  }
  if (status === "UNHEALTHY" || status === "DOWN" || status === "FAILED" || status === "ERROR" || status === "FALSE" || status === "UNAVAILABLE" || status === "UNREACHABLE" || status === "NOT_AVAILABLE" || status === "DISABLED" || status === "UNKNOWN") {
    return false;
  }
  return null;
}

function dashHealthLabel(value, healthy) {
  const status = String(value || "").trim().toLowerCase();
  if (status === "disabled") {
    return "Disabled";
  }
  if (status === "unknown") {
    return "Unknown";
  }
  return healthy ? "Healthy" : "Unhealthy";
}

function dashHealthTarget(address, port) {
  const host = address ? String(address) : "";
  if (!host) {
    return "";
  }
  if (port == null || port === "") {
    return host;
  }
  return `${host}:${port}`;
}

function dashHealthRows(body) {
  if (!body) {
    return [];
  }
  const list = Array.isArray(body)
    ? body
    : (body.items || body.checks || body.results || body.statuses || body.backends || []);
  return Array.isArray(list) ? list : [];
}

function dashHealthForProfile(profile, extra) {
  const lines = [];
  const seen = new Set();
  const protocol = dashHealthProtocol(profile);
  const profileId = profile && profile.id ? String(profile.id) : "";
  const profileName = profile && (profile.name || profile.id) || "";

  function add(row) {
    if (!row) {
      return;
    }
    const healthy = row.healthy != null ? row.healthy : dashHealthState(row.status || row.state || row.health || row.health_status);
    if (healthy == null) {
      return;
    }
    const backendId = String(row.backend_id || row.backendId || row.id || "");
    const address = row.address || row.host || "";
    const port = row.port;
    const target = dashHealthTarget(address, port);
    const key = `${backendId}|${target}|${healthy}`;
    if (seen.has(key)) {
      return;
    }
    seen.add(key);
    lines.push({
      profile: row.profile || row.traffic_profile_name || row.profile_name || profileName,
      protocol: row.protocol || row.check_protocol || protocol,
      healthy,
      target,
      backendId,
    });
  }

  dashProfileBackends(profile).forEach((bound) => {
    if (!bound.health) {
      return;
    }
    const health = bound.health;
    add({
      backendId: bound.id,
      status: health,
      protocol: (health && health.protocol) || protocol,
      address: health && (health.address || health.host),
      port: health && health.port,
    });
  });
  const nested = profile && (profile.health_checks || profile.backend_health || profile.health_status);
  dashHealthRows(nested).forEach((row) => add(row));
  (extra || []).forEach((row) => {
    const rowProfile = String(row.traffic_profile_id || row.profile_id || "");
    const rowBackend = String(row.backend_id || row.backendId || "");
    if (rowProfile) {
      if (profileId && rowProfile !== profileId) {
        return;
      }
    } else if (rowBackend) {
      const known = dashProfileBackends(profile).some((bound) => bound.id === rowBackend);
      if (!known) {
        return;
      }
    } else {
      return;
    }
    add(row);
  });
  return lines;
}

function dashApplicationHealthRecords(body) {
  if (!body || typeof body !== "object") {
    return [];
  }
  if (Array.isArray(body)) {
    return body;
  }
  const list = body.items || body.applications || body.results;
  if (Array.isArray(list)) {
    return list;
  }
  const skip = new Set(["protocol", "check_protocol", "status", "health"]);
  const ids = Object.keys(body).filter((key) => !skip.has(key) && body[key] != null && typeof body[key] !== "function");
  if (!ids.length || ids.some((key) => typeof body[key] !== "object" && typeof body[key] !== "string" && typeof body[key] !== "boolean")) {
    return [];
  }
  return ids.map((id) => {
    const value = body[id];
    if (value && typeof value === "object" && !Array.isArray(value)) {
      return Object.assign({ id }, value);
    }
    return { id, status: value };
  });
}

function dashApplicationRecord(app, records) {
  const id = app && app.id ? String(app.id) : "";
  const name = app && app.name ? String(app.name) : "";
  return (records || []).find((row) => {
    if (!row || typeof row !== "object") {
      return false;
    }
    const rowId = String(row.application_id || row.app_id || "");
    if (id && rowId === id) {
      return true;
    }
    const ownId = String(row.id || "");
    if (id && ownId === id && !row.backend_id && !row.traffic_profile_id) {
      return true;
    }
    const rowName = String(row.application_name || row.app_name || "");
    return Boolean(name && rowName && rowName === name);
  }) || null;
}

function dashLinesFromApplicationRecord(record) {
  if (!record) {
    return [];
  }
  const protocol = record.probe_type || record.protocol || record.check_protocol || (record.health_check && record.health_check.protocol) || "";
  const nested = record.traffic_profiles || record.profiles || record.checks || record.backends || record.targets;
  const lines = [];
  if (Array.isArray(nested)) {
    nested.forEach((item) => {
      if (!item || typeof item !== "object") {
        return;
      }
      const children = item.backends || item.targets;
      if (Array.isArray(children) && children.length) {
        children.forEach((child) => {
          if (!child || typeof child !== "object") {
            return;
          }
          const rawStatus = child.status || child.health || child.health_status || item.status || item.health;
          const healthy = dashHealthState(rawStatus);
          if (healthy == null) {
            return;
          }
          lines.push({
            profile: item.name || item.traffic_profile_name || item.profile_name || "",
            profileId: String(item.traffic_profile_id || item.profile_id || ""),
            protocol: child.protocol || item.protocol || protocol,
            healthy,
            statusText: dashHealthLabel(rawStatus, healthy),
            target: dashHealthTarget(child.address || child.host || item.address || item.host, child.port != null ? child.port : item.port),
            backendId: String(child.backend_id || child.id || ""),
          });
        });
        return;
      }
      const healthy = dashHealthState(item.status || item.health || item.health_status || item.state);
      if (healthy == null) {
        return;
      }
      lines.push({
        profile: item.name || item.traffic_profile_name || item.profile_name || "",
        protocol: item.protocol || protocol,
        healthy,
        target: dashHealthTarget(item.address || item.host, item.port),
        backendId: String(item.backend_id || ""),
      });
    });
  }
  if (lines.length) {
    return lines;
  }
  const healthy = dashHealthState(record.status || record.health || record.health_status || record.state || record.result);
  if (healthy == null) {
    return [];
  }
  return [{
    profile: "",
    protocol,
    healthy,
    target: "",
    backendId: "",
    aggregate: true,
  }];
}

function dashAppHealth(node, profileLinks) {
  const lines = [];
  const seen = new Set();
  if (node.appLines && node.appLines.length) {
    const onlyAggregate = node.appLines.length === 1 && node.appLines[0].aggregate;
    if (onlyAggregate) {
      const summary = node.appLines[0];
      node.profileRefs.forEach((ref) => {
        const link = profileLinks.get(ref);
        if (!link) {
          return;
        }
        if (!link.backends.length) {
          lines.push({
            profile: link.name,
            profileId: String(link.profileId || ""),
            protocol: summary.protocol || link.healthProtocol || "",
            healthy: summary.healthy,
            statusText: summary.statusText,
            target: "",
            backendId: "",
          });
          return;
        }
        link.backends.forEach((bound) => {
          const catalog = link.backendById.get(bound.id);
          lines.push({
            profile: link.name,
            profileId: String(link.profileId || ""),
            protocol: summary.protocol || link.healthProtocol || "",
            healthy: summary.healthy,
            statusText: summary.statusText,
            target: catalog ? dashHealthTarget(catalog.address, catalog.port) : "",
            backendId: bound.id ? String(bound.id) : "",
          });
        });
      });
    } else {
      node.appLines.forEach((line) => {
        let target = line.target;
        let profile = line.profile;
        node.profileRefs.forEach((ref) => {
          const link = profileLinks.get(ref);
          if (!link) {
            return;
          }
          if (!profile && line.profileId && String(link.profileId) === String(line.profileId)) {
            profile = link.name;
          }
          if (!target && line.backendId) {
            const catalog = link.backendById.get(line.backendId);
            if (catalog) {
              target = dashHealthTarget(catalog.address, catalog.port);
            }
          }
        });
        lines.push({
          profile,
          profileId: line.profileId || "",
          protocol: line.protocol,
          healthy: line.healthy,
          statusText: line.statusText,
          target,
          backendId: line.backendId || "",
        });
      });
    }
    if (lines.length) {
      return {
        ok: lines.every((line) => line.healthy),
        protocol: lines.map((line) => line.protocol).find(Boolean) || "",
        lines,
      };
    }
  }
  node.profileRefs.forEach((ref) => {
    const link = profileLinks.get(ref);
    if (!link) {
      return;
    }
    (link.health || []).forEach((line) => {
      let target = line.target;
      if (!target && line.backendId) {
        const catalog = link.backendById.get(line.backendId);
        if (catalog) {
          target = dashHealthTarget(catalog.address, catalog.port);
        }
      }
      const key = `${link.profileId}|${line.backendId}|${target}|${line.healthy}`;
      if (seen.has(key)) {
        return;
      }
      seen.add(key);
      lines.push({
        profile: line.profile || link.name,
        profileId: String(link.profileId || line.profileId || ""),
        protocol: line.protocol || link.healthProtocol || "",
        healthy: line.healthy,
        statusText: line.statusText,
        target,
        backendId: line.backendId || "",
      });
    });
  });
  if (!lines.length) {
    return null;
  }
  return {
    ok: lines.every((line) => line.healthy),
    protocol: lines.map((line) => line.protocol).find(Boolean) || "",
    lines,
  };
}

function dashListenEndpoints(profile, vipById) {
  const balancer = (profile && profile.balancer) || {};
  const type = balancer.type || "";
  const port = Number(balancer.listen_port) || 0;
  const protocol = dashProtocol(balancer);
  if (type === "EXTERNAL_BALANCER") {
    return [{
      key: `external:${protocol}:${port || 0}`,
      title: "Внешний балансировщик",
      protocol,
      port,
      tone: "ok",
    }];
  }
  const refs = [];
  if (type === "STATIC_BALANCER" && Array.isArray(balancer.vips)) {
    refs.push(...balancer.vips);
  } else if (balancer.vip_id) {
    refs.push(balancer.vip_id);
  }
  if (!refs.length) {
    return [{
      key: `missing:${profile.id || "profile"}:${port}`,
      title: port ? `Адрес не найден:${port}` : "Адрес не найден",
      protocol,
      tone: "bad",
    }];
  }
  return refs.map((ref) => {
    const vipId = typeof ref === "string" ? ref : (ref && ref.id) || "";
    const vip = vipById.get(vipId);
    const address = dashVipAddress(vip);
    if (!address) {
      return {
        key: `missing:${vipId || "vip"}:${port}`,
        title: port ? `Адрес не найден:${port}` : "Адрес не найден",
        protocol,
        tone: "bad",
      };
    }
    return {
      key: `${address}:${port}`,
      title: `${address}:${port}`,
      protocol,
      tone: dashVipTone(vip),
    };
  });
}

function dashByTitle(left, right) {
  return left.title.localeCompare(right.title, "ru");
}

function dashRanks(nodes) {
  const rank = new Map();
  nodes.forEach((node, index) => rank.set(node.id, index));
  return rank;
}

function dashLinkScore(id, edges, rank, neighborOf) {
  const values = [];
  edges.forEach((edge) => {
    const neighbor = neighborOf(edge, id);
    if (neighbor && rank.has(neighbor)) {
      values.push(rank.get(neighbor));
    }
  });
  if (!values.length) {
    return { linked: false, mean: 0, min: 0 };
  }
  const sum = values.reduce((total, value) => total + value, 0);
  return {
    linked: true,
    mean: sum / values.length,
    min: Math.min.apply(null, values),
  };
}

function dashOrderByLinks(nodes, edges, rank, neighborOf) {
  return nodes.slice().sort((left, right) => {
    const leftScore = dashLinkScore(left.id, edges, rank, neighborOf);
    const rightScore = dashLinkScore(right.id, edges, rank, neighborOf);
    if (leftScore.linked !== rightScore.linked) {
      return leftScore.linked ? -1 : 1;
    }
    if (leftScore.mean !== rightScore.mean) {
      return leftScore.mean - rightScore.mean;
    }
    if (leftScore.min !== rightScore.min) {
      return leftScore.min - rightScore.min;
    }
    return dashByTitle(left, right);
  });
}

function dashOrderBackends(nodes, edges, appRank, listenRank) {
  const appNeighbor = (edge, id) => (edge.to === id ? edge.from : "");
  const listenNeighbor = (edge, id) => (edge.to === id ? edge.listenId : "");
  return nodes.slice().sort((left, right) => {
    const leftApp = dashLinkScore(left.id, edges, appRank, appNeighbor);
    const rightApp = dashLinkScore(right.id, edges, appRank, appNeighbor);
    if (leftApp.linked !== rightApp.linked) {
      return leftApp.linked ? -1 : 1;
    }
    if (leftApp.mean !== rightApp.mean) {
      return leftApp.mean - rightApp.mean;
    }
    const leftListen = dashLinkScore(left.id, edges, listenRank, listenNeighbor);
    const rightListen = dashLinkScore(right.id, edges, listenRank, listenNeighbor);
    if (leftListen.min !== rightListen.min) {
      return leftListen.min - rightListen.min;
    }
    return dashByTitle(left, right);
  });
}

function dashUnique(list, value) {
  if (value && list.indexOf(value) === -1) {
    list.push(value);
  }
}

function dashBuildGraph(sources) {
  const realms = Array.isArray(sources) ? sources : [sources || {}];
  const multi = realms.length > 1;
  const listenMap = new Map();
  const profileLinks = new Map();
  const appMap = new Map();

  function addListen(endpoint, profile, label) {
    let node = listenMap.get(endpoint.key);
    if (!node) {
      node = {
        id: `listen:${endpoint.key}`,
        kind: "listen",
        title: endpoint.title,
        protocols: [],
        profiles: [],
        port: endpoint.port || 0,
        tone: endpoint.tone || "ok",
      };
      listenMap.set(endpoint.key, node);
    }
    if (endpoint.protocol && node.protocols.indexOf(endpoint.protocol) === -1) {
      node.protocols.push(endpoint.protocol);
    }
    const profileName = (profile && (profile.name || profile.id)) || "";
    const shown = profileName && label ? `${profileName} · ${label}` : profileName;
    dashUnique(node.profiles, shown);
    node.tone = dashWorst(node.tone, endpoint.tone || "ok");
    return node;
  }

  realms.forEach((realm) => {
    const label = realm && realm.label ? String(realm.label) : "";
    const vips = dashItems(realm && realm.vips);
    const profiles = dashItems(realm && realm.profiles);
    const applications = dashItems(realm && realm.applications);
    const backends = dashItems(realm && realm.backends);
    const vipById = new Map(vips.map((vip) => [vip.id, vip]));
    const backendById = new Map(backends.map((backend) => [backend.id, backend]));
    profiles.forEach((profile) => {
      const listenIds = dashListenEndpoints(profile, vipById).map((endpoint) => {
        const key = multi && label ? `${endpoint.key}|${label}` : endpoint.key;
        return addListen(Object.assign({}, endpoint, { key }), profile, multi ? label : "").id;
      });
      const profileKey = multi ? `${label}:${profile.id}` : profile.id;
      profileLinks.set(profileKey, {
        profileId: profile.id || "",
        name: profile.name || profile.id || "",
        balancing: profile.balancing_method || "ROUND_ROBIN",
        healthProtocol: dashHealthProtocol(profile),
        listenIds,
        backends: dashProfileBackends(profile),
        backendById,
        health: dashHealthForProfile(profile, realm && realm.health && realm.health.rows),
      });
    });
    applications.forEach((app) => {
      const appKey = multi ? (app.name || app.id) : app.id;
      let node = appMap.get(appKey);
      if (!node) {
        node = {
          id: `app:${appKey}`,
          kind: "app",
          title: app.name || "Веб-приложение",
          eventName: app.name ? String(app.name).trim() : "",
          hosts: [],
          locations: [],
          profileRefs: [],
          tone: "ok",
          mode: "active",
        };
        appMap.set(appKey, node);
      }
      if (!node.eventName && app.name) {
        node.eventName = String(app.name).trim();
      }
      dashTextList(app.hosts).forEach((host) => dashUnique(node.hosts, host));
      dashTextList(app.locations).forEach((location) => dashUnique(node.locations, location));
      node.mode = dashWorstMode(node.mode, dashAppMode(app.protection_mode));
      const ownHealth = dashLinesFromApplicationRecord(dashApplicationRecord(app, realm.health && realm.health.applications));
      if (ownHealth.length) {
        node.appLines = ownHealth;
      }
      const refs = Array.isArray(app.traffic_profiles) ? app.traffic_profiles : [];
      refs.forEach((ref) => {
        const profileId = typeof ref === "string" ? ref : (ref && (ref.id || ref.traffic_profile_id)) || "";
        if (!profileId) {
          return;
        }
        dashUnique(node.profileRefs, multi ? `${label}:${profileId}` : profileId);
      });
    });
  });

  const apps = [...appMap.values()];
  apps.forEach((node) => {
    node.health = dashAppHealth(node, profileLinks);
  });

  const backendMap = new Map();
  const edges = [];
  const edgeKeys = new Set();

  function addEdge(from, to, listenId, fault) {
    const key = `${from}|${to}|${listenId}`;
    if (edgeKeys.has(key)) {
      return;
    }
    edgeKeys.add(key);
    edges.push({
      id: `edge:${edges.length}`,
      from,
      to,
      listenId,
      fault: fault || null,
    });
  }

  function dashEdgeFault(app, link, bound) {
    const lines = app.health && app.health.lines;
    if (!lines || !lines.length) {
      return null;
    }
    const catalog = link.backendById.get(bound.id);
    const target = catalog ? dashHealthTarget(catalog.address, catalog.port) : "";
    const hits = lines.filter((line) => {
      if (line.healthy !== false) {
        return false;
      }
      if (line.backendId) {
        if (String(line.backendId) !== String(bound.id)) {
          return false;
        }
      } else if (line.target && target && line.target !== target) {
        return false;
      }
      if (line.profileId && String(line.profileId) !== String(link.profileId)) {
        return false;
      }
      if (!line.profileId && line.profile && link.name && line.profile !== link.name) {
        return false;
      }
      return true;
    });
    return hits.length ? hits : null;
  }

  apps.forEach((app) => {
    app.profileRefs.forEach((profileId) => {
      const link = profileLinks.get(profileId);
      if (!link) {
        return;
      }
      link.listenIds.forEach((listenId) => {
        addEdge(listenId, app.id, listenId);
        link.backends.forEach((bound) => {
          const catalog = link.backendById.get(bound.id);
          const address = catalog && catalog.address ? String(catalog.address) : "";
          const port = catalog && catalog.port != null && catalog.port !== "" ? String(catalog.port) : "";
          const protocol = catalog && catalog.protocol ? String(catalog.protocol) : "";
          const endpoint = address ? `${address}${port ? `:${port}` : ""}` : "";
          const title = (catalog && catalog.name) || endpoint || bound.id;
          const mergeKey = multi ? `${title}|${endpoint}` : bound.id;
          let node = backendMap.get(mergeKey);
          if (!node) {
            const detailParts = [];
            if (protocol) {
              detailParts.push(protocol);
            }
            if (endpoint && endpoint !== title) {
              detailParts.push(endpoint);
            }
            node = {
              id: `backend:${mergeKey}`,
              kind: "backend",
              title,
              detail: detailParts.join(" · "),
              roles: new Set(),
              weights: [],
              disabled: false,
            };
            backendMap.set(mergeKey, node);
          }
          const enabled = bound.enabled !== false && (!catalog || catalog.enabled !== false);
          if (!enabled) {
            node.disabled = true;
          }
          dashRememberRole(node, bound.status);
          dashRememberWeight(node, link.balancing, bound.weight);
          addEdge(app.id, node.id, listenId, dashEdgeFault(app, link, bound));
        });
      });
    });
  });

  const listens = [...listenMap.values()].sort(dashByTitle);
  listens.forEach((node, index) => {
    node.color = DASH_COLORS[index % DASH_COLORS.length];
  });
  const colorOf = new Map(listens.map((node) => [node.id, node.color]));
  edges.forEach((edge) => {
    edge.color = colorOf.get(edge.listenId) || DASH_COLORS[0];
  });
  const listenRank = dashRanks(listens);
  const orderedApps = dashOrderByLinks(apps, edges, listenRank, (edge, id) => (edge.to === id ? edge.from : ""));
  const appRank = dashRanks(orderedApps);
  const backendNodes = dashOrderBackends([...backendMap.values()], edges, appRank, listenRank);
  const byId = new Map();
  listens.concat(orderedApps, backendNodes).forEach((node) => byId.set(node.id, node));
  return {
    listens,
    apps: orderedApps,
    backends: backendNodes,
    edges,
    byId,
  };
}

function dashPath(model, id) {
  const nodes = new Set([id]);
  const edgeIds = new Set();
  const node = model.byId.get(id);
  if (!node) {
    return { nodes, edgeIds };
  }
  if (node.kind === "listen") {
    model.edges.forEach((edge) => {
      if (edge.listenId === id) {
        edgeIds.add(edge.id);
        nodes.add(edge.from);
        nodes.add(edge.to);
      }
    });
    return { nodes, edgeIds };
  }
  if (node.kind === "app") {
    model.edges.forEach((edge) => {
      if (edge.from === id || edge.to === id) {
        edgeIds.add(edge.id);
        nodes.add(edge.from);
        nodes.add(edge.to);
      }
    });
    return { nodes, edgeIds };
  }
  const listenIds = new Set();
  model.edges.forEach((edge) => {
    if (edge.to === id) {
      edgeIds.add(edge.id);
      nodes.add(edge.from);
      nodes.add(edge.to);
      listenIds.add(edge.listenId);
    }
  });
  model.edges.forEach((edge) => {
    if (listenIds.has(edge.listenId) && edge.from === edge.listenId && nodes.has(edge.to)) {
      edgeIds.add(edge.id);
      nodes.add(edge.from);
    }
  });
  return { nodes, edgeIds };
}

function dashMenuText(node) {
  return (node.innerText || node.textContent || "").replace(/\s+/g, " ").trim();
}

function dashEnsurePageStyle() {
  let style = document.getElementById(DASH_STYLE_ID);
  if (!style) {
    style = document.createElement("style");
    style.id = DASH_STYLE_ID;
    (document.head || document.documentElement).append(style);
  }
  const css = [
    "body.ptaf-dash-open ptaf-panel-menu .item.selected:not(#ptaf-dash-tab) {",
    "  color: var(--kbq-foreground-contrast-secondary) !important;",
    "}",
    "body.ptaf-dash-open #ptaf-dash-tab {",
    "  color: var(--kbq-foreground-contrast) !important;",
    "}",
    "#ptaf-dash-submenu {",
    "  position: fixed;",
    "  z-index: 80;",
    "  min-width: 220px;",
    "  padding: 6px;",
    "  border-radius: 8px;",
    "  background: var(--kbq-background-bg, #1c2230);",
    "  color: var(--kbq-foreground-contrast, #fff);",
    "  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28);",
    "}",
    "#ptaf-dash-submenu button {",
    "  display: block;",
    "  width: 100%;",
    "  margin: 0;",
    "  padding: 8px 10px;",
    "  border: 0;",
    "  border-radius: 6px;",
    "  background: transparent;",
    "  color: inherit;",
    "  font: inherit;",
    "  text-align: left;",
    "  cursor: pointer;",
    "}",
    "#ptaf-dash-submenu button:hover,",
    "#ptaf-dash-submenu button.is-on {",
    "  background: var(--kbq-states-fade-active, rgba(255, 255, 255, 0.08));",
    "}",
    "body[data-theme='light'] #ptaf-dash-submenu {",
    "  background: var(--kbq-background-bg, #fff);",
    "  color: var(--kbq-foreground-contrast, #1c2230);",
    "}",
    "body[data-theme='light'] #ptaf-dash-submenu button:hover,",
    "body[data-theme='light'] #ptaf-dash-submenu button.is-on {",
    "  background: var(--kbq-states-fade-active, rgba(0, 0, 0, 0.06));",
    "}",
  ].join("\n");
  if (style.textContent !== css) {
    style.textContent = css;
  }
}

function dashCloseSubmenu() {
  const menu = document.getElementById(DASH_SUBMENU_ID);
  if (menu) {
    menu.remove();
  }
}

function dashToggleSubmenu(anchor) {
  if (document.getElementById(DASH_SUBMENU_ID)) {
    dashCloseSubmenu();
    return;
  }
  dashEnsurePageStyle();
  const menu = document.createElement("div");
  menu.id = DASH_SUBMENU_ID;
  const rect = anchor.getBoundingClientRect();
  menu.style.top = `${Math.round(rect.bottom + 4)}px`;
  menu.style.left = `${Math.round(Math.max(8, rect.left))}px`;
  [
    ["chain", "Цепочка прослушивания"],
    ["overview", "Обзорный дашборд"],
    ["health", "Состояние"],
    ["events", "События и RPS"],
    ["match", "Совпадения"],
  ].forEach(([id, label]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.screen = id;
    button.textContent = label;
    if (dashOpen && dashScreen === id) {
      button.classList.add("is-on");
    }
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      dashCloseSubmenu();
      dashOpenScreen(id);
    });
    menu.append(button);
  });
  document.body.append(menu);
}

function dashCreateItem(menu) {
  const source = [...menu.querySelectorAll(".item")].find((item) => item.id !== DASH_ITEM_ID);
  if (!source) {
    return null;
  }
  const item = source.cloneNode(true);
  item.id = DASH_ITEM_ID;
  item.classList.remove("selected");
  item.removeAttribute("routerlink");
  item.removeAttribute("ng-reflect-router-link");
  item.removeAttribute("href");
  const label = item.querySelector(".container") || item;
  label.textContent = "Дашборд";
  item.setAttribute("aria-current", "false");
  item.addEventListener("mousedown", (event) => {
    event.stopPropagation();
  });
  item.addEventListener("click", dashOnItemClick);
  item.addEventListener("keydown", dashOnItemKey);
  const scheme = [...menu.querySelectorAll(".item")].find((entry) => DASH_SCHEME_ITEM.test(dashMenuText(entry)));
  if (scheme && scheme.nextSibling) {
    menu.insertBefore(item, scheme.nextSibling);
  } else {
    menu.append(item);
  }
  return item;
}

function dashStopItemEvent(event) {
  event.preventDefault();
  event.stopPropagation();
}

function dashOnItemClick(event) {
  dashStopItemEvent(event);
  dashToggleSubmenu(event.currentTarget);
}

function dashOnItemKey(event) {
  if (event.key !== "Enter" && event.key !== " ") {
    return;
  }
  dashStopItemEvent(event);
  dashToggleSubmenu(event.currentTarget);
}

function dashApplyChrome() {
  document.querySelectorAll("ptaf-panel-menu").forEach((menu) => {
    let item = menu.querySelector(`#${DASH_ITEM_ID}`);
    if (!item) {
      item = dashCreateItem(menu);
    }
    if (!item) {
      return;
    }
    const current = dashOpen ? "true" : "false";
    if (item.getAttribute("aria-current") !== current) {
      item.setAttribute("aria-current", current);
    }
  });
  document.querySelectorAll(`#${DASH_ITEM_ID}`).forEach((item) => {
    if (!item.closest("ptaf-panel-menu")) {
      item.remove();
    }
  });
  if (document.body) {
    document.body.classList.toggle("ptaf-dash-open", dashOpen);
  }
}

let dashEnabled = true;

function dashHide() {
  dashCloseSubmenu();
  if (dashOpen) {
    dashCloseView(true);
  }
  document.querySelectorAll(`#${DASH_ITEM_ID}`).forEach((item) => item.remove());
  const style = document.getElementById(DASH_STYLE_ID);
  if (style) {
    style.remove();
  }
  if (document.body) {
    document.body.classList.remove("ptaf-dash-open");
  }
  if (dashHost) {
    dashHost.remove();
    dashHost = null;
  }
}

function dashSync() {
  if (!dashEnabled) {
    dashHide();
    return;
  }
  if (dashStopped || !dashAlive()) {
    dashStop();
    return;
  }
  dashEnsurePageStyle();
  dashApplyChrome();
  if (dashHost && dashOpen) {
    dashPlaceHost();
    const theme = dashHost.shadowRoot && dashHost.shadowRoot.querySelector(".ptaf-theme");
    if (theme && typeof pageTheme === "function") {
      theme.dataset.theme = pageTheme();
    }
  }
}

function dashSchedule() {
  if (dashStopped || dashFrame) {
    return;
  }
  dashFrame = requestAnimationFrame(() => {
    dashFrame = 0;
    dashSync();
  });
}

function dashPlaceHost() {
  if (!dashHost) {
    return;
  }
  const panel = document.querySelector("ptaf-top-panel");
  const top = panel ? Math.max(0, panel.getBoundingClientRect().bottom) : 48;
  dashHost.style.top = `${top}px`;
}

function dashEventPad(value) {
  return String(value).padStart(2, "0");
}

function dashEventStamp(timestamp) {
  const date = new Date(timestamp * 1000);
  return `${dashEventPad(date.getDate())}.${dashEventPad(date.getMonth() + 1)}.${date.getFullYear()} ${dashEventPad(date.getHours())}:${dashEventPad(date.getMinutes())}:${dashEventPad(date.getSeconds())}`;
}

function dashEventDateValue(date) {
  return `${date.getFullYear()}-${dashEventPad(date.getMonth() + 1)}-${dashEventPad(date.getDate())}`;
}

function dashEventTimeValue(date) {
  return `${dashEventPad(date.getHours())}:${dashEventPad(date.getMinutes())}:${dashEventPad(date.getSeconds())}`;
}

function dashEventButtonLabel() {
  if (dashEventPreset === "custom" && dashEventCustom) {
    return `${dashEventStamp(dashEventCustom.start)} — ${dashEventStamp(dashEventCustom.end)}`;
  }
  const preset = DASH_EVENT_PRESETS.find((item) => item.id === dashEventPreset);
  return preset ? preset.label : "За последний день";
}

function dashEventRange() {
  const end = Math.floor(Date.now() / 1000);
  if (dashEventPreset === "custom" && dashEventCustom) {
    return { start: dashEventCustom.start, end: dashEventCustom.end };
  }
  if (dashEventPreset === "all") {
    return { start: 0, end };
  }
  const preset = DASH_EVENT_PRESETS.find((item) => item.id === dashEventPreset);
  const seconds = preset && preset.seconds ? preset.seconds : 86400;
  return { start: Math.max(0, end - seconds), end };
}

function dashEventUrl(installId) {
  const clean = "threats/events/count_query";
  if (!installId) {
    return `/${clean}`;
  }
  return `/installation/${installId}/proxy/${encodeURIComponent(clean)}`;
}

async function dashEventQuery(installId, range) {
  const pageLength = 100;
  const items = [];
  let offset = 0;
  let total = Infinity;
  while (offset < total) {
    const body = await api(dashEventUrl(installId), {
      method: "POST",
      body: {
        timerange: { start: range.start, end: range.end },
        groupby: ["app_name", "event_severity"],
        page: { offset, length: pageLength },
      },
    });
    const batch = Array.isArray(body) ? body : (body && body.items) || [];
    items.push(...batch);
    const reported = Number(body && body.total);
    total = Number.isFinite(reported) ? reported : items.length;
    if (!batch.length || batch.length < pageLength) {
      break;
    }
    offset += batch.length;
  }
  return { items };
}

function dashEventAbsorb(map, body) {
  const items = Array.isArray(body) ? body : (body && body.items) || [];
  items.forEach((item) => {
    const group = (item && item.group) || item || {};
    const name = typeof group.app_name === "string" ? group.app_name.trim() : "";
    if (!name) {
      return;
    }
    const level = group.event_severity ? String(group.event_severity) : "none";
    const count = Number(item.count) || 0;
    if (!count) {
      return;
    }
    let row = map.get(name);
    if (!row) {
      row = {};
      map.set(name, row);
    }
    row[level] = (row[level] || 0) + count;
  });
}

function dashEventCloseUi(theme) {
  if (!theme) {
    return;
  }
  const menu = theme.querySelector(".ptaf-dash-period-menu");
  if (menu) {
    menu.hidden = true;
  }
  const dialog = theme.querySelector(".ptaf-dash-range");
  if (dialog) {
    dialog.hidden = true;
  }
  const button = theme.querySelector(".ptaf-dash-period-button");
  if (button) {
    button.setAttribute("aria-expanded", "false");
  }
}

function dashEventSyncControls(theme) {
  if (!theme) {
    return;
  }
  const input = theme.querySelector(".ptaf-dash-events-toggle input");
  if (input) {
    input.checked = dashShowEvents;
  }
  const button = theme.querySelector(".ptaf-dash-period-button");
  const menu = theme.querySelector(".ptaf-dash-period-menu");
  if (button) {
    button.disabled = !dashShowEvents;
    button.textContent = dashEventButtonLabel();
    button.title = button.textContent;
    button.setAttribute("aria-expanded", menu && !menu.hidden ? "true" : "false");
  }
  theme.querySelectorAll(".ptaf-dash-period-item").forEach((item) => {
    item.classList.toggle("is-on", item.dataset.preset === dashEventPreset);
  });
}

function dashEventField(theme, edge, part) {
  return theme.querySelector(`.ptaf-dash-range input[data-edge="${edge}"][data-part="${part}"]`);
}

function dashEventWriteFields(theme, start, end) {
  const from = new Date(start * 1000);
  const to = new Date(end * 1000);
  dashEventField(theme, "start", "date").value = dashEventDateValue(from);
  dashEventField(theme, "start", "time").value = dashEventTimeValue(from);
  dashEventField(theme, "end", "date").value = dashEventDateValue(to);
  dashEventField(theme, "end", "time").value = dashEventTimeValue(to);
}

function dashEventRangeNote(theme, message) {
  const note = theme.querySelector(".ptaf-dash-range-error");
  if (!note) {
    return;
  }
  note.hidden = !message;
  note.textContent = message || "";
}

function dashEventParse(dateValue, timeValue) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateValue || "")) {
    return { error: "Неверная дата" };
  }
  if (!/^\d{2}:\d{2}(:\d{2})?$/.test(timeValue || "")) {
    return { error: "Неверный формат времени" };
  }
  const [year, month, day] = dateValue.split("-").map(Number);
  const parts = timeValue.split(":").map(Number);
  const hours = parts[0];
  const minutes = parts[1];
  const seconds = parts.length > 2 ? parts[2] : 0;
  if (hours > 23 || minutes > 59 || seconds > 59) {
    return { error: "Неверный формат времени" };
  }
  const date = new Date(year, month - 1, day, hours, minutes, seconds, 0);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return { error: "Неверная дата" };
  }
  return { value: Math.floor(date.getTime() / 1000) };
}

function dashEventOpenRange(theme) {
  const dialog = theme.querySelector(".ptaf-dash-range");
  if (!dialog) {
    return;
  }
  const menu = theme.querySelector(".ptaf-dash-period-menu");
  if (menu) {
    menu.hidden = true;
  }
  const now = Math.floor(Date.now() / 1000);
  const range = dashEventCustom || { start: now - 3600, end: now };
  dashEventWriteFields(theme, range.start, range.end);
  dashEventRangeNote(theme, "");
  dialog.hidden = false;
  const first = dashEventField(theme, "start", "time");
  if (first) {
    first.focus();
  }
  dashEventSyncControls(theme);
}

function dashEventSubmitRange(theme, event) {
  event.preventDefault();
  const start = dashEventParse(dashEventField(theme, "start", "date").value, dashEventField(theme, "start", "time").value);
  if (start.error) {
    dashEventRangeNote(theme, start.error);
    return;
  }
  const end = dashEventParse(dashEventField(theme, "end", "date").value, dashEventField(theme, "end", "time").value);
  if (end.error) {
    dashEventRangeNote(theme, end.error);
    return;
  }
  const now = Math.floor(Date.now() / 1000);
  if (start.value > now || end.value > now) {
    dashEventRangeNote(theme, "Дата не должна быть больше сегодняшней");
    return;
  }
  if (start.value > end.value) {
    dashEventRangeNote(theme, "Начало периода не должно быть позднее его конца");
    return;
  }
  dashEventPreset = "custom";
  dashEventCustom = { start: start.value, end: end.value };
  const dialog = theme.querySelector(".ptaf-dash-range");
  if (dialog) {
    dialog.hidden = true;
  }
  dashEventRangeNote(theme, "");
  dashEventSyncControls(theme);
  dashEventLoad(theme);
}

function dashTimeLabel(preset, custom) {
  if (preset === "custom" && custom) {
    return `${dashEventStamp(custom.start)} — ${dashEventStamp(custom.end)}`;
  }
  const found = DASH_EVENT_PRESETS.find((item) => item.id === preset);
  return found ? found.label : "За последний день";
}

function dashTimeRange(preset, custom) {
  const end = Math.floor(Date.now() / 1000);
  if (preset === "custom" && custom) {
    return { start: custom.start, end: custom.end };
  }
  if (preset === "all") {
    return { start: 0, end };
  }
  const found = DASH_EVENT_PRESETS.find((item) => item.id === preset);
  const seconds = found && found.seconds ? found.seconds : 86400;
  return { start: Math.max(0, end - seconds), end };
}

function dashMountTimeChoice(anchor, layer, state, onCommit) {
  const choice = document.createElement("div");
  choice.className = "ptaf-time-choice";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "ptaf-dash-period-button";
  button.setAttribute("aria-haspopup", "true");
  button.setAttribute("aria-expanded", "false");
  const menu = document.createElement("div");
  menu.className = "ptaf-dash-period-menu";
  menu.hidden = true;
  const sync = () => {
    button.textContent = dashTimeLabel(state.preset, state.custom);
    menu.querySelectorAll(".ptaf-dash-period-item").forEach((item) => {
      item.classList.toggle("is-on", item.dataset.preset === state.preset);
    });
  };
  const range = document.createElement("div");
  range.className = "ptaf-time-range";
  range.hidden = true;
  range.setAttribute("role", "dialog");
  range.setAttribute("aria-label", "Выбор периода");
  const form = document.createElement("form");
  form.className = "ptaf-dash-range-card";
  const title = document.createElement("h3");
  title.textContent = "Выбор периода";
  const field = (edge, part, kind, label) => {
    const input = document.createElement("input");
    input.type = kind;
    input.required = true;
    input.dataset.edge = edge;
    input.dataset.part = part;
    input.setAttribute("aria-label", label);
    if (kind === "time") {
      input.step = "1";
    }
    return input;
  };
  const line = (caption, edge) => {
    const row = document.createElement("div");
    row.className = "ptaf-dash-range-row";
    const text = document.createElement("span");
    text.textContent = caption;
    row.append(
      text,
      field(edge, "time", "time", edge === "start" ? "Время начала" : "Время конца"),
      field(edge, "date", "date", edge === "start" ? "Дата начала" : "Дата конца"),
    );
    return row;
  };
  const error = document.createElement("p");
  error.className = "ptaf-dash-range-error";
  error.hidden = true;
  const actions = document.createElement("div");
  actions.className = "ptaf-dash-range-actions";
  const apply = document.createElement("button");
  apply.type = "submit";
  apply.className = "ptaf-dash-range-apply";
  apply.textContent = "Применить фильтр";
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.className = "ptaf-dash-range-cancel";
  cancel.textContent = "Отмена";
  cancel.addEventListener("click", () => {
    range.hidden = true;
  });
  actions.append(apply, cancel);
  form.append(title, line("с", "start"), line("по", "end"), error, actions);
  const note = (message) => {
    error.hidden = !message;
    error.textContent = message || "";
  };
  const valueOf = (edge, part) => form.querySelector(`input[data-edge="${edge}"][data-part="${part}"]`).value;
  const writeRange = (start, end) => {
    const from = new Date(start * 1000);
    const to = new Date(end * 1000);
    form.querySelector('input[data-edge="start"][data-part="date"]').value = dashEventDateValue(from);
    form.querySelector('input[data-edge="start"][data-part="time"]').value = dashEventTimeValue(from);
    form.querySelector('input[data-edge="end"][data-part="date"]').value = dashEventDateValue(to);
    form.querySelector('input[data-edge="end"][data-part="time"]').value = dashEventTimeValue(to);
  };
  const openRange = () => {
    const now = Math.floor(Date.now() / 1000);
    const current = state.custom || { start: now - 3600, end: now };
    writeRange(current.start, current.end);
    note("");
    range.hidden = false;
    const first = form.querySelector('input[data-edge="start"][data-part="time"]');
    if (first) {
      first.focus();
    }
  };
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const start = dashEventParse(valueOf("start", "date"), valueOf("start", "time"));
    if (start.error) {
      note(start.error);
      return;
    }
    const end = dashEventParse(valueOf("end", "date"), valueOf("end", "time"));
    if (end.error) {
      note(end.error);
      return;
    }
    const now = Math.floor(Date.now() / 1000);
    if (start.value > now || end.value > now) {
      note("Дата не должна быть больше сегодняшней");
      return;
    }
    if (start.value > end.value) {
      note("Начало периода не должно быть позднее его конца");
      return;
    }
    state.preset = "custom";
    state.custom = { start: start.value, end: end.value };
    range.hidden = true;
    note("");
    sync();
    onCommit();
  });
  range.addEventListener("click", (event) => {
    if (event.target === range) {
      range.hidden = true;
    }
  });
  range.append(form);
  DASH_EVENT_PRESETS.forEach((preset) => {
    if (preset.id === "all") {
      const rule = document.createElement("div");
      rule.className = "ptaf-dash-period-rule";
      menu.append(rule);
    }
    const item = document.createElement("button");
    item.type = "button";
    item.className = "ptaf-dash-period-item";
    item.dataset.preset = preset.id;
    item.textContent = preset.label;
    item.addEventListener("click", () => {
      menu.hidden = true;
      button.setAttribute("aria-expanded", "false");
      if (preset.id === "custom") {
        openRange();
        return;
      }
      state.preset = preset.id;
      sync();
      onCommit();
    });
    menu.append(item);
  });
  button.addEventListener("click", () => {
    menu.hidden = !menu.hidden;
    button.setAttribute("aria-expanded", menu.hidden ? "false" : "true");
  });
  if (layer && layer.dataset.timeChoice !== "1") {
    layer.dataset.timeChoice = "1";
    layer.addEventListener("click", (event) => {
      layer.querySelectorAll(".ptaf-time-choice .ptaf-dash-period-menu").forEach((item) => {
        const host = item.parentElement;
        if (host && !host.contains(event.target)) {
          item.hidden = true;
          const control = host.querySelector(".ptaf-dash-period-button");
          if (control) {
            control.setAttribute("aria-expanded", "false");
          }
        }
      });
    });
  }
  choice.append(button, menu);
  anchor.append(choice);
  sync();
  return range;
}

function dashEventBadges(card, node) {
  if (!dashShowEvents || !node.eventName) {
    return;
  }
  const counts = dashEventCounts.get(node.eventName);
  if (!counts) {
    return;
  }
  const known = new Set(DASH_EVENT_LEVELS.map((level) => level.id));
  const levels = DASH_EVENT_LEVELS.concat(
    Object.keys(counts)
      .filter((id) => !known.has(id) && counts[id])
      .sort()
      .map((id) => ({ id, label: id })),
  );
  const row = document.createElement("div");
  row.className = "ptaf-dash-severities";
  levels.forEach((level) => {
    const count = counts[level.id] || 0;
    if (!count) {
      return;
    }
    const chip = document.createElement("span");
    chip.className = `ptaf-dash-sev ptaf-dash-sev-${level.id}`;
    chip.textContent = typeof dashOvCompact === "function" ? dashOvCompact(count) : String(count);
    chip.title = `${level.label}: ${count}`;
    row.append(chip);
  });
  if (row.childElementCount) {
    card.append(row);
  }
}

async function dashEventLoad(theme) {
  if (!theme || !dashShowEvents || dashScreen !== "chain" || !dashOpen) {
    return;
  }
  const token = dashEventToken + 1;
  dashEventToken = token;
  const schemeToken = dashToken;
  dashEventCounts = new Map();
  if (dashModel) {
    dashRender(theme, dashModel);
  }
  const status = theme.querySelector(".ptaf-dash-status");
  const keepScheme = Boolean(status && !status.hidden && status.dataset.kind === "scheme");
  if (!keepScheme) {
    dashSetStatus(theme, "Читаем события…", "events");
  }
  const range = dashEventRange();
  const ids = dashInstallIds.length ? dashInstallIds : [""];
  const jobs = await Promise.allSettled(ids.map((id) => dashEventQuery(id, range)));
  if (token !== dashEventToken || schemeToken !== dashToken || !dashShowEvents || dashScreen !== "chain" || !dashOpen) {
    return;
  }
  const map = new Map();
  let ok = 0;
  let firstError = null;
  jobs.forEach((job) => {
    if (job.status === "fulfilled") {
      ok += 1;
      dashEventAbsorb(map, job.value);
    } else if (!firstError) {
      firstError = job.reason;
    }
  });
  if (!ok) {
    dashEventCounts = new Map();
    if (dashModel) {
      dashRender(theme, dashModel);
    }
    const board = theme.querySelector(".ptaf-dash-board");
    if (board && !board.hidden) {
      dashSetStatus(theme, firstError ? dashErrorText(firstError) : "Не удалось прочитать события.", "events");
    }
    return;
  }
  dashEventCounts = map;
  if (status && status.dataset.kind === "events") {
    dashSetStatus(theme, "");
  }
  if (dashModel) {
    dashRender(theme, dashModel);
  }
}

function dashShell() {
  const root = document.createElement("div");
  root.className = "ptaf-dash";
  root.dataset.screen = "chain";
  root.innerHTML = [
    '<header class="ptaf-dash-bar">',
    '  <div class="ptaf-dash-heading">',
    "    <h2>Дашборд</h2>",
    '    <nav class="ptaf-dash-nav">',
    '      <button type="button" class="ptaf-dash-screen is-on" data-screen="chain" aria-pressed="true">Цепочка прослушивания</button>',
    '      <button type="button" class="ptaf-dash-screen" data-screen="overview" aria-pressed="false">Обзорный дашборд</button>',
    '      <button type="button" class="ptaf-dash-screen" data-screen="health" aria-pressed="false">Состояние</button>',
    '      <button type="button" class="ptaf-dash-screen" data-screen="events" aria-pressed="false">События и RPS</button>',
    '      <button type="button" class="ptaf-dash-screen" data-screen="match" aria-pressed="false">Совпадения</button>',
    "    </nav>",
    '    <p class="ptaf-dash-subtitle">IP:порт прослушивания → веб-приложение (Host, Location) → защищаемый сервер</p>',
    "  </div>",
    '  <div class="ptaf-dash-tools">',
    '    <label class="ptaf-dash-events-toggle"><input type="checkbox">Отобразить события</label>',
    '    <div class="ptaf-dash-period">',
    '      <button type="button" class="ptaf-dash-period-button" disabled aria-expanded="false" aria-haspopup="true">За последний день</button>',
    '      <div class="ptaf-dash-period-menu" hidden></div>',
    "    </div>",
    '    <button type="button" class="ptaf-dash-clear" hidden>Показать все</button>',
    '    <button type="button" class="ptaf-dash-reload">Обновить</button>',
    "  </div>",
    "</header>",
    '<div class="ptaf-dash-overview" hidden></div>',
    '<div class="ptaf-dash-health" hidden></div>',
    '<div class="ptaf-dash-events" hidden></div>',
    '<div class="ptaf-dash-match" hidden></div>',
    '<div class="ptaf-dash-legend" hidden></div>',
    '<p class="ptaf-dash-filter" hidden></p>',
    '<p class="ptaf-dash-status" hidden></p>',
    '<div class="ptaf-dash-scroll">',
    '  <div class="ptaf-dash-board">',
    '    <svg class="ptaf-dash-links" xmlns="http://www.w3.org/2000/svg"></svg>',
    '    <section class="ptaf-dash-column">',
    "      <h3>Прослушивание</h3>",
    '      <div class="ptaf-dash-cards" data-column="listen"></div>',
    "    </section>",
    '    <section class="ptaf-dash-column">',
    "      <h3>Веб-приложения</h3>",
    '      <div class="ptaf-dash-cards" data-column="app"></div>',
    "    </section>",
    '    <section class="ptaf-dash-column">',
    "      <h3>Защищаемые серверы</h3>",
    '      <div class="ptaf-dash-cards" data-column="backend"></div>',
    "    </section>",
    "  </div>",
    "</div>",
    '<div class="ptaf-dash-range" hidden role="dialog" aria-label="Выбор периода">',
    '  <form class="ptaf-dash-range-card">',
    "    <h3>Выбор периода</h3>",
    '    <div class="ptaf-dash-range-row"><span>с</span>',
    '      <input type="time" step="1" data-edge="start" data-part="time" aria-label="Время начала" required>',
    '      <input type="date" data-edge="start" data-part="date" aria-label="Дата начала" required>',
    "    </div>",
    '    <div class="ptaf-dash-range-row"><span>по</span>',
    '      <input type="time" step="1" data-edge="end" data-part="time" aria-label="Время конца" required>',
    '      <input type="date" data-edge="end" data-part="date" aria-label="Дата конца" required>',
    "    </div>",
    '    <p class="ptaf-dash-range-error" hidden></p>',
    '    <div class="ptaf-dash-range-actions">',
    '      <button type="submit" class="ptaf-dash-range-apply">Применить фильтр</button>',
    '      <button type="button" class="ptaf-dash-range-cancel">Отмена</button>',
    "    </div>",
    "  </form>",
    "</div>",
  ].join("");
  return root;
}

function dashToneTitle(tone) {
  if (tone === "bad") {
    return "ошибка";
  }
  if (tone === "warn") {
    return "внимание";
  }
  return "норма";
}

function dashAppModeTitle(mode) {
  if (mode === "passive") {
    return "PASSIVE";
  }
  if (mode === "detect") {
    return "Detect";
  }
  return "Защита включена";
}

function dashAppShield(mode) {
  const shield = document.createElement("span");
  shield.className = "ptaf-dash-shield";
  shield.dataset.mode = mode || "active";
  shield.title = dashAppModeTitle(shield.dataset.mode);
  shield.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 1.15 13.35 3.2v4.15c0 3.35-2.25 5.85-5.35 7.2-3.1-1.35-5.35-3.85-5.35-7.2V3.2L8 1.15Z"/></svg>';
  return shield;
}

function dashBackendTags(node) {
  const tags = [];
  if (node.roles && node.roles.has("active")) {
    tags.push({ kind: "active", text: "Active" });
  }
  if (node.roles && node.roles.has("backup")) {
    tags.push({ kind: "backup", text: "Backup" });
  }
  if (node.disabled) {
    tags.push({ kind: "off", text: "Выключен" });
  }
  if (node.weights && node.weights.length) {
    tags.push({ kind: "weight", text: `вес ${node.weights.join(", ")}` });
  }
  return tags;
}

function dashBackendTagRow(node) {
  const tags = dashBackendTags(node);
  if (!tags.length) {
    return null;
  }
  const row = document.createElement("div");
  row.className = "ptaf-dash-tags";
  tags.forEach((tag) => {
    const item = document.createElement("span");
    item.className = "ptaf-dash-tag";
    item.dataset.kind = tag.kind;
    item.textContent = tag.text;
    row.append(item);
  });
  return row;
}

function dashFaultText(line) {
  const status = line.statusText || (line.healthy ? "Healthy" : "Unhealthy");
  return [line.profile, status, line.target].filter(Boolean).join(" ");
}

function dashHealthMark(ok) {
  if (ok) {
    return '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M6.4 11.6 3.1 8.3l1.2-1.2 2.1 2.1 5.2-5.2 1.2 1.2z"/></svg>';
  }
  return '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 1.2 14.2 13H1.8L8 1.2Zm-.8 4.2h1.6v3.4H7.2V5.4Zm0 4.4h1.6V11H7.2V9.8Z"/></svg>';
}

function dashAppHealthIcon(health) {
  const icon = document.createElement("span");
  icon.className = "ptaf-dash-check";
  icon.dataset.state = health.ok ? "ok" : "bad";
  icon.tabIndex = 0;
  icon.innerHTML = dashHealthMark(health.ok);
  const pop = document.createElement("span");
  pop.className = "ptaf-dash-check-pop";
  if (health.protocol) {
    const protocol = document.createElement("div");
    protocol.textContent = `Протокол проверки ${health.protocol}`;
    pop.append(protocol);
  }
  health.lines.forEach((line) => {
    const row = document.createElement("div");
    row.textContent = dashFaultText(line);
    row.dataset.state = line.healthy ? "ok" : "bad";
    pop.append(row);
  });
  icon.append(pop);
  return icon;
}

function dashCard(node) {
  const card = document.createElement("article");
  card.className = "ptaf-dash-card";
  card.dataset.id = node.id;
  card.dataset.kind = node.kind;
  card.tabIndex = 0;
  if (node.color) {
    card.style.setProperty("--dash-color", node.color);
  }
  const title = document.createElement("h4");
  title.textContent = node.title;
  card.append(title);
  if (node.kind === "app") {
    if (node.health) {
      card.append(dashAppHealthIcon(node.health));
    }
    card.append(dashAppShield(node.mode));
  } else if (node.kind !== "backend") {
    const dot = document.createElement("span");
    dot.className = "ptaf-dash-dot";
    dot.dataset.tone = node.tone || "ok";
    dot.title = dashToneTitle(node.tone);
    card.append(dot);
  }
  if (node.kind === "listen") {
    if (node.protocols.length || (node.title === "Внешний балансировщик" && node.port)) {
      const protocol = document.createElement("p");
      const parts = [];
      if (node.protocols.length) {
        parts.push(node.protocols.join(", "));
      }
      if (node.title === "Внешний балансировщик" && node.port) {
        parts.push(`порт ${node.port}`);
      }
      protocol.textContent = parts.join(" · ");
      card.append(protocol);
    }
    if (node.profiles.length) {
      const profiles = document.createElement("p");
      profiles.className = "ptaf-dash-meta";
      profiles.textContent = node.profiles.join(", ");
      card.append(profiles);
    }
  } else if (node.kind === "app") {
    const hosts = document.createElement("p");
    hosts.textContent = `Host: ${node.hosts.length ? node.hosts.join(", ") : "любой Host"}`;
    const locations = document.createElement("p");
    locations.textContent = `Location: ${node.locations.length ? node.locations.join(", ") : "—"}`;
    card.append(hosts, locations);
    dashEventBadges(card, node);
  } else {
    const tags = dashBackendTagRow(node);
    if (tags) {
      card.append(tags);
    }
    if (node.detail) {
      const detail = document.createElement("p");
      detail.className = "ptaf-dash-meta";
      detail.textContent = node.detail;
      card.append(detail);
    }
  }
  return card;
}

function dashViewOf(model) {
  if (!model) {
    return null;
  }
  if (!dashFilterId || !model.byId.has(dashFilterId)) {
    return model;
  }
  const path = dashPath(model, dashFilterId);
  return {
    listens: model.listens.filter((node) => path.nodes.has(node.id)),
    apps: model.apps.filter((node) => path.nodes.has(node.id)),
    backends: model.backends.filter((node) => path.nodes.has(node.id)),
    edges: model.edges.filter((edge) => path.edgeIds.has(edge.id)),
    byId: model.byId,
  };
}

function dashFillColumn(theme, column, nodes, emptyText) {
  const box = theme.querySelector(`.ptaf-dash-cards[data-column="${column}"]`);
  box.replaceChildren();
  if (!nodes.length) {
    const empty = document.createElement("p");
    empty.className = "ptaf-dash-empty";
    empty.textContent = emptyText;
    box.append(empty);
    return;
  }
  nodes.forEach((node) => box.append(dashCard(node)));
}

function dashRenderLegend(theme, listens) {
  const legend = theme.querySelector(".ptaf-dash-legend");
  legend.replaceChildren();
  if (!listens.length) {
    legend.hidden = true;
    return;
  }
  listens.forEach((node) => {
    const item = document.createElement("span");
    item.className = "ptaf-dash-key";
    const swatch = document.createElement("i");
    swatch.style.background = node.color;
    const label = document.createElement("span");
    const extra = node.title === "Внешний балансировщик"
      ? [node.protocols.join(", "), node.port ? `порт ${node.port}` : ""].filter(Boolean).join(" · ")
      : "";
    label.textContent = extra ? `${node.title} · ${extra}` : node.title;
    item.append(swatch, label);
    legend.append(item);
  });
  legend.hidden = false;
}

function dashApplyFilter(theme, id) {
  if (!dashModel) {
    return;
  }
  dashFilterId = dashFilterId === id ? "" : id;
  dashRender(theme, dashModel);
}

function dashRender(theme, model) {
  dashModel = model;
  if (dashFilterId && !model.byId.has(dashFilterId)) {
    dashFilterId = "";
  }
  dashView = dashViewOf(model);
  if (dashScreen !== "chain") {
    return;
  }
  const board = theme.querySelector(".ptaf-dash-board");
  const filtered = Boolean(dashFilterId);
  const focus = filtered ? model.byId.get(dashFilterId) : null;
  board.classList.remove("is-hot");
  board.hidden = !model.listens.length && !model.apps.length;
  dashFillColumn(theme, "listen", dashView.listens, filtered ? "Нет связанных адресов" : "Нет адресов прослушивания");
  dashFillColumn(theme, "app", dashView.apps, filtered ? "Нет связанных приложений" : "Нет веб-приложений");
  dashFillColumn(theme, "backend", dashView.backends, filtered ? "Нет связанных серверов" : "Нет привязанных серверов");
  board.querySelectorAll(".ptaf-dash-card").forEach((card) => {
    const selected = card.dataset.id === dashFilterId;
    card.classList.toggle("is-filter", selected);
    card.setAttribute("aria-pressed", selected ? "true" : "false");
  });
  dashRenderLegend(theme, dashView.listens);
  const clear = theme.querySelector(".ptaf-dash-clear");
  clear.textContent = "Показать все";
  clear.hidden = !filtered;
  const note = theme.querySelector(".ptaf-dash-filter");
  if (note) {
    note.hidden = !focus;
    note.textContent = focus ? `Связи объекта «${focus.title}»` : "";
  }
  requestAnimationFrame(() => dashLayout(theme));
}

function dashLayout(theme) {
  if (dashLayoutLock || !theme || !dashModel) {
    return;
  }
  dashLayoutLock = true;
  try {
    dashDrawLinks(theme);
  } finally {
    dashLayoutLock = false;
  }
}

function dashLinkMark(cluster) {
  const mark = document.createElement("span");
  mark.className = "ptaf-dash-link-mark";
  mark.dataset.edges = cluster.edges.map((edge) => edge.id).join(" ");
  mark.style.left = `${cluster.x}px`;
  mark.style.top = `${cluster.y}px`;
  mark.innerHTML = dashHealthMark(false);
  const pop = document.createElement("span");
  pop.className = "ptaf-dash-check-pop";
  const protocol = cluster.faults.map((line) => line.protocol).find(Boolean) || "";
  if (protocol) {
    const title = document.createElement("div");
    title.textContent = `Протокол проверки ${protocol}`;
    pop.append(title);
  }
  const seen = new Set();
  cluster.faults.forEach((line) => {
    const text = dashFaultText(line);
    if (!text || seen.has(text)) {
      return;
    }
    seen.add(text);
    const row = document.createElement("div");
    row.dataset.state = "bad";
    row.textContent = text;
    pop.append(row);
  });
  mark.append(pop);
  return mark;
}

function dashPlaceLinkMarks(board, placed) {
  board.querySelectorAll(".ptaf-dash-link-mark").forEach((mark) => mark.remove());
  const clusters = [];
  placed.forEach((item) => {
    const cluster = clusters.find((group) => Math.hypot(group.x - item.x, group.y - item.y) < 16);
    if (!cluster) {
      clusters.push({
        x: item.x,
        y: item.y,
        edges: item.edges.slice(),
        faults: item.faults.slice(),
      });
      return;
    }
    const count = cluster.edges.length;
    cluster.x = (cluster.x * count + item.x) / (count + 1);
    cluster.y = (cluster.y * count + item.y) / (count + 1);
    item.edges.forEach((edge) => cluster.edges.push(edge));
    item.faults.forEach((line) => cluster.faults.push(line));
  });
  clusters.forEach((cluster) => board.append(dashLinkMark(cluster)));
}

function dashCardAnchors(board, boardRect, edges) {
  const cards = new Map();
  function rectOf(id) {
    if (cards.has(id)) {
      return cards.get(id);
    }
    const card = board.querySelector(`.ptaf-dash-card[data-id="${CSS.escape(id)}"]`);
    if (!card) {
      cards.set(id, null);
      return null;
    }
    const rect = card.getBoundingClientRect();
    const box = {
      left: rect.left - boardRect.left,
      right: rect.right - boardRect.left,
      top: rect.top - boardRect.top,
      height: rect.height,
      mid: rect.top - boardRect.top + rect.height / 2,
    };
    cards.set(id, box);
    return box;
  }
  function spread(ownerKey, otherKey) {
    const ports = new Map();
    const groups = new Map();
    edges.forEach((edge) => {
      const id = edge[ownerKey];
      if (!groups.has(id)) {
        groups.set(id, []);
      }
      groups.get(id).push(edge);
    });
    groups.forEach((list, id) => {
      const box = rectOf(id);
      if (!box) {
        return;
      }
      const ordered = list.slice().sort((left, right) => {
        const leftBox = rectOf(left[otherKey]);
        const rightBox = rectOf(right[otherKey]);
        return (leftBox ? leftBox.mid : 0) - (rightBox ? rightBox.mid : 0);
      });
      const count = ordered.length;
      const pad = Math.min(16, box.height * 0.18);
      const usable = Math.max(box.height - pad * 2, 1);
      ordered.forEach((edge, index) => {
        const along = count === 1 ? 0.5 : index / (count - 1);
        ports.set(edge.id, box.top + pad + usable * along);
      });
    });
    return ports;
  }
  return {
    rectOf,
    exitY: spread("from", "to"),
    entryY: spread("to", "from"),
  };
}

function dashCurve(x1, y1, x2, y2, t) {
  const dx = Math.max(42, x2 - x1);
  const bow = (y2 - y1) * 0.42;
  const c1x = x1 + dx * 0.7;
  const c1y = y1 + bow * 0.08;
  const c2x = x2 - dx * 0.22;
  const c2y = y2 - bow;
  const u = 1 - t;
  return {
    d: `M ${x1} ${y1} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${x2} ${y2}`,
    x: u * u * u * x1 + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * x2,
    y: u * u * u * y1 + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * y2,
  };
}

function dashFaultT(edge) {
  const key = `${edge.from}>${edge.to}`;
  let hash = 0;
  for (let index = 0; index < key.length; index += 1) {
    hash = (hash * 33 + key.charCodeAt(index)) >>> 0;
  }
  return 0.3 + (hash % 5) * 0.1;
}

function dashDrawLinks(theme) {
  const board = theme.querySelector(".ptaf-dash-board");
  const svg = theme.querySelector(".ptaf-dash-links");
  if (!board || !svg || board.hidden) {
    if (board) {
      board.querySelectorAll(".ptaf-dash-link-mark").forEach((mark) => mark.remove());
    }
    return;
  }
  const boardRect = board.getBoundingClientRect();
  const width = Math.max(board.scrollWidth, boardRect.width);
  const height = Math.max(board.scrollHeight, boardRect.height);
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("width", String(width));
  svg.setAttribute("height", String(height));
  svg.replaceChildren();
  const groups = new Map();
  const viewEdges = (dashView || dashModel).edges;
  viewEdges.forEach((edge) => {
    const key = `${edge.from}>${edge.to}`;
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key).push(edge);
  });
  const anchors = dashCardAnchors(board, boardRect, viewEdges);
  const svgNs = "http://www.w3.org/2000/svg";
  const faultMarks = [];
  groups.forEach((group) => {
    const anchor = Math.floor((group.length - 1) / 2);
    let bundle = null;
    group.forEach((edge, index) => {
      const from = anchors.rectOf(edge.from);
      const to = anchors.rectOf(edge.to);
      if (!from || !to) {
        return;
      }
      const shift = (index - (group.length - 1) / 2) * 7;
      const x1 = from.right;
      const y1 = (anchors.exitY.get(edge.id) || from.mid) + shift;
      const x2 = to.left;
      const y2 = (anchors.entryY.get(edge.id) || to.mid) + shift;
      const curve = dashCurve(x1, y1, x2, y2, dashFaultT(edge));
      const path = document.createElementNS(svgNs, "path");
      path.setAttribute("d", curve.d);
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", edge.color);
      path.dataset.edge = edge.id;
      path.classList.add("ptaf-dash-link");
      svg.append(path);
      if (edge.fault && edge.fault.length) {
        if (!bundle) {
          bundle = { edges: [], faults: [], x: curve.x, y: curve.y };
        }
        bundle.edges.push(edge);
        edge.fault.forEach((line) => bundle.faults.push(line));
        if (index === anchor) {
          bundle.x = curve.x;
          bundle.y = curve.y;
        }
      }
    });
    if (bundle) {
      faultMarks.push(bundle);
    }
  });
  dashPlaceLinkMarks(board, faultMarks);
}

function dashHighlight(theme, id) {
  const board = theme.querySelector(".ptaf-dash-board");
  if (!board || !dashModel || !id) {
    if (board) {
      board.classList.remove("is-hot");
      board.querySelectorAll(".is-on, .is-dim").forEach((node) => {
        node.classList.remove("is-on", "is-dim");
      });
    }
    return;
  }
  const path = dashPath(dashModel, id);
  board.classList.add("is-hot");
  board.querySelectorAll(".ptaf-dash-card").forEach((card) => {
    const on = path.nodes.has(card.dataset.id);
    card.classList.toggle("is-on", on);
    card.classList.toggle("is-dim", !on);
  });
  board.querySelectorAll(".ptaf-dash-link").forEach((link) => {
    const on = path.edgeIds.has(link.dataset.edge);
    link.classList.toggle("is-on", on);
    link.classList.toggle("is-dim", !on);
  });
  board.querySelectorAll(".ptaf-dash-link-mark").forEach((mark) => {
    const ids = (mark.dataset.edges || "").split(" ");
    const on = ids.some((id) => path.edgeIds.has(id));
    mark.classList.toggle("is-on", on);
    mark.classList.toggle("is-dim", !on);
  });
}

function dashSetStatus(theme, message, kind) {
  const status = theme.querySelector(".ptaf-dash-status");
  status.hidden = !message;
  status.textContent = message || "";
  if (message) {
    status.dataset.kind = kind || "scheme";
  } else {
    delete status.dataset.kind;
  }
}

function dashErrorText(error) {
  if (error && error.status === 401) {
    return "Сессия истекла. Обновите страницу и войдите снова.";
  }
  return (error && error.message) || "Не удалось прочитать схему.";
}

async function dashOptionalApi(path) {
  try {
    return await api(path);
  } catch (error) {
    return null;
  }
}

function dashConfigPath(prefix, path) {
  if (!prefix) {
    return `/config/${path}`;
  }
  return `${prefix}${encodeURIComponent(`config/${path}`)}`;
}

function dashFlattenHealth(body) {
  if (!body || typeof body !== "object") {
    return [];
  }
  const protocol = body.protocol || body.check_protocol || "";
  const profiles = body.profiles || body.traffic_profiles;
  if (Array.isArray(profiles) && profiles.length) {
    const rows = [];
    profiles.forEach((profile) => {
      if (!profile || typeof profile !== "object") {
        return;
      }
      const name = profile.name || profile.traffic_profile_name || "";
      const id = profile.id || profile.traffic_profile_id || "";
      const profileProtocol = profile.protocol || protocol;
      const backends = profile.backends || profile.targets || [];
      if (Array.isArray(backends) && backends.length) {
        backends.forEach((item) => {
          if (!item || typeof item !== "object") {
            return;
          }
          rows.push({
            traffic_profile_id: id,
            traffic_profile_name: name,
            protocol: item.protocol || profileProtocol,
            status: item.status || item.health || item.health_status || profile.status,
            address: item.address || item.host,
            port: item.port,
            backend_id: item.id || item.backend_id || "",
          });
        });
        return;
      }
      if (profile.status || profile.health || profile.health_status) {
        rows.push({
          traffic_profile_id: id,
          traffic_profile_name: name,
          protocol: profileProtocol,
          status: profile.status || profile.health || profile.health_status,
          address: profile.address,
          port: profile.port,
          backend_id: profile.backend_id || "",
        });
      }
    });
    return rows;
  }
  const protocolOnRows = protocol;
  const rows = [];
  dashHealthRows(body).forEach((row) => {
    if (!row || typeof row !== "object") {
      return;
    }
    if (Array.isArray(row.backends) || Array.isArray(row.targets)) {
      dashFlattenHealth({
        protocol: row.protocol || protocolOnRows,
        profiles: [row],
      }).forEach((item) => rows.push(item));
      return;
    }
    rows.push(Object.assign({ protocol: row.protocol || protocolOnRows }, row));
  });
  return rows;
}

async function dashLoadHealth(prefix) {
  const body = await dashOptionalApi(dashConfigPath(prefix, "applications/backends_health"));
  return {
    rows: [],
    applications: dashApplicationHealthRecords(body),
  };
}

async function dashLoad(theme) {
  const token = dashToken + 1;
  dashToken = token;
  dashEventToken += 1;
  const reload = theme.querySelector(".ptaf-dash-reload");
  reload.disabled = true;
  dashSetStatus(theme, "Читаем схему…");
  try {
    const [applications, profiles, backends, vips, health] = await Promise.all([
      api("/config/applications"),
      api("/config/traffic_profiles"),
      api("/config/backends"),
      api("/config/vips"),
      dashLoadHealth(""),
    ]);
    if (token !== dashToken || !dashOpen) {
      return;
    }
    const realms = [{
      id: "",
      label: "",
      applications,
      profiles,
      backends,
      vips,
      health,
    }];
    let installations = [];
    try {
      installations = dashItems(await api("/config/ptaf_installations"));
    } catch (error) {
      installations = [];
    }
    if (token !== dashToken || !dashOpen) {
      return;
    }
    const linked = await Promise.all(installations.map(async (inst) => {
      if (!inst || !inst.id) {
        return null;
      }
      const prefix = `/installation/${inst.id}/proxy/`;
      try {
        const [linkedApps, linkedProfiles, linkedBackends, linkedVips, linkedHealth] = await Promise.all([
          api(`${prefix}config%2Fapplications`),
          api(`${prefix}config%2Ftraffic_profiles`),
          api(`${prefix}config%2Fbackends`),
          api(`${prefix}config%2Fvips`),
          dashLoadHealth(prefix),
        ]);
        return {
          id: inst.id,
          label: inst.short_name || inst.name || "",
          applications: linkedApps,
          profiles: linkedProfiles,
          backends: linkedBackends,
          vips: linkedVips,
          health: linkedHealth,
        };
      } catch (error) {
        return null;
      }
    }));
    if (token !== dashToken || !dashOpen) {
      return;
    }
    linked.forEach((realm) => {
      if (realm) {
        realms.push(realm);
      }
    });
    const model = dashBuildGraph(realms.length > 1 ? realms : realms[0]);
    if (!model.listens.length && !model.apps.length) {
      dashSetStatus(theme, "В этом пространстве нет профилей трафика и веб-приложений.");
    } else {
      dashSetStatus(theme, "");
    }
    dashInstallIds = realms.map((realm) => realm.id || "");
    dashRender(theme, model);
    if (dashShowEvents && model.apps.length) {
      dashEventLoad(theme);
    }
  } catch (error) {
    if (token !== dashToken || !dashOpen) {
      return;
    }
    dashModel = null;
    dashView = null;
    theme.querySelector(".ptaf-dash-board").hidden = true;
    theme.querySelector(".ptaf-dash-legend").hidden = true;
    theme.querySelector(".ptaf-dash-clear").hidden = true;
    theme.querySelector(".ptaf-dash-filter").hidden = true;
    dashSetStatus(theme, dashErrorText(error));
  } finally {
    if (token === dashToken) {
      reload.disabled = false;
    }
  }
}

function dashBind(theme) {
  const board = theme.querySelector(".ptaf-dash-board");
  const svg = theme.querySelector(".ptaf-dash-links");
  svg.style.position = "absolute";
  svg.style.left = "0";
  svg.style.top = "0";
  svg.style.overflow = "visible";
  svg.style.pointerEvents = "none";
  const periodMenu = theme.querySelector(".ptaf-dash-period-menu");
  DASH_EVENT_PRESETS.forEach((preset) => {
    if (preset.id === "all") {
      const rule = document.createElement("div");
      rule.className = "ptaf-dash-period-rule";
      periodMenu.append(rule);
    }
    const item = document.createElement("button");
    item.type = "button";
    item.className = "ptaf-dash-period-item";
    item.dataset.preset = preset.id;
    item.textContent = preset.label;
    item.addEventListener("click", () => {
      periodMenu.hidden = true;
      if (preset.id === "custom") {
        dashEventOpenRange(theme);
        return;
      }
      dashEventPreset = preset.id;
      dashEventSyncControls(theme);
      dashEventLoad(theme);
    });
    periodMenu.append(item);
  });
  theme.querySelector(".ptaf-dash-period-button").addEventListener("click", () => {
    const button = theme.querySelector(".ptaf-dash-period-button");
    if (!periodMenu || button.disabled) {
      return;
    }
    periodMenu.hidden = !periodMenu.hidden;
    dashEventSyncControls(theme);
  });
  theme.querySelector(".ptaf-dash-events-toggle input").addEventListener("change", (event) => {
    dashShowEvents = event.target.checked;
    dashEventCloseUi(theme);
    dashEventSyncControls(theme);
    if (!dashShowEvents) {
      dashEventToken += 1;
      dashEventCounts = new Map();
      const status = theme.querySelector(".ptaf-dash-status");
      if (status && status.dataset.kind === "events") {
        dashSetStatus(theme, "");
      }
      if (dashModel && dashScreen === "chain") {
        dashRender(theme, dashModel);
      }
      return;
    }
    dashEventLoad(theme);
  });
  theme.querySelector(".ptaf-dash-range-card").addEventListener("submit", (event) => {
    dashEventSubmitRange(theme, event);
  });
  theme.querySelector(".ptaf-dash-range-cancel").addEventListener("click", () => {
    dashEventCloseUi(theme);
  });
  theme.addEventListener("click", (event) => {
    if (!periodMenu || periodMenu.hidden) {
      return;
    }
    const period = theme.querySelector(".ptaf-dash-period");
    if (period && !period.contains(event.target)) {
      periodMenu.hidden = true;
      dashEventSyncControls(theme);
    }
  });
  dashEventSyncControls(theme);
  theme.querySelector(".ptaf-dash-reload").addEventListener("click", () => {
    if (dashScreen === "overview") {
      dashOverviewReload(theme);
      return;
    }
    if (dashScreen === "events") {
      dashEventsReload(theme);
      return;
    }
    if (dashScreen === "match") {
      dashMatchReload(theme);
      return;
    }
    if (dashScreen === "health") {
      dashHealthReload(theme);
      return;
    }
    dashLoad(theme);
  });
  theme.querySelectorAll(".ptaf-dash-screen").forEach((button) => {
    button.addEventListener("click", () => dashOpenScreen(button.dataset.screen));
  });
  theme.querySelector(".ptaf-dash-clear").addEventListener("click", () => {
    if (dashScreen === "match") {
      dashMxResetFilters(theme);
      return;
    }
    dashFilterId = "";
    if (dashModel) {
      dashRender(theme, dashModel);
    }
  });
  board.addEventListener("click", (event) => {
    const card = event.target.closest(".ptaf-dash-card");
    if (!card) {
      return;
    }
    dashApplyFilter(theme, card.dataset.id);
  });
  board.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }
    const card = event.target.closest(".ptaf-dash-card");
    if (!card) {
      return;
    }
    event.preventDefault();
    dashApplyFilter(theme, card.dataset.id);
  });
  board.addEventListener("pointerover", (event) => {
    const card = event.target.closest(".ptaf-dash-card");
    dashHighlight(theme, card ? card.dataset.id : "");
  });
  board.addEventListener("pointerout", (event) => {
    const card = event.target.closest(".ptaf-dash-card");
    if (!card) {
      return;
    }
    const next = event.relatedTarget && event.relatedTarget.closest && event.relatedTarget.closest(".ptaf-dash-card");
    if (next) {
      return;
    }
    dashHighlight(theme, "");
  });
  board.addEventListener("focusin", (event) => {
    const card = event.target.closest(".ptaf-dash-card");
    if (card) {
      dashHighlight(theme, card.dataset.id);
    }
  });
  board.addEventListener("focusout", (event) => {
    const next = event.relatedTarget && event.relatedTarget.closest && event.relatedTarget.closest(".ptaf-dash-card");
    if (!next) {
      dashHighlight(theme, "");
    }
  });
  if (typeof ResizeObserver === "function") {
    dashResize = new ResizeObserver(() => dashLayout(theme));
    dashResize.observe(board);
  }
}

function dashApplyScreen(theme) {
  const root = theme.querySelector(".ptaf-dash");
  const chain = dashScreen === "chain";
  root.dataset.screen = dashScreen;
  const subtitle = theme.querySelector(".ptaf-dash-subtitle");
  const captions = {
    chain: "IP:порт прослушивания → веб-приложение (Host, Location) → защищаемый сервер",
    overview: "События и трафик выбранной установки за выбранный период",
    events: "RPS за 14 дней и события безопасности в выбранном окне",
    match: "Щелчок по приложению показывает больше правил, щелчок по правилу — больше Matched names",
    health: "Готовность веб-приложений: поды, трафик и коды ответа",
  };
  subtitle.textContent = captions[dashScreen] || captions.chain;
  theme.querySelectorAll(".ptaf-dash-screen").forEach((button) => {
    const on = button.dataset.screen === dashScreen;
    button.classList.toggle("is-on", on);
    button.setAttribute("aria-pressed", on ? "true" : "false");
  });
  theme.querySelector(".ptaf-dash-overview").hidden = dashScreen !== "overview";
  const events = theme.querySelector(".ptaf-dash-events");
  if (events) {
    events.hidden = dashScreen !== "events";
  }
  const match = theme.querySelector(".ptaf-dash-match");
  if (match) {
    match.hidden = dashScreen !== "match";
  }
  const health = theme.querySelector(".ptaf-dash-health");
  if (health) {
    health.hidden = dashScreen !== "health";
  }
  if (!chain) {
    theme.querySelector(".ptaf-dash-status").hidden = true;
    theme.querySelector(".ptaf-dash-legend").hidden = true;
    dashEventCloseUi(theme);
    if (dashScreen === "match" && typeof dashMxSyncChrome === "function") {
      dashMxSyncChrome(theme);
    } else {
      const clear = theme.querySelector(".ptaf-dash-clear");
      clear.hidden = true;
      clear.textContent = "Показать все";
      theme.querySelector(".ptaf-dash-filter").hidden = true;
    }
  }
}

function dashEnsureHost() {
  if (dashHost) {
    return dashHost;
  }
  const host = document.createElement("div");
  host.id = DASH_HOST_ID;
  host.style.position = "fixed";
  host.style.left = "0";
  host.style.right = "0";
  host.style.bottom = "0";
  host.style.zIndex = "40";
  host.style.display = "none";
  const theme = attachUi(host);
  if (!theme) {
    return null;
  }
  theme.append(dashShell());
  dashBind(theme);
  document.body.append(host);
  dashHost = host;
  return host;
}

function dashOpenScreen(screen) {
  if (!dashAlive()) {
    dashStop();
    return;
  }
  const host = dashEnsureHost();
  if (!host) {
    return;
  }
  const theme = host.shadowRoot.querySelector(".ptaf-theme");
  const same = dashOpen && dashScreen === screen;
  if (!dashOpen) {
    const selected = document.querySelector("ptaf-panel-menu .item.selected");
    dashSavedLabel = selected && selected.id !== DASH_ITEM_ID ? dashMenuText(selected) : dashSavedLabel;
  }
  dashScreen = screen;
  dashOpen = true;
  host.hidden = false;
  host.style.display = "block";
  dashPlaceHost();
  if (typeof pageTheme === "function") {
    theme.dataset.theme = pageTheme();
  }
  dashApplyChrome();
  dashApplyScreen(theme);
  if (same) {
    return;
  }
  if (screen === "overview") {
    dashTry("dashEventsPause");
    dashTry("dashMatchPause");
    dashTry("dashHealthPause");
    dashToken += 1;
    const reload = theme.querySelector(".ptaf-dash-reload");
    if (reload) {
      reload.disabled = false;
    }
    dashOverviewOpen(theme);
    return;
  }
  if (screen === "events") {
    dashTry("dashOverviewPause");
    dashTry("dashMatchPause");
    dashTry("dashHealthPause");
    dashToken += 1;
    const reload = theme.querySelector(".ptaf-dash-reload");
    if (reload) {
      reload.disabled = false;
    }
    dashEventsOpen(theme);
    return;
  }
  if (screen === "health") {
    dashTry("dashOverviewPause");
    dashTry("dashEventsPause");
    dashTry("dashMatchPause");
    dashToken += 1;
    const reload = theme.querySelector(".ptaf-dash-reload");
    if (reload) {
      reload.disabled = false;
    }
    dashHealthOpen(theme);
    return;
  }
  if (screen === "match") {
    dashTry("dashOverviewPause");
    dashTry("dashEventsPause");
    dashTry("dashHealthPause");
    dashToken += 1;
    const reload = theme.querySelector(".ptaf-dash-reload");
    if (reload) {
      reload.disabled = false;
    }
    dashMatchOpen(theme);
    return;
  }
  dashTry("dashOverviewPause");
  dashTry("dashEventsPause");
  dashTry("dashMatchPause");
  dashTry("dashHealthPause");
  dashLoad(theme);
}

function dashTry(name) {
  const fn = globalThis[name];
  if (typeof fn !== "function") {
    return;
  }
  try {
    fn();
  } catch (error) {
    // Ошибка экрана не должна оставлять дашборд поверх меню.
  }
}

function dashCloseView(restore) {
  dashCloseSubmenu();
  dashOpen = false;
  dashFilterId = "";
  dashToken += 1;
  if (dashHost) {
    dashHost.hidden = true;
    dashHost.style.display = "none";
  }
  if (document.body) {
    document.body.classList.remove("ptaf-dash-open");
  }
  document.querySelectorAll(`#${DASH_ITEM_ID}`).forEach((item) => {
    item.setAttribute("aria-current", "false");
  });
  dashTry("dashOverviewPause");
  dashTry("dashEventsPause");
  dashTry("dashMatchPause");
  dashTry("dashHealthPause");
  if (restore && dashSavedLabel) {
    document.querySelectorAll("ptaf-panel-menu").forEach((menu) => {
      if (menu.querySelector(".item.selected")) {
        return;
      }
      const match = [...menu.querySelectorAll(".item")].find((item) => item.id !== DASH_ITEM_ID && dashMenuText(item) === dashSavedLabel);
      if (match) {
        match.classList.add("selected");
      }
    });
  }
}

function dashOnPageClick(event) {
  const submenu = document.getElementById(DASH_SUBMENU_ID);
  if (submenu) {
    const inside = event.target && event.target.closest && (
      event.target.closest(`#${DASH_SUBMENU_ID}`) || event.target.closest(`#${DASH_ITEM_ID}`)
    );
    if (!inside) {
      submenu.remove();
    }
  }
  if (!dashOpen) {
    return;
  }
  const item = event.target && event.target.closest && event.target.closest("ptaf-panel-menu .item");
  if (item && item.id !== DASH_ITEM_ID) {
    dashCloseView(false);
  }
}

function dashOnKey(event) {
  if (event.key !== "Escape") {
    return;
  }
  if (document.getElementById(DASH_SUBMENU_ID)) {
    event.preventDefault();
    event.stopPropagation();
    dashCloseSubmenu();
    return;
  }
  if (!dashOpen) {
    return;
  }
  const theme = dashHost && dashHost.shadowRoot && dashHost.shadowRoot.querySelector(".ptaf-theme");
  const dialog = theme && theme.querySelector(".ptaf-dash-range");
  if (dialog && !dialog.hidden) {
    event.preventDefault();
    event.stopPropagation();
    dialog.hidden = true;
    return;
  }
  const menus = theme ? [...theme.querySelectorAll(".ptaf-dash-period-menu")] : [];
  const openMenu = menus.find((item) => !item.hidden);
  if (openMenu) {
    event.preventDefault();
    event.stopPropagation();
    openMenu.hidden = true;
    const button = openMenu.parentElement && openMenu.parentElement.querySelector(".ptaf-dash-period-button");
    if (button) {
      button.setAttribute("aria-expanded", "false");
    }
    return;
  }
  const timeRange = theme && theme.querySelector(".ptaf-time-range");
  if (timeRange && !timeRange.hidden) {
    event.preventDefault();
    event.stopPropagation();
    timeRange.hidden = true;
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  if (dashScreen === "chain" && dashFilterId && dashHost) {
    dashFilterId = "";
    const theme = dashHost.shadowRoot && dashHost.shadowRoot.querySelector(".ptaf-theme");
    if (theme && dashModel) {
      dashRender(theme, dashModel);
    }
    return;
  }
  if (dashScreen === "match" && (dashMxFilter || dashMxHidden.length) && dashHost) {
    const theme = dashHost.shadowRoot && dashHost.shadowRoot.querySelector(".ptaf-theme");
    if (theme) {
      dashMxResetFilters(theme);
    }
    return;
  }
  dashCloseView(true);
}

function dashOnResize() {
  dashCloseSubmenu();
  if (dashOpen) {
    dashPlaceHost();
    const theme = dashHost && dashHost.shadowRoot && dashHost.shadowRoot.querySelector(".ptaf-theme");
    dashLayout(theme);
  }
}

function dashStop() {
  if (dashStopped) {
    return;
  }
  dashStopped = true;
  dashOpen = false;
  dashCloseSubmenu();
  dashTry("dashOverviewPause");
  dashTry("dashEventsPause");
  dashTry("dashMatchPause");
  dashTry("dashHealthPause");
  if (dashFrame) {
    cancelAnimationFrame(dashFrame);
    dashFrame = 0;
  }
  if (dashObserver) {
    dashObserver.disconnect();
    dashObserver = null;
  }
  if (dashThemeObserver) {
    dashThemeObserver.disconnect();
    dashThemeObserver = null;
  }
  if (dashResize) {
    dashResize.disconnect();
    dashResize = null;
  }
  document.removeEventListener("click", dashOnPageClick, true);
  document.removeEventListener("keydown", dashOnKey, true);
  window.removeEventListener("resize", dashOnResize);
  window.removeEventListener("popstate", dashOnPop);
  document.querySelectorAll(`#${DASH_ITEM_ID}`).forEach((item) => item.remove());
  const style = document.getElementById(DASH_STYLE_ID);
  if (style) {
    style.remove();
  }
  if (document.body) {
    document.body.classList.remove("ptaf-dash-open");
  }
  if (dashHost) {
    dashHost.remove();
    dashHost = null;
  }
}

function dashOnPop() {
  if (dashOpen) {
    dashCloseView(true);
  }
}

function dashStart() {
  if (!document.body) {
    document.addEventListener("DOMContentLoaded", dashStart, { once: true });
    return;
  }
  document.addEventListener("click", dashOnPageClick, true);
  document.addEventListener("keydown", dashOnKey, true);
  window.addEventListener("resize", dashOnResize);
  window.addEventListener("popstate", dashOnPop);
  dashObserver = new MutationObserver(() => dashSchedule());
  dashObserver.observe(document.documentElement, { childList: true, subtree: true });
  const options = {
    attributes: true,
    attributeFilter: ["class", "style", "data-theme", "data-color-scheme", "data-kbq-theme"],
  };
  dashThemeObserver = new MutationObserver(() => dashSchedule());
  dashThemeObserver.observe(document.documentElement, options);
  dashThemeObserver.observe(document.body, options);
  dashSchedule();
}

if (typeof document !== "undefined") {
  if (typeof pluginSetting === "function") {
    pluginSetting("dashboard", true, (enabled) => {
      dashEnabled = enabled;
      if (enabled) {
        dashSchedule();
      } else {
        dashHide();
      }
    });
  }
  dashStart();
}
