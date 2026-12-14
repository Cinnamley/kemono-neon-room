import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {loadAppSource} from './loadAppSource.ts';
const html=loadAppSource();
const advance=vm.runInNewContext(html.slice(html.indexOf('function advancePortraitShot('),html.indexOf('const portraitShot = {}'))+'; advancePortraitShot');
const opts={char:'left',mode:1,playing:true,auto:true,voice:.7,high:.8,kick:.65,bpm:120,confidence:.9,expression:1};
function run(o={},fps=60,s:any={}) {
  for(let i=0;i<fps*4;i++) advance(s,{...opts,...o},1/fps);
  return s;
}
test('Camera travel respects beat speed across frame rates and resumes after holds',()=>{
  const a=run({},30),b=run({},120);
  assert.ok(Math.abs(a.x-b.x)<.002 && Math.abs(a.zoom-b.zoom)<.002);
  assert.ok(run({hold:1},60,a).zoom<.001);
  assert.ok(run({},60,a).zoom>.04);
});
test('Portrait framing, wide drops and lyric protection',()=>{
  assert.ok(run({mode:3}).zoom>run({mode:2}).zoom);
  assert.ok(run({section:'build'}).zoom>run({section:'drop_show'}).zoom);
  assert.ok(run({lyric:true}).zoom<run().zoom);
  for(const opt of [{auto:false},{mode:0},{reduced:true}]) assert.equal(run(opt).zoom,0);
});
test('Solo rig switches clear residual motion and room has no solo lights',()=>{
  const s=run();
  assert.ok(s.hug>.1 && s.tail===0);
  advance(s,{...opts,char:'right'},.016);
  assert.equal(s.hug,0);
  const start={...s};
  const quiet=run({char:'right',kick:0},60,start);
  assert.ok(run({char:'right'},60,s).tail-quiet.tail>.03);
  assert.equal(run({char:null},60,s).aura,0);
  assert.equal(run({expression:0}).ear,0);
  assert.equal(run({reduced:true}).aura,0);
});
test('Bounded output even when dropped frames and fast tracks coincide',()=>{
  const s:any={};
  for(let i=0;i<1200;i++){
    advance(s,{...opts,mode:1+i%3,pan:2,bpm:255,voice:3,kick:3},i%6?.016:1);
    assert.ok(Math.abs(s.x)<.074 && Math.abs(s.y)<.033 && s.zoom<.154 && Math.abs(s.roll)<.009);
  }
});

test('MV camera opens at drops and yields to manual framing, holds and reduced motion',()=>{
  const mv={x:.02,y:-.006,zoom:.12,roll:.003};
  const push=run({mv});
  assert.ok(push.zoom>run({mv:{...mv,zoom:.016}}).zoom+.09);
  assert.deepEqual(run({mv,mode:2}),run({mode:2}));
  for(const state of [{auto:false},{hold:1},{reduced:true},{mode:0}]){
    const s=run({mv,...state});
    assert.equal(s.zoom,0);assert.equal(s.x,0);
  }
});
