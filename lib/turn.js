// One answer of a bot: builds its tools, runs the model -> tools -> model loop and reports text and tool use through `emit`.
// Used by the chat route (streaming to the browser) and by the cron route (planned tasks, nobody watching).
import { drive, openSession } from './browser';
import { db, now, parse, uid } from './db';
import { mcpCallTool } from './mcp';
import { DEFAULT_MODEL, MODELS, isModel, splitModel } from './models';
import { authFor } from './oauth';
import { LANGUAGES, runScript } from './scripts';
import { cleanSchedule, describeSchedule, nextRun, nowText, wall } from './schedule';
import { cleanConfig } from './shape';

const MAX_ROUNDS = 5; // model -> tools -> model loops per answer
const isOss = (m) => splitModel(m).provider === 'groq' && splitModel(m).id.startsWith('openai/gpt-oss');
const SEARCH_MCP = 'https://mcp.exa.ai/mcp';
let orKey;
// Where and how to call a model: Groq or OpenRouter, both speak the OpenAI chat format.
async function llm(model, body) {
  const { provider, id } = splitModel(model);
  let url = 'https://api.groq.com/openai/v1/chat/completions'; let key = process.env.GROQ_API_KEY;
  if (provider === 'openrouter') {
    if (orKey === undefined) orKey = process.env.OPENROUTER_API_KEY || parse((await db().execute("SELECT value FROM app_config WHERE key='openrouter'")).rows[0]?.value).api_key || '';
    url = 'https://openrouter.ai/api/v1/chat/completions'; key = orKey;
    if (!key) return new Response(JSON.stringify({ error: 'OpenRouter is niet ingesteld' }), { status: 401 });
    const { max_completion_tokens: max, ...rest } = body; body = { ...rest, max_tokens: max };
  }
  return fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', ...(provider === 'openrouter' ? { 'X-Title': 'groqbotz' } : {}) }, body: JSON.stringify({ ...body, model: id }) });
}
const SHAPES = ['face', 'cloud', 'ghost', 'cat', 'bear', 'bunny', 'frog', 'robot', 'star', 'cookie', 'sprout', 'bulb', 'rocket', 'hex', 'capsule'];
const COLORS = ['red', 'volcano', 'orange', 'green', 'cyan', 'geekblue', 'purple', 'magenta'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const fn = (name, description, properties, required = []) => ({ type: 'function', function: { name, description, parameters: { type: 'object', properties, required } } });
const str = (description, extra = {}) => ({ type: 'string', description, ...extra });

// Skills (extra instructions) and MCP servers that apply to a bot: global ones plus the ones switched on for it.
function addonsFor(bot, addons) {
  const mine = new Set(cleanConfig(parse(bot.config)).addons);
  const on = addons.filter((a) => a.is_global || mine.has(a.id));
  return { skills: on.filter((a) => a.kind === 'skill'), mcps: on.filter((a) => a.kind === 'mcp') };
}

function systemPrompt(bot, skills, team, cfg, made) {
  let s = bot.system_prompt || '';
  s += `\n\nHet is nu ${nowText(now())}.`;
  if (skills.length) s += '\n\n# Skills\nJe hebt deze skills (uitgewerkte werkwijzen). Past een taak bij een skill, laad die dan eerst met use_skill en volg de instructies precies:\n' + skills.map((k) => `- ${k.name}: ${k.description || ''}`).join('\n');
  if (team.length) {
    s += `\n\n# Team\nJe bent "${bot.name}" en werkt samen met andere bots van dezelfde gebruiker:\n` + team.map((b) => `- ${b.name}: ${b.description || 'geen omschrijving'}`).join('\n')
      + '\nAls de expertise van een andere bot helpt, raadpleeg die met de tool ask_bot (geef de naam en een volledige, zelfstandige vraag). Verwerk het antwoord in je eigen antwoord en noem kort wie je hebt geraadpleegd.';
  }
  if (cfg.build) s += `\n\n# Bots maken\nJe kunt met create_bot een nieuwe bot voor de gebruiker maken en met update_bot alleen bots aanpassen die jij zelf hebt gemaakt${made.length ? ` (nu: ${made.map((b) => b.name).join(', ')})` : ' (nog geen)'}. Doe dit alleen als de gebruiker erom vraagt.`;
  if (cfg.web) s += '\n\n# Web\nMet web_search zoek je actuele informatie op en met web_fetch lees je een pagina. Gebruik dit voor nieuws, prijzen, uitslagen en alles wat na je trainingsdatum kan zijn veranderd, en noem de bron.';
  if (cfg.scripts) s += `\n\n# Scripts uitvoeren\nJe kunt zelf code uitvoeren met run_script (talen: ${Object.keys(LANGUAGES).join(', ')}). Gebruik dit voor rekenwerk, dataverwerking, het testen van code die je schrijft en alles wat nauwkeuriger is met een script dan uit je hoofd. Print het resultaat; de sandbox heeft geen internet, maximaal 30 seconden, en Python heeft numpy, pandas, scipy en sympy. Zeg niet dat je geen code kunt uitvoeren.`;
  if (cfg.browser) s += '\n\n# Browser\nJe hebt een eigen browser. Open een pagina met browser_open; je krijgt de tekst en een genummerde lijst met elementen terug. Klik met browser_click en typ met browser_type op het nummer van het element. De gebruiker kan live meekijken en zelf klikken (bijvoorbeeld om in te loggen); lees daarna opnieuw met browser_read. Vul nooit wachtwoorden of betaalgegevens in.';
  if (cfg.tasks) s += '\n\n# Geplande taken\nMet schedule_task plan je iets in dat jij later of herhaald uitvoert (herinnering, dagelijks overzicht). Gebruik list_tasks en cancel_task om ze te beheren. Bevestig kort wat en wanneer.';
  return s.trim();
}

// One other bot answers a question: its own instructions and skills, no tools (so bots cannot call each other in circles).
async function askBot(target, question, askedBy, addons) {
  const { skills } = addonsFor(target, addons);
  const r = await llm(target.model, {
    temperature: 0.6, max_completion_tokens: 1500, ...(isOss(target.model) ? { reasoning_effort: 'low' } : {}),
    messages: [{ role: 'system', content: `${systemPrompt(target, skills, [], {}, [])}\n\nJe wordt geraadpleegd door de bot "${askedBy}" namens de gebruiker. Antwoord beknopt en compleet.`.trim() }, { role: 'user', content: question }],
  });
  if (!r.ok) return `FOUT: ${target.name} kon niet antwoorden (${r.status}).`;
  const d = await r.json();
  return (d.choices?.[0]?.message?.content || '').slice(0, 6000) || 'FOUT: leeg antwoord.';
}

// Built-in tools that change the user's own data. Each returns a short text for the model.
async function builtin(name, a, { userId, bot, bots, note }) {
  const made = bots.filter((b) => b.created_by === bot.id);
  if (name === 'create_bot') {
    const nm = String(a.name || '').trim().slice(0, 40);
    if (!nm) return 'FOUT: naam ontbreekt.';
    if (bots.length >= 30) return 'FOUT: maximaal 30 bots.';
    if (bots.some((b) => b.name.toLowerCase() === nm.toLowerCase())) return `FOUT: er bestaat al een bot "${nm}".`;
    const row = { id: uid(), user_id: userId, name: nm, emoji: `agent-avatar:${pick(SHAPES)}:${pick(COLORS)}`, description: String(a.description || '').slice(0, 120), system_prompt: String(a.instructions || '').slice(0, 4000),
      model: isModel(a.model) ? a.model : DEFAULT_MODEL, created_at: now(), config: JSON.stringify(cleanConfig({ web: !!a.web })), created_by: bot.id };
    await db().execute({ sql: 'INSERT INTO bots(id,user_id,name,emoji,description,system_prompt,model,created_at,config,created_by) VALUES(?,?,?,?,?,?,?,?,?,?)', args: Object.values(row) });
    bots.push(row); note('made', `Bot ${nm} gemaakt`);
    return `Bot "${nm}" is gemaakt en staat in de lijst van de gebruiker.`;
  }
  if (name === 'update_bot') {
    const t = made.find((b) => b.name.toLowerCase() === String(a.bot || '').trim().toLowerCase());
    if (!t) return `FOUT: je mag alleen bots aanpassen die jij hebt gemaakt${made.length ? `: ${made.map((b) => b.name).join(', ')}` : '; dat zijn er nog geen'}.`;
    const next = { name: a.name ? String(a.name).trim().slice(0, 40) : t.name, description: a.description !== undefined ? String(a.description).slice(0, 120) : t.description,
      system_prompt: a.instructions !== undefined ? String(a.instructions).slice(0, 4000) : t.system_prompt, model: isModel(a.model) ? a.model : t.model };
    if (!next.name) return 'FOUT: naam mag niet leeg zijn.';
    await db().execute({ sql: 'UPDATE bots SET name=?, description=?, system_prompt=?, model=? WHERE id=? AND user_id=? AND created_by=?', args: [next.name, next.description, next.system_prompt, next.model, t.id, userId, bot.id] });
    Object.assign(t, next); note('made', `Bot ${next.name} aangepast`);
    return `Bot "${next.name}" is aangepast.`;
  }
  if (name === 'schedule_task') {
    const title = String(a.title || '').trim().slice(0, 80); const prompt = String(a.prompt || '').trim().slice(0, 2000);
    if (!title || !prompt) return 'FOUT: titel en opdracht zijn verplicht.';
    const count = (await db().execute({ sql: 'SELECT count(*) AS n FROM tasks WHERE user_id=?', args: [userId] })).rows[0].n;
    if (count >= 20) return 'FOUT: maximaal 20 geplande taken.';
    if (a.kind === 'once' && Number(a.in_minutes) > 0) { const w = wall(now() + Math.round(Number(a.in_minutes)) * 60000); const p2 = (n) => String(n).padStart(2, '0'); a = { ...a, date: `${w.y}-${p2(w.m)}-${p2(w.d)}`, at: `${p2(w.h)}:${p2(w.mi)}` }; }
    let s; try { s = cleanSchedule(a); } catch (e) { return `FOUT: ${e.message}`; }
    const next = nextRun(s, now());
    if (!next) return 'FOUT: dat moment is al voorbij.';
    await db().execute({ sql: 'INSERT INTO tasks(id,user_id,bot_id,title,prompt,schedule,next_run,enabled,created_at) VALUES(?,?,?,?,?,?,?,1,?)', args: [uid(), userId, bot.id, title, prompt, JSON.stringify(s), next, now()] });
    note('task', `Ingepland: ${title}`);
    return `Ingepland: "${title}", ${describeSchedule(s)}. Eerstvolgende keer: ${nowText(next)}.`;
  }
  const tasks = (await db().execute({ sql: 'SELECT * FROM tasks WHERE user_id=? AND bot_id=? ORDER BY created_at', args: [userId, bot.id] })).rows;
  if (name === 'list_tasks') return tasks.length ? tasks.map((t) => `- "${t.title}": ${describeSchedule(parse(t.schedule))}${t.enabled ? `, volgende ${nowText(Number(t.next_run))}` : ', staat uit'}`).join('\n') : 'Er zijn geen geplande taken.';
  if (name === 'cancel_task') {
    const t = tasks.find((x) => x.title.toLowerCase() === String(a.title || '').trim().toLowerCase());
    if (!t) return `FOUT: geen taak met die titel.${tasks.length ? ` Wel: ${tasks.map((x) => x.title).join(', ')}` : ''}`;
    await db().execute({ sql: 'DELETE FROM tasks WHERE id=? AND user_id=?', args: [t.id, userId] });
    note('task', `Geannuleerd: ${t.title}`);
    return `Taak "${t.title}" is verwijderd.`;
  }
  return 'FOUT: onbekende tool.';
}
const BUILTIN = ['create_bot', 'update_bot', 'schedule_task', 'list_tasks', 'cancel_task'];

// prior: [{role, content}] oldest first. emit({t:'d',v}) | ({t:'tool',kind,label}) | ({t:'err',v}). unattended: a planned run, so no planning or bot-building.
// Returns {text, used}; never throws.
export async function runTurn({ userId, bot, bots, addons, prior, message, emit = () => {}, unattended = false }) {
  const base = cleanConfig(parse(bot.config));
  const cfg = { ...base, build: base.build && !unattended, tasks: base.tasks && !unattended };
  const { skills, mcps } = addonsFor(bot, addons);
  // @Name tags a bot, $Name calls a skill: both win over the bot's own switches for this one message.
  const lower = message.toLowerCase();
  const tagged = (sign, list) => [...list].sort((a, b) => b.name.length - a.name.length).filter((x) => x.name && lower.includes(sign + x.name.toLowerCase()));
  const others = bots.filter((b) => b.id !== bot.id);
  const askNow = tagged('@', others);
  const allSkills = addons.filter((a) => a.kind === 'skill');
  const skillNow = tagged('$', allSkills);
  const team = cfg.team ? others : askNow;
  const tools = []; const route = {}; // function name -> how to run it
  if (team.length) tools.push(fn('ask_bot', 'Stel een vraag aan een andere bot uit het team en krijg het antwoord terug.', { bot: str('Naam van de bot', { enum: team.map((b) => b.name) }), question: str('Volledige, zelfstandige vraag') }, ['bot', 'question']));
  if (cfg.build) {
    const model = str('Model', { enum: MODELS.map((m) => m.value) });
    tools.push(fn('create_bot', 'Maak een nieuwe bot voor de gebruiker.', { name: str('Korte naam'), description: str('Waar de bot goed in is, één zin'), instructions: str('Volledige instructies (systeemprompt) voor de bot'), model, web: { type: 'boolean', description: 'Mag op het web zoeken' } }, ['name', 'description', 'instructions']));
    tools.push(fn('update_bot', 'Pas een bot aan die jij eerder hebt gemaakt. Laat velden weg die gelijk blijven.', { bot: str('Huidige naam van de bot'), name: str('Nieuwe naam'), description: str('Nieuwe omschrijving'), instructions: str('Nieuwe volledige instructies'), model }, ['bot']));
  }
  if (cfg.tasks) {
    tools.push(fn('schedule_task', 'Plan een taak die jij later of herhaald uitvoert; het resultaat komt in de chat met de gebruiker.', {
      title: str('Korte titel'), prompt: str('Wat je op dat moment moet doen, volledig en zelfstandig'),
      kind: str('once = eenmalig, daily = elke dag, weekly = elke week, interval = elke N minuten', { enum: ['once', 'daily', 'weekly', 'interval'] }),
      at: str('Tijd HH:MM (Amsterdam), voor once/daily/weekly'), date: str('Datum JJJJ-MM-DD, alleen voor once'),
      weekday: { type: 'integer', description: '1 = maandag … 7 = zondag, alleen voor weekly' }, minutes: { type: 'integer', description: 'Aantal minuten (minimaal 5), alleen voor interval' },
      in_minutes: { type: 'integer', description: 'Voor once bij "over N minuten/uur": aantal minuten vanaf nu, in plaats van date en at' } }, ['title', 'prompt', 'kind']));
    tools.push(fn('list_tasks', 'Toon jouw geplande taken.', {}));
    tools.push(fn('cancel_task', 'Verwijder een geplande taak.', { title: str('Titel van de taak') }, ['title']));
  }
  if (cfg.scripts) tools.push(fn('run_script', 'Voer een script uit in een sandbox en krijg de uitvoer (stdout), fouten en exit code terug.', { language: str('Programmeertaal', { enum: Object.keys(LANGUAGES) }), code: str('Volledige broncode; print wat je wilt weten'), input: str('Optionele invoer (stdin)') }, ['language', 'code']));
  if (cfg.browser) {
    const index = { type: 'integer', description: 'Nummer van het element uit de laatste paginaweergave' };
    tools.push(fn('browser_open', 'Open een webadres in je browser en lees de pagina.', { url: str('Volledig adres') }, ['url']));
    tools.push(fn('browser_read', 'Lees de huidige pagina opnieuw (na wachten of nadat de gebruiker iets deed).', {}));
    tools.push(fn('browser_click', 'Klik op een element.', { index }, ['index']));
    tools.push(fn('browser_type', 'Typ tekst in een invoerveld.', { index, text: str('De tekst'), enter: { type: 'boolean', description: 'Daarna op Enter drukken' } }, ['index', 'text']));
  }
  if (skills.length) tools.push(fn('use_skill', 'Laad de volledige instructies van een skill voordat je de taak uitvoert.', { skill: str('Naam van de skill', { enum: skills.map((k) => k.name) }) }, ['skill']));
  let budget = 60000;
  mcps.forEach((a, i) => {
    const c = parse(a.config);
    for (const tool of c.tools || []) {
      const name = `m${i}_${tool.name}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
      const size = JSON.stringify(tool).length;
      if (tools.length >= 64 || route[name] || budget < size) continue; // keep the request within the model's limits
      budget -= size;
      route[name] = { addon: a, url: c.url, tool: tool.name };
      tools.push({ type: 'function', function: { name, description: `[${a.name}] ${tool.description}`.slice(0, 900), parameters: tool.inputSchema?.type === 'object' ? tool.inputSchema : { type: 'object', properties: {} } } });
    }
  });
  if (cfg.web) {
    tools.push(fn('web_search', 'Zoek op het web naar actuele informatie; geeft titels, adressen en de relevante stukken tekst.', { query: str('Zoekopdracht'), results: { type: 'integer', description: 'Aantal resultaten, 1 tot 8 (standaard 5)' } }, ['query']));
    tools.push(fn('web_fetch', 'Lees de volledige tekst van een webpagina.', { url: str('Volledig adres') }, ['url']));
  }

  let sys = systemPrompt(bot, skills, team, cfg, bots.filter((b) => b.created_by === bot.id));
  if (skillNow.length) sys += '\n\n# Gevraagde skills\nDe gebruiker vraagt met $ om deze skill(s). Volg de instructies precies voor dit antwoord:\n' + skillNow.map((k) => `## ${k.name}\n${parse(k.config).prompt || ''}`).join('\n\n');
  if (askNow.length) sys += `\n\n# Getagde bots\nDe gebruiker tagt met @: ${askNow.map((b) => b.name).join(', ')}. Raadpleeg ${askNow.length > 1 ? 'elk van deze bots' : 'deze bot'} nu met ask_bot (geef de volledige vraag door) en verwerk het antwoord; zeg wat van wie komt.`;
  const messages = [{ role: 'system', content: sys }, ...prior.map((m) => ({ role: m.role, content: m.content })), { role: 'user', content: message }];
  const dec = new TextDecoder();
  let full = ''; const used = [];
  const note = (kind, label, extra = {}) => { const e = { kind, label, ...extra }; used.push(e); emit({ t: 'tool', ...e }); };
  for (const k of skillNow) note('skill', `Skill: ${k.name}`);
  let page; // the browser connection, opened on first use and kept for this answer
  const browser = async (name, a) => {
    if (!page) page = await drive(await openSession(userId, bot.id));
    if (name === 'browser_open') { note('browser', `Browser: ${String(a.url || '').replace(/^https?:\/\//, '').slice(0, 50)}`); return page.open(a.url); }
    if (name === 'browser_click') return page.click(a.index);
    if (name === 'browser_type') return page.type(a.index, a.text, a.enter);
    return page.read();
  };
  try {
    for (let round = 0; round < MAX_ROUNDS; round++) {
      const ask = () => llm(bot.model, {
        stream: true, temperature: 0.7, max_completion_tokens: 3000, messages,
        ...(isOss(bot.model) ? { reasoning_effort: 'low' } : {}),
        ...(tools.length && round < MAX_ROUNDS - 1 ? { tools, tool_choice: 'auto' } : {}),
      });
      let up = await ask();
      // Free plan: a short per-minute limit. Wait it out once when the wait is short.
      const wait = Number(up.headers.get('retry-after'));
      if (up.status === 429 && wait > 0 && wait <= 20) { await new Promise((r) => setTimeout(r, (wait + 1) * 1000)); up = await ask(); }
      if (!up.ok || !up.body) {
        console.error('model', bot.model, up.status, (await up.text().catch(() => '')).slice(0, 300));
        emit({ t: 'err', v: up.status === 429 ? 'Limiet van dit model bereikt (gratis plan). Probeer het over een minuut opnieuw of kies een ander model.' : up.status === 402 ? 'Geen tegoed bij OpenRouter voor dit model. Kies een gratis model of vul tegoed aan.' : up.status === 401 ? 'De sleutel voor dit model ontbreekt of klopt niet.' : `Het model gaf een fout (${up.status}).` });
        break;
      }
      const reader = up.body.getReader(); let buf = ''; let text = ''; const calls = [];
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split('\n'); buf = lines.pop() || '';
        for (const line of lines) {
          const s = line.trim();
          if (!s.startsWith('data:')) continue;
          const data = s.slice(5).trim();
          if (data === '[DONE]') continue;
          let delta;
          try { delta = JSON.parse(data).choices?.[0]?.delta; } catch { continue; }
          if (!delta) continue;
          if (delta.content) { text += delta.content; full += delta.content; emit({ t: 'd', v: delta.content }); }
          for (const tc of delta.tool_calls || []) {
            const c = (calls[tc.index ?? 0] ||= { id: '', name: '', args: '' });
            if (tc.id) c.id = tc.id;
            if (tc.function?.name) c.name += tc.function.name;
            if (tc.function?.arguments) c.args += tc.function.arguments;
          }
        }
      }
      const todo = calls.filter((c) => c && c.name);
      if (!todo.length) break;
      messages.push({ role: 'assistant', content: text || null, tool_calls: todo.map((c) => ({ id: c.id, type: 'function', function: { name: c.name, arguments: c.args || '{}' } })) });
      for (const c of todo) {
        const args = parse(c.args, {});
        let out;
        try {
          if (c.name === 'ask_bot') {
            const target = team.find((b) => b.name.toLowerCase() === String(args.bot || '').toLowerCase());
            if (!target) out = `FOUT: onbekende bot. Kies uit: ${team.map((b) => b.name).join(', ')}`;
            else { note('bot', target.name, { botId: target.id }); out = await askBot(target, String(args.question || message).slice(0, 4000), bot.name, addons); }
          } else if (BUILTIN.includes(c.name) && (c.name.endsWith('_bot') ? cfg.build : cfg.tasks)) {
            out = await builtin(c.name, args, { userId, bot, bots, note });
          } else if (c.name === 'use_skill') {
            const k = skills.find((x) => x.name.toLowerCase() === String(args.skill || '').toLowerCase());
            if (k) { note('skill', `Skill: ${k.name}`); out = `Instructies van de skill "${k.name}". Volg ze nu:\n\n${parse(k.config).prompt || ''}`; } else out = `FOUT: onbekende skill. Kies uit: ${skills.map((x) => x.name).join(', ')}`;
          } else if ((c.name === 'web_search' || c.name === 'web_fetch') && cfg.web) {
            // Keyless search and page reading through Exa's public MCP server: works with every model.
            if (c.name === 'web_search') { note('web', `Gezocht: ${String(args.query || '').slice(0, 50)}`); out = await mcpCallTool(SEARCH_MCP, '', 'web_search_exa', { query: String(args.query || ''), numResults: Math.min(Math.max(Number(args.results) || 5, 1), 8) }); }
            else { note('web', `Gelezen: ${String(args.url || '').replace(/^https?:\/\//, '').slice(0, 50)}`); out = await mcpCallTool(SEARCH_MCP, '', 'web_fetch_exa', { urls: [String(args.url || '')], maxCharacters: 7000 }); }
          } else if (c.name === 'run_script' && cfg.scripts) {
            note('script', `Script uitgevoerd (${String(args.language || '').slice(0, 12)})`);
            out = await runScript(args);
          } else if (c.name.startsWith('browser_') && cfg.browser) {
            out = await browser(c.name, args);
          } else if (route[c.name]) {
            const r = route[c.name]; note('mcp', `${r.addon.name}: ${r.tool}`);
            out = await mcpCallTool(r.url, await authFor(r.addon), r.tool, args);
          } else out = 'FOUT: onbekende tool.';
        } catch (e) { out = `FOUT: ${e.message}`; }
        messages.push({ role: 'tool', tool_call_id: c.id, content: String(out).slice(0, 8000) });
      }
      if (text) { full += '\n\n'; emit({ t: 'd', v: '\n\n' }); }
    }
  } catch (e) {
    console.error('turn', e);
    emit({ t: 'err', v: 'Er ging iets mis tijdens het antwoorden.' });
  } finally { page?.close(); }
  return { text: full.replace(/【[^】]*】/g, '').trim(), used };
}
