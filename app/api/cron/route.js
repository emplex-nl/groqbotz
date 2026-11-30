import { db, migrate, now, parse, uid } from '@/lib/db';
import { notify } from '@/lib/push';
import { nextRun } from '@/lib/schedule';
import { runTurn } from '@/lib/turn';

export const runtime = 'nodejs';
export const maxDuration = 60;

// Called every minute by an outside timer with "Authorization: Bearer <secret>" (app_config key cron_secret, or env CRON_SECRET).
// Runs the planned tasks that are due; each result lands as a message in the bot's latest chat.
async function run(req) {
  await migrate();
  const given = (req.headers.get('authorization') || '').replace(/^Bearer /i, '');
  const secret = process.env.CRON_SECRET || (await db().execute("SELECT value FROM app_config WHERE key='cron_secret'")).rows[0]?.value || '';
  if (!secret || given.length !== secret.length || given !== secret) return Response.json({ error: 'forbidden' }, { status: 403 });
  const t = now();
  const due = (await db().execute({ sql: 'SELECT * FROM tasks WHERE enabled=1 AND next_run<=? ORDER BY next_run LIMIT 3', args: [t] })).rows;
  const done = [];
  for (const task of due) {
    // Claim first, so a slow run or a second timer never runs the same task twice.
    const sched = parse(task.schedule);
    const next = sched.kind === 'once' ? null : nextRun(sched, t);
    const claim = await db().execute({ sql: 'UPDATE tasks SET next_run=?, enabled=?, last_run=? WHERE id=? AND next_run=?', args: [next || 0, next ? 1 : 0, t, task.id, task.next_run] });
    if (!claim.rowsAffected) continue;
    try {
      const [botsR, addonsR] = await db().batch([{ sql: 'SELECT * FROM bots WHERE user_id=? ORDER BY created_at', args: [task.user_id] }, { sql: 'SELECT * FROM addons WHERE user_id=?', args: [task.user_id] }], 'read');
      const bot = botsR.rows.find((b) => b.id === task.bot_id);
      if (!bot) { await db().execute({ sql: 'DELETE FROM tasks WHERE id=?', args: [task.id] }); continue; }
      let chatId = (await db().execute({ sql: 'SELECT id FROM chats WHERE user_id=? AND bot_id=? ORDER BY updated_at DESC LIMIT 1', args: [task.user_id, bot.id] })).rows[0]?.id;
      if (!chatId) { chatId = uid(); await db().execute({ sql: 'INSERT INTO chats(id,user_id,bot_id,title,created_at,updated_at) VALUES(?,?,?,?,?,?)', args: [chatId, task.user_id, bot.id, task.title.slice(0, 60), t, t] }); }
      const prior = (await db().execute({ sql: 'SELECT role, content FROM messages WHERE chat_id=? ORDER BY created_at DESC LIMIT 8', args: [chatId] })).rows.reverse();
      let err = '';
      const { text, used } = await runTurn({ userId: task.user_id, bot, bots: botsR.rows, addons: addonsR.rows, prior, unattended: true, emit: (o) => { if (o.t === 'err') err = o.v; },
        message: `Dit is je geplande taak "${task.title}". Voer hem nu uit en geef het resultaat direct aan de gebruiker, zonder terug te vragen.\n\n${task.prompt}` });
      const out = text || `De geplande taak is niet gelukt. ${err}`.trim();
      const at = now();
      await db().batch([
        { sql: 'INSERT INTO messages(id,chat_id,role,content,created_at,meta) VALUES(?,?,?,?,?,?)', args: [uid(), chatId, 'assistant', out, at, JSON.stringify({ tools: [{ kind: 'task', label: `Geplande taak: ${task.title}` }, ...used] })] },
        { sql: 'UPDATE chats SET updated_at=? WHERE id=?', args: [at, chatId] },
        { sql: 'UPDATE tasks SET last_result=? WHERE id=?', args: [text ? 'ok' : (err || 'mislukt').slice(0, 200), task.id] },
      ], 'write');
      await notify(task.user_id, { title: `${bot.name}: ${task.title}`, body: out.replace(/[#*_`>]/g, '').replace(/\s+/g, ' '), url: `/?bot=${bot.id}` }).catch((e) => console.error('notify', e));
      done.push(task.id);
    } catch (e) { console.error('task failed', task.id, e); await db().execute({ sql: 'UPDATE tasks SET last_result=? WHERE id=?', args: [String(e.message).slice(0, 200), task.id] }).catch(() => {}); }
  }
  return Response.json({ due: due.length, ran: done.length });
}
export const POST = run;
export const GET = run;
