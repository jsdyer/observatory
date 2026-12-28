// Robot Watch owns publication. Only these reviewed IDs at their original UTC
// dates can yield links. No case evidence or paths come from query parameters.
const files = new Map([
  ['2026-12-25-shapbot', ['2026-12-25','ShapBot','Compare a crawl with a sitemap','sitemap']],
  ['2026-12-26-perplexitybot', ['2026-12-26','PerplexityBot','Follow the links between lakes','boundary']],
  ['2026-12-26-riverbot', ['2026-12-26','RiverBot','Replay the spacing between waves','rhythm']],
  ['2026-12-26-planet-papers', ['2026-12-26','Planet Papers','Compare two names on the same tool','split']],
  ['2026-12-26-meta-webindexer', ['2026-12-26','meta-webindexer','Compare busy and quiet minutes with SemrushBot','continuous']],
  ['2026-12-26-seranking', ['2026-12-26','SERankingBacklinksBot','Zoom in on the gaps between requests','pauses']],
  ['2026-12-26-baiduspider', ['2026-12-26','Baiduspider','Compare page requests with JSON and scripts','render']],
  ['2026-12-26-seranking-errors', ['2026-12-26','SERankingBacklinksBot','Where do requests resume after an error?','backoff']],
  ['2026-12-26-mj12bot', ['2026-12-26','MJ12bot','Do bursts of requests come in fixed sizes?','batches']],
  ['2026-12-26-ahrefsbot', ['2026-12-26','AhrefsBot','Which sitemaps appear in the final second of each pass?','cutoff']],
  ['2026-12-26-keenable-redirects', ['2026-12-26','KeenableBot','How often does a redirect lead to another request?','redirect']],
  ['2026-12-28-airport-gap', ['2026-12-28','SE Ranking & MirendilBot','Which airports appeared outside the sitemap?','outside']],
  ['2026-12-27-ix-ledger', ['2026-12-27','GPTBot','How much of one crawler’s traffic went to IX Ledger?','focus']],
  ['2026-12-28-sitemap-clock', ['2026-12-28','SeltzSitemapFetcher & AhrefsBot','Compare the start times of two sitemap crawls','clock']],
  ['2026-12-27-browser-tasks', ['2026-12-27','CoolCode checks','How many requests come from testing the site?','self']]
])
const watchStart='2026-12-28'
const studyStart='2026-12-27'
export const patterns = {
  boundary: {
    title:'Province boundary',
    rule:'At Lake Profiles, the same name reaches at least 80% of the Manitoba stocking records and at most 5% of Ontario’s. Manitoba comes first in the directory. Links to related records can also keep a visitor in one province.'
  },
  sitemap: {
    title:'Sitemap match',
    rule:'A name reaches at least 90% of records in the sitemap and at most 5% outside it. Both groups have public directory links, so the overlap cannot tell us which links the crawler followed.'
  },
  rhythm: {
    title:'Regular rules checks',
    rule:'Count distinct minutes with GET or HEAD requests for robots.txt. At least ten minutes must appear, the median gap must be at least five minutes, and two thirds of gaps must fall within 10% of that median or two minutes, whichever gives more room.'
  },
  split: {
    title:'Different routes',
    rule:'In the same 15-minute UTC block, two names each make at least 50 successful requests to tool homepages and records. One sends at least 90% to the homepage. The other sends at most 60% there and reaches at least ten different record pages. We show the busiest qualifying block per pair and tool that day.'
  },
  continuous: {
    title:'Near-continuous activity',
    rule:'A name appears in at least 720 minutes and at least 99% of the minutes observed over the preceding 24 hours. A minute with one request counts as much as a minute with hundreds.'
  },
  pauses: {
    title:'Paired pauses',
    rule:'In the preceding 24 hours two gaps last 45 to 120 minutes each and differ by five minutes or less. At least 30 active minutes must appear before, between and after the gaps. The second gap ends on the selected UTC date. Sampling can hide requests during a gap.'
  },
  render: {
    title:'Pages and files',
    rule:'Baiduspider and Baiduspider-render each make at least 20 requests that UTC day. At least 80% of the first name’s requests target pages and at least 80% of the second’s target JSON or scripts. All response codes count. Requesting a script cannot tell us whether it ran.'
  },
  backoff: {
    title:'Pause after an error', from:studyStart,partialStart:true,
    rule:'A name makes at least 20 requests in the 15 minutes ending with a 4xx or 5xx response. Its next request appears 15 minutes to six hours later. We show the longest qualifying pause ending that UTC day. Silence does not prove the error caused it.'
  },
  batches: {
    title:'Similar bursts', from:studyStart,partialStart:true,
    rule:'Look for at least three completed bursts of 40 or more requests. More than two minutes of silence separates bursts. The largest has at most 10% more requests than the smallest. We keep the group with the most bursts, then the most requests.'
  },
  cutoff: {
    title:'Same stopping point', from:studyStart,partialStart:true,
    rule:'At least two passes include the same child sitemap in their final second. We cannot order requests within that second. Each starts with a successful GET of the sitemap index, reaches at least 20 distinct child sitemaps with successful GETs and closes after more than two minutes without a sitemap request.'
  },
  redirect: {
    title:'Redirect pairs', from:studyStart,partialStart:true,
    rule:'At least 50 GET requests for tool paths without a trailing slash receive a 301, 302, 303, 307 or 308. At least 80% pair with a 200 GET for that path plus a slash under the same name in the same second or the next two. We pair observations one to one before sample weighting. Timing alone cannot identify the client.'
  },
  outside: {
    title:'Outside the sitemap', from:watchStart,
    rule:'The same name reaches at least 100 distinct records outside a directory’s sitemap and none inside it on a UTC day. We compare successful GETs with the fixed December 25 lists for Flight Weather, Gambling Regulator Watch and Lake Profiles. Missing requests can create a gap.'
  },
  focus: {
    title:'One-tool concentration', from:watchStart, partialStart:true,
    rule:'One tool receives at least 1,000 HTTP requests and at least 80% of all requests under one reported name that UTC day. This includes requests for files. Different searches can share a path.'
  },
  clock: {
    title:'Sitemap clock', from:watchStart,
    rule:'At least three consecutive sitemap passes start at regular intervals during a UTC day. Gaps between starts must be within a minute of the same interval, from 5 to 720 minutes. Each pass starts at the root sitemap, reaches at least 20 distinct child sitemaps and closes after over two quiet minutes.'
  },
  self: {
    title:'Browser task share', from:watchStart, partialStart:true,
    rule:'Browser tasks account for at least 10,000 requests and at least 40% of all requests labelled as CoolCode checks on the same UTC day. One test can fetch many files. These counts measure requests, and the labels can be copied.'
  }
}
export const tools = {
  lakeprofiles:'Lake Profiles', flightweather:'Flight Weather',
  gamblingregulatorwatch:'Gambling Regulator Watch', planetpapers:'Planet Papers',
  importtrail:'Import Trail', lightkeeper:'Lightkeeper'
}
export function toolLabel(s) {
  if(s.tool===null)return s.kind==='rhythm'?'robots.txt':'Sitewide'
  return s.tool==='ix-ledger'?'IX Ledger':Object.hasOwn(tools,s.tool)?tools[s.tool]:s.tool
}
export const populations = {flightweather:[489,2880], gamblingregulatorwatch:[186,4217], lakeprofiles:[2527,192]}
const known = new Set([
  'Amazonbot','Amzn-SearchBot','Applebot','Bingbot','Bytespider','Claude-SearchBot','ClaudeBot',
  'Common Crawl','DuckDuckGo','GPTBot','Googlebot','Internet Archive','KeenableBot','MirendilBot',
  'OAI-SearchBot','PerplexityBot','RiverBot','SemrushBot','ShapBot'
])
const rhythmNames = new Set([...known,'meta-webindexer','SERankingBacklinksBot','Baiduspider','Baiduspider-render'])
const studyNames = new Set([...rhythmNames,'MJ12bot','AhrefsBot'])
const watchKinds=new Set(['outside','focus','clock','self'])
const watchNames = new Set([...studyNames,'SeltzSitemapFetcher'])
const DAY=86400000
const dayOf = time=>new Date(time).toISOString().slice(0,10)
const integer = (value,min,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(value)&&value>=min&&value<=max

function need(condition) {
  if (!condition) throw Error('Invalid public pattern archive')
}
function fields(obj,fields) {
  need(obj && typeof obj==='object' && !Array.isArray(obj) && Object.keys(obj).length===fields.length && fields.every(key=>Object.hasOwn(obj,key)))
}
function released(day,last) {
  need(typeof day==='string' && /^\d{4}-\d\d-\d\d$/.test(day) && Number.isFinite(Date.parse(day)) &&
    dayOf(Date.parse(day))===day && day>='2026-12-25' && day<=last)
}
const key = s=>[s.kind,s.family,s.other,s.tool].join('|')

function checkSignal(signal,day) {
  fields(signal,['kind','family','other','tool','volume','metric'])
  const {kind,family,other,tool,volume,metric}=signal
  need(typeof kind==='string' && Object.hasOwn(patterns,kind))
  if(watchKinds.has(kind)) {
    need(day>=watchStart && other===null)
    if(kind==='outside'){
      need(watchNames.has(family) && typeof tool==='string' && Object.hasOwn(populations,tool))
      const outside=populations[tool][1]
      need(integer(volume,100,outside) && metric===10*Math.floor(10*volume/outside))
    } else if(kind==='focus'){
      need(known.has(family) && typeof tool==='string' && /^[a-z0-9][a-z0-9-]{0,79}$/.test(tool))
      need(integer(volume,1000) && [80,90,100].includes(metric))
    } else if(kind==='clock')need(watchNames.has(family) && tool===null && integer(volume,3) && integer(metric,5,720))
    else need(kind==='self' && family==='CoolCode checks' && tool===null && integer(volume,10000) &&
      integer(metric,40,100) && metric%10===0)
    return
  }
  if(patterns[kind].from) {
    need(day>=patterns[kind].from && tool===null && other===null && studyNames.has(family))
    if(kind==='backoff')need(integer(volume,20) && integer(metric,900,21600))
    else if(kind==='batches')need(integer(metric,3) && integer(volume,40*metric))
    else if(kind==='cutoff')need(integer(metric,2) && integer(volume,20*metric))
    else need(kind==='redirect' && integer(volume,50) && [80,90,100].includes(metric))
    return
  }
  if(kind==='continuous'||kind==='pauses') {
    need(tool===null && other===null && rhythmNames.has(family))
    if(kind==='continuous') need(integer(metric,720,1440) && integer(volume,720,metric) && volume*100>=metric*99)
    else need(integer(volume,45,120) && integer(metric,45,120) && Math.abs(volume-metric)<=5)
    return
  }
  if(kind==='render') {
    need(tool===null && family==='Baiduspider' && other==='Baiduspider-render')
    need(integer(volume,40) && integer(metric,60,100) && metric%10===0)
    return
  }
  need(known.has(family))
  need(kind==='split'?known.has(other) && family!==other:other===null)
  if(kind==='rhythm') {
    need(tool===null && integer(volume,10,1440) && integer(metric,5,1439))
    return
  }
  need(typeof tool==='string' && Object.hasOwn(tools,tool))
  const min={split:30,boundary:70,sitemap:80}[kind]
  need(integer(metric,min,100) && metric%10===0)
  if(kind==='boundary') need(tool==='lakeprofiles' && integer(volume,Math.ceil(594*.8),594+Math.floor(2125*.05)))
  if(kind==='sitemap') {
    need(Object.hasOwn(populations,tool))
    const [listed,outside]=populations[tool]
    need(integer(volume,Math.ceil(listed*.9),listed+Math.floor(outside*.05)))
  }
  if(kind==='split') need(integer(volume,100))
}

export function archive(packet,now=Date.now()) {
  fields(packet,['version','days','cases'])
  need(packet.version===1 && Array.isArray(packet.days) && Array.isArray(packet.cases))
  const last=dayOf(now-2*DAY), dates=new Set(), ids=new Set()
  for(const row of packet.days) {
    fields(row,['day','sampled','partial','signals'])
    released(row.day,last)
    need(!dates.has(row.day) && typeof row.sampled==='boolean' && typeof row.partial==='boolean' && Array.isArray(row.signals))
    dates.add(row.day)
    const keys=new Set()
    for(const sig of row.signals) {
      checkSignal(sig,row.day)
      need(!keys.has(key(sig)))
      keys.add(key(sig))
    }
  }
  const cases=packet.cases.map(item=>{
    need(item && files.has(item.id) && !ids.has(item.id))
    const [day,title,label,kind]=files.get(item.id)
    need(item.day===day)
    released(day,last)
    ids.add(item.id)
    return {day,title,label,kind,href:'/robotwatch/cases/'+item.id+'/'}
  })
  return {days:[...packet.days].sort((a,b)=>a.day.localeCompare(b.day)),cases:cases.sort((a,b)=>b.day.localeCompare(a.day))}
}

// Compare the same label(s), tool and detector. Different volumes have different
// units. Matches count once per date, never by adding request totals.
export function timeline(days,end,kind='',family='') {
  const byDate=new Map(days.map(row=>[row.day,row]))
  if(!byDate.has(end))return []
  const rows=[], occurrences=new Map()
  for(let i=13;i>=0;i--) {
    const day=dayOf(Date.parse(end)-DAY*i)
    if(day<days[0].day)continue
    // The original replays predate automated checks. Never count earlier
    // releases as clean results. The fictional calendar is separate.
    const from=patterns[kind]?.from
    const beforeStart=!!from && day>='2026-12-25' && day<from
    const row=beforeStart?undefined:byDate.get(day)
    const signals=(row?.signals??[]).filter(s=>(!kind||kind===s.kind)&&(!family||family===s.family||family===s.other))
    for(const s of signals) {
      const id=key(s)
      if(!occurrences.has(id))occurrences.set(id,[])
      occurrences.get(id).push(day)
    }
    rows.push({day,row,signals,beforeStart})
  }
  return rows.map(({day,row,signals,beforeStart})=>({day,row,beforeStart,signals:signals.map(s=>({...s,dates:occurrences.get(key(s))}))}))
}

export function families(days,kind) {
  const names=new Set()
  for(const {signals} of days) for(const s of signals) if(!kind||kind===s.kind){
    names.add(s.family)
    if(s.other)names.add(s.other)
  }
  return [...names].sort((a,b)=>a.localeCompare(b))
}

export function band(metric) {
  return metric===100?'100 percentage points':metric+' to under '+(metric+10)+' percentage points'
}

// An opt-in, local rehearsal uses invented names and dates. Never mix it
// with a public result, a case link or an archive validation path.
export function example() {
  const days=[]
  for(let i=0;i<14;i++) {
    if(i===4)continue
    const signals=[]
    function add(kind,family,tool,volume,metric,other=null){
      signals.push({kind,family,tool,volume,metric,other})
    }
    if(i%3===1)add('rhythm','Wren',null,24+i,40-i)
    if(i===0||i===7||i===12)add('boundary','Loon','lakeprofiles',510+i,80)
    if(i%5===0)add('sitemap','Kite','flightweather',465+i,90)
    if(i%4===1)add('split','Wren','planetpapers',640+i*10,50,'Kite')
    if(i%4===2)add('continuous','Swift',null,1440-i,1440)
    if(i%5===2)add('pauses','Pipit',null,54+i,57+i)
    if(i%6===2)add('render','Finch',null,320+i*12,70,'Finch-render')
    if(i%6===1)add('backoff','Robin',null,45+i,1460+10*i)
    if(i%5===1)add('batches','Skylark',null,300+3*i,4)
    if(i%4===2)add('cutoff','Heron',null,130+i,2)
    if(i%3===0)add('outside','Osprey','flightweather',260+i,0)
    if(i%4===1)add('focus','Merlin','planetpapers',1400+i,90)
    if(i%5===1)add('clock','Kestrel',null,4+i,60)
    if(i%6===2)add('self','Example checks',null,15200+i,50)
    if(i%3===0)add('redirect','Owl',null,80+i,90)
    days.push({day:'2000-01-'+String(i+1).padStart(2,'0'),sampled:i===9,partial:i===0,signals})
  }
  return days
}
