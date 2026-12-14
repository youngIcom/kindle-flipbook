import { useEffect, useMemo, useState } from 'react';
import { DEFAULT_PAGE_ASPECT_RATIO } from './usePdfDocument';

export const DESKTOP_BREAKPOINT = 768;

export interface ViewportLayout {
  viewportWidth: number;
  viewportHeight: number;
  isMobile: boolean;
  pageWidth: number;
  pageHeight: number;
}

function readWindowSize(): { width: number; height: number } {
  if (typeof window === 'undefined') {
    return { width: 1280, height: 800 };
  }
  return {
    width: window.innerWidth,
    height: window.innerHeight,
  };
}

/**
 * Tracks viewport dimensions, desktop/mobile breakpoint, and fitted single-page dimensions.
 */
export function useViewport(pageAspectRatio: number): ViewportLayout {
  const [size, setSize] = useState<{ width: number; height: number }>(
    readWindowSize,
  );

  useEffect(() => {
    let timerId: number | undefined;

    function handleResize() {
      if (timerId !== undefined) {
        window.clearTimeout(timerId);
      }
      timerId = window.setTimeout(() => {
        setSize(readWindowSize());
      }, 100);
    }

    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      if (timerId !== undefined) {
        window.clearTimeout(timerId);
      }
    };
  }, []);

  return useMemo(() => {
    const aspect =
      pageAspectRatio > 0 ? pageAspectRatio : DEFAULT_PAGE_ASPECT_RATIO;
    const isMobile = size.width < DESKTOP_BREAKPOINT;

    const horizontalPadding = isMobile ? 24 : 96;
    const verticalPadding = isMobile ? 128 : 116;

    const maxSinglePageWidth = isMobile
      ? Math.max(180, size.width - horizontalPadding)
      : Math.max(240, (size.width - horizontalPadding) / 2);
    const maxPageHeight = isMobile
      ? Math.max(240, size.height - verticalPadding)
      : Math.max(260, size.height - verticalPadding);

    let height = maxPageHeight;
    let width = height * aspect;
    if (width > maxSinglePageWidth) {
      width = maxSinglePageWidth;
      height = width / aspect;
    }

    return {
      viewportWidth: size.width,
      viewportHeight: size.height,
      isMobile,
      pageWidth: Math.max(120, Math.floor(width)),
      pageHeight: Math.max(160, Math.floor(height)),
    };
  }, [size.width, size.height, pageAspectRatio]);
}
