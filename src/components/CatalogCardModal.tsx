import { useEffect, useState } from 'react';
import { Bookmark, BookOpen, Library, X } from 'lucide-react';
import type { BookItem, BookProgress } from '../types/book';

interface CatalogCardModalProps {
  book: BookItem | null;
  progress?: BookProgress;
  callCode: string;
  onClose: () => void;
  onRead: (book: BookItem) => void;
}

function getReadingStatus(progress?: BookProgress): {
  label: string;
  percent: number;
  hasStarted: boolean;
} {
  if (!progress || progress.lastPage < 1) {
    return { label: 'Belum dibaca', percent: 0, hasStarted: false };
  }

  if (progress.totalPages && progress.totalPages > 0) {
    const clampedPage = Math.min(progress.lastPage, progress.totalPages);
    const percent = Math.round((clampedPage / progress.totalPages) * 100);
    return {
      label: `Halaman ${clampedPage} dari ${progress.totalPages} · ${percent}%`,
      percent,
      hasStarted: clampedPage > 1 || percent > 0,
    };
  }

  return {
    label: `Halaman ${progress.lastPage}`,
    percent: 0,
    hasStarted: progress.lastPage > 1,
  };
}

/**
 * Vintage stamped library index card modal ("Kartu Katalog Perpustakaan").
 */
export function CatalogCardModal({
  book,
  progress,
  callCode,
  onClose,
  onRead,
}: CatalogCardModalProps) {
  const [failedCoverUrl, setFailedCoverUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!book) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [book, onClose]);

  if (!book) return null;

  const status = getReadingStatus(progress);
  const bookmarkCount = progress?.bookmarks?.length ?? 0;
  const showFallback = !book.coverUrl.trim() || failedCoverUrl === book.coverUrl;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="catalog-card-title"
      data-testid="catalog-card-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg overflow-hidden rounded-2xl border-2 shadow-2xl"
        style={{
          background: 'var(--plaque-bg)',
          borderColor: 'var(--plaque-border)',
          color: 'var(--plaque-text)',
        }}
        onClick={(event) => event.stopPropagation()}
      >
        {/* Decorative top index-card rule */}
        <div
          className="flex items-center justify-between gap-3 border-b border-dashed px-5 py-3.5"
          style={{ borderColor: 'var(--plaque-border)' }}
        >
          <div className="flex items-center gap-2 text-[11px] font-semibold tracking-widest uppercase">
            <Library className="h-3.5 w-3.5" style={{ color: 'var(--plaque-accent)' }} aria-hidden="true" />
            <span style={{ color: 'var(--plaque-accent)' }}>Kartu Katalog Perpustakaan</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup kartu katalog"
            className="flex h-7 w-7 items-center justify-center rounded-full border transition-opacity hover:opacity-75"
            style={{ borderColor: 'var(--plaque-border)', color: 'var(--plaque-text)' }}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Ruled catalog card body */}
        <div
          className="p-5 sm:p-6"
          style={{
            backgroundImage:
              'repeating-linear-gradient(180deg, transparent 0, transparent 27px, rgba(139, 94, 52, 0.08) 27px, rgba(139, 94, 52, 0.08) 28px)',
          }}
        >
          <div className="flex flex-col gap-5 sm:flex-row">
            {/* Book cover thumbnail */}
            <div className="mx-auto w-28 shrink-0 sm:mx-0 sm:w-32">
              <div
                className="book-3d-volume aspect-[2/3] w-full overflow-hidden rounded-sm border"
                style={{
                  borderColor: 'var(--plaque-border)',
                  backgroundColor: 'var(--surface-muted)',
                }}
              >
                {!showFallback ? (
                  <img
                    src={book.coverUrl}
                    alt={`Sampul ${book.title}`}
                    onError={() => setFailedCoverUrl(book.coverUrl)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-2 text-center">
                    <BookOpen className="h-6 w-6 opacity-60" aria-hidden="true" />
                    <span className="font-book-serif line-clamp-3 text-xs font-semibold">
                      {book.title}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Metadata lines */}
            <div className="min-w-0 flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center rounded border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider uppercase"
                  style={{
                    borderColor: 'var(--plaque-border)',
                    color: 'var(--plaque-accent)',
                    backgroundColor: 'color-mix(in srgb, var(--surface-bg) 70%, transparent)',
                  }}
                >
                  NO. PANGGIL: {callCode}
                </span>
                {book.category && (
                  <span
                    className="inline-flex items-center rounded px-2 py-0.5 text-[10px] font-medium"
                    style={{
                      backgroundColor: 'color-mix(in srgb, var(--plaque-border) 22%, transparent)',
                      color: 'var(--plaque-text)',
                    }}
                  >
                    {book.category}
                  </span>
                )}
              </div>

              <div>
                <h2
                  id="catalog-card-title"
                  className="font-book-serif text-xl leading-snug font-bold"
                >
                  {book.title}
                </h2>
                <p className="mt-0.5 text-sm font-medium opacity-80">
                  {book.author}
                </p>
              </div>

              <p className="text-sm leading-relaxed opacity-90">
                {book.description}
              </p>

              <div
                className="rounded-lg border p-3 text-xs"
                style={{
                  borderColor: 'var(--plaque-border)',
                  backgroundColor: 'color-mix(in srgb, var(--surface-bg) 65%, transparent)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold">Status Baca</span>
                  <span className="opacity-85">{status.label}</span>
                </div>
                {status.percent > 0 && (
                  <div
                    className="mt-2 h-1.5 w-full overflow-hidden rounded-full"
                    style={{ backgroundColor: 'var(--progress-track)' }}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${status.percent}%`,
                        backgroundColor: 'var(--plaque-accent)',
                      }}
                    />
                  </div>
                )}
                {bookmarkCount > 0 && (
                  <div className="mt-2 flex items-center gap-1.5 opacity-80">
                    <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{bookmarkCount} halaman ditandai</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Action footer */}
          <div
            className="mt-5 flex flex-wrap items-center justify-end gap-2.5 border-t border-dashed pt-4"
            style={{ borderColor: 'var(--plaque-border)' }}
          >
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border px-4 py-2 text-xs font-medium transition-opacity hover:opacity-80 sm:text-sm"
              style={{
                borderColor: 'var(--plaque-border)',
                color: 'var(--plaque-text)',
              }}
            >
              Kembali ke Rak
            </button>
            <button
              type="button"
              onClick={() => onRead(book)}
              className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-white shadow-sm transition-transform hover:-translate-y-0.5 sm:text-sm"
              style={{
                backgroundColor: 'var(--cabinet-frame)',
              }}
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>{status.hasStarted ? 'Lanjutkan Membaca' : 'Mulai Membaca'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
