import { SignIn } from '@clerk/nextjs';

export default function Page() {
  return (
    <div style={{ display: 'grid', placeItems: 'center', minHeight: '100dvh', gap: 16, padding: 16 }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: '-.02em' }}>groqbotz</div>
        <div style={{ opacity: 0.6, marginBottom: 16 }}>Je eigen bots, low key.</div>
        <SignIn />
      </div>
    </div>
  );
}
