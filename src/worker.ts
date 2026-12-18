export interface Env {
  MCP_UPSTREAM_URL?: string;
  MCP_UPSTREAM_AUTH_TYPE?: string;
  MCP_UPSTREAM_TOKEN?: string;
  MCP_OWNER_EMAIL?: string;
}

type Fetcher = (url: string, init: RequestInit) => Promise<Response>;

// Deliberately limited to harmless, documented public fixtures for this PoC.
// A real upstream must not be enabled until hosted ingress authorization is verified.
const fixtures = new Set([
  'echo', 'auth-bearer', 'errors', 'slow', 'schemas',
  'echo-stateful', 'echo-stateless',
]);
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
      if (url.pathname === '/' && request.method === 'GET') {
        return reply(200, 'MCP Sites Proxy — public-fixture PoC');
      }
      if (url.pathname !== '/mcp' || url.search) return reply(404, 'Not found');
      if (!['GET', 'POST', 'DELETE'].includes(request.method)) {
        return reply(405, 'Method not allowed', { allow: 'GET, POST, DELETE' });
      }
      // Only trust this header behind verified Sites-managed ingress, not on
      // a directly exposed standalone Worker. Platform identity on MCP calls
      // is an experimental question; owner-only mode deliberately fails closed.
      if (env.MCP_OWNER_EMAIL &&
          request.headers.get('oai-authenticated-user-email')?.trim().toLowerCase() !==
          env.MCP_OWNER_EMAIL.trim().toLowerCase()) {
        return reply(403, 'Owner identity required');
      }
      let upstream: URL;
      try {
        upstream = new URL(env.MCP_UPSTREAM_URL ?? 'https://mcptest.io/fixtures/echo/mcp');
      } catch { return reply(503, 'Invalid upstream configuration'); }
      const match = /^\/fixtures\/([a-z-]+)\/mcp$/.exec(upstream.pathname);
      const isMcpTestFixture = upstream.origin === 'https://mcptest.io' &&
          match !== null && fixtures.has(match[1]);
      const isSondaHubFixture = upstream.origin === 'https://api.sondahub.com' &&
          upstream.pathname === '/mcp';
      const isCloudflareFixture =
          upstream.origin === 'https://mcp-test-fixtures.mcp-test-fixtures.workers.dev' &&
          upstream.pathname === '/mcp';
      if (upstream.username || upstream.password || upstream.search || upstream.hash ||
          !(isMcpTestFixture || isSondaHubFixture || isCloudflareFixture)) {
        return reply(503, 'Only public test fixtures are enabled');
      }
      const auth = env.MCP_UPSTREAM_AUTH_TYPE ?? 'none';
      const headers = selectHeaders(request.headers, requestHeaders);
      if (auth === 'static_token') {
        // Never send a real credential to a public test service.
        if (!isMcpTestFixture || match?.[1] !== 'auth-bearer' ||
            env.MCP_UPSTREAM_TOKEN !== 'mcptest-public-token') {
          return reply(503, 'Only the documented public test credential is permitted');
        }
        headers.set('authorization', `Bearer ${env.MCP_UPSTREAM_TOKEN}`);
      } else if (auth !== 'none') return reply(503, 'Unsupported authentication mode');
      // Diagnostic metadata only; no payloads, tokens, emails or session IDs.
      console.info(JSON.stringify({ event: 'mcp_request', method: request.method,
        identityPresent: request.headers.has('oai-authenticated-user-email'),
        sessionPresent: request.headers.has('mcp-session-id'),
        protocolPresent: request.headers.has('mcp-protocol-version') }));
      try {
        const init: RequestInit & { duplex?: 'half' } = {
          method: request.method, headers, redirect: 'manual', signal: request.signal,
        };
        if (request.method === 'POST' && request.body) {
          init.body = request.body;
          init.duplex = 'half'; // Required by Node Fetch for streaming requests.
        }
        const result = await fetcher(upstream.href, init);
        if (result.status >= 300 && result.status < 400) {
          await result.body?.cancel();
          return reply(502, 'Upstream redirects are not supported');
        }
        const outgoing = selectHeaders(result.headers, responseHeaders);
        outgoing.set('cache-control', 'no-store');
        // Never relay upstream auth challenges: authentication is owned by
        // this relay, not ChatGPT. Preserve the status for diagnostics.
        return new Response(result.body, { status: result.status, headers: outgoing });
      } catch {
        return reply(502, 'Upstream request failed');
      }
    },
  };
}
export default createWorker();
