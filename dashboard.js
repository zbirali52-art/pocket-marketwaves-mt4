/**
 * Standalone Strategy Terminal Script
 * Connects to Pocket Option's live feed, renders Candlesticks with Ichimoku Cloud & ADX,
 * and scans 24/7 OTC markets.
 */

document.addEventListener('DOMContentLoaded', () => {
  // Initialize Strategy, Scanner, Sound
  const sound = new SoundEffects();
  sound.init();

  const scanner = new MarketScanner({
    onlyOtc: true,
    minPayout: 80,
    tenkanPeriod: 5,
    kijunPeriod: 10,
    spanBPeriod: 20,
    displacement: 10,
    adxPeriod: 7
  });

  let activeSymbol = 'AUDNZD_otc';
  scanner.activeSymbol = activeSymbol;

  // DOM Elements
  const chartAssetName = document.getElementById('chart-asset-name');
  const chartPayout = document.getElementById('chart-payout');
  const signalBanner = document.getElementById('signal-banner');
  const signalHeadline = document.getElementById('signal-headline');
  const signalSubtext = document.getElementById('signal-subtext');
  const barCountdown = document.getElementById('bar-countdown');
  const scannerTbody = document.getElementById('scanner-tbody');
  const scannerFilter = document.getElementById('scanner-filter');
  const feedStatusText = document.getElementById('feed-status-text');

  // Diagnostics DOM
  const diagRuleCloud = document.getElementById('diag-rule-cloud');
  const diagRuleColor = document.getElementById('diag-rule-color');
  const diagRuleAdx = document.getElementById('diag-rule-adx');
  const valPrice = document.getElementById('val-price');
  const valCloudUpper = document.getElementById('val-cloud-upper');
  const valCloudLower = document.getElementById('val-cloud-lower');
  const valAdxSpread = document.getElementById('val-adx-spread');

  // Canvases
  const mainCanvas = document.getElementById('main-chart-canvas');
  const adxCanvas = document.getElementById('adx-chart-canvas');
  const mainCtx = mainCanvas.getContext('2d');
  const adxCtx = adxCanvas.getContext('2d');

  let mousePos = { x: -1, y: -1, inMain: false };

  // ==========================================
  // 1. DATA FEED BRIDGE (BroadcastChannel + Fallback)
  // ==========================================
  const feedChannel = new BroadcastChannel('pocket_option_feed');
  let hasReceivedLiveFeed = false;

  feedChannel.onmessage = (event) => {
    if (!event.data) return;
    const { type, symbol, price, time, candles } = event.data;

    if (!hasReceivedLiveFeed) {
      hasReceivedLiveFeed = true;
      feedStatusText.textContent = 'Live Pocket Option Bridge Connected';
    }

    if (type === 'TICK' && symbol && price) {
      scanner.addTick(symbol, price, time);
      if (symbol === activeSymbol) renderCharts();
    } else if (type === 'CANDLES' && symbol && candles) {
      scanner.setCandles(symbol, candles);
      if (symbol === activeSymbol) renderCharts();
    }
  };

  // Seed with realistic demo candles until first live packets arrive
  scanner.generateDemoData();

  // ==========================================
  // 2. CANDLE COUNTDOWN TIMER
  // ==========================================
  setInterval(() => {
    const now = Math.floor(Date.now() / 1000);
    const rem = 60 - (now % 60);
    barCountdown.textContent = `00:${rem < 10 ? '0' + rem : rem}`;
    if (rem <= 5) {
      barCountdown.style.color = '#34d399';
    } else {
      barCountdown.style.color = '#38bdf8';
    }
  }, 1000);

  // ==========================================
  // 3. CANVAS RESIZE & DRAWING
  // ==========================================
  function resizeCanvases() {
    const wrapper = document.getElementById('chart-wrapper');
    const dpr = window.devicePixelRatio || 1;

    const mainWidth = wrapper.clientWidth;
    const mainHeight = wrapper.clientHeight * 0.70;
    mainCanvas.width = mainWidth * dpr;
    mainCanvas.height = mainHeight * dpr;
    mainCtx.scale(dpr, dpr);

    const subContainer = document.querySelector('.subchart-container');
    const adxWidth = subContainer.clientWidth;
    const adxHeight = subContainer.clientHeight;
    adxCanvas.width = adxWidth * dpr;
    adxCanvas.height = adxHeight * dpr;
    adxCtx.scale(dpr, dpr);

    renderCharts();
  }

  window.addEventListener('resize', resizeCanvases);

  // Track mouse for interactive crosshair
  mainCanvas.addEventListener('mousemove', (e) => {
    const rect = mainCanvas.getBoundingClientRect();
    mousePos.x = e.clientX - rect.left;
    mousePos.y = e.clientY - rect.top;
    mousePos.inMain = true;
    renderCharts();
  });

  mainCanvas.addEventListener('mouseleave', () => {
    mousePos.inMain = false;
    renderCharts();
  });

  function renderCharts() {
    const candles = scanner.candleStore.get(activeSymbol);
    if (!candles || candles.length < 15) return;

    renderMainChart(candles);
    renderAdxChart(candles);
    updateDiagnostics(candles);
  }

  function renderMainChart(candles) {
    const w = mainCanvas.width / (window.devicePixelRatio || 1);
    const h = mainCanvas.height / (window.devicePixelRatio || 1);
    mainCtx.clearRect(0, 0, w, h);

    // Compute Ichimoku
    const ichi = Indicators.calculateIchimoku(candles, {
      tenkanPeriod: scanner.options.tenkanPeriod,
      kijunPeriod: scanner.options.kijunPeriod,
      spanBPeriod: scanner.options.spanBPeriod,
      displacement: scanner.options.displacement
    });

    const displayCount = Math.min(candles.length, 45);
    const startIndex = candles.length - displayCount;
    const visibleCandles = candles.slice(startIndex);

    // Calculate Min & Max Price for scaling
    let minPrice = Infinity;
    let maxPrice = -Infinity;

    visibleCandles.forEach((c, idx) => {
      const absIdx = startIndex + idx;
      if (c.low < minPrice) minPrice = c.low;
      if (c.high > maxPrice) maxPrice = c.high;

      const cloud = ichi.history.cloud[absIdx];
      if (cloud) {
        if (cloud.upper > maxPrice) maxPrice = cloud.upper;
        if (cloud.lower < minPrice) minPrice = cloud.lower;
      }
    });

    const padding = (maxPrice - minPrice) * 0.1 || 0.0005;
    minPrice -= padding;
    maxPrice += padding;

    const chartRightPadding = 60;
    const chartWidth = w - chartRightPadding;
    const candleWidth = (chartWidth / displayCount) * 0.65;
    const stepX = chartWidth / displayCount;

    function getY(price) {
      return h - ((price - minPrice) / (maxPrice - minPrice)) * (h - 20) - 10;
    }

    // 1. Draw Grid Lines
    mainCtx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    mainCtx.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      const y = (h / 5) * i + 10;
      mainCtx.beginPath();
      mainCtx.moveTo(0, y);
      mainCtx.lineTo(chartWidth, y);
      mainCtx.stroke();
    }

    // 2. Draw Ichimoku Cloud Area (Fill between Span A and Span B)
    mainCtx.beginPath();
    let firstX = null;
    for (let i = 0; i < displayCount; i++) {
      const absIdx = startIndex + i;
      const cloud = ichi.history.cloud[absIdx];
      if (cloud && cloud.spanA !== null && cloud.spanB !== null) {
        const x = i * stepX + stepX / 2;
        const yA = getY(cloud.spanA);
        if (firstX === null) {
          firstX = x;
          mainCtx.moveTo(x, yA);
        } else {
          mainCtx.lineTo(x, yA);
        }
      }
    }
    // Return path along Span B
    for (let i = displayCount - 1; i >= 0; i--) {
      const absIdx = startIndex + i;
      const cloud = ichi.history.cloud[absIdx];
      if (cloud && cloud.spanB !== null) {
        const x = i * stepX + stepX / 2;
        const yB = getY(cloud.spanB);
        mainCtx.lineTo(x, yB);
      }
    }
    mainCtx.closePath();

    const lastCloud = ichi.cloud;
    if (lastCloud && lastCloud.isBullish) {
      mainCtx.fillStyle = 'rgba(34, 211, 238, 0.18)'; // Turquoise Bullish Cloud
    } else {
      mainCtx.fillStyle = 'rgba(251, 191, 36, 0.18)'; // Yellow Bearish Cloud
    }
    mainCtx.fill();

    // 3. Draw Span A (Turquoise) and Span B (Yellow) lines
    // Span A
    mainCtx.beginPath();
    mainCtx.strokeStyle = '#22d3ee';
    mainCtx.lineWidth = 2;
    for (let i = 0; i < displayCount; i++) {
      const absIdx = startIndex + i;
      const cloud = ichi.history.cloud[absIdx];
      if (cloud && cloud.spanA !== null) {
        const x = i * stepX + stepX / 2;
        const yA = getY(cloud.spanA);
        if (i === 0) mainCtx.moveTo(x, yA);
        else mainCtx.lineTo(x, yA);
      }
    }
    mainCtx.stroke();

    // Span B
    mainCtx.beginPath();
    mainCtx.strokeStyle = '#fbbf24';
    mainCtx.lineWidth = 2;
    for (let i = 0; i < displayCount; i++) {
      const absIdx = startIndex + i;
      const cloud = ichi.history.cloud[absIdx];
      if (cloud && cloud.spanB !== null) {
        const x = i * stepX + stepX / 2;
        const yB = getY(cloud.spanB);
        if (i === 0) mainCtx.moveTo(x, yB);
        else mainCtx.lineTo(x, yB);
      }
    }
    mainCtx.stroke();

    // 4. Draw Japanese Candlesticks
    visibleCandles.forEach((c, idx) => {
      const x = idx * stepX + stepX / 2;
      const yOpen = getY(c.open);
      const yClose = getY(c.close);
      const yHigh = getY(c.high);
      const yLow = getY(c.low);

      const isUp = c.close >= c.open;
      const candleColor = isUp ? '#34d399' : '#f87171'; // Emerald vs Crimson

      // Wick
      mainCtx.strokeStyle = candleColor;
      mainCtx.lineWidth = 1.5;
      mainCtx.beginPath();
      mainCtx.moveTo(x, yHigh);
      mainCtx.lineTo(x, yLow);
      mainCtx.stroke();

      // Body
      mainCtx.fillStyle = candleColor;
      const bodyTop = Math.min(yOpen, yClose);
      const bodyHeight = Math.max(Math.abs(yClose - yOpen), 2);
      mainCtx.fillRect(x - candleWidth / 2, bodyTop, candleWidth, bodyHeight);
    });

    // 5. Price Scale (Right Axis)
    mainCtx.fillStyle = '#64748b';
    mainCtx.font = '10px monospace';
    mainCtx.textAlign = 'left';
    for (let i = 0; i <= 5; i++) {
      const p = minPrice + ((maxPrice - minPrice) / 5) * i;
      const y = getY(p);
      mainCtx.fillText(p.toFixed(5), chartWidth + 6, y + 3);
    }

    // 6. Current Price Line & Tag
    const lastClose = candles[candles.length - 1].close;
    const yCur = getY(lastClose);
    mainCtx.strokeStyle = '#38bdf8';
    mainCtx.setLineDash([4, 4]);
    mainCtx.beginPath();
    mainCtx.moveTo(0, yCur);
    mainCtx.lineTo(chartWidth, yCur);
    mainCtx.stroke();
    mainCtx.setLineDash([]);

    // Price tag
    mainCtx.fillStyle = '#0284c7';
    mainCtx.fillRect(chartWidth + 2, yCur - 9, 56, 18);
    mainCtx.fillStyle = '#ffffff';
    mainCtx.font = 'bold 10px monospace';
    mainCtx.fillText(lastClose.toFixed(5), chartWidth + 5, yCur + 4);

    // 7. Interactive Crosshair
    if (mousePos.inMain && mousePos.x < chartWidth) {
      mainCtx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      mainCtx.lineWidth = 1;
      mainCtx.setLineDash([3, 3]);

      // Vertical line
      mainCtx.beginPath();
      mainCtx.moveTo(mousePos.x, 0);
      mainCtx.lineTo(mousePos.x, h);
      mainCtx.stroke();

      // Horizontal line
      mainCtx.beginPath();
      mainCtx.moveTo(0, mousePos.y);
      mainCtx.lineTo(chartWidth, mousePos.y);
      mainCtx.stroke();
      mainCtx.setLineDash([]);
    }
  }

  function renderAdxChart(candles) {
    const w = adxCanvas.width / (window.devicePixelRatio || 1);
    const h = adxCanvas.height / (window.devicePixelRatio || 1);
    adxCtx.clearRect(0, 0, w, h);

    const adxData = Indicators.calculateADX(candles, { period: scanner.options.adxPeriod });
    if (!adxData || !adxData.history) return;

    const displayCount = Math.min(candles.length, 45);
    const startIndex = candles.length - displayCount;
    const chartWidth = w - 60;
    const stepX = chartWidth / displayCount;

    // ADX scale typically 0 to 60
    const maxVal = 60;
    const minVal = 0;

    function getY(val) {
      return h - (val / maxVal) * (h - 16) - 8;
    }

    // Reference Level 25
    adxCtx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    adxCtx.setLineDash([4, 4]);
    adxCtx.beginPath();
    adxCtx.moveTo(0, getY(25));
    adxCtx.lineTo(chartWidth, getY(25));
    adxCtx.stroke();
    adxCtx.setLineDash([]);

    // Draw +DI (Green Line)
    adxCtx.strokeStyle = '#34d399';
    adxCtx.lineWidth = 2;
    adxCtx.beginPath();
    for (let i = 0; i < displayCount; i++) {
      const absIdx = startIndex + i;
      const val = adxData.history.plusDI[absIdx];
      if (val !== null) {
        const x = i * stepX + stepX / 2;
        const y = getY(val);
        if (i === 0) adxCtx.moveTo(x, y);
        else adxCtx.lineTo(x, y);
      }
    }
    adxCtx.stroke();

    // Draw -DI (Red Line)
    adxCtx.strokeStyle = '#f87171';
    adxCtx.lineWidth = 2;
    adxCtx.beginPath();
    for (let i = 0; i < displayCount; i++) {
      const absIdx = startIndex + i;
      const val = adxData.history.minusDI[absIdx];
      if (val !== null) {
        const x = i * stepX + stepX / 2;
        const y = getY(val);
        if (i === 0) adxCtx.moveTo(x, y);
        else adxCtx.lineTo(x, y);
      }
    }
    adxCtx.stroke();

    // Value Labels on Right
    adxCtx.font = '10px monospace';
    if (adxData.plusDI !== null) {
      adxCtx.fillStyle = '#34d399';
      adxCtx.fillText(`+DI: ${adxData.plusDI}`, chartWidth + 6, getY(adxData.plusDI));
    }
    if (adxData.minusDI !== null) {
      adxCtx.fillStyle = '#f87171';
      adxCtx.fillText(`-DI: ${adxData.minusDI}`, chartWidth + 6, getY(adxData.minusDI) + 12);
    }
  }

  function updateDiagnostics(candles) {
    const res = StrategyEngine.evaluate(candles, scanner.options);
    if (!res || !res.metrics) return;

    valPrice.textContent = res.metrics.price.toFixed(5);
    valCloudUpper.textContent = res.metrics.cloud.upper.toFixed(5);
    valCloudLower.textContent = res.metrics.cloud.lower.toFixed(5);
    valAdxSpread.innerHTML = `<span style="color:#34d399;">${res.metrics.adx.plusDI}</span> / <span style="color:#f87171;">${res.metrics.adx.minusDI}</span>`;

    // Rule 1: Cloud
    if (res.position === 'INSIDE_CLOUD') {
      diagRuleCloud.innerHTML = `<span class="badge-state state-warn">⚠️ INSIDE CLOUD (STOP)</span>`;
    } else if (res.position === 'ABOVE_CLOUD') {
      diagRuleCloud.innerHTML = `<span class="badge-state state-pass">✓ Above Cloud</span>`;
    } else {
      diagRuleCloud.innerHTML = `<span class="badge-state state-fail">✓ Below Cloud</span>`;
    }

    // Rule 2: Color
    if (res.metrics.cloud.isBullish) {
      diagRuleColor.innerHTML = `<span class="badge-state state-pass">Turquoise (Span A > B)</span>`;
    } else if (res.metrics.cloud.isBearish) {
      diagRuleColor.innerHTML = `<span class="badge-state state-warn">Yellow (Span B > A)</span>`;
    }

    // Rule 3: ADX
    if (res.metrics.adx.plusDI > res.metrics.adx.minusDI) {
      diagRuleAdx.innerHTML = `<span class="badge-state state-pass">+DI (${res.metrics.adx.plusDI}) > -DI (${res.metrics.adx.minusDI})</span>`;
    } else {
      diagRuleAdx.innerHTML = `<span class="badge-state state-fail">-DI (${res.metrics.adx.minusDI}) > +DI (${res.metrics.adx.plusDI})</span>`;
    }

    // Banner
    signalBanner.className = `signal-banner signal-${res.signal}`;
    if (res.signal === 'CALL') {
      signalHeadline.textContent = '🟢 STRONG CALL (ENTER BUY 1M)';
      signalSubtext.textContent = res.reason;
    } else if (res.signal === 'PUT') {
      signalHeadline.textContent = '🔴 STRONG PUT (ENTER SELL 1M)';
      signalSubtext.textContent = res.reason;
    } else if (res.signal === 'IN_CLOUD') {
      signalHeadline.textContent = '⚠️ INSIDE CLOUD — DO NOT TRADE';
      signalSubtext.textContent = res.reason;
    } else if (res.signal === 'AWAITING_ADX') {
      signalHeadline.textContent = '⏳ WAITING FOR ADX CONFIRMATION';
      signalSubtext.textContent = res.reason;
    } else if (res.signal === 'AWAITING_CLOUD') {
      signalHeadline.textContent = '⏳ WAITING FOR CLOUD ALIGNMENT';
      signalSubtext.textContent = res.reason;
    } else {
      signalHeadline.textContent = '⚪ MONITORING MARKET';
      signalSubtext.textContent = res.reason;
    }
  }

  // ==========================================
  // 4. SCANNER TABLE RENDERING
  // ==========================================
  function renderScannerTable() {
    const search = (scannerFilter.value || '').toLowerCase();
    const results = scanner.getFilteredResults().filter(r => {
      if (!search) return true;
      return r.symbol.toLowerCase().includes(search) || r.name.toLowerCase().includes(search);
    });

    scannerTbody.innerHTML = results.map(r => {
      let pillClass = 'pill-WAIT';
      if (r.signal === 'CALL') pillClass = 'pill-CALL';
      else if (r.signal === 'PUT') pillClass = 'pill-PUT';
      else if (r.signal === 'IN_CLOUD') pillClass = 'pill-IN_CLOUD';

      const isSelected = r.symbol === activeSymbol ? 'selected' : '';
      const cloudStatus = r.position === 'ABOVE_CLOUD' ? '🟢 Above' : (r.position === 'BELOW_CLOUD' ? '🔴 Below' : '⚠️ Inside');

      return `
        <tr class="${isSelected}" data-symbol="${r.symbol}">
          <td><strong>${r.name}</strong></td>
          <td><span style="color:#34d399; font-weight:700;">${r.payout}%</span></td>
          <td><span class="badge-state ${pillClass}">${r.signal}</span></td>
          <td>${cloudStatus}</td>
        </tr>
      `;
    }).join('');

    scannerTbody.querySelectorAll('tr').forEach(row => {
      row.addEventListener('click', () => {
        const sym = row.dataset.symbol;
        selectAsset(sym);
      });
    });
  }

  function selectAsset(sym) {
    activeSymbol = sym;
    scanner.activeSymbol = sym;
    const asset = scanner.assets.find(a => a.symbol === sym);
    if (asset) {
      chartAssetName.textContent = asset.name;
      chartPayout.textContent = `${asset.payout}% Payout`;
    }
    renderScannerTable();
    renderCharts();
  }

  scannerFilter.addEventListener('input', renderScannerTable);

  // Category Pills
  document.querySelectorAll('.cat-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('.cat-pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      const cat = pill.dataset.cat;
      scanner.options.otcCategory = cat;
      renderScannerTable();
    });
  });

  // Trade on Pocket Option Button
  document.getElementById('btn-goto-po').addEventListener('click', () => {
    window.open('https://pocketoption.com/en/cabinet/demo-quick-high-low', '_blank');
  });

  // Audio Alerts on Signals
  scanner.onSignalTrigger = (result) => {
    const chkAudio = document.getElementById('chk-audio');
    const chkSpeech = document.getElementById('chk-speech');

    if (chkAudio && chkAudio.checked) {
      if (result.signal === 'CALL') sound.playCallAlert();
      else if (result.signal === 'PUT') sound.playPutAlert();
    }

    if (chkSpeech && chkSpeech.checked) {
      sound.announceSignal(result.signal, result.name);
    }
  };

  scanner.onResultUpdate = () => {
    renderScannerTable();
    if (scanner.activeSymbol === activeSymbol) {
      renderCharts();
    }
  };

  // Initial layout & render
  setTimeout(() => {
    resizeCanvases();
    renderScannerTable();
    selectAsset(activeSymbol);
  }, 100);
});
