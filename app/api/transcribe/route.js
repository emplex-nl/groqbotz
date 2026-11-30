import { auth } from '@clerk/nextjs/server';

export const runtime = 'edge';
const MAX = 8 * 1024 * 1024; // ~8 MB, about 5 minutes of opus/webm

// POST multipart {file} -> {text}. Speech to text with Groq Whisper; the audio is not stored.
export async function POST(req) {
  const { userId } = await auth();
  if (!userId) return Response.json({ error: 'Niet ingelogd' }, { status: 401 });
  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  if (!file || typeof file === 'string') return Response.json({ error: 'Geen audio ontvangen' }, { status: 400 });
  if (file.size > MAX) return Response.json({ error: 'Opname is te lang' }, { status: 413 });
  if (file.size < 800) return Response.json({ text: '' });
  const out = new FormData();
  out.append('file', file, file.name || 'audio.webm');
  out.append('model', 'whisper-large-v3-turbo');
  out.append('response_format', 'json');
  out.append('temperature', '0');
  const r = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` }, body: out });
  if (!r.ok) {
    console.error('whisper', r.status, (await r.text().catch(() => '')).slice(0, 300));
    return Response.json({ error: r.status === 429 ? 'Groq-limiet bereikt. Probeer het zo opnieuw.' : `Spraakherkenning mislukt (${r.status}).` }, { status: 502 });
  }
  const d = await r.json();
  return Response.json({ text: String(d.text || '').trim() }, { headers: { 'Cache-Control': 'no-store' } });
}
