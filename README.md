# Pocket Option Strategy Scanner & Trading Terminal (Ichimoku + ADX)
### Dedicated 24/7 OTC Market Scanner, Standalone Terminal, and Auto Indicator Configurator

This system provides a complete trading companion for **Pocket Option** based on the breakout strategy from the video:
> **"One Pocket Option Rule That Completely Ended My Losing Streak — Honest Breakdown"**

---

## 🚀 3 Ways to Use It

### 1. 🖥️ Standalone Strategy Terminal (Dedicated Separate Link)
*(Best experience! Clean, high-performance charting without clutter from the broker's DOM)*
* **Open via Extension**: Click the extension icon in Chrome and click **"🖥️ Open Standalone Strategy Terminal (Separate Link)"**.
* **Or Run Local Server**: In terminal run:
  ```bash
  python3 server.py
  ```
  and open `http://localhost:8080/dashboard.html`.
* **Features**:
  * **Interactive Candlestick Chart (1M)** with custom crosshair, price scale, and time scale.
  * **Plots the Ichimoku Cloud (5, 10, 20)**: Turquoise Span A line, Yellow Span B line, and colored cloud fill area!
  * **Plots ADX (7)**: Sub-chart with Green line (+DI) and Red line (-DI).
  * **24/7 OTC Scanner Sidebar**: Real-time table of all OTC pairs with live payouts (up to 92%), cloud status, and signals.
  * **1M Candle Countdown Timer** (`00:23` remaining until candle close).
  * **Live Pocket Option Data Bridge**: Taps directly into the live ticks and candles from your browser session using `BroadcastChannel` with sub-millisecond latency!
  * **"⚡ Trade on Pocket Option"**: 1-click button to jump to Pocket Option to take the trade.

---

### 2. ⚡ In-Page HUD with Auto-Indicator Configurator
*(Overlay directly inside Pocket Option)*
* **Load Unpacked Extension**:
  1. Go to `chrome://extensions/` in Chrome, Brave, Edge, or Opera.
  2. Enable **Developer mode** (top-right).
  3. Click **Load unpacked** and select: `/home/zab/Desktop/pocket`.
  4. Open [Pocket Option](https://pocketoption.com/) (or refresh your existing tab).
* **Automatic Indicator & Chart Setup**:
  * Click the **"⚡ Auto-Setup Chart & Indicators"** button (on the HUD or in the Popup).
  * Automatically sets chart to **Japanese Candlesticks (1 Minute)**.
  * Automatically adds and configures **Ichimoku Kinko Hyo (5, 10, 20)**.
  * Automatically adds and configures **ADX (7)**.
* **Multi-Tab Monitoring**:
  * Click **"🚀 Open Top 4 OTC Tabs & Monitor"** to open and monitor the top 4 highest-paying OTC pairs simultaneously in background tabs.
  * Background tabs sync signals and notify you with audio, voice, and desktop notifications whenever a CALL or PUT setup forms!

---

### 3. 🧩 1-Click Tampermonkey Userscript
* If you trade on mobile/tablet (Kiwi Browser) or prefer not using developer mode:
  1. Open [Tampermonkey](https://www.tampermonkey.net/).
  2. Create a new script, paste [`userscript/pocket_option_scanner.user.js`](file:///home/zab/Desktop/pocket/userscript/pocket_option_scanner.user.js), and save.
  3. Open Pocket Option!

---

## 🎯 The Strategy Breakdown (From the Video)

* **Timeframe & Expiry**: **1-Minute (M1)** candles with **1-Minute** trade expiration.
* **Indicator 1 (Ichimoku Cloud)**:
  * Tenkan-sen: `5`
  * Kijun-sen: `10`
  * Senkou Span B: `20`
  * Span A (Turquoise) vs Span B (Yellow)
* **Indicator 2 (ADX)**:
  * DI Length: `7`
  * +DI (Green line) vs -DI (Red line)
* **🚫 Golden Rule #1**: **Inside the Cloud = NO TRADE**. Eliminates consolidation whipsaws.
* **🟢 CALL (BUY 1M)**: Price closes **above** the cloud + **Bullish** cloud (Span A > B) + **+DI > -DI** (Green above Red).
* **🔴 PUT (SELL 1M)**: Price closes **below** the cloud + **Bearish** cloud (Span A < B) + **-DI > +DI** (Red above Green).

---

## 🔔 Audio & Voice Alerts
* **CALL Alert**: Rising major chords + Voice callout (*"Call on AUD/NZD OTC"*).
* **PUT Alert**: Descending punchy chords + Voice callout (*"Put on AUD/NZD OTC"*).
* Zero external audio dependencies — 100% offline using native Web Audio & Web Speech synthesis.
