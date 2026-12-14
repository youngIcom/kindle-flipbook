import { ArrowLeft, Bookmark, BookMarked } from 'lucide-react';
import type { ThemeMode } from '../types/book';

export interface ReaderToolbarProps {
  title: string;
  currentPage: number; // 1-indexed
  totalPages: number;
  visible: boolean;
  theme: ThemeMode;
  onThemeChange: (theme: ThemeMode) => void;
  onBack: () => void;
  onPageSelect: (page: number) => void;
  isCurrentPageBookmarked?: boolean;
  bookmarkCount?: number;
  onToggleBookmark?: () => void;
  onOpenBookmarks?: () => void;
}

const THEME_OPTIONS: { id: ThemeMode; label: string }[] = [
  { id: 'light', label: 'Light' },
  { id: 'sepia', label: 'Sepia' },
  { id: 'dark', label: 'Dark' },
];

/**
 * Auto-hide Kindle-style top header (navigation, theme, bookmarks) and bottom page scrubber.
 */
export function ReaderToolbar({
  title,
  currentPage,
  totalPages,
  visible,
  theme,
  onThemeChange,
  onBack,
  onPageSelect,
  isCurrentPageBookmarked = false,
  bookmarkCount = 0,
  onToggleBookmark,
  onOpenBookmarks,
}: ReaderToolbarProps) {
  const safeMax = Math.max(1, totalPages);
  const clampedCurrent = Math.min(Math.max(1, currentPage), safeMax);
  const percentage =
    totalPages > 0 ? Math.round((clampedCurrent / totalPages) * 100) : 0;

  return (
    <>
      <header
        data-testid="reader-toolbar-top"
        data-toolbar-visible={visible ? 'true' : 'false'}
        inert={!visible}
        className={`absolute inset-x-0 top-0 z-30 border-b backdrop-blur-md transition-all duration-200 ease-out ${
          visible
            ? 'pointer-events-auto translate-y-0 opacity-100'
            : 'pointer-events-none -translate-y-2 opacity-0'
        }`}
        style={{
          borderColor: 'var(--border-color)',
          backgroundColor: 'color-mix(in srgb, var(--app-bg) 92%, transparent)',
          color: 'var(--app-text)',
        }}
      >
        <div className="mx-auto flex h-13 max-w-6xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6">
          <button
            type="button"
            data-testid="back-to-library"
            onClick={onBack}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-opacity hover:opacity-80 sm:text-sm"
            style={{
              backgroundColor: 'var(--surface-bg)',
              borderColor: 'var(--border-color)',
            }}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Library</span>
          </button>

          <p className="font-book-serif min-w-0 flex-1 truncate text-center text-sm font-semibold sm:text-base">
            {title}
          </p>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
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
                    data-testid={`theme-btn-${option.id}`}
                    aria-pressed={isActive}
                    onClick={() => onThemeChange(option.id)}
                    className="rounded-md px-2 py-1 text-[11px] font-medium transition-colors sm:px-2.5 sm:text-xs"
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

            {onToggleBookmark ? (
              <button
                type="button"
                data-testid="bookmark-toggle-btn"
                aria-label={
                  isCurrentPageBookmarked
                    ? 'Remove bookmark for current page'
                    : 'Bookmark current page'
                }
                aria-pressed={isCurrentPageBookmarked}
                onClick={onToggleBookmark}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-opacity hover:opacity-80"
                style={{
                  backgroundColor: 'var(--surface-bg)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <Bookmark
                  className="h-4 w-4"
                  fill={isCurrentPageBookmarked ? 'currentColor' : 'none'}
                  aria-hidden="true"
                />
              </button>
            ) : null}

            {onOpenBookmarks ? (
              <button
                type="button"
                data-testid="bookmark-drawer-btn"
                aria-label="Open bookmarks"
                onClick={onOpenBookmarks}
                className="inline-flex h-8 items-center gap-1 rounded-lg border px-2 text-xs font-medium transition-opacity hover:opacity-80"
                style={{
                  backgroundColor: 'var(--surface-bg)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <BookMarked className="h-4 w-4" aria-hidden="true" />
                {bookmarkCount > 0 ? <span>{bookmarkCount}</span> : null}
              </button>
            ) : null}
          </div>
        </div>
      </header>

      <footer
        data-testid="reader-toolbar-bottom"
        data-toolbar-visible={visible ? 'true' : 'false'}
        inert={!visible}
        className={`absolute inset-x-0 bottom-0 z-30 border-t backdrop-blur-md transition-all duration-200 ease-out ${
          visible
            ? 'pointer-events-auto translate-y-0 opacity-100'
            : 'pointer-events-none translate-y-2 opacity-0'
        }`}
        style={{
          borderColor: 'var(--border-color)',
          backgroundColor: 'color-mix(in srgb, var(--app-bg) 92%, transparent)',
          color: 'var(--app-text)',
        }}
      >
        <div className="mx-auto flex max-w-3xl flex-col gap-1.5 px-4 py-2.5 sm:px-6 sm:py-3">
          <input
            type="range"
            data-testid="page-slider"
            aria-label="Page scrubber"
            min={1}
            max={safeMax}
            step={1}
            value={clampedCurrent}
            disabled={totalPages <= 1}
            onChange={(event) => onPageSelect(Number(event.target.value))}
            className="h-1.5 w-full cursor-pointer accent-current"
          />

          <div
            className="flex items-center justify-between text-xs font-medium tabular-nums"
            style={{ color: 'var(--muted-text)' }}
          >
            {totalPages > 0 ? (
              <>
                <span data-testid="page-indicator">
                  Page {clampedCurrent} of {totalPages}
                </span>
                <span data-testid="page-percentage">{percentage}% read</span>
              </>
            ) : (
              <>
                <span data-testid="page-indicator">Loading...</span>
                <span data-testid="page-percentage">0% read</span>
              </>
            )}
          </div>
        </div>
      </footer>
    </>
  );
}
