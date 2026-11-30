import { clip, json, withUser } from '@/lib/api';
import { SHOP_MCPS } from '@/lib/catalog';
import { db, now, parse, uid } from '@/lib/db';
import { checkUrl, mcpListTools } from '@/lib/mcp';
import { GOOGLE, begin, discover, register } from '@/lib/oauth';
import { publicAddon } from '@/lib/shape';

export const runtime = 'nodejs'; // same runtime the MCP/OAuth code is tested in
export const maxDuration = 60;

export const GET = () => withUser(async (userId) => {
  const rows = (await db().execute({ sql: 'SELECT * FROM addons WHERE user_id=? ORDER BY created_at', args: [userId] })).rows;
  return json({ addons: rows.map(publicAddon) });
});

// POST {kind:'skill', name, description, icon, prompt, slug?} or {kind:'mcp', name, description, icon, url, auth?, slug?}
// For an MCP server that needs a login the answer is {authUrl}: send the user there; /api/mcp/callback finishes it.
export const POST = (req) => withUser(async (userId) => {
  const b = await req.json().catch(() => ({}));
  const kind = b.kind === 'mcp' ? 'mcp' : b.kind === 'skill' ? 'skill' : '';
  const slug = clip(b.slug, 40);
  let cat = kind === 'mcp' ? SHOP_MCPS.find((m) => m.slug === slug) : null; // catalog entries: trust our own data, not the request
  if (!kind || !clip(cat?.name || b.name, 40) && !b.reconnect) return json({ error: 'Naam en soort zijn verplicht' }, 400);
  const count = (await db().execute({ sql: 'SELECT count(*) AS n FROM addons WHERE user_id=?', args: [userId] })).rows[0].n;
  if (count >= 80) return json({ error: 'Maximaal 80 uitbreidingen' }, 400);
  // An existing row with this slug: finished -> refuse, unless the user asks to sign in again (keeps its id and switches).
  const old = b.reconnect
    ? (await db().execute({ sql: "SELECT * FROM addons WHERE user_id=? AND id=? AND kind='mcp'", args: [userId, String(b.reconnect)] })).rows[0]
    : slug ? (await db().execute({ sql: 'SELECT * FROM addons WHERE user_id=? AND slug=?', args: [userId, slug] })).rows[0] : null;
  if (b.reconnect && !old) return json({ error: 'Niet gevonden' }, 404);
  const oldCfg = old ? parse(old.config) : {};
  if (old && !b.reconnect && !oldCfg.pending) return json({ error: 'Deze staat er al' }, 409);
  if (old?.slug) cat = SHOP_MCPS.find((m) => m.slug === old.slug) || cat;
  let config; let authUrl;
  if (kind === 'skill') {
    const prompt = clip(b.prompt, 3000);
    if (!prompt) return json({ error: 'Een skill heeft instructies nodig' }, 400);
    config = { prompt };
  } else {
    try {
      const url = checkUrl(cat?.url || oldCfg.url || b.url);
      const auth = clip(b.auth, 600);
      const redirectUri = `${new URL(req.url).origin}/api/mcp/callback`;
      if (cat?.google) {
        // Client: typed in now, else the one this user already used for another Google service, else the app's own.
        const prev = (await db().execute({ sql: "SELECT config FROM addons WHERE user_id=? AND kind='mcp' AND config LIKE '%oauth2.googleapis.com%'", args: [userId] })).rows.map((r) => parse(r.config).oauth).find((o) => o?.client_secret);
        const client = b.client_id && b.client_secret ? { client_id: clip(b.client_id, 200), client_secret: clip(b.client_secret, 200) }
          : prev ? { client_id: prev.client_id, client_secret: prev.client_secret }
            : process.env.GOOGLE_OAUTH_CLIENT_ID ? { client_id: process.env.GOOGLE_OAUTH_CLIENT_ID, client_secret: process.env.GOOGLE_OAUTH_CLIENT_SECRET || '' }
              : parse((await db().execute("SELECT value FROM app_config WHERE key='google_oauth'")).rows[0]?.value);
        if (!client.client_id || !client.client_secret) return json({ error: 'Google vraagt een eigen OAuth-client', needsClient: true, redirectUri }, 400);
        const s = await begin({ meta: GOOGLE, client, redirectUri, scope: cat.google.join(' '), extra: { access_type: 'offline', prompt: 'consent' } });
        config = { url, tools: [], pending: true, oauth: s.oauth }; authUrl = s.authUrl;
      } else {
        try {
          const { tools } = await mcpListTools(url, auth);
          if (!tools.length) return json({ error: 'Deze server biedt geen tools aan' }, 400);
          config = { url, auth, tools, checked_at: now() };
        } catch (e) {
          if (e.status !== 401 || auth) throw e;
          const d = await discover(url, e.www);
          const client = await register(d.meta, redirectUri);
          const s = await begin({ meta: d.meta, client, redirectUri, scope: d.scopes.slice(0, 30).join(' '), resource: d.resource });
          config = { url, tools: [], pending: true, oauth: s.oauth }; authUrl = s.authUrl;
        }
      }
    } catch (e) { console.error('mcp connect failed', slug || b.url, e); return json({ error: `Verbinden mislukt: ${e.message}` }, 400); }
  }
  const row = { id: old?.id || uid(), user_id: userId, kind, slug: old?.slug || slug, name: clip(cat?.name || old?.name || b.name, 40), description: clip(cat?.description || old?.description || b.description, 160),
    icon: clip(cat ? `logo:${cat.logo}` : old?.icon || b.icon, 60), config: JSON.stringify(config), is_global: old ? old.is_global : b.is_global ? 1 : 0, created_at: old?.created_at || now() };
  await db().batch([
    { sql: 'DELETE FROM addons WHERE id=? AND user_id=?', args: [row.id, userId] },
    { sql: 'INSERT INTO addons(id,user_id,kind,slug,name,description,icon,config,is_global,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)',
      args: [row.id, row.user_id, row.kind, row.slug, row.name, row.description, row.icon, row.config, row.is_global, row.created_at] },
  ], 'write');
  return json({ addon: publicAddon(row), ...(authUrl ? { authUrl } : {}) }, 201);
});
