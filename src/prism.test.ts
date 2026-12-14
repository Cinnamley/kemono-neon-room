import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { loadAppSource } from './loadAppSource.ts';

const html = loadAppSource();
const source = html.slice(html.indexOf('function prismWord('),html.indexOf('function renderOverlayFX('));
const audio = {playing:true, bassEnv:.7, subEnv:.8, vocalEnv:.6, highEnv:.2, kickHit:.4, dropIntensity:.3, spec24:Array(24).fill(.6)};
const cfg = {filtersMaster:true, prismRoom:.85, wordTrail:.85, audio:1, particles:true, showLyrics:true};
const word = {start:1,end:2};
const frame = {chunk:{words:[word]},activeWordIdx:0,adjT:1.5};

function setup(reduced=false, software=false) {
  const calls:string[]=[];
  const ctx:any = new Proxy({globalAlpha:1}, {get(obj:any,key:string) {
    if (key in obj) return obj[key];
    return (...args:any[]) => {
      calls.push(key);
      for(const a of args) if(typeof a==='number') assert.ok(Number.isFinite(a));
      return {addColorStop(){}};
    };
  }});
  const api = vm.runInNewContext(source+';({prismWord, prismLevels, paintWordTrail, paintPrismRoom})',
    {cfg, prefersReducedMotion:reduced, IS_SOFTWARE_GL:software,weMedia:{active:false}});
  return {ctx,calls,...api};
}

test('Prism follows seeks and holds no old word in gaps',()=>{
  const {prismWord:f}=setup();
  assert.equal(f(1.8,1,2,.5).p,.8);
  assert.equal(f(1.25,1,2,.5).p,.25);
  for(const t of [0,2,3]) assert.equal(f(t,1,2,.5),null);
  assert.equal(f(1,1,1,1),null);
  assert.ok(f(1.5,1,2,1).light>f(1.5,1,2,0).light);
});
test('Prism clamps gain and suppresses silence',()=>{
  const {prismLevels:f}=setup();
  assert.equal(f(audio,0).energy,0);
  assert.equal(f(audio,10).energy,1);
});
test('Reduced motion and pause stop the ribbons',()=>{
  for(const reduced of [true,false]){
    const {paintPrismRoom,ctx,calls}=setup(reduced);
    paintPrismRoom(ctx,800,450,1,{...audio,playing:reduced},frame);
    assert.equal(calls.length,0);
  }
});
test('Both render tiers produce finite, balanced canvas operations',()=>{
  for(const software of [true,false]){
    const {paintPrismRoom,paintWordTrail,ctx,calls}=setup(false,software);
    paintPrismRoom(ctx,800,450,1,audio,frame);
    assert.equal(calls.filter((k:string)=>k==='stroke').length,software?4:6);
    for(const tall of [false,true]) paintWordTrail(ctx,word,1.5,160,80,.5,tall);
    assert.ok(calls.includes('rotate'));
    assert.equal(calls.filter((k:string)=>k==='save').length,calls.filter((k:string)=>k==='restore').length);
  }
});
