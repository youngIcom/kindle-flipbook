# Project Specification: Open-Source Kindle-Style PDF Flipbook Reader

## 1. Project Overview & Goals

* **Objective:** Build a public, open-source, zero-authentication web application for reading PDF books with a realistic flipbook animation and a distraction-free, Kindle-inspired interface.

* **Target Audience:** General public (desktop and mobile web browsers).

* **MVP Scope (Strictly Enforced):**

  1. Library bookshelf view reading from a static catalog (`public/catalog.json`).

  2. **Bring Your Own Book (Local PDF):** Open any local `.pdf` file directly from the user's device (via file picker or drag-and-drop) with zero server upload.

  3. Responsive PDF flipbook reader (2-page spread on desktop, 1-page portrait on mobile).

  4. Kindle-style reading themes: **Light**, **Sepia**, and **Dark**.

  5. Automatic saving of the last read page per book (for both catalog books and local PDFs).

  6. Bookmarking system (add, view, jump to page, delete).

* **Out of Scope for MVP:** User accounts/authentication, backend servers/databases, server-side file uploads or cloud sync, text highlighting/annotations, full-text search inside PDF.

## 2. Tech Stack & Dependencies

* **Framework:** Vite + React 18/19 + TypeScript (Strict Mode)

* **Styling:** Tailwind CSS

* **Core Libraries:**

  * `pdfjs-dist` — Client-side PDF parsing and canvas rendering.

  * `react-pageflip` — Realistic page-flip animations and responsive spread layout.

  * `lucide-react` — Clean, minimalist icons for the Kindle-like UI.

* **Deployment Target:** Cloudflare Pages (static site hosting).

## 3. Storage & Data Architecture

1. **Book Catalog Metadata:** Stored in `public/catalog.json` inside the GitHub repository.

2. **Public Book PDFs & Covers:** Hosted externally on **Cloudflare R2** (public bucket URL with CORS and HTTP Range Requests enabled) **and/or** direct CORS-friendly URLs from legal *Public Domain* / *Open Access* repositories (e.g., Wikimedia Commons, OpenStax, DOAB/OAPEN).

3. **Local User PDFs (Zero Storage Cost):** Loaded strictly client-side in memory using `URL.createObjectURL(file)`. Files are **never uploaded** to any server.

4. **User Reading State:** Stored purely client-side in browser `localStorage` (no cookies, no backend). Local PDFs use a deterministic ID (`local:${file.name}:${file.size}`) so reopening the same file restores `lastPage` and `bookmarks`.

## 4. Critical Technical Constraints (AI Agent Rules)

> **WARNING:** Violating any of the rules below will cause runtime crashes, blank canvases, or severe memory leaks. Follow them strictly.

1. **PDF.js Worker Configuration in Vite:**

   * Do NOT rely on external CDNs for the PDF.js worker.

   * Configure the worker locally using Vite's asset URL resolution:

     ```ts
     import * as pdfjsLib from 'pdfjs-dist';
     pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
       'pdfjs-dist/build/pdf.worker.min.mjs',
       import.meta.url
     ).toString();
     ```

2. **Cloudflare R2 & Remote Streaming (HTTP Range Requests):**

   * For remote `http(s):` URLs, load PDFs with streaming enabled so large PDFs open quickly without downloading the entire file upfront:

     ```ts
     const isRemote = /^https?:\/\//i.test(pdfUrl);
     const loadingTask = pdfjsLib.getDocument(
       isRemote
         ? { url: pdfUrl, disableAutoFetch: true, disableStream: false }
         : { url: pdfUrl }
     );
     ```

3. **Local PDF Memory Management (`blob:` URLs):**

   * Validate selected/dropped files before opening (`file.type === 'application/pdf'` or `.pdf` filename extension); show a clear inline error message for unsupported files.

   * Create the object URL via `URL.createObjectURL(file)` and **MUST** call `URL.revokeObjectURL(objectUrl)` when closing the reader or replacing the local file to prevent browser memory leaks.

4. **`react-pageflip` `forwardRef` Requirement:**

   * Every direct child component passed inside `<HTMLFlipBook>` **MUST** be wrapped in `React.forwardRef<HTMLDivElement, Props>` and attach the forwarded `ref` to its root `<div>`.

   * Never pass fragments (`<>...</>`) or plain functional components without `forwardRef` as direct children of `<HTMLFlipBook>`.

