const $=s=>document.querySelector(s),rpc=(m,p)=>window.n8nWerkMod.rpc(m,p);
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
let mode='',state,profiles,expiry,busy=false;
async function run(fn){
  if(busy)return;
  busy=true;$('#error').textContent='';
  try{await fn()}catch(e){$('#error').textContent=e.message||'Check the connection and refresh.'}finally{busy=false}
}
function click(id,fn){if($(id))$(id).onclick=()=>run(fn)}
const help='<button id="help">Ask Werk to help set up WireGuard</button><small>Opens a draft for you to review. Nothing is sent.</small>';
function access(){return `<details><summary>Workspaces <span class="tag">${state.spaces.filter(s=>s.enabled).length} enabled</span></summary>${state.spaces.map((s,i)=>`<label>${esc(s.name)}<input type="checkbox" data-space="${i}" ${s.enabled?'checked':''}></label>`).join('')}<small>New workspaces follow Werk’s mod permissions. Full access also includes all bot chats.</small></details>`}
function home(){return `<h1>Take Werk with you.</h1><p>Connect your phone privately. Your Mac runs Werk and keeps your data.</p>
<button id="ts" class="choice"><b>›</b>Tailscale <span class="tag recommend">Recommended</span><small>Sign in on both devices, then pick your phone. No router setup.</small></button>
<button id="wg" class="choice"><b>›</b>WireGuard<small>Use a tunnel you already have or prepare both profiles here. May need router setup.</small></button><p>Phone access is off. You choose when to enable it.</p>`}
function wire(){return `<ol><li>Install <a href="https://www.wireguard.com/install/">WireGuard</a> on both devices.</li><li>Already connected? Turn on both tunnels and refresh. Otherwise, ask Werk to guide you.</li></ol>${help}
<details ${profiles?'open':''}><summary>Prepare both profiles</summary>${profiles?`<p>In Finder press ⇧⌘G and paste this folder:</p><code>${esc(profiles.folder)}</code><ol><li>Import Pocketwerk.conf in WireGuard on your Mac.</li><li>Open Phone.html. In WireGuard on your phone tap + → Scan from QR code. Close the page.</li><li>Turn both tunnels on and refresh. Check the handshake before pairing.</li></ol><p>Keep these files private. Removed after 10 minutes while Werk runs.</p><button id="clear">Remove temporary files</button>`:`<p>Use your home public IPv4 or DNS name. The same UDP port must reach WireGuard on this Mac. Never forward TCP 43871.</p><label for="endpoint">Home address</label><input id="endpoint" placeholder="vpn.example.com"><label for="port">WireGuard UDP port</label><input id="port" type="number" value="51820"><button id="prepare">Create local profiles</button>`}</details>`}
async function setup(){
  const ts=mode==='Tailscale',ips=state.addresses[mode],peers=ts&&ips.length?await rpc('discover'):[];
  const phones=peers.filter(p=>p.online&&p.mobile);
  const selected=phones.length===1?phones[0].ip:'';
  const mac=profiles&&!ts&&ips.includes(profiles.mac)?profiles.mac:ips[0];
  return `<button id="back" class="link">‹ Change connection</button><h1>${mode}</h1>${ts?`<ol><li>Install <a href="https://tailscale.com/download">Tailscale</a> on your Mac and phone.</li><li>Sign in to the same private network on both. Turn Tailscale on, then refresh here.</li></ol>`:wire()}
  ${!mac?`<section>No matching Mac tunnel yet.<button id="retry">Check again</button></section>`:`<section><small>Mac VPN address detected</small><select aria-label="Mac VPN address" id="mac">${ips.map(ip=>`<option ${ip===mac?'selected':''}>${esc(ip)}</option>`).join('')}</select>
  ${ts&&!peers.length?`<p>No devices found. Open Tailscale on both devices, check they’re on the same network and refresh.</p>`:peers.length?`<label for="peer">${selected?'Phone detected':'Choose your phone'}</label><select id="peer"><option value="">Select a device</option>${peers.map(p=>`<option value="${esc(p.ip)}" ${selected===p.ip?'selected':''} ${p.online?'':'disabled'}>${esc(p.name)} (${esc(p.ip)})${p.online?'':' offline'}</option>`).join('')}</select>`:`<label for="peer">Phone’s ${mode} IPv4</label><input id="peer" value="${!ts&&profiles?.mac===mac?esc(profiles.peer):''}"><small>In WireGuard on your phone, look under Interface → Addresses. Omit /32.</small>`}
  <fieldset class="permissions"><legend>Phone access</legend><label><input type="radio" name="permission" id="full" checked><span>Full access<small>Start threads, send messages and files, use all bots and respond to approvals with your Mac permissions.</small></span></label><label><input type="radio" name="permission" id="readonly"><span>Read only<small>View threads and message history without taking actions.</small></span></label></fieldset></section>${access()}<button id="enable" class="primary" ${ts&&!selected?'disabled':''}>Enable phone access</button>`}`;
}
async function active(){
  const ts=state.config.mode==='Tailscale';
  const peer=ts?(await rpc('discover')).find(p=>p.ip===state.config.peer):null;
  return `<span class="step">${esc(state.config.mode)} <span class="tag">${state.config.full?'Full access':'Read only'}</span></span>${ts?`<p id="detected">${esc(peer?.name||state.config.peer)} <span class="tag ${peer?.online?'recommend':''}">${peer?.online?'Online':peer?'Offline':'Not detected'}</span></p>`:''}<h1>${!state.phone?'Waiting for VPN':state.devices.length?'Phone paired':'Pair your phone'}</h1><p>${state.phone?'Turn on your VPN. Scan with your phone camera, not the VPN app.':'Turn on the selected tunnel on this Mac and refresh.'}</p>
${state.phone?`<code>${esc(state.phone)}</code><div id="qr"></div><p id="hint"></p><button class="primary" id="pair">Show pairing QR</button><button id="manual">Use a code</button>`:''}
${state.devices.map((d,i)=>`<div class="row"><span>${esc(d.name)}<small>Last active ${new Date(d.last).toLocaleDateString()}</small></span><button class="link" data-revoke="${i}">Revoke</button></div>`).join('')}${access()}<p>Keep Werk open and your Mac awake. Trust expires after 30 inactive days.</p><button id="off">Disable and unpair</button>`}
async function render(){
  clearTimeout(expiry);state=await rpc('control');
  $('main').innerHTML=state.config?await active():mode?await setup():home();
  click('#ts',()=>{mode='Tailscale';return render()});click('#wg',()=>{mode='WireGuard';return render()});click('#back',()=>{mode='';return render()});
  click('#retry',render);click('#help',()=>rpc('help'));
  click('#prepare',async()=>{profiles=await rpc('prepare',{endpoint:$('#endpoint').value.trim(),port:Number($('#port').value)});if(profiles)await render()});
  click('#clear',async()=>{await rpc('clearProfiles');profiles=null;await render()});
  if($('#enable')&&$('#peer')&&mode==='Tailscale')$('#peer').onchange=()=>{$('#enable').disabled=!$('#peer').value};
  click('#enable',async()=>{if(await rpc('configure',{mode,mac:$('#mac').value,peer:$('#peer').value.trim(),full:$('#full').checked})){await rpc('clearProfiles');profiles=null;await render()}});
  click('#off',async()=>{await rpc('disable');mode='';await render()});
  click('#manual',async()=>{await rpc('pairDevice',{manual:true});await render()});
  click('#pair',async()=>{const result=await rpc('pairDevice');if(!result.link)return;const q=qrcode(0,'M');q.addData(result.link);q.make();$('#qr').innerHTML=q.createSvgTag(5,24);$('#hint').textContent='Use once within two minutes. Refresh here after scanning.';expiry=setTimeout(()=>run(render),Math.max(0,result.expires-Date.now()))});
  document.querySelectorAll('[data-space]').forEach(n=>n.onchange=()=>run(async()=>{const s=state.spaces[n.dataset.space];try{if((await rpc('access',{id:s.id,enabled:n.checked})).ok){s.enabled=n.checked;n.closest('details').querySelector('.tag').textContent=state.spaces.filter(s=>s.enabled).length+' enabled'}}finally{n.checked=s.enabled}}));
  document.querySelectorAll('[data-revoke]').forEach(n=>n.onclick=()=>run(async()=>{await rpc('disconnect',{id:state.devices[n.dataset.revoke].id});await render()}));
}
click('#reload',render);run(render);
