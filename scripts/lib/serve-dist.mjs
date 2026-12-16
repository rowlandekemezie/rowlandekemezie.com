// A local server over dist/ for the browser checks (docs/portal/DESIGN-2.md F17, rule H1).
//
// - Listens on 127.0.0.1 on port 0 by default, so two runs can share a machine.
// - Applies public/_headers the way Cloudflare Pages does: path patterns with `*`, and indented
//   `Name: value` lines under each pattern. Every matching block applies, in file order.
// - Gzips text types at level 9 when the request's Accept-Encoding allows it.
// - Unknown paths get 404.html with status 404.
// - POST /api/subscribe answers 200 {"ok":true}, so nothing is sent to the mailing-list provider.
//
// Run it on its own with `node scripts/lib/serve-dist.mjs [port]` to browse dist/ by hand.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { gzipSync } from 'node:zlib';

const CONTENT_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml; charset=utf-8',
  '.yaml': 'text/yaml; charset=utf-8',
};

const TEXT_TYPE = /^(text\/|application\/(json|javascript|xml|manifest\+json)|image\/svg\+xml)/;

/** Parse a Cloudflare Pages _headers file into [{ pattern: RegExp, headers: [[name, value]] }]. */
export function parseHeadersFile(source) {
  const rules = [];
  let current = null;
  for (const raw of source.split(/\r?\n/)) {
    if (!raw.trim() || raw.trim().startsWith('#')) continue;
    if (!/^\s/.test(raw)) {
      const path = raw.trim();
      const pattern = new RegExp(
        `^${path
          .split('*')
          .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/:[A-Za-z]\w*/g, '[^/]+'))
          .join('.*')}$`
      );
      current = { path, pattern, headers: [] };
      rules.push(current);
      continue;
    }
    const line = raw.trim();
    const colon = line.indexOf(':');
    if (current && colon > 0) current.headers.push([line.slice(0, colon).trim(), line.slice(colon + 1).trim()]);
  }
  return rules;
}

function headerRules(distDir) {
  for (const file of [resolve(distDir, '_headers'), resolve(distDir, '..', 'public', '_headers')]) {
    if (existsSync(file)) return parseHeadersFile(readFileSync(file, 'utf8'));
  }
  return [];
}

function headersFor(rules, pathname) {
  const headers = {};
  for (const rule of rules) {
    if (!rule.pattern.test(pathname)) continue;
    for (const [name, value] of rule.headers) headers[name.toLowerCase()] = value;
  }
  return headers;
}

/**
 * Serve dist/. Resolves to { origin, port, close() }.
 * `log`, when given, receives { method, path, status } for every request.
 */
export function serveDist({ distDir = resolve(process.cwd(), 'dist'), port = 0, host = '127.0.0.1', log } = {}) {
  const rules = headerRules(distDir);
  const notFound = resolve(distDir, '404.html');

  const server = createServer((request, response) => {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
    } catch {
      response.writeHead(400).end();
      return;
    }

    const send = (status, type, body, extra = {}) => {
      const headers = { ...headersFor(rules, pathname), 'content-type': type, ...extra };
      let payload = body;
      if (request.method !== 'HEAD' && TEXT_TYPE.test(type) && /\bgzip\b/.test(request.headers['accept-encoding'] ?? '')) {
        payload = gzipSync(body, { level: 9 });
        headers['content-encoding'] = 'gzip';
        headers.vary = headers.vary ? `${headers.vary}` : 'Accept-Encoding';
      }
      headers['content-length'] = String(payload.length);
      response.writeHead(status, headers);
      response.end(request.method === 'HEAD' ? undefined : payload);
      log?.({ method: request.method, path: pathname, status });
    };

    if (pathname === '/api/subscribe') {
      if (request.method !== 'POST') {
        send(405, 'application/json; charset=utf-8', Buffer.from('{"ok":false}'), { allow: 'POST' });
        return;
      }
      request.resume();
      request.on('end', () => send(200, 'application/json; charset=utf-8', Buffer.from('{"ok":true}')));
      return;
    }

    let file = resolve(distDir, `.${pathname}`);
    if (file !== distDir && !file.startsWith(distDir + sep)) {
      response.writeHead(403).end();
      return;
    }
    if (existsSync(file) && statSync(file).isDirectory()) file = resolve(file, 'index.html');
    if (!existsSync(file) || !statSync(file).isFile()) {
      send(404, CONTENT_TYPES['.html'], existsSync(notFound) ? readFileSync(notFound) : Buffer.from('Not found'));
      return;
    }
    send(200, CONTENT_TYPES[extname(file)] ?? 'application/octet-stream', readFileSync(file));
  });

  return new Promise((done, fail) => {
    server.once('error', fail);
    server.listen(port, host, () => {
      const address = server.address();
      done({
        origin: `http://${host}:${address.port}`,
        port: address.port,
        close: () =>
          new Promise((closed) => {
            server.close(() => closed());
            server.closeAllConnections();
          }),
      });
    });
  });
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)) {
  const { origin } = await serveDist({ port: Number(process.argv[2] ?? 0) });
  console.log(`Serving dist/ at ${origin}/ (Ctrl+C to stop)`);
}
