import { createClient } from '@libsql/client/web';

let client;
let ready;

export function db() {
  if (!client) client = createClient({ url: process.env.TURSO_DATABASE_URL, authToken: process.env.TURSO_AUTH_TOKEN });
  return client;
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS bots (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, name TEXT NOT NULL, emoji TEXT NOT NULL DEFAULT '🤖',
     description TEXT NOT NULL DEFAULT '', system_prompt TEXT NOT NULL DEFAULT '', model TEXT NOT NULL, created_at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS bots_user ON bots(user_id, created_at)`,
  `CREATE TABLE IF NOT EXISTS chats (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, bot_id TEXT NOT NULL, title TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS chats_user_bot ON chats(user_id, bot_id, updated_at)`,
  `CREATE TABLE IF NOT EXISTS messages (id TEXT PRIMARY KEY, chat_id TEXT NOT NULL, role TEXT NOT NULL, content TEXT NOT NULL, created_at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS messages_chat ON messages(chat_id, created_at)`,
  // Installed extras per user: kind 'skill' (config {prompt}) or 'mcp' (config {url, auth, tools}). is_global = on for every bot.
  `CREATE TABLE IF NOT EXISTS addons (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, kind TEXT NOT NULL, slug TEXT NOT NULL DEFAULT '', name TEXT NOT NULL,
     description TEXT NOT NULL DEFAULT '', icon TEXT NOT NULL DEFAULT '', config TEXT NOT NULL DEFAULT '{}', is_global INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS addons_user ON addons(user_id, created_at)`,
  // App-wide settings that are not in the environment, e.g. key 'google_oauth' = {client_id, client_secret}. Never sent to the browser.
  `CREATE TABLE IF NOT EXISTS app_config (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  // Planned work of a bot: schedule is JSON (see lib/schedule.js), next_run in ms. The cron route runs what is due.
  `CREATE TABLE IF NOT EXISTS tasks (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, bot_id TEXT NOT NULL, title TEXT NOT NULL, prompt TEXT NOT NULL, schedule TEXT NOT NULL,
     next_run INTEGER NOT NULL, last_run INTEGER NOT NULL DEFAULT 0, last_result TEXT NOT NULL DEFAULT '', enabled INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS tasks_due ON tasks(enabled, next_run)`,
  // Devices that get notifications.
  `CREATE TABLE IF NOT EXISTS push_subs (endpoint TEXT PRIMARY KEY, user_id TEXT NOT NULL, sub TEXT NOT NULL, created_at INTEGER NOT NULL)`,
  // The cloud browser session a bot is using right now.
  `CREATE TABLE IF NOT EXISTS browsers (bot_id TEXT PRIMARY KEY, user_id TEXT NOT NULL, session_id TEXT NOT NULL, connect_url TEXT NOT NULL, updated_at INTEGER NOT NULL)`,
];
// Columns added after v1; "duplicate column" on a second run is expected and ignored.
const ALTERS = [
  `ALTER TABLE bots ADD COLUMN config TEXT NOT NULL DEFAULT '{}'`,
  `ALTER TABLE messages ADD COLUMN meta TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE bots ADD COLUMN created_by TEXT NOT NULL DEFAULT ''`, // id of the bot that made this bot, '' = made by the user
];

export function migrate() {
  if (!ready) {
    ready = (async () => {
      await db().batch(SCHEMA, 'write');
      for (const sql of ALTERS) await db().execute(sql).catch(() => {});
    })().catch((e) => { ready = undefined; throw e; });
  }
  return ready;
}

export const uid = () => crypto.randomUUID();
export const now = () => Date.now();
export const parse = (s, fallback = {}) => { try { return JSON.parse(s || '') ?? fallback; } catch { return fallback; } };
