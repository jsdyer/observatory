import test from 'node:test';
import assert from 'node:assert/strict';
import {tileIndex,coverage} from '../web/reading.mjs';

test('short story reaches the bottom immediately',()=>{
  assert.deepEqual(coverage(0,240,240,[[0,130]]),{percent:100,visible:[0],y:0,h:1});
  assert.equal(coverage(0,0,0,[]),null);
});
test('jumping to the last section misses everything in the middle',()=>{
  const blocks=Array.from({length:6},(_,i)=>[i*100,(i+1)*100]);
  const initial=coverage(0,100,600,blocks),end=coverage(499.75,100,600,blocks);
  assert.equal(initial.percent,16);
  assert.deepEqual(initial.visible,[0]);
  assert.equal(end.percent,100);
  assert.deepEqual(coverage(500,100,600,blocks).visible,[5]);
  assert.deepEqual(coverage(800,100,600,blocks).visible,[5]);
  assert.deepEqual(coverage(-20,100,600,blocks).visible,[0]);
  assert.equal(coverage(497,100,600,blocks).percent,99);
});
test('coarse coordinates are bounded across story sizes',()=>{
  assert.equal(tileIndex(0,0),0);
  assert.equal(tileIndex(0.125,0),1);
  assert.equal(tileIndex(0,1/12),8);
  assert.equal(tileIndex(1,1),95);
  assert.equal(tileIndex(-1,2),88);
});
