'use client';
import { useEffect } from 'react';

// Keeps the app shell exactly as big as the part of the screen the on-screen keyboard leaves free.
// - Android Chrome/Firefox: the viewport meta has interactive-widget=resizes-content, so the layout
//   viewport (and 100dvh) already shrink; visualViewport then equals innerHeight and this is a no-op.
// - iOS Safari / home-screen app: the keyboard only shrinks the visual viewport, so we size the fixed
//   shell to visualViewport.height and move it to visualViewport.offsetTop (the W3C Visual Viewport API).
// Sets --app-h / --app-top on <html>, toggles html.kb while the keyboard is open, and calls onOpen once
// each time the keyboard comes up.
export function useKeyboardViewport(onOpen) {
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const root = document.documentElement;
    let full = 0, width = 0, open = false, raf = 0;
    const update = () => {
      raf = 0;
      // The largest height seen at this width is the height without keyboard (reset on rotation).
      if (vv.width !== width) { width = vv.width; full = 0; }
      full = Math.max(full, vv.height, window.innerHeight);
      const kb = full - vv.height > 120;
      root.style.setProperty('--app-h', `${Math.round(vv.height)}px`);
      root.style.setProperty('--app-top', `${Math.max(0, Math.round(vv.offsetTop))}px`);
      root.classList.toggle('kb', kb);
      // iOS scrolls the document to reveal the focused field; the shell already fits, so undo it.
      if (window.scrollY) window.scrollTo(0, 0);
      if (kb && !open) onOpen?.();
      open = kb;
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    vv.addEventListener('resize', schedule);
    vv.addEventListener('scroll', schedule);
    window.addEventListener('orientationchange', schedule);
    return () => {
      vv.removeEventListener('resize', schedule); vv.removeEventListener('scroll', schedule); window.removeEventListener('orientationchange', schedule);
      if (raf) cancelAnimationFrame(raf);
      root.classList.remove('kb'); root.style.removeProperty('--app-h'); root.style.removeProperty('--app-top');
    };
  }, [onOpen]);
}
