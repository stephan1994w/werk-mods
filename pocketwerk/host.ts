import {gunzipSync} from 'node:zlib';
import {readdirSync} from 'node:fs';
import {createConnection} from 'node:net';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {openSync,closeSync,fstatSync,realpathSync,constants} from 'node:fs';
import {execFile} from 'node:child_process';
import {existsSync} from 'node:fs';
import {createServer} from 'node:http';
import {createHash, randomBytes, randomInt} from 'node:crypto';
import {readFileSync} from 'node:fs';


// Personal EE Hub setup. Never map Pocketwerk's web port or change another rule.
const mappingKey='<NewRemoteHost></NewRemoteHost><NewExternalPort>51822</NewExternalPort><NewProtocol>UDP</NewProtocol>';
const mappingName='Pocketwerk-WireGuard';
const day=86400;
let stopRenewal;
async function homeMac(){
  const run=(bin,args)=>new Promise(resolve=>execFile(bin,args,{timeout:3000,maxBuffer:4000000},(err,out)=>resolve(err?'':out)));
  const [route,arp,ip,sockets,tunnels]=await Promise.all([
    run('/sbin/route',['-n','get','default']),run('/usr/sbin/arp',['-n','192.168.1.254']),
    run('/usr/sbin/ipconfig',['getifaddr','en0']),run('/usr/sbin/netstat',['-anv','-p','udp']),run('/sbin/ifconfig',[])
  ]);
  if(!route.includes('gateway: 192.168.1.254\n')||!route.includes('interface: en0\n')||!arp.includes('at HOME_ROUTER_MAC on en0 '))return '';
  if(!/^udp4\s+0\s+\d+\s+\*\.51820\s+.*WireGuardNetwork:/m.test(sockets)||!tunnels.includes('inet 10.77.38.1 -->'))return '';
  return /^192\.168\.1\.(?:[1-9]\d?|1\d\d|2[0-4]\d|25[0-3])$/.test(ip.trim())?ip.trim():'';
}
async function hub(action,fields,signal){
  const type='urn:schemas-upnp-org:service:WANIPConnection:1';
  const response=await fetch('http://192.168.1.254:5000/ctl/IPConn',{
    method:'POST',redirect:'error',signal:AbortSignal.any([signal,AbortSignal.timeout(5000)]),
    headers:{'Content-Type':'text/xml; charset="utf-8"',SOAPAction:'"'+type+'#'+action+'"'},
    body:'<?xml version="1.0"?><s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" s:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/"><s:Body><u:'+action+' xmlns:u="'+type+'">'+fields+'</u:'+action+'></s:Body></s:Envelope>'
  });
  const xml=await response.text();
  if(action==='GetSpecificPortMappingEntry'&&response.status===500&&xml.includes('<errorCode>714</errorCode>'))return null;
  if(!response.ok||!xml.includes('<u:'+action+'Response'))throw Error('Hub did not confirm '+action);
  return xml;
}
async function maintainLease(ip,request,force=false){
  async function read(){
    const xml=await request('GetSpecificPortMappingEntry',mappingKey);
    if(xml===null)return null;
    for(const [key,value] of Object.entries({InternalClient:ip,InternalPort:51820,Enabled:1,PortMappingDescription:mappingName})){
      if(!xml.includes('<New'+key+'>'+value+'</New'+key+'>'))throw Error('Mapping differs; left untouched');
    }
    const seconds=Number(xml.match(/<NewLeaseDuration>(\d+)<\/NewLeaseDuration>/)?.[1]);
    if(!Number.isSafeInteger(seconds))throw Error('Unknown lease duration');
    return seconds;
  }
  const before=await read();
  if(before===0||(!force&&before>=2*day))return {seconds:before,renewed:false};
  await request('AddPortMapping',mappingKey+'<NewInternalPort>51820</NewInternalPort><NewInternalClient>'+ip+'</NewInternalClient><NewEnabled>1</NewEnabled><NewPortMappingDescription>'+mappingName+'</NewPortMappingDescription><NewLeaseDuration>604800</NewLeaseDuration>');
  const seconds=await read();
  if(seconds===null||(seconds!==0&&seconds<2*day))throw Error('Renewal not verified');
  return {seconds,renewed:true};
}
function startRenewal(ctx){
  let timer,controller,stopped=false,status={state:'paused'};
  const enabled=()=>ctx.storage.get('renewWireGuard')!==false;
  async function check(force=false){
    if(stopped||!enabled())return;
    const current=controller=new AbortController();
    let delay=3600000;
    try{
      const ip=await homeMac();
      if(current.signal.aborted)return;
      if(!ip){status={state:'waiting for home Wi-Fi and WireGuard'};delay=300000;return}
      const result=await maintainLease(ip,(action,fields)=>hub(action,fields,current.signal),force);
      if(current.signal.aborted)return;
      status={state:'verified',expires:result.seconds?new Date(Date.now()+result.seconds*1000).toISOString():null};
      if(result.renewed)ctx.log.info('Verified renewed WireGuard UDP 51822 lease');
    }catch(e){
      if(current.signal.aborted)return;
      status={state:'not verified'};ctx.log.warn('WireGuard lease: '+e.message);
    }finally{
      if(!stopped&&!current.signal.aborted&&enabled())timer=setTimeout(check,delay);
    }
  }
  leaseInfo=()=>({enabled:enabled(),...status});
  refreshLease=async()=>{if(!enabled()||stopped)return;clearTimeout(timer);controller?.abort();await check(true)};
  ctx.rpc.handle('wireGuardLease',leaseInfo);
  ctx.ui.registerCommand({id:'renewal',title:'Pocketwerk: Manage WireGuard renewal',icon:'shield',run:async()=>{
    const on=enabled();
    if(!await ctx.ui.confirm({title:on?'Pause WireGuard renewal?':'Resume WireGuard renewal?',message:'UDP 51822: '+status.state+'. Pausing does not remove the current rule. It will expire on the Hub.',confirmLabel:on?'Pause':'Resume',cancelLabel:'Cancel'}))return;
    ctx.storage.set('renewWireGuard',!on);clearTimeout(timer);controller?.abort();status={state:'paused'};
    if(!on)await check();
  }});
  void check();
  return ()=>{stopped=true;clearTimeout(timer);controller?.abort()};
}

