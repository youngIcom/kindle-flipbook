type R2RangeOption =
  | { offset: number; length?: number }
  | { offset?: number; length: number }
  | { suffix: number };

interface R2ObjectMeta {
  size: number;
  httpEtag: string;
}

interface R2ObjectBodyLike extends R2ObjectMeta {
  body: ReadableStream<Uint8Array>;
}

interface R2BucketBinding {
  head(key: string): Promise<R2ObjectMeta | null>;
  get(
    key: string,
    options?: { range?: R2RangeOption },
  ): Promise<R2ObjectBodyLike | null>;
}

interface Env {
  LIBRARY_BUCKET: R2BucketBinding;
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': '*',
  'Access-Control-Expose-Headers':
    'Accept-Ranges, Content-Length, Content-Range, ETag',
};

function getContentType(key: string): string {
  const lower = key.toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  return 'application/octet-stream';
}

type ParsedRange =
  | { kind: 'single'; offset: number; length?: number; end?: number }
  | { kind: 'suffix'; suffix: number }
  | { kind: 'invalid' };

function parseRangeHeader(headerValue: string): ParsedRange {
  const trimmed = headerValue.trim();
  if (!trimmed.startsWith('bytes=')) {
    return { kind: 'invalid' };
  }

  const spec = trimmed.slice('bytes='.length).trim();
  if (!spec || spec.includes(',')) {
    return { kind: 'invalid' };
  }

  const fullMatch = /^(\d+)-(\d+)$/.exec(spec);
  if (fullMatch) {
    const start = Number(fullMatch[1]);
    const end = Number(fullMatch[2]);
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || end < start) {
      return { kind: 'invalid' };
    }
    return { kind: 'single', offset: start, length: end - start + 1, end };
  }

  const openEndMatch = /^(\d+)-$/.exec(spec);
  if (openEndMatch) {
    const start = Number(openEndMatch[1]);
    if (!Number.isSafeInteger(start)) {
      return { kind: 'invalid' };
    }
    return { kind: 'single', offset: start };
  }

  const suffixMatch = /^-(\d+)$/.exec(spec);
  if (suffixMatch) {
    const suffix = Number(suffixMatch[1]);
    if (!Number.isSafeInteger(suffix) || suffix <= 0) {
      return { kind: 'invalid' };
    }
    return { kind: 'suffix', suffix };
  }

  return { kind: 'invalid' };
}

function buildBaseHeaders(key: string, etag: string): Headers {
  const headers = new Headers(CORS_HEADERS);
  headers.set('Accept-Ranges', 'bytes');
  headers.set('Content-Type', getContentType(key));
  headers.set('ETag', etag);
  headers.set('Cache-Control', 'public, max-age=31536000, no-transform');
  return headers;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method Not Allowed', {
        status: 405,
        headers: { ...CORS_HEADERS, Allow: 'GET, HEAD, OPTIONS' },
      });
    }

    const url = new URL(request.url);
    if (!url.pathname.startsWith('/r2/')) {
      return new Response('Not Found', { status: 404, headers: CORS_HEADERS });
    }

    let rawKey = '';
    try {
      rawKey = decodeURIComponent(url.pathname.slice('/r2/'.length));
    } catch {
      return new Response('Bad Request', { status: 400, headers: CORS_HEADERS });
    }

    if (
      !rawKey ||
      rawKey.includes('..') ||
      (!rawKey.startsWith('books/') && !rawKey.startsWith('covers/'))
    ) {
      return new Response('Not Found', { status: 404, headers: CORS_HEADERS });
    }

    if (request.method === 'HEAD') {
      const headObj = await env.LIBRARY_BUCKET.head(rawKey);
      if (!headObj) {
        return new Response('Not Found', { status: 404, headers: CORS_HEADERS });
      }
      const headers = buildBaseHeaders(rawKey, headObj.httpEtag);
      headers.set('Content-Length', String(headObj.size));
      return new Response(null, { status: 200, headers });
    }

    const rangeHeader = request.headers.get('Range');
    if (rangeHeader) {
      const parsed = parseRangeHeader(rangeHeader);
      if (parsed.kind === 'invalid') {
        return new Response('Range Not Satisfiable', {
          status: 416,
          headers: CORS_HEADERS,
        });
      }

      const r2Range: R2RangeOption =
        parsed.kind === 'suffix'
          ? { suffix: parsed.suffix }
          : parsed.length !== undefined
            ? { offset: parsed.offset, length: parsed.length }
            : { offset: parsed.offset };

      const obj = await env.LIBRARY_BUCKET.get(rawKey, { range: r2Range });
      if (!obj) {
        return new Response('Not Found', { status: 404, headers: CORS_HEADERS });
      }

      const size = obj.size;
      if (size <= 0) {
        const headers = new Headers(CORS_HEADERS);
        headers.set('Content-Range', 'bytes */0');
        return new Response('Range Not Satisfiable', { status: 416, headers });
      }

      let actualStart: number;
      let actualEnd: number;
      if (parsed.kind === 'suffix') {
        const clampedSuffix = Math.min(parsed.suffix, size);
        actualStart = size - clampedSuffix;
        actualEnd = size - 1;
      } else {
        actualStart = parsed.offset;
        actualEnd =
          parsed.end !== undefined ? Math.min(parsed.end, size - 1) : size - 1;
      }

      const actualLength = actualEnd - actualStart + 1;
      if (actualStart < 0 || actualStart >= size || actualLength <= 0) {
        const headers = new Headers(CORS_HEADERS);
        headers.set('Content-Range', `bytes */${size}`);
        return new Response('Range Not Satisfiable', { status: 416, headers });
      }

      const headers = buildBaseHeaders(rawKey, obj.httpEtag);
      headers.set('Content-Range', `bytes ${actualStart}-${actualEnd}/${size}`);
      headers.set('Content-Length', String(actualLength));
      return new Response(obj.body, { status: 206, headers });
    }

    const obj = await env.LIBRARY_BUCKET.get(rawKey);
    if (!obj) {
      return new Response('Not Found', { status: 404, headers: CORS_HEADERS });
    }

    const headers = buildBaseHeaders(rawKey, obj.httpEtag);
    headers.set('Content-Length', String(obj.size));
    return new Response(obj.body, { status: 200, headers });
  },
};
