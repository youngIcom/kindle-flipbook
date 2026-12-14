import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type RefObject,
  type TouchEvent,
} from 'react';
import HTMLFlipBook from 'react-pageflip';
import { Loader2, RefreshCw } from 'lucide-react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { usePdfDocument } from '../hooks/usePdfDocument';
import { useViewport } from '../hooks/useViewport';
import type { BookItem, BookmarkItem, ThemeMode } from '../types/book';
import { BookmarkDrawer } from './BookmarkDrawer';
import { ActivePageContext, PdfPageCanvas } from './PdfPageCanvas';
import { ReaderToolbar } from './ReaderToolbar';

interface PageFlipApi {
  flipNext: (corner?: 'top' | 'bottom') => void;
  flipPrev: (corner?: 'top' | 'bottom') => void;
  turnToPage: (pageIndex: number) => void;
  flip: (pageIndex: number, corner?: 'top' | 'bottom') => void;
  getCurrentPageIndex: () => number;
  getPageCount: () => number;
  getOrientation: () => 'portrait' | 'landscape';
  getRender?: () => { finishAnimation?: () => void };
  getUI?: () => { destroy?: () => void };
}

interface FlipBookHandle {
  pageFlip: () => PageFlipApi | undefined;
}

interface FlipBookStageProps {
  pdfDoc: PDFDocumentProxy;
  numPages: number;
  pageWidth: number;
  pageHeight: number;
  isMobile: boolean;
  startPage: number;
  flipBookRef: RefObject<FlipBookHandle | null>;
  onPageIndexChange: (pageIndex: number) => void;
}

function FlipBookStage({
  pdfDoc,
  numPages,
  pageWidth,
  pageHeight,
  isMobile,
  startPage,
  flipBookRef,
  onPageIndexChange,
}: FlipBookStageProps) {
  const [initialStartPage] = useState<number>(() => startPage);
  const instanceRef = useRef<PageFlipApi | undefined>(undefined);

  useEffect(() => {
    return () => {
      try {
        instanceRef.current?.getUI?.()?.destroy?.();
      } catch {
        // Ignore teardown errors if PageFlip finished mounting mid-unmount
      }
      instanceRef.current = undefined;
    };
  }, []);

  const pages = useMemo(() => {
    return Array.from({ length: numPages }, (_, index) => {
      const pageNumber = index + 1;
      return (
        <PdfPageCanvas
          key={pageNumber}
          pdfDoc={pdfDoc}
          pageNumber={pageNumber}
          width={pageWidth}
          height={pageHeight}
        />
      );
    });
  }, [pdfDoc, numPages, pageWidth, pageHeight]);

  const handleInit = useCallback(() => {
    instanceRef.current = flipBookRef.current?.pageFlip?.();
  }, [flipBookRef]);

  const handleFlip = useCallback(
    (event: { data: number }) => {
      onPageIndexChange(event.data);
    },
    [onPageIndexChange],
  );

  return (
    <div className="flex items-center justify-center">
      <HTMLFlipBook
        ref={flipBookRef}
        className="mx-auto select-none"
        style={{
          width: `${isMobile ? pageWidth : pageWidth * 2}px`,
          height: `${pageHeight}px`,
        }}
        width={pageWidth}
        height={pageHeight}
        size="fixed"
        minWidth={pageWidth}
        maxWidth={pageWidth}
        minHeight={pageHeight}
        maxHeight={pageHeight}
        drawShadow={true}
        flippingTime={500}
        usePortrait={isMobile}
        startPage={initialStartPage}
        startZIndex={0}
        autoSize={false}
        maxShadowOpacity={0.35}
        showCover={false}
        mobileScrollSupport={false}
        clickEventForward={true}
        useMouseEvents={true}
        swipeDistance={30}
        showPageCorners={true}
        disableFlipByClick={false}
        renderOnlyPageLengthChange={true}
        onInit={handleInit}
        onFlip={handleFlip}
      >
        {pages}
      </HTMLFlipBook>
    </div>
  );
}

function getHorizontalRatio(clientX: number, element: HTMLElement): number {
  const rect = element.getBoundingClientRect();
  if (rect.width <= 0) return 0.5;
  return Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
}

function isCenterTapZone(ratio: number): boolean {
  return ratio >= 0.25 && ratio <= 0.75;
}