import {networkInterfaces} from 'node:os';

const phoneHost='10.77.38.1:43871',phoneOrigin='http://'+phoneHost;
let phoneServer,phoneTimer,leaseInfo,refreshLease,stopPhone,disablePhone;
function pixelSocket(socket){
  return socket.localAddress==='10.77.38.1'&&socket.remoteAddress==='10.77.38.2';
}
function startPhone(ctx,handle){
  let stopped=false;
  const close=()=>{
    const old=phoneServer;phoneServer=undefined;
    old?.close();old?.closeAllConnections();
    if(pairing?.origin===phoneOrigin)pairing=undefined;
    if(ctx.storage.get('phoneOff'))forgetPhones();
  };
  function watch(){
    const tunnel=Object.entries(networkInterfaces()).some(([name,addresses])=>/^utun\d+$/.test(name)&&addresses?.some(a=>a.address==='10.77.38.1'));
    if(stopped||!tunnel||ctx.storage.get('phoneOff')){if(phoneServer)close();return}
    if(phoneServer)return;
    const listener=phoneServer=createServer((req,res)=>{
      if(listener!==phoneServer||!pixelSocket(req.socket)){res.writeHead(403);return res.end()}
      return handle(req,res);
    });
    listener.requestTimeout=20000;
    listener.on('error',()=>{if(phoneServer===listener){close();ctx.log.warn('WireGuard listener unavailable')}});
    listener.listen(43871,'10.77.38.1');
  }
  disablePhone=()=>{ctx.storage.set('phoneOff',true);close()};
  watch();phoneTimer=setInterval(watch,10000);
  ctx.ui.registerCommand({id:'phone-access',title:'Pocketwerk: Manage Pixel access',icon:'smartphone',run:async()=>{
    const off=!!ctx.storage.get('phoneOff');
    if(!await ctx.ui.confirm({title:off?'Enable Pixel access?':'Disable Pixel access?',message:'Only the WireGuard phone listener and its sessions are affected. WireGuard itself remains separate.',confirmLabel:off?'Enable':'Disable'}))return;
    ctx.storage.set('phoneOff',!off);watch();
  }});
  stopPhone=()=>{stopped=true;clearInterval(phoneTimer);close()};
}

