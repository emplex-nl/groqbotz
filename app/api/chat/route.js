import { clip, json, withUser } from '@/lib/api';
import { db, now, uid } from '@/lib/db';
import { runTurn } from '@/lib/turn';

export const runtime = 'nodejs'; // same runtime the MCP/OAuth code is tested in
export const maxDuration = 60;

const HISTORY = 30; // messages sent to the model as context

// POST {botId, chatId?, message} -> NDJSON stream: {t:'d',v:text} {t:'tool',kind,label} {t:'err',v}. Header X-Chat-Id.
export const POST = (req) => withUser(async (userId) => {
  const body = await req.json().catch(() => ({}));
  const message = clip(body.message, 8000);
  if (!message) return json({ error: 'Leeg bericht' }, 400);
  const [botsR, addonsR] = await db().batch([
    { sql: 'SELECT * FROM bots WHERE user_id=? ORDER BY created_at', args: [userId] },
    { sql: 'SELECT * FROM addons WHERE user_id=?', args: [userId] },
  ], 'read');
  const bots = botsR.rows; const addons = addonsR.rows;
  const bot = bots.find((b) => b.id === String(body.botId || ''));
  if (!bot) return json({ error: 'Bot niet gevonden' }, 404);

  let chatId = body.chatId ? String(body.chatId) : '';
  const t = now();
  if (chatId) {
    const chat = (await db().execute({ sql: 'SELECT 1 FROM chats WHERE id=? AND user_id=? AND bot_id=?', args: [chatId, userId, bot.id] })).rows[0];
    if (!chat) return json({ error: 'Chat niet gevonden' }, 404);
  } else {
    chatId = uid();
    await db().execute({ sql: 'INSERT INTO chats(id,user_id,bot_id,title,created_at,updated_at) VALUES(?,?,?,?,?,?)', args: [chatId, userId, bot.id, message.replace(/\s+/g, ' ').slice(0, 60), t, t] });
  }
  const prior = (await db().execute({ sql: 'SELECT role, content FROM messages WHERE chat_id=? ORDER BY created_at DESC LIMIT ?', args: [chatId, HISTORY] })).rows.reverse();
  await db().batch([
    { sql: 'INSERT INTO messages(id,chat_id,role,content,created_at) VALUES(?,?,?,?,?)', args: [uid(), chatId, 'user', message, t] },
    { sql: 'UPDATE chats SET updated_at=? WHERE id=?', args: [t, chatId] },
  ], 'write');

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const emit = (o) => { try { controller.enqueue(enc.encode(JSON.stringify(o) + '\n')); } catch { /* the client stopped listening; keep going so the answer is saved */ } };
      const { text, used } = await runTurn({ userId, bot, bots, addons, prior, message, emit });
      if (text) await db().execute({ sql: 'INSERT INTO messages(id,chat_id,role,content,created_at,meta) VALUES(?,?,?,?,?,?)', args: [uid(), chatId, 'assistant', text, now(), used.length ? JSON.stringify({ tools: used }) : ''] }).catch((e) => console.error('save', e));
      try { controller.close(); } catch { /* already closed by the client */ }
    },
  });
  return new Response(stream, { headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Chat-Id': chatId } });
});
