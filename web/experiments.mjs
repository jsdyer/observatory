import {dailyWindow,parseDay} from './model.mjs'

export const questions=[
  {title:'Airport sitemap', prompt:'Which airports did it reach?',
   groups:{listed:'In the sitemap',unlisted:'Directory only'},
   hint:'All listed airports had directory links. Only open airports with an IATA or ICAO code qualified for this sitemap. Even a day with only unlisted airports cannot establish how the robot found them.'},
  {title:'Discovery routes', prompt:'Which route stays busy?',
   groups:{links:'Links only',map:'Sitemap only',both:'Both routes'},
   hint:'Compare cards linked from a page with cards in a sitemap. A crawler can also keep an old address, guess one or follow a link from another site.'},
  {title:'Link order', prompt:'Does it follow the list backwards too?',
   groups:{forward:'Forward list',reverse:'Reverse list'},
   hint:'The second list reverses the first. Select a day for the share of card pairs seen in list order. First requests in the same minute are tied and left out. A score needs at least 10 cards and 10 comparable pairs.'},
  {title:'Revisits', prompt:'Do fresh editions draw return visits?',
   groups:{changing:'Weekly edition',stable:'Fixed edition'},
   hint:'Pick two dates with different card editions. If the weekly cards get more requests, that still leaves open whether the crawler detected a change.'},
  {title:'File type', prompt:'Did it come back for the data?',
   groups:{html:'HTML pages',json:'JSON files'},
   hint:'The same lessons appear as web pages and as structured data. A robot can request a file without processing its contents.'},
  {title:'Robots.txt', prompt:'Do requests persist beyond the sign?',
   groups:{allowed:'Allowed',excluded:'Excluded'},
   hint:'Robots.txt asks crawlers to skip the excluded cards. Old rules may still be cached. A request under a name cannot establish that the operator saw or ignored a rule.'}
]
const size=(data,key)=>data.airport[key]??data.cards
const count=n=>Number.isSafeInteger(n)&&n>=0
export function archive(input){
  if(input.version!==1 || !parseDay(input.airport.date) || !Array.isArray(input.days) ||
     ![input.airport.listed,input.airport.unlisted,input.cards].every(n=>count(n)&&n>0))throw Error('Unknown study format')
  for(const d of input.days){
    if(!parseDay(d.day) || d.edition!==null && !parseDay(d.edition) || !Array.isArray(d.bots))throw Error('Invalid study day')
    for(const b of d.bots){
      if(!b.family || typeof b.family!=='string')throw Error('Invalid name')
      for(const [k,g] of Object.entries(b.groups)){
        if(!count(g.distinct) || !count(g.requests) || g.distinct>size(input,k) ||
           g.order!=null && (!count(g.order)||g.order>100)) throw Error('Invalid group')
      }
    }
  }
  return {...input,days:[...input.days].sort((a,b)=>a.day.localeCompare(b.day))}
}

export function series(data,question,family,end){
  const byDay=new Map(data.days.map(d=>[d.day,d]))
  return dailyWindow(data.days,end,'day').map(({day})=>{
    const packet=byDay.get(day)
    const active=packet && (question===questions[0] || packet.edition)
    const bot=active && packet.bots.find(b=>b.family===family)
    const values=Object.entries(question.groups).map(([key,name])=>{
      const group=bot?.groups?.[key]
      const total=size(data,key)
      return group?{name,total,...group,share:100*group.distinct/total}:{name,share:null}
    })
    return {day,packet,active:!!active,values}
  })
}

export function summary(points,question){
  const measured=points.filter(p=>p.values.some(g=>g.share!==null))
  if(!measured.length) return 'No public readings in this window. Try another study, name or date.'
  const both=measured.filter(p=>p.values.every(g=>g.share!==null))
  let note='Days with a reading · '+measured.length+' of '+points.length+'.'
  if(!both.length) return note+' No day has all groups available for comparison.'
  if(question===questions[0]){
    const only=both.filter(({values:[listed,other]})=>listed.share===0 && other.share>0)
    return note+' Days with requests outside the sitemap and none observed inside it · '+only.length+' of '+both.length+' with both counts.'
  }
  return note+' Days with every group measured · '+both.length+'.'
}

const num=n=>n.toLocaleString('en-CA')
const pct=n=>n>0&&n<.1?'<0.1%':n.toFixed(1)+'%'
function el(tag,text){
  const node=document.createElement(tag)
  if(text!=null)node.textContent=text
  return node
}
function label(g){
  return g.name+' · '+(g.share===null?'No public count':pct(g.share)+' · '+num(g.distinct)+' of '+num(g.total)+' · '+num(g.requests)+' requests')
}

