const glyphs=["\n  <path d=\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\" />\n  <path d=\"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\" />\n","\n  <path d=\"M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z\" />\n  <path d=\"M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1\" />\n","\n  <path d=\"M12 8V4H8\" />\n  <rect width=\"16\" height=\"12\" x=\"4\" y=\"8\" rx=\"2\" />\n  <path d=\"M2 14h2\" />\n  <path d=\"M20 14h2\" />\n  <path d=\"M15 13v2\" />\n  <path d=\"M9 13v2\" />\n","\n  <rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" />\n  <path d=\"M3 9h18\" />\n  <path d=\"M9 21V9\" />\n","\n  <path d=\"M12 18V5\" />\n  <path d=\"M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4\" />\n  <path d=\"M17.707 6.294A3 3 0 1 0 12 5a3 3 0 1 0-5.707 1.294\" />\n  <path d=\"M17.996 5.125a4 4 0 0 1 2.526 5.77\" />\n  <path d=\"M18 18a4 4 0 0 0 2-7.465\" />\n  <path d=\"M19.967 17.482a4 4 0 1 1-7.967.517 4 4 0 1 1-7.967-.517\" />\n  <path d=\"M6 18a4 4 0 0 1-2-7.465\" />\n  <path d=\"M6.004 5.125a4 4 0 0 0-2.526 5.77\" />\n","\n  <path d=\"M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401\" />\n","\n  <circle cx=\"12\" cy=\"12\" r=\"4\" />\n  <path d=\"M12 2v2\" />\n  <path d=\"M12 20v2\" />\n  <path d=\"m4.93 4.93 1.41 1.41\" />\n  <path d=\"m17.66 17.66 1.41 1.41\" />\n  <path d=\"M2 12h2\" />\n  <path d=\"M20 12h2\" />\n  <path d=\"m6.34 17.66-1.41 1.41\" />\n  <path d=\"m19.07 4.93-1.41 1.41\" />\n","\n  <path d=\"M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16\" />\n  <rect width=\"20\" height=\"14\" x=\"2\" y=\"6\" rx=\"2\" />\n","\n  <path d=\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\" />\n  <path d=\"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\" />\n","\n  <path d=\"M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z\" />\n","\n  <path d=\"m6 9 6 6 6-6\" />\n","\n  <path d=\"M20 6 9 17l-5-5\" />\n","\n    <path d=\"M12 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6\" />\n    <path d=\"M17.5 3.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4Z\" />\n  ","\n    <rect x=\"3\" y=\"9\" width=\"12\" height=\"12\" rx=\"2.5\" />\n    <path d=\"M6 9v-.5A2.5 2.5 0 0 1 8.5 6h7A2.5 2.5 0 0 1 18 8.5v7a2.5 2.5 0 0 1-2.5 2.5H15\" />\n    <path d=\"M9 6v-.5A2.5 2.5 0 0 1 11.5 3h7A2.5 2.5 0 0 1 21 5.5v7a2.5 2.5 0 0 1-2.5 2.5H18\" />\n  "];
const svg=i=>'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+glyphs[i]+'</svg>';
const root=document.documentElement;root.dataset.theme='n8n';root.dataset.colorMode=location.pathname.endsWith('dark.html')?'dark':location.pathname.endsWith('threads.html')?'light':matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light';
function syncSystemBars(){
 const meta=document.querySelector('meta[name="theme-color"]');
 if(meta)meta.content=getComputedStyle(document.body).getPropertyValue('--system-bar').trim();
}
const barObserver=new MutationObserver(syncSystemBars);
barObserver.observe(root,{attributes:true,attributeFilter:['data-color-mode']});
barObserver.observe(document.body,{attributes:true,attributeFilter:['class']});
syncSystemBars();
const toggle=()=>{let dark=root.dataset.colorMode==='dark';return '<button id="theme" aria-label="Switch to '+(dark?'light':'dark')+' mode">'+svg(dark?6:5)+'</button>'};
const plane='<svg class="plane" aria-hidden="true" viewBox="0 0 150 198"><path d="M151 185C88 201 18 165 39 134C55 110 88 141 63 152C34 165 5 122 50 89" fill="none" stroke="currentColor" stroke-opacity=".58" stroke-width="2" stroke-linecap="round" stroke-dasharray="4 6"/><g class="fold" stroke="#28212c" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"><path fill="#efffbd" d="M9 55L136 16 93 112 62 82 41 101 44 70Z"/><path fill="#a6c751" d="M44 70L136 16 55 78 41 101Z"/><path fill="#799340" d="M41 101L55 78 72 81Z"/><path fill="#c5b6ef" d="M55 78L136 16 93 112Z"/><path fill="none" stroke-width="3.6" d="M84 70l-2 5m19 1-2 5"/><path fill="none" d="M86 81q2 8 9 3"/></g></svg>';
glyphs.push("\n  <path d=\"M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915\" />\n  <circle cx=\"12\" cy=\"12\" r=\"3\" />\n");
const face='<path d="M-10 -5v6M10 -5v6" stroke-width="4"/><path d="M-5 6q5 7 10 0" fill="none"/>';
const drawing=body=>'<svg class="plane" aria-hidden="true" viewBox="0 0 150 198"><g stroke="#28212c" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.8" fill="#dcfa83">'+body+'</g></svg>';
const gear=drawing('<g transform="translate(78 96)"><g class="gear"><path d="'+Array.from({length:8},(_,i)=>[[-22.5,43],[-13,43],[-9,56],[9,56],[13,43]].map(([a,r],j)=>{let t=(a+45*i)*Math.PI/180;return (i||j?'L':'M')+(Math.cos(t)*r).toFixed(1)+' '+(Math.sin(t)*r).toFixed(1)}).join('')).join('')+'Z"/><circle r="31" fill="#f4f0ff"/></g>'+face+'</g><path stroke="currentColor" fill="none" d="M19 66q5-12 17-20M25 49l-6 7M137 125q-6 12-16 19"/>');
const knot='M146 158C79 183 7 91 42 56S135 125 87 144S8 80 54 83S122 151 124 90S64 36 65 103S14 156 12 128';
const tangled=drawing('<g fill="none" class="tangle"><path stroke-width="14" d="'+knot+'"/><path stroke="#dcfa83" stroke-width="8" d="'+knot+'"/><path stroke="currentColor" d="M23 46l-9-6M34 34l-5-12M46 30l3-9"/></g>');
const moon=drawing('<g class="fold"><path d="M88 39A58 58 0 1 0 135 123Q56 128 88 39Z"/><path fill="none" d="M34 94q4 7 10 0m13 4q4 7 10 0m-22 9q4 4 8 1"/><path fill="#fff7cc" d="M114 44l4 15 14 4-14 4-4 14-4-14-14-4 14-4Z"/></g><path stroke="currentColor" fill="none" d="M84 95h8l-8 9h8m6-21h10l-10 11h10"/>');
const artwork={peek:'<svg aria-hidden="true" viewBox="0 0 60 65"><g stroke="#282029" stroke-width="2" stroke-linejoin="round"><g class="pal" fill="#ddf78b"><path d="M10 39Q6 0 14 4L24 15Q30 13 36 15L46 3Q54 0 50 39Z"/><g class="eyes" fill="#282029" stroke="none"><ellipse cx="23" cy="23" rx="1.8" ry="3.6"/><ellipse cx="37" cy="23" rx="1.8" ry="3.6"/></g><path d="M26 27Q30 32 34 27" fill="none"/></g><path fill="#ff93b4" d="M4 33H56V54Q56 57 52 58L30 64 8 58Q4 57 4 54Z"/><path stroke-dasharray="2 2" stroke-width="1" fill="none" d="M8 38V54L30 60 52 54V38"/><path fill="#55535a" stroke="none" transform="translate(15 41) scale(.125)" d="M48 96C52.5 96 54 94.5 54 90V78C54 60 60 54 78 54H90C108 54 114 60 114 78V90C114 94.5 115.5 96 120 96C124.5 96 126 94.5 126 90V78C126 60 132 54 150 54H162C180 54 186 60 186 78V90C186 94.5 187.5 96 192 96C196.5 96 198 94.5 198 90V78C198 60 204 54 222 54H234C238.5 54 240 52.5 240 48C240 43.5 238.5 42 234 42H222C204 42 198 36 198 18V6C198 1.5 196.5 0 192 0C187.5 0 186 1.5 186 6V18C186 36 180 42 162 42H150C132 42 126 36 126 18V6C126 1.5 124.5 0 120 0C115.5 0 114 1.5 114 6V18C114 36 108 42 90 42H78C60 42 54 36 54 18V6C54 1.5 52.5 0 48 0C43.5 0 42 1.5 42 6V18C42 36 36 42 18 42H6C1.5 42 0 43.5 0 48C0 52.5 1.5 54 6 54H18C36 54 42 60 42 78V90C42 94.5 43.5 96 48 96Z"/><g fill="#ddf78b"><rect x="11" y="30" width="10" height="8" rx="4"/><rect x="39" y="30" width="10" height="8" rx="4"/></g></g></svg>'};
const homeMark='<svg aria-hidden="true" class="homeMark" viewBox="0 0 64 48" preserveAspectRatio="none"><defs><mask id="pocketCut" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="48"><rect width="64" height="48" fill="white"/><path fill="black" stroke="black" stroke-width="4" transform="translate(8 11) scale(.2)" d="M48 96C52.5 96 54 94.5 54 90V78C54 60 60 54 78 54H90C108 54 114 60 114 78V90C114 94.5 115.5 96 120 96C124.5 96 126 94.5 126 90V78C126 60 132 54 150 54H162C180 54 186 60 186 78V90C186 94.5 187.5 96 192 96C196.5 96 198 94.5 198 90V78C198 60 204 54 222 54H234C238.5 54 240 52.5 240 48C240 43.5 238.5 42 234 42H222C204 42 198 36 198 18V6C198 1.5 196.5 0 192 0C187.5 0 186 1.5 186 6V18C186 36 180 42 162 42H150C132 42 126 36 126 18V6C126 1.5 124.5 0 120 0C115.5 0 114 1.5 114 6V18C114 36 108 42 90 42H78C60 42 54 36 54 18V6C54 1.5 52.5 0 48 0C43.5 0 42 1.5 42 6V18C42 36 36 42 18 42H6C1.5 42 0 43.5 0 48C0 52.5 1.5 54 6 54H18C36 54 42 60 42 78V90C42 94.5 43.5 96 48 96Z"/></mask></defs><path fill="currentColor" mask="url(#pocketCut)" d="M5 0H59Q64 0 64 5V33Q64 38 59 39L35 47.5Q32 48.5 29 47.5L5 39Q0 38 0 33V5Q0 0 5 0Z"/></svg>';
const composeButton='<button class="new peek" aria-label="New thread" data-go="n">'+artwork.peek+'<span>New</span></button>';

