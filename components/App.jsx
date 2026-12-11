'use client';

import { UserButton } from '@clerk/nextjs';
import { ActionIcon, AgentAvatar, Button, ConfigProvider, CopyButton, Drawer, Empty, Skeleton, Tag, TextArea, Tooltip } from '@lobehub/ui';
import { ChatItem } from '@lobehub/ui/chat';
import { ArrowUp, Menu, Mic, Moon, PanelLeftClose, Plus, Settings2, Square, SquarePen, Store, Sun, Globe, Clock, Bot, Plug, Bell, BellOff, Terminal, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { Toaster } from '@yusufceng1z/ding-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { SUGGESTIONS } from '@/lib/models';
import Settings from './Settings';
import Shop from './Shop';
import { AddonIcon } from './icons';
import { useKeyboardViewport } from './keyboard';
import { toast, BotFace, EMPTY_BOT, api, val } from './parts';

// The model's web search leaves citation marks like 【1†L8-L10】 in the text; they mean nothing to the reader.
const tidy = (t) => String(t || '').replace(/【[^】]*】/g, '').replace(/ +([.,;:!?])/g, '$1');

// Text box with voice input (Groq Whisper) and send/stop.
function Composer({ bot, busy, onSend, onStop, autoFocus, bots = [], skills = [] }) {
  const [text, setText] = useState('');
  const [rec, setRec] = useState('idle'); // idle | recording | transcribing
  const media = useRef(null);
  const [pick, setPick] = useState(0);
  const [closed, setClosed] = useState('');
  const send = () => { const t = text.trim(); if (!t || busy) return; setText(''); onSend(t); };
  // "@" tags another bot, "$" calls a skill: suggest names while the last word starts with one of them.
  const m = /(^|\s)([@$])([^\s@$]*)$/.exec(text);
  const q = m ? m[3].toLowerCase() : '';
  const sugg = m && closed !== text ? (m[2] === '@' ? bots.filter((b) => b.id !== bot.id).map((b) => ({ key: b.id, name: b.name, hint: b.description, bot: b })) : skills.map((k) => ({ key: k.id, name: k.name, hint: k.description, icon: k.icon })))
    .filter((x) => x.name.toLowerCase().includes(q)).slice(0, 6) : [];
  const choose = (x) => { setText(text.slice(0, text.length - m[3].length) + x.name + ' '); setPick(0); };
  const onKey = (e) => {
    if (sugg.length) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setPick((p) => (p + (e.key === 'ArrowDown' ? 1 : sugg.length - 1)) % sugg.length); return; }
      if ((e.key === 'Enter' && !e.shiftKey) || e.key === 'Tab') { e.preventDefault(); choose(sugg[Math.min(pick, sugg.length - 1)]); return; }
      if (e.key === 'Escape') { setClosed(text); return; }
    }
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); }
  };
  const startRec = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find((t) => window.MediaRecorder?.isTypeSupported?.(t)) || '';
      const mr = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      const chunks = [];
      mr.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setRec('transcribing');
        try {
          const fd = new FormData();
          fd.append('file', new Blob(chunks, { type: mr.mimeType || 'audio/webm' }), `spraak.${(mr.mimeType || '').includes('mp4') ? 'm4a' : 'webm'}`);
          const r = await fetch('/api/transcribe', { method: 'POST', body: fd });
          const d = await r.json().catch(() => ({}));
          if (!r.ok) throw new Error(d.error || `Fout ${r.status}`);
          if (d.text) setText((p) => (p ? `${p} ${d.text}` : d.text)); else toast.info('Niets verstaan');
        } catch (e) { toast.error(e.message); } finally { setRec('idle'); }
      };
      media.current = mr; mr.start(); setRec('recording');
    } catch { toast.error('Geen toegang tot de microfoon'); }
  };
  const stopRec = () => { media.current?.state === 'recording' && media.current.stop(); };
  return (
    <div className="composer">
      {sugg.length > 0 && (
        <div className="sugg">{sugg.map((x, i) => (
          <div key={x.key} className={`sg${i === Math.min(pick, sugg.length - 1) ? ' on' : ''}`} onMouseDown={(e) => { e.preventDefault(); choose(x); }}>
            {x.bot ? <BotFace bot={x.bot} size={26} /> : <AddonIcon icon={x.icon} kind="skill" size={26} />}
            <div className="tx"><div className="t">{m[2]}{x.name}</div>{x.hint && <div className="d">{x.hint}</div>}</div>
          </div>))}</div>)}
      <div className="box">
        <TextArea value={text} onChange={(e) => setText(val(e))} onKeyDown={onKey} autoFocus={autoFocus} variant="borderless"
          placeholder={rec === 'recording' ? 'Luisteren…' : rec === 'transcribing' ? 'Uitschrijven…' : `Vraag ${bot.name} iets, @bot of $skill`} autoSize={{ minRows: 1, maxRows: 6 }} />
        <span className="btn"><ActionIcon icon={rec === 'recording' ? Square : Mic} title={rec === 'recording' ? 'Stop opname' : 'Inspreken'} active={rec === 'recording'} loading={rec === 'transcribing'} onClick={rec === 'recording' ? stopRec : startRec} /></span>
        <span className="btn">{busy
          ? <Button shape="circle" icon={<Square size={16} />} onClick={onStop} aria-label="Stop" />
          : <Button type="primary" shape="circle" icon={<ArrowUp size={18} />} disabled={!text.trim()} onClick={send} aria-label="Stuur" />}</span>
      </div>
    </div>
  );
}

