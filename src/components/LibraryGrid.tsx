import { type ReactNode } from 'react';
import { BookOpen, RefreshCw } from 'lucide-react';
import type { BookItem, BookProgress, ThemeMode } from '../types/book';
import { BookCard } from './BookCard';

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
 * Kindle-inspired library bookshelf header, theme switcher, and responsive book grid.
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
  return (
    <div className="flex min-h-screen flex-col">
      <header
        className="sticky top-0 z-10 border-b backdrop-blur-sm transition-colors duration-200"
        style={{
          borderColor: 'var(--border-color)',
          backgroundColor: 'var(--app-bg)',
        }}
      >
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-lg border"
              style={{
                backgroundColor: 'var(--surface-bg)',
                borderColor: 'var(--border-color)',
              }}
            >
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-book-serif text-lg leading-tight font-semibold sm:text-xl">
                Kindle Flipbook
              </h1>
              <p className="text-xs" style={{ color: 'var(--muted-text)' }}>
                {loading
                  ? 'Loading library...'
                  : `${books.length} ${books.length === 1 ? 'book' : 'books'} available`}
              </p>
            </div>
          </div>

          <div
            role="group"
            aria-label="Reading theme"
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

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {loading ? (
          <div
            aria-label="Loading books"
            className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-8"
          >
            {[0, 1, 2].map((index) => (
              <div
                key={index}
                className="flex flex-col rounded-xl border p-3 sm:p-4"
                style={{
                  backgroundColor: 'var(--surface-bg)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <div
                  className="mb-3.5 aspect-[2/3] w-full animate-pulse rounded-lg"
                  style={{ backgroundColor: 'var(--surface-muted)' }}
                />
                <div
                  className="h-4 w-3/4 animate-pulse rounded"
                  style={{ backgroundColor: 'var(--surface-muted)' }}
                />
                <div
                  className="mt-2 h-3 w-1/2 animate-pulse rounded"
                  style={{ backgroundColor: 'var(--surface-muted)' }}
                />
              </div>
            ))}
          </div>
        ) : error ? (
          <div
            className="mx-auto max-w-md rounded-xl border p-6 text-center"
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
            className="mx-auto max-w-md rounded-xl border p-8 text-center"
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
              Your library is empty
            </p>
            <p className="mt-1 text-sm" style={{ color: 'var(--muted-text)' }}>
              Add books to public/catalog.json to begin reading.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-8">
            {books.map((book) => (
              <BookCard
                key={book.id}
                book={book}
                progress={progressMap?.[book.id]}
                onSelect={onSelectBook}
              />
            ))}
          </div>
        )}
      </main>

      <footer
        data-testid="app-footer"
        className="mt-auto border-t transition-colors duration-200"
        style={{
          borderColor: 'var(--border-color)',
          backgroundColor: 'var(--app-bg)',
        }}
      >
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs sm:flex-row sm:px-6 lg:px-8">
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
