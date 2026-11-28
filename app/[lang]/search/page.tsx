import Link from 'next/link';
import { notFound } from 'next/navigation';
import { listWorks } from '@/lib/repo';

const TEXT = {
  sr: { title: 'Pretraga', results: 'Rezultati za', all: 'Sve', book: 'Knjige', fanfic: 'Fanfikcija', graphic: 'Grafička literatura', sort: 'Sortiraj', popular: 'Popularno', rating: 'Ocena', fresh: 'Novo', empty: 'Nema rezultata. Probajte drugi upit.', more: 'Sledeća strana', back: 'Prethodna strana', views: 'pregleda', words: 'reči', searchPlaceholder: 'Pretraži naslov, autora, opis', promo: 'Za naprednu pretragu idite u kategorije kataloga', promoCta: 'Kategorije' },
  ru: { title: 'Поиск', results: 'Результаты по запросу', all: 'Все', book: 'Книги', fanfic: 'Фанфики', graphic: 'Графика', sort: 'Сортировка', popular: 'Популярные', rating: 'По рейтингу', fresh: 'Новые', empty: 'Ничего не найдено. Попробуйте другой запрос.', more: 'Следующая страница', back: 'Предыдущая страница', views: 'просмотров', words: 'слов', searchPlaceholder: 'Поиск по названию, автору, описанию', promo: 'За расширенным поиском идите в категории каталога', promoCta: 'Категории' },
  en: { title: 'Search', results: 'Results for', all: 'All', book: 'Books', fanfic: 'Fan fiction', graphic: 'Graphic', sort: 'Sort', popular: 'Popular', rating: 'Top rated', fresh: 'New', empty: 'No results. Try another query.', more: 'Next page', back: 'Previous page', views: 'views', words: 'words', searchPlaceholder: 'Search title, author, description', promo: 'For advanced search go to catalog categories', promoCta: 'Categories' },
} as const;

export default async function SearchPage({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { lang } = await params;
  if (!['sr', 'ru', 'en'].includes(lang)) notFound();
  const t = TEXT[lang as keyof typeof TEXT];
  const sp = await searchParams;
  const q = String(sp.q || '').trim().slice(0, 120);
  const type = ['all', 'book', 'fanfic', 'graphic'].includes(String(sp.type)) ? String(sp.type) : 'all';
  const sort = ['popular', 'rating', 'fresh'].includes(String(sp.sort)) ? String(sp.sort) : 'popular';
  const page = Math.max(1, Number.parseInt(String(sp.page || '1'), 10) || 1);
  const limit = 24;
  const opts: Record<string, unknown> = {
    q, limit, offset: (page - 1) * limit,
    sort: sort === 'rating' ? 'rating' : sort === 'fresh' ? 'new' : 'views',
  };
  if (type === 'book') { opts.type = 'novel'; opts.fanfic = false; }
  if (type === 'fanfic') opts.fanfic = true;
  if (type === 'graphic') opts.type = 'comic';
  const works = await listWorks(opts as never);
  const qs = (patch: Record<string, string>) => {
    const p = new URLSearchParams({ q, type, sort, page: String(page), ...patch });
    return `/${lang}/search?${p.toString()}`;
  };
  const chip = (key: string, label: string) => (
    <Link key={key} href={qs({ type: key, page: '1' })} className={`tl-search-filter${type === key ? ' is-active' : ''}`}>{label}</Link>
  );
  return (
    <main className="tl-search-page">
      <form action={`/${lang}/search`} method="get" className="tl-search-page__form">
        <input name="q" defaultValue={q} placeholder={t.searchPlaceholder} aria-label={t.searchPlaceholder} />
        <button className="btn primary" type="submit">{t.title}</button>
      </form>
      <div className="tl-search-page__head">
        <h1>{t.title}{q ? `: ${q}` : ''}</h1>
        <div className="tl-search-page__sorts">
          <span>{t.sort}:</span>
          <Link href={qs({ sort: 'popular', page: '1' })} className={sort === 'popular' ? 'is-active' : ''}>{t.popular}</Link>
          <Link href={qs({ sort: 'rating', page: '1' })} className={sort === 'rating' ? 'is-active' : ''}>{t.rating}</Link>
          <Link href={qs({ sort: 'fresh', page: '1' })} className={sort === 'fresh' ? 'is-active' : ''}>{t.fresh}</Link>
        </div>
      </div>
      <div className="tl-search-page__promo">
        <span>{t.promo}</span>
        <Link href={`/${lang}/catalog`} className="btn">{t.promoCta} →</Link>
      </div>
      <div className="tl-search-page__filters">
        {chip('all', t.all)}{chip('book', t.book)}{chip('fanfic', t.fanfic)}{chip('graphic', t.graphic)}
      </div>
      {works.length ? (
        <div className="tl-search-grid">
          {works.map((w) => (
            <Link key={w.slug} href={`/${lang}/work/${w.slug}`} className="tl-search-card">
              <span className="tl-search-card__cover">
                {w.cover_path ? <img src={w.cover_path} alt="" loading="lazy" /> : <b>{(w.title || '?').trim().slice(0, 1).toUpperCase()}</b>}
              </span>
              <span className="tl-search-card__body">
                <strong className="tl-search-card__title">{w.title}</strong>
                <span className="tl-search-card__author">{w.author_name}</span>
                <span className="tl-search-card__meta">
                  <span>{w.kind === 'fanfic' ? t.fanfic : w.type === 'comic' ? t.graphic : t.book}</span>
                  <span>★ {Number(w.rating_avg || 0).toFixed(1)}</span>
                  <span>{Number(w.views_total || 0)} {t.views}</span>
                  <span>{Number(w.words_total || 0)} {t.words}</span>
                </span>
                {w.description ? <span className="tl-search-card__desc">{w.description}</span> : null}
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <p className="muted tl-search-page__empty">{t.empty}</p>
      )}
      <div className="tl-search-page__pager">
        {page > 1 ? <Link href={qs({ page: String(page - 1) })} className="btn">← {t.back}</Link> : null}
        {works.length === limit ? <Link href={qs({ page: String(page + 1) })} className="btn">{t.more} →</Link> : null}
      </div>
    </main>
  );
}
