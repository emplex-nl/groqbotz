import { json, withUser } from '@/lib/api';
import { db, now, parse } from '@/lib/db';
import { nextRun } from '@/lib/schedule';

export const runtime = 'nodejs';

// PUT {enabled} switches a task on or off; switching on plans the next run from now.
export const PUT = (req, { params }) => withUser(async (userId) => {
  const { id } = await params;
  const b = await req.json().catch(() => ({}));
  const t = (await db().execute({ sql: 'SELECT * FROM tasks WHERE id=? AND user_id=?', args: [id, userId] })).rows[0];
  if (!t) return json({ error: 'Niet gevonden' }, 404);
  const next = b.enabled ? nextRun(parse(t.schedule), now()) : Number(t.next_run);
  if (b.enabled && !next) return json({ error: 'Dit moment is al voorbij' }, 400);
  await db().execute({ sql: 'UPDATE tasks SET enabled=?, next_run=? WHERE id=?', args: [b.enabled ? 1 : 0, next, id] });
  return json({ ok: true });
});

export const DELETE = (_req, { params }) => withUser(async (userId) => {
  const { id } = await params;
  await db().execute({ sql: 'DELETE FROM tasks WHERE id=? AND user_id=?', args: [id, userId] });
  return json({ ok: true });
});
