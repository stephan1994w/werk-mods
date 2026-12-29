const $=id=>document.getElementById(id);
const rpc=(method,payload)=>window.n8nWerkMod.rpc(method,payload);
let network={},qrExpiry,revision=0;
function el(tag,text){const n=document.createElement(tag);n.textContent=text;return n}
function action(text,run){const b=el('button',text);b.onclick=()=>perform(run);return b}
async function perform(run){$('error').textContent='';try{await run()}catch{$('error').textContent='Could not complete that action. Refresh and check the connection.'}await update()}
async function update(check=false){
 const id=++revision;
 try{
 if(check)network=await rpc('network');
 const d=await rpc('control');if(id!==revision)return;
 const ready=d.remote&&network.served&&!network.public&&d.remote==='https://'+network.name;
 $('live').textContent=(d.listening?'● Running':'Offline')+' · '+d.devices.length+' paired';
 $('devices').replaceChildren();if(!d.devices.length)$('devices').append(el('p','No paired devices.'));
 for(const device of d.devices){const row=el('div','');row.className='device';const line=el('div','');line.className='line';line.append(el('b',device.name),action('Revoke',()=>rpc('disconnect',{id:device.id})));row.append(line,el('small','Last seen '+new Date(device.last).toLocaleString()+' · '+(device.origin===d.local?'Mac':device.name==='Pixel'?'Trusted · WireGuard':'Private HTTPS')),el('p','Expires '+new Date(device.until).toLocaleString()));$('devices').append(row)}
 $('stop').disabled=!d.devices.length&&!d.expires;
 $('mode').textContent=d.phone?'WireGuard · Pixel ready':ready?'Private HTTPS configured':d.remote?'Private route unverified':'Mac only';
 $('guide').textContent=d.phone?'Turn on WireGuard, scan with your Pixel Camera and open in Chrome. Use the same browser next time.':ready?'Scan the one-time QR with your Android camera.':'This address opens on your Mac, not your phone. A private route is needed for Android.';
 $('address').textContent=d.phone||(ready?d.remote:d.local);
 $('net').textContent=d.phone?'EE Hub · '+d.lease.state+(d.lease.expires?' · expires '+new Date(d.lease.expires).toLocaleString():''):(network.state||'Not checked')+(network.public?' · Public Funnel detected. Do not pair.':network.served?' · Serve route detected':' · No verified Serve route');
 $('local').textContent='Mac: '+d.local+(d.remote?' · Configured: '+d.remote:'');
 $('manual').hidden=!d.phone;
 $('pair').textContent=d.phone?'Pair Pixel with QR':ready?'Pair phone with QR':'Show Mac pairing code';$('pair').disabled=!d.phone&&!!d.remote&&!ready;
 if(!d.expires||qrExpiry!==d.expires)$('qr').replaceChildren();
 $('pending').replaceChildren();if(d.expires)$('pending').append(el('p','Pairing expires at '+new Date(d.expires).toLocaleTimeString()),action('Cancel pairing',()=>rpc('disconnect',{cancel:true})));
 $('spaces').replaceChildren();for(const w of d.spaces){const label=el('label',w.name),input=document.createElement('input');input.type='checkbox';input.checked=w.enabled;input.onchange=()=>perform(()=>rpc('access',{id:w.id,enabled:input.checked}));label.append(input);$('spaces').append(label)}
 $('history').checked=d.history;
 }catch{$('error').textContent='Could not read Pocketwerk status.'}
}
$('refresh').onclick=()=>perform(()=>update(true));
$('history').onchange=()=>perform(()=>rpc('access',{kind:'history',enabled:$('history').checked}));
$('stop').onclick=()=>perform(()=>rpc('disconnect',{all:true}));
$('manual').onclick=()=>perform(()=>rpc('pairDevice',{manual:true}));
$('pair').onclick=()=>perform(async()=>{const result=await rpc('pairDevice');if(result.link){const qr=qrcode(0,'M');qr.addData(result.link);qr.make();qrExpiry=result.expires||(await rpc('control')).expires;$('qr').innerHTML=qr.createSvgTag(6,24)}});
for(const name of ['Memory library','Artifact library']){const label=el('label',name);label.append(el('small','Unavailable'));$('locked').append(label)}
update(true);setInterval(()=>{if(!document.hidden)update()},5000);
