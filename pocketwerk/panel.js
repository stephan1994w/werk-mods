const $=s=>document.querySelector(s),rpc=(m,p)=>window.n8nWerkMod.rpc(m,p);
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
let changing=false,mode='',state,profiles,expiry,busy=false;
async function run(fn){
  if(busy)return;
  busy=true;$('#error').textContent='';
  try{await fn()}catch(e){$('#error').textContent=e.message||'Check the connection and refresh.'}finally{busy=false}
}
function click(id,fn){if($(id))$(id).onclick=()=>run(fn)}
const help='<button id="help">Ask Werk to help set up WireGuard</button><small>Opens a draft for you to review. Nothing is sent.</small>';
function access(){return `<details><summary>Workspaces <span class="tag">${state.spaces.filter(s=>s.enabled).length} enabled</span></summary>${state.spaces.map((s,i)=>`<label>${esc(s.name)}<input type="checkbox" data-space="${i}" ${s.enabled?'checked':''}></label>`).join('')}<small>New workspaces follow Werk’s mod permissions. Full access also includes all bot chats, model changes and ChatGPT reconnection over HTTPS.</small></details>`}
function home(){return `<h1>Take Werk with you.</h1><p>Connect your phone privately. Your Mac runs Werk and keeps your data.</p>
<button id="ts" class="choice"><b>›</b>Tailscale <span class="tag recommend">Recommended</span><small>Sign in on both devices, then pick your phone. No router setup.</small></button>
<button id="wg" class="choice"><b>›</b>WireGuard<small>Use a tunnel you already have or prepare both profiles here. May need router setup.</small></button><p>${changing?'Your current connection stays active until you confirm a replacement. Switching unpairs existing browsers.':'Phone access is off. You choose when to enable it.'}</p>`}
function wire(){return `<ol><li>Install <a href="https://www.wireguard.com/install/">WireGuard</a> on both devices.</li><li>Already connected? Turn on both tunnels and refresh. Otherwise, ask Werk to guide you.</li></ol>${help}
<details ${profiles?'open':''}><summary>Prepare both profiles</summary>${profiles?`<p>In Finder press ⇧⌘G and paste this folder:</p><code>${esc(profiles.folder)}</code><ol><li>Import Pocketwerk.conf in WireGuard on your Mac.</li><li>Open Phone.html. In WireGuard on your phone tap + → Scan from QR code. Close the page.</li><li>Turn both tunnels on and refresh. Check the handshake before pairing.</li></ol><p>Keep these files private. Removed after 10 minutes while Werk runs.</p><button id="clear">Remove temporary files</button>`:`<p>Use your home public IPv4 or DNS name. The same UDP port must reach WireGuard on this Mac. Never forward TCP 43871.</p><label for="endpoint">Home address</label><input id="endpoint" placeholder="vpn.example.com"><label for="port">WireGuard UDP port</label><input id="port" type="number" value="51820"><button id="prepare">Create local profiles</button>`}</details>`}
async function setup(){
  const ts=mode==='Tailscale',ips=state.addresses[mode],peers=ts&&ips.length?await rpc('discover'):[];
  const phones=peers.filter(p=>p.online&&p.mobile);
  const selected=peers.some(p=>p.online&&p.ip===state.config?.peer)?state.config.peer:phones.length===1?phones[0].ip:'';
  const mac=ips.includes(state.config?.mac)?state.config.mac:profiles&&!ts&&ips.includes(profiles.mac)?profiles.mac:ips[0];
  return `<button id="back" class="link">‹ Change connection</button><h1>${mode}</h1>${ts?`<ol><li>Install <a href="https://tailscale.com/download">Tailscale</a> on your Mac and phone.</li><li>Sign in to the same private network on both. Turn Tailscale on, then refresh here.</li></ol>`:wire()}
  ${!mac?`<section>No matching Mac tunnel yet.<button id="retry">Check again</button></section>`:`<section><small>Mac VPN address detected</small><select aria-label="Mac VPN address" id="mac">${ips.map(ip=>`<option ${ip===mac?'selected':''}>${esc(ip)}</option>`).join('')}</select>
  ${ts&&!peers.length?`<p>No devices found. Open Tailscale on both devices, check they’re on the same network and refresh.</p>`:peers.length?`<label for="peer">${selected?'Phone detected':'Choose your phone'}</label><select id="peer"><option value="">Select a device</option>${peers.map(p=>`<option value="${esc(p.ip)}" ${selected===p.ip?'selected':''} ${p.online?'':'disabled'}>${esc(p.name)} (${esc(p.ip)})${p.online?'':' offline'}</option>`).join('')}</select>`:`<label for="peer">Phone’s ${mode} IPv4</label><input id="peer" value="${state.config?.mode===mode?esc(state.config.peer):!ts&&profiles?.mac===mac?esc(profiles.peer):''}"><small>In WireGuard on your phone, look under Interface → Addresses. Omit /32.</small>`}
  ${ts?'<label>Android installation (HTTPS)<input type="checkbox" id="https" '+(state.config?.dns?'checked':'')+'></label><small>Enable HTTPS certificates in Tailscale DNS first. Your Mac’s Tailscale hostname appears in public certificate records.</small>':''}
  <fieldset class="permissions"><legend>Phone access</legend><label><input type="radio" name="permission" id="full" ${state.config?.full===false?'':'checked'}><span>Full access<small>Start threads, send messages and files, use all bots and respond to approvals with your Mac permissions. Change models and reconnect ChatGPT over HTTPS.</small></span></label><label><input type="radio" name="permission" id="readonly" ${state.config?.full===false?'checked':''}><span>Read only<small>View threads and message history without taking actions.</small></span></label></fieldset></section>${changing?'<p>Confirming will unpair existing browsers. Pair again after saving.</p>':access()}<button id="enable" class="primary" ${ts&&!selected?'disabled':''}>${ts?'Enable and show QR':'Enable phone access'}</button>`}`;
}
let scan;
async function active(){
  const ts=state.config.mode==='Tailscale';
  const peer=ts?(await rpc('discover')).find(p=>p.ip===state.config.peer):null;
  return `<span class="step">${esc(state.config.mode)} <span class="tag">${state.config.full?'Full access':'Read only'}</span></span>${ts?`<p id="detected">${esc(peer?.name||state.config.peer)} <span class="tag ${peer?.online?'recommend':''}">${peer?.online?'Online':peer?'Offline':'Not detected'}</span></p>`:''}<h1>${!state.phone?'Waiting for VPN':scan?'Scan to open Pocketwerk':state.devices.length?'Phone paired':'Pair your phone'}</h1><p>${!state.phone?'Turn on the selected tunnel on this Mac and refresh.':scan?'Use your phone camera, then tap the link. Your browser will pair automatically.':state.devices.length?'Open Pocketwerk in the same browser next time.':'Keep your VPN on and use your phone camera.'}</p>
${state.phone?`${scan?'<div id="qr"></div><p id="hint">Single use, valid for two minutes.</p>':'<code>'+esc(state.phone)+'</code><button class="primary" id="pair">'+(state.devices.length?'Pair another browser':'Show pairing QR')+'</button>'}<button class="link" id="manual">Use a code instead</button>`:''}
${ts&&!scan?(state.config.dns?'<p>Android installation enabled. Open Pocketwerk in Chrome and go to Settings to install.</p>':'<button id="android">Enable Android installation</button><small>Requires Tailscale HTTPS. You’ll pair again after switching.</small>'):''}
${state.devices.map((d,i)=>`<div class="row"><span>${esc(d.name)}<small>Last active ${new Date(d.last).toLocaleDateString()}</small></span><button class="link" data-revoke="${i}">Revoke</button></div>`).join('')}${access()}
<details><summary>Connection details</summary><p>Phone: ${esc(state.config.peer)}<br>Mobile access: ${state.phone?'Listening':'Waiting for VPN'}<br>Message queue: ${state.queueConnected?'Connected':'Unavailable'}</p>${state.lease?`<p>WireGuard renewal: ${state.lease.enabled?esc(state.lease.state):'paused'}${state.lease.expires?'<br>Lease expires '+new Date(state.lease.expires).toLocaleString():''}</p><small>To pause or resume, use Manage WireGuard renewal in the command menu.</small>`:''}</details>
<label>Show message history<input type="checkbox" id="history" ${state.history?'checked':''}></label>
<button id="edit">Edit access or connection</button><button id="switch">Switch VPN</button><p>Keep Werk open and your Mac awake. Trust expires after 30 inactive days.</p><button id="off">Disable and unpair</button>`}
async function render(){
  clearTimeout(expiry);state=await rpc('control');
  if(!state.phone||scan?.expires!==state.expires||Date.now()>=state.expires)scan=null;
  if(!state.config)changing=false;
  $('main').innerHTML=state.config&&!changing?await active():(changing?'<button class="link" id="cancel">Cancel changes</button>':'')+(mode?await setup():home());
  click('#switch',()=>{changing=true;mode='';return render()});
  click('#edit',()=>{changing=true;mode=state.config.mode;return render()});
  click('#cancel',()=>{changing=false;mode='';return render()});
  if($('#history'))$('#history').onchange=()=>run(async()=>{const n=$('#history');try{if((await rpc('access',{kind:'history',enabled:n.checked})).ok)state.history=n.checked}finally{n.checked=state.history}});
  if(scan&&$('#qr')){
    const q=qrcode(0,'M');q.addData(scan.link);q.make();$('#qr').innerHTML=q.createSvgTag(5,24);
    window.scrollTo(0,0);
    const current=scan;
    const check=async()=>{
      if(current!==scan)return;
      if(Date.now()>=current.expires){$('#qr')?.replaceChildren();scan=null;return run(render)}
      if(!busy)try{const next=await rpc('control');if(!busy&&current===scan&&next.expires!==current.expires)return run(render)}catch{}
      if(current===scan)expiry=setTimeout(check,1000);
    };
    expiry=setTimeout(check,1000);
  }
  click('#ts',()=>{mode='Tailscale';return render()});click('#wg',()=>{mode='WireGuard';return render()});click('#back',()=>{mode='';return render()});
  click('#retry',render);click('#help',()=>rpc('help'));
  click('#prepare',async()=>{profiles=await rpc('prepare',{endpoint:$('#endpoint').value.trim(),port:Number($('#port').value)});if(profiles)await render()});
  click('#clear',async()=>{await rpc('clearProfiles');profiles=null;await render()});
  if($('#enable')&&$('#peer')&&mode==='Tailscale')$('#peer').onchange=()=>{$('#enable').disabled=!$('#peer').value};
  click('#enable',async()=>{const result=await rpc('configure',{mode,https:!!$('#https')?.checked,mac:$('#mac').value,peer:$('#peer').value.trim(),full:$('#full').checked});if(result){changing=false;mode='';scan=result.link?result:null;await rpc('clearProfiles');profiles=null;await render()}});
  click('#off',async()=>{await rpc('disable');mode='';await render()});
  click('#manual',async()=>{await rpc('pairDevice',{manual:true});await render()});
  click('#android',async()=>{const result=await rpc('configure',{...state.config,https:true});if(result){scan=result.link?result:null;await render()}});
  click('#pair',async()=>{const result=await rpc('pairDevice');if(result.link){scan=result;await render()}});
  document.querySelectorAll('[data-space]').forEach(n=>n.onchange=()=>run(async()=>{const s=state.spaces[n.dataset.space];try{if((await rpc('access',{id:s.id,enabled:n.checked})).ok){s.enabled=n.checked;n.closest('details').querySelector('.tag').textContent=state.spaces.filter(s=>s.enabled).length+' enabled'}}finally{n.checked=s.enabled}}));
  document.querySelectorAll('[data-revoke]').forEach(n=>n.onclick=()=>run(async()=>{await rpc('disconnect',{id:state.devices[n.dataset.revoke].id});await render()}));
}
click('#reload',render);run(render);
