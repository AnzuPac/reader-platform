'use client';
import { useEffect } from 'react';

/** Прячет шапку/меню/панель при чтении; тап по тексту возвращает их обратно. */
export default function ReaderImmersive() {
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.immersive = '1';
    const onTap = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('button,a,input,textarea,select,label,.tlp-reader-settings,.tlp-reader-pager,.tlp-reader-zone')) return;
      root.dataset.immersive = root.dataset.immersive === '1' ? '0' : '1';
    };
    document.addEventListener('click', onTap);
    return () => { document.removeEventListener('click', onTap); root.dataset.immersive = '0'; };
  }, []);
  return null;
}
