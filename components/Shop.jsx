'use client';

import { ActionIcon, Button, Empty, Input, Modal, SearchBar, Switch, Tabs, Tag, Text, TextArea } from '@lobehub/ui';
import { ArrowLeft, Check, KeyRound, LogIn, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { MCP_GROUPS, SHOP_AGENTS, SHOP_MCPS, SHOP_SKILLS } from '@/lib/catalog';
import { AddonIcon } from './icons';
import { toast, BotFace, api, val } from './parts';

const Card = ({ icon, title, desc, action }) => (
  <div className="shopcard"><div className="shopicon">{icon}</div><div className="shoptx"><div className="sett">{title}</div><div className="seth">{desc}</div></div><div>{action}</div></div>
);
const match = (q, x) => !q || `${x.name} ${x.description}`.toLowerCase().includes(q.toLowerCase());

// Marketplace: add ready-made agents, skills and MCP servers, or bring your own.
export default function Shop({ bots, addons, tab, onTab: setTab, forBot, onBack, onBotAdded, onAddonsChanged, onAdded }) {
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState('');
  const [custom, setCustom] = useState(null); // {kind, name, url, auth, prompt}
  const [ask, setAsk] = useState(null);       // {m, mode:'token'|'google', auth, client_id, client_secret, redirectUri}
  const mine = (slug) => addons.find((a) => a.slug === slug);
  const hasBot = (name) => bots.some((b) => b.name.toLowerCase() === name.toLowerCase());
  const added = <Button size="small" disabled icon={<Check size={14} />}>Toegevoegd</Button>;

  const addAgent = async (a) => {
    setBusy(a.slug);
    try { const d = await api('/api/bots', { method: 'POST', body: JSON.stringify({ ...a, config: { addons: [], ...a.config } }) }); toast.success(`${a.name} toegevoegd`); onBotAdded(d.bot); }
    catch (e) { toast.error(e.message); } finally { setBusy(''); }
  };
  // Returns true when added, 'redirect' when the browser leaves for the service's login page, otherwise the error.
  const addAddon = async (body, key) => {
    setBusy(key);
    try {
      const d = await api('/api/addons', { method: 'POST', body: JSON.stringify(body) });
      if (d.authUrl) { sessionStorage.setItem('groqbotz-return', JSON.stringify({ botId: forBot?.id || '' })); window.location.href = d.authUrl; return 'redirect'; }
      toast.success(body.kind === 'mcp' ? `${d.addon.name} verbonden: ${d.addon.tools.length} tools` : `${d.addon.name} toegevoegd`);
      await onAddonsChanged(); setBusy(''); onAdded?.(d.addon); return true;
    } catch (e) { setBusy(''); return e; }
  };
  const connect = async (m, extra = {}) => {
    if (m.mode === 'token' && !extra.auth) { setAsk({ m, mode: 'token', auth: '' }); return; }
    const r = await addAddon({ kind: 'mcp', slug: m.slug, name: m.name, ...extra }, m.slug);
    if (r === true || r === 'redirect') { setAsk(null); return; }
    if (r.data?.needsClient) setAsk({ m, mode: 'google', client_id: '', client_secret: '', redirectUri: r.data.redirectUri });
    else toast.error(r.message);
  };
  const reconnect = async (a) => { const r = await addAddon({ kind: 'mcp', reconnect: a.id }, a.id); if (r !== true && r !== 'redirect') toast.error(r.message); };
  const setGlobal = async (a, on) => { try { await api(`/api/addons/${a.id}`, { method: 'PUT', body: JSON.stringify({ is_global: on }) }); await onAddonsChanged(); } catch (e) { toast.error(e.message); } };
  const remove = async (a) => { if (!confirm(`"${a.name}" verwijderen?`)) return; try { await api(`/api/addons/${a.id}`, { method: 'DELETE' }); await onAddonsChanged(); } catch (e) { toast.error(e.message); } };
  const saveCustom = async () => {
    const c = custom;
    const r = await addAddon(c.kind === 'mcp' ? { kind: 'mcp', name: c.name, description: 'Eigen MCP-server', icon: '', url: c.url, auth: c.auth } : { kind: 'skill', name: c.name, description: c.description || 'Eigen skill', icon: '', prompt: c.prompt }, 'custom');
    if (r === true) setCustom(null); else if (r !== 'redirect') toast.error(r.message);
  };

  const mcpButton = (m) => {
    const a = mine(m.slug);
    if (a && !a.pending) return added;
    const label = a ? 'Afmaken' : m.mode === 'open' ? 'Toevoegen' : m.mode === 'token' ? 'Token' : 'Verbinden';
    const icon = m.mode === 'open' ? <Plus size={14} /> : m.mode === 'token' ? <KeyRound size={14} /> : <LogIn size={14} />;
    return <Button size="small" type="primary" loading={busy === m.slug} icon={icon} onClick={() => connect(m)}>{label}</Button>;
  };
  const agents = SHOP_AGENTS.filter((a) => match(q, a)); const skills = SHOP_SKILLS.filter((s) => match(q, s)); const mcps = SHOP_MCPS.filter((m) => match(q, m));
  const none = <div className="seth" style={{ textAlign: 'center', padding: 24 }}>Niets gevonden voor "{q}".</div>;

  const panes = {
    agents: agents.length ? <div className="shopgrid">{agents.map((a) => <Card key={a.slug} icon={<BotFace bot={a} size={44} />} title={a.name} desc={a.description}
      action={hasBot(a.name) ? added : <Button size="small" type="primary" loading={busy === a.slug} icon={<Plus size={14} />} onClick={() => addAgent(a)}>Toevoegen</Button>} />)}</div> : none,
    skills: (<>
      {skills.length ? <div className="shopgrid">{skills.map((s) => <Card key={s.slug} icon={<AddonIcon icon={s.icon} kind="skill" />} title={s.name} desc={s.description}
        action={mine(s.slug) ? added : <Button size="small" type="primary" loading={busy === s.slug} icon={<Plus size={14} />} onClick={async () => { const r = await addAddon({ kind: 'skill', ...s }, s.slug); if (r !== true) toast.error(r.message); }}>Toevoegen</Button>} />)}</div> : none}
      <Button block style={{ marginTop: 12 }} icon={<Plus size={14} />} onClick={() => setCustom({ kind: 'skill', name: '', description: '', prompt: '' })}>Eigen skill maken</Button>
    </>),
    mcp: (<>
      {mcps.length ? MCP_GROUPS.map((g) => {
        const list = mcps.filter((m) => m.mode === g.mode);
        return list.length ? (<div key={g.mode}>
          <div className="grouphead"><div className="sett">{g.title}</div><div className="seth">{g.hint}</div></div>
          <div className="shopgrid">{list.map((m) => <Card key={m.slug} icon={<AddonIcon icon={`logo:${m.logo}`} kind="mcp" />} title={m.name} desc={m.description} action={mcpButton(m)} />)}</div>
        </div>) : null;
      }) : none}
      <Button block style={{ marginTop: 12 }} icon={<Plus size={14} />} onClick={() => setCustom({ kind: 'mcp', name: '', url: '', auth: '' })}>Eigen MCP-server toevoegen</Button>
    </>),
    mine: addons.length ? (
      <div className="setcard">{addons.map((a) => (
        <div className="setrow" key={a.id}>
          <div className="settx"><div className="sett rowic"><AddonIcon icon={a.icon} kind={a.kind} size={28} />{a.name}<Tag>{a.kind === 'mcp' ? 'MCP' : 'skill'}</Tag>{a.pending && <Tag color="warning">inloggen niet afgerond</Tag>}</div>
            <div className="seth">{a.kind === 'mcp' ? (a.pending ? a.url : `${a.url} · ${a.tools.length} tools${a.oauth ? ' · ingelogd' : a.hasAuth ? ' · met token' : ''}`) : a.description}</div></div>
          <div className="setc">
            {a.oauth && <Button size="small" loading={busy === a.id} icon={<LogIn size={14} />} onClick={() => reconnect(a)}>{a.pending ? 'Inloggen' : 'Opnieuw'}</Button>}
            {!a.pending && <><span className="seth">alle bots</span><Switch checked={a.is_global} onChange={(on) => setGlobal(a, on)} /></>}
            <ActionIcon icon={Trash2} size="small" title="Verwijderen" onClick={() => remove(a)} />
          </div>
        </div>))}</div>
    ) : <Empty title="Nog niets toegevoegd" description="Kies een skill of MCP-server uit de Marketplace." />,
  };
  const count = { agents: SHOP_AGENTS.length, skills: SHOP_SKILLS.length, mcp: SHOP_MCPS.length };

  return (
    <div className="page">
      <div className="pagehead"><ActionIcon icon={ArrowLeft} title="Terug" onClick={onBack} /><Text style={{ fontWeight: 650, fontSize: 17, flex: 1 }}>{forBot ? `Toevoegen aan ${forBot.name || 'nieuwe bot'}` : 'Marketplace'}</Text></div>
      <div className="pagebody">
        <div className="seth" style={{ textAlign: 'center', padding: '4px 0 12px' }}>{forBot ? 'Kies wat je wilt toevoegen; het staat daarna meteen aan voor deze bot.' : 'Geef je bots nieuwe mogelijkheden. Skills en MCP-servers zet je per bot aan in de instellingen, of hier voor alle bots tegelijk.'}</div>
        {tab !== 'mine' && <SearchBar value={q} onChange={(e) => setQ(val(e))} onInputChange={setQ} placeholder="Zoeken" allowClear style={{ marginBottom: 10 }} />}
        <div className="tabscroll"><Tabs activeKey={tab} onChange={setTab} items={[...(forBot ? [] : [{ key: 'agents', label: `Agents (${count.agents})` }]), { key: 'skills', label: `Skills (${count.skills})` }, { key: 'mcp', label: `MCP (${count.mcp})` }, { key: 'mine', label: `Van mij (${addons.length})` }]} /></div>
        <div className="panes">{panes[tab]}</div>
      </div>
      <Modal open={!!custom} title={custom?.kind === 'mcp' ? 'Eigen MCP-server' : 'Eigen skill'} okText="Toevoegen" cancelText="Annuleren" confirmLoading={busy === 'custom'} onOk={saveCustom} onCancel={() => setCustom(null)} onOpenChange={(o) => { if (!o) setCustom(null); }} width={500}>
        {custom && (
          <div style={{ display: 'grid', gap: 10, paddingTop: 8 }}>
            <Input value={custom.name} onChange={(e) => setCustom((p) => ({ ...p, name: val(e) }))} placeholder="Naam" maxLength={40} />
            {custom.kind === 'mcp' ? (<>
              <Input value={custom.url} onChange={(e) => setCustom((p) => ({ ...p, url: val(e) }))} placeholder="https://voorbeeld.nl/mcp" />
              <Input type="password" value={custom.auth} onChange={(e) => setCustom((p) => ({ ...p, auth: val(e) }))} placeholder="Token (optioneel)" autoComplete="off" />
              <div className="seth">De server moet via https bereikbaar zijn (Streamable HTTP). Vraagt de server om inloggen (OAuth), dan ga je vanzelf naar de inlogpagina. Een token wordt als Bearer meegestuurd.</div>
            </>) : <><Input value={custom.description} onChange={(e) => setCustom((p) => ({ ...p, description: val(e) }))} placeholder="Wanneer gebruikt de bot deze skill? (één zin)" maxLength={160} /><TextArea value={custom.prompt} onChange={(e) => setCustom((p) => ({ ...p, prompt: val(e) }))} placeholder={'De werkwijze, stap voor stap. De bot laadt dit pas als hij de skill gebruikt.\n1. …\n2. …'} autoSize={{ minRows: 5, maxRows: 12 }} maxLength={3000} /></>}
          </div>)}
      </Modal>
      <Modal open={!!ask} title={ask ? `${ask.m.name} verbinden` : ''} okText="Verbinden" cancelText="Annuleren" confirmLoading={!!ask && busy === ask.m.slug} width={500}
        onOk={() => connect(ask.m, ask.mode === 'token' ? { auth: ask.auth } : { client_id: ask.client_id, client_secret: ask.client_secret })} onCancel={() => setAsk(null)} onOpenChange={(o) => { if (!o) setAsk(null); }}>
        {ask?.mode === 'token' && (
          <div style={{ display: 'grid', gap: 10, paddingTop: 8 }}>
            <Input type="password" value={ask.auth} onChange={(e) => setAsk((p) => ({ ...p, auth: val(e) }))} placeholder="Token" autoComplete="off" />
            <div className="seth">{ask.m.tokenHint}. Het token blijft op de server en wordt nooit teruggestuurd naar je browser.</div>
          </div>)}
        {ask?.mode === 'google' && (
          <div style={{ display: 'grid', gap: 10, paddingTop: 8 }}>
            <div className="seth">Google laat alleen inloggen toe via een eigen OAuth-client. Maak er één in Google Cloud Console (APIs en services → Inloggegevens → OAuth-client-ID, type Webapplicatie) met deze redirect-URI:</div>
            <Input value={ask.redirectUri} readOnly />
            <Input value={ask.client_id} onChange={(e) => setAsk((p) => ({ ...p, client_id: val(e) }))} placeholder="Client-ID" autoComplete="off" />
            <Input type="password" value={ask.client_secret} onChange={(e) => setAsk((p) => ({ ...p, client_secret: val(e) }))} placeholder="Clientgeheim" autoComplete="off" />
            <div className="seth">Je vult dit één keer in; de andere Google-diensten gebruiken daarna dezelfde client.</div>
          </div>)}
      </Modal>
    </div>
  );
}
