/**
 * Multi-Market Scanner Engine for Pocket Option
 * Tracks and scans multiple currency pairs, with specialized 24/7 OTC market focus.
 */

if (typeof require !== 'undefined') {
  var StrategyEngine = require('./strategy');
  var Indicators = require('./indicators');
}

class MarketScanner {
  constructor(options = {}) {
    this.options = {
      scanIntervalMs: options.scanIntervalMs || 30000,
      minPayout: options.minPayout || 80,
      onlyOtc: options.onlyOtc !== undefined ? options.onlyOtc : true, // Default to OTC focus
      otcCategory: options.otcCategory || 'all',                      // 'all', 'forex', 'crypto', 'commodities', 'stocks'
      audioAlerts: options.audioAlerts !== false,
      ...options
    };

    // Full Comprehensive Registry of Pocket Option OTC and Standard Assets
    this.assets = [
      // Major Forex OTC Pairs (24/7 high payouts 90-92%)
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
      { symbol: 'CADJPY_otc', name: 'CAD/JPY (OTC)', category: 'forex', isOtc: true, payout: 89 },
      { symbol: 'CHFJPY_otc', name: 'CHF/JPY (OTC)', category: 'forex', isOtc: true, payout: 89 },
      { symbol: 'EURAUD_otc', name: 'EUR/AUD (OTC)', category: 'forex', isOtc: true, payout: 88 },
      { symbol: 'AUDJPY_otc', name: 'AUD/JPY (OTC)', category: 'forex', isOtc: true, payout: 88 },
      { symbol: 'CADCHF_otc', name: 'CAD/CHF (OTC)', category: 'forex', isOtc: true, payout: 87 },
      { symbol: 'NZDJPY_otc', name: 'NZD/JPY (OTC)', category: 'forex', isOtc: true, payout: 87 },
      { symbol: 'EURCAD_otc', name: 'EUR/CAD (OTC)', category: 'forex', isOtc: true, payout: 88 },
      { symbol: 'GBPAUD_otc', name: 'GBP/AUD (OTC)', category: 'forex', isOtc: true, payout: 89 },
      { symbol: 'GBPCAD_otc', name: 'GBP/CAD (OTC)', category: 'forex', isOtc: true, payout: 89 },
      { symbol: 'GBPCHF_otc', name: 'GBP/CHF (OTC)', category: 'forex', isOtc: true, payout: 88 },
      { symbol: 'AUDNZD_otc', name: 'AUD/NZD (OTC)', category: 'forex', isOtc: true, payout: 86 },

      // Popular Exotic Currency OTC Pairs
      { symbol: 'USDINR_otc', name: 'USD/INR (OTC)', category: 'forex', isOtc: true, payout: 92 },
      { symbol: 'USDBRL_otc', name: 'USD/BRL (OTC)', category: 'forex', isOtc: true, payout: 92 },
      { symbol: 'USDTRY_otc', name: 'USD/TRY (OTC)', category: 'forex', isOtc: true, payout: 90 },
      { symbol: 'USDIDR_otc', name: 'USD/IDR (OTC)', category: 'forex', isOtc: true, payout: 92 },
      { symbol: 'USDPKR_otc', name: 'USD/PKR (OTC)', category: 'forex', isOtc: true, payout: 92 },
      { symbol: 'USDMXN_otc', name: 'USD/MXN (OTC)', category: 'forex', isOtc: true, payout: 90 },
      { symbol: 'USDPHP_otc', name: 'USD/PHP (OTC)', category: 'forex', isOtc: true, payout: 91 },
      { symbol: 'USDZAR_otc', name: 'USD/ZAR (OTC)', category: 'forex', isOtc: true, payout: 90 },
      { symbol: 'USDEGP_otc', name: 'USD/EGP (OTC)', category: 'forex', isOtc: true, payout: 92 },
      { symbol: 'USDARS_otc', name: 'USD/ARS (OTC)', category: 'forex', isOtc: true, payout: 92 },
      { symbol: 'USDBDT_otc', name: 'USD/BDT (OTC)', category: 'forex', isOtc: true, payout: 92 },
      { symbol: 'USDVND_otc', name: 'USD/VND (OTC)', category: 'forex', isOtc: true, payout: 92 },
      { symbol: 'USDMYR_otc', name: 'USD/MYR (OTC)', category: 'forex', isOtc: true, payout: 91 },
      { symbol: 'USDNGN_otc', name: 'USD/NGN (OTC)', category: 'forex', isOtc: true, payout: 92 },

      // Commodities OTC
      { symbol: 'XAUUSD_otc', name: 'Gold (OTC)', category: 'commodities', isOtc: true, payout: 92 },
      { symbol: 'XAGUSD_otc', name: 'Silver (OTC)', category: 'commodities', isOtc: true, payout: 90 },
      { symbol: 'USCrude_otc', name: 'US Crude Oil (OTC)', category: 'commodities', isOtc: true, payout: 90 },
      { symbol: 'Brent_otc', name: 'Brent Oil (OTC)', category: 'commodities', isOtc: true, payout: 90 },
      { symbol: 'NaturalGas_otc', name: 'Natural Gas (OTC)', category: 'commodities', isOtc: true, payout: 88 },
      { symbol: 'Platinum_otc', name: 'Platinum (OTC)', category: 'commodities', isOtc: true, payout: 87 },

      // Crypto OTC
      { symbol: 'BTCUSD_otc', name: 'Bitcoin (OTC)', category: 'crypto', isOtc: true, payout: 90 },
      { symbol: 'ETHUSD_otc', name: 'Ethereum (OTC)', category: 'crypto', isOtc: true, payout: 90 },
      { symbol: 'LTCUSD_otc', name: 'Litecoin (OTC)', category: 'crypto', isOtc: true, payout: 87 },
      { symbol: 'XRPUSD_otc', name: 'Ripple (OTC)', category: 'crypto', isOtc: true, payout: 87 },

      // Stocks OTC
      { symbol: 'AAPL_otc', name: 'Apple (OTC)', category: 'stocks', isOtc: true, payout: 92 },
      { symbol: 'TSLA_otc', name: 'Tesla (OTC)', category: 'stocks', isOtc: true, payout: 92 },
      { symbol: 'MSFT_otc', name: 'Microsoft (OTC)', category: 'stocks', isOtc: true, payout: 91 },
      { symbol: 'AMZN_otc', name: 'Amazon (OTC)', category: 'stocks', isOtc: true, payout: 91 },
      { symbol: 'GOOG_otc', name: 'Google (OTC)', category: 'stocks', isOtc: true, payout: 91 },
      { symbol: 'NVDA_otc', name: 'Nvidia (OTC)', category: 'stocks', isOtc: true, payout: 92 },
      { symbol: 'META_otc', name: 'Meta (OTC)', category: 'stocks', isOtc: true, payout: 91 },

      // Standard Regular Forex (When regular markets are open)
      { symbol: 'EURUSD', name: 'EUR/USD', category: 'forex', isOtc: false, payout: 85 },
      { symbol: 'GBPUSD', name: 'GBP/USD', category: 'forex', isOtc: false, payout: 84 },
      { symbol: 'USDJPY', name: 'USD/JPY', category: 'forex', isOtc: false, payout: 82 },
      { symbol: 'AUDUSD', name: 'AUD/USD', category: 'forex', isOtc: false, payout: 80 }
    ];

    // Candle Store: symbol -> Array<Candle>
    this.candleStore = new Map();

    // Results Store: symbol -> EvaluationResult
    this.scanResults = new Map();

    // Event callbacks
    this.onResultUpdate = null;
    this.onSignalTrigger = null;

    // Scan state
    this.isScanning = false;
    this.activeSymbol = 'EURUSD_otc';
  }

