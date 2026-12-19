export type ThemeMode = 'light' | 'sepia' | 'dark';

export interface BookItem {
  id: string;
  title: string;
  author: string;
  coverUrl: string;
  pdfUrl: string;
  description: string;
  category?: string;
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
