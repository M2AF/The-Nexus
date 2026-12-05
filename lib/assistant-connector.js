const http=require('node:http');
const fs=require('node:fs/promises');
const path=require('node:path');
const {randomBytes,timingSafeEqual,randomUUID}=require('node:crypto');
const {Server}=require('@modelcontextprotocol/sdk/server/index.js');
const {StreamableHTTPServerTransport}=require('@modelcontextprotocol/sdk/server/streamableHttp.js');
const {ListToolsRequestSchema,CallToolRequestSchema}=require('@modelcontextprotocol/sdk/types.js');
const schema=(properties={},required=[])=>({type:'object',properties,required,additionalProperties:false});
const definitions=[
 {name:'search_library',description:'Search installed and owned Nexus games by name. Returns IDs, never executable paths or account data.',inputSchema:schema({query:{type:'string',maxLength:200}}),annotations:{readOnlyHint:true}},
 {name:'status',description:'Read Nexus game-library and connector status.',inputSchema:schema(),annotations:{readOnlyHint:true}},
 {name:'launch_game',description:'Launch a known game by ID using the Nexus launcher. Caller should release model GPU memory before launching.',inputSchema:schema({id:{type:'string',maxLength:300}},['id']),annotations:{readOnlyHint:false,destructiveHint:false}},
 {name:'set_favorite',description:'Set or clear a game favorite.',inputSchema:schema({id:{type:'string',maxLength:300},favorite:{type:'boolean'}},['id','favorite']),annotations:{readOnlyHint:false,destructiveHint:false}},
 {name:'rescan',description:'Rescan installed game libraries.',inputSchema:schema(),annotations:{readOnlyHint:false,destructiveHint:false}}
];
class AssistantConnector {
 constructor({directory,games,launch,favorite,rescan}){Object.assign(this,{directory,games,launch,favorite,rescan});this.file=path.join(directory,'assistant-connector.json');this.active=new Set();}
 public(){return {enabled:!!this.http,connected:!!this.http,tools:definitions.map(t=>t.name)};}
 async call(name,args={}) {
  const definition=definitions.find(t=>t.name===name);if(!definition)throw Error('Unknown Nexus tool.');
  if(!args||typeof args!=='object'||Array.isArray(args)||Object.keys(args).some(k=>!Object.hasOwn(definition.inputSchema.properties,k)))throw Error('Invalid tool arguments.');
  for(const required of definition.inputSchema.required)if(args[required]===undefined)throw Error('Missing '+required);
  for(const [k,v]of Object.entries(args)){const p=definition.inputSchema.properties[k];if(typeof v!==p.type||(p.maxLength&&v.length>p.maxLength))throw Error('Invalid '+k);}
  const games=()=>this.games().map(g=>({id:g.key,name:g.name,provider:g.provider,installed:!!g.installed,owned:!!g.owned,favorite:!!g.favorite,lastLaunched:g.lastLaunched||null}));
  if(name==='status')return {running:true,games:games().length};
  if(name==='search_library')return {games:games().filter(g=>g.name.toLowerCase().includes((args.query||'').toLowerCase())).slice(0,100)};
  if(name==='rescan'){await this.rescan();return {rescanned:true,games:games().length};}
  const game=games().find(g=>g.id===args.id);if(!game)throw Error('Game not found. Search the library first.');
  if(name==='launch_game'){await this.launch(args.id);return {launched:true,id:game.id,name:game.name};}
  await this.favorite(args.id,args.favorite);return {id:game.id,favorite:args.favorite};
 }
 async start(){if(this.http)return this.public();this.token=randomBytes(32).toString('hex');this.instance=randomUUID();
  const httpServer=http.createServer(async(req,res)=>{
   if(req.headers.origin||!/^127\.0\.0\.1:\d+$/.test(req.headers.host||'')||req.url!=='/mcp'){res.writeHead(403).end();return;}
   const supplied=Buffer.from(req.headers.authorization||''),expected=Buffer.from('Bearer '+this.token);
   if(supplied.length!==expected.length||!timingSafeEqual(supplied,expected)){res.writeHead(401).end();return;}
   if(req.method!=='POST'){res.writeHead(405).end();return;}
   let bytes=0;const chunks=[];
   try{for await(const chunk of req){bytes+=chunk.length;if(bytes>131072){res.writeHead(413).end();return;}chunks.push(chunk);}const body=JSON.parse(Buffer.concat(chunks).toString());
    const server=new Server({name:'the-nexus',version:'1.0.0'},{capabilities:{tools:{}}});
    server.setRequestHandler(ListToolsRequestSchema,()=>({tools:definitions}));
    server.setRequestHandler(CallToolRequestSchema,async request=>{try{return {content:[{type:'text',text:JSON.stringify(await this.call(request.params.name,request.params.arguments))}]};}catch(error){return {isError:true,content:[{type:'text',text:error.message}]};}});
    const transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true});this.active.add(server);
    res.once('close',()=>{this.active.delete(server);void server.close();});await server.connect(transport);await transport.handleRequest(req,res,body);
   }catch{if(!res.headersSent)res.writeHead(400).end();else res.end();}
  });
  httpServer.requestTimeout=15000;httpServer.headersTimeout=10000;
  await new Promise((resolve,reject)=>{httpServer.once('error',reject);httpServer.listen(0,'127.0.0.1',resolve);});this.http=httpServer;
  try{await fs.mkdir(this.directory,{recursive:true});await fs.writeFile(this.file,JSON.stringify({version:1,url:'http://127.0.0.1:'+httpServer.address().port+'/mcp',token:this.token,instance:this.instance,pid:process.pid}),{mode:0o600});}
  catch(error){await this.stop();throw error;}return this.public();
 }
 async stop(){const server=this.http;this.http=null;if(server){for(const s of this.active)await s.close().catch(()=>{});server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}try{const data=JSON.parse(await fs.readFile(this.file,'utf8'));if(data.instance===this.instance)await fs.unlink(this.file);}catch{}this.token=null;}
}
module.exports={AssistantConnector};
