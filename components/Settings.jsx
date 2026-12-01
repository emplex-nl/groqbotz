'use client';

import { ActionIcon, AgentAvatarPicker, Button, Input, Select, Switch, Tabs, Tag, Text, TextArea, parseAgentAvatar, stringifyAgentAvatar } from '@lobehub/ui';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { MODELS } from '@/lib/models';
import { AddonIcon } from './icons';
import { toast, BotFace, DEFAULT_AVATAR, api, val } from './parts';

const Row = ({ title, hint, stack, children }) => (
  <div className={`setrow${stack ? ' stack' : ''}`}><div className="settx"><div className="sett">{title}</div>{hint && <div className="seth">{hint}</div>}</div><div className="setc">{children}</div></div>
);

// The bot's own cloud browser: switch, live view (you can click and type in it), start and stop.
function BrowserPane({ bot, on, onToggle }) {
  const [st, setSt] = useState(null); // {configured, session}
  const [busy, setBusy] = useState(false);
  const load = () => api(`/api/browser?botId=${bot.id}`).then(setSt).catch(() => {});
  useEffect(() => { load(); const t = setInterval(() => { if (!document.hidden) load(); }, 8000); return () => clearInterval(t); }, [bot.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const act = async (method) => { setBusy(true); try { const d = await api(method === 'POST' ? '/api/browser' : `/api/browser?botId=${bot.id}`, { method, ...(method === 'POST' ? { body: JSON.stringify({ botId: bot.id }) } : {}) }); setSt(method === 'POST' ? d : { configured: true, session: null }); } catch (e) { toast.error(e.message); } finally { setBusy(false); } };
  const live = st?.session?.live;
  return (<>
    <div className="setcard">
      <Row title="Browser gebruiken" hint="De bot kan zelf websites openen, lezen, klikken en typen. Sla op na het wijzigen."><Switch checked={on} onChange={onToggle} /></Row>
    </div>
    <div className="setcard">
      <div className="sethead"><span className="sett">Live</span>
        {st?.configured && (live ? <Button size="small" loading={busy} onClick={() => act('DELETE')}>Sluiten</Button> : <Button size="small" type="primary" loading={busy} onClick={() => act('POST')}>Browser starten</Button>)}
      </div>
      {st && !st.configured && <div className="seth" style={{ padding: 6 }}>De browser is nog niet ingesteld.</div>}
      {st?.configured && !live && <div className="seth" style={{ padding: 6 }}>Er is nu geen browser open. Hij start vanzelf als de bot hem nodig heeft, of start hem hier.</div>}
      {live && <><iframe key={live} className="live" src={live} title="Browser" sandbox="allow-same-origin allow-scripts" allow="clipboard-read; clipboard-write" />
        <div className="seth" style={{ padding: '8px 4px 2px' }}>Je kunt hier zelf klikken en typen, bijvoorbeeld om in te loggen.</div></>}
    </div>
  </>);
}

// Full-page bot settings: profile, behaviour, abilities.
export default function Settings({ bot, addons, botCount, autoAdd, onBack, onSaved, onDelete, onShop }) {
  const [f, setF] = useState(bot);
  const [tab, setTab] = useState('profiel');
  const [busy, setBusy] = useState(false);
  const [tasks, setTasks] = useState(null);
  const loadTasks = () => { if (bot.id) api(`/api/tasks?botId=${bot.id}`).then((d) => setTasks(d.tasks)).catch(() => setTasks([])); };
  useEffect(() => { setTasks(null); if (tab === 'taken') loadTasks(); }, [tab, bot.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const taskOn = async (t, on) => { try { await api(`/api/tasks/${t.id}`, { method: 'PUT', body: JSON.stringify({ enabled: on }) }); loadTasks(); } catch (e) { toast.error(e.message); } };
  const taskDel = async (t) => { if (!confirm(`Taak "${t.title}" verwijderen?`)) return; try { await api(`/api/tasks/${t.id}`, { method: 'DELETE' }); loadTasks(); } catch (e) { toast.error(e.message); } };
  useEffect(() => { setF(bot); setTab('profiel'); }, [bot]);
  // Coming back from the Marketplace with something new: switch it on for this bot and show it.
  useEffect(() => { if (!autoAdd) return; setF((p) => ({ ...p, config: { ...p.config, addons: [...new Set([...(p.config.addons || []), autoAdd.id])] } })); setTab('kunnen'); }, [autoAdd]);
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: val(e) }));
  const cfg = (k, v) => setF((p) => ({ ...p, config: { ...p.config, [k]: v } }));
  const toggleAddon = (id, on) => cfg('addons', on ? [...new Set([...(f.config.addons || []), id])] : (f.config.addons || []).filter((x) => x !== id));
  const dirty = JSON.stringify(f) !== JSON.stringify(bot);
  const save = async () => {
    if (!f.name.trim()) { toast.error('Geef de bot een naam'); setTab('profiel'); return; }
    setBusy(true);
    try {
      const d = await api(f.id ? `/api/bots/${f.id}` : '/api/bots', { method: f.id ? 'PUT' : 'POST', body: JSON.stringify(f) });
      toast.success(f.id ? 'Opgeslagen' : 'Bot gemaakt');
      onSaved(d.bot);
    } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };
  const oss = f.model.startsWith('openai/gpt-oss');
  const skills = addons.filter((a) => a.kind === 'skill'); const mcps = addons.filter((a) => a.kind === 'mcp' && !a.pending);
  const addonRows = (list) => list.map((a) => (
    <Row key={a.id} title={<span className="rowic"><AddonIcon icon={a.icon} kind={a.kind} size={26} />{a.name}</span>} hint={a.kind === 'mcp' ? `${a.description || a.url} · ${a.tools.length} tools` : a.description}>
      {a.is_global ? <Tag>alle bots</Tag> : <Switch checked={(f.config.addons || []).includes(a.id)} onChange={(on) => toggleAddon(a.id, on)} />}
    </Row>
  ));

  const panes = {
    profiel: (<>
      <div className="setcard">
        <Row stack title="Naam"><Input value={f.name} onChange={set('name')} placeholder="Bijv. Coder" maxLength={40} /></Row>
        <Row stack title="Omschrijving" hint="Andere bots zien dit ook, zodat ze weten wanneer ze deze bot moeten raadplegen."><Input value={f.description} onChange={set('description')} placeholder="Waar is deze bot goed in?" maxLength={120} /></Row>
      </div>
      <div className="setcard"><div className="sett" style={{ padding: '4px 4px 10px' }}>Uiterlijk</div>
        <AgentAvatarPicker preview={false} value={parseAgentAvatar(f.emoji) || DEFAULT_AVATAR} onChange={(v) => setF((p) => ({ ...p, emoji: stringifyAgentAvatar(v) }))} />
      </div>
    </>),
    gedrag: (<>
      <div className="setcard"><div className="sett" style={{ padding: '4px 4px 4px' }}>Instructies</div><div className="seth" style={{ padding: '0 4px 10px' }}>Hoe gedraagt deze bot zich? Toon, taal, wat wel en niet.</div>
        <TextArea value={f.system_prompt} onChange={set('system_prompt')} placeholder="Je bent…" autoSize={{ minRows: 7, maxRows: 18 }} maxLength={4000} />
      </div>
      <div className="setcard"><Row stack title="Model" hint="Gratis modellen hebben limieten; goedkoop en midden kosten tegoed bij OpenRouter."><Select value={f.model} onChange={(v) => setF((p) => ({ ...p, model: v }))} options={MODELS.map((m) => ({ value: m.value, label: `${m.label} · ${m.hint}` }))} style={{ minWidth: 220 }} /></Row></div>
    </>),
    kunnen: (<>
      <div className="setcard">
        <Row title="Samenwerken met andere bots" hint="Deze bot kent je andere bots en kan ze om hulp vragen."><Switch checked={f.config.team !== false} onChange={(on) => cfg('team', on)} /></Row>
        <Row title="Zoeken op het web" hint={oss ? 'Zoekt actuele informatie op wanneer dat nodig is.' : 'Alleen beschikbaar met een GPT-OSS-model.'}><Switch checked={!!f.config.web && oss} disabled={!oss} onChange={(on) => cfg('web', on)} /></Row>
        <Row title="Run scripts" hint="Kan zelf code uitvoeren (Python, JavaScript en meer) om te rekenen, data te verwerken en code te testen."><Switch checked={!!f.config.scripts} onChange={(on) => cfg('scripts', on)} /></Row>
        <Row title="Bots maken" hint="Kan nieuwe bots maken en alleen de bots aanpassen die hij zelf maakte."><Switch checked={f.config.build !== false} onChange={(on) => cfg('build', on)} /></Row>
        <Row title="Taken plannen" hint="Kan iets later of herhaald uitvoeren, zoals een herinnering of dagelijks overzicht."><Switch checked={f.config.tasks !== false} onChange={(on) => cfg('tasks', on)} /></Row>
      </div>
      <div className="setcard"><div className="sethead"><span className="sett">Skills</span><Button size="small" icon={<Plus size={14} />} onClick={() => onShop('skills')}>Skill toevoegen</Button></div>
        {skills.length ? addonRows(skills) : <div className="seth" style={{ padding: 6 }}>Nog geen skills.</div>}
      </div>
      <div className="setcard"><div className="sethead"><span className="sett">MCP-servers</span><Button size="small" icon={<Plus size={14} />} onClick={() => onShop('mcp')}>MCP toevoegen</Button></div>
        {mcps.length ? addonRows(mcps) : <div className="seth" style={{ padding: 6 }}>Nog geen MCP-servers.</div>}
      </div>
      {f.id && botCount > 1 && <div className="setcard"><Row title="Bot verwijderen" hint="Verwijdert ook alle chats met deze bot."><Button danger icon={<Trash2 size={14} />} onClick={() => onDelete(bot)}>Verwijderen</Button></Row></div>}
    </>),
  };

  panes.browser = <BrowserPane bot={f} on={!!f.config.browser} onToggle={(on) => cfg('browser', on)} />;
  panes.taken = !tasks ? <div className="seth" style={{ textAlign: 'center', padding: 20 }}>Laden…</div> : tasks.length ? (
    <div className="setcard">{tasks.map((t) => (
      <Row key={t.id} title={t.title} hint={`${t.when}${t.enabled ? ` · volgende ${new Date(t.next_run).toLocaleString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}` : ' · staat uit'}${t.last_result && t.last_result !== 'ok' ? ` · laatste keer mislukt: ${t.last_result}` : ''}`}>
        <Switch checked={t.enabled} onChange={(on) => taskOn(t, on)} /><ActionIcon icon={Trash2} size="small" title="Verwijderen" onClick={() => taskDel(t)} />
      </Row>))}</div>
  ) : <div className="seth" style={{ textAlign: 'center', padding: 20 }}>Nog geen geplande taken. Vraag het de bot in de chat, bijvoorbeeld: "Geef me elke ochtend om 8:00 het nieuws" of "Herinner me morgen om 15:00 aan de tandarts".</div>;

  return (
    <div className="page">
      <div className="pagehead">
        <ActionIcon icon={ArrowLeft} title="Terug" onClick={onBack} />
        <Text style={{ fontWeight: 650, fontSize: 17, flex: 1 }}>{f.id ? 'Bot instellingen' : 'Nieuwe bot'}</Text>
        <Button type="primary" loading={busy} disabled={!dirty && !!f.id} onClick={save}>Opslaan</Button>
      </div>
      <div className="pagebody">
        <div className="hero"><BotFace bot={f} size={88} live /><div className="heron">{f.name || 'Naamloze bot'}</div>{f.description && <div className="herod">{f.description}</div>}</div>
        <div className="tabscroll"><Tabs activeKey={tab} onChange={setTab} items={[{ key: 'profiel', label: 'Profiel' }, { key: 'gedrag', label: 'Gedrag' }, { key: 'kunnen', label: 'Mogelijkheden' }, ...(f.id ? [{ key: 'browser', label: 'Browser' }, { key: 'taken', label: 'Taken' }] : [])]} /></div>
        <div className="panes">{panes[tab]}</div>
      </div>
    </div>
  );
}
