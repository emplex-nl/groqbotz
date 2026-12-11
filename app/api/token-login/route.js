import { auth, clerkClient } from '@clerk/nextjs/server';
import { createHash } from 'node:crypto';

// Sign in with ?token=… in the URL (like the other apps). URL_LOGIN_TOKENS is a JSON map of
// sha256(token) -> email. A valid token gets a one-time Clerk sign-in ticket; Clerk then sets
// its normal session cookies, so the token itself is never stored in the browser.
export const dynamic = 'force-dynamic';

function emailFor(token) {
  try {
    const map = JSON.parse(process.env.URL_LOGIN_TOKENS || '{}');
    return map[createHash('sha256').update(token).digest('hex')] || null;
  } catch { return null; }
}

export async function GET(req) {
  const url = new URL(req.url);
  const token = (url.searchParams.get('token') || '').trim();
  let next = url.searchParams.get('next') || '/';
  if (!next.startsWith('/') || next.startsWith('//')) next = '/';
  const email = token && emailFor(token);
  if (!email) return Response.redirect(new URL('/sign-in', url), 302);

  const client = await clerkClient();
  const { data } = await client.users.getUserList({ emailAddress: [email], limit: 1 });
  const user = data?.[0];
  if (!user) return Response.redirect(new URL('/sign-in', url), 302);

  const { userId } = await auth();
  if (userId === user.id) return Response.redirect(new URL(next, url), 302);

  const ticket = await client.signInTokens.createSignInToken({ userId: user.id, expiresInSeconds: 120 });
  const target = new URL('/sign-in', url);
  target.searchParams.set('__clerk_ticket', ticket.token);
  target.searchParams.set('redirect_url', new URL(next, url).toString());
  return Response.redirect(target, 302);
}
