import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorker } from '../dist/server/index.js';
const env = { MCP_OWNER_EMAIL:'a@example.com', MCP_UPSTREAM_URL: 'https://mcptest.io/fixtures/echo/mcp' };
const make = (method='POST', headers={}, path='/mcp', body='{"jsonrpc":"2.0","id":1,"method":"tools/list"}') => new Request('https://site.example'+path, {method, headers:{'oai-authenticated-user-email':'a@example.com',...headers}, ...(method==='POST'?{body}:{})});

test('forwards opaque JSON-RPC, protocol and session headers; strips identity and credentials', async()=>{
  const w=createWorker(async(url,init)=>{
    assert.equal(url,env.MCP_UPSTREAM_URL);
    assert.equal(init.method,'POST'); assert.equal(init.redirect,'manual');
    assert.equal(init.headers.get('mcp-session-id'),'session');
    assert.equal(init.headers.get('mcp-protocol-version'),'2025-11-25');
    for(const k of ['authorization','cookie','oai-authenticated-user-email','x-secret']) assert.equal(init.headers.get(k),null);
    assert.equal(await new Response(init.body).text(),'{"jsonrpc":"2.0","id":1,"method":"tools/list"}');
    return new Response('{"jsonrpc":"2.0","id":1,"result":{"tools":[]}}',{headers:{'content-type':'application/json','mcp-session-id':'new','set-cookie':'private=secret'}});
  });
  const r=await w.fetch(make('POST',{'mcp-session-id':'session','mcp-protocol-version':'2025-11-25',authorization:'Bearer inbound',cookie:'secret','oai-authenticated-user-email':'a@example.com','x-secret':'secret'}),env);
  assert.equal(r.status,200); assert.equal(r.headers.get('mcp-session-id'),'new'); assert.equal(r.headers.get('set-cookie'),null); assert.deepEqual((await r.json()).result.tools,[]);
});
test('preserves GET SSE resume and DELETE without a request body',async()=>{
  for(const method of ['GET','DELETE']){
    const w=createWorker(async(_,i)=>{assert.equal(i.method,method);assert.equal(i.body,undefined);assert.equal(i.headers.get('last-event-id'),'7');return new Response(null,{status:204});});
    assert.equal((await w.fetch(make(method,{'last-event-id':'7'}),env)).status,204);
  }
});
test('returns SSE stream before upstream closes', async()=>{
  let controller; const stream=new ReadableStream({start(c){controller=c;c.enqueue(new TextEncoder().encode('data: first\n\n'));}});
  const w=createWorker(async()=>new Response(stream,{headers:{'content-type':'text/event-stream'}}));
  const r=await w.fetch(make('GET'),env);assert.equal(r.headers.get('content-type'),'text/event-stream');
  const reader=r.body.getReader(); assert.equal(new TextDecoder().decode((await reader.read()).value),'data: first\n\n');
  controller.enqueue(new TextEncoder().encode('data: second\n\n'));controller.close();assert.equal(new TextDecoder().decode((await reader.read()).value),'data: second\n\n');assert.equal((await reader.read()).done,true);
});
test('injects only the public fixture token',async()=>{
  const w=createWorker(async(_,i)=>{assert.equal(i.headers.get('authorization'),'Bearer mcptest-public-token');return new Response('ok');});
  const e={...env,MCP_UPSTREAM_URL:'https://mcptest.io/fixtures/auth-bearer/mcp',MCP_UPSTREAM_AUTH_TYPE:'static_token',MCP_UPSTREAM_TOKEN:'mcptest-public-token'};
  assert.equal((await w.fetch(make(),e)).status,200);
  assert.equal((await w.fetch(make(),{...e,MCP_UPSTREAM_TOKEN:'private'})).status,503);
  assert.equal((await w.fetch(make(),{...e,MCP_UPSTREAM_URL:env.MCP_UPSTREAM_URL})).status,503);
});
test('rejects unsafe upstreams, paths, query strings and methods',async()=>{
  const w=createWorker(async()=>{assert.fail('unexpected fetch');});
  for(const u of ['https://localhost/mcp','https://mcptest.io.evil.example/fixtures/echo/mcp','http://mcptest.io/fixtures/echo/mcp','https://mcptest.io/fixtures/echo/mcp?x=1']) assert.equal((await w.fetch(make(),{...env,MCP_UPSTREAM_URL:u})).status,503);
  assert.equal((await w.fetch(make('POST',{},'/other'),env)).status,404); assert.equal((await w.fetch(make('POST',{},'/mcp?x=1'),env)).status,404); assert.equal((await w.fetch(make('PUT'),env)).status,405);
});
test('owner mode fails closed when identity is absent or mismatched',async()=>{
  const w=createWorker(async()=>new Response('ok')); const e={...env,MCP_OWNER_EMAIL:'owner@example.com'};
  assert.equal((await w.fetch(make(),e)).status,403);
  assert.equal((await w.fetch(make('GET',{'oai-authenticated-user-email':'other@example.com'}),e)).status,403);
  assert.equal((await w.fetch(make('GET',{'oai-authenticated-user-email':'OWNER@example.com'}),e)).status,200);
});
test('preserves HTTP and JSON-RPC errors; refuses redirects and network errors',async()=>{
  for(const status of [400,401,404,429,500]){
    const w=createWorker(async()=>new Response('error',{status,headers:{'retry-after':'10'}}));const r=await w.fetch(make(),env);assert.equal(r.status,status);assert.equal(await r.text(),'error');assert.equal(r.headers.get('retry-after'),'10');
  }
  const body='{"jsonrpc":"2.0","id":1,"error":{"code":-32601,"message":"Method not found"}}';
  assert.equal(await (await createWorker(async()=>new Response(body)).fetch(make(),env)).text(),body);
  assert.equal((await createWorker(async()=>new Response(null,{status:302,headers:{location:'https://evil.example'}})).fetch(make(),env)).status,502);
  assert.equal((await createWorker(async()=>{throw Error('secret');}).fetch(make(),env)).status,502);
});
test('preserves mixed structured and image content byte-for-byte',async()=>{
  const body=JSON.stringify({result:{structuredContent:{a:1},content:[{type:'image',mimeType:'image/png',data:'AA=='},{type:'resource_link',uri:'https://example.com/test.pdf',name:'test'}]}});
  const w=createWorker(async()=>new Response(body,{headers:{'content-type':'application/json'}}));assert.equal(await (await w.fetch(make(),env)).text(),body);
});
test('passes request abort signal to fetch',async()=>{
  const controller=new AbortController();const request=new Request('https://site.example/mcp',{headers:{'oai-authenticated-user-email':env.MCP_OWNER_EMAIL},signal:controller.signal});
  const w=createWorker(async(_,i)=>{controller.abort();assert.equal(i.signal.aborted,true);throw Error('aborted');});assert.equal((await w.fetch(request,env)).status,502);
});