5. **Windowed Canvas Rendering (Memory Safety):**

   * Never render `<canvas>` elements for all pages of a PDF simultaneously.

   * Only mount and render `<canvas>` for pages within the active window: `Math.abs(pageNumber - currentPage) <= 3`.

   * Pages outside this window **MUST** render a lightweight placeholder `<div>` with the exact same `width` and `height` dimensions as the rendered pages to prevent layout shifts or flip animation glitches.

   * Respect `window.devicePixelRatio` (capped at `2`) for crisp text rendering on Retina/HiDPI screens.

6. **Render Task Cleanup:**

   * Track the active `page.render(...)` task in a ref inside `PdfPageCanvas`.

   * Always call `renderTask.cancel()` in the `useEffect` cleanup function when unmounting or re-rendering.

   * Explicitly catch and ignore `RenderingCancelledException` so it does not pollute the console.

7. **Responsive Breakpoint Behavior:**

   * **Desktop (`viewport width >= 768px`):** 2-page spread mode (`usePortrait={false}`).

   * **Mobile (`viewport width < 768px`):** 1-page mode (`usePortrait={true}`).

   * Calculate page `width` and `height` dynamically from the PDF's first page aspect ratio fitted inside the available viewport container (with subtle padding on desktop).

   * When crossing the `768px` breakpoint, cleanly remount `<HTMLFlipBook>` (e.g., via a `key` prop tied to layout mode) while preserving `startPage={currentPage - 1}`.

## 5. Data Contracts

### 5.1. Static Catalog (`public/catalog.json`)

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

*Note for Phase 1–3 Development:* Include at least 1–2 working CORS-enabled public domain sample PDF URLs (e.g., from Wikimedia Commons `upload.wikimedia.org` or a local sample PDF in `public/samples/`) so the app can be tested immediately before R2 URLs are populated.

### 5.2. TypeScript Interfaces & LocalStorage Schema (`kindle_flipbook_v1`)

```ts
export type ThemeMode = 'light' | 'sepia' | 'dark';

export interface BookItem {
  id: string; // Catalog ID or deterministic local ID: `local:${file.name}:${file.size}`
  title: string;
  author: string;
  coverUrl?: string;
  pdfUrl: string; // Remote R2/Public Domain URL or local `blob:` URL
  description?: string;
  isLocal?: boolean;
}

export interface BookmarkItem {
  page: number; // 1-indexed
  createdAt: number; // Unix timestamp in ms
}

export interface BookProgress {
  lastPage: number; // 1-indexed
  totalPages?: number;
  bookmarks: BookmarkItem[];
}

export interface ReaderStore {
  theme: ThemeMode;
  books: Record<string, BookProgress>;
}
```

## 6. UI/UX Specifications (Kindle-Inspired)

### 6.1. Library View (`/`)

* Minimalist, calm typography (serif for book titles, clean sans-serif for metadata/UI).

* Subtle header containing:

  * App title

  * **"Open Local PDF"** button (`<input type="file" accept="application/pdf,.pdf" />`) with subtle privacy hint (*"Opens locally in your browser — never uploaded"*)

  * Quick theme switcher (**Light** / **Sepia** / **Dark**) so the library also respects the user's preferred reading theme.

* **Drag-and-Drop Support:** Dragging a `.pdf` file anywhere onto the Library View displays a clean, subtle drop overlay; dropping the file immediately launches it in the Reader View.

* Responsive grid of catalog book cards:

  * Book cover with subtle drop shadow and fallback placeholder if `coverUrl` is missing or fails to load.

  * Title & author.

  * Reading progress indicator at the bottom of the card (e.g., thin progress bar + `"Page 14 of 120"` or `"Unread"`).

* Clicking a book card opens the Reader View.

### 6.2. Reader View

* **Full-Viewport Distraction-Free Layout:** No persistent sidebars or heavy chrome.

* **Tap-to-Toggle Chrome (Kindle Behavior):**

  * Clicking/tapping the center ~50% horizontal zone of the reader toggles the visibility of the Top Header and Bottom Footer with a smooth fade transition.

  * **Top Header (Auto-hide):**

    * Back to Library button (also revokes `blob:` URL if `book.isLocal` is true)

    * Book Title (truncated cleanly; for local files, display filename without `.pdf` extension)

    * Theme Switcher (`Light` | `Sepia` | `Dark`)

    * Bookmark Toggle button for the current page (filled icon when bookmarked, outline when not)

    * Bookmark Drawer button (opens slide-over list of saved bookmarks)

  * **Bottom Footer (Auto-hide):**

    * Interactive range slider (page scrubber) to jump quickly to any page

    * Page counter text (`Page X of Y` + percentage read)

