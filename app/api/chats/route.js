import { json, withUser } from '@/lib/api';
import { db } from '@/lib/db';

export const runtime = 'edge';

export const GET = (req) => withUser(async (userId) => {
  const bot = new URL(req.url).searchParams.get('bot') || '';
  const rows = (await db().execute({ sql: 'SELECT id, bot_id, title, updated_at FROM chats WHERE user_id=? AND bot_id=? ORDER BY updated_at DESC LIMIT 50', args: [userId, bot] })).rows;
  return json({ chats: rows });
});