// The second fixture is explicitly allowlisted, not a general upstream exception.
test('allows only the exact SondaHub MCP endpoint without upstream credentials', async()=>{
  const target='https://api.sondahub.com/mcp';
  let calls=0;
  const w=createWorker(async(url,init)=>{
    calls++; assert.equal(url,target); assert.equal(init.headers.get('authorization'),null);
    assert.equal(init.headers.get('cookie'),null);
    return new Response('ok');
  });
  assert.equal((await w.fetch(make('POST',{authorization:'Bearer inbound',cookie:'secret'}),{...env,MCP_UPSTREAM_URL:target})).status,200);
  for(const u of ['https://api.sondahub.com/mcp/secure','https://api.sondahub.com/mcp/','https://api.sondahub.com/mcp?x=1','https://api.sondahub.com/mcp#fragment','http://api.sondahub.com/mcp','https://api.sondahub.com.evil.example/mcp','https://user@api.sondahub.com/mcp','https://api.sondahub.com:8443/mcp','https://api.sondahub.com/fixtures/auth-bearer/mcp']) {
    assert.equal((await w.fetch(make(),{...env,MCP_UPSTREAM_URL:u})).status,503,u);
  }
  assert.equal((await w.fetch(make(),{...env,MCP_UPSTREAM_URL:target,MCP_UPSTREAM_AUTH_TYPE:'static_token',MCP_UPSTREAM_TOKEN:'mcptest-public-token'})).status,503);
  assert.equal(calls,1);
});

test('Cloudflare accepts only the fixture endpoint and never receives credentials', async () => {
  const target = 'https://mcp-test-fixtures.mcp-test-fixtures.workers.dev/mcp';
  const config = { MCP_UPSTREAM_URL: target, MCP_UPSTREAM_AUTH_TYPE: 'none',
    MCP_OWNER_EMAIL: 'owner@example.invalid' };
  const request = () => make('POST', {
    'oai-authenticated-user-email': config.MCP_OWNER_EMAIL,
    authorization: 'Bearer inbound', cookie: 'private=1'
  });
  let calls = 0;
  const worker = createWorker(async (url, init) => {
    calls++;
    assert.equal(url, target);
    for (const key of ['authorization', 'cookie', 'oai-authenticated-user-email'])
      assert.equal(init.headers.has(key), false);
    return new Response('ok');
  });
  assert.equal((await worker.fetch(make(), config)).status, 403);
  assert.equal((await worker.fetch(request(), config)).status, 200);
  for (const url of [
    target + '/', target + '/other', target + '?q=1', target + '#fragment',
    target.replace(/mcp$/, 'other'),
    target.replace('https:', 'http:'), target.replace('.dev/', '.dev:8443/'),
    target.replace('.dev/', '.dev.example.org/'), target.replace('//', '//user:pass@'),
    'https://other.mcp-test-fixtures.workers.dev/mcp'
  ]) {
    const result = await worker.fetch(request(), { ...config, MCP_UPSTREAM_URL: url });
    assert.equal(result.status, 503, url);
  }
  for (const token of ['mcptest-public-token', 'synthetic']) {
    const result = await worker.fetch(request(), { ...config,
      MCP_UPSTREAM_AUTH_TYPE: 'static_token', MCP_UPSTREAM_TOKEN: token });
    assert.equal(result.status, 503);
  }
  assert.equal(calls, 1);
});
