import { clip, json, withUser } from '@/lib/api';
import { db } from '@/lib/db';
import { DEFAULT_MODEL, isModel } from '@/lib/models';
import { cleanConfig, publicBot } from '@/lib/shape';

export const runtime = 'edge';

export const PUT = (req, { params }) => withUser(async (userId) => {
  const { id } = await params;
  const b = await req.json().catch(() => ({}));
  const name = clip(b.name, 40);
  if (!name) return json({ error: 'Naam is verplicht' }, 400);
  const r = await db().execute({ sql: 'UPDATE bots SET name=?, emoji=?, description=?, system_prompt=?, model=?, config=? WHERE id=? AND user_id=?',
    args: [name, clip(b.emoji, 60) || 'agent-avatar:lobot:geekblue', clip(b.description, 120), clip(b.system_prompt, 4000), isModel(b.model) ? b.model : DEFAULT_MODEL, JSON.stringify(cleanConfig(b.config)), id, userId] });
  if (!r.rowsAffected) return json({ error: 'Niet gevonden' }, 404);
  return json({ bot: publicBot((await db().execute({ sql: 'SELECT * FROM bots WHERE id=?', args: [id] })).rows[0]) });
});

export const DELETE = (_req, { params }) => withUser(async (userId) => {
  const { id } = await params;
  const own = (await db().execute({ sql: 'SELECT 1 FROM bots WHERE id=? AND user_id=?', args: [id, userId] })).rows.length;
  if (!own) return json({ error: 'Niet gevonden' }, 404);
  await db().batch([
    { sql: 'DELETE FROM messages WHERE chat_id IN (SELECT id FROM chats WHERE bot_id=? AND user_id=?)', args: [id, userId] },
    { sql: 'DELETE FROM chats WHERE bot_id=? AND user_id=?', args: [id, userId] },
    { sql: 'DELETE FROM tasks WHERE bot_id=? AND user_id=?', args: [id, userId] },
    { sql: 'DELETE FROM browsers WHERE bot_id=? AND user_id=?', args: [id, userId] },
    { sql: 'DELETE FROM bots WHERE id=? AND user_id=?', args: [id, userId] },
  ], 'write');
  return json({ ok: true });
});
