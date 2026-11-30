// Minimal MCP client for remote servers over Streamable HTTP (JSON or SSE responses). Runs on the edge runtime.

const PRIVATE = /^(localhost|.*\.local|.*\.internal|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.|\[?::1\]?|\[?f[cd][0-9a-f]{2}:)/i;

export function checkUrl(raw) {
  let u;
  try { u = new URL(String(raw || '').trim()); } catch { throw new Error('Ongeldige URL'); }
  if (u.protocol !== 'https:') throw new Error('Alleen https-adressen zijn toegestaan');
  if (PRIVATE.test(u.hostname)) throw new Error('Dit adres is niet toegestaan');
  if (u.username || u.password) throw new Error('Zet geen wachtwoord in de URL');
  return u.toString();
}

async function rpc(url, auth, session, body, timeoutMs = 20000) {
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', 'MCP-Protocol-Version': '2025-06-18' };
  if (auth) headers.Authorization = /^(bearer|basic) /i.test(auth) ? auth : `Bearer ${auth}`;
  if (session) headers['Mcp-Session-Id'] = session;
  const r = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(timeoutMs), redirect: 'manual' });
  if (r.status >= 300 && r.status < 400) throw new Error('De MCP-server stuurt door naar een ander adres');
  const sid = r.headers.get('mcp-session-id') || session || '';
  if (body.id === undefined) return { sid };
  if (r.status === 401 || (r.status === 403 && !(r.headers.get('content-type') || '').includes('json'))) { const e = new Error('De server vraagt om inloggen. Voeg een token toe.'); e.status = 401; e.www = r.headers.get('www-authenticate') || ''; throw e; }
  if (!r.ok && r.status !== 403) throw new Error(`MCP-server gaf ${r.status}`);
  const text = await r.text();
  let msg;
  if ((r.headers.get('content-type') || '').includes('text/event-stream')) {
    for (const line of text.split('\n')) {
      if (!line.startsWith('data:')) continue;
      try { const j = JSON.parse(line.slice(5).trim()); if (j.id === body.id) msg = j; } catch { /* skip */ }
    }
  } else { try { msg = JSON.parse(text); } catch { /* handled below */ } }
  if (!msg) throw new Error('Onleesbaar antwoord van de MCP-server');
  if (msg.error) throw new Error(msg.error.message || 'MCP-fout');
  return { sid, result: msg.result };
}

async function open(url, auth) {
  const init = await rpc(url, auth, '', { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'groqbotz', version: '1.0' } } });
  await rpc(url, auth, init.sid, { jsonrpc: '2.0', method: 'notifications/initialized' }).catch(() => {});
  return { sid: init.sid, info: init.result?.serverInfo || {} };
}

// Keep a tool's input schema small: the model pays for every character on each message.
const KEEP = ['type', 'required', 'enum', 'format', 'default', 'minimum', 'maximum'];
function slim(s, depth = 0) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return undefined;
  if (depth > 4) return {};
  const o = {};
  for (const k of KEEP) if (s[k] !== undefined) o[k] = k === 'enum' && Array.isArray(s[k]) ? s[k].slice(0, 40) : s[k];
  if (typeof s.description === 'string') o.description = s.description.slice(0, depth ? 140 : 0) || undefined;
  if (s.properties && typeof s.properties === 'object') { o.properties = {}; for (const [k, v] of Object.entries(s.properties).slice(0, 30)) o.properties[k] = slim(v, depth + 1) || {}; }
  if (s.items) o.items = slim(s.items, depth + 1) || {};
  for (const k of ['anyOf', 'oneOf']) if (Array.isArray(s[k])) o[k] = s[k].slice(0, 6).map((v) => slim(v, depth + 1) || {});
  if (depth === 0 && o.type !== 'object') { o.type = 'object'; o.properties = o.properties || {}; }
  return o;
}

export async function mcpListTools(rawUrl, auth) {
  const url = checkUrl(rawUrl);
  const { sid, info } = await open(url, auth);
  const { result } = await rpc(url, auth, sid, { jsonrpc: '2.0', id: 2, method: 'tools/list' });
  const tools = (result?.tools || []).slice(0, 40).map((t) => ({ name: String(t.name), description: String(t.description || '').slice(0, 400), inputSchema: slim(t.inputSchema) || { type: 'object', properties: {} } }));
  return { tools, serverName: info.title || info.name || '' };
}

export async function mcpCallTool(rawUrl, auth, name, args) {
  const url = checkUrl(rawUrl);
  const { sid } = await open(url, auth);
  const { result } = await rpc(url, auth, sid, { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name, arguments: args || {} } }, 45000);
  const text = (result?.content || []).map((c) => (c.type === 'text' ? c.text : `[${c.type}]`)).join('\n') || JSON.stringify(result?.structuredContent || {});
  return (result?.isError ? 'FOUT: ' : '') + text.slice(0, 8000);
}
