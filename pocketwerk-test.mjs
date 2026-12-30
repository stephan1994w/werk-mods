import {generateKeyPairSync} from 'node:crypto';import {isIPv4} from 'node:net';import {existsSync,mkdtempSync,writeFileSync,unlinkSync,rmdirSync,statSync} from 'node:fs';import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash,randomBytes, randomInt} from 'node:crypto';
import {EventEmitter} from 'node:events';
const url=new URL('./pocketwerk/host.ts',import.meta.url);
const source=readFileSync(url,'utf8').replace(/^import .*$/gm,'').replaceAll('import.meta.url','url').replace('export default','return');
const servers={},rpc={},store=new Map(),events=[{type:'turn.started',text:'Hello'},{type:'approval.request',requestId:'pending',action:{kind:'exec',command:'echo ok'}}];
let code,delivered=[],decided=[];
function createServer(handle){return Object.assign(new EventEmitter(),{handle,listen(port,ip,cb){servers[port===43873?ip+':43873':ip]=this;this.listening=true;cb?.()},close(){this.listening=false},closeAllConnections(){}})}
let change;
const fakeSettings={models:[{id:'one',name:'First',contextWindow:1000,contextLimit:800},{id:'two',name:'Second',contextWindow:2000},{id:'missing',keySource:'missing'}],defaultModelId:'one',credentials:[{id:'secret-id',accountEmail:'private',authKind:'chatgpt-subscription',providerId:'openai',status:'connected'}]};
let disk=[],reads=0,onRead;
let queueSocket,certOK=true;const deps={process,createSecureServer:(opts,handle)=>{assert.equal(opts.minVersion,'TLSv1.2');return createServer(handle)},createSecureContext:()=>{},X509Certificate:class{validTo='2099-01-01';checkHost(){return true}},execFile:(bin,args,opts,cb)=>{assert.equal(opts.env.TAILSCALE_BE_CLI,'1');if(args[0]==='cert')return cb(!certOK,'fixture');cb(null,JSON.stringify({BackendState:'Running',CertDomains:['phone.test.ts.net'],Self:{DNSName:'phone.test.ts.net.',TailscaleIPs:['100.70.1.1']},Peer:{a:{HostName:'Phone',OS:'android',Online:true,TailscaleIPs:['100.70.1.2']},b:{OS:'iOS',Online:false,TailscaleIPs:['100.70.1.3']}}}))},generateKeyPairSync,isIPv4,existsSync:()=>true,mkdtempSync,writeFileSync,unlinkSync,rmdirSync,tmpdir,realpathSync:p=>p,constants:{O_RDONLY:0,O_NOFOLLOW:1,O_NONBLOCK:2},openSync:()=>77,fstatSync:()=>({size:4,nlink:1,isFile:()=>true}),closeSync:()=>{},homedir:()=>"/test",join:(...args)=>args.join("/"),createConnection:()=>queueSocket=Object.assign(new EventEmitter(),{setEncoding(){},destroy(){},write(line){const {name,id,args:[space]}=JSON.parse(line);
if(name!=='listWorkspaceThreads'){
 let value;
 if(name==='getEarlierThreadEvents'){
  reads++;assert.deepEqual(JSON.parse(line).args.slice(1),[2147483647,500]);
  onRead?.();value={events:disk};
 }else if(name==='getSettings')value=fakeSettings;
 else if(name==='settings'){change=space;value=fakeSettings}
 else if(name==='startChatGptSignIn'){assert.equal(space,'secret-id');value={sessionId:'private',authorizeUrl:'https://auth.openai.com/api/accounts/authorize?state=demo'}}
 else if(name==='completeChatGptSignIn'){assert.equal(space,'private');value={status:'connected',settings:fakeSettings}}
 else assert.equal(name,'cancelChatGptSignIn');
 this.emit('data',JSON.stringify({t:'reply',id,value})+'\n');return
}
this.emit('data',JSON.stringify({t:'reply',id,value:{threads:rows.filter(t=>t.workspaceId===space)}})+'\n')}}),createHash,url,createServer,readFileSync:(p,...args)=>p===77?Buffer.from("test"):readFileSync(p,...args),randomBytes,randomInt,networkInterfaces:()=>({utun1:[{address:'10.42.9.1'},{address:'100.70.1.1'}]})};
const boot=()=>Function(...Object.keys(deps),source)(...Object.values(deps));
let mod=boot();
const rows=[{id:'archived',workspaceId:'a',archivedAt:123,running:true},{id:'visible',workspaceId:'a',running:true},{id:'hidden',workspaceId:'b'}];
store.set('excluded',['b']);store.set('renewWireGuard',false);
let notify;const ctx={onThreadEvent(fn){notify=fn},storage:{get:k=>store.get(k),set:(k,v)=>store.set(k,v)},settings:{get(){},onChange(){}},ui:{registerCommand(){},registerPanel(){},confirm:async o=>{code=o.message.match(/Enter (\d{8})/)?.[1];return true}},rpc:{handle:(k,h)=>rpc[k]=h},workspace:{onEnabledChange(){},isEnabled:()=>true,workspaces:()=>[{id:'a'},{id:'b'}],threads:()=>rows},threads:{owner:id=>id==="visible"?{bot:{name:"Scout"}}:undefined,events:id=>id==='visible'?events:[],running:id=>id==='visible',respondApproval:(id,x)=>decided.push(x),create:async x=>{const t={...x,id:'created'};rows.push(t);return t},saveAttachment:async(id,f)=>({name:f.name})},bots:{all:()=>[{threadId:'bot',name:'Test'}],deliver:(id,p)=>{delivered.push([id,p]);return id==='visible'?'queue-id':null}}};
const ip='10.42.9.1',host=ip+':43871';let token='';
async function post(path,input={},peer='10.42.9.2',origin='http://10.42.9.1:43871',ip='10.42.9.1',host=ip+':43871'){const req={method:'POST',url:'/trusted/'+path,headers:{origin,host,'content-type':'application/json',cookie:token},socket:{remoteAddress:peer,localAddress:ip},setEncoding(){},async *[Symbol.asyncIterator](){yield JSON.stringify(input)}};const res=Object.assign(new EventEmitter(),{setHeader(k,v){if(k==='Set-Cookie'){assert.match(v,/HttpOnly; SameSite=Strict; Path=\/trusted\//);assert.equal(v.includes('; Secure'),origin.startsWith('https:'));token=v.split(';')[0]}},chunks:[],write(raw){if(raw.trim())this.chunks.push(JSON.parse(raw))},writeHead(n){this.status=n},end(raw){this.ended=true;this.data=raw&&JSON.parse(raw);this.emit('finish')}});await servers[host.endsWith(':43873')?ip+':43873':ip].handle(req,res);return res}
await mod.onStart(ctx);queueSocket.emit('data','{"t":"push","name":"hostHello","payload":{"version":3}}\n');
try{
 assert.equal(Object.keys(servers).length,0);
 await assert.rejects(rpc.prepare({endpoint:'bad\n[Peer]',port:51820}));
 const profiles=await rpc.prepare({endpoint:'vpn.example.org',port:51820});
 try{for(const f of ['Pocketwerk.conf','Phone.html','qrcode.js'])assert.equal(statSync(profiles.folder+'/'+f).mode&511,384);
 assert.ok(!JSON.stringify(profiles).includes('PrivateKey'));
 assert.ok(readFileSync(profiles.folder+'/Pocketwerk.conf','utf8').includes(profiles.peer+'/32'));
 }finally{await rpc.clearProfiles()}
 assert.ok(!existsSync(profiles.folder));
 const c={mode:'WireGuard',mac:ip,peer:'10.42.9.2',full:true};
 await assert.rejects(rpc.configure({...c,peer:'8.8.8.8'}));
 await assert.rejects(rpc.configure({...c,mac:'10.42.9.4'}));
 assert.equal((await rpc.discover())[0].mobile,true);
 for(const peer of ['100.70.1.3','100.70.1.4'])await assert.rejects(rpc.configure({mode:'Tailscale',mac:'100.70.1.1',peer,full:false}),/not online/);
 const single=await rpc.configure({mode:'Tailscale',mac:'100.70.1.1',peer:'100.70.1.2',full:false});assert.ok(servers['100.70.1.1'].listening);
 assert.match(single.link,/^http:\/\/100\.70\.1\.1:43871\/#pair=[a-f0-9]{48}$/);
 const scan=peer=>post('pair',{code:single.link.split('=')[1]},peer,'http://100.70.1.1:43871','100.70.1.1');
 assert.equal((await scan('100.70.1.3')).status,403);
 assert.equal((await scan('100.70.1.2')).status,200);
 assert.equal((await scan('100.70.1.2')).status,401);
 assert.equal((await rpc.control()).expires,0);
 const secure={mode:'Tailscale',mac:'100.70.1.1',peer:'100.70.1.2',full:false,https:true};
 certOK=false;await assert.rejects(rpc.configure(secure),/HTTPS unavailable/);
 assert.equal((await rpc.control()).phone,'http://100.70.1.1:43871');certOK=true;
 const dns='phone.test.ts.net',upHost=dns+':43873',oldOrigin='http://'+secure.mac+':43871';
 const oldPost=(path,body={})=>post(path,body,secure.peer,oldOrigin,secure.mac);
 const upPost=(path,body={},peer=secure.peer)=>post(path,body,peer,'https://'+upHost,secure.mac,upHost);
 const revoked=(await oldPost('upgrade',{dns})).data.link;
 await rpc.disconnect({all:true});
 assert.equal(servers[secure.mac+':43873'].listening,false);
 assert.equal((await upPost('exchange',{code:revoked.split('=')[1]})).status,403);
 const fresh=await rpc.pairDevice();assert.equal((await oldPost('pair',{code:fresh.link.split('=')[1]})).status,200);
 const oldToken=token;
 token='';assert.equal((await oldPost('upgrade',{dns})).status,401);token=oldToken;
 assert.equal((await oldPost('upgradeName')).data.dns,dns);
 assert.equal((await oldPost('upgrade',{dns:'wrong.test.ts.net'})).status,503);
 const handoff=(await oldPost('upgrade',{dns})).data.link;
 assert.ok(handoff.startsWith('https://'+upHost+'/#upgrade='));
 const proof={code:handoff.split('=')[1]};
 assert.equal((await upPost('exchange',proof,'100.70.1.3')).status,403);
 assert.equal((await upPost('exchange',{code:'bad'})).status,403);
 assert.equal((await upPost('snapshot')).status,403);
 assert.equal((await upPost('exchange',proof)).status,200);
 const secureToken=token;assert.notEqual(secureToken,oldToken);
 assert.equal((await upPost('exchange',proof)).status,403);
 token=oldToken;assert.equal((await upPost('confirmUpgrade')).status,403);
 assert.equal((await oldPost('snapshot')).status,200);
 token=secureToken;assert.equal((await upPost('confirmUpgrade')).status,200);
 assert.equal((await upPost('snapshot')).status,200);
 assert.equal((await rpc.control()).phone,'https://'+upHost);
 assert.equal((await rpc.control()).devices.length,1);
 assert.equal(servers[secure.mac].listening,false);
 token=oldToken;assert.equal((await upPost('snapshot')).status,401);token=secureToken;
 mod.onStop();mod=boot();await mod.onStart(ctx);await new Promise(r=>setImmediate(r));
 queueSocket.emit('data','{"t":"push","name":"hostHello","payload":{"version":3}}\n');
 assert.equal((await upPost('snapshot')).status,200);
 assert.equal((await rpc.control()).phone,'https://'+upHost);
 assert.equal((await upPost('subscriptions',{action:'list'})).status,404);
 assert.equal((await upPost('models',{id:'visible'})).status,404);
 const secureQR=await rpc.configure({...secure,full:true}),name='phone.test.ts.net:43871';
 assert.ok(secureQR.link.startsWith('https://'+name+'/#pair='));
 const pairTLS=(peer,origin)=>post('pair',{code:secureQR.link.split('=')[1]},peer,origin,secure.mac,name);
 assert.equal((await pairTLS(secure.peer,'http://'+name)).status,403);
 assert.equal((await pairTLS('100.70.1.3','https://'+name)).status,403);
 assert.equal((await pairTLS(secure.peer,'https://'+name)).status,200);
 const subs=async body=>post('subscriptions',body,secure.peer,'https://'+name,secure.mac,name);
 const result=await subs({action:'list'});assert.equal(result.status,200);assert.doesNotMatch(JSON.stringify(result.data),/secret-id|private/);
 const accountRef=result.data.accounts[0].ref;
 assert.equal((await subs({action:'start',ref:'bad'})).status,403);
 const start=await subs({action:'start',ref:accountRef});assert.equal(start.status,200);assert.ok(start.data.flow);assert.ok(!start.data.sessionId);
 const complete={action:'complete',flow:start.data.flow,callback:'http://127.0.0.1:1455/auth/callback?state=demo&code=test'};
 assert.equal((await subs({...complete,callback:complete.callback.replace('demo','other')})).status,400);
 assert.deepEqual((await subs(complete)).data,{connected:true});assert.equal((await subs(complete)).status,409);
 await rpc.configure({...c,full:false});assert.ok(!servers['100.70.1.1'].listening);
 await rpc.pairDevice({manual:true});assert.equal((await post('pair',{code})).status,200);
 assert.equal((await post('act',{kind:'send'})).status,404);
 assert.equal((await post('snapshot')).data.bots,undefined);
 await rpc.configure(c);
 const status=async(path,data,n)=>{const r=await post(path,data);assert.equal(r.status,n,path);return r.data};
 assert.equal((await post('snapshot',{},'192.168.1.5')).status,403);assert.equal((await post('pair',{},'10.42.9.2','https://example.org')).status,403);
 await status('snapshot',{},401);const qr=await rpc.pairDevice();assert.ok(qr.link.startsWith('http://'+host+'/#pair='));code=qr.link.split('=')[1];assert.equal(code.length,48);await status('pair',{code},200);assert.equal(token.length,73);
 assert.ok(!JSON.stringify(store.get('trustedDevices')).includes(token.slice(9)));
 const restart=async()=>{mod.onStop();mod=boot();await mod.onStart(ctx);queueSocket.emit('data','{"t":"push","name":"hostHello","payload":{"version":3}}\n')};
 await restart();await status('snapshot',{},200);await status('pair',{code},401);
 const previous=queueSocket;previous.emit('close');
 await status('snapshot',{},503);
 await status('stream',{id:'visible'},503);
 await new Promise(resolve=>setTimeout(resolve,5100));
 assert.notEqual(queueSocket,previous);
 const write=queueSocket.write;let held;
 queueSocket.write=line=>{held=line};
 queueSocket.emit('data','{"t":"push","name":"hostHello","payload":{"version":3}}\n');
 await status('chat',{id:'visible'},503);await status('thread',{id:'visible'},503);
 queueSocket.write=write;queueSocket.write(held);
 await status('chat',{id:'visible'},200);await status('chat',{id:'archived'},404);
 const savedEvents=events.splice(0);
 const transcripts=async()=>[(await status('chat',{id:'visible'},200)).messages,await status('thread',{id:'visible'},200)];
 disk=[{type:'turn.started',seq:0,text:'Saved question',typed:true},
  {type:'assistant.delta',seq:1,text:'Saved answer',private:'not for mobile'},{type:'turn.finished',seq:2,status:'completed'}];
 const count=reads;
 await status('chat',{id:'hidden'},404);await status('thread',{id:'archived'},404);
 store.set('history',false);for(const list of await transcripts())assert.equal(list[0].role,'Pocketwerk');
 assert.equal(reads,count);store.set('history',true);
 for(const list of await transcripts()){
  assert.deepEqual(list.map(m=>m.text),['Saved question','Saved answer']);
  assert.ok(!JSON.stringify(list).includes('not for mobile'));
 }
 assert.deepEqual((await status('thread',{id:'visible'},200)).map(m=>m.seq),[0,1]);
 const cold=await post('stream',{id:'visible'});
 assert.equal(cold.chunks[0].messages.at(-1).text,'Saved answer');
 events.push(...disk,{type:'turn.replied',seq:3,text:'Live reply'});notify('visible');
 await new Promise(resolve=>setTimeout(resolve,220));
 assert.equal(cold.chunks.at(-1).messages.at(-1).text,'Live reply');cold.emit('close');
 events.length=0;onRead=()=>store.set('history',false);
 await status('chat',{id:'visible'},404);onRead=null;store.set('history',true);
 disk=null;await status('chat',{id:'visible'},503);
 disk=[];for(const list of await transcripts())assert.deepEqual(list,[]);
 events.push({type:'turn.started',text:'kept',typed:true},{type:'assistant.delta',text:'before'},
  {type:'turn.replied',text:'quick'},{type:'assistant.delta',text:'after'},{type:'turn.finished',status:'completed'},
  {type:'turn.started',text:'removed'},...Array(45).fill({type:'turn.steered',text:'gone'}),
  {type:'turn.finished',status:'cancelled',withdrawn:true});
 for(const list of await transcripts())assert.deepEqual(list.map(m=>m.text),['kept','before','quick','after']);
 const origins=[{typed:true},{intent:{kind:'bot'}},{intent:{kind:'routine'}},{intent:{kind:'thread'}},
  {external:{modId:'external',meta:{private:true}}},{intent:{kind:'trigger'}},{}];
 events.splice(0,events.length,...origins.map((origin,i)=>({type:i?'turn.steered':'turn.started',text:'hello',...origin})));
 for(const list of await transcripts()){
  assert.deepEqual(list.map(m=>m.role),['You','Bot','Schedule','Thread','External','Automation','Prompt']);
  assert.ok(list.every(m=>m.prompt));assert.ok(!JSON.stringify(list).includes('private'));
 }
 rows[1].running=false;
 for(const phase of ['context-full','step-limit','interrupted']){
  events.push({type:'turn.finished',status:phase});
  assert.equal((await status('snapshot',{},200)).threads[0].phase,phase);
 }
 rows[1].running=true;
 events.splice(0,events.length,...savedEvents);
 const s=await status('snapshot',{},200);assert.equal(s.threads.length,1);assert.equal(s.bots.length,1);assert.equal(s.threads[0].botName,"Scout");
 rows.push({id:'child',workspaceId:'a',startedBy:'visible'},{id:'orphan',workspaceId:'a',startedBy:'archived'});
 await restart();
 const family=(await status('snapshot',{},200)).threads;
 assert.equal(family.find(t=>t.id==='child').parentId,'visible');
 assert.equal(family.find(t=>t.id==='orphan').parentId,undefined);
 rows.splice(-2);await restart();
 await status('subscriptions',{action:'start',ref:accountRef},403);
 for(const id of ['hidden','archived','bot'])await status('models',{id},403);
 const available=await status('models',{id:'visible'},200);assert.equal(available.limit,800);assert.equal(available.models.length,2);
 const switchTo={id:'visible',modelId:'two',previous:'one',confirmDefault:true};
 await status('models',switchTo,409);assert.equal(change,undefined);
 const original=ctx.threads.running;ctx.threads.running=()=>false;
 await status('models',{...switchTo,modelId:'missing'},403);
 await status('models',{...switchTo,confirmDefault:false},403);
 await status('models',switchTo,200);assert.deepEqual(change,{type:'settings.selectModel',threadId:'visible',modelId:'two'});ctx.threads.running=original;
 events.push({type:'context.updated',contextTokens:321});assert.equal((await status('chat',{id:'visible'},200)).used,321);events.pop();
 const emitQueue=(name,payload)=>queueSocket.emit('data',JSON.stringify({t:'push',name,payload})+'\n');
 assert.deepEqual(s.threads.map(t=>t.id),['visible']);await status('chat',{id:'archived'},404);
 const queued=[{text:'next',attachments:[{name:'file.txt',id:'../../wrong.txt',path:'/private'}]},{text:'another',attachments:[]}];
 emitQueue('queueChanged',{threadId:'visible',queued});
 assert.deepEqual((await status('chat',{id:'visible'},200)).queued,[{text:'next',files:[{name:'file.txt',ref:null}]},{text:'another',files:[]}]);
 await status('queuedPreview',{id:'visible',ref:'../../wrong.txt'},404);
 await status('queuedPreview',{id:'hidden',ref:'anything'},404);
 store.set('history',false);assert.equal((await status('chat',{id:'visible'},200)).queued,undefined);store.set('history',true);
 emitQueue('queueChanged',{threadId:'visible',queued:[]});assert.deepEqual((await status('chat',{id:'visible'},200)).queued,[]);
 const tid='11111111-1111-4111-8111-111111111111',ref='22222222-2222-4222-8222-222222222222.txt';
 rows.push({id:tid,workspaceId:'a'});emitQueue('appStateChanged',{});await new Promise(r=>setTimeout(r,350));
 emitQueue('queueChanged',{threadId:tid,queued:[{text:'read',attachments:[{id:ref,name:'test.txt'}]}]});
 assert.deepEqual(await status('queuedPreview',{id:tid,ref},200),{text:'test'});
 await status('queuedPreview',{id:tid,ref:'other.txt'},404);
 emitQueue('queueChanged',{threadId:tid,queued:[]});await status('queuedPreview',{id:tid,ref},404);rows.pop();
 const pageCall='call_b3c11631930c4c16b5bc96ebabf2b80c';
 events.push({type:'tool.started',callId:pageCall,tool:'show_page',input:{title:'A preview',html:'private',pages:[{file:'expanded.html',label:'Demo'}]}},{type:'tool.finished',callId:pageCall,ok:true});
 const pageChat=await status('chat',{id:'visible'},200);assert.equal(pageChat.gallery[0].key,'7a353c33652d35f5');assert.equal(pageChat.messages.at(-1).page.title,'A preview');assert.ok(!JSON.stringify(pageChat).includes('private'));
 await status('page',{id:'hidden',key:'7a353c33652d35f5',index:0},404);await status('page',{id:tid,key:'../bad',index:0},404);
 events.splice(-2);
 const beforePreview=events.length;
 events.push({type:'turn.started',text:'Show the queue'},{type:'tool.started',tool:'call_tool',callId:pageCall},{type:'tool.started',tool:'display.show_page',callId:pageCall,input:{title:'Queue layouts'}},{type:'tool.finished',callId:pageCall,ok:true},{type:'assistant.delta',text:'Try both.'});
 for(let i=0;i<95;i++)events.push({type:'tool.started',tool:'run_script',callId:String(i)},{type:'tool.finished',callId:String(i),ok:true});
 for(let i=0;i<41;i++)events.push({type:'turn.started',text:'Another turn'});
 const history=(await status('chat',{id:'visible'},200)).messages;
 const pos=history.findIndex(m=>m.page?.title==='Queue layouts');assert.equal(history[pos-1].text,'Show the queue');assert.equal(history[pos+1].text,'Try both.');assert.equal(history.filter(m=>m.page).length,1);
 events.push({type:'tool.started',tool:'show_page',callId:'new-build',input:{title:'Latest only'}},{type:'tool.finished',callId:'new-build',ok:true});
 const latest=await status('chat',{id:'visible'},200);assert.deepEqual(latest.gallery.map(m=>m.title),['Latest only','Queue layouts']);assert.deepEqual(latest.messages.filter(m=>m.page).map(m=>m.page.key),[pageChat.gallery[0].key,latest.gallery[0].key]);assert.notEqual(latest.gallery[0].key,pageChat.gallery[0].key);
 events.length=beforePreview;
 const message={kind:'message',text:'hello'};await status('act',{...message,id:'hidden'},403);await status('act',{...message,workspaceId:'b'},403);
 assert.deepEqual(await status('act',{...message,workspaceId:'a'},200),{id:'created',queued:false});await status('act',{...message,id:'bot'},200);assert.deepEqual(await status('act',{...message,id:'visible',file:{name:'ok.txt',bytes:'b2s='}},200),{id:'visible',queued:true});
 assert.deepEqual(delivered.map(d=>d[0]),['created','bot','visible']);assert.equal(delivered[2][1].attachments[0].name,'ok.txt');
 const chat=await status('chat',{id:'visible'},200);const answer={id:'visible',kind:'decision',decision:'approve',...chat.requests[0]};await status('act',{...answer,detail:'changed'},409);await status('act',answer,200);await status('act',answer,409);assert.equal(decided.length,1);events.push({type:'approval.resolved',requestId:'pending'});assert.equal((await status('chat',{id:'visible'},200)).requests.length,0);
 const questions=[{type:'choice',prompt:'Pick',options:[{label:'A'},{label:'B'}],multiple:true},{type:'confirm',prompt:'Okay?'},{type:'text',prompt:'Name?'}];
 events.push({type:'tool.started',callId:'tool',tool:'run_script'},{type:'tool.started',callId:'tool',tool:'run_script',input:{title:'Test step',code:'private'}},{type:'approval.request',requestId:'q',action:{kind:'question',questions}});
 const stream=await post('stream',{id:'visible'});assert.equal(stream.status,200);assert.equal(stream.chunks[0].messages.filter(m=>m.role==='step').length,1);assert.equal(stream.chunks[0].messages.at(-1).text,'Test step');assert.ok(!JSON.stringify(stream.chunks).includes('private'));
 const req=stream.chunks[0].requests[0];const reply={id:'visible',kind:'answer',requestId:req.requestId,detail:req.detail,answers:[{choices:['A','B']},{yes:false},{text:'Sam'}]};
 await status('act',{...reply,kind:'decision',decision:'approve'},403);await status('act',{...reply,answers:[{choices:['Injected']},{yes:true},{text:'Sam'}]},400);await status('act',reply,200);assert.deepEqual(decided.at(-1).revised,{kind:'question',questions,answers:reply.answers});await status('act',reply,409);
 events.push({type:'approval.resolved',requestId:'q'},{type:'tool.finished',callId:'tool',ok:true,output:'private',summary:'Done'},{type:'assistant.delta',text:'Hello'},{type:'assistant.delta',text:' world'});notify('visible');await new Promise(r=>setTimeout(r,250));assert.equal(stream.chunks.at(-1).messages.at(-1).text,'Hello world');assert.equal(stream.chunks.at(-1).requests.length,0);assert.ok(!JSON.stringify(stream.chunks).includes('private'));await status('stream',{id:'hidden'},404);
 events.push({type:'approval.request',requestId:'reject',action:{kind:'exec',command:'echo no'}});
 const reject=(await status('chat',{id:'visible'},200)).requests[0];await status('act',{id:'visible',kind:'decision',decision:'deny',...reject},200);assert.equal(decided.at(-1).decision,'reject');
 await status('act',{kind:'router',port:123},400);const pair=async()=>{await rpc.pairDevice({manual:true});assert.equal(code.length,8);await status('pair',{code},200)};
 await rpc.disconnect({id:rpc.control().devices[0].id});assert.equal(stream.ended,true);await restart();await status('snapshot',{},401);
 await pair();const old=token;await status('logout',{},200);token=old;await restart();await status('snapshot',{},401);
 await pair();store.get('trustedDevices')[0].until=Date.now()-1000;await restart();await status('snapshot',{},401);
 await pair();await rpc.disconnect({all:true});await restart();await status('snapshot',{},401);await pair();await status('act',{kind:'disable',confirm:true},200);assert.equal(servers[ip].listening,false);assert.equal(store.get('trustedDevices').length,0);console.log('VPN isolation, pairing, access scope, attachment, messaging, approval, revocation and shutdown checks passed');
}finally{mod.onStop()}
