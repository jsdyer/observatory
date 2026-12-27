import {trace,replay,receipt,volumes,compareHours,findTools,parseDay,dailyWindow} from './model.mjs'
import {mountExperiments} from './experiments.mjs'
import {mountReading} from './reading.mjs'

const $ = s => document.querySelector(s)
const on = (id,fn) => {$(id).addEventListener('input',fn);fn()}
const put = (id,html) => { $(id).innerHTML = html }
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const num = n => n==null?'—':n.toLocaleString('en-CA',{maximumFractionDigits:1})
const mb = n => n==null?'—': n<1e9 ? num(n/1e6)+' MB' : num(n/1e9)+' GB'
const time = d => d ? d.slice(0,16).replace('T',' ')+' UTC' : 'Time unavailable'
const dayLabel = day => new Date(day).toLocaleDateString('en-CA',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'})
const allowed = s => {
  try {
    const u = new URL(s)
    if(u.protocol==='https:' && ['github.com','coolcode.ca'].includes(u.hostname)) return esc(u.href)
  }catch{}
  return '#archive'
}
const bar = (label,value,width,alt='') => `<div class="bar ${alt}"><div><span>${esc(label)}</span><b>${esc(value)}</b></div><div class="meter"><div style="width:${Math.min(100,Math.max(width||0,0))}%"></div></div></div>`
const stats = list => `<div class="stats">${list.map(([label,v])=>`<div><b>${num(v)}</b>${esc(label)}</div>`).join('')}</div>`
const names = {monitor:'Monitor runs',builds:'Site builds',catalogue:'Tool catalogue',services:'Live samples',cache:'Response headers',transfer:'File checks',robots:'Released bot days',radar:'Bot directory',network:'Network activity'}
const stamp = (s,...keys) => `<p class="note stamp">${keys.map(key=>{
  const src=s.sources[key]
  return `<a href="${allowed(src.url)}">${names[key]}</a> · ${src.status==='ok'?'':esc(src.status)+' · '}${esc(time(src.checked))}`
}).join('<br>')}</p>`
const gap = '<p class="answer">No reading for this snapshot. Try a different day in the field log.</p>'
const links = [...document.querySelectorAll('#menu a')]
const sections = links.map(a=>$(a.hash))
const titleAt = i=>links[i].lastChild.textContent
const chapter = $('#chapter')
links.forEach((link,i)=>chapter.add(new Option(link.textContent.slice(0,2)+'  '+titleAt(i), link.hash)))
let current, experimentsStarted=false, patternsStarted=false
function navigate(scroll) {
  const index = Math.max(0, links.findIndex(a=>a.hash===location.hash))
  links.forEach((a,i)=>{
    sections[i].hidden=i!==index
    if(index===i)a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  })
  const next=(index+1)%links.length
  $('#next').href=links[next].hash
  $('#next').textContent=titleAt(next)+' →'
  chapter.value=links[index].hash
  current=index
  if(!experimentsStarted && chapter.value==='#experiments'){
    experimentsStarted=true
    mountExperiments()
  }
  if(!patternsStarted && chapter.value==='#patterns'){
    patternsStarted=true
    import('./patterns.mjs').then(module=>module.mountPatterns()).catch(()=>{
      $('#pt-status').textContent='Could not open the pattern viewer. Reload the page or use the Robot Watch link below.'
    })
  }
  if(scroll && location.hash===chapter.value) {
    $('#bench').scrollIntoView({block:'start'})
    const h=sections[index].querySelector('h2')
    h.tabIndex=-1
    h.focus({preventScroll:true})
  }
}
chapter.onchange=()=>{location.hash=chapter.value}
$('#surprise').onclick=()=>{
  const choices=links.filter((a,i)=>i!==current && a.hash!=='#archive')
  location.hash=choices[Math.floor(Math.random()*choices.length)].hash
}
window.addEventListener('hashchange',()=>navigate(true))
document.addEventListener('click',e=>{
  const a=e.target.closest('a')
  if(a && a.getAttribute('href')===chapter.value && location.hash===chapter.value) {
    e.preventDefault();navigate(true)
  }
})
navigate(Boolean(location.hash))
mountReading($('#reader'))
let slash=false
function renderTrace() {
  const t=trace($('#example').selectedIndex,slash)
  $('#base').textContent=t.base
  $('#relative').textContent=t.rel
  $('#resolved').textContent=t.result
  $('.routes').classList.toggle('fixed',slash)
  $('#target').href=t.target
  $('#slash').textContent=slash?'Remove the last slash':'Add the last slash'
  $('#outcome').textContent=slash?'Right folder':'Missing /'+t.folder+'/'
  $('#why').textContent=slash?`The slash tells your browser that “${t.folder}” is a directory. It keeps that part and adds the new link inside it.`:`With no final slash, your browser treats “${t.folder}” like a file name. Following a relative link replaces that part of the address. Try adding a slash to the starting page.`
}
$('#slash').onclick=()=>{slash=!slash;renderTrace()}
$('#example').onchange=()=>{slash=false;renderTrace()}
renderTrace()

function bill() {
  const n=+$('#visits').value
  const result=receipt(n,+$('#rows').value,+$('#indexes').value)
  $('#visit-count').textContent=num(n)
  put('#bill',stats([['Data writes',result.data],['Index writes',result.index],['Total rows written',result.total]])+
    bar('Share of 100,000 daily rows on D1 Free',num(result.share)+'%',result.share,result.share>=100?'warning':'')+
    `<p>${result.share>100?num(result.total-100000)+' rows over the allowance.':num(100000-result.total)+' rows left for other work.'} This assumes the rest of the account is idle.</p>`)
}
for(const input of ['#visits','#rows','#indexes']) $(input).oninput=bill
bill()

function study({runs}) {
  put('#case',`<div class="panel">
    <div class="controls"><label for="unit">Replay 19 starts</label><select id="unit"><option value="1">Full rounds</option><option value="527">Page checks</option><option value="186">Browser tasks</option></select></div>
    <div id="replay" aria-live="polite"></div>
    <div class="ticks">${runs.map((run,i)=>`<button aria-label="Run ${i+1}, ${run.start.slice(11,16)} UTC" class="${run.replayFull?'force':run.observedFull?'repeat':'reuse'}" data-index="${i}">${i+1}</button>`).join('')}</div>
    <div class="key"><span>Backup</span><span>Code change</span><span>Regular schedule</span></div>
    <div id="one-run" class="answer" role="status"></div></div>
    <p>Thirteen backup starts each opened 527 pages. That’s <b>6,851 page checks</b> before counting any images, data files or browser tests. Four code changes needed full checks too.</p>
    <details><summary>How did we replay it?</summary><p>From 07:09 to 20:50 UTC on December 25, we compared consecutive published reports. Two starts already reused earlier results. In the replay a pass lasts 24 hours and a failure lasts four. A code change forces a fresh round. Each full round checks 527 pages and runs 93 browser tasks at two widths. The replay only estimates work for those two tests.</p><a href="./data/case.json">All 19 reports and baseline</a></details>`)
  on('#unit',()=>{
    const {before,after}=replay(runs,+$('#unit').value)
    put('#replay',bar('Actually ran',num(before),100)+bar('Reusing recent results',num(after),after/before*100,'green')+
      `<p><b>${num(before-after)} fewer</b> in the replay. Select a start below to inspect the evidence.</p>`)
  })
  function select(index){
    const run=runs[index]
    document.querySelectorAll('.ticks button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
    put('#one-run',`<b>${run.start.slice(11,16)} UTC · ${esc(run.trigger)}</b><br>Actual — ${run.observedFull?'full round':'reused'}. Replay — ${run.replayFull?'full round':'reused'}. <a href="${allowed(run.run)}">Run</a> · <a href="${allowed(run.report)}">Report</a>`)
  }
  $('.ticks').onclick=e=>{if(e.target.matches('button'))select(+e.target.dataset.index)}
  select(0)
}

function runlog(s) {
  if(!s.monitor && !s.builds)return put('#runlog',gap)
  const triggers = {watchdog:'Backup',schedule:'Regular schedule',manual:'Manual',push:'Code push'}
  put('#runlog',`<h3>Did the pattern last?</h3><p>A start can reuse results, so the number of starts alone can’t tell us how many pages were checked.</p>
    <div class="controls"><label for="stream">Show starts for</label><select id="stream">${s.monitor?'<option value="monitor">Tool checks</option>':''}${s.builds?'<option value="builds">Site builds</option>':''}</select></div><div id="starts"></div>${stamp(s,'monitor','builds')}`)
  on('#stream',()=>{
    const {runs,until}=s[$('#stream').value]
    const slots=Array(24).fill(0)
    const backup=slots.slice()
    for(const run of runs){
      const h=+run.created.slice(11,13)
      slots[h]++
      if(run.trigger==='watchdog')backup[h]++
    }
    const peak=Math.max(1,...slots)
    put('#starts',`<p>Seven days ending ${time(until)}.</p>`+stats([['Total starts',runs.length],['From backup',backup.reduce((a,b)=>a+b,0)],['On schedule',runs.filter(r=>r.trigger==='schedule').length]])+
      `<p class="note">Each bar groups one hour of the UTC day across the week. Select a bar to see recent runs. Gold shows the backup timer.</p>
      <div class="hist">${slots.map((n,h)=>`<button data-hour="${h}" aria-label="${h} UTC · ${n} starts"><i style="height:${n/peak*100}%"><i style="height:${n?100*backup[h]/n:0}%"></i></i></button>`).join('')}</div>
      <div class="labels"><span>00</span><span>06</span><span>12</span><span>18</span><span>23 UTC</span></div>
      <div id="hour" aria-live="polite"></div>`)
    function show(h) {
      document.querySelectorAll('[data-hour]').forEach((b,i)=>b.setAttribute('aria-pressed',String(h===i)))
      const starts=runs.filter(r=>+r.created.slice(11,13)===h)
      put('#hour',`<p><b>${String(h).padStart(2,'0')}:00 UTC</b> · ${slots[h]} starts · ${backup[h]} backup. ${starts.length>3?'Latest three shown.':''}</p>`+
        starts.slice(0,3).map(r=>`<div class="pair"><a href="https://github.com/jsdyer/jsdyer.github.io/actions/runs/${+r.id}">${esc(r.created.slice(5,16).replace('T',' '))}</a><span>${triggers[r.trigger]||esc(r.trigger)} · ${esc(r.result)}${r.seconds==null?'':' · '+num(r.seconds)+' s'}</span></div>`).join(''))
    }
    $('.hist').onclick=e=>{const b=e.target.closest('button');if(b)show(+b.dataset.hour)}
    show(Math.max(0,slots.indexOf(peak)))
  })
}

function delivery(s) {
  const t=s.transfer
  if(t && t.decoded>0){
    put('#weight',`<div class="panel"><div class="control"><label for="rounds">Repeat the check</label> <output for="rounds" id="round-count"></output><input type="range" id="rounds" min="1" max="50" value="1"></div>
      <div id="size" role="status"></div></div><p>One round measured ${num(t.files)} file responses across CoolCode. The model downloads them afresh each time, with the same compression. It excludes headers and doesn’t measure the memory needed to use the data.</p>${stamp(s,'transfer')}`)
    on('#rounds',()=>{
      const n=+$('#rounds').value
      $('#round-count').textContent=n+' × '+num(t.files)+' files'
      const v=volumes(t,n)
      put('#size',bar('On the wire',mb(v.over),100*v.over/Math.max(v.over,v.unpacked),'green')+
        bar('After unpacking',mb(v.unpacked),100*v.unpacked/Math.max(v.over,v.unpacked))+
        `<p class="answer">The transfer was <b>${num(Math.abs(v.reduction))}% ${v.reduction>=0?'smaller':'larger'}</b> than the unpacked files. A difference of ${mb(Math.abs(v.unpacked-v.over))} across your selection.</p>`)
    })
  }else put('#weight',gap)
  if(!s.cache?.files?.length)return put('#headers',gap)
  put('#headers',`<h3>Could we skip the download?</h3><p>We asked for just the headers, then checked whether the server still recognized the file’s version. Nothing is downloaded when you switch examples here.</p>
    <label>Choose a file <select id="file">${s.cache.files.map(f=>`<option>${esc(f.path)}</option>`).join('')}</select></label>
    <div id="cache-answer" role="status"></div>${stamp(s,'cache')}`)
  on('#file',()=>{
    const f=s.cache.files[$('#file').selectedIndex]
    const age=f.age!=null?num(f.age)+' s':'—'
    put('#cache-answer',stats([['Cache response',f.cache],['Age at check',age],['Freshness limit',f.ttl==null?'—':num(f.ttl)+' s']])+
      `<p>${f.cache==='HIT'?'Cloudflare served a stored copy. ':''}${f.revalidate===304?'<b>304 · Unchanged.</b> A client with a matching copy can use it again.':f.revalidate===200?'200 · The server offered a full response to the second check.':'No conditional result was available.'}</p>
      <p class="note">A cache hit can spare the original server work while still transferring the file to a visitor. The 304 response is what lets a client reuse its own copy.</p>`)
  })
}

function robots(s) {
  const r=s.radar
  const categories = Object.entries(r?.categories||{}).sort((a,b)=>b[1]-a[1])
  const recent = [...(s.robots?.days||[])].reverse()
  put('#bots',`<h3>1. Names in the global directory</h3>${r?
    `<p>Cloudflare listed <b>${num(r.total)} names</b> on ${esc(r.day)}. The same company can operate several kinds of robots. See how many are listed under each job.</p>
    <div class="panel"><div class="controls"><label for="job">Robot job</label><select id="job">${categories.map(([label])=>`<option>${esc(label.replaceAll('_',' ').toLowerCase().replace(/^ai /,'AI '))}</option>`).join('')}</select></div><div id="job-chart"></div></div>
    <p>${r.day===r.first?'This is our opening directory. Future snapshots can reveal arrivals, name changes and departures.':`Since the preceding directory we found ${num(r.added)} additions, ${num(r.changed)} edits and ${num(r.removed)} removals.`}</p>`:gap}
    <h3>2. Requests that reached CoolCode</h3>${!s.robots?gap:recent.length?
      `<label>Request day <select id="bot-day">${recent.map(d=>`<option>${esc(d.day)}</option>`).join('')}</select></label><div id="bot-stats"></div>`:
      `<p class="answer"><b>Waiting for the first released day.</b> Our record starts ${esc(s.robots.start)}. Robot Watch waits 24 hours after each UTC day closes and suppresses small groups. The first figures can appear December 27 at the earliest. An empty chart would make that wait look like zero traffic.</p>`}
    <p>One robot might fetch a list of thousands of pages and then visit every entry. A request for each file still counts separately. A name supplied by a crawler needs independent verification. We can’t tell from that name whether it ran JavaScript.</p>
    ${stamp(s,'radar','robots')}`)
  if(categories.length)on('#job',()=>{
    const [,n]=categories[$('#job').selectedIndex]
    put('#job-chart',bar('Share of the directory',num(100*n/r.total)+'%',100*n/r.total)+
      `<p><b>${num(n)} names</b> in this group. The directory can list a robot that has never visited CoolCode.</p>`)
  })
  if(recent.length)on('#bot-day',()=>{
    const d=recent[$('#bot-day').selectedIndex]
    put('#bot-stats',stats([['Requests by published names',d.requests],['Of those, our checks',d.ownRequests],['Data returned',mb(d.bytes)]])+
      `<p>${d.partial?'Partial day. ':''}${d.sampled?'Includes sampled estimates. ':''}Only released groups are included. A dash means a figure was withheld or unavailable.</p>`+
      (d.requests && d.ownRequests!=null?bar('Our share of published named requests',num(d.ownRequests*100/d.requests)+'%',d.ownRequests*100/d.requests):'')+
      stats([['404 responses',d.missing],['Watched file requests',d.large],['Names',d.families]]))
  })
}

function network(s) {
  if(!s.network)return put('#rhythm',gap)
  const countries=s.network.countries
  const labels={CA:'Canada',US:'United States',GB:'United Kingdom'}
  const hours=compareHours(countries)
  if(!hours.length)return put('#rhythm',gap)
  put('#rhythm',`<div class="controls">
    <label>Country <select id="country">${countries.map(c=>`<option value="${esc(c.country)}">${labels[c.country]}</option>`).join('')}</select></label>
    <label>Measure <select id="measure"><option value="traffic">Traffic vs. peak</option><option value="ipv6">IPv6 share</option></select></label></div>
    <p id="scale"></p><div class="plot" id="plot"></div><div class="labels"><span>${hours[0].at.slice(0,10)}</span><span>${hours.at(-1).at.slice(0,10)}</span></div>
    <label class="note" for="when">Slide to compare an hour across countries</label><input type="range" id="when" min="0" max="${hours.length-1}" value="0">
    <div id="reading" role="status"></div><div class="controls"><button id="quiet">Find the low</button><button id="busy">Find the high</button></div>
    <div id="same-hour"></div>
    <p class="note">The chart uses UTC. A low point can be ordinary overnight activity. Gaps are missing readings.${s.network.outages==null?'':` The separate Canadian outage feed carried ${num(s.network.outages)} annotations over 30 days.`}</p>${stamp(s,'network')}`)
  const slider=$('#when')
  const w=Math.max(1,hours.length-1)
  function plot() {
    const country=$('#country').value, key=$('#measure').value
    const values=hours.map(h=>h[country]?.[key])
    const observed = values.filter(Number.isFinite)
    $('#scale').textContent=key==='traffic'?'Each country’s own peak is 100. You can compare daily rhythms, but the lines don’t give the number of users or bytes.':'IPv6 is a newer way of addressing devices. This shows its percentage of the IP version mix Cloudflare observed.'
    $('#busy').disabled=$('#quiet').disabled=!observed.length
    const path=values.map((v,i)=>{
      if(v==null)return ''
      const connected=i>0 && values[i-1]!=null && Date.parse(hours[i].at)-Date.parse(hours[i-1].at)===3600000
      return (connected?'L':'M')+(i/w*800).toFixed(2)+' '+(104-v)
    }).join('')
    put('#plot',`<svg viewBox="0 0 800 108" preserveAspectRatio="none" aria-hidden="true"><path d="M0 4H800M0 54H800M0 104H800" stroke="#b8cbd2" stroke-dasharray="4 5"/><path d="${path}" stroke="#204ab8" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-width="2.5" fill="none"/><path id="cursor" stroke="#b3442c" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`)
    const clocks=[['Vancouver','America/Vancouver'],['Toronto','America/Toronto'],['Halifax','America/Halifax'],['London','Europe/London']]
      .map(([name,zone])=>[name,new Intl.DateTimeFormat('en-GB',{timeZone:zone,hour:'2-digit',minute:'2-digit',day:'numeric',month:'short'})])
    function read() {
      const i=+slider.value, hour=hours[i]
      $('#cursor').setAttribute('d',`M${i/w*800} 0v108`)
      slider.setAttribute('aria-valuetext',time(hour.at))
      put('#reading',`<b>${time(hour.at)}</b>`+stats(countries.map(c=>{
        const n=hour[c.country]?.[key]
        return [labels[c.country],n==null?'—':num(n)+(key==='ipv6'?'%':' / 100')]
      })))
      const previous=hours.filter(h=>h.at.slice(11,13)===hour.at.slice(11,13))
      const stamp=new Date(hour.at)
      const local=clocks.map(([name,clock])=>`<span><b>${name}</b>${esc(clock.format(stamp))}</span>`).join('')
      const compare=previous.map(h=>{
        const val=h[country]?.[key]
        return `<div class="hour-row ${h===hour?'selected':''}"><b>${esc(h.at.slice(5,10))}</b><span><i style="width:${val??0}%"></i></span><b>${val==null?'—':num(val)+(key==='ipv6'?'%':'')}</b></div>`
      }).join('')
      put('#same-hour',`<div class="clocks">${local}</div><h3>The same hour each day</h3>
        <p>${labels[country]} · ${hour.at.slice(11,16)} UTC · ${key==='traffic'?'Traffic relative to peak':'IPv6 share'}</p>${compare}
        ${s.day==='2026-12-25'?'<p class="answer"><b>Did Christmas stand out?</b> All three countries reached their lowest recorded traffic on Christmas morning in this seven-day sample. Compare Canada at 10:00 UTC with the previous Sunday. The two readings were less than half a point apart. A single week can’t establish a holiday effect.</p>':'<p><a href="?day=2026-12-25#network">Revisit Christmas morning in three countries →</a></p>'}`)
    }
    slider.oninput=read
    $('#plot').onclick=e=>{
      const b=$('#plot').getBoundingClientRect()
      slider.value=Math.round((e.clientX-b.left)/b.width*w)
      read()
    }
    function goTo(fn){slider.value=Math.max(0,values.indexOf(fn(...observed)));read()}
    $('#quiet').onclick=()=>goTo(Math.min)
    $('#busy').onclick=()=>goTo(Math.max)
    if(!slider.dataset.ready){
      const target=new URLSearchParams(location.search).get('hour')
      const pinned=hours.findIndex(h=>h.at===target)
      if(pinned>=0){slider.value=pinned;read()}
      else goTo(Math.min)
      slider.dataset.ready='1'
    }
    else read()
  }
  $('#measure').onchange=$('#country').onchange=plot
  plot()
}

function changes(s) {
  const catalog=s.catalogue
  if(catalog) {
    put('#catalogue',stats([['Tools',catalog.tools],['With data dates',catalog.dated],['Listings changed',catalog.prior?catalog.changes.length:null]])+
      `<p>${catalog.prior?'Compared with '+time(catalog.prior)+'.':'This is the first catalogue capture.'} A date or summary can change when the data is refreshed. These checks compare published metadata. They can’t establish that an underlying record changed.</p>
      <div class="controls"><label>Find a tool <input id="query" type="search" placeholder="Try Care Compass"></label><label>Show <select id="filter">
      <option value="all">All tools</option><option value="changed">Any change</option><option value="date">New date</option><option value="metadata">Summary changed</option><option value="added">Added</option><option value="removed">Removed</option></select></label></div>
      <p class="note">Follow a tool name to see its current update record and open the tool or its installation guide.</p>
      <p id="found" role="status"></p><div id="matches"></div><button id="more">Show 10 more</button>${stamp(s,'catalogue')}`)
    let limit=10
    function search() {
      const tools=findTools(catalog,$('#query').value,$('#filter').value)
      $('#found').textContent=tools.length?`Showing ${Math.min(limit,tools.length)} of ${tools.length}`:'No matching tools. Try a shorter name or select All tools.'
      const kind={date:'Date changed',metadata:'Summary changed',added:'Added',removed:'Removed'}
      put('#matches',tools.slice(0,limit).map(t=>{
        const c=t.change
        const label=c?.kind==='removed'?esc(t.title):`<a href="/updates/#${encodeURIComponent(t.id)}">${esc(t.title)}</a>`
        return `<div class="pair"><b>${label}</b><span>${c?kind[c.kind]+' · ':''}${c?.kind==='date' && c.prior?esc(c.prior)+' → ':''}${esc((c?.kind==='removed'?c.prior:t.date)||'No date')}</span></div>`
      }).join(''))
      $('#more').hidden=limit>=tools.length
    }
    $('#query').oninput=$('#filter').onchange=()=>{limit=10;search()}
    $('#more').onclick=()=>{limit+=10;search()}
    search()
  }else put('#catalogue',gap)
  const tests=s.services
  put('#services',!tests?gap:`<h3>Did the examples work?</h3><details><summary>${tests.passed} of ${tests.total} live checks passed</summary>
    <p>Each timing is one test from the monitoring job. Your connection may have different results.</p>
    ${tests.tests.map(t=>`<div class="pair"><span>${esc(t.name)}</span><b>${t.ok?'Passed':'Failed'} · ${num(t.ms)} ms</b></div>`).join('')}</details>${stamp(s,'services')}`)
}

function timeline(days,through) {
  const measures={tools:'Tools listed',changes:'Listings changed',body:'Data check · transferred',decoded:'Data check · unpacked',radar:'Robot names listed',flags:'Tools with data flags',monitor:'Checks started · 7 days',watchdog:'Backup starts · 7 days',builds:'Builds started · 7 days'}
  put('#timeline',`<div class="controls"><label for="metric">Compare snapshots</label><select id="metric">${Object.entries(measures).map(([key,name])=>`<option value="${key}">${name}</option>`).join('')}</select></div><div id="trend"></div>`)
  on('#metric',()=>{
    const key=$('#metric').value
    const points=dailyWindow(days,through,key)
    const present=points.filter(p=>p.value!=null)
    const format=['body','decoded'].includes(key)?mb:num
    const text=p=>p.value==null?(p.captured?'Unavailable':'No capture'):format(p.value)
    const note=['monitor','watchdog','builds'].includes(key)?' Each count covers the preceding seven days. Neighbouring periods overlap.':''
    if(points.length===1){
      put('#trend',`<p class="answer"><b>${text(points[0])}</b> · ${through}<br>This is the first capture. The graph will grow with each day we save.${note}</p>`)
      return
    }
    const max=Math.max(1,...present.map(p=>p.value))
    put('#trend',`<p class="note">Up to 14 days ending on your selected date. Pick a bar to read the value. A striped column means a missing reading. A dot means zero.${note}</p>
      <div class="hist daily">${points.map((p,i)=>`<button type="button" class="${p.value==null?'unavailable':p.value===0?'zero':''}" aria-label="${p.day} · ${text(p)}" data-slot="${i}"><i style="height:${(p.value||0)*100/max}%"></i></button>`).join('')}</div>
      <div class="labels"><span>${points[0].day}</span><span>${through}</span></div>
      <p id="point" role="status"></p>`)
    function pick(i){
      const p=points[i]
      document.querySelectorAll('.daily button').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)))
      put('#point',`<b>${text(p)}</b> · ${p.captured?`<a href="?day=${p.day}#archive">Open ${p.day}</a>`:p.day}`)
    }
    $('.daily').onclick=e=>{
      const b=e.target.closest('button')
      if(b)pick(+b.dataset.slot)
    }
    pick(points.length-1)
  })
}


