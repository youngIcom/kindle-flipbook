import { useMemo } from 'react';
import { Bookmark, Trash2, X } from 'lucide-react';
import type { BookmarkItem } from '../types/book';

export interface BookmarkDrawerProps {
  open: boolean;
  bookmarks: BookmarkItem[];
  currentPage: number;
  onClose: () => void;
  onSelectPage: (page: number) => void;
  onDeleteBookmark: (page: number) => void;
}

function formatBookmarkDate(createdAt: number): string {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(createdAt));
}

/**
 * Slide-over panel listing saved bookmarks sorted by page number with jump and delete controls.
 */
export function BookmarkDrawer({
  open,
  bookmarks,
  currentPage,
  onClose,
  onSelectPage,
  onDeleteBookmark,
}: BookmarkDrawerProps) {
  const sortedBookmarks = useMemo(
    () => [...bookmarks].sort((a, b) => a.page - b.page),
    [bookmarks],
  );

  return (
    <>
      <div
        data-testid="bookmark-drawer-backdrop"
        aria-hidden="true"
        onClick={onClose}
        className={`absolute inset-0 z-40 bg-black/35 transition-opacity duration-200 ${
          open
            ? 'pointer-events-auto opacity-100'
            : 'pointer-events-none opacity-0'
        }`}
      />

      <aside
        data-testid="bookmark-drawer"
        data-drawer-open={open ? 'true' : 'false'}
        inert={!open}
        aria-label="Saved bookmarks"
        className={`absolute inset-y-0 right-0 z-50 flex w-80 max-w-[88vw] flex-col border-l shadow-2xl transition-transform duration-200 ease-out ${
          open
            ? 'pointer-events-auto translate-x-0'
            : 'pointer-events-none translate-x-full'
        }`}
        style={{
          backgroundColor: 'var(--surface-bg)',
          borderColor: 'var(--border-color)',
          color: 'var(--app-text)',
        }}
      >
        <div
          className="flex items-center justify-between border-b px-4 py-3.5"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <div className="flex items-center gap-2">
            <h2 className="font-book-serif text-base font-semibold">
              Bookmarks
            </h2>
            <span
              className="rounded-full px-2 py-0.5 text-xs font-medium tabular-nums"
              style={{
                backgroundColor: 'var(--surface-muted)',
                color: 'var(--muted-text)',
              }}
            >
              {sortedBookmarks.length}
            </span>
          </div>

          <button
            type="button"
            data-testid="bookmark-drawer-close"
            aria-label="Close bookmarks"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-opacity hover:opacity-80"
            style={{
              backgroundColor: 'var(--surface-muted)',
              borderColor: 'var(--border-color)',
            }}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {sortedBookmarks.length === 0 ? (
            <div
              data-testid="bookmark-empty-state"
              className="flex h-full flex-col items-center justify-center px-4 text-center"
            >
              <Bookmark
                className="h-8 w-8 opacity-40"
                aria-hidden="true"
              />
              <p className="font-book-serif mt-3 text-base font-semibold">
                No bookmarks saved yet.
              </p>
              <p
                className="mt-1.5 text-xs leading-relaxed"
                style={{ color: 'var(--muted-text)' }}
              >
                Tap the bookmark icon in the top bar to save a page.
              </p>
            </div>
          ) : (
            <ul className="space-y-2">
              {sortedBookmarks.map((item) => {
                const isCurrent = item.page === currentPage;
                return (
                  <li
                    key={item.page}
                    data-testid="bookmark-item"
                    className="flex items-center gap-2 rounded-xl border p-2 transition-colors"
                    style={{
                      backgroundColor: isCurrent
                        ? 'var(--surface-muted)'
                        : 'var(--surface-bg)',
                      borderColor: 'var(--border-color)',
                    }}
                  >
                    <button
                      type="button"
                      data-testid={`bookmark-jump-${item.page}`}
                      onClick={() => onSelectPage(item.page)}
                      className="flex min-w-0 flex-1 flex-col rounded-lg px-2 py-1 text-left transition-opacity hover:opacity-80"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-book-serif text-sm font-semibold">
                          Page {item.page}
                        </span>
                        {isCurrent ? (
                          <span
                            className="rounded px-1.5 py-0.5 text-[10px] font-medium tracking-wide uppercase"
                            style={{
                              backgroundColor: 'var(--surface-bg)',
                              color: 'var(--muted-text)',
                            }}
                          >
                            Current
                          </span>
                        ) : null}
                      </div>
                      <span
                        className="mt-0.5 text-[11px]"
                        style={{ color: 'var(--muted-text)' }}
                      >
                        {formatBookmarkDate(item.createdAt)}
                      </span>
                    </button>

                    <button
                      type="button"
                      data-testid={`bookmark-delete-${item.page}`}
                      aria-label={`Delete bookmark on page ${item.page}`}
                      onClick={() => onDeleteBookmark(item.page)}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-opacity hover:opacity-75"
                      style={{
                        backgroundColor: 'var(--surface-muted)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--muted-text)',
                      }}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>
    </>
  );
}
