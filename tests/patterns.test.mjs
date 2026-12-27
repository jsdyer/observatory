import test from 'node:test'
import assert from 'node:assert/strict'
import {archive,band,families,example,timeline} from '../web/pattern-model.mjs'

const mid=Date.parse('2026-12-27T00:00:00Z'), DAY=86400000
const packet=(days=[],cases=[])=>({version:1,days,cases})
const dated=(day,signals=[])=>({day,sampled:false,partial:false,signals})
const gap={kind:'boundary',family:'Applebot',other:null,tool:'lakeprofiles',volume:500,metric:80}
const map={kind:'sitemap',family:'Amazonbot',other:null,tool:'gamblingregulatorwatch',volume:170,metric:90}
const rhythm={kind:'rhythm',family:'Bingbot',other:null,tool:null,volume:20,metric:60}
const split={kind:'split',family:'Common Crawl',other:'Googlebot',tool:'lightkeeper',volume:150,metric:50}

test('each case waits a full day beyond its final UTC date and can only use a reviewed destination',()=>{
  const first={day:'2026-12-25',id:'2026-12-25-shapbot',href:'https://example.org',private:true}
  const later=['perplexitybot','riverbot','planet-papers','meta-webindexer','seranking','baiduspider','seranking-errors','mj12bot','ahrefsbot','keenable-redirects'].map(name=>({day:'2026-12-26',id:'2026-12-26-'+name}))
  assert.throws(()=>archive(packet([],[first]),mid-1))
  const [item]=archive(packet([],[first]),mid).cases
  assert.equal(item.href,'/robotwatch/cases/'+first.id+'/')
  assert.ok(!Object.hasOwn(item,'private'))
  assert.throws(()=>archive(packet([],later),mid+DAY-1))
  const {cases}=archive(packet([],[first,...later]),mid+DAY)
  assert.equal(cases.length,11)
  for(const entry of later){
    assert.throws(()=>archive(packet([],[entry]),mid+DAY-1))
    assert.ok(cases.some(c=>c.href==='/robotwatch/cases/'+entry.id+'/'))
  }
  for(const invalid of [[first,first],[{...first,id:'../../secret'}],[{...first,day:'2026-12-26'}],[{...later[0],day:'2026-12-25'}]]) {
    assert.throws(()=>archive(packet([],invalid),mid+DAY))
  }
})

test('sitewide detections keep their own units and name restrictions',()=>{
  const steady={kind:'continuous',family:'meta-webindexer',other:null,tool:null,volume:990,metric:1000}
  const gaps={kind:'pauses',family:'SERankingBacklinksBot',other:null,tool:null,volume:115,metric:120}
  const files={kind:'render',family:'Baiduspider',other:'Baiduspider-render',tool:null,volume:40,metric:60}
  const validate=signals=>archive(packet([dated('2026-12-26',signals)]),mid+DAY).days
  const rows=validate([steady,gaps,files])
  assert.deepEqual(timeline(rows,'2026-12-26','render',files.other)[0].signals[0].dates,['2026-12-26'])
  validate([{...steady,family:'SemrushBot',volume:720,metric:720},{...gaps,metric:45,volume:50},{...files,metric:100}])
  for(const invalid of [
    {...steady,metric:1441},{...steady,volume:1001},{...steady,volume:989},{...steady,volume:719,metric:720},
    {...steady,family:'Example'},{...steady,tool:'planetpapers'},{...steady,other:'Bingbot'},
    {...gaps,metric:121},{...gaps,volume:114},{...gaps,volume:44,metric:47},{...gaps,metric:115.5},
    {...files,metric:61},{...files,volume:39},{...files,metric:50},{...files,other:files.family},
    {...files,family:files.other,other:files.family},{...files,tool:'lakeprofiles'},
    {...split,other:gaps.family},{...rhythm,family:steady.family}
  ])assert.throws(()=>validate([invalid]))
})

