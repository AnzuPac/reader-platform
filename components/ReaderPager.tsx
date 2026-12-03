'use client';
import { useEffect, useState } from 'react';

export default function ReaderPager() {
  const [paged, setPaged] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(1);

  const container = () => document.querySelector<HTMLElement>('.tl-screen--reader .prose-reader, .reader');
  const totalFor = (el: HTMLElement) => {
    const w = el.clientWidth || 1;
    return Math.max(1, Math.ceil((el.scrollWidth - el.clientWidth) / w) + 1);
  };
  const measure = () => {
    const el = container();
    if (!el) return;
    const w = el.clientWidth || 1;
    const t = totalFor(el);
    setTotal(t);
    setPage(Math.min(t, Math.max(1, Math.round(el.scrollLeft / w) + 1)));
  };

  useEffect(() => {
    const check = () => {
      const on = document.documentElement.dataset.readerMode === 'paged';
      setPaged(on);
      if (on) setTimeout(measure, 60);
    };
    check();
    const obs = new MutationObserver(check);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-reader-mode'] });
    const el = container();
    const onScroll = () => measure();
    el?.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      obs.disconnect();
      el?.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measure);
    };
  }, []);

  useEffect(() => {
    if (!paged) return;
    const key = 'reader_page:' + location.pathname;
    const saved = Number(localStorage.getItem(key) || 0);
    if (saved > 0) {
      const timer = setTimeout(() => go(saved), 150);
      return () => clearTimeout(timer);
    }
  }, [paged]);

  useEffect(() => {
    if (!paged) return;
    try { localStorage.setItem('reader_page:' + location.pathname, String(page)); } catch {}
  }, [paged, page]);

  if (!paged) return null;

  function go(n: number) {
    const el = container();
    if (!el) return;
    const w = el.clientWidth || 1;
    const t = totalFor(el);
    const target = Math.min(t, Math.max(1, n));
    const left = Math.min((target - 1) * w, Math.max(0, el.scrollWidth - el.clientWidth));
    el.scrollTo({ left, behavior: 'smooth' });
    setPage(target);
  }

  const styleBtn: React.CSSProperties = { width: 46, height: 46, borderRadius: 23, border: '1px solid var(--tlp-line)', background: 'var(--tlp-panel)', color: 'var(--tlp-text)', fontSize: 22, lineHeight: 1 };

  const rtl = document.documentElement.dataset.readerDir === 'rtl';
  return (
    <>
      <div
        className="tlp-reader-zone tlp-reader-zone--left"
        aria-hidden="true"
        onClick={(e) => { e.stopPropagation(); go(rtl ? page + 1 : page - 1); }}
      />
      <div
        className="tlp-reader-zone tlp-reader-zone--right"
        aria-hidden="true"
        onClick={(e) => { e.stopPropagation(); go(rtl ? page - 1 : page + 1); }}
      />
      <div className="tlp-reader-pager" style={{ position: 'fixed', left: '50%', bottom: '92px', transform: 'translateX(-50%)', display: 'flex', alignItems: 'center', gap: 10, zIndex: 95 }}>
      <button type="button" style={styleBtn} onClick={() => go(page - 1)} aria-label="Previous page">‹</button>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <input
          type="number" min={1} max={total} value={page}
          onChange={(e) => setPage(Number(e.target.value) || 1)}
          onKeyDown={(e) => { if (e.key === 'Enter') go(Number((e.target as HTMLInputElement).value) || 1); }}
          aria-label="Page number"
          style={{ width: 56, height: 42, textAlign: 'center', borderRadius: 10, border: '1px solid var(--tlp-line)', background: 'var(--tlp-panel)', color: 'var(--tlp-text)', fontSize: 14 }}
        />
        <span style={{ fontSize: 12, color: 'var(--tlp-muted)' }}>/ {total}</span>
      </div>
      <button type="button" style={styleBtn} onClick={() => go(page + 1)} aria-label="Next page">›</button>
      </div>
    </>
  );
}
