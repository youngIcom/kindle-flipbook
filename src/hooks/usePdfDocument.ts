import { useCallback, useEffect, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import type { PDFDocumentProxy } from 'pdfjs-dist';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

export const DEFAULT_PAGE_ASPECT_RATIO = 420 / 595;

export interface UsePdfDocumentResult {
  pdfDoc: PDFDocumentProxy | null;
  numPages: number;
  pageAspectRatio: number;
  loading: boolean;
  error: string | null;
  retry: () => void;
}

/**
 * Loads a PDF document with HTTP Range streaming enabled and extracts page count and aspect ratio.
 */
export function usePdfDocument(pdfUrl: string): UsePdfDocumentResult {
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [pageAspectRatio, setPageAspectRatio] = useState<number>(
    DEFAULT_PAGE_ASPECT_RATIO,
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState<number>(0);

  const retry = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setPdfDoc(null);
    setNumPages(0);

    const pdfjsBaseUrl = `${window.location.origin}/pdfjs`;
    const loadingTask = pdfjsLib.getDocument({
      url: pdfUrl,
      disableAutoFetch: true,
      disableStream: false,
      wasmUrl: `${pdfjsBaseUrl}/wasm/`,
      cMapUrl: `${pdfjsBaseUrl}/cmaps/`,
      cMapPacked: true,
      standardFontDataUrl: `${pdfjsBaseUrl}/standard_fonts/`,
      iccUrl: `${pdfjsBaseUrl}/iccs/`,
    });

    async function loadDocument() {
      try {
        const doc = await loadingTask.promise;
        if (cancelled) return;

        const samplePage = await doc.getPage(doc.numPages >= 2 ? 2 : 1);
        if (cancelled) return;

        const vp = samplePage.getViewport({ scale: 1 });
        const ratio =
          vp.height > 0 ? vp.width / vp.height : DEFAULT_PAGE_ASPECT_RATIO;

        setPageAspectRatio(ratio);
        setNumPages(doc.numPages);
        setPdfDoc(doc);
        setError(null);
        setLoading(false);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to load PDF document.',
          );
          setLoading(false);
        }
      }
    }

    void loadDocument();

    return () => {
      cancelled = true;
      void loadingTask.destroy();
    };
  }, [pdfUrl, reloadTick]);

  return {
    pdfDoc,
    numPages,
    pageAspectRatio,
    loading,
    error,
    retry,
  };
}