test('release guard covers dates with no flags, mandatory keys, duplicate checks and bounds',()=>{
  const row=dated('2026-12-25',[gap,map,rhythm,split])
  assert.deepEqual(archive(packet(),mid),{days:[],cases:[]})
  assert.deepEqual(archive(packet([row]),mid).days,[row])
  assert.throws(()=>archive(packet([dated(row.day)]),mid-1))
  for(const r of [dated('2026-12-24'),dated('2026-12-32'),{...row,sampled:1},{...row,packed:'x'},
    dated(row.day,[gap,gap]),dated(row.day,[{...rhythm,volume:9}]),dated(row.day,[{...map,tool:'importtrail'}]),
    dated(row.day,[{...map,volume:1}]),dated(row.day,[{...split,metric:52}]),dated(row.day,[{...split,other:split.family}]),
    dated(row.day,[{...split,volume:99}]),dated(row.day,[{...rhythm,tool:'lakeprofiles'}]),
    dated(row.day,[{...gap,metric:60}]),dated(row.day,[{...gap,family:'not approved'}])]){
    assert.throws(()=>archive(packet([r]),mid))
  }
  assert.throws(()=>archive(packet([row,row]),mid))
})

test('repeat matches preserve tool, direction, date gaps and either member of the pair',()=>{
  const dates=archive(packet([
    dated('2026-12-28',[split,{...split,tool:'planetpapers'},gap]),
    dated('2026-12-25',[split,{...split,other:split.family,family:split.other},map]),
    dated('2026-12-27')
  ]),mid+3*DAY).days
  const rows=timeline(dates,'2026-12-28','split','Googlebot')
  assert.equal(rows.length,4)
  assert.equal(rows[1].row,undefined)
  assert.ok(rows[2].row && rows[2].signals.length===0)
  assert.deepEqual(rows[0].signals[0].dates,['2026-12-25','2026-12-28'])
  assert.deepEqual(rows[0].signals[1].dates,['2026-12-25'])
  assert.deepEqual(rows[3].signals[1].dates,['2026-12-28'])
  assert.deepEqual(families(dates,'split'),['Common Crawl','Googlebot'])
  assert.equal(timeline(dates,'2026-12-25')[0].signals[0].dates.length,1)
  assert.equal(band(90),'90 to under 100 percentage points')
  assert.equal(band(100),'100 percentage points')
})

test('two-week window stays bounded across long gaps and examples never enter the archive',()=>{
  const sample=example()
  assert.equal(new Set(sample.flatMap(d=>d.signals.map(s=>s.kind))).size,11)
  assert.throws(()=>archive(packet(sample),mid))
  assert.equal(timeline(sample,sample.at(-1).day).length,14)
  assert.equal(timeline([dated('2026-12-25'),dated('2027-01-20')],'2027-01-20')[0].day,'2027-01-07')
})

test('error pauses, grouped bursts, sitemap passes and redirect pairs keep distinct units and names',()=>{
  const valid=[
    {...rhythm,kind:'backoff',family:'SERankingBacklinksBot',volume:20,metric:900},
    {...rhythm,kind:'batches',family:'MJ12bot',volume:120,metric:3},
    {...rhythm,kind:'cutoff',family:'AhrefsBot',volume:40,metric:2},
    {...rhythm,kind:'redirect',family:'KeenableBot',volume:50,metric:80}
  ]
  const validate=(signals,day='2026-12-27')=>archive(packet([dated(day,signals)]),mid+2*DAY).days
  assert.deepEqual(validate(valid)[0].signals,valid)
  const [error,bursts,passes,redirect]=valid
  validate([{...error,metric:21600},{...redirect,metric:100},{...passes,family:'Baiduspider-render'}])
  for(const hit of valid){
    assert.throws(()=>validate([hit],'2026-12-26'))
    assert.throws(()=>validate([hit,hit]))
    for(const patch of [{volume:hit.volume-1},{metric:hit.metric-1},{metric:hit.metric+0.5},
      {tool:'lakeprofiles'},{other:'Googlebot'},{family:'SofyaBot'},{volume:100.5}]){
      assert.throws(()=>validate([{...hit,...patch}]))
    }
  }
  for(const bad of [{...error,metric:21601},{...bursts,metric:4},{...passes,metric:3},
    {...redirect,metric:95},{...redirect,metric:110},{...rhythm,family:'MJ12bot'},
    {...rhythm,kind:'continuous',family:'AhrefsBot',metric:1200,volume:1200}])assert.throws(()=>validate([bad]))
  const rows=timeline([...validate([],'2026-12-25'),...validate([],'2026-12-26'),...validate(valid)],'2026-12-27','batches')
  assert.equal(rows.filter(r=>r.row).length,1)
  assert.deepEqual(rows.map(r=>r.beforeStart),[true,true,false])
  assert.equal(rows.at(-1).signals[0].family,'MJ12bot')
  assert.equal(timeline(example(),'2000-01-14','backoff').filter(r=>r.beforeStart).length,0)
})
