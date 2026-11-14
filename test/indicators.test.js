/**
 * Unit Tests for Ichimoku + ADX Strategy Engine
 */

const assert = require('assert');
const Indicators = require('../engine/indicators');
const StrategyEngine = require('../engine/strategy');

console.log('--- RUNNING ICHIMOKU & ADX STRATEGY UNIT TESTS ---');

function generateCandles(count, trend = 'flat', startPrice = 100) {
  const candles = [];
  let price = startPrice;
  const now = Math.floor(Date.now() / 1000) - count * 60;

  for (let i = 0; i < count; i++) {
    let change = 0;
    if (trend === 'up') change = 0.5 + Math.random() * 0.5;
    else if (trend === 'down') change = -0.5 - Math.random() * 0.5;
    else change = (Math.random() - 0.5) * 0.4;

    const open = price;
    price += change;
    const high = Math.max(open, price) + Math.random() * 0.3;
    const low = Math.min(open, price) - Math.random() * 0.3;
    const close = price;

    candles.push({
      time: now + i * 60,
      open,
      high,
      low,
      close
    });
  }
  return candles;
}

// Test 1: Ichimoku Calculation Basics
console.log('\n[TEST 1] Ichimoku Calculation on known data...');
{
  const candles = [];
  for (let i = 0; i < 30; i++) {
    candles.push({
      time: 1000 + i * 60,
      open: 100 + i,
      high: 102 + i,
      low: 99 + i,
      close: 101 + i
    });
  }

  const result = Indicators.calculateIchimoku(candles, {
    tenkanPeriod: 5,
    kijunPeriod: 10,
    spanBPeriod: 20,
    displacement: 0
  });

  // Last 5 candles (idx 25 to 29):
  // highest high = 102 + 29 = 131, lowest low = 99 + 25 = 124
  // Tenkan = (131 + 124) / 2 = 127.5
  assert.strictEqual(result.tenkan, 127.5, 'Tenkan-sen calculation error');

  // Last 10 candles (idx 20 to 29):
  // highest high = 131, lowest low = 99 + 20 = 119
  // Kijun = (131 + 119) / 2 = 125
  assert.strictEqual(result.kijun, 125, 'Kijun-sen calculation error');

  // Span A = (Tenkan + Kijun) / 2 = (127.5 + 125) / 2 = 126.25
  assert.strictEqual(result.spanA, 126.25, 'Span A calculation error');

  // Last 20 candles (idx 10 to 29):
  // highest high = 131, lowest low = 99 + 10 = 109
  // Span B = (131 + 109) / 2 = 120
  assert.strictEqual(result.spanB, 120, 'Span B calculation error');

  assert.strictEqual(result.cloud.isBullish, true, 'Cloud should be bullish (Span A > Span B)');
  assert.strictEqual(result.cloud.upper, 126.25, 'Upper cloud should be Span A');
  assert.strictEqual(result.cloud.lower, 120, 'Lower cloud should be Span B');
  console.log('✓ Ichimoku math accurately matches formula!');
}

// Test 2: ADX Directional Indicators
console.log('\n[TEST 2] ADX Calculation on Uptrend vs Downtrend...');
{
  const upCandles = generateCandles(35, 'up');
  const adxUp = Indicators.calculateADX(upCandles, { period: 7 });
  assert.ok(adxUp.plusDI > adxUp.minusDI, 'In an uptrend, +DI must be higher than -DI');
  assert.strictEqual(adxUp.isBullish, true, 'Uptrend should be flagged as bullish');

  const downCandles = generateCandles(35, 'down');
  const adxDown = Indicators.calculateADX(downCandles, { period: 7 });
  assert.ok(adxDown.minusDI > adxDown.plusDI, 'In a downtrend, -DI must be higher than +DI');
  assert.strictEqual(adxDown.isBearish, true, 'Downtrend should be flagged as bearish');
  console.log(`✓ ADX Up (+DI: ${adxUp.plusDI}, -DI: ${adxUp.minusDI}) and Down (+DI: ${adxDown.plusDI}, -DI: ${adxDown.minusDI}) verified!`);
}

// Test 3: Golden Rule: Inside Cloud Filter
console.log('\n[TEST 3] Golden Rule: No trades inside the cloud...');
{
  // Construct candles where cloud spans 110 to 130 and current price closes at 120
  const candles = [];
  for (let i = 0; i < 40; i++) {
    candles.push({
      time: 1000 + i * 60,
      open: 120,
      high: 130,
      low: 110,
      close: 120
    });
  }

  const evalResult = StrategyEngine.evaluate(candles, { displacement: 0 });
  assert.strictEqual(evalResult.position, 'INSIDE_CLOUD', 'Position must be INSIDE_CLOUD');
  assert.strictEqual(evalResult.signal, 'IN_CLOUD', 'Signal must be IN_CLOUD');
  assert.strictEqual(evalResult.action, 'DO_NOT_TRADE', 'Action must be DO_NOT_TRADE');
  console.log('✓ Golden Rule properly blocks trades inside the cloud:', evalResult.reason);
}

// Test 4: Bullish Breakout (CALL)
console.log('\n[TEST 4] Bullish Breakout (CALL) signal...');
{
  const candles = [];
  // 30 base candles around 100
  for (let i = 0; i < 30; i++) {
    candles.push({
      time: 1000 + i * 60,
      open: 100,
      high: 102,
      low: 98,
      close: 100
    });
  }
  // Now strong breakout upward
  for (let i = 1; i <= 10; i++) {
    const prev = candles[candles.length - 1].close;
    candles.push({
      time: 1000 + (30 + i) * 60,
      open: prev,
      high: prev + 3,
      low: prev,
      close: prev + 2.5
    });
  }

  const evalResult = StrategyEngine.evaluate(candles, { displacement: 5 });
  assert.strictEqual(evalResult.position, 'ABOVE_CLOUD');
  assert.strictEqual(evalResult.signal, 'CALL');
  assert.strictEqual(evalResult.action, 'BUY');
  assert.ok(evalResult.confidence >= 80);
  console.log(`✓ CALL signal generated successfully! (${evalResult.reason})`);
}

// Test 5: Bearish Breakout (PUT)
console.log('\n[TEST 5] Bearish Breakout (PUT) signal...');
{
  const candles = [];
  // 30 base candles around 100
  for (let i = 0; i < 30; i++) {
    candles.push({
      time: 1000 + i * 60,
      open: 100,
      high: 102,
      low: 98,
      close: 100
    });
  }
  // Now strong breakdown downward
  for (let i = 1; i <= 10; i++) {
    const prev = candles[candles.length - 1].close;
    candles.push({
      time: 1000 + (30 + i) * 60,
      open: prev,
      high: prev,
      low: prev - 3,
      close: prev - 2.5
    });
  }

  const evalResult = StrategyEngine.evaluate(candles, { displacement: 5 });
  assert.strictEqual(evalResult.position, 'BELOW_CLOUD');
  assert.strictEqual(evalResult.signal, 'PUT');
  assert.strictEqual(evalResult.action, 'SELL');
  assert.ok(evalResult.confidence >= 80);
  console.log(`✓ PUT signal generated successfully! (${evalResult.reason})`);
}

console.log('\n>>> ALL 5 UNIT TESTS PASSED SUCCESSFULLY! <<<\n');