  /**
   * Set or update payout for an asset
   */
  updatePayout(symbol, payout) {
    const asset = this.assets.find(a => a.symbol === symbol);
    if (asset) {
      asset.payout = payout;
    }
  }

  /**
   * Updates candle history for a given symbol
   * @param {string} symbol
   * @param {Array<{time: number, open: number, high: number, low: number, close: number}>} candles
   */
  setCandles(symbol, candles) {
    if (!candles || !candles.length) return;
    this.candleStore.set(symbol, candles);
    this.evaluateAsset(symbol);
  }

  /**
   * Adds or updates the current forming candle with a new tick
   */
  addTick(symbol, price, timestamp = Date.now()) {
    let candles = this.candleStore.get(symbol);
    if (!candles) {
      candles = [];
      this.candleStore.set(symbol, candles);
    }

    const candleTime = Math.floor(timestamp / 60000) * 60; // 1-minute bucket
    const lastCandle = candles[candles.length - 1];

    if (!lastCandle || lastCandle.time < candleTime) {
      // New 1-minute candle started
      candles.push({
        time: candleTime,
        open: price,
        high: price,
        low: price,
        close: price
      });
      // Keep last 150 candles
      if (candles.length > 150) candles.shift();
    } else {
      // Update current forming candle
      lastCandle.close = price;
      if (price > lastCandle.high) lastCandle.high = price;
      if (price < lastCandle.low) lastCandle.low = price;
    }

    if (symbol === this.activeSymbol) {
      this.evaluateAsset(symbol);
    }
  }

