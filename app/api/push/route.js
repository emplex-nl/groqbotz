import { json, withUser } from '@/lib/api';
import { db, now } from '@/lib/db';
import { notify, vapid } from '@/lib/push';

export const runtime = 'nodejs';

// GET -> {publicKey}   POST {subscription, test?} saves this device (and sends a test)   DELETE {endpoint} forgets it
export const GET = () => withUser(async () => json({ publicKey: (await vapid()).publicKey }));
export const POST = (req) => withUser(async (userId) => {
  const { subscription: s } = await req.json().catch(() => ({}));
  if (!s?.endpoint || !/^https:\/\//.test(s.endpoint) || !s.keys?.p256dh || !s.keys?.auth) return json({ error: 'Ongeldige aanmelding' }, 400);
  await db().execute({ sql: 'INSERT INTO push_subs(endpoint,user_id,sub,created_at) VALUES(?,?,?,?) ON CONFLICT(endpoint) DO UPDATE SET user_id=excluded.user_id, sub=excluded.sub', args: [s.endpoint, userId, JSON.stringify({ endpoint: s.endpoint, keys: s.keys }), now()] });
  const sent = await notify(userId, { title: 'groqbotz', body: 'Meldingen staan aan.' });
  return json({ ok: true, sent });
});
export const DELETE = (req) => withUser(async (userId) => {
  const { endpoint } = await req.json().catch(() => ({}));
  await db().execute({ sql: 'DELETE FROM push_subs WHERE endpoint=? AND user_id=?', args: [String(endpoint || ''), userId] });
  return json({ ok: true });
});
