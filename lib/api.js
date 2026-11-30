import { auth } from '@clerk/nextjs/server';
import { migrate } from './db';

export const json = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

// Every API route: require a signed-in Clerk user and a migrated database.
export async function withUser(handler) {
  const { userId } = await auth();
  if (!userId) return json({ error: 'Niet ingelogd' }, 401);
  try {
    await migrate();
    return await handler(userId);
  } catch (e) {
    console.error(e);
    return json({ error: 'Serverfout' }, 500);
  }
}

export const clip = (v, n) => String(v ?? '').trim().slice(0, n);
