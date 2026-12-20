import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorker } from '../dist/server/index.js';

const env = {
  MCP_UPSTREAM_URL: 'https://service.example/v1/mcp',
  MCP_ALLOWED_EMAILS: 'One@example.org, two@example.org,one@example.org',
  MCP_LOG_LEVEL: 'off'
};
const request = (email = 'one@example.org', path = '/mcp') => {
  const headers = new Headers({ authorization: 'Bearer inbound', cookie: 'private',
    'x-api-key': 'client', 'x-forwarded-host': 'untrusted' });
  if (email) headers.set('oai-authenticated-user-email', email);
  return new Request('https://site.example' + path, { headers });
};

test('invalid bindings fail closed without network traffic', async () => {
  let calls = 0;
  const worker = createWorker(async () => { calls++; return new Response(); });
  const auth = { MCP_UPSTREAM_AUTH_TYPE: 'bearer', MCP_UPSTREAM_TOKEN: 'synthetic' };
  const invalid = [
    { MCP_OWNER_EMAIL: 'one@example.org' },
    { MCP_ALLOWED_EMAILS: undefined, MCP_OWNER_EMAIL: 'one@example.org,two@example.org' },
    ...[undefined, '', '*@example.org', 'bad', 'one@example.org,', 'a@-test.org']
      .map(MCP_ALLOWED_EMAILS => ({ MCP_ALLOWED_EMAILS })),
    ...[undefined, 'http://service.example/mcp', 'https://service.example/', 'https://[::1]/mcp',
      'https://127.1/mcp', 'https://2130706433/mcp', 'https://db.internal/mcp',
      'https://host.local/mcp', 'https://user@service.example/mcp', 'https://x.example:8443/mcp',
      'https://x.example/a/../b', 'https://x.example/%2f', 'https://x.example/mcp?',
      'https://x.example/mcp#'].map(MCP_UPSTREAM_URL => ({ MCP_UPSTREAM_URL })),
    ...['0', '-1', '120001', '1.5', 'Infinity'].map(MCP_REQUEST_TIMEOUT_MS => ({ MCP_REQUEST_TIMEOUT_MS })),
    { MCP_LOG_LEVEL: 'debug' }, { MCP_UPSTREAM_TOKEN: 'unexpected' },
    { MCP_UPSTREAM_AUTH_TYPE: 'unknown' }, { MCP_UPSTREAM_AUTH_TYPE: 'bearer' },
    { ...auth, MCP_UPSTREAM_TOKEN: 'a\nb' },
    ...['X-Forwarded-For', 'Authorization', 'X-Real-IP', 'X-Original-URL', 'X-Bad\n']
      .map(MCP_UPSTREAM_API_KEY_HEADER => ({ ...auth, MCP_UPSTREAM_AUTH_TYPE: 'api_key', MCP_UPSTREAM_API_KEY_HEADER }))
  ];
  for (const mode of ['bearer', 'api_key']) {
    for (const url of ['https://mcptest.io/fixtures/echo/mcp', 'https://api.sondahub.com/mcp',
      'https://mcp-test-fixtures.mcp-test-fixtures.workers.dev/mcp']) {
      invalid.push({ ...auth, MCP_UPSTREAM_AUTH_TYPE: mode, MCP_UPSTREAM_URL: url });
    }
  }
  for (const overrides of invalid) {
    const config = { ...env, ...overrides };
    for (const path of ['/mcp', '/health']) {
      assert.equal((await worker.fetch(request(undefined, path), config)).status, 503);
    }
  }
  assert.equal(calls, 0);
});

test('health is local and only exact authorized identities reach the destination', async () => {
  let calls = 0;
  const worker = createWorker(async () => { calls++; return new Response(); });
  assert.equal((await worker.fetch(request(null, '/health'), env)).status, 200);
  for (const email of [null, 'one+tag@example.org', 'one@example.org, two@example.org', 'other@example.org']) {
    assert.equal((await worker.fetch(request(email), env)).status, 403);
  }
  assert.equal(calls, 0);
  for (const email of ['ONE@example.org', 'two@example.org']) {
    assert.equal((await worker.fetch(request(email), env)).status, 200);
  }
  assert.equal(calls, 2);
});

