// ==UserScript==
// @name         Pocket Option Strategy Scanner (Ichimoku + ADX OTC)
// @namespace    https://pocketoption.com/
// @version      1.0.0
// @description  Scans 24/7 OTC markets on Pocket Option for Stanley's Ichimoku Cloud (5, 10, 20) + ADX (7) breakout strategy with Golden Rule chop filter.
// @author       Antigravity
// @match        https://*.pocketoption.com/*
// @match        https://pocketoption.com/*
// @match        https://*.po.trade/*
// @match        https://po.trade/*
// @match        https://*.po2.cash/*
// @match        https://po2.cash/*
// @match        https://*.po3.cash/*
// @match        https://*.po4.cash/*
// @match        https://*.pocket-option.com/*
// @grant        none
// @run-at       document-start
// ==/UserScript==

(function() {
  'use strict';

  console.log('[PO Strategy Scanner Userscript] Initializing on Pocket Option...');

  // ==========================================
  // 1. STYLES
  // ==========================================
  const styles = `
    #po-scanner-hud {
      position: fixed;
      top: 75px;
      right: 25px;
      width: 360px;
      max-width: 95vw;
      background: rgba(15, 20, 31, 0.95);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      border: 1px solid rgba(56, 189, 248, 0.2);
      border-radius: 14px;
      box-shadow: 0 16px 36px rgba(0, 0, 0, 0.7), 0 0 25px rgba(56, 189, 248, 0.12);
      color: #e2e8f0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      font-size: 13px;
      z-index: 9999999;
      user-select: none;
      transition: box-shadow 0.2s ease, width 0.3s ease;
      overflow: hidden;
    }
    #po-scanner-hud.scanner-expanded { width: 720px; }
    #po-scanner-hud * { box-sizing: border-box; }
    .po-hud-header {
      display: flex; align-items: center; justify-content: space-between;
      padding: 10px 14px; background: rgba(255, 255, 255, 0.04);
      border-bottom: 1px solid rgba(255, 255, 255, 0.08); cursor: grab;
    }
    .po-hud-header:active { cursor: grabbing; }
    .po-hud-title {
      display: flex; align-items: center; gap: 8px; font-weight: 700;
      font-size: 13px; color: #38bdf8; letter-spacing: 0.5px;
    }
    .po-hud-actions { display: flex; align-items: center; gap: 6px; }
    .po-btn-icon {
      background: transparent; border: none; color: #94a3b8; cursor: pointer;
      padding: 4px 6px; border-radius: 6px; font-size: 12px; transition: all 0.15s ease;
    }
    .po-btn-icon:hover { background: rgba(255, 255, 255, 0.1); color: #fff; }
    .po-hud-tabs {
      display: flex; background: rgba(10, 13, 20, 0.7);
      border-bottom: 1px solid rgba(255, 255, 255, 0.06); padding: 4px;
    }
    .po-tab-btn {
      flex: 1; padding: 6px 10px; background: transparent; border: none; color: #94a3b8;
      font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;
      border-radius: 6px; cursor: pointer; transition: all 0.2s ease;
    }
    .po-tab-btn.active { background: rgba(56, 189, 248, 0.18); color: #38bdf8; }
    .po-tab-content { padding: 12px 14px; max-height: 540px; overflow-y: auto; }
    .po-active-asset-row { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
    .po-asset-badge-group { display: flex; align-items: center; gap: 6px; }
    .po-asset-badge { font-size: 15px; font-weight: 700; color: #f8fafc; }
    .po-tag-otc {
      background: rgba(168, 85, 247, 0.2); color: #c084fc; border: 1px solid rgba(168, 85, 247, 0.4);
      padding: 1px 6px; border-radius: 4px; font-size: 10px; font-weight: 700;
    }
    .po-payout-badge {
      background: rgba(16, 185, 129, 0.2); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.4);
      padding: 2px 8px; border-radius: 20px; font-weight: 700; font-size: 12px;
    }
    .po-signal-box {
      padding: 12px; border-radius: 10px; text-align: center; margin-bottom: 12px;
      transition: all 0.3s ease;
    }
    .po-signal-box.signal-CALL {
      background: linear-gradient(135deg, rgba(16, 185, 129, 0.25) 0%, rgba(5, 150, 105, 0.1) 100%);
      border: 1px solid #10b981; box-shadow: 0 0 20px rgba(16, 185, 129, 0.3);
    }
    .po-signal-box.signal-PUT {
      background: linear-gradient(135deg, rgba(239, 68, 68, 0.25) 0%, rgba(185, 28, 28, 0.1) 100%);
      border: 1px solid #ef4444; box-shadow: 0 0 20px rgba(239, 68, 68, 0.3);
    }
    .po-signal-box.signal-IN_CLOUD {
      background: linear-gradient(135deg, rgba(245, 158, 11, 0.2) 0%, rgba(180, 83, 9, 0.1) 100%);
      border: 1px solid #f59e0b;
    }
    .po-signal-box.signal-AWAITING_ADX,
    .po-signal-box.signal-AWAITING_CLOUD,
    .po-signal-box.signal-NEUTRAL {
      background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.1);
    }
    .po-signal-headline { font-size: 16px; font-weight: 800; letter-spacing: 0.8px; margin-bottom: 4px; }
    .signal-CALL .po-signal-headline { color: #34d399; }
    .signal-PUT .po-signal-headline { color: #f87171; }
    .signal-IN_CLOUD .po-signal-headline { color: #fbbf24; }
    .signal-AWAITING_ADX .po-signal-headline,
    .signal-AWAITING_CLOUD .po-signal-headline,
    .signal-NEUTRAL .po-signal-headline { color: #cbd5e1; }
    .po-signal-desc { font-size: 11px; color: #94a3b8; line-height: 1.4; }
    .po-timer-row {
      display: flex; align-items: center; justify-content: space-between;
      background: rgba(255, 255, 255, 0.03); padding: 6px 10px; border-radius: 8px;
      margin-bottom: 12px; border: 1px solid rgba(255, 255, 255, 0.06);
    }
    .po-timer-label { font-size: 11px; color: #94a3b8; }
    .po-timer-val { font-family: monospace; font-weight: 700; font-size: 13px; color: #38bdf8; }
    .po-rules-card {
      background: rgba(0, 0, 0, 0.3); border-radius: 10px; padding: 10px;
      margin-bottom: 12px; border: 1px solid rgba(255, 255, 255, 0.05);
    }
    .po-rule-item {
      display: flex; align-items: center; justify-content: space-between;
      padding: 5px 0; border-bottom: 1px solid rgba(255, 255, 255, 0.04); font-size: 11px;
    }
    .po-rule-item:last-child { border-bottom: none; }
    .po-rule-label { color: #94a3b8; }
    .po-rule-val { font-weight: 600; }
    .po-val-green { color: #34d399; }
    .po-val-red { color: #f87171; }
    .po-val-yellow { color: #fbbf24; }
    .po-val-cyan { color: #38bdf8; }
    .po-scanner-toolbar { display: flex; flex-direction: column; gap: 8px; margin-bottom: 10px; }
    .po-filter-pills { display: flex; gap: 5px; overflow-x: auto; padding-bottom: 4px; }
    .po-pill-btn {
      background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.1);
      color: #94a3b8; padding: 3px 8px; border-radius: 12px; font-size: 10px;
      font-weight: 600; cursor: pointer; white-space: nowrap;
    }
    .po-pill-btn.active { background: rgba(168, 85, 247, 0.25); border-color: #a855f7; color: #c084fc; }
    .po-search-row { display: flex; align-items: center; gap: 8px; }
    .po-search-input {
      background: rgba(0, 0, 0, 0.3); border: 1px solid rgba(255, 255, 255, 0.1);
      padding: 5px 8px; border-radius: 6px; color: #fff; font-size: 11px; flex: 1;
    }
    .po-btn-scan {
      background: #0284c7; color: #fff; border: none; padding: 6px 12px;
      border-radius: 6px; font-size: 11px; font-weight: 600; cursor: pointer;
    }
    .po-scanner-table { width: 100%; border-collapse: collapse; font-size: 11px; }
    .po-scanner-table th {
      text-align: left; padding: 6px 8px; color: #64748b; border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }
    .po-scanner-table td { padding: 7px 8px; border-bottom: 1px solid rgba(255, 255, 255, 0.04); }
    .po-badge-pill { padding: 2px 6px; border-radius: 4px; font-weight: 700; font-size: 10px; display: inline-block; }
    .pill-CALL { background: rgba(16, 185, 129, 0.2); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.4); }
    .pill-PUT { background: rgba(239, 68, 68, 0.2); color: #f87171; border: 1px solid rgba(239, 68, 68, 0.4); }
    .pill-IN_CLOUD { background: rgba(245, 158, 11, 0.15); color: #fbbf24; border: 1px solid rgba(245, 158, 11, 0.3); }
    .pill-WAIT { background: rgba(255, 255, 255, 0.05); color: #94a3b8; }
    .po-btn-select-pair {
      background: rgba(56, 189, 248, 0.15); border: 1px solid rgba(56, 189, 248, 0.3);
      color: #38bdf8; padding: 3px 8px; border-radius: 4px; font-size: 10px; font-weight: 600; cursor: pointer;
    }
    .po-setting-group { margin-bottom: 12px; }
    .po-setting-label { display: flex; justify-content: space-between; margin-bottom: 4px; font-size: 11px; color: #94a3b8; }
    .po-input-number {
      background: rgba(0, 0, 0, 0.3); border: 1px solid rgba(255, 255, 255, 0.1);
      padding: 4px 8px; border-radius: 6px; color: #fff; font-size: 11px; width: 60px;
    }
  `;

  const styleTag = document.createElement('style');
  styleTag.textContent = styles;
  (document.head || document.documentElement).appendChild(styleTag);

  // ==========================================
  // 2. INDICATORS & STRATEGY CALCULATIONS
  // ==========================================
  class Indicators {
    static calculateIchimoku(candles, options = {}) {
      const tenkanPeriod = options.tenkanPeriod || 5;
      const kijunPeriod = options.kijunPeriod || 10;
      const spanBPeriod = options.spanBPeriod || 20;
      const displacement = options.displacement !== undefined ? options.displacement : 10;

      const n = candles.length;
      const tenkan = new Array(n).fill(null);
      const kijun = new Array(n).fill(null);
      const spanA = new Array(n).fill(null);
      const spanB = new Array(n).fill(null);

      function getMidpoint(idx, period) {
        if (idx < period - 1) return null;
        let highest = -Infinity, lowest = Infinity;
        for (let i = idx - period + 1; i <= idx; i++) {
          if (candles[i].high > highest) highest = candles[i].high;
          if (candles[i].low < lowest) lowest = candles[i].low;
        }
        return (highest + lowest) / 2;
      }

      for (let i = 0; i < n; i++) {
        tenkan[i] = getMidpoint(i, tenkanPeriod);
        kijun[i] = getMidpoint(i, kijunPeriod);
        if (tenkan[i] !== null && kijun[i] !== null) spanA[i] = (tenkan[i] + kijun[i]) / 2;
        spanB[i] = getMidpoint(i, spanBPeriod);
      }

      const currentCloud = new Array(n).fill(null);
      for (let i = 0; i < n; i++) {
        const sourceIdx = displacement > 0 ? i - displacement : i;
        if (sourceIdx >= 0 && spanA[sourceIdx] !== null && spanB[sourceIdx] !== null) {
          const a = spanA[sourceIdx];
          const b = spanB[sourceIdx];
          const upper = Math.max(a, b);
          const lower = Math.min(a, b);
          currentCloud[i] = {
            spanA: a, spanB: b, upper, lower,
            isBullish: a > b, isBearish: a < b,
            color: a > b ? 'turquoise' : (a < b ? 'yellow' : 'neutral')
          };
        }
      }

      const lastIdx = n - 1;
      return {
        tenkan: tenkan[lastIdx],
        kijun: kijun[lastIdx],
        spanA: spanA[lastIdx],
        spanB: spanB[lastIdx],
        cloud: currentCloud[lastIdx],
        history: { tenkan, kijun, spanA, spanB, cloud: currentCloud }
      };
    }

    static calculateADX(candles, options = {}) {
      const period = options.period || 7;
      const n = candles.length;
      if (n < period + 2) return { plusDI: null, minusDI: null, isBullish: false, isBearish: false };

      const tr = new Array(n).fill(0);
      const plusDM = new Array(n).fill(0);
      const minusDM = new Array(n).fill(0);

      for (let i = 1; i < n; i++) {
        const cur = candles[i], prev = candles[i - 1];
        tr[i] = Math.max(cur.high - cur.low, Math.abs(cur.high - prev.close), Math.abs(cur.low - prev.close));
        const up = cur.high - prev.high, down = prev.low - cur.low;
        plusDM[i] = (up > down && up > 0) ? up : 0;
        minusDM[i] = (down > up && down > 0) ? down : 0;
      }

      const smoothedTR = new Array(n).fill(0);
      const smoothedPlusDM = new Array(n).fill(0);
      const smoothedMinusDM = new Array(n).fill(0);

      let sumTR = 0, sumPlus = 0, sumMinus = 0;
      for (let i = 1; i <= period; i++) {
        sumTR += tr[i]; sumPlus += plusDM[i]; sumMinus += minusDM[i];
      }
      smoothedTR[period] = sumTR; smoothedPlusDM[period] = sumPlus; smoothedMinusDM[period] = sumMinus;

      for (let i = period + 1; i < n; i++) {
        smoothedTR[i] = smoothedTR[i - 1] - (smoothedTR[i - 1] / period) + tr[i];
        smoothedPlusDM[i] = smoothedPlusDM[i - 1] - (smoothedPlusDM[i - 1] / period) + plusDM[i];
        smoothedMinusDM[i] = smoothedMinusDM[i - 1] - (smoothedMinusDM[i - 1] / period) + minusDM[i];
      }

      const plusDI = new Array(n).fill(null);
      const minusDI = new Array(n).fill(null);
      for (let i = period; i < n; i++) {
        const trVal = smoothedTR[i] || 0.00001;
        plusDI[i] = (smoothedPlusDM[i] / trVal) * 100;
        minusDI[i] = (smoothedMinusDM[i] / trVal) * 100;
      }

      const lastIdx = n - 1;
      const curPlus = plusDI[lastIdx];
      const curMinus = minusDI[lastIdx];

      return {
        plusDI: curPlus !== null ? Number(curPlus.toFixed(2)) : null,
        minusDI: curMinus !== null ? Number(curMinus.toFixed(2)) : null,
        isBullish: curPlus !== null && curMinus !== null && curPlus > curMinus,
        isBearish: curPlus !== null && curMinus !== null && curMinus > curPlus
      };
    }
  }

  class StrategyEngine {
    static evaluate(candles, options = {}) {
      const config = {
        tenkanPeriod: options.tenkanPeriod || 5,
        kijunPeriod: options.kijunPeriod || 10,
        spanBPeriod: options.spanBPeriod || 20,
        displacement: options.displacement !== undefined ? options.displacement : 10,
        adxPeriod: options.adxPeriod || 7,
        ...options
      };

      if (!candles || candles.length < config.spanBPeriod + config.displacement + 2) {
        return { status: 'WAIT', signal: 'WAIT', reason: 'Awaiting candles' };
      }

      const ichimoku = Indicators.calculateIchimoku(candles, config);
      const adx = Indicators.calculateADX(candles, { period: config.adxPeriod });
      const lastCandle = candles[candles.length - 1];
      const price = lastCandle.close;
      const cloud = ichimoku.cloud;

      if (!cloud || adx.plusDI === null || adx.minusDI === null) {
        return { status: 'INITIALIZING', signal: 'WAIT', reason: 'Indicators initializing' };
      }

      const { upper, lower, isBullish: cloudBullish, isBearish: cloudBearish } = cloud;
      const { plusDI, minusDI } = adx;

      let position = 'OUTSIDE';
      if (price >= lower && price <= upper) position = 'INSIDE_CLOUD';
      else if (price > upper) position = 'ABOVE_CLOUD';
      else if (price < lower) position = 'BELOW_CLOUD';

      // Golden Rule #1: Inside Cloud = NO TRADE
      if (position === 'INSIDE_CLOUD') {
        return {
          status: 'READY', signal: 'IN_CLOUD', action: 'DO_NOT_TRADE', position,
          reason: 'Golden Rule: Price is inside the cloud. Chop zone — do not trade.',
          metrics: { price, cloud, adx }
        };
      }

      // Rule #2: CALL
      if (position === 'ABOVE_CLOUD') {
        if (cloudBullish && plusDI > minusDI) {
          return {
            status: 'READY', signal: 'CALL', action: 'BUY', position,
            reason: `Bullish Breakout: Price > Cloud, turquoise cloud, and +DI (${plusDI}) > -DI (${minusDI}).`,
            metrics: { price, cloud, adx }
          };
        } else if (!cloudBullish) {
          return { status: 'READY', signal: 'AWAITING_CLOUD', action: 'HOLD', position, reason: 'Price > Cloud, waiting for bullish cloud', metrics: { price, cloud, adx } };
        } else {
          return { status: 'READY', signal: 'AWAITING_ADX', action: 'HOLD', position, reason: `Price > Cloud, waiting for +DI > -DI`, metrics: { price, cloud, adx } };
        }
      }

      // Rule #3: PUT
      if (position === 'BELOW_CLOUD') {
        if (cloudBearish && minusDI > plusDI) {
          return {
            status: 'READY', signal: 'PUT', action: 'SELL', position,
            reason: `Bearish Breakout: Price < Cloud, yellow cloud, and -DI (${minusDI}) > +DI (${plusDI}).`,
            metrics: { price, cloud, adx }
          };
        } else if (!cloudBearish) {
          return { status: 'READY', signal: 'AWAITING_CLOUD', action: 'HOLD', position, reason: 'Price < Cloud, waiting for bearish cloud', metrics: { price, cloud, adx } };
        } else {
          return { status: 'READY', signal: 'AWAITING_ADX', action: 'HOLD', position, reason: `Price < Cloud, waiting for -DI > +DI`, metrics: { price, cloud, adx } };
        }
      }

      return { status: 'READY', signal: 'NEUTRAL', action: 'HOLD', position, reason: 'Market consolidation', metrics: { price, cloud, adx } };
    }
  }

  // ==========================================
  // 3. SOUND SYNTHESIS
  // ==========================================
  class SoundEffects {
    constructor() { this.audioCtx = null; this.enabled = true; this.speechEnabled = true; }
    init() {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext && !this.audioCtx) this.audioCtx = new AudioContext();
    }
    playTone(freqs, type = 'sine') {
      if (!this.enabled) return;
      this.init();
      if (!this.audioCtx) return;
      if (this.audioCtx.state === 'suspended') this.audioCtx.resume();
      const ctx = this.audioCtx, now = ctx.currentTime;
      freqs.forEach((f, i) => {
        const osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = type; osc.frequency.setValueAtTime(f, now + i * 0.08);
        gain.gain.setValueAtTime(0.001, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.2, now + i * 0.08 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.08 + 0.35);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(now + i * 0.08); osc.stop(now + i * 0.08 + 0.4);
      });
    }
    speak(text) {
      if (!this.speechEnabled || !window.speechSynthesis) return;
      try {
        const u = new SpeechSynthesisUtterance(text);
        u.rate = 1.05;
        window.speechSynthesis.speak(u);
      } catch (e) {}
    }
    announceSignal(signal, assetName) {
      const name = assetName.replace('_otc', ' OTC');
      if (signal === 'CALL') {
        this.playTone([523.25, 659.25, 783.99, 1046.50]);
        this.speak(`Call on ${name}`);
      } else if (signal === 'PUT') {
        this.playTone([880, 783.99, 659.25, 523.25], 'triangle');
        this.speak(`Put on ${name}`);
      }
    }
  }

  // ==========================================
  // 4. MARKET SCANNER & ASSET STORE
  // ==========================================
  const OTC_ASSETS = [
    { symbol: 'EURUSD_otc', name: 'EUR/USD (OTC)', category: 'forex', isOtc: true, payout: 92 },
    { symbol: 'GBPUSD_otc', name: 'GBP/USD (OTC)', category: 'forex', isOtc: true, payout: 92 },
    { symbol: 'USDJPY_otc', name: 'USD/JPY (OTC)', category: 'forex', isOtc: true, payout: 91 },
    { symbol: 'AUDUSD_otc', name: 'AUD/USD (OTC)', category: 'forex', isOtc: true, payout: 90 },
    { symbol: 'USDCAD_otc', name: 'USD/CAD (OTC)', category: 'forex', isOtc: true, payout: 89 },
    { symbol: 'USDCHF_otc', name: 'USD/CHF (OTC)', category: 'forex', isOtc: true, payout: 88 },
    { symbol: 'NZDUSD_otc', name: 'NZD/USD (OTC)', category: 'forex', isOtc: true, payout: 88 },
    { symbol: 'EURJPY_otc', name: 'EUR/JPY (OTC)', category: 'forex', isOtc: true, payout: 90 },
    { symbol: 'GBPJPY_otc', name: 'GBP/JPY (OTC)', category: 'forex', isOtc: true, payout: 91 },
    { symbol: 'AUDCAD_otc', name: 'AUD/CAD (OTC)', category: 'forex', isOtc: true, payout: 89 },
    { symbol: 'EURGBP_otc', name: 'EUR/GBP (OTC)', category: 'forex', isOtc: true, payout: 88 },
    { symbol: 'USDINR_otc', name: 'USD/INR (OTC)', category: 'forex', isOtc: true, payout: 92 },
    { symbol: 'USDBRL_otc', name: 'USD/BRL (OTC)', category: 'forex', isOtc: true, payout: 92 },
    { symbol: 'USDTRY_otc', name: 'USD/TRY (OTC)', category: 'forex', isOtc: true, payout: 90 },
    { symbol: 'XAUUSD_otc', name: 'Gold (OTC)', category: 'commodities', isOtc: true, payout: 92 },
    { symbol: 'XAGUSD_otc', name: 'Silver (OTC)', category: 'commodities', isOtc: true, payout: 90 },
    { symbol: 'USCrude_otc', name: 'US Crude (OTC)', category: 'commodities', isOtc: true, payout: 90 },
    { symbol: 'BTCUSD_otc', name: 'Bitcoin (OTC)', category: 'crypto', isOtc: true, payout: 90 },
    { symbol: 'ETHUSD_otc', name: 'Ethereum (OTC)', category: 'crypto', isOtc: true, payout: 90 },
    { symbol: 'AAPL_otc', name: 'Apple (OTC)', category: 'stocks', isOtc: true, payout: 92 },
    { symbol: 'TSLA_otc', name: 'Tesla (OTC)', category: 'stocks', isOtc: true, payout: 92 }
  ];

  class MarketScanner {
    constructor() {
      this.assets = OTC_ASSETS;
      this.candleStore = new Map();
      this.scanResults = new Map();
      this.activeSymbol = 'EURUSD_otc';
      this.options = { onlyOtc: true, otcCategory: 'all', minPayout: 80, tenkanPeriod: 5, kijunPeriod: 10, spanBPeriod: 20, adxPeriod: 7, displacement: 10 };
      this.onResultUpdate = null;
      this.onSignalTrigger = null;
    }

    setCandles(symbol, candles) {
      if (!candles || !candles.length) return;
      this.candleStore.set(symbol, candles);
      this.evaluateAsset(symbol);
    }

    addTick(symbol, price, timestamp = Date.now()) {
      let candles = this.candleStore.get(symbol);
      if (!candles) { candles = []; this.candleStore.set(symbol, candles); }
      const candleTime = Math.floor(timestamp / 60000) * 60;
      const last = candles[candles.length - 1];
      if (!last || last.time < candleTime) {
        candles.push({ time: candleTime, open: price, high: price, low: price, close: price });
        if (candles.length > 150) candles.shift();
      } else {
        last.close = price;
        if (price > last.high) last.high = price;
        if (price < last.low) last.low = price;
      }
      if (symbol === this.activeSymbol) this.evaluateAsset(symbol);
    }

    evaluateAsset(symbol) {
      const candles = this.candleStore.get(symbol);
      if (!candles || candles.length < 25) return null;
      const evalRes = StrategyEngine.evaluate(candles, this.options);
      const asset = this.assets.find(a => a.symbol === symbol) || { symbol, name: symbol, isOtc: symbol.includes('_otc'), payout: 90 };
      const prev = this.scanResults.get(symbol);
      const obj = { symbol, name: asset.name, category: asset.category, isOtc: asset.isOtc, payout: asset.payout, ...evalRes };
      this.scanResults.set(symbol, obj);

      if ((evalRes.signal === 'CALL' || evalRes.signal === 'PUT') && (!prev || prev.signal !== evalRes.signal)) {
        if (this.onSignalTrigger) this.onSignalTrigger(obj);
      }
      if (this.onResultUpdate) this.onResultUpdate(obj);
      return obj;
    }

    evaluateAll() {
      this.assets.forEach(a => this.evaluateAsset(a.symbol));
    }

    getFilteredResults() {
      return Array.from(this.scanResults.values())
        .filter(r => {
          if (r.payout < this.options.minPayout) return false;
          if (this.options.onlyOtc && !r.isOtc) return false;
          if (this.options.otcCategory !== 'all' && r.category !== this.options.otcCategory) return false;
          return true;
        })
        .sort((a, b) => {
          const sA = (a.signal === 'CALL' || a.signal === 'PUT') ? 1000 + a.payout : a.payout;
          const sB = (b.signal === 'CALL' || b.signal === 'PUT') ? 1000 + b.payout : b.payout;
          return sB - sA;
        });
    }

    generateDemoData() {
      const now = Math.floor(Date.now() / 1000);
      this.assets.forEach((asset, idx) => {
        const candles = [];
        let base = 1.05 + idx * 0.05;
        if (asset.symbol.includes('JPY')) base = 155.0;
        if (asset.symbol.includes('BTC')) base = 88000.0;
        if (asset.symbol.includes('XAU')) base = 2700.0;

        const scenario = idx % 4;
        for (let i = 0; i < 45; i++) {
          let delta = (Math.random() - 0.48) * (base * 0.0005);
          if (i > 35) {
            if (scenario === 0) delta = Math.abs(delta) * 2;
            else if (scenario === 1) delta = -Math.abs(delta) * 2;
            else if (scenario === 2) delta = (Math.random() - 0.5) * (base * 0.00008);
          }
          const open = base; base += delta; const close = base;
          candles.push({
            time: now - (45 - i) * 60,
            open, close,
            high: Math.max(open, close) + Math.random() * (base * 0.0002),
            low: Math.min(open, close) - Math.random() * (base * 0.0002)
          });
        }
        this.setCandles(asset.symbol, candles);
      });
    }
  }

  // ==========================================
  // 5. WEBSOCKET INTERCEPTION
  // ==========================================
  const scanner = new MarketScanner();
  const sound = new SoundEffects();
  let activeWs = null;

  const OriginalWebSocket = window.WebSocket;
  window.WebSocket = function(...args) {
    const ws = new OriginalWebSocket(...args);
    const url = args[0] || '';
    if (typeof url === 'string' && (url.includes('po.market') || url.includes('pocketoption') || url.includes('po.trade'))) {
      activeWs = ws;
      ws.addEventListener('message', (e) => {
        try {
          const raw = e.data;
          if (typeof raw === 'string' && raw.startsWith('42')) {
            const parsed = JSON.parse(raw.slice(2));
            if (Array.isArray(parsed)) {
              const [event, data] = parsed;
              if (event === 'updateStream' && Array.isArray(data)) {
                if (Array.isArray(data[0])) {
                  data.forEach(t => scanner.addTick(t[0], parseFloat(t[2]), t[1]));
                } else {
                  scanner.addTick(data[0], parseFloat(data[2]), data[1]);
                }
              } else if (event === 'loadHistoryPeriod' || event === 'candles') {
                const list = data.candles || data.data || (Array.isArray(data) ? data : []);
                if (list.length) {
                  const normalized = list.map(c => ({
                    time: c.time || c[0],
                    open: parseFloat(c.open || c[1]),
                    close: parseFloat(c.close || c[2] || c[1]),
                    high: parseFloat(c.high || c[3] || c[1]),
                    low: parseFloat(c.low || c[4] || c[1])
                  }));
                  scanner.setCandles(data.asset || scanner.activeSymbol, normalized);
                }
              }
            }
          }
        } catch (err) {}
      });
    }
    return ws;
  };
  window.WebSocket.prototype = OriginalWebSocket.prototype;

  // ==========================================
  // 6. UI MOUNT
  // ==========================================
  function mountUI() {
    if (document.getElementById('po-scanner-hud')) return;

    const hud = document.createElement('div');
    hud.id = 'po-scanner-hud';
    hud.innerHTML = `
      <div class="po-hud-header" id="po-hud-header">
        <div class="po-hud-title">PO Ichimoku + ADX Scanner</div>
        <div class="po-hud-actions">
          <button class="po-btn-icon" id="po-btn-sound">🔊</button>
          <button class="po-btn-icon" id="po-btn-min">🗕</button>
        </div>
      </div>
      <div class="po-hud-tabs" id="po-tabs-bar">
        <button class="po-tab-btn active" data-tab="chart">Active Chart</button>
        <button class="po-tab-btn" data-tab="scanner">OTC Market Scanner</button>
      </div>
      <div class="po-tab-content" id="po-tab-chart">
        <div class="po-active-asset-row">
          <div class="po-asset-badge-group">
            <div class="po-asset-badge" id="po-active-symbol">EUR/USD (OTC)</div>
            <span class="po-tag-otc">24/7 OTC</span>
          </div>
          <div class="po-payout-badge" id="po-active-payout">92% Payout</div>
        </div>
        <div class="po-signal-box signal-NEUTRAL" id="po-signal-card">
          <div class="po-signal-headline" id="po-signal-title">INITIALIZING FEED</div>
          <div class="po-signal-desc" id="po-signal-desc">Listening to Pocket Option candles & ticks...</div>
        </div>
        <div class="po-timer-row">
          <span class="po-timer-label">Current 1M Candle Close:</span>
          <span class="po-timer-val" id="po-candle-timer">00:00</span>
        </div>
        <div class="po-rules-card">
          <div class="po-rule-item"><span class="po-rule-label">Rule 1 (Golden Rule):</span><span class="po-rule-val" id="po-rule-cloud-pos">--</span></div>
          <div class="po-rule-item"><span class="po-rule-label">Rule 2 (Cloud Trend):</span><span class="po-rule-val" id="po-rule-cloud-color">Span A vs B</span></div>
          <div class="po-rule-item"><span class="po-rule-label">Rule 3 (ADX Direction):</span><span class="po-rule-val" id="po-rule-adx">+DI vs -DI</span></div>
        </div>
      </div>
      <div class="po-tab-content" id="po-tab-scanner" style="display: none;">
        <div class="po-scanner-toolbar">
          <div class="po-filter-pills" id="po-cat-pills">
            <button class="po-pill-btn active" data-cat="all">All 24/7 OTC</button>
            <button class="po-pill-btn" data-cat="forex">Forex OTC</button>
            <button class="po-pill-btn" data-cat="commodities">Commodities</button>
            <button class="po-pill-btn" data-cat="crypto">Crypto</button>
          </div>
          <div class="po-search-row">
            <input type="text" class="po-search-input" id="po-search" placeholder="Search OTC pairs...">
            <button class="po-btn-scan" id="po-btn-scan-all">Scan All</button>
          </div>
        </div>
        <table class="po-scanner-table">
          <thead><tr><th>Asset</th><th>Payout</th><th>Cloud</th><th>Signal</th><th>Action</th></tr></thead>
          <tbody id="po-scanner-tbody"></tbody>
        </table>
      </div>
    `;
    document.body.appendChild(hud);

    // Draggable
    let isDragging = false, startX, startY, initX, initY;
    const header = hud.querySelector('#po-hud-header');
    header.addEventListener('mousedown', (e) => {
      if (e.target.closest('.po-btn-icon')) return;
      isDragging = true; startX = e.clientX; startY = e.clientY;
      const rect = hud.getBoundingClientRect();
      initX = rect.left; initY = rect.top;
      const onMove = (ev) => {
        if (!isDragging) return;
        hud.style.left = `${initX + ev.clientX - startX}px`;
        hud.style.top = `${initY + ev.clientY - startY}px`;
        hud.style.right = 'auto';
      };
      const onUp = () => {
        isDragging = false;
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);
      };
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    });

    // Tab buttons
    hud.querySelectorAll('.po-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        hud.querySelectorAll('.po-tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const tab = btn.dataset.tab;
        hud.querySelector('#po-tab-chart').style.display = tab === 'chart' ? 'block' : 'none';
        hud.querySelector('#po-tab-scanner').style.display = tab === 'scanner' ? 'block' : 'none';
        if (tab === 'scanner') { hud.classList.add('scanner-expanded'); renderScannerTable(); }
        else hud.classList.remove('scanner-expanded');
      });
    });

    // Category pills
    hud.querySelectorAll('.po-pill-btn').forEach(p => {
      p.addEventListener('click', () => {
        hud.querySelectorAll('.po-pill-btn').forEach(b => b.classList.remove('active'));
        p.classList.add('active');
        scanner.options.otcCategory = p.dataset.cat;
        renderScannerTable();
      });
    });

    // Sound toggle
    hud.querySelector('#po-btn-sound').addEventListener('click', () => {
      sound.enabled = !sound.enabled;
      hud.querySelector('#po-btn-sound').textContent = sound.enabled ? '🔊' : '🔇';
    });

    // Minimize toggle
    let isMin = false;
    hud.querySelector('#po-btn-min').addEventListener('click', () => {
      isMin = !isMin;
      hud.querySelectorAll('.po-tab-content, .po-hud-tabs').forEach(el => el.style.display = isMin ? 'none' : 'block');
      hud.querySelector('#po-btn-min').textContent = isMin ? '🗖' : '🗕';
    });

    // Countdown
    setInterval(() => {
      const now = Math.floor(Date.now() / 1000);
      const rem = 60 - (now % 60);
      hud.querySelector('#po-candle-timer').textContent = `00:${rem < 10 ? '0' + rem : rem}`;
    }, 1000);

    function updateActive(r) {
      if (!r) return;
      hud.querySelector('#po-active-symbol').textContent = r.name || r.symbol;
      hud.querySelector('#po-active-payout').textContent = `${r.payout || 92}% Payout`;
      const card = hud.querySelector('#po-signal-card');
      card.className = `po-signal-box signal-${r.signal}`;
      hud.querySelector('#po-signal-title').textContent = r.signal === 'CALL' ? '🟢 CALL SIGNAL (BUY)' : (r.signal === 'PUT' ? '🔴 PUT SIGNAL (SELL)' : (r.signal === 'IN_CLOUD' ? '⚠️ INSIDE CLOUD (NO TRADE)' : r.signal));
      hud.querySelector('#po-signal-desc').textContent = r.reason;

      if (r.position === 'INSIDE_CLOUD') hud.querySelector('#po-rule-cloud-pos').innerHTML = '<span class="po-val-yellow">⚠️ Inside Cloud</span>';
      else if (r.position === 'ABOVE_CLOUD') hud.querySelector('#po-rule-cloud-pos').innerHTML = '<span class="po-val-green">✓ Above Cloud</span>';
      else if (r.position === 'BELOW_CLOUD') hud.querySelector('#po-rule-cloud-pos').innerHTML = '<span class="po-val-red">✓ Below Cloud</span>';
    }

    function renderScannerTable() {
      const tbody = hud.querySelector('#po-scanner-tbody');
      const search = (hud.querySelector('#po-search').value || '').toLowerCase();
      const results = scanner.getFilteredResults().filter(r => !search || r.name.toLowerCase().includes(search));

      tbody.innerHTML = results.map(r => `
        <tr>
          <td><strong>${r.name}</strong></td>
          <td><span style="color:#34d399; font-weight:700;">${r.payout}%</span></td>
          <td>${r.position === 'ABOVE_CLOUD' ? '🟢 Above' : (r.position === 'BELOW_CLOUD' ? '🔴 Below' : '⚠️ Inside')}</td>
          <td><span class="po-badge-pill pill-${r.signal}">${r.signal}</span></td>
          <td><button class="po-btn-select-pair" data-sym="${r.symbol}">Chart</button></td>
        </tr>
      `).join('');

      tbody.querySelectorAll('.po-btn-select-pair').forEach(btn => {
        btn.addEventListener('click', () => {
          const sym = btn.dataset.sym;
          scanner.activeSymbol = sym;
          const res = scanner.evaluateAsset(sym);
          if (res) updateActive(res);
          if (activeWs && activeWs.readyState === WebSocket.OPEN) {
            activeWs.send('42' + JSON.stringify(['changeSymbol', { asset: sym, period: 60 }]));
          }
        });
      });
    }

    hud.querySelector('#po-search').addEventListener('input', renderScannerTable);
    hud.querySelector('#po-btn-scan-all').addEventListener('click', () => {
      scanner.evaluateAll();
      renderScannerTable();
    });

    scanner.onResultUpdate = (r) => {
      if (r.symbol === scanner.activeSymbol) updateActive(r);
    };
    scanner.onSignalTrigger = (r) => {
      sound.announceSignal(r.signal, r.name);
    };

    scanner.generateDemoData();
    const initRes = scanner.evaluateAsset(scanner.activeSymbol);
    if (initRes) updateActive(initRes);
    renderScannerTable();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountUI);
  } else {
    mountUI();
  }
})();
