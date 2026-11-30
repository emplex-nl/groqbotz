'use client';

import dynamic from 'next/dynamic';

// Lobe UI is client-only here: skipping SSR keeps the server bundle small and avoids hydration issues.
const App = dynamic(() => import('./App'), { ssr: false, loading: () => <div className="center" style={{ height: '100dvh', opacity: 0.6 }}>groqbotz laden…</div> });

export default function Loader() {
  return <App />;
}