  /**
   * Evaluates an asset using the Stanley Strategy
   */
  evaluateAsset(symbol) {
    const candles = this.candleStore.get(symbol);
    if (!candles || candles.length < 25) return null;

    const evalResult = StrategyEngine.evaluate(candles, this.options);
    const assetInfo = this.assets.find(a => a.symbol === symbol) || {
      symbol,
      name: symbol,
      category: 'forex',
      isOtc: symbol.includes('_otc'),
      payout: 90
    };

    const previousResult = this.scanResults.get(symbol);
    const resultObj = {
      symbol,
      name: assetInfo.name,
      category: assetInfo.category,
      isOtc: assetInfo.isOtc,
      payout: assetInfo.payout,
      ...evalResult,
      updatedAt: Date.now()
    };

    this.scanResults.set(symbol, resultObj);

    // Check if new actionable signal triggered
    if (evalResult.signal === 'CALL' || evalResult.signal === 'PUT') {
      const isNew = !previousResult || previousResult.signal !== evalResult.signal;
      if (isNew && this.onSignalTrigger) {
        this.onSignalTrigger(resultObj);
      }
    }

    if (this.onResultUpdate) {
      this.onResultUpdate(resultObj);
    }

    return resultObj;
  }

  /**
   * Evaluates all assets in store
   */
  evaluateAll() {
    const results = [];
    for (const asset of this.assets) {
      const res = this.evaluateAsset(asset.symbol);
      if (res) results.push(res);
    }
    return results;
  }

  /**
   * Returns list of all current results matching user filters
   */
  getFilteredResults() {
    return Array.from(this.scanResults.values())
      .filter(r => {
        if (r.payout < this.options.minPayout) return false;
        if (this.options.onlyOtc && !r.isOtc) return false;
        if (this.options.otcCategory && this.options.otcCategory !== 'all' && r.category !== this.options.otcCategory) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        // Prioritize active actionable signals (CALL/PUT) first, then by payout
        const scoreA = (a.signal === 'CALL' || a.signal === 'PUT') ? 1000 + a.payout : a.payout;
        const scoreB = (b.signal === 'CALL' || b.signal === 'PUT') ? 1000 + b.payout : b.payout;
        return scoreB - scoreA;
      });
  }

  /**
   * Generates realistic simulated market feed for initial testing / demo preview
   */
  generateDemoData() {
    const now = Math.floor(Date.now() / 1000);
    this.assets.forEach((asset, assetIdx) => {
      const candles = [];
      let basePrice = 1.0500 + (assetIdx * 0.04);
      if (asset.symbol.includes('JPY')) basePrice = 155.0 + (assetIdx * 0.2);
      if (asset.symbol.includes('BTC')) basePrice = 88000.0;
      if (asset.symbol.includes('ETH')) basePrice = 3200.0;
      if (asset.symbol.includes('XAU')) basePrice = 2700.0;
      if (asset.symbol.includes('INR')) basePrice = 84.0;
      if (asset.symbol.includes('BRL')) basePrice = 5.5;
      if (asset.symbol.includes('AAPL')) basePrice = 225.0;
      if (asset.symbol.includes('TSLA')) basePrice = 240.0;

      // Determine preset scenario for demo diversity:
      // 0: Bullish CALL breakout (+DI > -DI, Price > Cloud)
      // 1: Bearish PUT breakout (-DI > +DI, Price < Cloud)
      // 2: IN_CLOUD (Golden Rule filter demo)
      // 3: Awaiting ADX confirmation
      const scenario = assetIdx % 4;

      for (let i = 0; i < 45; i++) {
        let delta = (Math.random() - 0.48) * (basePrice * 0.0005);
        if (i > 35) {
          if (scenario === 0) delta = Math.abs(delta) * 2; // Upward breakout
          else if (scenario === 1) delta = -Math.abs(delta) * 2; // Downward breakdown
          else if (scenario === 2) delta = (Math.random() - 0.5) * (basePrice * 0.00008); // Trapped inside cloud
        }

        const open = basePrice;
        basePrice += delta;
        const close = basePrice;
        const high = Math.max(open, close) + Math.random() * (basePrice * 0.0002);
        const low = Math.min(open, close) - Math.random() * (basePrice * 0.0002);

        candles.push({
          time: now - (45 - i) * 60,
          open,
          high,
          low,
          close
        });
      }

      this.setCandles(asset.symbol, candles);
    });
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = MarketScanner;
}
