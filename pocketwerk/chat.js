// Conversation views only render escaped text. Remote pages are isolated from the app.
const attr=s=>esc(s).replaceAll('"','&quot;').replaceAll("'",'&#39;');
function webAddress(raw){
 try{const url=new URL(raw);if(['https:','http:'].includes(url.protocol)&&!url.username&&!url.password)return url.href}catch{}
 return '';
}
function inline(text){
 const token=/`([^`\n]+)`|\*\*([^*\n]+)\*\*|\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>]+)/g;
 let out='',start=0;
 for(const m of text.matchAll(token)){
  out+=esc(text.slice(start,m.index));start=m.index+m[0].length;
  if(m[1])out+='<code>'+esc(m[1])+'</code>';
  else if(m[2])out+='<strong>'+esc(m[2])+'</strong>';
  else{
   const raw=m[4]||m[5].replace(/[.,;:!?)]*$/,'');
   const href=webAddress(raw);
   out+=href?'<a href="'+attr(href)+'" target="_blank" rel="noreferrer noopener">'+esc(m[3]||raw)+'</a>'+esc(m[5]?.slice(raw.length)||''):esc(m[0]);
  }
 }
 return out+esc(text.slice(start));
}
function rich(text){
 return String(text||'').split('```').map((part,i)=>{
  if(i%2)return '<pre><code>'+esc(part.replace(/^[\w+-]*\n/,''))+'</code></pre>';
  const lines=part.trim().split('\n');let out='';
  for(let j=0;j<lines.length;j++){
   const line=lines[j];
   if(/^\|/.test(line)&&/^\|[ |:\-]+\|$/.test(lines[j+1]||'')){
    const row=(s,tag)=>'<tr>'+s.replace(/^\||\|$/g,'').split('|').map(c=>'<'+tag+'>'+inline(c.trim())+'</'+tag+'>').join('')+'</tr>';
    out+='<div class="gridScroll"><table>'+row(line,'th');j++;
    while(/^\|/.test(lines[j+1]||''))out+=row(lines[++j],'td');
    out+='</table></div>';continue;
   }
   if(/^#{1,6} /.test(line))out+='<h3>'+inline(line.replace(/^#+ /,''))+'</h3>';
   else if(/^\s*[-*] /.test(line))out+='<div class="bullet">'+inline(line.replace(/^\s*[-*] /,''))+'</div>';
   else out+=line?'<div>'+inline(line)+'</div>':'<div class="break"></div>';
  }
  return out;
 }).join('');
}
function openLink(link){
 const url=webAddress(link.href);if(!url)return;
 const dialog=document.createElement('dialog');dialog.className='reader';
 dialog.innerHTML='<div><button aria-label="Close viewer">×</button><b>'+esc(new URL(url).hostname)+'</b><a target="_blank" rel="noreferrer noopener">Open in Chrome ↗</a></div><small>External site. If the page is blank, open in Chrome.</small>'+(url.startsWith('https:')?'<iframe sandbox="allow-scripts" referrerpolicy="no-referrer" title="External website"></iframe>':'<p>HTTP links can only open in a separate tab.</p>');
 dialog.querySelector('a').href=url;dialog.querySelector('button').onclick=()=>dialog.close();dialog.onclose=()=>dialog.remove();
 document.body.append(dialog);dialog.showModal();const frame=dialog.querySelector('iframe');if(frame)frame.src=url;
}
function choiceLabel(option,recommended){
 const match=option.recommended===true||(typeof recommended==='string'&&recommended.trim()&&
  [option.label,option.value].some(v=>typeof v==='string'&&v.trim()===recommended.trim()));
 return esc(option.label)+(match?' <small class="choiceTag">Recommended</small>':'');
}
function questionCard(r,i){
 const fields=r.questions.map((q,j)=>{
  const options=q.type==='choice'?q.options:q.type==='confirm'?(q.labels||['Yes','No']).map(label=>({label})):[];
  const field=q.multiline?'textarea':'input';
  return '<fieldset><legend>'+esc(q.prompt)+'</legend>'+(q.details?'<div class="details">'+rich(q.details)+'</div>':'')+options.map((o,k)=>'<label class="pick"><input type="'+(q.multiple?'checkbox':'radio')+'" name="q'+j+'" value="'+k+'"><span>'+choiceLabel(o,q.recommended)+(o.description?'<em>'+esc(o.description)+'</em>':'')+'</span></label>').join('')+'<'+field+' class="custom" aria-label="'+attr(q.prompt)+'" maxlength="8000" placeholder="'+attr(q.placeholder||(options.length?'Or write your own answer':'Your answer'))+'" '+(q.multiline?'rows="3">'+esc(q.default||'')+'</textarea>':'value="'+attr(q.default||'')+'">')+'</fieldset>';
 }).join('');
 return '<form class="question" data-index="'+i+'">'+fields+'<div class="decisionActions"><button type="button" data-skip>Skip</button><button class="primary">Send answer</button></div></form>';
}
function decisions(){return requests.map((r,i)=>r.questions?questionCard(r,i):'<section class="question"><b>Decision needed</b><pre>'+esc(r.detail)+'</pre>'+(r.mobile?'<div class="decisionActions">'+button('Decline','deny:'+i)+button('Approve once','approve:'+i,'primary')+'</div>':'')+'</section>').join('')}
function collect(form,req){
 return [...form.querySelectorAll('fieldset')].map((field,i)=>{
  const q=req.questions[i],indices=[...field.querySelectorAll(':checked')].map(el=>Number(el.value));
  const text=field.querySelector('.custom').value.trim();
  if(!text&&!indices.length){field.querySelector('.custom').focus();throw Error('Choose an option or write an answer.')}
  if(q.type==='confirm'&&indices.length)return {yes:indices[0]===0};
  if(q.type==='choice')return {choices:indices.map(j=>q.options[j].label),text};
  return {text};
 });
}
function answer(form,skip){
 const req=requests[Number(form.dataset.index)];if(!req?.questions||busy)return;
 if(skip&&!confirm('Skip these questions and let Werk decide?'))return;
 perform(async()=>{
  const answers=skip?undefined:collect(form,req);
  await api('act',{kind:'answer',id:selected,requestId:req.requestId,detail:req.detail,answers,skip});
  await syncChat().catch(handleSyncError);
 },form);
}
main.addEventListener('submit',e=>{if(e.target.matches('.question')){e.preventDefault();answer(e.target,false)}});
main.addEventListener('input',e=>{
 const field=e.target.closest('fieldset');
 if(field){
  if(e.target.matches('input[type=radio]'))field.querySelector('.custom').value='';
  if(e.target.matches('.custom'))field.querySelectorAll('input[type=radio]').forEach(x=>x.checked=false);
 }
 if(e.target.matches('#dock textarea')){e.target.rows=Math.min(5,Math.max(1,e.target.value.split('\n').length,Math.ceil(e.target.value.length/38)))}
 if(e.target.matches('#dock input[type=file]'))$('#filename').textContent=e.target.files[0]?fileSummary(e.target.files[0]):'';
});
main.addEventListener('click',e=>{
 const a=e.target.closest('a');if(a){e.preventDefault();openLink(a)}
 if(e.target.closest('[data-skip]'))answer(e.target.closest('form'),true);
 if(e.target.closest('#jump'))bottom();
});
function werkCard(view){
 try{
  const {root,elements}=view.spec;let budget=90;
  const band=(key,depth=0)=>{
   if(depth>10||--budget<0)throw Error('Card too deep');
   const {type,props:p={},children=[],on}=elements[key];
   const nested=()=>children.map(k=>band(k,depth+1)).join('');
   const line=(label,value,tag)=>'<div class="cardLine"><span>'+esc(label)+(tag?' <small class="choiceTag">'+esc(tag)+'</small>':'')+'</span><b>'+esc(value)+'</b></div>';
   const action=on?.press;
   const link=action?.action==='open'?webAddress(action.params?.url):'';
   const act=label=>link?'<a href="'+attr(link)+'" rel="noreferrer noopener">'+esc(label)+'</a>':action?.action==='reply'&&typeof action.params?.text==='string'?'<button class="replyBtn" data-reply="'+attr(action.params.text)+'">'+esc(label)+'</button>':'';
   switch(type){
    case 'Rows':case 'Stack':return nested();
    case 'Section':case 'Group':return '<small>'+esc(p.label)+'</small>'+nested();
    case 'Tabs':return children.map((k,i)=>'<details><summary>'+esc(p.tabs[i].label)+'</summary>'+band(k,depth+1)+'</details>').join('');
    case 'Row':return line(p.title,p.value,p.tag?.label)+'<small>'+[p.sub,p.qualifier,p.valueSub].filter(Boolean).map(v=>esc(v)).join('<br>')+'</small>'+nested()+act(p.button||'Open');
    case 'Headline':return line(p.title,p.value)+esc(p.detail);
    case 'Text':return '<small>'+esc(p.label)+'</small>'+rich(p.text);
    case 'Stats':case 'Fields':return p.items.map(x=>line(x.label,x.value)).join('');
    case 'Schedule':case 'Events':return p.items.map(x=>line(x.time||[x.start,x.end].filter(Boolean).join(' to '),x.title)+esc(x.detail)).join('');
    case 'Progress':return line(p.label,p.value+' / '+(p.max||100))+'<progress max="'+Number(p.max||100)+'" value="'+Number(p.value)+'"></progress>'+esc(p.detail);
    case 'Steps':return p.steps.map((x,i)=>line(x,i<p.at?'✓':i===p.at?'Now':'')).join('');
    case 'Form':return p.fields.map(f=>'<label>'+esc(f.label)+'<textarea class="custom" data-field="'+attr(f.name)+'" placeholder="'+attr(f.placeholder)+'">'+esc(f.value)+'</textarea></label>').join('');
    case 'Choice':return p.options.map(o=>'<label class="pick"><input type="'+(p.multiple?'checkbox':'radio')+'" name="view'+budget+'" data-field="'+attr(p.name)+'" value="'+attr(o.value||o.label)+'" '+(p.picked?.includes(o.value||o.label)?'checked':'')+'><span>'+choiceLabel(o,p.recommended)+'<em>'+esc(o.detail)+'</em></span></label>').join('');
    case 'Button':return act(p.label)||'<small>Open this action on your Mac</small>';
    default:return '<small>View '+esc(type)+' on your Mac</small>';
   }
  };
  return '<section class="question viewCard"><b>'+esc(view.title)+'</b><small>'+esc(view.meta||view.status?.label)+'</small>'+band(root)+'<small>'+esc(view.source)+'</small></section>';
 }catch{return '<p>Open this card on your Mac.</p>'}
}
main.addEventListener('click',e=>{
 const button=e.target.closest('[data-reply]');if(!button)return;
 const inputs=[...button.closest('.viewCard').querySelectorAll('[data-field]')];
 const text=button.dataset.reply.replace(/\{([^{}]+)\}/g,(_,name)=>inputs.filter(n=>n.dataset.field===name&&(n.checked||n.matches('textarea'))).map(n=>n.value).join(', '));
 const box=$('#dock textarea');if(!box||box.value&&!confirm('Replace your draft?'))return;
 box.value=text;box.dispatchEvent(new Event('input',{bubbles:true}));box.focus();
});
let gallery=[],following=true,lastBottom=0,layoutWatch,thumbWatch;
function pageCard(p){
 const labels=p.files.map(f=>f.label).filter(l=>l&&l!==p.title);
 const detail=labels.slice(0,3).join(', ')+(labels.length>3?' +'+(labels.length-3):'');
 return '<section class="savedPage"><button data-page="'+esc(p.key)+'"><span><b>'+esc(p.title)+'</b>'+(detail?'<small style="color:var(--muted);overflow-wrap:anywhere">'+esc(detail)+'</small>':'')+'<small>Open preview ↗</small></span></button></section>';
}
function picture(png){const img=document.createElement('img');img.alt='';const url=URL.createObjectURL(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));img.onload=img.onerror=()=>URL.revokeObjectURL(url);img.src=url;return img}
function pageViewer(key){
 const id=chatId,page=gallery.find(p=>p.key===key);if(!page||document.querySelector('.pageViewer[open]'))return;
 build=key;saveRoute();
 const dialog=document.createElement('dialog');dialog.className='reader pageViewer';
 dialog.innerHTML='<div><b></b><section class="pageTabs"></section><section class="viewSizes" aria-label="Preview size" role="group"><button data-size="Phone">Phone</button><button data-size="Auto">Auto</button><button data-size="Desktop">Desktop</button><output></output></section><button type="button" aria-label="Close preview and return to chat"><svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M6 18L18 6"/></svg>Close</button></div><section class="pageBody"></section>';
 dialog.setAttribute('aria-label',page.title);
 dialog.querySelector('b').textContent=page.title;
 dialog.querySelector('b').hidden=page.files.length>1;
 const body=dialog.querySelector('.pageBody'),tabs=dialog.querySelector('.pageTabs');
 const sizes=dialog.querySelector('.viewSizes'),orientation=matchMedia('(orientation: landscape)');
 let mode='Auto';
 function fit(){
  const frame=body.querySelector('iframe');
  if(!frame||!dialog.open)return;
  const desktop=mode==='Desktop'||(mode==='Auto'&&orientation.matches);
  const phone=mode==='Phone'&&orientation.matches;
  const w=desktop?1440:phone?390:body.clientWidth,h=desktop?900:phone?844:body.clientHeight;
  if(!w||!h)return;
  const scale=Math.min(body.clientWidth/w,body.clientHeight/h,1);
  frame.style.width=w+'px';frame.style.height=h+'px';
  frame.style.transform='translate(-50%,-50%) scale('+scale+')';
  sizes.querySelector('output').textContent=w+' × '+h;
  for(const b of sizes.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.size===mode));
 }
 sizes.onclick=e=>{if(e.target.dataset.size){mode=e.target.dataset.size;fit()}};
 const observer=new ResizeObserver(fit);observer.observe(body);
 orientation.addEventListener('change',fit);
 let index=0,run=0,cleanup=()=>{};
 async function load(thumbnail=false){
  cleanup();sizes.hidden=true;const seq=++run;body.textContent='Loading preview…';
  try{
   const data=await api('page',{id,key:page.key,index,thumbnail});if(!dialog.open||seq!==run||id!==chatId)return;
   if(thumbnail){body.replaceChildren(picture(data.png));return}
   const frame=document.createElement('iframe');frame.title=page.title;frame.setAttribute('sandbox','allow-scripts');frame.referrerPolicy='no-referrer';
   function ready(e){if(e.source!==frame.contentWindow||e.data!=='pocketwerk-frame-ready'||!e.ports[0])return;cleanup();e.ports[0].postMessage(data);e.ports[0].close()}
   cleanup=()=>window.removeEventListener('message',ready);window.addEventListener('message',ready);frame.src='preview-frame/'+encodeURIComponent(page.files[index].file.split('/').pop());sizes.hidden=false;body.replaceChildren(frame);fit();
  }catch{if(seq!==run||!dialog.open)return;if(!thumbnail)return load(true);body.textContent='This preview is unavailable.'}
 }
 function populate(){tabs.replaceChildren();tabs.hidden=page.files.length<2;page.files.forEach((f,i)=>{const b=document.createElement('button');b.textContent=f.label;b.setAttribute('aria-pressed',String(i===index));b.onclick=()=>{index=i;populate()};tabs.append(b)});load()}
 function finish(){
  observer.disconnect();orientation.removeEventListener('change',fit);
  dialog.onclose=null;cleanup();dialog.remove();
  if(chatId===id&&build===key&&!document.querySelector('.pageViewer[open]')){build='';saveRoute(true)}
 }
 dialog.onclose=finish;
 dialog.querySelector('div>button').onclick=()=>{dialog.close();finish()};
 document.body.append(dialog);dialog.showModal();populate();
}
main.addEventListener('click',e=>{const b=e.target.closest('[data-page]');if(b)pageViewer(b.dataset.page)});
function trackChat(){
 const log=$('#log');following=true;
 log.onscroll=()=>{following=log.scrollHeight-log.scrollTop-log.clientHeight<56;if(following)lastBottom=log.scrollTop;$('#jump').hidden=following};
 layoutWatch=new ResizeObserver(()=>{if(following&&log.isConnected&&log.scrollTop>=lastBottom-56)bottom()});
 for(const el of [log,$('#rows'),$('#decide'),$('#dock')])layoutWatch.observe(el);
 thumbWatch=new IntersectionObserver(entries=>{for(const entry of entries){if(!entry.isIntersecting)continue;
  const b=entry.target;thumbWatch?.unobserve(b);api('page',{id:chatId,key:b.dataset.page,index:0,thumbnail:true}).then(r=>{if(b.isConnected&&r.png)b.prepend(picture(r.png))}).catch(()=>{});
 }},{root:log});
}
function chatRow(m){
 if(m.page)return pageCard(m.page);
 if(m.activity){
  const active=m.activity.filter(x=>x.status==='working'),failed=m.activity.filter(x=>['failed','declined'].includes(x.status));
  const label=active.at(-1)?.text||(failed.length?failed.length+' failed or declined':m.activity.some(x=>x.status==='ended')?'Ended':'Completed');
  return '<details class="bundle"><summary><b>Activity</b><span>'+esc(label)+'</span><small>'+m.activity.length+(m.activity.length===1?' step':' steps')+'</small></summary>'+m.activity.map(chatRow).join('')+'</details>';
 }
 if(m.card)return werkCard(m.card);
 if(m.role==='step'){
  const more=[m.summary,...(m.steps||[]),...(m.files||[])].filter(x=>x&&x!==m.text);
  return '<details class="step '+(m.status==='working'?'spin':m.status==='failed'?'failed':'')+'"><summary><i></i><span>'+esc(m.text||m.tool)+'</span><small>'+esc(m.status==='working'?'Running':m.status)+'</small></summary><div>'+rich(more.join('\n')||m.tool||'')+'</div></details>';
 }
 if(m.role==='status')return '<p class="turnStatus">'+esc(m.text)+'</p>';
 if(m.prompt)return '<section class="mine">'+inline(m.text||'')+(m.files||[]).map(x=>'<small>'+esc(x)+'</small>').join('')+'</section>';
 return '<section class="reply">'+rich(m.text)+'</section>';
}
let channel,requestKey='',chatId='',activeSince,liveState='';
function endChat(){cancelTransfer?.();$('#modelSheet')?.close();layoutWatch?.disconnect();thumbWatch?.disconnect();gallery=[];channel?.abort();channel=null;chatId='';requestKey='';activeSince=null;document.body.classList.remove('chatting');$('.reader')?.close()}
function bottom(){following=true;const log=$('#log');if(log){log.scrollTop=log.scrollHeight;lastBottom=log.scrollTop;$('#jump').hidden=true}}
async function inspectQueuedFile(file){
 const id=chatId;
 const dialog=document.createElement('dialog');dialog.className='reader queuedFile';
 dialog.innerHTML='<div><button aria-label="Close preview">×</button><b>'+esc(file.name)+'</b></div><pre>Loading…</pre>';
 const body=dialog.querySelector('pre');let objectURL;
 dialog.querySelector('button').onclick=()=>dialog.close();dialog.onclose=()=>{if(objectURL)URL.revokeObjectURL(objectURL);dialog.remove()};
 document.body.append(dialog);dialog.showModal();
 try{
  const result=await api('queuedPreview',{id,ref:file.ref});if(chatId!==id||!dialog.open)return;
  if(typeof result.text==='string'){body.textContent=result.text;return}
  if(!['image/png','image/jpeg','image/webp'].includes(result.mime))throw Error();
  const image=document.createElement('img');image.alt=file.name;
  objectURL=URL.createObjectURL(new Blob([Uint8Array.from(atob(result.bytes),c=>c.charCodeAt(0))],{type:result.mime}));
  image.onerror=()=>{body.textContent='Image preview unavailable.'};image.src=objectURL;body.replaceChildren(image);
 }catch(e){body.textContent=e.message==='413'?'This file is too large to preview.':'Preview unavailable. The message may have left the queue.'}
}
function handleSyncError(e){
 if(e.message==='401')lock('Session ended. Pair again.');
 else if(e.message==='offline')pause();
 else if(e.message==='404'){endChat();selected='';refresh()}
 else inlineError($('#dock')||main,'Refresh to see the latest updates.');
}
function showQueued(text,name){
 if($('#waiting')){$('#waiting').open=true;return}
 paintQueue([{text,files:name?[{name}]:[]}]);
 const tray=$('#waiting');tray.dataset.receipt=text;tray.setAttribute('aria-live','polite');
}
function paintQueue(items=[]){
 const dock=$('#dock');let tray=$('#waiting');
 if(!items.length){tray?.remove();return}
 if(!tray){tray=document.createElement('details');tray.id='waiting';dock.prepend(tray)}
 const key=JSON.stringify(items);if(tray.rendered===key)return;
 const files=items.flatMap(q=>q.files||[]),first=items[0];
 const chip=(file,preview=true)=>file.ref&&preview?'<button class="qfile" data-file="'+files.indexOf(file)+'">'+esc(file.name)+' ↗</button>':'<span class="qfile">'+esc(file.name)+'</span>';
 tray.innerHTML='<summary><b>Queued <span class="countTag">'+items.length+'</span></b><span>'+(files.length?files.length+' attachment'+(files.length===1?'':'s'):'Waiting')+'</span><div>'+esc(first.text)+'</div>'+(first.files?.length?chip(first.files[0],false):'')+'</summary><div class="qscroll">'+items.map((q,i)=>'<article><small>'+(i===0?'Up next':'Message '+(i+1))+'</small><div>'+esc(q.text)+'</div>'+(q.files||[]).map(file=>chip(file)).join('')+'</article>').join('')+'</div>';
 tray.onclick=e=>{const button=e.target.closest('button[data-file]');if(button)inspectQueuedFile(files[Number(button.dataset.file)])};
 tray.rendered=key;
}
function paintContinuation(chat){
 const offer=data?.mobile&&!chat.running&&!requests.length&&!chat.queued?.length?chat.continuation:null;
 const previous=$('#continueTurn');
 if(!offer){previous?.remove();return}
 if(previous?.dataset.seq===String(offer.seq)&&previous.dataset.status===offer.status)return;
 previous?.remove();
 const id=chatId,button=document.createElement('button');
 button.id='continueTurn';button.type='button';button.dataset.seq=String(offer.seq);button.dataset.status=offer.status;
 button.textContent=offer.status==='context-full'?'Condense and continue':'Continue';
 button.onclick=()=>{
  if(busy||paused||id!==chatId)return;
  perform(async()=>{
   button.disabled=true;
   try{
    await api('act',{kind:'continue',id,seq:offer.seq,status:offer.status});
    button.remove();if(chatId===id)await syncChat().catch(handleSyncError);
   }finally{button.disabled=false}
  },$('#log'));
 };
 $('#live').before(button);
}
function paint(chat,first=false){
 if(!$('#log'))return;
 const log=$('#log'),follow=first||(following&&log.scrollTop>=lastBottom-56);following=follow;
 $('#modelBar')?.update(chat);
 gallery=chat.gallery||[];
 const receipt=$('#waiting')?.dataset.receipt;
 if(chat.queued?.length||!receipt||chat.running===false||(chat.messages||[]).some(m=>m.prompt&&m.text===receipt)){
  if(receipt)delete $('#waiting').dataset.receipt;
  paintQueue(chat.queued);
 }
 const rows=$('#rows');
 // Read-only history slides forward at 40 messages. Anchor to the first visible
 // event and its offset, not its row index (repeated text is common).
 let anchor;
 if(!data.mobile&&!follow){
  const top=log.getBoundingClientRect().top;
  const index=[...rows.children].findIndex(row=>row.getBoundingClientRect().bottom>top);
  const seq=messages[index]?.seq;
  if(seq!=null)anchor={seq,offset:rows.children[index].getBoundingClientRect().top-top};
 }
 const from=chat.from??0;messages=messages.slice(0,from).concat(chat.messages||[]);
 // Keep raw message indices for stream patches. Only fold the visible rows.
 const display=[];let group;
 for(const m of messages){
  if(m.prompt)group=null;
  if(m.role!=='step'||m.card||m.page){display.push(m);continue}
  if(!group||group.turn!==m.turn){group={activity:[],turn:m.turn};display.push(group)}
  group.activity.push(m);
 }
 for(let i=0;i<display.length;i++){
  const prompt=display[i].prompt,start=!i||display[i-1].prompt;
  const speaker=prompt?'<div class="speaker me">'+esc(display[i].role)+'</div>':start?'<div class="speaker agent">'+svg(13)+esc(item(chatId)?.bot?item(chatId).title:'Werk')+'</div>':'';
  const markup=speaker+chatRow(display[i]);let row=rows.children[i];
  if(!row){row=document.createElement('div');rows.append(row)}
  if(row.rendered!==markup){
   const open=row.turn===display[i].turn?[...row.querySelectorAll('details')].map(x=>x.open):[];
   row.innerHTML=markup;const preview=row.querySelector('.savedPage button');if(preview)thumbWatch.observe(preview);row.rendered=markup;row.turn=display[i].turn;
   row.querySelectorAll('details').forEach((x,j)=>{if(open[j])x.open=true});
  }
 }
 while(rows.children.length>display.length)rows.lastChild.remove();
 const key=JSON.stringify(chat.requests||[]);
 if(key!==requestKey){requests=chat.requests||[];requestKey=key;$('#decide').innerHTML=decisions()}
 paintContinuation(chat);
 const running=chat.running??item(selected)?.running;
 activeSince=running&&Number.isFinite(chat.started)?chat.started:null;
 liveState=requests.length?'Waiting for you':running?(messages.some(m=>m.status==='working')?'Working':messages.at(-1)?.role==='Werk'?'Writing':'Working'):'';
 $('#live').classList.toggle('active',!!running&&!requests.length);
 $('#live').classList.toggle('waiting',!!requests.length);clock();
 $('#empty').hidden=!!messages.length||!!running||!!requests.length;
 if(anchor){
  const index=messages.findIndex(m=>m.seq===anchor.seq);
  if(index>=0)log.scrollTop+=rows.children[index].getBoundingClientRect().top-log.getBoundingClientRect().top-anchor.offset;
  else if(messages[0]?.seq>anchor.seq)log.scrollTop=0;
 }
 if(follow)bottom();else $('#jump').hidden=log.scrollHeight-log.scrollTop-log.clientHeight<40;
}
function clock(){if($('#live'))$('#live').textContent=liveState+(activeSince?' for '+Math.max(0,Math.floor((Date.now()-activeSince)/1000))+'s':'')}
setInterval(clock,1000);
function chatBack(){return '<button class="goBack" data-key="back" aria-label="Back"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg></button>'}
function setupModel(id){
 const bar=document.createElement('button');bar.id='modelBar';bar.textContent='Model and context';bar.setAttribute('aria-haspopup','dialog');
 $('#send').before(bar);
 let info,used=id?null:0,modelId,running=false;
 const count=n=>n.toLocaleString();
 function renderBar(){
  if(!info)return;
  const model=info.models.find(m=>m.id===(bar.choice||info.active));
  const limit=bar.choice?Math.min(model.window,model.limit??Infinity):info.limit;
  const percent=limit&&used!=null?Math.min(100,Math.round(100*used/limit)):null;
  bar.innerHTML='<b>'+esc(model?.name||'Choose model')+' ⌄</b><span>'+(percent==null?'Context':percent+'% context')+'</span>';
  bar.dataset.tone=percent>=90?'critical':percent>=70?'warning':'';
 }
 bar.update=chat=>{
  used=chat.used;running=chat.running;
  if(modelId!==chat.modelId&&info)bar.reload();modelId=chat.modelId;renderBar();
 };
 bar.reload=async()=>{
  try{info=await api('models',{id});renderBar();return true}catch{bar.textContent='Model unavailable. Tap to retry';return false}
 };
 bar.onclick=async()=>{
  if(!await bar.reload()||!bar.isConnected||$('#modelSheet'))return;
  const sheet=document.createElement('dialog');sheet.id='modelSheet';sheet.setAttribute('aria-label','Model and context');
  document.body.append(sheet);sheet.onclose=()=>sheet.remove();
  const current=bar.choice||info.active;
  const active=info.models.find(m=>m.id===current);
  const limit=bar.choice?Math.min(active.window,active.limit??Infinity):info.limit;
  sheet.innerHTML='<section><div class="flex"><h2>Model <span class="typeAccent">and context</span></h2><button class="dismiss">Close</button></div><div class="contextCard"><b>'+(used==null?'Awaiting token count':count(used)+' tokens used')+'</b><small>'+(limit?count(limit)+' token window':'Window unavailable')+'</small>'+(limit&&used!=null?'<progress value="'+used+'" max="'+limit+'"></progress>':'')+'</div><button class="accounts">Manage subscriptions</button><div class="options"></div></section>';
  sheet.querySelector('.dismiss').onclick=()=>sheet.close();sheet.onclick=e=>{if(e.target===sheet)sheet.close()};
  sheet.querySelector('.accounts').onclick=()=>{sheet.close();openSettings()};
  const list=sheet.querySelector('.options');
  function options(){
   const locked=id&&(info.running||running);
   list.innerHTML=locked?'<p>Switch models when this response finishes.</p>':'';
   for(const m of info.models){
    const row=document.createElement('button');row.disabled=!!locked;row.setAttribute('aria-pressed',String(m.id===current));
    row.innerHTML='<div>'+esc(m.name)+'<small>'+esc(m.provider)+' '+(m.window?count(Math.min(m.window,m.limit??Infinity))+' tokens':'')+'</small></div>'+(m.id===current?'✓':'');
    list.append(row);
    row.onclick=()=>{
     if(m.id===current)return sheet.close();
     if(!id){bar.choice=m.id;renderBar();sheet.close();return}
     list.innerHTML='<b>Switch to '+esc(m.name)+'?</b><p>Werk also makes this the default for new threads. This thread will use the model’s effort, speed and context settings.</p><button class="primary">Switch and set default</button><button class="cancel">Cancel</button>';
     sheet.scrollTop=0;list.querySelector('.cancel').onclick=options;
     list.querySelector('.primary').onclick=async()=>{
      list.textContent='Switching…';
      try{await api('models',{id,modelId:m.id,previous:current,confirmDefault:true});await bar.reload();sheet.close()}
      catch{list.textContent='Switch not confirmed. Reopen the model list to check.'}
     };
    };
   }
  }
  options();sheet.showModal();
 };
 bar.reload();
}
function messageForm(bot=false){return '<form id="send"><label class="clip"><input aria-label="Attach file" type="file">+</label><textarea required rows="1" maxlength="12000" aria-label="Message" placeholder="Message '+(bot?'bot':'Werk')+'…"></textarea><button aria-label="Send" class="sendArrow">↑</button></form>'}
function enterChat(t,chat){
 endChat();$('header').replaceChildren();chatId=t.id;document.body.classList.add('chatting');
 const space=t.bot?'Bot':data.spaces.find(w=>w.id===t.workspaceId)?.name;
 main.innerHTML='<div class="chatTop">'+chatBack()+'<div><b>'+esc(t.title||'Untitled')+'</b><small>'+esc(space)+'</small></div>'+toggle()+'</div><div id="log"><div id="rows"></div><p id="empty">No messages yet.</p><div id="decide"></div><div id="live" role="status"></div></div><div id="dock"><button id="jump" hidden aria-label="Jump to latest">↓</button><small id="filename"></small>'+(data.mobile?messageForm(t.bot):'')+'</div>';
 if(data.mobile&&!t.bot)setupModel(t.id);
 trackChat();
 paint(chat,true);if(data.mobile)startStream();
}
async function syncChat(){
 const id=chatId;if(!id)return;
 const chat=await api('chat',{id});if(id===chatId){paint(chat);startStream()}
}
async function startStream(){
 channel?.abort();if(!chatId||document.hidden||!data?.mobile)return;
 const controller=channel=new AbortController(),id=chatId;
 let timeout;const arm=()=>{clearTimeout(timeout);timeout=setTimeout(()=>{if(channel===controller&&!controller.signal.aborted&&!document.hidden)pause()},19000)};arm();
 try{
  const res=await fetch('/trusted/stream',{method:'POST',headers:{'Content-Type':'application/json'},redirect:'error',body:JSON.stringify({id}),signal:controller.signal});
  if(channel!==controller)return;
  if(res.status===401)return lock('Access ended on your Mac.');
  if(res.status===404){endChat();selected='';return refresh()}
  if(!res.ok)throw Error('offline');
  const reader=res.body.getReader(),decoder=new TextDecoder();let buf='';
  while(channel===controller){
   const {value,done}=await reader.read();if(done||channel!==controller)break;
   arm();const lines=(buf+decoder.decode(value,{stream:true})).split('\n');buf=lines.pop();
   for(const line of lines)if(line.trim())paint(JSON.parse(line));
  }
 }catch{}finally{
  clearTimeout(timeout);
  if(channel===controller&&!controller.signal.aborted&&!document.hidden)pause();
 }
}
document.addEventListener('visibilitychange',()=>{if(paused){if(!document.hidden)reconnect()}else if(chatId)startStream()});
