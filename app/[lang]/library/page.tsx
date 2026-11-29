import Link from 'next/link';
import { isLang, t, type Lang } from '@/lib/i18n';
import { readSession } from '@/lib/auth';
import {
  listLibrary, getContinueReading, listReadingHistory, listBookmarks,
  libraryCounts, isLibraryStatus, LIBRARY_STATUSES, type LibraryStatus,
} from '@/lib/repo';
import LibraryStatusPicker from '@/components/LibraryStatusPicker';
import MyFiles from '@/components/MyFiles';
import { listPurchasedWorks } from '@/lib/purchases';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

type LibItem = {
  id: number; slug: string; title: string; description: string;
  rating_avg: string; words_total: number; age_rating: number;
  completion: string; author_name: string; added_at: string; ai_usage?: 'not_declared'|'no_ai'|'assisted'|'generated';
};

type Tab = 'saved' | 'history' | 'bookmarks' | 'purchased' | 'files';

const STATUS_LABELS: Record<Lang, Record<LibraryStatus, string>> = {
  sr: { reading: 'Čitam', want: 'U planu', done: 'Pročitano', favorite: 'Omiljeno', postponed: 'Odloženo', dropped: 'Napušteno' },
  ru: { reading: 'Читаю', want: 'В планах', done: 'Прочитано', favorite: 'Любимое', postponed: 'Отложено', dropped: 'Брошено' },
  en: { reading: 'Reading', want: 'Want to read', done: 'Finished', favorite: 'Favourite', postponed: 'Postponed', dropped: 'Dropped' },
};

const TAB_LABELS: Record<Lang, Record<Tab, string>> = {
  sr: { saved: 'Sačuvano', history: 'Istorija', bookmarks: 'Obeleživači', purchased: 'Kupljeno', files: 'Moji fajlovi' },
  ru: { saved: 'Сохранённое', history: 'История', bookmarks: 'Закладки', purchased: 'Куплено', files: 'Мои файлы' },
  en: { saved: 'Saved', history: 'History', bookmarks: 'Bookmarks', purchased: 'Purchased', files: 'My files' },
};

