import { json, withUser } from '@/lib/api';
import { db } from '@/lib/db';
import { publicAddon } from '@/lib/shape';

export const runtime = 'edge';

// PUT {is_global}: switch an add-on on or off for all bots.
export const PUT = (req, { params }) => withUser(async (userId) => {
  const { id } = await params;
  const b = await req.json().catch(() => ({}));
  const r = await db().execute({ sql: 'UPDATE addons SET is_global=? WHERE id=? AND user_id=?', args: [b.is_global ? 1 : 0, id, userId] });
  if (!r.rowsAffected) return json({ error: 'Niet gevonden' }, 404);
  return json({ addon: publicAddon((await db().execute({ sql: 'SELECT * FROM addons WHERE id=?', args: [id] })).rows[0]) });
});

export const DELETE = (_req, { params }) => withUser(async (userId) => {
  const { id } = await params;
  const r = await db().execute({ sql: 'DELETE FROM addons WHERE id=? AND user_id=?', args: [id, userId] });
  if (!r.rowsAffected) return json({ error: 'Niet gevonden' }, 404);
  return json({ ok: true });
});
