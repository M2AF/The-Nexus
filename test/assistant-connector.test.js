const {test}=require('node:test');const assert=require('node:assert/strict');
const {mkdtemp,readFile}=require('node:fs/promises');const {tmpdir}=require('node:os');const {join}=require('node:path');
const {AssistantConnector}=require('../lib/assistant-connector');
test('opt-in MCP authenticates requests, filters private data and validates actions',async()=>{
 const {Client}=require('@modelcontextprotocol/sdk/client/index.js');const {StreamableHTTPClientTransport}=require('@modelcontextprotocol/sdk/client/streamableHttp.js');
 const directory=await mkdtemp(join(tmpdir(),'nexus-mcp-'));let launched='',favorite=false;
 const bridge=new AssistantConnector({directory,games:()=>[{key:'test:1',name:'Probe Game',provider:'test',installed:true,launchTarget:{exe:'PRIVATE'},secret:'PRIVATE'}],launch:async id=>{launched=id;},favorite:async(id,value)=>{favorite=value;},rescan:async()=>{}});
 assert.equal(bridge.public().enabled,false);await bridge.start();const descriptor=JSON.parse(await readFile(join(directory,'assistant-connector.json'),'utf8'));
 const client=new Client({name:'test',version:'1'});
 try{
  assert.equal((await fetch(descriptor.url,{method:'POST'})).status,401);
  assert.equal((await fetch(descriptor.url,{method:'POST',headers:{authorization:'Bearer '+descriptor.token,origin:'https://evil.example'}})).status,403);
  await client.connect(new StreamableHTTPClientTransport(new URL(descriptor.url),{requestInit:{headers:{authorization:'Bearer '+descriptor.token}}}));
  const listed=await client.listTools();assert.equal(listed.tools.length,5);
  const result=await client.callTool({name:'search_library',arguments:{query:'Probe'}});assert.ok(!JSON.stringify(result).includes('PRIVATE'));
  const bad=await client.callTool({name:'launch_game',arguments:{id:'absent'}});assert.equal(bad.isError,true);assert.equal(launched,'');
  assert.equal((await client.callTool({name:'launch_game',arguments:{id:'test:1',command:'evil'}})).isError,true);
  assert.equal((await client.callTool({name:'launch_game',arguments:{id:'test:1'}})).isError,undefined);assert.equal(launched,'test:1');
  await client.callTool({name:'set_favorite',arguments:{id:'test:1',favorite:true}});assert.equal(favorite,true);
 }finally{await client.close();await bridge.stop();}assert.equal(bridge.public().enabled,false);await assert.rejects(readFile(join(directory,'assistant-connector.json')));
});