function archive(s,days,base,file) {
  const pins=days.filter(d=>d.day<=s.day).slice(-14)
  put('#records',`<div class="controls"><label for="rewind">Snapshot</label><select id="rewind"></select><a class="go" href="${file}" download>Save JSON ↓</a></div>
    <p>Captured ${time(s.checked)} · ${s.partial?'Some sources unavailable':'All sources responded'} · <a href="?day=${s.day}#archive">Link to this date</a></p>
    <div class="panel" id="timeline"></div>
    <h3>Two Christmas mysteries</h3><p><a href="?day=2026-12-25#network">Did three countries go quiet at once?</a><br><a href="?day=2026-12-25#checks">Who ran 6,851 page checks?</a></p>
    <h3>Where did it come from?</h3>
    ${Object.entries(names).map(([key,name])=>`<div class="pair"><a href="${allowed(s.sources[key].url)}">${name}</a><span>${esc(s.sources[key].status)} · ${time(s.sources[key].checked)}</span></div>`).join('')}
    <h3>${days.length===1?'Opening record':'Recent snapshots'}</h3>
    <p>Daily log of the tool count, listing changes and size of the data check. A dash means no measurement.</p>
    ${[...pins].reverse().map(d=>`<div class="pair"><a href="?day=${d.day}#changes">${d.day}</a><span>${num(d.tools)} tools · ${num(d.changes)} changes · ${mb(d.body)}</span></div>`).join('')}
    <p><a href="${base}history.json">Download the daily summaries</a> · <a href="./data/case.json">Christmas replay data</a></p>`)
  timeline(days,s.day)
  $('#rewind').innerHTML=$('#day').innerHTML
  $('#rewind').value=s.day
  $('#rewind').onchange=()=>changeDate($('#rewind').value)
}
const fetchJson=async url=>{
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),8000)
  try {
    const response=await fetch(url,{credentials:'omit',signal:controller.signal})
    if(!response.ok)throw Error('Snapshot unavailable')
    return await response.json()
  }finally{clearTimeout(timer)}
}
function changeDate(day) {
  if(parseDay(day))location.assign('?day='+day+(location.hash||'#detective'))
}
async function capture() {
  const requested=new URLSearchParams(location.search).get('day')
  const day=parseDay(requested)
  for(const base of ['/radarscope/data/observatory/','./data/']) {
    try {
      const history=await fetchJson(base+'history.json')
      const days=history.days.filter(d=>parseDay(d.day))
      const chosen=day && days.some(d=>d.day===day)?day:days.at(-1).day
      const file=base+'archive/'+chosen+'.json'
      const s=await fetchJson(file)
      if(s.version!==1 || s.day!==chosen || !s.sources)throw Error('Inconsistent snapshot')
      const notices=[]
      if(base==='./data/')notices.push('Daily archive unavailable. Showing the bundled opening capture.')
      if(requested && requested!==chosen)notices.push('That date is unavailable. Showing '+chosen+'.')
      if(s.partial)notices.push('Some sources were missing or retained. See the field log for times.')
      if(!requested && Date.now()-Date.parse(s.checked)>48*3600000)notices.push('The latest snapshot is more than two days old.')
      const select=$('#day')
      select.replaceChildren()
      for(const d of [...days].reverse())select.add(new Option(dayLabel(d.day),d.day))
      select.value=chosen
      select.disabled=false
      select.onchange=()=>changeDate(select.value)
      for(const [render,id] of [[runlog,'#runlog'],[delivery,'#weight'],[robots,'#bots'],[network,'#rhythm'],[changes,'#catalogue'],[archive,'#records']]) {
        try{render(s,days,base,file)}
        catch {put(id,gap);notices.push('One exhibit could not show this snapshot.')}
      }
      $('#notice').textContent=notices.join(' ')
      return
    }catch{}
  }
  $('#notice').textContent='Archive unavailable. The local experiments are still open.'
  $('#day').options[0].text='Unavailable'
  for(const id of ['#runlog','#weight','#bots','#rhythm','#catalogue','#records'])put(id,gap)
}
fetchJson('./data/case.json').then(study).catch(()=>put('#case',gap))
capture()
