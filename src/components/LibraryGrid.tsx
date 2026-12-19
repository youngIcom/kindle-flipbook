import { type ReactNode, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Library,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import type { BookItem, BookProgress, ThemeMode } from '../types/book';
import { BookCard } from './BookCard';
import { CatalogCardModal } from './CatalogCardModal';

interface LibraryGridProps {
  books: BookItem[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onSelectBook: (book: BookItem) => void;
  theme: ThemeMode;
  onThemeChange: (theme: ThemeMode) => void;
  progressMap?: Record<string, BookProgress>;
}

interface ShelfMeta {
  code: string;
  callCode: string;
  subtitle: string;
}

const DEFAULT_CATEGORY = 'Koleksi Umum';

const SHELF_ORDER: string[] = [
  'Romansa & Drama Kontemporer',
  'Petualangan & Jejak Rindu',
  'Fantasi & Fiksi Spekulatif',
  'Sejarah & Nonfiksi',
];

const SHELF_REGISTRY: Record<string, ShelfMeta> = {
  'Romansa & Drama Kontemporer': {
    code: 'RAK 01 · 899.22 ROM',
    callCode: '899.22 · ROM',
    subtitle:
      'Kisah perasaan, persahabatan, dan sudut-sudut kota yang menyimpan kenangan.',
  },
  'Petualangan & Jejak Rindu': {
    code: 'RAK 02 · 899.22 TRV',
    callCode: '899.22 · TRV',
    subtitle:
      'Perjalanan menapaki puncak tertinggi hingga pencarian makna pulang.',
  },
  'Fantasi & Fiksi Spekulatif': {
    code: 'RAK 03 · 899.22 FNT',
    callCode: '899.22 · FNT',
    subtitle: 'Dunia imajinasi, misteri indra, dan keberanian di masa depan.',
  },
  'Sejarah & Nonfiksi': {
    code: 'RAK 04 · 909 HIS',
    callCode: '909 · HIS',
    subtitle: 'Jejak panjang evolusi, pemikiran, dan peradaban umat manusia.',
  },
};

function getShelfMeta(category: string, index: number): ShelfMeta {
  const registered = SHELF_REGISTRY[category];
  if (registered) {
    return registered;
  }
  const rackNumber = String(index + 1).padStart(2, '0');
  const abbr = category
    .replace(/[^a-zA-Z]/g, '')
    .slice(0, 3)
    .toUpperCase() || 'COL';
  return {
    code: `RAK ${rackNumber} · ${abbr}`,
    callCode: abbr,
    subtitle: 'Koleksi kurasi tambahan pada ruang baca perpustakaan.',
  };
}

const THEME_OPTIONS: { id: ThemeMode; label: string }[] = [
  { id: 'light', label: 'Light' },
  { id: 'sepia', label: 'Sepia' },
  { id: 'dark', label: 'Dark' },
];

const SOCIAL_LINKS: { label: string; href: string; icon: ReactNode }[] = [
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/in/yesaya-situmorang-19654222b',
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-4 w-4"
        aria-hidden="true"
      >
        <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
        <rect width="4" height="12" x="2" y="9" />
        <circle cx="4" cy="4" r="2" />
      </svg>
    ),
  },
  {
    label: 'GitHub',
    href: 'https://github.com/youngIcom',
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-4 w-4"
        aria-hidden="true"
      >
        <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
        <path d="M9 18c-4.51 2-5-2-7-2" />
      </svg>
    ),
  },
  {
    label: 'Instagram',
    href: 'https://www.instagram.com/thisisyesaya/',
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-4 w-4"
        aria-hidden="true"
      >
        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
      </svg>
    ),
  },
];

/**
 * Handcrafted brass bookend & stacked reference spines decorating partially filled desktop shelves.
 */
