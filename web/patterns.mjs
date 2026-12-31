import {archive,band,example,families,patterns,timeline,toolLabel,populations} from './pattern-model.mjs'
import {caseArchive} from './http-case-model.mjs'
import {caseViewer, releasedCases} from './distributed-case.mjs'
import {casePicker} from './http-case-picker.mjs'

const $=id=>document.getElementById('pt-'+id)
const num=n=>n.toLocaleString('en-CA')
const short=day=>day.slice(5).replace('-','/')
const plural=(n,singular,plural=singular+'s')=>num(n)+' '+(n===1?singular:plural)
const status=row=>[row.partial?'Partial day':'',row.sampled?'Sampled':''].filter(Boolean).join(' · ')
function el(tag,text,cls){
  const node=document.createElement(tag)
  if(text!=null)node.textContent=text
  if(cls)node.className=cls
  return node
}
function button(text,action) {
  const b=el('button',text)
  b.type='button'
  b.onclick=action
  return b
}
function files(cases,compare) {
  $('files').hidden=!cases.length
  $('originals').hidden=!cases.length
  $('links').replaceChildren(...cases.map(file=>{
    const card=el('div',null,'pt-file'), a=el('a')
    a.href=file.href
    a.append(el('b',file.title),el('span',file.label+' →'))
    card.append(el('span','Through '+file.day+' UTC','eyebrow'),a)
    if(compare)card.append(button('Compare · '+patterns[file.kind].title,()=>compare(file.kind)))
    return card
  }))
}
const countText=s=>{
  const share=s.metric===100?'100%':s.metric+'% to under '+(s.metric+10)+'%'
  if (s.kind==='outside')return num(s.volume)+' of '+num(populations[s.tool][1])+' unlisted records reached. No listed records observed.'
  if (s.kind==='focus')return num(s.volume)+' HTTP requests to this tool made up '+share+' of the requests under this name.'
  if (s.kind==='clock')return num(s.volume)+' sitemap passes. Starts were about '+num(s.metric)+' minutes apart (±1 minute).'
  if (s.kind==='self')return num(s.volume)+' browser task requests made up '+share+' of requests labelled as '+s.family+'.'
  if (s.kind==='rhythm')return num(s.volume)+' different minutes with rules checks. The median gap was '+num(s.metric)+' minutes.'
  if (s.kind==='boundary')return num(s.volume)+' distinct stocking records. Manitoba’s coverage exceeded Ontario’s by '+band(s.metric)+'.'
  if (s.kind==='sitemap')return num(s.volume)+' distinct records. Coverage inside the sitemap exceeded coverage outside by '+band(s.metric)+'.'
  if (s.kind==='continuous')return 'Requests appeared in '+num(s.volume)+' of '+num(s.metric)+' observed minutes. '+plural(s.metric-s.volume,'minute')+' without a recorded request.'
  if (s.kind==='pauses')return 'Two gaps without recorded requests lasted '+num(s.volume)+' and '+num(s.metric)+' minutes. Activity resumed after each.'
  if (s.kind==='backoff')return num(s.volume)+' requests in the 15 minutes ending with an error. The longest pause that followed lasted '+Math.floor(s.metric/60)+' min '+(s.metric%60)+' s.'
  if (s.kind==='batches')return num(s.metric)+' similar bursts totalled '+num(s.volume)+' requests. The largest was within 10% of the smallest.'
  if (s.kind==='cutoff')return num(s.metric)+' passes included the same child sitemap in their final second. They covered '+num(s.volume)+' child sitemaps, counting each once per pass.'
  if (s.kind==='redirect')return (s.metric===100?'100%':s.metric+'% to under '+(s.metric+10)+'%')+' of '+num(s.volume)+' redirects paired with a successful request for the path plus a slash within two seconds.'
  if (s.kind==='render')return num(s.volume)+' requests across both names. The share targeting pages was higher for '+s.family+' than for '+s.other+' by '+band(s.metric)+'.'
  return num(s.volume)+' successful requests in one 15-minute block. '+s.family+' sent a greater share to the homepage than '+s.other+'. The difference was '+band(s.metric)+'.'
}

