export const trails = [
  ['/lakeprofiles/stocking', './10515e06e56ed009/'],
  ['/planetpapers/records', 'planets/11-com-b/']
]
export function trace(index, slash) {
  const [stem,rel] = trails[index]
  const base = stem + (slash ? '/' : '')
  const resolve = s => new URL(rel, 'https://coolcode.ca' + s).pathname
  return {base,rel,result:resolve(base),target:resolve(stem + '/'),folder:stem.split('/').at(-1)}
}
export function replay(runs, weight=1) {
  const sum = key => runs.filter(r=>r[key]).length * weight
  return {before:sum('observedFull'), after:sum('replayFull')}
}
export function receipt(opens, rows, entries) {
  const total = opens * (rows + entries)
  return {total, data:opens*rows, index:opens*entries, share:total/1000}
}
export function volumes({body,decoded}, n) {
  return {over:body*n, unpacked:decoded*n, reduction:decoded>0 ? 100*(1-body/decoded) : null}
}
export function compareHours(countries) {
  const byTime = new Map()
  for (const {country,hours} of countries) for (const {at,traffic,ipv6} of hours) {
    if(!byTime.has(at)) byTime.set(at, {at})
    byTime.get(at)[country]={traffic,ipv6}
  }
  return [...byTime.values()].sort((a,b)=>a.at.localeCompare(b.at))
}
export function findTools(catalogue, search, kind) {
  const changes = new Map(catalogue.changes.map(c=>[c.id,c]))
  const items = [...catalogue.items,...catalogue.changes.filter(c=>c.kind==='removed')]
  return items.map(item=>({...item,change:changes.get(item.id)}))
    .filter(item => (kind==='all'||(kind==='changed' && item.change)||item.change?.kind===kind)
      && (item.title+' '+item.id).toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a,b)=>a.title.localeCompare(b.title,'en-CA'))
}
export function parseDay(day) {
  return typeof day==='string' && /^\d{4}-\d\d-\d\d$/.test(day) && Number.isFinite(Date.parse(day))
    && new Date(day).toISOString().slice(0,10)===day ? day : null
}

export function dailyWindow(days, through, key, length=14) {
  const byDay=new Map(days.map(d=>[d.day,d]))
  if(!parseDay(through)||!Number.isInteger(length)||length<1||length>90)throw Error('Invalid date window')
  const points=[]
  const end=Date.parse(through)
  for(let n=length-1;n>=0;n--){
    const day=new Date(end-n*86400000).toISOString().slice(0,10)
    if(!days.length || day<days[0].day)continue
    const snapshot=byDay.get(day)
    const value=snapshot?.[key]
    points.push({day, captured:!!snapshot, value:Number.isFinite(value)?value:null})
  }
  return points
}
