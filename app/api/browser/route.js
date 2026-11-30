import { json, withUser } from '@/lib/api';
import { browserConfigured, closeSession, currentSession, liveUrl, openSession } from '@/lib/browser';
import { db } from '@/lib/db';

export const runtime = 'nodejs';

const owns = async (userId, botId) => !!(await db().execute({ sql: 'SELECT 1 FROM bots WHERE id=? AND user_id=?', args: [botId, userId] })).rows.length;
const view = async (s) => (s ? { live: await liveUrl(s.id).catch(() => ''), keepAlive: s.keepAlive } : null);

// GET ?botId= -> {configured, session: {live, keepAlive} | null}   POST {botId} starts the browser   DELETE ?botId= closes it
export const GET = (req) => withUser(async (userId) => {
  const botId = new URL(req.url).searchParams.get('botId') || '';
  if (!(await browserConfigured())) return json({ configured: false, session: null });
  return json({ configured: true, session: await view(await currentSession(userId, botId)) });
});
export const POST = (req) => withUser(async (userId) => {
  const { botId } = await req.json().catch(() => ({}));
  if (!(await owns(userId, String(botId || '')))) return json({ error: 'Bot niet gevonden' }, 404);
  try { return json({ configured: true, session: await view(await openSession(userId, String(botId))) }); } catch (e) { console.error('browser start', e); return json({ error: e.message }, 400); }
});
export const DELETE = (req) => withUser(async (userId) => {
  await closeSession(userId, new URL(req.url).searchParams.get('botId') || '');
  return json({ ok: true });
});
