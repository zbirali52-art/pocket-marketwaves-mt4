/**
 * Technical Indicator Calculations for Pocket Option Ichimoku + ADX Strategy
 * Strategy based on Stanley's Ichimoku Cloud (5, 10, 20) + ADX (7) breakout system.
 */

class Indicators {
  /**
   * Calculates Ichimoku Kinko Hyo
   * @param {Array<{high: number, low: number, close: number, open: number, time: number}>} candles
   * @param {Object} options
   * @param {number} options.tenkanPeriod - Tenkan-sen period (default: 5)
   * @param {number} options.kijunPeriod - Kijun-sen period (default: 10)
   * @param {number} options.spanBPeriod - Senkou Span B period (default: 20)
   * @param {number} options.displacement - Cloud displacement forward shift (default: 10, 0 for zero-shift)
   * @returns {Object} Ichimoku values for candles
   */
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

    // Helper: calculate midpoint (highest high + lowest low) / 2 over period ending at idx
    function getMidpoint(idx, period) {
      if (idx < period - 1) return null;
      let highest = -Infinity;
      let lowest = Infinity;
      for (let i = idx - period + 1; i <= idx; i++) {
        if (candles[i].high > highest) highest = candles[i].high;
        if (candles[i].low < lowest) lowest = candles[i].low;
      }
      return (highest + lowest) / 2;
    }

    for (let i = 0; i < n; i++) {
      tenkan[i] = getMidpoint(i, tenkanPeriod);
      kijun[i] = getMidpoint(i, kijunPeriod);

      if (tenkan[i] !== null && kijun[i] !== null) {
        spanA[i] = (tenkan[i] + kijun[i]) / 2;
      }
      spanB[i] = getMidpoint(i, spanBPeriod);
    }

    // Cloud values affecting current candle i
    // With displacement = D, the cloud active at candle i was calculated at candle i - D
    // If displacement = 0 (Zero-Shift / Fast scalping), cloud active at i is calculated at candle i
    const currentCloud = new Array(n).fill(null);

