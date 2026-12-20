export interface Env {
  MCP_UPSTREAM_URL?: string;
  MCP_UPSTREAM_AUTH_TYPE?: string;
  MCP_UPSTREAM_TOKEN?: string;
  MCP_UPSTREAM_API_KEY_HEADER?: string;
  MCP_OWNER_EMAIL?: string;
  MCP_ALLOWED_EMAILS?: string;
  MCP_REQUEST_TIMEOUT_MS?: string;
  MCP_LOG_LEVEL?: string;
}

const cloud = 'mcp-test-fixtures.mcp-test-fixtures.workers.dev';
const publicHosts = ['mcptest.io', 'sondahub.com', 'mcp-test-fixtures.workers.dev'];
const fixture = /^\/fixtures\/(echo|auth-bearer|errors|slow|schemas|echo-stateful|echo-stateless)\/mcp$/;

function destination(raw = '') {
  // Reject ambiguous syntax before URL normalization can discard it.
  if (!/^https:\/\/[a-z0-9.-]+(:443)?\/[a-z0-9._~/-]+$/i.test(raw) ||
      raw.slice(8).includes('//') || raw.split('/').some(p => p === '.' || p === '..')) return;
  const url = new URL(raw);
  const host = url.hostname;
  const labels = host.split('.');
  if (labels.length < 2 || host.length > 253 ||
      labels.some(l => !/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/.test(l)) ||
      !/[a-z]/.test(labels.at(-1)!) ||
      /\.(localhost|local|internal|lan|home|localdomain|arpa|onion)$/.test(host)) return;

  const known = publicHosts.some(h => host === h || host.endsWith('.' + h));
  if (publicHosts.some(h => host.startsWith(h + '.')) || host.startsWith('api.sondahub.com.') ||
      host.startsWith(cloud + '.')) return;
  if (known && !(host === 'mcptest.io' && fixture.test(url.pathname)) &&
      !((host === cloud || host === 'api.sondahub.com') && url.pathname === '/mcp')) return;
  return { url: url.href, known };
}

function credential(env: Env, target: { url: string; known: boolean }): [string, string] | undefined {
  const mode = env.MCP_UPSTREAM_AUTH_TYPE ?? 'none';
  const token = env.MCP_UPSTREAM_TOKEN;
  const header = env.MCP_UPSTREAM_API_KEY_HEADER;
  if (mode !== 'api_key' && header !== undefined) throw Error();
  if (mode === 'none' && token === undefined) return;
  if (!token || !/^[!-~]+$/.test(token)) throw Error();
  if (mode === 'static_token' && target.url === 'https://mcptest.io/fixtures/auth-bearer/mcp' &&
      token === 'mcptest-public-token') return ['authorization', 'Bearer ' + token];
  if (target.known) throw Error();
  if (mode === 'bearer') return ['authorization', 'Bearer ' + token];
  const name = (header ?? 'X-API-Key').toLowerCase();
  if (mode === 'api_key' && ['x-api-key', 'x-auth-token'].includes(name)) return [name, token];
  throw Error();
}

export function configuration(env: Env) {
  try {
    const target = destination(env.MCP_UPSTREAM_URL);
    if (!target || (env.MCP_ALLOWED_EMAILS !== undefined && env.MCP_OWNER_EMAIL !== undefined)) return;
    if (env.MCP_OWNER_EMAIL?.includes(',')) return;
    const users = (env.MCP_ALLOWED_EMAILS ?? env.MCP_OWNER_EMAIL ?? '')
      .split(',').map(s => s.trim().toLowerCase());
    if (users.some(s => s.length > 254 || s.includes('..') ||
        !/^[a-z0-9_+%-]+([.][a-z0-9_+%-]+)*@[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(s))) return;
    const timeout = env.MCP_REQUEST_TIMEOUT_MS ?? '30000';
    const level = env.MCP_LOG_LEVEL ?? 'info';
    if (!/^[1-9]\d{0,5}$/.test(timeout) || Number(timeout) > 120000 ||
        !['info', 'off', 'error'].includes(level)) return;
    return { url: target.url, users: new Set(users), timeout: Number(timeout), level,
      credential: credential(env, target) };
  } catch {
    // Invalid URLs and credential combinations fail before network access.
    return;
  }
}