const $=s=>document.querySelector(s), main=$('main'),nav=$('nav');
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
let data,tab='Pocket',selected='',messages=[],query='',seq=0;
const expanded=new Set();
const sections=['Pocket','Running','Threads','New','Bots','Review'];
let project='',build='',newFrom='Pocket';
function route(){
 const params=new URLSearchParams();if(tab==='New')params.set('from',newFrom);if(project)params.set('workspace',project);if(selected)params.set('thread',selected);if(build&&selected)params.set('preview',build);
 return '#/'+tab.toLowerCase()+(params.size?'?'+params:'');
}
function saveRoute(replace=false){
 const hash=route();if(location.hash!==hash)history[replace?'replaceState':'pushState'](null,'',hash);
}
function readRoute(){
 const [path,search]=location.hash.slice(2).split('?'),params=new URLSearchParams(search);
 tab=sections.find(s=>s.toLowerCase()===path)||'Pocket';
 if(tab==='New')newFrom=sections.find(s=>s!=='New'&&s===params.get('from'))||'Pocket';
 project=tab==='Threads'||(tab==='New'&&newFrom==='Threads')?params.get('workspace')||'':'';
 selected=tab==='New'?'':params.get('thread')||'';
 build=selected?params.get('preview')||'':'';
}
function canLeaveDraft(){
 const dirty=[...document.querySelectorAll('#send textarea,#send input[type=file],#decide .custom,#decide .pick input,#rows [data-field]')].some(field=>{
  if(field.type==='file')return field.files.length>0;
  if(field.matches('[type=radio],[type=checkbox]'))return field.checked!==field.defaultChecked;
  return field.value!==field.defaultValue;
 });
 return !dirty||confirm('Discard this draft?');
}
window.addEventListener('popstate',()=>{
 settings.close();
 const old=route(),oldTab=tab,oldId=selected,oldProject=project,oldBuild=build;readRoute();
 if(old===route()||!data)return;
 if(oldId&&oldId===selected&&oldTab===tab&&oldProject===project){
  $('.pageViewer[open]')?.close();if(build)pageViewer(build);return
 }
 if(busy||!canLeaveDraft()){
  tab=oldTab;selected=oldId;project=oldProject;build=oldBuild;saveRoute();return
 }
 query='';
 if(selected)refresh();else showCachedDestination();
 scrollTo(0,0);
});
const button=(name,key,cls='')=>'<button data-key="'+key+'" class="'+cls+'">'+name+'</button>';
function header(){ $('header').innerHTML='<span class="flex">'+(tab==='Pocket'?'<span class="homeWord"><i><span class="markAnchor">'+homeMark+'</span>pocket</i><span>werk</span></span>':svg(13)+'pocketwerk')+'</span>'+(data&&!data.mobile?'<small>Read only</small>':'')+toggle()+(data&&!data.mobile?'<button data-key="settings" aria-haspopup="dialog" aria-label="Settings">'+svg(glyphs.length-1)+'</button>':'') }
let paused=false,retryTimer,checking=false;
const settings=document.createElement('dialog');
settings.id='settingsSheet';settings.setAttribute('aria-labelledby','settingsTitle');
settings.onclick=e=>{if(e.target===settings)settings.close()};
settings.onclose=()=>settings.replaceChildren();
document.body.append(settings);
let installPrompt;
function installControls(){
 const slot=settings.querySelector('#androidInstall');
 if(!slot)return;
 slot.replaceChildren();
 if(location.protocol==='http:'&&data?.canUpgrade){
  const hint=document.createElement('p'),action=document.createElement('button');
  slot.className='card';action.className='primary';action.textContent='Set up Android installation';
  hint.textContent='Switch this phone to HTTPS over Tailscale. No Mac or QR scan needed.';
  slot.append(hint,action);
  let dns;
  action.onclick=async()=>{
   action.disabled=true;
   try{
    if(!dns){
     const result=await api('upgradeName');dns=result.dns;
     hint.textContent='Use '+dns+'? Certificate records list this name publicly. Your chats stay private. The old address works until this phone confirms HTTPS.';
     action.textContent='Switch to HTTPS';action.disabled=false;return;
    }
    action.textContent='Preparing secure connection…';
    const {link}=await api('upgrade',{dns});
    if(!link.startsWith('https://'+dns+':43873/#upgrade='))throw Error();
    if(slot.isConnected&&settings.open)location.assign(link);
   }catch{
    hint.textContent='Could not prepare HTTPS. Your current connection still works. Check Tailscale and try again.';
    dns=null;action.disabled=false;action.textContent='Try again';
   }
  };
  return;
 }
 if(location.protocol!=='https:'||!location.hostname.endsWith('.ts.net')||!/Android/i.test(navigator.userAgent)||matchMedia('(display-mode: standalone)').matches)return;
 const hint=document.createElement('p');
 hint.textContent='In Chrome, choose Add to Home screen, then Install. Keep Tailscale connected to use Pocketwerk.';
 if(!installPrompt){slot.append(hint);return}
 const install=document.createElement('button');install.className='primary';install.textContent='Install Pocketwerk';
 install.onclick=async()=>{
  const prompt=installPrompt;installPrompt=null;install.disabled=true;
  try{await prompt.prompt();await prompt.userChoice}catch{}finally{installControls()}
 };
 slot.append(install);
}
if(location.protocol==='https:'&&location.hostname.endsWith('.ts.net')){
 if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
 addEventListener('beforeinstallprompt',e=>{if(/Android/i.test(navigator.userAgent)){e.preventDefault();installPrompt=e;installControls()}});
 addEventListener('appinstalled',()=>{installPrompt=null;settings.querySelector('#androidInstall')?.replaceChildren()});
}
function openSettings(){
 settings.innerHTML='<section><div class="flex"><h2 id="settingsTitle">Settings</h2><button data-key="closeSettings" aria-label="Close settings"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6L18 18M18 6L6 18"/></svg></button></div>'+'<div id="subscriptions"></div><div id="androidInstall"></div>'+connection()+'</section>';
 if(data.mobile)loadSubscriptions($('#subscriptions'));
 installControls();
 if(!settings.open)settings.showModal();
}
const veil=document.createElement('dialog');
veil.id='connectionPause';veil.setAttribute('aria-labelledby','pauseTitle');
veil.innerHTML=artwork.peek+'<h2 id="pauseTitle">Connection <span class="typeAccent">paused</span></h2><p role="status"></p><button type="button">Try again</button>';
veil.oncancel=e=>e.preventDefault();document.body.append(veil);
function resume(){paused=false;clearTimeout(retryTimer);if(veil.open)veil.close()}
function pause(){
 if(paused)return;
 paused=true;channel?.abort();
 veil.querySelector('p').textContent=navigator.onLine?'Can’t reach Werk. Check your VPN and make sure your Mac is awake.':'You’re offline. Pocketwerk will resume when you reconnect.';
 veil.showModal();retryTimer=setTimeout(reconnect,2200);
}
async function reconnect(){
 if(!paused||checking)return;
 clearTimeout(retryTimer);checking=true;
 const btn=veil.querySelector('button');btn.disabled=true;btn.textContent='Reconnecting…';
 try{
  await api('snapshot');
  if(!paused)return;
  if(chatId&&data?.mobile&&chatId===selected)await syncChat();
  else if(!data||selected||!$('input:focus,textarea:focus')&&!$('#send')&&!query)await refresh();
  if(paused)resume();
 }catch(e){if(e.message==='401')lock('Session ended. Pair again.');else if(e.message==='404'){resume();endChat();selected='';await refresh()}}
 finally{checking=false;btn.disabled=false;btn.textContent='Try again';if(paused)retryTimer=setTimeout(reconnect,4000)}
}
veil.querySelector('button').onclick=reconnect;
window.addEventListener('offline',()=>{if(data)pause()});
window.addEventListener('online',reconnect);
async function api(route,body={}){
 const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),route==='upgrade'?70000:['act','page','subscriptions','models'].includes(route)?30000:9000);
 try{
  const response=await fetch('/trusted/'+route,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:controller.signal});
  if(response.status===503&&['snapshot','chat','thread'].includes(route)){pause();throw Error('offline')}
  if(!response.ok)throw Error(String(response.status));return await response.json();
 }catch(e){if(e instanceof TypeError||e.name==='AbortError'){if(!['pair','logout','upgrade','upgradeName','exchange','confirmUpgrade'].includes(route))pause();throw Error('offline')}throw e}
 finally{clearTimeout(timer)}
}
function lock(reason=''){
 settings.close();
 resume();
 endChat();
 requests=[];data=null;messages=[];selected=query=project=build='';tab='Pocket';expanded.clear();pocketOpen.clear();directoryClosed.clear();header();nav.hidden=true;nav.innerHTML='';
 main.innerHTML='<section class="hero"><h1>Pair with<br>your Mac.</h1>'+artwork.peek+'</section><p>'+'Turn on your VPN and scan the QR in the Pocketwerk sidebar, or choose Use a code.</p><form id="pair-form"><input required aria-label="Pairing code" inputmode="numeric" pattern="[0-9]{8}" maxlength="8" autocomplete="off" placeholder="8-digit code"><button class="primary">Pair device</button></form><p role="alert">'+reason+'</p>';
 $('form').onsubmit=async e=>{e.preventDefault();$('form button').disabled=true;try{await api('pair',{code:$('input').value});readRoute();await refresh()}catch{lock('Check the code or generate a new one on your Mac.')}};
}
const attentionLabels=new Map([['blocked','Failed'],['context-full','Context full'],['step-limit','Step limit reached'],['interrupted','Interrupted']]);
const botPalette=['#d5bafa','#ffc497','#badb95','#8ee1ce','#f9adc8','#a6d5f5','#f8d880','#b9c2e8'];
const botShapes=[
 ['Beacon','<path d="M30 13V7"/><circle cx="30" cy="5" r="3.5"/><rect x="5" y="12" width="50" height="36" rx="13"/>'],
 ['Gremlin','<path d="M6 36Q5 5 11 6L22 13Q30 11 38 13L49 6Q55 5 54 36Q54 48 42 48H18Q6 48 6 36Z"/>'],
 ['Orbit','<path d="M4 35V33A26 26 0 0 1 56 33V35Q56 48 43 48H17Q4 48 4 35Z"/>'],
 ['Jet','<path d="M6 31Q6 14 23 12Q32 11 43 4Q48 1 46 8L44 15Q54 19 54 31Q54 49 30 49Q6 49 6 31Z"/>'],
 ['Radar','<path d="M23 13 15 5M37 13 45 5"/><circle cx="15" cy="5" r="3.4"/><circle cx="45" cy="5" r="3.4"/><path d="M4 38Q10 11 22 11H38Q50 11 56 38Q58 48 48 48H12Q2 48 4 38Z"/>'],
 ['Bolt','<path d="M4 27 16 9Q18 6 22 6H38Q42 6 44 9L56 27Q58 30 55 34L44 48Q42 51 38 51H22Q18 51 16 48L5 34Q2 30 4 27Z"/>']
];
function botMark(n){
 const s=Math.floor(n/8),shell=botPalette[n%8],single=s%2;
 const eyes=single?`<circle cx="30" cy="29" r="6" fill="${shell}"/><circle cx="30" cy="29" r="2.7"/>`:`<path stroke="${shell}" stroke-width="4.5" d="M23 26v6m14-6v6"/>`;
 return `<svg aria-hidden="true" viewBox="0 0 60 56"><g stroke="#282029" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" fill="${shell}">${botShapes[s][1]}<g fill="#282029" stroke="none"><rect x="12" y="20" width="36" height="18" rx="9"/><g class="botEyes ${single?'single':''}">${eyes}</g></g></g></svg>`;
}
function task(t,hasBranch=false){
 const warning=attentionLabels.get(t.phase);
 const tone=warning&&t.phase!=='blocked'?'review':t.phase;
 const phase=warning?'blocked':t.phase,glyph={working:'M13 19h.1M18 19h.1M23 19h.1',draft:'M18 9v9l6 3',review:'M15 14v10M21 14v10',blocked:'M18 13v7m0 4v.1'}[phase];
 const ring=phase==='done'?'<svg class="meter readyLight" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="6" fill="currentColor"/></svg>':'<svg class="meter" viewBox="0 0 36 36" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><circle cx="18" cy="18" r="15" opacity=".16" fill="currentColor"/><circle class="rim" cx="18" cy="18" r="15" pathLength="100" stroke-dasharray="'+({done:100,review:100,working:33,blocked:100,draft:100})[phase]+' 100"/><path d="'+glyph+'" stroke-width="2.6"/></svg>';
 const date=new Date(t.updatedAt);
 const i=t.botStyle??5,robot=t.bot||t.botName?botMark(i):'',toneClass=' personality'+(i%8);
 const badge=t.bot?'<span class="botFace'+toneClass+'">'+robot+'</span>':ring;
 const owner=t.botName?'<span class="byBot'+toneClass+'" role="img" aria-label="'+esc(t.botName).replaceAll('"','&quot;')+'">'+robot+'</span>':'';
 const workspace=!t.bot&&data.spaces.find(w=>w.id===t.workspaceId)?.name;
 const label=workspace?'<span class="threadSpace">'+esc(workspace)+'</span>':'';
 const stamp=tab==='Threads'||tab==='Review'?'<time>'+esc(date.toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}))+'</time>':'';
 return button(badge+'<span class="grow"><b>'+esc(t.title||'Untitled')+'</b><small><strong>'+(warning||({working:'Working',draft:'Idle',review:'Decision needed',done:'Ready'})[phase])+'</strong>'+(t.bot?' Bot chat':label+stamp)+'</small></span>'+owner+(hasBranch===true?'':'›'),'t'+chats().indexOf(t),'row task '+tone+'Task'+(t.bot?' directBot':t.botName?' ownedThread':''));
}
function spaceIcon(i){return '<span class="folder f'+i%3+'">'+svg(7+i%3)+'</span>'}
function spaceStatus(rows){
 const waiting=rows.filter(t=>t.phase==='review').length,working=rows.filter(t=>t.running).length;
 const attention=rows.filter(t=>attentionLabels.has(t.phase)).length;
 return waiting?'<span class="reviewTask">'+waiting+' waiting</span>':working?'<span class="workingTask">'+working+' working</span>':attention?'<span class="'+(rows.some(t=>t.phase==='blocked')?'blockedTask':'reviewTask')+'">'+attention+' needing attention</span>':rows.length+(rows.length===1?' thread':' threads');
}
// Preserve activity order: the first active descendant brings its family forward.
const pocketOpen=new Map(),directoryClosed=new Set();
function threadTree(rows,pocket=false,matches=null){
 const byId=new Map(rows.map(t=>[t.id,t])),children=new Map(),parent=new Map();
 for(const t of rows){
  const p=byId.get(t.parentId);
  if(!p||p.workspaceId!==t.workspaceId)continue;
  let ancestor=p;
  while(ancestor&&ancestor!==t)ancestor=parent.get(ancestor);
  if(!ancestor)parent.set(t,p);
 }
 const roots=[],placed=new Set(),active=new Set();
 function place(t){
  if(placed.has(t))return;
  placed.add(t);
  const p=parent.get(t);
  if(!p){roots.push(t);return}
  place(p);
  if(!children.has(p))children.set(p,[]);
  children.get(p).push(t);
 }
 rows.forEach(place);
 for(const t of rows)if(t.running){
  for(let p=parent.get(t);p&&!active.has(p);p=parent.get(p))active.add(p);
 }
 // Keep the whole matching family so counts and parent context survive search.
 const matchedRoots=new Set();
 if(matches)for(let t of matches){
  while(parent.has(t))t=parent.get(t);
  matchedRoots.add(t);
 }
 function branch(t,depth=0){
  const kids=children.get(t)||[],open=pocket?(pocketOpen.get(t.id)??active.has(t)):!directoryClosed.has(t.id);
  if(!kids.length&&!depth)return task(t);
  const count=kids.length+(kids.length===1?' subthread':' subthreads');
  const toggle=kids.length?'<button class="branchCount" data-key="branch:'+data.threads.indexOf(t)+'" aria-expanded="'+open+'" aria-label="'+(open?'Hide ':'Show ')+count+' for '+esc(t.title||'Untitled')+'"><span>'+count+'</span></button>':'';
  return '<div class="family"><div class="branchRow">'+task(t,!!kids.length)+toggle+'</div>'+
   (open&&kids.length?'<div class="children'+(depth>=3?' deep':'')+'">'+kids.map(k=>branch(k,depth+1)).join('')+'</div>':'')+'</div>';
 }
 return (pocket?roots.slice(0,18):matches?roots.filter(t=>matchedRoots.has(t)):roots).map(t=>branch(t)).join('');
}
function groups(){return data.spaces.map((w,i)=>{
 if(project&&w.id!==project)return '';
 const workspaceRows=data.threads.filter(t=>t.workspaceId===w.id);
 const rows=workspaceRows.filter(t=>((t.title||'')+' '+w.name+' '+(t.botName||'')).toLowerCase().includes(query));
 if(!rows.length&&query)return '';
 const open=!!query||expanded.has(w.id);
 const list=threadTree(workspaceRows,false,query?rows:null)||'<p>No threads yet.</p>';
 if(project)return '<section class="workspace">'+list+'</section>';
 return '<section class="workspace directory">'+(query?'<div class="flex group">':'<button class="flex group" aria-expanded="'+open+'" data-key="w'+i+'">')+spaceIcon(i)+'<span class="grow">'+esc(w.name)+'</span><small>'+spaceStatus(rows)+'</small>'+(query?'</div>':'<svg class="chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 3l5 5-5 5"/></svg></button>')+(open?list:'')+'</section>'
}).join('')||'<p>No matching workspaces or threads.</p>'}