function ShelfDecorSlot() {
  return (
    <div aria-hidden="true" className="hidden flex-col lg:flex">
      <div className="relative z-10 flex flex-1 flex-col items-center justify-end px-4 pt-9">
        <svg
          viewBox="0 0 140 160"
          className="h-auto w-full max-w-[136px] drop-shadow-md"
          fill="none"
        >
          {/* Tilted reference book spine */}
          <g transform="rotate(-11 46 150)">
            <rect
              x="22"
              y="32"
              width="24"
              height="122"
              rx="2"
              fill="#5D4037"
              stroke="#3E2723"
              strokeWidth="1.5"
            />
            <rect x="22" y="46" width="24" height="4" fill="#D4AF37" opacity="0.7" />
            <rect x="22" y="132" width="24" height="4" fill="#D4AF37" opacity="0.7" />
          </g>

          {/* Upright emerald clothbound spine */}
          <rect
            x="52"
            y="18"
            width="28"
            height="136"
            rx="2"
            fill="#2E4A3E"
            stroke="#1D3028"
            strokeWidth="1.5"
          />
          <rect x="52" y="34" width="28" height="3" fill="#C9A255" opacity="0.75" />
          <rect x="52" y="41" width="28" height="1.5" fill="#C9A255" opacity="0.55" />
          <rect x="52" y="130" width="28" height="3" fill="#C9A255" opacity="0.75" />

          {/* Upright burgundy spine */}
          <rect
            x="81"
            y="42"
            width="22"
            height="112"
            rx="2"
            fill="#6E2C2C"
            stroke="#4A1B1B"
            strokeWidth="1.5"
          />
          <rect x="81" y="56" width="22" height="3" fill="#DEC17B" opacity="0.7" />
          <rect x="81" y="134" width="22" height="2" fill="#DEC17B" opacity="0.6" />

          {/* Brass arch bookend */}
          <path
            d="M104 154V92C104 78 118 76 124 90L128 154H104Z"
            fill="url(#brassGrad)"
            stroke="#7A5420"
            strokeWidth="1.5"
          />
          <rect x="98" y="150" width="34" height="6" rx="1.5" fill="#8C6226" />
          <circle cx="114" cy="112" r="6" fill="none" stroke="#FFF4D6" strokeWidth="1.5" opacity="0.6" />

          <defs>
            <linearGradient id="brassGrad" x1="104" y1="80" x2="128" y2="154" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E6C574" />
              <stop offset="50%" stopColor="#B88B3E" />
              <stop offset="100%" stopColor="#7D5821" />
            </linearGradient>
          </defs>
        </svg>
        <div className="h-1.5 w-[76%] rounded-full bg-black/25 blur-[2px]" />
      </div>

      <div className="bookshelf-plank w-full shrink-0" />

      <div
        className="relative z-10 h-[96px] w-full shrink-0"
        style={{ backgroundColor: 'var(--cabinet-label-bg)' }}
      />
    </div>
  );
}

/**
 * Categorized digital library room with 3D wooden bookshelves, search desk,
 * Continue Reading desk, and vintage Catalog Card modal.
 */
