'use client';

import { useEffect, useRef } from 'react';

// iOS 27 blurs the top edge of an installed web app. Two undocumented rules switch that off:
// a real fixed element near the top in the page colour (iOS takes the status bar colour from it),
// and that element has to *arrive* there after the first paint, so it moves up 1px.
// It sits under #app, in the page colour, so nobody sees it.
export default function TopEdge() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!(matchMedia('(display-mode: standalone)').matches || navigator.standalone)) { el.style.display = 'none'; return; }
    let raf = 0;
    const arrive = () => {
      cancelAnimationFrame(raf);
      el.style.top = '5px';
      raf = requestAnimationFrame(() => { raf = requestAnimationFrame(() => { el.style.top = '4px'; }); });
    };
    const onShow = () => { if (document.visibilityState === 'visible') arrive(); };
    arrive();
    document.addEventListener('visibilitychange', onShow);
    window.addEventListener('pageshow', onShow);
    return () => { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', onShow); window.removeEventListener('pageshow', onShow); };
  }, []);
  return <div id="top-edge" ref={ref} aria-hidden="true" />;
}