export interface FlipbookReaderProps {
  book: BookItem;
  initialPage?: number;
  bookmarks: BookmarkItem[];
  theme: ThemeMode;
  onThemeChange: (theme: ThemeMode) => void;
  onProgressChange: (lastPage: number, totalPages: number) => void;
  onToggleBookmark: (page: number, totalPages: number) => void;
  onRemoveBookmark: (page: number) => void;
  onBack: () => void;
}

/**
 * Full-viewport Kindle-style PDF flipbook reader with themes, auto-resume, and bookmark management.
 */
export function FlipbookReader({
  book,
  initialPage = 1,
  bookmarks,
  theme,
  onThemeChange,
  onProgressChange,
  onToggleBookmark,
  onRemoveBookmark,
  onBack,
}: FlipbookReaderProps) {
  const { pdfDoc, numPages, pageAspectRatio, loading, error, retry } =
    usePdfDocument(book.pdfUrl);
  const { isMobile, pageWidth, pageHeight } = useViewport(pageAspectRatio);

  const [currentPage, setCurrentPage] = useState<number>(() =>
    Math.max(1, initialPage),
  );
  const [toolbarVisible, setToolbarVisible] = useState<boolean>(true);
  const [bookmarkDrawerOpen, setBookmarkDrawerOpen] = useState<boolean>(false);

  const flipBookRef = useRef<FlipBookHandle | null>(null);
  const pendingTargetPageRef = useRef<number | null>(
    initialPage > 1 ? initialPage : null,
  );
  const pointerDownRef = useRef<{
    x: number;
    y: number;
    inCenter: boolean;
  } | null>(null);

  useEffect(() => {
    if (numPages > 0) {
      const safePage = Math.max(1, Math.min(numPages, currentPage));
      if (safePage !== currentPage) {
        setCurrentPage(safePage);
        return;
      }
      onProgressChange(safePage, numPages);
    }
  }, [currentPage, numPages, onProgressChange]);

  const handlePageIndexChange = useCallback(
    (pageIndex: number) => {
      const spreadStartPage = Math.max(
        1,
        Math.min(numPages || 1, pageIndex + 1),
      );
      const pending = pendingTargetPageRef.current;
      if (pending !== null) {
        pendingTargetPageRef.current = null;
        const matchesSpread =
          pending === spreadStartPage ||
          (!isMobile && pending === spreadStartPage + 1);
        if (matchesSpread) {
          setCurrentPage(pending);
          return;
        }
      }
      setCurrentPage(spreadStartPage);
    },
    [numPages, isMobile],
  );

  const handlePageSelect = useCallback(
    (targetPage: number) => {
      if (numPages < 1) return;
      const clamped = Math.max(1, Math.min(numPages, Math.round(targetPage)));
      const api = flipBookRef.current?.pageFlip?.();
      if (!api) {
        setCurrentPage(clamped);
        return;
      }

      pendingTargetPageRef.current = clamped;
      api.getRender?.()?.finishAnimation?.();
      api.turnToPage(clamped - 1);
      setCurrentPage(clamped);
    },
    [numPages],
  );

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (bookmarkDrawerOpen) {
          setBookmarkDrawerOpen(false);
        } else {
          setToolbarVisible((prev) => !prev);
        }
        return;
      }

      if (bookmarkDrawerOpen) {
        return;
      }

      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        flipBookRef.current?.pageFlip?.()?.flipNext();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        flipBookRef.current?.pageFlip?.()?.flipPrev();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [bookmarkDrawerOpen]);

  const isReaderReady = !loading && !error && pdfDoc !== null && numPages > 0;

  const isCurrentPageBookmarked = useMemo(
    () => bookmarks.some((item) => item.page === currentPage),
    [bookmarks, currentPage],
  );

  const handleStageMouseDownCapture = useCallback(
    (event: MouseEvent<HTMLElement>) => {
      if (!isReaderReady) return;
      const ratio = getHorizontalRatio(event.clientX, event.currentTarget);
      const inCenter = isCenterTapZone(ratio);
      pointerDownRef.current = { x: event.clientX, y: event.clientY, inCenter };
      if (inCenter) {
        event.stopPropagation();
      }
    },
    [isReaderReady],
  );

  const handleStageTouchStartCapture = useCallback(
    (event: TouchEvent<HTMLElement>) => {
      if (!isReaderReady || event.changedTouches.length === 0) return;
      const touch = event.changedTouches[0];
      const ratio = getHorizontalRatio(touch.clientX, event.currentTarget);
      const inCenter = isCenterTapZone(ratio);
      pointerDownRef.current = { x: touch.clientX, y: touch.clientY, inCenter };
      if (inCenter) {
        event.stopPropagation();
      }
    },
    [isReaderReady],
  );

  const handleStageClickCapture = useCallback(
    (event: MouseEvent<HTMLElement>) => {
      if (!isReaderReady) return;
      const down = pointerDownRef.current;
      pointerDownRef.current = null;

      if (down) {
        const moved = Math.hypot(event.clientX - down.x, event.clientY - down.y);
        if (moved > 10) return;
      }

      const ratio = getHorizontalRatio(event.clientX, event.currentTarget);
      const inCenter = down ? down.inCenter : isCenterTapZone(ratio);

      if (inCenter) {
        event.stopPropagation();
        setToolbarVisible((prev) => !prev);
        return;
      }

      const target = event.target as HTMLElement | null;
      if (!target?.closest('.stf__parent')) {
        if (ratio < 0.25) {
          flipBookRef.current?.pageFlip?.()?.flipPrev();
        } else if (ratio > 0.75) {
          flipBookRef.current?.pageFlip?.()?.flipNext();
        }
      }
    },
    [isReaderReady],
  );

  const clampedStartPage = Math.max(
    0,
    Math.min((numPages || 1) - 1, currentPage - 1),
  );
  const layoutKey = `${isMobile ? 'portrait' : 'landscape'}-${pageWidth}x${pageHeight}`;

  return (
    <div
      data-testid="flipbook-reader"
      className="relative flex h-screen w-full flex-col overflow-hidden"
    >
      <ReaderToolbar
        title={book.title}
        currentPage={currentPage}
        totalPages={numPages}
        visible={toolbarVisible}
        theme={theme}
        onThemeChange={onThemeChange}
        onBack={onBack}
        onPageSelect={handlePageSelect}
        isCurrentPageBookmarked={isCurrentPageBookmarked}
        bookmarkCount={bookmarks.length}
        onToggleBookmark={
          numPages > 0 ? () => onToggleBookmark(currentPage, numPages) : undefined
        }
        onOpenBookmarks={() => setBookmarkDrawerOpen(true)}
      />

      <main
        data-testid="flipbook-stage"
        onMouseDownCapture={handleStageMouseDownCapture}
        onTouchStartCapture={handleStageTouchStartCapture}
        onClickCapture={handleStageClickCapture}
        className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden p-3 sm:p-6"
      >
        {loading ? (
          <div className="flex flex-col items-center gap-3 text-center">
            <Loader2 className="h-7 w-7 animate-spin opacity-70" />
            <p className="text-sm" style={{ color: 'var(--muted-text)' }}>
              Opening book...
            </p>
          </div>
        ) : error ? (
          <div
            data-testid="pdf-error-state"
            className="mx-auto max-w-md rounded-2xl border p-6 text-center shadow-sm"
            style={{
              backgroundColor: 'var(--surface-bg)',
              borderColor: 'var(--border-color)',
            }}
          >
            <p className="font-book-serif text-lg font-semibold">
              Unable to open book
            </p>
            <p className="mt-2 text-sm" style={{ color: 'var(--muted-text)' }}>
              {error}
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={retry}
                className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-opacity hover:opacity-80"
                style={{
                  backgroundColor: 'var(--surface-muted)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Retry
              </button>
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-opacity hover:opacity-80"
                style={{
                  backgroundColor: 'var(--surface-bg)',
                  borderColor: 'var(--border-color)',
                }}
              >
                Back to Library
              </button>
            </div>
          </div>
        ) : pdfDoc && numPages > 0 ? (
          <ActivePageContext.Provider value={currentPage}>
            <FlipBookStage
              key={layoutKey}
              pdfDoc={pdfDoc}
              numPages={numPages}
              pageWidth={pageWidth}
              pageHeight={pageHeight}
              isMobile={isMobile}
              startPage={clampedStartPage}
              flipBookRef={flipBookRef}
              onPageIndexChange={handlePageIndexChange}
            />
          </ActivePageContext.Provider>
        ) : null}
      </main>

      <BookmarkDrawer
        open={bookmarkDrawerOpen}
        bookmarks={bookmarks}
        currentPage={currentPage}
        onClose={() => setBookmarkDrawerOpen(false)}
        onSelectPage={(page) => {
          handlePageSelect(page);
          setBookmarkDrawerOpen(false);
        }}
        onDeleteBookmark={onRemoveBookmark}
      />
    </div>
  );
}
