// Run a short script in a sandbox (onlinecompiler.io): no network, 30 s, 512 MB.
// Key: env ONLINECOMPILER_API_KEY, or app_config key 'onlinecompiler' = {api_key}.
import { db, parse } from './db';

export const LANGUAGES = { python: 'python-3.14', javascript: 'nodejs-24', typescript: 'typescript-deno', bash: 'bash-5.2', sql: 'sqlite-3', go: 'go-1.26', rust: 'rust-1.93',
  c: 'gcc-15', cpp: 'g++-15', java: 'openjdk-25', csharp: 'dotnet-csharp-10', php: 'php-8.5', ruby: 'ruby-4.0', kotlin: 'kotlin-2.4', swift: 'swift-6.4', r: 'r-4.6', lua: 'lua-5.5' };

let cached;
async function apiKey() {
  if (cached === undefined) cached = process.env.ONLINECOMPILER_API_KEY || parse((await db().execute("SELECT value FROM app_config WHERE key='onlinecompiler'")).rows[0]?.value).api_key || '';
  return cached;
}
export const scriptsConfigured = async () => !!(await apiKey());

// Returns text for the model: output, errors and the exit code.
export async function runScript({ language, code, input }) {
  const compiler = LANGUAGES[String(language || '').toLowerCase()];
  if (!compiler) return `FOUT: onbekende taal. Kies uit: ${Object.keys(LANGUAGES).join(', ')}`;
  if (!String(code || '').trim()) return 'FOUT: geen code.';
  const key = await apiKey();
  if (!key) return 'FOUT: scripts uitvoeren is nog niet ingesteld (sleutel ontbreekt).';
  const call = () => fetch('https://api.onlinecompiler.io/api/run-code-sync/', { method: 'POST', headers: { Authorization: key, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(45000),
    body: JSON.stringify({ compiler, code: String(code).slice(0, 100000), ...(input ? { input: String(input).slice(0, 100000) } : {}) }) });
  let r = await call();
  if (r.status === 429 && r.headers.get('retry-after')) { await new Promise((ok) => setTimeout(ok, Math.min(Number(r.headers.get('retry-after')) || 2, 8) * 1000)); r = await call(); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) return `FOUT: uitvoeren mislukt (${r.status}${d.detail || d.error ? `: ${String(d.detail || d.error).slice(0, 200)}` : ''}).`;
  const out = String(d.output || '').slice(0, 6000); const err = String(d.error || '').slice(0, 2500);
  return `exit code: ${d.exit_code}${d.exit_code === 124 ? ' (tijdslimiet van 30 s bereikt)' : ''}\n${out ? `uitvoer:\n${out}` : 'geen uitvoer'}${err ? `\nfouten:\n${err}` : ''}${d.truncated ? '\n(uitvoer is afgekapt)' : ''}`;
}
