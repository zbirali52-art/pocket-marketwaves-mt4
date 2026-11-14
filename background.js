/**
 * Pocket Option Strategy Scanner - Background Service Worker
 * Manages multi-tab monitoring, cross-tab signal sync, and auto-injection.
 */

// Store active monitored tabs: tabId -> { symbol, payout, signal, updatedAt }
const monitoredTabs = new Map();

// Inject scripts into all existing Pocket Option tabs on installation / reload
chrome.runtime.onInstalled.addListener(() => {
  injectAllExistingTabs();
});

chrome.runtime.onStartup.addListener(() => {
  injectAllExistingTabs();
});

function injectAllExistingTabs() {
  chrome.tabs.query({
    url: [
      "*://*.pocketoption.com/*",
      "*://pocketoption.com/*",
      "*://*.po.trade/*",
      "*://po.trade/*",
      "*://*.po2.cash/*",
      "*://po2.cash/*",
      "*://*.po3.cash/*",
      "*://*.po4.cash/*",
      "*://*.pocket-option.com/*"
    ]
  }, (tabs) => {
    if (!tabs || !tabs.length) return;
    tabs.forEach(tab => {
      injectIntoTab(tab.id);
    });
  });
}

function injectIntoTab(tabId) {
  // Inject CSS
  chrome.scripting.insertCSS({
    target: { tabId: tabId },
    files: ["ui/overlay.css"]
  }).catch(() => {});

  // Inject content scripts in sequence
  chrome.scripting.executeScript({
    target: { tabId: tabId },
    files: [
      "engine/indicators.js",
      "engine/strategy.js",
      "engine/market_scanner.js",
      "engine/auto_configurator.js",
      "ui/audio.js",
      "ui/overlay.js",
      "content.js"
    ]
  }).catch(() => {});
}

// Handle messages from content scripts or popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const tabId = sender.tab ? sender.tab.id : null;

  // 1. Tab reports its current status/signal
  if (message.type === 'TAB_STATUS_UPDATE' && tabId) {
    monitoredTabs.set(tabId, {
      tabId: tabId,
      title: sender.tab.title || 'Pocket Option',
      url: sender.tab.url,
      ...message.payload,
      updatedAt: Date.now()
    });

    // If strong signal fired on a background tab, notify user
    if (message.payload.signal === 'CALL' || message.payload.signal === 'PUT') {
      showDesktopNotification(message.payload);
    }
    sendResponse({ received: true });
    return true;
  }

  // 2. Query all monitored tabs
  if (message.action === 'GET_MONITORED_TABS') {
    // Clean up closed tabs
    chrome.tabs.query({}, (allTabs) => {
      const liveTabIds = new Set(allTabs.map(t => t.id));
      for (const id of monitoredTabs.keys()) {
        if (!liveTabIds.has(id)) monitoredTabs.delete(id);
      }
      sendResponse({ tabs: Array.from(monitoredTabs.values()) });
    });
    return true;
  }

  // 3. Open multiple OTC tabs to monitor concurrently
  if (message.action === 'OPEN_OTC_TABS') {
    const pairs = message.pairs || ['EURUSD_otc', 'GBPUSD_otc', 'AUDUSD_otc', 'USDJPY_otc'];
    const baseUrl = 'https://pocketoption.com/en/cabinet/demo-quick-high-low';

    pairs.forEach((pair, idx) => {
      chrome.tabs.create({
        url: baseUrl,
        active: idx === 0 // only focus first tab
      }, (newTab) => {
        // Queue symbol change once tab loads
        setTimeout(() => {
          chrome.tabs.sendMessage(newTab.id, {
            action: 'SETUP_PAIR',
            symbol: pair
          }).catch(() => {});
        }, 5000);
      });
    });
    sendResponse({ success: true, count: pairs.length });
    return true;
  }

  // 4. Force re-inject HUD into a specific tab
  if (message.action === 'FORCE_INJECT') {
    const targetTabId = message.tabId || tabId;
    if (targetTabId) {
      injectIntoTab(targetTabId);
      sendResponse({ success: true });
    }
    return true;
  }

  // 5. Focus a specific monitored tab
  if (message.action === 'FOCUS_TAB' && message.tabId) {
    chrome.tabs.update(message.tabId, { active: true });
    sendResponse({ success: true });
    return true;
  }
});

// Remove closed tabs from monitored list
chrome.tabs.onRemoved.addListener((tabId) => {
  monitoredTabs.delete(tabId);
});

function showDesktopNotification(data) {
  if (!chrome.notifications) return;
  const signalName = data.signal === 'CALL' ? '🟢 CALL SIGNAL' : '🔴 PUT SIGNAL';
  chrome.notifications.create(`signal_${Date.now()}`, {
    type: 'basic',
    iconUrl: 'icons/icon128.png',
    title: `${signalName}: ${data.name || data.symbol}`,
    message: `${data.reason || 'High probability breakout setup detected.'} (Payout: ${data.payout || 92}%)`,
    priority: 2
  });
}