export function mountPatterns() {
  const kind=$('kind'), family=$('family'), end=$('end'), dates=$('days')
  let published=null, days=[], rows=[], demo=false
  // This archive and the reviewed case calendar can be released independently.
  const http=casePicker($('http-picker'),(item,caption)=>{
    const link=el('a','Open this case in Robot Watch →')
    link.href='/robotwatch/cases/'+item.id+'/'
    caption.append(link)
  })
  // Fetch once from Robot Watch's static archive. There are no calls to the live counter.
  let distributed=[]
  const refreshOpens=$('distributed-retry'), openStatus=$('distributed-status')
  async function refreshDistributed() {
    refreshOpens.disabled=true
    const controller=new AbortController()
    const timer=setTimeout(()=>controller.abort(),10000)
    try {
      const response=await fetch('/robotwatch/data/distributed-cases.json',{
        credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:controller.signal
      })
      if(!response.ok)throw Error()
      const incoming=releasedCases(await response.json())
      const dates=new Map(incoming.map(row=>[row.day,JSON.stringify(row)]))
      if(distributed.some(row=>dates.get(row.day)!==JSON.stringify(row)))throw Error()
      distributed=incoming
      openStatus.textContent=incoming.length?'':'No distributed open cases have been released yet.'
      if(incoming.length)caseViewer($('distributed-chart'),incoming,(row,caption)=>{
        const link=el('a','Open this growth case in Robot Watch →')
        link.href='/robotwatch/cases/'+row.day+'-distributed-opens/'
        caption.append(link)
      })
    } catch {
      openStatus.textContent=distributed.length?'Update failed. Keeping the previous released cases.':
        'The distributed opens archive is unavailable. You can still explore the other cases.'
    } finally {
      clearTimeout(timer)
      refreshOpens.disabled=false
    }
  }
  let released=null
  const retry=$('http-retry'), message=$('http-status')
  async function refreshHttp() {
    retry.disabled=true
    message.textContent='Reading public HTTP cases…'
    const controller=new AbortController()
    const timer=setTimeout(()=>controller.abort(),10000)
    try {
      const res=await fetch('/robotwatch/data/http-cases.json',{credentials:'omit',redirect:'error',
        referrerPolicy:'no-referrer',signal:controller.signal})
      if (!res.ok) throw Error()
      const incoming=caseArchive(await res.json())
      const ids=new Set(incoming.map(item=>item.id))
      if (released?.some(item=>!ids.has(item.id))) throw Error()
      if (!demo) http.update(incoming)
      released=incoming
      message.textContent=incoming.length?'':'Waiting for the first public HTTP case.'
    } catch {
      message.textContent=released?.length?'Could not update HTTP cases. Keeping the previous release.':
        'The HTTP case archive is unavailable. Try again or explore the pattern calendar below.'
    } finally {
      clearTimeout(timer)
      retry.disabled=false
      retry.hidden=false
      retry.textContent=released?'Check for new cases':'Retry HTTP cases'
    }
  }
  kind.add(new Option('All patterns',''))
  for (const [key,p] of Object.entries(patterns)) {
    kind.add(new Option(p.title,key))
    $('rules').append(el('b',p.title),el('p',p.rule))
  }
  $('rules').append(el('p','Coverage compares distinct record pages with successful GETs against directory lists fixed on December 25, 2026. Reported names can be shared by several machines. Where Cloudflare samples traffic, some pages may be missing. Request totals use sample weights except when matching redirects. Homepage requests can have different query strings, which the study omits.','note'))
  function show(index,focus=false) {
    const {day,row,signals,beforeStart}=rows[index]
    for(const [i,b] of [...dates.children].entries()){
      b.setAttribute('aria-pressed',String(i===index))
      b.tabIndex=i===index?0:-1
    }
    if(focus)dates.children[index].focus()
    const detail=$('detail')
    detail.replaceChildren(el('h3',day+' UTC'))
    if(!row) {
      detail.append(el('p',beforeStart?'This case was studied before the automatic check began. Earlier dates are excluded from this comparison.':'No archive for this date. We cannot tell which patterns occurred.'))
      return
    }
    if(status(row))detail.append(el('p',status(row)+' · Some observations may be missing.','note'))
    if(!signals.length)detail.append(el('p',demo?'No example matches this selection.':'No published match for this selection. A crawler may still have visited.'))
    for(const s of signals) {
      const card=el('article',null,'pt-detail')
      const label=patterns[s.kind].title+' · '+toolLabel(s)
      card.append(el('div',label,'eyebrow'),el('h4',s.family+(s.other?' and '+s.other:'')),el('p',countText(s)))
      const recur=el('div',null,'pt-recur')
      if(s.dates.length===1)recur.append(el('span','Only match for this combination in view.'))
      else {
        recur.append(el('b','Same pattern on '+plural(s.dates.length,'date')))
        for(const date of s.dates) {
          const btn=button(short(date),()=>show(rows.findIndex(r=>r.day===date),true))
          btn.setAttribute('aria-label','Show '+date+' UTC')
          btn.setAttribute('aria-pressed',String(date===day))
          recur.append(btn)
        }
      }
      card.append(recur)
      const file=!demo && published?.cases.find(f=>f.kind===s.kind)
      if(file){
        const replay=el('a','Replay the original case · '+file.title+' →','pt-replay')
        replay.href=file.href
        card.append(replay)
      }
      detail.append(card)
    }
    if(signals.length)detail.append(el('p','A repeat means the same pattern and reported name or pair occurred again in this window. For checks on a single tool, the tool must match too. Dates use month/day.','note'))
  }
  function render() {
    rows=timeline(days,end.value,kind.value,family.value)
    if(!rows.length)return
    const available=rows.filter(r=>r.row).length
    const hits=rows.filter(r=>r.signals.length).length
    const total=rows.length
    const early=rows.filter(r=>r.beforeStart).length
    const missing=total-available-early
    const definition=patterns[kind.value]
    $('guide').hidden=!definition
    $('guide').textContent=definition?.rule||''
    if(!demo && definition?.from && rows[0].day<=definition.from)
      $('guide').textContent+=' This check began '+(definition.partialStart?'partway through ':'on ')+definition.from+' UTC.'
    $('summary').textContent=rows[0].day+' to '+end.value+' UTC · '+
      (available?'Matches on '+hits+' of '+plural(available,demo?'example date':'published date'):'No published checks for this selection')+
      (early?' · '+early+' before monitoring':'')+(missing?' · '+missing+' missing':'')
    dates.replaceChildren(...rows.map(({day,row,signals,beforeStart},i)=>{
      const btn=button(null,()=>show(i))
      const n=signals.length
      const text=beforeStart?'Before monitoring':!row?'Missing date':!n?'No match':plural(n,'match','matches')
      btn.className=!row?'pt-missing':n?'pt-hit':'pt-empty'
      btn.setAttribute('aria-label',day+' UTC · '+text+(row&&status(row)?' · '+status(row):''))
      btn.append(el('span',short(day)),el('b',!row?'–':n?num(n):'○'))
      btn.onkeydown=e=>{
        const next={ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:total-1}[e.key]
        if(Number.isInteger(next)&&rows[next]){
          e.preventDefault()
          show(next,true)
        }
      }
      return btn
    }))
    // Start with an actual match when recent dates are quiet.
    const last=rows.findLastIndex(r=>r.signals.length)
    show(last<0?total-1:last)
  }
  function listNames(){
    const previous=family.value
    const names=families(days,kind.value)
    family.replaceChildren(new Option('All names',''),...names.map(n=>new Option(n,n)))
    if(names.includes(previous))family.value=previous
    family.disabled=!names.length
    render()
  }
  function display(isDemo) {
    const wasDemo=demo
    demo=isDemo
    $('http').hidden=demo
    $('distributed').hidden=demo
    $('jumps').hidden=demo
    if (demo) http.clear()
    else if (wasDemo && released) http.update(released)
    days=demo?example():published?.days||[]
    files(demo?[]:published?.cases||[],days.length?matchKind=>{
      kind.value=matchKind
      family.value=''
      end.value=days.at(-1).day
      listNames()
      kind.focus({preventScroll:true})
      $('status').scrollIntoView({block:'start'})
    }:null)
    $('board').hidden=!days.length
    $('banner').hidden=!demo
    $('demo').hidden=false
    $('demo').textContent=demo?'Return to public results':'Try a fictional example'
    $('retry').hidden=demo
    $('retry').textContent=published?'Check for updates':'Try again'
    $('detail').replaceChildren()
    $('status').textContent=demo?'Explore a fictional two-week calendar.':!published?
      'The public archive is unavailable. Try again or explore the example.':
      !days.length?'Waiting for the first released daily checks. Try the example to see how repeats look.':
      'Latest observation date · '+days.at(-1).day+' UTC. Choose a day to inspect the matches.'
    if(!days.length)return
    kind.value=''
    family.value=''
    end.replaceChildren(...days.slice().reverse().map(r=>new Option(r.day,r.day)))
    listNames()
  }
  async function refresh(){
    $('retry').disabled=true
    $('demo').disabled=true
    $('status').textContent='Checking the public Robot Watch archive…'
    const controller=new AbortController()
    const timer=setTimeout(()=>controller.abort(),10000)
    try {
      const res=await fetch('/robotwatch/data/patterns.json',{credentials:'omit',redirect:'error',signal:controller.signal,referrerPolicy:'no-referrer'})
      if(!res.ok)throw Error()
      const incoming=archive(await res.json())
      if(published){
        const seen=new Set(incoming.days.map(d=>d.day))
        if(published.days.some(d=>!seen.has(d.day)) || published.cases.some(f=>!incoming.cases.some(c=>c.href===f.href)))throw Error()
      }
      published=incoming
      display(false)
    }catch{
      if(published)$('status').textContent='Could not update the archive. Keeping the previous public results.'
      else display(false)
    }finally{
      clearTimeout(timer)
      $('retry').disabled=false
      $('demo').disabled=false
    }
  }
  $('jump').onclick=()=>{
    const target=$('board').hidden?$('demo'):kind
    target.focus({preventScroll:true})
    $('status').scrollIntoView({block:'start'})
  }
  $('originals').onclick=()=>{
    const heading=$('files').querySelector('h3')
    heading.focus({preventScroll:true})
    heading.scrollIntoView({block:'start'})
  }
  kind.onchange=listNames
  family.onchange=end.onchange=render
  $('retry').onclick=refresh
  $('demo').onclick=()=>display(!demo)
  refreshOpens.onclick=refreshDistributed
  refreshDistributed()
  retry.onclick=refreshHttp
  refreshHttp()
  refresh()
}
