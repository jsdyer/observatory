import assert from 'node:assert/strict'
import test from 'node:test'
import {caseArchive,releaseDay,validateHttpCase} from '../web/http-case-model.mjs'

const day='2032-01-13',release=Date.parse('2032-01-15T00:00:00Z')
const item={id:day+'-http-shapbot',day,family:'ShapBot',sampled:true,partial:false,requests:52000,
  missing:2100,redirects:5000,peak:2000,bins:[...Array(94).fill(500),null,5000],
  top:{tool:'salmonlines',requests:5100},gap:{unique:170,paired:50},
  reasons:['gap','burst','volume','missing','redirects','tool']}
const read=(patch={},now=release)=>caseArchive({version:1,cases:[{...item,...patch}]},now)

test('automatic cases are eligible only after a full extra UTC day',()=>{
  assert.equal(releaseDay(release),day)
  assert.throws(()=>read({},release-1))
  assert.deepEqual(read(),[item])
  assert.deepEqual(read({partial:true,bins:null,gap:{unique:100,paired:null}})[0].bins,null)
  assert.deepEqual(caseArchive({version:1,cases:[]},release),[])
  assert.throws(()=>caseArchive({version:1,cases:[item,item]},release))
  assert.throws(()=>caseArchive({version:1,cases:[item],extra:1},release))
  assert.throws(()=>validateHttpCase(item,day,'2032-01-14'))
  assert.throws(()=>read({day:'2026-12-29',id:'2026-12-29-http-shapbot'}))
})

test('case identities, links and reasons are constrained by the checked fields',()=>{
  assert.equal(read({family:'Common Crawl',id:day+'-http-common-crawl'})[0].family,'Common Crawl')
  assert.equal(read({peak:null,bins:null,top:null,missing:1000,redirects:null,gap:null,
    requests:1300,reasons:['missing']})[0].peak,null)
  for (const patch of [{id:'../../other'}, {family:'Other',id:day+'-http-other'}, {family:'Googlebot'},
    {href:'https://example.org'}, {partial:'false'}, {sampled:null}, {peak:1999}, {redirects:4999},
    {gap:null}, {reasons:['burst']}, {reasons:item.reasons.toReversed()}, {reasons:[]},
    {top:{tool:'site',requests:5100}}, {top:{tool:'a--b',requests:5100}},
    {top:{tool:'../path',requests:5100}}, {top:{tool:'example',requests:4999}},
    {gap:{unique:99,paired:0}}, {gap:{unique:2101,paired:0}}, {gap:{unique:170,paired:171}},
    {gap:{unique:170,paired:0,path:''}}]) assert.throws(()=>read(patch))
})

test('invalid partitions and suppressed counts cannot be recovered from the archive',()=>{
  for(const patch of [{bins:[1]}, {bins:Array(96).fill(1000)}, {bins:Array(96).fill(1)},
    {bins:[...Array(95).fill(null),51998]}, {requests:52000.5}, {missing:48000},
    {gap:{unique:120,paired:4}}, {gap:{unique:120,paired:114}}, {peak:51999},
    {missing:46999}, {top:{tool:'example',requests:51999}}]) assert.throws(()=>read(patch))
})
