const http = require('http');
const WebSocket = require('ws');

const port = process.env.PORT || 10000;
const server = http.createServer((req, res) => {
  res.writeHead(200);
  res.end('Tycoon server is live');
});

const wss = new WebSocket.Server({ server });
const players = new Map();

wss.on('connection', (ws) => {
  const id = Math.random().toString(36).substring(2, 9);
  players.set(id, { id, cash: 0, x: 0, y: 0 });

  ws.send(JSON.stringify({ type: 'init', id, players: Array.from(players.values()) }));

  ws.on('message', (raw) => {
    try {
      const data = JSON.parse(raw);
      if (data.type === 'update' && players.has(id)) {
        Object.assign(players.get(id), data.state);
        const payload = JSON.stringify({ type: 'sync', id, state: players.get(id) });
        wss.clients.forEach((client) => {
          if (client !== ws && client.readyState === WebSocket.OPEN) {
            client.send(payload);
          }
        });
      }
    } catch (e) {}
  });

  ws.on('close', () => {
    players.delete(id);
    const payload = JSON.stringify({ type: 'leave', id });
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) client.send(payload);
    });
  });
});

// heartbeat so Render doesnt drop active lobbies
setInterval(() => {
  wss.clients.forEach((ws) => {
    if (ws.readyState === WebSocket.OPEN) ws.ping();
  });
}, 25000);

server.listen(port, () => console.log(`Listening on ${port}`));