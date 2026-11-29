'use client';
import { useEffect, useState } from 'react';

export default function ReaderPager() {
  const [paged, setPaged] = useState(false);
  useEffect(() => {
    const check = () => setPaged(document.documentElement.dataset.readerMode === 'paged');
    check();
    const obs = new MutationObserver(check);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-reader-mode'] });
    return () => obs.disconnect();
  }, []);
  if (!paged) return null;
  function turn(sign: number) {
    const el = (document.querySelector('.tl-screen--reader .prose-reader, .tl-screen--reader .reader, .reader') as HTMLElement | null);
    if (!el) return;
    const rtl = document.documentElement.dataset.readerDir === 'rtl';
    const step = (rtl ? -1 : 1) * sign * Math.max(el.clientWidth, window.innerWidth - 64);
    el.scrollBy({ left: step, behavior: 'smooth' });
    const surface = document.querySelector('.tl-screen--reader .reader-surface') as HTMLElement | null;
    if (surface && el.scrollWidth <= el.clientWidth + 2) surface.scrollBy({ left: step, behavior: 'smooth' });
  }
  return (
    <div className="tlp-reader-pager" style={{ position: 'fixed', left: '50%', bottom: '96px', transform: 'translateX(-50%)', display: 'flex', gap: '12px', zIndex: 95 }}>
      <button type="button" onClick={() => turn(-1)} aria-label="Previous page" style={{ width: 50, height: 50, borderRadius: 25, border: '1px solid var(--tlp-line)', background: 'var(--tlp-panel)', color: 'var(--tlp-text)', fontSize: 24 }}>‹</button>
      <button type="button" onClick={() => turn(1)} aria-label="Next page" style={{ width: 50, height: 50, borderRadius: 25, border: '1px solid var(--tlp-line)', background: 'var(--tlp-panel)', color: 'var(--tlp-text)', fontSize: 24 }}>›</button>
    </div>
  );
}
