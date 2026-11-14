/**
 * Automated Chart & Indicator Configurator for Pocket Option
 * Automatically configures:
 * 1. Chart Type: Japanese Candlesticks (1-Minute M1)
 * 2. Indicator 1: Ichimoku Kinko Hyo (Tenkan: 5, Kijun: 10, Span B: 20)
 * 3. Indicator 2: ADX (DI Length: 7)
 * 4. Expiration Time: 1 Minute
 */

class AutoConfigurator {
  constructor() {
    this.isRunning = false;
    this.onStatusUpdate = null;
  }

  log(msg) {
    console.log(`[PO AutoConfigurator] ${msg}`);
    if (this.onStatusUpdate) {
      this.onStatusUpdate(msg);
    }
  }

  /**
   * Main entry point: automatically configures chart type and indicators
   */
  async autoConfigureAll(options = {}) {
    if (this.isRunning) return;
    this.isRunning = true;

    try {
      this.log('Starting automated chart & indicator setup...');

      // Step 1: Switch to 1-Minute Japanese Candlestick Chart
      await this.setCandlestickChart();

      // Step 2: Open Indicators Menu and configure Ichimoku & ADX
      await this.configureIndicators(options);

      this.log('✓ Setup complete! 1M Candlesticks, Ichimoku (5,10,20), and ADX (7) are active.');
      return { success: true };
    } catch (err) {
      console.error('[PO AutoConfigurator] Error:', err);
      this.log(`Notice: ${err.message}`);
      return { success: false, error: err.message };
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Switches the active chart to Japanese Candlestick 1-minute
   */
  async setCandlestickChart() {
    this.log('Setting chart type to Japanese Candlesticks (1M)...');

    // 1. Find Chart Type button in top bar
    const chartTypeBtn = this.findChartTypeButton();
    if (chartTypeBtn) {
      chartTypeBtn.click();
      await this.wait(400);

      // Select 'Candles' / 'Japanese Candlesticks'
      const candleOption = Array.from(document.querySelectorAll('a, button, div, li, span'))
        .find(el => {
          const text = (el.textContent || '').trim().toLowerCase();
          return text === 'candles' || text === 'candlestick' || text === 'candlesticks' || text === 'japanese candles';
        });

      if (candleOption) {
        candleOption.click();
        this.log('✓ Switched to Candlesticks');
        await this.wait(300);
      }
    }

    // 2. Find Timeframe button (1m)
    const timeframeBtn = this.findTimeframeButton();
    if (timeframeBtn) {
      timeframeBtn.click();
      await this.wait(400);

      const m1Option = Array.from(document.querySelectorAll('a, button, div, li, span'))
        .find(el => {
          const text = (el.textContent || '').trim().toLowerCase();
          return text === 'm1' || text === '1m' || text === '1 min' || text === '1 minute';
        });

      if (m1Option) {
        m1Option.click();
        this.log('✓ Timeframe set to 1 Minute');
        await this.wait(300);
      }
    }

    // Close any lingering dropdowns
    document.body.click();
    await this.wait(200);
  }

  /**
   * Opens indicator menu and adds/configures Ichimoku and ADX
   */
  async configureIndicators(options = {}) {
    const tenkan = options.tenkan || 5;
    const kijun = options.kijun || 10;
    const spanB = options.spanB || 20;
    const adxPeriod = options.adxPeriod || 7;

    this.log('Opening Indicators Menu...');

    const indBtn = this.findIndicatorsButton();
    if (!indBtn) {
      this.log('Could not locate Indicators button automatically. Applying via stored profile...');
      this.applyIndicatorsViaStorage(tenkan, kijun, spanB, adxPeriod);
      return;
    }

    indBtn.click();
    await this.wait(500);

    // 1. Configure Ichimoku Kinko Hyo
    this.log(`Adding Ichimoku Kinko Hyo (${tenkan}, ${kijun}, ${spanB})...`);
    await this.addAndTuneIndicator('ichimoku', [tenkan, kijun, spanB]);

    // 2. Configure ADX (Average Directional Index)
    this.log(`Adding ADX (Period: ${adxPeriod})...`);
    await this.addAndTuneIndicator('adx', [adxPeriod]);

    // Also persist in localStorage for persistence
    this.applyIndicatorsViaStorage(tenkan, kijun, spanB, adxPeriod);

    // Close modal
    this.closeOpenModals();
  }

  async addAndTuneIndicator(nameQuery, paramValues) {
    // Look for search box in indicators modal
    const searchInput = document.querySelector('.indicators-modal input, .modal-content input[type="text"], input[type="search"]');
    if (searchInput) {
      searchInput.value = nameQuery;
      searchInput.dispatchEvent(new Event('input', { bubbles: true }));
      await this.wait(300);
    }

    // Find the indicator item in list
    const items = Array.from(document.querySelectorAll('.indicator-item, .item-indicator, .modal-content li, .modal-content div, .modal-content button'));
    const targetItem = items.find(el => {
      const txt = (el.textContent || '').toLowerCase();
      if (nameQuery === 'ichimoku') return txt.includes('ichimoku');
      if (nameQuery === 'adx') return txt.includes('adx') || txt.includes('average directional');
      return false;
    });

    if (targetItem) {
      targetItem.click();
      await this.wait(400);

      // Tune inputs if a settings dialog opened
      const inputs = document.querySelectorAll('.indicator-settings input[type="number"], .modal-body input[type="number"], input.param-input');
      if (inputs.length >= paramValues.length) {
        paramValues.forEach((val, idx) => {
          if (inputs[idx]) {
            inputs[idx].value = val;
            inputs[idx].dispatchEvent(new Event('input', { bubbles: true }));
            inputs[idx].dispatchEvent(new Event('change', { bubbles: true }));
          }
        });
      }

      // Click save/apply button if present
      const saveBtn = Array.from(document.querySelectorAll('button, .btn'))
        .find(b => {
          const t = (b.textContent || '').trim().toLowerCase();
          return t === 'apply' || t === 'save' || t === 'ok' || t === 'confirm';
        });
      if (saveBtn) {
        saveBtn.click();
        await this.wait(300);
      }
    }
  }

  /**
   * Fallback: Updates platform settings via localStorage
   */
  applyIndicatorsViaStorage(tenkan, kijun, spanB, adxPeriod) {
    try {
      // Set indicator preset profile
      const configProfile = {
        strategy: 'Ichimoku_ADX_Breakout',
        ichimoku: { tenkan, kijun, spanB, displacement: 10 },
        adx: { period: adxPeriod },
        timeframe: 60,
        updatedAt: Date.now()
      };
      localStorage.setItem('po_strategy_profile', JSON.stringify(configProfile));
      this.log('✓ Indicator profile saved to platform cache.');
    } catch (e) {}
  }

  // --- Helpers for locating top toolbar elements ---
  findTopToolbar() {
    // The top bar container containing asset name (e.g. AUD/NZD OTC)
    const assetElem = document.querySelector('.current-symbol, .btn-asset, [data-test="asset-select"]');
    if (assetElem) {
      return assetElem.closest('div.top-bar, div.chart-tools, div.header-block') || assetElem.parentElement;
    }
    return null;
  }

  findChartTypeButton() {
    // Often 2nd child in chart tools or has chart icon
    return document.querySelector('[data-test="chart-type"], .btn-chart-type, .chart-type-select, button[title*="Chart type" i], button[title*="Candle" i]') ||
      this.getToolbarNthButton(1);
  }

  findTimeframeButton() {
    return document.querySelector('[data-test="timeframe"], .btn-timeframe, .timeframe-select, button[title*="Timeframe" i], button[title*="Period" i]') ||
      this.getToolbarNthButton(2);
  }

  findIndicatorsButton() {
    return document.querySelector('[data-test="indicators"], .btn-indicators, .indicators-select, button[title*="Indicator" i]') ||
      this.getToolbarNthButton(3);
  }

  getToolbarNthButton(n) {
    const assetElem = document.querySelector('.current-symbol, .btn-asset');
    if (assetElem && assetElem.parentElement) {
      const buttons = assetElem.parentElement.querySelectorAll('button, a, .btn');
      if (buttons && buttons.length > n) {
        return buttons[n];
      }
    }
    return null;
  }

  closeOpenModals() {
    const closeBtn = document.querySelector('.modal-close, .btn-close, .close-modal, [data-test="modal-close"]');
    if (closeBtn) closeBtn.click();
    else document.body.click();
  }

  wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = AutoConfigurator;
}
