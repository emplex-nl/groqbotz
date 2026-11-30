import '@lobehub/ui/theme.css';
import '@lobehub/ui/style.css';
import './globals.css';
import { ClerkProvider } from '@clerk/nextjs';
import TopEdge from '@/components/TopEdge';

// statusBarStyle 'default', not 'black-translucent': iOS 27 blurs the top edge of translucent installed apps.
export const metadata = {
  title: 'groqbotz', description: 'Je eigen bots, low key.', applicationName: 'groqbotz', robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: 'groqbotz', statusBarStyle: 'default' },
  icons: { icon: '/favicon.png', apple: '/apple-touch-icon.png' },
};
// maximumScale + userScalable off: no zoom on double tap or when an input gets focus.
export const viewport = { width: 'device-width', initialScale: 1, maximumScale: 1, userScalable: false, viewportFit: 'cover', themeColor: '#000000' };
export const dynamic = 'force-dynamic';

export default function RootLayout({ children }) {
  return (
    <ClerkProvider>
      <html lang="nl" data-theme="dark" suppressHydrationWarning>
        <body><TopEdge /><div id="app">{children}</div></body>
      </html>
    </ClerkProvider>
  );
}
