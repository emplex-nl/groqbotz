// The models a bot can use. Edit this list, or set NEXT_PUBLIC_MODELS to a JSON array of the same shape (see README).
// `value` is "<provider>:<model id>"; without a prefix it is a Groq model. Providers: groq, openrouter.
// Checked 1 Dec 2026. OpenRouter prices are per million tokens in/out and change; free models are rate-limited.
const DEFAULT_MODELS = [
  { value: 'openai/gpt-oss-120b', label: 'GPT-OSS 120B', hint: 'Groq · gratis · slim' },
  { value: 'openai/gpt-oss-20b', label: 'GPT-OSS 20B', hint: 'Groq · gratis · snel' },
  { value: 'qwen/qwen3.8-27b', label: 'Qwen 3.8 27B', hint: 'Groq · gratis' },
  { value: 'openrouter:openrouter/free', label: 'Gratis router', hint: 'OpenRouter · gratis · kiest zelf een gratis model' },
  { value: 'openrouter:google/gemma-4-31b-it:free', label: 'Gemma 4 31B', hint: 'OpenRouter · gratis' },
  { value: 'openrouter:nvidia/nemotron-3-ultra-550b-a55b:free', label: 'Nemotron 3 Ultra', hint: 'OpenRouter · gratis' },
  { value: 'openrouter:deepseek/deepseek-v4.1-flash-1017', label: 'DeepSeek V4.1 Flash', hint: 'OpenRouter · goedkoop' },
  { value: 'openrouter:openai/gpt-6-luna', label: 'GPT-6 Luna', hint: 'OpenRouter · goedkoop' },
  { value: 'openrouter:anthropic/claude-haiku-5.5', label: 'Claude Haiku 5.5', hint: 'OpenRouter · goedkoop' },
  { value: 'openrouter:openai/gpt-6.1-terra', label: 'GPT-6.1 Terra', hint: 'OpenRouter · midden' },
  { value: 'openrouter:google/gemini-4-hydrogen', label: 'Gemini 4 Hydrogen', hint: 'OpenRouter · midden' },
  { value: 'openrouter:anthropic/claude-sonnet-5.5', label: 'Claude Sonnet 5.5', hint: 'OpenRouter · midden' },
];
function fromEnv() {
  try {
    const list = JSON.parse(process.env.NEXT_PUBLIC_MODELS || 'null');
    const ok = Array.isArray(list) ? list.filter((m) => m && typeof m.value === 'string' && m.value).map((m) => ({ value: m.value, label: String(m.label || m.value), hint: String(m.hint || '') })) : [];
    return ok.length ? ok : null;
  } catch { return null; }
}
export const MODELS = fromEnv() || DEFAULT_MODELS;
export const DEFAULT_MODEL = MODELS[0].value;
export const isModel = (m) => MODELS.some((x) => x.value === m);
export const modelLabel = (m) => MODELS.find((x) => x.value === m)?.label || m;
// 'openrouter:vendor/model' -> {provider:'openrouter', id:'vendor/model'}; anything else is Groq.
export const splitModel = (m) => (String(m).startsWith('openrouter:') ? { provider: 'openrouter', id: String(m).slice(11) } : { provider: 'groq', id: String(m).replace(/^groq:/, '') });

// `emoji` holds the avatar as text: "agent-avatar:<shape>:<color>" (Lobe UI AgentAvatar).
export const STARTER_BOTS = [
  { name: 'Botz', emoji: 'agent-avatar:lobot:geekblue', description: 'Algemene assistent, kort en to the point', model: 'openai/gpt-oss-120b', config: { team: true, web: true },
    system_prompt: 'Je bent Botz, een nuchtere assistent. Antwoord kort, concreet en in de taal van de gebruiker. Geen opvulling.' },
  { name: 'Coder', emoji: 'agent-avatar:robot:green', description: 'Code schrijven, reviewen en debuggen', model: 'openai/gpt-oss-120b',
    system_prompt: 'Je bent een senior software engineer. Geef werkende code in codeblokken met de taal erbij, leg alleen uit wat nodig is, en noem aannames.' },
  { name: 'Snel', emoji: 'agent-avatar:rocket:orange', description: 'Het kleine snelle model voor korte vragen', model: 'openai/gpt-oss-20b',
    system_prompt: 'Antwoord zo kort mogelijk: één tot drie zinnen, tenzij om meer wordt gevraagd.' },
  { name: 'Maatje', emoji: 'agent-avatar:cat:magenta', description: 'Luchtig sparren en brainstormen', model: 'qwen/qwen3.8-27b',
    system_prompt: 'Je bent een vrolijke sparringpartner. Denk mee, stel af en toe een scherpe wedervraag en houd het luchtig en kort.' },
];

export const SUGGESTIONS = ['Leg iets uit alsof ik 12 ben', 'Help me een mail schrijven', 'Bedenk 5 namen voor een app', 'Review deze code'];
