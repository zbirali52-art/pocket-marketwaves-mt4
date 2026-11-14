/**
 * Pocket Option Strategy Scanner Content Script
 * Coordinates In-Page Hook, Indicator Engine, Scanner, Auto-Configurator, Tab Monitor, and HUD.
 */

(function() {
  'use strict';

  console.log('[PO Strategy Scanner] Content script starting...');

  // Fallback injection of inject.js into MAIN world if not already injected
  function injectMainWorldScript() {
    if (document.getElementById('po-scanner-script')) return;
    const script = document.createElement('script');
    script.id = 'po-scanner-script';
    script.src = chrome.runtime.getURL('inject.js');
    script.onload = () => script.remove();
    (document.head || document.documentElement).appendChild(script);
  }

  // Inject CSS stylesheet into page
  function injectStyles() {
    if (document.getElementById('po-scanner-css')) return;
    const link = document.createElement('link');
    link.id = 'po-scanner-css';
    link.rel = 'stylesheet';
    link.type = 'text/css';
    link.href = chrome.runtime.getURL('ui/overlay.css');
    (document.head || document.documentElement).appendChild(link);
  }

  // Wait for document body
  function init() {
    injectStyles();
    injectMainWorldScript();

    // Initialize subsystems
    const sound = new SoundEffects();
    sound.init();

    const scanner = new MarketScanner({
      onlyOtc: true,       // Default to 24/7 OTC pairs
      minPayout: 80,
      audioAlerts: true
    });

    const autoConfigurator = new AutoConfigurator();
    const tabMonitor = new TabMonitor(scanner);
    tabMonitor.init();

    const overlay = new ScannerOverlay(scanner, sound, autoConfigurator, tabMonitor);
    overlay.mount();

    // Pre-populate with realistic OTC demo feed until live WebSocket frames arrive
    scanner.generateDemoData();
    const activeRes = scanner.evaluateAsset(scanner.activeSymbol);
    if (activeRes) {
      overlay.updateActiveChart(activeRes);
      tabMonitor.reportCurrentTabStatus(activeRes);
    }
    overlay.renderScannerTable();

    // Setup callbacks
    scanner.onResultUpdate = (result) => {
      if (result.symbol === scanner.activeSymbol) {
        overlay.updateActiveChart(result);
        tabMonitor.reportCurrentTabStatus(result);
      }
      if (overlay.activeTab === 'scanner') {
        overlay.renderScannerTable();
      }
    };

    scanner.onSignalTrigger = (result) => {
      console.log(`[PO Scanner Signal] ${result.signal} on ${result.name}!`);
      sound.announceSignal(result.signal, result.name);
      tabMonitor.reportCurrentTabStatus(result);
    };

    tabMonitor.onTabsUpdate = (tabs) => {
      if (overlay.activeTab === 'tabs') {
        overlay.renderMonitoredTabs(tabs);
      }
    };

    overlay.onSelectAssetCallback = (symbol) => {
      scanner.activeSymbol = symbol;
      const res = scanner.evaluateAsset(symbol);
      if (res) overlay.updateActiveChart(res);

      // Inform in-page script to switch symbol in Pocket Option
      window.postMessage({
        source: 'po-scanner-content',
        type: 'SWITCH_ASSET',
        payload: { symbol }
      }, '*');
    };

    // Listen to data from inject.js
    window.addEventListener('message', (event) => {
      if (!event.data || event.data.source !== 'po-scanner-inject') return;

      const { type, payload } = event.data;

      // Real-time tick update
      if (type === 'TICK') {
        scanner.addTick(payload.symbol, payload.price, payload.time);
      }

      // Received historical candles
      else if (type === 'CANDLES') {
        scanner.setCandles(payload.symbol, payload.candles);
      }

      // Active symbol changed on platform
      else if (type === 'ACTIVE_SYMBOL_CHANGED') {
        scanner.activeSymbol = payload.symbol;
        const evalRes = scanner.evaluateAsset(payload.symbol);
        if (evalRes) {
          overlay.updateActiveChart(evalRes);
          tabMonitor.reportCurrentTabStatus(evalRes);
        }
      }

      // Payout percentage update
      else if (type === 'PAYOUTS') {
        if (Array.isArray(payload)) {
          payload.forEach(item => {
            if (item.symbol && item.payout) {
              scanner.updatePayout(item.symbol, item.payout);
            }
          });
        }
      }
    });

    // Sequential background OTC market scanner polling
    let scanIdx = 0;
    setInterval(() => {
      if (!scanner.assets || !scanner.assets.length) return;
      const otcAssets = scanner.assets.filter(a => a.isOtc);
      const targetAsset = otcAssets[scanIdx % otcAssets.length];
      scanIdx++;

      // Request 1M candles for this asset via WebSocket
      window.postMessage({
        source: 'po-scanner-content',
        type: 'REQUEST_CANDLES',
        payload: { symbol: targetAsset.symbol }
      }, '*');
    }, 2000);

    // Communication with Extension Popup and Background
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      if (request.action === 'GET_STATUS') {
        sendResponse({
          activeSymbol: scanner.activeSymbol,
          results: scanner.getFilteredResults().slice(0, 10),
          soundEnabled: sound.enabled
        });
      } else if (request.action === 'SELECT_ASSET') {
        overlay.onSelectAssetCallback(request.symbol);
        sendResponse({ success: true });
      } else if (request.action === 'SETUP_PAIR') {
        overlay.onSelectAssetCallback(request.symbol);
        sendResponse({ success: true });
      } else if (request.action === 'AUTO_SETUP_INDICATORS') {
        autoConfigurator.autoConfigureAll().then(res => {
          sendResponse(res);
        });
        return true;
      }
      return true;
    });

    console.log('[PO Strategy Scanner] Content script initialized successfully.');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