let requests=[],busy=false;
const chats=()=>[...data.threads,...(data.bots||[])];
const item=id=>chats().find(t=>t.id===id);
const requestsFor=()=>chats().filter(t=>t.phase==='review');
function newChat(){
 document.body.classList.add('chatting');$('header').replaceChildren();
 main.innerHTML='<div class="chatTop">'+chatBack()+'<div><b>New thread</b></div>'+toggle()+'</div>'+
 '<div class="blankChat"><div>'+artwork.peek+'<h1>What’s on your <span class="typeAccent">mind?</span></h1><button id="space" aria-haspopup="dialog">Choose a workspace <span>⌄</span></button></div></div>'+
 '<div id="dock"><small id="filename"></small>'+messageForm()+'</div>'+
 '<dialog id="spaces" aria-labelledby="spaceTitle"><section><div class="flex"><h2 id="spaceTitle">Choose a <span class="typeAccent">workspace</span></h2><button aria-label="Close" id="closeSpaces"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6L18 18M18 6L6 18"/></svg></button></div>'+
 (data.spaces.map((w,i)=>'<button class="row" data-space="'+i+'"><span class="folder f'+i%3+'">'+svg(7+i%3)+'</span><span class="grow">'+esc(w.name)+'</span><span class="chosen">✓</span></button>').join('')||'<p>Enable a workspace in Pocketwerk on your Mac.</p>')+'</section></dialog>';
 setupModel('');
 const sheet=$('#spaces'),pick=$('#space'),form=$('#send');
 const field=form.querySelector('textarea'),placeholder=field.placeholder;
 for(const control of form.elements)control.disabled=true;
 field.placeholder='Choose a workspace first';
 pick.onclick=()=>sheet.showModal();$('#closeSpaces').onclick=()=>sheet.close();
 sheet.onclick=e=>{
  if(e.target===sheet)return sheet.close();
  const row=e.target.closest('[data-space]');if(!row)return;
  pick.value=row.dataset.space;pick.innerHTML=esc(data.spaces[pick.value].name)+' <span>⌄</span>';
  sheet.querySelectorAll('[data-space]').forEach(el=>el.setAttribute('aria-pressed',String(el===row)));
  for(const control of form.elements)control.disabled=false;
  field.placeholder=placeholder;sheet.close();field.focus();
 };
}

