'use client';
import { useEffect, useState } from 'react';
import type { Lang } from '@/lib/i18n';

type Theme = 'dark' | 'light' | 'sepia';

const GLOBAL: Record<Theme, Record<string, string>> = {
  dark: { '--tlp-bg': '#150f21', '--tlp-panel': '#1e1830', '--tlp-text': '#e4ddf2', '--tlp-muted': '#a99fc0', '--tlp-line': '#332a44', '--tlp-soft': '#241d36' },
  light: { '--tlp-bg': '#ffffff', '--tlp-panel': '#f5f7fb', '--tlp-text': '#1f2329', '--tlp-muted': '#5f6b7c', '--tlp-line': '#dde4ee', '--tlp-soft': '#eef2f8' },
  sepia: { '--tlp-bg': '#f4ecd8', '--tlp-panel': '#efe4cc', '--tlp-text': '#3a3226', '--tlp-muted': '#7a6b55', '--tlp-line': '#d8c9a8', '--tlp-soft': '#eadfc6' },
};

const THEMES: Record<Theme, { bg: string; fg: string; label: string }> = {
  dark: { bg: '#150f21', fg: '#e4ddf2', label: 'Tamna' },
  light: { bg: '#ffffff', fg: '#1f2329', label: 'Svetla' },
  sepia: { bg: '#f4ecd8', fg: '#3a3226', label: 'Sepija' },
};

const FONTS = [
  { label: 'Georgia', value: "Georgia, 'Times New Roman', serif" },
  { label: 'Inter', value: 'Inter, system-ui, sans-serif' },
  { label: 'Times', value: "'Times New Roman', serif" },
  { label: 'Verdana', value: 'Verdana, sans-serif' },
];

type Mode = 'scroll' | 'paged';
type Dir = 'ltr' | 'rtl';
type Prefs = { size: number; lh: number; theme: Theme; font: string; mode: Mode; dir: Dir };

const COPY: Record<Lang, { title: string; size: string; spacing: string; font: string; theme: string; light: string; dark: string; sepia: string; settings: string }> = {
  sr: { title: 'Podešavanja čitanja', size: 'Veličina teksta', spacing: 'Prored', font: 'Font', theme: 'Tema', light: 'Svetla', dark: 'Tamna', sepia: 'Sepija', settings: 'Podešavanja čitanja' },
  ru: { title: 'Настройки чтения', size: 'Размер текста', spacing: 'Интервал', font: 'Шрифт', theme: 'Тема', light: 'Светлая', dark: 'Тёмная', sepia: 'Сепия', settings: 'Настройки чтения' },
  en: { title: 'Reading settings', size: 'Text size', spacing: 'Line spacing', font: 'Font', theme: 'Theme', light: 'Light', dark: 'Dark', sepia: 'Sepia', settings: 'Reading settings' },
};

