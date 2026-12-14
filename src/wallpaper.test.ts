import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';

const source = fs.readFileSync('js/00-wallpaper.js','utf8');
function createRuntime() {
  const classes = new Set();
  const doc = {
    hidden:false,
    body:{classList:{add:(s:string)=>classes.add(s),remove:(s:string)=>classes.delete(s)}},
    getElementById:()=>({}), createElement:()=>({getContext:()=>({})}),
    querySelector:()=>null, addEventListener(){}
  };
  const api=vm.runInNewContext(source+';({wallpaper,wallpaperFPS,stepWindowLight,faceSafeY})',{
    document:doc, performance:{now:()=>0}, window:{addEventListener(){},dispatchEvent(){}}, Event
  });
  return {...api,classes,doc};
}

test('Idle, music, Canvas and host frame budgets',()=>{
  const {wallpaperFPS:fps}=createRuntime();
  assert.equal(fps(false,true,false,false),30);
  assert.equal(fps(false,true,true,false),60);
  assert.equal(fps(true,true,false,false),20);
  assert.equal(fps(true,true,true,false),30);
  assert.equal(fps(false,false,true,true),30);
  assert.equal(fps(false,false,true,false,24),24);
});
test('Frame deadlines respect 144 Hz displays, host pause and visibility',()=>{
  const {wallpaper:w,classes,doc}=createRuntime();
  w.cap(30);
  const frames=Array.from({length:144},(_,i)=>w.due(i*1000/144,true));
  assert.equal(frames.filter(Boolean).length,30);
  w.due(5000,false);
  assert.ok(classes.has('wallpaper-idle'));
  w.pause(true);
  assert.equal(w.due(6000,true),false);
  w.pause(false);
  doc.hidden=true;
  assert.equal(w.due(7000,false),false);
  doc.hidden=false;
  assert.equal(w.due(8000,true),true);
});
test('Light filters are frame-rate independent and relax on silence',()=>{
  const {stepWindowLight:step}=createRuntime();
  const a={low:0,wind:0,glint:0}, b={...a};
  for(let i=0;i<30;i++) step(a,1/30,1,.8,.6);
  for(let i=0;i<60;i++) step(b,1/60,1,.8,.6);
  assert.ok(Math.abs(a.wind-b.wind)<1e-8);
  assert.ok(a.low<=1 && a.glint<=.6);
  step(a,.05,0,0,0);
  assert.ok(a.low>0 && a.low<b.low);
});
test('Move foreground lines clear of faces, leave the rear plane alone',()=>{
  const {faceSafeY}=createRuntime();
  assert.equal(faceSafeY(510,340,80,60,1000,1000,50,950,0),340);
  const y=faceSafeY(510,340,80,60,1000,1000,50,950,3);
  assert.ok(y>=110 && y<=890 && Math.abs(y-340)>=209.99);
  assert.equal(faceSafeY(510,840,80,60,1000,1000,50,950,3),840);
});
