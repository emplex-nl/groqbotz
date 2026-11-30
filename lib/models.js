// Groq models available on the free plan (checked 30 Nov 2026).
export const MODELS = [
  { value: 'openai/gpt-oss-120b', label: 'GPT-OSS 120B', hint: 'slim' },
  { value: 'openai/gpt-oss-20b', label: 'GPT-OSS 20B', hint: 'snel' },
  { value: 'qwen/qwen3.8-27b', label: 'Qwen 3.8 27B', hint: 'alternatief' },
];
export const DEFAULT_MODEL = MODELS[0].value;
export const isModel = (m) => MODELS.some((x) => x.value === m);
export const modelLabel = (m) => MODELS.find((x) => x.value === m)?.label || m;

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