test('credentials are injected after filtering and responses strip private headers', async () => {
  for (const [mode, name, value] of [['bearer', 'authorization', 'Bearer key'],
    ['api_key', 'x-api-key', 'key'], ['api_key', 'x-auth-token', 'key']]) {
    const worker = createWorker(async (url, init) => {
      assert.equal(url, env.MCP_UPSTREAM_URL);
      assert.deepEqual(Object.fromEntries(init.headers), { [name]: value });
      return new Response(new Uint8Array([0, 255]), { headers: {
        'set-cookie': 's', 'www-authenticate': 'Bearer', 'mcp-session-id': 'session' } });
    });
    const result = await worker.fetch(request(), { ...env, MCP_UPSTREAM_AUTH_TYPE: mode,
      MCP_UPSTREAM_TOKEN: 'key', MCP_UPSTREAM_API_KEY_HEADER: name === 'x-auth-token' ? name : undefined });
    assert.equal(result.status, 200);
    assert.deepEqual(Object.fromEntries(result.headers), { 'cache-control': 'no-store', 'mcp-session-id': 'session' });
    assert.deepEqual([...new Uint8Array(await result.arrayBuffer())], [0, 255]);
  }
});

test('timeout aborts a pending fetch but leaves established streams open', async () => {
  const config = { ...env, MCP_REQUEST_TIMEOUT_MS: '5' };
  const slow = createWorker((_, init) => new Promise((resolve, reject) => {
    init.signal.addEventListener('abort', () => reject(Error('timeout')));
  }));
  assert.equal((await slow.fetch(request(), config)).status, 504);
  let signal;
  let cancelled = false;
  const stream = createWorker(async (_, init) => {
    signal = init.signal;
    return new Response(new ReadableStream({ cancel() { cancelled = true; } }));
  });
  const req = request();
  const response = await stream.fetch(req, config);
  await new Promise(resolve => setTimeout(resolve, 20));
  assert.equal(signal.aborted, false);
  await response.body.cancel();
  assert.equal(cancelled, true);
});

test('logs contain only coarse metadata and no upstream error details', async t => {
  const logs = [];
  t.mock.method(console, 'info', line => logs.push(JSON.parse(line)));
  const worker = createWorker(async () => { throw Error('sensitive'); });
  const result = await worker.fetch(request(), { ...env, MCP_LOG_LEVEL: 'error' });
  assert.equal(result.status, 502);
  assert.equal(await result.text(), 'Upstream request failed');
  assert.equal(logs.length, 1);
  assert.deepEqual(Object.keys(logs[0]).sort(), ['category', 'durationMs', 'method', 'requestId', 'status']);
  assert.doesNotMatch(JSON.stringify(logs), /sensitive|example|inbound/);
});

test('replacement credentials take effect without retaining the previous secret', async () => {
  for (const [mode, header, prefix] of [
    ['bearer', 'authorization', 'Bearer '],
    ['api_key', 'x-api-key', '']
  ]) {
    let calls = 0;
    let active = 'initial-synthetic-token';
    const worker = createWorker(async (_, init) => {
      calls++;
      return new Response(null, {
        status: init.headers.get(header) === prefix + active ? 204 : 401
      });
    });
    const base = { ...env, MCP_UPSTREAM_AUTH_TYPE: mode };
    const first = { ...base, MCP_UPSTREAM_TOKEN: active };
    assert.equal((await worker.fetch(request(), first)).status, 204);
    active = 'replacement-synthetic-token';
    const next = { ...base, MCP_UPSTREAM_TOKEN: active };
    assert.equal((await worker.fetch(request(), next)).status, 204);
    assert.equal((await worker.fetch(request(), first)).status, 401);
    assert.equal((await worker.fetch(request(), base)).status, 503);
    assert.equal(calls, 3);
  }
});