function questionReply(questions,input){
  if(input.skip===true)return {kind:'question',questions,skipped:true};
  if(!Array.isArray(input.answers)||input.answers.length!==questions.length)throw Error('Missing answers');
  const answers=questions.map((q,i)=>{
    const a=input.answers[i];
    if(!a||typeof a!=='object')throw Error('Missing answer');
    const text=typeof a.text==='string'?a.text.trim():'';
    if(text.length>8000)throw Error('Answer too long');
    if(q.type==='confirm'&&typeof a.yes==='boolean'&&!text)return {yes:a.yes};
    if(q.type==='choice'){
      const choices=[...new Set(a.choices??[])];
      const count=choices.length+Number(!!text);
      if(!count||(!q.multiple&&count!==1)||choices.some(x=>!q.options.some(o=>o.label===x)))throw Error('Invalid choice');
      return {...choices.length?{choices}:{},...text?{text}:{}};
    }
    if(!text||!['confirm','text'].includes(q.type))throw Error('Invalid text');
    return {text};
  });
  return {kind:'question',questions,answers};
}
// Passive host API v3 push listener. Never invoke RPC methods or forward the socket.
const queues=new Map();
let stopQueues,queueConnected=false;
function queueAllowed(ctx,id){
 if(ctx.storage.get('history')===false||ctx.storage.get('phoneOff'))return false;
 const spaces=new Set(spacesFor(ctx).filter(w=>w.enabled).map(w=>w.id));
 return ctx.workspace.threads().some(t=>t.id===id&&spaces.has(t.workspaceId))||ctx.bots.all().some(b=>b.threadId===id);
}
function queueUpdate(ctx,p){
 const id=p?.threadId;
 if(typeof id!=='string'||!Array.isArray(p.queued))return;
 queues.delete(id);
 if(p.queued.length&&queueAllowed(ctx,id)){
  const items=p.queued.filter(q=>q&&!q.steering&&!q.interrupting&&typeof q.text==='string').slice(0,100).map(q=>({
   text:q.text.slice(0,12000),files:(Array.isArray(q.attachments)?q.attachments:[]).slice(0,20).map(a=>{
    const name=String(a?.name||'Attachment').split(/[\\/]/).pop().slice(0,200);
    const ref=typeof a?.id==='string'&&/^[a-f0-9-]{36}\.(png|jpg|jpeg|webp|txt|md|csv|json)$/i.test(a.id)?a.id:null;
    return {name,ref};
   })
  }));
  if(items.length)queues.set(id,items);
 }
 for(const v of viewers)if(v.id===id)v.wake();
}
function watchQueues(ctx){
 let socket,timer,closed=false;
 const connect=()=>{
  let buffer='',hello=false,skip=false;
  socket=createConnection(join(homedir(),'Library/Application Support/n8n Werk/host.sock'));
  socket.setEncoding('utf8');
  socket.on('data',chunk=>{
   if(closed)return;
   const parts=chunk.split('\n');
   for(let i=0;i<parts.length;i++){
    if(!skip)buffer+=parts[i];
    if(buffer.length>4000000){skip=true;buffer=''}
    if(i===parts.length-1)break;
    const line=buffer;buffer='';if(skip){skip=false;continue}
    if(hello&&!line.includes('"queueChanged"'))continue;
    try{
     const p=JSON.parse(line);if(p.t!=='push')continue;
     if(!hello){hello=p.name==='hostHello'&&p.payload?.version===3;queueConnected=hello;if(!hello)return socket.destroy()}
     else if(p.name==='queueChanged')queueUpdate(ctx,p.payload);
    }catch{}
   }
  });
  socket.on('error',()=>socket.destroy());
  socket.on('close',()=>{if(closed)return;queueConnected=false;queues.clear();for(const v of viewers)v.wake();timer=setTimeout(connect,5000)});
 };
 connect();return ()=>{closed=true;clearTimeout(timer);socket?.destroy();queues.clear();queueConnected=false};
}
function queuedPreview(ctx,id,ref,send){
 if(!queueAllowed(ctx,id)||!ref||!/^[a-f0-9-]{36}$/i.test(id)||!queues.get(id)?.some(q=>q.files.some(f=>f.ref===ref)))return send(404);
 // Only UUID-named copies in the thread's own directory, never the original path.
 const root=join(homedir(),'Library/Application Support/n8n Werk/threads');
 const dir=join(root,id);let fd;
 try{
  if(realpathSync(dir)!==dir)return send(404);
  fd=openSync(join(dir,ref),constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
  const stats=fstatSync(fd),ext=ref.split('.').pop().toLowerCase();
  const mime=({png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp'})[ext];
  if(!stats.isFile()||stats.nlink!==1||stats.size>(mime?3145728:262144))return send(413);
  const bytes=readFileSync(fd);
  if(mime)return send(200,{mime,bytes:bytes.toString('base64')});
  if(bytes.includes(0))return send(415);
  return send(200,{text:new TextDecoder('utf-8',{fatal:true}).decode(bytes)});
 }catch{return send(404)}finally{if(fd!==undefined)closeSync(fd)}
}
function pageKey(id){return [2166136261,84696351].map(seed=>{let n=seed;for(let i=0;i<id.length;i++)n=Math.imul(n^id.charCodeAt(i),16777619)>>>0;return n.toString(16).padStart(8,'0')}).join('')}
// Derive the catalog only from successful page calls in this authorized thread.
function pageCatalog(ctx,id){
 const calls=new Map(),pages=[];
 if(ctx.storage.get('history')===false)return pages;
 for(const e of ctx.threads.events(id)??[]){
  if(typeof e.callId!=='string')continue;
  if(e.type==='tool.started'&&/(^|[.:/])show_page$/.test(e.tool)&&e.input?.title)calls.set(e.callId,e.input);
  if(e.type!=='tool.finished'||!calls.has(e.callId)||e.ok===false||e.denied)continue;
  const input=calls.get(e.callId);calls.delete(e.callId);
  const key=pageKey(e.callId),title=String(input.title).slice(0,220);
  const list=Array.isArray(input.pages)&&input.pages.length?input.pages:[{file:'index.html',label:title}];
  const files=list.filter(x=>typeof x?.file==='string'&&/^[a-z0-9 _./-]+[.]html?$/i.test(x.file)&&!x.file.includes('..')&&!x.file.startsWith('/')).slice(0,24).map(x=>({file:x.file.replace(/^\.\//,''),label:String(x.label||title).slice(0,120),width:Number(x.width)||0}));
  if(files.length)pages.push({key,title,files});
 }
 return pages;
}
function safePageFile(path,limit){
 if(realpathSync(path)!==path)throw Error('not a saved page');
 const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
 try{const stat=fstatSync(fd);if(!stat.isFile()||stat.size>limit)throw Error('size');return readFileSync(fd)}finally{closeSync(fd)}
}
function servePage(ctx,input,send){
 const {id,key,index}=input;
 if(!queueAllowed(ctx,id)||!/^[a-f0-9-]{36}$/i.test(id)||!Number.isInteger(index))return send(404);
 const page=pageCatalog(ctx,id).find(p=>p.key===key)?.files[index];if(!page)return send(404);
 const base=join(homedir(),'Library/Application Support/n8n Werk'),root=join(base,'threads',id,'previews',key);
 try{
  if(input.thumbnail){
   const dir=root+'.thumbs',file=readdirSync(dir).find(n=>n.startsWith(page.file+'.')&&/[.]\d+[.]png$/.test(n));
   if(!file)return send(404);
   return send(200,{png:safePageFile(join(dir,file),1800000).toString('base64')});
  }
  const manifest=JSON.parse(safePageFile(join(root,'manifest.json'),1000000).toString());
  if(manifest.version!==1||!Object.hasOwn(manifest.files,page.file))return send(404);
  let remaining=12582912;const assets=[];
  for(const [name,meta] of Object.entries(manifest.files)){
   if(!/^[a-f0-9]{64}$/.test(meta.sha256)||!Number.isSafeInteger(meta.size)||meta.size<0||name.includes('..')||name.startsWith('/')||!/[.](html?|css|m?js|png|jpe?g|gif|webp|svg|woff2?|ttf|json|ico|avif)$/i.test(name))continue;
   if(name!==page.file&&/[.]html?$/i.test(name))continue;
   if(assets.length>=300||meta.size>remaining)return send(413);
   const data=gunzipSync(safePageFile(join(base,'preview-assets',meta.sha256+'.gz'),13000000),{maxOutputLength:Math.max(1,meta.size)});
   if(data.length!==meta.size||fingerprint(data)!==meta.sha256)return send(404);
   remaining-=data.length;assets.push([name,data.toString('base64')]);
  }
  return send(200,{file:page.file,assets});
 }catch{return send(404)}
}
function conversation(ctx,id){
  const running=ctx.threads.running(id);
  if(ctx.storage.get('history')===false)return {running,requests:[],messages:[{role:'Pocketwerk',text:'Messages disabled on Mac.'}]};
  const events=ctx.threads.events(id)??[],messages=[],tools=new Map();
  let reply,started,turn=0;
  const endSteps=()=>{for(const m of tools.values())if(m.status==='working')m.status='ended';tools.clear();cards.clear()};
  const cards=new Map(),gallery=pageCatalog(ctx,id).reverse(),byKey=new Map(gallery.map(p=>[p.key,p]));
  const short=(x,n=220)=>typeof x==='string'?x.slice(0,n):'';
  for(const e of events){
    if(e.type==='assistant.delta'&&typeof e.text==='string'){
      if(!reply){reply={role:'Werk',text:''};messages.push(reply)}
      reply.text+=e.text;
    }else if(e.type==='turn.started'||e.type==='turn.steered'){
      reply=null;
      if(e.type==='turn.started'){endSteps();started=e.at;turn=e.at??turn+1}
      if(e.typed!==false&&typeof e.text==='string')messages.push({role:'You',text:short(e.text,16000),files:e.attachments?.map(a=>short(a.name,120))});
    }else if(e.type==='tool.started'){
      reply=null;
      const tool=short(e.tool,80),label=short(e.input?.title)||tool.replaceAll('_',' ');
      // Werk can announce a call before the titled input arrives.
      const existing=e.callId!=null&&tools.get(e.callId);
      const step=existing||{role:'step',tool,text:label,status:'working',at:e.at,turn};
      if(existing&&e.input?.title)step.text=label;
      if(tool==='show_view'&&e.input?.spec&&JSON.stringify(e.input.spec).length<48000)cards.set(e.callId,e.input);
      tools.set(e.callId,step);if(!existing)messages.push(step);
    }else if(e.type==='tool.finished'){
      const step=tools.get(e.callId);
      if(step){
        step.status=e.denied?'declined':e.ok===false?'failed':'done';
        step.summary=short(e.summary,650);
        step.files=e.fileEdits?.slice(0,24).map(f=>short(f.path)).filter(Boolean);
        step.steps=e.scriptSteps?.slice(0,16).map(s=>short(s.title)||short(s.tool)).filter(Boolean);
        if(typeof e.callId==='string'&&byKey.size)step.page=byKey.get(pageKey(e.callId));
        if(e.ok&&cards.has(e.callId)){
          const {title,meta,status,source,spec}=cards.get(e.callId);
          step.card={title,meta,status,source,spec};
        }
        tools.delete(e.callId);
      }
    }else if(e.type==='turn.finished'){
      reply=null;started=undefined;
      endSteps();
      if(!['completed','success'].includes(e.status))messages.push({role:'status',text:e.status==='cancelled'?'Stopped':'Turn ended · '+short(e.status)});
    }

  }
  if(!running)endSteps();
  // Count conversation turns, not raw tool events. Retain older preview exchanges in place.
  const retained=new Set(gallery.map(p=>p.key));
  const cuts=[0];
  messages.forEach((m,i)=>{if(i&&m.role==='You')cuts.push(i)});
  const recent=cuts.at(-40)??0,visible=[];
  let skipped=false;
  for(const [i,start] of cuts.entries()){
    const exchange=messages.slice(start,cuts[i+1]);
    if(start<recent&&!exchange.some(m=>m.page&&retained.has(m.page.key))){skipped=true;continue}
    if(skipped&&visible.length)visible.push({role:'status',text:'Older messages omitted'});
    skipped=false;
    for(const m of exchange){
      if(m.role==='step'&&!m.page&&!m.card&&start<recent)continue;
      visible.push(m);
    }
  }
  for(const m of visible)if(m.text.length>64000)m.text='…'+m.text.slice(-64000);
  return {running,gallery,queued:queues.get(id)||[],started:running?started:undefined,requests:pending(ctx,id),messages:visible};
}
// Only send the changed tail. Never relay raw events, script bodies or tool output.
const viewers=new Set();
function liveChat(ctx,id,session,res){
  let previous=[],last='',timer,closed=false;
  const stop=()=>{if(closed)return;closed=true;clearInterval(heartbeat);clearTimeout(timer);viewers.delete(view);res.end()};
  const update=()=>{
    timer=undefined;
    try{
      if(closed)return;
      if(devices.get(session.token)!==session||session.until<=Date.now()||ctx.storage.get('phoneOff'))return stop();
      const spaces=new Set(spacesFor(ctx).filter(w=>w.enabled).map(w=>w.id));
      if(!ctx.workspace.threads().some(t=>t.id===id&&spaces.has(t.workspaceId))&&!ctx.bots.all().some(b=>b.threadId===id))return stop();
      if(res.writableNeedDrain)return;
      const {messages,...meta}=conversation(ctx,id);
      const rows=messages.map(m=>JSON.stringify(m)),key=JSON.stringify(meta);
      let from=0;
      while(from<rows.length&&rows[from]===previous[from])from++;
      if(key!==last||from!==previous.length||from!==rows.length){
        res.write(JSON.stringify({...meta,from,messages:messages.slice(from)})+'\n');
        previous=rows;last=key;
      }else res.write('\n');
    }catch{stop()}
  };
  const view={id,session,stop,wake(){if(!timer&&!closed)timer=setTimeout(update,140)}};
  const heartbeat=setInterval(()=>{clearTimeout(timer);update()},8000);
  const existing=[...viewers].filter(v=>v.session===session);
  if(existing.length>=3)existing[0].stop();
  viewers.add(view);res.on('close',stop);
  res.writeHead(200,{'Content-Type':'application/x-ndjson','Cache-Control':'no-store, no-transform'});update();
}

function pending(ctx,id){
  if(!ctx.threads.running(id)||ctx.storage.get('history')===false)return [];
  const requests=new Map();
  for(const e of ctx.threads.events(id)??[]){
    if(e.type==='turn.started'||e.type==='turn.finished')requests.clear();
    if(e.type==='approval.resolved')requests.delete(e.requestId);
    if(e.type==='approval.request'&&typeof e.requestId==='string'&&e.action)requests.set(e.requestId,e.action);
  }
  return [...requests].map(([requestId,action])=>{
    const detail=JSON.stringify(action,null,2);
    const questions=action.kind==='question'&&Array.isArray(action.questions)&&action.questions.length>0&&action.questions.length<=6&&action.questions.every(q=>['confirm','text','choice'].includes(q.type)&&(q.type!=='choice'||Array.isArray(q.options)))&&detail.length<=64000?action.questions:null;
    const mobile=!!questions||(['exec','write','external','mcp'].includes(action.kind)&&detail.length<=24000);
    return {requestId,detail:mobile?detail:'Review this request on the Mac.',mobile,questions};
  });
}
function mobileSnapshot(ctx){
  const data=snapshot(ctx);
  data.mobile=true;data.lease=leaseInfo();
  data.bots=ctx.bots.all().filter(b=>b.threadId).map(b=>({id:b.threadId,title:b.name,bot:true,running:ctx.threads.running(b.threadId),phase:phaseOf(ctx.threads.events(b.threadId)??[],ctx.threads.running(b.threadId))}));
  return data;
}
function upload(file){
  if(!file)return;
  const types={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',txt:'text/plain',pdf:'application/pdf',md:'text/markdown'};
  const name=String(file.name||'');
  const ext=name.split('.').pop().toLowerCase();
  if(!Object.hasOwn(types,ext)||!name.includes('.')||name.length>150||/[\/\\\x00-\x1f]/.test(name)||typeof file.bytes!=='string'||!/^[A-Za-z0-9+/]+=*$/.test(file.bytes))throw Error('Invalid file');
  const data=Buffer.from(file.bytes,'base64');
  if(!data.length||data.length>3*1024*1024)throw Error('Invalid size');
  return {name,mediaType:types[ext],data};
}
async function act(ctx,input,session,data,send,after){
  if(session.busy)return send(409);
  const valid=()=>devices.get(session.token)===session&&session.until>Date.now();
  const allowed=id=>[...data.threads,...data.bots].some(t=>t.id===id);
  let id=input.id;
  session.busy=true;
  try{
    if(input.kind==='disable'){
      if(input.confirm!==true)return send(400);
      after(disablePhone);return send(200);
    }
    if(input.kind==='refresh'){
      if(!refreshLease||Date.now()-(session.lastRefresh||0)<60000)return send(409);
      session.lastRefresh=Date.now();await refreshLease();return send(200,leaseInfo());
    }
    if(input.kind==='decision'||input.kind==='answer'){
      if(!allowed(id))return send(403);
      const req=pending(ctx,id).find(x=>x.requestId===input.requestId&&x.mobile);
      if(!req||req.detail!==input.detail||session.answered.has(req.requestId))return send(409);
      if(!!req.questions!==(input.kind==='answer'))return send(403);
      if(!req.questions&&!['approve','deny'].includes(input.decision))return send(400);
      const revised=req.questions?questionReply(req.questions,input):null;
      session.answered.add(req.requestId);
      try{await ctx.threads.respondApproval(id,{type:'approval.respond',requestId:req.requestId,decision:revised||input.decision==='approve'?'approve':'reject',...revised?{revised}:{}})}
      catch(error){session.answered.delete(req.requestId);throw error}
      return send(200);
    }
    if(input.kind!=='message'||typeof input.text!=='string'||!input.text.trim()||input.text.length>12000)return send(400);
    if(id?!allowed(id):!data.spaces.some(w=>w.id===input.workspaceId))return send(403);
    const text=input.text.trim(),file=upload(input.file);
    if(!id){
      const created=await ctx.threads.create({workspaceId:input.workspaceId,title:text.split('\n')[0].slice(0,70)});
      id=created.id;
    }
    const attachments=file?[await ctx.threads.saveAttachment(id,file)]:[];
    const current=mobileSnapshot(ctx);
    if(!valid()||![...current.threads,...current.bots].some(t=>t.id===id))return send(403);
    // Werk returns null for immediate dispatch, or a queue ID when held.
    const queueId=await ctx.bots.deliver(id,{text,attachments});
    return send(200,{id,queued:typeof queueId==='string'});
  }finally{session.busy=false}
}

const local = '127.0.0.1:43871';
const assets = new Map(Object.entries({
  '/':'text/html; charset=utf-8','/preview-frame.html':'text/html; charset=utf-8','/app.js':'text/javascript','/chat.js':'text/javascript','/style.css':'text/css',
  '/manifest.webmanifest':'application/manifest+json','/icon.png':'image/png','/small.png':'image/png'
}));
let server, pairing;
const devices=new Map();
const trustSeconds=30*86400;
const fingerprint=token=>createHash('sha256').update(token).digest('hex');
let trustStore;
function saveTrusted(){
  const rows=[];
  for(const [digest,d] of devices)if(d.origin===phoneOrigin)rows.push({digest,id:d.id,last:d.last,until:d.until});
  trustStore.set('trustedPixels',rows);
}
function loadTrusted(ctx){
  trustStore=ctx.storage;
  devices.clear();
  if(!trustStore.get('phoneOff'))for(const row of trustStore.get('trustedPixels')??[]){
    if(!/^[a-f0-9]{64}$/.test(row.digest)||!(row.until>Date.now())||row.until>row.last+trustSeconds*1000)continue;
    devices.set(row.digest,{id:row.id,name:'Pixel',origin:phoneOrigin,token:row.digest,last:row.last,until:row.until,answered:new Set()});
  }
  saveTrusted();
}
function forgetPhones(){
  for(const [key,d] of devices)if(d.origin===phoneOrigin)devices.delete(key);
  saveTrusted();
}
function reset(){pairing=undefined;devices.clear();saveTrusted();for(const v of viewers)v.stop()}
function rememberCookie(res,value,seconds){
  res.setHeader('Set-Cookie','pw-trust='+value+'; HttpOnly; SameSite=Strict; Path=/trusted/; Max-Age='+seconds);
}
function prune(){
  let expired=false;
  for(const [key,d] of devices)if(d.until<=Date.now()){devices.delete(key);expired=true}
  if(expired)saveTrusted();
  if(pairing&&(pairing.until<=Date.now()||pairing.tries<=0))pairing=undefined;
}
function spacesFor(ctx){return ctx.workspace.workspaces().filter(w=>ctx.workspace.isEnabled(w.id)).map(({id,name})=>({id,name,enabled:!(ctx.storage.get('excluded')??[]).includes(id)}))}
function inspectNetwork(){
  const bin=['/Applications/Tailscale.app/Contents/MacOS/Tailscale','/opt/homebrew/bin/tailscale','/usr/local/bin/tailscale'].find(existsSync);
  if(!bin)return {state:'Tailscale not detected'};
  const read=args=>new Promise(resolve=>execFile(bin,args,{timeout:1800,maxBuffer:2000000},(err,out)=>resolve(err?'':out)));
  return Promise.all([read(['status','--json']),read(['serve','status','--json'])]).then(([status,serve])=>{
    try{const info=JSON.parse(status),name=info.Self?.DNSName?.replace(/\.$/,'');
      const config=JSON.parse(serve||'{}');
      const route=name+':443';
      const proxy=config.Web?.[route]?.Handlers?.['/']?.Proxy;
      return {state:info.BackendState==='Running'?'Tailscale connected':'Tailscale offline',name,served:proxy==='http://'+local,public:!!config.AllowFunnel?.[route]};
    }catch{return {state:'Tailscale status unavailable'}}
  });
}
function snapshot(ctx){
  const spaces=spacesFor(ctx).filter(w=>w.enabled);
  const allowed=new Set(spaces.map(w=>w.id));
  const threads=ctx.workspace.threads().filter(t=>allowed.has(t.workspaceId)).map(({id,title,workspaceId,running,updatedAt})=>({id,title,workspaceId,running,updatedAt,phase:phaseOf(ctx.threads.events(id)??[],running)}));
  return {spaces,threads};
}
function phaseOf(events,running){
  const answered=new Set();
  for(let i=events.length-1;i>=0;i--){
    const e=events[i];
    if(e.type==='approval.resolved')answered.add(e.requestId);
    if(e.type==='approval.request'&&!answered.has(e.requestId)&&running)return 'review';
    if(e.type==='turn.started')break;
    if(e.type==='turn.finished'){
      if(running)return 'working';
      if(e.status==='completed')return 'done';
      if(['error','failed'].includes(e.status))return 'blocked';
      break;
    }
  }
  return running?'working':'draft';
}
function historyFor(ctx,id){
  const messages=[];
  let reply;
  for(const e of ctx.threads.events(id)??[]){
    if(e.type==='assistant.delta'&&typeof e.text==='string'){
      if(!reply){reply={role:'Werk',text:''};messages.push(reply)}
      if(reply.text.length<12000)reply.text=(reply.text+e.text).slice(0,12000);
    }else if(['turn.started','turn.steered'].includes(e.type)){
      reply=undefined;
      if(typeof e.text==='string'&&e.typed!==false)messages.push({role:'You',text:e.text.slice(0,12000)});
    }else if(e.type==='turn.finished'||e.type==='tool.started')reply=undefined;
    if(messages.length>40)messages.shift();
  }
  return messages;
}
export default {
  async onStart(ctx){
    loadTrusted(ctx);
    stopQueues=watchQueues(ctx);
    ctx.onThreadEvent(id=>{for(const v of viewers)if(v.id===id)v.wake()});
    const remote=()=>{
      const hostname=String(ctx.settings.get('tailHost')||'').trim().toLowerCase();
      return /^[a-z0-9-]+\.[a-z0-9-]+\.ts\.net$/.test(hostname)?hostname:'';
    };
    const files=new Map([...assets.keys()].map(path=>[path,path.endsWith('.png')?Buffer.from(readFileSync(new URL('.'+path.replace('.png','.b64'),import.meta.url),'utf8'),'base64'):readFileSync(new URL('.'+(path==='/'?'/index.html':path),import.meta.url))]));
    const issue=async(phone=false)=>{
      const code=String(randomInt(10000000,100000000));
      pairing={code,origin:phone?phoneOrigin:remote()?'https://'+remote():'http://'+local,until:Date.now()+120000,tries:5};
      await ctx.ui.confirm({title:'Pair Pocketwerk',message:`Open ${phone?phoneOrigin+' on your Pixel with WireGuard on':remote()?'https://'+remote():'http://'+local+' on this Mac'}\n\nEnter ${code} within two minutes. Only enter this code on your own device.`,confirmLabel:'Close'});
    };
    ctx.ui.registerCommand({id:'pair',title:'Pair Pocketwerk',icon:'smartphone',run:()=>issue(false)});
    ctx.ui.registerPanel({id:'control',title:'Pocketwerk',icon:'smartphone',when:'always',surfaces:['thread','bot'],htmlFile:'panel.html'});
    ctx.rpc.handle('network',inspectNetwork);
    ctx.rpc.handle('control',()=>{
      prune();
      return {phone:phoneServer?.listening?phoneOrigin:'',lease:leaseInfo?.(),listening:!!server?.listening,local:'http://'+local,remote:remote()?'https://'+remote():'',
        spaces:spacesFor(ctx),history:ctx.storage.get('history')!==false,
        devices:[...devices.values()].map(({id,name,last,until,origin})=>({id,name,last,until,origin})),
        expires:pairing?.until||0};
    });
    ctx.rpc.handle('pairDevice',async payload=>{
      if(phoneServer?.listening){
        if(!await ctx.ui.confirm({title:'Pair your Pixel?',message:'Until revoked or inactive for 30 days, this browser can access enabled workspaces and all bot chats, send tasks and attachments, decide supported approvals, refresh only the Pocketwerk rule and turn off phone access. Tasks use your Mac permissions. Only pair your own Pixel over WireGuard.',confirmLabel:payload?.manual?'Show pairing code':'Show QR code'}))return {};
        if(!phoneServer?.listening)return {};
        if(payload?.manual){await issue(true);return {manual:true}}
        const code=randomBytes(24).toString('hex');
        pairing={code,origin:phoneOrigin,until:Date.now()+120000,tries:5};
        return {link:phoneOrigin+'/#pair='+code,expires:pairing.until};
      }
      const host=remote();
      if(!host){await issue();return {manual:true}}
      const net=await inspectNetwork();
      if(!net.served||net.public||net.name!==host)throw Error('Verify private Serve and the hostname before pairing.');
      if(!await ctx.ui.confirm({title:'Create a Pocketwerk QR code?',message:'Only scan this with your own phone. It grants read access to the enabled workspaces for 24 hours.',confirmLabel:'Create QR'}))return {};
      if(host!==remote())return {};
      const code=randomBytes(24).toString('hex');
      pairing={code,origin:'https://'+host,until:Date.now()+120000,tries:5};
      return {link:pairing.origin+'/#pair='+code};
    });
    ctx.rpc.handle('disconnect',payload=>{
      if(payload?.all===true)reset();else if(payload?.cancel===true)pairing=undefined;
      else for(const [key,d] of devices)if(d.id===payload?.id){devices.delete(key);saveTrusted()}
      for(const v of viewers)if(!devices.has(v.session.token))v.stop();
      return {ok:true};
    });
    ctx.rpc.handle('access',async payload=>{
      if(typeof payload?.enabled!=='boolean')throw Error('Invalid access setting');
      const history=payload.kind==='history';
      const space=spacesFor(ctx).find(w=>w.id===payload.id);
      if(!history&&!space)throw Error('Workspace unavailable');
      if(payload.enabled&&!await ctx.ui.confirm({title:'Allow mobile access?',message:history?'Share cached message text with paired devices?':'Share workspace '+space.name+' with paired devices?',confirmLabel:'Allow'}))return {ok:false};
      if(history)ctx.storage.set('history',payload.enabled);
      else {const ids=new Set(ctx.storage.get('excluded')??[]);payload.enabled?ids.delete(space.id):ids.add(space.id);ctx.storage.set('excluded',[...ids])}
      for(const v of viewers)v.wake();
      return {ok:true};
    });
    ctx.ui.registerCommand({id:'revoke',title:'Disconnect Pocketwerk',icon:'unlink',run:()=>{reset();ctx.ui.notify({title:'Pocketwerk disconnected'})}});
    ctx.settings.onChange(()=>{pairing=undefined;for(const [k,d] of devices)if(d.origin!==phoneOrigin)devices.delete(k)});
    ctx.workspace.onEnabledChange(()=>{pairing=undefined;prune()});
    ctx.rpc.handle('status',payload=>{
      prune();const {spaces,threads}=snapshot(ctx);
      return {queueConnected,previewCount:payload?.threadId&&queueAllowed(ctx,payload.threadId)?conversation(ctx,payload.threadId).messages.filter(m=>m.page).length:undefined,listening:server?.listening,spaces:spaces.length,threads:threads.length,paired:devices.size>0,privateHostConfigured:!!remote(),pixel:!!phoneServer?.listening,bots:ctx.bots.all().length};
    });
    const handle=async(req,res)=>{
      res.setHeader('Cache-Control','no-store');
      res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' blob:; frame-src 'self' https:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
      res.setHeader('X-Content-Type-Options','nosniff');
      res.setHeader('Referrer-Policy','no-referrer');
      function send(status,data={}){res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data))}
      try{
        const host=req.headers.host;
        const secure=!!remote()&&host===remote();
        const phone=req.socket.localAddress==='10.77.38.1';
        if(phone?(host!==phoneHost||!pixelSocket(req.socket)||ctx.storage.get('phoneOff')):(!secure&&host!==local))return send(403);
        const origin=(secure?'https://':'http://')+host;
        if(req.method==='GET'&&(req.url==='/preview-frame.html'||/^[/]preview-frame[/][a-zA-Z0-9%_.-]+[.]html?$/.test(req.url))){
          res.setHeader('Content-Security-Policy',"sandbox allow-scripts; default-src 'none'; script-src 'unsafe-inline' data: blob:; style-src 'unsafe-inline' data:; img-src data: blob:; font-src data:; connect-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'self'");
          res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(files.get('/preview-frame.html'));
        }
        if(req.method==='GET'&&files.has(req.url)){
          res.writeHead(200,{'Content-Type':assets.get(req.url)});return res.end(files.get(req.url));
        }
        if(req.method!=='POST'||req.headers.origin!==origin||req.headers['content-type']!=='application/json')return send(403);
        if(phone){
          if(!req.url.startsWith('/trusted/'))return send(401);
          req.url=req.url.slice('/trusted'.length);
        }
        const raw=phone?req.headers.cookie?.split(/; */).find(x=>x.startsWith('pw-trust='))?.slice(9):undefined;
        const key=raw&&/^[a-f0-9]{64}$/.test(raw)?fingerprint(raw):undefined;
        const limit=phone&&req.url==='/act'?4500000:512;
        if(limit>512&&devices.get(key)?.origin!==phoneOrigin)return send(401);
        let body='';req.setEncoding('utf8');
        for await(const chunk of req){body+=chunk;if(body.length>limit)return send(413)}
        const input=JSON.parse(body);
        const cookie=secure?'__Host-pocketwerk':'pocketwerk';
        prune();
        if(req.url==='/pair'){ 
          if(!pairing||(pairing.origin&&pairing.origin!==origin)||Date.now()>pairing.until||pairing.tries--<=0||input.code!==pairing.code)return send(401);
          pairing=undefined;
          const name=(req.headers['user-agent']||'').match(/iPhone|iPad|Android|Macintosh|Windows|Linux/)?.[0]||'Browser';
          const session={answered:new Set(),name:phone?'Pixel':name,id:randomBytes(12).toString('hex'),last:Date.now(),token:randomBytes(32).toString('hex'),origin,until:Date.now()+86400000};
          if(phone){
            const secret=session.token;
            session.token=fingerprint(secret);
            session.until=session.last+trustSeconds*1000;
            if(key)devices.delete(key);
            devices.set(session.token,session);
            saveTrusted();rememberCookie(res,secret,trustSeconds);
            return send(200);
          }
          devices.set(session.token,session);
          res.setHeader('Set-Cookie',`${cookie}=${session.token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400${secure?'; Secure':''}`);
          return send(200);
        }
        const session=devices.get(phone?key:req.headers.cookie?.split(/; */).find(x=>x.startsWith(cookie+'='))?.slice(cookie.length+1));
        if(!session||session.origin!==origin||session.until<Date.now())return send(401);
        if(req.url==='/logout'){
          devices.delete(session.token);
          for(const viewer of viewers)if(viewer.session===session)viewer.stop();
          if(phone){saveTrusted();rememberCookie(res,'',0)}
          return send(200);
        }
        session.last=Date.now();
        if(phone&&session.last+trustSeconds*1000-session.until>=60000){
          session.until=session.last+trustSeconds*1000;
          saveTrusted();rememberCookie(res,raw,trustSeconds);
        }
        const data=phone?mobileSnapshot(ctx):snapshot(ctx);
        if(phone&&req.url==='/act')return await act(ctx,input,session,data,send,fn=>res.once('finish',fn));
        if(phone&&['/chat','/stream','/queuedPreview','/page'].includes(req.url)&&[...data.threads,...data.bots].some(t=>t.id===input.id)){
          if(req.url==='/page')return servePage(ctx,input,send);
          if(req.url==='/queuedPreview')return queuedPreview(ctx,input.id,input.ref,send);
          if(req.url==='/stream')return liveChat(ctx,input.id,session,res);
          return send(200,conversation(ctx,input.id));
        }
        if(req.url==='/snapshot')return send(200,data);
        if(req.url==='/thread'&&data.threads.some(t=>t.id===input.id))return send(200,ctx.storage.get('history')===false?[{role:'Pocketwerk',text:'Message access is off on the Mac.'}]:historyFor(ctx,input.id));
        send(404);
      }catch{send(400)}
    };
    server=createServer(handle);
    server.requestTimeout=10000;
    await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(43871,'127.0.0.1',()=>resolve(undefined))});
    stopRenewal=startRenewal(ctx);
    startPhone(ctx,handle);
  },
  onStop(){stopQueues?.();for(const v of viewers)v.stop();stopPhone?.();stopRenewal?.();pairing=undefined;devices.clear();server?.close();server?.closeAllConnections()}
};
