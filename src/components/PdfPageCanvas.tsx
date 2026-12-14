import { createContext, forwardRef, useContext, useEffect, useRef } from 'react';
import { RenderingCancelledException } from 'pdfjs-dist';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';

export const ActivePageContext = createContext<number>(1);

export interface PdfPageCanvasProps {
  pdfDoc: PDFDocumentProxy;
  pageNumber: number; // 1-indexed
  width: number;
  height: number;
  currentPage?: number;
}

/**
 * Renders a single PDF page inside a windowed canvas (+/-3 pages) or a matched-size placeholder.
 */
export const PdfPageCanvas = forwardRef<HTMLDivElement, PdfPageCanvasProps>(
  function PdfPageCanvas({ pdfDoc, pageNumber, width, height, currentPage }, ref) {
    const contextPage = useContext(ActivePageContext);
    const activePage = currentPage ?? contextPage;
    const isWithinWindow = Math.abs(pageNumber - activePage) <= 3;

    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const renderTaskRef = useRef<RenderTask | null>(null);

    useEffect(() => {
      if (!isWithinWindow) {
        if (renderTaskRef.current) {
          renderTaskRef.current.cancel();
          renderTaskRef.current = null;
        }
        return;
      }

      let cancelled = false;
      let activeTask: RenderTask | null = null;

      async function renderPage() {
        try {
          const page = await pdfDoc.getPage(pageNumber);
          if (cancelled || !canvasRef.current) return;

          const baseViewport = page.getViewport({ scale: 1 });
          const scale = Math.min(
            width / baseViewport.width,
            height / baseViewport.height,
          );
          const viewport = page.getViewport({ scale });
          const outputScale = Math.min(window.devicePixelRatio || 1, 2);

          const cssWidth = Math.round(viewport.width);
          const cssHeight = Math.round(viewport.height);

          const canvas = canvasRef.current;
          canvas.width = Math.floor(viewport.width * outputScale);
          canvas.height = Math.floor(viewport.height * outputScale);
          canvas.style.position = 'relative';
          canvas.style.width = `${cssWidth}px`;
          canvas.style.height = `${cssHeight}px`;

          const transform =
            outputScale !== 1
              ? [outputScale, 0, 0, outputScale, 0, 0]
              : undefined;

          if (renderTaskRef.current) {
            renderTaskRef.current.cancel();
            renderTaskRef.current = null;
          }

          activeTask = page.render({
            canvas,
            viewport,
            transform,
          });
          renderTaskRef.current = activeTask;

          await activeTask.promise;
        } catch (err) {
          if (
            err instanceof RenderingCancelledException ||
            (err instanceof Error && err.name === 'RenderingCancelledException')
          ) {
            return;
          }
          if (!cancelled) {
            console.error(`Error rendering page ${pageNumber}:`, err);
          }
        } finally {
          if (activeTask && renderTaskRef.current === activeTask) {
            renderTaskRef.current = null;
          }
        }
      }

      void renderPage();

      return () => {
        cancelled = true;
        if (renderTaskRef.current) {
          renderTaskRef.current.cancel();
          renderTaskRef.current = null;
        }
      };
    }, [isWithinWindow, pdfDoc, pageNumber, width, height]);

    return (
      <div
        ref={ref}
        data-page-number={pageNumber}
        style={{
          width: `${width}px`,
          height: `${height}px`,
          backgroundColor: 'var(--paper-placeholder-bg)',
        }}
        className="select-none overflow-hidden shadow-sm"
      >
        {isWithinWindow ? (
          <div
            data-testid="pdf-canvas-wrapper"
            className="pdf-canvas-wrapper relative flex h-full w-full items-center justify-center bg-white"
            style={{ width: `${width}px`, height: `${height}px` }}
          >
            <canvas
              ref={canvasRef}
              className="block"
              style={{
                position: 'relative',
                width: `${width}px`,
                height: `${height}px`,
              }}
            />
          </div>
        ) : (
          <div
            data-testid="pdf-page-placeholder"
            style={{
              width: `${width}px`,
              height: `${height}px`,
              backgroundColor: 'var(--paper-placeholder-bg)',
            }}
          />
        )}
      </div>
    );
  },
);

PdfPageCanvas.displayName = 'PdfPageCanvas';