export default async function LibraryPage({
  params, searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ tab?: string; status?: string; category?: string; q?: string; sort?: string }>;
}) {
  const { lang } = await params;
  const sp = await searchParams;
  const l = (isLang(lang) ? lang : 'sr') as Lang;
  const session = await readSession();

  const rawTab = typeof sp.tab === 'string' ? sp.tab : 'saved';
  const tab: Tab = rawTab === 'history' || rawTab === 'bookmarks' || rawTab === 'purchased' || rawTab === 'files' ? rawTab : 'saved';
  const rawStatus = typeof sp.status === 'string' ? sp.status : '';
  const category = sp.category === 'book' || sp.category === 'fanfic' || sp.category === 'manga' ? sp.category : 'all';
  const search = typeof sp.q === 'string' ? sp.q.trim() : '';
  const sort = sp.sort === 'title' || sp.sort === 'author' ? sp.sort : 'added';
  const status: LibraryStatus | undefined = isLibraryStatus(rawStatus) ? rawStatus : undefined;

  if (!session) {
    return (
      <main id="main" className="tl-screen tl-screen--library mx-auto max-w-3xl px-5 py-16">
        <div className="card p-8 text-center">
          <h1 className="mb-2 text-2xl font-bold">{t(l, 'nav_library')}</h1>
          <p className="mb-5 muted">
            {l === 'ru' ? 'Сохраняй любимые произведения и продолжай с того же места.' : l === 'en' ? 'Save your favourite works and continue where you left off.' : 'Sačuvaj omiljena dela i nastavi čitanje sa istog mesta.'}
          </p>
          <div className="flex justify-center gap-3">
            <Link href={`/${l}/login`} className="btn btn-ghost">{t(l, 'nav_login')}</Link>
            <Link href={`/${l}/register`} className="btn btn-primary">{t(l, 'nav_register')}</Link>
          </div>
        </div>
      </main>
    );
  }

  const items = (await listLibrary(session.uid, status)) as unknown as (LibItem & { category?: string })[];
  const filteredItems = items.filter((item) => (category === 'all' || item.category === category) && (!search || `${item.title} ${item.author_name}`.toLocaleLowerCase().includes(search.toLocaleLowerCase()))).sort((a,b) => sort === 'title' ? a.title.localeCompare(b.title) : sort === 'author' ? a.author_name.localeCompare(b.author_name) : new Date(b.added_at).getTime() - new Date(a.added_at).getTime());
  const counts = await libraryCounts(session.uid);
  const cont = await getContinueReading(session.uid);
  const purchased = await listPurchasedWorks(session.uid);
  const history = tab === 'history' ? await listReadingHistory(session.uid) : [];
  const bookmarks = tab === 'bookmarks' ? await listBookmarks(session.uid) : [];

  const label = TAB_LABELS[l];

  const offlineBooks = session
    ? await query<{ id: number; title: string; format: string; file_id: number }>(
        `SELECT b.id, b.title, b.format, f.id AS file_id
           FROM user_books b JOIN user_book_files f ON f.user_book_id = b.id
          WHERE b.user_id = $1 ORDER BY b.created_at DESC`,
        [session.uid],
      )
    : [];

  return (
    <main className="tl-screen tl-screen--library mx-auto max-w-6xl px-5 py-8">
      <div className="mb-4 flex items-center gap-3">
        <h1 className="text-2xl font-bold">{t(l, 'nav_library')}</h1>
        <span className="text-sm muted">{filteredItems.length}</span>
      </div>

      {/* Вкладки — каждая со своим содержимым, а не три ссылки в одну страницу (аудит, п.21). */}
      <nav className="mb-6 flex flex-wrap gap-2">
        {(['saved', 'history', 'bookmarks', 'purchased', 'files'] as Tab[]).map((key) => (
          <Link
            key={key}
            href={`/${l}/library?tab=${key}`}
            className={`btn ${tab === key ? 'btn-primary' : 'btn-ghost'}`}
          >
            {label[key]}
            {key === 'saved' ? ` ${items.length}` : key === 'purchased' ? ` ${purchased.length}` : ''}
          </Link>
        ))}
      </nav>

      <div className="mb-5">
        <Link href={`/${l}/library?tab=files`} className="btn btn-primary">＋ {l === 'ru' ? 'Добавить книгу' : l === 'en' ? 'Add book' : 'Dodaj knjigu'}</Link>
      </div>

      {offlineBooks.length ? (
        <section className="mb-6">
          <div className="mb-2 flex items-center gap-2">
            <h2 className="text-lg font-bold">{l === 'ru' ? 'Офлайн-книги' : l === 'en' ? 'Offline books' : 'Offline knjige'}</h2>
            <span className="text-xs muted">{offlineBooks.length}</span>
          </div>
          <ul className="grid gap-2 sm:grid-cols-2">
            {offlineBooks.map((b) => (
              <li key={b.id} className="card tl-offline-card">
                <span className="tl-offline-cover" aria-hidden="true">{b.format.toUpperCase()}</span>
                <div className="tl-offline-body">
                  <Link href={`/${l}/read-file/${b.file_id}`} className="tl-offline-title">{b.title}</Link>
                  <span className="tl-offline-meta">{b.format.toUpperCase()} · {l === 'ru' ? 'личная книга' : l === 'en' ? 'personal book' : 'lična knjiga'}</span>
                  <span className="tl-offline-badge">{l === 'ru' ? 'Офлайн' : l === 'en' ? 'Offline' : 'Offline'}</span>
                </div>
                <Link className="btn btn-primary tl-offline-read" href={`/${l}/read-file/${b.file_id}`}>{l === 'ru' ? 'Читать' : l === 'en' ? 'Read' : 'Čitaj'}</Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <nav className="mb-5 flex flex-wrap gap-2" aria-label="Library category">
        {(['all', 'book', 'fanfic', 'manga'] as const).map((cat) => {
          const labels: Record<Lang, Record<typeof cat, string>> = {
            sr: { all: 'Sve', book: 'Knjige', fanfic: 'Fan-fikcija', manga: 'Manga / stripovi' },
            ru: { all: 'Все', book: 'Книги', fanfic: 'Фанфики', manga: 'Манга / комиксы' },
            en: { all: 'All', book: 'Books', fanfic: 'Fan fiction', manga: 'Manga / comics' },
          };
          return <Link key={cat} href={`/${l}/library?tab=${tab}${status ? `&status=${status}` : ''}${cat !== 'all' ? `&category=${cat}` : ''}${search ? `&q=${encodeURIComponent(search)}` : ''}&sort=${sort}`} className={`btn ${category === cat ? 'btn-primary' : 'btn-ghost'}`}>{labels[l][cat]}</Link>;
        })}
      </nav>

      {tab === 'saved' ? <form method="get" className="library-toolbar card mb-5 flex flex-wrap items-center gap-3 p-3">
        <input type="hidden" name="tab" value="saved"/><input type="hidden" name="category" value={category}/>{status ? <input type="hidden" name="status" value={status}/> : null}
        <label className="library-search"><span aria-hidden="true">⌕</span><input name="q" defaultValue={search} placeholder={l === 'ru' ? 'Поиск по названию или автору' : l === 'en' ? 'Search title or author' : 'Pretraga naslova ili autora'}/></label>
        <label className="library-sort"><span>{l === 'ru' ? 'Сортировка' : l === 'en' ? 'Sort' : 'Sortiranje'}</span><select name="sort" defaultValue={sort}><option value="added">{l === 'ru' ? 'Недавно добавлено' : l === 'en' ? 'Recently added' : 'Nedavno dodato'}</option><option value="title">{l === 'ru' ? 'Название' : l === 'en' ? 'Title' : 'Naslov'}</option><option value="author">{l === 'ru' ? 'Автор' : l === 'en' ? 'Author' : 'Autor'}</option></select></label>
        <button className="btn btn-primary" type="submit">{l === 'ru' ? 'Применить' : l === 'en' ? 'Apply' : 'Primeni'}</button>
        {search ? <Link className="btn btn-ghost" href={`/${l}/library?tab=saved${category !== 'all' ? `&category=${category}` : ''}${status ? `&status=${status}` : ''}`}>{l === 'ru' ? 'Сбросить' : l === 'en' ? 'Clear' : 'Poništi'}</Link> : null}
      </form> : null}

      {cont ? (
        <Link href={`/${l}/read/${cont.chapter_id}`} className="card mb-6 flex items-center gap-4 p-4 hover:border-brand">
          <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand/20 text-lg">📖</span>
          <div className="min-w-0 flex-1">
            <div className="text-xs muted">
              {l === 'ru' ? 'Продолжить чтение' : l === 'en' ? 'Continue reading' : 'Nastavi čitanje'} · {cont.percent}%
            </div>
            <div className="line-clamp-1 font-semibold">{cont.work_title} — {cont.chapter_title || `${l === 'ru' ? 'Глава' : l === 'en' ? 'Chapter' : 'Glava'} ${cont.number}`}</div>
          </div>
          <span className="btn btn-primary">{l === 'ru' ? 'Дальше' : l === 'en' ? 'Continue' : 'Nastavi'}</span>
        </Link>
      ) : null}

      {tab === 'files' ? <MyFiles lang={l as 'sr' | 'ru' | 'en'} /> : null}

      {tab === 'history' ? (
        history.length === 0 ? (
          <div className="card p-8 text-center muted">
            {l === 'ru' ? 'История пуста — открой любое произведение.' : l === 'en' ? 'No history yet — open any work.' : 'Istorija je prazna — otvori neko delo.'}
          </div>
        ) : (
          <ul className="space-y-2">
            {history.map((h) => (
              <li key={`${h.work_id}-${h.chapter_id}`} className="card flex items-center gap-4 p-4">
                <div className="min-w-0 flex-1">
                  <Link href={`/${l}/work/${h.slug}`} className="font-semibold hover:text-brand">{h.title}</Link>
                  <div className="text-xs muted">{h.author_name} · {h.chapter_title || `${l === 'ru' ? 'Глава' : l === 'en' ? 'Chapter' : 'Glava'} ${h.number}`} · {h.percent}%</div>
                </div>
                <Link href={`/${l}/read/${h.chapter_id}`} className="btn btn-ghost">{l === 'ru' ? 'Читать' : l === 'en' ? 'Read' : 'Čitaj'}</Link>
              </li>
            ))}
          </ul>
        )
      ) : null}

      {tab === 'bookmarks' ? (
        bookmarks.length === 0 ? (
          <div className="card p-8 text-center muted">
            {l === 'ru' ? 'Закладок пока нет.' : l === 'en' ? 'No bookmarks yet.' : 'Nema obeleživača.'}
          </div>
        ) : (
          <ul className="space-y-2">
            {bookmarks.map((b) => (
              <li key={b.id} className="card flex items-center gap-4 p-4">
                <div className="min-w-0 flex-1">
                  <Link href={`/${l}/work/${b.slug}`} className="font-semibold hover:text-brand">{b.title}</Link>
                  <div className="text-xs muted">{b.chapter_title || `${l === 'ru' ? 'Глава' : l === 'en' ? 'Chapter' : 'Glava'} ${b.number}`}{b.note ? ` · ${b.note}` : ''}</div>
                </div>
                <Link href={`/${l}/read/${b.chapter_id}`} className="btn btn-ghost">{l === 'ru' ? 'Открыть' : l === 'en' ? 'Open' : 'Otvori'}</Link>
              </li>
            ))}
          </ul>
        )
      ) : null}

      {tab === 'purchased' ? (
        purchased.length === 0 ? (
          <div className="card p-8 text-center muted">
            {l === 'ru' ? 'Покупок пока нет.' : l === 'en' ? 'Nothing purchased yet.' : 'Nema kupovina.'}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
            {purchased.map((w) => (
              <Link key={w.id} href={`/${l}/work/${w.slug}`} className="group">
                <div className="cover cover-sm relative">
                  <span className="relative line-clamp-3">{w.title}</span>
                  {w.ai_usage && w.ai_usage !== 'not_declared' ? <span className={`tl-ai-badge tl-ai-badge--${w.ai_usage}`}>{w.ai_usage === 'no_ai' ? '✓ БЕЗ ИИ' : w.ai_usage === 'assisted' ? '✦ AI-ASSISTED' : '✦ AI CONTENT'}</span> : null}
                  <span className="absolute right-1 top-1 rounded bg-brand px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {w.chapter_only ? 'GLAVA' : 'KNJIGA'}
                  </span>
                </div>
                <div className="mt-2 line-clamp-1 text-sm font-semibold group-hover:text-brand">{w.title}</div>
                <div className="text-xs muted">{w.author_name}</div>
              </Link>
            ))}
          </div>
        )
      ) : null}

      {tab === 'saved' ? (
        <>
          <nav className="mb-4 flex flex-wrap gap-2">
            <Link href={`/${l}/library?tab=saved${category !== 'all' ? `&category=${category}` : ''}${search ? `&q=${encodeURIComponent(search)}` : ''}&sort=${sort}`} className={`btn ${!status ? 'btn-primary' : 'btn-ghost'}`}>
              {l === 'ru' ? 'Все' : l === 'en' ? 'All' : 'Sve'}
            </Link>
            {LIBRARY_STATUSES.map((st) => (
              <Link
                key={st}
                href={`/${l}/library?tab=saved&status=${st}${category !== 'all' ? `&category=${category}` : ''}${search ? `&q=${encodeURIComponent(search)}` : ''}&sort=${sort}`}
                className={`btn ${status === st ? 'btn-primary' : 'btn-ghost'}`}
              >
                {STATUS_LABELS[l][st]} {counts[st] > 0 ? counts[st] : ''}
              </Link>
            ))}
          </nav>
        </>
      ) : null}

      {tab === 'saved' ? (
        items.length === 0 ? (
          <div className="card p-8 text-center muted">
            {l === 'ru' ? 'Библиотека пуста. Открой произведение и нажми «Добавить в библиотеку».' : l === 'en' ? 'Library is empty. Open a work and press “Add to library”.' : 'Biblioteka je prazna. Otvori delo i klikni „Dodaj u biblioteku“.'}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
            {filteredItems.map((w) => (
              <div key={w.id}>
                <Link href={`/${l}/work/${w.slug}`} className="group block">
                  <div className="cover cover-sm relative">
                    <span className="relative line-clamp-3">{w.title}</span>
                    {w.ai_usage && w.ai_usage !== 'not_declared' ? <span className={`tl-ai-badge tl-ai-badge--${w.ai_usage}`}>{w.ai_usage === 'no_ai' ? '✓ БЕЗ ИИ' : w.ai_usage === 'assisted' ? '✦ AI-ASSISTED' : '✦ AI CONTENT'}</span> : null}
                  </div>
                  <div className="mt-2 line-clamp-1 text-sm font-semibold group-hover:text-brand">{w.title}</div>
                  <div className="text-xs muted">{w.author_name}</div>
                </Link>
                <div className="mt-2">
                  <LibraryStatusPicker workId={w.id} initial={(w as unknown as { status?: LibraryStatus }).status ?? null} lang={l} />
                </div>
              </div>
            ))}
          </div>
        )
      ) : null}
    </main>
  );
}
