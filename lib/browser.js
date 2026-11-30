// A cloud browser per bot (Browserbase). REST for sessions and the live view, plain CDP over WebSocket to drive the page.
// Key: env BROWSERBASE_API_KEY, or app_config key 'browserbase' = {api_key}.
import { db, now, parse } from './db';

const API = 'https://api.browserbase.com/v1';
let cached;
async function apiKey() {
  if (cached === undefined) cached = process.env.BROWSERBASE_API_KEY || parse((await db().execute("SELECT value FROM app_config WHERE key='browserbase'")).rows[0]?.value).api_key || '';
  return cached;
}
export const browserConfigured = async () => !!(await apiKey());

async function bb(path, init = {}) {
  const key = await apiKey();
  if (!key) throw new Error('De browser is nog niet ingesteld (Browserbase-sleutel ontbreekt)');
  const r = await fetch(API + path, { ...init, headers: { 'X-BB-API-Key': key, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(20000) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(d.message || d.error || `Browserbase gaf ${r.status}`); e.status = r.status; throw e; }
  return d;
}

// The running session of a bot, or null. Forgets sessions that have ended.
export async function currentSession(userId, botId) {
  const row = (await db().execute({ sql: 'SELECT * FROM browsers WHERE bot_id=? AND user_id=?', args: [botId, userId] })).rows[0];
  if (!row) return null;
  const s = await bb(`/sessions/${row.session_id}`).catch(() => null);
  if (s?.status === 'RUNNING') return { id: row.session_id, connectUrl: row.connect_url, keepAlive: !!s.keepAlive };
  await db().execute({ sql: 'DELETE FROM browsers WHERE bot_id=?', args: [botId] });
  return null;
}

export async function openSession(userId, botId) {
  const have = await currentSession(userId, botId);
  if (have) return have;
  const body = { timeout: 900, region: 'eu-central-1', browserSettings: { viewport: { width: 1280, height: 800 } } };
  let s;
  try { s = await bb('/sessions', { method: 'POST', body: JSON.stringify({ ...body, keepAlive: true }) }); } // stays open between messages (paid plans)
  catch (e) { if (e.status === 429) throw new Error('Te veel browsers tegelijk open; sluit er een of wacht even'); s = await bb('/sessions', { method: 'POST', body: JSON.stringify(body) }); }
  await db().execute({ sql: 'INSERT INTO browsers(bot_id,user_id,session_id,connect_url,updated_at) VALUES(?,?,?,?,?) ON CONFLICT(bot_id) DO UPDATE SET session_id=excluded.session_id, connect_url=excluded.connect_url, updated_at=excluded.updated_at',
    args: [botId, userId, s.id, s.connectUrl, now()] });
  return { id: s.id, connectUrl: s.connectUrl, keepAlive: !!s.keepAlive };
}

export async function closeSession(userId, botId) {
  const row = (await db().execute({ sql: 'SELECT * FROM browsers WHERE bot_id=? AND user_id=?', args: [botId, userId] })).rows[0];
  if (!row) return;
  await bb(`/sessions/${row.session_id}`, { method: 'POST', body: JSON.stringify({ status: 'REQUEST_RELEASE' }) }).catch(() => {});
  await db().execute({ sql: 'DELETE FROM browsers WHERE bot_id=?', args: [botId] });
}

// The embeddable, interactive live view of a session.
export async function liveUrl(sessionId) {
  const d = await bb(`/sessions/${sessionId}/debug`);
  const u = d.debuggerFullscreenUrl || d.pages?.[0]?.debuggerFullscreenUrl || '';
  return u ? `${u}${u.includes('?') ? '&' : '?'}navbar=false` : '';
}

// ---- driving the page ----
// Runs in the page: numbers what a person could click or type in, and returns a compact view of the page.
const LOOK = `(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 2 && r.height > 2 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const els = [...document.querySelectorAll('a[href],button,input:not([type=hidden]),textarea,select,[role=button],[role=link],[role=tab],[role=menuitem],[contenteditable=true]')].filter(vis).slice(0, 60);
  document.querySelectorAll('[data-gbz]').forEach((e) => e.removeAttribute('data-gbz'));
  const items = els.map((e, i) => { e.setAttribute('data-gbz', i); const t = (e.innerText || e.value || e.getAttribute('aria-label') || e.placeholder || e.name || '').replace(/\\s+/g, ' ').trim().slice(0, 60); return '[' + i + '] ' + e.tagName.toLowerCase() + (e.type ? ':' + e.type : '') + ' ' + t; });
  return 'URL: ' + location.href + '\\nTitel: ' + document.title + '\\n\\nTekst:\\n' + (document.body?.innerText || '').replace(/\\n{3,}/g, '\\n\\n').slice(0, 3500) + '\\n\\nElementen:\\n' + items.join('\\n');
})()`;

// One connection to a session for the length of one answer. Methods return text for the model.
export async function drive(session) {
  const ws = new WebSocket(session.connectUrl);
  await new Promise((ok, bad) => { ws.addEventListener('open', ok, { once: true }); ws.addEventListener('error', () => bad(new Error('Kan de browser niet bereiken')), { once: true }); });
  let seq = 0; const waiting = new Map(); const listeners = new Set();
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(typeof ev.data === 'string' ? ev.data : Buffer.from(ev.data).toString());
    if (m.id && waiting.has(m.id)) { const { ok, bad } = waiting.get(m.id); waiting.delete(m.id); if (m.error) bad(new Error(m.error.message)); else ok(m.result); } else for (const l of listeners) l(m);
  });
  const send = (method, params = {}, sessionId) => new Promise((ok, bad) => {
    const id = ++seq; waiting.set(id, { ok, bad }); ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    setTimeout(() => { if (waiting.delete(id)) bad(new Error('De browser reageert niet')); }, 30000);
  });
  const { targetInfos } = await send('Target.getTargets');
  let page = targetInfos.find((t) => t.type === 'page');
  if (!page) page = { targetId: (await send('Target.createTarget', { url: 'about:blank' })).targetId };
  const { sessionId: sid } = await send('Target.attachToTarget', { targetId: page.targetId, flatten: true });
  await send('Page.enable', {}, sid);
  const evaluate = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sid); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description?.split('\n')[0] || 'Fout op de pagina'); return r.result.value; };
  const settle = (ms = 1200) => new Promise((r) => setTimeout(r, ms));
  const look = async () => { for (let i = 0; i < 3; i++) { try { return await evaluate(LOOK); } catch { await settle(800); } } return 'De pagina is nog aan het laden; lees opnieuw.'; };
  const loaded = (ms) => new Promise((done) => { const l = (m) => { if (m.method === 'Page.loadEventFired' && m.sessionId === sid) { listeners.delete(l); done(); } }; listeners.add(l); setTimeout(() => { listeners.delete(l); done(); }, ms); });
  return {
    async open(url) {
      let u = String(url || '').trim(); if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
      const wait = loaded(15000);
      const r = await send('Page.navigate', { url: u }, sid);
      if (r.errorText) return `FOUT: ${r.errorText}`;
      await wait; await settle(600);
      return look();
    },
    read: look,
    debug: (x) => evaluate(x),
    async click(index) {
      const wait = loaded(2500);
      const r = await evaluate(`(() => { const e = document.querySelector('[data-gbz="${Number(index)}"]'); if (!e) return 'x'; e.scrollIntoView({ block: 'center' }); e.click(); return 'ok'; })()`);
      if (r !== 'ok') return 'FOUT: element niet gevonden; lees de pagina opnieuw.';
      await wait; await settle(500);
      return look();
    },
    async type(index, text, enter) {
      const r = await evaluate(`(() => { const e = document.querySelector('[data-gbz="${Number(index)}"]'); if (!e) return 'x'; e.scrollIntoView({ block: 'center' }); e.focus(); if ('value' in e) { e.select?.(); } return 'ok'; })()`);
      if (r !== 'ok') return 'FOUT: element niet gevonden; lees de pagina opnieuw.';
      await send('Input.insertText', { text: String(text || '') }, sid);
      if (enter) {
        const wait = loaded(6000);
        for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, ...(type === 'keyDown' ? { text: '\r' } : {}) }, sid);
        await wait;
        // Some pages ignore a synthetic Enter: submit the form the field belongs to when nothing happened.
        await evaluate(`(() => { const e = document.querySelector('[data-gbz="${Number(index)}"]'); if (e && e.form && document.activeElement === e) e.form.requestSubmit ? e.form.requestSubmit() : e.form.submit(); })()`).then(() => loaded(5000)).catch(() => {});
      }
      await settle(500);
      return look();
    },
    close() { try { ws.close(); } catch { /* already closed */ } },
  };
}
