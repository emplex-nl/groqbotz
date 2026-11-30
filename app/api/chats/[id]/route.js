import { json, withUser } from '@/lib/api';
import { db, parse } from '@/lib/db';

export const runtime = 'edge';

export const GET = (_req, { params }) => withUser(async (userId) => {
  const { id } = await params;
  const chat = (await db().execute({ sql: 'SELECT id, bot_id, title FROM chats WHERE id=? AND user_id=?', args: [id, userId] })).rows[0];
  if (!chat) return json({ error: 'Niet gevonden' }, 404);
  const messages = (await db().execute({ sql: 'SELECT id, role, content, meta, created_at FROM messages WHERE chat_id=? ORDER BY created_at', args: [id] })).rows
    .map((m) => ({ ...m, meta: parse(m.meta, null) }));
  return json({ chat, messages });
});

export const DELETE = (_req, { params }) => withUser(async (userId) => {
  const { id } = await params;
  const own = (await db().execute({ sql: 'SELECT 1 FROM chats WHERE id=? AND user_id=?', args: [id, userId] })).rows.length;
  if (!own) return json({ error: 'Niet gevonden' }, 404);
  await db().batch([{ sql: 'DELETE FROM messages WHERE chat_id=?', args: [id] }, { sql: 'DELETE FROM chats WHERE id=?', args: [id] }], 'write');
  return json({ ok: true });
});
