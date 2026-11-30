import { auth } from '@clerk/nextjs/server';
import { db, migrate, now, parse } from '@/lib/db';
import { mcpListTools } from '@/lib/mcp';
import { exchange } from '@/lib/oauth';

export const runtime = 'nodejs'; // same runtime the MCP/OAuth code is tested in
export const maxDuration = 60;

// The service sends the user back here after login: swap the code for tokens, read the tool list, finish the add-on.
export async function GET(req) {
  const u = new URL(req.url);
  const back = (q) => Response.redirect(`${u.origin}/?${new URLSearchParams(q)}`, 303);
  const { userId } = await auth();
  if (!userId) { console.error('mcp callback without session'); return back({ market: 'error', msg: 'Niet ingelogd' }); }
  const state = u.searchParams.get('state') || ''; const code = u.searchParams.get('code') || '';
  if (!/^[A-Za-z0-9_-]{20,}$/.test(state)) return back({ market: 'error', msg: 'Ongeldige terugkeer' });
  await migrate();
  const row = (await db().execute({ sql: "SELECT * FROM addons WHERE user_id=? AND kind='mcp' AND config LIKE ?", args: [userId, `%"state":"${state}"%`] })).rows[0];
  const c = row ? parse(row.config) : null;
  if (!row || c.oauth?.state !== state) return back({ market: 'error', msg: 'Deze inlogpoging is verlopen' });
  if (!code) { await db().execute({ sql: 'DELETE FROM addons WHERE id=?', args: [row.id] }); return back({ market: 'error', msg: `Inloggen bij ${row.name} geannuleerd` }); }
  try {
    const tok = await exchange(c.oauth, code);
    const oauth = { ...c.oauth, ...tok, verifier: '', state: '' };
    const { tools } = await mcpListTools(c.url, `Bearer ${tok.access_token}`);
    await db().execute({ sql: 'UPDATE addons SET config=? WHERE id=?', args: [JSON.stringify({ url: c.url, tools, oauth, checked_at: now() }), row.id] });
    return back({ market: 'ok', id: row.id, msg: `${row.name} verbonden: ${tools.length} tools` });
  } catch (e) {
    console.error('mcp callback failed', row.slug || c.url, e);
    await db().execute({ sql: 'DELETE FROM addons WHERE id=?', args: [row.id] });
    return back({ market: 'error', msg: `Verbinden met ${row.name} mislukt: ${String(e.message).slice(0, 120)}` });
  }
}
