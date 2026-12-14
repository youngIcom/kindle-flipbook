import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import type { BookItem, BookProgress } from '../types/book';

interface BookCardProps {
  book: BookItem;
  progress?: BookProgress;
  onSelect: (book: BookItem) => void;
}

function getProgressSummary(progress?: BookProgress): {
  label: string;
  percent: number;
} {
  if (!progress || progress.lastPage < 1) {
    return { label: 'Unread', percent: 0 };
  }

  if (progress.totalPages && progress.totalPages > 0) {
    const clampedPage = Math.min(progress.lastPage, progress.totalPages);
    const percent = Math.round((clampedPage / progress.totalPages) * 100);
    return {
      label: `Page ${clampedPage} of ${progress.totalPages}`,
      percent,
    };
  }

  return {
    label: `Page ${progress.lastPage}`,
    percent: 0,
  };
}

/**
 * Displays a single book on the library shelf with cover fallback handling and reading progress.
 */
export function BookCard({ book, progress, onSelect }: BookCardProps) {
  const [failedCoverUrl, setFailedCoverUrl] = useState<string | null>(null);
  const showFallback = !book.coverUrl.trim() || failedCoverUrl === book.coverUrl;
  const { label, percent } = getProgressSummary(progress);

  return (
    <button
      type="button"
      data-testid="book-card"
      onClick={() => onSelect(book)}
      className="group flex h-full min-w-0 flex-col rounded-xl border p-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 sm:p-4"
      style={{
        backgroundColor: 'var(--surface-bg)',
        borderColor: 'var(--border-color)',
      }}
    >
      <div
        className="relative mb-3.5 aspect-[2/3] w-full overflow-hidden rounded-lg border shadow-sm transition-shadow duration-200 group-hover:shadow-md"
        style={{
          backgroundColor: 'var(--surface-muted)',
          borderColor: 'var(--border-color)',
        }}
      >
        {!showFallback ? (
          <img
            src={book.coverUrl}
            alt={`Cover of ${book.title}`}
            loading="lazy"
            onError={() => setFailedCoverUrl(book.coverUrl)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div
            data-testid="book-cover-fallback"
            className="flex h-full w-full flex-col justify-between p-4"
            style={{ backgroundColor: 'var(--surface-muted)' }}
          >
            <div className="flex items-center justify-between opacity-60">
              <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="text-[10px] font-medium tracking-widest uppercase">
                Edition
              </span>
            </div>

            <div className="my-auto border-y py-3" style={{ borderColor: 'var(--border-color)' }}>
              <p className="font-book-serif line-clamp-3 text-base leading-snug font-semibold sm:text-lg">
                {book.title}
              </p>
            </div>

            <p
              className="truncate text-xs font-medium tracking-wide uppercase"
              style={{ color: 'var(--muted-text)' }}
            >
              {book.author}
            </p>
          </div>
        )}

        {/* Subtle book spine highlight along the left edge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-2 bg-gradient-to-r from-black/15 to-transparent"
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <h2 className="font-book-serif line-clamp-2 text-base leading-snug font-semibold sm:text-lg">
          {book.title}
        </h2>
        <p
          className="mt-1 truncate text-xs font-medium sm:text-sm"
          style={{ color: 'var(--muted-text)' }}
        >
          {book.author}
        </p>
        <p
          className="mt-2 line-clamp-2 text-xs leading-relaxed"
          style={{ color: 'var(--muted-text)' }}
        >
          {book.description}
        </p>

        <div className="mt-auto pt-4">
          <div
            className="h-1 w-full overflow-hidden rounded-full"
            style={{ backgroundColor: 'var(--progress-track)' }}
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${percent}%`,
                backgroundColor: 'var(--progress-fill)',
              }}
            />
          </div>
          <p
            className="mt-1.5 text-[11px] font-medium tracking-wide"
            style={{ color: 'var(--muted-text)' }}
          >
            {label}
          </p>
        </div>
      </div>
    </button>
  );
}