async function loadSubscriptions(slot,notice=''){
 slot.className='card';slot.innerHTML='<b>Subscriptions</b><p>Checking Werk…</p>';
 const request=body=>api('subscriptions',body);
 const retry=msg=>{
  slot.innerHTML='<b>Subscriptions</b><p>'+esc(msg)+'</p><button class="back">Check again</button>';
  slot.querySelector('button').onclick=()=>loadSubscriptions(slot);
 };
 function signIn(result){
  const {flow,url}=result;
  const cancel=()=>request({action:'cancel',flow}).catch(()=>{});
  if(!slot.isConnected){cancel();return}
  slot.innerHTML='<b>Reconnect ChatGPT</b><p>Sign in with the same account within 10 minutes. The final page may say it can’t connect. That’s expected.</p><a class="authLink" target="_blank" rel="noopener noreferrer">Open OpenAI ↗</a><p>Copy the full address starting with http://127.0.0.1:1455 from your browser. Paste it only here, never in chat.</p><input aria-label="Return address" type="password" autocomplete="off" spellcheck="false" maxlength="8192" placeholder="Paste return address"><p role="status"></p><button class="primary">Finish reconnecting</button><button class="back">Cancel</button>';
  slot.querySelector('a').href=url;
  const field=slot.querySelector('input'),[finish,stop]=slot.querySelectorAll('button');
  stop.onclick=async()=>{field.value='';await cancel();loadSubscriptions(slot)};
  finish.onclick=async()=>{
   const callback=field.value.trim();field.value='';
   finish.disabled=stop.disabled=true;
   try{
    const r=await request({action:'complete',flow,callback});
    if(r.connected){loadSubscriptions(slot,'ChatGPT reconnected');$('#modelBar')?.reload()}
    else signIn(r);
   }catch(e){
    if(e.message!=='400')return retry('Could not confirm sign-in. Check the status before starting again.');
    slot.querySelector('[role=status]').textContent='Paste the full return address from this sign-in.';
    finish.disabled=stop.disabled=false;
   }
  };
 }
 try{
  const {secure,accounts}=await request({action:'list'});
  slot.innerHTML='<b>Subscriptions</b>'+(notice?'<p role="status">'+esc(notice)+'</p>':'')+(accounts.length?'':'<p>No subscriptions set up in Werk.</p>');
  for(const [i,account] of accounts.entries()){
   const row=document.createElement('div'),gpt=account.provider==='ChatGPT';row.className='subRow';
   row.innerHTML='<div>'+esc(account.provider)+(accounts.filter(a=>a.provider===account.provider).length>1?' '+(i+1):'')+'<small>'+(account.connected?'Connected':'Check connection')+'</small></div>'+(gpt&&secure?'<button>Reconnect</button>':'<small>'+(gpt?'Needs HTTPS':'Reconnect on Mac')+'</small>');
   slot.append(row);
   if(gpt&&secure)row.querySelector('button').onclick=async()=>{
    row.querySelector('button').disabled=true;
    try{signIn(await request({action:'start',ref:account.ref}))}catch{retry('Could not start sign-in.')}
   };
  }
 }catch{retry('Could not load subscriptions.')}
}
function connection(){
 const l=data.lease;
 return '<div class="card"><b>'+(data.mobile?'Full access':'Read only')+'</b><p>'+data.spaces.length+' workspaces</p><p>'+(data.mobile?'Trusted in this browser until revoked or inactive for 30 days.':'Read-only access. Trust expires after 30 inactive days.')+'</p>'+(l?'<p>EE forwarding: '+esc(l.state)+'<br>Automatic renewal '+(l.enabled?'on':'paused')+(l.expires?'<br>Expires '+esc(new Date(l.expires).toLocaleString()):'')+'</p>'+(l.enabled?button('Refresh Pocketwerk rule','renew','back'):'')+button('Disable phone access','disable','back'):'')+'</div>'+button('Disconnect this device','logout','primary');
}
let cancelTransfer;
const chunkSize=1024*1024;
function fileSize(bytes){return bytes<chunkSize?Math.ceil(bytes/1024)+' KB':(bytes/chunkSize).toFixed(1)+' MB'}
function fileSummary(file){
 const native=file.size<=20*chunkSize&&/[.](png|jpe?g|txt|md|pdf)$/i.test(file.name);
 return file.name+' ('+fileSize(file.size)+')'+(native?'':' — saved to Pocketwerk Uploads on your Mac');
}
function transferPanel(form){
 const panel=document.createElement('section');panel.className='transfer';
 panel.innerHTML='<div><span role="status"></span><button type="button">Pause</button><button type="button">Cancel</button></div><progress aria-label="Upload progress"></progress>';
 form.before(panel);return panel;
}
async function sendFile(form,file,id,workspaceId){
 if(!file.size||new TextEncoder().encode(file.name).length>240)throw Error('Choose a nonempty file with a shorter name.');
 const key=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
 const meta={key,id,workspaceId,name:file.name,size:file.size};
 const panel=transferPanel(form),meter=panel.querySelector('progress'),label=panel.querySelector('span');
 const [toggle,cancel]=panel.querySelectorAll('button');
 let offset=0,held=false,cancelled=false,controller,wake,retries=0,complete=false;
 meter.max=file.size;meter.value=0;
 function update(){
  label.textContent=(held?'Paused':retries?'Reconnecting…':'Uploading')+' '+Math.floor(offset*100/file.size)+'%';
  toggle.textContent=held?'Resume':'Pause';meter.value=offset;
 }
 toggle.onclick=()=>{held=!held;update();controller?.abort();wake?.()};
 cancelTransfer=cancel.onclick=()=>{cancelled=true;controller?.abort();wake?.()};
 async function request(route,body,headers){
  controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),60000);
  try{
   const response=await fetch('/trusted/'+route,{method:'POST',headers,body,redirect:'error',signal:controller.signal});
   if(!response.ok)throw Error(String(response.status));
   return (await response.json()).offset;
  }finally{clearTimeout(timeout)}
 }
 try{
  let sync=true;
  while(!cancelled){
   if(!form.isConnected)throw Error('cancelled');
   update();
   if(held){await new Promise(resolve=>wake=resolve);sync=true;continue}
   try{
    let next;
    if(sync)next=await request('transfer',JSON.stringify(meta),{'Content-Type':'application/json'});
    else{
     const bytes=await file.slice(offset,offset+chunkSize).arrayBuffer();
     if(held||cancelled)continue;
     next=await request('part',bytes,{'Content-Type':'application/octet-stream','X-Transfer':key,'X-Offset':String(offset)});
    }
    if(!Number.isSafeInteger(next)||next<0||next>file.size||(!sync&&next!==Math.min(offset+chunkSize,file.size)))throw Error('400');
    if(next>offset)retries=0;
    offset=next;sync=false;
    if(offset===file.size&&!held&&!cancelled){complete=true;return key}
   }catch(e){
    if(held||cancelled)continue;
    if(e.name==='NotReadableError')throw Error('Cannot read this file. Choose it again.');
    if(!['AbortError','TypeError'].includes(e.name)&&!['409','503'].includes(e.message))throw e;
    sync=true;retries++;update();
    if(retries>=5){held=true;retries=0;continue}
    await new Promise(resolve=>{const timer=setTimeout(resolve,retries*1000);wake=()=>{clearTimeout(timer);resolve()}});
   }
  }
  throw Error('cancelled');
 }finally{
  cancelTransfer=undefined;panel.remove();
  if(!complete)releaseTransfer(key);
 }
}
function releaseTransfer(key){
 fetch('/trusted/transfer',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key,cancel:true}),redirect:'error'}).catch(()=>{});
}
function inlineError(target,text){
 if(!target?.isConnected)return;
 const note=document.createElement('p');note.className='inlineError';note.role='alert';note.textContent=text;
 if(target.id==='send')target.before(note);else target.append(note);
}
async function perform(action,target=$('#send')||main){
 if(busy||paused)return;busy=true;++seq;
 main.querySelectorAll('.inlineError').forEach(n=>n.remove());
 const controls=Array.from(target.querySelectorAll('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled)'));
 if(target.id==='send')controls.push(...document.querySelectorAll('#space:not(:disabled),#modelBar:not(:disabled)'));
 controls.forEach(b=>b.disabled=true);target.setAttribute('aria-busy','true');
 try{await action()}catch(e){
  if(e.message==='cancelled')return;
  if(e.message==='401')lock('Session ended. Pair again.');
  else if(e.message==='423')inlineError(target,'Another upload is active. Finish or cancel it first. Inactive uploads expire after an hour.');
  else if(e.message==='507')inlineError(target,'Not enough free space on your Mac. Free up space and try again.');
  else if(e.message==='transfer')inlineError(target,'Upload failed. Check the file and your access to this chat. Your message was not sent.');
  else inlineError(target,/^(Choose|Cannot read)/.test(e.message)?e.message:e.message==='409'?'This request has changed. Check the latest response.':e.message==='413'?'This request is too large. Try sending less text.':target.id==='send'?'Delivery unconfirmed. Check the chat before sending again.':'Could not confirm this action. Check Werk before retrying.');
 }finally{busy=false;target.removeAttribute('aria-busy');controls.forEach(b=>b.disabled=false)}
}
document.addEventListener('submit',e=>{
 if(e.target.id!=='send')return;e.preventDefault();const form=e.target;
 const text=form.querySelector('textarea').value.trim();if(!text)return;
 const id=selected,workspaceId=data.spaces[$('#space')?.value]?.id;
 if(!id&&!workspaceId){$('#spaces')?.showModal();return}
 perform(async()=>{
   const file=form.querySelector('input[type=file]').files[0];
   const modelId=!id?$('#modelBar')?.choice:undefined;
   let transfer;
   if(file){
    try{transfer=await sendFile(form,file,id,workspaceId)}
    catch(e){if(['401','423','507','cancelled'].includes(e.message)||/^(Choose|Cannot read)/.test(e.message))throw e;throw Error('transfer')}
   }
   let sent;
   try{
    if(!form.isConnected||id!==selected||(!id&&workspaceId!==data.spaces[$('#space')?.value]?.id))return;
    sent=await api('act',{kind:'message',id,workspaceId,text,transfer,modelId});
   }finally{if(transfer&&!sent)releaseTransfer(transfer)}
   if(!id){tab='Threads';project=''}selected=sent.id;saveRoute(!id);
   if(chatId===sent.id){
    form.reset();form.querySelector('textarea').rows=1;$('#filename').textContent='';bottom();
    if(sent.queued)showQueued(text,file?.name);
    await syncChat().catch(handleSyncError);
   }else await refresh();
 },form);
});
function horizon(running){
 const waiting=requestsFor().length,n=running.length;
 const attention=chats().filter(t=>attentionLabels.has(t.phase)).length;
 const title=n?n+' '+(n===1?'thread':'threads')+' <span class="typeAccent">running</span>':attention?attention+' '+(attention===1?'needs':'need')+' attention':'All <span class="typeAccent">quiet</span>';
 const sub=waiting?'<span class="decide">'+waiting+' decision'+(waiting===1?'':'s')+' needed</span>':'';
 return '<div class="horizon">'+button((n?gear:moon)+'<span class="activityCopy"><b>'+title+'</b>'+sub+'</span>',n?'Running':'Threads','pulseHead')+'</div>';
}
function dashboard(running){
 const bots=[...(data.bots||[])].sort((a,b)=>Number(b.phase==='review')-Number(a.phase==='review')||Number(b.running)-Number(a.running));
 const tiles=data.spaces.slice(0,3).map((w,i)=>button(spaceIcon(i)+'<b>'+esc(w.name)+'</b><small>'+spaceStatus(data.threads.filter(t=>t.workspaceId===w.id))+'</small>','project:'+i,'tile')).join('');
 const rows=[...running.filter(t=>!t.bot),...data.threads.filter(t=>!t.running)];
 const section=(name,key,n)=>'<h2>'+name+(key==='Bots'&&n===1?'':button('All '+n+' ›',key))+'</h2>';
 main.innerHTML='<div class="glance">'+horizon(running)+
 (rows.length?section('Threads','Threads',rows.length)+'<section class="workspace quickList">'+threadTree(rows,true)+'</section>':'')+
 (bots.length?section('Bots','Bots',bots.length)+'<section class="workspace quickBots">'+bots.slice(0,2).map(task).join('')+'</section>':'')+
 (tiles?section('Workspaces','Threads',data.spaces.length)+'<div class="tiles">'+tiles+'</div>':'')+'</div>';
 fitPocket();
}
function fitPocket(){
 const page=$('.glance');if(!page)return;
 const limit=nav.getBoundingClientRect().top-18;
 const rows=[...page.querySelectorAll('.quickList > *')],bots=[...page.querySelectorAll('.quickBots button')];
 page.classList.remove('mini');
 // Fit the overview as usual, then let opened branches extend the scroll area.
 const branches=page.querySelectorAll('.quickList > .family > .children');
 for(const branch of branches)branch.hidden=true;
 for(const row of [...rows,...bots])row.hidden=false;
 for(const row of [...rows.slice(2).reverse(),...bots.slice(1),...rows.slice(1,2)]){
  if(page.getBoundingClientRect().bottom<=limit)break;
  row.hidden=true;
 }
 if(page.getBoundingClientRect().bottom>limit)page.classList.add('mini');
 for(const branch of branches)branch.hidden=false;
}
window.addEventListener('resize',fitPocket);
// Replace chat content and styling in the same frame, even on a slow VPN.
function showCachedDestination(){
 messages=[];requests=[];
 draw();
 if(tab!=='New')void refresh(true);else ++seq;
}
function draw(chat={}){
 endChat();
 header();nav.hidden=false;
 const dest=(t,i)=>button(svg(i)+t,t,tab===t?'active':'');
 nav.classList.toggle('compactNav',!data.mobile);
 nav.innerHTML=dest('Pocket',0)+(data.mobile?dest('Threads',1)+button(artwork.peek+'<span>New</span>','New','new peek')+dest('Bots',2)+button(svg(glyphs.length-1)+'Settings','settings'):button(artwork.peek+'<span>Sync</span>','sync','new peek')+dest('Threads',1));
 if(tab==='New'){newChat();return}
 if(selected){const t=item(selected);if(t){enterChat(t,chat);return}selected=''}
 if(tab==='Bots'||tab==='Review'){
  const rows=tab==='Bots'?data.bots:requestsFor();
  main.innerHTML='<h1>'+(tab==='Review'?'Decisions':tab)+'</h1>'+(rows.map(task).join('')||'<p>'+(tab==='Bots'?'No bots in Werk.':'Nothing waiting for a decision.')+'</p>');return
 }
 if(tab==='Pocket'||tab==='Running'){
  const running=chats().filter(t=>t.running).sort((a,b)=>Number(b.phase==='review')-Number(a.phase==='review'));
  const list=rows=>rows.length?'<section class="workspace activityList">'+rows.map(task).join('')+'</section>':'';
  if(tab==='Running'){
   main.innerHTML=button('‹ Pocket','Pocket','pocketBack')+'<h1>Running <span class="countTag">'+running.length+'</span></h1>'+(list(running)||'<p>No threads running.</p>');return
  }
  dashboard(running);return
 }
 main.innerHTML=(project?button('‹ All threads','Threads','pocketBack'):'')+'<h1>'+esc(data.spaces.find(w=>w.id===project)?.name||'Threads')+'</h1><input type="search" placeholder="Search threads and workspaces" aria-label="Search">';
 main.innerHTML+='<div id="groups">'+groups()+'</div>';
 if($('input')){$('input').value=query;$('input').oninput=e=>{query=e.target.value.toLowerCase();directoryClosed.clear();$('#groups').innerHTML=groups()}}
}
async function refresh(auto=false){const run=++seq;try{
 const next=await api('snapshot');if(run!==seq)return;
 next.threads.sort((a,b)=>Number(b.running)-Number(a.running)||new Date(b.updatedAt)-new Date(a.updatedAt));
 const thread=selected&&[...next.threads,...(next.bots||[])].find(t=>t.id===selected);
 let chat={};
 if(thread){
  const loading=document.createElement('p');loading.setAttribute('role','status');loading.textContent='Loading messages…';
  const delay=setTimeout(()=>{if(run===seq&&selected!==chatId)main.prepend(loading)},250);
  try{chat=next.mobile?await api('chat',{id:selected}):{messages:await api('thread',{id:selected})}}
  finally{clearTimeout(delay);loading.remove()}
 }
 if(run!==seq||(auto&&($('textarea:focus,input:focus')||$('textarea')?.value||$('input[type=file]')?.value)))return;data=next;
 if(!thread){selected='';build=''}
 if(project&&!next.spaces.some(w=>w.id===project))project='';
 if(!next.mobile&&['New','Bots','Review'].includes(tab))tab='Pocket';
 if(build&&!chat.gallery?.some(p=>p.key===build))build='';
 const showSettings=location.hash==='#/settings';
 saveRoute(true);
 // Update the existing log in place so paint can honor the reader's follow state.
 if(thread&&!next.mobile&&chatId===selected&&!$('#send')){
  $('.chatTop b').textContent=thread.title||'Untitled';
  $('.chatTop small').textContent=thread.bot?'Bot':data.spaces.find(w=>w.id===thread.workspaceId)?.name||'';
  paint(chat);return
 }
 messages=chat.messages||[];requests=chat.requests||[];draw(chat);if(showSettings)openSettings();if(build)pageViewer(build);
 }catch(e){if(run===seq){if(e.message==='401')lock();else if(e.message==='offline'){if(checking)throw e;pause()}else if(e.message==='404'&&selected){selected='';build='';return refresh()}else inlineError(main,'Could not load this view. Refresh to try again.')}}}
