'use client';

import { AgentAvatar, parseAgentAvatar, stringifyAgentAvatar } from '@lobehub/ui';
import { toast as ding } from '@yusufceng1z/ding-react';
import { DEFAULT_MODEL } from '@/lib/models';

// In-app notifications (ding), shown at the top. Errors close by themselves too.
export const toast = { success: (m) => ding.success(String(m)), error: (m) => ding.error(String(m), { duration: 7000 }), info: (m) => ding.info(String(m)) };

export const val = (e) => (e && e.target ? e.target.value : e ?? '');
export const api = async (url, opts) => {
  const r = await fetch(url, { ...opts, headers: { 'Content-Type': 'application/json', ...(opts?.headers || {}) } });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(d.error || `Fout ${r.status}`); e.data = d; throw e; }
  return d;
};
export const DEFAULT_AVATAR = { shape: 'lobot', color: 'geekblue' };
export const EMPTY_BOT = { name: '', emoji: stringifyAgentAvatar(DEFAULT_AVATAR), description: '', system_prompt: '', model: DEFAULT_MODEL, config: { addons: [], team: true, web: false, build: true, tasks: true, browser: false, scripts: false } };

// A bot's face; it always looks at the pointer. `emoji` stores "agent-avatar:<shape>:<color>"; older rows fall back to a look derived from the name.
export function BotFace({ bot, size = 36, state, live }) {
  const v = parseAgentAvatar(bot?.emoji);
  return <AgentAvatar {...(v || {})} seed={bot?.id || bot?.name || 'bot'} name={bot?.name} size={size} state={state} animated followPointer />;
}