export function mountExperiments(){
  const $=key=>document.getElementById('study-'+key)
  const select=$('question'), family=$('name'), date=$('end'), bars=$('bars'), panel=$('focus')
  const retry=$('retry')
  let data, loading=false
  for(const q of questions)select.add(new Option(q.title))
  function showDay(point,index){
    Array.from(bars.children).forEach((b,i)=>b.setAttribute('aria-pressed',i===index))
    const {day,packet,active,values}=point
    const heading=[day+' UTC']
    if(packet?.partial)heading.push('Partial day')
    if(packet?.sampled)heading.push('Sampled')
    if(select.selectedIndex && packet?.edition)heading.push('Edition '+packet.edition)
    panel.replaceChildren(el('b',heading.join(' · ')))
    if(!active){
      panel.append(el('p',packet?'No card coverage this day.':'No study day in the archive.'))
      return
    }
    if(values.every(g=>g.share===null)){
      panel.append(el('p','No public observations for this name and experiment on this day.'))
      return
    }
    for(const g of values){
      let text=label(g)
      if(select.selectedIndex===2 && g.share!==null)text+=' · '+(g.order==null?'Order unavailable':g.order+'% in list order')
      panel.append(el('div',text))
    }
  }

  function plot(){
    const q=questions[select.selectedIndex]
    $('prompt').textContent=q.prompt
    $('hint').textContent=q.hint
    const keys=Object.entries(q.groups)
    $('key').replaceChildren(...keys.map(([key,name])=>el('span',name+(data?' · '+num(size(data,key)):''))))
    if(data && !select.selectedIndex)$('hint').prepend('Airport lists from '+data.airport.date+'. ')
    $('plot').hidden=true
    panel.replaceChildren()
    if(!data){
      $('summary').textContent=loading?'Looking for released study days…':'The study is unavailable. You can still explore the six questions.'
      return
    }
    if(!data.days.length || !family.value){
      $('summary').textContent='Waiting for the first public readings. Try another question or visit the study cards below.'
      return
    }
    const points=series(data,q,family.value,date.value)
    $('summary').textContent=summary(points,q)
    if(!points.some(p=>p.values.some(g=>g.share!==null)))return
    $('plot').hidden=false
    bars.replaceChildren(...points.map((point,i)=>{
      const b=el('button')
      b.type='button'
      b.title=point.day+' UTC · '+point.values.map(label).join(' · ')
      b.setAttribute('aria-label',b.title)
      for(const g of point.values){
        const bar=el('span')
        bar.setAttribute('aria-hidden','true')
        if(g.share===null)bar.className='absent'
        else if(!g.share)bar.className='zero'
        else bar.style.height=g.share+'%'
        b.append(bar)
      }
      b.onclick=()=>showDay(point,i)
      b.onkeydown=e=>{
        if(e.key!=='ArrowLeft' && e.key!=='ArrowRight')return
        e.preventDefault()
        const next=bars.children[i+(e.key==='ArrowLeft'?-1:1)]
        if(next){next.focus();next.click()}
      }
      return b
    }))
    $('dates').replaceChildren(...[...new Set([points[0].day,points.at(-1).day])].map(d=>el('span',d)))
    showDay(points.at(-1),points.length-1)
  }

  async function load(){
    retry.hidden=true
    loading=true
    plot()
    try{
      const response=await fetch('/robotwatch/data/studies.json',{credentials:'omit',referrerPolicy:'no-referrer'})
      if(!response.ok)throw Error()
      data=archive(await response.json())
      const names=[...new Set(data.days.flatMap(d=>d.bots.map(b=>b.family)))].sort()
      const days=[...data.days].reverse()
      date.replaceChildren(...days.map(d=>new Option(d.day,d.day)))
      family.replaceChildren(...names.map(name=>new Option(name,name)))
      // Prefer a name visible in the latest airport results without hardcoding a crawler.
      const latest=days.flatMap(d=>d.bots).find(b=>b.groups.listed||b.groups.unlisted)
      if(latest)family.value=latest.family
      for(const control of [date,family])control.parentElement.hidden=!names.length
    }catch{
      retry.hidden=false
    }
    loading=false
    plot()
  }
  retry.onclick=load
  select.onchange=family.onchange=date.onchange=plot
  load()
}
