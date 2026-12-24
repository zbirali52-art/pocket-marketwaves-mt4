# pocket-marketwaves-mt4

Pocket Option & MetaTrader 4 MarketWaves Suite — Custom MQL4 indicator, chart template, Chrome extension for live chart signals, and real...

![CI](https://github.com/zbirali52-art/pocket-marketwaves-mt4/actions/workflows/ci.yml/badge.svg) ![License](https://img.shields.io/badge/License-MIT-yellow.svg) ![Stack](https://img.shields.io/badge/Stack-Trading%20%2F%20MQL4-blue)

## Problem & Use Case

Pocket Option & MetaTrader 4 MarketWaves Suite — Custom MQL4 indicator, chart template, Chrome extension for live chart signals, and real... Built and maintained by `zbirali52-art` as a focused, production-oriented tool — see the architecture and original notes below for the exact workflow it serves.

## Architecture & Features

- `.env.example`
- `.github`
- `.gitignore`
- `LICENSE`
- `MarketWaves.tpl`
- `MarketWaves_Fractals.mq4`
- `README.md`

```mermaid
flowchart LR
    User[User / Operator]
    envexample[.env.example]
    github[.github]
    gitignore[.gitignore]
    LICENSE[LICENSE]
    MarketWavestpl[MarketWaves.tpl]
    MarketWavesFractalsmq4[MarketWaves_Fractals.mq4]
    READMEmd[README.md]
    User --> envexample
    envexample --> github
    github --> gitignore
    gitignore --> LICENSE
    LICENSE --> MarketWavestpl
    MarketWavestpl --> MarketWavesFractalsmq4
    MarketWavesFractalsmq4 --> READMEmd
```

## Tech Stack & Project Structure

- **Primary stack:** Trading / MQL4
- **License:** MIT

```
.github/
  workflows/
    ci.yml
engine/
  auto_configurator.js
  indicators.js
  market_scanner.js
  strategy.js
  tab_monitor.js
icons/
  icon.svg
  icon128.png
  icon16.png
  icon48.png
test/
  indicators.test.js
  verify_strategy.py
tests/
  test_structure.py
ui/
  audio.js
  overlay.css
  overlay.js
userscript/
  pocket_option_scanner.user.js
.env.example
.gitignore
background.js
content.js
dashboard.css
dashboard.html
dashboard.js
inject.js
launch_mt4.sh
LICENSE
manifest.json
MarketWaves.tpl
MarketWaves_Fractals.mq4
mt4_icon.png
popup.css
popup.html
popup.js
README.md
run_mt4_setup.sh
server.py
```

## Quick Start

```bash
python3 -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
cp .env.example .env   # fill in your values; never commit .env
python server.py
python -m pytest tests -q   # run the test suite
```
**MetaTrader 4:** copy each `.mq4` file into `MQL4/Indicators/` (or `MQL4/Experts/`),
compile it in MetaEditor (F7), then attach it to a chart and adjust the `input` parameters.
Pine Script files are pasted into TradingView's Pine Editor and added to a chart.

## Configuration

All configuration is via environment variables. Copy `.env.example` to `.env` and fill in values — real secrets are never committed.

## Roadmap / Security Notes

- Keep dependencies pinned and environment-variable driven; rotate any credential that was ever committed.
- Run the test suite and CI on every change; keep entrypoints (`index.html`, `manifest.json`, deployment configs) intact.

## Disclaimer

This software is provided for educational purposes only and is **not financial advice**. Trading involves substantial risk of loss. Always validate indicators on a demo account before risking capital.


## Original Project Documentation

# pocket-marketwaves-mt4

Pocket Option & MetaTrader 4 MarketWaves Suite — Custom MQL4 indicator, chart template, Chrome extension for live chart signals, and real-time trader dashboard.

![CI](https://github.com/zbirali52-art/pocket-marketwaves-mt4/actions/workflows/ci.yml/badge.svg) ![License](https://img.shields.io/badge/License-MIT-yellow.svg) ![Stack](https://img.shields.io/badge/Stack-Trading%20%2F%20MQL4-blue)

## Problem & Use Case

Pocket Option & MetaTrader 4 MarketWaves Suite — Custom MQL4 indicator, chart template, Chrome extension for live chart signals, and real-time trader dashboard. Built and maintained by `zbirali52-art` as a focused, production-oriented tool — see the architecture and original notes below for the exact workflow it serves.

## Architecture & Features

- `.env.example`
- `.github`
- `.gitignore`
- `LICENSE`
- `MarketWaves.tpl`
- `MarketWaves_Fractals.mq4`
- `README.md`

```mermaid
flowchart LR
    User[User / Operator]
    envexample[.env.example]
    github[.github]
    gitignore[.gitignore]
    LICENSE[LICENSE]
    MarketWavestpl[MarketWaves.tpl]
    MarketWavesFractalsmq4[MarketWaves_Fractals.mq4]
    READMEmd[README.md]
    User --> envexample
    envexample --> github
    github --> gitignore
    gitignore --> LICENSE
    LICENSE --> MarketWavestpl
    MarketWavestpl --> MarketWavesFractalsmq4
    MarketWavesFractalsmq4 --> READMEmd
```

## Tech Stack & Project Structure

- **Primary stack:** Trading / MQL4
- **License:** MIT

```
.github/
  workflows/
    ci.yml
engine/
  auto_configurator.js
  indicators.js
  market_scanner.js
  strategy.js
  tab_monitor.js
icons/
  icon.svg
  icon128.png
  icon16.png
  icon48.png
test/
  indicators.test.js
  verify_strategy.py
ui/
  audio.js
  overlay.css
  overlay.js
userscript/
  pocket_option_scanner.user.js
.env.example
.gitignore
background.js
content.js
dashboard.css
dashboard.html
dashboard.js
inject.js
launch_mt4.sh
LICENSE
manifest.json
MarketWaves.tpl
MarketWaves_Fractals.mq4
mt4_icon.png
popup.css
popup.html
popup.js
README.md
run_mt4_setup.sh
server.py
```

## Quick Start

```bash
python3 -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
cp .env.example .env   # fill in your values; never commit .env
python server.py
python -m pytest tests -q   # run the test suite
```
**MetaTrader 4:** copy each `.mq4` file into `MQL4/Indicators/` (or `MQL4/Experts/`),
compile it in MetaEditor (F7), then attach it to a chart and adjust the `input` parameters.
Pine Script files are pasted into TradingView's Pine Editor and added to a chart.

## Configuration

All configuration is via environment variables. Copy `.env.example` to `.env` and fill in values — real secrets are never committed.

## Roadmap / Security Notes

- Keep dependencies pinned and environment-variable driven; rotate any credential that was ever committed.
- Run the test suite and CI on every change; keep entrypoints (`index.html`, `manifest.json`, deployment configs) intact.

## Disclaimer

This software is provided for educational purposes only and is **not financial advice**. Trading involves substantial risk of loss. Always validate indicators on a demo account before risking capital.


## Original Project Documentation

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
  1. Go to `chrome://extensions/` in Ch

<!-- truncated in generated header pass -->
