// OAuth 2.1 for remote MCP servers: discovery, dynamic client registration, PKCE, token refresh. Edge runtime.
import { db, parse } from './db';
import { checkUrl } from './mcp';

const getJson = async (url) => {
  try {
    const r = await fetch(checkUrl(url), { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(10000) });
    return r.ok ? await r.json() : null;
  } catch { return null; }
};
const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const rand = (n = 32) => b64url(crypto.getRandomValues(new Uint8Array(n)));
const challenge = async (verifier) => b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));

export const GOOGLE = { authorization_endpoint: 'https://accounts.google.com/o/oauth2/v2/auth', token_endpoint: 'https://oauth2.googleapis.com/token' };

// Find the authorization server of an MCP server (RFC 9728 + RFC 8414).
export async function discover(mcpUrl, wwwAuth = '') {
  const u = new URL(mcpUrl); const origin = u.origin; const path = u.pathname.replace(/\/$/, '');
  const hinted = /resource_metadata="?([^",\s]+)/.exec(wwwAuth)?.[1];
  let prm = null;
  for (const c of [hinted, `${origin}/.well-known/oauth-protected-resource${path}`, `${origin}/.well-known/oauth-protected-resource`].filter(Boolean)) { prm = await getJson(c); if (prm) break; }
  const as = String(prm?.authorization_servers?.[0] || origin).replace(/\/$/, '');
  const a = new URL(as); const ap = a.pathname.replace(/\/$/, '');
  let meta = null;
  for (const c of [`${a.origin}/.well-known/oauth-authorization-server${ap}`, `${as}/.well-known/oauth-authorization-server`, `${a.origin}/.well-known/openid-configuration${ap}`, `${as}/.well-known/openid-configuration`]) {
    const m = await getJson(c); if (m?.authorization_endpoint && m?.token_endpoint) { meta = m; break; }
  }
  if (!meta) throw new Error('Deze server vraagt om inloggen, maar de inlogmethode is niet gevonden');
  return { meta, resource: prm?.resource || mcpUrl, scopes: prm?.scopes_supported || meta.scopes_supported || [] };
}

export async function register(meta, redirectUri) {
  if (!meta.registration_endpoint) throw new Error('Deze server staat geen automatische aanmelding toe; gebruik een token of eigen OAuth-client');
  const sup = meta.token_endpoint_auth_methods_supported; const method = !sup || sup.includes('none') ? 'none' : 'client_secret_post';
  const r = await fetch(checkUrl(meta.registration_endpoint), { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, signal: AbortSignal.timeout(15000),
    body: JSON.stringify({ client_name: 'groqbotz', redirect_uris: [redirectUri], grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'], token_endpoint_auth_method: method, application_type: 'web' }) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.client_id) throw new Error(`Aanmelden bij de server mislukt (${r.status}${d.error ? ': ' + String(d.error_description || d.error).slice(0, 100) : ''})`);
  return { client_id: d.client_id, client_secret: d.client_secret || '' };
}

// Build the pending OAuth state for an add-on and the URL the user must visit.
export async function begin({ meta, client, redirectUri, scope, resource, extra = {} }) {
  const verifier = rand(48); const state = rand(24);
  const q = new URLSearchParams({ response_type: 'code', client_id: client.client_id, redirect_uri: redirectUri, state, code_challenge: await challenge(verifier), code_challenge_method: 'S256', ...extra });
  if (scope) q.set('scope', scope);
  if (resource) q.set('resource', resource);
  const authUrl = checkUrl(meta.authorization_endpoint) + (meta.authorization_endpoint.includes('?') ? '&' : '?') + q.toString();
  return { authUrl, oauth: { ...client, token_endpoint: meta.token_endpoint, redirect_uri: redirectUri, scope: scope || '', resource: resource || '', verifier, state } };
}

async function tokenCall(o, params) {
  const body = new URLSearchParams({ client_id: o.client_id, ...params });
  if (o.client_secret) body.set('client_secret', o.client_secret);
  if (o.resource) body.set('resource', o.resource);
  const r = await fetch(checkUrl(o.token_endpoint), { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' }, body, signal: AbortSignal.timeout(15000) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.access_token) throw new Error(d.error_description || d.error || `token ${r.status}`);
  return { access_token: d.access_token, refresh_token: d.refresh_token || o.refresh_token || '', expires_at: Date.now() + (Number(d.expires_in) || 3600) * 1000 };
}
export const exchange = (o, code) => tokenCall(o, { grant_type: 'authorization_code', code, redirect_uri: o.redirect_uri, code_verifier: o.verifier });

// The Authorization value for an add-on row: stored token, or a fresh OAuth access token (refreshed and saved when needed).
export async function authFor(row) {
  const c = parse(row.config);
  if (!c.oauth) return c.auth || '';
  let o = c.oauth;
  if (!o.access_token) throw new Error('Nog niet ingelogd bij deze dienst');
  if (o.expires_at - 60000 < Date.now() && o.refresh_token) {
    try {
      o = { ...o, ...(await tokenCall(o, { grant_type: 'refresh_token', refresh_token: o.refresh_token })) };
      await db().execute({ sql: 'UPDATE addons SET config=? WHERE id=?', args: [JSON.stringify({ ...c, oauth: o }), row.id] });
      row.config = JSON.stringify({ ...c, oauth: o });
    } catch { throw new Error(`Inloggen bij ${row.name} is verlopen; verbind opnieuw in de Marketplace`); }
  }
  return `Bearer ${o.access_token}`;
}
