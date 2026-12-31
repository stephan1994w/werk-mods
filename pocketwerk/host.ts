import {gunzipSync} from 'node:zlib';
import {readdirSync} from 'node:fs';
import * as disk from 'node:fs';
import {createConnection} from 'node:net';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {openSync,closeSync,fstatSync,realpathSync,constants} from 'node:fs';
import {createServer} from 'node:http';
import {createServer as createSecureServer} from 'node:https';
import {X509Certificate} from 'node:crypto';
import {createSecureContext} from 'node:tls';
import {createHash, randomBytes, randomInt} from 'node:crypto';
import {readFileSync} from 'node:fs';


import {networkInterfaces} from 'node:os';
import {isIPv4} from 'node:net';
import {generateKeyPairSync} from 'node:crypto';
import {execFile} from 'node:child_process';
import {existsSync,mkdtempSync,writeFileSync,unlinkSync,rmdirSync} from 'node:fs';
import {tmpdir} from 'node:os';

function tailscaleBin(){
  const bin=['/Applications/Tailscale.app/Contents/MacOS/Tailscale','/opt/homebrew/bin/tailscale','/usr/local/bin/tailscale'].find(existsSync);
  return bin;
}
async function tlsFor(mac,expected){
  const bin=tailscaleBin();
  const run=args=>new Promise((resolve,reject)=>execFile(bin,args,{timeout:60000,maxBuffer:2000000,env:{...process.env,TAILSCALE_BE_CLI:'1'}},(err,out)=>err?reject(Error('Tailscale HTTPS unavailable. Check the VPN and HTTPS certificates.')):resolve(out)));
  if(!bin)throw Error('Install Tailscale first.');
  const info=JSON.parse(await run(['status','--json']));
  const name=info.Self?.DNSName?.replace(/\.$/,'');
  if(!validName(name)||!info.CertDomains?.includes(name)||!info.Self.TailscaleIPs.includes(mac)||info.BackendState!=='Running'||(expected&&expected!==name))throw Error('Check your Mac name, MagicDNS and HTTPS certificates in Tailscale DNS settings.');
  if(!expected)return name;
  const pem=await run(['cert','--min-validity=336h','--cert-file=-','--key-file=-',name]);
  const cert=new X509Certificate(pem);
  if(!cert.checkHost(name)||Date.parse(cert.validTo)<=Date.now())throw Error('Invalid Tailscale certificate.');
  const options={cert:pem,key:pem,minVersion:'TLSv1.2'};
  createSecureContext(options);
  return options;
}
function validName(name){return typeof name==='string'&&/^[a-z0-9-]+[.][a-z0-9-]+[.]ts[.]net$/.test(name)}
async function discover(){
  const bin=tailscaleBin();
  if(!bin)return [];
  const raw=await new Promise(resolve=>execFile(bin,['status','--json'],{timeout:3000,maxBuffer:2000000,env:{...process.env,TAILSCALE_BE_CLI:'1'}},(err,out)=>resolve(err?'':out)));
  try{
    const info=JSON.parse(raw);
    if(info.BackendState!=='Running'||!info.Self.TailscaleIPs.some(ip=>addresses('Tailscale').includes(ip)))return [];
    return Object.values(info.Peer||{}).map(p=>({name:p.HostName||p.OS||'Device',online:p.Online===true,mobile:/^(android|ios|ipados)$/i.test(p.OS),ip:p.TailscaleIPs?.find(ip=>validIP('Tailscale',ip))})).filter(p=>p.ip);
  }catch{return []}
}
function keys(){
  const pair=generateKeyPairSync('x25519');
  const {x,d}=pair.privateKey.export({format:'jwk'});
  return {pub:Buffer.from(x,'base64url').toString('base64'),priv:Buffer.from(d,'base64url').toString('base64')};
}
function setup(ctx){
  let folder,timer,preparing=false,closed=false;
  function clear(){
    clearTimeout(timer);
    if(!folder)return;
    for(const file of ['Pocketwerk.conf','Phone.html','qrcode.js'])try{unlinkSync(join(folder,file))}catch(e){if(e.code!=='ENOENT')ctx.log.warn('Remove temporary VPN files manually')}
    try{rmdirSync(folder)}catch{}folder=undefined;
  }
  ctx.rpc.handle('discover',discover);
  ctx.rpc.handle('help',async()=>{
    const workspace=ctx.workspace.workspaces().find(w=>ctx.workspace.isEnabled(w.id));
    if(!workspace)throw Error('Enable a workspace for Pocketwerk first.');
    await ctx.threads.draft({workspaceId:workspace.id,prompt:'Help me set up WireGuard for Pocketwerk on this Mac and my phone. Walk me through one step at a time. Check for an existing tunnel first. Help me find the public endpoint, select a free UDP port and use Prepare profiles in Pocketwerk. Never read or display private keys, QR codes or profile contents. Ask before changing any network or router settings. Never forward the web port. Test with Wi-Fi off on the phone.'});return true;
  });
  ctx.rpc.handle('clearProfiles',()=>{clear();return true});
  ctx.rpc.handle('prepare',async({endpoint,port})=>{
    if(closed||preparing||folder)throw Error('Finish or clear the current import first.');
    if(typeof endpoint!=='string'||endpoint.length>253||!(isIPv4(endpoint)||/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(endpoint))||!Number.isInteger(port)||port<1||port>65535)throw Error('Enter a hostname or IPv4 and a UDP port from 1 to 65535.');
    preparing=true;
    try{
      if(!await ctx.ui.confirm({title:'Prepare private WireGuard profiles?',message:'Create temporary Mac and phone profiles for '+endpoint+':'+port+'. Import them within 10 minutes. Never share these files or their QR. No router changes.',confirmLabel:'Prepare'})||closed)return null;
      const mac='10.203.'+randomInt(1,255)+'.1',peer=mac.slice(0,-1)+'2';
      const a=keys(),b=keys();
      const desktop=`[Interface]\nPrivateKey = ${a.priv}\nAddress = ${mac}/32\nListenPort = ${port}\n\n[Peer]\nPublicKey = ${b.pub}\nAllowedIPs = ${peer}/32\n`;
      const phone=`[Interface]\nPrivateKey = ${b.priv}\nAddress = ${peer}/32\n\n[Peer]\nPublicKey = ${a.pub}\nAllowedIPs = ${mac}/32\nEndpoint = ${endpoint}:${port}\nPersistentKeepalive = 25\n`;
      folder=mkdtempSync(join(tmpdir(),'Pocketwerk-'));
      const save=(name,text)=>writeFileSync(join(folder,name),text,{mode:0o600,flag:'wx'});
      save('Pocketwerk.conf',desktop);
      save('qrcode.js',readFileSync(new URL('./qrcode.js',import.meta.url)));
      save('Phone.html',`<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'self' file:"><title>Private WireGuard import</title><h2>Scan in WireGuard, then close this tab.</h2><p>Private key. Never share or screenshot.</p><script src="qrcode.js"></script><script>const q=qrcode(0,'M');q.addData(${JSON.stringify(phone)});q.make();document.body.insertAdjacentHTML('beforeend',q.createSvgTag(6,24));</script>`);
      timer=setTimeout(clear,600000);
      return {folder,mac,peer};
    }catch{clear();throw Error('Could not prepare local profiles.')}finally{preparing=false}
  });
  return ()=>{closed=true;clear()};
}
// Optional legacy EE Hub adapter. Never map Pocketwerk's web port or change another rule.
const mappingKey='<NewRemoteHost></NewRemoteHost><NewExternalPort>51822</NewExternalPort><NewProtocol>UDP</NewProtocol>';
const mappingName='Pocketwerk-WireGuard';
const day=86400;
let stopRenewal,leaseInfo,refreshLease,homeRouter;
async function homeMac(){
  const run=(bin,args)=>new Promise(resolve=>execFile(bin,args,{timeout:3000,maxBuffer:4000000},(err,out)=>resolve(err?'':out)));
  const [route,arp,ip,sockets,tunnels]=await Promise.all([
    run('/sbin/route',['-n','get','default']),run('/usr/sbin/arp',['-n','192.168.1.254']),
    run('/usr/sbin/ipconfig',['getifaddr','en0']),run('/usr/sbin/netstat',['-anv','-p','udp']),run('/sbin/ifconfig',[])
  ]);
  if(!route.includes('gateway: 192.168.1.254\n')||!route.includes('interface: en0\n')||!arp.includes('at '+homeRouter+' on en0 '))return '';
  if(!/^udp4\s+0\s+\d+\s+\*\.51820\s+.*WireGuardNetwork:/m.test(sockets)||config?.mode!=='WireGuard'||!tunnels.includes('inet '+config.mac+' -->'))return '';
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

let stopSetup;

let config,phoneHost,phoneOrigin,phoneServer,stopPhone,disablePhone;
function validIP(mode,ip){
  if(typeof ip!=='string'||!isIPv4(ip))return false;
  const [a,b]=ip.split('.').map(Number);
  return mode==='Tailscale'?a===100&&b>=64&&b<=127:mode==='WireGuard'&&(a===10||a===172&&b>=16&&b<=31||a===192&&b===168);
}
function addresses(mode){
  return Object.entries(networkInterfaces()).filter(([name])=>/^utun\d+$/.test(name)).flatMap(([,ips])=>(ips||[]).map(x=>x.address).filter(ip=>validIP(mode,ip)));
}
function valid(c){return c&&validIP(c.mode,c.mac)&&validIP(c.mode,c.peer)&&c.mac!==c.peer&&typeof c.full==='boolean'}
const upgradePort=43873;
let upgrade,preparingUpgrade=false;
function cancelUpgrade(){
  if(!upgrade)return;
  const {listener,timer}=upgrade;upgrade=undefined;clearTimeout(timer);
  listener.close();listener.closeAllConnections();
}
function setConfig(c){config=valid(c)&&(!c.dns||(c.mode==='Tailscale'&&validName(c.dns)))?c:null;phoneHost=config?(config.dns||config.mac)+':'+(config.dns&&config.upgraded?upgradePort:43871):'';phoneOrigin=config?(config.dns?'https://':'http://')+phoneHost:''}
function allowed(socket){return config&&socket.localAddress===config.mac&&socket.remoteAddress===config.peer}
function startPhone(ctx,handle){
  let stopped=false,loading=false,nextCheck=0;
  function close(){
    cancelUpgrade();nextCheck=0;const old=phoneServer;phoneServer=undefined;pairing=undefined;
    old?.close();old?.closeAllConnections();
  }
  async function watch(prepared){
    if(stopped||!config||!addresses(config.mode).includes(config.mac)){if(phoneServer)close();return}
    const current=config;
    if(config.dns&&!prepared){
      if(loading||Date.now()<nextCheck)return;
      loading=true;
      try{prepared=await tlsFor(current.mac,current.dns)}catch{
        if(config===current)nextCheck=Date.now()+60000;
        ctx.log.warn('Tailscale certificate unavailable. Retrying HTTPS without falling back to HTTP.');return;
      }finally{loading=false}
      if(stopped||config!==current||!addresses(current.mode).includes(current.mac))return;
    }
    if(prepared)nextCheck=Date.now()+86400000;
    if(phoneServer){if(prepared)phoneServer.setSecureContext(prepared);return}
    const serve=(req,res)=>{
      if(listener!==phoneServer||!allowed(req.socket)){res.writeHead(403);return res.end()}
      return handle(req,res,listener);
    };
    const listener=phoneServer=config.dns?createSecureServer(prepared,serve):createServer(serve);
    if(config.dns)listener.prependListener('connection',socket=>{if(listener!==phoneServer||!allowed(socket))socket.destroy()});
    listener.requestTimeout=20000;
    listener.on('error',()=>{if(phoneServer===listener){close();ctx.log.warn('Private listener unavailable')}});
    listener.listen(config.dns&&config.upgraded?upgradePort:43871,config.mac);
  }
  function change(c,prepared){reset();ctx.storage.set('phoneOff',false);close();ctx.storage.set('connection',c);setConfig(c);watch(prepared)}
  disablePhone=()=>change(null);
  ctx.rpc.handle('disable',async()=>{
    if(!await ctx.ui.confirm({title:'Disable Pocketwerk?',message:'Unpair all browsers and stop phone access. Your VPN stays on.',confirmLabel:'Disable and unpair',destructive:true}))return false;
    disablePhone();return true;
  });
  ctx.rpc.handle('configure',async input=>{
    if(!valid(input)||!addresses(input.mode).includes(input.mac))throw Error('Connect your VPN and check both private addresses.');
    const {mode,mac,peer,full}=input,prior=config;
    const dns=mode==='Tailscale'&&input.https===true?await tlsFor(mac):undefined;
    if(!await ctx.ui.confirm({title:'Enable Pocketwerk on '+mode+'?',message:(dns?'HTTPS for '+dns+'. This hostname appears in public certificate records. ':'')+'Only '+peer+' can pair with '+mac+'. '+(full?'Allow messages, files, all bot chats and supported approvals using your Mac permissions. Includes model changes and ChatGPT reconnection over HTTPS.':'Read thread history only.')+(devices.size?' Existing pairings will be revoked.':'')+(mode==='Tailscale'?' Scan only with your own phone. Trust expires after 30 inactive days.':''),confirmLabel:mode==='Tailscale'?'Enable and show QR':'Enable'}))return false;
    if(stopped||!addresses(mode).includes(mac))return false;
    if(mode==='Tailscale'){
      const peers=await discover();
      if(stopped)return false;
      if(!peers.some(p=>p.ip===peer&&p.online))throw Error('Phone not online in Tailscale. Refresh and select your phone again.');
    }
    const prepared=dns?await tlsFor(mac,dns):undefined;
    if(stopped||config!==prior||!addresses(mode).includes(mac))return false;
    change({mode,mac,peer,full,...(dns?{dns}:{})},prepared);
    if(mode!=='Tailscale')return true;
    const listener=phoneServer;
    if(listener&&!listener.listening)await new Promise(resolve=>{
      const done=()=>{for(const event of ['listening','error','close'])listener.off(event,done);resolve()};
      for(const event of ['listening','error','close'])listener.once(event,done);
    });
    return listener?.listening&&listener===phoneServer?issuePairing():true;
  });
  watch();const timer=setInterval(watch,10000);
  stopPhone=()=>{stopped=true;clearInterval(timer);close()};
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
// Private v3 connection. No browser-supplied method names or raw host responses.
let desktop;
const threadModels=new Map();
async function choices(){
 const s=await desktop('getSettings',[]);
 const models=s.models.filter(m=>m.keySource!=='missing').map(m=>({id:m.id,name:m.name,provider:m.providerName,window:m.contextWindow,limit:m.contextLimit}));
 return {models,defaultId:s.defaultModelId};
}
async function modelControl(ctx,input,session,data,send){
 const {id,modelId}=input;
 const allowed=()=>!id||data.threads.some(t=>t.id===id)&&ctx.workspace.threads().some(t=>t.id===id&&visibleThread(t)&&spacesFor(ctx).some(w=>w.enabled&&w.id===t.workspaceId));
 if(!allowed())return send(403);
 const {models,defaultId}=await choices();
 if(!allowed()||!config?.full||devices.get(session.token)!==session||session.until<=Date.now())return send(403);
 const row=threadModels.get(id);
 const active=models.find(m=>m.id===row?.modelId)||models.find(m=>m.id===defaultId)||models[0];
 if(modelId!==undefined){
  if(typeof id!=='string'||!id||!row||input.confirmDefault!==true||!models.some(m=>m.id===modelId))return send(403);
  if(session.busy||ctx.threads.running(id)||input.previous!==active?.id)return send(409);
  session.busy=true;
  try{
   await desktop('settings',[{type:'settings.selectModel',threadId:id,modelId}]);
   threadModels.set(id,{modelId});refreshSpaces();
   return send(200);
  }finally{session.busy=false}
 }
 const limit=active&&Math.min(active.window,row?.contextLimit??active.limit??Infinity);
 return send(200,{models,active:active?.id,limit,running:id?ctx.threads.running(id):false});
}
async function subscriptions(input,session,send){
 const secure=session.origin.startsWith('https://');
 if(session.busy)return send(409);
 session.busy=true;
 try{
  const valid=()=>devices.get(session.token)===session&&session.until>Date.now()&&config?.full;
  const {action}=input;
  if(action!=='list'&&!secure)return send(403);
  let result;
  if(action==='list'||action==='start'){
   const {credentials}=await desktop('getSettings',[]);
   if(!valid())return send(403);
   const accounts=credentials.filter(c=>['chatgpt-subscription','claude-subscription'].includes(c.authKind));
   if(action==='list')return send(200,{secure,accounts:accounts.map(c=>({ref:fingerprint(c.id),provider:c.authKind==='chatgpt-subscription'?'ChatGPT':'Claude',connected:c.status==='connected'}))});
   const account=accounts.find(c=>fingerprint(c.id)===input.ref&&c.authKind==='chatgpt-subscription'&&c.providerId==='openai');
   if(!account)return send(403);
   if(session.login)await desktop('cancelChatGptSignIn',[session.login.id]);
   if(!valid())return send(403);
   result=await desktop('startChatGptSignIn',[account.id]);
  }else{
   const login=session.login;
   if(!login||input.flow!==login.flow||Date.now()>=login.until)return send(409);
   if(action==='cancel'){
    delete session.login;await desktop('cancelChatGptSignIn',[login.id]);return send(200);
   }
   if(action!=='complete'||typeof input.callback!=='string'||input.callback.length>8192)return send(400);
   const url=new URL(input.callback);
   if(url.origin!=='http://127.0.0.1:1455'||url.pathname!=='/auth/callback'||url.username||url.password||url.hash||!url.searchParams.get('code')||url.searchParams.get('state')!==login.state)return send(400);
   delete session.login;
   result=await desktop('completeChatGptSignIn',[login.id,input.callback]);
   if(result.status==='connected')return send(200,{connected:true});
   if(result.status!=='retry')return send(409);
  }
  const url=new URL(result.authorizeUrl);
  if(!valid()||url.origin!=='https://auth.openai.com'||url.username||url.password||!url.searchParams.get('state'))return send(403);
  session.login={id:result.sessionId,flow:randomBytes(16).toString('hex'),state:url.searchParams.get('state'),until:Date.now()+600000};
  return send(200,{url:url.href,flow:session.login.flow});
 }catch{return send(409)}finally{session.busy=false}
}
const queues=new Map();
let refreshSpaces,stopQueues,queueConnected=false;
// workspace.threads() omits archivedAt. Keep only visible IDs from the desktop index.
const visibleBySpace=new Map();
function visibleThread(t){return !t.archivedAt&&visibleBySpace.get(t.workspaceId)?.has(t.id)}
function queueAllowed(ctx,id){
 if(ctx.storage.get('history')===false||ctx.storage.get('phoneOff'))return false;
 const spaces=new Set(spacesFor(ctx).filter(w=>w.enabled).map(w=>w.id));
 return ctx.workspace.threads().some(t=>visibleThread(t)&&t.id===id&&spaces.has(t.workspaceId))||ctx.bots.all().some(b=>b.threadId===id);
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
  let buffer='',hello=false,skip=false,serial=0,refreshTimer,indexTimer;
  const pending=new Map(),calls=new Map();
  desktop=(name,args,timeout=25000)=>new Promise((resolve,reject)=>{
   if(!hello||closed||calls.size>=12)return reject(Error('Desktop unavailable'));
   const id=++serial;
   const timer=setTimeout(()=>{calls.delete(id);reject(Error('Desktop timeout'))},timeout);
   calls.set(id,p=>{clearTimeout(timer);calls.delete(id);if(p.error!=null)reject(Error(p.error==='oversized'?'Reply too large':'Desktop request failed'));else resolve(p.value)});
   socket.write(JSON.stringify({t:'call',id,name,args})+'\n');
  });
  function request(space,offset=0,ids=new Map()){
   const id=++serial;
   pending.set(id,{space,offset,ids});
   socket.write(JSON.stringify({t:'call',id,name:'listWorkspaceThreads',args:[space,{limit:200,offset}]})+'\n');
  }
  function refreshIndex(){
   if(closed||!hello)return;
   clearTimeout(indexTimer);
   pending.clear();
   const enabled=new Set(spacesFor(ctx).filter(w=>w.enabled).map(w=>w.id));
   for(const space of visibleBySpace.keys())if(!enabled.has(space))visibleBySpace.delete(space);
   // Retry missing or malformed pages even if no more desktop events arrive.
   indexTimer=setTimeout(refreshIndex,5000);
   for(const space of enabled)request(space);
   if(!enabled.size)clearTimeout(indexTimer);
  }
  refreshSpaces=refreshIndex;
  function receiveIndex(p){
   const page=pending.get(p.id);if(!page)return;
   pending.delete(p.id);
   const {space,offset,ids}=page,rows=p.value?.threads;
   if(!Array.isArray(rows)||(p.value.hasMore&&!rows.length)){visibleBySpace.delete(space);return}
   for(const row of rows)if(row.workspaceId===space&&!row.archivedAt){ids.set(row.id,row.startedBy);threadModels.set(row.id,{modelId:row.modelId,contextLimit:row.contextLimit})}
   if(p.value.hasMore&&rows.length)return request(space,offset+rows.length,ids);
   visibleBySpace.set(space,ids);
   if(!pending.size&&spacesFor(ctx).every(w=>!w.enabled||visibleBySpace.has(w.id)))clearTimeout(indexTimer);
   for(const v of viewers)if(!queueAllowed(ctx,v.id))v.wake();
  }
  socket=createConnection(join(homedir(),'Library/Application Support/n8n Werk/host.sock'));
  socket.setEncoding('utf8');
  socket.on('data',chunk=>{
   if(closed)return;
   const parts=chunk.split('\n');
   for(let i=0;i<parts.length;i++){
    if(!skip)buffer+=parts[i];
    if(buffer.length>4000000){
     // Stop buffering, but let large history reads retry with a smaller page.
     const reply=/^{"t":"reply","id":([0-9]+),/.exec(buffer);
     if(reply)calls.get(Number(reply[1]))?.({error:'oversized'});
     skip=true;buffer='';
    }
    if(i===parts.length-1)break;
    const line=buffer;buffer='';if(skip){skip=false;continue}
    if(hello&&!line.includes('"queueChanged"')&&!line.includes('"appStateChanged"')&&!line.startsWith('{"t":"reply"'))continue;
    try{
     const p=JSON.parse(line);if(hello&&p.t==='reply'){if(calls.has(p.id))calls.get(p.id)(p);else receiveIndex(p);continue}if(p.t!=='push')continue;
     if(!hello){hello=p.name==='hostHello'&&p.payload?.version===3;queueConnected=hello;if(!hello)return socket.destroy();refreshIndex()}
     else if(p.name==='appStateChanged'&&!refreshTimer)refreshTimer=setTimeout(()=>{refreshTimer=null;refreshIndex()},300);
     else if(p.name==='queueChanged')queueUpdate(ctx,p.payload);
    }catch{}
   }
  });
  socket.on('error',()=>socket.destroy());
  socket.on('close',()=>{hello=false;for(const done of calls.values())done({error:true});threadModels.clear();clearTimeout(refreshTimer);clearTimeout(indexTimer);visibleBySpace.clear();if(closed)return;queueConnected=false;queues.clear();for(const v of viewers)v.wake();timer=setTimeout(connect,5000)});
 };
 connect();return ()=>{closed=true;visibleBySpace.clear();clearTimeout(timer);socket?.destroy();queues.clear();queueConnected=false};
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
function promptRole(e){
 const kind=e.intent?.kind;
 if(kind==='thread')return 'Thread';
 if(kind==='bot'||kind==='bot-reply')return 'Bot';
 if(kind==='routine'||kind==='schedule')return 'Schedule';
 if(e.intent)return 'Automation';
 if(e.external)return 'External';
 // Older histories and unmarked deliveries have no reliable author.
 return e.typed===true?'You':'Prompt';
}
// Drop whole withdrawn exchanges before truncation, including any steps and previews.
function transcriptEvents(events){
 if(!events.some(e=>e.type==='turn.finished'&&e.withdrawn))return events;
 const kept=[];let start=-1;
 for(const e of events){
  if(e.type==='turn.started')start=kept.length;
  if(e.type==='turn.finished'){
   if(e.withdrawn){kept.length=Math.max(0,start);start=-1;continue}
   start=-1;
  }
  kept.push(e);
 }
 return kept;
}
// Derive the catalog only from successful page calls in this authorized thread.
function pageCatalog(ctx,id,events=null){
 const calls=new Map(),pages=[];
 if(ctx.storage.get('history')===false)return pages;
 for(const e of events??transcriptEvents(ctx.threads.events(id)??[])){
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
function servePage(ctx,input,send,events){
 const {id,key,index}=input;
 if(!queueAllowed(ctx,id)||!/^[a-f0-9-]{36}$/i.test(id)||!Number.isInteger(index))return send(404);
 const page=pageCatalog(ctx,id,events).find(p=>p.key===key)?.files[index];if(!page)return send(404);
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
// The mod event API only sees live threads. Read the same bounded event page
// as the desktop without selecting the thread or sending a message.
async function savedHistory(id){
  const deadline=Date.now()+6500;
  for(const limit of [500,100,20,1]){
    const remaining=deadline-Date.now();if(remaining<=0)break;
    let page;
    try{page=await desktop('getEarlierThreadEvents',[id,2147483647,limit],remaining)}
    catch(e){if(e.message==='Reply too large')continue;throw e}
    if(!Array.isArray(page?.events)||(!page.events.length&&(page.hasMore||page.totalCount)))break;
    return transcriptEvents(page.events);
  }
  throw Error('History unavailable');
}
// Use the same thread-scoped intent as Werk's desktop continuation controls.
// Never accept a prompt or an intent from the phone for this action.
const resumedTurns=new Map();
function continuation(ctx,id,events){
  if(ctx.threads.running(id)||ctx.storage.get('history')===false||queues.get(id)?.length||pending(ctx,id).length)return;
  const e=events.findLast(x=>['turn.finished','turn.started','turn.steered','turn.replied','assistant.delta'].includes(x.type));
  if(e?.type!=='turn.finished'||!Number.isSafeInteger(e.seq)||e.withdrawn||e.errorSource)return;
  const status=e.status;
  if(!['failed','step-limit','interrupted','cancelled','context-full'].includes(status))return;
  if(status==='failed'&&/sign[ -]?in|authentication|api key|unauthorized|invalid credentials|login required|sandbox|safety filter/i.test(e.error||''))return;
  if(resumedTurns.get(id)===e.seq)return;
  return {seq:e.seq,status};
}
async function continueThread(ctx,id,input,valid,send){
  if(!config?.full||!queueAllowed(ctx,id))return send(403);
  const live=ctx.threads.events(id)??[];
  const saved=live.length?null:await savedHistory(id);
  if(!valid()||!config?.full||!queueConnected||!queueAllowed(ctx,id))return send(403);
  const current=ctx.threads.events(id)??[];
  const offer=continuation(ctx,id,current.length?transcriptEvents(current):saved??[]);
  if(!offer||offer.seq!==input.seq||offer.status!==input.status)return send(409);
  const {status,seq}=offer;
  const after=status==='interrupted'?undefined:status==='cancelled'||status==='step-limit'?'stopped':status;
  const reason={'context-full':'The context window filled up. Keep further reads focused.',failed:'The previous turn failed.',interrupted:'Werk was interrupted.',cancelled:'I stopped the previous turn and want to continue now.','step-limit':'The previous turn reached its step limit.'}[status];
  const text=reason+' Continue the task from where you left off. Check the state of interrupted actions before retrying and do not repeat completed work.';
  resumedTurns.set(id,seq);
  try{
    await desktop('messageThread',[id,{text,attachments:[],intent:{kind:'resume',...(after?{after}:{})}}]);
  }catch(e){
    // A timeout does not prove the message failed. Do not retry it automatically.
    if(e.message!=='Desktop timeout'&&resumedTurns.get(id)===seq)resumedTurns.delete(id);
    return send(502);
  }
  return send(200);
}
function conversation(ctx,id,events){
  const running=ctx.threads.running(id);
  if(ctx.storage.get('history')===false)return {running,requests:[],messages:[{role:'Pocketwerk',text:'Messages disabled on Mac.'}]};
  const messages=[],tools=new Map();
  let reply,started,turn=0;
  const endSteps=()=>{for(const m of tools.values())if(m.status==='working')m.status='ended';tools.clear();cards.clear()};
  const cards=new Map(),gallery=pageCatalog(ctx,id,events).reverse(),byKey=new Map(gallery.map(p=>[p.key,p]));
  const short=(x,n=220)=>typeof x==='string'?x.slice(0,n):'';
  for(const e of events){
    if(e.type==='assistant.delta'&&typeof e.text==='string'){
      if(!reply){reply={role:'Werk',text:''};messages.push(reply)}
      reply.text+=e.text;
    }else if(e.type==='turn.replied'){
      reply=null;
      if(typeof e.text==='string')messages.push({role:'Werk',text:e.text});
    }else if(e.type==='turn.started'||e.type==='turn.steered'){
      reply=null;
      if(e.type==='turn.started'){endSteps();started=e.at;turn=e.at??turn+1}
      if(typeof e.text==='string')messages.push({prompt:true,role:promptRole(e),text:short(e.text,16000),files:e.attachments?.map(a=>short(a.name,120))});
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
      if(!['completed','success'].includes(e.status))messages.push({role:'status',text:({'cancelled':'Stopped','interrupted':'Interrupted','failed':'Turn failed','context-full':'Context full','step-limit':'Step limit reached'})[e.status]||'Turn ended: '+short(e.status)});
    }

  }
  if(!running)endSteps();
  // Count conversation turns, not raw tool events. Retain older preview exchanges in place.
  const retained=new Set(gallery.map(p=>p.key));
  const cuts=[0];
  messages.forEach((m,i)=>{if(i&&m.prompt)cuts.push(i)});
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
  const used=events.findLast(e=>e.type==='context.updated')?.contextTokens;
  return {running,continuation:continuation(ctx,id,events),used:Number.isFinite(used)?used:null,modelId:threadModels.get(id)?.modelId,gallery,queued:queues.get(id)||[],started:running?started:undefined,requests:pending(ctx,id),messages:visible};
}
// Only send the changed tail. Never relay raw events, script bodies or tool output.
const viewers=new Set();
function liveChat(ctx,id,session,res,initial){
  let previous=[],last='',timer,closed=false;
  const stop=()=>{if(closed)return;closed=true;clearInterval(heartbeat);clearTimeout(timer);viewers.delete(view);res.end()};
  const update=()=>{
    timer=undefined;
    try{
      if(closed)return;
      if(devices.get(session.token)!==session||session.until<=Date.now()||ctx.storage.get('phoneOff'))return stop();
      const spaces=new Set(spacesFor(ctx).filter(w=>w.enabled).map(w=>w.id));
      if(!ctx.workspace.threads().some(t=>visibleThread(t)&&t.id===id&&spaces.has(t.workspaceId))&&!ctx.bots.all().some(b=>b.threadId===id))return stop();
      if(res.writableNeedDrain)return;
      const live=ctx.threads.events(id)??[];
      if(live.length)initial=null;
      // A cold stream must not immediately replace the saved chat with [].
      // Reconnect if a previously live thread has since been evicted.
      if(!live.length&&!initial&&ctx.storage.get('history')!==false)return stop();
      const {messages,...meta}=conversation(ctx,id,initial??transcriptEvents(live));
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
  const bots=ctx.bots.all().filter(b=>b.threadId);
  const preferred=id=>Array.from(id||'').reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,0)%8;
  // Preserve each bot's appearance across renames, reordering and restarts.
  const saved=ctx.storage.get('robotStyles')??{};
  const styles=new Map(),used=new Set(),colors=Array(8).fill(0),heads=Array(6).fill(0);
  function assign(bot,n){
    styles.set(bot.id,n);used.add(n);colors[n%8]++;heads[Math.floor(n/8)]++;
  }
  for(const bot of bots){
    const n=saved[bot.id];
    if(Number.isInteger(n)&&n>=0&&n<48&&!used.has(n))assign(bot,n);
  }
  for(const bot of bots){
    if(styles.has(bot.id))continue;
    const first=preferred(bot.id),shape=first%2===0?1:0;
    let best=first+8*shape,score=Infinity;
    for(let j=0;j<48;j++){
      const n=(first+j%8)%8+8*((shape+Math.floor(j/8))%6);
      if(used.has(n)&&used.size<48)continue;
      const cost=colors[n%8]*2+heads[Math.floor(n/8)];
      if(cost<score){score=cost;best=n}
    }
    assign(bot,best);
  }
  if(styles.size!==Object.keys(saved).length||bots.some(b=>styles.get(b.id)!==saved[b.id]))ctx.storage.set('robotStyles',Object.fromEntries(styles));
  const data=snapshot(ctx);
  for(const thread of data.threads){
    const bot=ctx.threads.owner?.(thread.id)?.bot;
    if(bot?.name){thread.botName=bot.name;thread.botStyle=styles.get(bot.id)??preferred(bot.id)}
  }
  data.mobile=true;if(config?.mode==='WireGuard')data.lease=leaseInfo?.();
  data.bots=bots.map(b=>({id:b.threadId,title:b.name,bot:true,botStyle:styles.get(b.id),running:ctx.threads.running(b.threadId),phase:phaseOf(ctx.threads.events(b.threadId)??[],ctx.threads.running(b.threadId))}));
  return data;
}
// Match Werk's attachment ceiling. The JSON envelope includes base64 and escaped message text.
const maxUploadBytes=20*1024*1024;
const maxActionBody=4*Math.ceil(maxUploadBytes/3)+128*1024;
const attachmentTypes={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',txt:'text/plain',pdf:'application/pdf',md:'text/markdown'};
// One private staging directory per device. Only complete files can be sent.
const transfers=new Map(),partBytes=1024*1024;
// Journal only our own staging files, never completed uploads or pairing tokens.
function journalTransfers(){
  trustStore.set('pendingTransfers',[...transfers.values()].map(t=>t.record));
}
function removeStaleTransfers(){
  const base=join(homedir(),'Pocketwerk Uploads');
  const records=trustStore.get('pendingTransfers');if(!Array.isArray(records)||!records.length)return;
  for(const r of records){
    if(!/^upload-[a-zA-Z0-9]{6}$/.test(r?.folder))continue;
    const dir=join(base,r.folder),file=join(dir,'.partial');
    try{
      if(!disk.lstatSync(base).isDirectory()||!disk.lstatSync(dir).isDirectory())continue;
      const s=disk.lstatSync(file);
      if(!s.isFile()||s.ino!==r.ino||s.dev!==r.dev)continue;
      disk.unlinkSync(file);disk.rmdirSync(dir);
    }catch{}
  }
  journalTransfers();
}
function discardTransfer(session){
  const t=transfers.get(session);if(!t)return;
  transfers.delete(session);clearTimeout(t.timer);
  try{disk.closeSync(t.fd)}catch{}
  try{disk.unlinkSync(t.partial)}catch{}
  try{disk.rmdirSync(t.dir)}catch{}
  journalTransfers();
}
function touchTransfer(session,t){
  clearTimeout(t.timer);
  t.timer=setTimeout(()=>discardTransfer(session),60*60*1000);
}
function hasRoom(dir,size){
  const s=disk.statfsSync(dir);
  return s.bavail*s.bsize>=size+512*1024*1024;
}
function transferAllowed(data,t){
  return t.id?[...data.threads,...data.bots].some(row=>row.id===t.id):data.spaces.some(w=>w.id===t.workspaceId);
}
function transferControl(session,data,input,send){
  const {key,name,size,id,workspaceId}=input,t=transfers.get(session);
  if(session.busy)return send(409);
  if(typeof key!=='string'||!(/^[a-f0-9]{32}$/).test(key))return send(400);
  if(input.cancel){if(t?.key===key)discardTransfer(session);return send(200)}
  if(!transferAllowed(data,input))return send(403);
  if(typeof name!=='string'||!name.trim()||/[\/\\\x00-\x1f\x7f]/.test(name)||Buffer.byteLength(name)>240||!Number.isSafeInteger(size)||size<1)return send(400);
  if(t?.key===key){
    if(t.name!==name||t.size!==size||t.id!==id||t.workspaceId!==workspaceId)return send(409);
    touchTransfer(session,t);return send(200,{offset:t.offset});
  }
  if(t)return send(423);
  const base=join(homedir(),'Pocketwerk Uploads');
  disk.mkdirSync(base,{recursive:true,mode:0o700});
  const info=disk.lstatSync(base);
  if(!info.isDirectory()||info.uid!==process.getuid()||(info.mode&0o077))return send(403);
  if(!hasRoom(base,size))return send(507);
  const dir=disk.mkdtempSync(join(base,'upload-')),partial=join(dir,'.partial');
  let fd;
  try{fd=disk.openSync(partial,'wx+',0o600)}catch(e){disk.rmdirSync(dir);throw e}
  const {ino,dev}=disk.fstatSync(fd),record={folder:dir.slice(base.length+1),ino,dev};
  const next={key,name,size,id,workspaceId,dir,partial,fd,record,offset:0};
  transfers.set(session,next);touchTransfer(session,next);journalTransfers();
  return send(200,{offset:0});
}
async function receivePart(req,session,valid,send){
  const t=transfers.get(session),offset=Number(req.headers['x-offset']);
  if(!t||t.key!==req.headers['x-transfer']||offset!==t.offset||offset>=t.size||session.busy)return send(409);
  const length=Math.min(t.size-offset,partBytes),parts=[];let received=0;
  for await(const chunk of req){
    received+=chunk.length;if(received>length)return send(413);
    parts.push(chunk);
  }
  if(received!==length)return send(400);
  if(!valid())return send(403);
  if(transfers.get(session)!==t||t.offset!==offset||session.busy)return send(409);
  if(!hasRoom(t.dir,t.size-offset))return send(507);
  const bytes=Buffer.concat(parts);let n=0;
  while(n<length){
    const wrote=disk.writeSync(t.fd,bytes,n,length-n,offset+n);
    if(!wrote)return send(507);
    n+=wrote;
  }
  t.offset+=length;touchTransfer(session,t);
  return send(200,{offset:t.offset});
}
function upload(file){
  if(!file)return;
  const types=attachmentTypes;
  const name=String(file.name||'');
  const ext=name.split('.').pop().toLowerCase();
  if(!Object.hasOwn(types,ext)||!name.includes('.')||name.length>150||/[\/\\\x00-\x1f]/.test(name)||typeof file.bytes!=='string'||!/^[A-Za-z0-9+/]+=*$/.test(file.bytes))throw Error('Invalid file');
  const data=Buffer.from(file.bytes,'base64');
  if(!data.length||data.length>maxUploadBytes)throw new RangeError('Invalid size');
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
      if(config?.mode!=='WireGuard'||!refreshLease||Date.now()-(session.lastRefresh||0)<60000)return send(409);
      session.lastRefresh=Date.now();await refreshLease();return send(200,leaseInfo());
    }
    if(input.kind==='continue'){
      if(!allowed(id))return send(403);
      return await continueThread(ctx,id,input,valid,send);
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
    let text=input.text.trim();
    const t=transfers.get(session);
    const staged=input.transfer!==undefined;
    if(staged&&(!t||input.file||input.transfer!==t.key||t.id!==id||t.workspaceId!==input.workspaceId||t.offset!==t.size))return send(409);
    let file;
    try{file=upload(input.file)}catch(e){return send(e instanceof RangeError?413:400)}
    if(!id){
      if(input.modelId!==undefined&&(!(await choices()).models.some(m=>m.id===input.modelId)||!valid()||!config?.full||!spacesFor(ctx).some(w=>w.enabled&&w.id===input.workspaceId)))return send(403);
      const created=await ctx.threads.create({modelId:input.modelId,workspaceId:input.workspaceId,title:text.split('\n')[0].slice(0,70)});
      id=created.id;
      if(!visibleBySpace.has(input.workspaceId))visibleBySpace.set(input.workspaceId,new Map());
      visibleBySpace.get(input.workspaceId).set(id,undefined);
    }
    let localPath;
    if(staged){
      if(!valid()||!config?.full||transfers.get(session)!==t||!transferAllowed(mobileSnapshot(ctx),{id}))return send(403);
      const stat=disk.fstatSync(t.fd),entry=disk.lstatSync(t.partial);
      if(stat.size!==t.size||stat.nlink!==1||!entry.isFile()||entry.ino!==stat.ino||entry.dev!==stat.dev)return send(409);
      const ext=t.name.split('.').pop().toLowerCase();
      if(t.size<=maxUploadBytes&&t.name.includes('.')&&Object.hasOwn(attachmentTypes,ext)){
        file={name:t.name,mediaType:attachmentTypes[ext],data:disk.readFileSync(t.fd)};
      }else{
        const safe=t.name.replace(/[^\p{L}\p{N}_. -]/gu,'_').replace(/^[. -]+/,'')||'file';
        localPath=join(t.dir,safe);
        text+='\n\nLocal file on Mac: '+JSON.stringify(localPath);
      }
    }
    const attachments=file?[await ctx.threads.saveAttachment(id,file)]:[];
    const current=mobileSnapshot(ctx);
    if(!valid()||![...current.threads,...current.bots].some(t=>t.id===id))return send(403);
    if(staged){
      if(transfers.get(session)!==t)return send(409);
      // Linking is atomic and never overwrites an existing file.
      if(localPath)disk.linkSync(t.partial,localPath);
      discardTransfer(session);
    }
    // Werk returns null for immediate dispatch, or a queue ID when held.
    let queueId;
    try{queueId=await ctx.bots.deliver(id,{text,attachments})}
    catch(e){
      if(localPath){
        try{
          const s=disk.lstatSync(localPath);
          if(s.ino===t.record.ino&&s.dev===t.record.dev){disk.unlinkSync(localPath);disk.rmdirSync(t.dir)}
        }catch{}
      }
      throw e;
    }
    return send(200,{id,queued:typeof queueId==='string'});
  }finally{session.busy=false}
}

const assets = new Map(Object.entries({
  '/':'text/html; charset=utf-8','/preview-frame.html':'text/html; charset=utf-8','/app.js':'text/javascript','/chat.js':'text/javascript','/style.css':'text/css',
  '/grain.png':'image/png','/liquid.js':'text/javascript','/sw.js':'text/javascript','/manifest.webmanifest':'application/manifest+json','/icon.png':'image/png','/small.png':'image/png'
}));
let pairing;
function issuePairing(manual=false){
  const code=manual?String(randomInt(10000000,100000000)):randomBytes(24).toString('hex');
  pairing={code,origin:phoneOrigin,until:Date.now()+120000,tries:5};
  return {link:phoneOrigin+'/#pair='+code,expires:pairing.until};
}
const devices=new Map();
const trustSeconds=30*86400;
const fingerprint=token=>createHash('sha256').update(token).digest('hex');
let trustStore;
function saveTrusted(){
  for(const d of transfers.keys())if(devices.get(d.token)!==d)discardTransfer(d);
  const rows=[];
  for(const [digest,d] of devices)if(d.origin===phoneOrigin)rows.push({digest,id:d.id,last:d.last,until:d.until});
  trustStore.set('trustedDevices',rows);
}
function loadTrusted(ctx){
  trustStore=ctx.storage;
  devices.clear();
  if(config)for(const row of trustStore.get('trustedDevices')??[]){
    if(!/^[a-f0-9]{64}$/.test(row.digest)||!(row.until>Date.now())||row.until>row.last+trustSeconds*1000)continue;
    devices.set(row.digest,{id:row.id,name:'Phone',origin:phoneOrigin,token:row.digest,last:row.last,until:row.until,answered:new Set()});
  }
  saveTrusted();
}
function forgetPhones(){
  for(const [key,d] of devices)if(d.origin===phoneOrigin)devices.delete(key);
  saveTrusted();
}
function reset(){cancelUpgrade();pairing=undefined;devices.clear();saveTrusted();for(const v of viewers)v.stop()}
function rememberCookie(res,value,seconds,secure=!!config?.dns){
  res.setHeader('Set-Cookie','pw-trust='+value+'; HttpOnly; SameSite=Strict; Path=/trusted/; Max-Age='+seconds+(secure?'; Secure':''));
}
function prune(){
  let expired=false;
  for(const [key,d] of devices)if(d.until<=Date.now()){devices.delete(key);expired=true}
  if(expired)saveTrusted();
  if(pairing&&(pairing.until<=Date.now()||pairing.tries<=0))pairing=undefined;
}
function spacesFor(ctx){return ctx.workspace.workspaces().filter(w=>ctx.workspace.isEnabled(w.id)).map(({id,name})=>({id,name,enabled:!(ctx.storage.get('excluded')??[]).includes(id)}))}
function snapshot(ctx){
  const spaces=spacesFor(ctx).filter(w=>w.enabled);
  const allowed=new Set(spaces.map(w=>w.id));
  const threads=ctx.workspace.threads().filter(t=>visibleThread(t)&&allowed.has(t.workspaceId)).map(({id,title,workspaceId,running,updatedAt})=>({id,title,workspaceId,running,updatedAt,phase:phaseOf(ctx.threads.events(id)??[],running)}));
  const included=new Set(threads.map(t=>t.id));
  for(const t of threads){
    const index=visibleBySpace.get(t.workspaceId),parent=index.get(t.id);
    if(parent!==t.id&&index.has(parent)&&included.has(parent))t.parentId=parent;
  }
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
      if(['context-full','step-limit','interrupted'].includes(e.status))return e.status;
      if(['error','failed'].includes(e.status))return 'blocked';
      break;
    }
  }
  return running?'working':'draft';
}
function historyFor(events){
  const messages=[];
  let reply;
  for(const e of events){
    const seq=Number.isSafeInteger(e.seq)?e.seq:undefined;
    if(e.type==='assistant.delta'&&typeof e.text==='string'){
      if(!reply){reply={role:'Werk',seq,text:''};messages.push(reply)}
      if(reply.text.length<12000)reply.text=(reply.text+e.text).slice(0,12000);
    }else if(e.type==='turn.replied'){
      reply=undefined;
      if(typeof e.text==='string')messages.push({role:'Werk',seq,text:e.text.slice(0,12000)});
    }else if(['turn.started','turn.steered'].includes(e.type)){
      reply=undefined;
      if(typeof e.text==='string')messages.push({prompt:true,role:promptRole(e),seq,text:e.text.slice(0,12000)});
    }else if(e.type==='turn.finished'||e.type==='tool.started')reply=undefined;
    if(messages.length>40)messages.shift();
  }
  return messages;
}
export default {
  async onStart(ctx){
    stopSetup=setup(ctx);setConfig(ctx.storage.get('connection'));loadTrusted(ctx);removeStaleTransfers();
    stopQueues=watchQueues(ctx);
    ctx.onThreadEvent(id=>{for(const v of viewers)if(v.id===id)v.wake()});
    const files=new Map([...assets.keys()].map(path=>[path,path.endsWith('.png')?Buffer.from(readFileSync(new URL('.'+path.replace('.png','.b64'),import.meta.url),'utf8'),'base64'):readFileSync(new URL('.'+(path==='/'?'/index.html':path),import.meta.url))]));
    ctx.ui.registerPanel({id:'control',title:'Pocketwerk',icon:'smartphone',when:'always',surfaces:['thread','bot'],htmlFile:'panel.html'});
    ctx.rpc.handle('control',()=>{
      prune();return {config,queueConnected,history:ctx.storage.get('history')!==false,lease:config?.mode==='WireGuard'?leaseInfo?.():undefined,phone:phoneServer?.listening?phoneOrigin:'',spaces:spacesFor(ctx),
        addresses:{Tailscale:addresses('Tailscale'),WireGuard:addresses('WireGuard')},
        devices:[...devices.values()].map(({id,name,last})=>({id,name,last})),expires:pairing?.until||0};
    });
    ctx.rpc.handle('pairDevice',async payload=>{
      const current=phoneServer;
      if(!current?.listening||!config)return {};
      if(!await ctx.ui.confirm({title:'Pair your phone?',message:'Only scan on your own phone. Trust lasts until revoked or inactive for 30 days. '+(config.full?'Includes messaging, attachments, all bots, supported approvals, model changes and ChatGPT reconnection over HTTPS.':'Read-only thread history.'),confirmLabel:'Pair'}))return {};
      if(current!==phoneServer||!current.listening)return {};
      const result=issuePairing(!!payload?.manual);
      if(payload?.manual){await ctx.ui.confirm({title:'Open '+phoneOrigin,message:'Enter '+pairing.code+' within two minutes.',confirmLabel:'Close'});return {manual:true}}
      return result;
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
      else {const ids=new Set(ctx.storage.get('excluded')??[]);payload.enabled?ids.delete(space.id):ids.add(space.id);ctx.storage.set('excluded',[...ids]);refreshSpaces?.()}
      for(const v of viewers)v.wake();
      return {ok:true};
    });
    ctx.ui.registerCommand({id:'revoke',title:'Disconnect Pocketwerk',icon:'unlink',run:()=>{reset();ctx.ui.notify({title:'Pocketwerk disconnected'})}});
    ctx.workspace.onEnabledChange(()=>{pairing=undefined;refreshSpaces?.();prune()});
    // Stage TLS alongside HTTP. Only a successful secure cookie round trip can retire HTTP.
    const canMove=session=>config?.mode==='Tailscale'&&!config.dns&&devices.size===1&&devices.get(session.token)===session&&session.until>Date.now();
    async function prepareUpgrade(session,source,dns,send){
      if(!canMove(session)||preparingUpgrade||!validName(dns))return send(409);
      preparingUpgrade=true;
      try{
        const current=config,options=await tlsFor(current.mac,dns);
        if(source!==phoneServer||!canMove(session)||config!==current)return send(409);
        cancelUpgrade();
        const host=dns+':'+upgradePort,code=randomBytes(32).toString('hex');
        const listener=createSecureServer(options,(req,res)=>handle(req,res,listener));
        const pending=upgrade={listener,source,session,host,dns,proof:fingerprint(code),until:Date.now()+120000,timer:setTimeout(cancelUpgrade,120000)};
        listener.requestTimeout=15000;
        listener.prependListener('connection',socket=>{if((listener!==phoneServer&&listener!==upgrade?.listener)||!allowed(socket))socket.destroy()});
        listener.on('error',()=>{if(upgrade===pending)cancelUpgrade();else if(phoneServer===listener){listener.close();phoneServer=undefined}});
        await new Promise((resolve,reject)=>{
          listener.once('error',reject);listener.once('close',reject);listener.listen(upgradePort,current.mac,resolve);
        });
        if(upgrade!==pending||source!==phoneServer||!canMove(session))return send(409);
        return send(200,{link:'https://'+host+'/#upgrade='+code});
      }catch{return send(503)}finally{preparingUpgrade=false}
    }
    const handle=async(req,res,listener)=>{
      res.setHeader('Cache-Control','no-store');
      res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' blob:; frame-src 'self' https:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
      res.setHeader('X-Content-Type-Options','nosniff');
      res.setHeader('Referrer-Policy','no-referrer');
      function send(status,data={}){res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data))}
      try{
        const host=req.headers.host;
        const pending=listener===upgrade?.listener?upgrade:null;
        if(!allowed(req.socket)||host!==(pending?pending.host:phoneHost))return send(403);
        const origin=pending?'https://'+pending.host:phoneOrigin;
        if(pending&&(!canMove(pending.session)||pending.until<Date.now()||pending.source!==phoneServer))return send(403);
        if(req.method==='GET'&&(req.url==='/preview-frame.html'||/^[/]preview-frame[/][a-zA-Z0-9%_.-]+[.]html?$/.test(req.url))){
          res.setHeader('Content-Security-Policy',"sandbox allow-scripts; default-src 'none'; script-src 'unsafe-inline' data: blob:; style-src 'unsafe-inline' data:; img-src data: blob:; font-src data:; connect-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'self'");
          res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(files.get('/preview-frame.html'));
        }
        if(req.method==='GET'&&files.has(req.url)){
          res.writeHead(200,{'Content-Type':assets.get(req.url)});return res.end(files.get(req.url));
        }
        const binary=req.url==='/trusted/part';
        if(req.method!=='POST'||req.headers.origin!==origin||req.headers['content-type']!==(binary?'application/octet-stream':'application/json'))return send(403);
        if(!req.url.startsWith('/trusted/'))return send(401);
        req.url=req.url.slice('/trusted'.length);
        const raw=req.headers.cookie?.split(/; */).find(x=>x.startsWith('pw-trust='))?.slice(9);
        const key=raw&&/^[a-f0-9]{64}$/.test(raw)?fingerprint(raw):undefined;
        if(binary){
          const device=devices.get(key);
          const valid=()=>!!device&&device===devices.get(key)&&device.origin===origin&&device.until>Date.now()&&listener===phoneServer&&config?.full&&allowed(req.socket);
          if(!valid())return send(403);
          return await receivePart(req,device,()=>{
            const t=transfers.get(device);if(!t||!valid())return false;
            const spaces=spacesFor(ctx).filter(w=>w.enabled);
            return !t.id?spaces.some(w=>w.id===t.workspaceId):ctx.bots.all().some(b=>b.threadId===t.id)||ctx.workspace.threads().some(row=>row.id===t.id&&visibleThread(row)&&spaces.some(w=>w.id===row.workspaceId));
          },send);
        }
        const limit=config.full&&req.url==='/transfer'?4096:config.full&&req.url==='/act'?maxActionBody:config.full&&['/subscriptions','/models'].includes(req.url)?10000:512;
        if(limit>512&&(devices.get(key)?.origin!==phoneOrigin||devices.get(key)?.until<=Date.now()))return send(401);
        if(limit===maxActionBody&&Number(req.headers['content-length'])>limit)return send(413);
        let body='',received=0;req.setEncoding('utf8');
        for await(const chunk of req){
          received+=limit===maxActionBody?Buffer.byteLength(chunk):chunk.length;
          if(received>limit)return send(413);
          body+=chunk;
        }
        const input=JSON.parse(body);
        if(!allowed(req.socket))return send(403);
        prune();
        if(pending){
          if(pending!==upgrade||pending.source!==phoneServer||!canMove(pending.session)||pending.until<Date.now())return send(403);
          if(req.url==='/exchange'&&pending.proof&&typeof input.code==='string'&&fingerprint(input.code)===pending.proof){
            pending.proof=null;
            const secret=randomBytes(32).toString('hex');pending.digest=fingerprint(secret);
            rememberCookie(res,secret,trustSeconds,true);return send(200);
          }
          if(req.url!=='/confirmUpgrade'||!key||key!==pending.digest||pending.session.busy)return send(403);
          const next={...config,dns:pending.dns,upgraded:true},session=pending.session;
          ctx.storage.set('connection',next);
          clearTimeout(pending.timer);upgrade=undefined;pairing=undefined;
          setConfig(next);phoneServer=listener;
          devices.delete(session.token);session.token=key;session.origin=origin;
          session.last=Date.now();session.until=session.last+trustSeconds*1000;
          devices.set(key,session);saveTrusted();
          for(const v of viewers)v.stop();
          pending.source.close();pending.source.closeAllConnections();
          return send(200);
        }
        if(listener!==phoneServer)return send(403);
        if(req.url==='/pair'){ 
          if(!pairing||(pairing.origin&&pairing.origin!==origin)||Date.now()>pairing.until||pairing.tries--<=0||input.code!==pairing.code)return send(401);
          pairing=undefined;
          const name=(req.headers['user-agent']||'').match(/iPhone|iPad|Android|Macintosh|Windows|Linux/)?.[0]||'Browser';
          const session={answered:new Set(),name,id:randomBytes(12).toString('hex'),last:Date.now(),token:randomBytes(32).toString('hex'),origin,until:Date.now()+86400000};
          {
            const secret=session.token;
            session.token=fingerprint(secret);
            session.until=session.last+trustSeconds*1000;
            if(key)devices.delete(key);
            devices.set(session.token,session);
            saveTrusted();rememberCookie(res,secret,trustSeconds);
            return send(200);
          }
        }
        const session=devices.get(key);
        if(!session||session.origin!==origin||session.until<Date.now())return send(401);
        if(req.url==='/upgradeName'&&canMove(session))return send(200,{dns:await tlsFor(config.mac)});
        if(req.url==='/upgrade')return await prepareUpgrade(session,listener,input.dns,send);
        if(req.url==='/logout'){
          devices.delete(session.token);
          for(const viewer of viewers)if(viewer.session===session)viewer.stop();
          saveTrusted();rememberCookie(res,'',0)
          return send(200);
        }
        session.last=Date.now();
        if(session.last+trustSeconds*1000-session.until>=60000){
          session.until=session.last+trustSeconds*1000;
          saveTrusted();rememberCookie(res,raw,trustSeconds);
        }
        // An incomplete visibility index is not evidence of removal. Never serve stale IDs.
        if(['/snapshot','/thread','/chat','/stream'].includes(req.url)&&
          (!queueConnected||spacesFor(ctx).some(w=>w.enabled&&!visibleBySpace.has(w.id))))return send(503);
        const data=config.full?mobileSnapshot(ctx):snapshot(ctx);
        if(config.full&&req.url==='/transfer')return transferControl(session,data,input,send);
        if(config.full&&req.url==='/models')return await modelControl(ctx,input,session,data,send);
        if(config.full&&req.url==='/subscriptions')return await subscriptions(input,session,send);
        if(config.full&&req.url==='/act')return await act(ctx,input,session,data,send,fn=>res.once('finish',fn));
        if(req.url==='/snapshot')return send(200,{...data,canUpgrade:canMove(session)});
        const thread=data.threads.some(t=>t.id===input.id);
        const full=config.full&&(thread||data.bots.some(t=>t.id===input.id));
        if(full&&req.url==='/queuedPreview')return queuedPreview(ctx,input.id,input.ref,send);
        if((thread&&req.url==='/thread')||(full&&['/chat','/stream','/page'].includes(req.url))){
          const id=input.id;
          let events=[];
          if(ctx.storage.get('history')!==false){
            const live=ctx.threads.events(id)??[];
            if(live.length)events=transcriptEvents(live);
            else{
              try{events=await savedHistory(id)}catch{return send(502)}
              // A device, workspace or thread may have been revoked during the read.
              if(devices.get(key)!==session||session.until<=Date.now()||listener!==phoneServer)return send(401);
              if(!queueConnected)return send(503);
              if(!queueAllowed(ctx,id))return send(404);
              const current=ctx.threads.events(id)??[];
              if(current.length)events=transcriptEvents(current);
            }
          }
          if(req.url==='/page')return servePage(ctx,input,send,events);
          if(req.url==='/stream')return liveChat(ctx,id,session,res,events);
          if(req.url==='/thread')return send(200,ctx.storage.get('history')===false?[{role:'Pocketwerk',text:'Message access is off on the Mac.'}]:historyFor(events));
          return send(200,conversation(ctx,id,events));
        }
        send(404);
      }catch(e){send(e.code==='ENOSPC'?507:400)}
    };
    startPhone(ctx,handle);
    homeRouter=ctx.secrets?.get('EE_HOME_GATEWAY')||ctx.storage.get('legacyGateway');
    if(typeof homeRouter==='string'&&/^(?:[a-f0-9]{1,2}:){5}[a-f0-9]{1,2}$/.test(homeRouter))stopRenewal=startRenewal(ctx);
  },
  onStop(){for(const d of transfers.keys())discardTransfer(d);stopRenewal?.();stopSetup?.();stopQueues?.();for(const v of viewers)v.stop();stopPhone?.();pairing=undefined;devices.clear();}
};