export default function ReaderSettings({ lang = 'sr' }: { lang?: Lang }) {
  const c = COPY[lang];
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState<Prefs>({ size: 18, lh: 1.9, theme: 'dark', font: FONTS[0].value, mode: 'scroll', dir: 'ltr' });

  function apply(p: Prefs) {
    const t = THEMES[p.theme];
    const root = document.documentElement;
    root.style.setProperty('--reader-size', `${p.size}px`);
    root.style.setProperty('--reader-lh', String(p.lh));
    root.style.setProperty('--reader-bg', t.bg);
    root.style.setProperty('--reader-fg', t.fg);
    root.style.setProperty('--reader-font', p.font || FONTS[0].value);
    root.dataset.readerMode = p.mode;
    root.dataset.readerDir = p.dir;
    const shell = document.querySelector<HTMLElement>('.tlp') || root;
    Object.entries(GLOBAL[p.theme]).forEach(([k, v]) => shell.style.setProperty(k, v));
    shell.setAttribute('data-theme', p.theme === 'sepia' ? 'light' : p.theme);
    if (p.theme === 'sepia') shell.setAttribute('data-reader-sepia', '1');
    else shell.removeAttribute('data-reader-sepia');
    // Окружение должно перекрашиваться целиком, иначе контраст убивает.
    document.documentElement.style.setProperty('background', t.bg, 'important');
    document.body.style.setProperty('background', t.bg, 'important');
    document.body.style.setProperty('color', t.fg, 'important');
    shell.style.setProperty('background', t.bg, 'important');
    shell.style.setProperty('color', t.fg, 'important');

    // Инлайн !important: перебивает унаследованные правила с !important.
    const q = document.querySelector<HTMLElement>('.tl-screen--reader .prose-reader, .reader');
    const s = document.querySelector<HTMLElement>('.tl-screen--reader .reader-surface');
    if (q) {
      q.style.setProperty('font-size', `${p.size}px`, 'important');
      q.style.setProperty('line-height', String(p.lh), 'important');
      q.style.setProperty('font-family', p.font || FONTS[0].value, 'important');
      q.style.setProperty('color', t.fg, 'important');
      if (p.mode === 'paged') {
        q.style.setProperty('height', 'calc(100dvh - 170px)', 'important');
        q.style.setProperty('column-width', 'calc(100vw - 56px)', 'important');
        q.style.setProperty('column-gap', '56px', 'important');
        q.style.setProperty('overflow-x', 'auto', 'important');
        q.style.setProperty('overflow-y', 'hidden', 'important');
        q.style.setProperty('scroll-snap-type', 'x mandatory', 'important');
      } else {
        ['height','column-width','column-gap','overflow-x','overflow-y','scroll-snap-type'].forEach((k) => q.style.removeProperty(k));
      }
    }
    if (s) {
      s.style.setProperty('background', t.bg, 'important');
      s.style.setProperty('color', t.fg, 'important');
      if (p.mode === 'paged') {
        s.style.setProperty('height', 'calc(100dvh - 150px)', 'important');
        s.style.setProperty('overflow', 'hidden', 'important');
      } else {
        s.style.removeProperty('height');
        s.style.removeProperty('overflow');
      }
    }
  }

  useEffect(() => {
    // Сначала локальные настройки (мгновенно), затем серверные — они
    // синхронизируются между устройствами.
    try {
      const raw = localStorage.getItem('reader_prefs');
      if (raw) {
        const p = JSON.parse(raw) as Prefs;
        setPrefs(p);
        apply(p);
      } else {
        apply({ size: 18, lh: 1.9, theme: 'dark', font: FONTS[0].value, mode: 'scroll', dir: 'ltr' });
      }
    } catch {}

    fetch('/api/reader/settings').then(async (r) => {
      if (!r.ok) return;
      const j = await r.json().catch(() => ({}));
      const p = j?.prefs;
      if (!p) return;
      const loaded: Prefs = {
        size: Number(p.font_size) || 18,
        lh: Number(p.line_height) || 1.9,
        theme: ['light', 'dark', 'sepia'].includes(p.theme) ? p.theme : 'dark',
        font: p.font_family || FONTS[0].value,
        mode: p.mode === 'paged' ? 'paged' : 'scroll',
        dir: p.dir === 'rtl' ? 'rtl' : 'ltr',
      };
      setPrefs(loaded);
      apply(loaded);
      try { localStorage.setItem('reader_prefs', JSON.stringify(loaded)); } catch {}
    }).catch(() => {});
    return () => {
      const shell = document.querySelector<HTMLElement>('.tlp') || document.documentElement;
      ['--tlp-bg','--tlp-panel','--tlp-text','--tlp-muted','--tlp-line','--tlp-soft'].forEach((k) => shell.style.removeProperty(k));
      shell.removeAttribute('data-theme');
      shell.removeAttribute('data-reader-sepia');
      ['background','color'].forEach((k) => shell.style.removeProperty(k));
      document.documentElement.style.removeProperty('background');
      document.body.style.removeProperty('background');
      document.body.style.removeProperty('color');
    };
  }, []);

  function update(part: Partial<Prefs>) {
    const p = { ...prefs, ...part };
    setPrefs(p);
    apply(p);
    try { localStorage.setItem('reader_prefs', JSON.stringify(p)); } catch {}
    fetch('/api/reader/settings', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ font_size: p.size, line_height: p.lh, theme: p.theme, font_family: p.font, mode: p.mode, dir: p.dir }),
    }).catch(() => {});
  }

  return (
    <div className="tlp-reader-settings fixed bottom-5 right-5 z-40">
      {open ? (
        <div className="tlp-reader-settings-panel card mb-2 w-64 p-4 shadow-lg">
          <div className="tlp-reader-settings-title mb-3 text-sm font-semibold">{c.title}</div>

          <div className="mb-3 flex items-center justify-between text-sm">
            <span className="muted">{c.size}</span>
            <div className="flex items-center gap-2">
              <button className="btn btn-ghost px-2 py-0.5" onClick={() => update({ size: Math.max(14, prefs.size - 1) })}>A−</button>
              <span className="w-8 text-center">{prefs.size}</span>
              <button className="btn btn-ghost px-2 py-0.5" onClick={() => update({ size: Math.min(26, prefs.size + 1) })}>A+</button>
            </div>
          </div>

          <div className="mb-3 flex items-center justify-between text-sm">
            <span className="muted">{c.spacing}</span>
            <div className="flex items-center gap-2">
              <button className="btn btn-ghost px-2 py-0.5" onClick={() => update({ lh: Math.max(1.4, +(prefs.lh - 0.1).toFixed(1)) })}>−</button>
              <span className="w-8 text-center">{prefs.lh}</span>
              <button className="btn btn-ghost px-2 py-0.5" onClick={() => update({ lh: Math.min(2.4, +(prefs.lh + 0.1).toFixed(1)) })}>+</button>
            </div>
          </div>

          <div className="mb-1 text-sm muted">{c.font}</div>
          <div className="mb-3 flex flex-wrap gap-1">
            {FONTS.map((f) => (
              <button key={f.label} onClick={() => update({ font: f.value })}
                style={{ fontFamily: f.value }}
                className={`rounded px-2 py-1 text-xs font-semibold ${prefs.font === f.value ? 'bg-brand text-white' : 'border border-line text-mist'}`}>
                {f.label}
              </button>
            ))}
          </div>

          <div className="mb-1 text-sm muted">{c.theme}</div>
          <div className="flex gap-1">
            {(Object.keys(THEMES) as Theme[]).map((k) => (
              <button key={k} onClick={() => update({ theme: k })}
                className={`flex-1 rounded px-2 py-1 text-xs font-semibold ${prefs.theme === k ? 'bg-brand text-white' : 'border border-line text-mist'}`}>
                {k === 'light' ? c.light : k === 'dark' ? c.dark : c.sepia}
              </button>
            ))}
          </div>

          <div className="mb-1 mt-3 text-sm muted">{lang === 'ru' ? 'Режим чтения' : lang === 'en' ? 'Reading mode' : 'Režim čitanja'}</div>
          <div className="mb-3 flex gap-1">
            <button onClick={() => update({ mode: 'scroll' })} className={`flex-1 rounded px-2 py-1 text-xs font-semibold ${prefs.mode === 'scroll' ? 'bg-brand text-white' : 'border border-line text-mist'}`}>
              {lang === 'ru' ? 'Скролл' : lang === 'en' ? 'Scroll' : 'Skrol'}
            </button>
            <button onClick={() => update({ mode: 'paged' })} className={`flex-1 rounded px-2 py-1 text-xs font-semibold ${prefs.mode === 'paged' ? 'bg-brand text-white' : 'border border-line text-mist'}`}>
              {lang === 'ru' ? 'Страницы' : lang === 'en' ? 'Pages' : 'Stranice'}
            </button>
          </div>

          <div className="mb-1 text-sm muted">{lang === 'ru' ? 'Листание' : lang === 'en' ? 'Page turn' : 'Listanje'}</div>
          <div className="flex gap-1">
            <button onClick={() => update({ dir: 'ltr' })} className={`flex-1 rounded px-2 py-1 text-xs font-semibold ${prefs.dir === 'ltr' ? 'bg-brand text-white' : 'border border-line text-mist'}`}>→</button>
            <button onClick={() => update({ dir: 'rtl' })} className={`flex-1 rounded px-2 py-1 text-xs font-semibold ${prefs.dir === 'rtl' ? 'bg-brand text-white' : 'border border-line text-mist'}`}>←</button>
          </div>
        </div>
      ) : null}

      <button onClick={() => setOpen(!open)} className="btn btn-primary rounded-full px-4 py-2 shadow-lg" title={c.settings} aria-label={c.settings}>
        Aa
      </button>
    </div>
  );
}
