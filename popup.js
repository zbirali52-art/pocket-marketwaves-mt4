/**
 * Extension Popup Script
 * Queries the active Pocket Option tab, opens the Standalone Strategy Terminal,
 * and controls automated chart indicator configuration.
 */

document.addEventListener('DOMContentLoaded', () => {
  const activeSymbolEl = document.getElementById('active-symbol');
  const activeSignalEl = document.getElementById('active-signal');
  const activeReasonEl = document.getElementById('active-reason');
  const scannerListEl = document.getElementById('scanner-list');
  const btnOpenTerminal = document.getElementById('btn-open-terminal');
  const btnAutoIndicators = document.getElementById('btn-auto-indicators');
  const btnOpenTabs = document.getElementById('btn-open-tabs');
  const btnForceHud = document.getElementById('btn-force-hud');
  const btnOpenPo = document.getElementById('btn-open-po');
  const popupAutoStatus = document.getElementById('popup-auto-status');

  // 1. Open Standalone Strategy Terminal (Separate Link)
  btnOpenTerminal.addEventListener('click', () => {
    chrome.tabs.create({
      url: chrome.runtime.getURL('dashboard.html')
    });
  });

  // Query active tab
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs || !tabs[0]) return;
    const tab = tabs[0];
    const isPoTab = tab.url && (tab.url.includes('pocketoption') || tab.url.includes('po.trade') || tab.url.includes('po2.cash'));

    if (isPoTab) {
      chrome.tabs.sendMessage(tab.id, { action: 'GET_STATUS' }, (response) => {
        if (chrome.runtime.lastError || !response) {
          activeReasonEl.textContent = 'Scanner connected. Click "Show / Inject HUD" if overlay is not visible.';
          return;
        }

        activeSymbolEl.textContent = response.activeSymbol || 'EUR/USD (OTC)';

        if (response.results && response.results.length) {
          renderResults(response.results, tab.id);
          const current = response.results.find(r => r.symbol === response.activeSymbol) || response.results[0];
          if (current) {
            activeSignalEl.className = `active-signal pill-${current.signal}`;
            activeSignalEl.textContent = current.signal;
            activeReasonEl.textContent = current.reason;
          }
        }
      });
    } else {
      activeReasonEl.textContent = 'Please switch to or open a Pocket Option tab.';
    }

    // 2. Auto-Setup Chart & Indicators button
    btnAutoIndicators.addEventListener('click', () => {
      popupAutoStatus.style.display = 'block';
      popupAutoStatus.textContent = 'Configuring 1M Candlesticks, Ichimoku (5,10,20), and ADX (7)...';
      btnAutoIndicators.disabled = true;

      chrome.tabs.sendMessage(tab.id, { action: 'AUTO_SETUP_INDICATORS' }, (res) => {
        if (chrome.runtime.lastError) {
          popupAutoStatus.textContent = 'Opened configuration. Check the Pocket Option tab!';
        } else {
          popupAutoStatus.textContent = '✓ Successfully configured!';
        }
        setTimeout(() => {
          btnAutoIndicators.disabled = false;
        }, 2000);
      });
    });

    // 3. Force Inject HUD
    btnForceHud.addEventListener('click', () => {
      chrome.runtime.sendMessage({ action: 'FORCE_INJECT', tabId: tab.id }, () => {
        btnForceHud.textContent = '✓ Injected!';
        setTimeout(() => btnForceHud.textContent = '📌 Show / Inject HUD', 2000);
      });
    });
  });

  // 4. Open Top 4 OTC Tabs & Monitor
  btnOpenTabs.addEventListener('click', () => {
    chrome.runtime.sendMessage({ action: 'OPEN_OTC_TABS' }, () => {
      btnOpenTabs.textContent = '✓ Opened 4 Tabs!';
      setTimeout(() => btnOpenTabs.textContent = '🚀 Open Top 4 OTC Tabs', 2500);
    });
  });

  // 5. Launch Pocket Option
  btnOpenPo.addEventListener('click', () => {
    chrome.tabs.create({ url: 'https://pocketoption.com/en/cabinet/demo-quick-high-low' });
  });

  function renderResults(results, tabId) {
    if (!results || !results.length) return;

    scannerListEl.innerHTML = results.map(r => {
      let pillClass = 'pill-WAIT';
      if (r.signal === 'CALL') pillClass = 'pill-CALL';
      else if (r.signal === 'PUT') pillClass = 'pill-PUT';
      else if (r.signal === 'IN_CLOUD') pillClass = 'pill-IN_CLOUD';

      return `
        <div class="scanner-item" data-symbol="${r.symbol}" style="cursor: pointer;">
          <div class="item-left">
            <span class="item-name">${r.name}</span>
            <span class="item-payout">${r.payout}% Payout</span>
          </div>
          <span class="item-pill ${pillClass}">${r.signal}</span>
        </div>
      `;
    }).join('');

    scannerListEl.querySelectorAll('.scanner-item').forEach(item => {
      item.addEventListener('click', () => {
        const symbol = item.dataset.symbol;
        chrome.tabs.sendMessage(tabId, { action: 'SELECT_ASSET', symbol });
      });
    });
  }
});
