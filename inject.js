/**
 * Pocket Option In-Page WebSocket Interceptor & Data Bridge
 * Injected into the page's MAIN world context to tap directly into live market feeds.
 * Broadcasts data across browser tabs via BroadcastChannel to the standalone dashboard.
 */

(function() {
  'use strict';

  if (window.__PO_SCANNER_INJECTED__) return;
  window.__PO_SCANNER_INJECTED__ = true;

  console.log('[PO Strategy Scanner] In-Page Hook initializing with Broadcast Bridge...');

  let activeWs = null;
  let activeSymbol = 'EURUSD_otc';
  const bridgeChannel = new BroadcastChannel('pocket_option_feed');

  // Hook window.WebSocket
  const OriginalWebSocket = window.WebSocket;

  window.WebSocket = function(...args) {
    const ws = new OriginalWebSocket(...args);
    const url = args[0] || '';

    // Only monitor Pocket Option market API sockets
    if (typeof url === 'string' && (url.includes('po.market') || url.includes('pocketoption') || url.includes('po.trade') || url.includes('socket.io'))) {
      activeWs = ws;
      console.log('[PO Strategy Scanner] Hooked Pocket Option WebSocket:', url);

      // Hook incoming messages
      ws.addEventListener('message', function(event) {
        try {
          handleIncomingMessage(event.data);
        } catch (err) {}
      });

      // Hook outgoing messages
      const originalSend = ws.send;
      ws.send = function(data) {
        try {
          handleOutgoingMessage(data);
        } catch (err) {}
        return originalSend.apply(this, arguments);
      };
    }

    return ws;
  };

  window.WebSocket.prototype = OriginalWebSocket.prototype;

  function postToExtension(type, payload) {
    window.postMessage({
      source: 'po-scanner-inject',
      type: type,
      payload: payload
    }, '*');
  }

  function handleIncomingMessage(rawData) {
    if (typeof rawData !== 'string') return;

    // Socket.IO message format: "42[eventName, data]"
    if (rawData.startsWith('42')) {
      const jsonStr = rawData.slice(2);
      let parsed;
      try {
        parsed = JSON.parse(jsonStr);
      } catch (e) {
        return;
      }

      if (!Array.isArray(parsed)) return;
      const [eventName, data] = parsed;

      // 1. Live Ticks Stream (updateStream)
      if (eventName === 'updateStream') {
        if (Array.isArray(data)) {
          if (Array.isArray(data[0])) {
            data.forEach(tick => {
              const [sym, timeMs, price] = tick;
              const p = parseFloat(price);
              postToExtension('TICK', { symbol: sym, time: timeMs, price: p });
              bridgeChannel.postMessage({ type: 'TICK', symbol: sym, price: p, time: timeMs });
            });
          } else {
            const [sym, timeMs, price] = data;
            const p = parseFloat(price);
            postToExtension('TICK', { symbol: sym, time: timeMs, price: p });
            bridgeChannel.postMessage({ type: 'TICK', symbol: sym, price: p, time: timeMs });
          }
        }
      }

      // 2. Historical Candles Data
      else if (eventName === 'loadHistoryPeriod' || eventName === 'candles' || eventName === 'history') {
        let symbol = activeSymbol;
        let candlesList = [];

        if (data && data.asset) symbol = data.asset;
        if (data && Array.isArray(data.candles)) candlesList = data.candles;
        else if (data && Array.isArray(data.data)) candlesList = data.data;
        else if (Array.isArray(data)) candlesList = data;

        if (candlesList.length > 0) {
          const normalized = candlesList.map(c => {
            if (Array.isArray(c)) {
              return {
                time: c[0] > 1e11 ? Math.floor(c[0] / 1000) : c[0],
                open: parseFloat(c[1]),
                close: parseFloat(c[2] !== undefined ? c[2] : c[1]),
                high: parseFloat(c[3] !== undefined ? c[3] : c[1]),
                low: parseFloat(c[4] !== undefined ? c[4] : c[1])
              };
            }
            return {
              time: c.time > 1e11 ? Math.floor(c.time / 1000) : c.time,
              open: parseFloat(c.open),
              high: parseFloat(c.high),
              low: parseFloat(c.low),
              close: parseFloat(c.close)
            };
          }).filter(c => !isNaN(c.close) && c.close > 0);

          postToExtension('CANDLES', { symbol: symbol, candles: normalized });
          bridgeChannel.postMessage({ type: 'CANDLES', symbol: symbol, candles: normalized });
        }
      }

      // 3. Payout Updates
      else if (eventName === 'payout' || eventName === 'assets' || eventName === 'updateAssets') {
        postToExtension('PAYOUTS', data);
      }
    }
  }

  function handleOutgoingMessage(data) {
    if (typeof data !== 'string') return;

    if (data.startsWith('42')) {
      try {
        const parsed = JSON.parse(data.slice(2));
        if (Array.isArray(parsed)) {
          const [event, payload] = parsed;
          if (event === 'changeSymbol' && payload && payload.asset) {
            activeSymbol = payload.asset;
            postToExtension('ACTIVE_SYMBOL_CHANGED', { symbol: activeSymbol });
            bridgeChannel.postMessage({ type: 'ACTIVE_SYMBOL', symbol: activeSymbol });
          }
        }
      } catch (e) {}
    }
  }

  // Listen for commands from content script or standalone dashboard
  window.addEventListener('message', function(event) {
    if (!event.data || event.data.source !== 'po-scanner-content') return;
    const { type, payload } = event.data;

    if (type === 'REQUEST_CANDLES' && activeWs && activeWs.readyState === WebSocket.OPEN) {
      const symbol = payload.symbol;
      const msg = JSON.stringify([
        'loadHistoryPeriod',
        {
          asset: symbol,
          index: Date.now(),
          time: Math.floor(Date.now() / 1000),
          offset: 100,
          period: 60
        }
      ]);
      try {
        activeWs.send('42' + msg);
      } catch (e) {}
    } else if (type === 'SWITCH_ASSET') {
      const symbol = payload.symbol;
      activeSymbol = symbol;
      if (activeWs && activeWs.readyState === WebSocket.OPEN) {
        try {
          activeWs.send('42' + JSON.stringify(['changeSymbol', { asset: symbol, period: 60 }]));
        } catch (e) {}
      }
    }
  });

  console.log('[PO Strategy Scanner] Hook & Broadcast Bridge active.');
})();
