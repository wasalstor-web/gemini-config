#!/usr/bin/env node
// Stdio-to-HTTP MCP proxy for BrowserOS
const BROWSEROS_URL = 'http://localhost:9200/mcp';
let sessionId = null;

async function sendRequest(body) {
  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json, text/event-stream',
  };
  if (sessionId) headers['Mcp-Session-Id'] = sessionId;

  const res = await fetch(BROWSEROS_URL, { method: 'POST', headers, body: JSON.stringify(body) });
  const sid = res.headers.get('mcp-session-id');
  if (sid) sessionId = sid;
  const text = await res.text();
  return text;
}

process.stdin.setEncoding('utf8');
let buffer = '';

process.stdin.on('data', (chunk) => {
  buffer += chunk;
  const lines = buffer.split('\n');
  buffer = lines.pop();
  for (const line of lines) {
    if (!line.trim()) continue;
    try {
      const msg = JSON.parse(line);
      sendRequest(msg).then((response) => {
        if (response && response.trim()) {
          process.stdout.write(response.trim() + '\n');
        }
      }).catch((err) => {
        process.stdout.write(JSON.stringify({
          jsonrpc: '2.0', id: msg.id || null,
          error: { code: -32603, message: err.message }
        }) + '\n');
      });
    } catch {}
  }
});
