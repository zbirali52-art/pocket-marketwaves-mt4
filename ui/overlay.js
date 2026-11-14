/**
 * In-Page Heads-Up Display (HUD) and Multi-Market Scanner UI
 * Injected directly into the Pocket Option trading web interface.
 * Features 24/7 OTC Market Scanner, Auto Indicator Setup, and Multi-Tab Monitor.
 */

class ScannerOverlay {
  constructor(scannerInstance, soundEffectsInstance, autoConfiguratorInstance, tabMonitorInstance) {
    this.scanner = scannerInstance;
    this.sound = soundEffectsInstance;
    this.autoConfigurator = autoConfiguratorInstance;
    this.tabMonitor = tabMonitorInstance;
    this.container = null;
    this.activeTab = 'chart';
    this.isMinimized = false;
    this.countdownInterval = null;
    this.onSelectAssetCallback = null;
  }

  mount() {
    if (document.getElementById('po-scanner-hud')) return;

    this.container = document.createElement('div');
    this.container.id = 'po-scanner-hud';
    this.container.innerHTML = this.renderHTML();
    document.body.appendChild(this.container);

    this.attachEventListeners();
    this.makeDraggable();
    this.startCountdownTimer();
    this.restorePosition();
  }

  renderHTML() {
    return `
      <!-- Header -->
      <div class="po-hud-header" id="po-hud-header">
        <div class="po-hud-title">
          <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
          PO Ichimoku + ADX Scanner
        </div>
        <div class="po-hud-actions">
          <button class="po-btn-icon" id="po-btn-sound" title="Toggle Sound">🔊</button>
          <button class="po-btn-icon" id="po-btn-min" title="Minimize/Expand">🗕</button>
        </div>
      </div>

      <!-- Navigation Tabs -->
      <div class="po-hud-tabs" id="po-tabs-bar">
        <button class="po-tab-btn active" data-tab="chart">Chart</button>
        <button class="po-tab-btn" data-tab="scanner">OTC Scanner</button>
        <button class="po-tab-btn" data-tab="tabs">Tabs Monitor</button>
        <button class="po-tab-btn" data-tab="settings">Settings</button>
      </div>

      <!-- Active Chart Tab Content -->
      <div class="po-tab-content" id="po-tab-chart">
        <div class="po-active-asset-row">
          <div class="po-asset-badge-group">
            <div class="po-asset-badge" id="po-active-symbol">EUR/USD (OTC)</div>
            <span class="po-tag-otc" id="po-active-otc-tag">24/7 OTC</span>
          </div>
          <div class="po-payout-badge" id="po-active-payout">92% Payout</div>
        </div>

        <!-- Giant Signal Box -->
        <div class="po-signal-box signal-NEUTRAL" id="po-signal-card">
          <div class="po-signal-headline" id="po-signal-title">INITIALIZING FEED</div>
          <div class="po-signal-desc" id="po-signal-desc">Listening to Pocket Option 1M candles & ticks...</div>
        </div>

        <!-- 1M Candle Countdown -->
        <div class="po-timer-row">
          <span class="po-timer-label">Current 1M Candle Close:</span>
          <span class="po-timer-val" id="po-candle-timer">00:00</span>
        </div>

        <!-- One-Click Auto-Setup Indicators Button -->
        <button class="po-btn-action-primary" id="po-btn-auto-indicators" style="margin-bottom: 12px;">
          ⚡ Auto-Setup Chart & Indicators (5,10,20 & 7)
        </button>
        <div id="po-auto-status" style="font-size: 11px; color: #38bdf8; text-align: center; margin-bottom: 10px; display: none;"></div>

        <!-- Strategy Rules Breakdown Checklist -->
        <div class="po-rules-card">
          <div class="po-rule-item">
            <span class="po-rule-label">Rule 1 (Golden Rule):</span>
            <span class="po-rule-val" id="po-rule-cloud-pos"><span class="po-val-yellow">⏳ Checking...</span></span>
          </div>
          <div class="po-rule-item">
            <span class="po-rule-label">Rule 2 (Cloud Trend):</span>
            <span class="po-rule-val" id="po-rule-cloud-color"><span class="po-val-cyan">Span A vs B</span></span>
          </div>
          <div class="po-rule-item">
            <span class="po-rule-label">Rule 3 (ADX Direction):</span>
            <span class="po-rule-val" id="po-rule-adx"><span class="po-val-green">+DI</span> vs <span class="po-val-red">-DI</span></span>
          </div>
          <div class="po-rule-item">
            <span class="po-rule-label">Price vs Cloud:</span>
            <span class="po-rule-val" id="po-rule-price-dist">--</span>
          </div>
        </div>
      </div>

      <!-- Market Scanner Tab Content -->
      <div class="po-tab-content" id="po-tab-scanner" style="display: none;">
        <div class="po-scanner-toolbar">
          <!-- Category Quick Filters -->
          <div class="po-filter-pills" id="po-category-pills">
            <button class="po-pill-btn active" data-cat="all">All 24/7 OTC</button>
            <button class="po-pill-btn" data-cat="forex">Forex OTC</button>
            <button class="po-pill-btn" data-cat="commodities">Commodities OTC</button>
            <button class="po-pill-btn" data-cat="crypto">Crypto OTC</button>
            <button class="po-pill-btn" data-cat="stocks">Stocks OTC</button>
            <button class="po-pill-btn" data-cat="everything">All Pairs</button>
          </div>

          <div class="po-search-row">
            <input type="text" class="po-search-input" id="po-scanner-search" placeholder="Filter OTC pairs (e.g. EUR, USD, Gold, BTC)...">
            <button class="po-btn-scan" id="po-btn-refresh-scan">Scan All</button>
          </div>
        </div>

        <div style="overflow-x: auto;">
          <table class="po-scanner-table">
            <thead>
              <tr>
                <th>Asset</th>
                <th>Payout</th>
                <th>Cloud</th>
                <th>ADX (+/-)</th>
                <th>Signal</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody id="po-scanner-tbody">
              <tr><td colspan="6" style="text-align: center; color: #64748b; padding: 15px;">Scanning OTC markets...</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Tabs Monitor Content -->
      <div class="po-tab-content" id="po-tab-tabs" style="display: none;">
        <div style="display: flex; gap: 6px; margin-bottom: 12px;">
          <button class="po-btn-action-primary" id="po-btn-open-tabs" style="flex: 1;">
            🚀 Open Top 4 OTC Tabs & Monitor
          </button>
          <button class="po-btn-action-secondary" id="po-btn-cycle-tabs" style="flex: 1;">
            🔄 Auto-Cycle Pairs (Off)
          </button>
        </div>

        <div class="po-setting-group">
          <div class="po-setting-label"><span>Monitored Pocket Option Tabs</span></div>
          <div id="po-tabs-list" style="max-height: 200px; overflow-y: auto;">
            <div style="color: #64748b; text-align: center; padding: 12px; font-size: 11px;">
              No other tabs open. Click "Open Top 4 OTC Tabs" to monitor multiple pairs in the background.
            </div>
          </div>
        </div>

        <div style="margin-top: 10px;">
          <button class="po-btn-action-secondary" id="po-btn-multichart" style="width: 100%;">
            📊 Toggle Native Multi-Chart (2x2 Grid)
          </button>
        </div>
      </div>

      <!-- Settings Tab Content -->
      <div class="po-tab-content" id="po-tab-settings" style="display: none;">
        <div class="po-setting-group">
          <div class="po-setting-label"><span>Ichimoku Parameters (Stanley Setup: 5, 10, 20)</span></div>
          <div class="po-setting-row">
            <div><span style="font-size: 10px; color: #64748b;">Tenkan</span><br><input type="number" class="po-input-number" id="po-set-tenkan" value="5"></div>
            <div><span style="font-size: 10px; color: #64748b;">Kijun</span><br><input type="number" class="po-input-number" id="po-set-kijun" value="10"></div>
            <div><span style="font-size: 10px; color: #64748b;">Span B</span><br><input type="number" class="po-input-number" id="po-set-spanb" value="20"></div>
          </div>
        </div>

        <div class="po-setting-group">
          <div class="po-setting-label"><span>ADX Period (Stanley Setup: DI Length = 7)</span></div>
          <div class="po-setting-row">
            <div><input type="number" class="po-input-number" id="po-set-adx" value="7"></div>
          </div>
        </div>

        <div class="po-setting-group">
          <div class="po-setting-label"><span>Cloud Shift Mode</span></div>
          <select id="po-set-shift" style="background: rgba(0,0,0,0.3); border: 1px solid rgba(255,255,255,0.1); color: #fff; padding: 5px; border-radius: 6px; width: 100%; font-size: 11px;">
            <option value="10" selected>Displaced (Standard Shift: 10 Bars)</option>
            <option value="0">Zero-Shift (Fast Scalping Mode: 0 Bars)</option>
          </select>
        </div>

        <div class="po-setting-group">
          <div class="po-setting-label"><span>Minimum Payout Filter</span></div>
          <div class="po-setting-row">
            <input type="number" class="po-input-number" id="po-set-min-payout" value="80">%
          </div>
        </div>

        <div class="po-setting-group">
          <div class="po-setting-label"><span>Market Focus</span></div>
          <label style="font-size: 11px; display: flex; align-items: center; gap: 6px; cursor: pointer; margin-bottom: 6px;">
            <input type="checkbox" id="po-set-only-otc" checked> Scan Only 24/7 OTC Pairs (Recommended for Pocket Option)
          </label>
        </div>

        <div class="po-setting-group">
          <div class="po-setting-label"><span>Audio & Voice Alerts</span></div>
          <label style="font-size: 11px; display: flex; align-items: center; gap: 6px; cursor: pointer;">
            <input type="checkbox" id="po-set-voice" checked> Voice Announce Signal (e.g. "Call on EUR/USD OTC")
          </label>
        </div>
      </div>
    `;
  }

