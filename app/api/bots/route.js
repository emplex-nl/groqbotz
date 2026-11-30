import { clip, json, withUser } from '@/lib/api';
import { db, now, uid } from '@/lib/db';
import { DEFAULT_MODEL, STARTER_BOTS, isModel } from '@/lib/models';
import { cleanConfig, publicBot } from '@/lib/shape';

export const runtime = 'edge';

const INSERT = 'INSERT INTO bots(id,user_id,name,emoji,description,system_prompt,model,created_at,config) VALUES(?,?,?,?,?,?,?,?,?)';

export const GET = () => withUser(async (userId) => {
  let rows = (await db().execute({ sql: 'SELECT * FROM bots WHERE user_id=? ORDER BY created_at', args: [userId] })).rows;
  if (!rows.length) {
    const t = now();
    await db().batch(STARTER_BOTS.map((b, i) => ({ sql: INSERT, args: [uid(), userId, b.name, b.emoji, b.description, b.system_prompt, b.model, t + i, JSON.stringify(cleanConfig(b.config))] })), 'write');
    rows = (await db().execute({ sql: 'SELECT * FROM bots WHERE user_id=? ORDER BY created_at', args: [userId] })).rows;
  }
  // The newest chat of each bot: picking a bot opens it straight away.
  const last = (await db().execute({ sql: 'SELECT c.bot_id, c.id, c.title, c.updated_at FROM chats c WHERE c.user_id=? AND c.updated_at=(SELECT max(updated_at) FROM chats WHERE bot_id=c.bot_id AND user_id=c.user_id)', args: [userId] })).rows;
  const byBot = Object.fromEntries(last.map((c) => [c.bot_id, { id: c.id, title: c.title, updated_at: Number(c.updated_at) }]));
  return json({ bots: rows.map((r) => ({ ...publicBot(r), last_chat: byBot[r.id] || null })) });
});

export const POST = (req) => withUser(async (userId) => {
  const b = await req.json().catch(() => ({}));
  const name = clip(b.name, 40);
  if (!name) return json({ error: 'Naam is verplicht' }, 400);
  const count = (await db().execute({ sql: 'SELECT count(*) AS n FROM bots WHERE user_id=?', args: [userId] })).rows[0].n;
  if (count >= 30) return json({ error: 'Maximaal 30 bots' }, 400);
  const bot = { id: uid(), user_id: userId, name, emoji: clip(b.emoji, 60) || 'agent-avatar:lobot:geekblue', description: clip(b.description, 120),
    system_prompt: clip(b.system_prompt, 4000), model: isModel(b.model) ? b.model : DEFAULT_MODEL, created_at: now(), config: JSON.stringify(cleanConfig(b.config)) };
  await db().execute({ sql: INSERT, args: [bot.id, bot.user_id, bot.name, bot.emoji, bot.description, bot.system_prompt, bot.model, bot.created_at, bot.config] });
  return json({ bot: publicBot(bot) }, 201);
});
