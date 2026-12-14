import { useCallback, useEffect, useState } from 'react';
import { FlipbookReader } from './components/FlipbookReader';
import { LibraryGrid } from './components/LibraryGrid';
import { useReaderStore } from './hooks/useReaderStore';
import type { BookItem, BookmarkItem } from './types/book';

const EMPTY_BOOKMARKS: BookmarkItem[] = [];

export function App() {
  const {
    theme,
    books: progressMap,
    setTheme,
    updateBookProgress,
    toggleBookmark,
    removeBookmark,
  } = useReaderStore();

  const [books, setBooks] = useState<BookItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedBook, setSelectedBook] = useState<BookItem | null>(null);
  const [reloadTick, setReloadTick] = useState<number>(0);

  const handleRetry = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadCatalog() {
      try {
        const response = await fetch('/catalog.json');
        if (!response.ok) {
          throw new Error(`Catalog request failed with status ${response.status}`);
        }
        const data: unknown = await response.json();
        if (!Array.isArray(data)) {
          throw new Error('Catalog JSON must be an array of books.');
        }
        if (!cancelled) {
          setBooks(data as BookItem[]);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Failed to load book catalog.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadCatalog();

    return () => {
      cancelled = true;
    };
  }, [reloadTick]);

  const selectedBookId = selectedBook?.id ?? null;

  const handleProgressChange = useCallback(
    (lastPage: number, totalPages: number) => {
      if (selectedBookId) {
        updateBookProgress(selectedBookId, lastPage, totalPages);
      }
    },
    [selectedBookId, updateBookProgress],
  );

  const handleToggleBookmark = useCallback(
    (page: number, totalPages: number) => {
      if (selectedBookId) {
        toggleBookmark(selectedBookId, page, totalPages);
      }
    },
    [selectedBookId, toggleBookmark],
  );

  const handleRemoveBookmark = useCallback(
    (page: number) => {
      if (selectedBookId) {
        removeBookmark(selectedBookId, page);
      }
    },
    [selectedBookId, removeBookmark],
  );

  const selectedProgress = selectedBook ? progressMap[selectedBook.id] : undefined;

  return (
    <div
      data-theme={theme}
      className="min-h-screen transition-colors duration-200"
      style={{
        backgroundColor: 'var(--app-bg)',
        color: 'var(--app-text)',
      }}
    >
      {selectedBook === null ? (
        <LibraryGrid
          books={books}
          loading={loading}
          error={error}
          onRetry={handleRetry}
          onSelectBook={setSelectedBook}
          theme={theme}
          onThemeChange={setTheme}
          progressMap={progressMap}
        />
      ) : (
        <FlipbookReader
          key={selectedBook.id}
          book={selectedBook}
          initialPage={selectedProgress?.lastPage ?? 1}
          bookmarks={selectedProgress?.bookmarks ?? EMPTY_BOOKMARKS}
          theme={theme}
          onThemeChange={setTheme}
          onProgressChange={handleProgressChange}
          onToggleBookmark={handleToggleBookmark}
          onRemoveBookmark={handleRemoveBookmark}
          onBack={() => setSelectedBook(null)}
        />
      )}
    </div>
  );
}

export default App;