  attachEventListeners() {
    // Tab switching
    const tabButtons = this.container.querySelectorAll('.po-tab-btn');
    tabButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        tabButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const tab = btn.dataset.tab;
        this.activeTab = tab;

        this.container.querySelector('#po-tab-chart').style.display = tab === 'chart' ? 'block' : 'none';
        this.container.querySelector('#po-tab-scanner').style.display = tab === 'scanner' ? 'block' : 'none';
        this.container.querySelector('#po-tab-tabs').style.display = tab === 'tabs' ? 'block' : 'none';
        this.container.querySelector('#po-tab-settings').style.display = tab === 'settings' ? 'block' : 'none';

        if (tab === 'scanner' || tab === 'tabs') {
          this.container.classList.add('scanner-expanded');
          if (tab === 'scanner') this.renderScannerTable();
          if (tab === 'tabs' && this.tabMonitor) this.renderMonitoredTabs(this.tabMonitor.monitoredTabs);
        } else {
          this.container.classList.remove('scanner-expanded');
        }
      });
    });

    // Auto-setup indicators button
    const autoIndBtn = this.container.querySelector('#po-btn-auto-indicators');
    const autoStatusEl = this.container.querySelector('#po-auto-status');
    autoIndBtn.addEventListener('click', async () => {
      autoIndBtn.disabled = true;
      autoStatusEl.style.display = 'block';
      autoStatusEl.textContent = 'Configuring 1M Candlesticks, Ichimoku (5,10,20), and ADX (7)...';

      if (this.autoConfigurator) {
        this.autoConfigurator.onStatusUpdate = (msg) => {
          autoStatusEl.textContent = msg;
        };
        const res = await this.autoConfigurator.autoConfigureAll({
          tenkan: parseInt(this.container.querySelector('#po-set-tenkan').value) || 5,
          kijun: parseInt(this.container.querySelector('#po-set-kijun').value) || 10,
          spanB: parseInt(this.container.querySelector('#po-set-spanb').value) || 20,
          adxPeriod: parseInt(this.container.querySelector('#po-set-adx').value) || 7
        });
        if (res.success) {
          autoStatusEl.textContent = '✓ Indicators & 1M Candlesticks successfully configured!';
        }
      }
      setTimeout(() => {
        autoIndBtn.disabled = false;
      }, 2000);
    });

    // Open Top 4 OTC Tabs button
    const openTabsBtn = this.container.querySelector('#po-btn-open-tabs');
    openTabsBtn.addEventListener('click', () => {
      if (this.tabMonitor) {
        this.tabMonitor.openTopOtcTabs();
        openTabsBtn.textContent = '✓ Opened 4 OTC Tabs';
        setTimeout(() => openTabsBtn.textContent = '🚀 Open Top 4 OTC Tabs & Monitor', 3000);
      }
    });

    // Auto-cycle button
    const cycleBtn = this.container.querySelector('#po-btn-cycle-tabs');
    cycleBtn.addEventListener('click', () => {
      if (this.tabMonitor) {
        const isCycling = this.tabMonitor.toggleAutoCycling(20);
        cycleBtn.textContent = isCycling ? '⏸️ Auto-Cycle (Active - 20s)' : '🔄 Auto-Cycle Pairs (Off)';
        cycleBtn.style.background = isCycling ? 'rgba(16, 185, 129, 0.2)' : '';
        cycleBtn.style.color = isCycling ? '#34d399' : '';
      }
    });

    // Multi-chart button
    const multiChartBtn = this.container.querySelector('#po-btn-multichart');
    multiChartBtn.addEventListener('click', () => {
      if (this.tabMonitor) {
        this.tabMonitor.activateMultiChartLayout(4);
      }
    });

    // Category quick pills
    const catPills = this.container.querySelectorAll('.po-pill-btn');
    catPills.forEach(pill => {
      pill.addEventListener('click', () => {
        catPills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        const cat = pill.dataset.cat;
        if (cat === 'everything') {
          this.scanner.options.onlyOtc = false;
          this.scanner.options.otcCategory = 'all';
        } else {
          this.scanner.options.onlyOtc = true;
          this.scanner.options.otcCategory = cat;
        }
        this.renderScannerTable();
      });
    });

    // Minimize button
    const minBtn = this.container.querySelector('#po-btn-min');
    minBtn.addEventListener('click', () => {
      this.isMinimized = !this.isMinimized;
      const contentSections = this.container.querySelectorAll('.po-tab-content, .po-hud-tabs');
      contentSections.forEach(el => {
        el.style.display = this.isMinimized ? 'none' : (el.id === `po-tab-${this.activeTab}` ? 'block' : (el.id === 'po-tabs-bar' ? 'flex' : 'none'));
      });
      minBtn.textContent = this.isMinimized ? '🗖' : '🗕';
    });

    // Sound toggle button
    const soundBtn = this.container.querySelector('#po-btn-sound');
    soundBtn.addEventListener('click', () => {
      if (this.sound) {
        this.sound.enabled = !this.sound.enabled;
        soundBtn.textContent = this.sound.enabled ? '🔊' : '🔇';
      }
    });

    // Scan All button
    const refreshBtn = this.container.querySelector('#po-btn-refresh-scan');
    refreshBtn.addEventListener('click', () => {
      if (this.scanner) {
        this.scanner.evaluateAll();
        this.renderScannerTable();
      }
    });

    // Search filter in scanner
    const searchInput = this.container.querySelector('#po-scanner-search');
    searchInput.addEventListener('input', () => {
      this.renderScannerTable();
    });

    // Settings changes
    const tenkanIn = this.container.querySelector('#po-set-tenkan');
    const kijunIn = this.container.querySelector('#po-set-kijun');
    const spanbIn = this.container.querySelector('#po-set-spanb');
    const adxIn = this.container.querySelector('#po-set-adx');
    const shiftSel = this.container.querySelector('#po-set-shift');
    const minPayoutIn = this.container.querySelector('#po-set-min-payout');
    const onlyOtcCb = this.container.querySelector('#po-set-only-otc');
    const voiceCb = this.container.querySelector('#po-set-voice');

    const updateSettings = () => {
      if (this.scanner) {
        this.scanner.options.tenkanPeriod = parseInt(tenkanIn.value) || 5;
        this.scanner.options.kijunPeriod = parseInt(kijunIn.value) || 10;
        this.scanner.options.spanBPeriod = parseInt(spanbIn.value) || 20;
        this.scanner.options.adxPeriod = parseInt(adxIn.value) || 7;
        this.scanner.options.displacement = parseInt(shiftSel.value) || 0;
        this.scanner.options.minPayout = parseInt(minPayoutIn.value) || 80;
        this.scanner.options.onlyOtc = onlyOtcCb.checked;
        if (this.sound) {
          this.sound.speechEnabled = voiceCb.checked;
        }
        this.scanner.evaluateAll();
        this.renderScannerTable();
      }
    };

    [tenkanIn, kijunIn, spanbIn, adxIn, shiftSel, minPayoutIn, onlyOtcCb, voiceCb].forEach(el => {
      el.addEventListener('change', updateSettings);
    });
  }

  startCountdownTimer() {
    const timerEl = this.container.querySelector('#po-candle-timer');
    if (!timerEl) return;

    this.countdownInterval = setInterval(() => {
      const now = Math.floor(Date.now() / 1000);
      const secondsLeft = 60 - (now % 60);
      const str = `00:${secondsLeft < 10 ? '0' + secondsLeft : secondsLeft}`;
      timerEl.textContent = str;

      if (secondsLeft <= 5) {
        timerEl.style.color = '#34d399';
        timerEl.style.fontWeight = '900';
      } else {
        timerEl.style.color = '#38bdf8';
        timerEl.style.fontWeight = '700';
      }
    }, 1000);
  }

  updateActiveChart(result) {
    if (!result || !this.container) return;

    const symbolEl = this.container.querySelector('#po-active-symbol');
    const otcTag = this.container.querySelector('#po-active-otc-tag');
    const payoutEl = this.container.querySelector('#po-active-payout');
    const signalCard = this.container.querySelector('#po-signal-card');
    const signalTitle = this.container.querySelector('#po-signal-title');
    const signalDesc = this.container.querySelector('#po-signal-desc');

    const ruleCloudPos = this.container.querySelector('#po-rule-cloud-pos');
    const ruleCloudColor = this.container.querySelector('#po-rule-cloud-color');
    const ruleAdx = this.container.querySelector('#po-rule-adx');
    const rulePriceDist = this.container.querySelector('#po-rule-price-dist');

    symbolEl.textContent = result.name || result.symbol;
    if (otcTag) {
      otcTag.style.display = (result.isOtc || result.symbol.includes('_otc')) ? 'inline-block' : 'none';
    }
    payoutEl.textContent = `${result.payout || 92}% Payout`;

    // Signal Styling
    signalCard.className = `po-signal-box signal-${result.signal}`;
    if (result.signal === 'CALL') {
      signalTitle.textContent = '🟢 CALL SIGNAL (BUY)';
      signalDesc.textContent = result.reason;
    } else if (result.signal === 'PUT') {
      signalTitle.textContent = '🔴 PUT SIGNAL (SELL)';
      signalDesc.textContent = result.reason;
    } else if (result.signal === 'IN_CLOUD') {
      signalTitle.textContent = '⚠️ INSIDE CLOUD (NO TRADE)';
      signalDesc.textContent = result.reason;
    } else if (result.signal === 'AWAITING_ADX') {
      signalTitle.textContent = '⏳ WAITING FOR ADX';
      signalDesc.textContent = result.reason;
    } else if (result.signal === 'AWAITING_CLOUD') {
      signalTitle.textContent = '⏳ WAITING FOR CLOUD';
      signalDesc.textContent = result.reason;
    } else {
      signalTitle.textContent = '⚪ MONITORING';
      signalDesc.textContent = result.reason || 'Waiting for next 1M candle breakout setup...';
    }

    // Rules Checklist
    if (result.metrics) {
      // Rule 1: Cloud Position
      if (result.position === 'INSIDE_CLOUD') {
        ruleCloudPos.innerHTML = `<span class="po-val-yellow">⚠️ Inside Cloud (Chop)</span>`;
      } else if (result.position === 'ABOVE_CLOUD') {
        ruleCloudPos.innerHTML = `<span class="po-val-green">✓ Above Cloud</span>`;
      } else if (result.position === 'BELOW_CLOUD') {
        ruleCloudPos.innerHTML = `<span class="po-val-red">✓ Below Cloud</span>`;
      }

      // Rule 2: Cloud Color
      if (result.metrics.cloud.isBullish) {
        ruleCloudColor.innerHTML = `<span class="po-val-green">Turquoise (Span A > B)</span>`;
      } else if (result.metrics.cloud.isBearish) {
        ruleCloudColor.innerHTML = `<span class="po-val-yellow">Yellow (Span B > A)</span>`;
      } else {
        ruleCloudColor.innerHTML = `<span style="color:#94a3b8;">Neutral</span>`;
      }

      // Rule 3: ADX
      const plus = result.metrics.adx.plusDI;
      const minus = result.metrics.adx.minusDI;
      if (plus > minus) {
        ruleAdx.innerHTML = `<span class="po-val-green">+DI: ${plus}</span> > <span class="po-val-red">-DI: ${minus}</span>`;
      } else {
        ruleAdx.innerHTML = `<span class="po-val-red">-DI: ${minus}</span> > <span class="po-val-green">+DI: ${plus}</span>`;
      }

      // Price vs Cloud
      const price = result.metrics.price;
      const upper = result.metrics.cloud.upper;
      const lower = result.metrics.cloud.lower;
      rulePriceDist.innerHTML = `<span style="color:#f8fafc;">${price}</span> (Cloud: ${lower} - ${upper})`;
    }
  }

  renderScannerTable() {
    if (!this.scanner || !this.container) return;

    const tbody = this.container.querySelector('#po-scanner-tbody');
    const searchVal = (this.container.querySelector('#po-scanner-search').value || '').toLowerCase();

    const results = this.scanner.getFilteredResults().filter(r => {
      if (!searchVal) return true;
      return r.symbol.toLowerCase().includes(searchVal) || r.name.toLowerCase().includes(searchVal);
    });

    if (!results.length) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: #64748b; padding: 15px;">No OTC assets match filters or awaiting data...</td></tr>`;
      return;
    }

    tbody.innerHTML = results.map(r => {
      let badgeClass = 'pill-WAIT';
      let badgeText = r.signal;
      if (r.signal === 'CALL') { badgeClass = 'pill-CALL'; badgeText = 'CALL (BUY)'; }
      else if (r.signal === 'PUT') { badgeClass = 'pill-PUT'; badgeText = 'PUT (SELL)'; }
      else if (r.signal === 'IN_CLOUD') { badgeClass = 'pill-IN_CLOUD'; badgeText = 'IN CLOUD'; }

      const plusDI = r.metrics ? r.metrics.adx.plusDI : '--';
      const minusDI = r.metrics ? r.metrics.adx.minusDI : '--';
      const cloudStatus = r.position === 'ABOVE_CLOUD' ? '🟢 Above' : (r.position === 'BELOW_CLOUD' ? '🔴 Below' : '⚠️ Inside');

      const isOtcBadge = (r.isOtc || r.symbol.includes('_otc')) ? '<span class="po-tag-otc" style="font-size:9px; margin-left:4px;">OTC</span>' : '';

      return `
        <tr>
          <td><strong>${r.name}</strong> ${isOtcBadge}</td>
          <td><span style="color: #34d399; font-weight: 700;">${r.payout}%</span></td>
          <td>${cloudStatus}</td>
          <td><span style="color:#34d399;">${plusDI}</span> / <span style="color:#f87171;">${minusDI}</span></td>
          <td><span class="po-badge-pill ${badgeClass}">${badgeText}</span></td>
          <td>
            <button class="po-btn-select-pair" data-symbol="${r.symbol}">Chart</button>
          </td>
        </tr>
      `;
    }).join('');

    // Attach click to switch asset
    tbody.querySelectorAll('.po-btn-select-pair').forEach(btn => {
      btn.addEventListener('click', () => {
        const symbol = btn.dataset.symbol;
        if (this.onSelectAssetCallback) {
          this.onSelectAssetCallback(symbol);
        }
      });
    });
  }

  renderMonitoredTabs(tabs) {
    const container = this.container.querySelector('#po-tabs-list');
    if (!container) return;

    if (!tabs || !tabs.length) {
      container.innerHTML = `
        <div style="color: #64748b; text-align: center; padding: 12px; font-size: 11px;">
          No other Pocket Option tabs open. Click "Open Top 4 OTC Tabs" to monitor multiple pairs in the background.
        </div>
      `;
      return;
    }

    container.innerHTML = tabs.map(t => {
      let badgeClass = 'pill-WAIT';
      if (t.signal === 'CALL') badgeClass = 'pill-CALL';
      else if (t.signal === 'PUT') badgeClass = 'pill-PUT';
      else if (t.signal === 'IN_CLOUD') badgeClass = 'pill-IN_CLOUD';

      return `
        <div style="display: flex; align-items: center; justify-content: space-between; padding: 6px 8px; background: rgba(255,255,255,0.02); border-radius: 6px; margin-bottom: 4px; border: 1px solid rgba(255,255,255,0.05);">
          <div>
            <strong style="color: #f8fafc;">${t.name || t.symbol}</strong>
            <span style="color: #34d399; font-size: 10px; margin-left: 4px;">${t.payout || 92}%</span>
          </div>
          <div style="display: flex; align-items: center; gap: 6px;">
            <span class="po-badge-pill ${badgeClass}">${t.signal || 'WAIT'}</span>
            <button class="po-btn-select-pair po-btn-focus-tab" data-tabid="${t.tabId}">View Tab</button>
          </div>
        </div>
      `;
    }).join('');

    container.querySelectorAll('.po-btn-focus-tab').forEach(b => {
      b.addEventListener('click', () => {
        const tid = parseInt(b.dataset.tabid);
        if (tid && typeof chrome !== 'undefined' && chrome.runtime) {
          chrome.runtime.sendMessage({ action: 'FOCUS_TAB', tabId: tid });
        }
      });
    });
  }

  makeDraggable() {
    const header = this.container.querySelector('#po-hud-header');
    let isDragging = false;
    let startX, startY, initialX, initialY;

    header.addEventListener('mousedown', (e) => {
      if (e.target.closest('.po-btn-icon')) return;
      isDragging = true;
      startX = e.clientX;
      startY = e.clientY;
      const rect = this.container.getBoundingClientRect();
      initialX = rect.left;
      initialY = rect.top;
      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
    });

    const onMouseMove = (e) => {
      if (!isDragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      const newX = Math.max(10, Math.min(window.innerWidth - this.container.offsetWidth - 10, initialX + dx));
      const newY = Math.max(10, Math.min(window.innerHeight - this.container.offsetHeight - 10, initialY + dy));

      this.container.style.left = `${newX}px`;
      this.container.style.top = `${newY}px`;
      this.container.style.right = 'auto';
    };

    const onMouseUp = () => {
      if (!isDragging) return;
      isDragging = false;
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      try {
        localStorage.setItem('po_hud_pos', JSON.stringify({
          left: this.container.style.left,
          top: this.container.style.top
        }));
      } catch (err) {}
    };
  }

  restorePosition() {
    try {
      const saved = localStorage.getItem('po_hud_pos');
      if (saved) {
        const pos = JSON.parse(saved);
        if (pos.left && pos.top) {
          this.container.style.left = pos.left;
          this.container.style.top = pos.top;
          this.container.style.right = 'auto';
        }
      }
    } catch (e) {}
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = ScannerOverlay;
}
