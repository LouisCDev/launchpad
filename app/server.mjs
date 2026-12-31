// A small service that behaves well on a platform: health, readiness, version and graceful shutdown.
import { createServer } from 'node:http';
import { hostname } from 'node:os';
import { pathToFileURL } from 'node:url';

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function createApp({ env = 'local', version = 'dev', instance = hostname() } = {}) {
  const state = { ready: true };
  const server = createServer((req, res) => {
    const send = (status, body, type = 'application/json') => {
      res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
      res.end(req.method === 'HEAD' ? undefined : type === 'application/json' ? JSON.stringify(body) : body);
    };
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, { error: 'Method not allowed' });
    const path = req.url.split('?')[0];
    if (path === '/health') return send(200, { status: 'ok' });
    if (path === '/ready') return send(state.ready ? 200 : 503, { ready: state.ready });
    if (path === '/version') return send(200, { env, version, instance });
    if (path === '/') {
      return send(200, `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Launchpad ${escape(env)}</title>
<body style="font:16px/1.6 system-ui;max-width:32rem;margin:3rem auto;padding:0 1rem">
<h1>Launchpad: ${escape(env)}</h1><p>Version <code>${escape(version)}</code></p><p>Served by <code>${escape(instance)}</code></p>`, 'text/html; charset=utf-8');
    }
    return send(404, { error: 'Not found' });
  });
  return { server, state };
}

/** Stop reporting ready, let the load balancer notice, then finish open requests. */
export function shutdown({ server, state }, delayMs = 5000) {
  state.ready = false;
  return new Promise((resolve) => setTimeout(() => {
    server.close(resolve);
    server.closeIdleConnections();
  }, delayMs));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const app = createApp({ env: process.env.APP_ENV, version: process.env.APP_VERSION });
  app.server.listen(Number(process.env.PORT ?? 8080));
  process.once('SIGTERM', () => shutdown(app).then(() => process.exit(0)));
}
