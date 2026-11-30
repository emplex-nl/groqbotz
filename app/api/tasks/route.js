import { json, withUser } from '@/lib/api';
import { db, parse } from '@/lib/db';
import { describeSchedule } from '@/lib/schedule';

export const runtime = 'nodejs';

// GET ?botId= -> the planned tasks of that bot.
export const GET = (req) => withUser(async (userId) => {
  const botId = new URL(req.url).searchParams.get('botId') || '';
  const rows = (await db().execute({ sql: 'SELECT * FROM tasks WHERE user_id=? AND bot_id=? ORDER BY created_at', args: [userId, botId] })).rows;
  return json({ tasks: rows.map((t) => ({ id: t.id, title: t.title, prompt: t.prompt, when: describeSchedule(parse(t.schedule)), next_run: Number(t.next_run), last_run: Number(t.last_run), last_result: t.last_result, enabled: !!t.enabled })) });
});
