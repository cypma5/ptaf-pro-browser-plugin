const USER_AGENT_RULE_ID = 1;

let userAgentRuleInstall = null;

function installUserAgentRule() {
  if (userAgentRuleInstall) {
    return userAgentRuleInstall;
  }
  const version = chrome.runtime.getManifest().version;
  let pending;
  try {
    pending = chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: [USER_AGENT_RULE_ID],
      addRules: [
        {
          id: USER_AGENT_RULE_ID,
          priority: 1,
          action: {
            type: "modifyHeaders",
            requestHeaders: [
              {
                header: "user-agent",
                operation: "set",
                value: `PTAF-PRO-Browser-Extension/${version}`,
              },
            ],
          },
          condition: {
            urlFilter: "ptaf_ext=1",
            resourceTypes: ["xmlhttprequest"],
          },
        },
      ],
    });
  } catch (error) {
    pending = Promise.reject(error);
  }
  userAgentRuleInstall = Promise.resolve(pending).finally(() => {
    userAgentRuleInstall = null;
  });
  return userAgentRuleInstall;
}

chrome.runtime.onInstalled.addListener(() => {
  installUserAgentRule().catch(() => {});
});

chrome.runtime.onStartup.addListener(() => {
  installUserAgentRule().catch(() => {});
});

installUserAgentRule().catch(() => {});

const PTAF_FILES = [
  "content/content.js",
  "content/policy-sync.js",
  "content/dashboard-overview.js",
  "content/dashboard-events.js",
  "content/regex-rail.js",
  "content/regex-helper.js",
  "content/dashboard-matches.js",
  "content/dashboard-health.js",
  "content/dashboard.js",
  "content/compare.js",
  "content/exclusions.js",
  "content/traffic.js",
  "content/x509.js",
  "content/certificates.js",
  "content/license.js",
  "content/policies.js",
  "content/rule-select.js",
  "content/transfer.js",
  "content/filter-bar.js",
  "content/rule-builder.js",
  "content/events.js",
];

const ptafGeneration = new Map();
const ptafInjected = new Map();
const ptafPending = new Set();

function isPtafTitle(title) {
  const text = String(title || "").trim();
  return text === "Application Firewall" || text.startsWith("Application Firewall");
}

function ptafAlreadyLoaded() {
  return globalThis.__ptafContentLoaded === true;
}

function markPtafLoaded() {
  globalThis.__ptafContentLoaded = true;
}

function armPtafTab(tabId, title) {
  if (!tabId || !isPtafTitle(title) || ptafPending.has(tabId)) {
    return;
  }
  const generation = ptafGeneration.get(tabId) || 0;
  if (ptafInjected.get(tabId) === generation) {
    return;
  }
  ptafPending.add(tabId);
  const target = { tabId };
  const remember = () => {
    if ((ptafGeneration.get(tabId) || 0) === generation) {
      ptafInjected.set(tabId, generation);
    }
  };
  chrome.scripting.executeScript({ target, func: ptafAlreadyLoaded })
    .then((results) => {
      if (results && results[0] && results[0].result) {
        remember();
        return;
      }
      return chrome.scripting.executeScript({ target, files: PTAF_FILES })
        .then(() => chrome.scripting.executeScript({ target, func: markPtafLoaded }))
        .then(() => chrome.scripting.executeScript({
          target,
          files: ["content/filter-bar-page.js"],
          world: "MAIN",
        }))
        .then(remember);
    })
    .catch((error) => {
      const message = String((error && error.message) || error || "");
      if (message.indexOf("already been declared") === -1) {
        return;
      }
      return chrome.scripting.executeScript({ target, func: markPtafLoaded }).then(remember);
    })
    .finally(() => {
      ptafPending.delete(tabId);
    });
}

function watchPtafTabs() {
  chrome.tabs.onUpdated.addListener((tabId, info, tab) => {
    if (info.status === "loading") {
      ptafGeneration.set(tabId, (ptafGeneration.get(tabId) || 0) + 1);
      ptafInjected.delete(tabId);
      return;
    }
    const title = info.title || (tab && tab.title) || "";
    if (info.status === "complete" || info.title) {
      armPtafTab(tabId, title);
    }
  });
  chrome.tabs.onRemoved.addListener((tabId) => {
    ptafGeneration.delete(tabId);
    ptafInjected.delete(tabId);
    ptafPending.delete(tabId);
  });
  chrome.tabs.query({}, (tabs) => {
    (tabs || []).forEach((tab) => {
      if (tab && tab.id) {
        armPtafTab(tab.id, tab.title);
      }
    });
  });
}

watchPtafTabs();

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== "ensure-plugin-user-agent") {
    return;
  }
  installUserAgentRule().then(
    () => sendResponse({ ok: true }),
    () => sendResponse({ ok: false })
  );
  return true;
});
