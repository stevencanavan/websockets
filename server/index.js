import { WebSocketServer } from 'ws';

const PORT = process.env.PORT || 8080;
const wss = new WebSocketServer({ port: PORT });

let nextId = 1;
let tickCount = 0;
let feedStatus = 'live';
let statusSince = new Date().toISOString();

const prices = {
  AAPL: 214.12,
  MSFT: 486.33,
  TSLA: 298.54,
  NVDA: 164.72,
};

function sendJson(ws, message) {
  ws.send(JSON.stringify(message));
}

function nextPrice(value) {
  // Small random walk: change between -1% and +1% per tick.
  const pct = (Math.random() - 0.5) * 0.02;
  const updated = value * (1 + pct);
  return Number(updated.toFixed(2));
}

function broadcast(message) {
  for (const client of wss.clients) {
    if (client.readyState === client.OPEN) {
      sendJson(client, message);
    }
  }
}

function setFeedStatus(nextStatus) {
  if (nextStatus === feedStatus) return;

  feedStatus = nextStatus;
  statusSince = new Date().toISOString();

  broadcast({
    type: 'feed_status',
    status: feedStatus,
    since: statusSince,
  });
}

wss.on('connection', ws => {
  ws.id = String(nextId++);
  sendJson(ws, { type: 'welcome', id: ws.id });
  sendJson(ws, {
    type: 'feed_status',
    status: feedStatus,
    since: statusSince,
  });
  sendJson(ws, { type: 'stock_snapshot', prices });

  ws.on('message', data => {
    let message;

    try {
      message = JSON.parse(data.toString());
    } catch {
      sendJson(ws, { type: 'error', message: 'Message must be valid JSON.' });
      return;
    }

    if (message.type === 'echo') {
      sendJson(ws, { type: 'echo', from: ws.id, text: message.text || '' });
      return;
    }

    sendJson(ws, {
      type: 'error',
      message: "Unknown type. Use 'echo'.",
    });
  });
});

setInterval(() => {
  tickCount += 1;

  // Demo behavior: mostly live, briefly stale, then back to live.
  // 9 ticks live, 3 ticks stale, repeating.
  const nextStatus = tickCount % 12 < 9 ? 'live' : 'stale';
  setFeedStatus(nextStatus);

  for (const symbol of Object.keys(prices)) {
    prices[symbol] = nextPrice(prices[symbol]);
  }

  broadcast({
    type: 'stock_tick',
    at: new Date().toISOString(),
    prices,
  });
}, 1000);

console.log(`Simple WebSocket server running on ws://localhost:${PORT}`);