* **Navigation Controls:**

  * Drag page corners or click left/right edges to flip pages.

  * Keyboard shortcuts: `ArrowLeft` (previous page), `ArrowRight` (next page), `Escape` (close bookmark drawer or toggle toolbar).

* **Loading & Error States:**

  * Show a clean, centered loading indicator while the PDF document initializes.

  * Show a friendly error state with a "Retry" button (and "Back to Library" button) if the PDF fails to load (e.g., network/CORS issue or corrupted file).

### 6.3. Kindle Reading Themes (Canvas Filter Rules)

Apply the CSS `filter` **ONLY** to the PDF canvas wrapper element—**NEVER** to the toolbar, icons, or drawers.

| Theme | Page/App Background | UI Text Color | PDF Canvas Wrapper CSS Filter |
| :--- | :--- | :--- | :--- |
| **Light** | `#FAFAFA` | `#1A1A1A` | `none` |
| **Sepia** | `#F4ECD8` | `#3B2F2F` | `sepia(0.32) contrast(0.95) brightness(0.97)` |
| **Dark** | `#121212` | `#E5E5E5` | `invert(0.88) hue-rotate(180deg)` |

### 6.4. Bookmark Drawer

* Slide-over panel from the right side.

* Lists all bookmarked pages for the current book, sorted by page number ascending.

* Each item shows the page number (e.g., `Page 24`) and relative/formatted date added.

* Clicking an item immediately jumps the flipbook to that page and closes the drawer.

* Includes a delete (trash) button per bookmark and an empty state message when no bookmarks exist.

## 7. Recommended Folder Structure

```text
kindle-flipbook/
├── public/
│   └── catalog.json            # Book metadata list
├── src/
│   ├── types/
│   │   └── book.ts             # TypeScript interfaces
│   ├── hooks/
│   │   ├── usePdfDocument.ts   # PDF.js loader (remote streaming & local blob)
│   │   ├── useReaderStore.ts   # localStorage sync (theme, progress, bookmarks)
│   │   └── useViewport.ts      # Responsive breakpoint & container sizing
│   ├── components/
│   │   ├── LibraryGrid.tsx     # Bookshelf view + drag-and-drop PDF handler
│   │   ├── OpenLocalPdfButton.tsx # File picker button for local PDFs
│   │   ├── BookCard.tsx        # Individual book card with progress bar
│   │   ├── FlipbookReader.tsx  # Wrapper around react-pageflip + keyboard nav
│   │   ├── PdfPageCanvas.tsx   # forwardRef single page renderer (windowed)
│   │   ├── ReaderToolbar.tsx   # Tap-to-toggle header & footer scrubber
│   │   └── BookmarkDrawer.tsx  # Slide-over bookmark manager
│   ├── App.tsx                 # View switching (Library <-> Reader) + blob cleanup
│   ├── main.tsx
│   └── index.css               # Tailwind & theme utility styles
├── SPEC.md                     # This specification
├── README.md                   # Open-source docs + R2 CORS & Public Domain guide
├── LICENSE                     # MIT License
└── package.json
```

## 8. Hosting & Zero-Storage Book Sources Reference (For `README.md`)

Document both options in `README.md` so open-source contributors can host their own library for free:

### 8.1. Cloudflare R2 Setup (For Self-Hosted PDFs)

1. Create a Cloudflare R2 bucket and enable the **Public Development URL** (or attach a custom domain).

2. Add the following **CORS Policy** in R2 Bucket Settings:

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

3. Upload PDFs and cover images to the bucket, then add their public URLs to `public/catalog.json`.

### 8.2. Zero-Storage Legal Public Domain & Open Access Sources

To keep storage usage at **0 bytes**, contributors can point `pdfUrl` in `public/catalog.json` directly to CORS-compatible legal repositories:

* **Wikimedia Commons (`upload.wikimedia.org`):** Public domain books; natively supports CORS (`*`) and HTTP Range Requests.
* **OpenStax / DOAB / OAPEN / arXiv:** Free Creative Commons textbooks and academic publications (verify CORS headers before adding).