// App mark: logo + name. Used on top of the sidebar and as the title of the mobile drawer.
const Brand = () => <span className="brandmark"><AgentAvatar shape="lobot" color="gray" size={26} animated followPointer />groqbotz</span>;

function Sidebar({ bots, bot, view, theme, setTheme, inDrawer, unread, push, onPush, onBot, onNewBot, onMarket, onCollapse }) {
  return (
    <div className="side-in">
      {!inDrawer && <div className="brand"><Brand /><span style={{ flex: 1 }} /><ActionIcon icon={PanelLeftClose} title="Inklappen" onClick={onCollapse} /></div>}
      <div className="label">Bots</div>
      <div className="scroll">
        {bots === null && <div style={{ padding: 10 }}><Skeleton /></div>}
        {bots?.map((b) => (
          <div key={b.id} className={`row${b.id === bot?.id && view !== 'market' ? ' on' : ''}`} onClick={() => onBot(b.id)}>
            <BotFace bot={b} size={36} />
            <div className="tx"><div className="t">{b.name}{unread?.has(b.id) && <span className="dot" />}</div><div className="d">{b.last_chat?.title || b.description || 'Nog geen chat'}</div></div>
          </div>
        ))}
        {bots && <div className="row add" onClick={onNewBot}><span className="plus"><Plus size={18} /></span><div className="tx"><div className="t">Nieuwe bot</div></div></div>}
      </div>
      <div className="bottom">
        <div className={`nav${view === 'market' ? ' on' : ''}`} onClick={onMarket}><Store size={17} />Marketplace</div>
        <div className="foot"><UserButton /><span style={{ flex: 1 }} />{push !== 'none' && <ActionIcon icon={push === 'on' ? Bell : BellOff} title={push === 'on' ? 'Meldingen staan aan' : 'Meldingen aanzetten'} onClick={onPush} />}<ActionIcon icon={theme === 'dark' ? Sun : Moon} title={theme === 'dark' ? 'Licht' : 'Donker'} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} /></div>
      </div>
    </div>
  );
}

