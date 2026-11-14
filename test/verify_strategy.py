"""
Python test harness to verify the Ichimoku (5, 10, 20) + ADX (7) mathematical model
and the Stanley Strategy Decision Logic.
"""

def calculate_ichimoku(candles, tenkan_p=5, kijun_p=10, span_b_p=20, displacement=10):
    n = len(candles)
    tenkan = [None] * n
    kijun = [None] * n
    span_a = [None] * n
    span_b = [None] * n

    def get_midpoint(idx, period):
        if idx < period - 1: return None
        highs = [c['high'] for c in candles[idx - period + 1 : idx + 1]]
        lows = [c['low'] for c in candles[idx - period + 1 : idx + 1]]
        return (max(highs) + min(lows)) / 2.0

    for i in range(n):
        tenkan[i] = get_midpoint(i, tenkan_p)
        kijun[i] = get_midpoint(i, kijun_p)
        if tenkan[i] is not None and kijun[i] is not None:
            span_a[i] = (tenkan[i] + kijun[i]) / 2.0
        span_b[i] = get_midpoint(i, span_b_p)

    current_cloud = [None] * n
    for i in range(n):
        src_idx = i - displacement if displacement > 0 else i
        if src_idx >= 0 and span_a[src_idx] is not None and span_b[src_idx] is not None:
            a = span_a[src_idx]
            b = span_b[src_idx]
            upper = max(a, b)
            lower = min(a, b)
            current_cloud[i] = {
                'spanA': a,
                'spanB': b,
                'upper': upper,
                'lower': lower,
                'isBullish': a > b,
                'isBearish': a < b
            }

    return {
        'tenkan': tenkan[-1],
        'kijun': kijun[-1],
        'spanA': span_a[-1],
        'spanB': span_b[-1],
        'cloud': current_cloud[-1]
    }

def calculate_adx(candles, period=7):
    n = len(candles)
    if n < period + 2:
        return None

    tr = [0.0] * n
    plus_dm = [0.0] * n
    minus_dm = [0.0] * n

    for i in range(1, n):
        cur = candles[i]
        prev = candles[i - 1]
        hl = cur['high'] - cur['low']
        hc = abs(cur['high'] - prev['close'])
        lc = abs(cur['low'] - prev['close'])
        tr[i] = max(hl, hc, lc)

        up_move = cur['high'] - prev['high']
        down_move = prev['low'] - cur['low']

        plus_dm[i] = up_move if (up_move > down_move and up_move > 0) else 0.0
        minus_dm[i] = down_move if (down_move > up_move and down_move > 0) else 0.0

    smoothed_tr = [0.0] * n
    smoothed_plus_dm = [0.0] * n
    smoothed_minus_dm = [0.0] * n

    smoothed_tr[period] = sum(tr[1 : period + 1])
    smoothed_plus_dm[period] = sum(plus_dm[1 : period + 1])
    smoothed_minus_dm[period] = sum(minus_dm[1 : period + 1])

    for i in range(period + 1, n):
        smoothed_tr[i] = smoothed_tr[i - 1] - (smoothed_tr[i - 1] / period) + tr[i]
        smoothed_plus_dm[i] = smoothed_plus_dm[i - 1] - (smoothed_plus_dm[i - 1] / period) + plus_dm[i]
        smoothed_minus_dm[i] = smoothed_minus_dm[i - 1] - (smoothed_minus_dm[i - 1] / period) + minus_dm[i]

    plus_di = [None] * n
    minus_di = [None] * n

    for i in range(period, n):
        tr_val = smoothed_tr[i] if smoothed_tr[i] != 0 else 0.00001
        plus_di[i] = (smoothed_plus_dm[i] / tr_val) * 100
        minus_di[i] = (smoothed_minus_dm[i] / tr_val) * 100

    return {
        'plusDI': round(plus_di[-1], 2),
        'minusDI': round(minus_di[-1], 2),
        'isBullish': plus_di[-1] > minus_di[-1],
        'isBearish': minus_di[-1] > plus_di[-1]
    }

def evaluate_strategy(candles, displacement=10):
    ichi = calculate_ichimoku(candles, displacement=displacement)
    adx = calculate_adx(candles, period=7)

    price = candles[-1]['close']
    cloud = ichi['cloud']

    if not cloud or not adx:
        return {'signal': 'WAIT', 'reason': 'Warming up'}

    upper = cloud['upper']
    lower = cloud['lower']

    # Golden Rule #1: Inside Cloud Filter
    if lower <= price <= upper:
        return {
            'signal': 'IN_CLOUD',
            'action': 'DO_NOT_TRADE',
            'reason': 'Price inside cloud - consolidation zone'
        }

    # Bullish CALL
    if price > upper:
        if cloud['isBullish'] and adx['isBullish']:
            return {
                'signal': 'CALL',
                'action': 'BUY',
                'reason': 'Price > Cloud + Bullish Cloud + +DI > -DI'
            }
        return {'signal': 'AWAITING_CONFIRMATION', 'action': 'HOLD'}

    # Bearish PUT
    if price < lower:
        if cloud['isBearish'] and adx['isBearish']:
            return {
                'signal': 'PUT',
                'action': 'SELL',
                'reason': 'Price < Cloud + Bearish Cloud + -DI > +DI'
            }
        return {'signal': 'AWAITING_CONFIRMATION', 'action': 'HOLD'}

    return {'signal': 'NEUTRAL', 'action': 'HOLD'}

# Run checks
candles = [{'time': i*60, 'open': 100+i, 'high': 102+i, 'low': 99+i, 'close': 101+i} for i in range(30)]
ichi = calculate_ichimoku(candles, displacement=0)
assert ichi['tenkan'] == 127.5, f"Expected 127.5, got {ichi['tenkan']}"
assert ichi['kijun'] == 125, f"Expected 125, got {ichi['kijun']}"
assert ichi['spanA'] == 126.25, f"Expected 126.25, got {ichi['spanA']}"
assert ichi['spanB'] == 120, f"Expected 120, got {ichi['spanB']}"

# Golden Rule check
inside_candles = [{'time': i*60, 'open': 120, 'high': 130, 'low': 110, 'close': 120} for i in range(40)]
res = evaluate_strategy(inside_candles, displacement=0)
assert res['signal'] == 'IN_CLOUD' and res['action'] == 'DO_NOT_TRADE', "Failed Golden Rule"

print("✓ Python Strategy Verification Passed 100%!")
