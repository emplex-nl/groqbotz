// Web push for the installed app. VAPID keys live in app_config key 'vapid' = {publicKey, privateKey}; made on first use.
import * as webpush from 'web-push';
import { db, parse } from './db';

let keys;
export async function vapid() {
  if (!keys) {
    keys = parse((await db().execute("SELECT value FROM app_config WHERE key='vapid'")).rows[0]?.value, null);
    if (!keys?.privateKey) {
      const fresh = webpush.generateVAPIDKeys();
      await db().execute({ sql: "INSERT INTO app_config(key,value) VALUES('vapid',?) ON CONFLICT(key) DO NOTHING", args: [JSON.stringify(fresh)] });
      keys = parse((await db().execute("SELECT value FROM app_config WHERE key='vapid'")).rows[0]?.value, fresh);
    }
  }
  return keys;
}

// Send one notification to every device of a user; forgets devices that unsubscribed.
export async function notify(userId, { title, body, url = '/' }) {
  const subs = (await db().execute({ sql: 'SELECT endpoint, sub FROM push_subs WHERE user_id=?', args: [userId] })).rows;
  if (!subs.length) return 0;
  const k = await vapid();
  let sent = 0;
  await Promise.all(subs.map(async (s) => {
    try {
      await webpush.sendNotification(parse(s.sub), JSON.stringify({ title: String(title).slice(0, 80), body: String(body).slice(0, 180), url }),
        { vapidDetails: { subject: process.env.PUSH_CONTACT || `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || 'example.com'}`, publicKey: k.publicKey, privateKey: k.privateKey }, TTL: 3600 });
      sent++;
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) await db().execute({ sql: 'DELETE FROM push_subs WHERE endpoint=?', args: [s.endpoint] }).catch(() => {});
      else console.error('push failed', e.statusCode, e.body || e.message);
    }
  }));
  return sent;
}
