import { configuration, type Env } from './config.js';
type Fetcher = (url: string, init: RequestInit) => Promise<Response>;
const requestHeaders = [
  'accept', 'content-type', 'mcp-protocol-version', 'mcp-session-id',
  'last-event-id', 'mcp-method', 'mcp-name', 'mcp-param',
];
const responseHeaders = [
  'content-type', 'mcp-protocol-version', 'mcp-session-id', 'retry-after',
];

function reply(status: number, message: string, extra?: HeadersInit): Response {
  const headers = new Headers(extra);
  headers.set('cache-control', 'no-store');
  return new Response(message, { status, headers });
}

function selectHeaders(source: Headers, names: string[]): Headers {
  const target = new Headers();
  for (const name of names) {
    const value = source.get(name);
    if (value !== null) target.set(name, value);
  }
  return target;
}

export function createWorker(fetcher: Fetcher = (url, init) => fetch(url, init)) {
  return {
    async fetch(request: Request, env: Env): Promise<Response> {
      const url = new URL(request.url);
      const method = request.method;
      if (url.href.includes('?')) return reply(404, 'Not found');
      const config = configuration(env);
      if (url.pathname === '/health' && method === 'GET') {
        return config ? reply(200, 'OK') : reply(503, 'Unavailable');
      }
      if (url.pathname === '/' && method === 'GET') return reply(200, 'MCP proxy');
      if (url.pathname !== '/mcp') return reply(404, 'Not found');
      if (!['GET', 'POST', 'DELETE'].includes(method)) {
        return reply(405, 'Method not allowed', { allow: 'GET, POST, DELETE' });
      }
      if (!config) return reply(503, 'Invalid configuration');

      const start = Date.now();
      const finish = (response: Response, category: string) => {
        if (config.level === 'info' || (config.level === 'error' && response.status >= 400)) {
          console.info(JSON.stringify({ requestId: crypto.randomUUID(), method,
            status: response.status, durationMs: Date.now() - start, category }));
        }
        return response;
      };
      // Only trust this identity on the managed Sites ingress.
      const caller = request.headers.get('oai-authenticated-user-email')?.trim().toLowerCase();
      if (!caller || !config.users.has(caller)) return finish(reply(403, 'Forbidden'), 'denied');

      const headers = selectHeaders(request.headers, requestHeaders);
      if (config.credential) headers.set(...config.credential);
      const deadline = new AbortController();
      const timer = setTimeout(() => deadline.abort(), config.timeout);
      try {
        const init: RequestInit & { duplex?: 'half' } = {
          method, headers, redirect: 'manual',
          signal: AbortSignal.any([request.signal, deadline.signal]),
        };
        if (method === 'POST' && request.body) {
          init.body = request.body;
          init.duplex = 'half';
        }
        const result = await fetcher(config.url, init);
        if (result.status >= 300 && result.status < 400) {
          void result.body?.cancel().catch(() => {});
          return finish(reply(502, 'Redirect rejected'), 'redirect');
        }
        const outgoing = selectHeaders(result.headers, responseHeaders);
        outgoing.set('cache-control', 'no-store');
        return finish(new Response(result.body, { status: result.status, headers: outgoing }), 'upstream');
      } catch {
        if (deadline.signal.aborted) return finish(reply(504, 'Upstream timeout'), 'timeout');
        return finish(reply(502, 'Upstream request failed'), 'transport');
      } finally {
        // The deadline applies only until headers arrive. Keep client abort propagation.
        clearTimeout(timer);
      }
    },
  };
}

export default createWorker();