// Small chips above an answer: which bots, MCP tools or web search were used.
function Used({ tools, bots }) {
  if (!tools?.length) return null;
  const seen = new Set();
  return (
    <div className="used">{tools.filter((t) => { const k = t.kind + t.label; if (seen.has(k)) return false; seen.add(k); return true; }).map((t, i) => {
      const b = t.kind === 'bot' ? bots.find((x) => x.id === t.botId) : null;
      return <span className="usedchip" key={i}>{b ? <BotFace bot={b} size={18} /> : (t.kind === 'web' ? <Globe size={13} /> : t.kind === 'browser' ? <Globe size={13} /> : t.kind === 'script' ? <Terminal size={13} /> : t.kind === 'skill' ? <Sparkles size={13} /> : t.kind === 'task' ? <Clock size={13} /> : t.kind === 'made' ? <Bot size={13} /> : <Plug size={13} />)}{t.kind === 'bot' ? `${t.label} geraadpleegd` : t.label}</span>;
    })}</div>
  );
}

function Shell() {
  const [theme, setTheme] = useState('dark');
  const [bots, setBots] = useState(null);
  const [addons, setAddons] = useState([]);
  const [botId, setBotId] = useState(null);
  const [chatId, setChatId] = useState(null);
  const [msgs, setMsgs] = useState([]);
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState('chat'); // chat | settings | market
  const [collapsed, setCollapsed] = useState(false);
  const [edit, setEdit] = useState(null);
  const [marketTab, setMarketTab] = useState('agents');
  const [marketFrom, setMarketFrom] = useState(null); // 'settings' when opened from a bot's settings
  const [autoAdd, setAutoAdd] = useState(null);
  const [unread, setUnread] = useState(() => new Set());
  const [push, setPush] = useState('none'); // none (not supported) | off | on
  const seen = useRef({}); // bot id -> time of the newest chat activity we have shown
  const [nav, setNav] = useState(false);
  const abort = useRef(null);
  const end = useRef(null);
  const bot = bots?.find((b) => b.id === botId) || null;

  useEffect(() => { setTheme(localStorage.getItem('groqbotz-theme') || 'dark'); setCollapsed(localStorage.getItem('groqbotz-side') === 'closed'); if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {}); }, []);
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('groqbotz-theme', theme); document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme === 'dark' ? '#000000' : '#ffffff'); }, [theme]);
  // Scroll the message list itself (not the page): scrollIntoView would also move the document on iOS.
  const toEnd = useCallback(() => { const box = end.current?.closest('.msgs'); if (box) box.scrollTop = box.scrollHeight; }, []);
  useEffect(() => { toEnd(); }, [msgs, toEnd]);
  // Keyboard up: the list shrinks above the composer, so jump to the latest message (after the resize lands).
  useKeyboardViewport(useCallback(() => requestAnimationFrame(toEnd), [toEnd]));

  const loadAddons = useCallback(async () => { try { setAddons((await api('/api/addons')).addons); } catch (e) { toast.error(e.message); } }, []);
  useEffect(() => {
    api('/api/bots').then((d) => {
      setBots(d.bots); const last = new URLSearchParams(location.search).get('bot') || localStorage.getItem('groqbotz-bot'); setBotId(d.bots.find((b) => b.id === last)?.id || d.bots[0]?.id || null);
      for (const b of d.bots) seen.current[b.id] = b.last_chat?.updated_at || 0;
      if (new URLSearchParams(location.search).get('bot')) history.replaceState(null, '', '/');
      // Back from a service's login page (/api/mcp/callback): continue where the user left off.
      const q = new URLSearchParams(location.search); const m = q.get('market');
      if (!m) return;
      history.replaceState(null, '', '/');
      let from = {}; try { from = JSON.parse(sessionStorage.getItem('groqbotz-return') || '{}'); } catch { /* none */ }
      sessionStorage.removeItem('groqbotz-return');
      const b = d.bots.find((x) => x.id === from.botId);
      setMarketTab('mcp');
      if (m === 'ok') toast.success(q.get('msg') || 'Verbonden'); else toast.error(q.get('msg') || 'Verbinden mislukt');
      if (b) { setEdit(b); setMarketFrom('settings'); }
      if (b && m === 'ok' && q.get('id')) { setAutoAdd({ id: q.get('id') }); setView('settings'); } else setView('market');
    })
      .catch((e) => { toast.error(e.message); setBots([]); });
    loadAddons();
  }, [loadAddons]);
  // Picking a bot puts its latest chat in focus (or the start screen when there is none yet).
  const openLatest = useCallback(async (b) => {
    abort.current?.abort();
    if (!b?.last_chat) { setChatId(null); setMsgs([]); return; }
    setChatId(b.last_chat.id);
    try { setMsgs((await api(`/api/chats/${b.last_chat.id}`)).messages); } catch { setChatId(null); setMsgs([]); }
  }, []);
  const botsRef = useRef(null); botsRef.current = bots;
  const live = useRef({}); live.current = { busy, botId };
  // Planned tasks answer while nobody is typing: look for new activity, refresh the open chat, mark other bots.
  useEffect(() => {
    const check = async () => {
      if (document.hidden || live.current.busy || !botsRef.current) return;
      let d; try { d = await api('/api/bots'); } catch { return; }
      if (live.current.busy) return;
      const fresh = d.bots.filter((b) => (b.last_chat?.updated_at || 0) > (seen.current[b.id] ?? 0));
      for (const b of d.bots) seen.current[b.id] = b.last_chat?.updated_at || 0;
      setBots(d.bots);
      if (!fresh.length) return;
      const here = fresh.find((b) => b.id === live.current.botId);
      if (here) openLatest(here);
      const others = fresh.filter((b) => b.id !== live.current.botId).map((b) => b.id);
      if (others.length) setUnread((p) => new Set([...p, ...others]));
    };
    const t = setInterval(check, 15000);
    const onMsg = (e) => { const id = e.data?.type === 'open' && new URL(e.data.url, location.origin).searchParams.get('bot'); if (id) { setBotId(id); setView('chat'); } check(); };
    document.addEventListener('visibilitychange', check); navigator.serviceWorker?.addEventListener('message', onMsg);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', check); navigator.serviceWorker?.removeEventListener('message', onMsg); };
  }, [openLatest]);
  // Notifications on this device.
  useEffect(() => { if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return; navigator.serviceWorker.ready.then((r) => r.pushManager.getSubscription()).then((s) => setPush(s ? 'on' : 'off')).catch(() => {}); }, []);
  const togglePush = async () => {
    try {
      const reg = await navigator.serviceWorker.ready;
      const cur = await reg.pushManager.getSubscription();
      if (cur) { await api('/api/push', { method: 'DELETE', body: JSON.stringify({ endpoint: cur.endpoint }) }).catch(() => {}); await cur.unsubscribe(); setPush('off'); toast.success('Meldingen uit'); return; }
      if ((await Notification.requestPermission()) !== 'granted') { toast.error('Meldingen zijn geblokkeerd in de instellingen van je toestel of browser'); return; }
      const { publicKey } = await api('/api/push');
      const raw = atob(publicKey.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (publicKey.length % 4)) % 4));
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(raw, (c) => c.charCodeAt(0)) });
      await api('/api/push', { method: 'POST', body: JSON.stringify({ subscription: sub.toJSON() }) });
      setPush('on'); toast.success('Meldingen aan');
    } catch (e) { toast.error(`Meldingen aanzetten lukt niet: ${e.message}`); }
  };
  useEffect(() => { if (!botId) return; localStorage.setItem('groqbotz-bot', botId); openLatest(botsRef.current?.find((b) => b.id === botId)); }, [botId, openLatest]);
  const setSide = (closed) => { setCollapsed(closed); localStorage.setItem('groqbotz-side', closed ? 'closed' : 'open'); };
  const openMenu = () => { if (window.matchMedia('(max-width: 820px)').matches) setNav(true); else setSide(false); };

  const newChat = () => { abort.current?.abort(); setChatId(null); setMsgs([]); setView('chat'); setNav(false); };
  const pickBot = (id) => { if (id !== botId) setBotId(id); setUnread((p) => { if (!p.has(id)) return p; const n = new Set(p); n.delete(id); return n; }); setView('chat'); setNav(false); };
  const delBot = async (b) => {
    if (!confirm(`Bot "${b.name}" en al zijn chats verwijderen?`)) return;
    try { await api(`/api/bots/${b.id}`, { method: 'DELETE' }); const rest = bots.filter((x) => x.id !== b.id); setBots(rest); if (b.id === botId) setBotId(rest[0]?.id || null); setView('chat'); toast.success('Bot verwijderd'); } catch (e) { toast.error(e.message); }
  };
  const saved = (b) => { setBots((p) => (p.some((x) => x.id === b.id) ? p.map((x) => (x.id === b.id ? { ...b, last_chat: x.last_chat } : x)) : [...p, b])); setBotId(b.id); setEdit(b); setView('chat'); };
  const openSettings = (b) => { setEdit(b); setAutoAdd(null); setView('settings'); setNav(false); };
  const openMarket = (tab, from = null) => { if (tab) setMarketTab(tab); else if (marketFrom && marketTab !== 'mine') setMarketTab('agents'); setMarketFrom(from); setView('market'); setNav(false); };

  const send = async (message) => {
    if (busy || !bot) return;
    setBusy(true);
    const tmp = `tmp-${Date.now()}`; const aid = `${tmp}-a`;
    setMsgs((p) => [...p, { id: tmp, role: 'user', content: message }, { id: aid, role: 'assistant', content: '', loading: true, meta: { tools: [] } }]);
    const patch = (fn) => setMsgs((p) => p.map((m) => (m.id === aid ? fn(m) : m)));
    const ctrl = new AbortController(); abort.current = ctrl;
    try {
      const r = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ botId: bot.id, chatId, message }), signal: ctrl.signal });
      if (!r.ok) { const d = await r.json().catch(() => ({})); throw new Error(d.error || `Fout ${r.status}`); }
      const id = r.headers.get('X-Chat-Id'); if (id && id !== chatId) setChatId(id);
      if (id) setBots((p) => p.map((b) => (b.id === bot.id ? { ...b, last_chat: { id, title: b.last_chat?.id === id ? b.last_chat.title : message.replace(/\s+/g, ' ').slice(0, 60) } } : b)));
      const reader = r.body.getReader(); const dec = new TextDecoder(); let buf = ''; let full = ''; let failed = '';
      for (;;) {
        const { done, value } = await reader.read(); if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split('\n'); buf = lines.pop() || '';
        for (const line of lines) {
          if (!line) continue;
          let ev; try { ev = JSON.parse(line); } catch { continue; }
          if (ev.t === 'd') { full += ev.v; const snap = full; patch((m) => ({ ...m, content: snap, loading: false })); }
          else if (ev.t === 'tool') { patch((m) => ({ ...m, meta: { tools: [...(m.meta?.tools || []), ev] } })); if (ev.kind === 'made') api('/api/bots').then((d) => setBots(d.bots)).catch(() => {}); }
          else if (ev.t === 'err') failed = ev.v;
        }
      }
      if (failed) throw new Error(failed);
      if (!full.trim()) throw new Error('Leeg antwoord van het model.');
    } catch (e) {
      if (e.name !== 'AbortError') { toast.error(e.message); setMsgs((p) => p.filter((m) => !(m.id === aid && !m.content))); }
    } finally {
      setMsgs((p) => p.map((m) => (m.loading ? { ...m, loading: false } : m)));
      setBusy(false); abort.current = null; if (bot) seen.current[bot.id] = Date.now() + 5000; // our own message is not news
    }
  };

  const skillList = addons.filter((a) => a.kind === 'skill');
  const sideProps = { bots, bot, view, theme, setTheme, unread, push, onPush: togglePush, onBot: pickBot, onNewBot: () => openSettings(EMPTY_BOT), onMarket: () => openMarket() };
  const home = view === 'chat' && bot && !msgs.length;
  const burger = <span className="burger"><ActionIcon icon={Menu} title="Menu" onClick={openMenu} /></span>;

  return (
    <div className={`shell${collapsed ? ' collapsed' : ''}`}>
      <aside className="side"><Sidebar {...sideProps} onCollapse={() => setSide(true)} /></aside>
      <Drawer open={nav} onClose={() => setNav(false)} placement="left" width={300} title={<Brand />}><Sidebar {...sideProps} inDrawer /></Drawer>

      <main className="main">
        {edit && (view === 'settings' || (view === 'market' && marketFrom)) && <div className="keep" style={view === 'settings' ? undefined : { display: 'none' }}><div className="mtop">{burger}</div><Settings bot={edit} addons={addons} botCount={bots?.length || 0} autoAdd={autoAdd} onBack={() => setView('chat')} onSaved={saved} onDelete={delBot} onShop={(tab) => openMarket(tab, 'settings')} /></div>}
        {view === 'market' && <><div className="mtop">{burger}</div><Shop tab={marketTab} onTab={setMarketTab} forBot={marketFrom ? edit : null} bots={bots || []} addons={addons} onBack={() => setView(marketFrom ? 'settings' : 'chat')} onAddonsChanged={loadAddons}
          onAdded={(a) => { if (marketFrom) { setAutoAdd({ id: a.id }); setView('settings'); } }}
          onBotAdded={(b) => setBots((p) => [...(p || []), b])} /></>}

        {view === 'chat' && (<>
          <div className="top">
            {burger}
            {bot && !home && <div className="who"><BotFace bot={bot} size={30} state={busy ? 'thinking' : 'idle'} live={busy} /><div className="n">{bot.name}</div></div>}
            <span style={{ flex: 1 }} />
            {bot && <Tooltip title="Bot instellingen"><span><ActionIcon icon={Settings2} onClick={() => openSettings(bot)} /></span></Tooltip>}
            {bot && <Tooltip title="Nieuwe chat"><span><ActionIcon icon={SquarePen} disabled={!!home} onClick={newChat} /></span></Tooltip>}
          </div>
          {bots === null && <div className="center"><Skeleton /></div>}
          {bots !== null && !bot && <div className="center"><Empty title="Nog geen bots" description="Maak je eerste bot of kies er een in de Marketplace." action={<Button type="primary" onClick={() => openSettings(EMPTY_BOT)}>Nieuwe bot</Button>} /></div>}
          {home && (
            <div className="home">
              <BotFace bot={bot} size={96} live />
              <h1>{bot.name}</h1>
              {bot.description && <div className="sub">{bot.description}</div>}
              <Composer bot={bot} busy={busy} onSend={send} onStop={() => abort.current?.abort()} autoFocus bots={bots} skills={skillList} />
              <div className="chips">{SUGGESTIONS.map((s) => <Button key={s} shape="round" size="small" onClick={() => send(s)}>{s}</Button>)}</div>
            </div>
          )}
          {bot && !home && (<>
            <div className="msgs"><div className="col">
              {msgs.map((m) => (m.role === 'user'
                ? <ChatItem key={m.id} variant="bubble" placement="right" primary showAvatar={false} showTitle={false} avatar={{ avatar: '🙂', title: 'Jij' }} message={m.content} />
                : <ChatItem key={m.id} variant="docs" placement="left" showTitle={false} loading={!!m.loading && !m.meta?.tools?.length}
                    avatar={{ avatar: <BotFace bot={bot} size={32} state={m.loading ? 'thinking' : 'idle'} live={!!m.loading} />, title: bot.name }}
                    aboveMessage={<Used tools={m.meta?.tools} bots={bots} />} message={tidy(m.content)}
                    actions={m.content && !m.loading ? <CopyButton content={tidy(m.content)} /> : null} />))}
              <div ref={end} />
            </div></div>
            <Composer bot={bot} busy={busy} onSend={send} onStop={() => abort.current?.abort()} bots={bots} skills={skillList} />
          </>)}
        </>)}
      </main>
      <Toaster position="top-center" theme={theme === "light" ? "light" : "dark"} />
    </div>
  );
}

export default function App() {
  return (
    <ConfigProvider motion={motion}>
      <Shell />
    </ConfigProvider>
  );
}
