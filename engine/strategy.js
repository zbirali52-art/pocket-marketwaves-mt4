/**
 * Stanley's Ichimoku + ADX Strategy Engine for Pocket Option
 * Evaluates 1-minute candlestick data according to the "Golden Rule":
 * 1. Filter out all chop when price is inside the cloud.
 * 2. Trigger CALL when Price > Cloud + Cloud is Bullish + (+DI > -DI).
 * 3. Trigger PUT when Price < Cloud + Cloud is Bearish + (-DI > +DI).
 */

if (typeof require !== 'undefined') {
  var Indicators = require('./indicators');
}

class StrategyEngine {
  /**
   * Evaluates market data for an asset
   * @param {Array<{high: number, low: number, close: number, open: number, time: number}>} candles
   * @param {Object} options
   * @returns {Object} Strategy evaluation result
   */
  static evaluate(candles, options = {}) {
    const config = {
      tenkanPeriod: options.tenkanPeriod || 5,
      kijunPeriod: options.kijunPeriod || 10,
      spanBPeriod: options.spanBPeriod || 20,
      displacement: options.displacement !== undefined ? options.displacement : 10,
      adxPeriod: options.adxPeriod || 7,
      strictCloudCheck: options.strictCloudCheck !== undefined ? options.strictCloudCheck : false,
      minDiSpread: options.minDiSpread || 1.0,
      ...options
    };

    if (!candles || candles.length < config.spanBPeriod + config.displacement + 2) {
      return {
        status: 'INSUFFICIENT_DATA',
        signal: 'WAIT',
        action: 'HOLD',
        reason: `Need at least ${config.spanBPeriod + config.displacement + 5} candles (have ${candles ? candles.length : 0})`,
        metrics: null
      };
    }

    const ichimoku = Indicators.calculateIchimoku(candles, {
      tenkanPeriod: config.tenkanPeriod,
      kijunPeriod: config.kijunPeriod,
      spanBPeriod: config.spanBPeriod,
      displacement: config.displacement
    });

    const adx = Indicators.calculateADX(candles, {
      period: config.adxPeriod
    });

    const lastCandle = candles[candles.length - 1];
    const prevCandle = candles[candles.length - 2];
    const price = lastCandle.close;
    const cloud = ichimoku.cloud;

    if (!cloud || adx.plusDI === null || adx.minusDI === null) {
      return {
        status: 'INITIALIZING',
        signal: 'WAIT',
        action: 'HOLD',
        reason: 'Indicators still warming up',
        metrics: null
      };
    }

    const { upper: cloudUpper, lower: cloudLower, isBullish: cloudBullish, isBearish: cloudBearish, spanA, spanB } = cloud;
    const { plusDI, minusDI, crossover, diSpread } = adx;

    // Determine position relative to cloud
    let position = 'OUTSIDE';
    const isInsideClose = price >= cloudLower && price <= cloudUpper;
    const isInsideBody = (Math.max(lastCandle.open, lastCandle.close) >= cloudLower) &&
                         (Math.min(lastCandle.open, lastCandle.close) <= cloudUpper);

    const isInside = config.strictCloudCheck ? (isInsideClose || isInsideBody) : isInsideClose;

    if (isInside) {
      position = 'INSIDE_CLOUD';
    } else if (price > cloudUpper) {
      position = 'ABOVE_CLOUD';
    } else if (price < cloudLower) {
      position = 'BELOW_CLOUD';
    }

    // Distance from cloud
    let distanceToCloud = 0;
    if (position === 'ABOVE_CLOUD') {
      distanceToCloud = price - cloudUpper;
    } else if (position === 'BELOW_CLOUD') {
      distanceToCloud = cloudLower - price;
    }

    // Recent Breakout Detection
    let isFreshBreakout = false;
    if (candles.length >= 3 && ichimoku.history && ichimoku.history.cloud) {
      const prevCloud = ichimoku.history.cloud[candles.length - 2];
      if (prevCloud) {
        if (position === 'ABOVE_CLOUD' && prevCandle.close <= prevCloud.upper) {
          isFreshBreakout = true;
        } else if (position === 'BELOW_CLOUD' && prevCandle.close >= prevCloud.lower) {
          isFreshBreakout = true;
        }
      }
    }

    // Strategy Rules Evaluation
    let signal = 'NEUTRAL';
    let action = 'HOLD';
    let confidence = 0; // 0 to 100
    let reason = '';

    // GOLDEN RULE #1: NEVER TRADE INSIDE THE CLOUD
    if (position === 'INSIDE_CLOUD') {
      signal = 'IN_CLOUD';
      action = 'DO_NOT_TRADE';
      confidence = 0;
      reason = 'Golden Rule: Price is hovering inside the Ichimoku Cloud (uncertainty/chop zone). Stand aside.';
    }
    // RULE #2: CALL SETUP
    else if (position === 'ABOVE_CLOUD') {
      const adxBullish = plusDI > minusDI;
      const spreadAdequate = Math.abs(diSpread) >= config.minDiSpread;

      if (cloudBullish && adxBullish && spreadAdequate) {
        signal = 'CALL';
        action = 'BUY';
        confidence = 85;
        if (crossover === 'bullish' || isFreshBreakout) confidence = 95;
        reason = `Bullish Breakout: Price is above the cloud, cloud is turquoise (Span A > Span B), and +DI (${plusDI}) > -DI (${minusDI}).`;
      } else if (!cloudBullish) {
        signal = 'AWAITING_CLOUD';
        action = 'HOLD';
        confidence = 40;
        reason = `Price is above cloud, but the cloud is bearish/yellow (Span A < Span B). Wait for cloud alignment.`;
      } else if (!adxBullish) {
        signal = 'AWAITING_ADX';
        action = 'HOLD';
        confidence = 40;
        reason = `Price is above cloud, but ADX Red -DI (${minusDI}) is above Green +DI (${plusDI}). Waiting for bullish momentum.`;
      } else {
        signal = 'WEAK_MOMENTUM';
        action = 'HOLD';
        confidence = 50;
        reason = `DI spread (${diSpread.toFixed(1)}) is too narrow. Awaiting stronger trend push.`;
      }
    }
    // RULE #3: PUT SETUP
    else if (position === 'BELOW_CLOUD') {
      const adxBearish = minusDI > plusDI;
      const spreadAdequate = Math.abs(diSpread) >= config.minDiSpread;

      if (cloudBearish && adxBearish && spreadAdequate) {
        signal = 'PUT';
        action = 'SELL';
        confidence = 85;
        if (crossover === 'bearish' || isFreshBreakout) confidence = 95;
        reason = `Bearish Breakout: Price is below the cloud, cloud is yellow (Span A < Span B), and -DI (${minusDI}) > +DI (${plusDI}).`;
      } else if (!cloudBearish) {
        signal = 'AWAITING_CLOUD';
        action = 'HOLD';
        confidence = 40;
        reason = `Price is below cloud, but the cloud is bullish/turquoise (Span A > Span B). Wait for cloud alignment.`;
      } else if (!adxBearish) {
        signal = 'AWAITING_ADX';
        action = 'HOLD';
        confidence = 40;
        reason = `Price is below cloud, but ADX Green +DI (${plusDI}) is above Red -DI (${minusDI}). Waiting for bearish momentum.`;
      } else {
        signal = 'WEAK_MOMENTUM';
        action = 'HOLD';
        confidence = 50;
        reason = `DI spread (${diSpread.toFixed(1)}) is too narrow. Awaiting stronger trend push.`;
      }
    }

    return {
      status: 'READY',
      signal,                 // 'CALL' | 'PUT' | 'IN_CLOUD' | 'AWAITING_CLOUD' | 'AWAITING_ADX' | 'NEUTRAL'
      action,                 // 'BUY' | 'SELL' | 'DO_NOT_TRADE' | 'HOLD'
      confidence,             // 0 - 100
      reason,
      position,               // 'ABOVE_CLOUD' | 'BELOW_CLOUD' | 'INSIDE_CLOUD'
      isFreshBreakout,
      metrics: {
        price,
        open: lastCandle.open,
        high: lastCandle.high,
        low: lastCandle.low,
        candleTime: lastCandle.time,
        cloud: {
          spanA: Number(spanA.toFixed(5)),
          spanB: Number(spanB.toFixed(5)),
          upper: Number(cloudUpper.toFixed(5)),
          lower: Number(cloudLower.toFixed(5)),
          thickness: Number((cloudUpper - cloudLower).toFixed(5)),
          color: cloud.color,
          isBullish: cloudBullish,
          isBearish: cloudBearish
        },
        adx: {
          plusDI,
          minusDI,
          spread: diSpread,
          adxValue: adx.adx,
          crossover
        },
        distanceToCloud: Number(distanceToCloud.toFixed(5))
      }
    };
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = StrategyEngine;
}
