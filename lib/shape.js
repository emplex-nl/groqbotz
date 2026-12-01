import { parse } from './db';

// Per-bot switches: which add-ons, may it consult other bots, search the web, make bots, plan tasks.
export const cleanConfig = (c) => ({ addons: Array.isArray(c?.addons) ? c.addons.map(String).slice(0, 40) : [], team: c?.team !== false, web: !!c?.web, build: c?.build !== false, tasks: c?.tasks !== false, browser: !!c?.browser, scripts: !!c?.scripts });
export const publicBot = (r) => ({ ...r, config: cleanConfig(typeof r.config === 'string' ? parse(r.config) : r.config) });

// What the browser may see of an add-on: never the stored token.
export const publicAddon = (r) => {
  const c = parse(r.config);
  return { id: r.id, kind: r.kind, slug: r.slug, name: r.name, description: r.description, icon: r.icon, is_global: !!r.is_global,
    ...(r.kind === 'mcp' ? { url: c.url, hasAuth: !!c.auth || !!c.oauth?.access_token, pending: !!c.pending, oauth: !!c.oauth, tools: (c.tools || []).map((t) => t.name) } : { prompt: c.prompt || '' }) };
};
