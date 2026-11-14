/**
 * Multi-Tab & Multi-Chart Monitor for Pocket Option
 * Coordinates cross-tab scanning, background monitoring, and multi-chart layouts.
 */

class TabMonitor {
  constructor(scannerInstance) {
    this.scanner = scannerInstance;
    this.isAutoCycling = false;
    this.cycleInterval = null;
    this.cycleIndex = 0;
    this.monitoredTabs = [];
    this.onTabsUpdate = null;
  }

  init() {
    // Periodically sync with background service worker to track all open tabs
    this.syncMonitoredTabs();
    setInterval(() => this.syncMonitoredTabs(), 4000);
  }

  /**
   * Broadcast current tab's latest signal to background worker
   */
  reportCurrentTabStatus(result) {
    if (!result || typeof chrome === 'undefined' || !chrome.runtime || !chrome.runtime.sendMessage) return;

    try {
      chrome.runtime.sendMessage({
        type: 'TAB_STATUS_UPDATE',
        payload: {
          symbol: result.symbol,
          name: result.name,
          payout: result.payout,
          signal: result.signal,
          action: result.action,
          reason: result.reason,
          confidence: result.confidence
        }
      }).catch(() => {});
    } catch (e) {}
  }

  /**
   * Syncs list of all other monitored Pocket Option tabs
   */
  syncMonitoredTabs() {
    if (typeof chrome === 'undefined' || !chrome.runtime || !chrome.runtime.sendMessage) return;

    try {
      chrome.runtime.sendMessage({ action: 'GET_MONITORED_TABS' }, (response) => {
        if (chrome.runtime.lastError || !response || !response.tabs) return;
        this.monitoredTabs = response.tabs;
        if (this.onTabsUpdate) {
          this.onTabsUpdate(this.monitoredTabs);
        }
      });
    } catch (e) {}
  }

  /**
   * Opens top 4 highest-payout OTC pairs in separate background tabs
   */
  openTopOtcTabs() {
    if (typeof chrome === 'undefined' || !chrome.runtime || !chrome.runtime.sendMessage) return;

    const topPairs = ['AUDNZD_otc', 'EURUSD_otc', 'GBPUSD_otc', 'USDJPY_otc'];
    chrome.runtime.sendMessage({
      action: 'OPEN_OTC_TABS',
      pairs: topPairs
    }, (res) => {
      console.log('[PO TabMonitor] Opened OTC tabs for monitoring:', topPairs);
    });
  }

  /**
   * Activates Pocket Option's native Multi-Chart Layout (Grid 2x2 or 2x1)
   */
  activateMultiChartLayout(mode = 2) {
    // Look for layout/grid icon in top toolbar
    const layoutBtn = document.querySelector('[data-test="multi-chart"], .btn-multi-chart, .layout-select, button[title*="Grid" i], button[title*="Layout" i]');
    if (layoutBtn) {
      layoutBtn.click();
      setTimeout(() => {
        // Select 2 or 4 grid option
        const gridOptions = document.querySelectorAll('.grid-option, .layout-option, .modal-content button');
        if (gridOptions.length >= 2) {
          gridOptions[mode === 4 ? 3 : 1].click();
        }
      }, 300);
    }
  }

  /**
   * Auto-Cycle through top OTC pairs sequentially to scan everything continuously
   */
  toggleAutoCycling(intervalSec = 20) {
    this.isAutoCycling = !this.isAutoCycling;

    if (this.isAutoCycling) {
      console.log(`[PO TabMonitor] Auto-cycle monitoring started (${intervalSec}s interval)`);
      const otcList = this.scanner.assets.filter(a => a.isOtc);

      this.cycleInterval = setInterval(() => {
        if (!this.isAutoCycling || !otcList.length) return;
        const nextAsset = otcList[this.cycleIndex % otcList.length];
        this.cycleIndex++;

        // Switch active pair
        window.postMessage({
          source: 'po-scanner-content',
          type: 'SWITCH_ASSET',
          payload: { symbol: nextAsset.symbol }
        }, '*');
      }, intervalSec * 1000);
    } else {
      console.log('[PO TabMonitor] Auto-cycle monitoring stopped');
      if (this.cycleInterval) {
        clearInterval(this.cycleInterval);
        this.cycleInterval = null;
      }
    }
    return this.isAutoCycling;
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = TabMonitor;
}
