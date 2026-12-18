// Run only with synthetic data; direct public fixture by default.
const url=process.env.MCP_TEST_URL || 'https://mcptest.io/fixtures/echo/mcp';
const headers=new Headers({'content-type':'application/json','accept':'application/json, text/event-stream'});
if(process.env.MCP_TEST_BEARER) headers.set('authorization',`Bearer ${process.env.MCP_TEST_BEARER}`);
if(process.env.SITES_BYPASS_TOKEN) headers.set('oai-sites-authorization',`Bearer ${process.env.SITES_BYPASS_TOKEN}`);
async function rpc(method,params,id){
  const response=await fetch(url,{method:'POST',headers,body:JSON.stringify({jsonrpc:'2.0',method,params,...(id===undefined?{}:{id})}),signal:AbortSignal.timeout(20000),redirect:'manual'});
  console.log(method,response.status,response.headers.get('content-type'));
  if(!response.ok) throw Error(`HTTP ${response.status}`);
  const session=response.headers.get('mcp-session-id');if(session) headers.set('mcp-session-id',session);
  if(response.status===202||response.status===204) return;
  if(response.headers.get('content-type')?.includes('text/event-stream')){
    const reader=response.body.pipeThrough(new TextDecoderStream()).getReader();let pending='';
    try{while(true){const {value,done}=await reader.read();if(done)break;pending+=value;const frames=pending.split(/\r?\n\r?\n/);pending=frames.pop();for(const f of frames){const data=f.split(/\r?\n/).filter(l=>l.startsWith('data:')).map(l=>l.slice(5).trimStart()).join('\n');if(!data)continue;const obj=JSON.parse(data);if(obj.id===id)return obj;}}}finally{await reader.cancel();}
    throw Error('No matching SSE response');
  }
  return response.json();
}
try{
  const init=await rpc('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'sites-proxy-poc',version:'0.0.1'}},1);
  if(!init?.result?.protocolVersion)throw Error('No negotiated protocol');
  headers.set('mcp-protocol-version',init.result.protocolVersion);
  await rpc('notifications/initialized',{},undefined);
  const list=await rpc('tools/list',{},2);if(!Array.isArray(list?.result?.tools))throw Error('No tool list');
  console.log('Tools:',list.result.tools.map(t=>t.name).join(', '));
  if(list.result.tools.some(t=>t.name==='echo')){const r=await rpc('tools/call',{name:'echo',arguments:{message:'synthetic PoC test'}},3);console.log('Echo result:',JSON.stringify(r));if(r?.error||r?.result?.isError)throw Error('Echo failed; verify fixture argument schema');}
}catch(e){console.error('Probe failed:',e.message,e.cause?.code||'');process.exitCode=1;}
