import test from 'node:test'
import assert from 'node:assert/strict'
import {archive,questions,series,summary} from '../web/experiments.mjs'

const zero={requests:0,distinct:0}
const visit={requests:52,distinct:20}
function record(day, groups){
  return {day,edition:null,partial:true,sampled:true,bots:[{family:'Future name',groups}]}
}
const first=record('2026-02-01',{listed:zero,unlisted:visit})
const third=record('2026-02-03',{unlisted:visit})
const data=archive({version:1,airport:{date:first.day,listed:100,unlisted:200},cards:24,days:[third,first]})

test('keep gaps, zeros and withheld readings distinct',()=>{
  const points=series(data,questions[0],'Future name',third.day)
  assert.equal(points.length,3)
  assert.deepEqual(points[0].values.map(g=>g.share),[0,10])
  assert.equal(points[1].active,false)
  assert.equal(points[2].active,true)
  assert.equal(points[2].values[0].share,null)
  assert.match(summary(points,questions[0]),/1 of 1 with both counts/)
})
test('date filters, missing families and pre-study dates',()=>{
  assert.equal(series(data,questions[0],'Future name',first.day).length,1)
  assert.equal(questions.length,6)
  for(const q of questions.slice(1)){
    assert.ok(series(data,q,'Future name',third.day).every(v=>!v.active))
  }
  for(const q of questions){
    assert.match(summary(series(data,q,'Other',third.day),q),/No public/)
  }
})
test('reject malformed feeds and cap the chart at 14 calendar days',()=>{
  assert.throws(()=>archive({...data,version:2}))
  assert.throws(()=>archive({...data,airport:{...data.airport,unlisted:10}}))
  assert.equal(series(data,questions[0],'Future name','2026-02-20').length,14)
})
