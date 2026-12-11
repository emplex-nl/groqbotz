import '@lobehub/ui/theme.css';
import '@lobehub/ui/style.css';
import './globals.css';
import { ClerkProvider } from '@clerk/nextjs';

// statusBarStyle 'default', not 'black-translucent': iOS 27 blurs the top edge of translucent installed apps.
export const metadata = {
  title: 'groqbotz', description: 'Je eigen bots, low key.', applicationName: 'groqbotz', robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: 'groqbotz', statusBarStyle: 'default' },
  icons: { icon: '/favicon.png', apple: '/apple-touch-icon.png' },
};
// interactiveWidget resizes-content: on Android the keyboard shrinks the page, so the composer stays above it.
// maximumScale + userScalable off: no zoom on double tap or when an input gets focus.
export const viewport = { width: 'device-width', initialScale: 1, maximumScale: 1, userScalable: false, viewportFit: 'cover', interactiveWidget: 'resizes-content', themeColor: '#000000' };
export const dynamic = 'force-dynamic';

export default function RootLayout({ children }) {
  return (
    <ClerkProvider>
      <html lang="nl" data-theme="dark" suppressHydrationWarning>
        <body><div className="remove-blur" aria-hidden="true" /><div id="app">{children}</div></body>
      </html>
    </ClerkProvider>
  );
}
