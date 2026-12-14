import { useCallback, useState } from 'react';
import type {
  BookmarkItem,
  BookProgress,
  ReaderStore,
  ThemeMode,
} from '../types/book';

export const STORAGE_KEY = 'kindle_flipbook_v1';

const DEFAULT_STORE: ReaderStore = {
  theme: 'light',
  books: {},
};

function isValidTheme(value: unknown): value is ThemeMode {
  return value === 'light' || value === 'sepia' || value === 'dark';
}

function normalizeBookmarks(raw: unknown): BookmarkItem[] {
  if (!Array.isArray(raw)) return [];
  const valid: BookmarkItem[] = [];
  const seenPages = new Set<number>();

  for (const item of raw) {
    if (typeof item !== 'object' || item === null) continue;
    const candidate = item as Partial<BookmarkItem>;
    if (
      typeof candidate.page === 'number' &&
      Number.isFinite(candidate.page) &&
      candidate.page >= 1
    ) {
      const page = Math.floor(candidate.page);
      if (seenPages.has(page)) continue;
      seenPages.add(page);
      const createdAt =
        typeof candidate.createdAt === 'number' &&
        Number.isFinite(candidate.createdAt)
          ? candidate.createdAt
          : Date.now();
      valid.push({ page, createdAt });
    }
  }

  return valid.sort((a, b) => a.page - b.page);
}

function normalizeBookProgress(raw: unknown): BookProgress | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const candidate = raw as Partial<BookProgress>;
  const lastPage =
    typeof candidate.lastPage === 'number' &&
    Number.isFinite(candidate.lastPage) &&
    candidate.lastPage >= 1
      ? Math.floor(candidate.lastPage)
      : 1;
  const totalPages =
    typeof candidate.totalPages === 'number' &&
    Number.isFinite(candidate.totalPages) &&
    candidate.totalPages > 0
      ? Math.floor(candidate.totalPages)
      : undefined;

  return {
    lastPage,
    ...(totalPages !== undefined ? { totalPages } : {}),
    bookmarks: normalizeBookmarks(candidate.bookmarks),
  };
}

/**
 * Loads and validates reader preferences, reading progress, and bookmarks from localStorage.
 */
export function loadReaderStore(): ReaderStore {
  if (typeof window === 'undefined') return DEFAULT_STORE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STORE;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return DEFAULT_STORE;

    const candidate = parsed as Partial<ReaderStore>;
    const theme: ThemeMode = isValidTheme(candidate.theme)
      ? candidate.theme
      : 'light';

    const books: Record<string, BookProgress> = {};
    if (typeof candidate.books === 'object' && candidate.books !== null) {
      for (const [bookId, rawProgress] of Object.entries(candidate.books)) {
        const normalized = normalizeBookProgress(rawProgress);
        if (normalized) {
          books[bookId] = normalized;
        }
      }
    }

    return { theme, books };
  } catch {
    return DEFAULT_STORE;
  }
}

/**
 * Persists the reader store to localStorage synchronously.
 */
export function saveReaderStore(store: ReaderStore): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota or private-browsing errors cleanly
  }
}

/**
 * Manages persisted theme, per-book last read page, and bookmarks in localStorage.
 */
export function useReaderStore() {
  const [store, setStore] = useState<ReaderStore>(loadReaderStore);

  const updateStore = useCallback(
    (updater: (prev: ReaderStore) => ReaderStore) => {
      setStore((prev) => {
        const next = updater(prev);
        if (next === prev) return prev;
        saveReaderStore(next);
        return next;
      });
    },
    [],
  );

  const setTheme = useCallback(
    (nextTheme: ThemeMode) => {
      updateStore((prev) => {
        if (prev.theme === nextTheme) return prev;
        return { ...prev, theme: nextTheme };
      });
    },
    [updateStore],
  );

  const updateBookProgress = useCallback(
    (bookId: string, lastPage: number, totalPages?: number) => {
      const safePage = Math.max(1, Math.floor(lastPage));
      updateStore((prev) => {
        const prevBook = prev.books[bookId];
        const resolvedTotal =
          totalPages && totalPages > 0 ? totalPages : prevBook?.totalPages;

        if (
          prevBook &&
          prevBook.lastPage === safePage &&
          prevBook.totalPages === resolvedTotal
        ) {
          return prev;
        }

        const nextProgress: BookProgress = {
          lastPage: safePage,
          ...(resolvedTotal !== undefined ? { totalPages: resolvedTotal } : {}),
          bookmarks: prevBook?.bookmarks ?? [],
        };

        return {
          ...prev,
          books: {
            ...prev.books,
            [bookId]: nextProgress,
          },
        };
      });
    },
    [updateStore],
  );

  const toggleBookmark = useCallback(
    (bookId: string, page: number, totalPages?: number) => {
      const safePage = Math.max(1, Math.floor(page));
      updateStore((prev) => {
        const prevBook = prev.books[bookId];
        const existing = prevBook?.bookmarks ?? [];
        const hasBookmark = existing.some((b) => b.page === safePage);
        const nextBookmarks = hasBookmark
          ? existing.filter((b) => b.page !== safePage)
          : [...existing, { page: safePage, createdAt: Date.now() }].sort(
              (a, b) => a.page - b.page,
            );

        const resolvedTotal =
          totalPages && totalPages > 0 ? totalPages : prevBook?.totalPages;

        return {
          ...prev,
          books: {
            ...prev.books,
            [bookId]: {
              lastPage: prevBook?.lastPage ?? safePage,
              ...(resolvedTotal !== undefined
                ? { totalPages: resolvedTotal }
                : {}),
              bookmarks: nextBookmarks,
            },
          },
        };
      });
    },
    [updateStore],
  );

  const removeBookmark = useCallback(
    (bookId: string, page: number) => {
      updateStore((prev) => {
        const prevBook = prev.books[bookId];
        if (!prevBook) return prev;
        const nextBookmarks = prevBook.bookmarks.filter((b) => b.page !== page);
        if (nextBookmarks.length === prevBook.bookmarks.length) return prev;

        return {
          ...prev,
          books: {
            ...prev.books,
            [bookId]: {
              ...prevBook,
              bookmarks: nextBookmarks,
            },
          },
        };
      });
    },
    [updateStore],
  );

  return {
    theme: store.theme,
    books: store.books,
    setTheme,
    updateBookProgress,
    toggleBookmark,
    removeBookmark,
  };
}
