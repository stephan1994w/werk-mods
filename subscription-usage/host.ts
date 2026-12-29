import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {homedir} from 'node:os'
const exec = promisify(execFile)
const providers = [['claude','Claude','cli'],['codex','ChatGPT','oauth']]
const interval = 600000
let timer, controller
async function read([id,name,source],signal){
  const {stdout} = await exec('/opt/homebrew/bin/codexbar',['usage','--provider',id,'--source',source,'--json-only','--no-credits'],{
    signal,timeout:21000,cwd:homedir(),env:{...process.env,PATH:'/opt/homebrew/bin:/Applications/Codex.app/Contents/Resources:'+process.env.PATH}})
  const row = JSON.parse(stdout).find(r=>r.provider===id && r.usage)
  const u = row.usage
  const windows = []
  function add(w,label){
    if (!Number.isFinite(w?.usedPercent) || w.usedPercent<0) return
    windows.push({label,used:w.usedPercent,reset:Date.parse(w.resetsAt)||null})
  }
  for(const key of ['secondary','primary','tertiary']){
    const w = u[key]
    add(w,w?.windowMinutes===300?'5 hours':row.rateWindowLabels?.[key] || (w?.windowMinutes===10080?'Weekly':'Other limit'))
  }
  for(const extra of u.extraRateWindows||[]) add(extra.window,extra.title)
  if(!windows.length) throw Error('Missing usage')
  return {name,windows,at:Date.parse(u.updatedAt)||Date.now()}
}
export default {
  onStart(ctx){
    controller = new AbortController()
    const {signal}=controller
    let rows=ctx.storage.get('snapshot') || providers.map(([,name])=>({name,windows:[]}))
    let pending=false
    function snapshot(){
      const now=Date.now()
      return {pending,rows:rows.map(r=>({...r,stale:!!r.error || !r.at || now-r.at>interval*2,
        windows:r.windows.filter(w=>!w.reset || w.reset>now)}))}
    }
    function publish(){
      const data=snapshot()
      const weekly=data.rows.map(r=>r.windows.find(w=>w.label==='Weekly'))
      const peak=Math.max(0,...weekly.map((w,i)=>data.rows[i].stale?0:w?.used??0))
      const label=data.rows.map((r,i)=>{
        const name=i?'GPT':'Claude', w=weekly[i]
        if(!w) return name+' —'
        const n=Math.min(6,Math.round(w.used*6/100))
        const bar='▮'.repeat(n)+'▯'.repeat(6-n)
        return name+' '+bar+' '+Math.round(w.used)+'%'+(r.stale?'*':'')
      }).join('  ')
      ctx.ui.setStatusPill('weekly',{slot:'sidebar-footer',label,tone:peak>=95?'bad':peak>=80?'warn':'neutral'})
      ctx.emit('updated',data)
    }
    async function refresh(){
      if(pending || signal.aborted) return snapshot()
      pending=true
      try {
        publish()
        await Promise.all(providers.map(async (p,i)=>{
          try { rows[i]=await read(p,signal) }
          catch { rows[i]={...rows[i],error:true} }
        }))
        if(!signal.aborted) ctx.storage.set('snapshot',rows)
      } finally {pending=false;if(!signal.aborted) publish()}
      return snapshot()
    }
    ctx.rpc.handle('usage',snapshot)
    ctx.rpc.handle('refresh',refresh)
    ctx.ui.registerPanel({id:'usage',title:'Usage',icon:'gauge',when:'always',htmlFile:'panel.html'})
    ctx.ui.registerCommand({id:'refresh',title:'Refresh subscription usage',run:refresh})
    const poll=()=>refresh().catch(()=>ctx.log.warn('Usage refresh failed'))
    timer=setInterval(poll,interval)
    void poll()
  },
  onStop(){clearInterval(timer);controller?.abort()}
}

