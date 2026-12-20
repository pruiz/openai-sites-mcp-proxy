import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { createWorker } from '../dist/server/index.js';

test('real loopback HTTP: MCP handshake, discovery, opaque tool calls and SSE', async () => {
  const server = createServer(async (req,res) => {
    const chunks=[]; for await(const chunk of req) chunks.push(chunk);
    const message=JSON.parse(Buffer.concat(chunks).toString());
    if(message.method==='initialize'){
      res.writeHead(200,{'content-type':'application/json','mcp-session-id':'loopback-session'});
      res.end(JSON.stringify({jsonrpc:'2.0',id:message.id,result:{protocolVersion:'2025-11-25',capabilities:{tools:{}},serverInfo:{name:'loopback',version:'1'}}}));return;
    }
    if(req.headers['mcp-session-id']!=='loopback-session'){res.writeHead(400);res.end('missing session');return;}
    if(message.method==='notifications/initialized'){res.writeHead(202);res.end();return;}
    if(message.method==='tools/list'){
      res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify({jsonrpc:'2.0',id:message.id,result:{tools:[{name:'echo',description:'Echo',inputSchema:{type:'object',properties:{message:{type:'string'}},required:['message']}}]}}));return;
    }
    res.writeHead(200,{'content-type':'text/event-stream'});
    res.write('data: '+JSON.stringify({jsonrpc:'2.0',method:'notifications/progress',params:{progressToken:'demo',progress:1}})+'\n\n');
    setTimeout(()=>res.end('data: '+JSON.stringify({jsonrpc:'2.0',id:message.id,result:{content:[{type:'text',text:message.params.arguments.message}]}})+'\n\n'),100);
  });
  server.listen(0,'127.0.0.1');await once(server,'listening');
  try {
    // Test injection redirects only this test's fetch to a local synthetic server.
    const w=createWorker((_,init)=>fetch(`http://127.0.0.1:${server.address().port}/mcp`,init));
    const headers=new Headers({'oai-authenticated-user-email':'a@example.com','content-type':'application/json','accept':'application/json, text/event-stream'});
    const call=(method,params,id)=>w.fetch(new Request('https://site.test/mcp',{method:'POST',headers,body:JSON.stringify({jsonrpc:'2.0',method,params,...(id===undefined?{}:{id})})}),{MCP_OWNER_EMAIL:'a@example.com',MCP_UPSTREAM_URL:'https://service.example/mcp'});
    const init=await call('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'test',version:'1'}},1);
    assert.equal(init.status,200);assert.equal((await init.json()).result.protocolVersion,'2025-11-25');headers.set('mcp-session-id',init.headers.get('mcp-session-id'));headers.set('mcp-protocol-version','2025-11-25');
    assert.equal((await call('notifications/initialized',{},undefined)).status,202);
    assert.equal((await (await call('tools/list',{},2)).json()).result.tools[0].name,'echo');
    const r=await call('tools/call',{name:'echo',arguments:{message:'hello'}},3);assert.equal(r.headers.get('content-type'),'text/event-stream');
    const reader=r.body.getReader();const first=await reader.read();assert.match(new TextDecoder().decode(first.value),/notifications\/progress/);
    let rest='';for(;;){const x=await reader.read();if(x.done)break;rest+=new TextDecoder().decode(x.value);}assert.match(rest,/hello/);
  } finally {server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});
