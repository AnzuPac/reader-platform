'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { Lang } from '@/lib/i18n';

type Item = {
  key: 'home' | 'top' | 'catalog' | 'library' | 'profile';
  href: string;
  label: string;
};

function NavIcon({ name }: { name: Item['key'] }) {
  const paths: Record<Item['key'], React.ReactNode> = {
    home: <><path d="m3 9.5 9-7 9 7" /><path d="M5 8.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V8.5" /></>,
    top: <><path d="M8 21h8" /><path d="M12 17v4" /><path d="M7 4h10v4a5 5 0 0 1-10 0z" /><path d="M7 6H5a2 2 0 0 0 0 4h2" /><path d="M17 6h2a2 2 0 0 1 0 4h-2" /></>,
    catalog: <><rect x="3" y="4" width="4" height="16" rx="1" /><rect x="9" y="4" width="4" height="16" rx="1" /><path d="m15.5 5.5 3.8 1v13.5l-3.8-1z" /></>,
    library: <><rect x="3" y="4" width="4" height="16" rx="1" /><rect x="9" y="4" width="4" height="16" rx="1" /><path d="m15.5 5.5 3.8 1v13.5l-3.8-1z" /></>,
    profile: <><circle cx="12" cy="8" r="4" /><path d="M4 20c0-4 3.6-6 8-6s8 2 8 6" /></>,
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{paths[name]}</svg>;
}

export default function BottomNavPill({ lang, userId }: { lang: Lang; userId: number | null }) {
  const pathname = usePathname() || `/${lang}`;
  const searchParams = useSearchParams();
  const isTop = searchParams.get('kind') === 'top';
  const inReader = /\/read\/[^/]+$/.test(pathname);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    setHidden(false);
    if (!inReader) return;
    let previousY = window.scrollY;
    const onScroll = () => {
      const currentY = window.scrollY;
      if (currentY > previousY + 8 && currentY > 100) setHidden(true);
      else if (currentY < previousY - 8) setHidden(false);
      previousY = currentY;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [inReader, pathname]);

  const items: Item[] = [
    { key: 'home', href: `/${lang}`, label: lang === 'ru' ? 'Главная' : lang === 'en' ? 'Home' : 'Početna' },
    { key: 'top', href: `/${lang}/catalog?kind=top`, label: lang === 'ru' ? 'Топ' : lang === 'en' ? 'Top' : 'Top' },
    { key: 'catalog', href: `/${lang}/catalog`, label: lang === 'ru' ? 'Каталог' : lang === 'en' ? 'Catalog' : 'Katalog' },
    { key: 'library', href: `/${lang}/library`, label: lang === 'ru' ? 'Моя полка' : lang === 'en' ? 'My shelf' : 'Moja polica' },
    { key: 'profile', href: userId ? `/${lang}/u/${userId}` : `/${lang}/login`, label: lang === 'ru' ? 'Профиль' : lang === 'en' ? 'Profile' : 'Profil' },
  ];

  function isActive(key: Item['key']) {
    if (key === 'home') return pathname === `/${lang}` || pathname === `/${lang}/`;
    if (key === 'top') return pathname.startsWith(`/${lang}/catalog`) && isTop;
    if (key === 'catalog') return pathname.startsWith(`/${lang}/catalog`) && !isTop;
    if (key === 'library') return pathname.startsWith(`/${lang}/library`);
    return pathname.startsWith(`/${lang}/u/`) || pathname.startsWith(`/${lang}/account`) || pathname.startsWith(`/${lang}/login`);
  }

  return (
    <nav className={`tlp-bottom-nav${hidden ? ' is-hidden' : ''}`} style={{ height: '68px', maxHeight: '68px', minHeight: '0px', boxSizing: 'border-box', paddingBottom: 'calc(6px + env(safe-area-inset-bottom))' }} aria-label={lang === 'ru' ? 'Основная навигация' : lang === 'en' ? 'Main navigation' : 'Glavna navigacija'}>
      {items.map((item) => {
        const active = isActive(item.key);
        return (
          <Link key={item.key} href={item.href} className={`tlp-bottom-nav__item${active ? ' is-active' : ''}`} aria-current={active ? 'page' : undefined}>
            <span className="tlp-bottom-nav__icon"><NavIcon name={item.key} /></span>
            <span className="tlp-bottom-nav__label">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
