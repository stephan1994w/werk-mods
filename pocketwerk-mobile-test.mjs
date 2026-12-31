// Install playwright-core outside the repo and set NODE_PATH to its node_modules.
// Run with node pocketwerk-mobile-test.mjs and local Chrome. No server or paired device needed.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const {chromium,webkit}=createRequire(import.meta.url)('playwright-core');
const browser=process.env.WEBKIT?await webkit.launch():await chromium.launch({channel:'chrome'});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:!!process.env.WEBKIT});
 page.setDefaultTimeout(4000);
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 const home='https://pocketwerk.test/';
 const snapshot={mobile:true,spaces:[{id:'a',name:'Workspace'}],bots:[],threads:[
  {id:'one',workspaceId:'a',title:'Example',phase:'context-full',updatedAt:1},
  {id:'two',workspaceId:'a',title:'Second',phase:'step-limit',updatedAt:2},
  {id:'three',workspaceId:'a',title:'Third',phase:'interrupted',updatedAt:3}
 ]};
 const messages=[{role:'Schedule',prompt:true,text:'Daily check'},{role:'Werk',text:'Checked'}];
 const requests=[{questions:[{type:'choice',prompt:'Pick one',recommended:'Second option',options:[{label:'First option'},{label:'Second option',description:'More detail'}]},{type:'text',prompt:'Notes',multiline:true},{type:'text',prompt:'Additional notes',multiline:true}]}];
 let offline=false,offset=0,dropped=false,cancelled=false,block=false,sends=0;
 const offsets=[],resumed=[];
 await page.route('**/*',route=>{
  const path=new URL(route.request().url()).pathname;
  if(path==='/trusted/transfer'){
   if(route.request().postDataJSON().cancel){offset=0;cancelled=true}
   return route.fulfill({json:{offset}});
  }
  if(path==='/trusted/part'){
   if(block)return;
   offsets.push(Number(route.request().headers()['x-offset']));
   offset+=route.request().postDataBuffer().length;
   if(!dropped){dropped=true;return route.abort()}
   return route.fulfill({json:{offset}});
  }
  if(path==='/trusted/act'){
   const body=route.request().postDataJSON();
   if(body.kind==='continue'){resumed.push(body);return route.fulfill({json:{}})}
   assert.ok(body.transfer);assert.ok(!body.file);sends++;
   return route.fulfill({json:{id:'one',queued:false}});
  }
  if(path==='/trusted/page')return route.fulfill({json:{file:'test.html',assets:[['test.html',Buffer.from('<input>').toString('base64')]]}});
  if(path==='/preview-frame/test.html')return route.fulfill({path:fileURLToPath(new URL('./pocketwerk/preview-frame.html',import.meta.url))});
  if(path==='/trusted/stream')return; // Keep the live request open until aborted.
  if(path.startsWith('/trusted/')){
   const json={snapshot,chat:{messages,requests},thread:messages,models:{models:[]}}[path.slice(9)];
   return route.fulfill({status:offline?503:200,json});
  }
  const file=path==='/'?'index.html':path.slice(1);
  if(!['index.html','style.css','app.js','chat.js','liquid.js'].includes(file))return route.abort();
  return route.fulfill({path:fileURLToPath(new URL('./pocketwerk/'+file,import.meta.url))});
 });
 let prompts=0;
 page.on('dialog',dialog=>{prompts++;return dialog.dismiss()});
 const back=page.getByRole('button',{name:'Back',exact:true});
 await page.goto(home+'#/pocket');
 await page.waitForSelector('.glance');
 await page.emulateMedia({reducedMotion:'reduce'});
 const robots=await page.evaluate(()=>{
  const sample=document.createElement('div');document.body.append(sample);
  const name='Scout "A"';
  sample.innerHTML=task({...data.threads[0],botName:name,botStyle:47});
  const pip=sample.querySelector('.byBot');
  const result=[new Set(Array.from({length:48},(_,i)=>botMark(i))).size,pip.getAttribute('aria-label'),pip.textContent,pip.querySelector('svg').clientWidth,getComputedStyle(pip.querySelector('.botEyes')).animationName];
  sample.remove();return result;
 });
 assert.deepEqual(robots,[48,'Scout "A"','',17,'none']);
 await page.emulateMedia({reducedMotion:'no-preference'});
 const text=await page.locator('main').textContent();
 for(const label of ['Context full','Step limit reached','Interrupted','need attention'])assert.ok(text.includes(label),label);
 for(const mode of ['light','dark']){
  const colors=await page.evaluate(mode=>{
   document.documentElement.dataset.colorMode=mode;
   const sample=document.createElement('div');document.body.append(sample);
   const values=['context-full','step-limit','interrupted','blocked','review'].map(phase=>{
    sample.innerHTML=task({...data.threads[0],phase});
    return getComputedStyle(sample.querySelector('strong')).color;
   });
   sample.remove();return values;
  },mode);
  assert.deepEqual(colors.slice(0,3),Array(3).fill(colors[4]));assert.notEqual(colors[3],colors[4]);
 }
 for(const tab of ['Bots','Threads']){
  const tabButton=page.locator(`[data-key="${tab}"]`);
  await tabButton.tap();
  await page.tap('[data-key="New"]');
  await back.tap();
  assert.equal(new URL(page.url()).hash,'#/'+tab.toLowerCase());
 }
 await page.tap('[data-key="New"]');
 await page.tap('#space');await page.tap('[data-space]');
 const picker=page.waitForEvent('filechooser');
 if(process.env.WEBKIT)await page.tap('#send .clip');
 else{
  await page.locator('#send textarea').focus();await page.keyboard.press('Shift+Tab');
  assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('aria-label')),'Attach file');
  await page.keyboard.press('Enter');
 }
 await (await picker).setFiles({name:'note.txt',mimeType:'text/plain',buffer:Buffer.from('fixture')});
 await back.tap();assert.equal(prompts,1);
 const browserBack=()=>page.evaluate(()=>new Promise(resolve=>{
  window.addEventListener('popstate',()=>resolve(location.hash),{once:true});history.back();
 }));
 assert.ok((await browserBack()).startsWith('#/new'));
 assert.equal(await page.locator('#send input').evaluate(el=>el.files.length),1);
 assert.equal(prompts,2);
 block=true;await page.fill('#send textarea','Draft');await page.tap('#send .sendArrow');
 await page.tap('.transfer button:text("Pause")');
 assert.ok(await page.isDisabled('#space'));assert.ok(await page.isDisabled('#modelBar'));
 await page.evaluate(()=>lock());await page.waitForFunction(()=>!busy);assert.equal(sends,0);
 await page.goto('about:blank');await page.goto(home+'#/pocket');
 await page.getByText('Example',{exact:true}).tap();
 await page.waitForSelector('#decide textarea');
 await page.evaluate(()=>{gallery=[{key:'demo',title:'Demo',files:[{file:'test.html'}]}];pageViewer('demo')});
 const previewInput=page.frameLocator('.pageBody iframe').locator('input');await previewInput.fill('keep');
 await page.setViewportSize({width:844,height:390});
 await page.waitForFunction(()=>document.querySelector('.viewSizes output').textContent==='1440 × 900');
 assert.deepEqual(await previewInput.evaluate(()=>[innerWidth,innerHeight]),[1440,900]);
 await page.tap('[data-size=Phone]');assert.equal(await previewInput.evaluate(()=>innerWidth),390);
 await page.tap('[data-size=Desktop]');await page.setViewportSize({width:390,height:844});
 assert.equal(await previewInput.evaluate(()=>innerWidth),1440);
 await page.tap('[data-size=Auto]');assert.ok(await previewInput.evaluate(()=>innerWidth<=390));
 assert.equal(await previewInput.inputValue(),'keep');await browserBack();await page.waitForSelector('.pageViewer',{state:'detached'});
 const clip=page.locator('#send input[type=file]');
 assert.equal(await clip.getAttribute('accept'),null);
 const movie={name:'movie.mp4',mimeType:'video/mp4',buffer:Buffer.alloc(1024*1024+13,1)};
 await clip.setInputFiles(movie);await page.fill('#send textarea','Look at this');
 assert.match(await page.textContent('#filename'),/Pocketwerk Uploads/);
 block=true;await page.tap('#send .sendArrow');
 await page.tap('.transfer button:text("Pause")');
 await page.waitForSelector('.transfer button:text("Resume")');
 await page.tap('.transfer button:text("Cancel")');
 await page.waitForSelector('.transfer',{state:'detached'});
 assert.equal(await page.inputValue('#send textarea'),'Look at this');assert.equal(sends,0);
 await page.waitForFunction(()=>!document.querySelector('#send button').disabled);
 block=false;await page.tap('#send .sendArrow');
 await page.waitForSelector('.transfer button:text("Pause")');
 await page.tap('.transfer button:text("Pause")');await page.tap('.transfer button:text("Resume")');
 await page.waitForFunction(()=>document.querySelector('#send textarea').value==='');
 assert.ok(cancelled);assert.equal(sends,1);assert.deepEqual(offsets,[0,1024*1024]);
 await page.fill('#send textarea','Unsent draft');
 const showOffer=async(status,running=false)=>page.evaluate(({status,running})=>paint({messages,requests:[],running,continuation:{seq:42,status}}),{status,running});
 await showOffer('failed',true);assert.equal(await page.locator('#continueTurn').count(),0);
 await showOffer('context-full');assert.equal(await page.textContent('#continueTurn'),'Condense and continue');
 await showOffer('failed');assert.equal(await page.textContent('#continueTurn'),'Continue');
 await page.evaluate(()=>{const b=document.querySelector('#continueTurn');b.click();b.click()});
 await page.waitForSelector('#continueTurn',{state:'detached'});
 assert.deepEqual(resumed,[{kind:'continue',seq:42,status:'failed',id:'one'}]);
 assert.equal(await page.inputValue('#send textarea'),'Unsent draft');await page.fill('#send textarea','');
 await page.waitForSelector('#decide textarea');
 const tag=page.locator('#decide .choiceTag');
 assert.equal(await tag.count(),1);assert.ok(await tag.isVisible());
 assert.equal(await page.locator('#decide :checked').count(),0);
 await tag.tap();assert.ok(await page.locator('#decide input[value="1"]').isChecked());
 await page.locator('#decide input[value="0"]').tap();
 assert.equal(await tag.textContent(),'Recommended');
 assert.deepEqual(await page.evaluate(()=>{
  const box=document.createElement('div');
  box.innerHTML=werkCard({spec:{root:'r',elements:{r:{type:'Row',props:{title:'Plan',value:'$10',tag:{label:'Recommended'}}}}}});
  return [box.querySelector('.choiceTag').textContent,box.querySelector('.cardLine b').textContent,choiceLabel({label:'Plain'})];
 }),['Recommended','$10','Plain']);
 assert.equal(await page.locator('.speaker.me').textContent(),'Schedule');
 await page.locator('#decide textarea').last().fill('unfinished');
 await back.tap();assert.equal(prompts,3);
 assert.ok((await browserBack()).includes('thread=one'));assert.equal(prompts,4);
 await page.fill('#send textarea','draft');
 offline=true;
 await page.evaluate(()=>syncChat().catch(handleSyncError));
 await page.waitForSelector('dialog[open]');offline=false;
 await page.waitForFunction(()=>!document.querySelector('dialog[open]'));
 assert.equal(await page.inputValue('#send textarea'),'draft');
 assert.equal(await page.locator('#decide textarea').last().inputValue(),'unfinished');
 snapshot.mobile=false;
 for(let i=0;i<35;i++)messages.push({role:'Werk',text:'Long message '+i+' with enough text to fill the viewport.'});
 await page.reload();await page.waitForSelector('#rows > div:nth-child(37)');
 await page.evaluate(()=>document.querySelector('#log').scrollTop=123);
 await page.waitForFunction(()=>!following);
 messages.push({role:'Werk',text:'New reply'});
 await page.evaluate(()=>poll());await page.waitForSelector('#rows > div:nth-child(38)');
 assert.equal(await page.locator('#log').evaluate(el=>el.scrollTop),123);
 await page.tap('#jump');messages.push({role:'Werk',text:'Another reply'});
 await page.evaluate(()=>poll());await page.waitForSelector('#rows > div:nth-child(39)');
 assert.ok(await page.locator('#log').evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop<2));
 // At the history limit a long row drops out and all later indices shift.
 messages.splice(0,messages.length,...Array.from({length:40},(_,seq)=>({role:'Werk',seq,text:seq===0?'Tall row '.repeat(40):'Repeated text'})));
 snapshot.threads.forEach(t=>t.title='Renamed');snapshot.spaces[0].name='New workspace';
 await page.evaluate(()=>refresh(true));
 assert.equal(await page.textContent('.chatTop b'),'Renamed');
 assert.equal(await page.textContent('.chatTop small'),'New workspace');
 const anchor=()=>page.evaluate(()=>{
  const log=document.querySelector('#log'),top=log.getBoundingClientRect().top;
  const i=[...document.querySelector('#rows').children].findIndex(row=>row.getBoundingClientRect().bottom>top);
  return [messages[i].seq,Math.round(document.querySelector('#rows').children[i].getBoundingClientRect().top-top)];
 });
 await page.evaluate(()=>{
  const log=document.querySelector('#log');
  log.scrollTop+=document.querySelector('#rows').children[6].getBoundingClientRect().top-log.getBoundingClientRect().top+7;
 });
 await page.waitForFunction(()=>!following);
 const before=await anchor();assert.equal(before[0],6);
 messages.shift();messages.push({role:'Werk',seq:40,text:'Newest'});
 await page.evaluate(()=>refresh(true));assert.deepEqual(await anchor(),before);
 messages.splice(0,8);await page.evaluate(()=>refresh(true));
 assert.equal(await page.locator('#log').evaluate(el=>el.scrollTop),0);
 assert.deepEqual(errors,[]);
 console.log('Mobile navigation, attachments, drafts, reconnect, authors, attention and read-only polling passed');
}finally{await browser.close()}
