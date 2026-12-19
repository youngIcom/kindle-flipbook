import { useState } from 'react';
import { BookOpen, Info } from 'lucide-react';
import type { BookItem, BookProgress } from '../types/book';

interface BookCardProps {
  book: BookItem;
  progress?: BookProgress;
  onSelect: (book: BookItem) => void;
  onInspect?: (book: BookItem) => void;
}

function getProgressSummary(progress?: BookProgress): {
  label: string;
  percent: number;
} {
  if (!progress || progress.lastPage < 1) {
    return { label: 'Belum dibaca', percent: 0 };
  }

  if (progress.totalPages && progress.totalPages > 0) {
    const clampedPage = Math.min(progress.lastPage, progress.totalPages);
    const percent = Math.round((clampedPage / progress.totalPages) * 100);
    return {
      label: `Hal. ${clampedPage} / ${progress.totalPages} · ${percent}%`,
      percent,
    };
  }

  return {
    label: `Hal. ${progress.lastPage}`,
    percent: 0,
  };
}

/**
 * Displays a single book standing upright as a 3D volume on a wooden library shelf plank.
 */
export function BookCard({ book, progress, onSelect, onInspect }: BookCardProps) {
  const [failedCoverUrl, setFailedCoverUrl] = useState<string | null>(null);
  const showFallback = !book.coverUrl.trim() || failedCoverUrl === book.coverUrl;
  const { label, percent } = getProgressSummary(progress);

  return (
    <div className="group/slot relative flex flex-col">
      {/* Upper standing book bay */}
      <div className="relative z-10 flex flex-1 flex-col items-center justify-end px-3 pt-7 sm:px-5 sm:pt-9">
        {onInspect && (
          <button
            type="button"
            onClick={() => onInspect(book)}
            aria-label={`Kartu katalog ${book.title}`}
            title="Kartu Katalog"
            className="absolute top-2.5 right-2.5 z-20 flex h-7 w-7 items-center justify-center rounded-full border opacity-70 transition-all duration-200 hover:scale-105 hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 sm:opacity-45 sm:group-hover/slot:opacity-100"
            style={{
              background: 'var(--plaque-bg)',
              borderColor: 'var(--plaque-border)',
              color: 'var(--plaque-text)',
            }}
          >
            <Info className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}

        <button
          type="button"
          data-testid="book-card"
          onClick={() => onSelect(book)}
          aria-label={`Baca ${book.title} oleh ${book.author}`}
          className="relative flex w-full max-w-[128px] flex-col items-center focus-visible:outline-2 focus-visible:outline-offset-4 sm:max-w-[148px]"
        >
          {/* Standing 3D book volume */}
          <div
            className="book-3d-volume relative aspect-[2/3] w-full origin-bottom overflow-hidden rounded-r-sm rounded-l-[2px] border border-black/20 transition-transform duration-300 ease-out group-hover/slot:-translate-y-2 group-hover/slot:scale-[1.03]"
            style={{ backgroundColor: 'var(--surface-muted)' }}
          >
            {!showFallback ? (
              <img
                src={book.coverUrl}
                alt={`Cover of ${book.title}`}
                loading="lazy"
                onError={() => setFailedCoverUrl(book.coverUrl)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                data-testid="book-cover-fallback"
                className="flex h-full w-full flex-col justify-between p-3 text-left"
                style={{
                  background: 'var(--cabinet-molding)',
                  color: '#FAF3E4',
                }}
              >
                <div className="flex items-center justify-between border-b border-white/25 pb-1.5 opacity-80">
                  <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="text-[9px] font-semibold tracking-widest uppercase">
                    Hardcover
                  </span>
                </div>

                <div className="my-auto border-y border-amber-200/35 py-2.5">
                  <p className="font-book-serif line-clamp-3 text-sm leading-snug font-semibold">
                    {book.title}
                  </p>
                </div>

                <p className="truncate text-[10px] font-medium tracking-wide uppercase opacity-85">
                  {book.author}
                </p>
              </div>
            )}

            {/* Left spine binding hinge & highlight */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-3.5 bg-gradient-to-r from-black/35 via-white/20 to-transparent"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-2 w-px bg-black/20"
            />

            {/* Silk bookmark ribbon when reading progress exists */}
            {percent > 0 && (
              <div
                aria-hidden="true"
                className="bookmark-ribbon absolute top-0 right-2 flex h-10 w-6 items-start justify-center pt-1.5 text-[9px] font-bold text-amber-50 shadow-md"
                style={{ backgroundColor: 'var(--ribbon-bg)' }}
              >
                {percent}%
              </div>
            )}
          </div>

          {/* Grounded contact shadow where book rests on wooden shelf */}
          <div
            aria-hidden="true"
            className="pointer-events-none h-1.5 w-[94%] rounded-full bg-black/35 blur-[2px] transition-all duration-300 group-hover/slot:w-[86%] group-hover/slot:opacity-45"
          />
        </button>
      </div>

      {/* Seamless horizontal 3D wooden plank */}
      <div className="bookshelf-plank w-full shrink-0" aria-hidden="true" />

      {/* Mounted shelf label plate */}
      <div
        className="relative z-10 flex h-[96px] w-full shrink-0 flex-col justify-between px-2.5 py-2.5 text-center sm:px-3.5"
        style={{ backgroundColor: 'var(--cabinet-label-bg)' }}
      >
        <button
          type="button"
          onClick={() => onSelect(book)}
          className="flex h-full w-full flex-col items-center justify-between text-center transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <div className="w-full min-w-0">
            <h3
              className="font-book-serif line-clamp-2 text-xs leading-snug font-semibold sm:text-[13px]"
              style={{ color: 'var(--app-text)' }}
            >
              {book.title}
            </h3>
            <p
              className="mt-0.5 truncate text-[11px]"
              style={{ color: 'var(--muted-text)' }}
            >
              {book.author}
            </p>
          </div>

          <div className="w-full max-w-[140px]">
            <div
              className="h-1 w-full overflow-hidden rounded-full"
              style={{ backgroundColor: 'var(--progress-track)' }}
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${percent}%`,
                  backgroundColor: 'var(--plaque-accent)',
                }}
              />
            </div>
            <p
              className="mt-1 truncate text-[10px] font-medium tracking-wide"
              style={{ color: 'var(--muted-text)' }}
            >
              {label}
            </p>
          </div>
        </button>
      </div>
    </div>
  );
}
