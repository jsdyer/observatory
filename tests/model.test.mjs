import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {dailyWindow,trace,receipt,replay,volumes,parseDay,findTools,compareHours} from '../web/model.mjs'
const fixture = file=>JSON.parse(readFileSync(new URL('../web/data/'+file+'.json',import.meta.url)))
const snapshot=fixture('latest')

test('The two trails restore the correct folder without making requests',()=>{
  assert.equal(trace(0,false).result,'/lakeprofiles/10515e06e56ed009/')
  assert.equal(trace(0,true).result,'/lakeprofiles/stocking/10515e06e56ed009/')
  assert.equal(trace(1,false).result,'/planetpapers/planets/11-com-b/')
  assert.equal(trace(1,true).result,'/planetpapers/records/planets/11-com-b/')
})
test('Every replay result is derived from the saved reports',()=>{
  const {runs}=fixture('case')
  assert.equal(new Set(runs.map(r=>r.run)).size,19)
  assert.deepEqual(replay(runs),{before:17,after:4})
  assert.deepEqual(replay(runs,527),{before:8959,after:2108})
  assert.deepEqual(replay(runs,186),{before:3162,after:744})
})
test('Separate indexed work from data and file size from transmitted size',()=>{
  assert.deepEqual(receipt(20000,2,3),{data:40000,index:60000,total:100000,share:100})
  assert.deepEqual(volumes({body:20,decoded:80},10),{over:200,unpacked:800,reduction:75})
  assert.equal(volumes({body:0,decoded:0},10).reduction,null)
})
test('Network points line up by exact UTC timestamp, keep gaps and zeros',()=>{
  const hours=compareHours([{country:'CA',hours:[{at:'b',traffic:0}]},{country:'GB',hours:[{at:'a',traffic:2}]}])
  assert.equal(hours[0].GB.traffic,2)
  assert.equal(hours[0].CA,undefined)
  assert.equal(hours[1].CA.traffic,0)
})
test('Filter catalogue entries and display removed tools only once',()=>{
  const cat={items:[{id:'first',title:'First Tool'}],changes:[{id:'last',title:'Archived tool',kind:'removed'}]}
  assert.equal(findTools(cat,'','changed')[0].id,'last')
  assert.equal(findTools(cat,'archived','all').length,1)
  assert.equal(findTools(snapshot.catalogue,'','changed').length,snapshot.catalogue.changes.length)
})
test('Only real, canonical dates can select an archive',()=>{
  assert.equal(parseDay('2026-12-25'),'2026-12-25')
  for(const d of ['2026-02-29','../archive','2025-3-3','2026-12-25.json',null])assert.equal(parseDay(d),null)
  assert.deepEqual(snapshot,fixture('archive/'+snapshot.day))
})

test('Daily history stops at the selected date and distinguishes zero, gap and retained source',()=>{
  const days=[{day:'2026-12-30',changes:0},{day:'2027-01-01',changes:null},{day:'2027-01-02',changes:4}]
  const points=dailyWindow(days,'2027-01-01','changes')
  assert.deepEqual(points.map(p=>[p.captured,p.value]),[[true,0],[false,null],[true,null]])
  assert.equal(dailyWindow(days,'2027-01-02','changes',1)[0].value,4)
})