## 9. Phased Execution Plan & Verification Gates

Execute strictly one phase at a time. Complete all verification checks before moving to the next phase.

### Phase 1: Scaffolding, Library View & Local PDF Picker

* **Tasks:**

  1. Initialize Vite + React + TypeScript + Tailwind CSS project.

  2. Install `pdfjs-dist`, `react-pageflip`, and `lucide-react`.

  3. Create `src/types/book.ts` and `public/catalog.json` (with 2–3 sample entries including a working CORS-friendly public sample PDF for testing).

  4. Build `LibraryGrid.tsx`, `BookCard.tsx`, and `OpenLocalPdfButton.tsx` (including drag-and-drop `.pdf` handling and file type validation).

* **Verification Gate:**

  * `npm run dev` starts cleanly with 0 TypeScript errors and 0 console errors.

  * Library renders book cards cleanly on both desktop and mobile viewports.

  * Clicking a catalog book OR selecting/dropping a local `.pdf` transitions to a placeholder Reader View and back cleanly.

### Phase 2: Core PDF.js & Windowed Flipbook Engine

* **Tasks:**

  1. Implement `usePdfDocument.ts` with local Vite worker config, remote streaming (`disableAutoFetch: true` for `http(s):` URLs), and local `blob:` URL support.

  2. Ensure `URL.revokeObjectURL` is triggered in `App.tsx` when closing a local PDF book.

  3. Implement `useViewport.ts` to detect desktop (`>= 768px`) vs mobile (`< 768px`) and compute optimal page dimensions.

  4. Implement `PdfPageCanvas.tsx` using `React.forwardRef`, windowed canvas rendering (`Math.abs(page - currentPage) <= 3`), placeholder sizing, and render task cancellation.

  5. Implement `FlipbookReader.tsx` integrating `react-pageflip`, click/drag navigation, and `ArrowLeft`/`ArrowRight` keyboard controls.

* **Verification Gate:**

  * Desktop viewport (`1280x800`): renders crisp 2-page spread for both remote catalog PDFs and local PDFs; flipping via click, drag, and keyboard works smoothly.

  * Mobile viewport (`390x844`): renders crisp 1-page portrait mode without horizontal overflow.

  * Inspect DOM: confirm only ~5–7 `<canvas>` elements exist at any time while other pages are lightweight placeholders.

  * 0 uncaught `RenderingCancelledException` or ref errors in console.

### Phase 3: Kindle UX, Themes & Auto-Hide Controls

* **Tasks:**

  1. Build `ReaderToolbar.tsx` with top header and bottom page slider scrubber.

  2. Implement center-tap toggle to show/hide the toolbar smoothly without interfering with edge-click page flipping.

  3. Implement **Light**, **Sepia**, and **Dark** themes with the exact CSS filters applied only to the PDF canvas wrapper.

  4. Connect the bottom range slider to jump directly to any page in `<HTMLFlipBook>`.

* **Verification Gate:**

  * Switching between Light, Sepia, and Dark immediately updates background and PDF paper colors while keeping toolbar icons readable.

  * Tapping the center toggles chrome; dragging the slider jumps smoothly to the target page.

### Phase 4: Persistence, Bookmarks & Open-Source Polish

* **Tasks:**

  1. Implement `useReaderStore.ts` syncing `theme`, `lastPage`, `totalPages`, and `bookmarks` to `localStorage` (`kindle_flipbook_v1`).

  2. Wire auto-resume so reopening a catalog book OR reopening the same local PDF file (`local:${file.name}:${file.size}`) starts at `lastPage`.

  3. Display reading progress bars on `BookCard.tsx` in the Library View.

  4. Build `BookmarkDrawer.tsx` and wire add/remove/jump-to-page bookmark actions.

  5. Write `README.md` (features, local dev, how to add books to `catalog.json`, Cloudflare R2 CORS setup, and zero-storage Public Domain sources) and add MIT `LICENSE`.

* **Verification Gate:**

  * Navigate to page 5, switch to Sepia theme, add a bookmark, then refresh the browser: theme remains Sepia, Library card shows progress, reopening the book resumes at page 5, and the bookmark drawer lists page 5.

  * Open a local PDF, jump to page 4, add a bookmark, return to Library, and open the same local PDF again: resumes at page 4 with the bookmark intact.

  * Run `npm run build` and verify the production build succeeds with 0 errors.