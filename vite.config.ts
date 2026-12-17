import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cloudflare } from '@cloudflare/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const PDFJS_ASSET_DIRS = ['wasm', 'cmaps', 'standard_fonts', 'iccs'] as const;

const MIME_TYPES: Record<string, string> = {
  '.wasm': 'application/wasm',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.ttf': 'font/ttf',
  '.pfb': 'application/octet-stream',
  '.bcmap': 'application/octet-stream',
  '.icc': 'application/vnd.iccprofile',
  '.pdf': 'application/pdf',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

function serveLocalBookAsset(
  reqUrlPath: string,
  method: string,
  rangeHeader: string | undefined,
  localBooksRoot: string,
  res: import('node:http').ServerResponse,
): boolean {
  const relPath = decodeURIComponent(reqUrlPath.slice('/r2/'.length));
  if (
    !relPath ||
    relPath.includes('..') ||
    (!relPath.startsWith('books/') && !relPath.startsWith('covers/'))
  ) {
    return false;
  }

  const resolvedPath = path.resolve(localBooksRoot, relPath);
  if (
    !resolvedPath.startsWith(localBooksRoot + path.sep) ||
    !fs.existsSync(resolvedPath) ||
    !fs.statSync(resolvedPath).isFile()
  ) {
    return false;
  }

  const size = fs.statSync(resolvedPath).size;
  const ext = path.extname(resolvedPath).toLowerCase();
  res.setHeader('Content-Type', MIME_TYPES[ext] ?? 'application/octet-stream');
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Cache-Control', 'public, max-age=3600, no-transform');

  if (method === 'HEAD') {
    res.statusCode = 200;
    res.setHeader('Content-Length', String(size));
    res.end();
    return true;
  }

  if (rangeHeader && rangeHeader.startsWith('bytes=')) {
    const match = /^bytes=(\d+)-(\d*)$/.exec(rangeHeader.trim());
    if (match) {
      const start = Number(match[1]);
      const end = match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
      if (start >= 0 && start < size && end >= start) {
        res.statusCode = 206;
        res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`);
        res.setHeader('Content-Length', String(end - start + 1));
        fs.createReadStream(resolvedPath, { start, end }).pipe(res);
        return true;
      }
    }
  }

  res.statusCode = 200;
  res.setHeader('Content-Length', String(size));
  fs.createReadStream(resolvedPath).pipe(res);
  return true;
}

/**
 * Serves pdfjs-dist runtime assets and local_books /r2/* streams in dev,
 * and copies pdfjs-dist runtime assets into dist/ during production builds.
 */
function pdfjsAssetsPlugin(): Plugin {
  const rootDir = path.dirname(fileURLToPath(import.meta.url));
  const pdfjsRoot = path.resolve(rootDir, 'node_modules/pdfjs-dist');
  const localBooksRoot = path.resolve(rootDir, 'local_books');

  return {
    name: 'pdfjs-runtime-assets',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const rawUrl = req.url?.split('?')[0] ?? '';

        if (rawUrl.startsWith('/r2/')) {
          const handled = serveLocalBookAsset(
            rawUrl,
            req.method ?? 'GET',
            req.headers.range,
            localBooksRoot,
            res,
          );
          if (handled) return;
        }

        if (!rawUrl.startsWith('/pdfjs/')) {
          next();
          return;
        }

        const relative = rawUrl.slice('/pdfjs/'.length);
        const slashIndex = relative.indexOf('/');
        if (slashIndex <= 0) {
          next();
          return;
        }

        const subDir = relative.slice(0, slashIndex);
        const assetRelPath = decodeURIComponent(relative.slice(slashIndex + 1));
        if (
          !PDFJS_ASSET_DIRS.includes(
            subDir as (typeof PDFJS_ASSET_DIRS)[number],
          )
        ) {
          next();
          return;
        }

        const baseDir = path.resolve(pdfjsRoot, subDir);
        const resolvedPath = path.resolve(baseDir, assetRelPath);
        if (
          !resolvedPath.startsWith(baseDir + path.sep) ||
          !fs.existsSync(resolvedPath) ||
          !fs.statSync(resolvedPath).isFile()
        ) {
          next();
          return;
        }

        const ext = path.extname(resolvedPath).toLowerCase();
        res.setHeader(
          'Content-Type',
          MIME_TYPES[ext] ?? 'application/octet-stream',
        );
        res.setHeader('Cache-Control', 'public, max-age=3600');
        fs.createReadStream(resolvedPath).pipe(res);
      });
    },
    writeBundle(options) {
      const outDir = options.dir
        ? path.resolve(options.dir)
        : path.resolve(rootDir, 'dist');
      if (!fs.existsSync(path.join(outDir, 'index.html'))) {
        return;
      }

      for (const subDir of PDFJS_ASSET_DIRS) {
        const src = path.join(pdfjsRoot, subDir);
        const dest = path.join(outDir, 'pdfjs', subDir);
        if (fs.existsSync(src)) {
          fs.cpSync(src, dest, { recursive: true });
        }
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), pdfjsAssetsPlugin(), cloudflare()],
});