export function LibraryGrid({
  books,
  loading,
  error,
  onRetry,
  onSelectBook,
  theme,
  onThemeChange,
  progressMap,
}: LibraryGridProps) {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeCategory, setActiveCategory] = useState<string>('ALL');
  const [inspectedBook, setInspectedBook] = useState<BookItem | null>(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  // Build ordered list of all categories present in catalog
  const categories = useMemo(() => {
    const present = new Set<string>();
    for (const book of books) {
      present.add(book.category?.trim() || DEFAULT_CATEGORY);
    }

    const ordered = SHELF_ORDER.filter((cat) => present.has(cat));
    const extras = Array.from(present)
      .filter((cat) => !SHELF_ORDER.includes(cat))
      .sort((a, b) => a.localeCompare(b));

    return [...ordered, ...extras];
  }, [books]);

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const book of books) {
      const cat = book.category?.trim() || DEFAULT_CATEGORY;
      map.set(cat, (map.get(cat) ?? 0) + 1);
    }
    return map;
  }, [books]);

  // Books currently in progress (lastPage > 1)
  const continueReadingBooks = useMemo(() => {
    return books
      .filter((book) => {
        const prog = progressMap?.[book.id];
        return prog && prog.lastPage > 1;
      })
      .slice(0, 3);
  }, [books, progressMap]);

  const totalReadingCount = useMemo(() => {
    return books.filter((book) => {
      const prog = progressMap?.[book.id];
      return prog && prog.lastPage > 1;
    }).length;
  }, [books, progressMap]);

  // Group filtered books by category shelf
  const visibleShelves = useMemo(() => {
    const filtered = books.filter((book) => {
      const cat = book.category?.trim() || DEFAULT_CATEGORY;
      if (activeCategory !== 'ALL' && cat !== activeCategory) {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }
      const haystack = `${book.title} ${book.author} ${book.description} ${cat}`.toLowerCase();
      return haystack.includes(normalizedQuery);
    });

    const grouped = new Map<string, BookItem[]>();
    for (const book of filtered) {
      const cat = book.category?.trim() || DEFAULT_CATEGORY;
      const list = grouped.get(cat) ?? [];
      list.push(book);
      grouped.set(cat, list);
    }

    return categories
      .filter((cat) => grouped.has(cat))
      .map((cat) => {
        const shelfIndex = categories.indexOf(cat);
        return {
          category: cat,
          meta: getShelfMeta(cat, shelfIndex),
          books: grouped.get(cat) ?? [],
        };
      });
  }, [books, categories, activeCategory, normalizedQuery]);

  const inspectedCallCode = useMemo(() => {
    if (!inspectedBook) return '';
    const cat = inspectedBook.category?.trim() || DEFAULT_CATEGORY;
    const shelfIndex = Math.max(0, categories.indexOf(cat));
    return getShelfMeta(cat, shelfIndex).callCode;
  }, [inspectedBook, categories]);

  const showContinueDesk =
    !loading &&
    !error &&
    continueReadingBooks.length > 0 &&
    activeCategory === 'ALL' &&
    !normalizedQuery;

  return (
    <div className="library-room flex min-h-screen flex-col transition-colors duration-200">
      {/* Sticky Library Header */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md transition-colors duration-200"
        style={{
          borderColor: 'var(--border-color)',
          backgroundColor: 'color-mix(in srgb, var(--library-wall-bg) 88%, transparent)',
        }}
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl border shadow-xs"
              style={{
                background: 'var(--cabinet-molding)',
                borderColor: 'var(--plaque-border)',
                color: '#FAF3E4',
              }}
            >
              <Library className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-book-serif text-lg leading-tight font-bold sm:text-xl">
                Perpustakaan FreeReader
              </h1>
              <p className="text-xs" style={{ color: 'var(--muted-text)' }}>
                {loading
                  ? 'Menyiapkan rak koleksi...'
                  : `${books.length} Koleksi · ${categories.length} Rak Kategori`}
              </p>
            </div>
          </div>

          <div
            role="group"
            aria-label="Suasana Ruang"
            className="inline-flex items-center rounded-lg border p-0.5"
            style={{
              backgroundColor: 'var(--surface-muted)',
              borderColor: 'var(--border-color)',
            }}
          >
            {THEME_OPTIONS.map((option) => {
              const isActive = theme === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onThemeChange(option.id)}
                  className="rounded-md px-2.5 py-1 text-xs font-medium transition-colors"
                  style={
                    isActive
                      ? {
                          backgroundColor: 'var(--surface-bg)',
                          color: 'var(--app-text)',
                          boxShadow: '0 1px 2px rgba(0, 0, 0, 0.08)',
                        }
                      : {
                          color: 'var(--muted-text)',
                        }
                  }
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {/* Reading Room Hero & Catalog Search Desk */}
        {!error && (
          <section className="mb-8 text-center">
            <span
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-bold tracking-[0.18em] uppercase shadow-xs"
              style={{
                background: 'var(--plaque-bg)',
                borderColor: 'var(--plaque-border)',
                color: 'var(--plaque-accent)',
              }}
            >
              <BookOpen className="h-3 w-3" aria-hidden="true" />
              Ruang Baca Utama
            </span>

            <h2 className="font-book-serif mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              Telusuri Rak Koleksi Perpustakaan
            </h2>

            {!loading && books.length > 0 && (
              <>
                {/* Live summary badges */}
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
                  <span
                    className="rounded-full border px-3 py-1 font-medium"
                    style={{
                      backgroundColor: 'var(--surface-bg)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--app-text)',
                    }}
                  >
                    {books.length} Total Buku
                  </span>
                  <span
                    className="rounded-full border px-3 py-1 font-medium"
                    style={{
                      backgroundColor: 'var(--surface-bg)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--app-text)',
                    }}
                  >
                    {categories.length} Rak Kategori
                  </span>
                  <span
                    className="inline-flex items-center gap-1 rounded-full border px-3 py-1 font-medium"
                    style={{
                      backgroundColor: 'var(--surface-bg)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--app-text)',
                    }}
                  >
                    <Bookmark className="h-3 w-3" style={{ color: 'var(--plaque-accent)' }} aria-hidden="true" />
                    {totalReadingCount} Sedang Dibaca
                  </span>
                </div>

                {/* Search Desk Input */}
                <div className="mx-auto mt-6 max-w-xl">
                  <div
                    className="flex items-center gap-2 rounded-xl border px-3.5 py-2.5 shadow-xs transition-colors"
                    style={{
                      backgroundColor: 'var(--surface-bg)',
                      borderColor: 'var(--border-color)',
                    }}
                  >
                    <Search
                      className="h-4 w-4 shrink-0"
                      style={{ color: 'var(--muted-text)' }}
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(event) => setSearchQuery(event.target.value)}
                      placeholder="Cari judul buku, penulis, atau kategori rak..."
                      aria-label="Cari buku di perpustakaan"
                      className="w-full bg-transparent text-sm outline-none placeholder:opacity-60"
                      style={{ color: 'var(--app-text)' }}
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Hapus pencarian"
                        className="rounded-full p-1 transition-opacity hover:opacity-75"
                        style={{ color: 'var(--muted-text)' }}
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Shelf Category Filter Pills */}
                <div
                  role="tablist"
                  aria-label="Filter rak kategori"
                  className="mt-4 flex flex-wrap items-center justify-center gap-2"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeCategory === 'ALL'}
                    onClick={() => setActiveCategory('ALL')}
                    className="rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all"
                    style={
                      activeCategory === 'ALL'
                        ? {
                            background: 'var(--cabinet-molding)',
                            borderColor: 'var(--plaque-border)',
                            color: '#FAF3E4',
                            boxShadow: '0 2px 6px rgba(0, 0, 0, 0.16)',
                          }
                        : {
                            backgroundColor: 'var(--surface-bg)',
                            borderColor: 'var(--border-color)',
                            color: 'var(--app-text)',
                          }
                    }
                  >
                    Semua Rak ({books.length})
                  </button>

                  {categories.map((cat) => {
                    const isActive = activeCategory === cat;
                    const count = categoryCounts.get(cat) ?? 0;
                    return (
                      <button
                        key={cat}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveCategory(cat)}
                        className="rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all"
                        style={
                          isActive
                            ? {
                                background: 'var(--cabinet-molding)',
                                borderColor: 'var(--plaque-border)',
                                color: '#FAF3E4',
                                boxShadow: '0 2px 6px rgba(0, 0, 0, 0.16)',
                              }
                            : {
                                backgroundColor: 'var(--surface-bg)',
                                borderColor: 'var(--border-color)',
                                color: 'var(--app-text)',
                              }
                        }
                      >
                        {cat} ({count})
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </section>
        )}

        {/* Conditional "Meja Baca Saya" (Continue Reading Desk) */}
        {showContinueDesk && (
          <section
            aria-label="Meja Baca Saya"
            className="mb-10 overflow-hidden rounded-2xl border-2 shadow-md"
            style={{
              background: 'var(--plaque-bg)',
              borderColor: 'var(--plaque-border)',
              color: 'var(--plaque-text)',
            }}
          >
            <div
              className="flex items-center justify-between gap-2 border-b border-dashed px-5 py-3"
              style={{ borderColor: 'var(--plaque-border)' }}
            >
              <div className="flex items-center gap-2">
                <Bookmark
                  className="h-4 w-4"
                  style={{ color: 'var(--ribbon-bg)' }}
                  aria-hidden="true"
                />
                <h3 className="font-book-serif text-sm font-bold sm:text-base">
                  Meja Baca Saya
                </h3>
              </div>
              <span className="text-[11px] font-medium opacity-75">
                Lanjutkan bacaan terakhir Anda
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-3 sm:p-5">
              {continueReadingBooks.map((book) => {
                const prog = progressMap?.[book.id];
                const page = prog?.lastPage ?? 1;
                const total = prog?.totalPages ?? 0;
                const percent =
                  total > 0 ? Math.min(100, Math.round((page / total) * 100)) : 0;

                return (
                  <button
                    key={book.id}
                    type="button"
                    onClick={() => onSelectBook(book)}
                    className="group flex items-center gap-3.5 rounded-xl border p-3 text-left transition-all hover:-translate-y-0.5 hover:shadow-md"
                    style={{
                      backgroundColor: 'var(--surface-bg)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--app-text)',
                    }}
                  >
                    <div
                      className="h-20 w-14 shrink-0 overflow-hidden rounded-sm border shadow-xs"
                      style={{
                        borderColor: 'var(--border-color)',
                        backgroundColor: 'var(--surface-muted)',
                      }}
                    >
                      <img
                        src={book.coverUrl}
                        alt={`Cover ${book.title}`}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="font-book-serif line-clamp-1 text-sm font-semibold">
                        {book.title}
                      </p>
                      <p
                        className="mt-0.5 text-[11px]"
                        style={{ color: 'var(--muted-text)' }}
                      >
                        {total > 0 ? `Hal. ${page} dari ${total}` : `Hal. ${page}`}
                      </p>
                      {percent > 0 && (
                        <div
                          className="mt-2 h-1.5 w-full overflow-hidden rounded-full"
                          style={{ backgroundColor: 'var(--progress-track)' }}
                        >
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${percent}%`,
                              backgroundColor: 'var(--plaque-accent)',
                            }}
                          />
                        </div>
                      )}
                      <span
                        className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold group-hover:underline"
                        style={{ color: 'var(--plaque-accent)' }}
                      >
                        Lanjutkan
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Main Content States */}
        {loading ? (
          <div
            aria-label="Memuat rak perpustakaan"
            className="overflow-hidden rounded-2xl border-2 shadow-lg"
            style={{ borderColor: 'var(--cabinet-frame)' }}
          >
            <div
              className="flex items-center justify-center px-4 py-4"
              style={{ background: 'var(--cabinet-molding)' }}
            >
              <div
                className="h-10 w-64 animate-pulse rounded-lg border"
                style={{
                  background: 'var(--plaque-bg)',
                  borderColor: 'var(--plaque-border)',
                  opacity: 0.75,
                }}
              />
            </div>
            <div className="cabinet-wainscot grid grid-cols-2 gap-0 overflow-hidden sm:grid-cols-3 lg:grid-cols-4">
              {[0, 1, 2, 3].map((index) => (
                <div key={index} className="flex flex-col">
                  <div className="flex flex-1 items-end justify-center px-5 pt-9">
                    <div
                      className="aspect-[2/3] w-full max-w-[140px] animate-pulse rounded-sm"
                      style={{ backgroundColor: 'var(--surface-muted)', opacity: 0.7 }}
                    />
                  </div>
                  <div className="bookshelf-plank w-full shrink-0" />
                  <div
                    className="h-[96px] px-4 py-4"
                    style={{ backgroundColor: 'var(--cabinet-label-bg)' }}
                  >
                    <div
                      className="mx-auto h-3 w-3/4 animate-pulse rounded"
                      style={{ backgroundColor: 'var(--surface-muted)', opacity: 0.7 }}
                    />
                    <div
                      className="mx-auto mt-2 h-2.5 w-1/2 animate-pulse rounded"
                      style={{ backgroundColor: 'var(--surface-muted)', opacity: 0.6 }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : error ? (
          <div
            className="mx-auto max-w-md rounded-xl border p-6 text-center shadow-sm"
            style={{
              backgroundColor: 'var(--surface-bg)',
              borderColor: 'var(--border-color)',
            }}
          >
            <p className="font-book-serif text-lg font-semibold">
              Unable to load library
            </p>
            <p className="mt-2 text-sm" style={{ color: 'var(--muted-text)' }}>
              {error}
            </p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-4 inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-opacity hover:opacity-80"
              style={{
                backgroundColor: 'var(--surface-muted)',
                borderColor: 'var(--border-color)',
              }}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry
            </button>
          </div>
        ) : books.length === 0 ? (
          <div
            className="mx-auto max-w-md rounded-xl border p-8 text-center shadow-sm"
            style={{
              backgroundColor: 'var(--surface-bg)',
              borderColor: 'var(--border-color)',
            }}
          >
            <BookOpen
              className="mx-auto h-8 w-8 opacity-60"
              aria-hidden="true"
            />
            <p className="font-book-serif mt-3 text-lg font-semibold">
              Perpustakaan masih kosong
            </p>
            <p className="mt-1 text-sm" style={{ color: 'var(--muted-text)' }}>
              Tambahkan buku ke public/catalog.json untuk mulai mengisi rak.
            </p>
          </div>
        ) : visibleShelves.length === 0 ? (
          <div
            className="mx-auto max-w-md rounded-2xl border-2 p-8 text-center shadow-sm"
            style={{
              background: 'var(--plaque-bg)',
              borderColor: 'var(--plaque-border)',
              color: 'var(--plaque-text)',
            }}
          >
            <Search className="mx-auto h-8 w-8 opacity-60" aria-hidden="true" />
            <p className="font-book-serif mt-3 text-lg font-semibold">
              Tidak ada buku yang cocok di rak
            </p>
            <p className="mt-1 text-sm opacity-75">
              Coba kata kunci lain atau tampilkan kembali seluruh rak kategori.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveCategory('ALL');
              }}
              className="mt-4 inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: 'var(--cabinet-frame)' }}
            >
              Reset Filter &amp; Pencarian
            </button>
          </div>
        ) : (
          <div className="space-y-10">
            {visibleShelves.map(({ category, meta, books: shelfBooks }) => (
              <section
                key={category}
                aria-label={`Rak ${category}`}
                className="overflow-hidden rounded-2xl border-2 shadow-xl"
                style={{ borderColor: 'var(--cabinet-frame)' }}
              >
                {/* Wooden Crown Molding with Engraved Brass/Ivory Shelf Plaque */}
                <div
                  className="border-b-2 px-4 py-3.5 sm:px-6 sm:py-4"
                  style={{
                    background: 'var(--cabinet-molding)',
                    borderColor: 'rgba(0, 0, 0, 0.25)',
                  }}
                >
                  <div
                    className="relative flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 shadow-inner sm:px-5"
                    style={{
                      background: 'var(--plaque-bg)',
                      borderColor: 'var(--plaque-border)',
                      color: 'var(--plaque-text)',
                    }}
                  >
                    {/* Corner rivet dots */}
                    <span
                      aria-hidden="true"
                      className="absolute top-1.5 left-1.5 h-1.5 w-1.5 rounded-full opacity-60"
                      style={{ backgroundColor: 'var(--plaque-border)' }}
                    />
                    <span
                      aria-hidden="true"
                      className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full opacity-60"
                      style={{ backgroundColor: 'var(--plaque-border)' }}
                    />
                    <span
                      aria-hidden="true"
                      className="absolute bottom-1.5 left-1.5 h-1.5 w-1.5 rounded-full opacity-60"
                      style={{ backgroundColor: 'var(--plaque-border)' }}
                    />
                    <span
                      aria-hidden="true"
                      className="absolute right-1.5 bottom-1.5 h-1.5 w-1.5 rounded-full opacity-60"
                      style={{ backgroundColor: 'var(--plaque-border)' }}
                    />

                    <div className="min-w-0">
                      <p
                        className="font-mono text-[10px] font-bold tracking-[0.16em] uppercase"
                        style={{ color: 'var(--plaque-accent)' }}
                      >
                        {meta.code}
                      </p>
                      <h3 className="font-book-serif mt-0.5 text-lg leading-tight font-bold sm:text-xl">
                        {category}
                      </h3>
                      <p className="mt-0.5 text-xs opacity-75">
                        {meta.subtitle}
                      </p>
                    </div>

                    <span
                      className="shrink-0 rounded-full border px-3 py-1 text-[11px] font-semibold"
                      style={{
                        borderColor: 'var(--plaque-border)',
                        backgroundColor: 'color-mix(in srgb, var(--surface-bg) 70%, transparent)',
                        color: 'var(--plaque-accent)',
                      }}
                    >
                      {shelfBooks.length} Koleksi
                    </span>
                  </div>
                </div>

                {/* Recessed Wood-Paneled Bookcase Interior */}
                <div className="cabinet-wainscot overflow-hidden">
                  <div className="grid grid-cols-2 gap-0 sm:grid-cols-3 lg:grid-cols-4">
                    {shelfBooks.map((book) => (
                      <BookCard
                        key={book.id}
                        book={book}
                        progress={progressMap?.[book.id]}
                        onSelect={onSelectBook}
                        onInspect={setInspectedBook}
                      />
                    ))}

                    {shelfBooks.length < 4 && <ShelfDecorSlot />}
                  </div>
                </div>
              </section>
            ))}
          </div>
        )}
      </main>

      {/* Vintage Library Catalog Index Card Modal */}
      <CatalogCardModal
        book={inspectedBook}
        progress={inspectedBook ? progressMap?.[inspectedBook.id] : undefined}
        callCode={inspectedCallCode}
        onClose={() => setInspectedBook(null)}
        onRead={(book) => {
          setInspectedBook(null);
          onSelectBook(book);
        }}
      />

      {/* Preserved Credit Footer */}
      <footer
        data-testid="app-footer"
        className="mt-auto border-t transition-colors duration-200"
        style={{
          borderColor: 'var(--border-color)',
          backgroundColor: 'var(--library-wall-bg)',
        }}
      >
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs sm:flex-row sm:px-6 lg:px-8">
          <p style={{ color: 'var(--muted-text)' }}>
            Crafted by{' '}
            <span
              className="font-book-serif font-semibold"
              style={{ color: 'var(--app-text)' }}
            >
              Yesaya Situmorang
            </span>
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
            {SOCIAL_LINKS.map((item) => (
              <a
                key={item.label}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${item.label} - Yesaya Situmorang`}
                className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-opacity hover:opacity-80"
                style={{
                  backgroundColor: 'var(--surface-bg)',
                  borderColor: 'var(--border-color)',
                  color: 'var(--app-text)',
                }}
              >
                {item.icon}
                <span>{item.label}</span>
              </a>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
