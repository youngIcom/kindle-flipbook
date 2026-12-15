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
};

/**
 * Serves pdfjs-dist runtime assets (WASM decoders, CMaps, fonts, ICC profiles) in dev
 * and copies them into dist/pdfjs/ during production builds.
 */
function pdfjsAssetsPlugin(): Plugin {
  const rootDir = path.dirname(fileURLToPath(import.meta.url));
  const pdfjsRoot = path.resolve(rootDir, 'node_modules/pdfjs-dist');

  return {
    name: 'pdfjs-runtime-assets',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const rawUrl = req.url?.split('?')[0] ?? '';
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