document.onclick=async e=>{
 if(e.target.closest('#theme')){root.dataset.colorMode=root.dataset.colorMode==='dark'?'light':'dark';if($('.chatTop #theme'))$('.chatTop #theme').outerHTML=toggle();else header();return}
 const k=e.target.closest('[data-key]')?.dataset.key;if(!k||!data||busy)return;
 
 if(k.startsWith('branch:')){
  const t=data.threads[+k.slice(7)];
  if(tab==='Pocket')pocketOpen.set(t.id,e.target.closest('[data-key]').getAttribute('aria-expanded')!=='true');
  else if(directoryClosed.has(t.id))directoryClosed.delete(t.id);else directoryClosed.add(t.id);
  if(tab==='Pocket')draw();else $('#groups').innerHTML=groups();
  main.querySelector('[data-key="'+k+'"]')?.focus({preventScroll:true});return;
 }
 if(k==='settings')return openSettings();
 if(k==='closeSettings')return settings.close();
 if(k.startsWith('approve:')||k.startsWith('deny:')){
   const [decision,i]=k.split(':'),req=requests[i];
   if(!req?.mobile||!confirm((decision==='approve'?'Approve once':'Decline')+' in '+item(selected).title+'?'))return;
   return perform(async()=>{await api('act',{kind:'decision',decision,id:selected,requestId:req.requestId,detail:req.detail});await syncChat().catch(handleSyncError)},e.target.closest('.question')||main);
 }
 if(!canLeaveDraft())return;
 if(k==='back'&&tab==='New')tab=newFrom;
 if(k==='renew'||k==='disable'){
   if(!confirm(k==='renew'?'Refresh only the Pocketwerk UDP 51822 rule?':'Turn off phone access until you re-enable it on the Mac? Your VPN stays on.'))return;
   return perform(async()=>{if(k==='disable'){await api('act',{kind:'disable',confirm:true});lock('Phone access disabled.')}else{await api('act',{kind:'refresh'});await refresh();if(settings.open)openSettings()}},settings);
 }
 if(k==='logout'){++seq;try{await api('logout');lock();saveRoute(true)}catch{lock('Disconnect on your Mac to revoke this session.')}return}
 if(k==='sync'){await refresh();return}
 if(k.startsWith('w')){const id=data.spaces[+k.slice(1)].id;expanded.has(id)?expanded.delete(id):expanded.add(id);$('#groups').innerHTML=groups();return}
 ++seq;build='';
 if(k.startsWith('t')){selected=chats()[+k.slice(1)].id;saveRoute();await refresh()}
 else{
  selected='';messages=[];
  if(k==='New'){
   newFrom=tab;tab='New';
  }else if(k!=='back'){
   query='';project=k.startsWith('project:')?data.spaces[Number(k.slice(8))].id:'';
   tab=project?'Threads':k;
  }
  saveRoute(k==='back');if(chatId)showCachedDestination();else draw()
 }
 scrollTo(0,selected&&!requests.length?document.body.scrollHeight:0);
};
async function finishUpgrade(code){
 history.replaceState(null,'','/');
 main.textContent='Checking your secure connection…';
 try{
  await api('exchange',{code});
  await api('confirmUpgrade');
 }catch{
  // A lost response does not mean the server failed to confirm the cookie.
  try{await api('snapshot')}catch{
   main.innerHTML='<h1>Setup paused</h1><p>Go back to your original Pocketwerk tab and try again in Settings. If the original address no longer connects, reload this secure page.</p><button class="primary">Go back</button>';
   main.querySelector('button').onclick=()=>history.back();return;
  }
 }
 history.replaceState(null,'','/#/settings');readRoute();await refresh();
}
const move=location.protocol==='https:'&&location.hash.match(/^#upgrade=([0-9a-f]{64})$/);
const qr=location.hash.match(/^#pair=([0-9a-f]{48})$/);
window.addEventListener('DOMContentLoaded',()=>{if(move)return finishUpgrade(move[1]);if(qr){history.replaceState(null,'','/');api('pair',{code:qr[1]}).then(refresh).catch(async()=>{await refresh();if(!data)lock('Could not pair. Check your VPN and scan a fresh QR.')})}else{readRoute();refresh()}});
function poll(){if(paused||checking||document.hidden)return;if(data&&!busy&&!chatId&&($('#send')||settings.open||query)){api('snapshot').catch(handleSyncError);return}if((!chatId||!data?.mobile)&&!busy&&data&&!document.hidden&&tab!=='New'&&!$('input:focus,textarea:focus')&&!$('textarea')?.value&&!$('input[type=file]')?.value)refresh(true)}
setInterval(poll,7000);
document.addEventListener('visibilitychange',poll);
