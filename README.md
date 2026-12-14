# Kindle Flipbook Reader

An open-source, zero-authentication PDF flipbook reader built with **Vite**, **React**, **TypeScript**, **Tailwind CSS**, **PDF.js**, and **`react-pageflip`**. Designed for calm, distraction-free reading on desktop and mobile browsers, with static catalog hosting and external PDF streaming via Cloudflare R2.

## Features

- **Library Bookshelf View:** Responsive grid reading metadata from static `public/catalog.json`, with fallback typographic covers and per-book reading progress bars.
- **Realistic Flipbook Engine:**
  - 2-page spread on desktop (`>= 768px`) and 1-page portrait mode on mobile (`< 768px`), cleanly adapting on resize while preserving your current page.
  - Drag page corners, click page edges, use `ArrowLeft` / `ArrowRight`, or jump directly with the bottom range scrubber.
- **Memory-Safe Windowed Rendering:** Only mounts `<canvas>` elements for pages within `±3` of the active page, rendering lightweight matched-size placeholders elsewhere and cancelling stale `pdfjs-dist` render tasks automatically.
- **HTTP Range Streaming:** Uses PDF.js streaming (`disableAutoFetch: true`, `disableStream: false`) with a bundled local Vite worker so large PDFs open quickly page-by-page.
- **Kindle-Inspired UX & Themes:**
  - **Light**, **Sepia**, and **Dark** modes with CSS filters isolated strictly to the PDF canvas wrapper so UI chrome remains crisp.
  - Tap the center 50% of the reader (or press `Escape`) to toggle the floating top header and bottom scrubber.
- **Client-Side Persistence (`localStorage`):** Automatically saves active theme, last read page per book, and bookmarks (`kindle_flipbook_v1`).

## Tech Stack

- Vite + React 19 + TypeScript (Strict Mode)
- Tailwind CSS v4
- `pdfjs-dist` (with Vite local worker URL resolution)
- `react-pageflip`
- `lucide-react`

## Local Development

```bash
npm install
npm run dev
```

Additional commands:

```bash
npm run typecheck   # Run TypeScript checks (tsc -b)
npm run build       # Typecheck and build production bundle to dist/
npm run preview     # Preview production build locally
```

## Adding Books to `public/catalog.json`

Edit `public/catalog.json` to list your books:

```json
[
  {
    "id": "book-01",
    "title": "Sample Public Domain Book",
    "author": "Author Name",
    "coverUrl": "https://pub-xxxx.r2.dev/covers/book-01.jpg",
    "pdfUrl": "https://pub-xxxx.r2.dev/books/book-01.pdf",
    "description": "A short one-sentence summary of the book."
  }
]
```

## Hosting PDFs & Covers on Cloudflare R2

Because PDF.js fetches PDFs incrementally using HTTP Range requests, your Cloudflare R2 bucket must allow `Range` request headers and expose range response headers via CORS:

1. Create a **Cloudflare R2** bucket and enable its **Public Development URL** (or attach a custom domain).
2. In the R2 Bucket **Settings → CORS Policy**, add:

```json
[
  {
    "AllowedOrigins": ["*"],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedHeaders": ["Range"],
    "ExposeHeaders": ["Accept-Ranges", "Content-Length", "Content-Range"],
    "MaxAgeSeconds": 3600
  }
]
```

3. Upload your PDF files and cover images to the bucket, then add their public URLs to `public/catalog.json`.

## Deploying to Cloudflare Pages

1. Connect this repository to **Cloudflare Pages**.
2. Set the build command to `npm run build` and the build output directory to `dist`.
3. Deploy — no backend, database, or environment secrets are required.

## License

MIT — see [LICENSE](./LICENSE).
