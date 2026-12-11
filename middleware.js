import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

const isPublic = createRouteMatcher(['/sign-in(.*)', '/api/cron', '/api/token-login']) // cron checks its own secret;

export default clerkMiddleware(async (auth, req) => {
  // ?token=… on any page: sign in through /api/token-login and come back without the token in the URL.
  const token = req.nextUrl.searchParams.get('token');
  if (token && !req.nextUrl.pathname.startsWith('/api/')) {
    const back = req.nextUrl.clone();
    back.searchParams.delete('token');
    const to = new URL('/api/token-login', req.url);
    to.searchParams.set('token', token);
    to.searchParams.set('next', back.pathname + back.search);
    return NextResponse.redirect(to);
  }
  if (!isPublic(req)) await auth.protect();
});

export const config = {
  matcher: ['/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)', '/(api|trpc)(.*)'],
};