    for (let i = 0; i < n; i++) {
      const sourceIdx = displacement > 0 ? i - displacement : i;
      if (sourceIdx >= 0 && spanA[sourceIdx] !== null && spanB[sourceIdx] !== null) {
        const a = spanA[sourceIdx];
        const b = spanB[sourceIdx];
        const upper = Math.max(a, b);
        const lower = Math.min(a, b);
        const isBullish = a > b; // Span A above Span B (Turquoise)
        const isBearish = a < b; // Span B above Span A (Yellow)

        currentCloud[i] = {
          spanA: a,
          spanB: b,
          upper,
          lower,
          thickness: upper - lower,
          isBullish,
          isBearish,
          color: isBullish ? 'turquoise' : (isBearish ? 'yellow' : 'neutral')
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
      history: {
        tenkan,
        kijun,
        spanA,
        spanB,
        cloud: currentCloud
      }
    };
  }

  /**
   * Calculates Average Directional Index (ADX) with +DI and -DI
   * Uses Wilder's Smoothing over specified DI Length.
   * @param {Array<{high: number, low: number, close: number, open: number, time: number}>} candles
   * @param {Object} options
   * @param {number} options.period - DI Length (default: 7 per video)
   * @returns {Object} ADX result with +DI, -DI, ADX, and history
   */
  static calculateADX(candles, options = {}) {
    const period = options.period || 7;
    const n = candles.length;

    if (n < period + 2) {
      return {
        plusDI: null,
        minusDI: null,
        adx: null,
        isBullish: false,
        isBearish: false,
        crossover: 'none',
        history: null
      };
    }

    const tr = new Array(n).fill(0);
    const plusDM = new Array(n).fill(0);
    const minusDM = new Array(n).fill(0);

    for (let i = 1; i < n; i++) {
      const cur = candles[i];
      const prev = candles[i - 1];

      // True Range
      const hl = cur.high - cur.low;
      const hc = Math.abs(cur.high - prev.close);
      const lc = Math.abs(cur.low - prev.close);
      tr[i] = Math.max(hl, hc, lc);

      // Directional Movement
      const upMove = cur.high - prev.high;
      const downMove = prev.low - cur.low;

      if (upMove > downMove && upMove > 0) {
        plusDM[i] = upMove;
      } else {
        plusDM[i] = 0;
      }

      if (downMove > upMove && downMove > 0) {
        minusDM[i] = downMove;
      } else {
        minusDM[i] = 0;
      }
    }

    // Wilder's Smoothing
    const smoothedTR = new Array(n).fill(0);
    const smoothedPlusDM = new Array(n).fill(0);
    const smoothedMinusDM = new Array(n).fill(0);

    // Initial sum for first 'period' bars (from index 1 to period)
    let sumTR = 0;
    let sumPlusDM = 0;
    let sumMinusDM = 0;
    for (let i = 1; i <= period; i++) {
      sumTR += tr[i];
      sumPlusDM += plusDM[i];
      sumMinusDM += minusDM[i];
    }
    smoothedTR[period] = sumTR;
    smoothedPlusDM[period] = sumPlusDM;
    smoothedMinusDM[period] = sumMinusDM;

    // Subsequent smoothed values
    for (let i = period + 1; i < n; i++) {
      smoothedTR[i] = smoothedTR[i - 1] - (smoothedTR[i - 1] / period) + tr[i];
      smoothedPlusDM[i] = smoothedPlusDM[i - 1] - (smoothedPlusDM[i - 1] / period) + plusDM[i];
      smoothedMinusDM[i] = smoothedMinusDM[i - 1] - (smoothedMinusDM[i - 1] / period) + minusDM[i];
    }

    const plusDI = new Array(n).fill(null);
    const minusDI = new Array(n).fill(null);
    const dx = new Array(n).fill(null);

    for (let i = period; i < n; i++) {
      const trVal = smoothedTR[i] === 0 ? 0.00001 : smoothedTR[i];
      plusDI[i] = (smoothedPlusDM[i] / trVal) * 100;
      minusDI[i] = (smoothedMinusDM[i] / trVal) * 100;

      const sumDI = plusDI[i] + minusDI[i];
      const diffDI = Math.abs(plusDI[i] - minusDI[i]);
      dx[i] = sumDI === 0 ? 0 : (diffDI / sumDI) * 100;
    }

    // Smoothed ADX
    const adx = new Array(n).fill(null);
    const adxStartIdx = period * 2;
    if (n > adxStartIdx) {
      let sumDX = 0;
      for (let i = period; i < adxStartIdx; i++) {
        sumDX += dx[i];
      }
      adx[adxStartIdx - 1] = sumDX / period;
      for (let i = adxStartIdx; i < n; i++) {
        adx[i] = (adx[i - 1] * (period - 1) + dx[i]) / period;
      }
    }

    const lastIdx = n - 1;
    const prevIdx = n - 2;

    const curPlus = plusDI[lastIdx];
    const curMinus = minusDI[lastIdx];
    const prevPlus = plusDI[prevIdx];
    const prevMinus = minusDI[prevIdx];

    // Detect Crossover
    let crossover = 'none';
    if (prevPlus !== null && prevMinus !== null && curPlus !== null && curMinus !== null) {
      if (prevPlus <= prevMinus && curPlus > curMinus) {
        crossover = 'bullish'; // +DI crossed above -DI
      } else if (prevMinus <= prevPlus && curMinus > curPlus) {
        crossover = 'bearish'; // -DI crossed above +DI
      }
    }

    return {
      plusDI: curPlus !== null ? Number(curPlus.toFixed(2)) : null,
      minusDI: curMinus !== null ? Number(curMinus.toFixed(2)) : null,
      adx: adx[lastIdx] !== null ? Number(adx[lastIdx].toFixed(2)) : null,
      isBullish: curPlus !== null && curMinus !== null && curPlus > curMinus,
      isBearish: curPlus !== null && curMinus !== null && curMinus > curPlus,
      diSpread: curPlus !== null && curMinus !== null ? Number((curPlus - curMinus).toFixed(2)) : 0,
      crossover,
      history: {
        plusDI,
        minusDI,
        adx
      }
    };
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = Indicators;
}
